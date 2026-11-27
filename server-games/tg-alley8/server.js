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
const MAX_STUDENTS = 200; // per class; the service takes 250 connections at once (game.json max_concurrency)
// The server judges the answers (the screens never get them). Between two choices of a student there is at
// least this much time: a screen needs 0.6 s between alleys anyway, so only a script choosing blindly is slowed.
const MIN_CHOICE_MS = 400;
const TUTORIAL_ANSWER = 'O';
// Messages a student connection may send: 10 a second on average, 30 at once (more are dropped).
const RATE = { perSecond: 10, burst: 30 };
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

function shuffledIndexes(n) {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
/** The questions of stages 1..8 for one go from stage 1: shuffled when the class says so, 8 of more, cycling under 8. */
function newOrder(room) {
  const n = room.quizData.length;
  const base = room.settings.shuffle ? shuffledIndexes(n) : Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: 8 }, (_, i) => base[i % n]);
}

/**
 * A student. The record of the run is stage/status/attempts/wrongQuestions/startedAt/finishedAt; `order` is
 * the questions of the current go and `enteredAt` when the current alley began. After the escape the record
 * stays; playing again ("처음부터 다시 플레이") runs in `replay` ({stage, status, order, enteredAt}).
 */
function newPupil(name, room) {
  return {
    name, stage: 0, status: 'playing', attempts: 0, wrongQuestions: [], joinedAt: Date.now(), startedAt: null, finishedAt: null,
    order: newOrder(room), enteredAt: Date.now(), replay: null, socket: null,
  };
}
/** An order whose removed questions (null) are filled with questions not used yet (then any, cycling). */
function followOrder(room, kept) {
  const n = room.quizData.length;
  const used = new Set(kept.filter((i) => i !== null && i !== undefined && i < n));
  if (!used.size) return newOrder(room); // the whole list was replaced: a new go of questions
  const base = room.settings.shuffle ? shuffledIndexes(n) : Array.from({ length: n }, (_, i) => i);
  const spare = base.filter((i) => !used.has(i));
  let k = 0;
  return kept.map((i) => {
    if (i !== null && i !== undefined && i < n) return i;
    const pick = spare.length ? spare[k % spare.length] : Math.floor(Math.random() * n);
    k += 1;
    return pick;
  });
}
const validOrder = (order, count) => Array.isArray(order) && order.length === 8 && order.every((i) => Number.isInteger(i) && i >= 0 && i < count);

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
    // not kept: the connection, the replay (a reconnecting screen shows the victory screen) and enteredAt
    students: [...room.students.entries()].map(([id, s]) => {
      const { socket, replay, enteredAt, lastWrong, ...kept } = s;
      return [id, kept];
    }),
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
          order: validOrder(s.order, room.quizData.length) ? s.order.slice() : newOrder(room),
          enteredAt: 0,
          replay: null,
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
    replayStage: s.replay && s.replay.status !== 'finished' ? s.replay.stage : null, connected: !!s.socket,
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
    // Questions are followed by their text: the wrong answers move to the same question's new number (those
    // of removed questions go), and each student keeps the same question at the same alley. Only alleys whose
    // question is gone (or whose text changed) get another one, so an edit of an explanation changes nothing
    // a student sees, and a choice on its way is judged with the question the student read.
    const where = new Map(quizData.map((q, i) => [q.question, i]));
    const moved = room.quizData.map((q) => (where.has(q.question) ? where.get(q.question) : null));
    const shownBefore = new Map([...room.students.values()].map((s) => [s, JSON.stringify(questionsOf(room, current(s)))]));
    room.quizData = quizData;
    for (const s of room.students.values()) {
      s.wrongQuestions = s.wrongQuestions.map((n) => moved[n - 1]).filter((i) => i !== null && i !== undefined).map((i) => i + 1);
      const plays = [s, s.replay].filter(Boolean);
      for (const p of plays) p.order = followOrder(room, p.order.map((i) => moved[i]));
      const now = questionsOf(room, current(s));
      if (JSON.stringify(now) !== shownBefore.get(s)) send(s.socket, { type: 'questions', questions: now });
    }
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
  const pupil = old || newPupil(ctx.display_name, room);
  pupil.name = ctx.display_name;
  pupil.socket = conn;
  room.students.set(id, pupil);
  // A screen that (re)joins goes on where the student is (a replay too, while the server runs). With the
  // explanation of a wrong answer still open, the verdict is sent again so it can be shown.
  const p = current(pupil);
  send(conn, {
    type: 'join_ok', sessionId: id, run_id: ctx.run_id, settings: room.settings, sessionEnded: room.sessionEnded,
    progress: progressOf(pupil), questions: questionsOf(room, p), wrong: p.status === 'wrong' ? p.lastWrong || null : null,
  });
  broadcastTeachers(room, { type: 'student_joined', ...pupilView(id, pupil) });
  return id;
}

/** What the student plays now: the replay after an escape, otherwise the run itself. */
const current = (s) => (s.status === 'finished' && s.replay ? s.replay : s);
const progressOf = (s) => { const p = current(s); return { stage: p.stage, status: p.status, attempts: s.attempts }; };
/** The questions of stages 1..8, without the answers (the screen draws them; the server judges). */
function questionsOf(room, p) {
  return p.order.map((i) => { const q = room.quizData[i % room.quizData.length]; return { subject: q.subject, question: q.question }; });
}
/** A report that does not fit where the student is: the screen is told where the server has the student. */
function sync(room, conn, s) {
  const p = current(s);
  send(conn, { type: 'progress_sync', progress: progressOf(s), questions: questionsOf(room, p), wrong: p.status === 'wrong' ? p.lastWrong || null : null });
}

