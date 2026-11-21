'use strict';
// 피코 파크 (pico) as a server game: one room per class, six groups (모둠) per room, WebSocket for the
// teacher (/ws/teacher) and the students (/ws/student). Identity comes from the gateway (kit/context):
// there is no join code, no name field, no QR. A student is told apart by actor_id (two students with
// the same name are two people). Custom maps made in the studio are uploaded over HTTP and are class data.
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { requireContext, readContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const ws = require('./kit/ws');
const { sendJson, readJson, rejectUpgrade } = require('./kit/http');

const PORT = Number(process.env.PORT) || 8080;
const serve = serveStatic(path.join(__dirname, 'public'));

// ---------------------------------------------------------------- limits
const TOTAL_GROUPS = 6;
const MAX_STUDENTS = 500;
const MAX_HINT_CHARS = 200;
const MAX_CLEARED = 500;
const MAX_RELAY_CHARS = 4000; // one relayed position/input packet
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
const STATUSES = new Set(['WAITING', 'IN_PROGRESS', 'PAUSED', 'CLEARED', 'CLOSED', 'STUCK']);
const RELAY_EVENTS = new Set(['PLAYER_POS_SYNC', 'PLAYER_INPUT_SYNC', 'BLOCK_SYNC']);
const TEACHER_EVENTS = new Set([
  'REGISTER_TEACHER_DASHBOARD', 'CONFIG_SUBJECT_ROOM', 'START_STAGE_COMMAND',
  'PAUSE_STAGE_COMMAND', 'END_GROUP_SESSION', 'TEACHER_INTERVENE',
]);
const DEFAULT_CONFIG = { subject: 'MATH', grade: 4, unitTitle: '4학년 1학기: 괄호와 곱셈 퍼즐' };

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
  const sockets = list('sockets', (s) => ({ x: s.x, y: s.y, token: cleanText(s.token, MAP_TOKEN_CHARS) }));
  const blocks = list('blocks', (b) => ({ text: cleanText(b.text, MAP_TOKEN_CHARS), x: b.x, y: b.y, heavy: b.heavy === true }));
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
  clearedStages: [], totalSeconds: 0, status: 'WAITING',
});

function createRoom(ctx, previous) {
  const groups = {};
  const participants = {};
  for (let i = 1; i <= TOTAL_GROUPS; i += 1) { groups[i] = newGroup(i); participants[i] = new Map(); }
  return {
    // Class data: kept when the teacher reopens the room (carried over from `previous`).
    config: previous && previous.config ? copy(previous.config) : { ...DEFAULT_CONFIG },
    maps: previous && previous.maps ? copy(previous.maps) : [],
    // One run's data: starts empty on every run.
    groups,
    students: new Map(), // actor_id -> {name, groupId, colorIdx, joinedAt, socket}
    participants, // groupId -> Map(actor_id -> name): everybody who was in the group, even after leaving
    teachers: new Set(), // live teacher connections
    dispose() {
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
      groups[id] = { ...g, stageStartTime: null, stageElapsedSeconds: g.stageElapsedSeconds + running };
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
        subject: SUBJECTS.has(data.config.subject) ? data.config.subject : DEFAULT_CONFIG.subject,
        grade: isInt(data.config.grade, 1, 6) ? data.config.grade : DEFAULT_CONFIG.grade,
        unitTitle: cleanText(data.config.unitTitle, 100),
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
      g.isClosed = s.isClosed === true;
      g.isStarted = s.isStarted === true && !g.isClosed;
      g.stageElapsedSeconds = Number.isFinite(s.stageElapsedSeconds) && s.stageElapsedSeconds >= 0 ? s.stageElapsedSeconds : 0;
      g.stageStartTime = g.isStarted ? Date.now() : null; // the time the server was away is not counted
      g.totalSeconds = Number.isFinite(s.totalSeconds) && s.totalSeconds >= 0 ? s.totalSeconds : 0;
      g.status = g.isClosed ? 'CLOSED' : g.isStarted ? 'IN_PROGRESS' : (STATUSES.has(s.status) && s.status !== 'IN_PROGRESS' && s.status !== 'CLOSED' ? s.status : 'WAITING');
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
    return room;
  },
});

// ---------------------------------------------------------------- views and sending
const json = (obj) => JSON.stringify(obj);
const send = (conn, obj) => { if (conn) conn.send(json(obj)); };

