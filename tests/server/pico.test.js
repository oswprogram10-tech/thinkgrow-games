// tg-pico (피코) as a server game, without a browser: the packaged game is unpacked into a temp
// folder and run as its own process (like the gateway does), then driven with hand-made context
// headers and WebSocket clients: identity, roles, groups, classes, runs, custom maps, results, state keeping.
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

const GAME = join(ROOT, 'server-games', 'tg-pico');
const built = buildServerPackage(GAME);
const entries = built.ok ? readZip(built.zip) : [];

const cleanups = [];
after(async () => { for (const fn of cleanups.reverse()) await fn(); });

function unpack() {
  const dir = mkdtempSync(join(tmpdir(), 'tg-pico-'));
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
  await waitUntil(async () => (await http(`${game.url}/api/health`)).status === 200, { message: 'game health', timeout: 40000 });
  return game;
}

const ctxHeader = (role, actor, klass = 'c1', run = 'run-1', name = actor) => ({
  'x-thinkgrow-context': Buffer.from(JSON.stringify({
    actor_id: actor, role, game_id: 'tg-pico', class_id: klass, room_code: 'R1', run_id: run, version: '1.0.0', display_name: name,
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
  w.until = async (event, { timeout = 5000, from = at } = {}) => {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const i = seen.findIndex((m, idx) => idx >= from && m.event === event);
      if (i >= 0) { at = i + 1; return seen[i]; }
      await sleep(15);
    }
    throw new Error(`no ${event} message; saw ${JSON.stringify(seen.slice(from).map((m) => m.event))}`);
  };
  w.quiet = async (event, ms = 300) => { const from = seen.length; await sleep(ms); return !seen.slice(from).some((m) => m.event === event); };
  w.mark = () => { at = seen.length; };
  w.say = (obj) => w.send(JSON.stringify(obj));
  return w;
}

const teacherOf = async (game, klass = 'c1', run = 'run-1') => {
  const t = await connect(game, '/ws/teacher', ctxHeader('teacher', 'teacher-1', klass, run, '김은지 선생님'));
  t.say({ event: 'REGISTER_TEACHER_DASHBOARD' });
  t.init = await t.until('INIT_DASHBOARD_STATE');
  return t;
};
const studentOf = (game, n, klass = 'c1', run = 'run-1', name = `학생${n}`) => connect(game, '/ws/student', ctxHeader('student', `student-${klass}-${n}`, klass, run, name));
/** The screen says hello; with `group` it also picks the group. */
async function hello(w, group) {
  w.say({ event: 'STUDENT_HELLO' });
  const ok = await w.until('HELLO_OK');
  if (group) { w.say({ event: 'JOIN_GROUP_REQUEST', groupId: group }); await w.until('JOIN_GROUP_SUCCESS'); }
  return ok;
}
const view = async (t) => { t.mark(); t.say({ event: 'REGISTER_TEACHER_DASHBOARD' }); return (await t.until('INIT_DASHBOARD_STATE')); };

// ------------------------------------------------------------------ package
test('pico: the package is built, identical when built twice, has no dependency and no ws module', () => {
  assert.equal(built.ok, true, (built.errors || []).join('\n'));
  assert.equal(buildServerPackage(GAME).zip.equals(built.zip), true, 'same input, same zip');
  const paths = entries.map((e) => e.path);
  for (const p of ['manifest.json', 'server.js', 'package.json', 'package-lock.json', 'public/student/index.html', 'public/teacher/index.html', 'public/teacher/studio.html', 'kit/ws.js']) {
    assert.ok(paths.includes(p), `${p} is in the zip`);
  }
  assert.equal(paths.some((p) => p.startsWith('node_modules/')), false);
  const pkg = JSON.parse(entries.find((e) => e.path === 'package.json').data.toString('utf8'));
  assert.equal(pkg.dependencies, undefined, 'no dependencies: the ws module became kit/ws');
  assert.equal(pkg.type, undefined);
  const lock = JSON.parse(entries.find((e) => e.path === 'package-lock.json').data.toString('utf8'));
  assert.deepEqual(Object.keys(lock.packages), ['']);
  const server = entries.find((e) => e.path === 'server.js').data.toString('utf8');
  assert.match(server, /require\('\.\/kit\/ws'\)/);
  assert.doesNotMatch(server, /require\('ws'\)|classroom_security|engine_state|networkInterfaces|CLASSROOM_TLS|\/api\/results/);
  const manifest = JSON.parse(entries.find((e) => e.path === 'manifest.json').data.toString('utf8'));
  assert.equal(manifest.id, 'tg-pico');
  assert.deepEqual(manifest.transports, ['http', 'websocket']);
  assert.deepEqual(manifest.ui, { modals: false, pointer_lock: false, fullscreen: false, downloads: true }, 'only the download is asked for');
  assert.equal(manifest.permissions.identity, 'display_name');
  assert.equal(manifest.storage.persists_data, true);
  const text = entries.filter((e) => /\.(html|js|css)$/.test(e.path) && e.path.startsWith('public/')).map((e) => `${e.path}\n${e.data.toString('utf8')}`).join('\n');
  assert.doesNotMatch(text, /https?:\/\/(?!www\.w3\.org)/, 'no external address in the pages');
  assert.doesNotMatch(text, /localStorage|sessionStorage|indexedDB|document\.cookie|\balert\(|\bconfirm\(|\bprompt\(|document\.write|qrcode|QRCode|\/api\/status|:5000|location\.host|requestPointerLock|requestFullscreen|clipboard|joinCode|접속 코드/i);
  // the elementary-only app: no middle or high school choices
  assert.doesNotMatch(text, /중학|고등|중[123]학년|고[123]/);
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
test('pico: the app\'s own package inspection accepts the zip (only the GAME-V1 limits may differ)', { skip: appSkip }, () => {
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
test('pico: health needs no header; everything else without a context is 403, WebSocket too; 503 until the state is back', async () => {
  game = await startGame(unpack());
  assert.equal((await ask(game, '/api/health')).status, 200);
  assert.equal((await ask(game, '/')).status, 403);
  assert.equal((await ask(game, '/api/maps')).status, 403);
  assert.equal((await ask(game, '/api/report/csv')).status, 403);
  assert.equal((await ask(game, '/ws/student')).status, 403);
  assert.equal((await ask(game, '/', { 'x-thinkgrow-context': 'not-json' })).status, 403);
  assert.equal((await connect(game, '/ws/student', {})).refused, 403);
  assert.equal((await connect(game, '/ws/teacher', {})).refused, 403);
  assert.equal((await ask(game, '/', ctxHeader('student', 's1'))).status, 503);
  assert.equal((await connect(game, '/ws/student', ctxHeader('student', 's1'))).refused, 503);
  for (const klass of ['c1', 'c2']) assert.equal((await restore(game, klass)).status, 204);
});

test('pico: pages come from the caller\'s role (the studio is the teacher\'s); no status polling endpoint; routes match the role', async () => {
  const student = ctxHeader('student', 's1');
  const teacher = ctxHeader('teacher', 't1');
  const sp = await ask(game, '/', student);
  assert.equal(sp.status, 200);
  assert.match(sp.text, /gameCanvas/);
  assert.doesNotMatch(sp.text, /groupsContainer/);
  const tp = await ask(game, '/', teacher);
  assert.match(tp.text, /groupsContainer/);
  assert.equal((await ask(game, '/studio.html', teacher)).status, 200);
  assert.equal((await ask(game, '/studio.html', student)).status, 404, 'the student cannot read the studio');
  for (const h of [student, teacher]) {
    assert.equal((await ask(game, '/tg-client.js', h)).status, 200);
    assert.equal((await ask(game, '/../server.js', h)).status === 200, false);
    assert.equal((await ask(game, '/api/status', h)).status, 404, 'no status endpoint to poll');
  }
  assert.equal((await connect(game, '/ws/teacher', student)).refused, 403, 'a student cannot open the teacher WebSocket');
  assert.equal((await connect(game, '/ws/student', teacher)).refused, 403, 'a teacher is not a player');
  assert.equal((await connect(game, '/ws/other', student)).refused, 404);
});

test('pico: a student cannot use teacher actions (start, pause, end, hint, open door, config) or the teacher HTTP routes', async () => {
  const t = await teacherOf(game, 'c2');
  const s = await studentOf(game, 1, 'c2', 'run-1', '김하늘');
  const s2 = await studentOf(game, 2, 'c2', 'run-1', '이서준');
  await hello(s, 1);
  await hello(s2, 1);
  const before = JSON.stringify((await view(t)).sessionState);
  for (const msg of [
    { event: 'START_STAGE_COMMAND', groupId: 0 }, { event: 'PAUSE_STAGE_COMMAND', groupId: 0 }, { event: 'END_GROUP_SESSION', groupId: 1 },
    { event: 'TEACHER_INTERVENE', groupId: 1, action: 'SEND_HINT', message: '가짜 힌트' },
    { event: 'TEACHER_INTERVENE', groupId: 1, action: 'FORCE_OPEN_DOOR' },
    { event: 'SET_STAGE_SET', stages: [{ problem: 'hack' }] }, { event: 'REGISTER_TEACHER_DASHBOARD' },
  ]) {
    s.mark();
    s.say(msg);
    assert.equal((await s.until('ERROR')).code, 'teacher_only', msg.event);
  }
  assert.equal(await s2.quiet('TEACHER_COMMAND'), true, 'no hint reached the group');
  assert.equal(await s2.quiet('STAGE_START_SIGNAL'), true);
  assert.equal(JSON.stringify((await view(t)).sessionState), before, 'nothing changed');
  const student = ctxHeader('student', 'student-c2-1', 'c2');
  assert.equal((await ask(game, '/api/maps', student)).status, 403);
  assert.equal((await ask(game, '/api/maps', student, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: {} })).status, 403);
  assert.equal((await ask(game, '/api/report/csv', student)).status, 403);
  assert.equal((await ask(game, '/api/maps/abc', student, { method: 'DELETE' })).status, 403);
  t.close(); s.close(); s2.close();
});

// ------------------------------------------------------------------ groups, results, classes
/** A tiny stage for the tests: start at x=2, a wall at x=7, the exit at x=6 (no sockets): walking right clears it. */
const walkMap = (title = '걸어서 탈출') => {
  const grid = Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, (_, c) => (r === 17 || (r === 16 && c === 7) ? 1 : 0)));
  return { title, subject: 'CUSTOM', time_limit: 60, grid, entities: { playersSpawn: { x: 2, y: 16 }, exitDoor: { x: 6, y: 16 }, switches: [], doors: [], sockets: [], blocks: [] } };
};
const walkRight = (...ws) => { for (const w of ws) w.say({ event: 'INPUT', left: false, right: true, jump: false }); };

test('pico: groups; two students with the same name are two people; groups and classes never affect each other', async () => {
  const t = await teacherOf(game, 'c1');
  // stage 1 of this class is a short walk (the built-in stage needs real play); the map is removed at the end
  const up = await ask(game, '/api/maps', ctxHeader('teacher', 'teacher-1'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: walkMap() });
  assert.equal(up.status, 201);
  const walkId = up.json().map.id;
  t.mark();
  t.say({ event: 'SET_STAGE_SET', mapIds: [walkId, 'no-such-map'] });
  assert.deepEqual((await t.until('SESSION_CONFIG_CHANGED')).stageSet, [{ mapId: walkId }], 'unknown map ids are dropped');
  assert.equal(t.init.sessionState.totalGroups, 6);
  assert.equal(Object.keys(t.init.sessionState.groups).length, 6);
  assert.equal('subject' in t.init.sessionState, false, 'no subject setting: the stage set says what is played');
  const a = await studentOf(game, 1, 'c1', 'run-1', '김하늘');
  const b = await studentOf(game, 2, 'c1', 'run-1', '김하늘'); // same name, another person
  const c = await studentOf(game, 3, 'c1', 'run-1', '이서준');
  const other = await studentOf(game, 1, 'c2', 'run-1', '다른반');
  const ok = await hello(a);
  assert.equal(ok.studentName, '김하늘', 'the name comes from the identity');
  assert.equal(ok.hasGroup, false);
  assert.equal(ok.run_id, 'run-1');
  assert.deepEqual(ok.closedGroups, []);
  a.say({ event: 'JOIN_GROUP_REQUEST', groupId: 1 });
  const joined = await a.until('JOIN_GROUP_SUCCESS');
  assert.equal(joined.groupId, 1);
  assert.deepEqual(joined.members.map((m) => m.name), ['김하늘']);
  assert.ok(joined.members.every((m) => !('id' in m)), 'students are not told other people\'s ids');
  await hello(b, 1);
  assert.deepEqual((await a.until('NEW_PLAYER_JOINED')).members.map((m) => m.name), ['김하늘', '김하늘'], 'both same-name students are in the group');
  await hello(c, 2);
  await hello(other, 1);
  const state = (await view(t)).sessionState;
  assert.deepEqual(state.groups[1].members.map((m) => m.name), ['김하늘', '김하늘']);
  assert.deepEqual(state.groups[2].members.map((m) => m.name), ['이서준']);
  assert.deepEqual(state.groups[3].members, []);
  // bad groups are refused
  for (const groupId of [0, 7, 'x', null]) {
    c.mark();
    c.say({ event: 'JOIN_GROUP_REQUEST', groupId });
    await c.until('JOIN_GROUP_REJECTED');
  }
  // start group 1 only
  c.mark(); b.mark(); other.mark();
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const start = await a.until('STAGE_START_SIGNAL');
  assert.deepEqual({ stageId: start.stageId, resume: start.resume, elapsedSeconds: start.elapsedSeconds }, { stageId: 1, resume: false, elapsedSeconds: 0 });
  assert.equal(start.map.title, '걸어서 탈출');
  assert.equal(start.you, 0, 'one character each: the first one in the group is slot 0');
  assert.deepEqual(Object.values(start.roster).map((r) => r.name), ['김하늘', '김하늘']);
  assert.equal(start.snapshot.p.length, 2);
  assert.equal((await b.until('STAGE_START_SIGNAL')).you, 1);
  const snap = await a.until('SNAPSHOT');
  assert.equal(snap.stageId, 1);
  assert.equal(await c.quiet('SNAPSHOT'), true, 'group 2 gets no board');
  assert.equal(await c.quiet('STAGE_START_SIGNAL'), true, 'group 2 was not started');
  assert.equal(await other.quiet('STAGE_START_SIGNAL'), true, 'class c2 was not started');
  assert.equal((await view(t)).sessionState.groups[2].status, 'WAITING');
  // a student cannot claim a clear any more (the server's board decides), in a waiting or a running group
  c.say({ event: 'STAGE_CLEARED_EVENT' });
  a.say({ event: 'STAGE_CLEARED_EVENT' });
  await sleep(300);
  const v1 = (await view(t)).sessionState;
  assert.equal(v1.groups[2].clearedStages.length, 0);
  assert.equal(v1.groups[1].clearedStages.length, 0, 'a claimed clear is not a clear');
  assert.equal(v1.groups[1].characters, 2);
  // only A walks into the exit: not cleared, B is still outside
  t.mark(); c.mark();
  walkRight(a);
  assert.equal(await t.quiet('LOG_STAGE_CLEARED', 1200), true, 'not everyone is in the exit');
  // B walks in too: the server clears the stage for the whole group
  walkRight(b);
  const log = await t.until('LOG_STAGE_CLEARED');
  assert.equal(log.groupId, 1);
  assert.equal(log.stageId, 1);
  assert.match(log.clearTimeStr, /^00:0[1-9]$/);
  const announced = await b.until('STAGE_CLEARED');
  assert.equal(announced.nextStage, 2);
  assert.equal((await a.until('STAGE_CLEARED')).stageId, 1, 'every screen of the group hears it');
  assert.equal(await c.quiet('STAGE_CLEARED'), true);
  a.say({ event: 'STAGE_CLEARED_EVENT' });
  const s2 = (await view(t)).sessionState;
  assert.equal(s2.groups[1].clearedStages.length, 1);
  assert.equal(s2.groups[1].currentStage, 2);
  assert.equal(s2.groups[1].status, 'CLEARED');
  assert.equal(s2.groups[2].currentStage, 1);
  assert.equal(s2.groups[2].clearedStages.length, 0);
  // class c2 has its own world
  const tc2 = await teacherOf(game, 'c2');
  assert.equal(tc2.init.sessionState.groups[1].clearedStages.length, 0);
  assert.ok(!JSON.stringify(tc2.init.sessionState).includes('이서준'));
  tc2.close();
  // the old position relay is gone: a student cannot put things on friends' screens
  b.mark();
  a.say({ event: 'PLAYER_POS_SYNC', x: 3, y: 4 });
  assert.equal(await b.quiet('PLAYER_POS_SYNC'), true);
  // the test map leaves (stage 2 of group 1 is then the built-in stage); the stage set forgets it
  t.mark();
  assert.equal((await ask(game, `/api/maps/${walkId}`, ctxHeader('teacher', 'teacher-1'), { method: 'DELETE' })).status, 200);
  assert.deepEqual((await view(t)).stageSet, []);
  t.close(); a.close(); b.close(); c.close(); other.close();
});

test('pico: hints are cut to 200 characters on the server, empty ones refused; the door opens only for the group', async () => {
  const t = await teacherOf(game, 'c1');
  const a = await studentOf(game, 1, 'c1', 'run-1', '김하늘');
  const c = await studentOf(game, 3, 'c1', 'run-1', '이서준');
  await hello(a);
  await hello(c);
  a.mark(); c.mark();
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'SEND_HINT', message: `가${'나'.repeat(400)}` });
  const hint = await a.until('TEACHER_COMMAND');
  assert.equal(hint.action, 'SEND_HINT');
  assert.equal(Array.from(hint.message).length, 200);
  t.mark();
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'SEND_HINT', message: '   ' });
  await t.until('ERROR');
  t.say({ event: 'TEACHER_INTERVENE', groupId: 99, action: 'FORCE_OPEN_DOOR' });
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'DELETE_EVERYTHING', message: 'x' });
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'FORCE_OPEN_DOOR' });
  const door = await a.until('TEACHER_COMMAND');
  assert.equal(door.action, 'FORCE_OPEN_DOOR');
  assert.equal(await c.quiet('TEACHER_COMMAND'), true, 'group 2 (nobody there, and c is in group 2) got nothing');
  t.close(); a.close(); c.close();
});

