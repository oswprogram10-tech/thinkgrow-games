'use strict';
// donut (server game): a physics-puzzle quiz. The teacher sets up a quiz and starts the game,
// every student grows a donut hole by swallowing the right answers, the teacher watches a live
// ranking. One room per class (kit/rooms); the caller is always taken from the gateway's context
// header (kit/context), never from what a page sends.
//
// Data in a room, and which side of "reopen the room" (run_id changes) it lives on:
//   class data (copied to the next run in create(ctx, previous)):  config {title, timeLimit, quizData}
//   one run (starts empty again):  state, game number, timer fields, students and their progress
// The server owns the clock: a running game ends by itself when its time is up, with or without a
// teacher screen open. Progress reports carry the game they belong to and a sequence number, and are
// checked against the quiz (no going back, no more correct answers than the quiz has).
const http = require('node:http');
const path = require('node:path');
const { requireContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const { sendJson, readJson } = require('./kit/http');

const PORT = Number(process.env.PORT) || 8080;
const serve = serveStatic(path.join(__dirname, 'public'));

const STATES = new Set(['setup', 'lobby', 'playing', 'paused', 'ended']);
const DEFAULT_TITLE = '스마트 도넛 카운티 퀴즈 배틀';
const MAX_QUESTIONS = 30;
const MAX_ITEMS = 12;
const BEAT_MS = 15000;
const END_GRACE_MS = 5000;        // a student's last report may arrive just after the end
const RATE_WINDOW_MS = 2000;      // at most RATE_MAX progress reports per student in this window
const RATE_MAX = 20;
const START_SIZE = 40;            // the hole: 40 at the start, +25 for each correct answer
const GROW = 25;

// ---------- quiz data (class data) ----------

const text = (value, max) => (typeof value === 'string' ? Array.from(value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()).slice(0, max).join('') : '');
const whole = (value, min, max, fallback) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
};

/**
 * Validate and normalise what the teacher screen sends. Returns the config or null when unusable.
 * lenient (saved state only): a question nobody could answer is left out instead of refusing the quiz,
 * so a quiz saved under older rules is not lost when it comes back.
 */
function cleanConfig(input, { lenient = false } = {}) {
  if (!input || typeof input !== 'object') return null;
  const quiz = input.quizData;
  if (!quiz || typeof quiz !== 'object' || !Array.isArray(quiz.questions)) return null;
  if (quiz.questions.length < 1 || quiz.questions.length > MAX_QUESTIONS) return null;
  const questions = [];
  for (const q of quiz.questions) {
    if (!q || typeof q !== 'object' || !Array.isArray(q.items)) return null;
    const prompt = text(q.prompt, 200);
    const items = [];
    for (const item of q.items.slice(0, MAX_ITEMS)) {
      const label = item && text(item.text, 60);
      if (!label) continue;
      items.push({ text: label, isCorrect: item.isCorrect === true });
    }
    const correct = items.filter((it) => it.isCorrect).length;
    if (!prompt || correct < 1) { if (lenient) continue; return null; } // a question nobody can answer would stop every student
    // every correct answer counts once, so the goal can be at most the number of correct answers
    questions.push({ prompt, targetCorrectCount: Math.min(correct, whole(q.targetCorrectCount, 1, 10, 2)), items });
  }
  if (questions.length < 1) return null;
  const title = text(input.title, 100) || DEFAULT_TITLE;
  const timeLimit = whole(input.timeLimit, 10, 3600, 180);
  return { title, timeLimit, quizData: { title, timeLimit, questions } };
}

// ---------- rooms ----------

function createRoom(ctx, previous) {
  return {
    run_id: ctx ? ctx.run_id : '',
    config: previous && previous.config ? previous.config : null, // class data
    state: 'setup', // one run from here on
    gameSeq: 0,
    startedAt: 0,
    pausedAt: 0,
    pausedMs: 0,
    endedAt: 0,
    students: {}, // actor_id -> studentRecord()
    streams: new Set(), // {res, role, actor_id} (not saved)
    live: new Map(), // actor_id -> open stream count (not saved)
    rate: new Map(), // actor_id -> {from, count} (not saved)
    timer: null, // ends the game when the time is up (not saved)
    dispose() {
      clearTimeout(this.timer);
      for (const s of this.streams) { try { s.res.end(); } catch { /* closed */ } }
      this.streams.clear();
      this.live.clear();
    },
  };
}

const rooms = createRooms({ create: createRoom });

