// donut (server game), without a browser: the packaged game is unpacked into a temp folder and run
// as its own process (so kit/ is there), then called with hand-made gateway context headers.
// Covers: identity (403 without a caller), roles, a student can only change their own record, two
// classes never mix, a new run_id empties the run but keeps the class's quiz, and the saved state
// goes into a fresh process unchanged. The browser test covers the screens.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { buildServerPackage } from '../../tools/lib/server-build.js';
import { readZip } from '../../tools/lib/zip.js';
import { ROOT, http, openStream, sleep, waitUntil } from './helpers.js';

const GAME = join(ROOT, 'server-games', 'tg-donut');
const JSON_HEADERS = { 'Content-Type': 'application/json' };
let unpacked;
const running = [];

const QUIZ = {
  title: '과학 퀴즈',
  timeLimit: 120,
  quizData: {
    questions: [
      { prompt: '재생 에너지를 삼키세요', targetCorrectCount: 1, items: [{ text: '태양광', isCorrect: true }, { text: '석탄', isCorrect: false }] },
      { prompt: '곤충을 삼키세요', targetCorrectCount: 1, items: [{ text: '개미', isCorrect: true }, { text: '고래', isCorrect: false }] },
    ],
  },
};

before(() => {
  const built = buildServerPackage(GAME);
  assert.equal(built.ok, true, (built.errors || []).join('\n'));
  unpacked = mkdtempSync(join(tmpdir(), 'tg-donut-'));
  for (const entry of readZip(built.zip)) {
    const file = join(unpacked, entry.path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, entry.data);
  }
});
after(async () => {
  await Promise.all(running.map((p) => new Promise((resolve) => {
    if (p.child.exitCode !== null || p.child.signalCode) return resolve();
    p.child.once('exit', resolve);
    p.child.kill();
  })));
  rmSync(unpacked, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

async function freePort() {
  return new Promise((resolve) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
  });
}

/** Start the game as a process. Returns {base, child, stop()}. */
async function start() {
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: unpacked, stdio: 'ignore', env: { PORT: String(port), NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1', SystemRoot: process.env.SystemRoot || '' },
  });
  const proc = { base: `http://127.0.0.1:${port}`, child, stop: () => child.kill() };
  running.push(proc);
  await waitUntil(async () => (await http(`${proc.base}/api/health`)).status === 200, { message: 'game server up' });
  return proc;
}

const who = (role, n, klass = 'c1', run = 'r1') => ({
  actor_id: `${role}-${klass}-${n}`, role, game_id: 'tg-donut', class_id: klass, room_code: 'room', run_id: run, version: '1.0.0',
  display_name: role === 'teacher' ? '김은지 선생님' : `학생${n}`,
});
const header = (ctx) => ({ 'x-thinkgrow-context': Buffer.from(JSON.stringify(ctx)).toString('base64url') });
const call = (proc, ctx, method, path, body) => http(`${proc.base}${path}`, { method, headers: { ...header(ctx), ...(body !== undefined ? JSON_HEADERS : {}) }, body });
const restore = (proc, klass, stateValue = null) => http(`${proc.base}/__thinkgrow/state?class_id=${klass}`, { method: 'PUT', headers: JSON_HEADERS, body: { state: stateValue } });
const snapshotOf = async (proc, ctx) => {
  const stream = await openStream(`${proc.base}/api/stream`, header(ctx));
  const first = await stream.next();
  stream.close();
  assert.equal(first.event, 'room_updated');
  return JSON.parse(first.data);
};
// An answer as the student screen sends it ("in question <stage> I swallowed thing <item>"): the game in play
// (read from the teacher's view, so no student stream is opened) and the next sequence number of that student.
const seqs = new Map();
const answer = async (proc, ctx, stage, item, extra = {}) => {
  const teacher = { ...ctx, actor_id: `teacher-${ctx.class_id}-1`, role: 'teacher' };
  const { game_id } = await snapshotOf(proc, teacher);
  const seq = (seqs.get(ctx.actor_id + game_id) || 0) + 1;
  seqs.set(ctx.actor_id + game_id, seq);
  return call(proc, ctx, 'POST', '/api/student/answer', { game_id, seq, stage, item, ...extra });
};

test('donut: health needs no caller; every other path needs a valid context header', async () => {
  const proc = await start();
  assert.equal((await http(`${proc.base}/api/health`)).status, 200);
  assert.equal((await http(`${proc.base}/`)).status, 403);
  assert.equal((await http(`${proc.base}/api/stream`)).status, 403);
  assert.equal((await http(`${proc.base}/api/room/open`, { method: 'POST', headers: JSON_HEADERS, body: QUIZ })).status, 403);
  assert.equal((await http(`${proc.base}/`, { headers: { 'x-thinkgrow-context': 'not-a-context' } })).status, 403);
  assert.equal((await http(`${proc.base}/`, { headers: { 'x-thinkgrow-context': Buffer.from(JSON.stringify({ role: 'teacher' })).toString('base64url') } })).status, 403);
  proc.stop();
});

test('donut: a class is not usable until its saved state is back (503), then it works', async () => {
  const proc = await start();
  assert.equal((await call(proc, who('teacher', 1), 'GET', '/')).status, 503);
  assert.equal((await restore(proc, 'c1')).status, 204);
  assert.equal((await call(proc, who('teacher', 1), 'GET', '/')).status, 200);
  assert.equal((await call(proc, who('teacher', 1, 'c2'), 'GET', '/')).status, 503, 'another class has its own restore');
  proc.stop();
});

test('donut: the screen follows the role, and a student cannot load or use the teacher side', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = await call(proc, who('teacher', 1), 'GET', '/');
  const s = await call(proc, who('student', 1), 'GET', '/');
  assert.match(t.text, /교사용 관제 센터/);
  assert.match(s.text, /학생용 플레이어/);
  for (const spelling of ['/teacher.html', '/teacher%2ehtml', '/%74eacher.html', '/teacher.html/', '/TEACHER.html', '/./teacher.html']) {
    assert.equal((await call(proc, who('student', 1), 'GET', spelling)).status, 403, `a student asked for ${spelling}`);
  }
  assert.equal((await call(proc, who('teacher', 1), 'GET', '/teacher.html/')).status, 200, 'the teacher still gets it');
  assert.equal((await call(proc, who('student', 1), 'POST', '/api/room/open', QUIZ)).status, 403);
  assert.equal((await call(proc, who('student', 1), 'POST', '/api/room/control', { action: 'start' })).status, 403);
  assert.equal((await call(proc, who('teacher', 1), 'POST', '/api/student/answer', { stage: 1, item: 0 })).status, 403, 'the teacher has no student record');
  for (const page of [t.text, s.text]) {
    assert.ok(!/localStorage|sessionStorage|BroadcastChannel|\balert\(|\bconfirm\(|\bprompt\(|https?:\/\/|\/api\/status|qrcode/i.test(page), 'no storage, dialogs, external addresses or status polling in the page');
  }
  proc.stop();
});

test('donut: quiz validation and the order of the teacher controls', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'start' })).status, 409, 'no quiz yet');
  assert.equal((await call(proc, t, 'POST', '/api/room/open', { title: 'x', quizData: { questions: [] } })).status, 400);
  assert.equal((await call(proc, t, 'POST', '/api/room/open', { title: 'x', quizData: { questions: [{ prompt: 'p', items: [] }] } })).status, 400);
  assert.equal((await call(proc, t, 'POST', '/api/room/open', { quizData: 'nope' })).status, 400);
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'fly' })).status, 400);
  assert.equal((await call(proc, t, 'POST', '/api/room/open', QUIZ)).status, 200);
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'pause' })).status, 409, 'not playing yet');
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'start' })).status, 200);
  assert.equal((await call(proc, t, 'POST', '/api/room/open', QUIZ)).status, 409, 'cannot reopen setup in the middle of a game');
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'pause' })).status, 200);
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'resume' })).status, 200);
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'end' })).status, 200);
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'end' })).status, 200, 'ending twice is harmless (timer and button)');
  assert.equal((await call(proc, t, 'POST', '/api/room/control', { action: 'reset' })).status, 200);
  assert.equal((await snapshotOf(proc, t)).state, 'setup');
  // out-of-range values are cut, not trusted
  const wild = { title: 'y'.repeat(500), timeLimit: 999999, quizData: { questions: [{ prompt: 'p', targetCorrectCount: 99, items: [{ text: 'a', isCorrect: 'yes' }, { text: 'b', isCorrect: true }, { text: 'c', isCorrect: true }] }] } };
  assert.equal((await call(proc, t, 'POST', '/api/room/open', wild)).status, 200);
  const snap = await snapshotOf(proc, t);
  assert.equal(snap.config.title.length, 100);
  assert.equal(snap.config.timeLimit, 3600);
  assert.equal(snap.config.quizData.questions[0].items[0].isCorrect, false, 'only a real true counts as correct');
  assert.equal(snap.config.quizData.questions[0].targetCorrectCount, 2, 'the goal is at most the number of correct answers');
  // a question without any correct answer could never be finished
  const none = { title: 'n', quizData: { questions: [{ prompt: 'p', items: [{ text: 'a', isCorrect: false }, { text: 'b', isCorrect: 'true' }] }] } };
  assert.equal((await call(proc, t, 'POST', '/api/room/open', none)).status, 400);
  proc.stop();
});

