import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createGameSdk, isSupportedMajor, supportedMajors, scrubText, jsonByteLength,
  SDK_MAJOR, SDK_VERSION, MAX_STATE_BYTES, MESSAGE_TYPES,
} from '../sdk/thinkgrow-game-sdk.js';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fakeWindows, replyTo, readJsonFile, ROOT, SHELL_ORIGIN } from './helpers.js';

const START = { runId: 'run-1', alias: '연습생 1', lang: 'ko', mode: 'play', config: {}, permissions: ['result', 'progress', 'save'] };

function setup(options = {}) {
  const w = fakeWindows();
  const sdk = createGameSdk({ self: w.self, parent: w.parent, timeoutMs: 50, readyTimeoutMs: 50, progressIntervalMs: 30, ...options });
  return { w, sdk };
}

async function readySdk(start = START, options) {
  const s = setup(options);
  const p = s.sdk.ready();
  s.w.deliver(replyTo(s.w.sent[0].message, { ok: true, data: start }));
  await p;
  return s;
}


test('version marks: SDK_VERSION, SDK_MAJOR, sdk/package.json and schema index agree', () => {
  const pkg = readJsonFile('sdk/package.json');
  const index = readJsonFile('sdk/schema/v1/index.json');
  assert.equal(pkg.version, SDK_VERSION);
  assert.equal(Number(SDK_VERSION.split('.')[0]), SDK_MAJOR);
  assert.equal(index.major, SDK_MAJOR);
  assert.equal(index.sdkVersion, SDK_VERSION);
  assert.equal(index.limits.maxStateBytes, MAX_STATE_BYTES);
});

test('major-version rule: current and the one before it', () => {
  assert.equal(isSupportedMajor(3, 3), true);
  assert.equal(isSupportedMajor(2, 3), true);
  assert.equal(isSupportedMajor(1, 3), false);
  assert.equal(isSupportedMajor(4, 3), false);
  assert.equal(isSupportedMajor(0, 1), false);
  assert.equal(isSupportedMajor('1', 1), false);
  assert.equal(isSupportedMajor(1.5, 2), false);
  assert.deepEqual(supportedMajors(1), [1]);
  assert.deepEqual(supportedMajors(2), [2, 1]);
});

test('ready() sends the envelope and resolves with start info; origin gets pinned', async () => {
  const { w, sdk } = setup();
  const p = sdk.ready();
  assert.equal(w.sent.length, 1);
  const { message, targetOrigin } = w.sent[0];
  assert.deepEqual(Object.keys(message).sort(), ['id', 'payload', 'sdk', 'type', 'v']);
  assert.equal(message.sdk, 'thinkgrow');
  assert.equal(message.v, SDK_MAJOR);
  assert.equal(message.type, 'ready');
  assert.match(message.id, /^[A-Za-z0-9_-]{1,64}$/);
  assert.deepEqual(message.payload, { sdkVersion: SDK_VERSION });
  assert.equal(targetOrigin, '*', 'before the shell is known');
  w.deliver(replyTo(message, { ok: true, data: START }));
  const info = await p;
  assert.equal(info.alias, '연습생 1');
  assert.ok(Object.isFrozen(info));
  assert.equal(sdk.ready(), sdk.ready(), 'ready() is idempotent');
  await sdk.saveState({ a: 1 }).catch(() => {});
  assert.equal(w.sent.at(-1).targetOrigin, SHELL_ORIGIN, 'later messages go only to the pinned shell origin');
});

test('message ids are unique and replies match on id only', async () => {
  const { w, sdk } = await readySdk();
  const a = sdk.saveState({ n: 1 });
  const b = sdk.loadState();
  const [ma, mb] = w.sent.slice(-2).map((s) => s.message);
  assert.notEqual(ma.id, mb.id);
  w.deliver(replyTo(mb, { ok: true, data: { state: { n: 9 } } }));
  assert.deepEqual(await b, { n: 9 });
  w.deliver(replyTo(ma, { ok: true, data: {} }));
  await a;
});

