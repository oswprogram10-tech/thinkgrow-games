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
/** Step the board with one student's input until `until()` is true (or `max` steps). Returns whether it became true. */
function runUntil(w, slot, input, until, max, events) {
  for (let i = 0; i < max; i += 1) {
    if (until()) return true;
    E.setInput(w, slot, input());
    events.push(...E.step(w));
  }
  return until();
}
const centreOf = (b) => b.x + b.w / 2;
/** Put block `text` with its centre on x by pushing it (from whichever side is needed), then let it come to rest. */
function placeBlock(w, slot, text, x, events) {
  const b = blockOf(w, text);
  const me = playerOf(w, slot);
  for (let tries = 0; tries < 4; tries += 1) {
    if (b.locked || (Math.abs(centreOf(b) - x) <= 9 && b.vx === 0)) return true;
    const side = x > centreOf(b) ? -1 : 1; // stand on the far side from x
    const goal = () => (side < 0 ? b.x - me.w - 3 : b.x + b.w + 3);
    runUntil(w, slot, () => walk(w, slot, goal()), () => me.onGround && Math.abs(me.x - goal()) < 3 && Math.abs(me.y + me.h - (b.y + b.h)) < 0.5, 1500, events);
    runUntil(w, slot, () => (side < 0 ? { right: true } : { left: true }), () => b.locked || Math.abs(centreOf(b) - x) <= 9, 600, events);
    runUntil(w, slot, () => ({}), () => b.vx === 0, 120, events);
  }
  return b.locked || Math.abs(centreOf(b) - x) <= 9;
}
const ORDER = ['5', '×', '4', '=', '20']; // nearest first: the order children are most likely to use
/** One student plays the built-in stage by the rules. Returns the events. */
function solo(w, slot = 0, order = ORDER) {
  const events = [];
  const sw = w.switches[0];
  assert.ok(placeBlock(w, slot, '', sw.x + sw.w / 2, events), 'the stone is on the switch');
  for (const t of order) {
    const socket = w.sockets.find((q) => q.token === t);
    assert.ok(placeBlock(w, slot, t, socket.cx * CELL + CELL / 2, events), `block ${t} placed`);
    assert.equal(blockOf(w, t).locked, true, `block ${t} locked`);
  }
  const me = playerOf(w, slot);
  const ex = E.exitRect(w);
  runUntil(w, slot, () => ({ right: me.x + me.w / 2 < ex.x + ex.w / 2 - 2, jump: me.onGround && me.x < ex.x - 10 && me.x > ex.x - 80 }), () => w.cleared, 1500, events);
  return events;
}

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
  const edge = E.defaultStage();
  edge.entities.blocks.push({ text: 'x', x: 0, y: 16 });
  assert.match(E.checkMap(edge).join('\n'), /판 끝에 붙어 있어/, 'a block nobody can get behind is a problem');
});

test('engine: one student clears the built-in stage by the rules alone, filling the sockets nearest first', () => {
  const w = E.createWorld();
  E.addPlayer(w, 0, { name: '가' });
  const events = solo(w);
  assert.equal(w.cleared, true);
  const types = events.map((e) => e.type);
  assert.equal(types.filter((t) => t === 'cleared').length, 1, 'cleared once');
  assert.ok(types.indexOf('exit_open') < types.indexOf('cleared'));
  assert.ok(w.tick / 60 < 150, `took ${w.tick / 60} s of game time`);
});

test('engine: the sockets can be filled in any order (a locked block is no obstacle)', () => {
  for (const order of [['20', '=', '4', '×', '5'], ['4', '20', '5', '=', '×']]) {
    const w = E.createWorld();
    E.addPlayer(w, 0, {});
    solo(w, 0, order);
    assert.equal(w.cleared, true, order.join(' '));
  }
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
  const map = flatMap({ sockets: [{ x: 12, y: 16, token: '7' }], blocks: [{ text: '8', x: 6, y: 16 }, { text: '7', x: 20, y: 16 }] });
  const w = E.createWorld(map);
  E.addPlayer(w, 0, {});
  const events = [];
  const eight = blockOf(w, '8');
  assert.ok(placeBlock(w, 0, '8', 12 * CELL + CELL / 2, events));
  run(w, { 0: {} }, 5);
  assert.equal(eight.locked, false);
  assert.ok(events.some((e) => e.type === 'socket_wrong' && e.text === '8' && e.token === '7'));
  const later = run(w, { 0: {} }, 200);
  assert.ok(later.some((e) => e.type === 'block_returned' && e.text === '8'));
  assert.equal(eight.x, eight.home.x, 'back at its start');
  const seven = blockOf(w, '7');
  const ev2 = [];
  assert.ok(placeBlock(w, 0, '7', 12 * CELL + CELL / 2, ev2));
  assert.equal(seven.locked, true);
  assert.ok(ev2.some((e) => e.type === 'socket_filled' && e.text === '7'));
  assert.equal(w.exitOpen, true);
});