test('donut: students only ever change their own record; names and ids come from the context', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const a = who('student', 1);
  const b = who('student', 2);
  await call(proc, t, 'POST', '/api/room/open', QUIZ);
  // both students join by opening the stream; the quiz is not sent before the game starts
  const sa = await openStream(`${proc.base}/api/stream`, header(a));
  const sb = await openStream(`${proc.base}/api/stream`, header(b));
  const first = JSON.parse((await sa.next()).data);
  assert.equal(first.state, 'lobby');
  assert.equal(first.quizData, undefined, 'a student gets no answers before the game');
  assert.equal(first.students, undefined, 'a student never sees the others');
  assert.equal((await sb.next()).event, 'room_updated');
  await call(proc, t, 'POST', '/api/room/control', { action: 'start' });
  const started = JSON.parse((await sa.next()).data);
  assert.equal(started.state, 'playing');
  assert.equal(started.quizData.questions.length, 2);

  // the student never gets to see which things are correct
  assert.ok(started.quizData.questions.every((q) => q.items.every((it) => !('isCorrect' in it))), 'no answers on the student side');

  // the server judges: what the body says about size, counts, names or ids is ignored
  const forged = { radius: 999, correctCount: 50, studentId: b.actor_id, id: b.actor_id, name: '다른 사람', pin: '123456' };
  const right = (await answer(proc, a, 1, 0, forged)).json();
  assert.equal(right.correct, true);
  assert.deepEqual({ stage: right.me.stage, correctCount: right.me.correctCount, radius: right.me.radius }, { stage: 2, correctCount: 1, radius: 65 }, 'question 1 done (goal 1)');
  const view = await snapshotOf(proc, t);
  const byId = Object.fromEntries(view.students.map((s) => [s.id, s]));
  assert.equal(byId[a.actor_id].radius, 65);
  assert.equal(byId[a.actor_id].correctCount, 1);
  assert.equal(byId[a.actor_id].name, '학생1', 'the name is the context name');
  assert.equal(byId[b.actor_id].radius, 40, 'the other student is untouched');
  assert.equal(byId[b.actor_id].correctCount, 0);
  assert.equal(byId[b.actor_id].name, '학생2');
  assert.equal(Object.keys(byId).length, 2, 'no record was made for a forged id');
  assert.equal(byId[a.actor_id].connected, true);
  // a wrong answer: counted, the hole shrinks but never below its size when the question began
  const wrong = (await answer(proc, a, 2, 1)).json();
  assert.equal(wrong.correct, false);
  assert.deepEqual({ wrongCount: wrong.me.wrongCount, radius: wrong.me.radius }, { wrongCount: 1, radius: 65 });
  // only the question the student is on, and a thing in it
  assert.equal((await answer(proc, a, 1, 0)).status, 409, 'question 1 is done');
  assert.equal((await answer(proc, a, 2, 7)).status, 400);
  assert.equal((await answer(proc, a, 2, 'x')).status, 400);
  // the teacher's table: per question, who got there, who finished it, and the wrong answers swallowed
  const stats = (await snapshotOf(proc, t)).stats.questions;
  assert.deepEqual(stats.map((q) => [q.reached, q.done]), [[2, 1], [1, 0]]);
  assert.deepEqual(stats[1].wrong, [{ text: '고래', count: 1 }]);
  // the last correct answer finishes the quiz, on the server's clock
  const last = (await answer(proc, a, 2, 0)).json();
  assert.equal(last.me.finished, true);
  assert.equal((await answer(proc, a, 2, 0)).status, 409, 'nothing more to answer');
  const done = (await snapshotOf(proc, t)).students.find((s) => s.id === a.actor_id);
  assert.equal(done.finished, true);
  assert.ok(done.finishSec >= 0 && done.finishSec < 60, 'the finishing time is the server\'s');
  // the reloaded screen gets its own record back to resume from
  const resumed = (await snapshotOf(proc, a)).me;
  assert.deepEqual({ stage: resumed.stage, correctCount: resumed.correctCount, wrongCount: resumed.wrongCount, finished: resumed.finished, radius: resumed.radius }, { stage: 2, correctCount: 2, wrongCount: 1, finished: true, radius: 90 });
  assert.ok(resumed.seq >= 3);
  sa.close(); sb.close();
  proc.stop();
});

