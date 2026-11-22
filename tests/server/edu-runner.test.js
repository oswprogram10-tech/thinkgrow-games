// tg-edu-runner-3d as a server game, without a browser: the packaged game is unpacked into a temp folder
// and run as its own process (like the gateway does, with the game folder's node_modules on NODE_PATH),
// then driven with hand-made context headers, plain HTTP and Socket.IO clients (websocket and polling):
// identity on every kind of request, roles, classes, runs, maps, a lesson played to the end, state keeping.
// Needs `npm ci --ignore-scripts` in server-games/tg-edu-runner-3d (the tests are skipped without it).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { buildServerPackage } from '../../tools/lib/server-build.js';
import { readZip } from '../../tools/lib/zip.js';
import { ROOT, http, sleep, waitUntil } from './helpers.js';

const GAME = join(ROOT, 'server-games', 'tg-edu-runner-3d');
const MODULES = join(GAME, 'node_modules');
const installed = existsSync(join(MODULES, 'socket.io-client'));
const skip = installed ? false : 'run "npm ci --ignore-scripts" in server-games/tg-edu-runner-3d first';
const built = buildServerPackage(GAME);
const entries = built.ok ? readZip(built.zip) : [];
const { io: connectIo } = installed ? createRequire(join(GAME, 'package.json'))('socket.io-client') : {};
const Rules = createRequire(import.meta.url)(join(GAME, 'public', 'js', 'game-rules.js'));

const cleanups = [];
after(async () => { for (const fn of cleanups.reverse()) await fn(); });

