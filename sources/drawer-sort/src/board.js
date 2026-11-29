// Pure board rules: which drawer takes an item, which slot it goes in, when a stage is done and how many
// stars it earns. Layout is CSS (no coordinates). Plain JS (see board.d.ts) so `node --test` runs it without a build.

/** True when the drawer takes the item (by tag, sub_tag or the '*' wildcard). */
export function accepts(container, item) {
  const tags = container.accept_tags;
  return tags.includes('*') || tags.includes(item.tag) || (!!item.sub_tag && tags.includes(item.sub_tag));
}

/** Items that some drawer takes. Items no drawer takes are distractors and never needed for a clear. */
export function requiredItems(stage) {
  return stage.items.filter((item) => stage.containers.some((c) => accepts(c, item)));
}

/** Every item on the workbench. */
export function initialItems(stage) {
  const out = {};
  for (const item of stage.items) out[item.item_id] = { item_id: item.item_id, slot_id: null, slot_index: null, is_snapped: false };
  return out;
}

/** First empty slot index of a drawer, or -1 when it is full. `exceptId` is the item being moved. */
export function firstFreeSlot(itemsState, container, exceptId) {
  const used = new Set();
  for (const s of Object.values(itemsState)) {
    if (s.item_id !== exceptId && s.slot_id === container.slot_id && Number.isInteger(s.slot_index)) used.add(s.slot_index);
  }
  for (let i = 0; i < container.capacity; i += 1) if (!used.has(i)) return i;
  return -1;
}

/**
 * Try to put an item into a drawer.
 * @returns {{ outcome: 'snapped' | 'wrong' | 'full', next?: object }} `next` is the new items state when snapped.
 */
export function placeInContainer(itemsState, stage, itemId, container) {
  const item = stage.items.find((i) => i.item_id === itemId);
  const current = itemsState[itemId];
  if (!item || !current) return { outcome: 'wrong' };
  if (!accepts(container, item)) return { outcome: 'wrong' };
  const index = firstFreeSlot(itemsState, container, itemId);
  if (index < 0) return { outcome: 'full' };
  return {
    outcome: 'snapped',
    next: { ...itemsState, [itemId]: { ...current, slot_id: container.slot_id, slot_index: index, is_snapped: true } },
  };
}

/** Back to the workbench. */
export function unplace(itemsState, itemId) {
  const current = itemsState[itemId];
  if (!current) return itemsState;
  return { ...itemsState, [itemId]: { ...current, slot_id: null, slot_index: null, is_snapped: false } };
}

/** Every required item sits in a drawer. */
export function isStageCleared(stage, itemsState) {
  const req = requiredItems(stage);
  return req.length > 0 && req.every((item) => itemsState[item.item_id]?.is_snapped === true);
}

/** ★2 for a clear without a single wrong drop, otherwise ★1. */
export function starsFor(wrongDrops) {
  return wrongDrops === 0 ? 2 : 1;
}