function membersOf(room, gid) {
  const out = [];
  for (const [id, s] of room.students) if (s.groupId === gid && s.socket) out.push({ id, name: s.name, colorIndex: s.colorIdx });
  return out;
}
const publicMembers = (list) => list.map((m) => ({ name: m.name, colorIndex: m.colorIndex }));

function groupView(room, g) {
  return {
    groupId: g.groupId, members: membersOf(room, g.groupId).map((m) => ({ name: m.name, colorIndex: m.colorIndex })),
    currentStage: g.currentStage, stageStartTime: g.stageStartTime, stageElapsedSeconds: g.stageElapsedSeconds,
    isStarted: g.isStarted, isClosed: g.isClosed, clearedStages: g.clearedStages, totalSeconds: g.totalSeconds, status: g.status,
  };
}
function sessionView(room) {
  const groups = {};
  for (const [id, g] of Object.entries(room.groups)) groups[id] = groupView(room, g);
  return { subject: room.config.subject, grade: room.config.grade, unitTitle: room.config.unitTitle, totalGroups: TOTAL_GROUPS, startTime: null, groups };
}

function broadcastTeachers(room, obj) { const text = json(obj); for (const t of room.teachers) t.send(text); }
function broadcastGroup(room, gid, obj, exceptConn = null) {
  const text = json(obj);
  for (const s of room.students.values()) if (s.groupId === gid && s.socket && s.socket !== exceptConn) s.socket.send(text);
}
const updateGroups = (room) => broadcastTeachers(room, { event: 'DASHBOARD_UPDATE_GROUPS', groups: sessionView(room).groups });

/** Tell a student where their group stands: used when they join and when their screen comes back. */
function sendGroupState(room, st) {
  const g = room.groups[st.groupId];
  const now = Date.now();
  send(st.socket, {
    event: 'JOIN_GROUP_SUCCESS', groupId: g.groupId, studentName: st.name, currentStage: g.currentStage, status: g.status,
    subject: room.config.subject, unitTitle: room.config.unitTitle, members: publicMembers(membersOf(room, g.groupId)),
  });
  if (g.status === 'IN_PROGRESS') {
    send(st.socket, { event: 'STAGE_START_SIGNAL', stageId: g.currentStage, startTimestamp: now, resume: true, elapsedSeconds: elapsedOf(g, now) });
  } else if (g.status === 'PAUSED') {
    send(st.socket, { event: 'STAGE_PAUSE_SIGNAL', stageId: g.currentStage, elapsedSeconds: g.stageElapsedSeconds });
  }
}

// ---------------------------------------------------------------- results
function csvCell(value) {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`; // a spreadsheet must not run a student's name as a formula
  return `"${text.replace(/"/g, '""')}"`;
}
function buildCsv(room) {
  let csv = '﻿모둠,과목,단원,조원 명단,클리어 스테이지 수,총 소요 시간,세부 기록\n';
  for (let i = 1; i <= TOTAL_GROUPS; i += 1) {
    const g = room.groups[i];
    const names = [...room.participants[i].values()];
    const members = names.join(' / ') || '없음';
    const detail = g.clearedStages.map((s) => `Stage ${s.stageId}(${s.clearTimeStr})`).join('; ') || '기록 없음';
    const total = `${Math.floor(g.totalSeconds / 60)}분 ${Math.floor(g.totalSeconds % 60)}초`;
    csv += [`${i}모둠`, room.config.subject, room.config.unitTitle, members, g.clearedStages.length, total, detail].map(csvCell).join(',') + '\n';
  }
  return csv;
}

