import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { http } from './helpers.js';

const require = createRequire(import.meta.url);
const { createState, stableStringify, digestOf, MAX_BODY_BYTES } = require('../../server-kit/state.js');
const { createRooms } = require('../../server-kit/rooms.js');
const { requireContext } = require('../../server-kit/context.js');

const ctxHeader = (classId, runId = 'run-1') => ({
  'x-thinkgrow-context': Buffer.from(JSON.stringify({
    actor_id: 'a', role: 'student', game_id: 'g', class_id: classId, room_code: 'R', run_id: runId, version: '1.0.0', display_name: 'n',
  })).toString('base64url'),
});

/** A tiny game: rooms hold {n}. Each test builds its own state module instance, like a fresh process. */
async function boot({ persist = true } = {}) {
  const state = createState();
  const rooms = createRooms({ create: () => ({ n: 0 }) });
  if (persist) {
    state.persist({ rooms, exportState: (room) => ({ n: room.n }), importState: (ctx, data) => ({ n: data.n }) });
  }
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/api/health') { res.writeHead(200); res.end('ok'); return; }
    if (state.handle(req, res, pathname)) return;
    const ctx = requireContext(req, res);
    if (!ctx) return;
    if (!state.guard(req, res, ctx)) return;
    if (!rooms.guard(req, res, ctx)) return;
    const room = rooms.for(ctx);
    if (req.method === 'POST') room.n += 1;
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ n: room.n }));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  const close = () => new Promise((r) => { server.closeAllConnections(); server.close(r); });
  return { state, rooms, url, close };
}

const running = [];
after(async () => { await Promise.all(running.map((s) => s.close())); });
async function start(options) { const s = await boot(options); running.push(s); return s; }
const put = (g, classId, body) => http(`${g.url}/__thinkgrow/state?class_id=${classId}`, { method: 'PUT', body, headers: { 'Content-Type': 'application/json' } });
const get = (g, classId, have) => http(`${g.url}/__thinkgrow/state?class_id=${classId}${have ? `&have=${have}` : ''}`);

test('state: stableStringify sorts keys and digest follows the content only', () => {
  assert.equal(stableStringify({ b: 1, a: { d: 1, c: [{ z: 1, y: 2 }] } }), '{"a":{"c":[{"y":2,"z":1}],"d":1},"b":1}');
  assert.equal(digestOf({ a: 1, b: 2 }), digestOf({ b: 2, a: 1 }));
  assert.notEqual(digestOf({ a: 1 }), digestOf({ a: 2 }));
  assert.match(digestOf(null), /^[0-9a-f]{64}$/);
});

test('state: before the restore every game request is 503 with x-thinkgrow-state: required (health and /__thinkgrow/ excepted)', async () => {
  const g = await start();
  const blocked = await http(`${g.url}/anything`, { headers: ctxHeader('c1') });
  assert.equal(blocked.status, 503);
  assert.equal(blocked.headers['x-thinkgrow-state'], 'required');
  assert.equal((await http(`${g.url}/api/health`)).status, 200);
  const probe = await get(g, 'c1');
  assert.equal(probe.status, 200);
  const body = probe.json();
  assert.equal(body.loaded, false);
  assert.equal(body.digest, null);
  assert.equal(body.state, null);
  assert.match(body.boot_id, /^[0-9a-f]{24}$/);
  assert.equal((await http(`${g.url}/anything`)).status, 403, 'no caller is 403 even before the restore');
});

test('state: PUT with null starts empty and opens the class; other classes stay closed', async () => {
  const g = await start();
  assert.equal((await put(g, 'c1', { state: null })).status, 204);
  const body = (await get(g, 'c1')).json();
  assert.equal(body.loaded, true);
  assert.equal(body.state, null, 'no room yet');
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1') })).status, 200);
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c2') })).status, 503);
});

test('state: PUT restores a room, GET returns it with a digest, have makes 304', async () => {
  const g = await start();
  assert.equal((await put(g, 'c1', { state: { run_id: 'run-7', data: { n: 41 } } })).status, 204);
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1', 'run-7'), method: 'POST' })).json().n, 42, 'same run keeps the restored room');
  const first = await get(g, 'c1');
  assert.equal(first.status, 200);
  const body = first.json();
  assert.deepEqual(body.state, { run_id: 'run-7', data: { n: 42 } });
  assert.equal(body.digest, digestOf(body.state));
  assert.equal((await get(g, 'c1', body.digest)).status, 304);
  assert.equal(body.rev, 1, 'the POST changed the content once since the restore');
  assert.equal((await get(g, 'c1')).json().rev, 1, 'same digest: rev stays');
  await http(`${g.url}/x`, { headers: ctxHeader('c1', 'run-7'), method: 'POST' });
  const changed = await get(g, 'c1', body.digest);
  assert.equal(changed.status, 200);
  assert.equal(changed.json().rev, 2);
  assert.notEqual(changed.json().digest, body.digest);
});

test('state: rev is 0 right after a restore and unloaded answers rev 0', async () => {
  const g = await start();
  assert.equal((await get(g, 'c1')).json().rev, 0);
  await put(g, 'c1', { state: { run_id: 'r', data: { n: 3 } } });
  const body = (await get(g, 'c1')).json();
  assert.equal(body.rev, 0);
  assert.equal(body.loaded, true);
});

test('state: a changed run id starts the class again even after a restore', async () => {
  const g = await start();
  await put(g, 'c1', { state: { run_id: 'run-1', data: { n: 9 } } });
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1', 'run-2') })).json().n, 0);
});

