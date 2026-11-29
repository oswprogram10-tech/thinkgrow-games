// eduworld-3d (server game), without a browser: the packaged game is unpacked into a temp folder and
// run as its own process (so kit/ is there), then called with hand-made gateway context headers.
// Covers: identity (403 without a caller), roles (a student cannot use teacher actions), two classes
// never mix, a new run_id empties the run but keeps the lessons, the saved state goes into a fresh
// process unchanged, asset ids are checked against the packaged catalog (ASSET_UNKNOWN), the rows of
// a lesson's models travel with the lesson, the live stream sends one full state then only changes,
// lesson sharing (GAME-S4: export and import over HTTP, their checks, where an import came from), and the
// package itself (with permissions.content_sharing). The browser test covers the screens
// and the asset pack download.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { buildServerPackage } from '../../tools/lib/server-build.js';
import { readZip, writeZip } from '../../tools/lib/zip.js';
import { ROOT, http, openStream, sleep, waitUntil } from './helpers.js';

const GAME = join(ROOT, 'server-games', 'tg-eduworld-3d');
// the asset pack version the game uses (data/asset-pack.json): lessons are noted with it
const PACK_VERSION = JSON.parse(readFileSync(join(GAME, 'data', 'asset-pack.json'), 'utf8')).version;
const JSON_HEADERS = { 'Content-Type': 'application/json' };
const require = createRequire(import.meta.url);
// a lesson's own model rows: without those of the town's buildings, which every lesson brings (map.js TOWN_MODELS)
// (the furniture of rooms made for buildings, spaces.js DRESS_IDS, comes only with lessons that have one)
const TOWN_IDS = new Set(require('../../server-games/tg-eduworld-3d/public/src/map.js').TOWN_MODELS.map((m) => m.id));
const lessonRows = (rows) => rows.assets.filter((row) => !TOWN_IDS.has(row[rows.fields.indexOf('id')]));
let unpacked;
const running = [];

before(() => {
  const built = buildServerPackage(GAME);
  assert.equal(built.ok, true, (built.errors || []).join('\n'));
  unpacked = mkdtempSync(join(tmpdir(), 'tg-eduworld-'));
  for (const entry of readZip(built.zip)) {
    const file = join(unpacked, entry.path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, entry.data);
  }
});
after(async () => {
  await Promise.all(running.map((p) => new Promise((done) => {
    if (p.child.exitCode !== null || p.child.signalCode) return done();
    p.child.once('exit', done);
    p.child.kill();
  })));
  rmSync(unpacked, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

async function freePort() {
  return new Promise((done) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => done(port)); });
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
  actor_id: `${role}-${klass}-${n}`, role, game_id: 'tg-eduworld-3d', class_id: klass, room_code: 'room', run_id: run, version: '1.0.0',
  display_name: role === 'teacher' ? '김은지 선생님' : `학생${n}`,
});
const header = (ctx) => ({ 'x-thinkgrow-context': Buffer.from(JSON.stringify(ctx)).toString('base64url') });
const call = (proc, ctx, method, path, body) => http(`${proc.base}${path}`, { method, headers: { ...header(ctx), ...(body !== undefined ? JSON_HEADERS : {}) }, body });
const restore = (proc, klass, stateValue = null) => http(`${proc.base}/__thinkgrow/state?class_id=${klass}`, { method: 'PUT', headers: JSON_HEADERS, body: { state: stateValue } });

// The game's own lesson code (CommonJS, the same files the server runs) to build test lessons.
const Lessons = require(join(GAME, 'public', 'src', 'lessons.js'));
const Assets = require(join(GAME, 'public', 'src', 'assets.js'));

/** A reviewed default lesson with `count` catalog models (one per kind, small ones) placed near the middle. */
function lessonWithModels(count = 5, subject = 'english') {
  const lesson = Lessons.defaultLesson(subject);
  lesson.title = '모델 다섯 개 수업';
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: '[4사01-01]' };
  const kinds = new Set(), picked = [];
  for (const spec of Assets.list()) {
    if (!spec.glb || !spec.id.startsWith('model:') || spec.collision.width > 1.4 || spec.collision.depth > 1.4 || kinds.has(spec.libraryGroup)) continue;
    kinds.add(spec.libraryGroup);
    picked.push(spec.id);
    if (picked.length === count) break;
  }
  const spots = [];
  for (let x = -24; x <= 24; x += 1.5) for (let z = -24; z <= 24; z += 1.5) spots.push([x, z]);
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [x, z] of spots) {
    if (lesson.assets.length === picked.length) break;
    const next = { ...lesson, assets: [...lesson.assets, { id: `m${lesson.assets.length}`, assetId: picked[lesson.assets.length], x, z, rotation: 0, scale: 1 }] };
    try { Lessons.validate(next); lesson.assets = next.assets; } catch { /* not a free spot */ }
  }
  assert.equal(lesson.assets.length, count, 'found free spots for the models');
  return lesson;
}

/** Teacher saves and publishes `lesson`; returns the published record. */
async function publishLesson(proc, t, lesson) {
  const created = await call(proc, t, 'POST', '/api/lessons', lesson);
  assert.equal(created.status, 200, created.text);
  const record = created.json();
  const published = await call(proc, t, 'POST', `/api/lessons/${record.id}/publish`, { expectedVersion: record.version });
  assert.equal(published.status, 200, published.text);
  return published.json();
}

/** Two students come in, the teacher starts the published lesson. Returns {record, run snapshot}. */
async function startLesson(proc, klass = 'c1', run = 'r1', lesson = lessonWithModels()) {
  const t = who('teacher', 1, klass, run);
  for (const n of [1, 2]) assert.equal((await call(proc, who('student', n, klass, run), 'GET', '/api/me')).status, 200);
  const record = await publishLesson(proc, t, lesson);
  const started = await call(proc, t, 'POST', '/api/start', { classId: klass, lessonId: record.id, revisionId: record.revisions[0].id, practice: false, mode: 'lesson' });
  assert.equal(started.status, 200, started.text);
  return { record, snapshot: started.json() };
}

async function connectTab(proc, ctx, tabId) {
  const r = await call(proc, ctx, 'POST', '/api/connect', { tabId });
  assert.equal(r.status, 200, r.text);
}

// ---------------------------------------------------------------- identity, state guard, roles
test('eduworld: health needs no caller; every other path needs a valid context header', async () => {
  const proc = await start();
  assert.equal((await http(`${proc.base}/api/health`)).status, 200);
  for (const path of ['/', '/teacher.html', '/api/me', '/api/lessons', '/api/events?classId=c1', '/src/asset-files.js']) {
    assert.equal((await http(`${proc.base}${path}`)).status, 403, path);
  }
  assert.equal((await http(`${proc.base}/api/me`, { headers: { 'x-thinkgrow-context': 'not-json' } })).status, 403);
  proc.stop();
});

test('eduworld: a class is not usable until its saved state is back (503), then it works', async () => {
  const proc = await start();
  const before = await call(proc, who('teacher', 1), 'GET', '/api/me');
  assert.equal(before.status, 503);
  assert.equal(before.headers['x-thinkgrow-state'], 'required');
  assert.equal((await restore(proc, 'c1')).status, 204);
  const me = await call(proc, who('teacher', 1), 'GET', '/api/me');
  assert.equal(me.status, 200);
  assert.deepEqual(me.json().actor, { id: 'teacher-c1-1', role: 'teacher', name: '김은지 선생님', classId: 'c1' });
  proc.stop();
});

test('eduworld: the screen follows the role, and a student cannot use any teacher action', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1), s = who('student', 1);
  const teacherPage = await call(proc, t, 'GET', '/');
  assert.equal(teacherPage.status, 200);
  assert.match(teacherPage.text, /교사 작업실/);
  const studentPage = await call(proc, s, 'GET', '/');
  assert.equal(studentPage.status, 200);
  assert.match(studentPage.text, /room-scene/);
  assert.equal((await call(proc, s, 'GET', '/teacher.html')).status, 403);
  // nothing of the original login, class codes or developer pages is served
  for (const page of ['/home.html', '/student.html', '/index.html?x', '/map-lab.html', '/performance.html', '/assets/asset-catalog.json', '/data/asset-catalog.json']) {
    const r = await call(proc, t, 'GET', page);
    if (page === '/index.html?x') assert.match(r.text, /교사 작업실/, 'index.html is the role screen');
    else assert.equal(r.status, 404, page);
  }
  for (const path of ['/api/register', '/api/login', '/api/join', '/api/invites', '/api/logout']) {
    assert.equal((await call(proc, t, 'POST', path, {})).status, 404, path);
  }
  const lesson = lessonWithModels(1);
  const studentAttempts = [
    ['GET', '/api/lessons'], ['POST', '/api/lessons', lesson], ['GET', '/api/catalog'],
    ['POST', '/api/start', { classId: 'c1', lessonId: 'x' }], ['POST', '/api/control', { classId: 'c1', runId: 'x', action: 'freeze' }],
    ['GET', '/api/worksheet?lessonId=x'],
  ];
  for (const [method, path, body] of studentAttempts) {
    const r = await call(proc, s, method, path, body);
    assert.equal(r.status, 403, `${method} ${path}`);
    assert.equal(r.json().error, 'TEACHER_REQUIRED');
  }
  // and the teacher cannot act as a student
  const r = await call(proc, t, 'POST', '/api/command', { classId: 'c1', runId: 'x', requestId: 'abcdefgh', action: 'help' });
  assert.equal(r.status, 403);
  assert.equal(r.json().error, 'STUDENT_REQUIRED');
  proc.stop();
});

