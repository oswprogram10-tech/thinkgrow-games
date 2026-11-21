'use strict';
// 8번 골목 (alley8) as a server game: one room per class, WebSocket for the teacher
// (/ws/teacher) and the students (/ws/student), the 3D client served from public/.
// Identity comes from the gateway (kit/context); there is no room code, no join form.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { requireContext, readContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const ws = require('./kit/ws');
const { sendJson, rejectUpgrade } = require('./kit/http');

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, 'public');
const serve = serveStatic(PUBLIC);

const MAX_QUIZZES = 20;
const MAX_STUDENTS = 500;
const MAX_WRONG_LOG = 2000;
const STATUSES = new Set(['playing', 'wrong', 'finished']);
const TEACHER_ONLY = new Set(['teacher_init', 'update_quiz', 'end_session', 'get_stats', 'update_settings']);
// What a teacher may write (the quiz board shows about 60 characters large, up to 120 smaller).
const EDIT_LIMITS = { subject: 12, question: 120, explanation: 300 };
const LIMIT_NAMES = { subject: '과목', question: '질문', explanation: '해설' };

function cleanText(value, max) {
  return typeof value === 'string' ? Array.from(value.replace(/[\u0000-\u001f\u007f]/g, ' ')).slice(0, max).join('') : '';
}

/** Quizzes from the teacher's editor (or a saved state): keep only well-formed ones. */
function normalizeQuizzes(list) {
  if (!Array.isArray(list)) return null;
  const out = [];
  for (const q of list.slice(0, MAX_QUIZZES)) {
    if (!q || typeof q !== 'object') continue;
    const answer = typeof q.answer === 'string' ? q.answer.toUpperCase() : '';
    if (answer !== 'O' && answer !== 'X') continue;
    const question = cleanText(q.question, 300).trim();
    if (!question) continue;
    out.push({
      id: out.length + 1,
      subject: cleanText(q.subject, 40).trim(),
      question,
      answer,
      explanation: cleanText(q.explanation, 600).trim(),
    });
  }
  return out.length ? out : null;
}

/**
 * The teacher's edited list: nothing is dropped silently. Every question must be filled in and answered
 * O or X, otherwise the edit is refused with the number of the first bad question (normalizeQuizzes
 * alone would leave it out and renumber the rest, so stage N would no longer be question N).
 */
function checkQuizEdit(list) {
  if (!Array.isArray(list) || list.length === 0) return { error: '퀴즈 내용이 올바르지 않습니다.' };
  if (list.length > MAX_QUIZZES) return { error: `문제는 ${MAX_QUIZZES}개까지 낼 수 있어요.` };
  for (let i = 0; i < list.length; i += 1) {
    const q = list[i];
    if (!q || typeof q !== 'object') return { error: `${i + 1}번 문제가 올바르지 않습니다.` };
    if (!cleanText(q.question, 300).trim()) return { error: `${i + 1}번 문제의 질문이 비어 있어요.` };
    for (const [key, max] of Object.entries(EDIT_LIMITS)) {
      const text = typeof q[key] === 'string' ? q[key].trim() : '';
      if (Array.from(text).length > max) return { error: `${i + 1}번 문제의 ${LIMIT_NAMES[key]}은(는) ${max}자까지 쓸 수 있어요.` };
    }
    const answer = typeof q.answer === 'string' ? q.answer.toUpperCase() : '';
    if (answer !== 'O' && answer !== 'X') return { error: `${i + 1}번 문제의 정답은 O 또는 X여야 해요.` };
  }
  return { quizData: normalizeQuizzes(list) };
}

function defaultQuizzes() {
  try {
    const list = normalizeQuizzes(JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'default_quizzes.json'), 'utf8')));
    if (list) return list;
  } catch { /* fall through */ }
  return [];
}
const DEFAULT_QUIZZES = defaultQuizzes();

