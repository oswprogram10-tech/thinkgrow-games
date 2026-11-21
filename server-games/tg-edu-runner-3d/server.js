'use strict';
// edu-runner-3d (server game): an OX quiz you run through. The teacher picks a quiz map and opens a
// lesson, every student runs the 3D track and passes O/X gates, the teacher watches a live dashboard.
// One room per class (kit/rooms). The caller is always taken from the gateway's context header
// (kit/context) for every HTTP request, every Socket.IO polling request and every WebSocket upgrade;
// nothing a page sends (nickname, room code, token) is trusted for identity.
//
// Data in a room, and which side of "reopen the room" (run_id changes) it lives on:
//   class data (copied to the next run in create(ctx, previous)):  maps (the quiz maps / question sets),
//     including where a map was imported from (sharedFrom: the share id and the sharer's name)
//   one run (starts empty again):  lesson (map copy + course + status), players and their progress
const http = require('node:http');
const path = require('node:path');
const crypto = require('node:crypto');
const { Server } = require('socket.io');
const { readContext, requireContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const { sendJson, readJson, rejectUpgrade } = require('./kit/http');
const Rules = require('./public/js/game-rules.js');

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, 'public');

// ---------- limits ----------

const MAX_QUESTIONS = 60; // per map (the original had none; a lesson longer than this is not playable)
const MAX_MAPS = 100; // per class: 100 maps x ~10KB typical, far below the 12MB state limit
const MAX_MAP_BODY = 256 * 1024;
const MAP_FORMAT = 'tg-edu-runner-map/v1'; // the "format" of a map exported for sharing (GAME-S3)
const SHARE_ID = /^[0-9a-f]{64}$/; // an id of the app's content sharing
const MAX_PLAYERS = 70; // game.json max_concurrency is 80 connections on the one server (students + teacher screens)
const HOST_PUSH_MS = 200; // the dashboard is pushed at most this often while students play
const MAX_HISTORY = 20; // finished lessons kept per class

// Elementary only: no middle/high school values.
const SUBJECTS = ['국어', '수학', '사회', '과학', '영어', '음악', '미술', '체육', '기타'];
const GRADES = ['초등 1~2학년', '초등 3~4학년', '초등 5~6학년', '전학년'];
const LICENSES = ['CC-BY', 'CC-BY-NC', 'CC-BY-NC-SA'];

const uid = () => crypto.randomUUID();
const text = (value, max) => (typeof value === 'string' ? Array.from(value.replace(/[\u0000-\u001f\u007f]/g, ' ')).slice(0, max).join('') : '');
const num = (value, min, max, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
const MAX_TITLE = 60;
const MAX_DESCRIPTION = 300;
const MAX_TEXT = 200; // a statement or an explanation
const MAX_TIME_LIMIT = 30; // seconds per question
const tooLong = (value, max) => typeof value === 'string' && Array.from(value).length > max;
/** 'O' / 'X' from what a teacher may write (o, x, ○, ×, ⭕, ❌ …); null for anything else. */
function answerOf(value) {
  const v = typeof value === 'string' ? value.trim() : '';
  if (/^(o|ｏ|○|⭕|◯)$/i.test(v)) return 'O';
  if (/^(x|ｘ|×|✕|✖|❌)$/i.test(v)) return 'X';
  return null;
}
/** Hearts 0..5 (0 = unlimited); a number or a numeric string, otherwise the default 3. */
function livesOf(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return 3;
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(5, Math.max(0, Math.round(n))) : 3;
}

// ---------- maps (class data) ----------

/**
 * Validate and normalise a map sent by the teacher screen (or read back from saved state).
 * Returns {map} or {error}. The one place every map goes through: save, fork, import.
 */
function cleanMap(b) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) return { error: '요청 형식이 올바르지 않습니다.' };
  const rules = b.rules && typeof b.rules === 'object' ? b.rules : {};
  const rawQuestions = Array.isArray(b.questions) ? b.questions : [];
  if (rawQuestions.length > MAX_QUESTIONS * 2) return { error: `문항은 ${MAX_QUESTIONS}개까지 만들 수 있습니다.` };
  // Too long is refused, not cut: a Korean O/X sentence is decided by its last words.
  if (tooLong(b.title, MAX_TITLE)) return { error: `제목은 ${MAX_TITLE}자까지 쓸 수 있습니다.` };
  if (tooLong(b.description, MAX_DESCRIPTION)) return { error: `설명은 ${MAX_DESCRIPTION}자까지 쓸 수 있습니다.` };
  const questions = [];
  for (let i = 0; i < rawQuestions.length; i++) {
    const q = rawQuestions[i] && typeof rawQuestions[i] === 'object' ? rawQuestions[i] : {};
    const statement = text(q.statement, MAX_TEXT);
    if (!statement.trim()) continue; // an empty row of the editor
    if (tooLong(q.statement, MAX_TEXT)) return { error: `${i + 1}번 문항의 지문이 ${MAX_TEXT}자를 넘습니다.` };
    if (tooLong(q.explanation, MAX_TEXT)) return { error: `${i + 1}번 문항의 해설이 ${MAX_TEXT}자를 넘습니다.` };
    const correctAnswer = answerOf(q.correctAnswer);
    if (!correctAnswer) return { error: `${i + 1}번 문항의 정답은 O 또는 X여야 합니다.` };
    questions.push({
      id: typeof q.id === 'string' && q.id && q.id.length <= 80 ? q.id : uid(),
      order: questions.length + 1,
      statement,
      correctAnswer,
      explanation: text(q.explanation, MAX_TEXT),
    });
  }
  if (questions.length > MAX_QUESTIONS) return { error: `문항은 ${MAX_QUESTIONS}개까지 만들 수 있습니다.` };
  return {
    map: {
      title: text(b.title, MAX_TITLE) || '제목 없는 퀴즈',
      description: text(b.description, MAX_DESCRIPTION),
      gradeLevel: GRADES.includes(b.gradeLevel) ? b.gradeLevel : '전학년',
      subject: SUBJECTS.includes(b.subject) ? b.subject : '기타',
      tags: Array.isArray(b.tags) ? b.tags.filter((t) => typeof t === 'string').map((t) => text(t, 20)).filter(Boolean).slice(0, 8) : [],
      license: LICENSES.includes(b.license) ? b.license : 'CC-BY-NC',
      allowFork: b.allowFork !== false,
      isPublic: !!b.isPublic,
      rules: {
        timeLimit: Math.min(MAX_TIME_LIMIT, Math.max(5, +rules.timeLimit || 7)), // up to 30 s: a 1st grader reads slowly
        speed: ['SLOW', 'NORMAL', 'FAST'].includes(rules.speed) ? rules.speed : 'NORMAL',
        maxLives: livesOf(rules.maxLives), // 0 = unlimited
        theme: ['DESERT', 'FOREST', 'SPACE'].includes(rules.theme) ? rules.theme : 'DESERT',
        shuffle: !!rules.shuffle,
        chaser: rules.chaser !== false, // the golem that runs behind the student (a teacher can turn it off for young or anxious students)
        keepGoing: !!rules.keepGoing, // no hearts left: keep answering to the end (the score stops) instead of being out
        waitAtGate: !!rules.waitAtGate, // the runner stops before each gate until the student picks O or X
      },
      questions,
    },
  };
}