state.persist({
  rooms,
  exportState: (room) => ({
    config: room.config,
    state: room.state,
    gameSeq: room.gameSeq,
    startedAt: room.startedAt,
    pausedAt: room.pausedAt,
    pausedMs: room.pausedMs,
    endedAt: room.endedAt,
    students: room.students,
  }),
  importState: (ctx, data) => {
    const room = createRoom(ctx, null);
    const d = data && typeof data === 'object' ? data : {};
    room.config = d.config ? cleanConfig({ title: d.config.title, timeLimit: d.config.timeLimit, quizData: d.config.quizData }, { lenient: true }) : null;
    room.state = STATES.has(d.state) ? d.state : 'setup';
    if (!room.config && room.state !== 'setup') room.state = 'setup';
    room.gameSeq = whole(d.gameSeq, 0, 1e9, 0);
    room.startedAt = Number(d.startedAt) || 0;
    room.pausedAt = Number(d.pausedAt) || 0;
    room.pausedMs = Number(d.pausedMs) || 0;
    room.endedAt = Number(d.endedAt) || 0;
    if (d.students && typeof d.students === 'object') {
      for (const [id, s] of Object.entries(d.students)) {
        if (s && typeof s === 'object') room.students[id] = studentRecord(id, text(s.name, 40) || '학생', s);
      }
    }
    // the clock went on while the server was away: end the game now, or wait for the rest of its time
    if (room.state === 'playing' && remainingMs(room) <= 0) endRoom(room, room.startedAt + room.config.timeLimit * 1000 + room.pausedMs);
    armTimer(room);
    return room;
  },
});

function studentRecord(id, name, from = {}) {
  return {
    id,
    name,
    radius: whole(from.radius, 0, 100000, 40),
    stage: whole(from.stage, 1, 100, 1),
    correctCount: whole(from.correctCount, 0, 100000, 0),
    wrongCount: whole(from.wrongCount, 0, 100000, 0),
    finished: from.finished === true, // the student has answered every question
    finishSec: whole(from.finishSec, 0, 1e6, 0), // seconds of play when finished (server clock)
    taken: takenList(from.taken), // indexes of the correct answers already swallowed in the current question
    seq: whole(from.seq, 0, 1e9, 0), // the last progress report applied (reports come in order or are dropped)
    lastUpdate: Number(from.lastUpdate) || Date.now(),
  };
}

function takenList(value) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((n) => Number.isInteger(n) && n >= 0 && n < MAX_ITEMS))].slice(0, MAX_ITEMS);
}

// ---------- what each screen is told ----------

function playedMs(room, now = Date.now()) {
  const at = room.state === 'paused' ? room.pausedAt : room.state === 'ended' && room.endedAt ? room.endedAt : now;
  return Math.max(0, at - room.startedAt - room.pausedMs);
}

function remainingMs(room) {
  if (!room.config) return 0;
  if (room.state === 'lobby' || room.state === 'setup') return room.config.timeLimit * 1000;
  if (room.state === 'ended') return 0;
  return Math.max(0, room.config.timeLimit * 1000 - playedMs(room));
}

const remainingSeconds = (room) => Math.ceil(remainingMs(room) / 1000);

function endRoom(room, at = Date.now()) {
  room.state = 'ended';
  room.endedAt = at;
  clearTimeout(room.timer);
  room.timer = null;
}

/** While a game runs, a timer ends it when its time is up (also when no teacher screen is open). */
function armTimer(room) {
  clearTimeout(room.timer);
  room.timer = null;
  if (room.state !== 'playing' || !room.config) return;
  room.timer = setTimeout(() => {
    room.timer = null;
    if (room.state !== 'playing') return;
    if (remainingMs(room) > 0) { armTimer(room); return; }
    endRoom(room);
    broadcastRoom(room);
  }, remainingMs(room) + 20);
  if (room.timer.unref) room.timer.unref();
}

/** How many correct answers the whole quiz can give (each correct answer counts once). */
const maxCorrect = (room) => room.config.quizData.questions.reduce((sum, q) => sum + q.targetCorrectCount, 0);

const publicStudent = (room, s) => ({ ...s, connected: (room.live.get(s.id) || 0) > 0 });

/** One snapshot, shaped for its reader: the teacher gets the quiz and everyone's progress, a student only the quiz in play and their own record. */
function snapshot(room, role, actorId) {
  const out = {
    run_id: room.run_id,
    game_id: `${room.run_id}:${room.gameSeq}`,
    state: room.state,
    title: room.config ? room.config.title : '',
    time_limit: room.config ? room.config.timeLimit : 180,
    remaining: remainingSeconds(room),
    has_config: !!room.config,
  };
  if (role === 'teacher') {
    out.config = room.config;
    out.students = Object.values(room.students).map((s) => publicStudent(room, s));
  } else {
    if (room.config && (room.state === 'playing' || room.state === 'paused')) out.quizData = room.config.quizData;
    const mine = room.students[actorId];
    out.me = mine ? {
      name: mine.name, radius: mine.radius, stage: mine.stage, correctCount: mine.correctCount, wrongCount: mine.wrongCount,
      finished: mine.finished, taken: mine.taken, seq: mine.seq,
    } : null;
  }
  return out;
}