test('pico: pause keeps the elapsed time and start continues it; ending a group stops it, it cannot be joined again, other groups go on', async () => {
  const t = await teacherOf(game, 'c1');
  const a = await studentOf(game, 1, 'c1', 'run-1', '김하늘'); // group 1 (joined earlier in this run), now at stage 2
  const c = await studentOf(game, 3, 'c1', 'run-1', '이서준'); // group 2
  await hello(a);
  await hello(c);
  a.mark();
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  assert.equal((await a.until('STAGE_START_SIGNAL')).stageId, 2);
  await sleep(1200);
  t.say({ event: 'PAUSE_STAGE_COMMAND', groupId: 1 });
  const pause = await a.until('STAGE_PAUSE_SIGNAL');
  assert.ok(pause.elapsedSeconds >= 1 && pause.elapsedSeconds < 3, `elapsed ${pause.elapsedSeconds}`);
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const resume = await a.until('STAGE_START_SIGNAL');
  assert.equal(resume.resume, true);
  assert.ok(resume.elapsedSeconds >= 1);
  // a screen that comes back while the stage runs is put back into it, with the elapsed time
  a.close();
  const back = await studentOf(game, 1, 'c1', 'run-1', '김하늘');
  const ok = await hello(back);
  assert.equal(ok.hasGroup, true);
  const again = await back.until('JOIN_GROUP_SUCCESS');
  assert.equal(again.groupId, 1);
  assert.equal(again.status, 'IN_PROGRESS');
  const running = await back.until('STAGE_START_SIGNAL');
  assert.equal(running.resume, true);
  assert.ok(running.elapsedSeconds >= 1);
  // end group 1
  back.mark(); c.mark();
  t.say({ event: 'END_GROUP_SESSION', groupId: 1 });
  assert.match((await back.until('STAGE_END_SIGNAL')).message, /종료/);
  assert.equal(await c.quiet('STAGE_END_SIGNAL'), true, 'group 2 goes on');
  assert.equal(back.closeCode, null, 'the screen is not disconnected (it would only come back)');
  const st = (await view(t)).sessionState;
  assert.equal(st.groups[1].status, 'CLOSED');
  assert.equal(st.groups[1].isClosed, true);
  assert.deepEqual(st.groups[1].members, []);
  assert.notEqual(st.groups[2].status, 'CLOSED');
  back.say({ event: 'JOIN_GROUP_REQUEST', groupId: 1 });
  const rejected = await back.until('JOIN_GROUP_REJECTED');
  assert.equal(rejected.code, 'SESSION_CLOSED');
  assert.doesNotMatch(rejected.message, /코드/, 'no join code any more');
  const again2 = await studentOf(game, 1, 'c1', 'run-1', '김하늘');
  const ok2 = await hello(again2);
  assert.deepEqual(ok2.closedGroups, [1]);
  assert.equal(ok2.hasGroup, false, 'an ended group does not take the student back');
  // starting an ended group does nothing
  again2.mark();
  t.say({ event: 'START_STAGE_COMMAND', groupId: 0 });
  assert.equal((await view(t)).sessionState.groups[1].status, 'CLOSED');
  // 0 means everybody for END only when it is really 0
  t.say({ event: 'END_GROUP_SESSION' });
  t.say({ event: 'PAUSE_STAGE_COMMAND', groupId: 'x' });
  assert.notEqual((await view(t)).sessionState.groups[2].status, 'CLOSED', 'a missing group id does not end everybody');
  t.close(); back.close(); c.close(); again2.close();
});