const cleanSlug = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
function uniqueSlug(room, want) {
  const base = cleanSlug(want) || `MAP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  let out = base;
  let n = 2;
  while (room.maps.some((m) => m.shareSlug === out)) out = `${base}-${n++}`;
  return out;
}

/** What a map looks like to the teacher screen (the original response shape). */
const toApi = (m, ctx) => ({
  id: m.id, shareSlug: m.shareSlug, title: m.title, description: m.description || '', gradeLevel: m.gradeLevel, subject: m.subject,
  tags: m.tags, license: m.license, allowFork: m.allowFork, isPublic: m.isPublic, rules: m.rules, questions: m.questions,
  forkedFromId: m.forkedFromId, playCount: m.playCount, forkCount: m.forkCount, createdAt: m.createdAt,
  authorName: m.authorName || '에듀런 팀', mine: !!m.authorId && m.authorId === ctx.actor_id,
  sharedFrom: m.sharedFrom || null,
});

/** Where an imported map came from, checked again: {id (64 hex), authorName (40 characters)} or null. */
function cleanSharedFrom(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const id = typeof value.id === 'string' && SHARE_ID.test(value.id) ? value.id : null;
  if (!id) return null;
  return { id, authorName: text(value.authorName, 40) };
}

/**
 * Put a validated map into the class: new id, slug and counters, authored by `author`.
 * `extra` carries what the caller knows (forkedFromId). Used by save, fork and (later) import.
 */
function addMap(room, ctx, cleaned, wantSlug, extra = {}) {
  const map = {
    id: uid(), shareSlug: uniqueSlug(room, wantSlug), ...cleaned,
    authorId: ctx.actor_id, authorName: ctx.display_name, forkedFromId: null, sharedFrom: null, playCount: 0, forkCount: 0,
    createdAt: new Date().toISOString(), ...extra,
  };
  room.maps.push(map);
  return map;
}

/** Export one map as JSON that importMap() accepts (nothing about who or where it came from). */
function exportMap(m) {
  const { title, description, gradeLevel, subject, tags, license, allowFork, rules, questions } = m;
  return { title, description, gradeLevel, subject, tags, license, allowFork, isPublic: false, rules, questions: questions.map((q) => ({ statement: q.statement, correctAnswer: q.correctAnswer, explanation: q.explanation })) };
}

/**
 * A map as it goes to the teachers' sharing: title, description, grade band, subject, tags, license, rules and
 * the questions (statement, answer, explanation). Nothing about who made it or where it lives: no id, author,
 * counters, class, slug, dates or public flag.
 */
function exportSharedMap(m) {
  const { title, description, gradeLevel, subject, tags, license, rules, questions } = m;
  return {
    format: MAP_FORMAT, title, description, gradeLevel, subject, tags: [...tags], license,
    rules: { timeLimit: rules.timeLimit, speed: rules.speed, maxLives: rules.maxLives, theme: rules.theme, shuffle: rules.shuffle, chaser: rules.chaser !== false, keepGoing: !!rules.keepGoing, waitAtGate: !!rules.waitAtGate },
    questions: questions.map((q) => ({ statement: q.statement, correctAnswer: q.correctAnswer, explanation: q.explanation })),
  };
}

/** Same checks as an ordinary save. Returns {map} (already in the class) or {status, error}. */
function importMap(room, ctx, json, extra = {}) {
  if (room.maps.length >= MAX_MAPS) return { status: 409, error: `맵은 학급당 ${MAX_MAPS}개까지 둘 수 있습니다.` };
  const { map, error } = cleanMap(json);
  if (error) return { status: 400, error };
  if (!map.questions.length) return { status: 400, error: '문항을 1개 이상 입력하세요.' };
  return { map: addMap(room, ctx, map, json && json.shareSlug, extra) };
}

const sampleQ = (order, statement, correctAnswer, explanation) => ({ id: uid(), order, statement, correctAnswer, explanation });
/** Two sample maps for a class that never had any. */
function sampleMaps() {
  const base = { authorId: null, authorName: '에듀런 팀', tags: [], license: 'CC-BY', allowFork: true, isPublic: true, forkedFromId: null, sharedFrom: null, playCount: 0, forkCount: 0, createdAt: new Date().toISOString() };
  return [
    { ...base, id: uid(), shareSlug: 'SCI4-EARTH', title: '지구와 달 탐험', description: '초등 4학년 과학 형성평가 샘플', gradeLevel: '초등 3~4학년', subject: '과학', tags: ['지구', '달'],
      rules: { timeLimit: 7, speed: 'NORMAL', maxLives: 3, theme: 'DESERT', shuffle: false, chaser: true, keepGoing: false, waitAtGate: false },
      questions: [
        sampleQ(1, '지구는 태양 주위를 돈다.', 'O', '지구는 태양 주위를 1년에 한 바퀴 공전합니다.'),
        sampleQ(2, '달은 스스로 빛을 낸다.', 'X', '달은 태양빛을 반사하여 빛나 보입니다.'),
        sampleQ(3, '낮과 밤은 지구의 자전 때문에 생긴다.', 'O', '지구가 하루에 한 바퀴 자전하여 낮과 밤이 생깁니다.'),
        sampleQ(4, '지구에서 가장 큰 바다는 대서양이다.', 'X', '가장 큰 바다는 태평양입니다.'),
        sampleQ(5, '물은 100℃에서 끓는다. (1기압)', 'O', '1기압에서 물의 끓는점은 100℃입니다.'),
      ] },
    { ...base, id: uid(), shareSlug: 'MATH2-ODD', title: '홀수와 짝수 챌린지', description: '초등 2학년 수학', gradeLevel: '초등 1~2학년', subject: '수학', tags: ['수와 연산'],
      rules: { timeLimit: 8, speed: 'SLOW', maxLives: 5, theme: 'FOREST', shuffle: true, chaser: true, keepGoing: false, waitAtGate: false },
      questions: [
        sampleQ(1, '7은 홀수이다.', 'O', '2로 나누어 나머지가 1이면 홀수입니다.'),
        sampleQ(2, '10은 홀수이다.', 'X', '10은 2로 나누어떨어지는 짝수입니다.'),
        sampleQ(3, '홀수 + 홀수 = 짝수', 'O', '3+5=8처럼 항상 짝수가 됩니다.'),
        sampleQ(4, '0은 짝수가 아니다.', 'X', '0은 2로 나누어떨어지므로 짝수입니다.'),
      ] },
  ];
}

/** A map read back from saved state: same checks as a save, but id, slug, author and counters are kept. */
function restoreMap(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const { map } = cleanMap(raw);
  if (!map || !map.questions.length || typeof raw.id !== 'string' || !raw.id) return null;
  return {
    ...map, id: raw.id.slice(0, 80), shareSlug: cleanSlug(raw.shareSlug) || cleanSlug(raw.id),
    authorId: typeof raw.authorId === 'string' ? raw.authorId : null, authorName: text(raw.authorName, 40) || '에듀런 팀',
    forkedFromId: typeof raw.forkedFromId === 'string' ? raw.forkedFromId : null,
    sharedFrom: cleanSharedFrom(raw.sharedFrom),
    playCount: num(raw.playCount, 0, 1e9, 0), forkCount: num(raw.forkCount, 0, 1e9, 0),
    createdAt: typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt)) ? raw.createdAt : new Date().toISOString(),
  };
}

// ---------- rooms ----------

const hostChannel = (classId) => `host:${classId}`;
const playerChannel = (classId) => `room:${classId}`;

function createRoom(ctx, previous) {
  if (previous && previous.lesson && previous.history) archiveLesson(previous); // reopened while a lesson ran: keep its results
  return {
    run_id: ctx ? ctx.run_id : '',
    class_id: ctx ? ctx.class_id : '',
    maps: previous && Array.isArray(previous.maps) ? previous.maps : sampleMaps(), // class data
    history: previous && Array.isArray(previous.history) ? previous.history : [], // class data: finished lessons, newest first
    lesson: null, // one run from here on: {map, course, status, createdAt, archivedId}
    players: new Map(), // actor_id -> player (progress, nickname, connected)
    sockets: new Set(), // live Socket.IO sockets of this room (not saved)
    hostTimer: null,
    dispose() {
      if (this.hostTimer) clearTimeout(this.hostTimer);
      this.hostTimer = null;
      for (const s of [...this.sockets]) { try { s.disconnect(true); } catch { /* closed */ } }
      this.sockets.clear();
    },
  };
}

const rooms = createRooms({ create: createRoom });

function exportPlayer(p) {
  return {
    ...p, consumed: [...p.consumed], connected: false, socketId: null,
  };
}

state.persist({
  rooms,
  exportState: (room) => ({
    maps: room.maps,
    history: room.history,
    lesson: room.lesson,
    players: [...room.players.values()].map(exportPlayer),
  }),
  importState: (ctx, data) => {
    const room = createRoom(ctx, null);
    const d = data && typeof data === 'object' ? data : {};
    if (Array.isArray(d.maps)) room.maps = d.maps.map(restoreMap).filter(Boolean).slice(0, MAX_MAPS);
    if (Array.isArray(d.history)) room.history = d.history.map(cleanHistoryEntry).filter(Boolean).slice(0, MAX_HISTORY);
    const l = d.lesson;
    if (l && typeof l === 'object' && l.map && ['WAITING', 'RUNNING', 'FINISHED'].includes(l.status)) {
      const { map } = cleanMap(l.map);
      if (map && map.questions.length) {
        const keepIds = Array.isArray(l.map.questions) ? l.map.questions.map((q) => q && q.id) : [];
        map.questions.forEach((q, i) => { if (typeof keepIds[i] === 'string') q.id = keepIds[i]; });
        let course = l.course;
        const okCourse = course && Array.isArray(course.gateDist) && course.gateDist.length === map.questions.length && Array.isArray(course.objects)
          && Number.isFinite(course.base) && Number.isFinite(course.finishDist);
        if (!okCourse) course = Rules.createCourse(map);
        room.lesson = { map, course, status: l.status, createdAt: num(l.createdAt, 0, 1e15, Date.now()),
          archivedId: typeof l.archivedId === 'string' && l.archivedId.length <= 80 ? l.archivedId : null }; // kept even if the teacher deleted that saved copy (it must not come back)
        if (Array.isArray(d.players)) {
          for (const raw of d.players.slice(0, MAX_PLAYERS)) {
            const p = restorePlayer(raw, map);
            if (p) room.players.set(p.id, p);
          }
        }
      }
    }
    return room;
  },
});

function restorePlayer(raw, map) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id) return null;
  const p = Rules.createProgress(map.rules);
  const n = (key, min, max) => { p[key] = num(raw[key], min, max, p[key]); };
  n('qIndex', 0, map.questions.length); n('lives', 0, 1000); n('score', 0, 1e9); n('combo', 0, 1e6); n('coinCount', 0, 1e6);
  n('boostUntil', 0, 1e12); n('magnetUntil', 0, 1e12); n('invUntil', 0, 1e12); n('timeMs', 0, 1e12); n('distance', 0, 1e9);
  p.qIndex = Math.floor(p.qIndex);
  p.shield = !!raw.shield; p.hintActive = !!raw.hintActive;
  p.finished = !!raw.finished; p.eliminated = !!raw.eliminated; p.out = !!raw.out;
  p.endReason = ['completed', 'eliminated', 'stopped'].includes(raw.endReason) ? raw.endReason : null;
  p.answers = Array.isArray(raw.answers)
    ? raw.answers.slice(0, map.questions.length).map((a) => (a && typeof a === 'object'
      ? { choice: choiceOf(a.choice), isCorrect: !!a.isCorrect, timeMs: num(a.timeMs, 0, 1e12, 0) } : null))
    : [];
  p.consumed = new Set(Array.isArray(raw.consumed) ? raw.consumed.filter((x) => typeof x === 'string').slice(0, 5000) : []);
  return {
    ...p, id: raw.id, nickname: text(raw.nickname, 40) || '학생', socketId: null, connected: false, ready: !!raw.ready,
    startedAt: raw.startedAt == null ? null : num(raw.startedAt, 0, 1e15, null),
  };
}

// ---------- what each screen is told ----------

function roomSnapshot(room) {
  const lesson = room.lesson;
  if (!lesson) return null;
  const players = [...room.players.values()];
  const total = lesson.map.questions.length;
  const stats = questionStats(lesson.map.questions, players.map((p) => p.answers));
  const count = { waiting: 0, racing: 0, finished: 0, eliminated: 0, stopped: 0 };
  players.forEach((p) => {
    if (p.eliminated) count.eliminated++;
    else if (p.finished) count.finished++;
    else if (lesson.status === 'FINISHED') count.stopped++;
    else if (lesson.status === 'RUNNING') count.racing++;
    else count.waiting++;
  });
  return {
    status: lesson.status, title: lesson.map.title, total, unlimitedLives: lesson.map.rules.maxLives === 0,
    studentCount: players.length, count, stats,
    weak: weakOf(stats),
    students: players.map((p) => ({ studentId: p.id, nickname: p.nickname, connected: p.connected, ready: !!p.ready, out: !!p.out, qIndex: p.qIndex, lives: p.lives, score: p.score, finished: p.finished, eliminated: p.eliminated, endReason: p.endReason, correct: p.answers.filter((a) => a && a.isCorrect).length })),
    historyId: lesson.archivedId && room.history.some((h) => h.id === lesson.archivedId) ? lesson.archivedId : null,
  };
}

/** Per question: how many reached it, got it right, went through the middle (no answer). */
function questionStats(questions, answerLists) {
  return questions.map((qq, i) => {
    let correct = 0;
    let answered = 0;
    let noAnswer = 0;
    answerLists.forEach((answers) => { const a = answers[i]; if (a) { answered++; if (a.isCorrect) correct++; if (a.choice === null) noAnswer++; } });
    return { index: i, statement: qq.statement, answered, correct, noAnswer, rate: answered ? Math.round((correct / answered) * 100) : null };
  });
}
const weakOf = (stats) => stats.filter((s) => s.answered >= 1 && s.rate < 60).map((s) => s.index);
const choiceOf = (v) => (v === 'O' || v === 'X' ? v : null);
const END_REASONS = ['completed', 'eliminated', 'stopped'];

// ---------- history: finished lessons of the class ----------

/** A saved lesson, checked (also what comes back from saved state). Students are kept by name only, not by id. */
function cleanHistoryEntry(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || !raw.id || raw.id.length > 80) return null;
  const total = Math.floor(num(raw.total, 0, MAX_QUESTIONS, 0));
  const stats = (Array.isArray(raw.stats) ? raw.stats : []).slice(0, total).map((s, i) => ({ statement: text(s && s.statement, MAX_TEXT), index: i }));
  if (stats.length !== total) return null;
  const students = (Array.isArray(raw.students) ? raw.students : []).slice(0, MAX_PLAYERS).filter((x) => x && typeof x === 'object').map((x) => ({
    nickname: text(x.nickname, 40) || '학생',
    score: num(x.score, 0, 1e9, 0), lives: num(x.lives, 0, 1000, 0), qIndex: Math.floor(num(x.qIndex, 0, total, 0)),
    finished: !!x.finished, eliminated: !!x.eliminated, out: !!x.out, endReason: END_REASONS.includes(x.endReason) ? x.endReason : 'stopped',
    answers: (Array.isArray(x.answers) ? x.answers : []).slice(0, total).map((a) => (a && typeof a === 'object' ? { choice: choiceOf(a.choice), isCorrect: !!a.isCorrect } : null)),
  }));
  return { id: raw.id, title: text(raw.title, MAX_TITLE) || '수업', endedAt: num(raw.endedAt, 0, 1e15, 0), total, unlimitedLives: !!raw.unlimitedLives, stats, students };
}

/** Save the lesson of the room into its history once (when it ends, or when the room is reopened while it runs). */
function archiveLesson(room) {
  const lesson = room.lesson;
  if (!lesson || lesson.status === 'WAITING' || lesson.archivedId || !room.players.size) return;
  const entry = cleanHistoryEntry({
    id: uid(), title: lesson.map.title, endedAt: Date.now(), total: lesson.map.questions.length, unlimitedLives: lesson.map.rules.maxLives === 0,
    stats: lesson.map.questions,
    students: [...room.players.values()].map((p) => ({ ...p, endReason: p.endReason || 'stopped' })),
  });
  if (!entry) return;
  lesson.archivedId = entry.id;
  room.history.unshift(entry);
  room.history.length = Math.min(room.history.length, MAX_HISTORY);
}

/** A saved lesson as the dashboard draws it (the shape of roomSnapshot, finished, read only). */
function historyView(h) {
  const stats = questionStats(h.stats, h.students.map((x) => x.answers));
  const count = { waiting: 0, racing: 0, finished: 0, eliminated: 0, stopped: 0 };
  h.students.forEach((x) => { if (x.eliminated) count.eliminated++; else if (x.finished) count.finished++; else count.stopped++; });
  return {
    status: 'FINISHED', title: h.title, total: h.total, unlimitedLives: h.unlimitedLives, endedAt: h.endedAt, historyId: h.id,
    studentCount: h.students.length, count, stats, weak: weakOf(stats),
    students: h.students.map((x, i) => ({ studentId: `s${i}`, nickname: x.nickname, connected: false, qIndex: x.qIndex, lives: x.lives, score: x.score,
      finished: x.finished, eliminated: x.eliminated, out: x.out, endReason: x.endReason, correct: x.answers.filter((a) => a && a.isCorrect).length, answers: x.answers })),
  };
}

function pushHostNow(room) {
  if (room.hostTimer) { clearTimeout(room.hostTimer); room.hostTimer = null; }
  io.to(hostChannel(room.class_id)).emit('dashboard:update', roomSnapshot(room));
}
/** While students play, many events arrive per second: push the dashboard at most every HOST_PUSH_MS. */
function pushHost(room) {
  if (room.hostTimer) return;
  room.hostTimer = setTimeout(() => { room.hostTimer = null; pushHostNow(room); }, HOST_PUSH_MS);
  if (room.hostTimer.unref) room.hostTimer.unref();
}
function pushRoster(room) {
  const s = roomSnapshot(room);
  if (!s) return;
  io.to(hostChannel(room.class_id)).emit('room:roster_update', { studentCount: s.studentCount, students: s.students });
  pushHostNow(room);
}

// The answers are not sent before a gate is passed (they used to be, readable in the browser's tools):
// a gate's answer comes back with its ack (reveal), all answers once the run has ended (progress.review).
const startPayload = (lesson) => ({ title: lesson.map.title, rules: lesson.map.rules, questions: Rules.hideAnswers(lesson.map.questions), course: lesson.course });

function endLesson(room) {
  room.lesson.status = 'FINISHED';
  for (const p of room.players.values()) if (!p.endReason) p.endReason = 'stopped';
  archiveLesson(room);
}

const BAD_WORDS = ['시발', '씨발', '병신', '개새끼', '좆', '지랄', 'fuck', 'shit'];
function cleanNick(raw) {
  let n = String(raw || '').replace(/[<>&"'`]/g, '').trim().slice(0, 20);
  BAD_WORDS.forEach((w) => { n = n.replace(new RegExp(w, 'gi'), '*'.repeat(w.length)); });
  return n || '익명';
}

