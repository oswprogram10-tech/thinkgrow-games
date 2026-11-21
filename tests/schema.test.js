import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { assertSupportedSchema, validate } from '../sdk/schema/validate.js';
import { createGameSdk } from '../sdk/thinkgrow-game-sdk.js';
import { MANIFEST_SCHEMA } from '../tools/lib/manifest.js';
import { fakeWindows, readJsonFile, replyTo, ROOT, schemaSets } from './helpers.js';

const DIR = join(ROOT, 'sdk', 'schema', 'v1');
const index = readJsonFile('sdk/schema/v1/index.json');
const schema = (name) => readJsonFile(`sdk/schema/v1/${name}`);
const msg = (type, payload, extra = {}) => ({ sdk: 'thinkgrow', v: 1, id: 'g1-abc', type, payload, ...extra });

test('every schema file uses only keywords the validator implements', () => {
  for (const name of readdirSync(DIR).filter((n) => n.endsWith('.schema.json'))) {
    assert.doesNotThrow(() => assertSupportedSchema(schema(name)), name);
  }
  assertSupportedSchema(MANIFEST_SCHEMA);
  assert.throws(() => assertSupportedSchema({ type: 'object', $ref: '#/x' }), /unsupported schema keyword "\$ref"/);
});

test('index.json lists every message type with its schema file, and every file is listed', () => {
  const files = new Set(readdirSync(DIR).filter((n) => n.endsWith('.schema.json')));
  const listed = new Set([index.envelope]);
  for (const [type, spec] of Object.entries(index.messages)) {
    assert.equal(spec.schema, `${type}.schema.json`);
    assert.ok(files.has(spec.schema), spec.schema);
    listed.add(spec.schema);
    if (spec.replyData) { assert.ok(files.has(spec.replyData), spec.replyData); listed.add(spec.replyData); }
    assert.equal(spec.reply, spec.from === 'game' && type !== 'exit', `${type}: requests from the game expect replies, except exit`);
  }
  assert.deepEqual([...files].sort(), [...listed].sort());
});

test('valid messages pass their schema', () => {
  const ok = {
    ready: msg('ready', { sdkVersion: '1.0.0' }),
    progress: msg('progress', { value: 0.5, stage: 'q3' }),
    result: msg('result', { score: 80, maxScore: 100, durationMs: 1234, correct: 4, total: 5 }),
    save: msg('save', { state: { index: 3, list: [1, 2] } }),
    load: msg('load', {}),
    error: msg('error', { code: 'LOAD_FAIL', message: 'image missing', where: 'boot' }),
    exit: msg('exit', { reason: 'completed' }),
    reply: msg('reply', { ok: true, data: { anything: 1 } }),
    pause: msg('pause', {}),
    resume: msg('resume', {}),
    end: msg('end', { reason: 'teacher' }),
    content: msg('content', {}),
    check: msg('check', { itemId: 'item-1', leftId: 'l7x2', rightId: 'r9q4' }),
  };
  for (const [type, m] of Object.entries(ok)) {
    assert.deepEqual(validate(schema(index.messages[type].schema), m), [], type);
    assert.deepEqual(validate(schema(index.envelope), m), [], `${type} envelope`);
  }
  assert.deepEqual(validate(schema('reply.schema.json'), msg('reply', { ok: false, error: { code: 'NOT_READY', message: 'x' } })), []);
});

test('content and check: payload and reply data shapes (no answers in the content set)', () => {
  const bad = [
    msg('check', { itemId: 'i', leftId: 'l' }),
    msg('check', { itemId: 'i', leftId: 'l', rightId: 'x'.repeat(129) }),
    msg('check', { itemId: 'i', leftId: 'l', rightId: 'r', extra: 1 }),
    msg('content', { setId: 'mine' }),
  ];
  for (const m of bad) assert.notDeepEqual(validate(schema(`${m.type}.schema.json`), m), [], JSON.stringify(m.payload));
  const data = schema('content-data.schema.json');
  const card = (id, text) => ({ id, text });
  const item = { id: 'p1', type: 'matching', title: '낱말', pairCount: 2, left: [card('a', '자석'), card('b', '증발')], right: [card('c', '철을 끌어당김'), card('d', '물이 날아감')] };
  assert.deepEqual(validate(data, { set: null }), []);
  assert.deepEqual(validate(data, { set: { id: 's1', title: '3단원', items: [item] } }), []);
  assert.notDeepEqual(validate(data, { set: { id: 's1', title: 't', items: [{ ...item, pairs: [['a', 'c']] }] } }), [], 'answers cannot ride along');
  assert.notDeepEqual(validate(data, { set: { id: 's1', title: 't', items: [{ ...item, left: [card('a', 'x')] }] } }), [], 'at least two cards a side');
  assert.notDeepEqual(validate(data, {}), []);
  const { pairCount, ...noCount } = item;
  assert.notDeepEqual(validate(data, { set: { id: 's1', title: 't', items: [noCount] } }), [], 'pairCount is required');
  assert.deepEqual(validate(schema('check-data.schema.json'), { correct: false }), []);
  assert.notDeepEqual(validate(schema('check-data.schema.json'), { correct: 'yes' }), []);
});