test('engine: a block pushed over a socket without stopping is neither taken nor called wrong', () => {
  const w = E.createWorld(flatMap({ sockets: [{ x: 10, y: 16, token: 'A' }, { x: 11, y: 16, token: 'B' }], blocks: [{ text: 'A', x: 6, y: 16 }] }));
  E.addPlayer(w, 0, {});
  const a = blockOf(w, 'A');
  const p = playerOf(w, 0);
  p.x = a.x - p.w - 1; p.y = FLOOR_Y;
  run(w, { 0: {} }, 2);
  const ev = run(w, { 0: { right: true } }, 120); // keeps pushing far past both sockets
  assert.ok(a.x > 14 * CELL);
  assert.equal(a.locked, false);
  assert.equal(ev.filter((e) => e.type.startsWith('socket')).length, 0);
});

test('engine: touching blocks are pushed as a row; a row with a heavy block needs two when two are playing', () => {
  const w = E.createWorld(flatMap({ blocks: [{ text: 'a', x: 8, y: 16 }, { text: 'b', x: 9, y: 16 }, { text: 'H', x: 10, y: 16, heavy: true }] }));
  E.addPlayer(w, 0, {});
  const p = playerOf(w, 0);
  const a = blockOf(w, 'a');
  const [bx, hx] = [blockOf(w, 'b').x, blockOf(w, 'H').x];
  // the blocks are 30 wide on 36 px cells: first push a against b (b and H do not move: a touches nobody yet)
  p.x = a.x - p.w - 1; p.y = FLOOR_Y;
  run(w, { 0: {} }, 2);
  run(w, { 0: { right: true } }, 120);
  assert.ok(blockOf(w, 'H').x > hx + 20, 'alone (one playing) the whole row moved, heavy one included');
  assert.ok(blockOf(w, 'b').x > bx + 20);
  const w2 = E.createWorld(flatMap({ blocks: [{ text: 'a', x: 8, y: 16 }, { text: 'H', x: 9, y: 16, heavy: true }] }));
  E.addPlayer(w2, 0, {}); E.addPlayer(w2, 1, {});
  const p0 = playerOf(w2, 0);
  const a2 = blockOf(w2, 'a');
  p0.x = a2.x - p0.w - 1; p0.y = FLOOR_Y;
  const h2 = blockOf(w2, 'H');
  run(w2, { 0: {}, 1: {} }, 2);
  run(w2, { 0: { right: true }, 1: {} }, 120);
  const stuckAt = h2.x;
  run(w2, { 0: { right: true }, 1: {} }, 60);
  assert.equal(h2.x, stuckAt, 'one of two cannot push a row with a heavy block');
});