test('state: classes never mix', async () => {
  const g = await start();
  await put(g, 'c1', { state: { run_id: 'r', data: { n: 1 } } });
  await put(g, 'c2', { state: { run_id: 'r', data: { n: 2 } } });
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1', 'r') })).json().n, 1);
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c2', 'r') })).json().n, 2);
  assert.equal((await get(g, 'c1')).json().state.data.n, 1);
  assert.equal((await get(g, 'c2')).json().state.data.n, 2);
});

test('state: the first PUT wins, a later one cannot replace live state', async () => {
  const g = await start();
  await put(g, 'c1', { state: { run_id: 'r', data: { n: 5 } } });
  await http(`${g.url}/x`, { headers: ctxHeader('c1', 'r'), method: 'POST' });
  assert.equal((await put(g, 'c1', { state: { run_id: 'r', data: { n: 1 } } })).status, 204);
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1', 'r') })).json().n, 6);
});

test('state: bad requests are refused', async () => {
  const g = await start();
  assert.equal((await http(`${g.url}/__thinkgrow/state`)).status, 400, 'class_id required');
  assert.equal((await put(g, 'c1', 'not json')).status, 400);
  assert.equal((await put(g, 'c1', { nothing: 1 })).status, 400, 'state key required');
  assert.equal((await put(g, 'c1', { state: { data: {} } })).status, 400, 'run_id required');
  assert.equal((await put(g, 'c1', { state: [1] })).status, 400);
  assert.equal((await http(`${g.url}/__thinkgrow/state?class_id=c1`, { method: 'DELETE' })).status, 405);
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1') })).status, 503, 'a refused PUT does not open the class');
});

test('state: a body over 12MB is refused (413) and a body just under is accepted', async () => {
  const g = await start();
  assert.equal(MAX_BODY_BYTES, 12 * 1024 * 1024);
  const over = Buffer.alloc(MAX_BODY_BYTES + 1024, 97).toString();
  const tooBig = await put(g, 'c1', `{"state":{"run_id":"r","data":{"n":1,"pad":"${over}"}}}`);
  assert.equal(tooBig.status, 413);
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1') })).status, 503, 'still closed');
  const pad = Buffer.alloc(MAX_BODY_BYTES - 200, 97).toString();
  const fits = await put(g, 'c1', `{"state":{"run_id":"r","data":{"n":3,"pad":"${pad}"}}}`);
  assert.equal(fits.status, 204);
});

test('state: a game that does not keep data has no state path and no 503', async () => {
  const g = await start({ persist: false });
  assert.equal((await http(`${g.url}/x`, { headers: ctxHeader('c1') })).status, 200);
  assert.equal((await get(g, 'c1')).status, 404);
});

test('state: a failing importState answers 500 and keeps the class closed', async () => {
  const state = createState();
  const rooms = createRooms({ create: () => ({}) });
  state.persist({ rooms, exportState: () => ({}), importState: () => { throw new Error('bad data'); } });
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (!state.handle(req, res, pathname)) { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const original = console.error;
  console.error = () => {};
  try {
    const r = await http(`http://127.0.0.1:${server.address().port}/__thinkgrow/state?class_id=c1`, { method: 'PUT', body: { state: { run_id: 'r', data: 1 } } });
    assert.equal(r.status, 500);
    assert.equal(state.isRestored('c1'), false);
  } finally { console.error = original; server.closeAllConnections(); server.close(); }
});

test('state: persist needs its three parts and rejects the reserved file backend', () => {
  const state = createState();
  assert.throws(() => state.persist({}), TypeError);
  assert.throws(() => state.persist({ rooms: {}, exportState() {}, importState() {}, backend: {} }), /not implemented/);
});

test('state: a reopened class remembers the run ids it left, across a restart, and refuses them (409 RUN_REPLACED)', async () => {
  const a = await start();
  await put(a, 'c1', { state: null });
  await http(`${a.url}/x`, { headers: ctxHeader('c1', 'run-1'), method: 'POST' });
  await http(`${a.url}/x`, { headers: ctxHeader('c1', 'run-2'), method: 'POST' }); // the teacher reopened the room
  await http(`${a.url}/x`, { headers: ctxHeader('c1', 'run-2'), method: 'POST' });
  const old = await http(`${a.url}/x`, { headers: ctxHeader('c1', 'run-1'), method: 'POST' }); // a tab from before
  assert.equal(old.status, 409);
  assert.equal(old.json().error, 'RUN_REPLACED');
  assert.equal((await http(`${a.url}/x`, { headers: ctxHeader('c1', 'run-2') })).json().n, 2, 'the running room is untouched');
  const saved = (await get(a, 'c1')).json().state;
  assert.deepEqual(saved, { run_id: 'run-2', data: { n: 2 }, retired: ['run-1'] });
  // a fresh process restored from that copy refuses run-1 too
  const b = await start();
  assert.equal((await put(b, 'c1', { state: saved })).status, 204);
  assert.equal((await http(`${b.url}/x`, { headers: ctxHeader('c1', 'run-1') })).status, 409);
  assert.equal((await http(`${b.url}/x`, { headers: ctxHeader('c1', 'run-2') })).json().n, 2);
  // a class that was never reopened saves exactly what it saved before (no retired key)
  await put(b, 'c2', { state: { run_id: 'r', data: { n: 1 } } });
  assert.deepEqual((await get(b, 'c2')).json().state, { run_id: 'r', data: { n: 1 } });
});