test('requests time out with code TIMEOUT', async () => {
  const { sdk } = setup({ readyTimeoutMs: 20 });
  await assert.rejects(sdk.ready(), (err) => err.code === 'TIMEOUT');
  const s2 = await readySdk(START, { timeoutMs: 20 });
  await assert.rejects(s2.sdk.saveState({}), { code: 'TIMEOUT' });
});

test('a failed ready() can be retried', async () => {
  const { w, sdk } = setup({ readyTimeoutMs: 20 });
  await assert.rejects(sdk.ready(), { code: 'TIMEOUT' });
  const p = sdk.ready();
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: START }));
  assert.equal((await p).runId, 'run-1');
});

test('messages from other windows, other origins or other versions are ignored', async () => {
  const { w, sdk } = setup({ readyTimeoutMs: 40 });
  const p = sdk.ready();
  const req = w.sent[0].message;
  w.deliver(replyTo(req, { ok: true, data: START }), { source: {} });
  w.deliver({ ...replyTo(req, { ok: true, data: START }), v: SDK_MAJOR + 1 });
  w.deliver({ ...replyTo(req, { ok: true, data: START }), sdk: 'other' });
  w.deliver(replyTo(req, { ok: true, data: START }), { origin: 'null' });
  await assert.rejects(p, { code: 'TIMEOUT' });

  const s = await readySdk();
  const save = s.sdk.saveState({});
  const m = s.w.sent.at(-1).message;
  s.w.deliver(replyTo(m, { ok: false, error: { code: 'X', message: 'evil' } }), { origin: 'https://evil.example' });
  s.w.deliver(replyTo(m, { ok: true, data: {} }));
  await save;
});

test('shell errors reject with the shell code', async () => {
  const { w, sdk } = await readySdk();
  const p = sdk.submitResult({ score: 1, maxScore: 2, durationMs: 5 });
  w.deliver(replyTo(w.sent.at(-1).message, { ok: false, error: { code: 'TOKEN_EXPIRED', message: 'expired' } }));
  await assert.rejects(p, { code: 'TOKEN_EXPIRED' });
});

test('calls before ready() and undeclared permissions are refused locally', async () => {
  const { w, sdk } = setup();
  await assert.rejects(sdk.saveState({}), { code: 'NOT_READY' });
  assert.equal(w.sent.length, 0);
  const s = await readySdk({ ...START, permissions: ['result'] });
  await assert.rejects(s.sdk.saveState({}), { code: 'PERMISSION_DENIED' });
  await assert.rejects(s.sdk.loadState(), { code: 'PERMISSION_DENIED' });
  await assert.rejects(s.sdk.reportProgress(0.5), { code: 'PERMISSION_DENIED' });
  assert.equal(s.w.sent.length, 1, 'only ready was sent');
});

test('loadContent and checkAnswer need the content permission and pass the shell answers through', async () => {
  const denied = await readySdk();
  await assert.rejects(denied.sdk.loadContent(), { code: 'PERMISSION_DENIED' });
  await assert.rejects(denied.sdk.checkAnswer('i', 'l', 'r'), { code: 'PERMISSION_DENIED' });
  const { w, sdk } = await readySdk({ ...START, permissions: ['result', 'content'] });
  let p = sdk.loadContent();
  assert.deepEqual(w.sent.at(-1).message.payload, {});
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: { set: null } }));
  assert.equal(await p, null);
  const set = { id: 's', title: 't', items: [] };
  p = sdk.loadContent();
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: { set } }));
  assert.deepEqual(await p, set);
  p = sdk.checkAnswer('item-1', 'lA', 'rB');
  assert.deepEqual(w.sent.at(-1).message.payload, { itemId: 'item-1', leftId: 'lA', rightId: 'rB' });
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: { correct: true } }));
  assert.equal(await p, true);
  p = sdk.checkAnswer('item-1', 'lA', 'rC');
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: { correct: false } }));
  assert.equal(await p, false);
  const sent = w.sent.length;
  await assert.rejects(sdk.checkAnswer('item 1', 'l', 'r'), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.checkAnswer('i', '', 'r'), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.checkAnswer('i', 'l', 'r'.repeat(129)), { code: 'INVALID_PAYLOAD' });
  assert.equal(w.sent.length, sent, 'bad ids never leave the game');
  w.deliver({ sdk: 'thinkgrow', v: 1, id: 's-end', type: 'end', payload: { reason: 'teacher' } });
  await assert.rejects(sdk.checkAnswer('i', 'l', 'r'), { code: 'RUN_ENDED' });
});

