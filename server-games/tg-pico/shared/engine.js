'use strict';
// PicoEngine: the rules of one pico board, shared by the game server (which runs every group's board),
// the student screen (which draws the server's snapshots) and the studio (play test). One character per
// student. No drawing, no timers, no DOM: the caller calls step() 60 times a second of game time.
//
//   const world = PicoEngine.createWorld(map);
//   PicoEngine.addPlayer(world, slot, { name, color });
//   PicoEngine.setInput(world, slot, { left, right, jump });
//   const events = PicoEngine.step(world);          // [{type: 'socket_filled'|'socket_wrong'|'exit_open'|'cleared', ...}]
//   const snap = PicoEngine.snapshot(world);         // small JSON for the network
//   PicoEngine.applySnapshot(otherWorld, snap);      // a screen puts the server's state in its own copy
//
// Rules (see docs/tasks/GAME-P1.md):
// - Every character can stand on any other character (any height); a character standing on another moves with it.
//   A character can jump only when it stands on something that stands on the ground (no jumping off a rising friend).
// - Blocks are pushed sideways by characters standing on something (a jump goes over a block) and can be
//   stood on. Touching blocks are pushed together as a row. A heavy block (or a row with one in it) moves only
//   when min(2, active players) characters push it the same way. Blocks
//   never move up by themselves, and stop one character-width before a wall, so somebody can always get
//   behind a block and push it back.
// - A block that comes to rest (nobody pushing it any more) in a socket locks there only when its text matches
//   the socket's token (an empty token takes any block). A locked block sinks into its socket: it is no
//   obstacle any more, so the sockets can be filled in any order. A wrong block left in a socket for 3 s goes
//   back to where it started; the teacher can send every loose block back (resetBlocks).
// - A character standing on something can lift the light block right in front of it (grab key) and carry it
//   over its head; the same key puts it down in the next cell ahead, where it falls to the ground. Carrying
//   changes neither walking speed nor jump. Heavy and locked blocks cannot be lifted, nor a block somebody
//   stands on, nor while somebody stands on the carrier. A block is put down only where it lands on the ground
//   (never on another block, a door or a character), so blocks cannot be stacked into stairs over a door.
//   Others can stand on a carried block. A carrier who leaves, is taken out or falls off drops it back home.
// - Switches are pressed by characters or blocks and open their linked doors; the teacher's "open doors" keeps
//   every door open until the stage ends.
// - The exit opens when every socket is filled. The stage is cleared when every active character is in the exit.
// - The board edges are walls; anything that falls out of the board comes back at its start.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.PicoEngine = api;
}(typeof self !== 'undefined' ? self : this, function () {
  const CELL = 36;
  const COLS = 32;
  const ROWS = 18;
  const STEP_MS = 1000 / 60;
  const GRAVITY = 0.55;
  const SPEED = 3.6;
  const JUMP = -10.5;
  const MAX_FALL = 14;
  const PLAYER_W = 22;
  const PLAYER_H = 28;
  const BLOCK = 30;
  const LIGHT_PUSH = 0.85;
  const HEAVY_PUSH = 0.45;
  const DOOR_W = 14;
  const DOOR_OPEN_AT = 0.8; // a door stops nothing from this much open
  const DOOR_RATE = 0.1;
  const SOCKET_SNAP = 12; // px between a resting block's centre and the socket's centre
  const WRONG_RETURN = 180; // a wrong block left in a socket this many steps (3 s) goes back to its start
  const MAX_PLAYERS = 6;
  const BLOCK_WALL_GAP = PLAYER_W + 2; // a block stops this far from a wall (room for a character behind it)
  const ONEWAY_TOP = 10; // a one-way platform's surface, px below the top of its cell
  const FALL_LIMIT = ROWS * CELL + 120;
  const EPS = 0.001; // a box whose edge sits exactly on a cell line is not in the next cell

  const TILE = { EMPTY: 0, SOLID: 1, CLIFF: 2, ONEWAY: 3 };

  // ------------------------------------------------------------- built-in stage
  function emptyGrid() { return Array.from({ length: ROWS }, () => Array(COLS).fill(TILE.EMPTY)); }

  /**
   * Stage 1 for one or more students: a stone (a block with no text) or a friend holds the switch, the
   * door is too high to jump or climb over, the blocks are pushed into the sockets (any order), the heavy
   * "4" needs two pushers when the group has two or more, and the exit stands on a ledge two cells high.
   */
  function defaultStage() {
    const grid = emptyGrid();
    for (let c = 0; c < COLS; c += 1) grid[ROWS - 1][c] = TILE.SOLID;
    for (let r = 15; r <= 16; r += 1) for (let c = 30; c < COLS; c += 1) grid[r][c] = TILE.SOLID;
    return {
      title: '곱셈 문을 열어라', subject: 'MATH', time_limit: 300, grid,
      entities: {
        playersSpawn: { x: 2, y: 16 },
        exitDoor: { x: 30, y: 14 },
        switches: [{ x: 8, y: 16, linkedDoor: 0 }],
        doors: [{ x: 17, y: 16, h: 4 }],
        sockets: [{ x: 23, y: 16, token: '5' }, { x: 24, y: 16, token: '×' }, { x: 25, y: 16, token: '4' }, { x: 26, y: 16, token: '=' }, { x: 27, y: 16, token: '20' }],
        blocks: [
          { text: '', x: 5, y: 16, heavy: false },
          { text: '5', x: 10, y: 16, heavy: false },
          { text: '×', x: 12, y: 16, heavy: false },
          { text: '4', x: 14, y: 16, heavy: true },
          { text: '=', x: 20, y: 16, heavy: false },
          { text: '20', x: 22, y: 16, heavy: false },
        ],
      },
    };
  }

  // ------------------------------------------------------------- stages from a teacher's problem
  const PROBLEM = { MAX_TOKENS: 7, MAX_DECOYS: 3, MAX_TOKEN_CHARS: 6, MAX_TEXT_CHARS: 80 };
  const chars = (t) => Array.from(t).length;
  // Problem layout: start 1, stone 3, switch 5, door 12, a wall one cell high at 15 (characters jump it,
  // blocks cannot be pushed over it: they are lifted over), loose blocks every other cell (a character fits
  // between two blocks), the sockets end at column 27, the exit ledge is columns 30-31.
  // A block pushed up to the wall from the left stops clear of the door (one character-width before the wall).
  // Beyond the wall the first block starts two cells away, so two characters can stand side by side behind it
  // (the heavy one needs two pushers; a character jumping down onto a friend would stand on the friend's head).
  const P_LAYOUT = { spawn: 1, stone: 3, switchAt: 5, door: 12, wall: 15, left: [7, 9, 11, 13], rightFrom: 18, lastSocket: 27 };
  const firstSocket = (n) => P_LAYOUT.lastSocket - n + 1;
  const rightCells = (n) => { const out = []; for (let c = P_LAYOUT.rightFrom; c <= firstSocket(n) - 2; c += 2) out.push(c); return out; };
  /** Cells where the loose blocks of a problem with n words start, taking the two sides of the wall in turn. */
  function looseCells(n) {
    const left = P_LAYOUT.left; const right = rightCells(n);
    const cells = [];
    for (let k = 0; k < Math.max(left.length, right.length); k += 1) {
      if (k < left.length) cells.push(left[k]);
      if (k < right.length) cells.push(right[k]);
    }
    return cells;
  }

  /**
   * Read a teacher's problem. Words are split by spaces. A word in [brackets] is a blank the group fills with
   * a block; the other words are printed in their sockets. Without any brackets every word is a blank (put
   * the words in order). Decoys are wrong blocks (spaces or commas between them).
   * @returns {{ok: true, tokens: {text: string, blank: boolean}[], decoys: string[], display: string} | {ok: false, error: string}}
   */
  function parseProblem(text, decoys = '') {
    const bad = (error) => ({ ok: false, error });
    const raw = typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
    if (!raw) return bad('문제를 입력해 주세요.');
    if (chars(raw) > PROBLEM.MAX_TEXT_CHARS) return bad(`문제는 ${PROBLEM.MAX_TEXT_CHARS}자까지 쓸 수 있어요.`);
    const words = raw.split(' ');
    const anyBracket = words.some((w) => /^\[.*\]$/.test(w));
    if (/[[\]]/.test(raw.replace(/(^|\s)\[[^\s[\]]+\](?=\s|$)/g, ' '))) return bad('[ ] 는 낱말 하나를 통째로 감싸야 해요. 예: 5 × [4] = [20]');
    const tokens = words.map((w) => {
      const blank = anyBracket ? /^\[.*\]$/.test(w) : true;
      return { text: blank && anyBracket ? w.slice(1, -1) : w, blank };
    });
    if (tokens.length > PROBLEM.MAX_TOKENS) return bad(`낱말은 ${PROBLEM.MAX_TOKENS}개까지 쓸 수 있어요(지금 ${tokens.length}개).`);
    const long = tokens.find((t) => chars(t.text) > PROBLEM.MAX_TOKEN_CHARS);
    if (long) return bad(`「${long.text}」이(가) 너무 길어요. 낱말 하나는 ${PROBLEM.MAX_TOKEN_CHARS}자까지예요.`);
    const list = (typeof decoys === 'string' ? decoys : Array.isArray(decoys) ? decoys.join(' ') : '').split(/[\s,]+/).filter(Boolean);
    if (list.length > PROBLEM.MAX_DECOYS) return bad(`함정 블록은 ${PROBLEM.MAX_DECOYS}개까지예요.`);
    const longDecoy = list.find((t) => chars(t) > PROBLEM.MAX_TOKEN_CHARS);
    if (longDecoy) return bad(`함정 블록 「${longDecoy}」이(가) 너무 길어요.`);
    const blanks = tokens.filter((t) => t.blank).length;
    const room = looseCells(tokens.length).length;
    if (blanks + list.length > room) return bad(`낱말이 ${tokens.length}개인 문제는 빈칸과 함정 블록을 합쳐 ${room}개까지 놓을 수 있어요(지금 ${blanks + list.length}개). 빈칸이나 함정을 줄여 주세요.`);
    const display = blanks === tokens.length ? `낱말 ${tokens.length}개를 순서대로` : tokens.map((t) => (t.blank ? '□' : t.text)).join(' ');
    return { ok: true, tokens, decoys: list, display };
  }

  /** The same order every time for the same problem (server and screens agree), but not the answer's order. */
  function shuffled(items, seedText) {
    let h = 2166136261;
    for (const ch of seedText) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i -= 1) {
      h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
      const j = h % (i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    // never hand out the blanks already in answer order when they could be mixed
    if (out.length > 1 && out.every((x, i) => x === items[i])) out.push(out.shift());
    return out;
  }

  /**
   * A stage built from a teacher's problem on the built-in layout: a stone or a friend holds the switch, the
   * door cannot be jumped, a low wall stands between the door and the sockets (blocks are lifted over it),
   * the sockets stand in a row before the exit ledge, and the blocks start mixed up on both sides of the wall.
   * At least one asked word starts before the wall (somebody has to lift it over); when two or more words
   * are asked, one that starts beyond the wall is heavy (two push it; it cannot be lifted).
   * @returns {{ok: true, map: object} | {ok: false, error: string}}
   */
  function stageFromProblem(text, decoys = '') {
    const parsed = parseProblem(text, decoys);
    if (!parsed.ok) return parsed;
    const n = parsed.tokens.length;
    const first = firstSocket(n);
    const grid = emptyGrid();
    for (let c = 0; c < COLS; c += 1) grid[ROWS - 1][c] = TILE.SOLID;
    for (let r = 15; r <= 16; r += 1) for (let c = 30; c < COLS; c += 1) grid[r][c] = TILE.SOLID;
    grid[16][P_LAYOUT.wall] = TILE.SOLID;
    const sockets = parsed.tokens.map((t, k) => ({ x: first + k, y: 16, token: t.text, hidden: t.blank }));
    const fixed = parsed.tokens.map((t, k) => ({ t, k })).filter(({ t }) => !t.blank)
      .map(({ t, k }) => ({ text: t.text, x: first + k, y: 16, heavy: false, fixed: true }));
    const asked = parsed.tokens.filter((t) => t.blank).map((t) => t.text);
    const loose = shuffled(asked.map((t) => ({ text: t, decoy: false })).concat(parsed.decoys.map((t) => ({ text: t, decoy: true }))), parsed.tokens.map((t) => t.text).join(' '));
    const cells = looseCells(n);
    const beyond = (k) => cells[k] > P_LAYOUT.wall;
    const swap = (i, j) => { [loose[i], loose[j]] = [loose[j], loose[i]]; };
    const askedAt = (side) => loose.findIndex((b, k) => !b.decoy && beyond(k) === side);
    // somebody has to lift a word over the wall
    if (asked.length >= 1 && askedAt(false) < 0) {
      const to = loose.findIndex((b, k) => !beyond(k));
      if (to >= 0) swap(askedAt(true), to);
    }
    // the heavy word starts beyond the wall (it can be pushed into its socket, never lifted)
    if (asked.length >= 2 && askedAt(true) < 0) {
      const to = loose.findIndex((b, k) => beyond(k) && b.decoy);
      const from = loose.findIndex((b, k) => !beyond(k) && !b.decoy && k !== askedAt(false));
      if (to >= 0 && from >= 0) swap(from, to);
    }
    const heavyIndex = asked.length >= 2 ? askedAt(true) : -1;
    const blocks = [{ text: '', x: P_LAYOUT.stone, y: 16, heavy: false }]
      .concat(loose.map((b, k) => ({ text: b.text, x: cells[k], y: 16, heavy: k === heavyIndex })))
      .concat(fixed);
    const answer = parsed.tokens.some((t) => !t.blank) ? parsed.tokens.map((t) => (t.blank ? `[${t.text}]` : t.text)).join(' ') : parsed.tokens.map((t) => t.text).join(' ');
    return {
      ok: true,
      map: {
        title: Array.from(parsed.display).slice(0, 60).join(''), subject: 'CUSTOM', time_limit: 300, grid,
        entities: {
          playersSpawn: { x: P_LAYOUT.spawn, y: 16 }, exitDoor: { x: 30, y: 14 },
          switches: [{ x: P_LAYOUT.switchAt, y: 16, linkedDoor: 0 }], doors: [{ x: P_LAYOUT.door, y: 16, h: 4 }],
          sockets, blocks,
        },
        problem: { text: answer, decoys: parsed.decoys }, // for the teacher only (the screens show `title`)
      },
    };
  }

  /** Problems that make a map unfair or unplayable (empty list when fine). Messages are for teachers. */
  function checkMap(map) {
    const problems = [];
    const g = map.grid;
    const solid = (c, r) => r >= 0 && r < ROWS && c >= 0 && c < COLS && (g[r][c] === TILE.SOLID || g[r][c] === TILE.CLIFF);
    const standable = (c, r) => r >= 0 && r < ROWS && c >= 0 && c < COLS && g[r][c] !== TILE.EMPTY;
    const e = map.entities;
    if (solid(e.playersSpawn.x, e.playersSpawn.y)) problems.push('학생 시작 위치가 벽 속에 있습니다.');
    if (solid(e.exitDoor.x, e.exitDoor.y)) problems.push('출구가 벽 속에 있습니다.');
    (e.sockets || []).forEach((s, i) => {
      if (!standable(s.x, s.y + 1)) problems.push(`정답 칸 ${i + 1}번 아래에 바닥이 없어 블록을 밀어 넣을 수 없습니다.`);
      if (solid(s.x, s.y)) problems.push(`정답 칸 ${i + 1}번이 벽 속에 있습니다.`);
    });
    (e.blocks || []).forEach((b, i) => {
      if (solid(b.x, b.y)) problems.push(`블록 ${i + 1}번이 벽 속에 있습니다.`);
      // a loose block against the board's edge or a wall cannot be pushed away from it (nobody fits behind it)
      else if (!b.fixed && (b.x === 0 || b.x === COLS - 1 || solid(b.x - 1, b.y) || solid(b.x + 1, b.y))) problems.push(`블록 ${i + 1}번이 벽이나 판 끝에 붙어 있어 한쪽으로 밀 수 없습니다. 한 칸 띄워 놓아 주세요.`);
    });
    const doors = (e.doors || []).length;
    (e.switches || []).forEach((s, i) => { if ((s.linkedDoor || 0) >= doors) problems.push(`스위치 ${i + 1}번에 이어진 문이 없습니다.`); });
    (e.doors || []).forEach((d, i) => { if (d.y - (d.h || 3) + 1 < 0) problems.push(`문 ${i + 1}번이 판 위로 넘칩니다.`); });
    (e.blocks || []).forEach((b, i) => {
      if (b.fixed && !(e.sockets || []).some((q) => q.x === b.x && q.y === b.y && (q.token || '') === (b.text || ''))) problems.push(`미리 놓인 블록 ${i + 1}번이 맞는 정답 칸 위에 있지 않습니다.`);
    });
    const tokens = (e.sockets || []).map((s) => s.token || '').filter(Boolean);
    const texts = (e.blocks || []).map((b) => b.text || '');
    for (const t of new Set(tokens)) {
      const need = tokens.filter((x) => x === t).length;
      if (texts.filter((x) => x === t).length < need) problems.push(`정답 칸 「${t}」에 맞는 블록이 모자랍니다.`);
    }
    return problems;
  }

  // ------------------------------------------------------------- world
  const playerSpawn = (world, slot) => ({ x: world.spawn.x * CELL + 2 + (slot % MAX_PLAYERS) * 10, y: world.spawn.y * CELL + CELL - PLAYER_H });
  const blockHome = (b) => ({ x: b.x * CELL + (CELL - BLOCK) / 2, y: b.y * CELL + CELL - BLOCK });

  /** A board from a map (the map is copied, never changed). */
  function createWorld(map) {
    const m = JSON.parse(JSON.stringify(map || defaultStage()));
    const e = m.entities;
    const cellOk = (q) => q && Number.isInteger(q.x) && Number.isInteger(q.y);
    if (!Array.isArray(m.grid) || m.grid.length !== ROWS || !m.grid.every((row) => Array.isArray(row) && row.length === COLS)
      || !e || !cellOk(e.playersSpawn) || !cellOk(e.exitDoor)) {
      throw new Error('PicoEngine.createWorld: the map is not a 32 x 18 board with a start and an exit');
    }
    const world = {
      tick: 0,
      grid: m.grid,
      spawn: { x: e.playersSpawn.x, y: e.playersSpawn.y },
      exit: { x: e.exitDoor.x, y: e.exitDoor.y },
      players: [],
      blocks: (e.blocks || []).map((b, i) => {
        const home = blockHome(b);
        // fixed: printed in its socket from the start (a word of the problem that is given, not asked)
        return { i, text: String(b.text ?? ''), heavy: b.heavy === true, fixed: b.fixed === true, home, x: home.x, y: home.y, w: BLOCK, h: BLOCK, vx: 0, vy: 0, onGround: false, locked: b.fixed === true, wrongAt: -1, wrongTicks: 0, carriedBy: -1 };
      }),
      switches: (e.switches || []).map((s) => ({ x: s.x * CELL + 5, y: s.y * CELL + CELL - 12, w: CELL - 10, h: 12, door: s.linkedDoor || 0, pressed: false })),
      doors: (e.doors || []).map((d) => {
        const h = d.h || 3;
        return { x: d.x * CELL + (CELL - DOOR_W) / 2, y: (d.y - h + 1) * CELL, w: DOOR_W, h: h * CELL, progress: 0 };
      }),
      // hidden: the screen shows "?" instead of the token (the answer is not printed on the floor)
      sockets: (e.sockets || []).map((s) => ({ cx: s.x, cy: s.y, token: String(s.token ?? ''), hidden: s.hidden === true, filled: -1 })),
      doorsForced: false,
      exitOpen: false,
      cleared: false,
    };
    for (const b of world.blocks) {
      if (!b.fixed) continue;
      const at = world.sockets.findIndex((q) => q.filled < 0 && q.cx * CELL + (CELL - BLOCK) / 2 === b.home.x && (q.cy + 1) * CELL === b.home.y + BLOCK);
      if (at >= 0) world.sockets[at].filled = b.i;
    }
    world.exitOpen = world.sockets.every((q) => q.filled >= 0);
    return world;
  }

  function findPlayer(world, slot) { return world.players.find((p) => p.slot === slot) || null; }

  /** Put a character on the board (at the start). Returns it, or null when the board is full. */
  function addPlayer(world, slot, { name = '', color = 0 } = {}) {
    const old = findPlayer(world, slot);
    if (old) { old.active = true; old.name = name; old.color = color; return old; }
    if (world.players.length >= MAX_PLAYERS) return null;
    const at = playerSpawn(world, slot);
    const p = {
      slot, name, color, isPlayer: true, active: true, x: at.x, y: at.y, w: PLAYER_W, h: PLAYER_H, vx: 0, vy: 0,
      facing: 1, onGround: false, supported: false, ridingOn: null, dx: 0, dy: 0, input: { left: false, right: false, jump: false, grab: false },
      carrying: -1, grabPressed: false,
    };
    world.players.push(p);
    return p;
  }

  /** A carried block goes back to where it started (its carrier left, was taken out or fell off the board). */
  function dropHome(world, p) {
    const b = p.carrying >= 0 ? world.blocks[p.carrying] : null;
    p.carrying = -1;
    if (!b) return;
    b.carriedBy = -1; b.x = b.home.x; b.y = b.home.y; b.vx = 0; b.vy = 0; b.wrongAt = -1; b.wrongTicks = 0;
  }

  function removePlayer(world, slot) {
    const gone = findPlayer(world, slot);
    if (gone) dropHome(world, gone);
    world.players = world.players.filter((p) => p.slot !== slot);
    for (const p of world.players) if (p.ridingOn === slot) { p.ridingOn = null; p.supported = false; }
  }

  /** An inactive character (its student's screen is gone for now) stands still and does not count for the exit. */
  function setActive(world, slot, active) {
    const p = findPlayer(world, slot);
    if (!p) return;
    p.active = !!active;
    if (!p.active) { p.input = { left: false, right: false, jump: false, grab: false }; p.grabPressed = false; dropHome(world, p); }
  }

  /** Key states. `grab` acts once per press (the step after it goes down), not while it is held. */
  function setInput(world, slot, input) {
    const p = findPlayer(world, slot);
    if (!p || !p.active) return;
    const grab = !!(input && input.grab);
    if (grab && !p.input.grab) p.grabPressed = true;
    p.input = { left: !!(input && input.left), right: !!(input && input.right), jump: !!(input && input.jump), grab };
  }

  function forceOpenDoors(world) { world.doorsForced = true; }

  /** Every block that is not locked in a socket goes back to where it started. */
  function resetBlocks(world) {
    for (const p of world.players) p.carrying = -1;
    for (const b of world.blocks) {
      if (b.locked) continue;
      b.x = b.home.x; b.y = b.home.y; b.vx = 0; b.vy = 0; b.wrongAt = -1; b.wrongTicks = 0; b.carriedBy = -1;
    }
  }

  // ------------------------------------------------------------- collisions
  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const tileAt = (world, c, r) => (r < 0 || r >= ROWS ? TILE.EMPTY : world.grid[r][c]);
  // The board edges are walls (a column outside the board is solid at every height).
  const solidAt = (world, c, r) => c < 0 || c >= COLS || tileAt(world, c, r) === TILE.SOLID || tileAt(world, c, r) === TILE.CLIFF;
  const closedDoors = (world) => world.doors.filter((d) => d.progress < DOOR_OPEN_AT);

  /** Move sideways and stop at walls and closed doors. `others`: boxes that also stop it. */
  function moveX(world, e, dx, others = [], gap = 0) {
    if (!dx) return 0;
    const start = e.x;
    e.x += dx;
    const top = Math.floor(e.y / CELL);
    const bottom = Math.floor((e.y + e.h - EPS) / CELL);
    // `gap`: stop this far before a wall (checked at the wall's distance and at the box's own edge)
    if (dx > 0) {
      for (const probe of gap ? [e.x + e.w + gap - EPS, e.x + e.w - EPS] : [e.x + e.w - EPS]) {
        const c = Math.floor(probe / CELL);
        for (let r = top; r <= bottom; r += 1) if (solidAt(world, c, r)) { e.x = Math.min(e.x, c * CELL - e.w - (probe === e.x + e.w - EPS ? 0 : gap)); break; }
      }
      if (e.x < start) e.x = start;
    } else {
      for (const probe of gap ? [e.x - gap, e.x] : [e.x]) {
        const c = Math.floor(probe / CELL);
        for (let r = top; r <= bottom; r += 1) if (solidAt(world, c, r)) { e.x = Math.max(e.x, (c + 1) * CELL + (probe === e.x ? 0 : gap)); break; }
      }
      if (e.x > start) e.x = start;
    }
    // Only a box that was ahead stops it: something it already overlaps (a door that closed on it) lets it walk out.
    for (const box of closedDoors(world).concat(others)) {
      if (box === e || !overlap(e, box)) continue;
      if (dx > 0 && box.x >= start + e.w - 0.5) e.x = Math.min(e.x, box.x - e.w);
      else if (dx < 0 && box.x + box.w <= start + 0.5) e.x = Math.max(e.x, box.x + box.w);
    }
    return e.x - start;
  }

  /** Fall or rise; land on tiles, one-way platforms, closed doors and the given boxes. Returns the box landed on. */
  function moveY(world, e, dy, boxes = []) {
    const prevBottom = e.y + e.h;
    e.y += dy;
    let landedOn = null;
    const left = Math.floor(e.x / CELL);
    const right = Math.floor((e.x + e.w - EPS) / CELL);
    if (dy > 0) {
      const r = Math.floor((e.y + e.h - EPS) / CELL);
      for (let c = left; c <= right; c += 1) {
        if (solidAt(world, c, r) && r >= 0 && r < ROWS) { e.y = r * CELL - e.h; landedOn = 'ground'; break; }
        if (tileAt(world, c, r) === TILE.ONEWAY || tileAt(world, c, r - 1) === TILE.ONEWAY) {
          const rr = tileAt(world, c, r) === TILE.ONEWAY ? r : r - 1;
          const surface = rr * CELL + ONEWAY_TOP;
          if (prevBottom <= surface + 0.01 && e.y + e.h >= surface) { e.y = surface - e.h; landedOn = 'ground'; break; }
        }
      }
      if (!landedOn) {
        for (const box of closedDoors(world).concat(boxes)) {
          if (box === e) continue;
          const xs = e.x < box.x + box.w && e.x + e.w > box.x;
          if (xs && prevBottom <= box.y + 0.01 && e.y + e.h >= box.y) { e.y = box.y - e.h; landedOn = box; break; }
        }
      }
    } else if (dy < 0) {
      const r = Math.floor(e.y / CELL);
      for (let c = left; c <= right; c += 1) if (solidAt(world, c, r) && r >= 0) { e.y = (r + 1) * CELL; e.vy = 0; break; }
      for (const box of boxes) {
        if (box === e || box.isPlayer || !overlap(e, box)) continue; // heads do not bump into friends' feet
        if (e.y < box.y + box.h && prevBottom - e.h >= box.y + box.h - 0.01) { e.y = box.y + box.h; e.vy = 0; }
      }
    }
    if (landedOn) e.vy = 0;
    return landedOn;
  }

  // ------------------------------------------------------------- lifting and putting down
  const LIFT_REACH = 8; // px between a character and the block in front that it can lift
  const free = (b) => !b.locked && b.carriedBy < 0;
  /** Where a carried block sits: centred on the carrier's head. */
  function placeOnHead(p, b) { b.x = p.x + p.w / 2 - b.w / 2; b.y = p.y - b.h; b.vx = 0; b.vy = 0; }
  const standsOn = (top, base) => Math.abs(top.y + top.h - base.y) < 2 && top.x < base.x + base.w && top.x + top.w > base.x;

  /** The light block right in front of p, on the same floor, with nothing on it; or null. */
  function liftable(world, p) {
    const dir = p.facing >= 0 ? 1 : -1;
    let best = null;
    let bestGap = Infinity;
    for (const b of world.blocks) {
      if (!free(b) || b.heavy || b.fixed || !b.onGround) continue;
      if (Math.abs(b.y + b.h - (p.y + p.h)) > 4) continue;
      const gap = dir > 0 ? b.x - (p.x + p.w) : p.x - (b.x + b.w);
      if (gap < -4 || gap > LIFT_REACH || gap >= bestGap) continue;
      if (world.players.some((o) => o !== p && standsOn(o, b))) continue;
      if (world.blocks.some((o) => o !== b && free(o) && standsOn(o, b))) continue;
      best = b; bestGap = gap;
    }
    return best;
  }

  const boxHitsTiles = (world, box) => {
    for (let c = Math.floor(box.x / CELL); c <= Math.floor((box.x + box.w - EPS) / CELL); c += 1) {
      for (let r = Math.floor(box.y / CELL); r <= Math.floor((box.y + box.h - EPS) / CELL); r += 1) if (solidAt(world, c, r)) return true;
    }
    return false;
  };

  /**
   * Where p would put its block down: the next whole cell ahead, at its feet, then straight down to the ground.
   * Null when that cell is a wall or a closed door, holds a block or a character, or the block would land on
   * something that is not the ground.
   */
  function dropSpot(world, p) {
    const b = p.carrying >= 0 ? world.blocks[p.carrying] : null;
    if (!b) return null;
    const dir = p.facing >= 0 ? 1 : -1;
    const inset = (CELL - b.w) / 2;
    let c = Math.floor((dir > 0 ? p.x + p.w + 1 : p.x - 1) / CELL);
    if (dir > 0 && c * CELL + inset < p.x + p.w) c += 1;
    if (dir < 0 && c * CELL + inset + b.w > p.x) c -= 1;
    const box = { x: c * CELL + inset, y: p.y + p.h - b.h, w: b.w, h: b.h, vy: 0 };
    const looseBlocks = world.blocks.filter((o) => o !== b && free(o));
    const others = world.players.filter((o) => o !== p);
    // the way from the character's front to the far side of that cell must be clear too (a door can stand
    // in the gap between the character and the cell, so the block would land on the door's other side)
    const near = dir > 0 ? p.x + p.w : box.x;
    const far = dir > 0 ? box.x + box.w : p.x;
    const reach = { x: Math.min(near, far), y: box.y, w: Math.abs(far - near), h: box.h };
    if (boxHitsTiles(world, box) || boxHitsTiles(world, reach)) return null;
    if (closedDoors(world).concat(looseBlocks, others).some((o) => overlap(box, o) || overlap(reach, o))) return null;
    let landed = null;
    for (let k = 0; k < ROWS * CELL / 4 && !landed; k += 1) {
      landed = moveY(world, box, 4, looseBlocks);
      if (box.y > ROWS * CELL) return null;
    }
    if (landed !== 'ground') return null;
    if (others.some((o) => overlap(box, o))) return null;
    return { x: box.x, y: box.y };
  }

  /** One press of the grab key: lift the block in front, or put the carried one down. */
  function grab(world, p, events) {
    if (!p.active || !p.onGround) return;
    if (p.carrying >= 0) {
      const at = dropSpot(world, p);
      if (!at) return;
      const b = world.blocks[p.carrying];
      b.x = at.x; b.y = at.y; b.vx = 0; b.vy = 0; b.onGround = true; b.carriedBy = -1;
      p.carrying = -1;
      events.push({ type: 'block_dropped', slot: p.slot, block: b.i, text: b.text });
      return;
    }
    if (world.players.some((o) => o.ridingOn === p.slot)) return; // a friend stands on my head
    const b = liftable(world, p);
    if (!b) return;
    // nobody may be where the block goes (a friend just about to land on my head would fall through it)
    const head = { x: p.x + p.w / 2 - b.w / 2, y: p.y - b.h, w: b.w, h: b.h };
    if (world.players.some((o) => o !== p && overlap(head, o))) return;
    b.carriedBy = p.slot; b.wrongAt = -1; b.wrongTicks = 0; b.onGround = false;
    p.carrying = b.i;
    placeOnHead(p, b);
    events.push({ type: 'block_lifted', slot: p.slot, block: b.i, text: b.text });
  }

  // ------------------------------------------------------------- one step (1/60 s)
  function step(world) {
    const events = [];
    world.tick += 1;
    const active = world.players.filter((p) => p.active);
    const needForHeavy = Math.max(1, Math.min(2, active.length));

    // 0. Grab presses (each press acts once).
    for (const p of world.players) {
      if (!p.grabPressed) continue;
      p.grabPressed = false;
      grab(world, p, events);
    }

    // 1. Blocks: count pushers, push whole rows of touching blocks, move, fall. A carried block is out of this.
    const loose = world.blocks.filter(free);
    const touchingAhead = (b, dir) => loose.find((f) => f !== b && b.y < f.y + f.h - 2 && b.y + b.h > f.y + 2
      && (dir > 0 ? Math.abs(f.x - (b.x + b.w)) <= 1.5 : Math.abs(b.x - (f.x + f.w)) <= 1.5)) || null;
    const want = new Map(); // block -> wanted vx this step (0: nobody pushes it)
    for (const b of loose) {
      const pushers = { 1: 0, '-1': 0 };
      for (const p of world.players) {
        const dir = (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0);
        if (!dir || !p.active || !p.onGround) continue; // only a character standing on something pushes
        const vertical = p.y < b.y + b.h - 2 && p.y + p.h > b.y + 2;
        const touching = dir > 0 ? p.x + p.w >= b.x - 1 && p.x + p.w <= b.x + b.w / 2 : p.x <= b.x + b.w + 1 && p.x >= b.x + b.w / 2;
        if (vertical && touching) pushers[dir] += 1;
      }
      const dir = pushers[1] > pushers[-1] ? 1 : pushers[-1] > pushers[1] ? -1 : 0;
      if (!dir) continue;
      // the row of blocks this one pushes: all must be movable by these pushers; it goes at the slowest one's speed
      const row = [b];
      for (let f = touchingAhead(b, dir); f && !row.includes(f) && row.length < loose.length; f = touchingAhead(f, dir)) row.push(f);
      const enough = row.every((x) => pushers[dir] >= (x.heavy ? needForHeavy : 1));
      if (!enough) continue;
      const speed = dir * SPEED * Math.min(...row.map((x) => (x.heavy ? HEAVY_PUSH : LIGHT_PUSH)));
      for (const x of row) if (!want.has(x) || Math.abs(speed) < Math.abs(want.get(x))) want.set(x, speed);
    }
    // the block in front moves first, so the ones behind follow it closely
    const blockOrder = loose.slice().sort((a, c) => (Math.sign(want.get(c) || c.vx) || 1) * (c.x - a.x));
    for (const b of blockOrder) {
      b.vx = want.has(b) ? want.get(b) : b.vx * 0.7;
      if (Math.abs(b.vx) < 0.05) b.vx = 0;
      const otherBlocks = loose.filter((o) => o !== b);
      const moved = moveX(world, b, b.vx, otherBlocks, BLOCK_WALL_GAP);
      if (Math.abs(moved - b.vx) > 1e-6) b.vx = 0; // stopped by something
      b.vy = Math.min(MAX_FALL, b.vy + GRAVITY);
      b.onGround = !!moveY(world, b, b.vy, otherBlocks);
      if (b.y > FALL_LIMIT) { b.x = b.home.x; b.y = b.home.y; b.vx = 0; b.vy = 0; }
    }

    // 2. Sockets: a block at rest in a socket locks when it is the right one.
    for (const b of world.blocks) {
      if (!free(b)) continue;
      let inSocket = -1;
      if (b.onGround && b.vx === 0) {
        world.sockets.forEach((s, i) => {
          const scx = s.cx * CELL + CELL / 2;
          if (s.filled < 0 && Math.abs(b.x + b.w / 2 - scx) <= SOCKET_SNAP && Math.abs(b.y + b.h - (s.cy + 1) * CELL) < 1) inSocket = i;
        });
      }
      if (inSocket < 0) { b.wrongAt = -1; b.wrongTicks = 0; continue; }
      const s = world.sockets[inSocket];
      if (s.token === '' || s.token === b.text) {
        b.locked = true;
        b.x = s.cx * CELL + (CELL - b.w) / 2;
        s.filled = b.i;
        events.push({ type: 'socket_filled', socket: inSocket, text: b.text });
      } else {
        if (b.wrongAt !== inSocket) {
          b.wrongAt = inSocket;
          b.wrongTicks = 0;
          events.push({ type: 'socket_wrong', socket: inSocket, text: b.text, token: s.token });
        }
        b.wrongTicks += 1;
        if (b.wrongTicks >= WRONG_RETURN) {
          b.x = b.home.x; b.y = b.home.y; b.vx = 0; b.vy = 0; b.wrongAt = -1; b.wrongTicks = 0;
          events.push({ type: 'block_returned', block: b.i, text: b.text });
        }
      }
    }
    if (!world.exitOpen && world.sockets.every((s) => s.filled >= 0)) { world.exitOpen = true; events.push({ type: 'exit_open' }); }

    // 3. Characters, lowest first, so the one carrying another has already moved.
    const order = world.players.slice().sort((a, b) => b.y - a.y);
    const blocks = world.blocks.filter(free); // a locked block has sunk into its socket; a carried one is on a head
    for (const p of order) {
      const startX = p.x;
      const startY = p.y;
      const dir = p.active ? (p.input.right ? 1 : 0) - (p.input.left ? 1 : 0) : 0;
      if (dir) p.facing = dir;
      // ride: move with the one below
      const carrier = p.ridingOn !== null ? findPlayer(world, p.ridingOn) : null;
      if (carrier) {
        moveX(world, p, carrier.dx, blocks);
        p.y += carrier.dy;
      }
      // jump
      if (p.active && p.input.jump && p.supported) { p.vy = JUMP; p.ridingOn = null; p.supported = false; }
      // walk (a block that did not move stops the character at its side)
      moveX(world, p, dir * SPEED, blocks);
      // fall and land
      p.vy = Math.min(MAX_FALL, p.vy + GRAVITY);
      // a friend carrying a block is as tall as the block's top (you stand on the block, riding the carrier)
      const others = world.players.filter((o) => o !== p && Math.abs(o.x + o.w / 2 - (p.x + p.w / 2)) < PLAYER_W * 0.9)
        .map((o) => (o.carrying >= 0 ? { isPlayer: true, slot: o.slot, supported: o.supported, x: o.x, y: o.y - BLOCK, w: o.w, h: o.h + BLOCK } : o));
      const landed = moveY(world, p, p.vy, blocks.concat(others));
      if (landed && others.includes(landed)) {
        p.ridingOn = landed.slot;
        p.supported = landed.supported;
      } else {
        p.ridingOn = null;
        p.supported = !!landed;
      }
      p.onGround = !!landed;
      if (p.y > FALL_LIMIT) {
        const at = playerSpawn(world, p.slot);
        p.x = at.x; p.y = at.y; p.vx = 0; p.vy = 0; p.ridingOn = null; p.supported = false;
        dropHome(world, p);
      }
      if (p.carrying >= 0) placeOnHead(p, world.blocks[p.carrying]);
      p.dx = p.x - startX;
      p.dy = p.y - startY;
    }

    // 4. Switches and doors.
    for (const s of world.switches) s.pressed = world.players.some((p) => overlap(p, s)) || world.blocks.some((b) => b.carriedBy < 0 && overlap(b, s));
    world.doors.forEach((d, i) => {
      const open = world.doorsForced || world.switches.some((s) => s.pressed && s.door === i);
      d.progress = open ? Math.min(1, d.progress + DOOR_RATE) : Math.max(0, d.progress - DOOR_RATE);
    });

    // 5. Exit.
    if (!world.cleared && world.exitOpen && active.length > 0) {
      const box = exitRect(world);
      const inside = (p) => p.x + p.w / 2 >= box.x && p.x + p.w / 2 <= box.x + box.w && p.y + p.h > box.y && p.y + p.h <= box.y + box.h + 0.5;
      if (active.every(inside)) { world.cleared = true; events.push({ type: 'cleared', tick: world.tick }); }
    }
    return events;
  }

  /** The exit: two cells high, standing on the exit cell. */
  function exitRect(world) { return { x: world.exit.x * CELL + 4, y: (world.exit.y - 1) * CELL, w: CELL - 8, h: 2 * CELL }; }

  // ------------------------------------------------------------- network
  const r1 = (v) => Math.round(v * 10) / 10;

  /** What the screens need to draw the board (the map itself is sent once, with the stage start). */
  function snapshot(world) {
    return {
      t: world.tick,
      p: world.players.map((p) => [p.slot, r1(p.x), r1(p.y), p.facing, p.active ? 1 : 0, p.onGround ? 1 : 0, p.carrying + 1]),
      b: world.blocks.map((b) => [r1(b.x), r1(b.y), b.locked ? 1 : b.wrongAt >= 0 ? 2 : 0]),
      sw: world.switches.map((s) => (s.pressed ? 1 : 0)),
      d: world.doors.map((d) => r1(d.progress)),
      s: world.sockets.map((s) => s.filled + 1), // 0: empty, n: block n-1 is in it
      x: (world.exitOpen ? 1 : 0) | (world.cleared ? 2 : 0) | (world.doorsForced ? 4 : 0),
    };
  }

  /** Put a snapshot into a screen's own copy of the board. `roster`: slot -> {name, color}. */
  function applySnapshot(world, snap, roster = {}) {
    world.tick = snap.t;
    world.players = snap.p.map(([slot, x, y, facing, active, onGround, carrying]) => {
      const info = roster[slot] || {};
      return { slot, x, y, facing, active: active === 1, onGround: onGround === 1, carrying: (carrying || 0) - 1, w: PLAYER_W, h: PLAYER_H, name: info.name || '', color: info.color || 0 };
    });
    for (const b of world.blocks) b.carriedBy = -1;
    for (const p of world.players) if (world.blocks[p.carrying]) world.blocks[p.carrying].carriedBy = p.slot;
    snap.b.forEach(([x, y, state], i) => {
      const b = world.blocks[i];
      if (!b) return;
      b.x = x; b.y = y; b.locked = state === 1; b.wrongAt = state === 2 ? 0 : -1;
    });
    snap.sw.forEach((v, i) => { if (world.switches[i]) world.switches[i].pressed = v === 1; });
    snap.d.forEach((v, i) => { if (world.doors[i]) world.doors[i].progress = v; });
    snap.s.forEach((v, i) => { if (world.sockets[i]) world.sockets[i].filled = v - 1; });
    world.exitOpen = (snap.x & 1) !== 0;
    world.cleared = (snap.x & 2) !== 0;
    world.doorsForced = (snap.x & 4) !== 0;
    return world;
  }

  return {
    CELL, COLS, ROWS, STEP_MS, PLAYER_W, PLAYER_H, BLOCK, MAX_PLAYERS, TILE, ONEWAY_TOP,
    defaultStage, checkMap, parseProblem, stageFromProblem, PROBLEM, createWorld, addPlayer, removePlayer, setActive, setInput, forceOpenDoors, resetBlocks,
    step, snapshot, applySnapshot, exitRect, overlap, liftable, dropSpot,
  };
}));
