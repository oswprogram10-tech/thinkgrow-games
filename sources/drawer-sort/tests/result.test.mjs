import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCleared, computeResult, countCleared } from '../src/result.js';

const ids = ['A', 'B', 'C', 'D'];

test('empty progress scores 0 of 2 per stage', () => {
  assert.deepEqual(computeResult({}, ids, 1234), { score: 0, maxScore: 8, correct: 0, total: 4, durationMs: 1234 });
  assert.equal(allCleared({}, ids), false);
  assert.equal(countCleared({}, ids), 0);
});

test('some stages cleared', () => {
  const r = computeResult({ A: 1, C: 2 }, ids, 5000);
  assert.deepEqual(r, { score: 3, maxScore: 8, correct: 2, total: 4, durationMs: 5000 });
  assert.equal(allCleared({ A: 1, C: 2 }, ids), false);
});

test('all stages cleared with a mix of 1 and 2 stars', () => {
  const progress = { A: 1, B: 2, C: 2, D: 1 };
  assert.deepEqual(computeResult(progress, ids, 90000), { score: 6, maxScore: 8, correct: 4, total: 4, durationMs: 90000 });
  assert.equal(allCleared(progress, ids), true);
});

test('boundaries: unknown stage ids ignored, stars clamped, odd durations fixed', () => {
  const r = computeResult({ A: 5, B: -1, X: 2, C: Number.NaN }, ids, -10);
  assert.deepEqual(r, { score: 2, maxScore: 8, correct: 1, total: 4, durationMs: 0 });
  assert.equal(computeResult({}, ids, 9e9).durationMs, 86400000);
  assert.equal(computeResult({}, ids, 12.6).durationMs, 13);
  assert.equal(allCleared({}, [], 0), false);
});