// ---------- http api (teacher screen) ----------

const bad = (res, status, error) => sendJson(res, status, { error });

async function body(req, res, limit) {
  try { return await readJson(req, limit); } catch (err) { bad(res, err.status || 400, err.status === 413 ? '내용이 너무 큽니다.' : '요청 형식이 올바르지 않습니다.'); return undefined; }
}

/** decodeURIComponent, or null for a broken escape (that is a 404, not a server error). */
function safeDecode(part) {
  try { return decodeURIComponent(part); } catch { return null; }
}

// Every teacher of the class sees the maps of the class (a co-teacher could not see the homeroom teacher's maps
// at all); only the author edits or deletes, and a copy needs allowFork. The room is the class, so nothing
// of another class is ever visible.
const isPublicTo = (m, ctx) => ctx.role === 'teacher' || m.isPublic;

async function handleApi(req, res, pathname, ctx) {
  const room = rooms.for(ctx);
  const teacher = ctx.role === 'teacher';

  if (pathname === '/api/meta' && req.method === 'GET') return sendJson(res, 200, { SUBJECTS, GRADES, LICENSES });
  if (!teacher) return bad(res, 403, '교사만 할 수 있습니다.');

  if (pathname === '/api/maps' && req.method === 'GET') {
    const q = new URL(req.url, 'http://x').searchParams;
    const mine = q.get('mine') === '1';
    const toArr = (v) => (v ? String(v).split(',').filter(Boolean) : []);
    const grades = toArr(q.get('grade'));
    const subjects = toArr(q.get('subject'));
    const query = q.get('q');
    const sort = q.get('sort');
    // The class only: maps of this class (never another class or teacher outside it).
    let list = room.maps.filter((m) => (mine ? m.authorId === ctx.actor_id : isPublicTo(m, ctx)));
    if (grades.length) list = list.filter((m) => grades.includes(m.gradeLevel) || m.gradeLevel === '전학년');
    if (subjects.length) list = list.filter((m) => subjects.includes(m.subject));
    if (query) {
      const k = String(query).toLowerCase();
      list = list.filter((m) => [m.title, m.description, m.shareSlug, ...m.tags].join(' ').toLowerCase().includes(k));
    }
    list = [...list].sort((a, b) => (sort === 'latest' ? Date.parse(b.createdAt) - Date.parse(a.createdAt) : (b.playCount + b.forkCount * 3) - (a.playCount + a.forkCount * 3)));
    return sendJson(res, 200, list.map((m) => toApi(m, ctx)));
  }

  if (pathname === '/api/maps' && req.method === 'POST') {
    const input = await body(req, res, MAX_MAP_BODY);
    if (input === undefined) return undefined;
    const out = importMap(room, ctx, input && typeof input === 'object' ? { ...input, isPublic: false } : input); // never public: maps are shared through the app's sharing
    if (!out.map) return bad(res, out.status, out.error);
    return sendJson(res, 200, toApi(out.map, ctx));
  }

  // Maps shared between teachers (the app's content sharing; the teacher screen talks to ThinkgrowGame.library).
  if (pathname === '/api/maps/import' && req.method === 'POST') {
    const input = await body(req, res, MAX_MAP_BODY);
    if (input === undefined) return undefined;
    const data = input && typeof input === 'object' && !Array.isArray(input) ? input.data : null;
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.format !== MAP_FORMAT) return bad(res, 400, '에듀런 맵 나눔 형식이 아닙니다.');
    const source = input.source && typeof input.source === 'object' && !Array.isArray(input.source) ? input.source : {};
    if (source.id !== undefined && !(typeof source.id === 'string' && SHARE_ID.test(source.id))) return bad(res, 400, '나눔 자료 번호가 올바르지 않습니다.');
    // Whatever the sharer wrote: only the known fields survive cleanMap; it is never public and has no slug or origin of its own.
    const questions = Array.isArray(data.questions)
      ? data.questions.map((q) => (q && typeof q === 'object' ? { statement: q.statement, correctAnswer: q.correctAnswer, explanation: q.explanation } : null)) // no foreign ids
      : data.questions;
    const out = importMap(room, ctx, { ...data, questions, isPublic: false, shareSlug: '' }, {
      forkedFromId: null, sharedFrom: cleanSharedFrom({ id: source.id, authorName: source.author_name }),
    });
    if (!out.map) return bad(res, out.status, out.error);
    return sendJson(res, 200, toApi(out.map, ctx));
  }
  const exportPath = /^\/api\/maps\/([^/]+)\/export$/.exec(pathname);
  if (exportPath) {
    if (req.method !== 'GET') return bad(res, 405, '지원하지 않는 요청입니다.');
    const m = room.maps.find((x) => x.id === safeDecode(exportPath[1]));
    if (!m || !m.authorId || m.authorId !== ctx.actor_id) return bad(res, 404, '내가 만든 맵을 찾을 수 없습니다.'); // only my own maps are shared
    return sendJson(res, 200, exportSharedMap(m));
  }

  const mapPath = /^\/api\/maps\/([^/]+?)(\/fork)?$/.exec(pathname);
  if (mapPath) {
    const key = safeDecode(mapPath[1]);
    if (key === null) return bad(res, 404, '맵을 찾을 수 없습니다.');
    const find = (k) => room.maps.find((m) => m.id === k || m.shareSlug === k.toUpperCase());
    if (mapPath[2]) {
      if (req.method !== 'POST') return bad(res, 405, '지원하지 않는 요청입니다.');
      const src = room.maps.find((m) => m.id === key);
      if (!src || !isPublicTo(src, ctx)) return bad(res, 404, '맵을 찾을 수 없습니다.');
      if (!src.allowFork && src.authorId !== ctx.actor_id) return bad(res, 403, '복제가 허용되지 않은 맵입니다.');
      // A copy goes through the same checks as a save.
      const out = importMap(room, ctx, { ...exportMap(src), title: `${src.title} (복사본)`.slice(0, 60), shareSlug: `${src.shareSlug}-COPY` }, { forkedFromId: src.id });
      if (!out.map) return bad(res, out.status, out.error);
      src.forkCount += 1;
      return sendJson(res, 200, toApi(out.map, ctx));
    }
    if (req.method === 'GET') {
      const m = find(key);
      if (!m || !isPublicTo(m, ctx)) return bad(res, 404, '맵을 찾을 수 없습니다.');
      return sendJson(res, 200, toApi(m, ctx));
    }
    if (req.method === 'PUT') {
      const m = room.maps.find((x) => x.id === key);
      if (!m || m.authorId !== ctx.actor_id) return bad(res, 403, '수정 권한이 없습니다.');
      const input = await body(req, res, MAX_MAP_BODY);
      if (input === undefined) return undefined;
      const { map, error } = cleanMap(input);
      if (error) return bad(res, 400, error);
      if (!map.questions.length) return bad(res, 400, '문항을 1개 이상 입력하세요.');
      Object.assign(m, map, { isPublic: false, authorName: ctx.display_name }); // never public (see POST); sharedFrom stays
      const want = cleanSlug(input.shareSlug);
      if (want && want !== m.shareSlug && !room.maps.some((x) => x.shareSlug === want)) m.shareSlug = want;
      return sendJson(res, 200, toApi(m, ctx));
    }
    if (req.method === 'DELETE') {
      const m = room.maps.find((x) => x.id === key);
      if (!m || m.authorId !== ctx.actor_id) return bad(res, 403, '삭제 권한이 없습니다.');
      room.maps.splice(room.maps.indexOf(m), 1);
      return sendJson(res, 200, { ok: true });
    }
    return bad(res, 405, '지원하지 않는 요청입니다.');
  }

  // Finished lessons of this class (newest first).
  if (pathname === '/api/history' && req.method === 'GET') {
    return sendJson(res, 200, room.history.map((h) => ({ id: h.id, title: h.title, endedAt: h.endedAt, studentCount: h.students.length, total: h.total })));
  }
  const historyPath = /^\/api\/history\/([^/]+)$/.exec(pathname);
  if (historyPath) {
    const id = safeDecode(historyPath[1]);
    const h = id && room.history.find((x) => x.id === id);
    if (!h) return bad(res, 404, '지난 수업 결과를 찾을 수 없습니다.');
    if (req.method === 'GET') return sendJson(res, 200, historyView(h));
    if (req.method === 'DELETE') { room.history.splice(room.history.indexOf(h), 1); return sendJson(res, 200, { ok: true }); }
    return bad(res, 405, '지원하지 않는 요청입니다.');
  }

  // The lesson of this class (one at a time).
  if (pathname === '/api/rooms' && req.method === 'GET') {
    return sendJson(res, 200, room.lesson ? [{ title: room.lesson.map.title, status: room.lesson.status }] : []);
  }
  if (pathname === '/api/rooms' && req.method === 'POST') {
    const input = await body(req, res, 4096);
    if (input === undefined) return undefined;
    const m = room.maps.find((x) => x.id === String(input && input.mapId || ''));
    if (!m || !isPublicTo(m, ctx)) return bad(res, 404, '맵을 찾을 수 없습니다.');
    if (room.lesson && room.lesson.status === 'RUNNING') return bad(res, 409, '진행 중인 수업이 있습니다. 먼저 종료해 주세요.');
    // The lesson keeps its own copy of the map (the original maps can be edited or deleted meanwhile), with only the fields that matter here.
    const map = cleanMap(m).map;
    if (map.rules.shuffle) map.questions = [...map.questions].sort(() => Math.random() - 0.5);
    map.questions.forEach((q, i) => { q.order = i + 1; });
    m.playCount += 1;
    archiveLesson(room); // normally saved when it ended already; this keeps nothing twice
    room.lesson = { map, course: Rules.createCourse(map), status: 'WAITING', createdAt: Date.now(), archivedId: null };
    for (const [id, p] of room.players) if (!p.connected) room.players.delete(id); // students of the last lesson who left are not in this one
    for (const p of room.players.values()) Object.assign(p, Rules.createProgress(map.rules), { startedAt: null, ready: false }); // a new lesson: everyone starts over
    io.to(playerChannel(room.class_id)).emit('lesson:ready');
    pushHostNow(room);
    return sendJson(res, 200, { title: map.title, status: room.lesson.status });
  }

  return sendJson(res, 404, { error: 'not_found' });
}

