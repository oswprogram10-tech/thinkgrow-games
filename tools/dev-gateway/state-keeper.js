// The gateway's half of the state keeping contract (plan 3-3). In the app this lives in
// Cloud Storage + Firestore; here it is a JSON file per game and class in dev-gateway/.data/.
//
//   restore:  the game answered 503 + x-thinkgrow-state: required  ->  PUT {state: saved|null}
//   pull:     GET /__thinkgrow/state?class_id=&have=  -> save when loaded and changed
//             - 1 s after a write request (not GET/HEAD) finished
//             - every 10 s while a long-lived connection (SSE, WebSocket) of that class exists
//             - right after the last such connection of the class closed
//   A save whose boot_id equals the saved one and whose rev is lower is dropped (an older copy arriving late).
//   A state with loaded:false is never saved (a fresh process must not overwrite a good copy).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { join } from 'node:path';

const MAX_STATE_BYTES = 12 * 1024 * 1024;

function call(runner, method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body === undefined ? null : Buffer.from(JSON.stringify(body));
    const req = request({
      host: runner.host, port: runner.port, path, method, agent: false, timeout: 15000,
      headers: data ? { 'Content-Type': 'application/json', 'Content-Length': data.length } : {},
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    if (data) req.write(data);
    req.end();
  });
}

export class StateKeeper {
  /** @param {{dataDir: string, writeDelayMs?: number, intervalMs?: number, log?: (s: string) => void}} options */
  constructor({ dataDir, writeDelayMs = 1000, intervalMs = 10000, log = () => {} }) {
    this.dataDir = dataDir;
    this.writeDelayMs = writeDelayMs;
    this.intervalMs = intervalMs;
    this.log = log;
    this.classes = new Map(); // key -> {runner, gameId, classId, digest, longLived, timer, writeTimer, restoring, pulling}
  }

  #entry(runner, gameId, classId) {
    const key = `${gameId}\n${classId}`;
    let entry = this.classes.get(key);
    if (!entry) {
      entry = { runner, gameId, classId, digest: null, boot_id: null, rev: 0, longLived: 0, timer: null, writeTimer: null, restoring: null, pulling: null };
      this.classes.set(key, entry);
    }
    entry.runner = runner;
    return entry;
  }

  file(gameId, classId) {
    const safe = String(classId).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 40);
    const hash = createHash('sha1').update(String(classId)).digest('hex').slice(0, 8);
    return join(this.dataDir, gameId.replace(/[^A-Za-z0-9_-]/g, '_'), `${safe}-${hash}.json`);
  }

  /** Saved copy {digest, state} or null. */
  load(gameId, classId) {
    try {
      const saved = JSON.parse(readFileSync(this.file(gameId, classId), 'utf8'));
      return saved && saved.state !== undefined ? saved : null;
    } catch { return null; }
  }

  #save(gameId, classId, digest, state, bootId, rev) {
    const file = this.file(gameId, classId);
    mkdirSync(join(file, '..'), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify({ digest, state, boot_id: bootId, rev, saved_at: new Date().toISOString() }));
    renameSync(tmp, file);
  }

  /** The game asked for its state: put the saved copy (or null) back. One restore per class at a time. */
  restore(runner, gameId, classId) {
    const entry = this.#entry(runner, gameId, classId);
    if (!entry.restoring) {
      const saved = this.load(gameId, classId);
      entry.digest = saved ? saved.digest : null;
      entry.boot_id = null; // a restore starts a new process lifetime: its rev counts from 0 again
      entry.rev = 0;
      entry.restoring = call(runner, 'PUT', `/__thinkgrow/state?class_id=${encodeURIComponent(classId)}`, { state: saved ? saved.state : null })
        .then((r) => { if (r.status !== 204) this.log(`state restore ${gameId}/${classId}: HTTP ${r.status}`); })
        .catch((err) => this.log(`state restore ${gameId}/${classId} failed: ${err.message}`))
        .finally(() => { entry.restoring = null; });
    }
    return entry.restoring;
  }

  /** Pull the game's state and save it when it is loaded and changed. Resolves to what happened. */
  pull(runner, gameId, classId) {
    const entry = this.#entry(runner, gameId, classId);
    if (runner.status !== 'running') return Promise.resolve('not-running');
    if (!entry.pulling) {
      const have = entry.digest ? `&have=${entry.digest}` : '';
      entry.pulling = call(runner, 'GET', `/__thinkgrow/state?class_id=${encodeURIComponent(classId)}${have}`)
        .then((r) => {
          if (r.status === 304) return 'unchanged';
          if (r.status !== 200) return `http-${r.status}`;
          const body = JSON.parse(r.body);
          if (body.loaded !== true) return 'not-loaded';
          if (body.state === null || body.state === undefined) return 'empty';
          if (Buffer.byteLength(r.body) > MAX_STATE_BYTES) return 'too-large';
          if (body.digest === entry.digest) return 'unchanged';
          const rev = Number.isInteger(body.rev) ? body.rev : 0;
          if (entry.boot_id === body.boot_id && rev < entry.rev) return 'stale';
          this.#save(gameId, classId, body.digest, body.state, body.boot_id, rev);
          entry.digest = body.digest;
          entry.boot_id = body.boot_id;
          entry.rev = rev;
          return 'saved';
        })
        .catch((err) => { this.log(`state pull ${gameId}/${classId} failed: ${err.message}`); return 'error'; })
        .finally(() => { entry.pulling = null; });
    }
    return entry.pulling;
  }

  /** A write request of this class finished: pull within writeDelayMs. */
  noteWrite(runner, gameId, classId) {
    const entry = this.#entry(runner, gameId, classId);
    if (entry.writeTimer) return;
    entry.writeTimer = setTimeout(() => { entry.writeTimer = null; this.pull(entry.runner, gameId, classId); }, this.writeDelayMs);
  }

  /** A long-lived connection (SSE, WebSocket) of the class opened. */
  connectionOpened(runner, gameId, classId) {
    const entry = this.#entry(runner, gameId, classId);
    entry.longLived += 1;
    if (!entry.timer) entry.timer = setInterval(() => this.pull(entry.runner, gameId, classId), this.intervalMs);
  }

  /** ...and closed. The last one closing triggers a pull right away. */
  connectionClosed(runner, gameId, classId) {
    const entry = this.#entry(runner, gameId, classId);
    entry.longLived = Math.max(0, entry.longLived - 1);
    if (entry.longLived === 0) {
      if (entry.timer) clearInterval(entry.timer);
      entry.timer = null;
      this.pull(entry.runner, gameId, classId);
    }
  }

  close() {
    for (const entry of this.classes.values()) {
      if (entry.timer) clearInterval(entry.timer);
      if (entry.writeTimer) clearTimeout(entry.writeTimer);
    }
    this.classes.clear();
  }
}
