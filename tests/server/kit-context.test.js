import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { readContext, requireContext, cleanName } = require('../../server-kit/context.js');

const FULL = { actor_id: 'a1', role: 'student', game_id: 'tg-x', class_id: 'c1', room_code: 'R1', run_id: 'run-1', version: '1.0.0', display_name: '김하늘' };
const encode = (value) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url');
const req = (header) => ({ headers: header === undefined ? {} : { 'x-thinkgrow-context': header } });

test('context: a valid header gives the caller, Korean names survive', () => {
  const ctx = readContext(req(encode(FULL)));
  assert.deepEqual({ ...ctx }, FULL);
  assert.equal(ctx.display_name, '김하늘');
  assert.ok(Object.isFrozen(ctx));
});

test('context: missing, broken or incomplete headers give null', () => {
  assert.equal(readContext(req()), null);
  assert.equal(readContext(req('')), null);
  assert.equal(readContext(req('!!!not base64!!!')), null);
  assert.equal(readContext(req(Buffer.from('not json').toString('base64url'))), null);
  assert.equal(readContext(req(encode([1, 2]))), null);
  assert.equal(readContext(req(encode('text'))), null);
  assert.equal(readContext(req(encode(null))), null);
  for (const key of ['actor_id', 'role', 'game_id', 'class_id', 'room_code', 'run_id', 'version']) {
    const broken = { ...FULL };
    delete broken[key];
    assert.equal(readContext(req(encode(broken))), null, `without ${key}`);
    assert.equal(readContext(req(encode({ ...FULL, [key]: '' }))), null, `empty ${key}`);
    assert.equal(readContext(req(encode({ ...FULL, [key]: 5 }))), null, `number ${key}`);
  }
  assert.equal(readContext(req(encode({ ...FULL, role: 'admin' }))), null, 'role is teacher or student only');
  assert.equal(readContext(req(encode({ ...FULL, class_id: 'x'.repeat(201) }))), null, 'field too long');
  assert.equal(readContext(req('A'.repeat(5000))), null, 'header too long');
  assert.equal(readContext({ headers: { 'x-thinkgrow-context': [encode(FULL)] } }), null, 'repeated header');
  assert.equal(readContext(null), null);
});

test('context: display_name is optional, cleaned and cut at 40 characters', () => {
  const noName = { ...FULL };
  delete noName.display_name;
  assert.equal(readContext(req(encode(noName))).display_name, '플레이어');
  assert.equal(readContext(req(encode({ ...FULL, display_name: 'a\u0001b\u0007c\n d' }))).display_name, 'abc d');
  assert.equal(readContext(req(encode({ ...FULL, display_name: '   ' }))).display_name, '플레이어');
  assert.equal(readContext(req(encode({ ...FULL, display_name: 7 }))).display_name, '플레이어');
  const long = '가'.repeat(60);
  assert.equal([...readContext(req(encode({ ...FULL, display_name: long }))).display_name].length, 40);
  assert.equal(cleanName('x y'), 'xy');
});

test('context: unknown fields are dropped', () => {
  const ctx = readContext(req(encode({ ...FULL, extra: 'x', __proto__: { a: 1 } })));
  assert.equal('extra' in ctx, false);
});

test('context: requireContext writes 403 JSON and returns null', () => {
  let status; let body;
  const res = { writeHead(s) { status = s; }, end(b) { body = b; } };
  assert.equal(requireContext(req(), res), null);
  assert.equal(status, 403);
  assert.equal(JSON.parse(body.toString()).error, 'forbidden');
  const ok = requireContext(req(encode(FULL)), { writeHead() { throw new Error('should not write'); }, end() {} });
  assert.equal(ok.class_id, 'c1');
});