test('submitResult: payload checks and once per run', async () => {
  const { w, sdk } = await readySdk();
  await assert.rejects(sdk.submitResult({ score: 5, maxScore: 3, durationMs: 1 }), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.submitResult({ score: 1, maxScore: 0, durationMs: 1 }), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.submitResult({ score: 1, maxScore: 3, durationMs: 1.5 }), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.submitResult({ score: 1, maxScore: 3, durationMs: 1, correct: 4, total: 3 }), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.submitResult({ score: NaN, maxScore: 3, durationMs: 1 }), { code: 'INVALID_PAYLOAD' });
  const p = sdk.submitResult({ score: 2, maxScore: 3, durationMs: 100, correct: 2, total: 3, name: '홍길동' });
  const msg = w.sent.at(-1).message;
  assert.deepEqual(msg.payload, { score: 2, maxScore: 3, durationMs: 100, total: 3, correct: 2 }, 'unknown fields are not sent');
  await assert.rejects(sdk.submitResult({ score: 1, maxScore: 3, durationMs: 1 }), { code: 'ALREADY_SUBMITTED' });
  w.deliver(replyTo(msg, { ok: true, data: { accepted: true } }));
  await p;
  await assert.rejects(sdk.submitResult({ score: 1, maxScore: 3, durationMs: 1 }), { code: 'ALREADY_SUBMITTED' });
});

test('submitResult may be retried after a timeout', async () => {
  const { w, sdk } = await readySdk(START, { timeoutMs: 20 });
  await assert.rejects(sdk.submitResult({ score: 1, maxScore: 3, durationMs: 1 }), { code: 'TIMEOUT' });
  const p = sdk.submitResult({ score: 1, maxScore: 3, durationMs: 1 });
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: {} }));
  await p;
});

test('saveState: 32KB cap and JSON-only values', async () => {
  const { w, sdk } = await readySdk();
  const big = { s: 'x'.repeat(MAX_STATE_BYTES) };
  await assert.rejects(sdk.saveState(big), { code: 'STATE_TOO_LARGE' });
  const korean = { s: '가'.repeat(11000) }; // 33000 bytes as UTF-8, under 32K characters
  await assert.rejects(sdk.saveState(korean), { code: 'STATE_TOO_LARGE' });
  const cyclic = {}; cyclic.self = cyclic;
  await assert.rejects(sdk.saveState(cyclic), { code: 'INVALID_STATE' });
  await assert.rejects(sdk.saveState(() => 1), { code: 'INVALID_STATE' });
  const fits = { s: 'x'.repeat(MAX_STATE_BYTES - 20) };
  assert.ok(jsonByteLength(fits) <= MAX_STATE_BYTES);
  const p = sdk.saveState(fits);
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: {} }));
  await p;
});

test('loadState returns null when nothing was saved', async () => {
  const { w, sdk } = await readySdk();
  const p = sdk.loadState();
  assert.deepEqual(w.sent.at(-1).message.payload, {});
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: { state: null } }));
  assert.equal(await p, null);
});

test('reportProgress: range check and at most one message per interval (latest wins)', async () => {
  const { w, sdk } = await readySdk(START, { progressIntervalMs: 40 });
  await assert.rejects(sdk.reportProgress(1.5), { code: 'INVALID_PAYLOAD' });
  await assert.rejects(sdk.reportProgress(0.5, 'x'.repeat(65)), { code: 'INVALID_PAYLOAD' });
  const before = w.sent.length;
  const first = sdk.reportProgress(0.1, 'a');
  const second = sdk.reportProgress(0.2, 'b');
  const third = sdk.reportProgress(0.3, 'c');
  assert.equal(w.sent.length, before + 1, 'first one goes out at once');
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: {} }));
  await first;
  await new Promise((r) => setTimeout(r, 60));
  assert.equal(w.sent.length, before + 2, 'the next two are merged into one');
  assert.deepEqual(w.sent.at(-1).message.payload, { value: 0.3, stage: 'c' });
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: {} }));
  await Promise.all([second, third]);
});