test('pico: a student can pick another group; the same account on a second screen replaces the first', async () => {
  const t = await teacherOf(game, 'c1');
  const c = await studentOf(game, 3, 'c1', 'run-1', '이서준');
  await hello(c);
  c.mark();
  c.say({ event: 'LEAVE_GROUP' });
  await c.until('LEFT_GROUP');
  assert.equal((await view(t)).sessionState.groups[2].members.length, 0);
  c.say({ event: 'JOIN_GROUP_REQUEST', groupId: 3 });
  assert.equal((await c.until('JOIN_GROUP_SUCCESS')).groupId, 3);
  const twin = await studentOf(game, 3, 'c1', 'run-1', '이서준');
  const ok = await hello(twin);
  assert.equal(ok.hasGroup, true);
  await waitUntil(() => c.closeCode === 4001, { message: 'the older screen is closed with 4001' });
  const members = (await view(t)).sessionState.groups[3].members;
  assert.equal(members.length, 1, 'one person, one member');
  c.close();
  assert.equal((await view(t)).sessionState.groups[3].members.length, 1, 'the closed older screen does not remove the person');
  t.close(); twin.close();
});

test('pico: the results CSV lists every group and everybody who took part (names that look like formulas are made harmless)', async () => {
  const t = await teacherOf(game, 'c1');
  const odd = await studentOf(game, 9, 'c1', 'run-1', '=1+1');
  await hello(odd, 4);
  odd.close();
  const passer = await studentOf(game, 8, 'c1', 'run-1', '잠깐학생');
  await hello(passer, 5);
  passer.say({ event: 'LEAVE_GROUP' });
  await passer.until('LEFT_GROUP');
  passer.close();
  const res = await ask(game, '/api/report/csv', ctxHeader('teacher', 'teacher-1'));
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /text\/csv/);
  assert.match(res.headers['content-disposition'], /attachment; filename="pico_class_report_\d{4}-\d{2}-\d{2}\.csv"/, 'the file name has the date');
  const lines = res.text.replace(/^﻿/, '').trim().split('\n');
  assert.equal(lines[0], '모둠,조원 명단,클리어 스테이지 수,총 소요 시간,세부 기록');
  assert.equal(lines.length, 7, 'header and six groups');
  assert.match(lines[1], /^"1모둠","김하늘 \/ 김하늘"/);
  assert.match(lines[1], /Stage 1\(00:0\d\)/, 'the cleared stage is in the details');
  assert.match(lines[2], /이서준/, 'group 2: the student played there (start all) and left it later');
  assert.match(lines[3], /이서준/, 'the group the student is in now lists them');
  assert.doesNotMatch(lines[5], /잠깐학생/, 'someone who only looked in on group 5 (no board there) is not listed');
  assert.match(lines[4], /"'=1\+1"/, 'a formula is not left as it is');
  assert.match(lines[6], /"없음".*"기록 없음"/);
  assert.equal((await ask(game, '/api/report/csv', ctxHeader('teacher', 'teacher-1', 'c2'))).text.includes('=1+1'), false, 'class c2 has its own results');
  t.close();
});