/** Ready-made question sets by grade band (teachers load one into the editor and save it). */
function quizSets() {
  try {
    const sets = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'quiz_sets.json'), 'utf8'));
    return sets
      .map((set) => ({ id: cleanText(set.id, 20), name: cleanText(set.name, 40), quizzes: normalizeQuizzes(set.quizzes) }))
      .filter((set) => set.id && set.name && set.quizzes);
  } catch { return []; }
}
const QUIZ_SETS = quizSets();

// Class settings (kept when the room is reopened, like the quizzes):
// shuffle: each student gets the questions in an order of their own, new on every start from stage 1
// (and 8 of them when there are more); onWrong: after a wrong answer, back to stage 1 or the same stage.
const DEFAULT_SETTINGS = { shuffle: true, onWrong: 'restart' };
const ON_WRONG = new Set(['restart', 'retry']);
function normalizeSettings(value) {
  const v = value && typeof value === 'object' ? value : {};
  return {
    shuffle: typeof v.shuffle === 'boolean' ? v.shuffle : DEFAULT_SETTINGS.shuffle,
    onWrong: ON_WRONG.has(v.onWrong) ? v.onWrong : DEFAULT_SETTINGS.onWrong,
  };
}
const copy = (value) => JSON.parse(JSON.stringify(value));

function newPupil(name) {
  // replayStage: where a student who has escaped in this run is while playing again (null when not replaying).
  // startedAt: when the student first left the tutorial for stage 1 (the time of a run is counted from there).
  return { name, stage: 0, status: 'playing', attempts: 0, wrongQuestions: [], joinedAt: Date.now(), startedAt: null, finishedAt: null, replayStage: null, socket: null };
}

function createRoom(ctx, previous) {
  return {
    // Class data: kept when the teacher reopens the room (carried over from `previous`).
    quizData: previous && previous.quizData ? copy(previous.quizData) : copy(DEFAULT_QUIZZES),
    settings: normalizeSettings(previous && previous.settings),
    // One run's data: starts empty on every run.
    students: new Map(), // actor_id -> pupil (socket is a live connection or null)
    sessionEnded: false,
    teachers: new Set(), // live teacher connections
    dispose() {
      for (const t of this.teachers) t.close(1001);
      for (const s of this.students.values()) if (s.socket) s.socket.close(1001);
      this.teachers.clear();
    },
  };
}

const rooms = createRooms({ create: createRoom });

state.persist({
  rooms,
  exportState: (room) => ({
    quizData: room.quizData,
    settings: room.settings,
    sessionEnded: room.sessionEnded,
    students: [...room.students.entries()].map(([id, s]) => [id, { ...s, socket: null }]),
  }),
  importState: (ctx, data) => {
    const room = createRoom(ctx, null);
    const quizData = normalizeQuizzes(data && data.quizData);
    if (quizData) room.quizData = quizData;
    room.settings = normalizeSettings(data && data.settings);
    room.sessionEnded = !!(data && data.sessionEnded === true);
    if (data && Array.isArray(data.students)) {
      for (const entry of data.students.slice(0, MAX_STUDENTS)) {
        if (!Array.isArray(entry) || typeof entry[0] !== 'string' || !entry[1] || typeof entry[1] !== 'object') continue;
        const s = entry[1];
        room.students.set(entry[0], {
          name: cleanText(s.name, 40) || '익명',
          stage: Number.isInteger(s.stage) && s.stage >= 0 && s.stage <= 8 ? s.stage : 0,
          status: STATUSES.has(s.status) ? s.status : 'playing',
          attempts: Number.isInteger(s.attempts) ? s.attempts : 0,
          wrongQuestions: Array.isArray(s.wrongQuestions) ? s.wrongQuestions.filter(Number.isInteger).slice(0, MAX_WRONG_LOG) : [],
          joinedAt: Number(s.joinedAt) || Date.now(),
          startedAt: s.startedAt ? Number(s.startedAt) : null,
          finishedAt: s.finishedAt ? Number(s.finishedAt) : null,
          replayStage: Number.isInteger(s.replayStage) && s.replayStage >= 0 && s.replayStage <= 8 ? s.replayStage : null,
          socket: null,
        });
      }
    }
    return room;
  },
});