// ---------------------------------------------------------------- teacher messages
function handleTeacher(room, conn, msg) {
  switch (msg.event) {
    case 'REGISTER_TEACHER_DASHBOARD':
      send(conn, { event: 'INIT_DASHBOARD_STATE', sessionState: sessionView(room), maps: room.maps.map(mapSummary) });
      break;
    case 'CONFIG_SUBJECT_ROOM': {
      room.config = {
        subject: SUBJECTS.has(msg.subject) ? msg.subject : 'MATH',
        grade: isInt(msg.grade, 1, 6) ? msg.grade : 4,
        unitTitle: cleanText(msg.unitTitle, 100),
      };
      broadcastTeachers(room, { event: 'SESSION_CONFIG_CHANGED', sessionState: sessionView(room) });
      for (const s of room.students.values()) send(s.socket, { event: 'SESSION_CONFIG_CHANGED', subject: room.config.subject, unitTitle: room.config.unitTitle });
      break;
    }
    case 'START_STAGE_COMMAND': {
      const target = Number(msg.groupId);
      const now = Date.now();
      const start = (g) => {
        if (!g || g.isClosed) return;
        const resume = g.status === 'PAUSED';
        if (!resume) g.stageElapsedSeconds = 0;
        g.isStarted = true;
        g.status = 'IN_PROGRESS';
        g.stageStartTime = now;
        broadcastGroup(room, g.groupId, { event: 'STAGE_START_SIGNAL', stageId: g.currentStage, startTimestamp: now, resume, elapsedSeconds: g.stageElapsedSeconds });
      };
      if (!target) for (const g of Object.values(room.groups)) start(g); else start(room.groups[target]);
      updateGroups(room);
      break;
    }
    case 'PAUSE_STAGE_COMMAND': {
      const target = Number(msg.groupId);
      const pause = (g) => {
        if (!g || g.isClosed || !g.isStarted) return;
        g.stageElapsedSeconds += Math.max(0, (Date.now() - g.stageStartTime) / 1000);
        g.stageStartTime = null;
        g.isStarted = false;
        g.status = 'PAUSED';
        broadcastGroup(room, g.groupId, { event: 'STAGE_PAUSE_SIGNAL', stageId: g.currentStage, elapsedSeconds: g.stageElapsedSeconds });
      };
      if (target === 0) for (const g of Object.values(room.groups)) pause(g); else pause(room.groups[target]);
      updateGroups(room);
      break;
    }
    case 'END_GROUP_SESSION': {
      // An ended group cannot be joined again until the room is reopened. The students keep their
      // connection (the screen reconnects by itself, so closing it would only make it come back) and
      // are told; they have no group any more.
      const target = Number(msg.groupId);
      const close = (g) => {
        if (!g || g.isClosed) return;
        g.isClosed = true;
        g.isStarted = false;
        g.stageStartTime = null;
        g.stageElapsedSeconds = 0;
        g.status = 'CLOSED';
        for (const s of room.students.values()) {
          if (s.groupId !== g.groupId) continue;
          s.groupId = null;
          send(s.socket, { event: 'STAGE_END_SIGNAL', message: '선생님이 이 모둠의 게임을 종료했습니다.' });
        }
      };
      if (target === 0) for (const g of Object.values(room.groups)) close(g); else close(room.groups[target]);
      updateGroups(room);
      break;
    }
    case 'TEACHER_INTERVENE': {
      const gid = Number(msg.groupId);
      if (!isInt(gid, 1, TOTAL_GROUPS)) return;
      if (msg.action === 'SEND_HINT') {
        const message = cleanText(msg.message, MAX_HINT_CHARS);
        if (!message) { send(conn, { event: 'ERROR', message: '힌트 내용을 입력해 주세요.' }); return; }
        broadcastGroup(room, gid, { event: 'TEACHER_COMMAND', action: 'SEND_HINT', message });
      } else if (msg.action === 'FORCE_OPEN_DOOR') {
        broadcastGroup(room, gid, { event: 'TEACHER_COMMAND', action: 'FORCE_OPEN_DOOR', message: '선생님이 문을 원격으로 열어주었습니다!' });
      }
      break;
    }
    default:
  }
}

// ---------------------------------------------------------------- student messages
function leaveGroup(room, st) {
  const gid = st.groupId;
  st.groupId = null;
  if (!gid) return;
  broadcastGroup(room, gid, { event: 'PLAYER_DISCONNECTED', studentName: st.name, members: publicMembers(membersOf(room, gid)) });
}

