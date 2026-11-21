// The dev shell's message rules (tools/dev-shell/shell-core.js), which the app
// shell (stage S2/R) is expected to follow too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGameSdk } from '../sdk/thinkgrow-game-sdk.js';
import { EXAMPLE_MANIFEST, fakeWindows, makeCore, wireToCore } from './helpers.js';

const m = (type, payload = {}, extra = {}) => ({ sdk: 'thinkgrow', v: 1, id: `g-${type}-${Math.random().toString(36).slice(2, 7)}`, type, payload, ...extra });

async function readyCore(options) {
  const core = await makeCore(options);
  const r = core.receive(m('ready', { sdkVersion: '1.0.0' }));
  assert.equal(r.accepted, true);
  return core;
}

const code = (r) => r.reply?.payload?.error?.code ?? r.code;

test('ready returns start info with the manifest permissions and no personal data', async () => {
  const core = await makeCore();
  const request = m('ready', { sdkVersion: '1.0.0' });
  const r = core.receive(request);
  assert.equal(r.reply.id, request.id);
  assert.equal(r.reply.type, 'reply');
  assert.equal(r.reply.v, 1);
  assert.deepEqual(r.reply.payload.data.permissions, ['result', 'progress', 'save']);
  assert.equal(r.reply.payload.data.gameId, 'example-sums');
});

test('not ThinkGrow messages are ignored', async () => {
  const core = await makeCore();
  for (const data of [null, 'hi', [], { type: 'ready' }, { sdk: 'other', v: 1 }]) {
    assert.equal(core.receive(data).ignored, true);
  }
});

test('rejects: unsupported major, broken envelope, unknown or shell-only type, bad payload', async () => {
  const core = await readyCore();
  assert.equal(code(core.receive(m('ready', { sdkVersion: '1.0.0' }, { v: 2 }))), 'VERSION_UNSUPPORTED');
  assert.equal(code(core.receive(m('ready', { sdkVersion: '1.0.0' }, { v: 0 }))), 'VERSION_UNSUPPORTED');
  assert.equal(code(core.receive(m('ready', { sdkVersion: '1.0.0' }, { extra: true }))), 'INVALID_MESSAGE');
  const noId = core.receive({ sdk: 'thinkgrow', v: 1, type: 'ready', payload: {} });
  assert.equal(noId.reply, null, 'no id, no reply');
  assert.equal(noId.accepted, false);
  assert.equal(code(core.receive(m('teleport'))), 'UNKNOWN_TYPE');
  assert.equal(code(core.receive(m('pause'))), 'UNKNOWN_TYPE', 'a game cannot send shell events');
  assert.equal(code(core.receive(m('reply', { ok: true }))), 'UNKNOWN_TYPE');
  assert.equal(code(core.receive(m('progress', { value: 2 }))), 'INVALID_PAYLOAD');
  assert.equal(code(core.receive(m('result', { score: 1, maxScore: 10, durationMs: 1, name: '김' }))), 'INVALID_PAYLOAD');
});

test('nothing but ready before ready', async () => {
  const core = await makeCore();
  assert.equal(code(core.receive(m('load'))), 'NOT_READY');
  assert.equal(code(core.receive(m('result', { score: 1, maxScore: 2, durationMs: 1 }))), 'NOT_READY');
});

test('undeclared permissions are refused', async () => {
  const core = await readyCore({ manifest: { ...EXAMPLE_MANIFEST, permissions: ['progress'] } });
  assert.equal(code(core.receive(m('result', { score: 1, maxScore: 2, durationMs: 1 }))), 'PERMISSION_DENIED');
  assert.equal(code(core.receive(m('save', { state: 1 }))), 'PERMISSION_DENIED');
  assert.equal(code(core.receive(m('load'))), 'PERMISSION_DENIED');
  assert.equal(core.receive(m('progress', { value: 0.2 })).accepted, true);
});

test('result: once per run, score <= maxScore, correct <= total', async () => {
  const core = await readyCore();
  assert.equal(code(core.receive(m('result', { score: 11, maxScore: 10, durationMs: 1 }))), 'INVALID_PAYLOAD');
  assert.equal(code(core.receive(m('result', { score: 1, maxScore: 10, durationMs: 1, correct: 5, total: 4 }))), 'INVALID_PAYLOAD');
  assert.equal(core.receive(m('result', { score: 7, maxScore: 10, durationMs: 1 })).accepted, true);
  assert.equal(code(core.receive(m('result', { score: 8, maxScore: 10, durationMs: 1 }))), 'ALREADY_SUBMITTED');
  assert.equal(core.state.result.score, 7);
});

test('progress is rate limited to about once per second', async () => {
  let t = 1000;
  const core = await readyCore({ now: () => t });
  assert.equal(core.receive(m('progress', { value: 0.1 })).accepted, true);
  t += 200;
  assert.equal(code(core.receive(m('progress', { value: 0.2 }))), 'RATE_LIMITED');
  t += 800;
  assert.equal(core.receive(m('progress', { value: 0.3 })).accepted, true);
});