// ---------- static files ----------

let clientScript = null;
try { clientScript = path.join(path.dirname(require.resolve('socket.io/package.json')), 'client-dist', 'socket.io.min.js'); } catch { /* dependency missing: the server will not start below */ }
const servePublic = serveStatic(PUBLIC, { mounts: clientScript ? { '/tg-socket.io.js': clientScript } : {} });
const serveTeacher = serveStatic(path.join(PUBLIC, 'teacher'));

function handleStatic(req, res, pathname, ctx) {
  const teacher = ctx.role === 'teacher';
  // The screen is chosen by role; a student cannot load the teacher screen.
  if (pathname === '/' || pathname === '/index.html') return (teacher ? serveTeacher(req, res, '/index.html') : servePublic(req, res, '/play.html'));
  if (pathname === '/teacher' || pathname.startsWith('/teacher/')) return sendJson(res, 404, { error: 'not_found' }) || true;
  if (teacher && pathname.startsWith('/assets/')) return serveTeacher(req, res, pathname);
  return servePublic(req, res, pathname);
}

// ---------- server ----------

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
      if (!res.headersSent) sendJson(res, 500, { error: '서버 오류가 발생했습니다.' }); else res.destroy();
    });
    return;
  }
  if (handleStatic(req, res, pathname, ctx)) return;
  sendJson(res, 404, { error: 'not_found' });
});

