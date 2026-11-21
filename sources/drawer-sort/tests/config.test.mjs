import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseConfig } from '../src/config.js';

const ALL = ['A', 'B', 'C'];

test('no config: every stage, each stage keeps its own cat', () => {
  assert.deepEqual(parseConfig(undefined, ALL), { stageIds: ALL, cat: null });
  assert.deepEqual(parseConfig({}, ALL), { stageIds: ALL, cat: null });
  assert.deepEqual(parseConfig([], ALL), { stageIds: ALL, cat: null });
  assert.deepEqual(parseConfig('x', ALL), { stageIds: ALL, cat: null });
});

test('stages: known ids in the given order, no duplicates; nothing usable means all', () => {
  assert.deepEqual(parseConfig({ stages: ['C', 'A', 'C', 'Z', 3] }, ALL).stageIds, ['C', 'A']);
  assert.deepEqual(parseConfig({ stages: ['Z'] }, ALL).stageIds, ALL);
  assert.deepEqual(parseConfig({ stages: 'A' }, ALL).stageIds, ALL);
});

test('cat: false turns it off, a number is clamped to 5..120 seconds, anything else is the default', () => {
  assert.equal(parseConfig({ cat: false }, ALL).cat, false);
  assert.equal(parseConfig({ cat: 30 }, ALL).cat, 30);
  assert.equal(parseConfig({ cat: 1 }, ALL).cat, 5);
  assert.equal(parseConfig({ cat: 999 }, ALL).cat, 120);
  assert.equal(parseConfig({ cat: 12.4 }, ALL).cat, 12);
  assert.equal(parseConfig({ cat: true }, ALL).cat, null);
  assert.equal(parseConfig({ cat: Number.NaN }, ALL).cat, null);
  assert.equal(parseConfig({ cat: '10' }, ALL).cat, null);
});