test('donut: the teacher gets progress over the stream, and a leaving student shows as disconnected', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const a = who('student', 1);
  await call(proc, t, 'POST', '/api/room/open', QUIZ);
  const ts = await openStream(`${proc.base}/api/stream`, header(t));
  assert.equal(JSON.parse((await ts.next()).data).students.length, 0);
  const sa = await openStream(`${proc.base}/api/stream`, header(a));
  await sa.next();
  const joined = JSON.parse((await ts.next()).data);
  assert.equal(joined.students[0].connected, true);
  await call(proc, t, 'POST', '/api/room/control', { action: 'start' });
  assert.equal(JSON.parse((await ts.next()).data).state, 'playing');
  await answer(proc, a, 1, 0);
  const progress = await ts.next();
  assert.equal(progress.event, 'student_progress');
  assert.equal(JSON.parse(progress.data).student.radius, 65);
  sa.close();
  const left = JSON.parse((await ts.next()).data);
  assert.equal(left.students[0].connected, false);
  assert.equal(left.students[0].radius, 65, 'the record stays');
  ts.close();
  proc.stop();
});

test('donut: two classes never mix', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  await restore(proc, 'c2');
  await call(proc, who('teacher', 1), 'POST', '/api/room/open', QUIZ);
  await call(proc, who('student', 1), 'POST', '/api/student/answer', { stage: 1, item: 0, seq: 1, game_id: 'x' });
  const other = await snapshotOf(proc, who('teacher', 1, 'c2'));
  assert.equal(other.state, 'setup');
  assert.equal(other.config, null, 'c2 has no quiz of its own');
  assert.deepEqual(other.students, []);
  await call(proc, who('student', 1, 'c2'), 'GET', '/'); // c2 student arrives
  const mine = await snapshotOf(proc, who('teacher', 1));
  assert.equal(mine.config.title, '과학 퀴즈');
  assert.equal(mine.students.some((s) => s.id.includes('c2')), false);
  proc.stop();
});

