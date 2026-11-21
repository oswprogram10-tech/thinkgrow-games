import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accepts, findTargetContainer, firstFreeSlot, isStageCleared, placeInContainer, requiredItems, slotPosition, starsFor } from '../src/board.js';

const box = (slot_id, tag, capacity, x) => ({ slot_id, label: slot_id, accept_tags: [tag], capacity, pos: [x, 800], width: 300, height: 200 });
const item = (item_id, tag, sub_tag) => ({ item_id, name: item_id, tag, sub_tag, init_pos: [0, 0] });
const stage = {
  containers: [box('A', 'a', 2, 400), box('B', 'b', 1, 1000)],
  items: [item('a1', 'a'), item('a2', 'a'), item('b1', 'x', 'b'), item('trap', 'z')],
};
const loose = (id) => ({ item_id: id, x: 0, y: 0, rotation: 0, slot_id: null, slot_index: null, is_snapped: false });
const start = () => Object.fromEntries(stage.items.map((i) => [i.item_id, loose(i.item_id)]));

test('accepts by tag, sub_tag and wildcard; distractors are not required', () => {
  assert.equal(accepts(stage.containers[0], stage.items[0]), true);
  assert.equal(accepts(stage.containers[1], stage.items[2]), true, 'sub_tag');
  assert.equal(accepts(stage.containers[0], stage.items[2]), false);
  assert.equal(accepts({ accept_tags: ['*'] }, stage.items[3]), true);
  assert.deepEqual(requiredItems(stage).map((i) => i.item_id), ['a1', 'a2', 'b1']);
});

test('drop target: inside a drawer (with margin) or none', () => {
  assert.equal(findTargetContainer(stage, 400, 800).slot_id, 'A');
  assert.equal(findTargetContainer(stage, 400 + 150 + 40, 800).slot_id, 'A', 'within the 45px margin');
  assert.equal(findTargetContainer(stage, 400 + 150 + 50, 800), null);
  assert.equal(findTargetContainer(stage, 700, 300), null);
});

test('placing: wrong drawer, full drawer, and the first free slot', () => {
  let s = start();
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
  assert.notEqual(r.next.a1.x, r.next.a2.x);
  // A third 'a' item would not fit.
  const full = { ...s, extra: loose('extra') };
  const stage2 = { ...stage, items: [...stage.items, item('extra', 'a')] };
  assert.equal(placeInContainer(full, stage2, 'extra', stage.containers[0]).outcome, 'full');
  assert.equal(firstFreeSlot(s, stage.containers[0]), -1);
  assert.equal(firstFreeSlot(s, stage.containers[0], 'a1'), 0);
});

test('slot positions are spread inside the drawer', () => {
  const wide = { ...box('C', 'c', 3, 960), width: 440 };
  assert.deepEqual([0, 1, 2].map((i) => slotPosition(wide, i).x), [840, 960, 1080]);
  const narrow = box('N', 'n', 3, 960); // 300px: slots move closer together
  assert.deepEqual([0, 1, 2].map((i) => slotPosition(narrow, i).x), [870, 960, 1050]);
  assert.deepEqual(slotPosition(box('D', 'd', 1, 500), 0), { x: 500, y: 815 });
});

test('a stage is cleared when every required item is in a drawer; stars come from wrong drops', () => {
  let s = start();
  assert.equal(isStageCleared(stage, s), false);
  for (const [id, c] of [['a1', 0], ['a2', 0], ['b1', 1]]) s = placeInContainer(s, stage, id, stage.containers[c]).next;
  assert.equal(isStageCleared(stage, s), true, 'the distractor stays out');
  assert.equal(isStageCleared({ containers: [], items: [] }, {}), false);
  assert.equal(starsFor(0), 2);
  assert.equal(starsFor(1), 1);
  assert.equal(starsFor(7), 1);
});