const json = (obj) => JSON.stringify(obj);
const send = (conn, obj) => { if (conn) conn.send(json(obj)); };
const broadcastTeachers = (room, obj) => { const text = json(obj); for (const t of room.teachers) t.send(text); };

function pupilView(id, s) {
  return {
    id, name: s.name, stage: s.stage, status: s.status, attempts: s.attempts, finishedAt: s.finishedAt,
    replayStage: s.replayStage ?? null, connected: !!s.socket,
  };
}

function computeStats(room) {
  const list = [];
  room.students.forEach((s, id) => {
    const finished = s.status === 'finished';
    list.push({
      id, name: s.name, stage: s.stage, status: s.status, attempts: s.attempts,
      startedAt: s.startedAt, finishedAt: finished ? s.finishedAt : null,
      elapsedSec: finished && s.finishedAt ? Math.max(0, Math.floor((s.finishedAt - (s.startedAt || s.joinedAt)) / 1000)) : null,
    });
  });
  // Escaped first (who escaped earlier first), then the others by how far they are, then by name.
  list.sort((a, b) => {
    const fa = a.status === 'finished'; const fb = b.status === 'finished';
    if (fa !== fb) return fa ? -1 : 1;
    if (fa) return (a.finishedAt || 0) - (b.finishedAt || 0);
    return (b.stage - a.stage) || a.name.localeCompare(b.name, 'ko');
  });
  // Per question: how many students got it wrong (each counted once) and how many wrong answers in all.
  const wrongByQuestion = {};
  room.students.forEach((s) => {
    const seen = new Set();
    for (const q of s.wrongQuestions || []) {
      const row = wrongByQuestion[q] || (wrongByQuestion[q] = { students: 0, times: 0 });
      row.times += 1;
      if (!seen.has(q)) { seen.add(q); row.students += 1; }
    }
  });
  return { ranking: list, wrongByQuestion, totalStudents: room.students.size };
}

function sendTeacherSnapshot(room, conn) {
  send(conn, { type: 'server_info', quizData: room.quizData, defaultQuizzes: DEFAULT_QUIZZES, quizSets: QUIZ_SETS, settings: room.settings, sessionEnded: room.sessionEnded });
  send(conn, { type: 'student_list', students: [...room.students.entries()].map(([id, s]) => pupilView(id, s)) });
  if (room.sessionEnded) send(conn, { type: 'final_stats', stats: computeStats(room) });
}

function handleTeacher(room, conn, msg) {
  if (msg.type === 'teacher_init') {
    sendTeacherSnapshot(room, conn);
  } else if (msg.type === 'update_quiz') {
    const { quizData, error } = checkQuizEdit(msg.quizData);
    if (error) { send(conn, { type: 'quiz_error', reason: error }); return; }
    room.quizData = quizData;
    for (const s of room.students.values()) send(s.socket, { type: 'quiz_update', quizData });
    broadcastTeachers(room, { type: 'quiz_saved', quizData });
  } else if (msg.type === 'update_settings') {
    const v = msg.settings;
    if (!v || typeof v !== 'object' || typeof v.shuffle !== 'boolean' || !ON_WRONG.has(v.onWrong)) {
      send(conn, { type: 'settings_error', reason: '설정 값이 올바르지 않습니다.' });
      return;
    }
    room.settings = { shuffle: v.shuffle, onWrong: v.onWrong };
    for (const s of room.students.values()) send(s.socket, { type: 'settings_update', settings: room.settings });
    broadcastTeachers(room, { type: 'settings_saved', settings: room.settings });
  } else if (msg.type === 'get_stats') {
    send(conn, { type: 'stats', stats: computeStats(room) });
  } else if (msg.type === 'end_session') {
    room.sessionEnded = true;
    const stats = computeStats(room);
    broadcastTeachers(room, { type: 'final_stats', stats });
    for (const s of room.students.values()) send(s.socket, { type: 'session_ended' });
  }
}