test('engine: a block stops one character-width before a wall, so it can always be pushed back', () => {
  const w = E.createWorld(flatMap({ blocks: [{ text: 's', x: 4, y: 16 }] }));
  E.addPlayer(w, 0, {});
  const s0 = blockOf(w, 's');
  const p = playerOf(w, 0);
  p.x = s0.x + s0.w + 1; p.y = FLOOR_Y;
  run(w, { 0: {} }, 2);
  run(w, { 0: { left: true } }, 200); // push it into the left edge
  assert.ok(s0.x >= E.PLAYER_W, `stopped at ${s0.x}, leaving room behind it`);
  const events = [];
  assert.ok(placeBlock(w, 0, 's', 10 * CELL, events), 'walked behind it and pushed it back');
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

test('engine: a character carrying a friend can jump; the friend cannot jump again in the air (no endless climbing)', () => {
  const w = E.createWorld(flatMap());
  E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
  const a = playerOf(w, 0); const b = playerOf(w, 1);
  a.x = 200; a.y = FLOOR_Y; b.x = 200; b.y = FLOOR_Y - b.h;
  run(w, { 0: {}, 1: {} }, 5);
  assert.equal(b.ridingOn, 0);
  const bStart = b.y;
  let aTop = a.y; let bTop = b.y;
  run(w, { 0: { jump: true }, 1: {} }, 1); // A jumps carrying B
  for (let i = 0; i < 60; i += 1) { run(w, { 0: {}, 1: { jump: true } }, 1); aTop = Math.min(aTop, a.y); bTop = Math.min(bTop, b.y); }
  assert.ok(FLOOR_Y - aTop > 60, `A jumped (${FLOOR_Y - aTop}px) with B on its head`);
  assert.ok(bStart - bTop < FLOOR_Y - aTop + 10, `B rose ${bStart - bTop}px: only with A, no second jump in the air`);
});

test('engine: when the friend below leaves, the one on top falls and cannot jump in the air', () => {
  const w = E.createWorld(flatMap());
  E.addPlayer(w, 0, {}); E.addPlayer(w, 1, {});
  const a = playerOf(w, 0); const b = playerOf(w, 1);
  a.x = 200; a.y = FLOOR_Y; b.x = 200; b.y = FLOOR_Y - b.h;
  run(w, { 0: {}, 1: {} }, 5);
  E.removePlayer(w, 0);
  run(w, { 1: { jump: true } }, 1);
  assert.ok(b.vy >= 0, 'no jump with nothing underneath');
  run(w, { 1: {} }, 30);
  assert.equal(b.y, FLOOR_Y);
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
  const b = playerOf(w, 1);
  b.x = ex.x - b.w + 3; b.y = FLOOR_Y; // only a toe in the door
  run(w, { 0: {}, 1: {} }, 2);
  assert.equal(w.cleared, false, 'a toe in the door is not in');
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
    assert.ok(Math.abs(q.x - p.x) <= 0.051 && Math.abs(q.y - p.y) <= 0.051, `slot ${p.slot}: ${q.x},${q.y} vs ${p.x},${p.y}`);
  }
  assert.equal(screen.players.find((x) => x.slot === 3).name, '학생3');
  w.blocks.forEach((b, i) => assert.ok(Math.abs(screen.blocks[i].x - b.x) <= 0.051));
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

// ------------------------------------------------------------- stages from a teacher's problem
test('engine: a teacher\'s problem is read into words and blanks, with clear reasons when it cannot be used', () => {
  const all = E.parseProblem('나는  학교에 갑니다');
  assert.equal(all.ok, true);
  assert.deepEqual(all.tokens.map((t) => [t.text, t.blank]), [['나는', true], ['학교에', true], ['갑니다', true]], 'no brackets: every word is asked');
  assert.equal(all.display, '낱말 3개를 순서대로', 'the title does not give the answer');
  const some = E.parseProblem('5 × [4] = [20]', '8, 15');
  assert.deepEqual(some.tokens.map((t) => [t.text, t.blank]), [['5', false], ['×', false], ['4', true], ['=', false], ['20', true]]);
  assert.deepEqual(some.decoys, ['8', '15']);
  assert.equal(some.display, '5 × □ = □');
  for (const [text, decoys, words] of [['', '', '입력'], ['[4 + 5', '', '감싸야'], ['1 2 3 4 5 6 7 8', '', '7개'], ['1 2 3 4 5 6 7', '', '6개까지'], ['가나다라마바사 1', '', '너무 길어요'], ['1 + 1 = 2', 'a b c d', '함정'], ['나는 [학교에] 간다', 'a b c d', '함정']]) {
    const r = E.parseProblem(text, decoys);
    assert.equal(r.ok, false, text);
    assert.match(r.error, new RegExp(words), text);
  }
});

test('engine: a problem stage hides the asked words, mixes the blocks, prints the given words, and one student can solve it', () => {
  for (const [text, decoys] of [['5 × [4] = [20]', '8'], ['나는 학교에 갑니다', ''], ['3 + 4 = 7', '']]) {
    const r = E.stageFromProblem(text, decoys);
    assert.equal(r.ok, true, text);
    assert.deepEqual(E.checkMap(r.map), [], text);
    const w = E.createWorld(r.map);
    const asked = w.sockets.filter((s) => s.hidden);
    assert.ok(asked.length > 0 && w.sockets.filter((s) => !s.hidden).every((s) => s.filled >= 0), 'given words are already in place');
    const looseOrder = w.blocks.filter((b) => !b.fixed && b.text).map((b) => b.text);
    assert.notDeepEqual(looseOrder.slice(0, asked.length), asked.map((s) => s.token), 'the blocks do not start in the answer order');
    E.addPlayer(w, 0, {});
    const events = [];
    const sw = w.switches[0];
    assert.ok(placeBlock(w, 0, '', sw.x + sw.w / 2, events), 'stone on the switch');
    for (const s of asked) {
      assert.ok(placeBlock(w, 0, s.token, s.cx * CELL + CELL / 2, events), `${text}: ${s.token} placed`);
      assert.equal(blockOf(w, s.token).locked, true, `${text}: ${s.token} locked`);
    }
    assert.equal(w.exitOpen, true, text);
    const decoyBlocks = w.blocks.filter((b) => decoys.split(/[\s,]+/).filter(Boolean).includes(b.text));
    assert.ok(decoyBlocks.every((b) => !b.locked), 'decoys are never taken');
  }
});
