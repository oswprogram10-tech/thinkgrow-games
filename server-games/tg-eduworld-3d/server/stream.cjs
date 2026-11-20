'use strict';
// The live stream (/api/events), made small. The original wrote the whole state (about 10KB with the
// lesson) to every connection every 100ms, changed or not (GAME-V0: 52-94KB/s per connection).
//
// Now, per connection:
//   - on connect (and whenever the run or its lesson changes): one full state, the default SSE
//     message `data: {...}`, exactly the shape the original sent (lesson and asset rows included);
//   - every 100ms after that: nothing when nothing changed, otherwise `event: delta` with only the
//     changes against what this connection was sent last (the lesson is never repeated);
//   - a comment line `: beat` when nothing was written for 5 seconds (keeps the connection alive).
// A late joiner or a reconnecting screen always starts with a full state, so it never depends on
// deltas it did not see.
//
// delta = {o: [[path, value] | [path]], p: [[index, x, y, z, heading], ...]}
//   o: generic changes. [path, value] sets, [path] deletes. path is a list of keys/indices from the root.
//   p: players whose only change is their position (x, y, z, heading), by index in run.players.
// Positions are rounded to 1cm (and heading to 0.01 rad) in everything the stream sends; the screen
// smooths between updates (view.js lerps towards the latest position).
const TICK_MS = 100;
const BEAT_MS = 5000;
const MAX_DEPTH = 8;
const POSITION = ['x', 'y', 'z', 'heading'];

const round2 = (value) => (typeof value === 'number' && Number.isFinite(value) ? Math.round(value * 100) / 100 : value);

/** Round the player positions of a snapshot in place (the stream's copy only). */
function roundPositions(snapshot) {
  const run = snapshot && snapshot.run;
  if (run && Array.isArray(run.players)) for (const p of run.players) for (const key of POSITION) if (key in p) p[key] = round2(p[key]);
  if (run && run.teacherDemo) for (const key of POSITION) if (key in run.teacherDemo) run.teacherDemo[key] = round2(run.teacherDemo[key]);
  return snapshot;
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function same(a, b) {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Generic structural diff. Appends [path, value] / [path] to ops. */
function diffInto(a, b, path, ops, depth = 0) {
  if (a === b) return;
  if (depth < MAX_DEPTH && isObject(a) && isObject(b)) {
    for (const key of Object.keys(b)) {
      if (!Object.prototype.hasOwnProperty.call(a, key)) ops.push([[...path, key], b[key]]);
      else diffInto(a[key], b[key], [...path, key], ops, depth + 1);
    }
    for (const key of Object.keys(a)) if (!Object.prototype.hasOwnProperty.call(b, key)) ops.push([[...path, key]]);
    return;
  }
  if (depth < MAX_DEPTH && Array.isArray(a) && Array.isArray(b) && a.length === b.length) {
    for (let i = 0; i < b.length; i += 1) diffInto(a[i], b[i], [...path, i], ops, depth + 1);
    return;
  }
  if (typeof a !== 'object' && typeof b !== 'object' && Object.is(a, b)) return;
  if (same(a, b)) return;
  ops.push([path, b]);
}

/** Players with the same ids in the same order: positions go to `p`, any other change to `o`. */
function diffPlayers(a, b, ops, pos) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.some((p, i) => !p || !b[i] || p.id !== b[i].id)) {
    if (!same(a, b)) ops.push([['run', 'players'], b]);
    return;
  }
  for (let i = 0; i < b.length; i += 1) {
    const before = a[i], after = b[i];
    let other = false, moved = false;
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      if (POSITION.includes(key)) { if (!Object.is(before[key], after[key])) moved = true; }
      else if (!same(before[key], after[key])) { other = true; break; }
    }
    if (other) ops.push([['run', 'players', i], after]);
    else if (moved) pos.push([i, after.x, after.y, after.z, after.heading]);
  }
}

/** What changed from `prev` to `next` (two lessonless snapshots). null when nothing did. */
function delta(prev, next) {
  const ops = [], pos = [];
  const strip = (s) => (s && s.run && Array.isArray(s.run.players) ? { ...s, run: { ...s.run, players: null } } : s);
  diffInto(strip(prev), strip(next), [], ops);
  if (prev && prev.run && next && next.run) diffPlayers(prev.run.players, next.run.players, ops, pos);
  if (!ops.length && !pos.length) return null;
  const out = {};
  if (ops.length) out.o = ops;
  if (pos.length) out.p = pos;
  return out;
}

/** The lesson a connection holds: a new run or a new lesson means a new full message. */
const lessonKey = (snapshot) => (snapshot && snapshot.run ? `${snapshot.run.id}:${snapshot.run.hash}` : 'none');

/**
 * One connection. `read(lessonless)` returns the caller's snapshot (throws a Fault to block).
 * Returns {tick(now), close()}; tick writes what is needed and returns the bytes written.
 */
function createConnection(res, read, { onBlocked } = {}) {
  let last = null, key = null, lastWrite = Date.now(), closed = false;
  function write(text) { res.write(text); lastWrite = Date.now(); return Buffer.byteLength(text); }
  function full() {
    const snapshot = roundPositions(read(false));
    const light = roundPositions(read(true));
    key = lessonKey(light);
    last = light;
    return write(`data: ${JSON.stringify(snapshot)}\n\n`);
  }
  function tick(now = Date.now()) {
    if (closed) return 0;
    try {
      if (res.writableLength > 262144) { res.destroy(); return 0; }
      if (res.writableLength > 65536) return 0; // slow reader: skip; `last` stays what it really has
      if (last === null) return full();
      const next = roundPositions(read(true));
      if (lessonKey(next) !== key) return full();
      const change = delta(last, next);
      if (change) { last = next; return write(`event: delta\ndata: ${JSON.stringify(change)}\n\n`); }
      if (now - lastWrite >= BEAT_MS) return write(': beat\n\n');
      return 0;
    } catch (error) {
      closed = true;
      try { res.write(`event: blocked\ndata: ${JSON.stringify({ error: error.code || 'SESSION_ENDED' })}\n\n`); res.end(); } catch { /* closed */ }
      if (onBlocked) onBlocked(error);
      return 0;
    }
  }
  return { tick, close() { closed = true; }, get closed() { return closed; } };
}

/** Client side of the same format (mirrored in public/src/api.js; kept here for the tests). */
function applyDelta(state, change) {
  const DELETE = {};
  const setPath = (obj, path, value) => {
    if (!path.length) return value;
    const [head, ...rest] = path;
    const copy = Array.isArray(obj) ? obj.slice() : { ...(obj || {}) };
    if (!rest.length) {
      if (value === DELETE) { if (Array.isArray(copy)) copy.splice(head, 1); else delete copy[head]; } else copy[head] = value;
    } else copy[head] = setPath(obj ? obj[head] : undefined, rest, value);
    return copy;
  };
  let next = state;
  for (const op of change.o || []) next = setPath(next, op[0], op.length > 1 ? op[1] : DELETE);
  if (change.p && change.p.length) {
    const players = next.run.players.slice();
    for (const [i, x, y, z, heading] of change.p) players[i] = { ...players[i], x, y, z, heading };
    next = setPath(next, ['run', 'players'], players);
  }
  return next;
}

module.exports = { TICK_MS, BEAT_MS, delta, applyDelta, roundPositions, lessonKey, createConnection };
