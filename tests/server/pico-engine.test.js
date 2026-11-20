// The pico board rules (server-games/tg-pico/shared/engine.js), one character per student: played frame by
// frame with key inputs only (nothing is moved by hand), so "it can be cleared" and "it cannot be cleared
// without the lesson" are both checked by the rules themselves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../../server-games/tg-pico/shared/engine.js');
const { CELL, COLS, ROWS } = E;

// ------------------------------------------------------------- helpers
function flatMap({ exit = { x: 28, y: 16 }, spawn = { x: 2, y: 16 }, sockets = [], blocks = [], switches = [], doors = [], tiles = [] } = {}) {
  const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
  for (let c = 0; c < COLS; c += 1) grid[ROWS - 1][c] = 1;
  for (const [c, r, t] of tiles) grid[r][c] = t;
  return { title: 't', subject: 'MATH', time_limit: 180, grid, entities: { playersSpawn: spawn, exitDoor: exit, switches, doors, sockets, blocks } };
}
const run = (w, inputs, n) => { const ev = []; for (let i = 0; i < n; i += 1) { for (const [slot, inp] of Object.entries(inputs)) E.setInput(w, Number(slot), inp); ev.push(...E.step(w)); } return ev; };
const playerOf = (w, slot) => w.players.find((p) => p.slot === slot);
const blockOf = (w, text) => w.blocks.find((b) => b.text === text);
const FLOOR_Y = (ROWS - 1) * CELL - E.PLAYER_H; // a character standing on the bottom floor

/** A per-frame controller: walk toward x and hop over any block or closed door in the way. */
function walk(w, slot, targetX) {
  const me = playerOf(w, slot);
  const dir = targetX > me.x + 1 ? 1 : targetX < me.x - 1 ? -1 : 0;
  if (!dir) return {};
  const ahead = w.blocks.concat(w.doors.filter((d) => d.progress < 0.8)).some((b) => me.y + me.h > b.y + 2 && me.y < b.y + b.h
    && (dir > 0 ? b.x - (me.x + me.w) >= -1 && b.x - (me.x + me.w) < 14 : me.x - (b.x + b.w) >= -1 && me.x - (b.x + b.w) < 14));
  return { right: dir > 0, left: dir < 0, jump: ahead && me.onGround };
}
/** Plan steps return an input for this frame, or true when done. */
function play(w, slot, plan, maxTicks = 20000) {
  let i = 0;
  const events = [];
  for (let t = 0; t < maxTicks && i < plan.length && !w.cleared; t += 1) {
    const r = plan[i]();
    if (r === true) { i += 1; continue; }
    E.setInput(w, slot, r || {});
    events.push(...E.step(w));
  }
  return { step: i, events };
}
const settle = (n = 20) => { let k = 0; return () => (k++ >= n ? true : {}); };
const toLeftOf = (w, slot, text) => () => {
  const b = blockOf(w, text);
  const me = playerOf(w, slot);
  const goal = b.x - me.w - 3;
  if (me.onGround && Math.abs(me.x - goal) < 3 && Math.abs(me.y + me.h - (b.y + b.h)) < 0.5) return true;
  return walk(w, slot, goal);
};
const pushUntil = (w, text, done) => () => (done(blockOf(w, text)) ? true : { right: true });
const ORDER = ['20', '=', '4', '×', '5']; // the last socket touches the ledge wall: push the rightmost first
const soloPlan = (w, slot = 0) => [
  toLeftOf(w, slot, ''), pushUntil(w, '', (s) => s.x >= 268), settle(), // the stone holds the switch
  ...ORDER.flatMap((t) => [toLeftOf(w, slot, t), pushUntil(w, t, (b) => b.locked), settle()]),
  () => ({ right: true, jump: playerOf(w, slot).onGround }), // up the locked blocks, onto the ledge, into the exit
];

// ------------------------------------------------------------- the built-in stage
test('engine: the built-in stage has no map problems, and the map checker names real problems', () => {
  assert.deepEqual(E.checkMap(E.defaultStage()), []);
  const bad = flatMap({
    spawn: { x: 3, y: 16 }, exit: { x: 5, y: 17 },
    sockets: [{ x: 10, y: 12, token: 'A' }], blocks: [{ text: 'B', x: 4, y: 16 }],
    switches: [{ x: 6, y: 16, linkedDoor: 1 }], doors: [{ x: 8, y: 2, h: 5 }], tiles: [[3, 16, 1]],
  });
  const problems = E.checkMap(bad).join('\n');
  for (const words of ['시작 위치', '출구', '바닥이 없어', '모자랍니다', '이어진 문', '판 위로']) assert.match(problems, new RegExp(words));
});

