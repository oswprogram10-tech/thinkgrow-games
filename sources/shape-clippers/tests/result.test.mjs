import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allCleared, computeResult, countCleared } from '../src/result.js';

const ids = ['1-1', '1-2', '2-1', '2-2'];

test('nothing cleared scores 0 of the stage count', () => {
  assert.deepEqual(computeResult(new Set(), ids, 1234), { score: 0, maxScore: 4, correct: 0, total: 4, durationMs: 1234 });
  assert.equal(allCleared([], ids), false);
});

test('some stages cleared', () => {
  assert.deepEqual(computeResult(['1-1', '2-1'], ids, 5000), { score: 2, maxScore: 4, correct: 2, total: 4, durationMs: 5000 });
  assert.equal(countCleared(new Set(['1-2']), ids), 1);
  assert.equal(allCleared(['1-1', '2-1'], ids), false);
});

test('all stages cleared', () => {
  assert.deepEqual(computeResult(new Set(ids), ids, 90000), { score: 4, maxScore: 4, correct: 4, total: 4, durationMs: 90000 });
  assert.equal(allCleared(ids, ids), true);
});

test('boundaries: unknown and repeated ids ignored, odd durations fixed', () => {
  assert.equal(computeResult(['1-1', '1-1', 'X'], ids, -10).score, 1);
  assert.equal(computeResult(['1-1', '1-1', 'X'], ids, -10).durationMs, 0);
  assert.equal(computeResult([], ids, 9e9).durationMs, 86400000);
  assert.equal(computeResult([], ids, 12.6).durationMs, 13);
  assert.equal(computeResult(undefined, ids, Number.NaN).durationMs, 0);
  assert.equal(allCleared(['a'], []), false);
});