test('donut: a new run_id empties the run but keeps the quiz of the class', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t1 = who('teacher', 1, 'c1', 'r1');
  const s1 = who('student', 1, 'c1', 'r1');
  await call(proc, t1, 'POST', '/api/room/open', QUIZ);
  const stream = await openStream(`${proc.base}/api/stream`, header(s1));
  await stream.next();
  await call(proc, t1, 'POST', '/api/room/control', { action: 'start' });
  await answer(proc, s1, 1, 0);
  assert.equal((await snapshotOf(proc, t1)).students.length, 1);

  const t2 = who('teacher', 1, 'c1', 'r2');
  const reopened = await snapshotOf(proc, t2);
  assert.equal(reopened.state, 'setup', 'the game is not running any more');
  assert.deepEqual(reopened.students, [], 'who joined and how they did is gone');
  assert.equal(reopened.run_id, 'r2');
  assert.equal(reopened.config.title, '과학 퀴즈', 'the quiz of the class stays');
  assert.equal(reopened.config.quizData.questions.length, 2);
  // the old run's stream was ended by the room being replaced
  await Promise.race([stream.ended, sleep(3000).then(() => { throw new Error('old stream not closed'); })]);
  // the saved copy follows the new run
  const saved = (await http(`${proc.base}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(saved.state.run_id, 'r2');
  assert.equal(saved.state.data.config.title, '과학 퀴즈');
  assert.deepEqual(saved.state.data.students, {});
  proc.stop();
});

test('donut: exported state goes into a fresh process and gives the same state; the quiz survives a restart and a new run', async () => {
  const a = await start();
  await restore(a, 'c1');
  const t = who('teacher', 1);
  const s = who('student', 1);
  await call(a, t, 'POST', '/api/room/open', QUIZ);
  const stream = await openStream(`${a.base}/api/stream`, header(s));
  await stream.next();
  await call(a, t, 'POST', '/api/room/control', { action: 'start' });
  await answer(a, s, 1, 0);
  await answer(a, s, 2, 1); // wrong
  await call(a, t, 'POST', '/api/room/control', { action: 'pause' });
  const exported = (await http(`${a.base}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(exported.loaded, true);
  const before = await snapshotOf(a, t);
  stream.close();
  a.stop();

  const b = await start();
  assert.equal((await restore(b, 'c1', exported.state)).status, 204);
  const after = await snapshotOf(b, t);
  const strip = (snap) => ({ ...snap, remaining: 0, students: snap.students.map((x) => ({ ...x, connected: false })) });
  assert.deepEqual(strip(after), strip(before));
  assert.equal(after.state, 'paused');
  assert.equal(after.remaining, before.remaining, 'the paused clock is kept');
  assert.equal(after.students[0].radius, 65);
  // again the same bytes out
  assert.equal((await http(`${b.base}/__thinkgrow/state?class_id=c1`)).json().state.run_id, 'r1');
  // a student reconnecting after the restart gets the playing quiz and their own numbers back
  const me = await snapshotOf(b, s);
  assert.equal(me.state, 'paused');
  assert.equal(me.quizData.questions.length, 2);
  assert.equal(me.me.radius, 65);
  assert.equal(me.game_id, before.game_id);
  // a new run after the restart: the run is empty, the quiz is still there
  const next = await snapshotOf(b, who('teacher', 1, 'c1', 'r9'));
  assert.equal(next.state, 'setup');
  assert.deepEqual(next.students, []);
  assert.equal(next.config.title, '과학 퀴즈');
  b.stop();
});

test('donut: the server ends a game when its time is up, also with no teacher screen open', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const s = who('student', 1);
  await call(proc, t, 'POST', '/api/room/open', { ...QUIZ, timeLimit: 10 });
  const stream = await openStream(`${proc.base}/api/stream`, header(s));
  await stream.next();
  await call(proc, t, 'POST', '/api/room/control', { action: 'start' });
  assert.equal(JSON.parse((await stream.next()).data).state, 'playing');
  // a pause stops the clock
  await call(proc, t, 'POST', '/api/room/control', { action: 'pause' });
  await stream.next();
  await sleep(1500);
  assert.equal((await snapshotOf(proc, t)).remaining, 10, 'paused: the clock does not run');
  await call(proc, t, 'POST', '/api/room/control', { action: 'resume' });
  await stream.next();
  const ended = JSON.parse((await stream.next(13000)).data); // nobody presses "end"
  assert.equal(ended.state, 'ended');
  assert.equal(ended.remaining, 0);
  // the student's last report may still arrive a moment after the end; a report of another game never counts
  assert.equal((await answer(proc, s, 1, 0)).json().correct, true);
  assert.equal((await call(proc, s, 'POST', '/api/student/answer', { game_id: 'r1:999', seq: 99, stage: 2, item: 0 })).json().ignored, 'other_game');
  stream.close();
  proc.stop();
});