test('engine: one student clears the built-in stage by the rules alone (stone on the switch, blocks in order, up the ledge)', () => {
  const w = E.createWorld();
  E.addPlayer(w, 0, { name: '가' });
  const r = play(w, 0, soloPlan(w));
  assert.equal(w.cleared, true, `stuck at plan step ${r.step}`);
  assert.deepEqual(w.blocks.filter((b) => b.locked).map((b) => b.text).sort(), ['20', '4', '5', '=', '×'].sort());
  const types = r.events.map((e) => e.type);
  assert.equal(types.filter((t) => t === 'cleared').length, 1, 'cleared once');
  assert.ok(types.indexOf('exit_open') < types.indexOf('cleared'));
  assert.ok(w.tick / 60 < 120, `took ${w.tick / 60} s of game time`);
});

test('engine: standing in the exit does not clear while a socket is empty (the lesson cannot be skipped)', () => {
  const w = E.createWorld();
  const p = E.addPlayer(w, 0, {});
  const ex = E.exitRect(w);
  p.x = ex.x + 2; p.y = ex.y + ex.h - p.h - 1; // on the ledge, inside the exit
  run(w, { 0: {} }, 120);
  assert.equal(w.exitOpen, false);
  assert.equal(w.cleared, false);
});

// ------------------------------------------------------------- sockets
test('engine: a wrong block is not taken by a socket and goes back to its start after 3 s; the right one locks', () => {
  const map = flatMap({ sockets: [{ x: 12, y: 16, token: '7' }], blocks: [{ text: '8', x: 6, y: 16 }, { text: '7', x: 4, y: 16 }], tiles: [[13, 16, 1]] });
  const w = E.createWorld(map);
  E.addPlayer(w, 0, {});
  const eight = blockOf(w, '8');
  const p = playerOf(w, 0);
  p.x = eight.x - p.w - 1; p.y = FLOOR_Y;
  let ev = run(w, { 0: { right: true } }, 200); // pushed until it stops at the wall, inside the socket
  assert.equal(eight.locked, false);
  assert.ok(ev.some((e) => e.type === 'socket_wrong' && e.text === '8' && e.token === '7'));
  ev = run(w, { 0: {} }, 200);
  assert.ok(ev.some((e) => e.type === 'block_returned' && e.text === '8'));
  assert.equal(Math.round(eight.x), 6 * CELL + 3, 'back at its start');
  // the right block, on a fresh board (the 8 would be in its way here)
  const w2 = E.createWorld(map);
  E.addPlayer(w2, 0, {});
  blockOf(w2, '8').x = 20 * CELL; // out of the way
  const seven = blockOf(w2, '7');
  const p2 = playerOf(w2, 0);
  p2.x = seven.x - p2.w - 1; p2.y = FLOOR_Y;
  ev = run(w2, { 0: { right: true } }, 300);
  assert.equal(seven.locked, true);
  assert.ok(ev.some((e) => e.type === 'socket_filled' && e.text === '7'));
  assert.equal(w2.exitOpen, true);
});

test('engine: the teacher can send every loose block back; locked ones stay', () => {
  const w = E.createWorld();
  for (const b of w.blocks) { b.x += 40; }
  blockOf(w, '20').locked = true;
  const lockedX = blockOf(w, '20').x;
  E.resetBlocks(w);
  for (const b of w.blocks) assert.equal(b.x, b.text === '20' ? lockedX : b.home.x);
});

// ------------------------------------------------------------- cooperation
test('engine: a heavy block needs two pushers when two are playing, one when the other is away', () => {
  const map = flatMap({ blocks: [{ text: 'H', x: 10, y: 16, heavy: true }] });
  const w = E.createWorld(map);
  E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
  const h = blockOf(w, 'H');
  for (const p of w.players) { p.x = h.x - p.w - 1; p.y = FLOOR_Y; }
  run(w, { 0: { right: true }, 1: {} }, 60);
  assert.equal(h.x, 10 * CELL + 3, 'one of two cannot move it');
  run(w, { 0: { right: true }, 1: { right: true } }, 60);
  assert.ok(h.x > 10 * CELL + 30, 'two together move it');
  const before = h.x;
  E.setActive(w, 1, false);
  run(w, { 0: { right: true } }, 60);
  assert.ok(h.x > before + 20, 'alone (the other is away) it moves');
});