/**
 * The student walked into a passage at the end of an alley: 'O' (forward) or 'X' (back). The server judges
 * it with the question it gave for that alley. Right: the next alley (or out after alley 8). Wrong: back to
 * stage 1 with new questions (onWrong 'restart') or the same alley ('retry'); the tutorial stays at 0.
 */
function handleChoose(room, conn, id, msg) {
  const s = room.students.get(id);
  if (!s || s.socket !== conn) return;
  if (room.sessionEnded) { send(conn, { type: 'session_ended' }); return; }
  const p = current(s);
  const stage = msg.stage;
  const choice = msg.choice;
  if (p.status !== 'playing' || stage !== p.stage || (choice !== 'O' && choice !== 'X')) { sync(room, conn, s); return; }
  const now = Date.now();
  if (now - p.enteredAt < MIN_CHOICE_MS) { sync(room, conn, s); return; }
  const index = stage === 0 ? -1 : p.order[stage - 1] % room.quizData.length;
  const quiz = stage === 0 ? null : room.quizData[index];
  const answer = stage === 0 ? TUTORIAL_ANSWER : quiz.answer;
  const onRecord = p === s;
  const verdict = { type: 'judged', stage, choice, correct: choice === answer };
  if (verdict.correct) {
    if (stage === 8) {
      p.status = 'finished';
      if (onRecord) s.finishedAt = now;
    } else {
      p.stage = stage + 1;
      p.enteredAt = now;
      if (onRecord && stage === 0 && !s.startedAt) s.startedAt = now;
    }
  } else {
    const back = stage === 0 ? 0 : (room.settings.onWrong === 'retry' ? stage : 1);
    if (onRecord) {
      if (s.attempts < 100000) s.attempts += 1;
      if (quiz && s.wrongQuestions.length < MAX_WRONG_LOG) s.wrongQuestions.push(index + 1);
    }
    p.stage = back;
    p.status = 'wrong';
    Object.assign(verdict, { answer, explanation: quiz ? quiz.explanation : null, question: quiz ? quiz.question : null, subject: quiz ? quiz.subject : null });
    if (stage > 0 && back === 1 && room.settings.onWrong === 'restart') {
      p.order = newOrder(room); // starting again from stage 1: new questions, so the answers cannot be learned by heart
      verdict.questions = questionsOf(room, p);
    }
  }
  verdict.next = { stage: p.stage, status: p.status };
  p.lastWrong = verdict.correct ? null : verdict; // shown again if the screen reconnects before "다시 하기"
  send(conn, verdict);
  broadcastTeachers(room, { type: 'student_update', ...pupilView(id, s) });
  // Told when the last student escapes (not again for a replay or a reconnect).
  if (onRecord && p.status === 'finished' && [...room.students.values()].every((st) => st.status === 'finished')) {
    broadcastTeachers(room, { type: 'all_finished', stats: computeStats(room) });
  }
}

/** "다시 하기" after the explanation of a wrong answer: the alley starts again. */
function handleRetry(room, conn, id) {
  const s = room.students.get(id);
  if (!s || s.socket !== conn) return;
  if (room.sessionEnded) { send(conn, { type: 'session_ended' }); return; }
  const p = current(s);
  if (p.status !== 'wrong') { sync(room, conn, s); return; }
  p.status = 'playing';
  p.lastWrong = null;
  p.enteredAt = Date.now();
  broadcastTeachers(room, { type: 'student_update', ...pupilView(id, s) });
}

/** "처음부터 다시 플레이" after the escape: a replay from stage 1 with new questions; the record stays. */
function handleReplay(room, conn, id) {
  const s = room.students.get(id);
  if (!s || s.socket !== conn) return;
  if (room.sessionEnded) { send(conn, { type: 'session_ended' }); return; }
  if (s.status !== 'finished') { sync(room, conn, s); return; }
  s.replay = { stage: 1, status: 'playing', order: newOrder(room), enteredAt: Date.now() };
  send(conn, { type: 'questions', questions: questionsOf(room, s.replay) });
  broadcastTeachers(room, { type: 'student_update', ...pupilView(id, s) });
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (state.handle(req, res, pathname)) return; // /__thinkgrow/state, gateway only
  const ctx = requireContext(req, res);
  if (!ctx) return;
  if (!state.guard(req, res, ctx)) return; // 503 until the saved state is back
  if (!rooms.guard(req, res, ctx)) return; // 409 RUN_REPLACED: a tab from before the room was reopened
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
  if (rooms.isReplaced(ctx)) return rejectUpgrade(socket, 409, {}, 'Conflict'); // a tab from before the room was reopened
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
  // L11: a student connection that sends too much is not answered (a token bucket per connection)
  const bucket = { tokens: RATE.burst, at: Date.now() };
  const allowed = () => {
    const now = Date.now();
    bucket.tokens = Math.min(RATE.burst, bucket.tokens + ((now - bucket.at) / 1000) * RATE.perSecond);
    bucket.at = now;
    if (bucket.tokens < 1) return false;
    bucket.tokens -= 1;
    return true;
  };
  conn.on('message', (text) => {
    if (ctx.role !== 'teacher' && !allowed()) return;
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (!msg || typeof msg !== 'object' || Array.isArray(msg)) return;
    if (ctx.role === 'teacher') { handleTeacher(room, conn, msg); return; }
    if (TEACHER_ONLY.has(msg.type)) { send(conn, { type: 'error', reason: 'teacher_only' }); return; }
    if (msg.type === 'student_join') id = handleJoin(room, conn, ctx) || id;
    else if (!id) return;
    else if (msg.type === 'choose') handleChoose(room, conn, id, msg);
    else if (msg.type === 'retry') handleRetry(room, conn, id);
    else if (msg.type === 'replay') handleReplay(room, conn, id);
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