function handleJoin(room, conn, ctx) {
  const id = ctx.actor_id;
  const old = room.students.get(id);
  if (!old && room.students.size >= MAX_STUDENTS) { send(conn, { type: 'join_error', reason: '이 방은 가득 찼습니다.' }); return null; }
  if (old && old.socket && old.socket !== conn) { const prev = old.socket; old.socket = null; prev.close(4001); }
  const pupil = old || newPupil(ctx.display_name);
  pupil.name = ctx.display_name;
  pupil.socket = conn;
  // A screen that (re)joins shows an escaped student the victory screen; a replay reports itself again.
  pupil.replayStage = null;
  room.students.set(id, pupil);
  send(conn, {
    type: 'join_ok', sessionId: id, run_id: ctx.run_id, quizData: room.quizData, settings: room.settings, sessionEnded: room.sessionEnded,
    progress: { stage: pupil.stage, status: pupil.status, attempts: pupil.attempts },
  });
  broadcastTeachers(room, { type: 'student_joined', ...pupilView(id, pupil) });
  return id;
}

/**
 * What a progress report may do from where the student is, the way the game itself moves:
 * 'advance' one stage (playing), 'same' (a screen that tells again where it is, or retries after a wrong
 * answer), 'wrong' (back to stage 1, or 0 in the tutorial, naming the stage that was wrong), 'finish'
 * (only from stage 8). Anything else (a skipped stage, an escape from stage 3, a wrong answer for another
 * question) is not a step of the game and is refused.
 */
function stepOf(s, stage, status, wrong) {
  const at = s.stage;
  if (status === 'playing') {
    if (stage === at + 1 && at < 8) return 'advance';
    return stage === at ? 'same' : null;
  }
  if (status === 'wrong') {
    // A wrong answer always names its stage (0 in the tutorial); a screen that only tells again where it
    // is (after reconnecting) names none. So a second wrong answer after a reload is counted, not taken as 'same'.
    if (wrong === null) return stage === at && s.status === 'wrong' ? 'same' : null;
    if (at === 0) return stage === 0 && wrong === 0 ? 'wrong' : null;
    // back to stage 1 (onWrong 'restart') or the same stage ('retry'); either is taken, so a report made
    // just before the teacher changed the setting is not refused
    return (stage === 1 || stage === at) && wrong === at ? 'wrong' : null;
  }
  if (status === 'finished') return stage === 8 && at === 8 ? 'finish' : null;
  return null;
}

/**
 * The number of the question a stage showed. The screen says it (with shuffling, stage N shows a question
 * of its own order); without a usable number, stage N shows question ((N - 1) mod count) + 1.
 */
function questionOf(room, stage, msg) {
  const count = room.quizData.length;
  const q = Number(msg.question);
  if (Number.isInteger(q) && q >= 1 && q <= count) return q;
  return ((stage - 1) % count) + 1;
}