test('engine: a friend is a ladder: a wall too high for one is climbed from a friend\'s head; the rider moves with the friend', () => {
  const wall = []; for (let r = 14; r <= 16; r += 1) for (let c = 14; c < COLS; c += 1) wall.push([c, r, 1]);
  const map = flatMap({ exit: { x: 20, y: 13 }, tiles: wall });
  // alone: the wall (3 cells) is too high
  const solo = E.createWorld(map);
  E.addPlayer(solo, 0, {});
  run(solo, { 0: { right: true, jump: true } }, 600);
  assert.equal(solo.cleared, false);
  assert.ok(playerOf(solo, 0).x < 14 * CELL);
  // two: A stands by the wall, B climbs on A, rides along, then jumps onto the wall
  const w = E.createWorld(map);
  E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
  const a = playerOf(w, 0); const b = playerOf(w, 1);
  a.x = 13 * CELL - a.w - 30; a.y = FLOOR_Y;
  b.x = a.x - 40; b.y = FLOOR_Y;
  run(w, { 0: {}, 1: { right: true, jump: true } }, 14);
  run(w, { 0: {}, 1: {} }, 40);
  assert.equal(b.ridingOn, 0, 'B stands on A');
  const bx = b.x;
  run(w, { 0: { right: true }, 1: {} }, 6); // A walks: B rides along
  assert.ok(b.x > bx + 15 && b.ridingOn === 0);
  run(w, { 0: {}, 1: { right: true, jump: true } }, 120);
  assert.ok(b.y + b.h <= 14 * CELL + 0.5 && b.x > 14 * CELL, 'B got onto the wall');
});

test('engine: no jumping off a friend who is in the air (no endless climbing)', () => {
  const w = E.createWorld(flatMap());
  E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
  const a = playerOf(w, 0); const b = playerOf(w, 1);
  a.x = 200; a.y = FLOOR_Y; b.x = 200; b.y = FLOOR_Y - b.h;
  run(w, { 0: {}, 1: {} }, 5);
  assert.equal(b.ridingOn, 0);
  run(w, { 0: { jump: true }, 1: {} }, 1); // A jumps carrying B
  run(w, { 0: {}, 1: { jump: true } }, 6); // B tries to jump while A is still rising
  const highest = Math.min(...Array.from({ length: 40 }, () => { run(w, { 0: {}, 1: {} }, 1); return b.y; }));
  assert.ok(FLOOR_Y - b.h - highest < 105, `B rose ${FLOOR_Y - b.h - highest}px above A's head: only A's jump`);
});

test('engine: the stage is cleared only when every active student is in the exit', () => {
  const w = E.createWorld(flatMap({ exit: { x: 10, y: 16 } }));
  E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
  const ex = E.exitRect(w);
  const a = playerOf(w, 0);
  a.x = ex.x + 2; a.y = FLOOR_Y;
  assert.equal(w.exitOpen, true, 'no sockets: the exit is open');
  run(w, { 0: {}, 1: {} }, 30);
  assert.equal(w.cleared, false, 'B is still outside');
  E.setActive(w, 1, false);
  const ev = run(w, { 0: {} }, 2);
  assert.equal(w.cleared, true, 'B is away: the ones playing are all in');
  assert.equal(ev.filter((e) => e.type === 'cleared').length, 1);
});

