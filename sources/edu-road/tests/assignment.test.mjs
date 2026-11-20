import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pickStages } from '../src/assignment.js';

const all = ['s1', 's2', 's3', 's4'];

test('no or empty config: every stage, not assigned', () => {
  for (const c of [undefined, null, {}, [], 'x', 3, { stages: [] }, { stages: 'nope' }]) {
    assert.deepEqual(pickStages(c, all), { ids: all, assigned: false }, JSON.stringify(c));
  }
});

test('stages list and single stage, in catalogue order, unknown ids ignored', () => {
  assert.deepEqual(pickStages({ stages: ['s3', 's1', 'zz', 's3', 7] }, all), { ids: ['s1', 's3'], assigned: true });
  assert.deepEqual(pickStages({ stage: 's2' }, all), { ids: ['s2'], assigned: true });
  assert.deepEqual(pickStages({ stages: ['s4'], stage: 's2' }, all), { ids: ['s2', 's4'], assigned: true });
});

test('only unknown ids: falls back to every stage', () => {
  assert.deepEqual(pickStages({ stages: ['stage_sandbox', 'x'] }, all), { ids: all, assigned: false });
});

test('the result is a new array', () => {
  const r = pickStages({}, all);
  r.ids.push('extra');
  assert.equal(all.length, 4);
});