// A WebSocket upgrade is checked here, before Socket.IO sees it (this listener is added first), so a
// refusal can be a real 403 / 503 for the gateway. Socket.IO's own middleware below checks plain requests.
const REJECTED = Symbol('rejected');
server.on('upgrade', (req, socket) => {
  if (!String(req.url).startsWith('/socket.io/')) return;
  const ctx = readContext(req);
  if (!ctx) { req[REJECTED] = true; rejectUpgrade(socket, 403); return; }
  if (!state.isRestored(ctx.class_id)) { req[REJECTED] = true; rejectUpgrade(socket, 503, { 'x-thinkgrow-state': 'required', 'Retry-After': '1' }); }
});

const io = new Server(server, {
  serveClient: false, // the client script is served by handleStatic, behind the same context check
  cookie: false,
  maxHttpBufferSize: 100 * 1024,
});

io.engine.use((req, res, next) => {
  if (req[REJECTED]) return next(new Error('rejected')); // an upgrade already answered above
  const upgrade = res.headersSent === undefined; // Socket.IO hands a stand-in response to upgrades
  const ctx = readContext(req);
  if (!ctx) {
    if (upgrade) return next(new Error('forbidden'));
    sendJson(res, 403, { error: 'forbidden' });
    return undefined;
  }
  if (!state.isRestored(ctx.class_id)) {
    if (upgrade) return next(new Error('state_required'));
    sendJson(res, 503, { error: 'state_required' }, { 'x-thinkgrow-state': 'required', 'Retry-After': '1' });
    return undefined;
  }
  return next();
});

