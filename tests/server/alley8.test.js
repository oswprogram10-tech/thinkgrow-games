// tg-alley8 (8번 골목) as a server game, without a browser: the packaged game is unpacked into a temp
// folder and run as its own process (like the gateway does), then driven with hand-made context
// headers and WebSocket clients: identity, roles, classes, runs, quizzes, progress, state keeping.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { buildServerPackage } from '../../tools/lib/server-build.js';
import { readZip, writeZip } from '../../tools/lib/zip.js';
import { ROOT, http, sleep, waitUntil } from './helpers.js';

const GAME = join(ROOT, 'server-games', 'tg-alley8');
const built = buildServerPackage(GAME);
const entries = built.ok ? readZip(built.zip) : [];

const cleanups = [];
after(async () => { for (const fn of cleanups.reverse()) await fn(); });

function unpack() {
  const dir = mkdtempSync(join(tmpdir(), 'tg-alley8-'));
  for (const e of entries) {
    const file = join(dir, e.path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, e.data);
  }
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

async function freePort() {
  const { createServer } = await import('node:net');
  return new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
}

/** Start `node server.js` in the unpacked package. */
async function startGame(dir) {
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT: String(port), NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1' }, stdio: 'ignore' });
  const game = { port, child, url: `http://127.0.0.1:${port}`, ws: `ws://127.0.0.1:${port}`, sockets: new Set() };
  game.stop = async () => {
    for (const w of game.sockets) w.close();
    if (child.exitCode === null && child.signalCode === null) { child.kill(); await new Promise((r) => child.once('exit', r)); }
  };
  cleanups.push(() => game.stop());
  await waitUntil(async () => (await http(`${game.url}/api/health`)).status === 200, { message: 'game health' });
  return game;
}

const ctxHeader = (role, actor, klass = 'c1', run = 'run-1', name = actor) => ({
  'x-thinkgrow-context': Buffer.from(JSON.stringify({
    actor_id: actor, role, game_id: 'tg-alley8', class_id: klass, room_code: 'R1', run_id: run, version: '1.0.0', display_name: name,
  })).toString('base64url'),
});
const ask = (game, path, headers = {}, options = {}) => http(`${game.url}${path}`, { ...options, headers: { ...headers, ...(options.headers || {}) } });
const restore = (game, klass, state = null) => http(`${game.url}/__thinkgrow/state?class_id=${klass}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: { state } });

/** A minimal WebSocket client (Origin: null like a sandboxed page) that collects every text message. */
function openWs(url, headers) {
  return new Promise((resolve) => {
    const u = new URL(url);
    const req = httpRequest({
      host: u.hostname, port: u.port, path: u.pathname + u.search, agent: false,
      headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64'), Origin: 'null', ...headers },
    });
    req.on('response', (res) => { res.resume(); resolve({ refused: res.statusCode }); });
    req.on('error', (err) => resolve({ refused: err.code || 'error' }));
    req.on('upgrade', (res, socket, head) => {
      let buffer = Buffer.from(head);
      const w = { refused: null, seen: [], closeCode: null };
      const parse = () => {
        for (;;) {
          if (buffer.length < 2) return;
          let len = buffer[1] & 0x7f;
          let off = 2;
          if (len === 126) { if (buffer.length < 4) return; len = buffer.readUInt16BE(2); off = 4; }
          else if (len === 127) { if (buffer.length < 10) return; len = buffer.readUInt32BE(6); off = 10; }
          if (buffer.length < off + len) return;
          const opcode = buffer[0] & 0xf;
          const payload = buffer.subarray(off, off + len);
          buffer = buffer.subarray(off + len);
          if (opcode === 1) w.seen.push(JSON.parse(payload.toString('utf8')));
          if (opcode === 8) w.closeCode = payload.length >= 2 ? payload.readUInt16BE(0) : 1005;
        }
      };
      socket.on('data', (chunk) => { buffer = Buffer.concat([buffer, chunk]); parse(); });
      socket.on('error', () => {});
      parse();
      w.send = (text) => {
        const body = Buffer.from(text);
        const key = randomBytes(4);
        const header = body.length < 126 ? Buffer.from([0x81, 0x80 | body.length]) : Buffer.from([0x81, 0x80 | 126, body.length >> 8, body.length & 255]);
        const masked = Buffer.from(body);
        for (let i = 0; i < masked.length; i += 1) masked[i] ^= key[i & 3];
        socket.write(Buffer.concat([header, key, masked]));
      };
      w.close = () => socket.destroy();
      resolve(w);
    });
    req.end();
  });
}

async function connect(game, route, headers) {
  const w = await openWs(`${game.ws}${route}`, headers);
  if (w.refused) return w;
  game.sockets.add(w);
  const seen = w.seen;
  let at = 0;
  w.until = async (type, { timeout = 5000, from = at } = {}) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const i = seen.findIndex((m, idx) => idx >= from && m.type === type);
      if (i >= 0) { at = i + 1; return seen[i]; }
      await sleep(15);
    }
    throw new Error(`no ${type} message; saw ${JSON.stringify(seen.slice(from).map((m) => m.type))}`);
  };
  w.quiet = async (type, ms = 300) => { const from = seen.length; await sleep(ms); return !seen.slice(from).some((m) => m.type === type); };
  w.mark = () => { at = seen.length; };
  return w;
}

const teacherOf = (game, klass = 'c1', run = 'run-1') => connect(game, '/ws/teacher', ctxHeader('teacher', 'teacher-1', klass, run, '김은지 선생님'));
const studentOf = (game, n, klass = 'c1', run = 'run-1', name = `학생${n}`) => connect(game, '/ws/student', ctxHeader('student', `student-${klass}-${n}`, klass, run, name));
const enterRoom = async (w) => { w.send(JSON.stringify({ type: 'student_join' })); return w.until('join_ok'); };
// The server judges: a student says which passage it walked into ('choose'), the server answers 'judged'.
const MIN_CHOICE_MS = 400; // as in server.js
const choose = async (w, stage, choice) => {
  await sleep(MIN_CHOICE_MS + 30);
  w.send(JSON.stringify({ type: 'choose', stage, choice }));
  return w.until('judged');
};
/** The questions the server gave this student last (join_ok, questions, a verdict or a sync). */
const latestQuestions = (w) => { for (let i = w.seen.length - 1; i >= 0; i -= 1) if (Array.isArray(w.seen[i].questions)) return w.seen[i].questions; return null; };
/** The right passage at a stage, from the class's quizzes (the student never gets the answers). */
const answerAt = (w, quizzes, stage) => (stage === 0 ? 'O' : quizzes.find((q) => q.question === latestQuestions(w)[stage - 1].question).answer);
const flip = (a) => (a === 'O' ? 'X' : 'O');
/** Right answers from `from` up to `to` (the student is then at `to`). */
const pass = async (w, quizzes, from, to) => {
  for (let stage = from; stage < to; stage += 1) assert.equal((await choose(w, stage, answerAt(w, quizzes, stage))).correct, true, `stage ${stage}`);
};
/** From `from` to the end, and out. */
const escape = async (w, quizzes, from) => {
  await pass(w, quizzes, from, 8);
  assert.deepEqual((await choose(w, 8, answerAt(w, quizzes, 8))).next, { stage: 8, status: 'finished' });
};
/** A wrong answer at `stage`, then "다시 하기". Returns the verdict. */
const miss = async (w, quizzes, stage) => {
  const v = await choose(w, stage, flip(answerAt(w, quizzes, stage)));
  assert.equal(v.correct, false);
  w.send(JSON.stringify({ type: 'retry' }));
  return v;
};
const setSettings = async (t, settings) => { t.send(JSON.stringify({ type: 'update_settings', settings })); return t.until('settings_saved'); };
/** The teacher's next student_update for this stage (and status). */
const updateAt = async (t, stage, status) => {
  for (;;) { const m = await t.until('student_update'); if (m.stage === stage && (!status || m.status === status)) return m; }
};
const snapshot = async (t) => { t.mark(); t.send(JSON.stringify({ type: 'teacher_init' })); return { info: await t.until('server_info'), list: (await t.until('student_list')).students }; };

// ------------------------------------------------------------------ package
test('alley8: the package is built, identical when built twice, and carries the vendor license and no CDN', () => {
  assert.equal(built.ok, true, (built.errors || []).join('\n'));
  assert.equal(buildServerPackage(GAME).zip.equals(built.zip), true, 'same input, same zip');
  const paths = entries.map((e) => e.path);
  for (const p of ['manifest.json', 'server.js', 'package.json', 'package-lock.json', 'data/default_quizzes.json', 'public/vendor/three/three.min.js', 'public/vendor/three/LICENSE', 'public/student/index.html', 'public/teacher/index.html']) {
    assert.ok(paths.includes(p), `${p} is in the zip`);
  }
  const manifest = JSON.parse(entries.find((e) => e.path === 'manifest.json').data.toString('utf8'));
  assert.equal(manifest.id, 'tg-alley8');
  assert.deepEqual(manifest.transports, ['http', 'websocket']);
  assert.equal(manifest.ui.pointer_lock, true);
  assert.equal(manifest.ui.fullscreen, false);
  const text = entries.filter((e) => /\.(html|js|css)$/.test(e.path) && !/three\.min\.js$/.test(e.path) && e.path.startsWith('public/')).map((e) => `${e.path}\n${e.data.toString('utf8')}`).join('\n');
  assert.doesNotMatch(text, /https?:\/\/(?!www\.w3\.org)/, 'no external address in the pages');
  assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB|document\.cookie|\balert\(|\bconfirm\(|\bprompt\(|document\.write|qrcode|\/api\/status|:8080|location\.host/i);
  assert.match(entries.find((e) => e.path === 'public/vendor/three/three.min.js').data.subarray(0, 200).toString('utf8'), /MIT/);
});

const CANDIDATES = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = CANDIDATES.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')));
const PYTHON = process.env.PYTHON || 'python';
const appSkip = !APP ? 'app repo not found (set THINKGROW_APP_REPO)' : spawnSync(PYTHON, ['-I', '--version']).status !== 0 ? 'python not found' : false;
const INSPECT = `
import sys, json
sys.path.insert(0, sys.argv[1])
from cloud.server_game_package import inspect_server_package
try:
    r = inspect_server_package(sys.stdin.buffer.read())
    out = {k: r[k] for k in ('valid', 'reasons')}
except Exception as exc:
    out = {'valid': False, 'reasons': [str(exc)]}
print(json.dumps(out))
`;
test('alley8: the app\'s own package inspection accepts the zip (only the GAME-V1 limits may differ)', { skip: appSkip }, () => {
  const inspect = (zip) => JSON.parse(spawnSync(PYTHON, ['-I', '-c', INSPECT, APP], { input: zip, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }).stdout.toString('utf8'));
  const first = inspect(built.zip);
  if (first.valid) return;
  assert.ok(first.reasons.every((r) => /timeout_seconds|max_concurrency/.test(r)), first.reasons.join('\n'));
  const list = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
  const m = list.find((e) => e.path === 'manifest.json');
  const manifest = JSON.parse(m.data.toString('utf8'));
  manifest.resources.timeout_seconds = 300;
  manifest.resources.max_concurrency = Math.min(manifest.resources.max_concurrency, 100);
  m.data = Buffer.from(JSON.stringify(manifest));
  const second = inspect(writeZip(list));
  assert.equal(second.valid, true, second.reasons.join('\n'));
});

// ------------------------------------------------------------------ identity and roles
let game;
test('alley8: health needs no header; everything else without a context is 403, WebSocket too', async () => {
  game = await startGame(unpack());
  assert.equal((await ask(game, '/api/health')).status, 200);
  assert.equal((await ask(game, '/')).status, 403);
  assert.equal((await ask(game, '/vendor/three/three.min.js')).status, 403);
  assert.equal((await ask(game, '/ws/student')).status, 403);
  assert.equal((await ask(game, '/', { 'x-thinkgrow-context': 'not-json' })).status, 403);
  assert.equal((await connect(game, '/ws/student', {})).refused, 403);
  assert.equal((await connect(game, '/ws/teacher', {})).refused, 403);
  // a caller with a context is held until the saved state is restored (503), then served
  assert.equal((await ask(game, '/', ctxHeader('student', 's1'))).status, 503);
  assert.equal((await connect(game, '/ws/student', ctxHeader('student', 's1'))).refused, 503);
  for (const klass of ['c1', 'c2']) assert.equal((await restore(game, klass)).status, 204);
});

test('alley8: pages come from the caller\'s role; a student cannot read the teacher page or use the teacher route', async () => {
  const student = ctxHeader('student', 's1');
  const teacher = ctxHeader('teacher', 't1');
  const sp = await ask(game, '/', student);
  assert.equal(sp.status, 200);
  assert.match(sp.text, /canvas-container/);
  assert.doesNotMatch(sp.text, /stage-rail/);
  const tp = await ask(game, '/', teacher);
  assert.match(tp.text, /stage-rail/);
  assert.equal((await ask(game, '/js/game.js', student)).status, 200);
  assert.equal((await ask(game, '/js/teacher.js', teacher)).status, 200);
  assert.equal((await ask(game, '/js/teacher.js', student)).status, 404, 'the student cannot read teacher files');
  assert.equal((await ask(game, '/teacher/js/teacher.js', student)).status, 404);
  assert.equal((await ask(game, '/js/game.js', teacher)).status, 404);
  for (const h of [student, teacher]) {
    assert.equal((await ask(game, '/vendor/three/three.min.js', h)).status, 200);
    assert.equal((await ask(game, '/tg-client.js', h)).status, 200);
    assert.equal((await ask(game, '/../server.js', h)).status === 200, false);
    assert.equal((await ask(game, '/data/default_quizzes.json', h)).status, 404, 'data/ is not public');
  }
  assert.equal((await ask(game, '/api/status', student)).status, 404, 'no status endpoint to poll');
  assert.equal((await connect(game, '/ws/teacher', student)).refused, 403, 'a student cannot open the teacher WebSocket');
  assert.equal((await connect(game, '/ws/student', teacher)).refused, 403, 'a teacher is not a player');
  assert.equal((await connect(game, '/ws/other', student)).refused, 404);
});

test('alley8: a student cannot use teacher messages (no quiz change, no end of session)', async () => {
  const t = await teacherOf(game, 'c2');
  const s = await studentOf(game, 1, 'c2');
  await enterRoom(s);
  const before = (await snapshot(t)).info.quizData;
  s.send(JSON.stringify({ type: 'update_quiz', quizData: [{ subject: 'x', question: 'hack', answer: 'O', explanation: 'y' }] }));
  assert.equal((await s.until('error')).reason, 'teacher_only');
  s.send(JSON.stringify({ type: 'end_session' }));
  assert.equal((await s.until('error')).reason, 'teacher_only');
  s.send(JSON.stringify({ type: 'teacher_init' }));
  assert.equal(await s.quiet('server_info'), true, 'a student gets no teacher snapshot');
  const after = (await snapshot(t)).info;
  assert.deepEqual(after.quizData, before);
  assert.equal(after.sessionEnded, false);
  assert.equal(await s.quiet('session_ended'), true);
  t.close(); s.close();
});

// ------------------------------------------------------------------ a run, the teacher's view, classes
test('alley8: joining, judging by the server, results; classes never mix; what is not a step of the game is refused', async () => {
  const t = await teacherOf(game, 'c1');
  const { info, list } = await snapshot(t);
  assert.equal(info.quizData.length, 8);
  assert.equal(info.sessionEnded, false);
  assert.deepEqual(list, []);
  assert.equal('roomCode' in info, false, 'no room code any more');
  await setSettings(t, { shuffle: false, onWrong: 'restart' }); // the stats below are by question number
  const quizzes = info.quizData;

  const a = await studentOf(game, 1, 'c1', 'run-1', '김하늘');
  const b = await studentOf(game, 2, 'c1', 'run-1', '이서준');
  const other = await studentOf(game, 1, 'c2', 'run-1', '다른반');
  const joined = await enterRoom(a);
  assert.deepEqual(joined.progress, { stage: 0, status: 'playing', attempts: 0 });
  assert.equal(joined.run_id, 'run-1');
  assert.equal('quizData' in joined, false, 'the students never get the quiz list with the answers');
  assert.equal(joined.questions.length, 8);
  assert.ok(joined.questions.every((q) => Object.keys(q).sort().join() === 'question,subject'), 'questions without answers');
  const tj = await t.until('student_joined');
  assert.equal(tj.name, '김하늘');
  assert.equal(tj.id, 'student-c1-1', 'people are told apart by actor_id, not by name');
  await enterRoom(b);
  await enterRoom(other);
  await t.until('student_joined', { timeout: 2000 });

  await pass(a, quizzes, 0, 3);
  await updateAt(t, 3);
  t.mark();
  a.mark();
  // too fast: right after an alley began, a choice is not judged
  a.send(JSON.stringify({ type: 'choose', stage: 3, choice: 'X' }));
  assert.deepEqual((await a.until('progress_sync')).progress, { stage: 3, status: 'playing', attempts: 0 });
  // not a step of the game: refused, the screen is told where the server has the student
  for (const forged of [
    { type: 'choose', stage: 5, choice: 'O' },     // another alley
    { type: 'choose', stage: 3, choice: 'maybe' }, // not a passage
    { type: 'choose', stage: '3', choice: 'O' },   // not a number
    { type: 'retry' },                             // nothing to retry
    { type: 'replay' },                            // not escaped
  ]) {
    await sleep(MIN_CHOICE_MS + 30);
    a.send(JSON.stringify(forged));
    const sync = await a.until('progress_sync');
    assert.deepEqual(sync.progress, { stage: 3, status: 'playing', attempts: 0 }, JSON.stringify(forged));
    assert.equal(sync.questions.length, 8);
  }
  a.send(JSON.stringify({ type: 'progress_update', stage: 8, status: 'finished' })); // the old report: ignored
  assert.equal(await t.quiet('student_update'), true, 'the teacher sees nothing of it');
  // a wrong answer: the server counts it and says what was right; back to stage 1 with new questions
  const v = await miss(a, quizzes, 3);
  assert.deepEqual([v.answer, v.next], [quizzes[2].answer, { stage: 1, status: 'wrong' }]);
  assert.equal(v.explanation, quizzes[2].explanation);
  assert.equal(v.questions.length, 8, 'new questions for the new go from stage 1');
  assert.equal((await updateAt(t, 1, 'wrong')).attempts, 1);
  assert.equal((await updateAt(t, 1, 'playing')).attempts, 1, '"다시 하기" goes on at stage 1');

  const view = await snapshot(t);
  assert.deepEqual(view.list.map((s) => s.name).sort(), ['김하늘', '이서준'], 'class c2 is not in c1');
  const tc2 = await teacherOf(game, 'c2');
  assert.deepEqual((await snapshot(tc2)).list.map((s) => s.name), ['다른반']);
  tc2.close();

  // the whole class finished: the teacher is told with the stats
  t.mark();
  await escape(a, quizzes, 1);
  assert.equal(await t.quiet('all_finished', 300), true, 'one student is not everybody');
  await escape(b, quizzes, 0);
  const done = await t.until('all_finished');
  assert.equal(done.stats.totalStudents, 2);
  assert.deepEqual(done.stats.ranking.map((r) => [r.name, r.status]), [['김하늘', 'finished'], ['이서준', 'finished']], 'escaped in order');
  assert.deepEqual(done.stats.wrongByQuestion, { 3: { students: 1, times: 1 } });
  for (const r of done.stats.ranking) {
    assert.ok(Number.isInteger(r.elapsedSec) && r.elapsedSec >= 0, 'time from stage 1 to the escape');
    assert.ok(r.startedAt && r.finishedAt >= r.startedAt);
    assert.equal('wrongQuestions' in r, false, 'the list of wrong answers stays on the server');
  }
  t.close(); a.close(); b.close(); other.close();
});

test('alley8: a student connection that sends too much is not answered (10 a second, 30 at once)', async () => {
  const s = await studentOf(game, 9, 'c2', 'run-1', '바다');
  await enterRoom(s);
  s.mark();
  const from = s.seen.length;
  for (let i = 0; i < 80; i += 1) s.send(JSON.stringify({ type: 'retry' })); // each would get a progress_sync
  await sleep(600);
  const answered = s.seen.slice(from).filter((m) => m.type === 'progress_sync').length;
  assert.ok(answered >= 25 && answered <= 40, `answered ${answered} of 80`);
  s.close();
});

test('alley8: a student who reconnects keeps the progress; the same account on a second screen replaces the first', async () => {
  const t = await teacherOf(game, 'c1');
  const first = await studentOf(game, 2, 'c1', 'run-1', '이서준');
  const back = await enterRoom(first);
  assert.equal(back.progress.stage, 8, 'progress is sent again on reconnect');
  assert.equal(back.progress.status, 'finished');
  first.close();
  await t.until('student_left');
  const list = (await snapshot(t)).list;
  assert.equal(list.find((s) => s.id === 'student-c1-2').connected, false, 'left students stay in the list, marked');
  const again = await studentOf(game, 2, 'c1', 'run-1', '이서준');
  await enterRoom(again);
  const twin = await studentOf(game, 2, 'c1', 'run-1', '이서준');
  await enterRoom(twin);
  await waitUntil(() => again.closeCode === 4001, { message: 'the older screen is closed with 4001' });
  const after = (await snapshot(t)).list.find((s) => s.id === 'student-c1-2');
  assert.equal(after.connected, true);
  t.close(); twin.close();
});

test('alley8: a student who escaped and plays again keeps the record (status, attempts, time, wrong answers); all_finished is told once', async () => {
  // class c3 so that the counts of c1 in the other tests stay as they are
  assert.equal((await restore(game, 'c3')).status, 204);
  const t = await teacherOf(game, 'c3');
  const quizzes = (await snapshot(t)).info.quizData;
  let s = await studentOf(game, 1, 'c3', 'run-1', '최도윤');
  await enterRoom(s);
  await pass(s, quizzes, 0, 3);
  await miss(s, quizzes, 3);
  await updateAt(t, 1, 'playing');
  await escape(s, quizzes, 1);
  const escaped = await updateAt(t, 8, 'finished');
  assert.ok(escaped.finishedAt);
  assert.equal(escaped.replayStage, null);
  await t.until('all_finished'); // the only student of the class escaped
  // "처음부터 다시 플레이": a replay from stage 1 with new questions
  t.mark();
  s.send(JSON.stringify({ type: 'replay' }));
  const replaying = await t.until('student_update');
  assert.deepEqual(
    { status: replaying.status, stage: replaying.stage, attempts: replaying.attempts, finishedAt: replaying.finishedAt, replayStage: replaying.replayStage },
    { status: 'finished', stage: 8, attempts: 1, finishedAt: escaped.finishedAt, replayStage: 1 },
    'the record stays; only where the student is now is shown',
  );
  await s.until('questions');
  await pass(s, quizzes, 1, 2);
  // the connection drops in the middle of the replay: the replay goes on where it was
  const replayQuestions = latestQuestions(s);
  s.close();
  s = await studentOf(game, 1, 'c3', 'run-1', '최도윤');
  const rejoined = await enterRoom(s);
  assert.deepEqual(rejoined.progress, { stage: 2, status: 'playing', attempts: 1 });
  assert.deepEqual(rejoined.questions, replayQuestions, 'the same questions');
  await miss(s, quizzes, 2);
  assert.equal((await t.until('student_update')).attempts, 1, 'wrong answers made while replaying do not change the record');
  await escape(s, quizzes, 1);
  let again;
  for (;;) { again = await t.until('student_update'); if (again.replayStage === null) break; }
  assert.equal(again.finishedAt, escaped.finishedAt, 'a second escape does not move the first time');
  assert.equal(await t.quiet('all_finished'), true, 'all_finished is not told again for a replay or a second escape');
  // a screen that reconnects shows the victory screen (the replay is not kept)
  s.close();
  const back = await studentOf(game, 1, 'c3', 'run-1', '최도윤');
  assert.equal((await enterRoom(back)).progress.status, 'finished');
  assert.equal((await t.until('student_joined')).replayStage, null);
  assert.equal(await t.quiet('all_finished'), true);
  t.mark();
  t.send(JSON.stringify({ type: 'end_session' }));
  const final = await t.until('final_stats');
  const rows = Object.values(final.stats.wrongByQuestion);
  assert.deepEqual(rows, [{ students: 1, times: 1 }], 'only the wrong answer of the run, not those of the replay');
  assert.equal(final.stats.ranking[0].attempts, 1);
  t.close(); back.close();
});

test('alley8: the stats count each student once per question (and the wrong answers in all); the teacher can ask for them any time', async () => {
  assert.equal((await restore(game, 'c4')).status, 204);
  const t = await teacherOf(game, 'c4');
  const { info } = await snapshot(t);
  assert.equal(info.defaultQuizzes.length, 8, 'the defaults come from the server (for "기본값 복원")');
  await setSettings(t, { shuffle: false, onWrong: 'restart' }); // question N at stage N
  const quizzes = info.quizData;
  const a = await studentOf(game, 1, 'c4', 'run-1', '가람');
  const b = await studentOf(game, 2, 'c4', 'run-1', '나래');
  await enterRoom(a); await enterRoom(b);
  await Promise.all([
    (async () => { await pass(a, quizzes, 0, 2); await miss(a, quizzes, 2); await pass(a, quizzes, 1, 2); await miss(a, quizzes, 2); })(), // a: question 2 twice
    (async () => { await pass(b, quizzes, 0, 2); await miss(b, quizzes, 2); await miss(b, quizzes, 1); await escape(b, quizzes, 1); })(), // b: 2 once, 1 once
  ]);
  // a choice while the explanation is open (status 'wrong') is not judged, so it is not counted again
  const c = await studentOf(game, 4, 'c4', 'run-1', '라희');
  await enterRoom(c);
  await pass(c, quizzes, 0, 1);
  assert.equal((await choose(c, 1, flip(answerAt(c, quizzes, 1)))).correct, false);
  await sleep(MIN_CHOICE_MS + 30);
  c.mark();
  c.send(JSON.stringify({ type: 'choose', stage: 1, choice: 'X' }));
  const held = await c.until('progress_sync');
  assert.deepEqual(held.progress, { stage: 1, status: 'wrong', attempts: 1 });
  assert.equal(held.wrong.stage, 1, 'the verdict comes again (the explanation is to be shown)');
  // reconnecting with the explanation open: the verdict comes again with join_ok
  c.close();
  const c2 = await studentOf(game, 4, 'c4', 'run-1', '라희');
  const back = await enterRoom(c2);
  assert.equal(back.progress.status, 'wrong');
  assert.deepEqual([back.wrong.stage, back.wrong.answer, back.wrong.question], [1, quizzes[0].answer, quizzes[0].question]);
  c2.send(JSON.stringify({ type: 'retry' }));
  await updateAt(t, 1, 'playing');
  t.mark();
  t.send(JSON.stringify({ type: 'get_stats' }));
  const { stats } = await t.until('stats');
  assert.deepEqual(stats.wrongByQuestion, { 1: { students: 2, times: 2 }, 2: { students: 2, times: 3 } });
  assert.deepEqual(stats.ranking.map((r) => [r.name, r.status, r.attempts]), [['나래', 'finished', 2], ['가람', 'playing', 2], ['라희', 'playing', 1]], 'the escaped first');
  assert.equal(stats.ranking[1].elapsedSec, null, 'no time for who has not escaped');
  const student = await studentOf(game, 3, 'c4', 'run-1', '다솜');
  await enterRoom(student);
  student.send(JSON.stringify({ type: 'get_stats' }));
  assert.equal((await student.until('error')).reason, 'teacher_only');
  t.close(); a.close(); b.close(); c2.close(); student.close();
});

test('alley8: with fewer than 8 questions, a wrong answer is counted for the question the stage showed', async () => {
  assert.equal((await restore(game, 'c5')).status, 204);
  const t = await teacherOf(game, 'c5');
  await snapshot(t);
  await setSettings(t, { shuffle: false, onWrong: 'restart' });
  const three = ['하나', '둘', '셋'].map((q, i) => ({ subject: '과목', question: `문제 ${q}`, answer: i === 1 ? 'X' : 'O', explanation: '', id: i + 1 }));
  t.send(JSON.stringify({ type: 'update_quiz', quizData: three }));
  const { quizData } = await t.until('quiz_saved');
  const s = await studentOf(game, 1, 'c5', 'run-1', '라온');
  const joined = await enterRoom(s);
  assert.deepEqual(joined.questions.map((q) => q.question), ['문제 하나', '문제 둘', '문제 셋', '문제 하나', '문제 둘', '문제 셋', '문제 하나', '문제 둘'], 'cycling under 8');
  await pass(s, quizData, 0, 5);
  await miss(s, quizData, 5); // stage 5 shows question 2 of 3
  await updateAt(t, 1, 'playing');
  t.mark();
  t.send(JSON.stringify({ type: 'get_stats' }));
  assert.deepEqual((await t.until('stats')).stats.wrongByQuestion, { 2: { students: 1, times: 1 } });
  // an explanation is fixed: the student's questions do not change (nothing is sent)
  s.mark();
  t.send(JSON.stringify({ type: 'update_quiz', quizData: three.map((q, i) => (i === 0 ? { ...q, explanation: '고친 해설' } : q)) }));
  await t.until('quiz_saved');
  assert.equal(await s.quiet('questions'), true, 'same questions at the same alleys');
  // the teacher reorders the list: each alley keeps its question, the wrong answers follow their question
  t.send(JSON.stringify({ type: 'update_quiz', quizData: [three[1], three[2], three[0]] }));
  await t.until('quiz_saved');
  assert.equal(await s.quiet('questions'), true, 'reordering the list does not change what the student sees');
  t.mark();
  t.send(JSON.stringify({ type: 'get_stats' }));
  assert.deepEqual((await t.until('stats')).stats.wrongByQuestion, { 1: { students: 1, times: 1 } }, '"문제 둘" is question 1 now');
  t.send(JSON.stringify({ type: 'update_quiz', quizData: [three[0], three[2]] }));
  await t.until('quiz_saved');
  const now = (await s.until('questions')).questions.map((q) => q.question);
  assert.equal(now.includes('문제 둘'), false, 'a removed question is replaced at its alleys');
  assert.deepEqual([now[0], now[2]], ['문제 하나', '문제 셋'], 'the others stay where they were');
  t.mark();
  t.send(JSON.stringify({ type: 'get_stats' }));
  assert.deepEqual((await t.until('stats')).stats.wrongByQuestion, {}, 'a question that is gone takes its wrong answers with it');
  t.close(); s.close();
});

test('alley8: class settings (shuffle, what a wrong answer does) and the grade-band question sets', async () => {
  assert.equal((await restore(game, 'c6')).status, 204);
  const t = await teacherOf(game, 'c6');
  const { info } = await snapshot(t);
  assert.deepEqual(info.settings, { shuffle: true, onWrong: 'restart' }, 'shuffling is on by default; a wrong answer goes back to stage 1');
  assert.deepEqual(info.quizSets.map((set) => [set.id, set.name, set.quizzes.length]), [['g12', '1~2학년', 10], ['g34', '3~4학년', 10], ['g56', '5~6학년', 10]]);
  for (const set of info.quizSets) {
    const answers = set.quizzes.map((q) => q.answer);
    assert.equal(answers.filter((a) => a === 'O').length, 5, `${set.name}: as many O as X`);
    t.send(JSON.stringify({ type: 'update_quiz', quizData: set.quizzes }));
    assert.equal((await t.until('quiz_saved')).quizData.length, 10, `${set.name} can be saved as it is (within the edit limits)`);
  }
  const s = await studentOf(game, 1, 'c6', 'run-1', '마루');
  assert.deepEqual((await enterRoom(s)).settings, { shuffle: true, onWrong: 'restart' });
  for (const bad of [null, { shuffle: 'yes', onWrong: 'retry' }, { shuffle: false, onWrong: 'lives' }]) {
    t.send(JSON.stringify({ type: 'update_settings', settings: bad }));
    assert.ok((await t.until('settings_error')).reason, JSON.stringify(bad));
  }
  s.send(JSON.stringify({ type: 'update_settings', settings: { shuffle: false, onWrong: 'retry' } }));
  assert.equal((await s.until('error')).reason, 'teacher_only');
  t.send(JSON.stringify({ type: 'update_settings', settings: { shuffle: false, onWrong: 'retry' } }));
  assert.deepEqual((await t.until('settings_saved')).settings, { shuffle: false, onWrong: 'retry' });
  assert.deepEqual((await s.until('settings_update')).settings, { shuffle: false, onWrong: 'retry' });
  // "그 골목만 다시": a wrong answer at stage 3 stays at stage 3 with the same questions; counted for the
  // question the student was given at stage 3 (the order was shuffled when the student joined)
  const quizzes = info.quizSets[2].quizzes; // the last set saved above
  await pass(s, quizzes, 0, 3);
  const shown = latestQuestions(s)[2].question;
  const v = await miss(s, quizzes, 3);
  assert.deepEqual(v.next, { stage: 3, status: 'wrong' });
  assert.equal('questions' in v, false, 'the same questions');
  assert.equal((await updateAt(t, 3, 'wrong')).attempts, 1);
  await updateAt(t, 3, 'playing');
  t.mark();
  t.send(JSON.stringify({ type: 'get_stats' }));
  const number = quizzes.findIndex((q) => q.question === shown) + 1;
  assert.deepEqual((await t.until('stats')).stats.wrongByQuestion, { [number]: { students: 1, times: 1 } }, 'counted for the question the student was given');
  // the settings are class data: a new run keeps them
  const t2 = await teacherOf(game, 'c6', 'run-2');
  assert.deepEqual((await snapshot(t2)).info.settings, { shuffle: false, onWrong: 'retry' });
  t.close(); t2.close(); s.close();
});

// ------------------------------------------------------------------ quizzes, end of session, runs, state
const EDITED = [
  { id: 1, subject: '수정', question: '하늘은 파랗다.', answer: 'O', explanation: '맑은 날에는 파랗게 보여요.' },
  { id: 2, subject: '수정', question: '고래는 물고기다.', answer: 'x', explanation: '고래는 포유류예요.' },
];
test('alley8: the teacher edits the quizzes (checked, normalised, sent to the students); a bad list is refused', async () => {
  const t = await teacherOf(game, 'c1');
  const s = await studentOf(game, 3, 'c1', 'run-1', '박지우');
  await enterRoom(s);
  t.send(JSON.stringify({ type: 'update_quiz', quizData: [{ question: '', answer: 'O' }, { question: 'q', answer: 'maybe' }] }));
  assert.ok((await t.until('quiz_error')).reason);
  t.send(JSON.stringify({ type: 'update_quiz', quizData: 'nope' }));
  await t.until('quiz_error');
  t.send(JSON.stringify({ type: 'update_quiz', quizData: EDITED }));
  const saved = await t.until('quiz_saved');
  assert.equal(saved.quizData.length, 2);
  assert.equal(saved.quizData[1].answer, 'X', 'the answer is upper-cased');
  assert.deepEqual(saved.quizData.map((q) => q.id), [1, 2]);
  const pushed = await s.until('questions');
  assert.equal(pushed.questions[0].question, '하늘은 파랗다.', 'the student gets the new questions (c1 does not shuffle)');
  assert.ok(pushed.questions.every((q) => !('answer' in q) && !('explanation' in q)), 'without answers');
  t.close(); s.close();
});

test('alley8: an edit with a blank question is refused with its number (nothing is dropped and renumbered silently)', async () => {
  const t = await teacherOf(game, 'c1');
  const s = await studentOf(game, 3, 'c1', 'run-1', '박지우');
  await enterRoom(s);
  const eight = Array.from({ length: 8 }, (_, i) => ({ subject: '과목', question: `문제 ${i + 1}`, answer: i % 2 ? 'O' : 'X', explanation: '' }));
  eight[2].question = '   ';
  s.mark();
  t.send(JSON.stringify({ type: 'update_quiz', quizData: eight }));
  assert.match((await t.until('quiz_error')).reason, /3번 문제의 질문이 비어/);
  eight[2].question = '문제 3';
  eight[4].answer = '';
  t.send(JSON.stringify({ type: 'update_quiz', quizData: eight }));
  assert.match((await t.until('quiz_error')).reason, /5번 문제의 정답/);
  t.send(JSON.stringify({ type: 'update_quiz', quizData: Array.from({ length: 21 }, () => eight[0]) }));
  assert.match((await t.until('quiz_error')).reason, /20개까지/);
  // what fits on the quiz board: question 120, subject 12, explanation 300 characters
  eight[4].answer = 'O';
  for (const [key, max, name] of [['question', 120, '질문'], ['subject', 12, '과목'], ['explanation', 300, '해설']]) {
    const long = eight.map((q) => ({ ...q }));
    long[1][key] = '가'.repeat(max + 1);
    t.send(JSON.stringify({ type: 'update_quiz', quizData: long }));
    assert.match((await t.until('quiz_error')).reason, new RegExp(`2번 문제의 ${name}.*${max}자까지`));
  }
  assert.equal(await s.quiet('questions'), true, 'the students get nothing');
  const { info } = await snapshot(t);
  assert.deepEqual(info.quizData.map((q) => q.question), EDITED.map((q) => q.question), 'the saved quizzes are unchanged');
  t.close(); s.close();
});

test('alley8: ending the session stops the students and shows the results; progress after it is refused', async () => {
  const t = await teacherOf(game, 'c1');
  const s = await studentOf(game, 3, 'c1', 'run-1', '박지우');
  await enterRoom(s);
  await pass(s, (await snapshot(t)).info.quizData, 0, 4);
  await updateAt(t, 4);
  t.mark();
  t.send(JSON.stringify({ type: 'end_session' }));
  const final = await t.until('final_stats');
  assert.ok(final.stats.ranking.length >= 3);
  await s.until('session_ended');
  t.mark();
  await sleep(MIN_CHOICE_MS + 30);
  s.send(JSON.stringify({ type: 'choose', stage: 4, choice: 'O' }));
  await s.until('session_ended');
  assert.equal(await t.quiet('student_update'), true, 'progress after the end is not taken');
  // a screen that connects after the end is told, and a teacher who comes back sees the results again
  const late = await studentOf(game, 3, 'c1', 'run-1', '박지우');
  assert.equal((await enterRoom(late)).sessionEnded, true);
  const t2 = await teacherOf(game, 'c1');
  t2.send(JSON.stringify({ type: 'teacher_init' }));
  assert.equal((await t2.until('server_info')).sessionEnded, true);
  assert.equal((await t2.until('final_stats')).stats.totalStudents >= 3, true);
  t.close(); s.close(); late.close(); t2.close();
});

test('alley8: state is exported, a new process takes it, and the classroom is the same (students, results, edited quizzes)', async () => {
  const exported = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(exported.loaded, true);
  const dir = unpack();
  const fresh = await startGame(dir);
  assert.equal((await ask(fresh, '/', ctxHeader('student', 's'))).status, 503, 'the new process waits for its state');
  assert.equal((await restore(fresh, 'c1', exported.state)).status, 204);
  const t = await teacherOf(fresh, 'c1');
  const { info, list } = await snapshot(t);
  assert.deepEqual(info.quizData.map((q) => q.question), EDITED.map((q) => q.question));
  assert.equal(info.sessionEnded, true);
  assert.deepEqual(list.map((s) => s.name).sort(), ['박지우', '김하늘', '이서준'].sort());
  assert.ok(list.every((s) => s.connected === false), 'no one is connected to a new process');
  const same = (await http(`${fresh.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.deepEqual(same.state, exported.state, 'exported state of the new process equals what it took');
  assert.ok(exported.state.data.students.every(([, s]) => !('socket' in s) && !('replay' in s) && !('enteredAt' in s)), 'no live connection, replay or alley timer in the saved state');
  assert.ok(exported.state.data.students.every(([, s]) => Array.isArray(s.order) && s.order.length === 8), 'each student\'s questions are kept');
  t.close();
  await fresh.stop();
});

test('alley8: reopening the room (new run_id) starts a new run: students and results are gone, the edited quizzes stay', async () => {
  const oldTeacher = await teacherOf(game, 'c1', 'run-1');
  await snapshot(oldTeacher);
  const t = await teacherOf(game, 'c1', 'run-2');
  const { info, list } = await snapshot(t);
  assert.deepEqual(list, [], 'no students in the new run');
  assert.equal(info.sessionEnded, false, 'a new run is not ended');
  assert.deepEqual(info.quizData.map((q) => q.question), EDITED.map((q) => q.question), 'the class\'s quizzes carry over');
  await waitUntil(() => oldTeacher.closeCode === 1001, { message: 'sockets of the old run are closed' });
  const s = await studentOf(game, 1, 'c1', 'run-2', '김하늘');
  const joined = await enterRoom(s);
  assert.deepEqual(joined.progress, { stage: 0, status: 'playing', attempts: 0 });
  assert.equal(joined.run_id, 'run-2');
  assert.equal(joined.sessionEnded, false);
  await pass(s, info.quizData, 0, 2);
  assert.equal((await updateAt(t, 2)).stage, 2);
  t.close(); s.close();
});