// ------------------------------------------------------------------ custom maps
const gridOf = (fill = 0) => Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, () => (r === 17 ? 1 : fill)));
const mapOf = (title, extra = {}) => ({
  title, subject: 'MATH', time_limit: 180, grid: gridOf(),
  entities: {
    playersSpawn: { x: 3, y: 15 }, exitDoor: { x: 29, y: 15 }, switches: [{ x: 12, y: 16, linkedDoor: 0 }], doors: [{ x: 8, y: 14, h: 3, open: false }],
    sockets: [{ x: 22, y: 14, token: '5' }, { x: 23, y: 14 }], blocks: [{ text: '5', x: 5, y: 16, heavy: false }, { text: '4', x: 15, y: 16, heavy: true }],
  },
  ...extra,
});
const TEACHER = (klass = 'c1', run = 'run-1') => ctxHeader('teacher', 'teacher-1', klass, run, '김은지 선생님');
const postMap = (g, body, headers = TEACHER()) => ask(g, '/api/maps', headers, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });

test('pico: the teacher uploads maps (checked and cleaned); a bad map is refused with a reason; same title replaces; too many are refused', async () => {
  const dirty = mapOf('절벽 위의 곱셈 공장', { evil: '<script>', extra: [1] });
  dirty.entities.hack = { a: 1 };
  dirty.entities.blocks.push({ text: '5', x: 5, y: 16, heavy: true }); // same cell twice
  dirty.entities.blocks.push({ text: 'x'.repeat(100), x: 6, y: 16, heavy: 'yes', owner: 'me' });
  const ok = await postMap(game, dirty);
  assert.equal(ok.status, 201, ok.text);
  const id = ok.json().map.id;
  assert.match(id, /^[0-9a-f]+$/);
  assert.deepEqual(Object.keys(ok.json().map).sort(), ['id', 'savedAt', 'subject', 'time_limit', 'title']);
  const full = (await ask(game, `/api/maps/${id}`, TEACHER())).json().map;
  assert.equal('evil' in full, false, 'unknown fields are dropped');
  assert.equal('hack' in full.entities, false);
  assert.equal(full.entities.blocks.length, 3, 'one block per cell');
  assert.equal(full.entities.blocks[2].text.length, 20, 'texts are cut');
  assert.equal(full.entities.blocks[2].heavy, false);
  assert.equal('owner' in full.entities.blocks[2], false);
  assert.equal(full.entities.sockets[1].token, '');
  // the same title replaces
  const again = await postMap(game, mapOf('절벽 위의 곱셈 공장', { time_limit: 240 }));
  assert.equal(again.status, 200);
  assert.equal(again.json().map.id, id);
  assert.equal((await ask(game, '/api/maps', TEACHER())).json().maps.length, 1);
  // refused ones
  const refuse = async (label, body, status = 400) => {
    const r = await postMap(game, body);
    assert.equal(r.status, status, `${label}: ${r.text}`);
    if (status === 400) assert.ok(r.json().message, `${label} says why`);
  };
  await refuse('no title', mapOf(''));
  await refuse('time too short', mapOf('t', { time_limit: 5 }));
  await refuse('grid with 17 rows', mapOf('t', { grid: gridOf().slice(1) }));
  await refuse('grid row of 31 cells', mapOf('t', { grid: gridOf().map((r, i) => (i === 3 ? r.slice(1) : r)) }));
  await refuse('tile value 9', mapOf('t', { grid: gridOf().map((r, i) => (i === 3 ? r.map((v, c) => (c === 4 ? 9 : v)) : r)) }));
  await refuse('no entities', { ...mapOf('t'), entities: null });
  await refuse('spawn outside', (() => { const m = mapOf('t'); m.entities.playersSpawn = { x: 32, y: 0 }; return m; })());
  await refuse('exit missing', (() => { const m = mapOf('t'); delete m.entities.exitDoor; return m; })());
  await refuse('a block off the grid', (() => { const m = mapOf('t'); m.entities.blocks.push({ text: 'a', x: 5, y: 40 }); return m; })());
  await refuse('not a map', [1, 2, 3]);
  await refuse('not json', 'oops{');
  const tooManyBlocks = mapOf('many');
  tooManyBlocks.entities.blocks = Array.from({ length: 129 }, (_, i) => ({ text: String(i), x: i % 32, y: Math.floor(i / 32), heavy: false }));
  await refuse('129 blocks (limit 128)', tooManyBlocks);
  const maxBlocks = mapOf('max');
  maxBlocks.entities.blocks = Array.from({ length: 128 }, (_, i) => ({ text: String(i), x: i % 32, y: Math.floor(i / 32), heavy: false }));
  assert.equal((await postMap(game, maxBlocks)).status, 201, '128 blocks is allowed');
  const manyDoors = mapOf('doors');
  manyDoors.entities.doors = Array.from({ length: 65 }, (_, i) => ({ x: i % 32, y: Math.floor(i / 32) + 4, h: 2 }));
  await refuse('65 doors (limit 64)', manyDoors);
  const raw = mapOf('raw');
  raw.entities.switches = Array.from({ length: 2001 }, () => ({ x: 1, y: 1 })); // a long drag: 2001 times the same cell
  await refuse('2001 raw items', raw);
  const huge = mapOf('huge', { padding: 'x'.repeat(200 * 1024) });
  await refuse('body over 128 KB', huge, 413);
  // 20 maps at most
  for (let i = 0; i < 18; i += 1) assert.equal((await postMap(game, mapOf(`맵 ${i}`))).status, 201);
  assert.equal((await ask(game, '/api/maps', TEACHER())).json().maps.length, 20);
  const over = await postMap(game, mapOf('스물한 번째'));
  assert.equal(over.status, 409);
  assert.equal((await postMap(game, mapOf('맵 3', { time_limit: 99 }))).status, 200, 'replacing one of the 20 still works');
  // another class has none of them
  assert.deepEqual((await ask(game, '/api/maps', TEACHER('c2'))).json().maps, []);
  // delete
  const del = await ask(game, `/api/maps/${id}`, TEACHER(), { method: 'DELETE' });
  assert.equal(del.status, 200);
  assert.equal(del.json().maps.length, 19);
  assert.equal((await ask(game, `/api/maps/${id}`, TEACHER())).status, 404);
  assert.equal((await ask(game, '/api/maps/..%2f', TEACHER())).status, 404);
});