function send(stream, event, data) {
  try { stream.res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); } catch { /* closed */ }
}

function broadcastRoom(room, { teachersOnly = false } = {}) {
  for (const stream of room.streams) {
    if (teachersOnly && stream.role !== 'teacher') continue;
    send(stream, 'room_updated', snapshot(room, stream.role, stream.actor_id));
  }
}

function broadcastProgress(room, student) {
  const payload = { student: publicStudent(room, student) };
  for (const stream of room.streams) if (stream.role === 'teacher') send(stream, 'student_progress', payload);
}

/** Make sure a student has a record (and the name of this moment). Returns true when the record is new or renamed. */
function ensureStudent(room, ctx) {
  const known = room.students[ctx.actor_id];
  if (!known) { room.students[ctx.actor_id] = studentRecord(ctx.actor_id, ctx.display_name); return true; }
  if (known.name !== ctx.display_name) { known.name = ctx.display_name; return true; }
  return false;
}

function resetProgress(room) {
  for (const [id, s] of Object.entries(room.students)) room.students[id] = studentRecord(id, s.name);
}

// ---------- api ----------

const bad = (res, status, error) => sendJson(res, status, { success: false, error });

async function body(req, res, limit) {
  try { return await readJson(req, limit); } catch (err) { bad(res, err.status || 400, 'bad_body'); return undefined; }
}

function control(room, action) {
  const now = Date.now();
  if (action === 'start') {
    if (!room.config || room.state !== 'lobby') return 'wrong_state';
    resetProgress(room);
    room.state = 'playing';
    room.gameSeq += 1;
    room.startedAt = now;
    room.pausedAt = 0;
    room.pausedMs = 0;
    room.endedAt = 0;
    armTimer(room);
  } else if (action === 'pause') {
    if (room.state === 'paused') return null;
    if (room.state !== 'playing') return 'wrong_state';
    room.state = 'paused';
    room.pausedAt = now;
    armTimer(room); // stops the clock
  } else if (action === 'resume') {
    if (room.state === 'playing') return null;
    if (room.state !== 'paused') return 'wrong_state';
    room.state = 'playing';
    room.pausedMs += now - room.pausedAt;
    room.pausedAt = 0;
    armTimer(room);
  } else if (action === 'end') {
    if (room.state === 'ended') return null;
    if (room.state !== 'playing' && room.state !== 'paused') return 'wrong_state';
    if (room.state === 'paused') { room.pausedMs += now - room.pausedAt; room.pausedAt = 0; }
    endRoom(room, now);
  } else if (action === 'reset') {
    // after a game: back to quiz setup; students stay in the room with empty progress
    if (room.state === 'playing' || room.state === 'paused') return 'wrong_state';
    resetProgress(room);
    room.gameSeq += 1; // screens still showing the old game drop it
    room.state = 'setup';
  } else {
    return 'unknown_action';
  }
  return null;
}

