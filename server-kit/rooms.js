'use strict';
// One room per class. When the run id of a class changes (the teacher reopened
// the room) that class gets a new room. create() also receives the room being
// replaced, so a game can carry over what belongs to the class rather than to
// one run (lesson maps, question sets) and drop the rest.

/**
 * @param {{create: (ctx, previous) => object}} options  create(ctx, previous) builds the room
 *        for ctx.run_id. previous is the room of the same class from the run before (also a
 *        room restored from saved state), or null. It is disposed right after create returns.
 *        A room may have dispose(), called when its run is replaced.
 */
function createRooms({ create }) {
  if (typeof create !== 'function') throw new TypeError('createRooms: create is required');
  const entries = new Map(); // class_id -> { class_id, run_id, room }

  function dispose(entry) {
    if (!entry || !entry.room || typeof entry.room.dispose !== 'function') return;
    try { entry.room.dispose(); } catch (err) { console.error('room dispose failed:', err && err.message); }
  }

  return {
    /** The room of ctx.class_id for ctx.run_id (created or reset when needed). */
    for(ctx) {
      let entry = entries.get(ctx.class_id);
      if (!entry || entry.run_id !== ctx.run_id) {
        const room = create(ctx, entry ? entry.room : null);
        dispose(entry);
        entry = { class_id: ctx.class_id, run_id: ctx.run_id, room };
        entries.set(ctx.class_id, entry);
      }
      return entry.room;
    },
    /** All rooms: [{class_id, run_id, room}]. */
    all() { return [...entries.values()]; },
    /** {class_id, run_id, room} or null. */
    get(classId) { return entries.get(classId) || null; },
    /** Put a restored room in place (used by state.js). Disposes the room it replaces. */
    restore(classId, runId, room) {
      dispose(entries.get(classId));
      entries.set(classId, { class_id: classId, run_id: runId, room });
    },
  };
}

module.exports = { createRooms };