/** The screen says hello (every time it connects): attach it to the person and say where things stand. */
function handleHello(room, conn, ctx) {
  const id = ctx.actor_id;
  const old = room.students.get(id);
  if (!old && room.students.size >= MAX_STUDENTS) { send(conn, { event: 'ERROR', message: '이 방은 가득 찼습니다.' }); return null; }
  if (old && old.socket && old.socket !== conn) { const prev = old.socket; old.socket = null; prev.close(4001); }
  const st = old || { name: ctx.display_name, groupId: null, colorIdx: 0, joinedAt: Date.now(), socket: null };
  st.name = ctx.display_name;
  st.socket = conn;
  room.students.set(id, st);
  const closedGroups = Object.values(room.groups).filter((g) => g.isClosed).map((g) => g.groupId);
  send(conn, {
    event: 'HELLO_OK', run_id: ctx.run_id, studentName: st.name, totalGroups: TOTAL_GROUPS, closedGroups, hasGroup: !!st.groupId,
    subject: room.config.subject, unitTitle: room.config.unitTitle,
  });
  if (st.groupId) {
    sendGroupState(room, st);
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
  if (st.groupId && st.groupId !== gid) leaveGroup(room, st);
  st.groupId = gid;
  st.colorIdx = isInt(Number(msg.colorIndex), 0, 3) ? Number(msg.colorIndex) : gid % 4;
  room.participants[gid].set(id, st.name);
  sendGroupState(room, st);
  broadcastGroup(room, gid, { event: 'NEW_PLAYER_JOINED', members: publicMembers(membersOf(room, gid)) }, conn);
  updateGroups(room);
}

function handleClear(room, conn, id) {
  const st = room.students.get(id);
  if (!st || st.socket !== conn || !st.groupId) return;
  const g = room.groups[st.groupId];
  if (!g || !g.isStarted) return;
  const raw = Math.max(0, elapsedOf(g, Date.now()));
  const clearStr = `${String(Math.floor(raw / 60)).padStart(2, '0')}:${String(Math.floor(raw % 60)).padStart(2, '0')}`;
  if (g.clearedStages.length < MAX_CLEARED) g.clearedStages.push({ stageId: g.currentStage, clearTimeStr: clearStr, rawSeconds: raw });
  g.totalSeconds += raw;
  g.currentStage += 1;
  g.isStarted = false;
  g.stageStartTime = null;
  g.stageElapsedSeconds = 0;
  g.status = 'CLEARED';
  broadcastTeachers(room, { event: 'LOG_STAGE_CLEARED', groupId: g.groupId, stageId: g.currentStage - 1, clearTimeStr: clearStr, groups: sessionView(room).groups });
  broadcastGroup(room, g.groupId, { event: 'ROOM_STAGE_CLEARED_ANNOUNCEMENT', clearTimeStr: clearStr, nextStage: g.currentStage });
}

function handleStudent(room, conn, ctx, idRef, msg, rawText) {
  if (TEACHER_EVENTS.has(msg.event)) { send(conn, { event: 'ERROR', message: '교사 권한이 필요합니다.', code: 'teacher_only' }); return; }
  if (msg.event === 'STUDENT_HELLO') { idRef.id = handleHello(room, conn, ctx) || idRef.id; return; }
  const id = idRef.id;
  if (!id) return;
  const st = room.students.get(id);
  if (!st || st.socket !== conn) return;
  if (msg.event === 'JOIN_GROUP_REQUEST') handleJoin(room, conn, id, msg);
  else if (msg.event === 'LEAVE_GROUP') { leaveGroup(room, st); send(conn, { event: 'LEFT_GROUP' }); updateGroups(room); }
  else if (msg.event === 'STAGE_CLEARED_EVENT') handleClear(room, conn, id);
  else if (RELAY_EVENTS.has(msg.event) && st.groupId && rawText.length <= MAX_RELAY_CHARS) broadcastGroup(room, st.groupId, msg, conn);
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
      'Content-Disposition': 'attachment; filename="edupark_class_report.csv"',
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
      broadcastTeachers(room, { event: 'MAPS_CHANGED', maps: room.maps.map(mapSummary) });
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
      room.maps.splice(at, 1);
      broadcastTeachers(room, { event: 'MAPS_CHANGED', maps: room.maps.map(mapSummary) });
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
  if (pathname !== '/tg-client.js') target = `/${ctx.role}${pathname}`;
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
  if (ctx.role === 'teacher') room.teachers.add(conn);
  conn.on('message', (text) => {
    if (typeof text !== 'string') return;
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
    if (ctx.role === 'teacher') handleTeacher(room, conn, msg);
    else handleStudent(room, conn, ctx, idRef, msg, text);
  });
  conn.on('close', () => {
    if (ctx.role === 'teacher') { room.teachers.delete(conn); return; }
    const st = idRef.id && room.students.get(idRef.id);
    if (!st || st.socket !== conn) return;
    st.socket = null;
    if (st.groupId) broadcastGroup(room, st.groupId, { event: 'PLAYER_DISCONNECTED', studentName: st.name, members: publicMembers(membersOf(room, st.groupId)) });
    updateGroups(room);
  });
  return undefined;
});

server.listen(PORT, '0.0.0.0', () => console.log(`tg-pico listening on ${PORT}`));