test('pico: the teacher is told when the map list changes (every teacher screen of the class)', async () => {
  const t = await teacherOf(game, 'c2');
  const t2 = await teacherOf(game, 'c2');
  t.mark(); t2.mark();
  const r = await postMap(game, mapOf('2반 맵'), TEACHER('c2'));
  assert.equal(r.status, 201);
  assert.equal((await t.until('MAPS_CHANGED')).maps.length, 1);
  assert.equal((await t2.until('MAPS_CHANGED')).maps.length, 1);
  assert.equal((await view(t)).maps[0].title, '2반 맵');
  await ask(game, `/api/maps/${r.json().map.id}`, TEACHER('c2'), { method: 'DELETE' });
  t.close(); t2.close();
});

// ------------------------------------------------------------------ state, runs
test('pico: state is exported, a new process takes it, and the classroom is the same (maps, groups, progress, results)', async () => {
  const t = await teacherOf(game, 'c1');
  t.say({ event: 'SET_STAGE_SET', stages: [{ problem: '3 + 4 = 7' }] });
  await t.until('SESSION_CONFIG_CHANGED');
  const exported = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(exported.loaded, true);
  assert.equal(exported.state.data.maps.length, 19);
  assert.ok(exported.state.data.students.length >= 3);
  const text = JSON.stringify(exported.state);
  assert.ok(!/"socket"/.test(text), 'no live connection in the saved state');
  const dir = unpack();
  const fresh = await startGame(dir);
  assert.equal((await ask(fresh, '/', ctxHeader('student', 's'))).status, 503, 'the new process waits for its state');
  assert.equal((await restore(fresh, 'c1', exported.state)).status, 204);
  const tf = await teacherOf(fresh, 'c1');
  const st = tf.init.sessionState;
  assert.deepEqual(st.stageSet, [{ problem: '3 + 4 = 7', decoys: [], timeLimit: 300 }]);
  assert.equal(tf.init.maps.length, 19);
  assert.equal(st.groups[1].status, 'CLOSED');
  assert.equal(st.groups[1].clearedStages.length, 1);
  assert.equal(st.groups[1].clearedStages[0].stageId, 1);
  assert.equal(st.groups[2].currentStage, 1);
  assert.ok(st.groups[3].members.length === 0, 'no one is connected to a new process');
  const same = (await http(`${fresh.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.deepEqual(same.state, exported.state, 'exported state of the new process equals what it took');
  // a student who comes back to the new process is put back into the group
  const s = await studentOf(fresh, 3, 'c1', 'run-1', '이서준');
  const ok = await hello(s);
  assert.equal(ok.hasGroup, true);
  assert.equal((await s.until('JOIN_GROUP_SUCCESS')).groupId, 3);
  // the CSV is the same
  assert.equal((await ask(fresh, '/api/report/csv', TEACHER())).text, (await ask(game, '/api/report/csv', TEACHER())).text);
  s.close(); tf.close(); t.close();
  await fresh.stop();
});

test('pico: a running stage is saved without changing every second, and comes back running with the elapsed time (not the time away)', async () => {
  const t = await teacherOf(game, 'c2');
  const s = await studentOf(game, 1, 'c2', 'run-1', '다른반');
  await hello(s, 2);
  t.say({ event: 'START_STAGE_COMMAND', groupId: 2 });
  await s.until('STAGE_START_SIGNAL');
  const first = (await http(`${game.url}/__thinkgrow/state?class_id=c2`)).json();
  await sleep(1300);
  const second = (await http(`${game.url}/__thinkgrow/state?class_id=c2`)).json();
  assert.equal(second.digest, first.digest, 'the saved copy does not change while a stage runs (30 s steps)');
  const g2 = first.state.data.groups[2];
  assert.equal(g2.isStarted, true);
  assert.equal(g2.stageStartTime, null);
  const fresh = await startGame(unpack());
  await restore(fresh, 'c2', first.state);
  const s2 = await studentOf(fresh, 1, 'c2', 'run-1', '다른반');
  await hello(s2);
  await s2.until('JOIN_GROUP_SUCCESS');
  const running = await s2.until('STAGE_START_SIGNAL');
  assert.equal(running.resume, true);
  assert.ok(running.elapsedSeconds < 5);
  s.close(); s2.close(); t.close();
  await fresh.stop();
});

test('pico: reopening the room (new run_id) starts a new run: groups, progress and results are gone; the maps and the lesson setting stay', async () => {
  const oldTeacher = await teacherOf(game, 'c1', 'run-1');
  const oldStudent = await studentOf(game, 3, 'c1', 'run-1', '이서준');
  await hello(oldStudent);
  const t = await teacherOf(game, 'c1', 'run-2');
  const { sessionState: st, maps } = t.init;
  assert.deepEqual(Object.values(st.groups).map((g) => [g.status, g.currentStage, g.clearedStages.length, g.members.length, g.isClosed]), Array(6).fill(['WAITING', 1, 0, 0, false]));
  assert.equal(maps.length, 19, 'the class\'s maps carry over');
  assert.deepEqual(st.stageSet, [{ problem: '3 + 4 = 7', decoys: [], timeLimit: 300 }], 'the lesson setting (the stage set) carries over');
  await waitUntil(() => oldTeacher.closeCode === 1001 && oldStudent.closeCode === 1001, { message: 'sockets of the old run are closed' });
  const s = await studentOf(game, 3, 'c1', 'run-2', '이서준');
  const ok = await hello(s);
  assert.equal(ok.run_id, 'run-2');
  assert.equal(ok.hasGroup, false, 'a new run: the student picks a group again');
  assert.deepEqual(ok.closedGroups, []);
  const csv = (await ask(game, '/api/report/csv', TEACHER('c1', 'run-2'))).text;
  assert.ok(!csv.includes('이서준'), 'the results of the old run are not in the new one');
  assert.equal((await ask(game, '/api/maps', TEACHER('c1', 'run-2'))).json().maps.length, 19);
  const exported = (await http(`${game.url}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(exported.state.run_id, 'run-2');
  t.close(); s.close();
});

test('pico: a screen that comes back after its group cleared is told so; a group of six keeps the place of a member who is away', { timeout: 60000 }, async () => {
  assert.equal((await restore(game, 'c9')).status, 204);
  const t = await teacherOf(game, 'c9');
  const up = await ask(game, '/api/maps', ctxHeader('teacher', 'teacher-1', 'c9'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: walkMap() });
  t.say({ event: 'SET_STAGE_SET', mapIds: [up.json().map.id] });
  await t.until('SESSION_CONFIG_CHANGED');
  // six students fill group 1
  const six = [];
  for (let n = 1; n <= 6; n += 1) { const s = await studentOf(game, n, 'c9'); await hello(s, 1); six.push(s); }
  const seventh = await studentOf(game, 7, 'c9');
  await hello(seventh);
  seventh.say({ event: 'JOIN_GROUP_REQUEST', groupId: 1 });
  assert.equal((await seventh.until('JOIN_GROUP_REJECTED')).code, 'GROUP_FULL');
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  for (const s of six) await s.until('STAGE_START_SIGNAL');
  // student 1 goes away; the place is kept while the character waits (10 s)
  six[0].close();
  await sleep(200);
  seventh.mark();
  seventh.say({ event: 'JOIN_GROUP_REQUEST', groupId: 1 });
  assert.equal((await seventh.until('JOIN_GROUP_REJECTED')).code, 'GROUP_FULL', 'the away member still has a place');
  // the five others walk into the exit: the away character does not count (it is inactive), the stage clears
  walkRight(...six.slice(1));
  await t.until('LOG_STAGE_CLEARED', { timeout: 8000 });
  // student 1 comes back after the clear: the screen is told the stage was cleared
  const back = await studentOf(game, 1, 'c9');
  await hello(back);
  const cleared = await back.until('STAGE_CLEARED');
  assert.equal(cleared.stageId, 1);
  assert.equal(cleared.nextStage, 2);
  // student 2 goes away for longer than 10 s and the seventh takes the free place; when 2 returns, the group is full
  six[1].close();
  await sleep(10600);
  seventh.mark();
  seventh.say({ event: 'JOIN_GROUP_REQUEST', groupId: 1 });
  await seventh.until('JOIN_GROUP_SUCCESS');
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  await seventh.until('STAGE_START_SIGNAL');
  const two = await studentOf(game, 2, 'c9');
  const ok = await hello(two);
  assert.equal(ok.hasGroup, false, 'no seventh character: the returning student picks a group again');
  assert.equal((await two.until('JOIN_GROUP_REJECTED')).code, 'GROUP_FULL');
  for (const s of [t, back, seventh, two, ...six.slice(2)]) s.close();
});

test('pico: the teacher types the problems; the students get the board without the answers; a problem that cannot be used is refused with a reason', async () => {
  assert.equal((await restore(game, 'c8')).status, 204);
  const t = await teacherOf(game, 'c8');
  t.mark();
  t.say({ event: 'SET_STAGE_SET', stages: [{ problem: '5 × [4] = [20]', decoys: ['8'] }, { problem: '가나다라마바사 1' }] });
  const refused = await t.until('ERROR');
  assert.match(refused.message, /^2단계 문제: .*너무 길어요/);
  assert.deepEqual((await view(t)).stageSet, [], 'nothing changed');
  t.mark();
  t.say({ event: 'SET_STAGE_SET', stages: [{ problem: '5  ×  [4] = [20]', decoys: '8' }, { problem: '나는 학교에 갑니다' }] });
  const set = (await t.until('SESSION_CONFIG_CHANGED')).stageSet;
  assert.deepEqual(set, [{ problem: '5 × [4] = [20]', decoys: ['8'], timeLimit: 300 }, { problem: '나는 학교에 갑니다', decoys: [], timeLimit: 300 }]);
  const a = await studentOf(game, 1, 'c8');
  await hello(a, 1);
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const start = await a.until('STAGE_START_SIGNAL');
  const text = JSON.stringify(start);
  assert.equal(start.map.title, '5 × □ = □');
  assert.equal(start.map.problem, undefined, 'the teacher\'s answer is not sent to students');
  const hidden = start.map.entities.sockets.filter((q) => q.hidden);
  assert.equal(hidden.length, 2);
  assert.ok(hidden.every((q) => q.token === ''), 'the asked words are not on the students\' board');
  assert.deepEqual(start.map.entities.sockets.filter((q) => !q.hidden).map((q) => q.token), ['5', '×', '=']);
  assert.ok(!/"token":"(4|20)"/.test(text));
  assert.deepEqual(start.map.entities.blocks.filter((b) => !b.fixed && b.text).map((b) => b.text).sort(), ['20', '4', '8']);
  assert.equal((await view(t)).sessionState.groups[1].stageTitle, '5 × [4] = [20]', 'the teacher sees the problem with its answer');
  a.close(); t.close();
});

test('pico: when the time is up the board stops and the teacher is told; a minute more goes on, "다시 하기" starts it again', { timeout: 30000 }, async () => {
  // a class whose group 1 is restored 298.5 s into a 300 s stage (a typed problem)
  const saved = {
    run_id: 'run-1',
    data: {
      config: { stageSet: [{ problem: '3 + [4] = 7', decoys: [], timeLimit: 300 }] }, maps: [],
      groups: { 1: { currentStage: 1, isStarted: true, isClosed: false, stageElapsedSeconds: 298.5, clearedStages: [], totalSeconds: 0, status: 'IN_PROGRESS', attempt: 1 } },
      students: [['student-c7-1', { name: '학생1', groupId: 1, colorIdx: 0, joinedAt: 1 }]], participants: { 1: [['student-c7-1', '학생1']] },
    },
  };
  assert.equal((await restore(game, 'c7', saved)).status, 204);
  const t = await teacherOf(game, 'c7');
  const a = await studentOf(game, 1, 'c7');
  await hello(a);
  const running = await a.until('STAGE_START_SIGNAL');
  assert.equal(running.timeLimit, 300);
  const up = await t.until('LOG_STAGE_TIME_UP', { timeout: 6000 });
  assert.equal(up.groupId, 1);
  assert.equal(up.groups[1].status, 'TIME_UP');
  const told = await a.until('STAGE_TIME_UP');
  assert.ok(told.elapsedSeconds >= 300);
  a.mark();
  await sleep(300);
  assert.equal(await a.quiet('SNAPSHOT', 300), true, 'the board stopped');
  // "start all" leaves it for the teacher's own choice
  t.say({ event: 'START_STAGE_COMMAND', groupId: 0 });
  assert.equal((await view(t)).sessionState.groups[1].status, 'TIME_UP');
  // a minute more: the same board goes on with the limit one minute later
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const more = await a.until('STAGE_START_SIGNAL');
  assert.equal(more.resume, true);
  assert.equal(more.attempt, 1);
  assert.ok(more.timeLimit >= 360 && more.timeLimit <= 362, `limit ${more.timeLimit}`);
  // start it again from the beginning: a new attempt, the time from zero
  a.mark();
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'RESTART_STAGE' });
  const again = await a.until('STAGE_START_SIGNAL');
  assert.deepEqual([again.resume, again.attempt, again.elapsedSeconds, again.timeLimit], [false, 2, 0, 300]);
  assert.equal((await a.until('TEACHER_COMMAND')).action, 'RESTART_STAGE');
  a.close(); t.close();
});

