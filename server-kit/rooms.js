'use strict';
// One room per class. When the run id of a class changes (the teacher reopened
// the room) that class starts again from a fresh room.

/**
 * @param {{create: (ctx) => object}} options  create(ctx) builds an empty room.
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
        dispose(entry);
        entry = { class_id: ctx.class_id, run_id: ctx.run_id, room: create(ctx) };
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