test('donut: a game whose time ran out while the server was away is ended when its state comes back', async () => {
  const proc = await start();
  const config = { title: 'q', timeLimit: 60, quizData: QUIZ.quizData };
  const data = { config, state: 'playing', gameSeq: 1, startedAt: Date.now() - 120000, pausedAt: 0, pausedMs: 0, students: {} };
  assert.equal((await restore(proc, 'c1', { run_id: 'r1', data })).status, 204);
  const snap = await snapshotOf(proc, who('teacher', 1));
  assert.equal(snap.state, 'ended');
  assert.equal(snap.remaining, 0);
  proc.stop();
});

test('donut: a saved quiz with a question nobody could answer comes back without that question', async () => {
  const proc = await start();
  const quizData = { questions: [
    { prompt: 'ok', targetCorrectCount: 1, items: [{ text: 'a', isCorrect: true }] },
    { prompt: 'none', targetCorrectCount: 1, items: [{ text: 'b', isCorrect: false }] },
  ] };
  const data = { config: { title: 'old', timeLimit: 60, quizData }, state: 'lobby', gameSeq: 0, students: {} };
  assert.equal((await restore(proc, 'c1', { run_id: 'r1', data })).status, 204);
  const snap = await snapshotOf(proc, who('teacher', 1));
  assert.equal(snap.state, 'lobby', 'the room is not thrown back to setup');
  assert.deepEqual(snap.config.quizData.questions.map((q) => q.prompt), ['ok']);
  proc.stop();
});