test('pause, resume and end reach the handlers; unsubscribe works', async () => {
  const { w, sdk } = await readySdk();
  const seen = [];
  const off = sdk.onPause(() => seen.push('pause'));
  sdk.onResume(() => seen.push('resume'));
  sdk.onEnd((p) => seen.push(`end:${p.reason}`));
  sdk.onEnd(() => { throw new Error('a broken handler'); });
  const ev = (type, payload = {}) => ({ sdk: 'thinkgrow', v: 1, id: `s-${type}`, type, payload });
  w.deliver(ev('pause'));
  assert.equal(sdk.paused, true);
  w.deliver(ev('resume'));
  off();
  w.deliver(ev('pause'));
  w.deliver(ev('end', { reason: 'teacher' }));
  assert.deepEqual(seen, ['pause', 'resume', 'end:teacher']);
  assert.equal(sdk.ended, true);
  assert.throws(() => sdk.onPause('nope'), { code: 'INVALID_HANDLER' });
});

test('events before ready() are ignored (shell origin not yet known)', () => {
  const { w, sdk } = setup();
  const seen = [];
  sdk.onPause(() => seen.push(1));
  w.deliver({ sdk: 'thinkgrow', v: 1, id: 's1', type: 'pause', payload: {} });
  assert.deepEqual(seen, []);
  sdk.dispose();
});

test('reportError scrubs personal data and stack traces', async () => {
  const { w, sdk } = await readySdk();
  const err = new Error('student kim@example.com id 2026-1234-5678 at https://x.test/a?token=abc failed');
  err.code = 'LOAD FAIL!';
  const p = sdk.reportError(err, 'level 3 for 010-1234-5678');
  const payload = w.sent.at(-1).message.payload;
  assert.equal(payload.code, 'LOAD_FAIL_');
  assert.ok(!payload.message.includes('kim@example.com'));
  assert.ok(!payload.message.includes('1234'));
  assert.ok(!payload.message.includes('token'));
  assert.ok(!('stack' in payload));
  assert.ok(!payload.where.includes('5678'));
  assert.ok(payload.message.length <= 200);
  w.deliver(replyTo(w.sent.at(-1).message, { ok: true, data: {} }));
  await p;
  assert.equal(scrubText('a\u0000b'), 'a b');
});

test('exit() notifies once without waiting, rejects pending calls and blocks later ones', async () => {
  const { w, sdk } = await readySdk();
  const pending = sdk.saveState({ a: 1 });
  sdk.exit('quit');
  sdk.exit('quit');
  const exits = w.sent.filter((s) => s.message.type === 'exit');
  assert.equal(exits.length, 1);
  assert.deepEqual(exits[0].message.payload, { reason: 'quit' });
  await assert.rejects(pending, { code: 'EXITED' });
  await assert.rejects(sdk.loadState(), { code: 'EXITED' });
  await assert.rejects(sdk.ready(), { code: 'EXITED' });
});

test('createGameSdk refuses to run outside a shell', () => {
  const self = { addEventListener() {}, removeEventListener() {} };
  assert.throws(() => createGameSdk({ self, parent: self }), { code: 'NO_SHELL' });
});

test('MESSAGE_TYPES in the SDK match schema/v1/index.json', () => {
  const index = readJsonFile('sdk/schema/v1/index.json');
  assert.deepEqual(Object.keys(MESSAGE_TYPES).sort(), Object.keys(index.messages).sort());
  for (const [type, spec] of Object.entries(MESSAGE_TYPES)) {
    const i = index.messages[type];
    assert.deepEqual({ from: spec.from, reply: spec.reply, permission: spec.permission },
      { from: i.from, reply: i.reply, permission: i.permission }, type);
  }
});

test('the SDK file has no network, storage, eval or import calls', () => {
  const src = readFileSync(join(ROOT, 'sdk', 'thinkgrow-game-sdk.js'), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
  for (const word of ['fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB',
    'document.cookie', 'eval(', 'new Function', 'import ', 'import(']) {
    assert.ok(!src.includes(word), `SDK must not use ${word}`);
  }
});
