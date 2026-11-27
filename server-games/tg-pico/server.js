'use strict';
// 피코 (pico) as a server game: one room per class, six groups (모둠) per room, WebSocket for the
// teacher (/ws/teacher) and the students (/ws/student). Identity comes from the gateway (kit/context):
// there is no join code, no name field, no QR. A student is told apart by actor_id (two students with
// the same name are two people). Custom maps made in the studio are uploaded over HTTP and are class data.
//
// GAME-P1: one character per student. The server runs every group's board (shared/engine.js, 60 steps a
// second of game time), takes the students' key states (INPUT) and sends the board 20 times a second
// (SNAPSHOT). The server decides when a stage is cleared; a student's screen cannot claim it.
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { requireContext, readContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const ws = require('./kit/ws');
const { sendJson, readJson, rejectUpgrade } = require('./kit/http');
const PicoEngine = require('./shared/engine');

const PORT = Number(process.env.PORT) || 8080;
// engine.js is the same file for the server and every screen; it is served outside the role folders like tg-client.js.
// render.js (the board drawing used by the student screen and the studio) and the pixel font are shared the same way.
const SHARED_DIR = path.join(__dirname, 'shared');
const MOUNTS = {
  '/engine.js': path.join(SHARED_DIR, 'engine.js'),
  '/render.js': path.join(SHARED_DIR, 'render.js'),
  '/galmuri11-bold.woff2': path.join(SHARED_DIR, 'fonts', 'Galmuri11-Bold.woff2'),
};
const serve = serveStatic(path.join(__dirname, 'public'), { mounts: MOUNTS });
const SHARED_PATHS = new Set(['/tg-client.js', ...Object.keys(MOUNTS)]);

// ---------------------------------------------------------------- limits
const TOTAL_GROUPS = 6;
const MAX_STUDENTS = 500;
const MAX_HINT_CHARS = 200;
const MAX_CLEARED = 500;
const GROUP_SIZE = PicoEngine.MAX_PLAYERS; // characters on one board
const TICK_MS = 50; // the boards are moved and sent 20 times a second
const MAX_STEPS_PER_TICK = 10; // a late timer never makes a board jump ahead by more than this
const AWAY_MS = 10000; // a character whose screen is gone stays this long, then leaves the board
const RATE_PER_SECOND = 40; // messages a student's connection may send (burst RATE_BURST)
const RATE_BURST = 80;
// Custom maps (see validateMap). The LAN studio draws a 32 x 18 grid; its default map has 1 switch, 1 door,
// 5 blocks and 5 sockets. The limits leave far more room than a lesson needs and still keep a class's saved
// state small (a map is about 3 KB; 20 maps are well under 100 KB).
const MAP_COLS = 32;
const MAP_ROWS = 18;
const MAP_LIMITS = { switches: 64, doors: 64, sockets: 128, blocks: 128 };
const MAP_RAW_ITEMS = 2000; // before duplicates (same cell) are dropped
const MAX_MAPS = 20;
const MAP_BODY_BYTES = 128 * 1024;
const MAP_TITLE_CHARS = 60;
const MAP_TOKEN_CHARS = 20;

const SUBJECTS = new Set(['MATH', 'KOREAN', 'SCIENCE', 'SOCIAL', 'ENGLISH', 'CUSTOM']);
const STATUSES = new Set(['WAITING', 'IN_PROGRESS', 'PAUSED', 'TIME_UP', 'CLEARED', 'CLOSED', 'STUCK']);
const DEFAULT_TIME_LIMIT = 300;
const EXTRA_SECONDS = 60; // "1분 더" after the time is up
const TEACHER_EVENTS = new Set([
  'REGISTER_TEACHER_DASHBOARD', 'START_STAGE_COMMAND',
  'PAUSE_STAGE_COMMAND', 'END_GROUP_SESSION', 'TEACHER_INTERVENE', 'SET_STAGE_SET',
]);
const STAGE_EVENT_KINDS = new Set(['socket_filled', 'socket_wrong', 'block_returned', 'exit_open']);
const DEFAULT_CONFIG = { stageSet: [] }; // what to play is the stage set (problems the teacher typed, studio maps)

function cleanText(value, max) {
  return typeof value === 'string' ? Array.from(value.replace(/[\u0000-\u001f\u007f]/g, ' ')).slice(0, max).join('').trim() : '';
}
const copy = (value) => JSON.parse(JSON.stringify(value));
const isInt = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;

// ---------------------------------------------------------------- custom maps
/**
 * A map from the studio, or from a saved state: build a clean copy, or say why not.
 * Unknown fields are dropped. Tiles are 0 (empty), 1 (floor), 2 (cliff), 3 (one-way platform) on exactly
 * MAP_ROWS x MAP_COLS cells. Entities sit on cells (x 0..31, y 0..17). Two entities of one kind on the same
 * cell count once. Past MAP_LIMITS the map is refused (nothing is cut).
 * @returns {{ok: true, map: object} | {ok: false, error: string}}
 */
function validateMap(input) {
  const bad = (error) => ({ ok: false, error });
  if (!input || typeof input !== 'object' || Array.isArray(input)) return bad('맵 모양이 올바르지 않습니다.');
  const title = cleanText(input.title, MAP_TITLE_CHARS);
  if (!title) return bad('스테이지 제목을 입력해 주세요.');
  const subject = SUBJECTS.has(input.subject) ? input.subject : 'CUSTOM';
  const timeLimit = input.time_limit === undefined || input.time_limit === null ? 180 : Number(input.time_limit);
  if (!isInt(timeLimit, 30, 600)) return bad('제한 시간은 30초에서 600초 사이여야 합니다.');
  if (!Array.isArray(input.grid) || input.grid.length !== MAP_ROWS) return bad(`지형은 ${MAP_ROWS}줄이어야 합니다.`);
  const grid = [];
  for (const row of input.grid) {
    if (!Array.isArray(row) || row.length !== MAP_COLS) return bad(`지형은 한 줄에 ${MAP_COLS}칸이어야 합니다.`);
    if (!row.every((t) => isInt(t, 0, 3))) return bad('지형 칸의 값이 올바르지 않습니다.');
    grid.push(row.slice());
  }
  const e = input.entities;
  if (!e || typeof e !== 'object' || Array.isArray(e)) return bad('맵의 놓인 물건 정보가 없습니다.');
  const cell = (p) => p && typeof p === 'object' && isInt(p.x, 0, MAP_COLS - 1) && isInt(p.y, 0, MAP_ROWS - 1);
  if (!cell(e.playersSpawn)) return bad('학생 시작 위치가 올바르지 않습니다.');
  if (!cell(e.exitDoor)) return bad('출구 위치가 올바르지 않습니다.');
  const list = (name, build) => {
    const raw = e[name] === undefined ? [] : e[name];
    if (!Array.isArray(raw)) return null;
    if (raw.length > MAP_RAW_ITEMS) return 'many';
    const seen = new Set();
    const out = [];
    for (const item of raw) {
      if (!cell(item)) return null;
      const key = `${item.x},${item.y}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const built = build(item);
      if (!built) return null;
      out.push(built);
    }
    return out;
  };
  const switches = list('switches', (s) => (s.linkedDoor === undefined || isInt(s.linkedDoor, 0, MAP_LIMITS.doors - 1) ? { x: s.x, y: s.y, linkedDoor: s.linkedDoor || 0 } : null));
  const doors = list('doors', (d) => (d.h === undefined || isInt(d.h, 1, MAP_ROWS) ? { x: d.x, y: d.y, h: d.h || 3, open: false } : null));
  const sockets = list('sockets', (s) => ({ x: s.x, y: s.y, token: cleanText(s.token, MAP_TOKEN_CHARS), hidden: s.hidden === true }));
  const blocks = list('blocks', (b) => ({ text: cleanText(b.text, MAP_TOKEN_CHARS), x: b.x, y: b.y, heavy: b.heavy === true, fixed: b.fixed === true }));
  const lists = { switches, doors, sockets, blocks };
  for (const [name, value] of Object.entries(lists)) {
    if (value === null) return bad('맵의 놓인 물건 정보가 올바르지 않습니다.');
    if (value === 'many' || value.length > MAP_LIMITS[name]) return bad('맵에 놓인 물건이 너무 많습니다.');
  }
  return {
    ok: true,
    map: {
      title, subject, time_limit: timeLimit, grid,
      entities: { playersSpawn: { x: e.playersSpawn.x, y: e.playersSpawn.y }, exitDoor: { x: e.exitDoor.x, y: e.exitDoor.y }, switches, doors, sockets, blocks },
    },
  };
}

const mapSummary = (m) => ({ id: m.id, title: m.title, subject: m.subject, time_limit: m.time_limit, savedAt: m.savedAt });

// ---------------------------------------------------------------- rooms
const newGroup = (groupId) => ({
  groupId, currentStage: 1, stageStartTime: null, stageElapsedSeconds: 0, isStarted: false, isClosed: false,
  clearedStages: [], totalSeconds: 0, status: 'WAITING', attempt: 0,
  played: [], // actor ids that had a character on this group's board in this run (for the results)
  // the board (not saved: a restarted server lays the stage out again from its map)
  world: null, map: null, slots: new Map(), away: new Map(), benched: new Set(), lastStepAt: 0, stepDebt: 0, timeLimit: null,
});

function createRoom(ctx, previous) {
  const groups = {};
  const participants = {};
  for (let i = 1; i <= TOTAL_GROUPS; i += 1) { groups[i] = newGroup(i); participants[i] = new Map(); }
  return {
    // Class data: kept when the teacher reopens the room (carried over from `previous`).
    config: previous && previous.config ? copy(previous.config) : copy(DEFAULT_CONFIG),
    maps: previous && previous.maps ? copy(previous.maps) : [],
    // One run's data: starts empty on every run.
    groups,
    students: new Map(), // actor_id -> {name, groupId, colorIdx, joinedAt, socket}
    participants, // groupId -> Map(actor_id -> name): everybody who was in the group, even after leaving
    teachers: new Set(), // live teacher connections
    disposed: false,
    updateTimer: null,
    dispose() {
      this.disposed = true;
      if (this.updateTimer) clearTimeout(this.updateTimer);
      for (const g of Object.values(this.groups)) for (const timer of g.away.values()) clearTimeout(timer);
      for (const t of this.teachers) t.close(1001);
      for (const s of this.students.values()) if (s.socket) s.socket.close(1001);
      this.teachers.clear();
    },
  };
}

const rooms = createRooms({ create: createRoom });

const elapsedOf = (g, now) => g.stageElapsedSeconds + (g.isStarted && g.stageStartTime ? Math.max(0, (now - g.stageStartTime) / 1000) : 0);

state.persist({
  rooms,
  exportState: (room) => {
    const now = Date.now();
    const groups = {};
    for (const [id, g] of Object.entries(room.groups)) {
      // A running stage is saved as whole 30 s steps, so the saved copy does not change every second.
      const running = g.isStarted && g.stageStartTime ? Math.floor(Math.max(0, (now - g.stageStartTime) / 1000) / 30) * 30 : 0;
      const { world, map, slots, away, benched, lastStepAt, stepDebt, resumeFlag, ...saved } = g;
      groups[id] = { ...saved, stageStartTime: null, stageElapsedSeconds: g.stageElapsedSeconds + running };
    }
    return {
      config: room.config,
      maps: room.maps,
      groups,
      students: [...room.students.entries()].map(([id, s]) => [id, { name: s.name, groupId: s.groupId, colorIdx: s.colorIdx, joinedAt: s.joinedAt }]),
      participants: Object.fromEntries(Object.entries(room.participants).map(([gid, m]) => [gid, [...m.entries()]])),
    };
  },
  importState: (ctx, data) => {
    const room = createRoom(ctx, null);
    if (!data || typeof data !== 'object') return room;
    if (data.config && typeof data.config === 'object') {
      room.config = {
        stageSet: Array.isArray(data.config.stageSet) ? data.config.stageSet.slice(0, MAX_STAGES) : [],
      };
    }
    if (Array.isArray(data.maps)) {
      for (const m of data.maps.slice(0, MAX_MAPS)) {
        const v = validateMap(m);
        if (v.ok && m && typeof m.id === 'string') room.maps.push({ id: cleanText(m.id, 40), ...v.map, savedAt: Number(m.savedAt) || Date.now() });
      }
    }
    const savedGroups = data.groups && typeof data.groups === 'object' ? data.groups : {};
    for (let i = 1; i <= TOTAL_GROUPS; i += 1) {
      const s = savedGroups[i];
      if (!s || typeof s !== 'object') continue;
      const g = room.groups[i];
      g.currentStage = isInt(s.currentStage, 1, 100000) ? s.currentStage : 1;
      g.attempt = isInt(s.attempt, 0, 1e9) ? s.attempt : 0;
      g.timeLimit = isInt(s.timeLimit, 1, 100000) ? s.timeLimit : null;
      g.isClosed = s.isClosed === true;
      g.isStarted = s.isStarted === true && !g.isClosed;
      g.stageElapsedSeconds = Number.isFinite(s.stageElapsedSeconds) && s.stageElapsedSeconds >= 0 ? s.stageElapsedSeconds : 0;
      g.stageStartTime = g.isStarted ? Date.now() : null; // the time the server was away is not counted
      g.totalSeconds = Number.isFinite(s.totalSeconds) && s.totalSeconds >= 0 ? s.totalSeconds : 0;
      g.status = g.isClosed ? 'CLOSED' : g.isStarted ? 'IN_PROGRESS' : (STATUSES.has(s.status) && s.status !== 'IN_PROGRESS' && s.status !== 'CLOSED' ? s.status : 'WAITING');
      if (Array.isArray(s.played)) g.played = s.played.filter((x) => typeof x === 'string').slice(0, MAX_STUDENTS);
      if (Array.isArray(s.clearedStages)) {
        for (const c of s.clearedStages.slice(0, MAX_CLEARED)) {
          if (!c || !isInt(c.stageId, 1, 100000) || !Number.isFinite(c.rawSeconds) || c.rawSeconds < 0) continue;
          g.clearedStages.push({ stageId: c.stageId, clearTimeStr: cleanText(c.clearTimeStr, 8), rawSeconds: c.rawSeconds });
        }
      }
    }
    if (Array.isArray(data.students)) {
      for (const entry of data.students.slice(0, MAX_STUDENTS)) {
        if (!Array.isArray(entry) || typeof entry[0] !== 'string' || !entry[1] || typeof entry[1] !== 'object') continue;
        const s = entry[1];
        const groupId = isInt(s.groupId, 1, TOTAL_GROUPS) && !room.groups[s.groupId].isClosed ? s.groupId : null;
        room.students.set(entry[0], {
          name: cleanText(s.name, 40) || '익명', groupId, colorIdx: isInt(s.colorIdx, 0, 3) ? s.colorIdx : 0,
          joinedAt: Number(s.joinedAt) || Date.now(), socket: null,
        });
      }
    }
    if (data.participants && typeof data.participants === 'object') {
      for (let i = 1; i <= TOTAL_GROUPS; i += 1) {
        const list = data.participants[i];
        if (!Array.isArray(list)) continue;
        for (const entry of list.slice(0, MAX_STUDENTS)) {
          if (Array.isArray(entry) && typeof entry[0] === 'string') room.participants[i].set(entry[0], cleanText(entry[1], 40) || '익명');
        }
      }
    }
    room.config.stageSet = cleanStages(room, room.config.stageSet);
    // A stage that was running or paused is laid out again from its map; the students come back onto it.
    for (const g of Object.values(room.groups)) {
      if (g.status !== 'IN_PROGRESS' && g.status !== 'PAUSED' && g.status !== 'TIME_UP') continue;
      const savedLimit = savedGroups[g.groupId] && savedGroups[g.groupId].timeLimit;
      buildBoard(room, g);
      if (isInt(savedLimit, 1, 100000)) g.timeLimit = savedLimit; // "1분 더" given before the restart is kept
    }
    return room;
  },
});

// ---------------------------------------------------------------- views and sending
const json = (obj) => JSON.stringify(obj);
const send = (conn, obj) => { if (conn) conn.send(json(obj)); };

/** Everybody who takes a place in the group: connected members and members whose character still waits for them. */
function placesTaken(room, gid, exceptId = null) {
  const g = room.groups[gid];
  let n = 0;
  for (const [id, s] of room.students) if (id !== exceptId && s.groupId === gid && (s.socket || g.slots.has(id))) n += 1;
  return n;
}

function membersOf(room, gid) {
  const out = [];
  for (const [id, s] of room.students) if (s.groupId === gid && s.socket) out.push({ id, name: s.name, colorIndex: s.colorIdx });
  return out;
}
const publicMembers = (list) => list.map((m) => ({ name: m.name, colorIndex: m.colorIndex }));

function groupView(room, g) {
  return {
    // the teacher also gets each member's character slot (to take a student out of this stage) and whether they are out
    groupId: g.groupId, members: membersOf(room, g.groupId).map((m) => ({ name: m.name, colorIndex: m.colorIndex, slot: g.slots.has(m.id) ? g.slots.get(m.id) : null, benched: g.benched.has(m.id) })),
    currentStage: g.currentStage, stageStartTime: g.stageStartTime, stageElapsedSeconds: g.stageElapsedSeconds,
    isStarted: g.isStarted, isClosed: g.isClosed, clearedStages: g.clearedStages, totalSeconds: g.totalSeconds, status: g.status,
    characters: g.world ? g.world.players.filter((p) => p.active).length : 0, timeLimit: g.timeLimit,
    stageTitle: g.map && (g.status === 'IN_PROGRESS' || g.status === 'PAUSED') ? (g.map.problem ? g.map.problem.text : g.map.title) : titleForStage(room, g.currentStage),
  };
}
function sessionView(room) {
  const groups = {};
  for (const [id, g] of Object.entries(room.groups)) groups[id] = groupView(room, g);
  return { stageSet: room.config.stageSet, totalGroups: TOTAL_GROUPS, groups };
}

function broadcastTeachers(room, obj) { const text = json(obj); for (const t of room.teachers) t.send(text); }
function broadcastGroup(room, gid, obj, exceptConn = null) {
  const text = json(obj);
  for (const s of room.students.values()) if (s.groupId === gid && s.socket && s.socket !== exceptConn) s.socket.send(text);
}
/** Tell the teachers how the groups stand; many changes within 100 ms go out as one message. */
function updateGroups(room) {
  if (room.updateTimer || room.disposed) return;
  room.updateTimer = setTimeout(() => {
    room.updateTimer = null;
    if (!room.disposed) broadcastTeachers(room, { event: 'DASHBOARD_UPDATE_GROUPS', groups: sessionView(room).groups, serverNow: Date.now() });
  }, 100);
}

// ---------------------------------------------------------------- boards (one per group, GAME-P1)
const DEFAULT_STAGE_TITLE = PicoEngine.defaultStage().title;
const MAX_STAGES = 20;

/**
 * One entry of the teacher's stage set, checked: {mapId} (a studio map this class holds) or
 * {problem, decoys} (a problem the teacher typed; the board is built from it). Returns null for a map that is
 * not there; {error} for a problem that cannot be used.
 */
function cleanStage(room, entry) {
  if (typeof entry === 'string') entry = { mapId: entry }; // the first GAME-P1 format: a bare map id
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.mapId === 'string') return room.maps.some((m) => m.id === entry.mapId) ? { mapId: entry.mapId } : null;
  if (typeof entry.problem === 'string') {
    const decoys = Array.isArray(entry.decoys) ? entry.decoys.filter((d) => typeof d === 'string').join(' ') : typeof entry.decoys === 'string' ? entry.decoys : '';
    const parsed = PicoEngine.parseProblem(entry.problem, decoys);
    if (!parsed.ok) return { error: parsed.error };
    const built = PicoEngine.stageFromProblem(entry.problem, decoys);
    const timeLimit = entry.timeLimit === undefined || entry.timeLimit === null ? DEFAULT_TIME_LIMIT : Number(entry.timeLimit);
    if (!isInt(timeLimit, 30, 600)) return { error: '제한 시간은 30초에서 600초 사이여야 해요.' };
    return { problem: built.map.problem.text, decoys: parsed.decoys, timeLimit };
  }
  return null;
}
const cleanStages = (room, list) => (Array.isArray(list) ? list : []).map((e) => cleanStage(room, e)).filter((e) => e && !e.error).slice(0, MAX_STAGES);
const stageEntry = (room, n) => (room.config.stageSet.length ? room.config.stageSet[Math.min(n, room.config.stageSet.length) - 1] : null);

/** The title the teacher sees for stage n (a typed problem shows its answer: the dashboard is the teacher's). */
function titleForStage(room, n) {
  const entry = stageEntry(room, n);
  if (!entry) return DEFAULT_STAGE_TITLE;
  if (entry.problem) return entry.problem;
  const m = room.maps.find((x) => x.id === entry.mapId);
  return m ? m.title : DEFAULT_STAGE_TITLE;
}
/** The map of stage n: the n-th entry of the teacher's stage set (the last one past its end), or the built-in stage. */
function mapForStage(room, n) {
  const entry = stageEntry(room, n);
  if (entry && entry.problem) {
    const built = PicoEngine.stageFromProblem(entry.problem, entry.decoys.join(' '));
    if (built.ok) return { ...built.map, time_limit: entry.timeLimit || DEFAULT_TIME_LIMIT };
  } else if (entry) {
    const m = room.maps.find((x) => x.id === entry.mapId);
    if (m) return { title: m.title, subject: m.subject, time_limit: m.time_limit, grid: m.grid, entities: m.entities };
  }
  return PicoEngine.defaultStage();
}

/** The map as the students' screens get it: the asked words and the teacher's answer are left out. */
function publicMap(map) {
  if (!map) return map;
  const { problem, ...rest } = map;
  return {
    ...rest,
    entities: { ...map.entities, sockets: (map.entities.sockets || []).map((q) => (q.hidden ? { ...q, token: '' } : q)) },
  };
}

/** Lay out the board of the group's current stage, with a character for every student in the group who is here. */
function buildBoard(room, g) {
  let map = mapForStage(room, g.currentStage);
  let world;
  try { world = PicoEngine.createWorld(map); } catch (err) {
    console.error('bad map, using the built-in stage:', err && err.message);
    map = PicoEngine.defaultStage();
    world = PicoEngine.createWorld(map);
  }
  for (const timer of g.away.values()) clearTimeout(timer);
  g.away.clear();
  g.slots = new Map();
  g.benched = new Set(); // taking a student out lasts one stage
  g.world = world;
  g.map = map;
  g.timeLimit = isInt(Number(map.time_limit), 1, 100000) ? Number(map.time_limit) : DEFAULT_TIME_LIMIT;
  g.lastStepAt = Date.now();
  g.stepDebt = 0;
  for (const [id, st] of room.students) if (st.groupId === g.groupId && st.socket) giveCharacter(g, id, st, room);
}

/** The student's character on the group's board (a new one at the start when needed). Returns the slot or null. */
function giveCharacter(g, id, st, room = null) {
  if (!g.world) return null;
  if (g.slots.has(id)) {
    const slot = g.slots.get(id);
    PicoEngine.setActive(g.world, slot, !g.benched.has(id)); // a student the teacher took out stays out
    const p = g.world.players.find((q) => q.slot === slot);
    if (p) p.name = st.name;
    if (g.away.has(id)) { clearTimeout(g.away.get(id)); g.away.delete(id); }
    return slot;
  }
  let used = new Set(g.slots.values());
  if (used.size >= GROUP_SIZE && room) {
    // the board is full of characters: let go of one kept for a student who left this group
    const gone = [...g.slots.keys()].find((other) => { const o = room.students.get(other); return !o || o.groupId !== g.groupId; });
    if (gone) { takeCharacter(g, gone); used = new Set(g.slots.values()); }
  }
  let slot = 0;
  while (used.has(slot)) slot += 1;
  if (slot >= GROUP_SIZE) return null;
  if (!PicoEngine.addPlayer(g.world, slot, { name: st.name, color: slot })) return null;
  g.slots.set(id, slot);
  st.colorIdx = slot;
  if (!g.played.includes(id) && g.played.length < MAX_STUDENTS) g.played.push(id);
  return slot;
}

function takeCharacter(g, id) {
  if (g.away.has(id)) { clearTimeout(g.away.get(id)); g.away.delete(id); }
  if (!g.world || !g.slots.has(id)) return;
  PicoEngine.removePlayer(g.world, g.slots.get(id));
  g.slots.delete(id);
}

function rosterOf(g) {
  const roster = {};
  if (g.world) for (const p of g.world.players) roster[p.slot] = { name: p.name, color: p.color, active: p.active };
  return roster;
}
const sendRoster = (room, g) => broadcastGroup(room, g.groupId, { event: 'ROSTER', stageId: g.currentStage, attempt: g.attempt, roster: rosterOf(g) });

/** The stage as one student's screen needs it (START when running, PAUSE when paused). */
function stageMessage(g, id, event, now = Date.now()) {
  return {
    event, stageId: g.currentStage, attempt: g.attempt, resume: event === 'STAGE_START_SIGNAL' ? g.resumeFlag === true : undefined,
    elapsedSeconds: elapsedOf(g, now), timeLimit: g.timeLimit, benched: g.benched.has(id),
    map: publicMap(g.map), roster: rosterOf(g), you: g.slots.has(id) ? g.slots.get(id) : null, snapshot: PicoEngine.snapshot(g.world),
  };
}
function sendStageToGroup(room, g, event, now = Date.now()) {
  for (const [id, st] of room.students) if (st.groupId === g.groupId && st.socket) send(st.socket, stageMessage(g, id, event, now));
}

/** Tell a student where their group stands: used when they join and when their screen comes back. */
function sendGroupState(room, st, id) {
  const g = room.groups[st.groupId];
  send(st.socket, {
    event: 'JOIN_GROUP_SUCCESS', groupId: g.groupId, studentName: st.name, currentStage: g.currentStage, status: g.status,
    members: publicMembers(membersOf(room, g.groupId)),
  });
  if (!g.world) return;
  if (g.status === 'IN_PROGRESS') send(st.socket, { ...stageMessage(g, id, 'STAGE_START_SIGNAL'), resume: true });
  else if (g.status === 'PAUSED') send(st.socket, stageMessage(g, id, 'STAGE_PAUSE_SIGNAL'));
  else if (g.status === 'TIME_UP') {
    send(st.socket, stageMessage(g, id, 'STAGE_PAUSE_SIGNAL'));
    send(st.socket, { event: 'STAGE_TIME_UP', stageId: g.currentStage, attempt: g.attempt, elapsedSeconds: g.stageElapsedSeconds, timeLimit: g.timeLimit });
  } else if (g.status === 'CLEARED' && g.clearedStages.length) {
    const last = g.clearedStages[g.clearedStages.length - 1];
    send(st.socket, { event: 'STAGE_CLEARED', stageId: last.stageId, clearTimeStr: last.clearTimeStr, nextStage: g.currentStage });
  }
}

/** The server decided the stage is cleared (every student in the exit with every socket filled). */
function clearStage(room, g) {
  const raw = Math.max(0, elapsedOf(g, Date.now()));
  const clearStr = `${String(Math.floor(raw / 60)).padStart(2, '0')}:${String(Math.floor(raw % 60)).padStart(2, '0')}`;
  if (g.clearedStages.length < MAX_CLEARED) g.clearedStages.push({ stageId: g.currentStage, clearTimeStr: clearStr, rawSeconds: raw });
  g.totalSeconds += raw;
  g.currentStage += 1;
  g.isStarted = false;
  g.stageStartTime = null;
  g.stageElapsedSeconds = 0;
  g.status = 'CLEARED';
  broadcastGroup(room, g.groupId, { event: 'STAGE_CLEARED', stageId: g.currentStage - 1, clearTimeStr: clearStr, nextStage: g.currentStage });
  broadcastTeachers(room, { event: 'LOG_STAGE_CLEARED', groupId: g.groupId, stageId: g.currentStage - 1, clearTimeStr: clearStr, groups: sessionView(room).groups, serverNow: Date.now() });
}

/** Move every running board to the present and send it (called 20 times a second). */
function tickBoards() {
  const now = Date.now();
  for (const { room } of rooms.all()) {
    for (const g of Object.values(room.groups)) {
      if (!g.isStarted || !g.world) continue;
      try { tickGroup(room, g, now); } catch (err) { console.error('board tick failed:', err && err.stack); }
    }
  }
}
/** Move one group's board to `now` (whole 1/60 s steps) and send it to the group. */
function tickGroup(room, g, now) {
  g.stepDebt += (now - g.lastStepAt) / PicoEngine.STEP_MS;
  g.lastStepAt = now;
  const steps = Math.min(MAX_STEPS_PER_TICK, Math.floor(g.stepDebt));
  g.stepDebt = Math.min(g.stepDebt - steps, 1);
  let cleared = false;
  for (let i = 0; i < steps && !cleared; i += 1) {
    for (const e of PicoEngine.step(g.world)) {
      if (e.type === 'cleared') cleared = true;
      else if (STAGE_EVENT_KINDS.has(e.type)) {
        const socket = typeof e.socket === 'number' ? g.world.sockets[e.socket] : null;
        // a wrong block in a hidden socket must not tell the answer
        broadcastGroup(room, g.groupId, { event: 'STAGE_EVENT', kind: e.type, text: e.text, token: socket && socket.hidden ? undefined : e.token });
      }
    }
  }
  broadcastGroup(room, g.groupId, { event: 'SNAPSHOT', stageId: g.currentStage, attempt: g.attempt, s: PicoEngine.snapshot(g.world) });
  if (cleared) clearStage(room, g);
  else if (g.timeLimit && elapsedOf(g, now) >= g.timeLimit) timeUp(room, g, now);
}

/** The stage's time ran out: the board stops and the teacher is told (they give a minute more or start it again). */
function timeUp(room, g, now) {
  g.stageElapsedSeconds += Math.max(0, (now - g.stageStartTime) / 1000);
  g.stageStartTime = null;
  g.isStarted = false;
  g.status = 'TIME_UP';
  for (const p of g.world.players) { PicoEngine.setInput(g.world, p.slot, {}); p.grabPressed = false; } // a press from before the pause does not act after it
  broadcastGroup(room, g.groupId, { event: 'STAGE_TIME_UP', stageId: g.currentStage, attempt: g.attempt, elapsedSeconds: g.stageElapsedSeconds, timeLimit: g.timeLimit });
  broadcastTeachers(room, { event: 'LOG_STAGE_TIME_UP', groupId: g.groupId, stageId: g.currentStage, timeLimit: g.timeLimit, groups: sessionView(room).groups, serverNow: Date.now() });
}

/** Start a group's stage: a fresh board (new attempt), or the same board going on (resume). */
function startGroup(room, g, resume, now) {
  if (!resume) {
    g.stageElapsedSeconds = 0;
    g.attempt += 1;
    buildBoard(room, g);
  } else if (g.status === 'TIME_UP') {
    g.timeLimit = Math.ceil(g.stageElapsedSeconds) + EXTRA_SECONDS; // a minute more from now
  }
  g.isStarted = true;
  g.status = 'IN_PROGRESS';
  g.stageStartTime = now;
  g.lastStepAt = now;
  g.stepDebt = 0;
  g.resumeFlag = resume;
  sendStageToGroup(room, g, 'STAGE_START_SIGNAL', now);
}
setInterval(tickBoards, TICK_MS).unref();

// ---------------------------------------------------------------- results
function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // a spreadsheet must not run a student's name as a formula
  return `"${text.replace(/"/g, '""')}"`;
}
function buildCsv(room) {
  let csv = '﻿모둠,조원 명단,클리어 스테이지 수,총 소요 시간,세부 기록\n';
  for (let i = 1; i <= TOTAL_GROUPS; i += 1) {
    const g = room.groups[i];
    // who played on this group's board, or is in the group now (not someone who only looked in on the way)
    const names = [...room.participants[i].entries()].filter(([id]) => g.played.includes(id) || (room.students.get(id) || {}).groupId === i).map(([, name]) => name);
    const members = names.join(' / ') || '없음';
    const detail = g.clearedStages.map((s) => `${s.stageId}단계(${s.clearTimeStr})`).join('; ') || '기록 없음';
    const total = `${Math.floor(g.totalSeconds / 60)}분 ${Math.floor(g.totalSeconds % 60)}초`;
    csv += [`${i}모둠`, members, g.clearedStages.length, total, detail].map(csvCell).join(',') + '\n';
  }
  return csv;
}

// ---------------------------------------------------------------- teacher messages
/** The group ids a teacher message is about: 0 means all six, 1..6 one group, anything else none. */
function targetsOf(room, value) {
  const n = Number(value);
  if (n === 0) return Object.values(room.groups);
  return isInt(n, 1, TOTAL_GROUPS) ? [room.groups[n]] : [];
}

function handleTeacher(room, conn, msg) {
  switch (msg.event) {
    case 'REGISTER_TEACHER_DASHBOARD':
      send(conn, { event: 'INIT_DASHBOARD_STATE', sessionState: sessionView(room), maps: room.maps.map(mapSummary), stageSet: room.config.stageSet, serverNow: Date.now() });
      break;
    case 'SET_STAGE_SET': {
      // {stages: [{mapId} | {problem, decoys}]}; the first GAME-P1 format {mapIds: [...]} is still taken
      const list = Array.isArray(msg.stages) ? msg.stages : Array.isArray(msg.mapIds) ? msg.mapIds : [];
      if (list.length > MAX_STAGES) { send(conn, { event: 'ERROR', code: 'stage_set', message: `스테이지는 ${MAX_STAGES}개까지 담을 수 있어요.` }); return; }
      const checked = list.map((e) => cleanStage(room, e));
      const bad = checked.findIndex((e) => e && e.error);
      if (bad >= 0) { send(conn, { event: 'ERROR', code: 'stage_set', message: `${bad + 1}단계 문제: ${checked[bad].error}` }); return; }
      room.config.stageSet = checked.filter(Boolean);
      broadcastTeachers(room, { event: 'SESSION_CONFIG_CHANGED', sessionState: sessionView(room), stageSet: room.config.stageSet, serverNow: Date.now() });
      break;
    }
    case 'START_STAGE_COMMAND': {
      const all = Number(msg.groupId) === 0;
      const now = Date.now();
      for (const g of targetsOf(room, msg.groupId)) {
        // a running stage is never started again (that would throw away the group's progress and time)
        if (g.isClosed || g.status === 'IN_PROGRESS') continue;
        if (all && membersOf(room, g.groupId).length === 0) continue; // "start all" leaves empty groups waiting
        if (all && g.status === 'TIME_UP') continue; // a group whose time ran out waits for the teacher's own choice
        startGroup(room, g, (g.status === 'PAUSED' || g.status === 'TIME_UP') && !!g.world, now);
      }
      updateGroups(room);
      break;
    }
    case 'PAUSE_STAGE_COMMAND': {
      for (const g of targetsOf(room, msg.groupId)) {
        if (g.isClosed || !g.isStarted) continue;
        g.stageElapsedSeconds += Math.max(0, (Date.now() - g.stageStartTime) / 1000);
        g.stageStartTime = null;
        g.isStarted = false;
        g.status = 'PAUSED';
        if (g.world) for (const p of g.world.players) { PicoEngine.setInput(g.world, p.slot, {}); p.grabPressed = false; }
        if (g.world) sendStageToGroup(room, g, 'STAGE_PAUSE_SIGNAL');
      }
      updateGroups(room);
      break;
    }
    case 'END_GROUP_SESSION': {
      // An ended group cannot be joined again until the room is reopened. The students keep their
      // connection (the screen reconnects by itself, so closing it would only make it come back) and
      // are told; they have no group any more.
      for (const g of targetsOf(room, msg.groupId)) {
        if (g.isClosed) continue;
        g.isClosed = true;
        g.isStarted = false;
        g.stageStartTime = null;
        g.stageElapsedSeconds = 0;
        g.status = 'CLOSED';
        for (const timer of g.away.values()) clearTimeout(timer);
        g.away.clear();
        g.world = null;
        g.map = null;
        g.slots = new Map();
        for (const s of room.students.values()) {
          if (s.groupId !== g.groupId) continue;
          s.groupId = null;
          send(s.socket, { event: 'STAGE_END_SIGNAL', message: '선생님이 이 모둠의 게임을 종료했습니다.' });
        }
      }
      const closedGroups = Object.values(room.groups).filter((g) => g.isClosed).map((g) => g.groupId);
      for (const s of room.students.values()) send(s.socket, { event: 'CLOSED_GROUPS', closedGroups });
      updateGroups(room);
      break;
    }
    case 'TEACHER_INTERVENE': {
      const gid = Number(msg.groupId);
      if (!isInt(gid, 1, TOTAL_GROUPS)) return;
      const g = room.groups[gid];
      if (membersOf(room, gid).length === 0) { send(conn, { event: 'ERROR', message: `${gid}모둠에는 받을 학생이 없어요.` }); return; }
      if (msg.action === 'SEND_HINT') {
        const message = cleanText(msg.message, MAX_HINT_CHARS);
        if (!message) { send(conn, { event: 'ERROR', message: '힌트 내용을 입력해 주세요.' }); return; }
        broadcastGroup(room, gid, { event: 'TEACHER_COMMAND', action: 'SEND_HINT', message });
      } else if (msg.action === 'FORCE_OPEN_DOOR') {
        if (g.world) PicoEngine.forceOpenDoors(g.world); // open until the stage ends
        broadcastGroup(room, gid, { event: 'TEACHER_COMMAND', action: 'FORCE_OPEN_DOOR', message: '선생님이 문을 열어 주셨어요. 이 단계가 끝날 때까지 열려 있어요.' });
      } else if (msg.action === 'RESET_BLOCKS') {
        if (g.world) PicoEngine.resetBlocks(g.world);
        broadcastGroup(room, gid, { event: 'TEACHER_COMMAND', action: 'RESET_BLOCKS', message: '선생님이 블록을 제자리로 돌려 주셨어요.' });
      } else if (msg.action === 'RESTART_STAGE') {
        // the same stage again from the start (a new board, the time from zero)
        if (g.isClosed || !g.world || g.status === 'CLEARED' || g.status === 'WAITING') { send(conn, { event: 'ERROR', message: `${gid}모둠은 지금 다시 할 단계가 없어요.` }); return; }
        startGroup(room, g, false, Date.now());
        broadcastGroup(room, gid, { event: 'TEACHER_COMMAND', action: 'RESTART_STAGE', message: '선생님이 이 단계를 처음부터 다시 시작했어요.' });
        updateGroups(room);
      } else if (msg.action === 'BENCH' || msg.action === 'UNBENCH') {
        // take a student out of this stage (away from the screen, not playing) or put them back
        const pair = [...g.slots].find(([, slot]) => slot === Number(msg.slot));
        if (!g.world || !pair) { send(conn, { event: 'ERROR', message: '그 학생의 캐릭터가 지금 판에 없어요.' }); return; }
        const [id, slot] = pair;
        const st = room.students.get(id);
        if (msg.action === 'BENCH') {
          g.benched.add(id);
          PicoEngine.setActive(g.world, slot, false);
          send(st && st.socket, { event: 'TEACHER_COMMAND', action: 'BENCHED', message: '선생님이 이번 단계에서는 쉬게 했어요. 다음 단계에서 다시 함께해요.' });
        } else {
          g.benched.delete(id);
          if (st && st.socket) PicoEngine.setActive(g.world, slot, true);
          send(st && st.socket, { event: 'TEACHER_COMMAND', action: 'UNBENCHED', message: '선생님이 다시 함께하게 했어요.' });
        }
        sendRoster(room, g);
        updateGroups(room);
      }
      break;
    }
    default:
  }
}

// ---------------------------------------------------------------- student messages
function leaveGroup(room, st, id) {
  const gid = st.groupId;
  st.groupId = null;
  if (!gid) return;
  const g = room.groups[gid];
  // the character waits AWAY_MS where it is (coming straight back gets the same one, not a fresh start)
  if (g.slots.has(id)) { holdCharacter(room, g, id, st); sendRoster(room, g); }
  broadcastGroup(room, gid, { event: 'PLAYER_DISCONNECTED', studentName: st.name, members: publicMembers(membersOf(room, gid)) });
}

/** The screen says hello (every time it connects): attach it to the person and say where things stand. */
function handleHello(room, conn, ctx) {
  const id = ctx.actor_id;
  const old = room.students.get(id);
  if (!old && room.students.size >= MAX_STUDENTS) { send(conn, { event: 'ERROR', code: 'ROOM_FULL', message: '이 방은 가득 찼습니다.' }); return null; }
  if (old && old.socket && old.socket !== conn) { const prev = old.socket; old.socket = null; prev.close(4001); }
  const st = old || { name: ctx.display_name, groupId: null, colorIdx: 0, joinedAt: Date.now(), socket: null };
  st.name = ctx.display_name;
  st.socket = conn;
  room.students.set(id, st);
  let fullOnReturn = false;
  if (st.groupId && !room.groups[st.groupId].slots.has(id) && placesTaken(room, st.groupId, id) >= GROUP_SIZE) {
    st.groupId = null; // the group filled up while this screen was away
    fullOnReturn = true;
  }
  const closedGroups = Object.values(room.groups).filter((g) => g.isClosed).map((g) => g.groupId);
  send(conn, {
    event: 'HELLO_OK', run_id: ctx.run_id, studentName: st.name, totalGroups: TOTAL_GROUPS, closedGroups, hasGroup: !!st.groupId,
  });
  if (fullOnReturn) send(conn, { event: 'JOIN_GROUP_REJECTED', code: 'GROUP_FULL', message: `그사이 모둠이 ${GROUP_SIZE}명으로 다 찼어요. 다른 모둠을 골라 주세요.` });
  if (st.groupId) {
    const g = room.groups[st.groupId];
    if (g.world) { giveCharacter(g, id, st, room); sendRoster(room, g); }
    sendGroupState(room, st, id);
    broadcastGroup(room, st.groupId, { event: 'NEW_PLAYER_JOINED', members: publicMembers(membersOf(room, st.groupId)) }, conn);
  }
  updateGroups(room);
  return id;
}

function handleJoin(room, conn, id, msg) {
  const st = room.students.get(id);
  if (!st || st.socket !== conn) return;
  const gid = Number(msg.groupId);
  const g = isInt(gid, 1, TOTAL_GROUPS) ? room.groups[gid] : null;
  if (!g) { send(conn, { event: 'JOIN_GROUP_REJECTED', message: '모둠을 다시 골라 주세요.' }); return; }
  if (g.isClosed) {
    send(conn, { event: 'JOIN_GROUP_REJECTED', code: 'SESSION_CLOSED', message: '선생님이 이 모둠의 게임을 종료했습니다. 다른 모둠을 고르거나 선생님 안내를 기다려 주세요.' });
    return;
  }
  if (st.groupId !== gid && placesTaken(room, gid, id) >= GROUP_SIZE) {
    send(conn, { event: 'JOIN_GROUP_REJECTED', code: 'GROUP_FULL', message: `이 모둠은 ${GROUP_SIZE}명이 다 찼어요. 다른 모둠을 골라 주세요.` });
    return;
  }
  if (st.groupId && st.groupId !== gid) leaveGroup(room, st, id);
  st.groupId = gid;
  room.participants[gid].set(id, st.name);
  if (g.world) { giveCharacter(g, id, st, room); sendRoster(room, g); }
  sendGroupState(room, st, id);
  broadcastGroup(room, gid, { event: 'NEW_PLAYER_JOINED', members: publicMembers(membersOf(room, gid)) }, conn);
  updateGroups(room);
}

function handleInput(room, id, st, msg) {
  if (!st.groupId) return;
  const g = room.groups[st.groupId];
  if (!g.isStarted || !g.world || !g.slots.has(id) || g.benched.has(id)) return;
  PicoEngine.setInput(g.world, g.slots.get(id), { left: msg.left === true, right: msg.right === true, jump: msg.jump === true, grab: msg.grab === true });
}

/** The character stands still; after AWAY_MS it leaves the board unless its student is back in the group. */
function holdCharacter(room, g, id, st) {
  PicoEngine.setActive(g.world, g.slots.get(id), false);
  if (g.away.has(id)) clearTimeout(g.away.get(id));
  g.away.set(id, setTimeout(() => {
    g.away.delete(id);
    if ((st.socket && st.groupId === g.groupId) || !g.slots.has(id)) return;
    takeCharacter(g, id);
    sendRoster(room, g);
    updateGroups(room);
  }, AWAY_MS));
}

/** The screen of a student in a group is gone: the character stands still, and leaves the board after AWAY_MS. */
function studentGone(room, id, st) {
  const gid = st.groupId;
  if (!gid || room.disposed) return;
  const g = room.groups[gid];
  if (g.world && g.slots.has(id)) {
    holdCharacter(room, g, id, st);
    sendRoster(room, g);
  }
  broadcastGroup(room, gid, { event: 'PLAYER_DISCONNECTED', studentName: st.name, members: publicMembers(membersOf(room, gid)) });
}

/** At most RATE_PER_SECOND messages a second per connection (bursts up to RATE_BURST); the rest are dropped. */
function rateLimiter() {
  let tokens = RATE_BURST;
  let last = Date.now();
  return () => {
    const now = Date.now();
    tokens = Math.min(RATE_BURST, tokens + ((now - last) / 1000) * RATE_PER_SECOND);
    last = now;
    if (tokens < 1) return false;
    tokens -= 1;
    return true;
  };
}

function handleStudent(room, conn, ctx, idRef, msg) {
  if (TEACHER_EVENTS.has(msg.event)) { send(conn, { event: 'ERROR', message: '교사 권한이 필요합니다.', code: 'teacher_only' }); return; }
  if (msg.event === 'STUDENT_HELLO') { idRef.id = handleHello(room, conn, ctx) || idRef.id; return; }
  const id = idRef.id;
  if (!id) return;
  const st = room.students.get(id);
  if (!st || st.socket !== conn) return;
  if (msg.event === 'INPUT') handleInput(room, id, st, msg);
  else if (msg.event === 'JOIN_GROUP_REQUEST') handleJoin(room, conn, id, msg);
  else if (msg.event === 'LEAVE_GROUP') { leaveGroup(room, st, id); send(conn, { event: 'LEFT_GROUP' }); updateGroups(room); }
  // STAGE_CLEARED_EVENT and the old *_SYNC relay are gone: the server's board decides (GAME-P1)
}

// ---------------------------------------------------------------- HTTP
async function handleApi(req, res, pathname, ctx, room) {
  const known = pathname === '/api/report/csv' || pathname === '/api/maps' || /^\/api\/maps\/[^/]+$/.test(pathname);
  if (!known) { sendJson(res, 404, { error: 'not_found' }); return; }
  if (ctx.role !== 'teacher') { sendJson(res, 403, { error: 'teacher_only' }); return; }
  if (pathname === '/api/report/csv' && req.method === 'GET') {
    const data = Buffer.from(buildCsv(room), 'utf8');
    res.writeHead(200, {
      'Content-Type': 'text/csv; charset=utf-8', 'Content-Length': data.length, 'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="pico_class_report_${new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10)}.csv"`, // Korean date
    });
    res.end(data);
    return;
  }
  if (pathname === '/api/maps') {
    if (req.method === 'GET') { sendJson(res, 200, { maps: room.maps.map(mapSummary) }); return; }
    if (req.method === 'POST') {
      let body;
      try { body = await readJson(req, MAP_BODY_BYTES); } catch (err) { sendJson(res, err.status || 400, { error: err.status === 413 ? 'too_large' : 'bad_json', message: err.status === 413 ? '맵이 너무 큽니다.' : '맵 내용을 읽을 수 없습니다.' }); return; }
      const checked = validateMap(body);
      if (!checked.ok) { sendJson(res, 400, { error: 'invalid_map', message: checked.error }); return; }
      const at = room.maps.findIndex((m) => m.title === checked.map.title); // the same title is the same map
      if (at < 0 && room.maps.length >= MAX_MAPS) { sendJson(res, 409, { error: 'too_many_maps', message: `맵은 ${MAX_MAPS}개까지 보관할 수 있습니다. 쓰지 않는 맵을 지워 주세요.` }); return; }
      const saved = { id: at >= 0 ? room.maps[at].id : crypto.randomBytes(6).toString('hex'), ...checked.map, savedAt: Date.now() };
      if (at >= 0) room.maps[at] = saved; else room.maps.push(saved);
      broadcastTeachers(room, { event: 'MAPS_CHANGED', maps: room.maps.map(mapSummary), stageSet: room.config.stageSet });
      sendJson(res, at >= 0 ? 200 : 201, { map: mapSummary(saved), maps: room.maps.map(mapSummary) });
      return;
    }
  }
  const one = /^\/api\/maps\/([0-9a-f]{1,40})$/.exec(pathname);
  if (one) {
    const at = room.maps.findIndex((m) => m.id === one[1]);
    if (at < 0) { sendJson(res, 404, { error: 'not_found' }); return; }
    if (req.method === 'GET') { sendJson(res, 200, { map: room.maps[at] }); return; }
    if (req.method === 'DELETE') {
      const [gone] = room.maps.splice(at, 1);
      room.config.stageSet = room.config.stageSet.filter((e) => e.mapId !== gone.id);
      broadcastTeachers(room, { event: 'MAPS_CHANGED', maps: room.maps.map(mapSummary), stageSet: room.config.stageSet });
      sendJson(res, 200, { maps: room.maps.map(mapSummary) });
      return;
    }
  }
  sendJson(res, 404, { error: 'not_found' });
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (state.handle(req, res, pathname)) return; // /__thinkgrow/state, gateway only
  const ctx = requireContext(req, res);
  if (!ctx) return;
  if (!state.guard(req, res, ctx)) return; // 503 until the saved state is back
  if (!rooms.guard(req, res, ctx)) return; // 409 RUN_REPLACED: a tab from before the room was reopened
  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname, ctx, rooms.for(ctx)).catch(() => { if (!res.headersSent) sendJson(res, 500, { error: 'server_error' }); else res.end(); });
    return;
  }
  // The role decides which folder a page comes from: "/" is public/<role>/, "/x" is public/<role>/x.
  let target = pathname;
  if (!SHARED_PATHS.has(pathname)) target = `/${ctx.role}${pathname}`;
  if (serve(req, res, target)) return;
  sendJson(res, 404, { error: 'not_found' });
});