test('eduworld: the asset file list comes from this server; no model or catalog is served here', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const files = await call(proc, who('student', 1), 'GET', '/src/asset-files.js');
  assert.equal(files.status, 200);
  const pack = JSON.parse(readFileSync(join(GAME, 'data', 'asset-pack.json'), 'utf8'));
  const sent = JSON.parse(files.text.replace(/^window\.EduAssetFiles=/, '').replace(/;\s*$/, ''));
  assert.deepEqual(sent, { id: pack.id, version: pack.version, files: pack.files });
  assert.ok(files.text.length < 32000, 'about 23KB: 169 files, 126 of them the people made to move (fetched once a page)');
  for (const path of ['/assets/buildings/ew3d-bld-com-bakery-001-v1.glb', '/data/asset-pack.json', '/server.js', '/server/classroom.cjs', '/kit/context.js']) {
    assert.equal((await call(proc, who('teacher', 1), 'GET', path)).status, 404, path);
  }
  proc.stop();
});

// ---------------------------------------------------------------- lessons and the catalog
test('eduworld: an unknown assetId is refused (ASSET_UNKNOWN); a saved lesson notes the pack version and brings its model rows', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const bad = lessonWithModels(1);
  bad.assets[0].assetId = 'model:not-in-the-pack-001';
  const refused = await call(proc, t, 'POST', '/api/lessons', bad);
  assert.equal(refused.status, 400);
  assert.equal(refused.json().error, 'ASSET_UNKNOWN');

  const lesson = lessonWithModels(5);
  const created = await call(proc, t, 'POST', '/api/lessons', lesson);
  assert.equal(created.status, 200, created.text);
  const record = created.json();
  assert.equal(record.draft.packVersion, PACK_VERSION, 'the pack version the lesson was checked against');
  assert.equal(lessonRows(record.assetRows).length, 5);
  const hashAt = record.assetRows.fields.indexOf('hash');
  const idAt = record.assetRows.fields.indexOf('id');
  assert.ok(hashAt >= 0 && record.assetRows.assets.every((row) => /^[a-f0-9]{64}$/.test(row[hashAt])));
  assert.deepEqual(lessonRows(record.assetRows).map((row) => row[idAt]).sort(), lesson.assets.map((a) => a.assetId).sort());
  assert.ok([...TOWN_IDS].every((id) => record.assetRows.assets.some((row) => row[idAt] === id)), 'and the rows of the town\'s buildings');
  // an update with an unknown id is refused too, and the stored draft stays
  const broken = { ...record.draft, assets: [...record.draft.assets.slice(0, 4), { ...record.draft.assets[4], assetId: 'model:gone-999' }] };
  const update = await call(proc, t, 'POST', `/api/lessons/${record.id}/update`, { expectedVersion: record.version, lesson: broken });
  assert.equal(update.json().error, 'ASSET_UNKNOWN');
  assert.equal((await call(proc, t, 'GET', `/api/lessons/${record.id}`)).json().draft.assets.length, 5);
  proc.stop();
});

test('eduworld: an imported lesson file is checked by the server, which answers with its model rows and saves nothing', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const lesson = lessonWithModels(3);
  const checked = await call(proc, t, 'POST', '/api/lessons/check', lesson);
  assert.equal(checked.status, 200, checked.text);
  assert.equal(checked.json().draft.assets.length, 3);
  assert.equal(lessonRows(checked.json().assetRows).length, 3);
  assert.equal(lesson.curriculum.reviewed, true);
  assert.equal(checked.json().draft.curriculum.reviewed, false, 'a file from elsewhere is reviewed again');
  assert.deepEqual((await call(proc, t, 'GET', '/api/lessons')).json(), [], 'nothing saved');
  const bad = { ...lesson, assets: [{ ...lesson.assets[0], assetId: 'model:not-there-1' }] };
  assert.equal((await call(proc, t, 'POST', '/api/lessons/check', bad)).json().error, 'ASSET_UNKNOWN');
  const s = await call(proc, who('student', 1), 'POST', '/api/lessons/check', lesson);
  assert.equal(s.status, 403);
  assert.equal(s.json().error, 'TEACHER_REQUIRED');
  proc.stop();
});

test('eduworld: placement overlap is checked when saving, not when an old lesson is published or started (plan 4-5)', () => {
  const lesson = lessonWithModels(2);
  const overlapping = { ...lesson, assets: [lesson.assets[0], { ...lesson.assets[1], x: lesson.assets[0].x, z: lesson.assets[0].z }] };
  assert.throws(() => Lessons.validateDraft(overlapping), /ASSET_OVERLAP/);
  assert.equal(Lessons.validateDraft(overlapping, { overlap: false }).assets.length, 2);
  // the id is always checked
  assert.throws(() => Lessons.validateDraft({ ...lesson, assets: [{ ...lesson.assets[0], assetId: 'model:nope' }] }, { overlap: false }), /ASSET_UNKNOWN/);
});