/** The room of this socket's run; null (and the socket is dropped) when the room was reopened since. */
function liveRoom(socket) {
  const { ctx } = socket.data;
  const entry = rooms.get(ctx.class_id);
  if (!entry || entry.run_id !== ctx.run_id) { socket.disconnect(true); return null; }
  return entry.room;
}

io.on('connection', (socket) => {
  const ctx = readContext(socket.request);
  if (!ctx) { socket.disconnect(true); return; }
  socket.data = { ctx, studentId: null };
  const room = rooms.for(ctx);
  room.sockets.add(socket);
  const onObject = (name, handler) => socket.on(name, (data, callback) => {
    const ack = typeof callback === 'function' ? callback : () => {};
    if (!data || typeof data !== 'object' || Array.isArray(data)) data = {}; // events carry nothing we need to trust
    const r = liveRoom(socket);
    if (!r) return undefined;
    return handler(r, data, ack);
  });

  // Teacher: look at the lesson of this class.
  onObject('host:join', (r, _data, ack) => {
    if (ctx.role !== 'teacher') return ack({ error: '교사 권한이 필요합니다.' });
    socket.join(hostChannel(ctx.class_id));
    return ack({ ok: true, snapshot: roomSnapshot(r) });
  });

  // Student: come into the lesson of this class (also after a reconnect: the record is found by actor_id).
  onObject('room:join', (r, _data, ack) => {
    if (ctx.role !== 'student') return ack({ error: '학생 권한이 필요합니다.' });
    socket.join(playerChannel(ctx.class_id));
    const lesson = r.lesson;
    if (!lesson) return ack({ ok: true, studentId: ctx.actor_id, nickname: cleanNick(ctx.display_name), status: 'NONE', game: null, progress: null });
    let p = r.players.get(ctx.actor_id);
    if (p) {
      p.connected = true; p.socketId = socket.id; p.ready = false;
    } else {
      if (lesson.status === 'FINISHED') return ack({ error: '이미 종료된 수업입니다.' });
      if (r.players.size >= MAX_PLAYERS) return ack({ error: '이 수업은 가득 찼습니다.' });
      let nick = cleanNick(ctx.display_name);
      const base = nick;
      let n = 0;
      const names = new Set([...r.players.values()].map((x) => x.nickname));
      while (names.has(nick)) nick = `${base}(${++n})`;
      p = { ...Rules.createProgress(lesson.map.rules), id: ctx.actor_id, nickname: nick, socketId: socket.id, connected: true, ready: false,
        startedAt: lesson.status === 'RUNNING' ? Date.now() + Rules.COUNTDOWN_MS : null };
      r.players.set(p.id, p);
    }
    socket.data.studentId = p.id;
    ack({ ok: true, studentId: p.id, nickname: p.nickname, status: lesson.status, game: startPayload(lesson), progress: Rules.progressFor(lesson.map, p, lesson.status === 'FINISHED') });
    return pushRoster(r);
  });

  // Student: pressed "준비됐어요" (the game frame now has the keyboard and the sound).
  onObject('player:ready', (r, _data, ack) => {
    const p = ctx.role === 'student' && r.lesson ? r.players.get(ctx.actor_id) : null;
    if (!p || p.socketId !== socket.id) return ack({ error: '학생 인증이 필요합니다.' });
    p.ready = true;
    pushRoster(r);
    return ack({ ok: true });
  });

  // Teacher: start / end the race.
  onObject('game:start_signal', (r, _data, ack) => {
    if (ctx.role !== 'teacher') return ack({ error: '교사 권한이 필요합니다.' });
    if (!r.lesson) return ack({ error: '수업이 없습니다.' });
    if (r.lesson.status !== 'WAITING') return ack({ error: '이미 시작했거나 종료된 수업입니다.' });
    if (![...r.players.values()].some((p) => p.connected)) return ack({ error: '접속한 학생이 없습니다.' });
    r.lesson.status = 'RUNNING';
    for (const p of r.players.values()) p.startedAt = Date.now() + Rules.COUNTDOWN_MS;
    io.to(playerChannel(r.class_id)).emit('game:started', startPayload(r.lesson));
    pushHostNow(r);
    return ack({ ok: true });
  });
  onObject('game:end', (r, _data, ack) => {
    if (ctx.role !== 'teacher') return ack({ error: '교사 권한이 필요합니다.' });
    if (!r.lesson) return ack({ error: '수업이 없습니다.' });
    if (r.lesson.status === 'FINISHED') return ack({ ok: true });
    endLesson(r);
    for (const p of r.players.values()) if (p.socketId) io.to(p.socketId).emit('game:ended', { progress: Rules.progressFor(r.lesson.map, p, true) });
    pushHostNow(r);
    return ack({ ok: true });
  });

  // Ignore all client score/life/correctness claims; derive them from validated actions.
  const playerEvent = (kind) => (r, event, ack) => {
    const p = ctx.role === 'student' && r.lesson ? r.players.get(ctx.actor_id) : null;
    if (!p || p.socketId !== socket.id) return ack({ error: '학생 인증이 필요합니다.' });
    if (r.lesson.status !== 'RUNNING') return ack({ error: '진행 중인 수업이 아닙니다.' });
    const { map } = r.lesson;
    if (kind === 'finish' && p.eliminated) return ack({ ok: true, progress: Rules.progressFor(map, p, r.lesson.status === 'FINISHED') });
    const gate = p.qIndex;
    const error = Rules.applyEvent(map, r.lesson.course, p, kind, event);
    if (error) return ack({ error, progress: Rules.progressFor(map, p, r.lesson.status === 'FINISHED') });
    pushHost(r);
    return ack({ ok: true, progress: Rules.progressFor(map, p, r.lesson.status === 'FINISHED'), reveal: kind === 'gate' ? Rules.revealFor(map, gate) : undefined });
  };
  onObject('player:passed_gate', playerEvent('gate'));
  onObject('player:interaction', playerEvent('interaction'));
  onObject('player:finished', playerEvent('finish'));

  socket.on('disconnect', () => {
    room.sockets.delete(socket);
    const entry = rooms.get(ctx.class_id);
    if (!entry || entry.room !== room) return;
    const p = socket.data.studentId && room.players.get(socket.data.studentId);
    if (p && p.socketId === socket.id) { p.connected = false; p.socketId = null; pushRoster(room); }
  });
});

if (!clientScript) { console.error('socket.io is not installed'); process.exit(1); }
server.listen(PORT, '0.0.0.0', () => console.log(`tg-edu-runner-3d listening on ${PORT}`));