// ------------------------------------------------------------- doors, edges, platforms
test('engine: a switch opens its door while pressed; the teacher\'s "open doors" keeps every door open', () => {
  const map = flatMap({ switches: [{ x: 5, y: 16, linkedDoor: 0 }], doors: [{ x: 9, y: 16, h: 4 }] });
  const w = E.createWorld(map);
  E.addPlayer(w, 0, {});
  const p = playerOf(w, 0);
  p.x = 5 * CELL + 6; p.y = FLOOR_Y;
  run(w, { 0: {} }, 15);
  assert.equal(w.switches[0].pressed, true);
  assert.equal(w.doors[0].progress, 1);
  p.x = 2 * CELL;
  run(w, { 0: {} }, 15);
  assert.equal(w.doors[0].progress, 0, 'closed again when nobody stands on the switch');
  run(w, { 0: { right: true } }, 120);
  assert.ok(p.x + p.w <= w.doors[0].x + 0.01, 'a closed door stops the character');
  E.forceOpenDoors(w);
  run(w, { 0: {} }, 300);
  assert.equal(w.doors[0].progress, 1, 'still open after 5 s');
  run(w, { 0: { right: true } }, 120);
  assert.ok(p.x > w.doors[0].x + w.doors[0].w, 'walked through');
});

test('engine: the board edges are walls, and whatever falls out comes back at its start', () => {
  const w = E.createWorld(flatMap({ tiles: [[20, 17, 0], [21, 17, 0]], blocks: [{ text: 'b', x: 18, y: 16 }] }));
  E.addPlayer(w, 0, {});
  const p = playerOf(w, 0);
  run(w, { 0: { left: true } }, 240);
  assert.equal(p.x, 0, 'stopped at the left edge');
  assert.equal(p.y, FLOOR_Y);
  p.x = (COLS * CELL) - 100;
  run(w, { 0: { right: true } }, 120);
  assert.equal(p.x, COLS * CELL - p.w, 'stopped at the right edge');
  // a hole in the floor: the block falls out and comes back; so does the character
  const b = blockOf(w, 'b');
  p.x = b.x - p.w - 1; p.y = FLOOR_Y;
  run(w, { 0: { right: true } }, 200);
  run(w, { 0: {} }, 100);
  assert.equal(b.x, b.home.x, 'the block is back at its start');
  assert.ok(p.y <= FLOOR_Y + 0.01 && p.x < 20 * CELL, 'the character is back at the start');
});

test('engine: a one-way platform is landed on from above and passed from below', () => {
  const w = E.createWorld(flatMap({ tiles: [[6, 15, 3], [7, 15, 3]] }));
  E.addPlayer(w, 0, {});
  const p = playerOf(w, 0);
  p.x = 6 * CELL + 5; p.y = FLOOR_Y;
  run(w, { 0: {} }, 1); // stand first
  run(w, { 0: { jump: true } }, 1);
  run(w, { 0: {} }, 60);
  assert.equal(p.y + p.h, 15 * CELL + E.ONEWAY_TOP, 'jumped up through it and stands on it');
});

// ------------------------------------------------------------- network
test('engine: a snapshot is small, and a screen that applies it draws the same board', () => {
  const w = E.createWorld();
  for (let s = 0; s < E.MAX_PLAYERS; s += 1) E.addPlayer(w, s, { name: `학생${s}`, color: s });
  assert.equal(E.addPlayer(w, 99, {}), null, 'at most six on a board');
  run(w, Object.fromEntries(w.players.map((p) => [p.slot, { right: p.slot % 2 === 0, jump: p.slot === 1 }])), 90);
  const snap = E.snapshot(w);
  const text = JSON.stringify(snap);
  assert.ok(text.length < 600, `snapshot is ${text.length} bytes`);
  const screen = E.applySnapshot(E.createWorld(), JSON.parse(text), { 3: { name: '학생3', color: 3 } });
  for (const p of w.players) {
    const q = screen.players.find((x) => x.slot === p.slot);
    assert.ok(Math.abs(q.x - p.x) <= 0.05 && Math.abs(q.y - p.y) <= 0.05);
  }
  assert.equal(screen.players.find((x) => x.slot === 3).name, '학생3');
  w.blocks.forEach((b, i) => assert.ok(Math.abs(screen.blocks[i].x - b.x) <= 0.05));
  assert.equal(screen.exitOpen, w.exitOpen);
});

test('engine: the same inputs always give the same board (the server and a replay agree)', () => {
  const once = () => {
    const w = E.createWorld();
    E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
    for (let i = 0; i < 600; i += 1) {
      E.setInput(w, 0, { right: i % 90 < 60, jump: i % 37 === 0 });
      E.setInput(w, 1, { left: i % 50 < 10, right: i % 50 > 25, jump: i % 23 === 0 });
      E.step(w);
    }
    return JSON.stringify(E.snapshot(w));
  };
  assert.equal(once(), once());
});
