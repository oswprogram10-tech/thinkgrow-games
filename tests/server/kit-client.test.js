// tg-client.js is a plain browser script; here it runs in Node with fake window pieces.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { create, BACKOFF_MS } = require('../../server-kit/client/tg-client.js');

/** Fake timers: tick(ms) runs what is due. */
function clock() {
  let now = 0;
  let id = 0;
  const jobs = new Map();
  return {
    setTimeout(fn, ms) { id += 1; jobs.set(id, { at: now + ms, fn }); return id; },
    clearTimeout(i) { jobs.delete(i); },
    tick(ms) {
      const end = now + ms;
      for (;;) {
        const due = [...jobs.entries()].filter(([, j]) => j.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!due) break;
        now = due[1].at;
        jobs.delete(due[0]);
        due[1].fn();
      }
      now = end;
    },
    pending: () => jobs.size,
  };
}

class FakeSocket {
  static all = [];
  constructor(url) { this.url = url; this.readyState = 0; this.sent = []; FakeSocket.all.push(this); }
  send(data) { this.sent.push(data); }
  close() { this.readyState = 3; }
  open() { this.readyState = 1; this.onopen?.({}); }
  drop() { this.readyState = 3; this.onclose?.({ code: 1006 }); }
}
class FakeSource {
  static all = [];
  constructor(url) { this.url = url; this.listeners = {}; FakeSource.all.push(this); }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  close() { this.closed = true; }
  open() { this.onopen?.({}); }
  fail() { this.onerror?.({}); }
}

function env(extra = {}) {
  FakeSocket.all = [];
  FakeSource.all = [];
  const c = clock();
  return {
    c,
    env: {
      WebSocket: FakeSocket, EventSource: FakeSource, setTimeout: c.setTimeout, clearTimeout: c.clearTimeout,
      document: { baseURI: 'http://gw.test:4721/api/games/server-sessions/play/abc/secret/' },
      location: { href: 'http://gw.test:4721/api/games/server-sessions/play/abc/secret/' },
      ...extra,
    },
  };
}

test('client: url() uses the gateway base path, or a relative path without it', () => {
  const withBase = create(env({ ThinkgrowGame: { base_path: '/api/games/server-sessions/play/abc/secret' } }).env);
  assert.equal(withBase.url('api/state'), '/api/games/server-sessions/play/abc/secret/api/state');
  assert.equal(withBase.url('/api/state'), '/api/games/server-sessions/play/abc/secret/api/state');
  assert.equal(withBase.url('./ws'), '/api/games/server-sessions/play/abc/secret/ws');
  assert.equal(withBase.url('https://other.example/x'), 'https://other.example/x');
  const without = create(env().env);
  assert.equal(without.url('api/state'), './api/state');
  assert.equal(without.url('/api/state'), './api/state');
});

test('client: me comes from ThinkgrowGame, null without it', () => {
  assert.equal(create(env().env).me, null);
  assert.equal(create(env({ ThinkgrowGame: { base_path: '/x' } }).env).me, null, 'no role, no identity');
  assert.deepEqual(create(env({ ThinkgrowGame: { role: 'student', display_name: '김하늘', actor_id: 's1', base_path: '/x' } }).env).me,
    { role: 'student', display_name: '김하늘', actor_id: 's1' });
});

test('client: memory behaves like localStorage and stays in the page', () => {
  const m = create(env().env).memory;
  assert.equal(m.getItem('a'), null);
  m.setItem('a', 1);
  m.setItem('b', 'two');
  assert.equal(m.getItem('a'), '1');
  assert.equal(m.length, 2);
  assert.equal(m.key(1), 'b');
  m.removeItem('a');
  assert.equal(m.getItem('a'), null);
  m.clear();
  assert.equal(m.length, 0);
});