test('donut: a saved record past the end of a shortened quiz is brought back inside it', async () => {
  const proc = await start();
  const quizData = { questions: [
    { prompt: 'ok', targetCorrectCount: 1, items: [{ text: 'a', isCorrect: true }, { text: 'b', isCorrect: false }] },
    { prompt: 'none', targetCorrectCount: 1, items: [{ text: 'c', isCorrect: false }] },
  ] };
  const s = who('student', 1);
  const students = { [s.actor_id]: { name: '학생1', stage: 2, taken: [0], wrongs: [[1, 0], [0, 1]], seq: 4 } };
  const data = { config: { title: 'old', timeLimit: 600, quizData }, state: 'playing', gameSeq: 1, startedAt: Date.now(), students };
  await restore(proc, 'c1', { run_id: 'r1', data });
  const me = (await snapshotOf(proc, s)).me;
  assert.equal(me.stage, 1);
  assert.deepEqual(me.taken, []);
  const reply = await call(proc, s, 'POST', '/api/student/answer', { game_id: 'r1:1', seq: 5, stage: 1, item: 0 });
  assert.equal(reply.status, 200, 'answers work again (no 500)');
  assert.equal(reply.json().me.finished, true);
  proc.stop();
});

test('donut: answers come in order, a resent answer counts once, and floods are refused', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const s = who('student', 1);
  await call(proc, t, 'POST', '/api/room/open', QUIZ);
  await call(proc, t, 'POST', '/api/room/control', { action: 'start' });
  const { game_id } = await snapshotOf(proc, t);
  const send = (seq, stage, item) => call(proc, s, 'POST', '/api/student/answer', { game_id, seq, stage, item });
  assert.equal((await send(5, 1, 1)).json().correct, false);
  // the reply was lost and the screen sends the same answer again: same result, counted once
  const again = (await send(5, 1, 1)).json();
  assert.equal(again.correct, false);
  assert.equal(again.repeat, true);
  assert.equal(again.me.wrongCount, 1);
  // the same number for a different answer (two screens of one student) is not taken for a repeat
  assert.equal((await send(5, 1, 0)).json().ignored, 'old_answer');
  // an older answer that arrives late is dropped
  assert.equal((await send(4, 1, 0)).json().ignored, 'old_answer');
  assert.equal((await snapshotOf(proc, t)).students[0].correctCount, 0);
  assert.equal((await call(proc, s, 'POST', '/api/student/answer', { game_id, stage: 1, item: 0 })).status, 400, 'an answer needs its number');
  // a script that floods the teacher screen is slowed down
  let refused = 0;
  for (let seq = 10; seq < 40; seq += 1) if ((await send(seq, 1, 1)).status === 429) refused += 1;
  assert.ok(refused > 0, 'too many answers are refused');
  proc.stop();
});