test('pico: the teacher takes an idle student out of this stage: the others can clear without them; they are back next stage', { timeout: 30000 }, async () => {
  assert.equal((await restore(game, 'c6')).status, 204);
  const t = await teacherOf(game, 'c6');
  const up = await ask(game, '/api/maps', ctxHeader('teacher', 'teacher-1', 'c6'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: walkMap() });
  t.say({ event: 'SET_STAGE_SET', stages: [{ mapId: up.json().map.id }] });
  await t.until('SESSION_CONFIG_CHANGED');
  const a = await studentOf(game, 1, 'c6');
  const idle = await studentOf(game, 2, 'c6', 'run-1', '쉬는학생');
  await hello(a, 1); await hello(idle, 1);
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  await a.until('STAGE_START_SIGNAL');
  await idle.until('STAGE_START_SIGNAL');
  const member = (await view(t)).sessionState.groups[1].members.find((m) => m.name === '쉬는학생');
  assert.equal(member.slot, 1);
  assert.equal(member.benched, false);
  // A alone in the exit: not cleared while the idle student counts
  t.mark();
  walkRight(a);
  assert.equal(await t.quiet('LOG_STAGE_CLEARED', 1200), true);
  // the teacher takes the idle one out: the stage clears; the student is told and their keys do nothing
  idle.mark();
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'BENCH', slot: member.slot });
  assert.equal((await idle.until('TEACHER_COMMAND')).action, 'BENCHED');
  await t.until('LOG_STAGE_CLEARED', { timeout: 5000 });
  // next stage: everybody plays again
  idle.mark();
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const next = await idle.until('STAGE_START_SIGNAL');
  assert.equal(next.benched, false);
  assert.equal((await view(t)).sessionState.groups[1].members.find((m) => m.name === '쉬는학생').benched, false);
  // a slot that is not on the board is refused
  t.mark();
  t.say({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'BENCH', slot: 5 });
  assert.match((await t.until('ERROR')).message, /판에 없어요/);
  a.close(); idle.close(); t.close();
});

