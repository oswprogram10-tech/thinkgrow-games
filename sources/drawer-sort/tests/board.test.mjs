import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accepts, firstFreeSlot, initialItems, isStageCleared, placeInContainer, requiredItems, starsFor, unplace } from '../src/board.js';

const box = (slot_id, tag, capacity) => ({ slot_id, label: slot_id, accept_tags: [tag], capacity });
const item = (item_id, tag, sub_tag) => ({ item_id, name: item_id, tag, sub_tag });
const stage = {
  containers: [box('A', 'a', 2), box('B', 'b', 1)],
  items: [item('a1', 'a'), item('a2', 'a'), item('b1', 'x', 'b'), item('trap', 'z')],
};

test('accepts by tag, sub_tag and wildcard; distractors are not required', () => {
  assert.equal(accepts(stage.containers[0], stage.items[0]), true);
  assert.equal(accepts(stage.containers[1], stage.items[2]), true, 'sub_tag');
  assert.equal(accepts(stage.containers[0], stage.items[2]), false);
  assert.equal(accepts({ accept_tags: ['*'] }, stage.items[3]), true);
  assert.deepEqual(requiredItems(stage).map((i) => i.item_id), ['a1', 'a2', 'b1']);
});

test('every item starts on the workbench', () => {
  const s = initialItems(stage);
  assert.deepEqual(Object.keys(s), ['a1', 'a2', 'b1', 'trap']);
  for (const v of Object.values(s)) assert.deepEqual(v, { item_id: v.item_id, slot_id: null, slot_index: null, is_snapped: false });
});

test('placing: wrong drawer, full drawer, the first free slot, and back to the workbench', () => {
  let s = initialItems(stage);
  assert.equal(placeInContainer(s, stage, 'a1', stage.containers[1]).outcome, 'wrong');
  let r = placeInContainer(s, stage, 'a1', stage.containers[0]);
  assert.equal(r.outcome, 'snapped');
  s = r.next;
  assert.equal(s.a1.slot_index, 0);
  s = placeInContainer(s, stage, 'a2', stage.containers[0]).next;
  assert.equal(s.a2.slot_index, 1);
  // Picking up the first item and dropping it back puts it in its own (now free) slot, not on top of a2.
  r = placeInContainer(s, stage, 'a1', stage.containers[0]);
  assert.equal(r.next.a1.slot_index, 0);
  // A third 'a' item would not fit.
  const stage2 = { ...stage, items: [...stage.items, item('extra', 'a')] };
  const full = { ...s, extra: { item_id: 'extra', slot_id: null, slot_index: null, is_snapped: false } };
  assert.equal(placeInContainer(full, stage2, 'extra', stage.containers[0]).outcome, 'full');
  assert.equal(firstFreeSlot(s, stage.containers[0]), -1);
  assert.equal(firstFreeSlot(s, stage.containers[0], 'a1'), 0);
  // Back to the workbench frees the slot.
  const back = unplace(s, 'a1');
  assert.deepEqual(back.a1, { item_id: 'a1', slot_id: null, slot_index: null, is_snapped: false });
  assert.equal(firstFreeSlot(back, stage.containers[0]), 0);
  assert.equal(unplace(s, 'nope'), s);
});

test('a stage is cleared when every required item is in a drawer; stars come from wrong drops', () => {
  let s = initialItems(stage);
  assert.equal(isStageCleared(stage, s), false);
  for (const [id, c] of [['a1', 0], ['a2', 0], ['b1', 1]]) s = placeInContainer(s, stage, id, stage.containers[c]).next;
  assert.equal(isStageCleared(stage, s), true, 'the distractor stays out');
  assert.equal(isStageCleared({ containers: [], items: [] }, {}), false);
  assert.equal(starsFor(0), 2);
  assert.equal(starsFor(1), 1);
  assert.equal(starsFor(7), 1);
});