test('save/load round trip and the 32KB limit', async () => {
  const core = await readyCore();
  assert.equal(core.receive(m('load')).reply.payload.data.state, null);
  core.receive(m('save', { state: { level: 3 } }));
  assert.deepEqual(core.receive(m('load')).reply.payload.data.state, { level: 3 });
  assert.equal(code(core.receive(m('save', { state: 'x'.repeat(33000) }))), 'INVALID_PAYLOAD');
});

test('after end: no more progress or saves; after exit: nothing', async () => {
  const core = await readyCore();
  const ev = core.event('end', { reason: 'teacher' });
  assert.equal(ev.type, 'end');
  assert.equal(code(core.receive(m('progress', { value: 0.5 }))), 'RUN_ENDED');
  assert.equal(code(core.receive(m('save', { state: 1 }))), 'RUN_ENDED');
  assert.equal(core.receive(m('result', { score: 1, maxScore: 2, durationMs: 1 })).accepted, true, 'a final result is still taken');
  const exit = core.receive(m('exit', { reason: 'completed' }));
  assert.equal(exit.reply, null);
  assert.equal(exit.action, 'exit');
  assert.equal(code(core.receive(m('load'))), 'EXITED');
  assert.throws(() => core.event('end', { reason: 'nope' }), /invalid end event/);
});

test('error reports are capped per run', async () => {
  const core = await readyCore();
  for (let i = 0; i < 20; i += 1) assert.equal(core.receive(m('error', { code: 'E', message: `${i}` })).accepted, true);
  assert.equal(code(core.receive(m('error', { code: 'E', message: 'x' }))), 'RATE_LIMITED');
});

const CONTENT = { id: 'set-1', title: '3단원 낱말', items: [
  { id: 'p1', title: '과학', pairs: [{ left: '자석', right: '철을 끌어당기는 물체' }, { left: '증발', right: '물이 수증기로 날아가는 현상' }] },
] };
const WITH_CONTENT = { ...EXAMPLE_MANIFEST, permissions: ['result', 'content'] };

test('content: null without a set, the set without answers with one, permission checked', async () => {
  assert.equal(code((await readyCore()).receive(m('content'))), 'PERMISSION_DENIED');
  const none = await readyCore({ manifest: WITH_CONTENT });
  assert.deepEqual(none.receive(m('content')).reply.payload.data, { set: null });
  const core = await readyCore({ manifest: WITH_CONTENT, content: CONTENT });
  const { set } = core.receive(m('content')).reply.payload.data;
  assert.equal(set.items.length, 1);
  const [item] = set.items;
  assert.equal(item.type, 'matching');
  assert.equal(item.pairCount, 2);
  assert.deepEqual(item.left.map((c) => c.text).sort(), ['자석', '증발']);
  assert.ok(!JSON.stringify(set).includes('pairs'), 'no answer key in the projection');
  const suffix = (id) => id.slice(1);
  for (const l of item.left) for (const r of item.right) assert.notEqual(suffix(l.id), suffix(r.id), 'ids do not pair up by name');
});

test('check: right and wrong pairs, unknown items, and nothing after the end', async () => {
  const core = await readyCore({ manifest: WITH_CONTENT, content: CONTENT });
  const { set: { items: [item] } } = core.receive(m('content')).reply.payload.data;
  const left = Object.fromEntries(item.left.map((c) => [c.text, c.id]));
  const right = Object.fromEntries(item.right.map((c) => [c.text, c.id]));
  const ask = (l, r, itemId = 'p1') => core.receive(m('check', { itemId, leftId: l, rightId: r }));
  assert.deepEqual(ask(left['자석'], right['철을 끌어당기는 물체']).reply.payload.data, { correct: true });
  assert.deepEqual(ask(left['자석'], right['물이 수증기로 날아가는 현상']).reply.payload.data, { correct: false });
  assert.equal(code(ask(left['자석'], right['철을 끌어당기는 물체'], 'p9')), 'UNKNOWN_ITEM');
  assert.deepEqual(core.state.checks.map((c) => c.correct), [true, false]);
  core.event('end', { reason: 'teacher' });
  assert.equal(code(ask(left['증발'], right['물이 수증기로 날아가는 현상'])), 'RUN_ENDED');
});

test('SDK and shell-core talk end to end', async () => {
  const core = await makeCore({ minProgressGapMs: 0 });
  const w = wireToCore(core, fakeWindows());
  const seen = [];
  const sdk = createGameSdk({ self: w.self, parent: w.parent, timeoutMs: 500, progressIntervalMs: 0 });
  sdk.onPause(() => seen.push('pause'));
  const info = await sdk.ready();
  assert.equal(info.runId, 'run-1');
  assert.equal(await sdk.loadState(), null);
  await sdk.saveState({ index: 2 });
  assert.deepEqual(await sdk.loadState(), { index: 2 });
  await sdk.reportProgress(0.4, 'q2');
  assert.deepEqual(await sdk.submitResult({ score: 40, maxScore: 100, durationMs: 900, correct: 2, total: 5 }), { accepted: true });
  await sdk.reportError(new Error('x'));
  w.deliver(core.event('pause'));
  assert.deepEqual(seen, ['pause']);
  sdk.exit();
  assert.equal(core.state.exited, true);
  assert.equal(w.log.filter((r) => !r.accepted).length, 0, 'the shell accepted every SDK message');
});