test('pico: leaving a group and coming straight back gets the same character where it was (no fresh start by switching groups)', { timeout: 30000 }, async () => {
  assert.equal((await restore(game, 'c5')).status, 204);
  const t = await teacherOf(game, 'c5');
  const up = await ask(game, '/api/maps', ctxHeader('teacher', 'teacher-1', 'c5'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: walkMap() });
  t.say({ event: 'SET_STAGE_SET', stages: [{ mapId: up.json().map.id }] });
  await t.until('SESSION_CONFIG_CHANGED');
  const a = await studentOf(game, 1, 'c5');
  const b = await studentOf(game, 2, 'c5');
  await hello(a, 1); await hello(b, 1);
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const start = await a.until('STAGE_START_SIGNAL');
  const startX = start.snapshot.p.find((p) => p[0] === start.you)[1];
  a.say({ event: 'INPUT', left: false, right: true, jump: false });
  await sleep(250);
  a.say({ event: 'INPUT', left: false, right: false, jump: false });
  await sleep(150);
  a.mark();
  a.say({ event: 'LEAVE_GROUP' });
  await a.until('LEFT_GROUP');
  a.say({ event: 'JOIN_GROUP_REQUEST', groupId: 1 });
  const back = await a.until('STAGE_START_SIGNAL');
  assert.equal(back.you, start.you, 'the same character');
  const x = back.snapshot.p.find((p) => p[0] === back.you)[1];
  assert.ok(x > startX + 20, `still where it walked to (${x} > ${startX})`);
  a.close(); b.close(); t.close();
});