async function handleApi(req, res, pathname, ctx) {
  const room = rooms.for(ctx);

  if (pathname === '/api/stream' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    const stream = { res, role: ctx.role, actor_id: ctx.actor_id };
    room.streams.add(stream);
    if (ctx.role === 'student') {
      ensureStudent(room, ctx);
      room.live.set(ctx.actor_id, (room.live.get(ctx.actor_id) || 0) + 1);
    }
    send(stream, 'room_updated', snapshot(room, ctx.role, ctx.actor_id)); // the whole current state, also after a reconnect
    if (ctx.role === 'student') broadcastRoom(room, { teachersOnly: true });
    const beat = setInterval(() => { try { res.write(': beat\n\n'); } catch { /* closed */ } }, BEAT_MS);
    res.on('close', () => {
      clearInterval(beat);
      room.streams.delete(stream);
      if (ctx.role === 'student') {
        const left = (room.live.get(ctx.actor_id) || 1) - 1;
        if (left <= 0) room.live.delete(ctx.actor_id); else room.live.set(ctx.actor_id, left);
        if (left <= 0) broadcastRoom(room, { teachersOnly: true });
      }
    });
    return undefined;
  }

  if (pathname === '/api/room/open' && req.method === 'POST') {
    if (ctx.role !== 'teacher') return bad(res, 403, 'teacher_only');
    const input = await body(req, res, 64 * 1024);
    if (input === undefined) return undefined;
    const config = cleanConfig(input);
    if (!config) return bad(res, 400, 'bad_quiz');
    if (room.state === 'playing' || room.state === 'paused') return bad(res, 409, 'wrong_state');
    room.config = config;
    room.state = 'lobby';
    broadcastRoom(room);
    return sendJson(res, 200, { success: true, state: room.state });
  }

  if (pathname === '/api/room/control' && req.method === 'POST') {
    if (ctx.role !== 'teacher') return bad(res, 403, 'teacher_only');
    const input = await body(req, res, 4096);
    if (input === undefined) return undefined;
    const problem = control(room, input && input.action);
    if (problem) return bad(res, problem === 'unknown_action' ? 400 : 409, problem);
    broadcastRoom(room);
    return sendJson(res, 200, { success: true, state: room.state });
  }

  if (pathname === '/api/student/update' && req.method === 'POST') {
    if (ctx.role !== 'student') return bad(res, 403, 'student_only');
    const input = await body(req, res, 4096);
    if (input === undefined) return undefined;
    if (!input || typeof input !== 'object') return bad(res, 400, 'bad_body');
    // The record is the caller's own: any studentId or name in the body is ignored.
    ensureStudent(room, ctx);
    const now = Date.now();
    const s = room.students[ctx.actor_id];
    const ignored = (why) => sendJson(res, 200, { success: true, ignored: why });
    // a report of another game, or one that arrives late: dropped quietly (the screen catches up from the stream)
    const open = room.state === 'playing' || room.state === 'paused' || (room.state === 'ended' && now - room.endedAt <= END_GRACE_MS);
    if (!open) return ignored('not_playing');
    if (input.game_id !== `${room.run_id}:${room.gameSeq}`) return ignored('other_game');
    const seq = Number(input.seq);
    if (!Number.isInteger(seq) || seq < 1 || seq > 1e9) return bad(res, 400, 'bad_value');
    if (seq <= s.seq) return ignored('old_report');
    // a student who sends far too often (a script) is told to slow down
    const rate = room.rate.get(ctx.actor_id);
    if (rate && now - rate.from < RATE_WINDOW_MS) { rate.count += 1; if (rate.count > RATE_MAX) return bad(res, 429, 'too_many'); } else room.rate.set(ctx.actor_id, { from: now, count: 1 });
    // check every value before changing anything, so a bad body leaves the record as it was
    const questions = room.config.quizData.questions.length;
    const next = {};
    const fields = { stage: [1, questions], correctCount: [0, maxCorrect(room)], wrongCount: [0, 100000], radius: [0, START_SIZE + GROW * maxCorrect(room)] };
    for (const [key, [min, max]] of Object.entries(fields)) {
      if (input[key] === undefined) { next[key] = s[key]; continue; }
      const n = Number(input[key]);
      if (!Number.isInteger(n) || n < min || n > max) return bad(res, 400, 'bad_value');
      next[key] = n;
    }
    if (input.finished !== undefined && typeof input.finished !== 'boolean') return bad(res, 400, 'bad_value');
    if (input.taken !== undefined && (!Array.isArray(input.taken) || takenList(input.taken).length !== input.taken.length)) return bad(res, 400, 'bad_value');
    // progress never goes back within one game (a reload resumes from the record instead of starting over)
    if (next.stage < s.stage || next.correctCount < s.correctCount || next.wrongCount < s.wrongCount) return bad(res, 409, 'went_back');
    if (s.finished && input.finished === false) return bad(res, 409, 'went_back');
    if (input.finished === true && next.stage !== questions) return bad(res, 400, 'bad_value');
    Object.assign(s, next);
    s.radius = Math.min(s.radius, START_SIZE + GROW * s.correctCount); // the size follows from the answers
    if (input.taken !== undefined) s.taken = takenList(input.taken);
    if (input.finished === true && !s.finished) { s.finished = true; s.finishSec = Math.round(playedMs(room, now) / 1000); }
    s.seq = seq;
    s.lastUpdate = now;
    broadcastProgress(room, s);
    return sendJson(res, 200, { success: true });
  }

  return sendJson(res, 404, { error: 'not_found' });
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (state.handle(req, res, pathname)) return; // /__thinkgrow/state, gateway only
  const ctx = requireContext(req, res);
  if (!ctx) return;
  if (!state.guard(req, res, ctx)) return; // 503 until the saved state is back
  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname, ctx).catch((err) => {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: 'internal' }); else res.destroy();
    });
    return;
  }
  // The screen is chosen by role; a student cannot load the teacher screen.
  let file = pathname;
  if (file === '/' || file === '/index.html') file = ctx.role === 'teacher' ? '/teacher.html' : '/student.html';
  else if (file === '/teacher.html' && ctx.role !== 'teacher') { sendJson(res, 403, { error: 'teacher_only' }); return; }
  if (serve(req, res, file)) return;
  sendJson(res, 404, { error: 'not_found' });
});

server.listen(PORT, '0.0.0.0', () => console.log(`tg-donut listening on ${PORT}`));