function handleProgress(room, conn, id, msg) {
  const s = room.students.get(id);
  if (!s || s.socket !== conn) return;
  if (room.sessionEnded) { send(conn, { type: 'session_ended' }); return; }
  const stage = Number(msg.stage);
  if (msg.stage === null || msg.stage === '' || !Number.isInteger(stage) || stage < 0 || stage > 8) return;
  if (!STATUSES.has(msg.status)) return;
  const status = msg.status;
  if (s.status === 'finished') {
    // Escaped in this run: the record stays as it was (status, stage, attempts, wrong answers, time).
    // Playing again ("처음부터 다시 플레이") only shows the teacher where the student is now.
    s.replayStage = status === 'finished' ? null : stage;
    broadcastTeachers(room, { type: 'student_update', ...pupilView(id, s) });
    return;
  }
  const wrong = msg.wrongQuestion === undefined || msg.wrongQuestion === null ? null : Number(msg.wrongQuestion);
  const step = stepOf(s, stage, status, wrong);
  if (!step) {
    // Not a step of the game: the screen is told where the server has the student, and follows it.
    send(conn, { type: 'progress_sync', progress: { stage: s.stage, status: s.status, attempts: s.attempts } });
    return;
  }
  if (step === 'advance' && stage === 1 && !s.startedAt) s.startedAt = Date.now();
  if (step === 'wrong') {
    // The server counts the wrong answers itself; what the screen says it counted is not taken.
    if (s.attempts < 100000) s.attempts += 1;
    // Kept as the number of the question the stage showed (see questionOf), so the stats match the
    // teacher's list whatever the order and the number of questions.
    if (wrong >= 1 && wrong <= 8 && s.wrongQuestions.length < MAX_WRONG_LOG) s.wrongQuestions.push(questionOf(room, wrong, msg));
  }
  s.stage = stage;
  s.status = status;
  if (step === 'finish') s.finishedAt = Date.now();
  broadcastTeachers(room, { type: 'student_update', ...pupilView(id, s) });
  // Told once, when the last student escapes (not again on every later report or reconnect).
  if (step === 'finish' && [...room.students.values()].every((st) => st.status === 'finished')) {
    broadcastTeachers(room, { type: 'all_finished', stats: computeStats(room) });
  }
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (state.handle(req, res, pathname)) return; // /__thinkgrow/state, gateway only
  const ctx = requireContext(req, res);
  if (!ctx) return;
  if (!state.guard(req, res, ctx)) return; // 503 until the saved state is back
  if (pathname.startsWith('/api/')) { sendJson(res, 404, { error: 'not_found' }); return; }
  // The role decides which folder a page comes from: "/" is public/<role>/, "/x" is public/<role>/x.
  // The shared parts (tg-client.js, vendor/) are the same for both.
  let target = pathname;
  if (pathname !== '/tg-client.js' && !pathname.startsWith('/vendor/')) {
    target = `/${ctx.role}${pathname}`;
  }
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
  if (pathname !== '/ws/teacher' && pathname !== '/ws/student') return rejectUpgrade(socket, 404, {}, 'Not Found');
  // The route must match the caller's role: a student cannot use the teacher route (and the other way round).
  if ((pathname === '/ws/teacher') !== (ctx.role === 'teacher')) return rejectUpgrade(socket, 403, {}, 'Forbidden');
  const conn = ws.accept(req, socket, { maxMessageBytes: 256 * 1024 });
  if (!conn) return undefined;
  // kit/ws only listens for 'close': a client that vanishes (tab killed, network gone) sends FIN and the
  // http server keeps the half-open socket, so no 'close' would ever come. End our side too.
  socket.on('end', () => socket.end());
  const room = rooms.for(ctx);
  let id = null; // the student's id once joined
  if (ctx.role === 'teacher') {
    room.teachers.add(conn);
  }
  conn.on('message', (text) => {
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
    if (ctx.role === 'teacher') { handleTeacher(room, conn, msg); return; }
    if (TEACHER_ONLY.has(msg.type)) { send(conn, { type: 'error', reason: 'teacher_only' }); return; }
    if (msg.type === 'student_join') id = handleJoin(room, conn, ctx) || id;
    else if (msg.type === 'progress_update' && id) handleProgress(room, conn, id, msg);
  });
  conn.on('close', () => {
    if (ctx.role === 'teacher') { room.teachers.delete(conn); return; }
    const pupil = id && room.students.get(id);
    if (!pupil || pupil.socket !== conn) return;
    pupil.socket = null;
    broadcastTeachers(room, { type: 'student_left', id });
  });
  return undefined;
});

server.listen(PORT, '0.0.0.0', () => console.log(`tg-alley8 listening on ${PORT}`));