/** A stage where a wrong block always stops in a hidden socket: start x=1, block X at 5, the socket at 7 (asks "A"), a stopper block at 8 against a wall at 9. */
const wrongMap = (title = '틀린 블록') => {
  const grid = Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, (_, c) => (r === 17 || (r === 16 && c === 9) ? 1 : 0)));
  return {
    title, subject: 'CUSTOM', time_limit: 120, grid,
    entities: { playersSpawn: { x: 1, y: 16 }, exitDoor: { x: 20, y: 16 }, switches: [], doors: [], sockets: [{ x: 7, y: 16, token: 'A', hidden: true }], blocks: [{ text: 'X', x: 5, y: 16 }, { text: 'S', x: 8, y: 16 }] },
  };
};

test('pico: a wrong block in a hidden socket is told to the group without the answer', { timeout: 30000 }, async () => {
  assert.equal((await restore(game, 'c4')).status, 204);
  const t = await teacherOf(game, 'c4');
  const up = await ask(game, '/api/maps', ctxHeader('teacher', 'teacher-1', 'c4'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: wrongMap() });
  assert.equal(up.status, 201);
  t.say({ event: 'SET_STAGE_SET', stages: [{ mapId: up.json().map.id }] });
  await t.until('SESSION_CONFIG_CHANGED');
  const a = await studentOf(game, 1, 'c4');
  await hello(a, 1);
  t.say({ event: 'START_STAGE_COMMAND', groupId: 1 });
  const start = await a.until('STAGE_START_SIGNAL');
  assert.deepEqual(start.map.entities.sockets.map((q) => [q.token, q.hidden]), [['', true]], 'the asked word is not sent');
  walkRight(a); // pushes X until it stops against the stopper, right inside the socket
  const wrong = await a.until('STAGE_EVENT', { timeout: 8000 });
  assert.equal(wrong.kind, 'socket_wrong');
  assert.equal(wrong.text, 'X');
  assert.equal('token' in wrong, false, 'the right word ("A") is not in the notice');
  a.close(); t.close();
});