test('donut: the stream is the only repeated connection (a beat comment, no polling endpoint)', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  assert.equal((await call(proc, who('student', 1), 'GET', '/api/status')).status, 404);
  proc.stop();
});

// ---------------------------------------------------------------- package and the app's own inspection
test('donut: the package builds, is the same zip twice, and passes our inspection', async () => {
  const { inspectServerZip } = await import('../../tools/lib/server-rules.js');
  const one = buildServerPackage(GAME);
  const two = buildServerPackage(GAME);
  assert.equal(one.ok, true, (one.errors || []).join('\n'));
  assert.ok(one.zip.equals(two.zip), 'same input, same zip');
  const check = inspectServerZip(one.zip);
  assert.equal(check.valid, true, check.reasons.join('\n'));
  assert.equal(one.fileName, 'tg-donut-1.1.0.zip');
  assert.deepEqual(one.manifest.transports, ['http', 'sse']);
  assert.equal(one.manifest.storage.persists_data, true);
  assert.equal(one.manifest.permissions.identity, 'display_name');
  assert.ok(!('ui' in one.manifest) || Object.values(one.manifest.ui || {}).every((v) => v === false), 'no ui permission is requested');
  assert.ok(!one.files.some((f) => /qrcode/i.test(f)), 'the QR script is not shipped');
});

const appCandidates = [process.env.THINKGROW_APP_REPO, join(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = appCandidates.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')));
const PYTHON = process.env.PYTHON || 'python';
const appSkip = !APP ? 'app repo not found (set THINKGROW_APP_REPO)' : spawnSync(PYTHON, ['-I', '--version']).status !== 0 ? 'python not found' : false;

test('donut: the app\'s own inspect_server_package accepts the zip (only the GAME-V1 limits may differ)', { skip: appSkip }, async (t) => {
  const { writeZip } = await import('../../tools/lib/zip.js');
  const code = [
    'import sys, json',
    'sys.path.insert(0, sys.argv[1])',
    'from cloud.server_game_package import inspect_server_package',
    'try:',
    '    r = inspect_server_package(sys.stdin.buffer.read())',
    "    out = {k: r[k] for k in ('valid', 'reasons', 'manifest')}",
    'except Exception as exc:',
    "    out = {'valid': False, 'reasons': [str(exc)], 'manifest': None}",
    'print(json.dumps(out))',
  ].join('\n');
  const inspect = (zip) => {
    const run = spawnSync(PYTHON, ['-I', '-c', code, APP], { input: zip, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(run.status, 0, String(run.stderr));
    return JSON.parse(run.stdout.toString('utf8'));
  };
  const built = buildServerPackage(GAME);
  let result = inspect(built.zip);
  if (!result.valid) {
    t.diagnostic(`first answer of the app: ${result.reasons.join(' | ')}`);
    assert.ok(result.reasons.every((r) => /timeout_seconds|max_concurrency/.test(r)), `unexpected reasons: ${result.reasons.join('\n')}`);
    const entries = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
    const manifestEntry = entries.find((e) => e.path === 'manifest.json');
    const manifest = JSON.parse(manifestEntry.data.toString('utf8'));
    manifest.resources.timeout_seconds = 300;
    manifest.resources.max_concurrency = Math.min(manifest.resources.max_concurrency, 100);
    manifestEntry.data = Buffer.from(JSON.stringify(manifest));
    result = inspect(writeZip(entries));
    assert.equal(result.valid, true, `the app still refuses: ${result.reasons.join('\n')}`);
  }
  assert.equal(result.manifest.runtime.entrypoint, 'node server.js');
  assert.deepEqual(result.manifest.transports, ['http', 'sse']);
});