// ---------------------------------------------------------------- two classes
test('eduworld: two classes never mix (lessons, runs, streams)', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  await restore(proc, 'c2');
  const { record, snapshot } = await startLesson(proc, 'c1');
  const t2 = who('teacher', 1, 'c2');
  assert.deepEqual((await call(proc, t2, 'GET', '/api/lessons')).json(), [], 'c2 sees no lesson of c1');
  for (const [method, path, body] of [
    ['GET', `/api/lessons/${record.id}`], ['POST', `/api/lessons/${record.id}/update`, { expectedVersion: record.version, lesson: record.draft }],
    ['POST', `/api/lessons/${record.id}/publish`, { expectedVersion: record.version }], ['GET', `/api/worksheet?lessonId=${record.id}`],
  ]) {
    const r = await call(proc, t2, method, path, body);
    assert.equal(r.status, 403, `${method} ${path}`);
    assert.equal(r.json().error, 'LESSON_FORBIDDEN');
  }
  // starting c1's lesson or naming class c1 from c2
  assert.equal((await call(proc, t2, 'POST', '/api/start', { classId: 'c2', lessonId: record.id, revisionId: record.revisions[0].id })).status, 403);
  assert.equal((await call(proc, t2, 'POST', '/api/start', { classId: 'c1', lessonId: record.id, revisionId: record.revisions[0].id })).json().error, 'CLASS_FORBIDDEN');
  assert.equal((await call(proc, t2, 'GET', '/api/state?classId=c1')).json().error, 'CLASS_FORBIDDEN');
  assert.equal((await call(proc, t2, 'POST', '/api/control', { classId: 'c1', runId: snapshot.run.id, action: 'end' })).json().error, 'CLASS_FORBIDDEN');
  const s2 = who('student', 1, 'c2');
  await connectTab(proc, s2, 'tab-c2-student-1');
  assert.equal((await call(proc, s2, 'GET', '/api/state?classId=c1&tabId=tab-c2-student-1')).json().error, 'CLASS_FORBIDDEN');
  assert.equal((await call(proc, s2, 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-000001', tabId: 'tab-c2-student-1', action: 'help' })).json().error, 'CLASS_FORBIDDEN');
  const stream = await openStream(`${proc.base}/api/events?classId=c1&tabId=tab-c2-student-1`, header(s2));
  const ev = await stream.next();
  assert.equal(ev.event, 'blocked');
  assert.equal(JSON.parse(ev.data).error, 'CLASS_FORBIDDEN');
  // c2's own state is empty and c1 is untouched
  const own = (await call(proc, t2, 'GET', '/api/state?classId=c2')).json();
  assert.equal(own.run, null);
  assert.equal(own.class.id, 'c2');
  const c1 = (await call(proc, who('teacher', 1, 'c1'), 'GET', '/api/state?classId=c1')).json();
  assert.equal(c1.run.id, snapshot.run.id);
  assert.equal(c1.run.players.some((p) => p.id.includes('c2')), false);
  // the saved copy of a class holds only that class
  const saved = (await http(`${proc.base}/__thinkgrow/state?class_id=c2`)).json().state.data;
  assert.deepEqual(Object.keys(saved.classes), ['c2']);
  assert.deepEqual(saved.lessons, {});
  proc.stop();
});

test('eduworld: a saved copy that names another class is refused', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  await call(proc, who('teacher', 1, 'c1'), 'GET', '/api/me');
  const copy = (await http(`${proc.base}/__thinkgrow/state?class_id=c1`)).json().state;
  const r = await restore(proc, 'c9', copy); // c1's data put into c9
  assert.equal(r.status, 500);
  assert.equal((await call(proc, who('teacher', 1, 'c9'), 'GET', '/api/me')).status, 503, 'c9 is still waiting for a good copy');
  proc.stop();
});

// ---------------------------------------------------------------- a run, the roles, the snapshot
test('eduworld: a student plays only their own pair and role; private task data stays with the navigator', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const { snapshot } = await startLesson(proc);
  const [s1, s2] = [who('student', 1), who('student', 2)];
  await connectTab(proc, s1, 'tab-student-1');
  await connectTab(proc, s2, 'tab-student-2');
  const one = (await call(proc, s1, 'GET', '/api/state?classId=c1&tabId=tab-student-1')).json();
  const two = (await call(proc, s2, 'GET', '/api/state?classId=c1&tabId=tab-student-2')).json();
  const navigator = one.run.pair.role === 'navigator' ? [s1, one, 'tab-student-1'] : [s2, two, 'tab-student-2'];
  const runner = navigator[0] === s1 ? [s2, two, 'tab-student-2'] : [s1, one, 'tab-student-1'];
  assert.ok(navigator[1].run.pair.task, 'the navigator has the task');
  assert.equal(runner[1].run.pair.task, undefined, 'the runner does not');
  assert.equal(runner[1].run.pairs, undefined, 'students do not get every pair');
  assert.equal(runner[1].run.lesson.curriculum.notes, '');
  // the student snapshot carries the rows of the lesson's models, nothing more
  assert.equal(lessonRows(runner[1].run.assetRows).length, 5);
  // the runner cannot guide, the navigator cannot move; a wrong tab is refused
  const guide = await call(proc, runner[0], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-guide-1', tabId: runner[2], action: 'guide', choice: 'left' });
  assert.equal(guide.json().error, 'NAVIGATOR_REQUIRED');
  const move = await call(proc, navigator[0], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-move-1', tabId: navigator[2], action: 'move', x: 1, z: 0, seq: 1 });
  assert.equal(move.json().error, 'RUNNER_REQUIRED');
  const wrongTab = await call(proc, runner[0], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-move-2', tabId: 'some-other-tab', action: 'move', x: 1, z: 0, seq: 1 });
  assert.equal(wrongTab.json().error, 'TAB_REPLACED');
  const moved = await call(proc, runner[0], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-move-3', tabId: runner[2], action: 'move', x: 1, z: 0, seq: 1 });
  assert.equal(moved.status, 200, moved.text);
  assert.ok(moved.json().x > 0);
  proc.stop();
});

test('eduworld: a student who comes after the start joins the run as waiting; the next one completes the pair', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const { snapshot } = await startLesson(proc); // students 1 and 2 are in, the run is running
  const runId = snapshot.run.id;
  const [s3, s4, s5] = [3, 4, 5].map((n) => who('student', n));
  const state = (ctx, tab) => call(proc, ctx, 'GET', `/api/state?classId=c1&tabId=${tab}`);

  // student 3, late: in the run, waiting at the start point, and the live stream opens (not blocked)
  assert.equal((await call(proc, s3, 'GET', '/api/me')).status, 200);
  await connectTab(proc, s3, 'tab-student-3');
  const three = await state(s3, 'tab-student-3');
  assert.equal(three.status, 200, three.text);
  assert.equal(three.json().run.id, runId);
  assert.equal(three.json().run.pair.role, 'waiting');
  const live = await openStream(`${proc.base}/api/events?classId=c1&tabId=tab-student-3`, header(s3));
  const first = await live.next();
  assert.equal(first.event, 'message', `a full state, not ${first.event}: ${first.data}`);
  assert.equal(JSON.parse(first.data).run.pair.role, 'waiting');
  live.close();

  // student 4, late too: completes student 3's pair, which starts at its first round
  await call(proc, s4, 'GET', '/api/me');
  await connectTab(proc, s4, 'tab-student-4');
  const four = (await state(s4, 'tab-student-4')).json().run.pair;
  assert.equal(four.round, 0);
  assert.equal(four.partner, s3.actor_id);
  assert.deepEqual([(await state(s3, 'tab-student-3')).json().run.pair.role, four.role].sort(), ['navigator', 'runner']);

  // the teacher sees both, in one pair; the counts include the new pair's two rounds
  const teacher = (await call(proc, who('teacher', 1), 'GET', '/api/state?classId=c1')).json().run;
  assert.ok([s3, s4].every((s) => teacher.players.some((p) => p.id === s.actor_id)));
  assert.ok(teacher.pairs.some((p) => p.members.length === 2 && p.members.includes(s3.actor_id) && p.members.includes(s4.actor_id)));
  assert.equal(teacher.totalRounds, 4);

  // the late runner can play
  const runner = four.role === 'runner' ? [s4, 'tab-student-4'] : [s3, 'tab-student-3'];
  const moved = await call(proc, runner[0], 'POST', '/api/command', { classId: 'c1', runId, round: 0, requestId: 'req-late-move-1', tabId: runner[1], action: 'move', x: 1, z: 0, seq: 1 });
  assert.equal(moved.status, 200, moved.text);

  // student 5 waits in a new pair of one; the teacher can pair them with a waiting or finished student
  await call(proc, s5, 'GET', '/api/me');
  await connectTab(proc, s5, 'tab-student-5');
  assert.equal((await state(s5, 'tab-student-5')).json().run.pair.role, 'waiting');
  const help = await call(proc, s5, 'POST', '/api/command', { classId: 'c1', runId, requestId: 'req-waiting-help', tabId: 'tab-student-5', action: 'help' });
  assert.equal(help.status, 200, `a waiting student can ask for help: ${help.text}`);
  assert.ok((await call(proc, who('teacher', 1), 'GET', '/api/state?classId=c1')).json().run.players.find((p) => p.id === s5.actor_id).help);

  // after the end, a student who was never in the run sees no run (not an error)
  assert.equal((await call(proc, who('teacher', 1), 'POST', '/api/control', { classId: 'c1', runId, action: 'end' })).status, 200);
  const s6 = who('student', 6);
  await call(proc, s6, 'GET', '/api/me');
  await connectTab(proc, s6, 'tab-student-6');
  const six = await state(s6, 'tab-student-6');
  assert.equal(six.status, 200, six.text);
  assert.equal(six.json().run, null);
  proc.stop();
});

// ---------------------------------------------------------------- run_id and saved state
test('eduworld: a new run_id empties the run but keeps the lessons of the class', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const { record, snapshot } = await startLesson(proc, 'c1', 'r1');
  assert.equal(snapshot.run.status, 'running');
  const s1 = who('student', 1, 'c1', 'r1');
  await connectTab(proc, s1, 'tab-student-1');
  const stream = await openStream(`${proc.base}/api/events?classId=c1&tabId=tab-student-1`, header(s1));
  await stream.next();

  const t2 = who('teacher', 1, 'c1', 'r2');
  const reopened = (await call(proc, t2, 'GET', '/api/state?classId=c1')).json();
  assert.equal(reopened.run, null, 'no run is going on any more');
  assert.deepEqual((await call(proc, t2, 'GET', '/api/classes')).json()[0].students, [], 'who came in is gone');
  const lessons = (await call(proc, t2, 'GET', '/api/lessons')).json();
  assert.equal(lessons.length, 1, 'the lesson of the class stays');
  assert.equal(lessons[0].id, record.id);
  assert.equal(lessons[0].revisions.length, 1, 'with its published revision');
  await Promise.race([stream.ended, sleep(3000).then(() => { throw new Error('old stream not closed'); })]);
  const saved = (await http(`${proc.base}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(saved.state.run_id, 'r2');
  assert.deepEqual(saved.state.data.runs, {});
  assert.deepEqual(Object.keys(saved.state.data.lessons), [record.id]);
  proc.stop();
});

test('eduworld: exported state goes into a fresh process and gives the same lessons and progress', async () => {
  const a = await start();
  await restore(a, 'c1');
  const { snapshot } = await startLesson(a);
  const t = who('teacher', 1);
  const students = [who('student', 1), who('student', 2)];
  for (const [i, s] of students.entries()) await connectTab(a, s, `tab-student-${i + 1}`);
  // the runner moves a little, someone asks for help
  for (const [i, s] of students.entries()) {
    const mine = (await call(a, s, 'GET', `/api/state?classId=c1&tabId=tab-student-${i + 1}`)).json();
    if (mine.run.pair.role === 'runner') {
      for (let n = 1; n <= 3; n += 1) await call(a, s, 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: `req-move-${n}`, tabId: `tab-student-${i + 1}`, action: 'move', x: 0, z: 1, seq: n });
    } else {
      await call(a, s, 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-help-1', tabId: `tab-student-${i + 1}`, action: 'help' });
    }
  }
  await call(a, t, 'POST', '/api/control', { classId: 'c1', runId: snapshot.run.id, action: 'freeze' });
  const exported = (await http(`${a.base}/__thinkgrow/state?class_id=c1`)).json();
  assert.equal(exported.loaded, true);
  const before = (await call(a, t, 'GET', '/api/state?classId=c1')).json();
  a.stop();

  const b = await start();
  assert.equal((await restore(b, 'c1', exported.state)).status, 204);
  const after = (await call(b, t, 'GET', '/api/state?classId=c1')).json();
  const strip = (snap) => ({ ...snap, run: { ...snap.run, players: snap.run.players.map((p) => ({ ...p, online: false })) } });
  assert.deepEqual(strip(after), strip(before));
  assert.equal(after.run.frozen, true);
  assert.ok(after.run.players.some((p) => p.help), 'the help request is kept');
  assert.ok(after.run.players.some((p) => p.z > 0.1), 'the runner position is kept');
  assert.equal((await http(`${b.base}/__thinkgrow/state?class_id=c1`)).json().state.run_id, 'r1');
  // a student comes back after the restart: their tab registers again and the run goes on
  const back = await openStream(`${b.base}/api/events?classId=c1&tabId=tab-student-1`, header(students[0]));
  const first = await back.next();
  assert.equal(first.event, 'message');
  assert.equal(JSON.parse(first.data).run.id, snapshot.run.id);
  back.close();
  b.stop();
});

// ---------------------------------------------------------------- the live stream
test('eduworld: the stream sends one full state, nothing while nothing changes, then only the change', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const { snapshot } = await startLesson(proc);
  const students = [who('student', 1), who('student', 2)];
  for (const [i, s] of students.entries()) await connectTab(proc, s, `tab-student-${i + 1}`);
  const roles = [];
  for (const [i, s] of students.entries()) roles.push((await call(proc, s, 'GET', `/api/state?classId=c1&tabId=tab-student-${i + 1}`)).json().run.pair.role);
  const runnerIndex = roles.indexOf('runner'), watcherIndex = 1 - runnerIndex;
  const watcher = students[watcherIndex];

  // count raw bytes on one connection
  const { request } = await import('node:http');
  let bytes = 0, text = '';
  const url = new URL(`${proc.base}/api/events?classId=c1&tabId=tab-student-${watcherIndex + 1}`);
  const req = request({ host: url.hostname, port: url.port, path: url.pathname + url.search, headers: header(watcher), agent: false }, (res) => {
    res.setEncoding('utf8');
    res.on('data', (chunk) => { bytes += Buffer.byteLength(chunk); text += chunk; });
  });
  req.end();
  await waitUntil(() => text.includes('\n\n') && /^data: /m.test(text), { message: 'full state' });
  const full = JSON.parse(/^data: (.*)$/m.exec(text)[1]);
  assert.equal(full.run.id, snapshot.run.id);
  assert.ok(full.run.lesson && full.run.assetRows, 'the first message has the lesson and its model rows');
  const afterFull = bytes;
  await sleep(6000);
  const idle = bytes - afterFull;
  assert.ok(idle < 200, `nothing changed for 6 s: ${idle} bytes (a beat comment at most)`);
  assert.match(text.slice(-40), /: beat/);

  // the runner moves: the watcher gets a small delta with the new position only
  const mark = text.length;
  await call(proc, students[runnerIndex], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-move-1', tabId: `tab-student-${runnerIndex + 1}`, action: 'move', x: 1, z: 0, seq: 1 });
  await waitUntil(() => text.slice(mark).includes('event: delta'), { message: 'a delta' });
  const deltaLine = /event: delta\ndata: (.*)\n/.exec(text.slice(mark))[1];
  const change = JSON.parse(deltaLine);
  assert.ok(change.p && change.p.length === 1, 'one player moved');
  assert.ok(!deltaLine.includes('landmarks') && Buffer.byteLength(deltaLine) < 200, `small: ${deltaLine}`);
  req.destroy();

  // a late joiner (the teacher) starts with a full state, never a delta
  const late = await openStream(`${proc.base}/api/events?classId=c1`, header(who('teacher', 1)));
  const first = await late.next();
  assert.equal(first.event, 'message');
  const state = JSON.parse(first.data);
  assert.ok(state.run.lesson && state.run.pairs, 'the teacher full state');
  assert.ok(state.run.players.some((p) => p.x > 0), 'with the move that happened before');
  late.close();
  proc.stop();
});

test('eduworld: stream deltas rebuild exactly the state a fresh full read gives', () => {
  const stream = require(join(GAME, 'server', 'stream.cjs'));
  const base = { actor: { id: 'a' }, run: { id: 'r', hash: 'h', status: 'running', frozen: false, players: [{ id: 'p1', x: 0, y: 0, z: 0, heading: 0, help: false }, { id: 'p2', x: 1, y: 0, z: 1, heading: 1, help: false }], pair: { seq: 0, message: '' } } };
  const steps = [
    (s) => { s.run.players[0].x = 0.53; s.run.players[0].heading = 1.57; },
    (s) => { s.run.players[1].help = true; s.run.pair.seq = 4; },
    (s) => { s.run.frozen = true; delete s.run.pair.message; s.run.extra = { a: [1, 2] }; },
    (s) => { s.run.players.push({ id: 'p3', x: 2, y: 0, z: 2, heading: 0, help: false }); },
    (s) => { s.run.extra.a = [1, 2, 3]; s.run.players[2].z = -4.01; },
  ];
  let sent = JSON.parse(JSON.stringify(base)), client = JSON.parse(JSON.stringify(base)), current = JSON.parse(JSON.stringify(base));
  for (const step of steps) {
    step(current);
    const change = stream.delta(sent, current);
    assert.ok(change, 'something changed');
    client = stream.applyDelta(client, change);
    sent = JSON.parse(JSON.stringify(current));
    assert.deepEqual(client, current);
  }
  assert.equal(stream.delta(sent, JSON.parse(JSON.stringify(current))), null, 'no change, no message');
  // the browser copy of applyDelta (public/src/api.js) is the same code path
  const api = readFileSync(join(GAME, 'public', 'src', 'api.js'), 'utf8');
  assert.match(api, /function applyDelta\(state,change\)/);
});

// ---------------------------------------------------------------- lesson export / import (GAME-S4)
const SHARE = 'a1'.repeat(32); // a share id as the app gives it (64 lowercase hex)
const { Classroom } = require(join(GAME, 'server', 'classroom.cjs'));
const { MemoryStore, empty } = require(join(GAME, 'server', 'store.cjs'));
function modelRoom(classId, store = null) {
  const data = empty();
  data.classes[classId] = { id: classId, ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
  return new Classroom(store || new MemoryStore(data), { classId, packVersion: '1' });
}

test('eduworld: a lesson exported from one class goes into another as an independent, checked draft', () => {
  const a = modelRoom('ca'), b = modelRoom('cb');
  const ta = a.contextActor(who('teacher', 1, 'ca')), tb = b.contextActor(who('teacher', 1, 'cb'));
  const record = a.createLesson(ta, lessonWithModels(3));
  const exported = a.exportLesson(ta, record.id);
  assert.equal(exported.format, 'tg-eduworld-lesson/v1');
  assert.equal(exported.packVersion, '1');
  assert.deepEqual(Object.keys(exported).slice(0, 2), ['format', 'packVersion']);
  const copy = b.importLesson(tb, JSON.parse(JSON.stringify(exported)), { id: SHARE, author_name: '김은지' });
  assert.notEqual(copy.id, record.id);
  assert.equal(copy.ownerId, tb.id);
  assert.deepEqual(copy.draft, { ...record.draft, curriculum: { ...record.draft.curriculum, reviewed: false } }, 'the same lesson, to be reviewed again');
  assert.equal(record.draft.curriculum.reviewed, true);
  assert.deepEqual([copy.version, copy.revisions.length], [1, 0], 'a draft, not published');
  assert.deepEqual(copy.sharedFrom, { id: SHARE, authorName: '김은지' });
  // independent: changing the copy leaves the original
  b.saveLesson(tb, copy.id, { ...copy.draft, title: '바뀐 이름' }, copy.version);
  assert.equal(a.lessonOwner(ta, record.id).draft.title, record.draft.title);
  assert.equal(b.lessonOwner(tb, copy.id).sharedFrom.id, SHARE, 'a save keeps where it came from');
  assert.throws(() => a.lessonOwner(ta, copy.id), /LESSON_FORBIDDEN/);
  assert.throws(() => b.exportLesson(tb, record.id), /LESSON_FORBIDDEN/, 'another class\'s lesson cannot be exported');
  // the same checks as saving
  const bad = JSON.parse(JSON.stringify(exported));
  bad.assets[0].assetId = 'model:missing-1';
  assert.throws(() => b.importLesson(tb, bad), (e) => e.code === 'ASSET_UNKNOWN' && e.extra.assetIds[0] === 'model:missing-1');
  assert.throws(() => b.importLesson(tb, { ...exported, format: 'eduworld-lesson' }), /LESSON_FORMAT_INVALID/);
  const student = b.contextActor(who('student', 1, 'cb'));
  assert.throws(() => b.importLesson(student, exported), /TEACHER_REQUIRED/);
  assert.throws(() => b.exportLesson(student, copy.id), /TEACHER_REQUIRED/);
});

test('eduworld: an import stops at 100 lessons a class (LESSON_LIMIT) and a class grown past the size guard is rolled back', () => {
  const a = modelRoom('ca');
  const ta = a.contextActor(who('teacher', 1, 'ca'));
  const record = a.createLesson(ta, lessonWithModels(1));
  const exported = a.exportLesson(ta, record.id);
  for (let n = 1; n < 100; n += 1) a.data.lessons[`l${n}`] = { ...a.data.lessons[record.id], id: `l${n}` };
  assert.throws(() => a.importLesson(ta, exported), (e) => e.code === 'LESSON_LIMIT' && e.status === 409);
  assert.equal(Object.keys(a.data.lessons).length, 100);
  // the gateway keeps 12MB a class: a save that would pass the store's limit fails and leaves the data as it was
  // (here: room for two such lessons, the third import is refused)
  const lessonBytes = Buffer.byteLength(JSON.stringify(a.data.lessons[record.id]));
  const base = { ...empty(), classes: { cs: { id: 'cs', ownerId: 'teacher-cs-1', title: '우리 반', code: null, students: [], currentRun: null } } };
  const maxBytes = Buffer.byteLength(JSON.stringify(base)) + Math.floor(lessonBytes * 2.5);
  const small = modelRoom('cs', new MemoryStore(base, { maxBytes }));
  const ts = small.contextActor(who('teacher', 1, 'cs'));
  small.importLesson(ts, exported);
  small.importLesson(ts, exported);
  assert.throws(() => small.importLesson(ts, exported), (e) => e.code === 'STATE_WRITE_FAILED');
  assert.equal(Object.keys(small.data.lessons).length, 2, 'the refused import left nothing behind');
  assert.ok(Buffer.byteLength(JSON.stringify(small.data)) <= maxBytes);
  // and the class still works
  assert.equal(small.library(ts).length, 2);
});

/** Collect every key name and every string value in a JSON value. */
function keysAndStrings(value, keys = new Set(), strings = new Set()) {
  if (Array.isArray(value)) value.forEach((v) => keysAndStrings(v, keys, strings));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { keys.add(k); keysAndStrings(v, keys, strings); }
  else if (typeof value === 'string') strings.add(value);
  return { keys, strings };
}

test('eduworld: export over HTTP is teacher only, this class only, and names no lesson, teacher, class, student, run or time', async () => {
  const proc = await start();
  await restore(proc, 'klass-ex9');
  await restore(proc, 'c2');
  const t = who('teacher', 1, 'klass-ex9');
  const { record, snapshot } = await startLesson(proc, 'klass-ex9');
  // a run happened: a student moved and asked for help
  const s1 = who('student', 1, 'klass-ex9');
  await connectTab(proc, s1, 'tab-student-1');
  await call(proc, s1, 'POST', '/api/command', { classId: 'klass-ex9', runId: snapshot.run.id, round: 0, requestId: 'req-help-1', tabId: 'tab-student-1', action: 'help' });
  const r = await call(proc, t, 'GET', `/api/lessons/${record.id}/export`);
  assert.equal(r.status, 200, r.text);
  const data = r.json();
  assert.equal(data.format, 'tg-eduworld-lesson/v1');
  assert.equal(data.packVersion, PACK_VERSION);
  assert.equal(data.title, record.draft.title);
  assert.equal(data.assets.length, 5);
  assert.equal(data.curriculum.reviewed, false);
  const { keys, strings } = keysAndStrings(data);
  for (const key of ['ownerId', 'revisions', 'sharedFrom', 'createdAt', 'classId', 'runId', 'actors', 'results', 'students', 'lesson']) assert.ok(!keys.has(key), `no ${key}`);
  assert.ok(!('version' in data) && !('id' in data), 'no lesson version or id (map and seafloor keep their own format versions)');
  for (const value of [record.id, record.revisions[0].id, snapshot.run.id, 'teacher-klass-ex9-1', 'student-klass-ex9-1', 'klass-ex9', '김은지 선생님', '학생1', '학생2']) {
    assert.ok(![...strings].some((s) => s.includes(value)), `no ${value}`);
  }
  assert.ok(!/\b20\d\d-\d\d-\d\dT/.test(r.text) && !/1[6-9]\d{11}/.test(r.text), 'no time');
  // students cannot, other classes cannot
  const s = await call(proc, s1, 'GET', `/api/lessons/${record.id}/export`);
  assert.equal(s.status, 403);
  assert.equal(s.json().error, 'TEACHER_REQUIRED');
  const other = await call(proc, who('teacher', 1, 'c2'), 'GET', `/api/lessons/${record.id}/export`);
  assert.equal(other.status, 403);
  assert.equal(other.json().error, 'LESSON_FORBIDDEN');
  assert.equal((await call(proc, t, 'GET', '/api/lessons/no-such-lesson/export')).json().error, 'LESSON_FORBIDDEN');
  proc.stop();
});

test('eduworld: import over HTTP checks format, source, size and lengths, drops unknown fields and makes a fresh draft', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  await restore(proc, 'c2');
  const t1 = who('teacher', 1, 'c1'), t2 = who('teacher', 1, 'c2');
  const original = (await call(proc, t1, 'POST', '/api/lessons', lessonWithModels(3))).json();
  const data = (await call(proc, t1, 'GET', `/api/lessons/${original.id}/export`)).json();
  const imp = (ctx, value) => call(proc, ctx, 'POST', '/api/lessons/import', value);
  // a student cannot import, even a good one
  const st = await imp(who('student', 1, 'c2'), { data, source: { id: SHARE, author_name: 'x' } });
  assert.equal(st.status, 403);
  assert.equal(st.json().error, 'TEACHER_REQUIRED');
  // format, source id, body, lengths
  for (const [value, code, status = 400] of [
    [{ data: { ...data, format: 'tg-edu-runner-map/v1' } }, 'LESSON_FORMAT_INVALID'],
    [{ data: { ...data, format: undefined } }, 'LESSON_FORMAT_INVALID'],
    [{ data: [data] }, 'LESSON_FORMAT_INVALID'],
    [{}, 'LESSON_FORMAT_INVALID'],
    [[data], 'LESSON_FORMAT_INVALID'],
    [{ data, source: { id: 'A1'.repeat(32) } }, 'SOURCE_INVALID'],
    [{ data, source: { id: SHARE.slice(1) } }, 'SOURCE_INVALID'],
    [{ data, source: 'x' }, 'SOURCE_INVALID'],
    [{ data: { ...data, title: '가'.repeat(81) } }, 'LESSON_TITLE_OR_SUBJECT'],
    [{ data: { ...data, title: '   ' } }, 'LESSON_TITLE_OR_SUBJECT'],
    [{ data: { ...data, landmarks: [{ ...data.landmarks[0], name: '가'.repeat(33) }, ...data.landmarks.slice(1)] } }, 'LANDMARK_INVALID'],
    [{ data: { ...data, curriculum: { ...data.curriculum, notes: 'x'.repeat(1001) } } }, 'CURRICULUM_INVALID'],
    [{ data: { ...data, curriculum: { ...data.curriculum, source: 'javascript:alert(1)' } } }, 'CURRICULUM_INVALID'],
    [{ data: { ...data, processLessons: [{ ...data.processLessons[0], steps: data.processLessons[0].steps.map((s) => ({ ...s, guide: 'x'.repeat(301) })) }] } }, 'STEP_GUIDE_INVALID'],
    [{ data: { ...data, padding: 'x'.repeat(64000) } }, 'LESSON_INVALID'],
    [{ data: { ...data, padding: 'x'.repeat(90 * 1024) } }, 'BODY_TOO_LARGE', 413],
  ]) {
    const r = await imp(t2, value);
    assert.equal(r.status, status, `${code}: ${r.text}`);
    assert.equal(r.json().error, code);
  }
  assert.deepEqual((await call(proc, t2, 'GET', '/api/lessons')).json(), [], 'nothing came in');
  // unknown and foreign fields are dropped; id, owner, versions, revisions and origin are this server's
  const dirty = {
    ...data, id: original.id, ownerId: 'teacher-c1-1', version: 7, revisions: [{ id: 'r', number: 1, lesson: data }], sharedFrom: { id: 'f'.repeat(64), authorName: '가짜' },
    classId: 'c1', createdAt: 1, script: '<script>x</script>',
    landmarks: data.landmarks.map((p) => ({ ...p, html: '<b>x</b>', ownerId: 'x' })),
    assets: data.assets.map((x) => ({ ...x, owner: 'x', url: 'https://example.invalid/x.glb' })),
    curriculum: { ...data.curriculum, reviewed: true, teacher: '김은지' },
  };
  const ok = await imp(t2, { data: dirty, source: { id: SHARE, author_name: `\u0007${'가'.repeat(50)}\n` } });
  assert.equal(ok.status, 200, ok.text);
  const copy = ok.json();
  assert.notEqual(copy.id, original.id);
  assert.equal(copy.ownerId, 'teacher-c2-1');
  assert.deepEqual([copy.version, copy.revisions], [1, []]);
  assert.deepEqual(copy.sharedFrom, { id: SHARE, authorName: '가'.repeat(40) });
  assert.equal(copy.draft.curriculum.reviewed, false, 'the importing teacher reviews it');
  const { keys } = keysAndStrings(copy.draft);
  assert.ok(!('version' in copy.draft) && !('id' in copy.draft));
  for (const key of ['format', 'ownerId', 'revisions', 'sharedFrom', 'classId', 'createdAt', 'script', 'html', 'owner', 'url', 'teacher']) assert.ok(!keys.has(key), `dropped ${key}`);
  assert.deepEqual(Object.keys(copy.draft).filter((k) => !(k in original.draft)), [], 'only the fields a saved lesson has');
  assert.equal(lessonRows(copy.assetRows).length, 3, 'with the rows of its models');
  // without a source it is still a draft of this class, with no origin
  const plain = await imp(t2, { data });
  assert.equal(plain.status, 200);
  assert.equal(plain.json().sharedFrom, null);
  const list = (await call(proc, t2, 'GET', '/api/lessons')).json();
  assert.equal(list.length, 2);
  // the class it came from is untouched
  assert.equal((await call(proc, t1, 'GET', '/api/lessons')).json().length, 1);
  // a draft from the sharing cannot be run before the teacher reviews and publishes it
  for (const n of [1, 2]) await call(proc, who('student', n, 'c2'), 'GET', '/api/me');
  const early = await call(proc, t2, 'POST', '/api/start', { classId: 'c2', lessonId: copy.id, practice: true, mode: 'lesson' });
  assert.equal(early.json().error, 'PUBLISHED_REVISION_REQUIRED');
  proc.stop();
});

test('eduworld: an unknown assetId is refused with the ids; another pack version is taken when every id is here', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const original = (await call(proc, t, 'POST', '/api/lessons', lessonWithModels(2))).json();
  const data = (await call(proc, t, 'GET', `/api/lessons/${original.id}/export`)).json();
  const missing = { ...data, assets: [data.assets[0], { ...data.assets[1], assetId: 'model:not-in-this-pack-77' }] };
  const same = await call(proc, t, 'POST', '/api/lessons/import', { data: missing });
  assert.equal(same.status, 400);
  assert.equal(same.json().error, 'ASSET_UNKNOWN');
  assert.deepEqual(same.json().assetIds, ['model:not-in-this-pack-77']);
  assert.match(same.json().message, /model:not-in-this-pack-77/);
  assert.doesNotMatch(same.json().message, /더 새로운 자료 묶음/, 'same pack version: no word about a newer pack');
  const newer = await call(proc, t, 'POST', '/api/lessons/import', { data: { ...missing, packVersion: String(Number(PACK_VERSION) + 1) } });
  assert.equal(newer.json().error, 'ASSET_UNKNOWN');
  assert.match(newer.json().message, /이 수업은 더 새로운 자료 묶음으로 만들어졌습니다/);
  // a lesson noted with another pack version whose ids are all here comes in, noted with this server's version
  const other = await call(proc, t, 'POST', '/api/lessons/import', { data: { ...data, packVersion: '0.9' } });
  assert.equal(other.status, 200, other.text);
  assert.equal(other.json().draft.packVersion, PACK_VERSION);
  // the answer of an ordinary refused save stays as it was (no message, no ids)
  const plainSave = await call(proc, t, 'POST', '/api/lessons', { ...data, format: undefined, assets: missing.assets });
  assert.deepEqual(plainSave.json(), { error: 'ASSET_UNKNOWN' });
  proc.stop();
});

test('eduworld: where an imported lesson came from stays through reopening the room and a restore in a fresh process', async () => {
  const a = await start();
  await restore(a, 'c1');
  const t = who('teacher', 1, 'c1', 'r1');
  const original = (await call(a, t, 'POST', '/api/lessons', lessonWithModels(1))).json();
  const data = (await call(a, t, 'GET', `/api/lessons/${original.id}/export`)).json();
  const copy = (await call(a, t, 'POST', '/api/lessons/import', { data, source: { id: SHARE, author_name: '박나래' } })).json();
  assert.deepEqual(copy.sharedFrom, { id: SHARE, authorName: '박나래' });
  // reopen the room (a new run_id): lessons are class data
  const t2 = who('teacher', 1, 'c1', 'r2');
  const reopened = (await call(a, t2, 'GET', '/api/lessons')).json();
  assert.deepEqual(reopened.find((l) => l.id === copy.id).sharedFrom, copy.sharedFrom);
  const saved = (await http(`${a.base}/__thinkgrow/state?class_id=c1`)).json();
  a.stop();
  const b = await start();
  assert.equal((await restore(b, 'c1', saved.state)).status, 204);
  const back = (await call(b, t2, 'GET', `/api/lessons/${copy.id}`)).json();
  assert.deepEqual(back.sharedFrom, copy.sharedFrom);
  assert.deepEqual(back.draft, copy.draft);
  b.stop();
});

/**
 * Every place in the screens' code that turns a string into markup, with what it is given: {file, sink, fixed}.
 * fixed: the argument is one string literal (no ${...}, nothing joined to it), so no lesson text can reach it.
 */
function markupSinks(dir) {
  const out = [];
  for (const file of readdirSync(dir)) {
    const code = readFileSync(join(dir, file), 'utf8');
    for (const m of code.matchAll(/\b(innerHTML|outerHTML)\s*\+?=|insertAdjacentHTML\b|document\.write|createContextualFragment|DOMParser|srcdoc|\beval\(|new Function\(/g)) {
      let at = m.index + m[0].length;
      if (m[0].startsWith('insertAdjacentHTML')) at = code.indexOf(',', at) + 1;
      else if (!/HTML\s*=$/.test(m[0])) { out.push({ file, sink: m[0], fixed: false }); continue; }
      while (/\s/.test(code[at])) at += 1;
      const quote = code[at];
      let fixed = false;
      if (["'", '"', '`'].includes(quote)) {
        let end = at + 1;
        while (end < code.length && code[end] !== quote) end += code[end] === '\\' ? 2 : 1;
        const literal = code.slice(at + 1, end);
        let next = end + 1;
        while (/\s/.test(code[next])) next += 1;
        fixed = !(quote === '`' && literal.includes('${')) && [';', ')', ','].includes(code[next]);
      }
      out.push({ file, sink: m[0], fixed });
    }
  }
  return out;
}

test('eduworld: lesson texts never become markup: every HTML sink in the screens takes a fixed string; the worksheet escapes', async () => {
  const sinks = markupSinks(join(GAME, 'public', 'src'));
  assert.ok(sinks.length >= 4, 'the known fixed templates are found (entry-controls, entry-editor, map-editor)');
  assert.deepEqual(sinks.filter((s) => !s.fixed), [], 'no markup built from a value');
  assert.deepEqual(sinks.filter((s) => s.file === 'share.js'), [], 'the sharing screen builds no markup at all');
  // the self-check of the check: a joined value is caught
  const probe = mkdtempSync(join(tmpdir(), 'tg-eduworld-sinks-'));
  try {
    writeFileSync(join(probe, 'a.js'), "a.innerHTML='<b>'+lesson.title+'</b>';b.insertAdjacentHTML('beforeend',`<i>${x}</i>`);c.innerHTML='<p>fixed</p>';");
    assert.deepEqual(markupSinks(probe).map((s) => s.fixed), [false, false, true]);
  } finally { rmSync(probe, { recursive: true, force: true }); }
  // the printable worksheet (HTML made on the server) escapes the lesson's texts
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const lesson = lessonWithModels(1);
  lesson.title = '<script>window.__x=1</script>제목';
  lesson.landmarks[0].name = '<img src=x onerror=1>';
  lesson.curriculum.standardCode = '<b>굵게</b>';
  const record = (await call(proc, t, 'POST', '/api/lessons', lesson)).json();
  const sheet = await call(proc, t, 'GET', `/api/worksheet?lessonId=${record.id}`);
  assert.equal(sheet.status, 200);
  assert.ok(!sheet.text.includes('<script>') && !sheet.text.includes('<img') && !sheet.text.includes('<b>'), 'no tag from the lesson');
  assert.ok(sheet.text.includes('&lt;script&gt;window.__x=1&lt;/script&gt;제목') && sheet.text.includes('&lt;img src=x onerror=1&gt;'));
  proc.stop();
});

test('eduworld: the class data size guard rolls back and reports STATE_WRITE_FAILED', () => {
  const { MemoryStore, empty } = require(join(GAME, 'server', 'store.cjs'));
  const store = new MemoryStore(empty(), { maxBytes: 4096 });
  store.data.lessons.a = { small: true };
  store.save();
  store.data.lessons.b = { big: 'x'.repeat(5000) };
  assert.throws(() => store.save(), (err) => err.code === 'STATE_WRITE_FAILED');
  assert.deepEqual(Object.keys(store.data.lessons), ['a'], 'rolled back to the last good copy');
});

// ---------------------------------------------------------------- the asset spec rules
test('eduworld: models are named by hash only; built-in models are found in the pack file list', () => {
  const pack = JSON.parse(readFileSync(join(GAME, 'data', 'asset-pack.json'), 'utf8'));
  const builtins = Assets.list().filter((s) => s.glb && !s.id.startsWith('model:'));
  assert.ok(builtins.length >= 13);
  for (const spec of builtins) assert.match(spec.glb.hash, /^[a-f0-9]{64}$/, spec.id);
  assert.equal(Assets.get('glb:regional-hanok-004').glb.hash, pack.files['library/buildings/regional-housing-62/01-hanok/ew3d-bld-res-hanok-004-v1.glb'].hash);
  // interiors (spaces.js profiles) resolve through the same list
  const Spaces = require(join(GAME, 'public', 'src', 'spaces.js'));
  for (const profile of Object.values(Spaces.PROFILES)) assert.match(Assets.fileHash(profile.glb) || '', /^[a-f0-9]{64}$/, profile.id);
  const base = { name: 'x', version: 1, category: 'prop', dimensions: { width: 1, depth: 1, height: 1 }, anchor: { x: 0, y: 0, z: 0 }, rotationAxis: 'y', collision: { type: 'box', width: 1, depth: 1, height: 1 }, entrance: null, materials: { source: 's', textures: [] }, package: { path: 'library/x.glb' }, license: { author: 'a', license: 'b' } };
  assert.throws(() => Assets.register({ ...base, id: 'test:url', glb: { url: 'assets/library/x.glb' } }), /ASSET_HASH_INVALID/);
  assert.throws(() => Assets.register({ ...base, id: 'test:both', glb: { hash: 'a'.repeat(64), url: 'https://example.invalid/x.glb' } }), /ASSET_HASH_INVALID/);
  assert.throws(() => Assets.register({ ...base, id: 'test:label', package: { path: 'https://example.invalid/x.glb' }, glb: { hash: 'a'.repeat(64) } }), /ASSET_PATH_INVALID/);
  Assets.register({ ...base, id: 'test:ok', glb: { hash: 'b'.repeat(64) } });
  assert.equal(Assets.modelHash(Assets.get('test:ok')), 'b'.repeat(64));
  // the screens never build a model address: no 'assets/' fetch, no catalog URL, one loader entry
  const src = join(GAME, 'public', 'src');
  for (const file of readdirSync(src)) {
    const code = readFileSync(join(src, file), 'utf8');
    // (assets.js reads data/asset-catalog.json with require() on the server only)
    assert.ok(!/fetch\(\s*['"`]assets\/|fetch\([^)]*asset-catalog|EduGLBLoader\.load\(/.test(code), `${file} fetches models only by hash`);
  }
});

test('eduworld: the screens use no storage, dialogs, external addresses or status polling', () => {
  const pub = join(GAME, 'public');
  const files = [...readdirSync(pub).filter((f) => /\.(html|css)$/.test(f)).map((f) => join(pub, f)), ...readdirSync(join(pub, 'src')).map((f) => join(pub, 'src', f))];
  for (const file of files) {
    const code = readFileSync(file, 'utf8');
    assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|\balert\(|\bconfirm\(|\bprompt\(|window\.open\(|target="_blank"/.test(code), `${file}: storage, dialogs or popups`);
    assert.ok(!/(src|href)=["']https?:|url\(["']?https?:|fetch\(\s*['"`]https?:/.test(code), `${file}: external address`);
    assert.ok(!/\/api\/status/.test(code), `${file}: status polling`);
  }
  // the teacher screen polls only while its stream is down
  const teacher = readFileSync(join(pub, 'src', 'teacher.js'), 'utf8');
  assert.match(teacher, /setInterval\(\(\)=>\{if\(!streamLive&&/);
  // no secondary-school choices
  for (const name of ['teacher.html', 'room.html']) assert.ok(!/중학|고등|중1|고1/.test(readFileSync(join(pub, name), 'utf8')));
});

// ---------------------------------------------------------------- package and the app's own inspection
test('eduworld: the package builds, is the same zip twice, has no model files, and passes our inspection', async () => {
  const { inspectServerZip } = await import('../../tools/lib/server-rules.js');
  const one = buildServerPackage(GAME);
  const two = buildServerPackage(GAME);
  assert.equal(one.ok, true, (one.errors || []).join('\n'));
  assert.ok(one.zip.equals(two.zip), 'same input, same zip');
  const check = inspectServerZip(one.zip);
  assert.equal(check.valid, true, check.reasons.join('\n'));
  assert.equal(one.fileName, 'tg-eduworld-3d-1.0.0.zip');
  assert.ok(one.zip.length < 16 * 1024 * 1024, `zip ${one.zip.length} bytes`);
  assert.ok(!one.files.some((f) => /\.glb$/i.test(f)), 'no GLB in the package');
  assert.ok(one.files.includes('data/asset-catalog.json') && one.files.includes('data/asset-pack.json'));
  assert.ok(!one.files.some((f) => /home\.html|student\.html|map-lab|performance|\.cmd$|platform\.cjs/.test(f)), 'no own login page, dev pages or LAN files');
  assert.deepEqual(one.manifest.asset_packs, [{ id: 'eduworld-library', version: PACK_VERSION }]);
  assert.deepEqual(one.manifest.transports, ['http', 'sse']);
  assert.equal(one.manifest.storage.persists_data, true);
  assert.equal(one.manifest.permissions.identity, 'display_name');
  assert.deepEqual(one.manifest.permissions.content_sharing, ['lesson'], 'lessons can be shared between teachers (GAME-S4)');
  assert.deepEqual(one.manifest.ui, { modals: false, pointer_lock: false, fullscreen: false, downloads: true });
  // the catalog in the package is the one the pack was built with
  const pack = JSON.parse(readFileSync(join(GAME, 'data', 'asset-pack.json'), 'utf8'));
  assert.equal(pack.id, 'eduworld-library');
  assert.equal(pack.version, PACK_VERSION);
});

const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = candidates.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')));
const PYTHON = process.env.PYTHON || 'python';
const appSkip = !APP ? 'app repo not found (set THINKGROW_APP_REPO)' : spawnSync(PYTHON, ['-I', '--version']).status !== 0 ? 'python not found' : false;
const INSPECT = `
import sys, json
sys.path.insert(0, sys.argv[1])
from cloud.server_game_package import inspect_server_package
try:
    r = inspect_server_package(sys.stdin.buffer.read())
    out = {k: r.get(k) for k in ('valid', 'reasons', 'warnings', 'file_count', 'manifest')}
except Exception as exc:
    out = {'valid': False, 'reasons': [str(exc)], 'warnings': [], 'file_count': 0, 'manifest': None}
print(json.dumps(out))
`;

test('eduworld: the app\'s own inspect_server_package accepts the zip (only the GAME-V1 limits may differ)', { skip: appSkip }, (t) => {
  const inspect = (zip) => {
    const run = spawnSync(PYTHON, ['-I', '-c', INSPECT, APP], { input: zip, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
    assert.equal(run.status, 0, String(run.stderr));
    return JSON.parse(run.stdout.toString('utf8'));
  };
  const built = buildServerPackage(GAME);
  const result = inspect(built.zip);
  // (an app checkout from before its GAME-S2 does not know content_sharing and leaves it out)
  const appKnowsSharing = readFileSync(join(APP, 'cloud', 'server_game_package.py'), 'utf8').includes('content_sharing');
  const sharing = (answer) => { if (appKnowsSharing) assert.deepEqual(answer.manifest.permissions.content_sharing, ['lesson'], 'the app keeps the lesson sharing'); };
  if (result.valid) { sharing(result); return; }
  t.diagnostic(`first answer of the app: ${result.reasons.join(' | ')}`);
  assert.ok(result.reasons.every((r) => /timeout_seconds|max_concurrency/.test(r)), `unexpected reasons: ${result.reasons.join('\n')}`);
  const entries = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
  const manifest = JSON.parse(entries.find((e) => e.path === 'manifest.json').data.toString('utf8'));
  manifest.resources.timeout_seconds = 300;
  manifest.resources.max_concurrency = Math.min(manifest.resources.max_concurrency, 100);
  entries.find((e) => e.path === 'manifest.json').data = Buffer.from(JSON.stringify(manifest));
  const second = inspect(writeZip(entries));
  assert.equal(second.valid, true, `the app still refuses: ${second.reasons.join('\n')}`);
  sharing(second);
});

test('eduworld: a late student joins a free exploration run too, outdoors at the start point', () => {
  const m = modelRoom('cx');
  const t = m.contextActor(who('teacher', 1, 'cx'));
  for (const n of [1, 2]) m.contextActor(who('student', n, 'cx'));
  const lesson = Lessons.defaultLesson('english');
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: 'X' };
  const rec = m.createLesson(t, lesson);
  const pub = m.publish(t, rec.id, rec.version);
  assert.equal(m.library(t)[0].revisions[0].exploreReady, false, 'no building to enter: the screen turns free exploration off');
  const runId = m.start(t, { classId: 'cx', lessonId: rec.id, revisionId: pub.revisions[0].id }).run.id;
  // (the default lessons have no building to enter, so the run is turned into exploration the way start() does it)
  const run = m.data.runs[runId];
  run.mode = 'explore';
  for (const a of Object.values(run.actors)) Object.assign(a, { spaceId: 'outdoor', floorId: 'ground', spaceEpoch: 0 });
  const late = m.contextActor(who('student', 3, 'cx'));
  assert.equal(run.actors[late.id].spaceId, 'outdoor');
  m.connect(late, 'tab-student-3');
  const seen = m.snapshot(late, 'cx');
  assert.equal(seen.run.mode, 'explore');
  assert.equal(seen.run.selfSequence, 0);
  assert.ok(seen.run.players.some((p) => p.id === late.id && p.spaceId === 'outdoor'));
});

test('every error code the server or the lesson checks can send has a Korean message', () => {
  const { messages } = require(join(GAME, 'public', 'src', 'messages.js'));
  const src = join(GAME, 'public', 'src');
  const server = join(GAME, 'server');
  // Never shown as a message: ENTRY_CANCELLED is the player's own cancel (the screen ignores it);
  // glb-loader.js throws GLB_* parser codes that the view turns into "model not loaded" itself.
  const skipCodes = new Set(['ENTRY_CANCELLED']);
  const skipFiles = new Set(['glb-loader.js']);
  const found = new Map();
  const add = (code, file) => { if (/^[A-Z][A-Z0-9_]*$/.test(code) && !skipCodes.has(code)) found.set(code, file); };
  const files = [
    ...readdirSync(src).filter((f) => f.endsWith('.js') && !skipFiles.has(f)).map((f) => join(src, f)),
    join(GAME, 'server.js'),
    ...readdirSync(server).filter((f) => f.endsWith('.cjs')).map((f) => join(server, f)),
  ];
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    if (file.startsWith(src)) for (const m of text.matchAll(/\bfail\(\s*(['"])([A-Z][A-Z0-9_]*)\1/g)) add(m[2], file);
    if (file.endsWith('.cjs')) for (const m of text.matchAll(/\bneed\([^;]*?,\s*(['"])([A-Z][A-Z0-9_]*)\1\s*(?:,\s*\d+\s*)?\)/g)) add(m[2], file);
    for (const m of text.matchAll(/\bFault\(\s*(['"])([A-Z][A-Z0-9_]*)\1/g)) add(m[2], file);
    for (const m of text.matchAll(/\bError\(\s*(['"])([A-Z][A-Z0-9_]*)\1\s*\)/g)) add(m[2], file);
  }
  assert.ok(found.size > 100, 'the scan should find the codes (found ' + found.size + ')');
  const missing = [...found].filter(([code]) => !/[ㄱ-힣]/.test(messages[code] || '')).map(([code, file]) => code + ' (' + file.slice(GAME.length + 1) + ')');
  assert.deepEqual(missing, []);
});

test('explain turns codes into Korean', () => {
  const { messages, studentMessages, explain } = require(join(GAME, 'public', 'src', 'messages.js'));
  assert.equal(explain('ASSET_OVERLAP'), messages.ASSET_OVERLAP);
  assert.equal(explain('PAIR_NOT_FOUND', { role: 'student' }), studentMessages.PAIR_NOT_FOUND);
  assert.equal(explain('ASSET_OVERLAP', { role: 'student' }), messages.ASSET_OVERLAP, 'student falls back to the teacher table');
  assert.match(explain('DESTINATION_UNREACHABLE:park'), /목적지/);
  assert.equal(explain('NO_SUCH_CODE', { role: 'student' }), '잘 안 됐어요. 다시 해 보고, 계속되면 선생님께 알려 주세요.');
  assert.equal(explain('NO_SUCH_CODE'), '요청을 처리하지 못했습니다. 입력을 확인한 뒤 다시 시도해 주세요. (코드: NO_SUCH_CODE)');
  const english = explain(new TypeError("Cannot read properties of undefined (reading '0')"));
  assert.equal(english, '요청을 처리하지 못했습니다. 입력을 확인한 뒤 다시 시도해 주세요.');
  assert.doesNotMatch(explain(new TypeError('x is not a function'), { role: 'student' }), /[a-z]/i);
  assert.equal(explain('수업 파일을 읽지 못했습니다.'), '수업 파일을 읽지 못했습니다.');
  const coded = Object.assign(new Error('English text'), { code: 'RATE_LIMIT' });
  assert.equal(explain(coded), messages.RATE_LIMIT);
  assert.equal(explain(new Error('MAP_SIZE')), messages.MAP_SIZE);
  for (const code of ['TAB_REPLACED', 'SESSION_EXPIRED', 'SESSION_ENDED', 'CLASS_FORBIDDEN', 'CLASS_FULL', 'CLASS_FROZEN', 'RATE_LIMIT', 'RUN_STALE', 'ROUND_STALE', 'PAIR_NOT_FOUND', 'PAIR_NOT_ACTIVE', 'NAVIGATOR_REQUIRED', 'RUNNER_REQUIRED', 'STUDENT_REQUIRED', 'GUIDE_NOT_READY', 'PHRASE_INVALID', 'WORK_INVALID', 'SEQUENCE_INVALID', 'MOVEMENT_INVALID', 'PROCESS_ACTIVE', 'PROCESS_NOT_ACTIVE', 'PROCESS_MISMATCH', 'STEP_MISMATCH', 'STREAM_CAPACITY', 'CONNECT_REQUIRED', 'TAB_INVALID', 'UNSAFE_ROUTE', 'SPACE_STALE', 'ENTRANCE_TOO_FAR', 'ENTRY_EXPIRED', 'EXIT_TOO_FAR', 'INTERIOR_NOT_READY', 'STATE_WRITE_FAILED', 'TEXT_INVALID']) {
    assert.ok(studentMessages[code], code);
  }
});

// ---------------------------------------------------------------- what a class keeps (lessons, ended runs, saved copy)
test('eduworld: a teacher deletes a saved lesson (current version only); a started run keeps its copy', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  const { record, snapshot } = await startLesson(proc);
  const del = (body, ctx = t) => call(proc, ctx, 'POST', `/api/lessons/${record.id}/delete`, body);
  assert.equal((await del({ expectedVersion: record.version }, who('student', 1))).status, 403);
  assert.equal((await del({ expectedVersion: record.version - 1 })).json().error, 'EDIT_CONFLICT');
  const done = await del({ expectedVersion: record.version });
  assert.equal(done.status, 200, done.text);
  assert.deepEqual((await call(proc, t, 'GET', '/api/lessons')).json(), []);
  const now = (await call(proc, t, 'GET', '/api/state?classId=c1')).json();
  assert.equal(now.run.id, snapshot.run.id);
  assert.equal(now.run.lesson.title, record.draft.title, 'the running run still has its lesson');
  assert.equal((await del({ expectedVersion: record.version })).json().error, 'LESSON_FORBIDDEN');
  proc.stop();
});

test('eduworld: ended runs keep only results, answers and the roster, and at most 20 stay', () => {
  const m = modelRoom('ck');
  const t = m.contextActor(who('teacher', 1, 'ck'));
  for (const n of [1, 2]) m.contextActor(who('student', n, 'ck'));
  const lesson = Lessons.defaultLesson('english');
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: 'X' };
  const rec = m.createLesson(t, lesson);
  const pub = m.publish(t, rec.id, rec.version);
  const ids = [];
  for (let k = 0; k < 25; k += 1) {
    const runId = m.start(t, { classId: 'ck', lessonId: rec.id, revisionId: pub.revisions[0].id }).run.id;
    ids.push(runId);
    m.data.runs[runId].results['x:0'] = { pairId: 'x', round: 0 };
    m.control(t, { classId: 'ck', runId, action: 'end' });
    assert.deepEqual(m.data.runs[runId].receipts, {}, 'receipts go when a run ends');
  }
  const runs = Object.values(m.data.runs);
  assert.equal(runs.length, 21, '20 ended runs and the current one');
  const current = m.data.runs[ids.at(-1)];
  assert.ok(current.lesson && !current.compact, 'the current run is whole');
  const old = m.data.runs[ids.at(-2)];
  assert.equal(old.compact, true);
  assert.equal(old.lesson, undefined);
  assert.deepEqual(old.results, { 'x:0': { pairId: 'x', round: 0 } });
  assert.deepEqual(Object.values(old.actors).map((a) => a.name).sort(), ['학생1', '학생2']);
  assert.equal(m.data.runs[ids[0]], undefined, 'the oldest went');
  // a failed start leaves the ended current run whole (the screens still read it)
  assert.throws(() => m.start(t, { classId: 'ck', lessonId: rec.id, revisionId: 'nope' }), /REVISION_NOT_FOUND/);
  assert.ok(m.data.runs[ids.at(-1)].lesson);
  assert.ok(m.snapshot(t, 'ck').run.lesson);
});

test('eduworld: walking alone does not change the saved copy; a real change does', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const { snapshot } = await startLesson(proc);
  const students = [who('student', 1), who('student', 2)];
  for (const [i, s] of students.entries()) await connectTab(proc, s, `tab-student-${i + 1}`);
  const roles = [];
  for (const [i, s] of students.entries()) roles.push((await call(proc, s, 'GET', `/api/state?classId=c1&tabId=tab-student-${i + 1}`)).json().run.pair.role);
  const r = roles.indexOf('runner');
  const saved = async () => (await http(`${proc.base}/__thinkgrow/state?class_id=c1`)).json();
  const before = await saved();
  for (let n = 1; n <= 3; n += 1) await call(proc, students[r], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: `req-walk-${n}`, tabId: `tab-student-${r + 1}`, action: 'move', x: 1, z: 0, seq: n });
  const unchanged = await http(`${proc.base}/__thinkgrow/state?class_id=c1&have=${before.digest}`);
  assert.equal(unchanged.status, 304, 'the gateway has nothing new to save');
  await call(proc, students[1 - r], 'POST', '/api/command', { classId: 'c1', runId: snapshot.run.id, round: 0, requestId: 'req-help-walk', tabId: `tab-student-${2 - r}`, action: 'help' });
  const after = await saved();
  assert.notEqual(after.digest, before.digest);
  const runner = Object.values(after.state.data.runs[snapshot.run.id].actors).find((a) => a.id === students[r].actor_id);
  assert.ok(runner.x > 0, 'the walk is in the saved copy with the next real change');
  proc.stop();
});

test('eduworld: a stream over the class limit is refused with a blocked event (an EventSource cannot read a status)', async () => {
  const proc = await start();
  await restore(proc, 'c1');
  const t = who('teacher', 1);
  assert.equal((await call(proc, t, 'GET', '/api/me')).status, 200);
  const open = [];
  for (let i = 0; i < 40; i += 1) open.push(await openStream(`${proc.base}/api/events?classId=c1`, header(t)));
  for (const s of open) assert.equal((await s.next()).event, 'message');
  const over = await openStream(`${proc.base}/api/events?classId=c1`, header(t));
  assert.equal(over.status, 200);
  const ev = await over.next();
  assert.equal(ev.event, 'blocked');
  assert.equal(JSON.parse(ev.data).error, 'STREAM_CAPACITY');
  for (const s of [...open, over]) s.close();
  proc.stop();
});

test('eduworld: a student does not see who asked for help; the demo avatar reaches students as a position; round 2 is the other task', () => {
  const m = modelRoom('ch');
  const t = m.contextActor(who('teacher', 1, 'ch'));
  const [a, b] = [1, 2].map((n) => m.contextActor(who('student', n, 'ch')));
  m.connect(a, 'tab-student-1'); m.connect(b, 'tab-student-2');
  const lesson = Lessons.defaultLesson('social');
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: 'X' };
  const rec = m.createLesson(t, lesson);
  const pub = m.publish(t, rec.id, rec.version);
  const runId = m.start(t, { classId: 'ch', lessonId: rec.id, revisionId: pub.revisions[0].id }).run.id;
  m.command(b, { classId: 'ch', runId, requestId: 'req-help-b', action: 'help' }, 'tab-student-2');
  const seenByA = m.snapshot(a, 'ch').run.players.find((p) => p.id === b.id);
  assert.equal(seenByA.help, false, 'another student does not see the help request');
  assert.equal(m.snapshot(b, 'ch').run.players.find((p) => p.id === b.id).help, true, 'the student sees their own');
  assert.equal(m.snapshot(t, 'ch').run.players.find((p) => p.id === b.id).help, true, 'the teacher sees it');
  m.control(t, { classId: 'ch', runId, action: 'demo_start', x: 0, z: 0 });
  assert.deepEqual(Object.keys(m.snapshot(a, 'ch').run.teacherDemo).sort(), ['active', 'heading', 'x', 'y', 'z']);
  for (let k = 0; k < 40; k += 1) {
    const [first, second] = m.newPair(lesson, ['x'], '').variants;
    assert.notEqual(first % 2, second % 2, 'the two rounds of a two-way task differ');
    assert.ok(second >= 0 && second < 16);
  }
});

test('eduworld: the teacher demo avatar walks like a student (same walk), and a run needs a reviewed revision', () => {
  let now = 1e12;
  const data = empty();
  data.classes.cw = { id: 'cw', ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
  const m = new Classroom(new MemoryStore(data), { classId: 'cw', packVersion: '1', now: () => now });
  const t = m.contextActor(who('teacher', 1, 'cw'));
  for (const n of [1, 2]) m.contextActor(who('student', n, 'cw'));
  const lesson = Lessons.defaultLesson('english');
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: 'X' };
  const rec = m.createLesson(t, lesson);
  assert.throws(() => m.start(t, { classId: 'cw', lessonId: rec.id, practice: true }), /PUBLISHED_REVISION_REQUIRED/);
  const pub = m.publish(t, rec.id, rec.version);
  const runId = m.start(t, { classId: 'cw', lessonId: rec.id, revisionId: pub.revisions[0].id }).run.id;
  m.control(t, { classId: 'cw', runId, action: 'demo_start', x: 0, z: 0 });
  for (let seq = 1; seq <= 4; seq += 1) { now += 100; m.control(t, { classId: 'cw', runId, action: 'demo_move', dx: 0, dz: -1, seq }); }
  const demo = m.data.runs[runId].teacherDemo;
  assert.ok(demo.z < -1, `the demo avatar walked north: z=${demo.z}`);
  assert.ok(Number.isFinite(demo.y) && demo.surfaceId, 'it stands on a surface');
  assert.equal(demo.heading, Math.atan2(0, -1));
});

test('eduworld: the 31st student is refused (CLASS_FULL) and the teacher is told how many could not come in', () => {
  const m = modelRoom('cf');
  const t = m.contextActor(who('teacher', 1, 'cf'));
  for (let n = 1; n <= 30; n += 1) m.contextActor(who('student', n, 'cf'));
  for (const n of [31, 32, 31]) assert.throws(() => m.contextActor(who('student', n, 'cf')), /CLASS_FULL/);
  assert.equal(m.snapshot(t, 'cf').class.turnedAway, 2, 'two students, each counted once');
  assert.equal(m.snapshot(m.contextActor(who('student', 1, 'cf')), 'cf').class.turnedAway, undefined, 'students are not told');
});

test('eduworld: after the room is reopened, a tab from before is refused (RUN_REPLACED) and the running run stays', async () => {
  const proc = await start();
  await restore(proc, 'c4');
  const t1 = who('teacher', 1, 'c4', 'r1'), s1 = who('student', 1, 'c4', 'r1');
  await call(proc, s1, 'GET', '/api/me');
  const t2 = who('teacher', 1, 'c4', 'r2'), s2 = [1, 2].map((n) => who('student', n, 'c4', 'r2'));
  for (const s of s2) await call(proc, s, 'GET', '/api/me');
  const record = await publishLesson(proc, t2, lessonWithModels(1));
  const started = await call(proc, t2, 'POST', '/api/start', { classId: 'c4', lessonId: record.id, revisionId: record.revisions[0].id, mode: 'lesson' });
  const runId = started.json().run.id;
  const old = await call(proc, s1, 'GET', '/api/me');
  assert.equal(old.status, 409);
  assert.equal(old.json().error, 'RUN_REPLACED');
  assert.equal((await call(proc, t1, 'GET', '/api/state?classId=c4')).status, 409, 'the old teacher tab too');
  const stream = await openStream(`${proc.base}/api/events?classId=c4&tabId=tab-old-tab-1`, header(s1));
  const ev = await stream.next();
  assert.equal(ev.event, 'blocked');
  assert.equal(JSON.parse(ev.data).error, 'RUN_REPLACED');
  stream.close();
  assert.equal((await call(proc, t2, 'GET', '/api/state?classId=c4')).json().run.id, runId, 'the running run is untouched');
  // the saved copy names the run id the class left, so a fresh process refuses it too
  assert.deepEqual((await http(`${proc.base}/__thinkgrow/state?class_id=c4`)).json().state.retired, ['r1']);
  proc.stop();
});