server.on('upgrade', (req, socket) => {
  const { pathname } = new URL(req.url, 'http://x');
  const ctx = readContext(req);
  if (!ctx) return rejectUpgrade(socket, 403, {}, 'Forbidden');
  if (!state.isRestored(ctx.class_id)) {
    return rejectUpgrade(socket, 503, { 'x-thinkgrow-state': 'required', 'Retry-After': '1' }, 'Service Unavailable');
  }
  if (rooms.isReplaced(ctx)) return rejectUpgrade(socket, 409, {}, 'Conflict'); // a tab from before the room was reopened
  if (pathname !== '/ws/teacher' && pathname !== '/ws/student') return rejectUpgrade(socket, 404, {}, 'Not Found');
  if ((pathname === '/ws/teacher') !== (ctx.role === 'teacher')) return rejectUpgrade(socket, 403, {}, 'Forbidden');
  const conn = ws.accept(req, socket, { maxMessageBytes: 64 * 1024 });
  if (!conn) return undefined;
  const room = rooms.for(ctx);
  const idRef = { id: null }; // the student's id once the screen has said hello
  const allowed = rateLimiter();
  if (ctx.role === 'teacher') room.teachers.add(conn);
  conn.on('message', (text) => {
    if (typeof text !== 'string') return;
    if (ctx.role !== 'teacher' && !allowed()) return;
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
    if (ctx.role === 'teacher') handleTeacher(room, conn, msg);
    else handleStudent(room, conn, ctx, idRef, msg);
  });
  conn.on('close', () => {
    if (ctx.role === 'teacher') { room.teachers.delete(conn); return; }
    const st = idRef.id && room.students.get(idRef.id);
    if (!st || st.socket !== conn) return;
    st.socket = null;
    studentGone(room, idRef.id, st);
    updateGroups(room);
  });
  return undefined;
});

server.listen(PORT, '0.0.0.0', () => console.log(`tg-pico listening on ${PORT}`));