test('bad messages are rejected', () => {
  const bad = [
    ['ready.schema.json', msg('ready', { sdkVersion: '1.0.0' }, { sdk: 'other' })],
    ['ready.schema.json', msg('ready', { sdkVersion: '1.0.0' }, { v: 2 })],
    ['ready.schema.json', msg('ready', { sdkVersion: '1.0.0' }, { id: 'bad id!' })],
    ['ready.schema.json', msg('ready', { sdkVersion: '1.0.0' }, { extra: 1 })],
    ['ready.schema.json', msg('ready', { sdkVersion: 'one' })],
    ['progress.schema.json', msg('progress', { value: 1.01 })],
    ['progress.schema.json', msg('progress', { value: 0.3, stage: 'x'.repeat(65) })],
    ['progress.schema.json', msg('progress', { value: '0.3' })],
    ['result.schema.json', msg('result', { score: 1, maxScore: 0, durationMs: 1 })],
    ['result.schema.json', msg('result', { score: -1, maxScore: 10, durationMs: 1 })],
    ['result.schema.json', msg('result', { score: 1, maxScore: 10, durationMs: 1.5 })],
    ['result.schema.json', msg('result', { score: 1, maxScore: 10 })],
    ['result.schema.json', msg('result', { score: 1, maxScore: 10, durationMs: 1, studentName: '홍길동' })],
    ['save.schema.json', msg('save', { state: { s: 'x'.repeat(32 * 1024) } })],
    ['save.schema.json', msg('save', {})],
    ['load.schema.json', msg('load', { key: 'x' })],
    ['error.schema.json', msg('error', { code: 'has space', message: 'x' })],
    ['error.schema.json', msg('error', { code: 'X', message: 'x'.repeat(201) })],
    ['exit.schema.json', msg('exit', { reason: 'boom' })],
    ['reply.schema.json', msg('reply', { ok: true, error: { code: 'X', message: 'y' } })],
    ['reply.schema.json', msg('reply', { ok: false })],
    ['end.schema.json', msg('end', { reason: 'whatever' })],
    ['envelope.schema.json', msg('ready', [])],
    ['envelope.schema.json', { ...msg('ready', {}), payload: { big: 'x'.repeat(70000) } }],
  ];
  for (const [file, m] of bad) assert.notDeepEqual(validate(schema(file), m), [], `${file}: ${JSON.stringify(m).slice(0, 90)}`);
});

test('start info: no personal fields allowed', () => {
  const s = schema('start-info.schema.json');
  const good = { runId: 'r1', alias: '연습생 3', lang: 'ko', mode: 'play', config: { level: 2 }, permissions: ['result'] };
  assert.deepEqual(validate(s, good), []);
  for (const extra of [{ studentName: '김OO' }, { email: 'a@b.c' }, { studentNumber: '20231' }]) {
    assert.notDeepEqual(validate(s, { ...good, ...extra }), [], Object.keys(extra)[0]);
  }
  assert.notDeepEqual(validate(s, { ...good, permissions: ['network'] }), []);
  assert.notDeepEqual(validate(s, { ...good, config: { blob: 'x'.repeat(9000) } }), []);
});

test('every message the SDK sends passes its schema', async () => {
  const sets = await schemaSets();
  const w = fakeWindows();
  const sdk = createGameSdk({ self: w.self, parent: w.parent, timeoutMs: 1000, progressIntervalMs: 0 });
  const answer = () => {
    const m = w.sent.at(-1).message;
    const data = m.type === 'ready'
      ? { runId: 'r', alias: 'a', lang: 'ko', mode: 'play', config: {}, permissions: ['result', 'progress', 'save', 'content'] }
      : m.type === 'load' ? { state: null } : m.type === 'content' ? { set: null } : m.type === 'check' ? { correct: true } : {};
    w.deliver(replyTo(m, { ok: true, data }));
  };
  const calls = [
    () => sdk.ready(), () => sdk.reportProgress(0.4, 'a'), () => sdk.saveState({ a: [1, 2, '가'] }),
    () => sdk.loadState(), () => sdk.reportError(new TypeError('x is undefined'), 'main'),
    () => sdk.submitResult({ score: 3, maxScore: 5, durationMs: 10, correct: 3, total: 5 }),
    () => sdk.loadContent(), () => sdk.checkAnswer('item-1', 'l1', 'r1'),
  ];
  for (const call of calls) { const p = call(); answer(); await p; }
  sdk.exit('completed');
  for (const { message } of w.sent) {
    const file = sets[1].index.messages[message.type].schema;
    assert.deepEqual(validate(sets[1].files[file], message), [], message.type);
  }
  assert.equal(w.sent.length, 9);
});

test('validator basics', () => {
  assert.deepEqual(validate({ type: 'integer' }, 3), []);
  assert.notDeepEqual(validate({ type: 'integer' }, 3.5), []);
  assert.deepEqual(validate({ type: 'number' }, 3), []);
  assert.notDeepEqual(validate({ type: 'string', maxLength: 2 }, '가나다'), []);
  assert.deepEqual(validate({ type: 'string', maxLength: 3 }, '가나다'), []);
  assert.notDeepEqual(validate({ type: 'array', uniqueItems: true }, [1, 1]), []);
  assert.notDeepEqual(validate({ oneOf: [{ type: 'number' }, { type: 'integer' }] }, 1), [], 'matches two');
  assert.notDeepEqual(validate({ 'x-maxJsonBytes': 4 }, 'abcd'), [], '"abcd" is 6 bytes');
  assert.notDeepEqual(validate({ 'x-maxJsonBytes': 100 }, undefined), [], 'undefined is not JSON');
  assert.notDeepEqual(validate({ type: 'number' }, Infinity), []);
});
