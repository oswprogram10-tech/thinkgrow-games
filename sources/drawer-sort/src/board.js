// Pure board rules: which drawer takes an item, where it sits, when a stage is done and how many stars it earns.
// Plain JS (see board.d.ts) so `node --test` can run it without a build.

/** Distance (virtual px) around a drawer that still counts as dropping into it. */
export const DROP_MARGIN = 45;

/** True when the drawer takes the item (by tag, sub_tag or the '*' wildcard). */
export function accepts(container, item) {
  const tags = container.accept_tags;
  return tags.includes('*') || tags.includes(item.tag) || (!!item.sub_tag && tags.includes(item.sub_tag));
}

/** Items that some drawer takes. Items no drawer takes are distractors and never needed for a clear. */
export function requiredItems(stage) {
  return stage.items.filter((item) => stage.containers.some((c) => accepts(c, item)));
}

/** The drawer under a point (with margin); the nearest centre wins. Null when the point is outside every drawer. */
export function findTargetContainer(stage, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const c of stage.containers) {
    const [cx, cy] = c.pos;
    const halfW = c.width / 2 + DROP_MARGIN;
    const halfH = c.height / 2 + DROP_MARGIN;
    if (x < cx - halfW || x > cx + halfW || y < cy - halfH || y > cy + halfH) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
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

/** Centre of slot `index` inside a drawer (virtual px). */
export function slotPosition(container, index) {
  const cap = container.capacity;
  if (cap <= 1) return { x: container.pos[0], y: container.pos[1] + 15 };
  const usableWidth = Math.max(80, container.width - 120);
  const spacing = Math.min(120, usableWidth / (cap - 1));
  const startX = container.pos[0] - ((cap - 1) * spacing) / 2;
  return { x: startX + index * spacing, y: container.pos[1] + 15 };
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
  const { x, y } = slotPosition(container, index);
  return {
    outcome: 'snapped',
    next: {
      ...itemsState,
      [itemId]: { ...current, x, y, rotation: 0, slot_id: container.slot_id, slot_index: index, is_snapped: true },
    },
  };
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