test('client: socket reconnects after 1, 2, 4, 8, 8 seconds and calls onopen every time', () => {
  const { c, env: e } = env({ ThinkgrowGame: { base_path: '/p' } });
  const client = create(e);
  let opens = 0;
  const handle = client.socket('ws', { onopen: () => { opens += 1; } });
  assert.equal(FakeSocket.all.length, 1);
  assert.equal(FakeSocket.all[0].url, 'ws://gw.test:4721/p/ws');
  assert.equal(handle.isOpen, false);
  assert.equal(handle.send('x'), false, 'not open yet');
  FakeSocket.all[0].open();
  assert.equal(opens, 1);
  assert.equal(handle.send('hello'), true);
  assert.deepEqual(FakeSocket.all[0].sent, ['hello']);
  const waits = [];
  for (let i = 0; i < 5; i += 1) {
    FakeSocket.all.at(-1).drop();
    const before = FakeSocket.all.length;
    let waited = 0;
    while (FakeSocket.all.length === before) { c.tick(1000); waited += 1000; assert.ok(waited <= 10000, 'reconnect should happen'); }
    waits.push(waited);
  }
  assert.deepEqual(waits, [1000, 2000, 4000, 8000, 8000]);
  FakeSocket.all.at(-1).open();
  assert.equal(opens, 2, 'onopen again after reconnect');
  FakeSocket.all.at(-1).drop();
  const before = FakeSocket.all.length;
  c.tick(1000);
  assert.equal(FakeSocket.all.length, before + 1, 'a successful open resets the wait to 1 s');
  assert.deepEqual(BACKOFF_MS, [1000, 2000, 4000, 8000]);
});

test('client: socket.close() stops reconnecting', () => {
  const { c, env: e } = env();
  const handle = create(e).socket('ws', {});
  FakeSocket.all[0].open();
  handle.close();
  FakeSocket.all[0].drop();
  c.tick(60000);
  assert.equal(FakeSocket.all.length, 1);
  assert.equal(c.pending(), 0);
});

test('client: a socket that fails to connect (no open) keeps backing off', () => {
  const { c, env: e } = env();
  create(e).socket('ws', {});
  FakeSocket.all[0].drop();
  c.tick(1000);
  FakeSocket.all[1].drop();
  c.tick(1999);
  assert.equal(FakeSocket.all.length, 2);
  c.tick(1);
  assert.equal(FakeSocket.all.length, 3);
});

test('client: sse reconnects on error with the same schedule and routes named events', () => {
  const { c, env: e } = env({ ThinkgrowGame: { base_path: '/p' } });
  const seen = [];
  let opens = 0;
  create(e).sse('api/stream', { onopen: () => { opens += 1; }, on: { state: (ev) => seen.push(ev.data) } });
  assert.equal(FakeSource.all[0].url, '/p/api/stream');
  FakeSource.all[0].open();
  FakeSource.all[0].listeners.state({ data: '1' });
  assert.deepEqual(seen, ['1']);
  FakeSource.all[0].fail();
  assert.equal(FakeSource.all[0].closed, true);
  c.tick(999);
  assert.equal(FakeSource.all.length, 1);
  c.tick(1);
  assert.equal(FakeSource.all.length, 2);
  FakeSource.all[1].open();
  assert.equal(opens, 2);
  FakeSource.all[1].fail();
  c.tick(1000);
  assert.equal(FakeSource.all.length, 3, 'wait reset after a successful open');
});

test('client: fetch retries on 503 and omits credentials', async () => {
  const calls = [];
  const answers = [503, 503, 200];
  const { env: e } = env({
    ThinkgrowGame: { base_path: '/p' },
    fetch: async (url, options) => { calls.push({ url, options }); return { status: answers.shift() }; },
    setTimeout: (fn) => { fn(); return 0; },
  });
  const r = await create(e).fetch('api/x', { method: 'POST' });
  assert.equal(r.status, 200);
  assert.equal(calls.length, 3);
  assert.equal(calls[0].url, '/p/api/x');
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.method, 'POST');
});