function unpack() {
  const dir = mkdtempSync(join(tmpdir(), 'tg-edu-runner-'));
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

/** Start `node server.js` in the unpacked package (NODE_PATH is how the local gateway finds node_modules too). */
async function startGame(dir = unpack()) {
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT: String(port), NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1', NODE_PATH: MODULES }, stdio: 'ignore' });
  const game = { port, child, dir, url: `http://127.0.0.1:${port}`, sockets: new Set() };
  game.stop = async () => {
    for (const s of game.sockets) s.disconnect();
    if (child.exitCode === null && child.signalCode === null) { child.kill(); await new Promise((r) => child.once('exit', r)); }
  };
  cleanups.push(() => game.stop());
  await waitUntil(async () => (await http(`${game.url}/api/health`)).status === 200, { message: 'game health' });
  return game;
}

const ctxOf = (role, actor, klass = 'c1', run = 'run-1', name = actor) => ({
  actor_id: actor, role, game_id: 'tg-edu-runner-3d', class_id: klass, room_code: 'R1', run_id: run, version: '1.0.0', display_name: name,
});
const headerOf = (ctx) => ({ 'x-thinkgrow-context': Buffer.from(JSON.stringify(ctx)).toString('base64url') });
const teacher = (klass = 'c1', run = 'run-1', id = 'teacher-1') => ctxOf('teacher', id, klass, run, '김은지 선생님');
const student = (n, klass = 'c1', run = 'run-1') => ctxOf('student', `student-${klass}-${n}`, klass, run, `학생${n}`);
const restore = (game, klass, stateValue = null) => http(`${game.url}/__thinkgrow/state?class_id=${klass}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: { state: stateValue } });
const JSON_HEADERS = { 'Content-Type': 'application/json' };

/** An API call as someone. Returns {status, json()}. */
const call = (game, ctx, method, path, body) => http(`${game.url}${path}`, { method, headers: { ...headerOf(ctx), ...(body === undefined ? {} : JSON_HEADERS) }, body });

/** A Socket.IO client as someone. transport: 'websocket' | 'polling'. Resolves when connected; rejects with the refusal. */
function openSocket(game, ctx, transport = 'websocket') {
  return new Promise((resolve, reject) => {
    const socket = connectIo(game.url, { path: '/socket.io', transports: [transport], extraHeaders: ctx ? headerOf(ctx) : {}, reconnection: false, forceNew: true });
    game.sockets.add(socket);
    socket.on('connect', () => resolve(socket));
    socket.on('connect_error', (err) => { socket.close(); reject(err); });
  });
}
const ask = (socket, event, data = {}) => socket.timeout(5000).emitWithAck(event, data);

/** A raw WebSocket upgrade to /socket.io/ to see the answer the gateway would see. */
function upgradeStatus(game, ctx) {
  return new Promise((resolve) => {
    const req = httpRequest({
      host: '127.0.0.1', port: game.port, path: '/socket.io/?EIO=4&transport=websocket', agent: false,
      headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64'), Origin: 'null', ...(ctx ? headerOf(ctx) : {}) },
    });
    req.on('response', (res) => { res.resume(); resolve({ status: res.statusCode, headers: res.headers }); });
    req.on('upgrade', (res, socket) => { socket.destroy(); resolve({ status: 101 }); });
    req.on('error', (err) => resolve({ status: 0, error: err.code }));
    req.end();
  });
}

const ONE_QUESTION = {
  title: '한 문제 달리기', description: '시험용', gradeLevel: '초등 3~4학년', subject: '과학', tags: ['시험'], license: 'CC-BY-NC', allowFork: true, isPublic: false,
  rules: { timeLimit: 5, speed: 'FAST', maxLives: 3, theme: 'FOREST', shuffle: false },
  questions: [{ statement: '지구는 둥글다.', correctAnswer: 'O', explanation: '둥근 모양입니다.' }],
};

async function openLesson(game, t, mapBody = ONE_QUESTION) {
  const saved = (await call(game, t, 'POST', '/api/maps', mapBody)).json();
  const lesson = await call(game, t, 'POST', '/api/rooms', { mapId: saved.id });
  assert.equal(lesson.status, 200, lesson.text);
  return saved;
}

// ------------------------------------------------------------------ package
test('edu-runner: the package is built, identical when built twice, has the vendor files and no node_modules', () => {
  assert.equal(built.ok, true, (built.errors || []).join('\n'));
  assert.equal(buildServerPackage(GAME).zip.equals(built.zip), true, 'same input, same zip');
  const paths = entries.map((e) => e.path);
  for (const p of ['manifest.json', 'server.js', 'package.json', 'package-lock.json', 'public/play.html', 'public/js/game.js', 'public/js/game-rules.js',
    'public/vendor/three/three.lite.js', 'public/vendor/three/LICENSE', 'public/teacher/index.html']) {
    assert.ok(paths.includes(p), `${p} is in the zip`);
  }
  assert.ok(!paths.some((p) => p.includes('node_modules')), 'no node_modules in the zip');
  assert.ok(paths.some((p) => /^public\/teacher\/assets\/.+\.js$/.test(p)), 'the teacher build is in the zip');
  const manifest = JSON.parse(entries.find((e) => e.path === 'manifest.json').data.toString('utf8'));
  assert.deepEqual(manifest.transports, ['http', 'websocket']);
  assert.deepEqual(manifest.ui, { modals: false, pointer_lock: false, fullscreen: true, downloads: true });
  assert.equal(manifest.storage.persists_data, true);
});

test('edu-runner: package-lock.json resolves only from the npm registry and the server depends on socket.io alone', () => {
  const lock = JSON.parse(readFileSync(join(GAME, 'package-lock.json'), 'utf8'));
  const bad = Object.entries(lock.packages).filter(([, p]) => p.resolved && !p.resolved.startsWith('https://registry.npmjs.org/'));
  assert.deepEqual(bad, []);
  const pkg = JSON.parse(readFileSync(join(GAME, 'package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies), ['socket.io']);
  assert.equal(pkg.type, undefined, 'CommonJS');
  const sources = JSON.parse(readFileSync(join(ROOT, 'sources', 'edu-runner-3d', 'package-lock.json'), 'utf8'));
  assert.deepEqual(Object.entries(sources.packages).filter(([, p]) => p.resolved && !p.resolved.startsWith('https://registry.npmjs.org/')), []);
});

test('edu-runner: no browser storage, popups, CDN or login code in the screens that are shipped', () => {
  const shipped = entries.filter((e) => /^public\/(play\.html|js\/game\.js|teacher\/.*\.(js|html|css))$/.test(e.path));
  assert.ok(shipped.length >= 5);
  for (const e of shipped) {
    const text = e.data.toString('utf8');
    assert.doesNotMatch(text, /sessionStorage|localStorage|indexedDB|document\.cookie/, `${e.path}: browser storage`);
    assert.doesNotMatch(text, /window\.open\(|\balert\(|\bconfirm\(|\bprompt\(/, `${e.path}: popups and dialogs`);
    assert.doesNotMatch(text, /navigator\.clipboard/, `${e.path}: clipboard`);
    assert.doesNotMatch(text, /(?:src|href)=["']https?:\/\//, `${e.path}: external address`);
  }
  assert.doesNotMatch(shipped.find((e) => e.path === 'public/js/game.js').data.toString('utf8'), /\/play\/|[?&]room=|reconnectToken/);
});

// ------------------------------------------------------------------ identity
test('edu-runner: nothing without a context header (HTTP, script, polling, WebSocket); health and state-restore are the exceptions', { skip }, async () => {
  const game = await startGame();
  assert.equal((await http(`${game.url}/api/health`)).status, 200);
  for (const path of ['/', '/api/maps', '/api/meta', '/api/rooms', '/play.html', '/tg-socket.io.js', '/socket.io/?EIO=4&transport=polling', '/socket.io/socket.io.js']) {
    assert.equal((await http(`${game.url}${path}`)).status, 403, path);
  }
  assert.equal((await http(`${game.url}/api/maps`, { headers: { 'x-thinkgrow-context': 'not-base64-json' } })).status, 403);
  await assert.rejects(openSocket(game, null, 'polling'), /forbidden|403|xhr poll error/i, 'polling handshake without context');
  await assert.rejects(openSocket(game, null, 'websocket'), /./, 'websocket without context');
  assert.equal((await upgradeStatus(game, null)).status, 403);
  await restore(game, 'c1');
  assert.equal((await upgradeStatus(game, null)).status, 403, 'still 403 after the restore');
  game.stop();
});

test('edu-runner: before the saved state is back every request, polling handshake and upgrade gets 503 + x-thinkgrow-state', { skip }, async () => {
  const game = await startGame();
  const t = teacher();
  const r = await call(game, t, 'GET', '/api/maps');
  assert.equal(r.status, 503);
  assert.equal(r.headers['x-thinkgrow-state'], 'required');
  const poll = await http(`${game.url}/socket.io/?EIO=4&transport=polling`, { headers: headerOf(t) });
  assert.equal(poll.status, 503);
  assert.equal(poll.headers['x-thinkgrow-state'], 'required');
  const up = await upgradeStatus(game, t);
  assert.equal(up.status, 503);
  assert.equal(up.headers['x-thinkgrow-state'], 'required');
  assert.equal((await restore(game, 'c1')).status, 204);
  assert.equal((await call(game, t, 'GET', '/api/maps')).status, 200);
  assert.equal((await call(game, teacher('c2'), 'GET', '/api/maps')).status, 503, 'another class has its own restore');
  game.stop();
});

test('edu-runner: with a context both transports connect; a student does not get the teacher screen or the teacher folder', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  for (const transport of ['websocket', 'polling']) {
    const s = await openSocket(game, student(1), transport);
    assert.equal(s.io.engine.transport.name, transport);
    s.disconnect();
  }
  const page = (ctx, path = '/') => http(`${game.url}${path}`, { headers: { ...headerOf(ctx), Accept: 'text/html' } });
  const forTeacher = await page(teacher());
  assert.equal(forTeacher.status, 200);
  assert.match(forTeacher.text, /assets\/index-.*\.js/);
  const forStudent = await page(student(1));
  assert.equal(forStudent.status, 200);
  assert.match(forStudent.text, /tg-socket\.io\.js/);
  assert.doesNotMatch(forStudent.text, /assets\/index-/);
  assert.equal((await page(student(1), '/teacher/index.html')).status, 404);
  assert.equal((await page(student(1), '/assets/index-x.js')).status, 404);
  assert.equal((await page(teacher(), '/play.html')).status, 200, 'practice mode loads play.html as the teacher');
  const script = await page(student(1), '/tg-socket.io.js');
  assert.equal(script.status, 200);
  assert.match(script.text, /socket\.io/i);
  game.stop();
});

// ------------------------------------------------------------------ roles
test('edu-runner: a student cannot touch maps, lessons, the dashboard, start or end', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const s = student(1);
  const saved = (await call(game, t, 'POST', '/api/maps', ONE_QUESTION)).json();
  assert.equal((await call(game, s, 'GET', '/api/meta')).status, 200, 'meta is for both');
  for (const [method, path, body] of [['GET', '/api/maps'], ['POST', '/api/maps', ONE_QUESTION], ['PUT', `/api/maps/${saved.id}`, ONE_QUESTION], ['DELETE', `/api/maps/${saved.id}`],
    ['POST', `/api/maps/${saved.id}/fork`, {}], ['GET', `/api/maps/${saved.id}/export`], ['POST', '/api/maps/import', { data: { format: 'tg-edu-runner-map/v1', title: 'x', questions: [{ statement: 'a', correctAnswer: 'O' }] } }], ['GET', `/api/maps/${saved.id}`], ['GET', '/api/rooms'], ['POST', '/api/rooms', { mapId: saved.id }]]) {
    assert.equal((await call(game, s, method, path, body)).status, 403, `${method} ${path}`);
  }
  assert.equal((await call(game, t, 'GET', `/api/maps/${saved.id}`)).status, 200, 'the map is still there');
  await call(game, t, 'POST', '/api/rooms', { mapId: saved.id });
  for (const transport of ['websocket', 'polling']) {
    const sock = await openSocket(game, s, transport);
    for (const event of ['host:join', 'game:start_signal', 'game:end']) assert.match((await ask(sock, event)).error, /교사/, `${transport} ${event}`);
    sock.disconnect();
  }
  const ts = await openSocket(game, t);
  assert.match((await ask(ts, 'room:join')).error, /학생/, 'a teacher cannot join as a student');
  const dash = await ask(ts, 'host:join');
  assert.equal(dash.snapshot.studentCount, 0, 'the refused student attempts left nothing behind');
  assert.equal(dash.snapshot.status, 'WAITING');
  ts.disconnect();
  game.stop();
});

// ------------------------------------------------------------------ maps
test('edu-runner: an empty class has the 2 samples; meta has no middle or high school; maps are saved, edited, forked and deleted by their author', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const other = teacher('c1', 'run-1', 'teacher-2');
  const meta = (await call(game, t, 'GET', '/api/meta')).json();
  assert.deepEqual(Object.keys(meta).sort(), ['GRADES', 'LICENSES', 'SUBJECTS']);
  assert.deepEqual(meta.GRADES, ['초등 1~2학년', '초등 3~4학년', '초등 5~6학년', '전학년']);
  assert.doesNotMatch(JSON.stringify(meta), /중등|고등|중학|고교|고1|중1/);
  const samples = (await call(game, t, 'GET', '/api/maps')).json();
  assert.deepEqual(samples.map((m) => m.title).sort(), ['지구와 달 탐험', '홀수와 짝수 챌린지']);
  assert.equal(samples.every((m) => m.mine === false), true);
  assert.deepEqual(samples.map((m) => ['shareSlug', 'isPublic', 'forkCount'].filter((k) => k in m)), [[], []], 'fields of the old public hub are gone');
  assert.deepEqual((await call(game, t, 'GET', '/api/maps?mine=1')).json(), [], 'mine is only mine');

  const saved = (await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, gradeLevel: '중등', subject: '물리' })).json();
  assert.equal(saved.gradeLevel, '전학년', 'a grade that is not elementary falls back');
  assert.equal(saved.subject, '기타');
  assert.equal(saved.mine, true);
  assert.equal(saved.authorName, '김은지 선생님');
  assert.equal(saved.questions[0].order, 1);
  assert.ok(['forkedFromId', 'playCount', 'sharedFrom', 'allowFork'].every((k) => k in saved), 'the response shape');
  assert.equal((await call(game, t, 'GET', '/api/maps?mine=1')).json().length, 1);
  assert.equal((await call(game, t, 'GET', `/api/maps/${saved.id}`)).status, 200);
  assert.equal((await call(game, t, 'GET', '/api/maps/MAP-NOPE')).status, 404, 'by id only');
  const seen = await call(game, other, 'GET', `/api/maps/${saved.id}`);
  assert.equal(seen.status, 200, 'a co-teacher of the class sees the maps of the class');
  assert.equal(seen.json().mine, false);
  assert.ok((await call(game, other, 'GET', '/api/maps')).json().some((m) => m.id === saved.id), 'and in the list');
  await restore(game, 'c2');
  assert.equal((await call(game, teacher('c2'), 'GET', `/api/maps/${saved.id}`)).status, 404, 'a teacher of another class does not');

  // edit: author only
  const edited = await call(game, t, 'PUT', `/api/maps/${saved.id}`, { ...ONE_QUESTION, title: '바꾼 제목', questions: [...ONE_QUESTION.questions, { statement: '달은 빛난다.', correctAnswer: 'X', explanation: '' }] });
  assert.equal(edited.json().title, '바꾼 제목');
  assert.equal(edited.json().questions.length, 2);
  assert.equal((await call(game, other, 'PUT', `/api/maps/${saved.id}`, ONE_QUESTION)).status, 403);
  assert.equal((await call(game, other, 'DELETE', `/api/maps/${saved.id}`)).status, 403);
  assert.equal((await call(game, t, 'PUT', `/api/maps/${saved.id}`, { ...ONE_QUESTION, questions: [] })).status, 400, 'a map needs a question');
  // GAME-S3: maps are shared through the app's sharing, never public inside the class by a flag
  const tryPublic = await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, isPublic: true, pledge: true });
  assert.equal(tryPublic.status, 200);
  assert.equal('isPublic' in tryPublic.json(), false, 'there is no public flag');
  assert.equal((await call(game, other, 'PUT', `/api/maps/${tryPublic.json().id}`, ONE_QUESTION)).status, 403, 'and another teacher cannot change it');

  // fork: a sample (public) and my own; the copy is mine and private
  const copy = (await call(game, t, 'POST', `/api/maps/${samples[0].id}/fork`)).json();
  assert.equal(copy.mine, true);
  assert.equal(copy.forkedFromId, samples[0].id);
  assert.match(copy.title, /\(복사본\)$/);
  assert.notEqual(copy.questions[0].id, samples[0].questions[0].id, 'new question ids');
  const coCopy = await call(game, other, 'POST', `/api/maps/${saved.id}/fork`);
  assert.equal(coCopy.status, 200, 'a co-teacher may copy a map that allows it');
  assert.equal(coCopy.json().mine, true);
  assert.equal((await call(game, t, 'PUT', `/api/maps/${saved.id}`, { ...ONE_QUESTION, allowFork: false, isPublic: true })).status, 200);
  assert.equal((await call(game, other, 'POST', `/api/maps/${saved.id}/fork`)).status, 403, 'not when the author does not allow copies');

  // delete
  assert.equal((await call(game, t, 'DELETE', `/api/maps/${saved.id}`)).status, 200);
  assert.equal((await call(game, t, 'GET', `/api/maps/${saved.id}`)).status, 404);
  game.stop();
});

test('edu-runner: map size and count are limited on the server (boundaries)', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const many = (n) => ({ ...ONE_QUESTION, questions: Array.from({ length: n }, (_, i) => ({ statement: `문제 ${i + 1}`, correctAnswer: 'O', explanation: '' })) });
  assert.equal((await call(game, t, 'POST', '/api/maps', many(60))).status, 200, '60 questions fit');
  assert.equal((await call(game, t, 'POST', '/api/maps', many(61))).status, 400, '61 do not');
  // too long is refused with what is too long, never cut (a Korean O/X sentence is decided by its last words)
  const q = (x) => ({ statement: '지구는 둥글다.', correctAnswer: 'O', explanation: '', ...x });
  const refused = async (body, re) => { const r = await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, ...body }); assert.equal(r.status, 400, JSON.stringify(body).slice(0, 80)); assert.match(r.json().error, re); };
  await refused({ title: 'ㄱ'.repeat(61) }, /제목은 60자/);
  await refused({ description: 'd'.repeat(301) }, /설명은 300자/);
  await refused({ questions: [q(), q({ statement: 's'.repeat(201) })] }, /2번 문항의 지문이 200자/);
  await refused({ questions: [q({ explanation: 'e'.repeat(201) })] }, /1번 문항의 해설이 200자/);
  await refused({ questions: [q({ correctAnswer: 'Y' })] }, /1번 문항의 정답은 O 또는 X/);
  await refused({ questions: [q({ correctAnswer: undefined })] }, /정답은 O 또는 X/);
  const edge = (await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, title: 'ㄱ'.repeat(60), description: 'd'.repeat(300), rules: { maxLives: '0' },
    questions: [q({ statement: '가'.repeat(200), explanation: '나'.repeat(200), correctAnswer: 'x' }), q({ correctAnswer: '○' }), q({ correctAnswer: '×' }), q({ statement: '   ' })] })).json();
  assert.equal([...edge.title].length, 60, 'exactly at the limit is kept whole');
  assert.equal([...edge.questions[0].statement].length, 200);
  assert.deepEqual(edge.questions.map((x) => x.correctAnswer), ['X', 'O', 'X'], 'x, ○ and × are read as answers; an empty row is dropped');
  assert.equal(edge.rules.maxLives, 0, '"0" is unlimited hearts, not the default 3');
  const slow = (await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, rules: { timeLimit: 30, chaser: false } })).json();
  assert.deepEqual([slow.rules.timeLimit, slow.rules.chaser], [30, false], 'up to 30 s per question (young readers); the chaser can be off');
  assert.equal(slow.rules.gaps, true, 'gaps in the road unless turned off');
  const modes = (await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, rules: { maxLives: 2, keepGoing: true, waitAtGate: true, gaps: false } })).json();
  assert.equal(modes.rules.gaps, false, 'no gaps (young students)');
  assert.deepEqual([modes.rules.keepGoing, modes.rules.waitAtGate], [true, true], 'the two modes are kept');
  assert.deepEqual([slow.rules.keepGoing, slow.rules.waitAtGate], [false, false], 'off unless asked for (old maps behave as before)');
  assert.equal((await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, rules: { timeLimit: 99 } })).json().rules.timeLimit, 30);
  assert.equal((await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, questions: 'x' })).status, 400);
  assert.equal((await call(game, t, 'POST', '/api/maps', [1, 2])).status, 400);
  const huge = await http(`${game.url}/api/maps`, { method: 'POST', headers: { ...headerOf(t), ...JSON_HEADERS }, body: JSON.stringify({ ...ONE_QUESTION, description: 'x'.repeat(300 * 1024) }) });
  assert.equal(huge.status, 413, 'a body over 256KB');
  // the class is full at 100 maps (2 samples + 5 made above = 7)
  for (let i = 0; i < 93; i += 1) assert.equal((await call(game, t, 'POST', '/api/maps', ONE_QUESTION)).status, 200, `map ${i}`);
  const full = await call(game, t, 'POST', '/api/maps', ONE_QUESTION);
  assert.equal(full.status, 409);
  const sample = (await call(game, t, 'GET', '/api/maps')).json().find((m) => m.title === '지구와 달 탐험');
  assert.equal((await call(game, t, 'POST', `/api/maps/${sample.id}/fork`)).status, 409, 'a fork counts too');
  game.stop();
});

// ------------------------------------------------------------------ a lesson
test('edu-runner: lesson flow over both transports: join, start, gate, finish, result, reconnect keeps the progress', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const map = await openLesson(game, t);
  assert.equal((await call(game, t, 'GET', '/api/rooms')).json()[0].status, 'WAITING');
  assert.equal((await call(game, t, 'GET', '/api/maps?mine=1')).json()[0].playCount, 1);

  const host = await openSocket(game, t, 'polling');
  const updates = [];
  host.on('dashboard:update', (s) => updates.push(s));
  assert.equal((await ask(host, 'host:join')).snapshot.title, '한 문제 달리기');
  assert.match((await ask(host, 'game:start_signal')).error, /학생/, 'nobody is in yet');

  const ws = await openSocket(game, student(1), 'websocket');
  const poll = await openSocket(game, student(2), 'polling');
  const a = await ask(ws, 'room:join', { nickname: 'IGNORED', roomCode: 'ZZZZZZ', studentId: 'student-c1-2', reconnectToken: 'x' });
  assert.equal(a.ok, true);
  assert.equal(a.studentId, 'student-c1-1', 'the identity is the actor, not what the page sent');
  assert.equal(a.nickname, '학생1', 'the name comes from the context');
  assert.equal(a.status, 'WAITING');
  assert.equal(a.game.questions.length, 1);
  assert.equal(a.progress.qIndex, 0);
  await ask(poll, 'room:join');
  await waitUntil(() => updates.at(-1)?.studentCount === 2, { message: 'two students on the dashboard' });
  assert.deepEqual(updates.at(-1).students.map((s) => s.nickname).sort(), ['학생1', '학생2']);

  // events before the start are refused
  assert.match((await ask(ws, 'player:passed_gate', { qIndex: 0, choice: 'O', timeMs: 100, distance: 1 })).error, /진행 중인 수업이 아닙니다/);
  const started = new Promise((resolve) => ws.once('game:started', resolve));
  assert.equal((await ask(host, 'game:start_signal')).ok, true);
  assert.match((await ask(host, 'game:start_signal')).error, /이미 시작/);
  const payload = await started;
  assert.equal(payload.questions.length, 1);
  // the course is not sent: a seed, from which the screen makes the same course as the server
  assert.equal('course' in payload, false);
  assert.ok(Number.isInteger(payload.seed));
  const course = Rules.courseFor({ rules: payload.rules, questions: payload.questions }, payload.seed);
  assert.equal(course.gateDist.length, 1);
  const t0 = Date.now();

  // claims the rules do not allow are refused: a wrong gate, a teleport, a replay
  await sleep(Rules.COUNTDOWN_MS + 600);
  assert.match((await ask(ws, 'player:passed_gate', { qIndex: 0, choice: 'O', timeMs: 500, distance: course.gateDist[0] })).error, /이동 거리|진행 시간/, 'too fast for the time');
  assert.match((await ask(ws, 'player:passed_gate', { qIndex: 3, choice: 'O', timeMs: 2000, distance: course.gateDist[0] })).error, /문항/, 'wrong question');
  // the gate, then the finish line, at a speed a runner can do (FAST: base 15 x 1.4 x 1.55 per second)
  const gateAt = Math.ceil((course.gateDist[0] - 2) / (course.base * 1.4 * 1.55) * 1000) + 100;
  await waitUntil(() => Date.now() - t0 >= Rules.COUNTDOWN_MS + gateAt + 100, { timeout: 20000, message: 'time for the gate' });
  const gate = await ask(ws, 'player:passed_gate', { qIndex: 0, choice: 'O', timeMs: gateAt, distance: course.gateDist[0], score: 99999, correct: 99 });
  assert.equal(gate.ok, true, JSON.stringify(gate));
  assert.equal(gate.progress.score, 120, 'the score is the server\'s: 100 + 20 for the first combo');
  assert.equal(gate.progress.qIndex, 1);
  assert.match((await ask(ws, 'player:passed_gate', { qIndex: 0, choice: 'O', timeMs: gateAt + 100, distance: course.gateDist[0] })).error, /문항/, 'a replay');

  // the dashboard shows it
  await waitUntil(() => updates.at(-1)?.students.find((s) => s.studentId === 'student-c1-1')?.score === 120, { message: 'score on the dashboard' });
  assert.equal(updates.at(-1).stats[0].rate, 100);

  // student 1 drops and comes back (a new socket, no token): the progress is there and the run goes on
  ws.disconnect();
  await waitUntil(() => updates.at(-1)?.students.find((s) => s.studentId === 'student-c1-1')?.connected === false, { message: 'student shown offline' });
  const again = await openSocket(game, student(1), 'websocket');
  const back = await ask(again, 'room:join');
  assert.equal(back.status, 'RUNNING');
  assert.equal(back.progress.qIndex, 1);
  assert.equal(back.progress.score, 120);
  await waitUntil(() => updates.at(-1)?.students.find((s) => s.studentId === 'student-c1-1')?.connected === true, { message: 'student shown online again' });

  // the finish
  const finishAt = Math.ceil((course.finishDist - course.gateDist[0]) / (course.base * 1.4 * 1.55) * 1000) + gateAt + 150;
  await waitUntil(() => Date.now() - t0 >= Rules.COUNTDOWN_MS + finishAt + 100, { timeout: 20000, message: 'time for the finish' });
  const done = await ask(again, 'player:finished', { timeMs: finishAt, distance: course.finishDist });
  assert.equal(done.ok, true, JSON.stringify(done));
  assert.equal(done.progress.finished, true);
  await waitUntil(() => updates.at(-1)?.count.finished === 1, { message: 'one finisher' });

  // end the lesson: the student that is still running is told, the other stays as "stopped"
  const ended = new Promise((resolve) => poll.once('game:ended', resolve));
  assert.equal((await ask(host, 'game:end')).ok, true);
  assert.equal((await ended).progress.endReason, 'stopped');
  const finalState = updates.at(-1);
  assert.equal(finalState.status, 'FINISHED');
  assert.equal(finalState.count.finished, 1);
  assert.equal(finalState.count.stopped, 1);
  assert.equal(map.id.length > 10, true);
  // and a student that arrives now is told so
  const late = await openSocket(game, student(3), 'websocket');
  assert.match((await ask(late, 'room:join')).error, /종료/);
  for (const s of [host, poll, again, late]) s.disconnect();
  game.stop();
});

test('edu-runner: a student connected before any lesson exists is told when the teacher opens one', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const early = await openSocket(game, student(1));
  const first = await ask(early, 'room:join');
  assert.equal(first.status, 'NONE');
  const ready = new Promise((resolve) => early.once('lesson:ready', resolve));
  await openLesson(game, t);
  await ready;
  const joined = await ask(early, 'room:join');
  assert.equal(joined.status, 'WAITING');
  assert.equal(joined.game.title, '한 문제 달리기');
  // a lesson that is running cannot be replaced, one that is waiting can
  const host = await openSocket(game, t);
  await ask(host, 'host:join');
  await ask(host, 'game:start_signal');
  const map = (await call(game, t, 'GET', '/api/maps?mine=1')).json()[0];
  assert.equal((await call(game, t, 'POST', '/api/rooms', { mapId: map.id })).status, 409);
  await ask(host, 'game:end');
  assert.equal((await call(game, t, 'POST', '/api/rooms', { mapId: map.id })).status, 200, 'after the end a new lesson can be opened');
  assert.equal((await call(game, t, 'POST', '/api/rooms', { mapId: 'nope' })).status, 404);
  const again = await ask(early, 'room:join');
  assert.equal(again.status, 'WAITING');
  assert.equal(again.progress.score, 0, 'everyone starts over in a new lesson');
  early.disconnect();
  host.disconnect();
  game.stop();
});

// ------------------------------------------------------------------ classes, runs, state
test('edu-runner: two classes do not mix (maps, lessons, students)', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  await restore(game, 'c2');
  const t1 = teacher('c1');
  const t2 = teacher('c2', 'run-1', 'teacher-9');
  await openLesson(game, t1);
  assert.equal((await call(game, t2, 'GET', '/api/maps?mine=1')).json().length, 0);
  assert.equal((await call(game, t2, 'GET', '/api/maps')).json().length, 2, 'c2 only has its samples');
  assert.deepEqual((await call(game, t2, 'GET', '/api/rooms')).json(), []);
  const s1 = await openSocket(game, student(1, 'c1'));
  const s2 = await openSocket(game, student(1, 'c2'));
  assert.equal((await ask(s1, 'room:join')).status, 'WAITING');
  assert.equal((await ask(s2, 'room:join')).status, 'NONE', 'c2 has no lesson');
  const h1 = await openSocket(game, t1);
  assert.equal((await ask(h1, 'host:join')).snapshot.studentCount, 1);
  const h2 = await openSocket(game, t2);
  assert.equal((await ask(h2, 'host:join')).snapshot, null);
  // a lesson of c2 does not reach c1's students
  const heard = [];
  s1.on('lesson:ready', () => heard.push('c1'));
  const m2 = (await call(game, t2, 'GET', '/api/maps')).json()[0];
  await call(game, t2, 'POST', '/api/rooms', { mapId: m2.id });
  await sleep(300);
  assert.deepEqual(heard, []);
  for (const s of [s1, s2, h1, h2]) s.disconnect();
  game.stop();
});

test('edu-runner: reopening the room (new run_id) clears the lesson and the students but keeps the maps; the old sockets are dropped', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const saved = await openLesson(game, t);
  const host = await openSocket(game, t);
  await ask(host, 'host:join');
  const s = await openSocket(game, student(1));
  await ask(s, 'room:join');
  const dropped = new Promise((resolve) => s.once('disconnect', resolve));
  const r2 = teacher('c1', 'run-2');
  const maps = (await call(game, r2, 'GET', '/api/maps?mine=1')).json();
  assert.deepEqual(maps.map((m) => m.id), [saved.id], 'the class data is carried over');
  assert.deepEqual((await call(game, r2, 'GET', '/api/rooms')).json(), [], 'the lesson is gone');
  await Promise.race([dropped, sleep(3000).then(() => { throw new Error('old student socket not dropped'); })]);
  const fresh = await openSocket(game, student(1, 'c1', 'run-2'));
  assert.equal((await ask(fresh, 'room:join')).status, 'NONE');
  const dash = await openSocket(game, r2);
  assert.equal((await ask(dash, 'host:join')).snapshot, null);
  const saves = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(saves.state.run_id, 'run-2');
  assert.equal(saves.state.data.lesson, null);
  assert.deepEqual(saves.state.data.players, []);
  assert.equal(saves.state.data.maps.length, 3);
  // a request of the old run must not bring the old room back
  assert.equal((await call(game, teacher('c1', 'run-2'), 'GET', '/api/maps')).status, 200);
  for (const x of [host, fresh, dash]) x.disconnect();
  game.stop();
});

test('edu-runner: exported state goes into a fresh process and gives the same state; maps and a lesson in progress survive a kill', { skip }, async () => {
  const a = await startGame();
  await restore(a, 'c1');
  const t = teacher();
  const saved = await openLesson(a, t);
  const host = await openSocket(a, t);
  const s = await openSocket(a, student(1));
  await ask(host, 'host:join');
  await ask(s, 'room:join');
  await ask(host, 'game:start_signal');
  const exported = (await http(`${a.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(exported.loaded, true);
  assert.equal(exported.state.data.lesson.status, 'RUNNING');
  assert.ok(Number.isInteger(exported.state.data.lesson.seed) && !('course' in exported.state.data.lesson), 'the seed is saved, not the course');
  assert.equal(exported.state.data.players.length, 1);
  assert.equal(exported.state.data.players[0].connected, false, 'connections are not saved');
  assert.equal(JSON.stringify(exported.state).includes('socketId":"'), false);
  const before = (await call(a, t, 'GET', '/api/maps')).json();
  host.disconnect(); s.disconnect();
  await a.stop();

  const b = await startGame();
  assert.equal((await restore(b, 'c1', exported.state)).status, 204);
  assert.deepEqual((await call(b, t, 'GET', '/api/maps')).json(), before, 'the maps are the same');
  assert.deepEqual((await call(b, t, 'GET', '/api/rooms')).json(), [{ title: '한 문제 달리기', status: 'RUNNING' }]);
  const again = (await http(`${b.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.deepEqual(again.state, exported.state, 'the same state out again');
  const s2 = await openSocket(b, student(1), 'polling');
  const back = await ask(s2, 'room:join');
  assert.equal(back.status, 'RUNNING');
  assert.equal(back.studentId, 'student-c1-1');
  assert.equal(back.game.seed, exported.state.data.lesson.seed, 'the same course (the same seed)');
  assert.equal(saved.id.length > 10, true);
  // garbage in the saved state is not trusted
  const c = await startGame();
  await restore(c, 'c1', { run_id: 'run-1', data: { maps: [{ id: 'x', title: 't', questions: [] }, 5, null], lesson: { status: 'RUNNING', map: { questions: 'no' } }, players: 'x' } });
  assert.deepEqual((await call(c, t, 'GET', '/api/maps')).json(), [], 'broken maps are dropped');
  assert.deepEqual((await call(c, t, 'GET', '/api/rooms')).json(), []);
  s2.disconnect();
});

// ------------------------------------------------------------------ the app's own inspection
// Feed the packaged game to the app's inspect_server_package (Python) when the app repo is there
// (THINKGROW_APP_REPO). Same allowance as app-inspect.test.js: until the app's GAME-V1 is merged it
// may refuse timeout_seconds above 300 and max_concurrency above 100, and nothing else.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { writeZip } from '../../tools/lib/zip.js';

const appCandidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = appCandidates.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')));
const PYTHON = process.env.PYTHON || 'python';
const appSkip = !APP ? 'app repo not found (set THINKGROW_APP_REPO)' : spawnSync(PYTHON, ['-I', '--version']).status !== 0 ? 'python not found' : false;
const INSPECT = `
import sys, json
sys.path.insert(0, sys.argv[1])
from cloud.server_game_package import inspect_server_package
try:
    r = inspect_server_package(sys.stdin.buffer.read())
    out = {k: r[k] for k in ('valid', 'reasons', 'warnings', 'file_count', 'manifest')}
except Exception as exc:
    out = {'valid': False, 'reasons': [str(exc)], 'warnings': [], 'file_count': 0, 'manifest': None}
print(json.dumps(out))
`;
const inspectWithApp = (zip) => {
  const run = spawnSync(PYTHON, ['-I', '-c', INSPECT, APP], { input: zip, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(run.status, 0, String(run.stderr));
  return JSON.parse(run.stdout.toString('utf8'));
};

test('edu-runner: the app accepts the package (only the GAME-V1 limits may differ); node_modules is not in it', { skip: appSkip }, (t) => {
  assert.equal(built.ok, true, (built.errors || []).join('\n'));
  let result = inspectWithApp(built.zip);
  if (!result.valid) {
    t.diagnostic(`first answer of the app: ${result.reasons.join(' | ')}`);
    assert.ok(result.reasons.every((r) => /timeout_seconds|max_concurrency/.test(r)), `unexpected reasons: ${result.reasons.join('\n')}`);
    const list = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
    const manifest = JSON.parse(list.find((e) => e.path === 'manifest.json').data.toString('utf8'));
    manifest.resources.timeout_seconds = 300;
    manifest.resources.max_concurrency = Math.min(manifest.resources.max_concurrency, 100);
    list.find((e) => e.path === 'manifest.json').data = Buffer.from(JSON.stringify(manifest));
    result = inspectWithApp(writeZip(list));
    assert.equal(result.valid, true, `the app still refuses: ${result.reasons.join('\n')}`);
  }
  assert.equal(result.manifest.runtime.entrypoint, 'node server.js');
});

// ------------------------------------------------------------------ sharing (GAME-S3)
const FORMAT = 'tg-edu-runner-map/v1';
const SHARE_ID = 'ab'.repeat(32);
const sharedData = (extra = {}) => ({ format: FORMAT, title: '나눔 맵', description: '설명', gradeLevel: '초등 5~6학년', subject: '수학', tags: ['분수'], license: 'CC-BY',
  rules: { timeLimit: 9, speed: 'SLOW', maxLives: 2, theme: 'SPACE', shuffle: true },
  questions: [{ statement: '1/2 + 1/2 = 1', correctAnswer: 'O', explanation: '합이 1' }, { statement: '1/2 > 1', correctAnswer: 'X', explanation: '' }], ...extra });

test('edu-runner export: only my own map, only for a teacher, and nothing that points to a person, a class or a place', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher('c1', 'run-1', 'teacher-1');
  const other = teacher('c1', 'run-1', 'teacher-2');
  const saved = (await call(game, t, 'POST', '/api/maps', { ...ONE_QUESTION, shareSlug: 'MYSLUG', isPublic: true })).json();
  const sample = (await call(game, t, 'GET', '/api/maps')).json().find((m) => m.mine === false);
  const out = await call(game, t, 'GET', `/api/maps/${saved.id}/export`);
  assert.equal(out.status, 200);
  const data = out.json();
  assert.deepEqual(Object.keys(data).sort(), ['description', 'format', 'gradeLevel', 'license', 'questions', 'rules', 'subject', 'tags', 'title']);
  assert.equal(data.format, FORMAT);
  assert.deepEqual(data.questions, [{ statement: '지구는 둥글다.', correctAnswer: 'O', explanation: '둥근 모양입니다.' }]);
  assert.deepEqual(Object.keys(data.rules).sort(), ['chaser', 'gaps', 'keepGoing', 'maxLives', 'shuffle', 'speed', 'theme', 'timeLimit', 'waitAtGate']);
  const flat = JSON.stringify(data);
  for (const secret of [saved.id, 'teacher-1', '김은지', 'c1', 'MYSLUG', saved.createdAt, 'authorId', 'authorName', 'playCount', 'forkCount', 'isPublic', 'forkedFromId', 'sharedFrom']) {
    assert.ok(!flat.includes(secret), `the export has no ${secret}`);
  }
  assert.equal((await call(game, other, 'GET', `/api/maps/${saved.id}/export`)).status, 404, 'not someone else\'s map');
  assert.equal((await call(game, t, 'GET', `/api/maps/${sample.id}/export`)).status, 404, 'not a sample map');
  assert.equal((await call(game, t, 'GET', '/api/maps/nothing/export')).status, 404);
  assert.equal((await call(game, t, 'POST', `/api/maps/${saved.id}/export`, {})).status, 405);
  assert.equal((await call(game, student(1), 'GET', `/api/maps/${saved.id}/export`)).status, 403);
  assert.equal((await http(`${game.url}/api/maps/${saved.id}/export`)).status, 403, 'no context, no answer');
  game.stop();
});

test('edu-runner import: same checks as a save, unknown fields dropped, an independent copy that says where it came from', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher('c1', 'run-1', 'teacher-2');
  const hostile = sharedData({
    title: `<script>alert(1)</script>${'가'.repeat(35)}`, id: 'stolen-id', authorId: 'teacher-1', authorName: '남', playCount: 99, forkCount: 9, isPublic: true, shareSlug: 'TAKEN', createdAt: '2001-01-01T00:00:00Z',
    allowFork: false, sharedFrom: { id: 'x', authorName: 'y' }, forkedFromId: 'elsewhere', extra: { deep: 1 },
    questions: [{ id: 'q-stolen', statement: '<img src=x onerror=alert(1)>', correctAnswer: 'o', explanation: 'e'.repeat(200), junk: 1 }, 'text', null],
  });
  // what a save refuses, an import refuses too (and nothing is added)
  for (const [bad, re] of [[{ title: 'ㄱ'.repeat(61) }, /제목/], [{ questions: [{ statement: '문항', correctAnswer: 'maybe' }] }, /정답은 O 또는 X/], [{ questions: [{ statement: '문항', correctAnswer: 'O', explanation: 'e'.repeat(201) }] }, /해설이 200자/]]) {
    const r = await call(game, t, 'POST', '/api/maps/import', { data: { ...hostile, ...bad }, source: { id: SHARE_ID } });
    assert.equal(r.status, 400, JSON.stringify(bad).slice(0, 60));
    assert.match(r.json().error, re);
  }
  const res = await call(game, t, 'POST', '/api/maps/import', { data: hostile, source: { id: SHARE_ID, author_name: `${'박'.repeat(60)}\u0007`, secret: 1 } });
  assert.equal(res.status, 200, res.text);
  const map = res.json();
  assert.notEqual(map.id, 'stolen-id');
  assert.equal(map.mine, true);
  assert.equal(map.authorName, '김은지 선생님', 'the author is the importing teacher (the display name of the context)');
  assert.equal(map.mine, true);
  assert.equal(map.playCount, 0);
  assert.equal(['forkCount', 'isPublic', 'shareSlug'].some((k) => k in map), false);
  assert.equal(map.forkedFromId, null);
  assert.notEqual(map.createdAt, '2001-01-01T00:00:00Z');
  assert.equal(Array.from(map.title).length, 60, 'a title of exactly 60 characters is kept whole');
  assert.match(map.title, /^<script>/, 'kept as text (the screens escape it)');
  assert.equal(map.questions.length, 1, 'empty and non-object questions are dropped');
  assert.notEqual(map.questions[0].id, 'q-stolen');
  assert.equal(map.questions[0].correctAnswer, 'O', 'a lower-case o is read as O');
  assert.equal(Array.from(map.questions[0].explanation).length, 200);
  assert.ok(!('extra' in map) && !('junk' in map.questions[0]));
  assert.deepEqual(map.sharedFrom, { id: SHARE_ID, authorName: '박'.repeat(40) });
  assert.equal(JSON.stringify(map).includes('secret'), false);
  assert.deepEqual((await call(game, t, 'GET', '/api/maps?mine=1')).json().map((m) => m.id), [map.id]);

  // independent: change one, the other stays
  const second = (await call(game, t, 'POST', '/api/maps/import', { data: sharedData(), source: { id: SHARE_ID, author_name: '박 선생님' } })).json();
  assert.notEqual(second.id, map.id);
  await call(game, t, 'PUT', `/api/maps/${second.id}`, { ...second, title: '고친 제목', questions: [{ statement: '새 문항', correctAnswer: 'X', explanation: '' }] });
  assert.equal((await call(game, t, 'GET', `/api/maps/${second.id}`)).json().sharedFrom.id, SHARE_ID, 'the origin note survives an edit');
  assert.equal((await call(game, t, 'GET', `/api/maps/${map.id}`)).json().title, map.title, 'the first copy did not change');
  await call(game, t, 'DELETE', `/api/maps/${second.id}`);
  assert.equal((await call(game, t, 'GET', `/api/maps/${map.id}`)).status, 200, 'deleting one copy leaves the other');
  game.stop();
});

test('edu-runner import: format, source, size and count limits are checked on the server', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const post = (body) => call(game, t, 'POST', '/api/maps/import', body);
  assert.equal((await post({ data: sharedData({ format: 'other/v1' }) })).status, 400, 'other format');
  assert.equal((await post({ data: { ...sharedData(), format: undefined } })).status, 400, 'no format');
  assert.equal((await post({ data: [] })).status, 400);
  assert.equal((await post({ data: 'text' })).status, 400);
  assert.equal((await post({})).status, 400);
  assert.equal((await post([])).status, 400);
  assert.equal((await post({ data: sharedData({ questions: [] }) })).status, 400, 'a map needs a question');
  assert.equal((await post({ data: sharedData({ questions: [{ statement: '  ', correctAnswer: 'O' }] }) })).status, 400);
  const many = (n) => Array.from({ length: n }, (_, i) => ({ statement: `문제 ${i + 1}`, correctAnswer: 'O', explanation: '' }));
  assert.equal((await post({ data: sharedData({ questions: many(60) }) })).status, 200, '60 questions fit');
  assert.equal((await post({ data: sharedData({ questions: many(61) }) })).status, 400, '61 do not');
  assert.equal((await post({ data: sharedData({ questions: many(500) }) })).status, 400);
  assert.equal((await post({ data: sharedData(), source: { id: 'not-an-id' } })).status, 400, 'a bad share id');
  assert.equal((await post({ data: sharedData(), source: { id: SHARE_ID.toUpperCase() } })).status, 400);
  const without = await post({ data: sharedData() });
  assert.equal(without.status, 200);
  assert.equal(without.json().sharedFrom, null, 'no source: no origin note');
  const long = await post({ data: sharedData({ questions: many(60).map((q) => ({ ...q, statement: 'x'.repeat(2000) })) }) });
  assert.equal(long.status, 400, 'a statement over 200 characters is refused (never cut), like an ordinary save');
  assert.match(long.json().error, /1번 문항의 지문이 200자/);
  assert.equal((await post({ data: sharedData({ pad: 'x'.repeat(256 * 1024) }) })).status, 413, 'a body over 256KB');
  // the class holds 100 maps (the 2 samples count)
  let count = (await call(game, t, 'GET', '/api/maps')).json().length;
  while (count < 100) { assert.equal((await post({ data: sharedData({ title: `맵 ${count}` }) })).status, 200); count += 1; }
  const over = await post({ data: sharedData() });
  assert.equal(over.status, 409, 'the 101st map');
  assert.match(over.json().error, /100개/);
  game.stop();
});

test('edu-runner import: the origin note goes through state export and a new run, and a tampered one is cleaned', { skip }, async () => {
  const a = await startGame();
  await restore(a, 'c1');
  const t = teacher();
  const map = (await call(a, t, 'POST', '/api/maps/import', { data: sharedData(), source: { id: SHARE_ID, author_name: '박 선생님' } })).json();
  const exported = (await http(`${a.url}/__thinkgrow/state?class_id=c1`)).json();
  await a.stop();
  const b = await startGame();
  await restore(b, 'c1', exported.state);
  const back = (await call(b, t, 'GET', `/api/maps/${map.id}`)).json();
  assert.deepEqual(back.sharedFrom, { id: SHARE_ID, authorName: '박 선생님' });
  assert.equal(back.questions.length, 2);
  const reopened = teacher('c1', 'run-2');
  assert.deepEqual((await call(b, reopened, 'GET', `/api/maps/${map.id}`)).json().sharedFrom, { id: SHARE_ID, authorName: '박 선생님' }, 'a new run keeps the class\'s maps');
  const tampered = JSON.parse(JSON.stringify(exported.state));
  tampered.data.maps.find((m) => m.id === map.id).sharedFrom = { id: '<b>', authorName: 'x' };
  const c = await startGame();
  await restore(c, 'c1', tampered);
  assert.equal((await call(c, t, 'GET', `/api/maps/${map.id}`)).json().sharedFrom, null);
  b.stop(); c.stop();
});

// ------------------------------------------------------------------ no answer, ready, who is in a new lesson, history
test('edu-runner: the middle lane is no answer; "ready" per connection; a new lesson drops students who left; finished lessons are kept', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  const TWO = { ...ONE_QUESTION, title: '두 문제', questions: [{ statement: '1은 홀수이다.', correctAnswer: 'O', explanation: '' }, { statement: '2는 홀수이다.', correctAnswer: 'X', explanation: '' }] };
  const map = await openLesson(game, t, TWO);
  const host = await openSocket(game, t, 'websocket');
  await ask(host, 'host:join');
  const s1 = await openSocket(game, student(1));
  const s2 = await openSocket(game, student(2));
  await ask(s1, 'room:join');
  await ask(s2, 'room:join');

  // ready: what this connection said; a new connection asks again
  assert.equal((await ask(s1, 'player:ready')).ok, true);
  let snap = (await ask(host, 'host:join')).snapshot;
  assert.deepEqual(snap.students.map((x) => [x.nickname, x.ready]).sort(), [['학생1', true], ['학생2', false]]);
  assert.match((await ask(host, 'player:ready')).error, /학생/, 'only a student');
  s1.disconnect();
  const s1b = await openSocket(game, student(1));
  await ask(s1b, 'room:join');
  snap = (await ask(host, 'host:join')).snapshot;
  assert.equal(snap.students.find((x) => x.nickname === '학생1').ready, false);

  // the middle lane: choice null = no answer (not correct); a missing choice is still refused
  const started = new Promise((resolve) => s1b.once('game:started', resolve));
  assert.equal((await ask(host, 'game:start_signal')).ok, true);
  const payload = await started;
  const course = Rules.courseFor({ rules: payload.rules, questions: payload.questions }, payload.seed);
  // the answers are not sent before a gate (a student could read them in the browser's tools)
  assert.deepEqual(payload.questions.map((q) => Object.keys(q).sort()), [['id', 'order', 'statement'], ['id', 'order', 'statement']]);
  assert.equal(JSON.stringify(payload).includes('correctAnswer'), false);
  const fastest = (d) => Math.ceil((d / (course.base * 1.4 * 1.55)) * 1000) + 50;
  await sleep(Rules.COUNTDOWN_MS + 600 + fastest(course.gateDist[0]));
  const at = { timeMs: fastest(course.gateDist[0]), distance: course.gateDist[0] };
  const none = await ask(s1b, 'player:passed_gate', { qIndex: 0, choice: null, ...at });
  assert.equal(none.ok, true, JSON.stringify(none));
  assert.deepEqual([none.progress.answers[0].choice, none.progress.answers[0].isCorrect, none.progress.combo], [null, false, 0]);
  assert.deepEqual(none.reveal, { correctAnswer: 'O', explanation: '' }, 'the answer of the gate just passed comes back with it');
  assert.equal(none.progress.review, null, 'not the other answers while the run goes on');
  assert.match((await ask(s2, 'player:passed_gate', { qIndex: 0, ...at })).error, /답/);
  assert.equal((await ask(s2, 'player:passed_gate', { qIndex: 0, choice: 'O', ...at })).ok, true);
  snap = (await ask(host, 'host:join')).snapshot;
  assert.deepEqual([snap.stats[0].answered, snap.stats[0].correct, snap.stats[0].noAnswer, snap.stats[0].rate], [2, 1, 1, 50]);

  // the end saves the lesson; it is listed, readable, by name only, teacher only; the students get every answer
  const ended = new Promise((resolve) => s1b.once('game:ended', resolve));
  await ask(host, 'game:end');
  assert.deepEqual((await ended).progress.review.map((r) => r.correctAnswer), ['O', 'X']);
  snap = (await ask(host, 'host:join')).snapshot;
  assert.ok(snap.historyId);
  const list = (await call(game, t, 'GET', '/api/history')).json();
  assert.deepEqual(list.map((h) => [h.id, h.title, h.studentCount, h.total]), [[snap.historyId, '두 문제', 2, 2]]);
  const saved = (await call(game, t, 'GET', `/api/history/${list[0].id}`)).json();
  assert.equal(saved.status, 'FINISHED');
  assert.deepEqual(saved.students.find((x) => x.nickname === '학생1').answers, [{ choice: null, isCorrect: false }]);
  assert.deepEqual(saved.stats.map((x) => [x.answered, x.correct, x.noAnswer]), [[2, 1, 1], [0, 0, 0]]);
  assert.equal(JSON.stringify(saved).includes('student-c1-'), false, 'students are kept by name, not by their id');
  assert.equal((await call(game, student(1), 'GET', '/api/history')).status, 403);

  // the history goes through saved state into a fresh process unchanged
  const exported = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json().state;
  const game2 = await startGame();
  await restore(game2, 'c1', exported);
  assert.deepEqual((await call(game2, t, 'GET', '/api/history')).json(), list);
  assert.deepEqual((await call(game2, t, 'GET', `/api/history/${list[0].id}`)).json(), saved);
  game2.stop();

  // a new lesson: the saved results stay; the student who left is not in it; start needs someone who is here
  s2.disconnect();
  await waitUntil(async () => (await ask(host, 'host:join')).snapshot.students.filter((x) => x.connected).length === 1, { message: 'student 2 gone' });
  assert.equal((await call(game, t, 'POST', '/api/rooms', { mapId: map.id })).status, 200);
  snap = (await ask(host, 'host:join')).snapshot;
  assert.deepEqual(snap.students.map((x) => [x.nickname, x.score]), [['학생1', 0]]);
  assert.equal(snap.historyId, null);
  assert.equal((await call(game, t, 'GET', '/api/history')).json().length, 1);
  s1b.disconnect();
  await waitUntil(async () => (await ask(host, 'host:join')).snapshot.students.every((x) => !x.connected), { message: 'student 1 gone' });
  assert.match((await ask(host, 'game:start_signal')).error, /접속한 학생이 없습니다/);

  // a room reopened while a lesson runs keeps that lesson's results
  const s3 = await openSocket(game, student(3));
  await ask(s3, 'room:join');
  assert.equal((await ask(host, 'game:start_signal')).ok, true);
  const t2 = teacher('c1', 'run-2');
  const after = (await call(game, t2, 'GET', '/api/history')).json();
  assert.equal(after.length, 2, 'the running lesson was saved when the room was reopened');
  assert.equal((await call(game, t2, 'GET', `/api/history/${after[0].id}`)).json().students[0].endReason, 'stopped');

  // a deleted saved lesson stays deleted, also after the state is restored and a new lesson is opened
  assert.equal((await call(game, t2, 'POST', '/api/rooms', { mapId: map.id })).status, 200, 'the reopened room has no lesson yet');
  const run2Host = await openSocket(game, t2);
  await ask(run2Host, 'host:join');
  const s4 = await openSocket(game, ctxOf('student', 'student-c1-4', 'c1', 'run-2', '학생4'));
  await ask(s4, 'room:join');
  assert.equal((await ask(run2Host, 'game:start_signal')).ok, true);
  await ask(run2Host, 'game:end');
  const ended3 = (await call(game, t2, 'GET', '/api/history')).json();
  assert.equal(ended3.length, 3);
  assert.equal((await call(game, t2, 'DELETE', `/api/history/${ended3[0].id}`)).status, 200);
  assert.equal((await ask(run2Host, 'host:join')).snapshot.historyId, null, 'the dashboard does not point at the deleted copy');
  const st3 = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json().state;
  const game3 = await startGame();
  await restore(game3, 'c1', st3);
  assert.equal((await call(game3, t2, 'POST', '/api/rooms', { mapId: map.id })).status, 200);
  assert.deepEqual((await call(game3, t2, 'GET', '/api/history')).json().map((h) => h.id), ended3.slice(1).map((h) => h.id), 'not saved again');
  game3.stop();
  s4.disconnect(); run2Host.disconnect();

  // a broken %-escape is a 404, not a server error; delete
  assert.equal((await call(game, t2, 'GET', '/api/history/%E0%A4%A')).status, 404);
  assert.equal((await call(game, t2, 'GET', '/api/maps/%E0%A4%A')).status, 404);
  assert.equal((await call(game, t2, 'DELETE', `/api/history/${after[1].id}`)).status, 200);
  assert.deepEqual((await call(game, t2, 'GET', '/api/history')).json().map((h) => h.id), [ended3[1].id], 'only the one saved when the room was reopened is left');
  game.stop();
});

test('edu-runner: a lesson saved before course seeds (whole course, no seed) still comes back and sends its course', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  await openLesson(game, t);
  const s = await openSocket(game, student(1));
  await ask(s, 'room:join');
  const state = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json().state;
  const { lesson } = state.data;
  const course = Rules.courseFor(lesson.map, lesson.seed);
  course.gateDist[0] += 3; // a course that is not the one of any seed, as an old save would carry
  state.data.lesson = { ...lesson, seed: undefined, course };
  const old = await startGame();
  assert.equal((await restore(old, 'c1', state)).status, 204);
  const s2 = await openSocket(old, student(1));
  const back = await ask(s2, 'room:join');
  assert.equal(back.game.seed, undefined);
  assert.deepEqual(back.game.course.gateDist, course.gateDist, 'the saved course itself');
  s.disconnect(); s2.disconnect();
  game.stop(); old.stop();
});

test('edu-runner: a full lobby gives the place of a student who left to a new one; a full class with everyone there is refused', { skip }, async () => {
  const game = await startGame();
  await restore(game, 'c1');
  const t = teacher();
  await openLesson(game, t);
  const socks = [];
  for (let n = 1; n <= 70; n++) {
    const s = await openSocket(game, student(n));
    assert.equal((await ask(s, 'room:join')).ok, true, `student ${n}`);
    socks.push(s);
  }
  const host = await openSocket(game, t);
  socks[0].disconnect();
  await waitUntil(async () => (await ask(host, 'host:join')).snapshot.students.some((x) => !x.connected), { message: 'student 1 gone' });
  const late = await openSocket(game, student(71));
  assert.equal((await ask(late, 'room:join')).ok, true, 'the place of student 1');
  const snap = (await ask(host, 'host:join')).snapshot;
  assert.equal(snap.students.length, 70);
  assert.equal(snap.students.some((x) => x.nickname === '학생1'), false);
  const over = await openSocket(game, student(72));
  assert.match((await ask(over, 'room:join')).error, /가득/);
});
