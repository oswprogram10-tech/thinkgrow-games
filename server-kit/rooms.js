'use strict';
// One room per class. When the run id of a class changes (the teacher reopened
// the room) that class gets a new room. create() also receives the room being
// replaced, so a game can carry over what belongs to the class rather than to
// one run (lesson maps, question sets) and drop the rest.
//
// A run id the class has moved away from is "retired" (the last RETIRED_KEEP are
// remembered per class and saved with the state). A request that still carries a
// retired run id (a tab left open from before the reopen, in the few seconds the
// gateway may still let it through) never switches the class back: for() keeps
// the current room, and guard()/isReplaced() let the game refuse it with
// 409 RUN_REPLACED. Without this, one such request would replace the running room
// with a fresh one, and the next request of the new run would replace it again.
const { sendJson } = require('./http');

const RETIRED_KEEP = 20;

/**
 * @param {{create: (ctx, previous) => object}} options  create(ctx, previous) builds the room
 *        for ctx.run_id. previous is the room of the same class from the run before (also a
 *        room restored from saved state), or null. It is disposed right after create returns.
 *        A room may have dispose(), called when its run is replaced.
 */
function createRooms({ create }) {
  if (typeof create !== 'function') throw new TypeError('createRooms: create is required');
  const entries = new Map(); // class_id -> { class_id, run_id, room, retired: [run ids, oldest first] }

  function dispose(entry) {
    if (!entry || !entry.room || typeof entry.room.dispose !== 'function') return;
    try { entry.room.dispose(); } catch (err) { console.error('room dispose failed:', err && err.message); }
  }

  const replaced = (entry, runId) => Boolean(entry) && entry.run_id !== runId && entry.retired.includes(runId);

  return {
    /** The room of ctx.class_id for ctx.run_id (created or reset when needed). A retired run id keeps the current room. */
    for(ctx) {
      let entry = entries.get(ctx.class_id);
      if (replaced(entry, ctx.run_id)) return entry.room;
      if (!entry || entry.run_id !== ctx.run_id) {
        const room = create(ctx, entry ? entry.room : null);
        dispose(entry);
        const retired = entry ? [...entry.retired.filter((id) => id !== ctx.run_id), entry.run_id].slice(-RETIRED_KEEP) : [];
        entry = { class_id: ctx.class_id, run_id: ctx.run_id, room, retired };
        entries.set(ctx.class_id, entry);
      }
      return entry.room;
    },
    /** Does ctx carry a run id its class has moved away from? */
    isReplaced(ctx) { return replaced(entries.get(ctx.class_id), ctx.run_id); },
    /**
     * Call after state.guard. Returns true to continue; otherwise it has answered
     * 409 {error: 'RUN_REPLACED'} and the request is finished. (WebSocket upgrades:
     * check isReplaced(ctx) and reject the upgrade.)
     */
    guard(req, res, ctx) {
      if (!replaced(entries.get(ctx.class_id), ctx.run_id)) return true;
      sendJson(res, 409, { error: 'RUN_REPLACED', message: '선생님이 방을 다시 열었습니다. 새로고침해 주세요.' });
      return false;
    },
    /** All rooms: [{class_id, run_id, room}]. */
    all() { return [...entries.values()].map(({ class_id, run_id, room }) => ({ class_id, run_id, room })); },
    /** {class_id, run_id, room} or null. */
    get(classId) { const entry = entries.get(classId); return entry ? { class_id: entry.class_id, run_id: entry.run_id, room: entry.room } : null; },
    /** The retired run ids of a class, oldest first (saved with the state by state.js). */
    retired(classId) { const entry = entries.get(classId); return entry ? [...entry.retired] : []; },
    /** Put a restored room in place (used by state.js). Disposes the room it replaces. */
    restore(classId, runId, room, retired = []) {
      dispose(entries.get(classId));
      const kept = Array.isArray(retired) ? retired.filter((id) => typeof id === 'string' && id && id !== runId).slice(-RETIRED_KEEP) : [];
      entries.set(classId, { class_id: classId, run_id: runId, room, retired: kept });
    },
  };
}

module.exports = { createRooms, RETIRED_KEEP };
