'use strict';
// State keeping contract (plan 3-3). A game that keeps data registers once:
//
//   state.persist({ rooms, exportState(room) -> json, importState({class_id, run_id}, json) -> room })
//
// and the gateway then calls two paths that browsers can never reach
// (the gateway answers 404 to any browser request under /__thinkgrow/):
//
//   GET /__thinkgrow/state?class_id=<id>[&have=<sha256>]
//        -> 200 {boot_id, loaded, rev, digest, state} | 304 when digest == have
//        rev: which content of this class's state this is within one boot_id. It starts at 0
//        (a state restored by PUT is rev 0) and goes up by 1 whenever a GET computes a digest
//        different from the digest of the previous GET of that class. A saver may refuse a save
//        whose rev is lower than one it already has for the same boot_id (late, older copy).
//   PUT /__thinkgrow/state?class_id=<id>   body {"state": <json>|null}  -> 204
//        state null means "nothing saved, start empty".
//
// Until the PUT for a class has arrived, guard() answers every game request of
// that class with 503 + `x-thinkgrow-state: required`, so a fresh process never
// runs empty and then overwrites a good saved copy.
//
// What is saved per class is {run_id, data, retired?}: data is exportState(room), run_id
// tells the next boot which run the data belongs to (a changed run id resets), retired
// lists run ids the class moved away from (rooms.js refuses them after a restart too).
//
// The first PUT of a class wins: later PUTs for an already restored class are
// answered 204 and ignored, so a late or duplicate restore can never replace
// newer live state.
//
// Slot for LAN (not implemented): the same contract could be backed by a file
// instead of the gateway. `persist({backend})` is reserved for an object with
// load(class_id) -> state|null and save(class_id, state); passing it throws now.
const crypto = require('node:crypto');
const { sendJson, readJson } = require('./http');

const PATH = '/__thinkgrow/state';
const MAX_BODY_BYTES = 12 * 1024 * 1024;

/** JSON with sorted object keys, so equal states always give the same text. */
function stableStringify(value) {
  const walk = (v) => {
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object') {
      const out = {};
      for (const key of Object.keys(v).sort()) out[key] = walk(v[key]);
      return out;
    }
    return v;
  };
  return JSON.stringify(walk(JSON.parse(JSON.stringify(value === undefined ? null : value))));
}

function digestOf(state) {
  return crypto.createHash('sha256').update(stableStringify(state)).digest('hex');
}

function createState() {
  const bootId = crypto.randomBytes(12).toString('hex');
  const restored = new Set();
  const revs = new Map(); // class_id -> {rev, digest}
  let config = null;

  function persist(options) {
    if (!options || !options.rooms || typeof options.exportState !== 'function' || typeof options.importState !== 'function') {
      throw new TypeError('persist: rooms, exportState and importState are required');
    }
    if (options.backend) throw new Error('persist: file backend (LAN) is not implemented yet');
    config = options;
  }

  const enabled = () => config !== null;
  const isRestored = (classId) => !enabled() || restored.has(classId);

  /**
   * Call after requireContext. Returns true to continue; otherwise it has
   * written the 503 and the request is finished.
   */
  function guard(req, res, ctx) {
    if (isRestored(ctx.class_id)) return true;
    const headers = { 'x-thinkgrow-state': 'required', 'Retry-After': '1' };
    if (/text\/html/.test(String(req.headers.accept || ''))) {
      // A page load: wait a second and load again, so the player never sees an error page.
      const page = Buffer.from('<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="1"><p>게임을 준비하는 중입니다…</p>');
      res.writeHead(503, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': page.length, 'Cache-Control': 'no-store', ...headers });
      res.end(page);
    } else {
      sendJson(res, 503, { error: 'state_required', message: '저장된 상태를 불러오는 중입니다.' }, headers);
    }
    return false;
  }

  function snapshot(classId) {
    const entry = config.rooms.get(classId);
    if (!entry) return null;
    // run ids the class moved away from travel with the state (only when there are some, so a class that was
    // never reopened saves exactly what it saved before)
    const retired = typeof config.rooms.retired === 'function' ? config.rooms.retired(classId) : [];
    return { run_id: entry.run_id, data: config.exportState(entry.room), ...(retired.length ? { retired } : {}) };
  }

  async function handleGet(req, res, query) {
    const classId = query.get('class_id');
    if (!classId) return sendJson(res, 400, { error: 'class_id_required' });
    if (!restored.has(classId)) return sendJson(res, 200, { boot_id: bootId, loaded: false, rev: 0, digest: null, state: null });
    const state = snapshot(classId);
    const digest = digestOf(state);
    const tracked = revs.get(classId);
    if (tracked.digest !== digest) { tracked.rev += 1; tracked.digest = digest; }
    if (query.get('have') === digest) {
      res.writeHead(304, { 'Cache-Control': 'no-store' });
      return res.end();
    }
    return sendJson(res, 200, { boot_id: bootId, loaded: true, rev: tracked.rev, digest, state });
  }

  async function handlePut(req, res, query) {
    const classId = query.get('class_id');
    if (!classId) return sendJson(res, 400, { error: 'class_id_required' });
    let body;
    try {
      body = await readJson(req, MAX_BODY_BYTES);
    } catch (err) {
      return sendJson(res, err.status || 400, { error: err.status === 413 ? 'too_large' : 'bad_body' });
    }
    if (!body || typeof body !== 'object' || Array.isArray(body) || !('state' in body)) {
      return sendJson(res, 400, { error: 'state_required' });
    }
    if (restored.has(classId)) { res.writeHead(204); return res.end(); }
    const saved = body.state;
    if (saved !== null) {
      if (!saved || typeof saved !== 'object' || typeof saved.run_id !== 'string' || !saved.run_id || !('data' in saved)) {
        return sendJson(res, 400, { error: 'bad_state' });
      }
      try {
        const room = config.importState({ class_id: classId, run_id: saved.run_id }, saved.data);
        config.rooms.restore(classId, saved.run_id, room, Array.isArray(saved.retired) ? saved.retired : []);
      } catch (err) {
        console.error('importState failed:', err && err.message);
        return sendJson(res, 500, { error: 'import_failed' });
      }
    }
    restored.add(classId);
    revs.set(classId, { rev: 0, digest: digestOf(snapshot(classId)) });
    res.writeHead(204);
    return res.end();
  }

  /**
   * Handle /__thinkgrow/state. Returns true when the path was ours (the
   * response is then finished, possibly asynchronously). Needs no context header:
   * the class comes from the query.
   */
  function handle(req, res, pathname) {
    if (pathname !== PATH) return false;
    if (!enabled()) { sendJson(res, 404, { error: 'not_persisting' }); return true; }
    const query = new URL(req.url, 'http://x').searchParams;
    const run = req.method === 'GET' ? handleGet : req.method === 'PUT' ? handlePut : null;
    if (!run) { sendJson(res, 405, { error: 'method_not_allowed' }, { Allow: 'GET, PUT' }); return true; }
    run(req, res, query).catch((err) => {
      console.error('state handler failed:', err && err.message);
      if (!res.headersSent) sendJson(res, 500, { error: 'internal' }); else res.destroy();
    });
    return true;
  }

  return { persist, handle, guard, isRestored, bootId, MAX_BODY_BYTES };
}

const instance = createState();
module.exports = {
  persist: instance.persist,
  handle: instance.handle,
  guard: instance.guard,
  isRestored: instance.isRestored,
  createState, stableStringify, digestOf, MAX_BODY_BYTES, PATH,
};
