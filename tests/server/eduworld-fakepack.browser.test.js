// tg-eduworld-3d in headless Chrome through the local test gateway with a FAKE asset pack: the catalog
// parts are built from data/asset-catalog.json (so the teacher's library and the lesson's models are
// real), but no GLB exists, so every model download is a 404. This needs no pack build folder, so
// the screens' behaviour is guarded on any machine that has Chrome.
// Needs Playwright (NODE_PATH) and Chrome (TEST_BROWSER_EXECUTABLE, else /opt/pw-browsers/chromium,
// else the "chrome" channel). TG_SKIP_BROWSER=1 skips it.
// Each test uses its own class (c1, c2, ...) so they do not affect each other.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT, startTestGateway } from './helpers.js';
import { pilotLesson, generatedLesson, withPlaceInside } from './eduworld-lessons.js';

const PACK_ID = 'eduworld-library';
const require = createRequire(import.meta.url);
const GAME_DIR = join(ROOT, 'server-games', 'tg-eduworld-3d');
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
// (with every test filtered out, node runs after() before this before() has finished, so nothing would close it)
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return require('playwright'); }
}

let browser;
let gw;
let packDir;
let skipReason = skip;
const contexts = [];
const problems = []; // console errors/warnings and page errors, with the screen's name
const launchers = new Map();

function slowFrames(context) {
  // Several 3D screens drawn on the CPU (SwiftShader) at full rate leave the browser too busy; draw 5 frames a second.
  return context.addInitScript(() => {
    window.requestAnimationFrame = (cb) => setTimeout(() => cb(performance.now()), 200);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
}

async function newContext() {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await slowFrames(context);
  contexts.push(context);
  return context;
}

function buildFakePack(dir) {
  const catalog = JSON.parse(readFileSync(join(GAME_DIR, 'data', 'asset-catalog.json'), 'utf8'));
  const groupAt = catalog.fields.indexOf('libraryGroup');
  const groups = new Map();
  for (const row of catalog.assets) {
    const key = row[groupAt];
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row);
  }
  const parts = [];
  for (const [key, rows] of groups) {
    const body = Buffer.from(JSON.stringify({ fields: catalog.fields, assets: rows }));
    const hash = createHash('sha256').update(body).digest('hex');
    mkdirSync(join(dir, 'blobs', hash.slice(0, 2)), { recursive: true });
    writeFileSync(join(dir, 'blobs', hash.slice(0, 2), `${hash}.json`), gzipSync(body));
    parts.push({ key, hash, count: rows.length });
  }
  // the players' characters and the people to talk with (assets/eduworld-3d/players, npcs; data/asset-pack.json
  // lists them), as the real pack has them
  const fileList = JSON.parse(readFileSync(join(GAME_DIR, 'data', 'asset-pack.json'), 'utf8'));
  for (const [path, entry] of Object.entries(fileList.files)) {
    const kind = /^characters\/(players|npcs)\//.exec(path)?.[1];
    if (!kind) continue;
    const body = readFileSync(join(ROOT, 'assets', 'eduworld-3d', kind, path.split('/').pop()));
    assert.equal(createHash('sha256').update(body).digest('hex'), entry.hash, path);
    mkdirSync(join(dir, 'blobs', entry.hash.slice(0, 2)), { recursive: true });
    writeFileSync(join(dir, 'blobs', entry.hash.slice(0, 2), `${entry.hash}.glb`), gzipSync(body));
  }
  // stand-in room models under their own hashes (the built-in interior rooms are not in this repository; a
  // test that enters a building points the page's pack file list at them, see standInRooms)
  for (const room of standInRoomModels()) {
    mkdirSync(join(dir, 'blobs', room.hash.slice(0, 2)), { recursive: true });
    writeFileSync(join(dir, 'blobs', room.hash.slice(0, 2), `${room.hash}.glb`), gzipSync(room.glb));
  }
  mkdirSync(join(dir, 'packs', PACK_ID, fileList.version), { recursive: true });
  writeFileSync(join(dir, 'packs', PACK_ID, fileList.version, 'pack.json'), JSON.stringify({ id: PACK_ID, version: fileList.version, catalog: { parts } }));
}

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  const exe = process.env.TEST_BROWSER_EXECUTABLE || (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : '');
  try {
    browser = await chromium.launch(exe ? { executablePath: exe, headless: true, args } : { channel: 'chrome', headless: true, args });
  } catch (err) {
    skipReason = `cannot start Chrome: ${String(err.message).split('\n')[0]}`;
    return;
  }
  packDir = mkdtempSync(join(tmpdir(), 'tg-fakepack-'));
  buildFakePack(packDir);
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000, assetPacks: { [PACK_ID]: packDir } });
});

after(async () => {
  for (const c of contexts) await c.close().catch(() => {});
  await browser?.close().catch(() => {});
  await gw?.close().catch(() => {});
  if (packDir) rmSync(packDir, { recursive: true, force: true });
});

/** One stand-in model per built-in interior room ('interiors/<profileId>-v1.glb'): a small quad that says which
 * room it is (asset.extras profileId / profileVersion, which the interior view checks). */
let roomModels = null;
function standInRoomModels() {
  if (roomModels) return roomModels;
  const files = JSON.parse(readFileSync(join(GAME_DIR, 'data', 'asset-pack.json'), 'utf8')).files || {};
  roomModels = Object.keys(files).filter((path) => /^interiors\/.+-v1\.glb$/.test(path)).map((path) => {
    const glb = Buffer.from(texturedGlb({ profileId: path.slice('interiors/'.length, -'-v1.glb'.length), profileVersion: 1 }));
    return { path, glb, hash: createHash('sha256').update(glb).digest('hex') };
  });
  return roomModels;
}
/** In this browser context the page's pack file list points the built-in interior rooms at their stand-ins, so a
 * student's entry (which loads the room first) can finish. */
async function standInRooms(context) {
  const rooms = new Map(standInRoomModels().map((room) => [room.path, room.hash]));
  await context.route('**/src/asset-files.js', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/"(interiors\/[^"]+)":\{"hash":"[a-f0-9]{64}"/g, (all, path) => (rooms.has(path) ? `"${path}":{"hash":"${rooms.get(path)}"` : all));
    await route.fulfill({ response, body });
  });
}

/** Open a screen of class `klass` from that class's launcher page; wait until `ready` is true in its frame. */
async function enter(context, klass, role, student, ready) {
  const key = `${klass}`;
  let launcher = launchers.get(context)?.get(key);
  if (!launcher) {
    launcher = await context.newPage();
    await launcher.goto(`${gw.appOrigin}/?game=tg-eduworld-3d&class=${klass}&students=3`, { timeout: 90000 });
    if (!launchers.has(context)) launchers.set(context, new Map());
    launchers.get(context).set(key, launcher);
  }
  const name = `${klass}/${role}${role === 'student' ? student : ''}`;
  const popup = context.waitForEvent('page', { timeout: 90000 });
  await launcher.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`, { noWaitAfter: true });
  const page = await popup;
  page.on('pageerror', (e) => problems.push({ name, type: 'pageerror', text: e.message }));
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) problems.push({ name, type: m.type(), text: m.text().slice(0, 300) }); });
  const end = Date.now() + 120000;
  for (;;) { // the game server may still be starting (503): wait and look again
    try {
      const frame = await (await page.waitForSelector('iframe')).contentFrame();
      await frame.waitForFunction(ready, null, { timeout: 5000, polling: 200 });
      return { page, frame };
    } catch (e) { if (Date.now() > end) throw e; }
  }
}
const TEACHER_READY = () => document.getElementById('teacher-name')?.textContent.trim().length > 0;
const STUDENT_READY = () => window.EduWorldRoom?.state?.()?.actor?.role === 'student';
const teacher = (ctx, k) => enter(ctx, k, 'teacher', 1, TEACHER_READY);
const student = (ctx, k, n) => enter(ctx, k, 'student', n, STUDENT_READY);
const text = (f, id) => f.evaluate((i) => document.getElementById(i)?.textContent ?? '', id);
const versionSaved = (f) => f.waitForFunction(() => /판본 1개/.test(document.getElementById('lesson-version').textContent), null, { timeout: 15000 });
const reviewAndPublish = async (f) => {
  await f.fill('#standard-code', '[4영01-02]');
  await f.check('#reviewed');
  await f.click('#publish-lesson');
  await versionSaved(f);
};

// A lesson with `count` catalog models (one per kind, small enough to place near the middle).
function lessonWithModels(count) {
  const L = require(join(GAME_DIR, 'public', 'src', 'lessons.js'));
  const AS = require(join(GAME_DIR, 'public', 'src', 'assets.js'));
  const lesson = L.defaultLesson('english');
  lesson.title = '모델 수업';
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: 'X' };
  const kinds = new Set();
  const picked = [];
  for (const spec of AS.list()) {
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
    try { L.validate(next); lesson.assets = next.assets; } catch { /* spot taken */ }
  }
  assert.equal(lesson.assets.length, count, 'lesson has the wanted models');
  return lesson;
}

// Save + publish a lesson and start a run through the screen's own API object.
const startRunWith = (frame, lesson) => frame.evaluate(async (data) => {
  const api = window.EduApi;
  const rec = await api.request('lessons', { method: 'POST', data });
  const pub = await api.request('lessons/' + rec.id + '/publish', { method: 'POST', data: { expectedVersion: rec.version } });
  const me = await api.request('me');
  await api.request('start', { method: 'POST', data: { classId: me.actor.classId, lessonId: rec.id, revisionId: pub.revisions[0].id, mode: 'lesson' } });
}, lesson);

const t = (name, fn) => test(`browser: ${name}`, { skip: false, timeout: 300000 }, async (ctx) => {
  if (skipReason) return ctx.skip(skipReason);
  try { await fn(ctx); } finally { // free this test's screens: leftover 3D pages slow every later test
    for (const c of contexts.splice(0)) { launchers.delete(c); await c.close().catch(() => {}); }
  }
});

t('teacher start flow: hint, review and save, run panel picks it, start with two students', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c1');
  const f = tc.frame;
  await f.click('[data-panel="run-panel"]');
  await f.waitForTimeout(800);
  const empty = await f.evaluate(() => ({ disabled: document.getElementById('start-run').disabled, hint: document.getElementById('run-hint').textContent, practice: !!document.getElementById('practice') }));
  assert.equal(empty.disabled, true);
  assert.ok(empty.hint.trim().length > 0, 'a hint says why start is off');
  assert.equal(empty.practice, false);
  await f.click('[data-panel="lesson-panel"]');
  await reviewAndPublish(f);
  for (const n of [1, 2]) await student(context, 'c1', n);
  await f.click('[data-panel="run-panel"]');
  await f.waitForTimeout(1000);
  const ready = await f.evaluate(() => ({ lesson: document.getElementById('run-lesson').selectedOptions[0]?.textContent, revision: document.getElementById('run-revision').selectedOptions[0]?.textContent, disabled: document.getElementById('start-run').disabled }));
  assert.ok(ready.lesson && ready.lesson.trim().length > 0, 'the run panel chose the saved lesson');
  assert.match(ready.revision, /판본 1/);
  assert.equal(ready.disabled, false);
  await f.click('#start-run');
  await f.waitForFunction(() => /진행 중/.test(document.getElementById('live-summary').textContent), null, { timeout: 15000 });
  assert.equal(await f.evaluate(() => !!document.getElementById('practice')), false);
});

t('late student joins as waiting, no blocked banner, help request reaches the teacher', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c2');
  const f = tc.frame;
  await reviewAndPublish(f);
  const s1 = await student(context, 'c2', 1);
  await student(context, 'c2', 2);
  await f.click('[data-panel="run-panel"]');
  await f.waitForTimeout(800);
  await f.click('#start-run');
  await s1.frame.waitForFunction(() => window.EduWorldRoom.state()?.run?.status === 'running', null, { timeout: 30000 });
  const s3 = await enter(context, 'c2', 'student', 3, () => window.EduWorldRoom?.state?.()?.run?.pair);
  const late = await s3.frame.evaluate(() => ({ role: window.EduWorldRoom.state().run.pair.role, hidden: document.getElementById('pause-banner').hidden }));
  assert.equal(late.role, 'waiting');
  assert.equal(late.hidden, true, 'no blocked banner');
  const name = await s3.frame.evaluate(() => window.EduWorldRoom.state().actor.name);
  assert.ok(name);
  await s3.frame.click('#help');
  await f.waitForFunction((n) => document.getElementById('live-summary').textContent.includes(n), name, { timeout: 15000 });
});

t('missing models: few requests, all 404, one notice', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c3');
  const s1 = await student(context, 'c3', 1);
  await student(context, 'c3', 2);
  const bucket = gw.buckets.get(PACK_ID);
  await startRunWith(tc.frame, lessonWithModels(3));
  await s1.frame.waitForFunction(() => window.EduWorldRoom.state()?.run?.status === 'running', null, { timeout: 30000 });
  const mark = bucket.requests.length;
  const notices = [];
  for (let i = 0; i < 60; i++) {
    await s1.page.waitForTimeout(500);
    const n = await s1.frame.evaluate(() => { const el = document.getElementById('room-notice'); return el && !el.hidden ? el.textContent : ''; });
    if (n && notices.at(-1) !== n) notices.push(n);
  }
  // (the town's own buildings, map.js TOWN_MODELS, are not in this pack either: each screen asks for each once, and
  // says nothing about them; counted apart)
  const AS = require(join(GAME_DIR, 'public', 'src', 'assets.js')), M = require(join(GAME_DIR, 'public', 'src', 'map.js'));
  const town = M.TOWN_MODELS.map((m) => AS.get(m.id).glb.hash), isTown = (r) => town.some((h) => r.path.includes(h));
  const all = bucket.requests.slice(mark), requests = all.filter((r) => !isTown(r));
  assert.ok(requests.length <= 2 * 3, `bucket requests ${requests.length} <= screens x models`);
  assert.ok(all.filter(isTown).length <= 2 * town.length, `town requests ${all.filter(isTown).length}`);
  assert.ok(requests.every((r) => r.status === 404), `statuses ${[...new Set(requests.map((r) => r.status))]}`);
  assert.equal(notices.filter((n) => /일부 모형을 불러오지 못해/.test(n)).length, 1, JSON.stringify(notices));
});

t('device without WebGL: notice shown, canvas hidden, task panel drawn', async () => {
  const context = await newContext();
  await context.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return /webgl/i.test(type) ? null : get.call(this, type, ...rest); };
  });
  const tc = await teacher(context, 'c4');
  await reviewAndPublish(tc.frame);
  const s1 = await student(context, 'c4', 1);
  await student(context, 'c4', 2);
  await tc.frame.click('[data-panel="run-panel"]');
  await tc.frame.waitForTimeout(800);
  await tc.frame.click('#start-run');
  await s1.frame.waitForFunction(() => window.EduWorldRoom.state()?.run?.pair, null, { timeout: 30000 });
  await s1.page.waitForTimeout(1500);
  const r = await s1.frame.evaluate(() => ({ note: !!document.querySelector('.no-3d') && document.querySelector('.no-3d').getBoundingClientRect().height > 0, canvasHidden: document.getElementById('room-scene').hidden, panel: document.getElementById('task-panel').innerText.trim().length }));
  assert.equal(r.note, true);
  assert.equal(r.canvasHidden, true);
  assert.ok(r.panel > 0, 'task panel has content');
});

t('teacher files: worksheet download, compact JSON export, import clears review', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c5');
  const f = tc.frame;
  await f.fill('#standard-code', 'X');
  await f.check('#reviewed');
  await f.click('#publish-lesson');
  await versionSaved(f);
  const urlBefore = f.url();
  let dl = tc.page.waitForEvent('download', { timeout: 15000 });
  await f.click('#worksheet');
  const sheet = await dl;
  const html = readFileSync(await sheet.path(), 'utf8');
  assert.equal(sheet.suggestedFilename(), 'eduworld-worksheet-r1.html');
  assert.match(html, /판본 1/);
  assert.match(html, /onclick="print\(\)"/);
  assert.ok(!/classroom\.css/.test(html), 'no external css');
  assert.equal(f.url(), urlBefore, 'the screen stays');
  dl = tc.page.waitForEvent('download', { timeout: 15000 });
  await f.click('#export-lesson');
  const file = await (await dl).path();
  assert.ok(!readFileSync(file, 'utf8').includes('\n'), 'one line');
  await f.setInputFiles('#import-lesson', file);
  await f.waitForFunction(() => document.getElementById('import-lesson').value === '' && !document.getElementById('reviewed').checked, null, { timeout: 15000 });
});

t('delete a lesson needs two presses; unsaved edits are marked and "new lesson" needs two presses', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c6');
  const f = tc.frame;
  await f.click('#save-lesson');
  await f.waitForFunction(() => document.getElementById('library').options.length > 1, null, { timeout: 15000 });
  const options = await f.evaluate(() => document.getElementById('library').options.length);
  await f.selectOption('#library', { index: 1 });
  const label = await text(f, 'delete-lesson');
  await f.click('#delete-lesson');
  assert.notEqual(await text(f, 'delete-lesson'), label, 'first press arms the button');
  assert.equal(await f.evaluate(() => document.getElementById('library').options.length), options, 'nothing deleted yet');
  await f.click('#delete-lesson');
  await f.waitForFunction((n) => document.getElementById('library').options.length < n, options, { timeout: 15000 });
  // dirty mark
  const mark = () => f.evaluate(() => !document.getElementById('lesson-dirty').hidden);
  await f.click('#save-lesson');
  await f.waitForTimeout(1000);
  assert.equal(await mark(), false, 'clean after save');
  await f.fill('#lesson-title', '바꾼 제목');
  assert.equal(await mark(), true, 'dirty after edit');
  await f.click('#new-lesson');
  await f.waitForTimeout(300);
  assert.equal(await f.inputValue('#lesson-title'), '바꾼 제목', 'first press keeps the edit');
  await f.click('#new-lesson');
  await f.waitForTimeout(500);
  assert.notEqual(await f.inputValue('#lesson-title'), '바꾼 제목', 'second press starts a new lesson');
  assert.equal(await mark(), false);
});

t('error messages: Korean for an empty title, earlier window told it was replaced', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c7');
  await tc.frame.fill('#lesson-title', '');
  await tc.frame.click('#save-lesson');
  await tc.frame.waitForFunction(() => /[가-힣]/.test(document.getElementById('notice').textContent), null, { timeout: 10000 });
  const notice = await text(tc.frame, 'notice');
  assert.ok(!/^[\sA-Za-z_:.\d-]+$/.test(notice.trim()), `notice is not an English code: ${notice}`);
  const a = await student(context, 'c7', 1);
  await student(context, 'c7', 1);
  await a.frame.waitForFunction(() => !document.getElementById('pause-banner').hidden, null, { timeout: 30000 });
  assert.match(await text(a.frame, 'pause-title'), /다른 창에서 들어왔어요/);
});

// A textured model made here: one quad, a base colour texture (a 1024x1024 PNG, red on the left half, blue on the
// right) and a normal texture that the screens leave out. Returns the GLB bytes as a plain array.
function texturedGlb(extras = null) {
  const { deflateSync } = require('node:zlib');
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const out = Buffer.alloc(12 + data.length); out.writeUInt32BE(data.length, 0); out.write(type, 4, 'ascii'); data.copy(out, 8); out.writeUInt32BE(crc(Buffer.concat([Buffer.from(type, 'ascii'), data])), 8 + data.length); return out; };
  const size = 1024, raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) { const at = y * (size * 3 + 1) + 1 + x * 3; raw[at] = x < size / 2 ? 220 : 20; raw[at + 1] = 20; raw[at + 2] = x < size / 2 ? 20 : 220; }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  const positions = Buffer.from(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]).buffer);
  const uvs = Buffer.from(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]).buffer);
  const indices = Buffer.from(new Uint16Array([0, 2, 1, 0, 3, 2]).buffer);
  const pad = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
  const parts = [positions, uvs, pad(indices), pad(png)];
  const offsets = []; let at = 0; for (const b of parts) { offsets.push(at); at += b.length; }
  const bin = Buffer.concat(parts);
  const json = {
    asset: { version: '2.0', ...(extras ? { extras } : {}) }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, TEXCOORD_0: 1 }, indices: 2, material: 0 }] }],
    materials: [{ pbrMetallicRoughness: { baseColorTexture: { index: 0 }, metallicFactor: 0 }, normalTexture: { index: 0 } }],
    textures: [{ source: 0, sampler: 0 }], samplers: [{ wrapS: 33071, wrapT: 33071 }], images: [{ bufferView: 3, mimeType: 'image/png' }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: [{ buffer: 0, byteOffset: offsets[0], byteLength: positions.length }, { buffer: 0, byteOffset: offsets[1], byteLength: uvs.length }, { buffer: 0, byteOffset: offsets[2], byteLength: indices.length }, { buffer: 0, byteOffset: offsets[3], byteLength: png.length }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 4, type: 'VEC3', min: [-1, 0, -1], max: [1, 0, 1] },
      { bufferView: 1, componentType: 5126, count: 4, type: 'VEC2' },
      { bufferView: 2, componentType: 5123, count: 6, type: 'SCALAR' },
    ],
  };
  const jsonBytes = Buffer.from(JSON.stringify(json)); const jsonPadded = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
  const total = 12 + 8 + jsonPadded.length + 8 + bin.length, glb = Buffer.alloc(total);
  glb.writeUInt32LE(0x46546c67, 0); glb.writeUInt32LE(2, 4); glb.writeUInt32LE(total, 8);
  glb.writeUInt32LE(jsonPadded.length, 12); glb.writeUInt32LE(0x4e4f534a, 16); jsonPadded.copy(glb, 20);
  glb.writeUInt32LE(bin.length, 20 + jsonPadded.length); glb.writeUInt32LE(0x004e4942, 24 + jsonPadded.length); bin.copy(glb, 28 + jsonPadded.length);
  return [...glb];
}

t('textured model: drawn with its base colour texture (scaled to 512px, 256px in the light mode), other textures left out', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c8');
  const result = await tc.frame.evaluate(async (bytes) => {
    const L = window.EduGLBLoader, read = async () => { const wanted = []; const model = await L.withTextures(L.parse(new Uint8Array(bytes).buffer, wanted), wanted); const material = model.meshes[0].material; return { map: material.map ? { w: material.map.image.width, h: material.map.image.height, flipY: material.map.flipY } : null, normalMap: material.normalMap || null, leftover: 'json' in model || 'binary' in model }; };
    const normal = await read();
    L.setTextureSize(256); const light = await read(); L.setTextureSize(512);
    // a texture that cannot be decoded: the model is still drawn, with its base colour
    const broken = new Uint8Array(bytes); const at = broken.findIndex((b, i) => b === 0x89 && broken[i + 1] === 0x50 && broken[i + 2] === 0x4e && broken[i + 3] === 0x47); broken[at + 1] = 0;
    const wanted = []; const model = await L.withTextures(L.parse(broken.buffer, wanted), wanted);
    return { normal, light, brokenMeshes: model.meshes.length, brokenMap: Boolean(model.meshes[0].material.map) };
  }, texturedGlb());
  assert.deepEqual(result.normal.map, { w: 512, h: 512, flipY: false }, 'the 1024px texture is scaled to 512px');
  assert.equal(result.normal.normalMap, null, 'the normal texture is left out');
  assert.equal(result.normal.leftover, false, 'the file buffers are not kept on the model');
  assert.equal(result.light.map.w, 256);
  assert.equal(result.brokenMeshes, 1);
  assert.equal(result.brokenMap, false);
  // drawn from above: the left half red, the right half blue (texture orientation and colour space; the quad has no
  // normals of its own, so this also checks the ones the loader works out)
  const pixels = await tc.frame.evaluate(async (bytes) => {
    const T = window.THREE, L = window.EduGLBLoader, wanted = [];
    const model = await L.withTextures(L.parse(new Uint8Array(bytes).buffer, wanted), wanted);
    model.meshes[0].material.side = T.DoubleSide;
    const canvas = document.createElement('canvas'); canvas.width = 64; canvas.height = 64;
    const renderer = new T.WebGLRenderer({ canvas, preserveDrawingBuffer: true }); renderer.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene(); scene.add(new T.AmbientLight(0xffffff, 1)); scene.add(model.scene);
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10); camera.position.set(0, 5, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    const gl = renderer.getContext(), px = new Uint8Array(4), at = (x, y) => { gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [...px.slice(0, 3)]; };
    const out = { left: at(16, 32), right: at(48, 32) };
    renderer.dispose();
    return out;
  }, texturedGlb());
  assert.ok(pixels.left[0] > 150 && pixels.left[2] < 80, `left is red: ${pixels.left}`);
  assert.ok(pixels.right[2] > 150 && pixels.right[0] < 80, `right is blue: ${pixels.right}`);
});

// A skinned, animated model (a player character): one triangle at the tip of a two-bone arm, under an armature scaled
// 0.01 as exporters write it (bones in centimetres, the points in metres), and a clip turning the arm a quarter round.
function skinnedGlb() {
  const f32 = (a) => Buffer.from(new Float32Array(a).buffer);
  const parts = [
    f32([0, 1, 0, 0.1, 1, 0, 0, 1.1, 0]), // points (metres)
    Buffer.from([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]), // all on the second bone
    f32([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
    // inverse bind matrices: the root at 0.01 scale, the tip 100 cm up from it
    f32([100, 0, 0, 0, 0, 100, 0, 0, 0, 0, 100, 0, 0, 0, 0, 1, 100, 0, 0, 0, 0, 100, 0, 0, 0, 0, 100, 0, 0, -100, 0, 1]),
    f32([0, 1]), f32([0, 0, 0, 1, 0, 0, Math.SQRT1_2, Math.SQRT1_2]),
  ];
  const offsets = []; let at = 0; for (const b of parts) { offsets.push(at); at += b.length; }
  const bin = Buffer.concat(parts);
  const json = {
    asset: { version: '2.0' }, scene: 0, scenes: [{ nodes: [0] }],
    nodes: [{ name: 'Armature', scale: [0.01, 0.01, 0.01], children: [1, 3] }, { name: 'root', children: [2] }, { name: 'tip', translation: [0, 100, 0] }, { name: 'body', mesh: 0, skin: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0, JOINTS_0: 1, WEIGHTS_0: 2 } }] }],
    skins: [{ joints: [1, 2], inverseBindMatrices: 3 }],
    animations: [{ name: 'Wave', channels: [{ sampler: 0, target: { node: 1, path: 'rotation' } }], samplers: [{ input: 4, output: 5, interpolation: 'LINEAR' }] }],
    buffers: [{ byteLength: bin.length }],
    bufferViews: parts.map((b, i) => ({ buffer: 0, byteOffset: offsets[i], byteLength: b.length })),
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [0, 1, 0], max: [0.1, 1.1, 0] },
      { bufferView: 1, componentType: 5121, count: 3, type: 'VEC4' },
      { bufferView: 2, componentType: 5126, count: 3, type: 'VEC4' },
      { bufferView: 3, componentType: 5126, count: 2, type: 'MAT4' },
      { bufferView: 4, componentType: 5126, count: 2, type: 'SCALAR', min: [0], max: [1] },
      { bufferView: 5, componentType: 5126, count: 2, type: 'VEC4' },
    ],
  };
  const jsonBytes = Buffer.from(JSON.stringify(json)); const jsonPadded = Buffer.concat([jsonBytes, Buffer.alloc((4 - (jsonBytes.length % 4)) % 4, 0x20)]);
  const total = 12 + 8 + jsonPadded.length + 8 + bin.length, glb = Buffer.alloc(total);
  glb.writeUInt32LE(0x46546c67, 0); glb.writeUInt32LE(2, 4); glb.writeUInt32LE(total, 8);
  glb.writeUInt32LE(jsonPadded.length, 12); glb.writeUInt32LE(0x4e4f534a, 16); jsonPadded.copy(glb, 20);
  glb.writeUInt32LE(bin.length, 20 + jsonPadded.length); glb.writeUInt32LE(0x004e4942, 24 + jsonPadded.length); bin.copy(glb, 28 + jsonPadded.length);
  return [...glb];
}

t('skinned model: bones bend its points (in metres under a 0.01 armature), its clip plays, and copies move on their own', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c9');
  const result = await tc.frame.evaluate(async (bytes) => {
    const T = window.THREE, L = window.EduGLBLoader, model = L.parse(new Uint8Array(bytes).buffer, []);
    // where the first point is drawn (in the world), worked out as the shader does
    const point = (scene) => { scene.updateMatrixWorld(true); let mesh = null; scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; }); mesh.skeleton.update(); const v = new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position, 0); mesh.boneTransform(0, v); return v.applyMatrix4(mesh.matrixWorld).toArray().map((x) => Math.round(x * 100) / 100); };
    const mesh = model.meshes[0], rest = point(model.scene);
    const { scene: copy, uuids } = L.cloneScene(model.scene); copy.position.set(5, 0, 0);
    const mixer = new T.AnimationMixer(copy); const action = mixer.clipAction(L.cloneClip(model.animations[0], uuids)); action.setLoop(T.LoopOnce); action.clampWhenFinished = true; action.play(); mixer.update(1);
    let bones = 0; model.scene.traverse((o) => { if (o.isBone) bones++; });
    return { skinned: mesh.isSkinnedMesh, skinning: mesh.material.skinning, culled: mesh.frustumCulled, bones, clips: model.animations.map((c) => [c.name, c.duration, c.tracks.length]), rest, turned: point(copy), original: point(model.scene) };
  }, skinnedGlb());
  assert.deepEqual([result.skinned, result.skinning, result.culled, result.bones], [true, true, false, 2]);
  assert.deepEqual(result.clips, [['Wave', 1, 1]]);
  assert.deepEqual(result.rest, [0, 1, 0], 'drawn where the file puts it, not 100 times smaller');
  assert.deepEqual(result.turned, [4, 0, 0], 'the copy, 5 m along, with its arm turned a quarter round');
  assert.deepEqual(result.original, [0, 1, 0], 'the original does not move with its copy');
});

// 3D editor step 0 (docs/plans/eduworld-3d-free-camera-editor-2026-11-21.md): a pixel of the 3D view picks the
// map point drawn there, from several camera angles; and a tool gives the same result whichever surface
// hands it the point (the 2D map's click, or the tool input the 3D view will use).
t('map editor: 3D view picks the map point under a pixel; tool input is the same from any surface', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c9');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForFunction(() => Boolean(window.EduWorldTeacher.mapEditor()?.e3d?.fold), null, { timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.fold(false)); // this test uses the card's own 2D map and preview
  assert.ok(await f.evaluate(() => window.EduWorldTeacher.mapEditor().view.camera.isPerspectiveCamera), 'the editor preview sees the map in perspective');
  await f.waitForFunction(() => { const v = window.EduWorldTeacher.mapEditor()?.view; return Boolean(v?.groundMesh && v.camera && v.width > 2); }, null, { timeout: 30000 });
  for (const camera of [{ yaw: 0, tilt: 0.72, zoom: 1 }, { yaw: 0.8, tilt: 0.72, zoom: 1.4 }, { yaw: -1.9, tilt: 0.45, zoom: 0.6 }]) {
    await f.evaluate((c) => Object.assign(window.EduWorldTeacher.mapEditor().view, c, { panX: 0, panZ: 0 }), camera);
    await f.waitForTimeout(1000); // a few (slowed) frames: the camera is placed in frame()
    const misses = await f.evaluate(() => {
      const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
      const r = view.canvas.getBoundingClientRect(), out = [];
      view.camera.updateMatrixWorld(true);
      for (let x = -18; x <= 18; x += 6) for (let z = -18; z <= 18; z += 6) {
        if (!M.onLand(world, x, z)) continue;
        const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera);
        if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) continue; // outside the view
        const hit = view.pickGround(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height);
        if (!hit || Math.hypot(hit.x - x, hit.z - z) > 0.5) out.push({ x, z, hit });
      }
      return out;
    });
    assert.deepEqual(misses, [], `camera ${JSON.stringify(camera)}`);
  }
  // the same building click through the tool input (as the 3D view will call it) and through the 2D map
  const first = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor();
    ed.$('tool').value = 'building';
    // points clearly beside a road (4..7 units from its middle), so a pixel of rounding cannot change the side
    const world = window.EduLessons.worldFor(ed.lesson), M = window.EduMap, spots = [];
    for (let x = -60; x <= 60; x += 3) for (let z = -60; z <= 60; z += 3) {
      const d = Math.min(...world.segments.map((e) => M.edgeDistance(x, z, e)));
      if (d >= 4 && d <= 7 && M.onLand(world, x, z)) spots.push([x, z]);
    }
    for (const [x, z] of spots.slice(0, 40)) {
      const before = ed.lesson.assets.length;
      ed.toolDown({ x, z }, { pointerId: 7, button: 0, shiftKey: false, capture: ed.view.canvas, surface: '3d' });
      if (ed.lesson.assets.length > before) { const a = ed.lesson.assets.at(-1); return { x, z, asset: { x: a.x, z: a.z, rotation: a.rotation } }; }
    }
    return null;
  });
  assert.ok(first, 'a building could be placed through the tool input');
  await f.click('[data-map="undo"]', { force: true });
  await f.evaluate(() => document.querySelector('[data-map="canvas"]').scrollIntoView({ block: 'center' }));
  const at = await f.evaluate(({ x, z }) => {
    const ed = window.EduWorldTeacher.mapEditor(), t = ed.transform(), r = ed.canvas.getBoundingClientRect();
    return { x: r.left + ((x - t.minX) * t.scale + t.ox) * r.width / 600, y: r.top + ((z - t.minZ) * t.scale + t.oz) * r.height / 600, count: ed.lesson.assets.length };
  }, first);
  const box = await page.locator('iframe').first().boundingBox();
  await page.mouse.click(box.x + at.x, box.y + at.y);
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().lesson.assets.length === n + 1, at.count, { timeout: 10000 });
  const second = await f.evaluate(() => { const a = window.EduWorldTeacher.mapEditor().lesson.assets.at(-1); return { x: a.x, z: a.z, rotation: a.rotation }; });
  assert.ok(Math.hypot(second.x - first.asset.x, second.z - first.asset.z) < 0.5, `2D ${JSON.stringify(second)} vs tool input ${JSON.stringify(first.asset)}`);
  assert.equal(second.rotation, first.asset.rotation);
});

// 3D editor step 1: the full-screen layer with the perspective free camera (keys, wheel, screen edge,
// minimap), a pixel still picks the map point under it, and closing puts the 2D map and preview back.
t('map editor: full-screen 3D layer, free perspective camera, edge scrolling, picking, and back', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c10');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 }); // (the map editor card starts folded to the 3D launcher)
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true && !document.querySelector('.e3d').hidden, null, { timeout: 10000 });
  const cam = () => f.evaluate(() => ({ ...window.EduWorldTeacher.mapEditor().view.free }));
  const frameBox = await page.locator('iframe').first().boundingBox();
  const cx = frameBox.x + frameBox.width / 2, cy = frameBox.y + frameBox.height / 2;
  await page.mouse.move(cx, cy);
  let before = await cam();
  await page.keyboard.down('KeyW'); await page.waitForTimeout(1200); await page.keyboard.up('KeyW');
  let after = await cam();
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 1, 'W moves the camera');
  before = after;
  await page.mouse.wheel(0, -400); await page.waitForTimeout(400);
  assert.ok((await cam()).distance < before.distance, 'the wheel zooms in');
  // screen edge: moves over the scene, not over the minimap
  before = await cam();
  await page.mouse.move(frameBox.x + 8, cy, { steps: 2 }); await page.waitForTimeout(1200);
  after = await cam();
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 0.5, 'resting at the left edge moves the camera');
  const mini = await f.locator('.e3d-minimap canvas').boundingBox();
  await page.mouse.move(mini.x + mini.width - 3, mini.y + 40, { steps: 2 }); await page.waitForTimeout(300);
  before = await cam(); await page.waitForTimeout(1000); after = await cam();
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 0.01, 'no edge scrolling over the minimap');
  // the setting turns it off
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.setEdgeScroll(false));
  await page.mouse.move(frameBox.x + 8, cy, { steps: 2 }); await page.waitForTimeout(300);
  before = await cam(); await page.waitForTimeout(1000); after = await cam();
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) < 0.01, 'edge scrolling can be turned off');
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.setEdgeScroll(true));
  await page.mouse.move(cx, cy);
  // picking with the perspective camera
  await page.keyboard.press('Home'); await page.waitForTimeout(800);
  const misses = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    const r = view.canvas.getBoundingClientRect(), out = [];
    view.camera.updateMatrixWorld(true);
    for (let x = -30; x <= 30; x += 10) for (let z = -30; z <= 30; z += 10) {
      if (!M.onLand(world, x, z)) continue;
      const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera);
      if (Math.abs(v.x) > 0.95 || Math.abs(v.y) > 0.95) continue;
      const hit = view.pickGround(r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height);
      if (!hit || Math.hypot(hit.x - x, hit.z - z) > 0.5) out.push({ x, z, hit });
    }
    return out;
  });
  assert.deepEqual(misses, []);
  // closing puts everything back
  await page.keyboard.press('Escape');
  await f.click('.e3d-exit');
  const back = await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(); return { hidden: document.querySelector('.e3d').hidden, preview: Boolean(document.querySelector('.map-preview [data-map="preview"]')), map: Boolean(document.querySelector('.map-surfaces [data-map="canvas"]')), free: Boolean(ed.view.freeMode) }; });
  assert.deepEqual(back, { hidden: true, preview: true, map: true, free: false });
});

// 3D editor step 2: placing on the 3D scene. A click on the scene gives the same building as a click on the
// 2D map at that point; the ghost turns red where nothing can stand and the click is refused; a lesson place
// moves; the eraser removes what was placed.
t('map editor: place on the 3D scene, same as the 2D map; blocked spots refused; places move; eraser', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c11');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 }); // (the map editor card starts folded to the 3D launcher)
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  // a spot clearly beside a road, then the camera looks at it from close by
  const spot = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), api = ed.e3d.api(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    api.big2D(false); api.setTool('building'); api.setMode('tool');
    for (let x = -80; x <= 80; x += 3) for (let z = -80; z <= 80; z += 3) {
      // the nearest road must be clearly the nearest (not a corner between two), so a pixel cannot change it
      // (pieces of the same straight road count as one: compare with roads running another way)
      const dir = (e) => { const dx = e.b.x - e.a.x, dz = e.b.z - e.a.z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
      const rows = world.segments.map((e) => ({ d: M.edgeDistance(x, z, e), u: dir(e) })).sort((p, q) => p.d - q.d), near = rows[0], d = near.d;
      const other = rows.find((r) => Math.abs(r.u[0] * near.u[0] + r.u[1] * near.u[1]) < 0.9);
      if (d >= 4 && d <= 7 && (!other || other.d - d > 3) && M.onLand(world, x, z) && !ed.placementPreview({ x, z })?.blocked) { const v = ed.view; v.freeLookAt(x, z); v.free.distance = 45; v.free.tilt = 1.1; return { x, z }; }
    }
    return null;
  });
  assert.ok(spot, 'a free spot beside a road');
  await page.waitForTimeout(1200);
  const screenOf = (p) => f.evaluate(({ x, z }) => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    view.camera.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera), r = view.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }, p);
  const frameBox = await page.locator('iframe').first().boundingBox();
  const at = await screenOf(spot);
  await page.mouse.move(frameBox.x + at.x, frameBox.y + at.y, { steps: 3 });
  await page.waitForTimeout(800);
  assert.ok(await f.evaluate(() => Boolean(window.EduWorldTeacher.mapEditor().view.placementPreview)), 'a ghost under the pointer');
  const count = await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.assets.length);
  await page.mouse.click(frameBox.x + at.x, frameBox.y + at.y);
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().lesson.assets.length === n + 1, count, { timeout: 10000 });
  const in3d = await f.evaluate(() => { const a = window.EduWorldTeacher.mapEditor().lesson.assets.at(-1); return { x: a.x, z: a.z, rotation: a.rotation }; });
  // the same point on the 2D map (opened large inside the layer)
  await page.keyboard.press('Control+KeyZ');
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().lesson.assets.length === n, count, { timeout: 10000 });
  const hit = await f.evaluate(({ x, y }) => window.EduWorldTeacher.mapEditor().view.pickGround(x, y), at);
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().big2D(true));
  await page.waitForTimeout(500);
  const at2d = await f.evaluate(({ x, z }) => { const ed = window.EduWorldTeacher.mapEditor(), t = ed.transform(), r = ed.canvas.getBoundingClientRect(); return { x: r.left + ((x - t.minX) * t.scale + t.ox) * r.width / 600, y: r.top + ((z - t.minZ) * t.scale + t.oz) * r.height / 600 }; }, hit);
  await page.mouse.click(frameBox.x + at2d.x, frameBox.y + at2d.y);
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().lesson.assets.length === n + 1, count, { timeout: 10000 });
  const in2d = await f.evaluate(() => { const a = window.EduWorldTeacher.mapEditor().lesson.assets.at(-1); return { x: a.x, z: a.z, rotation: a.rotation }; });
  assert.ok(Math.hypot(in2d.x - in3d.x, in2d.z - in3d.z) < 0.6, `3D ${JSON.stringify(in3d)} vs 2D ${JSON.stringify(in2d)}`);
  assert.equal(in2d.rotation, in3d.rotation);
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().big2D(false));
  // a tree in the middle of a road: red ghost, the click is refused with a notice
  const road = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), api = ed.e3d.api(), seg = window.EduLessons.worldFor(ed.lesson).segments.find((e) => Math.hypot((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2) < 30);
    api.setTool('tree'); api.setMode('tool'); api.setCheck('snap', false); // (grid snap would move the tree to a cell centre)
    const p = { x: (seg.a.x + seg.b.x) / 2, z: (seg.a.z + seg.b.z) / 2 };
    ed.view.freeLookAt(p.x, p.z);
    return { ...p, blocked: Boolean(ed.placementPreview(p)?.blocked) };
  });
  assert.ok(road.blocked, 'a tree on a road is blocked');
  await page.waitForTimeout(1200);
  const onRoad = await screenOf(road);
  await page.mouse.move(frameBox.x + onRoad.x, frameBox.y + onRoad.y, { steps: 3 });
  await page.waitForTimeout(800);
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().view.placementPreview?.children[0]?.material.color.getHex()), 0xff6f5e, 'the ghost is red');
  const before = await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.assets.length);
  await page.mouse.click(frameBox.x + onRoad.x, frameBox.y + onRoad.y);
  await page.waitForTimeout(800);
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.assets.length), before, 'nothing placed on the road');
  assert.ok(await f.evaluate(() => !document.querySelector('.e3d-toast').hidden), 'a notice says why');
  // the park entrance moves to a clicked road point
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().setTool('landmark:park'));
  await page.mouse.click(frameBox.x + onRoad.x, frameBox.y + onRoad.y);
  await page.waitForTimeout(800);
  const park = await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.landmarks.find((p) => p.id === 'park'));
  assert.ok(Math.hypot(park.x - road.x, park.z - road.z) < 1, `park at ${park.x},${park.z}`);
  // the eraser removes the building placed beside the road
  await f.evaluate((p) => { const ed = window.EduWorldTeacher.mapEditor(); ed.e3d.api().setTool('erase'); ed.view.freeLookAt(p.x, p.z); }, in2d);
  await page.waitForTimeout(1200);
  const onBuilding = await screenOf(in2d);
  const n = await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.assets.length);
  await page.mouse.click(frameBox.x + onBuilding.x, frameBox.y + onBuilding.y);
  await f.waitForFunction((k) => window.EduWorldTeacher.mapEditor().lesson.assets.length === k - 1, n, { timeout: 10000 });
});

// 3D editor step 3: roads on the 3D scene. A free curve dragged on the scene becomes a road students can
// walk; a straight road shows (before the second click) where it will cross roads, and makes junctions
// there; a road point is dragged to a new place.
t('map editor: draw roads on the 3D scene: free curve, straight road with junction preview, drag a road point', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c12');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 }); // (the map editor card starts folded to the 3D launcher)
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(); ed.$('road-manual').click(); });
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.roadMode === 'manual', null, { timeout: 10000 });
  const screenOf = (p) => f.evaluate(({ x, z }) => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    view.camera.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera), r = view.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }, p).then((q) => ({ x: q.x + frameBox.x, y: q.y + frameBox.y })); // (page coordinates: add where the game frame is)
  const frameBox = await page.locator('iframe').first().boundingBox();
  // an open stretch of land with no road, seen from above (inside a town block: the roads taken for hand
  // editing are all the town's streets, so the stretch is short enough to fit between them)
  const area = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), api = ed.e3d.api();
    api.big2D(false); api.setTool('road-sketch'); api.setMode('tool');
    for (let x = -70; x <= 50; x += 2) for (let z = -70; z <= 50; z += 2) {
      const pts = [[x, z], [x + 7, z + 5], [x + 14, z]];
      if (pts.every(([px, pz]) => M.onLand(world, px, pz) && !M.walkable(world, px, pz) && Math.min(...world.segments.map((e) => M.edgeDistance(px, pz, e))) > 7.6)) {
        ed.view.freeLookAt(x + 10, z + 4); ed.view.free.distance = 60; ed.view.free.tilt = 1.3; return pts.map(([px, pz]) => ({ x: px, z: pz }));
      }
    }
    return null;
  });
  assert.ok(area, 'open land for a road');
  await page.waitForTimeout(1200);
  const segs = () => f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.map.roadGraph.segments.length);
  const before = await segs();
  const [a, m, b] = [await screenOf(area[0]), await screenOf(area[1]), await screenOf(area[2])];
  await page.mouse.move(a.x, a.y); await page.mouse.down();
  await page.mouse.move(m.x, m.y, { steps: 10 }); await page.mouse.move(b.x, b.y, { steps: 10 });
  await page.waitForTimeout(400);
  assert.ok(await f.evaluate(() => Boolean(window.EduWorldTeacher.mapEditor().view.placementPreview)), 'the curve is drawn while dragging');
  await page.mouse.up();
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().lesson.map.roadGraph.segments.length > n, before, { timeout: 10000 });
  assert.ok(await f.evaluate((p) => window.EduMap.walkable(window.EduLessons.worldFor(window.EduWorldTeacher.mapEditor().lesson), p.x, p.z), area[1]), 'students can walk the new curve');
  // a straight road across an existing road: junction rings before the second click, a junction after it
  const cross = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), world = window.EduLessons.worldFor(ed.lesson), M = window.EduMap, api = ed.e3d.api();
    api.setTool('road-straight');
    const seg = world.segments.find((e) => Math.abs(e.a.x - e.b.x) < 0.01 && Math.abs(e.b.z - e.a.z) >= 10 && Math.abs(e.a.x) < 40 && Math.abs(e.a.z) < 40);
    const x = seg.a.x, z = (seg.a.z + seg.b.z) / 2;
    const p = { x: x - 9, z }, q = { x: x + 9, z };
    if (![p, q].every((o) => M.onLand(world, o.x, o.z))) return null;
    ed.view.freeLookAt(x, z); ed.view.free.distance = 55; ed.view.free.tilt = 1.3;
    return { p, q };
  });
  assert.ok(cross, 'a road to cross');
  await page.waitForTimeout(1200);
  const p1 = await screenOf(cross.p), p2 = await screenOf(cross.q);
  await page.mouse.click(p1.x, p1.y);
  await page.mouse.move(p2.x, p2.y, { steps: 5 }); await page.waitForTimeout(800);
  assert.match(await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().previewNote()), /교차로/);
  const segsBefore = await segs();
  await page.mouse.click(p2.x, p2.y);
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().lesson.map.roadGraph.segments.length >= n + 3, segsBefore, { timeout: 10000 });
  // drag a road point (the straight road's end) to a new place
  const node = await f.evaluate((q) => { const ed = window.EduWorldTeacher.mapEditor(); ed.e3d.api().setTool('road-node'); return ed.lesson.map.roadGraph.nodes.map((n) => ({ ...n, d: Math.hypot(n.x - q.x, n.z - q.z) })).sort((u, v) => u.d - v.d)[0]; }, cross.q);
  assert.ok(node.d < 4, 'the road end is a road point (clicks snap a little)');
  const from = await screenOf(node), to = await screenOf({ x: node.x + 3, z: node.z + 4 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().setCheck('snap', false)); // (grid snap would round the drop to 6 units)
  await page.mouse.move(from.x, from.y); await page.mouse.down(); await page.mouse.move(to.x, to.y, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(800);
  const moved = await f.evaluate((id) => window.EduWorldTeacher.mapEditor().lesson.map.roadGraph.nodes.find((n) => n.id === id), node.id);
  assert.ok(moved && Math.hypot(moved.x - (node.x + 3), moved.z - (node.z + 4)) < 1.5, `point moved to ${moved?.x},${moved?.z}`);
  // a road tool's note does not stay under the next tool (it did until the pointer moved again)
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().setTool('road-straight'));
  await page.mouse.click(p1.x, p1.y);
  await page.mouse.move(p2.x + 30, p2.y + 20, { steps: 5 }); await page.waitForTimeout(800);
  assert.notEqual(await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().previewNote()), '', 'the road tool has a note');
  // (the pointer goes from the scene to the toolbar, so the scene sees no more moves)
  const bar = await f.locator('.e3d-bar-btn').nth(2).boundingBox();
  await page.mouse.move(frameBox.x + bar.x + bar.width / 2, frameBox.y + bar.y + bar.height / 2, { steps: 4 }); await page.waitForTimeout(400);
  assert.equal(await f.evaluate(() => { const api = window.EduWorldTeacher.mapEditor().e3d.api(); api.cancelDraft?.(); api.setTool('building'); return api.previewNote(); }), '', 'no road note under the building tool');
  await page.waitForTimeout(600);
  assert.ok(!/길/.test(await f.evaluate(() => document.querySelector('.e3d-hint')?.textContent || '')), 'the panel hint is not the road note');
});

// 3D editor step 4: terrain brushes on the 3D scene. A ring shows the brush's reach; while the button is
// held the scene follows the stroke; letting go saves it once (one undo); and a press on the scene gives
// the same height edits as a press on the 2D map at that point.
t('map editor: terrain brush on the 3D scene: reach ring, live stroke, one undo, same as the 2D map', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c13');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 }); // (the map editor card starts folded to the 3D launcher)
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  const frameBox = await page.locator('iframe').first().boundingBox();
  const screenOf = (p) => f.evaluate(({ x, z }) => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    view.camera.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera), r = view.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width + 0, y: r.top + (1 - v.y) / 2 * r.height };
  }, p).then((q) => ({ x: q.x + frameBox.x, y: q.y + frameBox.y }));
  // a vertex well inside the land, away from roads, seen from above
  const spot = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), api = ed.e3d.api(), b = world.bounds;
    api.big2D(false); api.setTool('raise'); api.setMode('tool'); ed.$('brush').value = '1';
    for (let i = 3; i < 18; i++) for (let j = 3; j < 18; j++) {
      const x = b.minX + i * 12, z = b.minZ + j * 12;
      if ([[-14, -14], [14, -14], [-14, 14], [14, 14]].every(([dx, dz]) => M.onLand(world, x + dx, z + dz)) && Math.min(...world.segments.map((e) => M.edgeDistance(x, z, e))) > 8) {
        ed.view.freeLookAt(x, z); ed.view.free.distance = 70; ed.view.free.tilt = 1.2; return { x, z };
      }
    }
    return null;
  });
  assert.ok(spot, 'land for the brush');
  await page.waitForTimeout(1200);
  const at = await screenOf(spot);
  await page.mouse.move(at.x, at.y, { steps: 3 }); await page.waitForTimeout(800);
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().view.placementPreview?.children.length), 4, 'the reach ring is shown');
  const start = await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(); return { hash: ed.view.hash, history: ed.history.length, height: window.EduMap.heightAt(window.EduLessons.worldFor(ed.lesson), 0, 0) }; });
  // a held stroke: the scene follows before the button is let go
  await page.mouse.down();
  const near = await screenOf({ x: spot.x + 12, z: spot.z });
  await page.mouse.move(near.x, near.y, { steps: 6 });
  await page.waitForTimeout(1500);
  assert.notEqual(await f.evaluate(() => window.EduWorldTeacher.mapEditor().view.hash), start.hash, 'the 3D scene follows the stroke');
  await page.mouse.up();
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().history.length === n + 1, start.history, { timeout: 10000 });
  const raised = await f.evaluate((p) => { const ed = window.EduWorldTeacher.mapEditor(), w = window.EduLessons.worldFor(ed.lesson); return { edits: ed.lesson.map.heightEdits.length, base: window.EduMap.heightAt(window.EduLessons.worldFor({ ...ed.lesson, map: { ...ed.lesson.map, heightEdits: [] } }), p.x, p.z), now: window.EduMap.heightAt(w, p.x, p.z) }; }, spot);
  assert.ok(raised.edits > 0 && raised.now > raised.base, `the ground rose: ${JSON.stringify(raised)}`);
  // one press on the 3D scene and one on the 2D map at the same point give the same edits
  await page.keyboard.press('Control+KeyZ');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.heightEdits.length === 0, null, { timeout: 10000 });
  await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.up();
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.heightEdits.length > 0, null, { timeout: 10000 });
  const in3d = await f.evaluate(() => JSON.stringify(window.EduWorldTeacher.mapEditor().lesson.map.heightEdits));
  await page.keyboard.press('Control+KeyZ');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.heightEdits.length === 0, null, { timeout: 10000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().big2D(true));
  await page.waitForTimeout(500);
  const at2d = await f.evaluate(({ x, z }) => { const ed = window.EduWorldTeacher.mapEditor(), t = ed.transform(), r = ed.canvas.getBoundingClientRect(); return { x: r.left + ((x - t.minX) * t.scale + t.ox) * r.width / 600, y: r.top + ((z - t.minZ) * t.scale + t.oz) * r.height / 600 }; }, spot);
  await page.mouse.move(frameBox.x + at2d.x, frameBox.y + at2d.y); await page.mouse.down(); await page.mouse.up();
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.heightEdits.length > 0, null, { timeout: 10000 });
  assert.equal(await f.evaluate(() => JSON.stringify(window.EduWorldTeacher.mapEditor().lesson.map.heightEdits)), in3d);
});

// 3D editor step 5: select & move with the 보기 tool. A press on a placed building selects it (outline);
// dragging moves it in one edit; [ ] turns it; a drop where it cannot stand is refused; Delete removes it;
// a lesson place is moved the same way.
t('map editor: select and move on the 3D scene: outline, drag, turn, refused drop, delete, move a place', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c14');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 }); // (the map editor card starts folded to the 3D launcher)
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  const frameBox = await page.locator('iframe').first().boundingBox();
  const screenOf = (p, up = 0) => f.evaluate(({ x, z, up }) => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    view.camera.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, M.heightAt(world, x, z) + up, z).project(view.camera), r = view.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }, { ...p, up }).then((q) => ({ x: q.x + frameBox.x, y: q.y + frameBox.y }));
  // a building placed through the tool input, then a free spot to move it to, seen from above
  const setup = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), api = ed.e3d.api(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), A = window.EduAssets;
    api.big2D(false); api.setCheck('snap', false); api.setCheck('road-align', false); api.setTool('building'); api.setMode('tool');
    const spec = A.get('builtin:building'), free = (x, z) => M.onLand(world, x, z) && ed.footprintClear(world, x, z, spec, 1, 0) && Math.min(...world.segments.map((e) => M.edgeDistance(x, z, e))) > 7;
    for (let x = -70; x <= 60; x += 4) for (let z = -70; z <= 60; z += 4) {
      if (!free(x, z) || !free(x + 14, z)) continue;
      ed.toolDown({ x, z }, { pointerId: 9, button: 0, capture: ed.view.canvas, surface: '3d' });
      const a = ed.lesson.assets.at(-1);
      if (!a || Math.hypot(a.x - x, a.z - z) > 0.5) continue;
      api.setMode('view'); ed.view.freeLookAt(x + 7, z); ed.view.free.distance = 50; ed.view.free.tilt = 1.25;
      return { id: a.id, from: { x: a.x, z: a.z }, to: { x: x + 14, z } };
    }
    return null;
  });
  assert.ok(setup, 'a building and a free spot');
  await page.waitForTimeout(1200);
  const state = () => f.evaluate((id) => { const ed = window.EduWorldTeacher.mapEditor(), a = ed.lesson.assets.find((x) => x.id === id); return { a: a && { x: a.x, z: a.z, rotation: a.rotation || 0 }, history: ed.history.length, selected: ed.e3d.selected?.id || null, outline: Boolean(ed.view.selectionMark) }; }, setup.id);
  // press on the building (its middle, half way up) selects it
  const onIt = await screenOf(setup.from, 2);
  await page.mouse.click(onIt.x, onIt.y); await page.waitForTimeout(600);
  let st = await state();
  assert.equal(st.selected, setup.id); assert.ok(st.outline, 'an outline marks it');
  // drag it to the free spot: one edit
  const target = await screenOf(setup.to, 2);
  const h0 = st.history;
  await page.mouse.move(onIt.x, onIt.y); await page.mouse.down(); await page.mouse.move(target.x, target.y, { steps: 10 }); await page.mouse.up();
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().history.length === n + 1, h0, { timeout: 10000 });
  st = await state();
  assert.ok(Math.hypot(st.a.x - setup.to.x, st.a.z - setup.to.z) < 1.5, `moved to ${st.a.x},${st.a.z}`);
  // ] turns it by 15
  await page.keyboard.press('BracketRight');
  await f.waitForFunction((n) => window.EduWorldTeacher.mapEditor().history.length === n + 2, h0, { timeout: 10000 });
  st = await state();
  assert.equal(st.a.rotation, 15);
  // a drop on a road is refused: it stays where it is
  const road = await f.evaluate((p) => { const ed = window.EduWorldTeacher.mapEditor(), w = window.EduLessons.worldFor(ed.lesson), M = window.EduMap; const e = w.segments.map((s) => ({ s, d: M.edgeDistance(p.x, p.z, s) })).sort((a, b) => a.d - b.d)[0].s; return { x: (e.a.x + e.b.x) / 2, z: (e.a.z + e.b.z) / 2 }; }, st.a);
  await f.evaluate((p) => window.EduWorldTeacher.mapEditor().view.freeLookAt((p.x + p.rx) / 2, (p.z + p.rz) / 2), { ...st.a, rx: road.x, rz: road.z });
  await page.waitForTimeout(1200);
  const from2 = await screenOf(st.a, 2), onRoad = await screenOf(road, 0);
  const before = st;
  await f.evaluate(() => { const t = document.querySelector('.e3d-toast'); t.hidden = true; t.classList.remove('e3d-error'); });
  await page.mouse.move(from2.x, from2.y); await page.mouse.down(); await page.mouse.move(onRoad.x, onRoad.y, { steps: 10 }); await page.mouse.up();
  await page.waitForTimeout(800);
  st = await state();
  assert.deepEqual(st.a, before.a, 'refused: it stays');
  assert.ok(await f.evaluate(() => { const t = document.querySelector('.e3d-toast'); return !t.hidden && t.classList.contains('e3d-error'); }), 'the refusal is told (the drag really took the building)');
  // Delete removes it
  await page.keyboard.press('Delete');
  await f.waitForFunction((id) => !window.EduWorldTeacher.mapEditor().lesson.assets.some((a) => a.id === id), setup.id, { timeout: 10000 });
  // the park entrance is selected and moved the same way
  const park = await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(), p = ed.lesson.landmarks.find((x) => x.id === 'park'); ed.view.freeLookAt(p.x, p.z); return { x: p.x, z: p.z }; });
  await page.waitForTimeout(1200);
  const onPark = await screenOf(park, 2), parkTo = await screenOf({ x: park.x + 6, z: park.z }, 0);
  await page.mouse.move(onPark.x, onPark.y); await page.mouse.down(); await page.mouse.move(parkTo.x, parkTo.y, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(800);
  const moved = await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.landmarks.find((x) => x.id === 'park'));
  assert.ok(Math.hypot(moved.x - (park.x + 6), moved.z - park.z) < 2, `park at ${moved.x},${moved.z}`);
  await page.keyboard.press('Escape');
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.selected), null);
});

// 3D editor step 6: on a wide window with WebGL the map editor card starts folded to the 3D launcher (map
// thumbnail, readiness, the 3D button); one press unfolds the full card; a narrow window shows the card as before.
t('map editor: the card starts folded to the 3D launcher on a wide window; unfolds; narrow windows keep the card', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c15');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await page.waitForTimeout(1800);
  const folded = await f.evaluate(() => ({
    folded: document.getElementById('map-editor').classList.contains('e3d-folded'),
    mapHidden: getComputedStyle(document.querySelector('.map-surfaces')).display === 'none',
    state: document.querySelector('.e3d-launcher-state').textContent,
    drawn: (() => { const c = document.querySelector('.e3d-launcher-map'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n > 1000; })(),
  }));
  assert.deepEqual({ ...folded, state: Boolean(folded.state) }, { folded: true, mapHidden: true, state: true, drawn: true });
  await f.click('.e3d-unfold');
  assert.equal(await f.evaluate(() => getComputedStyle(document.querySelector('.map-surfaces')).display === 'none'), false, 'unfolded: the full card shows');
  await f.click('.e3d-unfold');
  // a narrow window: no launcher, the card as before
  await page.setViewportSize({ width: 1000, height: 800 });
  await page.waitForTimeout(600);
  const narrow = await f.evaluate(() => ({ folded: document.getElementById('map-editor').classList.contains('e3d-folded'), launcher: !document.querySelector('.e3d-launcher').hidden }));
  assert.deepEqual(narrow, { folded: false, launcher: false });
});

// 3D editor, review fixes: Esc and a cancelled pointer stop a drag without saving it; Space on a focused
// toolbar button presses it (the camera keys leave the controls alone); a press on a road point without
// moving it is no edit; closing gives the focus back and frees the page behind.
t('map editor: Esc and pointer cancel stop a 3D drag unsaved; Space presses a focused button; no empty edits; focus back', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c16');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.focus('.e3d-launch');
  await page.keyboard.press('Enter');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  assert.ok(await f.evaluate(() => [...document.body.children].filter((n) => !n.classList.contains('e3d')).every((n) => n.hasAttribute('inert'))), 'the page behind is inert');
  const frameBox = await page.locator('iframe').first().boundingBox();
  const cx = frameBox.x + frameBox.width / 2, cy = frameBox.y + frameBox.height / 2;
  const hist = () => f.evaluate(() => window.EduWorldTeacher.mapEditor().history.length);
  await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(), api = ed.e3d.api(); api.big2D(false); api.setTool('raise'); api.setMode('tool'); ed.view.free.tilt = 1.2; });
  await page.waitForTimeout(600);
  // Esc in the middle of a brush stroke
  let h = await hist();
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 40, cy + 10, { steps: 5 });
  assert.ok(await f.evaluate(() => Boolean(window.EduWorldTeacher.mapEditor().stroke)), 'a stroke is going on');
  await page.keyboard.press('Escape');
  await page.mouse.up(); await page.waitForTimeout(500);
  assert.equal(await hist(), h, 'Esc: nothing saved');
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.map.heightEdits.length), 0);
  // a cancelled pointer (the system took it) in the middle of a stroke
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 40, cy + 10, { steps: 5 });
  await f.evaluate(() => { const c = window.EduWorldTeacher.mapEditor().view.canvas; c.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })); });
  await page.mouse.up(); await page.waitForTimeout(500);
  assert.equal(await hist(), h, 'pointer cancel: nothing saved');
  // Space on a focused toolbar button presses it
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().setMode('view'));
  const settings = f.locator('.e3d-bar-btn').nth(5);
  await settings.focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  assert.equal(await settings.getAttribute('aria-pressed'), 'true', 'Space pressed the focused button');
  await page.keyboard.press('Escape');
  // a press on a road point without moving it is no edit
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().$('road-manual').click());
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.roadMode === 'manual', null, { timeout: 10000 });
  h = await hist();
  await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(), n = ed.lesson.map.roadGraph.nodes[0]; ed.e3d.api().setTool('road-node'); ed.toolDown({ x: n.x, z: n.z }, { pointerId: 5, button: 0, capture: { setPointerCapture() {} }, surface: '3d' }); /* (no real pointer here) */ ed.toolUp({ x: n.x, z: n.z }, { pointerId: 5 }); });
  assert.equal(await hist(), h, 'pressing a road point without moving it is no edit');
  // closing gives the focus back to the launcher and frees the page
  await f.click('.e3d-exit');
  await page.waitForTimeout(500);
  const after = await f.evaluate(() => ({ focus: document.activeElement?.className || '', inert: [...document.body.children].some((n) => n.hasAttribute('inert')) }));
  assert.match(after.focus, /e3d-launch/); assert.equal(after.inert, false);
});

// 3D editor: terrain features on the 3D scene. A river drawn with clicks and Enter, an area feature and a point
// feature placed by a click, a cross-section shown in the layer, and a process focus picked on the scene.
t('map editor: terrain on the 3D scene: river by clicks + Enter, area and point features, cross-section, process focus', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c17');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  await page.keyboard.press('Escape'); // (the first-time guide)
  const frameBox = await page.locator('iframe').first().boundingBox();
  const screenOf = (p) => f.evaluate(({ x, z }) => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    view.camera.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera), r = view.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }, p).then((q) => ({ x: q.x + frameBox.x, y: q.y + frameBox.y }));
  // open land away from roads, seen from above
  const spot = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), api = ed.e3d.api();
    api.big2D(false);
    for (let x = -70; x <= 50; x += 3) for (let z = -70; z <= 50; z += 3) {
      const pts = [[x, z], [x + 10, z + 3], [x + 5, z + 9]];
      if (pts.every(([px, pz]) => M.onLand(world, px, pz) && Math.min(...world.segments.map((e) => M.edgeDistance(px, pz, e))) > 5)) {
        ed.view.freeLookAt(x + 5, z + 4); ed.view.free.distance = 45; ed.view.free.tilt = 1.3; return pts.map(([px, pz]) => ({ x: px, z: pz }));
      }
    }
    return null;
  });
  assert.ok(spot, 'open land');
  await page.waitForTimeout(1200);
  const features = () => f.evaluate(() => (window.EduWorldTeacher.mapEditor().lesson.features || []).length);
  const use = (tool) => f.evaluate((t) => { const api = window.EduWorldTeacher.mapEditor().e3d.api(); api.setTool(t); api.setMode('tool'); return api.tool() === t && api.usableIn3D(); }, tool);
  // a river: two clicks, Enter
  assert.ok(await use('tool:river-draw'), 'the river tool is usable on the scene');
  let n = await features();
  const a = await screenOf(spot[0]), b = await screenOf(spot[1]);
  await page.mouse.click(a.x, a.y); await page.mouse.click(b.x, b.y);
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().draftPoints()), 2);
  await page.keyboard.press('Enter');
  await f.waitForFunction((k) => (window.EduWorldTeacher.mapEditor().lesson.features || []).length === k + 1, n, { timeout: 10000 });
  // an area feature (a small lake) and a point feature (a spring) by one click each
  n = await features();
  assert.ok(await use('tool:lake-small'));
  // (somewhere clear of the new river: water features may not overlap)
  const lakeAt = await f.evaluate((river) => {
    const ed = window.EduWorldTeacher.mapEditor(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    for (let r = 14; r <= 40; r += 3) for (let k = 0; k < 16; k++) {
      const x = river[0].x + Math.cos(k / 16 * Math.PI * 2) * r, z = river[0].z + Math.sin(k / 16 * Math.PI * 2) * r;
      if (M.onLand(world, x, z) && Math.min(...world.segments.map((e) => M.edgeDistance(x, z, e))) > 12 && Math.hypot(x - river[1].x, z - river[1].z) > 14) { ed.view.freeLookAt(x, z); return { x, z }; }
    }
    return null;
  }, spot);
  assert.ok(lakeAt, 'room for a lake');
  await page.waitForTimeout(1000);
  const c = await screenOf(lakeAt);
  await page.mouse.click(c.x, c.y);
  await page.waitForTimeout(800);
  assert.equal(await features(), n + 1, 'lake: ' + await f.evaluate(() => document.querySelector('.e3d-toast')?.textContent));
  assert.ok(await use('tool:spring'));
  await page.mouse.click(c.x + 40, c.y - 40);
  await f.waitForFunction((k) => (window.EduWorldTeacher.mapEditor().lesson.features || []).length === k + 2, n, { timeout: 10000 });
  // a cross-section: two clicks, the section card shows in the layer
  assert.ok(await use('section'));
  await page.mouse.click(c.x - 60, c.y); await page.mouse.click(c.x + 60, c.y); await page.waitForTimeout(500);
  assert.ok(await f.evaluate(() => { const p = document.querySelector('.e3d [data-map="section-panel"]'); return Boolean(p && !p.hidden && p.getBoundingClientRect().width > 100); }), 'the cross-section shows in the layer');
  // a process focus picked by a click on the scene
  await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(); ed.e3d.api().setMode('view'); ed.pickingProcessFocus = true; });
  await page.mouse.click(c.x, c.y); await page.waitForTimeout(400);
  const focusWant = lakeAt;
  const focus = await f.evaluate(() => ({ x: Number(window.EduWorldTeacher.mapEditor().$('pl-focus-x').value), z: Number(window.EduWorldTeacher.mapEditor().$('pl-focus-z').value) }));
  assert.ok(Math.hypot(focus.x - focusWant.x, focus.z - focusWant.z) < 1.5, `process focus at ${focus.x},${focus.z}`);
  // closing puts the section panel back into the page editor
  await f.click('.e3d-exit');
  assert.ok(await f.evaluate(() => Boolean(document.querySelector('#map-editor [data-map="section-panel"]'))));
});

// 3D editor: the map-base and process steps work inside the layer. The page editor's own forms are borrowed
// into the glass panels (one copy of every control), a map-base change applies, and both forms go back home.
t('map editor: map base and processes in the 3D layer: borrowed forms work and go back to the page editor', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c18');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  await page.keyboard.press('Escape'); // (the first-time guide)
  await f.click('.e3d-bar-btn[aria-label*="지도 바탕"]');
  await f.waitForFunction(() => Boolean(document.querySelector('.e3d [data-map="width"]')), null, { timeout: 5000 });
  await f.evaluate(() => { const d = document.querySelector('.e3d [data-map="width"]').closest('details'); if (d) d.open = true; });
  await f.fill('.e3d [data-map="width"]', '12');
  await f.click('.e3d [data-map="apply"]');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().lesson.map.width === 12, null, { timeout: 10000 });
  await f.click('.e3d-bar-btn[aria-label*="관찰 과정"]');
  await f.waitForFunction(() => Boolean(document.querySelector('.e3d [data-map="process-editor"]')) && Boolean(document.querySelector('#map-editor [data-map="width"]')), null, { timeout: 5000 });
  await f.click('.e3d-exit');
  const home = await f.evaluate(() => ({ base: Boolean(document.querySelector('#map-editor [data-map="width"]')), process: Boolean(document.querySelector('#map-editor [data-map="process-editor"]')), inLayer: document.querySelectorAll('.e3d [data-map]').length }));
  assert.deepEqual(home, { base: true, process: true, inLayer: 0 });
});

// 3D editor: the underground (cave) view in the layer. A limestone cave drawn on the scene; its view opens from
// the card under the minimap; the arrow keys walk the passage; the scene is not edited from below; Esc goes
// back to the surface; closing puts the cave controls back into the page editor.
t('map editor: underground view in the 3D layer: draw a cave, open its view, walk it with keys, no edits, back up', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c19');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  await page.keyboard.press('Escape'); // (the first-time guide)
  const frameBox = await page.locator('iframe').first().boundingBox();
  const screenOf = (p) => f.evaluate(({ x, z }) => {
    const ed = window.EduWorldTeacher.mapEditor(), view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson);
    view.camera.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, M.heightAt(world, x, z), z).project(view.camera), r = view.canvas.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  }, p).then((q) => ({ x: q.x + frameBox.x, y: q.y + frameBox.y }));
  const line = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), api = ed.e3d.api();
    api.big2D(false); api.setCheck('layer-cave', true); api.setTool('tool:limestone-cave'); api.setMode('tool');
    for (let x = -60; x <= 40; x += 4) for (let z = -60; z <= 40; z += 4) {
      const pts = [[x, z], [x + 14, z], [x + 24, z + 6]];
      if (pts.every(([px, pz]) => M.onLand(world, px, pz))) { ed.view.freeLookAt(x + 12, z + 3); ed.view.free.distance = 60; ed.view.free.tilt = 1.25; return pts.map(([px, pz]) => ({ x: px, z: pz })); }
    }
    return null;
  });
  assert.ok(line, 'land for a cave');
  await page.waitForTimeout(1200);
  for (const p of line) { const q = await screenOf(p); await page.mouse.click(q.x, q.y); }
  await page.keyboard.press('Enter');
  await f.waitForFunction(() => (window.EduWorldTeacher.mapEditor().lesson.features || []).some((x) => x.type === 'line' && x.kind === 'cave'), null, { timeout: 10000 });
  // the view opens from the card under the minimap
  await f.waitForSelector('.e3d-cave [data-map="cave-view"]:not([hidden])', { timeout: 10000 });
  await f.click('.e3d-cave [data-map="cave-view"]');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.caveViewMode === true, null, { timeout: 10000 });
  const s0 = await f.evaluate(() => window.EduWorldTeacher.mapEditor().view.caveStation);
  await page.mouse.move(frameBox.x + 700, frameBox.y + 450);
  await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400);
  assert.notEqual(await f.evaluate(() => window.EduWorldTeacher.mapEditor().view.caveStation), s0, 'the arrow key walks the passage');
  const h = await f.evaluate(() => window.EduWorldTeacher.mapEditor().history.length);
  await page.mouse.click(frameBox.x + 700, frameBox.y + 450); await page.waitForTimeout(400);
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().history.length), h, 'no edit from below');
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().previewViewMode), 'surface', 'Esc goes back to the surface');
  await f.click('.e3d-exit');
  assert.ok(await f.evaluate(() => Boolean(document.querySelector('#map-editor [data-map="cave-view"]')) && Boolean(document.querySelector('#map-editor [data-map="cave-section"]'))), 'cave controls back in the page editor');
  // the page editor's own preview: a perspective camera underground, its orthographic camera again on the surface
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.fold(false));
  await f.click('#map-editor [data-map="cave-view"]');
  await f.waitForFunction(() => { const v = window.EduWorldTeacher.mapEditor().view; return v.camera.isPerspectiveCamera && Boolean(v.caveLens) && Boolean(v.scene.fog); }, null, { timeout: 10000 });
  await f.click('#map-editor [data-map="cave-exit"]');
  await f.waitForFunction(() => { const v = window.EduWorldTeacher.mapEditor().view; return v.camera.isPerspectiveCamera && !v.caveLens; }, null, { timeout: 10000 });
  assert.deepEqual(await f.evaluate(() => { const v = window.EduWorldTeacher.mapEditor().view; return { fog: Boolean(v.scene.fog), labels: v.labels.every((l) => l.visible) }; }), { fog: false, labels: true });
});

// Island bridges (generation 2 archipelago): the deck follows the bridge's slope (a level deck stood out of
// the road at the low end), the railings stop before a junction with a ground road, and the bridge's
// surface lies over the ground and over the ground road's pale edges where they meet.
t('map view: road corners are round; bridge decks slope with the bridge; railings stop before the junctions', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c20');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForFunction(() => Boolean(window.EduWorldTeacher.mapEditor()?.e3d?.fold), null, { timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.fold(false));
  await f.waitForFunction(() => { const v = window.EduWorldTeacher.mapEditor()?.view; return Boolean(v?.groundMesh && v.width > 2); }, null, { timeout: 30000 });
  // roads on the ground: a bend's outer corner is road too (a round patch where roads meet), and the pale
  // edges are drawn before the asphalt without depth, so the asphalt always lies over them
  const ground = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), world = window.EduLessons.worldFor(ed.lesson), scene = ed.view.scene;
    const colour = (c) => new THREE.Color(c).convertSRGBToLinear().getHex();
    const meshes = (c) => scene.children.filter((m) => m.isMesh && m.material?.color?.getHex() === colour(c));
    const bend = world.nodes.find((n) => { const es = world.adjacency.get(n.id); if (es.length !== 2) return false; const d = es.map((e) => { const o = e.from === n.id ? e.b : e.a; return [Math.sign(o.x - n.x), Math.sign(o.z - n.z)]; }); return d[0][0] * d[1][0] + d[0][1] * d[1][1] === 0; });
    const away = world.adjacency.get(bend.id).map((e) => { const o = e.from === bend.id ? e.b : e.a; return { x: Math.sign(bend.x - o.x), z: Math.sign(bend.z - o.z) }; });
    const outer = { x: away[0].x + away[1].x, z: away[0].z + away[1].z }; // (the corner away from both roads)
    let corner = false;
    for (const m of scene.children.filter((m) => m.isMesh && m.material?.userData?.road === 'avenue')) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const dx = a[i] - bend.x, dz = a[i + 2] - bend.z; if (Math.hypot(dx, dz) > 2 && dx * outer.x > 0.8 && dz * outer.z > 0.8) corner = true; } }
    const edges = meshes(0xd9d2bd), asphalt = scene.children.filter((m) => m.isMesh && m.material?.userData?.road === 'avenue');
    return { corner, order: edges.every((m) => m.renderOrder < Math.min(...asphalt.map((a) => a.renderOrder)) && m.material.depthWrite === false) };
  });
  assert.deepEqual(ground, { corner: true, order: true });
  // crossings (M.junctions): each one's asphalt reaches into its curved kerbs, and the zebra crossings are drawn
  const crossings = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), J = window.EduMap.junctions(window.EduLessons.worldFor(ed.lesson)).list, scene = ed.view.scene;
    const asphalt = scene.children.filter((m) => m.isMesh && m.material?.userData?.road === 'avenue').flatMap((m) => { const a = m.geometry.attributes.position.array, out = []; for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 2]]); return out; });
    const kerb = J.filter((j) => j.inner).every((j) => j.inner.every((p) => asphalt.some(([x, z]) => Math.hypot(x - p.x, z - p.z) < .01)));
    const zebra = scene.children.filter((m) => m.isMesh && m.material?.userData?.zebra);
    // (the centre line, on the asphalt tile's edge row, is not drawn under a zebra crossing: the road there takes the
    // tile half a tile across; only near a crossing)
    const plainNear = scene.children.filter((m) => m.isMesh && m.material?.userData?.road === 'avenue' && !m.material.userData.bridge).flatMap((m) => { const a = m.geometry.attributes.position.array, uv = m.geometry.attributes.uv.array, out = []; for (let i = 0; i * 3 < a.length; i++) { const v = uv[i * 2 + 1] - Math.floor(uv[i * 2 + 1]); if (uv[i * 2] === .25 && uv[i * 2 + 1] === .5) continue; /* (a round patch or a crossing: the plain tile middle) */ if (v > .3 && v < .7) out.push(Math.min(...J.map((j) => Math.hypot(a[i * 3] - j.x, a[i * 3 + 2] - j.z)))); } return out; });
    const centreLine = plainNear.length > 0 && Math.max(...plainNear) < 9;
    return { junctions: J.length > 0, kerb, centreLine, zebra: zebra.length === 1 && zebra[0].geometry.attributes.position.count === J.reduce((n, j) => n + j.crossings.length + j.stops.length, 0) * 6 && zebra[0].renderOrder === 3 };
  });
  assert.deepEqual(crossings, { junctions: true, kerb: true, centreLine: true, zebra: true });
  await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(); ed.lesson.seed = 999; ed.$('terrain').value = 'archipelago'; ed.applySettings(); });
  const hex = (c) => new THREE.Color(c).convertSRGBToLinear().getHex();
  await f.waitForFunction((deck) => window.EduWorldTeacher.mapEditor().view.scene.children.some((m) => m.isMesh && m.material?.color?.getHex() === deck), await f.evaluate((c) => new THREE.Color(c).convertSRGBToLinear().getHex(), 0xb5a995), { timeout: 30000 });
  const result = await f.evaluate(() => {
    const ed = window.EduWorldTeacher.mapEditor(), M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), scene = ed.view.scene;
    const colour = (c) => new THREE.Color(c).convertSRGBToLinear().getHex();
    const vertices = (c) => scene.children.filter((m) => m.isMesh && m.material?.color?.getHex() === colour(c)).flatMap((m) => { const a = m.geometry.attributes.position.array, out = []; for (let i = 0; i < a.length; i += 3) out.push({ x: a[i], y: a[i + 1], z: a[i + 2] }); return out; });
    const bridges = world.segments.filter((s) => s.type === 'bridge');
    let worstDeck = 0;
    for (const v of vertices(0xb5a995)) {
      // (a corner where two bridges leave one point may be nearer the other one: the least miss counts)
      let miss = Infinity;
      for (const b of bridges) {
        const p = M.pointDistance(v.x, v.z, b.a, b.b);
        if (p.distance > 3.5) continue;
        const yA = world.nodeById.get(b.from).y, yB = world.nodeById.get(b.to).y, line = yA + (yB - yA) * p.t;
        miss = Math.min(miss, Math.max(0, v.y - line - 0.01, line - 0.41 - v.y)); // (the deck is 0.4 thick, its top on the line)
      }
      worstDeck = Math.max(worstDeck, miss);
    }
    const junctions = [...new Set(bridges.flatMap((b) => [b.from, b.to]))].filter((id) => world.adjacency.get(id).some((e) => e.type !== 'bridge' && e.type !== 'ramp')).map((id) => world.nodeById.get(id));
    const rails = vertices(0x5a6358);
    const nearest = Math.min(...junctions.flatMap((n) => rails.map((v) => Math.hypot(v.x - n.x, v.z - n.z))));
    // every road surface (asphalt) lies 0.115 over the ground at least, bridges too: a bridge's surface at
    // 0.04 over its straight line went under a ground road's pale edge (0.08) and under sloping ground
    let lowest = Infinity;
    // (the asphalt, patterned, is found by the kind its material is tagged with; on the bridges too)
    const asphalt = scene.children.filter((m) => m.isMesh && m.material?.userData?.road === 'avenue');
    if (!asphalt.some((m) => m.material.userData.bridge)) lowest = -1; // (no bridge asphalt drawn: fail below)
    for (const m of asphalt) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) lowest = Math.min(lowest, a[i + 1] - M.heightAt(world, a[i], a[i + 2])); }
    return { bridges: bridges.length, junctions: junctions.length, worstDeck, nearest, lowest };
  });
  assert.ok(result.bridges >= 2 && result.junctions >= 2, JSON.stringify(result));
  assert.ok(result.worstDeck < 0.02, `the deck leaves the bridge line by ${result.worstDeck.toFixed(2)}`);
  assert.ok(result.nearest > 3.5, `a railing ${result.nearest.toFixed(2)} from a junction's middle`);
  assert.ok(result.lowest > 0.1, `road surface ${result.lowest.toFixed(2)} over the ground`);
});

// Enterable buildings (docs/plans/eduworld-3d-enterable-buildings-2026-11-22.md): in a free-exploration run, a
// student walks the roads to a building's door, enters with E (the room loads first), is inside for the other
// student too, and goes out again with E. `standIns`: the room models of version 1 rooms are not in this
// repository (see standInRooms); version 2 rooms are made from boxes and need none.
async function walkInAndOut(klass, lesson, { standIns = false, inside = null, byWalking = false, mode = 'explore' } = {}) {
  const context = await newContext();
  if (standIns) await standInRooms(context);
  const tc = await teacher(context, klass);
  const first = await student(context, klass, 1);
  const second = await student(context, klass, 2);
  const L = require(join(GAME_DIR, 'public', 'src', 'lessons.js')), S = require(join(GAME_DIR, 'public', 'src', 'spaces.js')), M = require(join(GAME_DIR, 'public', 'src', 'map.js'));
  await tc.frame.evaluate(async (data) => {
    const api = window.EduApi;
    const rec = await api.request('lessons', { method: 'POST', data });
    const pub = await api.request('lessons/' + rec.id + '/publish', { method: 'POST', data: { expectedVersion: rec.version } });
    const me = await api.request('me');
    await api.request('start', { method: 'POST', data: { classId: me.actor.classId, lessonId: rec.id, revisionId: pub.revisions[0].id, mode: data.mode } });
  }, { ...lesson, mode });
  // (in a lesson run the student who walks the task is the one who walks in; the other guides)
  await first.frame.waitForFunction(() => window.EduWorldRoom.state()?.run?.status === 'running', null, { timeout: 30000 });
  const walksFirst = mode === 'explore' || await first.frame.waitForFunction(() => window.EduWorldRoom.state().run.pair?.role, null, { timeout: 30000 }).then((h) => h.jsonValue()) === 'runner';
  const [s1, s2] = walksFirst ? [first, second] : [second, first];
  await s1.page.bringToFront(); // (the walker's page in front: a page behind others may have its move timer slowed)
  const f = s1.frame;
  await f.waitForFunction((m) => (window.EduWorldRoom.state()?.run?.mode || 'lesson') === m, mode, { timeout: 30000 });
  const me = () => f.evaluate(() => { const s = window.EduWorldRoom.state(); return s.run.players.find((p) => p.id === s.actor.id); });
  // the road path from the start to the library's access path, then the access path to its door
  const world = L.worldFor(lesson), binding = S.bindingList(lesson)[0], entry = S.resolve(lesson, binding.instanceId);
  const route = [...(M.path(world, { x: 0, z: 0 }, binding.approach[0], lesson.closures) || []), ...binding.approach];
  // (the game listens for keys on its own frame's window). The position the page shows comes about a second
  // late, so the student is steered in pulses: hold a key for the distance's time, let go, wait until the
  // position settles, look again.
  const SPEED = require(join(GAME_DIR, 'public', 'src', 'core.js')).SPEED;
  const pulse = (code, ms) => f.evaluate(([c, t]) => new Promise((done) => { document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })); setTimeout(() => { document.dispatchEvent(new KeyboardEvent('keyup', { code: c, bubbles: true })); done(); }, t); }), [code, ms]);
  const settled = async () => { let last = await me(); for (;;) { await s1.page.waitForTimeout(700); const now = await me(); if (Math.hypot(now.x - last.x, now.z - last.z) < 0.01) return now; last = now; } };
  const press = (code) => f.evaluate((c) => { for (const t of ['keydown', 'keyup']) document.dispatchEvent(new KeyboardEvent(t, { code: c, key: 'e', bubbles: true })); }, code);
  // (walking up the access path to a door is walking into it: the student may go in on the way, which ends the walk)
  const inBuilding = (q) => q.spaceId === entry.spaceId;
  let p = await settled();
  walk: for (const point of route) {
    for (let guard = 0; guard < 12; guard++) {
      if (inBuilding(p)) break walk;
      const dx = point.x - p.x, dz = point.z - p.z;
      if (Math.abs(dx) < 0.7 && Math.abs(dz) < 0.7) break; // (one move command can go SPEED x its 0.25 s cap)
      const [code, d] = Math.abs(dx) >= Math.abs(dz) ? [dx > 0 ? 'KeyD' : 'KeyA', Math.abs(dx)] : [dz > 0 ? 'KeyS' : 'KeyW', Math.abs(dz)];
      await pulse(code, Math.max(60, Math.min(4000, (d / SPEED) * 1000)));
      p = await settled();
    }
  }
  const diagnose = async () => `page problems: ${JSON.stringify(problems.filter((x) => !/503|Failed to load|GLB load failed|GL Driver/.test(x.text)).slice(-6))}; page: ${await f.evaluate(() => JSON.stringify({ hint: document.querySelector('[data-entry="hint"]')?.textContent, location: document.querySelector('[data-entry="location"]')?.textContent, notice: document.getElementById('room-notice')?.textContent }))}`;
  const intoDoor = Math.abs(entry.outward.x) > Math.abs(entry.outward.z) ? (entry.outward.x > 0 ? 'KeyA' : 'KeyD') : (entry.outward.z > 0 ? 'KeyW' : 'KeyS');
  if (!inBuilding(await settled())) {
    const atDoor = await me();
    assert.ok(Math.hypot(atDoor.x - entry.outside.x, atDoor.z - entry.outside.z) < 1.15, `at the door (${atDoor.x.toFixed(2)}, ${atDoor.z.toFixed(2)}); ${await diagnose()}`);
    if (byWalking) await pulse(intoDoor, 1600);
  }
  if (!byWalking) {
    // E: if walking up to the door already took the student in, out with E first, then in again with E
    if (inBuilding(await settled())) {
      await f.waitForFunction(() => /나가기/.test(document.querySelector('[data-entry="action"]')?.textContent || ''), null, { timeout: 10000 });
      await press('KeyE');
      await f.waitForFunction(() => { const s = window.EduWorldRoom.state(); return s.run.players.find((p) => p.id === s.actor.id)?.spaceId === 'outdoor'; }, null, { timeout: 15000 });
      await s1.page.waitForTimeout(1200); // (the pause after a change of space)
    }
    await f.waitForFunction(() => /들어가기/.test(document.querySelector('[data-entry="action"]')?.textContent || ''), null, { timeout: 10000 });
    await press('KeyE');
  }
  await f.waitForFunction((space) => { const s = window.EduWorldRoom.state(); return s.run.players.find((p) => p.id === s.actor.id)?.spaceId === space; }, entry.spaceId, { timeout: 30000 })
    .catch(async (e) => { throw Error(`not inside: ${await diagnose()} (${e.message.split('\n')[0]})`); });
  assert.match(await f.evaluate(() => document.querySelector('[data-entry="location"]')?.textContent || ''), /1층/);
  await s2.frame.waitForFunction((space) => window.EduWorldRoom.state().run.players.some((p) => p.spaceId === space), entry.spaceId, { timeout: 15000 });
  // out again: the room's spawn is by its exit (byWalking: walk away from it, then back out through it)
  if (inside) await inside({ s1, s2, entry, tc });
  const insideEpoch = (await me()).spaceEpoch;
  if (byWalking) { await s1.page.waitForTimeout(1200); await pulse('KeyW', 700); await settled(); await pulse('KeyS', 2500); }
  else { await f.waitForFunction(() => /나가기/.test(document.querySelector('[data-entry="action"]')?.textContent || ''), null, { timeout: 10000 }); await press('KeyE'); }
  await f.waitForFunction(() => { const s = window.EduWorldRoom.state(); return s.run.players.find((p) => p.id === s.actor.id)?.spaceId === 'outdoor'; }, null, { timeout: 15000 });
  const out = await me();
  assert.ok(Math.hypot(out.x - entry.outside.x, out.z - entry.outside.z) < 3, 'outside by the door');
  assert.equal(out.spaceEpoch, insideEpoch + 1);
}

t('explore run: a student walks to a door, goes in with E and out again (version 1 shared room)', async () => {
  await walkInAndOut('c21', pilotLesson(), { standIns: true });
});

// Players' characters (avatars.js): rigged students from the asset pack, the same one for a student every time, a name
// over the other students', walking while they move and standing when they stop.
t('explore run: students are drawn as their characters, named, walking when they move', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c40');
  const s1 = await student(context, 'c40', 1), s2 = await student(context, 'c40', 2);
  await tc.frame.evaluate(async (data) => {
    const api = window.EduApi, rec = await api.request('lessons', { method: 'POST', data });
    const pub = await api.request('lessons/' + rec.id + '/publish', { method: 'POST', data: { expectedVersion: rec.version } });
    const me = await api.request('me');
    await api.request('start', { method: 'POST', data: { classId: me.actor.classId, lessonId: rec.id, revisionId: pub.revisions[0].id, mode: 'explore' } });
  }, pilotLesson());
  const f = s1.frame;
  await s1.page.bringToFront();
  await f.waitForFunction(() => window.EduWorldRoom.metrics()?.characters?.drawn === 2, null, { timeout: 30000 });
  const shown = await f.evaluate(() => ({ ...window.EduWorldRoom.metrics().characters, count: window.EduAvatars.count(), ids: window.EduWorldRoom.state().run.players.map((p) => p.id) }));
  assert.equal(shown.count, 4, 'the four characters loaded from the pack');
  assert.equal(shown.tags, 1, 'a name over the other student only');
  assert.deepEqual(shown.variants, await f.evaluate((ids) => Object.fromEntries(ids.map((id) => [id, window.EduAvatars.variant(id)])), shown.ids), 'the same character for a student every time');
  // walking while the student moves, standing again when they stop
  await f.evaluate(() => { document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS', bubbles: true })); });
  await f.waitForFunction(() => window.EduWorldRoom.metrics().characters.walking >= 1, null, { timeout: 10000 });
  await f.evaluate(() => { document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS', bubbles: true })); });
  await f.waitForFunction(() => window.EduWorldRoom.metrics().characters.walking === 0, null, { timeout: 10000 });
  // the other student sees the same two, with a name over the first
  await s2.page.bringToFront();
  await s2.frame.waitForFunction(() => { const c = window.EduWorldRoom.metrics()?.characters; return c?.drawn === 2 && c.tags === 1; }, null, { timeout: 30000 });
});

// The students' cameras (person-camera.js, docs/plans/eduworld-3d-person-views-2026-11-26.md): over the shoulder
// (the start) or through the eyes, never from above (the teacher's); ↑ goes the way the camera looks; the minimap.
t('explore run: a student sees over the shoulder or through the eyes, walks the way they look; the teacher also from above; the minimap', async () => {
  const context = await newContext();
  const tc = await teacher(context, 'c41');
  const s1 = await student(context, 'c41', 1);
  await student(context, 'c41', 2); // (a lesson starts with two)
  await tc.frame.evaluate(async (data) => {
    const api = window.EduApi, rec = await api.request('lessons', { method: 'POST', data });
    const pub = await api.request('lessons/' + rec.id + '/publish', { method: 'POST', data: { expectedVersion: rec.version } });
    const me = await api.request('me');
    await api.request('start', { method: 'POST', data: { classId: me.actor.classId, lessonId: rec.id, revisionId: pub.revisions[0].id, mode: 'explore' } });
  }, pilotLesson());
  const f = s1.frame, page = s1.page;
  await page.bringToFront();
  await f.waitForFunction(() => window.EduWorldRoom.metrics()?.camera?.person === true, null, { timeout: 30000 });
  const buttons = () => f.evaluate(() => [...document.querySelectorAll('[data-view]')].map((b) => [b.dataset.view, !b.hidden, b.getAttribute('aria-pressed')]));
  assert.deepEqual(await buttons(), [['top', false, 'false'], ['shoulder', true, 'true'], ['first', true, 'false']], 'a student: the shoulder (on) and the eyes, no view from above');
  assert.equal(await f.evaluate(() => document.querySelector('.room-controls [data-vector="0,-1"]').getAttribute('aria-label')), '앞으로 이동');
  // the minimap is drawn: the student's arrow on it (a red pixel near its middle)
  await f.waitForFunction(() => { const c = document.querySelector('#minimap'); if (c.hidden || !c.width) return false; const g = c.getContext('2d'), d = g.getImageData(Math.floor(c.width / 2) - 6, Math.floor(c.height / 2) - 6, 12, 12).data; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 120 && d[i + 2] < 100) return true; return false; }, null, { timeout: 10000 });
  const me = () => f.evaluate(() => { const s = window.EduWorldRoom.state(); const p = s.run.players.find((x) => x.id === s.actor.id); return { x: p.x, z: p.z }; });
  const walk = async (ms) => { const a = await me(); await f.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }))); await page.waitForTimeout(ms); await f.evaluate(() => document.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }))); await page.waitForTimeout(1500); const b = await me(); return { dx: b.x - a.x, dz: b.z - a.z }; };
  // looking north at the start: ↑ goes north
  let step = await walk(900);
  if (process.env.EDUWORLD_SHOTS) { await page.waitForTimeout(2500); await page.screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'town-shoulder.png') }); }
  assert.ok(step.dz < -1 && Math.abs(step.dx) < .3, JSON.stringify(step));
  // turned a quarter round to the right (dragging the picture): ↑ goes east
  { // (a real drag with the mouse: 261.8 px at 0.006 a pixel is a quarter turn)
    const frame = await (await f.frameElement()).boundingBox(), r = await f.evaluate(() => { const b = document.querySelector('#room-scene').getBoundingClientRect(); return { left: b.left, top: b.top, width: b.width, height: b.height }; });
    const x = frame.x + r.left + r.width * .55, y = frame.y + r.top + r.height * .45;
    await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x + 261.8, y, { steps: 12 }); await page.mouse.up();
  }
  assert.ok(Math.abs((await f.evaluate(() => window.EduWorldRoom.metrics().camera.yaw)) - Math.PI / 2) < .05);
  step = await walk(900);
  assert.ok(step.dx > 1 && Math.abs(step.dz) < .3, JSON.stringify(step));
  // through the eyes
  await f.click('[data-view=first]');
  assert.equal(await f.evaluate(() => window.EduWorldRoom.metrics().camera.mode), 'first');
  // the teacher's class screen (room.html, by the monitor link): the view from above to start with, and the two
  // others; seen from a student they choose on the student's tile
  await tc.page.bringToFront();
  await tc.frame.waitForFunction(() => { const a = document.querySelector('#open-monitor'); return a && !a.hidden; }, null, { timeout: 15000 });
  await tc.frame.evaluate(() => document.querySelector('#open-monitor').click());
  const room = tc.frame; // (the link opens the class screen in the game's own frame)
  await room.waitForFunction(() => window.EduWorldRoom?.state?.()?.actor?.role === 'teacher' && window.EduWorldRoom.metrics()?.camera, null, { timeout: 30000 });
  assert.deepEqual(await room.evaluate(() => [...document.querySelectorAll('[data-view]')].map((b) => [b.dataset.view, !b.hidden, b.getAttribute('aria-pressed')])), [['top', true, 'true'], ['shoulder', true, 'false'], ['first', true, 'false']]);
  assert.equal(await room.evaluate(() => window.EduWorldRoom.metrics().camera.person), false);
  const studentId = await f.evaluate(() => window.EduWorldRoom.state().actor.id);
  await room.click('.student-tile button:has-text("이 학생 시점")');
  await room.waitForFunction((id) => { const c = window.EduWorldRoom.metrics().camera; return c.person && c.subject === id && c.mode === 'shoulder'; }, studentId, { timeout: 10000 });
});

t('explore run: walking into a made room (version 2) and out again: a fade, "안에 1명" outside, the room drawn from its boxes', async () => {
  // (the shop: its access path is short. The test's walker steers to 0.7 per axis, so a long, 1.8 wide path can lose it)
  await walkInAndOut('c22', generatedLesson(['shop']), {
    byWalking: true,
    inside: async ({ s1, s2, entry }) => {
      const f = s1.frame;
      // going in faded the scene once; the other student, outdoors, sees "안에 1명" over the door
      assert.equal(await f.evaluate(() => document.querySelector('.space-fade')?.dataset.count), '1');
      // inside, the student is drawn as their character too (avatars.js)
      await f.waitForFunction(() => window.EduWorldRoom.metrics()?.interior?.characters === 1, null, { timeout: 15000 });
      await s2.frame.waitForFunction((id) => window.EduWorldRoom.metrics()?.occupancy?.[id] === 1, entry.asset.id, { timeout: 15000 });
      // the room on screen is the one made for this building, all its boxes; seen over the student's shoulder
      // (person-camera.js: the camera keeps inside the room) every wall stands (the view from above, the teacher's,
      // cuts away those toward the camera)
      await f.waitForFunction((id) => window.EduWorldRoom.metrics()?.interior?.profileId === id, entry.profile.id, { timeout: 15000 });
      const shown = await f.evaluate(() => window.EduWorldRoom.metrics().interior);
      assert.equal(shown.version, 2);
      assert.equal(shown.camera, 'perspective');
      // (its boxes, a skirting board along each wall, and each room's floor laid in its texture: interior-view.js)
      const skirts = entry.profile.boxes.filter((b) => /^(wall-(north|east|west|south)|inner-[vh]-)/.test(b.name) && !b.name.includes('window') && b.height >= 2.5).length;
      const [floors, accents] = await f.evaluate((p) => { const V = window.EduInteriorView; return [p.rooms.filter((r) => p.basement || V.FLOOR_OF[r.use]).length, p.basement ? 0 : p.rooms.filter((r) => V.ACCENT_WALL[r.use] && Math.abs(r.z - r.depth / 2 + p.depth / 2) < .3).length]; }, entry.profile);
      assert.equal(shown.meshes, entry.profile.boxes.length + skirts + floors + accents);
      const walls = entry.profile.boxes.filter((b) => /^(wall-|door-lintel)/.test(b.name)).map((b) => b.name);
      assert.deepEqual(shown.walls, [...walls].sort(), 'every wall stands');
      // a shop's floor is the cream tile (textures/interior, the game's own file), once it has loaded
      await f.waitForFunction(() => window.EduWorldRoom.metrics().interior.textures.includes('tileCream'), null, { timeout: 15000 });
      const camera = await f.evaluate(() => window.EduWorldRoom.metrics().camera);
      assert.deepEqual([camera.mode, camera.person], ['shoulder', true]);
      if (process.env.EDUWORLD_SHOTS) { await s1.page.waitForTimeout(1500); await s1.page.screenshot({ path: join(process.env.EDUWORLD_SHOTS, `room-${entry.profile.templateType}.png`) }); }
    },
  });
});

// Places inside (step 3): in a lesson run of a map with buildings to enter, the student who walks the task goes into
// the building its place is in and sees the place marked in the room; the student who guides gets no doors.
t('lesson run: the walking student goes into the building with the place and sees it there; the guide has no doors', async () => {
  await walkInAndOut('c23', withPlaceInside(generatedLesson(['shop']), 'library', 'b-shop'), {
    mode: 'lesson',
    inside: async ({ s1, s2, entry }) => {
      await s1.frame.waitForFunction(() => window.EduWorldRoom.metrics()?.interior?.places >= 1, null, { timeout: 15000 });
      assert.equal(await s2.frame.evaluate(() => document.getElementById('building-entry')?.hidden), true, 'the guide has no doors');
    },
  });
});

// The teacher's room editor (step 4): from the 3D editor, a made room is picked, dragged, taken out, added to,
// its door moved along the wall; a change that does not fit is refused with its reason; undo, another
// arrangement and the automatic one. Keys pressed in the room editor do not reach the 3D editor behind it.
t('map editor: room editor from the 3D editor: pick, drag, take out, add, door handle, refused, undo, rearrange, automatic', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c24');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.click('.e3d-launch');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().view.freeMode === true, null, { timeout: 10000 });
  await page.keyboard.press('Escape'); // (the first-time guide)
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().loadModels()); // (the catalog buildings)
  await f.evaluate((data) => window.EduWorldTeacher.mapEditor().commit(data, '실내 편집 시험 지도'), withPlaceInside(generatedLesson(['library', 'shop', 'cafe']), 'museum', 'b-shop'));
  // selecting the building shows "실내 편집"; a tree or nothing does not
  assert.equal(await f.isVisible('.e3d-room'), false);
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.select({ kind: 'asset', id: 'b-shop', name: '가구점' }));
  await f.waitForSelector('.e3d-room', { state: 'visible', timeout: 5000 });
  await f.click('.e3d-room');
  await f.waitForSelector('dialog.interior-editor-dialog[open]', { timeout: 10000 });
  await page.waitForTimeout(600);
  const frameBox = await page.locator('iframe').first().boundingBox();
  const at = (x, z) => f.evaluate(([x, z]) => { const ie = window.EduWorldTeacher.mapEditor().interiorEditor, v = new THREE.Vector3(x, 0, z).project(ie.camera), r = ie.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, [x, z]).then((p) => ({ x: p.x + frameBox.x, y: p.y + frameBox.y }));
  const state = () => f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(), ie = ed.interiorEditor, b = ed.lesson.interiors.bindings.find((x) => x.instanceId === 'b-shop'); return { layout: b.layout || null, selected: ie.selected, status: ie.$('status').textContent, pieces: Object.fromEntries(ie.room.pieces.map((p) => [p.id, [p.x, p.z]])), exit: ie.room.exit, depth: ie.room.depth, ring: ie.rooms.placeGroup.children.length, e3d: ed.e3d.api().selected()?.id ?? null }; });
  const ie = (name) => `dialog.interior-editor-dialog [data-ie="${name}"]`;
  const drag = async (from, to) => { let p = await at(...from); await page.mouse.move(p.x, p.y); await page.mouse.down(); for (let i = 1; i <= 8; i++) { p = await at(from[0] + (to[0] - from[0]) * i / 8, from[1] + (to[1] - from[1]) * i / 8); await page.mouse.move(p.x, p.y); await page.waitForTimeout(30); } await page.mouse.up(); await page.waitForTimeout(400); };
  let s = await state();
  assert.equal(s.layout, null);
  assert.ok(s.ring >= 2, 'the place inside is ringed and named');
  const pieces = Object.keys(s.pieces);
  // pick the middle shelf by pressing on it, and take it out with Delete (the building in the 3D editor stays)
  const aisle = pieces.find((id) => id.startsWith('aisle'));
  let p = await at(...s.pieces[aisle]); await page.mouse.click(p.x, p.y); await page.waitForTimeout(200);
  assert.equal((await state()).selected, aisle);
  await page.keyboard.press('Delete'); await page.waitForTimeout(400);
  s = await state();
  assert.deepEqual(s.layout, { removed: [aisle] });
  assert.ok(!(aisle in s.pieces));
  assert.equal(s.e3d, 'b-shop', 'Delete in the room editor did not erase the building');
  assert.ok(await f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.assets.some((a) => a.id === 'b-shop')));
  // drag the corner plant to where the shelf was
  const plant = pieces.find((id) => id.includes('plant'));
  await drag(s.pieces[plant], [0, -0.5]);
  s = await state();
  assert.deepEqual(s.layout.moved, [{ id: plant, x: 0, z: -0.5 }]);
  assert.deepEqual(s.pieces[plant], [0, -0.5]);
  // a table in front of the door: red while it is held there, refused with the reason when put down
  await f.selectOption(ie('piece'), 'table');
  await f.click(ie('add-piece'));
  p = await at(s.exit.x, s.exit.z - 1.5); await page.mouse.move(p.x, p.y); await page.mouse.move(p.x + 3, p.y); await page.waitForTimeout(300);
  assert.match(await f.textContent(ie('hint')), /놓을 수 없습니다.*문 앞/);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(400);
  s = await state();
  assert.match(s.status, /문 앞 노란 바닥/);
  assert.equal(s.layout.added, undefined, 'nothing was added');
  // a table where it fits: green, then added
  await f.click(ie('add-piece'));
  p = await at(-1.5, -1); await page.mouse.move(p.x, p.y); await page.mouse.move(p.x + 3, p.y); await page.waitForTimeout(300);
  assert.match(await f.textContent(ie('hint')), /놓을 수 있습니다/);
  await page.mouse.click(p.x, p.y); await page.waitForTimeout(400);
  s = await state();
  assert.deepEqual(s.layout.added, [{ id: 'my-table-1', piece: 'table', x: -1.5, z: -1 }]);
  // the table made an object to look at: its words saved with it; an automatic piece cannot be one
  p = await at(-1.5, -1); await page.mouse.click(p.x, p.y); await page.waitForTimeout(200);
  assert.equal((await state()).selected, 'my-table-1');
  await f.fill(ie('obj-title'), '관찰 탁자'); await f.fill(ie('obj-text'), '돋보기로 잎을 살펴봐요.'); await f.fill(ie('obj-question'), '잎맥은 어떤 모양인가요?');
  await f.click(ie('obj-save')); await page.waitForTimeout(400);
  s = await state();
  assert.deepEqual(s.layout.added[0].info, { title: '관찰 탁자', text: '돋보기로 잎을 살펴봐요.', question: '잎맥은 어떤 모양인가요?' });
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().interiorEditor.model.meshes.filter((m) => /^info-/.test(m.parent?.name || '')).length), 1, 'a marker over it');
  await f.$eval(ie('scene'), (c) => c.scrollIntoView({ block: 'center' })); // (typing in the side panel scrolled the dialog)
  p = await at(...s.pieces['back-stock']); await page.mouse.click(p.x, p.y); await page.waitForTimeout(200);
  assert.equal((await state()).selected, 'back-stock');
  // an automatic piece too: saving its words makes it one the teacher put there, same shape, same place
  assert.equal(await f.inputValue(ie('obj-title')), '');
  await f.fill(ie('obj-title'), '물건 진열대'); await f.click(ie('obj-save')); await page.waitForTimeout(400);
  s = await state();
  assert.equal(s.selected, 'my-shelf-1');
  assert.ok(s.layout.removed.includes('back-stock') && !('back-stock' in s.pieces));
  assert.deepEqual(s.pieces['my-shelf-1'], [0, -3.1]);
  assert.deepEqual(s.layout.added.find((a) => a.id === 'my-shelf-1').info, { title: '물건 진열대' });
  // the door handle: dragged along the wall, the door moves and the room is furnished again around it
  // (where a road can reach the door depends on the map: the first spot along the wall that one can)
  const before = s.exit.x, shift = await f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(), S = window.EduSpaces, L = window.EduLessons, x0 = ed.interiorEditor.room.exit.x;
    return [-1.5, 1.5, -1, 1, -2, 2].find((d) => { try { S.connect(ed.lesson, L.worldFor(ed.lesson), 'b-shop', null, S.doorEntrance(ed.lesson, 'b-shop', x0 + d)); return true; } catch { return false; } }); });
  assert.ok(shift, 'some door spot along the wall has a path');
  await drag([s.exit.x, s.depth / 2 - 0.3], [s.exit.x + shift, s.depth / 2 - 0.3]);
  await f.waitForFunction((x) => Math.abs(window.EduWorldTeacher.mapEditor().interiorEditor.room.exit.x - x) > 0.4, before, { timeout: 5000 }).catch(async (e) => { throw Error('the door did not move: ' + (await state()).status, { cause: e }); });
  s = await state();
  assert.ok(Math.abs(s.exit.x - (before + shift)) <= 0.15, 'the door is where the handle was left: ' + s.exit.x);
  assert.equal(s.layout.removed, undefined, 'the automatic pieces were furnished again for the new door');
  // undo takes the door back; another arrangement keeps what the teacher added; automatic clears it all
  await f.click(ie('undo')); await page.waitForTimeout(400);
  assert.equal((await state()).exit.x, before);
  await f.click(ie('variant')); await page.waitForTimeout(400);
  s = await state();
  assert.equal(s.layout.variant, 1);
  assert.deepEqual(s.layout.added.map((a) => a.id), ['my-table-1', 'my-shelf-1'], 'what the teacher put there, and the shelf made theirs, stay');
  assert.deepEqual(s.pieces['my-shelf-1'], [0, -3.1]);
  await f.click(ie('reset')); await page.waitForTimeout(400);
  assert.equal((await state()).layout, null);
  if (process.env.EDUWORLD_SHOTS) await (await f.$('dialog.interior-editor-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'room-editor.png') });
  await f.click(ie('close'));
  assert.equal(await f.$('dialog.interior-editor-dialog'), null);
});

// Objects to look at (step 5): a student inside the shop, by an object the teacher made, sees "살펴보기", opens its
// card (its words come from the server), answers its question; the teacher gets the answer.
t('explore run: a student looks at an object in a room: the card with its words, an answer the teacher gets', async () => {
  const L = require(join(GAME_DIR, 'public', 'src', 'lessons.js')), S = require(join(GAME_DIR, 'public', 'src', 'spaces.js'));
  const base = generatedLesson(['shop']), binding = S.bindingList(base)[0], spawn = S.resolve(base, binding.instanceId).profile.spawn;
  const words = { title: '옛 저울', text: '쌀의 무게를 재던 저울입니다.', question: '추를 어느 쪽으로 옮길까요?' };
  // a planter beside the doorway, near where a student comes in
  let lesson = null;
  for (const dx of [1.5, -1.5, 1.75, -1.75, 2]) for (const dz of [0, -0.5, 0.25]) {
    if (lesson) break;
    const added = [{ id: 'my-planter-1', piece: 'planter', x: spawn.x + dx, z: spawn.z + dz, info: words }];
    try {
      const next = L.validateDraft({ ...base, interiors: { ...base.interiors, bindings: [{ ...binding, layout: { added } }] } });
      if (S.nearObject(next, { spaceId: 'interior:' + binding.instanceId, ...spawn })) lesson = next;
    } catch { /* the next spot */ }
  }
  assert.ok(lesson, 'a spot for the object near the way in');
  await walkInAndOut('c25', lesson, {
    inside: async ({ s1, tc }) => {
      const f = s1.frame;
      await f.waitForFunction(() => window.EduWorldRoom.metrics()?.interior?.objects === 1, null, { timeout: 15000 });
      // the student's copy has the title only; the words come when looking
      assert.equal(await f.evaluate(() => JSON.stringify(window.EduWorldRoom.state().run.lesson).includes('쌀의 무게')), false);
      await f.waitForFunction(() => { const b = document.querySelector('[data-entry="inspect"]'); return b && !b.hidden && /살펴보기 · 옛 저울/.test(b.textContent); }, null, { timeout: 10000 });
      await f.click('[data-entry="inspect"]');
      await f.waitForSelector('.object-card', { timeout: 10000 });
      assert.match(await f.textContent('.object-card'), /쌀의 무게를 재던 저울입니다\.[\s\S]*추를 어느 쪽으로 옮길까요\?/);
      await f.fill('.object-card textarea', '오른쪽');
      await f.click('.object-card button.primary');
      await f.waitForFunction(() => /선생님께 보냈어요/.test(document.querySelector('.object-card')?.textContent || ''), null, { timeout: 10000 });
      if (process.env.EDUWORLD_SHOTS) await s1.page.screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'object-card.png') });
      await f.click('.object-card header button');
      assert.equal(await f.$('.object-card'), null);
      // the teacher's state has the answer
      const answers = await tc.frame.evaluate(async () => { const me = await window.EduApi.request('me'); return (await window.EduApi.request('state?' + new URLSearchParams({ classId: me.actor.classId }))).run.objectResponses; });
      assert.deepEqual(answers.map((r) => [r.title, r.answer]), [['옛 저울', '오른쪽']]);
    },
  });
});

// People (step 6): a student by a person in the shop (one made to move: idle, a wave, talking) talks with them:
// answers chosen, a line written, the end;
// the teacher gets what was said. In the room editor, a person is put down and their conversation changed.
t('explore run: a student talks with a person in a room: choices, a written line, the end; the teacher sees it', async () => {
  const L = require(join(GAME_DIR, 'public', 'src', 'lessons.js')), S = require(join(GAME_DIR, 'public', 'src', 'spaces.js'));
  const base = generatedLesson(['shop']), binding = S.bindingList(base)[0], spawn = S.resolve(base, binding.instanceId).profile.spawn;
  const talk = { name: '안내원', start: 'n1', nodes: [{ id: 'n1', text: 'Hello! Can I help you?', choices: [{ text: 'Where is the library?', next: 'n2', mark: 'good' }, { text: 'No, thanks.' }] }, { id: 'n2', text: 'Turn left at the bank.', write: { prompt: 'Say thank you.' } }] };
  let lesson = null;
  for (const dx of [1.5, -1.5, 1.75, -1.75, 2]) for (const dz of [0, -0.5, 0.25]) {
    if (lesson) break;
    try {
      const next = L.validateDraft({ ...base, interiors: { ...base.interiors, bindings: [{ ...binding, layout: { added: [{ id: 'my-person-1', piece: 'model', assetId: 'npc:doctor', x: spawn.x + dx, z: spawn.z + dz, talk }] } }] } });
      if (S.nearObject(next, { spaceId: 'interior:' + binding.instanceId, ...spawn })) lesson = next;
    } catch { /* the next spot */ }
  }
  assert.ok(lesson, 'a spot for the person near the way in');
  await walkInAndOut('c26', lesson, {
    inside: async ({ s1, tc }) => {
      const f = s1.frame;
      assert.equal(await f.evaluate(() => JSON.stringify(window.EduWorldRoom.state().run.lesson).includes('Turn left')), false, 'the conversation is not in the student\'s copy');
      await f.waitForFunction(() => { const b = document.querySelector('[data-entry="inspect"]'); return b && !b.hidden && /말 걸기 · 안내원/.test(b.textContent); }, null, { timeout: 10000 });
      // a person made to move (npc:doctor, from the pack like the players): standing, it breathes (idle)
      await f.waitForFunction(() => window.EduWorldRoom.metrics()?.interior?.people?.['my-person-1'] === 'idle', null, { timeout: 15000 });
      await f.click('[data-entry="inspect"]');
      await f.waitForSelector('.talk-card .talk-choices button', { timeout: 10000 });
      // the talk starts: the person waves, then talks
      await f.waitForFunction(() => ['wave', 'talk'].includes(window.EduWorldRoom.metrics()?.interior?.people?.['my-person-1']), null, { timeout: 10000 });
      assert.match(await f.textContent('.talk-card .talk-said'), /Hello! Can I help you\?/);
      // starting it, the student's character waves (avatars.js; the server counts it in the player's `waves`)
      await f.waitForFunction(() => window.EduWorldRoom.metrics()?.interior?.waving === 1, null, { timeout: 10000 });
      await f.click('.talk-card .talk-choices button >> nth=0');
      await f.waitForFunction(() => /Turn left at the bank/.test(document.querySelector('.talk-card .talk-said')?.textContent || ''), null, { timeout: 10000 });
      await f.fill('.talk-card textarea', 'Thank you!');
      if (process.env.EDUWORLD_SHOTS) await s1.page.screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'talk-card.png') });
      await f.click('.talk-card button.primary');
      await f.waitForFunction(() => /대화가 끝났어요/.test(document.querySelector('.talk-card')?.textContent || ''), null, { timeout: 10000 });
      await f.click('.talk-card header button');
      assert.equal(await f.$('.talk-card'), null);
      assert.equal(await f.evaluate(() => window.EduWorldRoom.metrics()?.interior?.people?.['my-person-1']), 'idle', 'the talk over, it stands again');
      const said = await tc.frame.evaluate(async () => { const me = await window.EduApi.request('me'); return (await window.EduApi.request('state?' + new URLSearchParams({ classId: me.actor.classId }))).run.talkResponses; });
      assert.deepEqual(said.map((r) => [r.node, r.choice ?? r.answer, r.mark ?? null]), [['n1', 'Where is the library?', 'good'], ['n2', 'Thank you!', null]]);
    },
  });
});

t('map editor: room editor: a person put down, a conversation from a template, changed, saved and tried', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c27');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().loadModels());
  await f.evaluate((data) => window.EduWorldTeacher.mapEditor().commit(data, '인물 시험 지도'), generatedLesson(['shop']));
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().entryEditor.openInterior('b-shop'));
  await f.waitForSelector('dialog.interior-editor-dialog[open]', { timeout: 10000 });
  const frameBox = await page.locator('iframe').first().boundingBox();
  const at = (x, z) => f.evaluate(([x, z]) => { const ie = window.EduWorldTeacher.mapEditor().interiorEditor, v = new THREE.Vector3(x, 0, z).project(ie.camera), r = ie.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, [x, z]).then((p) => ({ x: p.x + frameBox.x, y: p.y + frameBox.y }));
  const ie = (name) => `dialog.interior-editor-dialog [data-ie="${name}"]`;
  const added = () => f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(); return ed.lesson.interiors.bindings[0].layout?.added || []; });
  assert.ok((await f.$$eval(ie('person') + ' option', (o) => o.length)) > 100, 'the catalog people');
  // a role with a person made to move lists that one in its field, not the library's still ones
  const listed = await f.$$eval(ie('person') + ' option', (o) => o.map((x) => [x.value, x.textContent, x.parentElement.label]));
  assert.ok(listed.some(([id, , group]) => id === 'npc:doctor' && group === '의료·돌봄'), 'the doctor made to move, with the medics');
  assert.ok(!listed.some(([id, name]) => !id.startsWith('npc:') && /^의사 · /.test(name)), 'the library doctors give way');
  assert.ok(listed.some(([, name]) => /^토끼형 안내자 · /.test(name)), 'a mascot stays');
  await f.click(ie('add-person'));
  const p = await at(-1.5, 0.5); await page.mouse.click(p.x, p.y); await page.waitForTimeout(500);
  let list = await added();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'my-person-1');
  assert.equal(list[0].talk.start, 'n1', 'a first conversation to change');
  await f.$eval(ie('scene'), (c) => c.scrollIntoView({ block: 'center' }));
  const q = await at(-1.5, 0.5); await page.mouse.click(q.x, q.y); await page.waitForTimeout(300);
  await f.waitForSelector(ie('talk-box') + ':not([hidden])', { timeout: 5000 });
  assert.equal(await f.isDisabled(ie('obj-save')), true, 'a person talks; it has no words to look at');
  await f.selectOption(ie('talk-template'), 'clinic');
  await f.click(ie('talk-apply'));
  await f.fill(ie('talk-name'), '간호사');
  await f.fill(ie('talk-nodes') + ' .talk-node >> nth=0 >> [data-talk="text"]', '안녕하세요. 어디가 아파서 왔어요?');
  await f.click(ie('talk-save')); await page.waitForTimeout(500);
  list = await added();
  assert.equal(list[0].talk.name, '간호사');
  assert.equal(list[0].talk.nodes[0].text, '안녕하세요. 어디가 아파서 왔어요?');
  assert.equal(list[0].talk.nodes.length, 3);
  // a broken conversation is refused with the reason, and nothing changes
  await f.click(ie('talk-nodes') + ' .talk-node >> nth=0 >> button:has-text("×") >> nth=0');
  await f.fill(ie('talk-nodes') + ' .talk-node >> nth=0 >> [data-talk="choice"] >> nth=0', '');
  await f.click(ie('talk-save')); await page.waitForTimeout(400);
  assert.match(await f.textContent(ie('status')), /대화를 확인해 주세요/);
  assert.equal((await added())[0].talk.nodes[0].choices.length, 2);
  // tried in the side panel
  await f.click(ie('talk-try'));
  await f.waitForSelector(ie('talk-preview') + ':not([hidden])');
  assert.match(await f.textContent(ie('talk-preview')), /간호사: /);
  if (process.env.EDUWORLD_SHOTS) await (await f.$('dialog.interior-editor-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'talk-editor.png') });
});

// A floor of several rooms (step 7): a student in a large building sees the front room, named; the room editor
// renames a room, changes its use, moves the door between rooms, and turns the split off and on.
t('entry preview: a large building is split into rooms: the camera keeps to the room in view, which is named', async () => {
  // (the editor's entry preview starts at the door: a large building fits only far from the map's start)
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c28');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().loadModels());
  const lesson = generatedLesson(['office'], { large: true }), id = lesson.interiors.bindings[0].instanceId;
  await f.evaluate((data) => window.EduWorldTeacher.mapEditor().commit(data, '방 시험 지도'), lesson);
  await f.evaluate((i) => { const ee = window.EduWorldTeacher.mapEditor().entryEditor; ee.$('asset').value = i; ee.$('asset').dispatchEvent(new Event('change', { bubbles: true })); ee.$('preview').click(); }, id);
  await f.waitForSelector('dialog.entry-preview-dialog[open]', { timeout: 10000 });
  await page.waitForTimeout(800);
  await f.evaluate(() => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: 'KeyE', key: 'e', bubbles: true })); });
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().entryPreview?.view?.metrics()?.interior?.room === 'r1', null, { timeout: 15000 });
  const names = await f.evaluate((i) => { const S = window.EduSpaces, ed = window.EduWorldTeacher.mapEditor(); return S.resolve(ed.lesson, i).profile.rooms.map((r) => r.name); }, id);
  assert.match(await f.textContent('dialog.entry-preview-dialog [data-entry="location"]'), new RegExp('1층 · ' + names[0]));
  // walking north through the door between rooms: the camera goes to the room behind
  await f.evaluate((i) => { const pv = window.EduWorldTeacher.mapEditor().entryPreview, S = window.EduSpaces, door = S.resolve(pv.lesson, i).profile.innerDoors[0]; Object.assign(pv.actor, { x: door.x, z: door.z + 1 }); pv.update(); }, id);
  await f.evaluate(() => new Promise((done) => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true })); setTimeout(() => { window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true })); done(); }, 1200); }));
  await f.waitForFunction(() => /^r[2-4]$/.test(window.EduWorldTeacher.mapEditor().entryPreview.view.metrics()?.interior?.room || ''), null, { timeout: 10000 });
  assert.match(await f.textContent('dialog.entry-preview-dialog [data-entry="location"]'), new RegExp('1층 · (' + names.slice(1).join('|') + ')'));
  if (process.env.EDUWORLD_SHOTS) { await page.waitForTimeout(1200); await (await f.$('dialog.entry-preview-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'rooms-preview.png') }); }
});

t('map editor: room editor on a split floor: rename, use, the door between rooms, split off and on', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c29');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().loadModels());
  const lesson = generatedLesson(['office'], { large: true }), id = lesson.interiors.bindings[0].instanceId;
  await f.evaluate((data) => window.EduWorldTeacher.mapEditor().commit(data, '방 시험 지도'), lesson);
  await f.evaluate((i) => window.EduWorldTeacher.mapEditor().entryEditor.openInterior(i), id);
  await f.waitForSelector('dialog.interior-editor-dialog[open]', { timeout: 10000 });
  const frameBox = await page.locator('iframe').first().boundingBox();
  const at = (x, z) => f.evaluate(([x, z]) => { const ie = window.EduWorldTeacher.mapEditor().interiorEditor, v = new THREE.Vector3(x, 0, z).project(ie.camera), r = ie.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, [x, z]).then((p) => ({ x: p.x + frameBox.x, y: p.y + frameBox.y }));
  const ie = (name) => `dialog.interior-editor-dialog [data-ie="${name}"]`;
  const state = () => f.evaluate(() => { const ed = window.EduWorldTeacher.mapEditor(), e = ed.interiorEditor, b = ed.lesson.interiors.bindings[0]; return { plan: b.plan || null, rooms: e.room.rooms.map((r) => [r.id, r.use]), doors: e.room.innerDoors, status: e.$('status').textContent, options: [...e.$('room').options].map((o) => o.textContent) }; });
  let s = await state();
  assert.equal(await f.isChecked(ie('split')), true);
  assert.ok(s.rooms.length >= 2 && s.options.length === s.rooms.length);
  await f.selectOption(ie('room'), 'r2');
  await f.fill(ie('room-name'), '교무실');
  await f.click(ie('room-save')); await page.waitForTimeout(400);
  s = await state();
  assert.equal(s.plan.names.r2, '교무실');
  assert.ok(s.options.some((o) => o.startsWith('교무실')));
  await f.selectOption(ie('room'), 'r2');
  await f.selectOption(ie('room-use'), 'storage');
  await f.click(ie('room-save')); await page.waitForTimeout(400);
  s = await state();
  assert.deepEqual(s.rooms.find((r) => r[0] === 'r2'), ['r2', 'storage']);
  // the door between rooms, dragged along its wall
  const door = s.doors[0];
  await f.$eval(ie('scene'), (c) => c.scrollIntoView({ block: 'center' }));
  let p = await at(door.x, door.z); await page.mouse.move(p.x, p.y); await page.mouse.down();
  for (let i = 1; i <= 6; i++) { p = await at(door.x + (door.min - door.x) * i / 6, door.z); await page.mouse.move(p.x, p.y); await page.waitForTimeout(30); }
  await page.mouse.up(); await page.waitForTimeout(600);
  s = await state();
  assert.equal(s.plan.doors?.d1, 0, s.status);
  assert.ok(Math.abs(s.doors[0].x - door.min) < 0.05);
  if (process.env.EDUWORLD_SHOTS) await (await f.$('dialog.interior-editor-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'rooms-editor.png') });
  // split off: one room (the building's floors stay: it is a tall one); on again
  const floors = s.plan.floors;
  await f.uncheck(ie('split')); await page.waitForTimeout(400);
  s = await state();
  assert.deepEqual(s.plan, floors ? { version: 1, rooms: 'single', floors } : null);
  assert.equal(s.rooms.length, 1);
  await f.check(ie('split')); await page.waitForTimeout(400);
  assert.deepEqual((await state()).plan, { version: 1, rooms: 'auto', ...(floors ? { floors } : {}) });
});

// Floors (step 8): in the entry preview a student goes up the stairs and down to the basement; the room editor adds
// floors, edits the one above, and will not take away a floor with something on it.
const shopWithFloors = () => { const l = generatedLesson(['shop']); return { ...l, interiors: { ...l.interiors, bindings: l.interiors.bindings.map((b) => ({ ...b, plan: { version: 1, rooms: 'single', floors: 2, basements: 1 } })) } }; };
t('entry preview: up the stairs to the 2nd floor and down to the basement; the floor in view is the student\'s', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c30');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().loadModels());
  await f.evaluate((data) => window.EduWorldTeacher.mapEditor().commit(data, '층 시험 지도'), shopWithFloors());
  await f.evaluate(() => { const ee = window.EduWorldTeacher.mapEditor().entryEditor; ee.$('asset').value = 'b-shop'; ee.$('asset').dispatchEvent(new Event('change', { bubbles: true })); ee.$('preview').click(); });
  await f.waitForSelector('dialog.entry-preview-dialog[open]', { timeout: 10000 });
  await page.waitForTimeout(800);
  const press = (code) => f.evaluate((c) => { for (const t of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(t, { code: c, key: 'e', bubbles: true })); }, code);
  const shown = () => f.evaluate(() => { const pv = window.EduWorldTeacher.mapEditor().entryPreview, S = window.EduSpaces, entry = S.bySpace(pv.lesson, pv.actor.spaceId); return { floorId: pv.actor.floorId, profile: pv.view.metrics()?.interior?.profileId, want: entry && S.floorProfile(entry, pv.actor.floorId).id, location: document.querySelector('dialog.entry-preview-dialog [data-entry="location"]').textContent, up: document.querySelector('dialog.entry-preview-dialog [data-entry="stairs-up"]'), }; }).then((x) => ({ ...x, up: undefined }));
  const toStairs = () => f.evaluate(() => { const pv = window.EduWorldTeacher.mapEditor().entryPreview, S = window.EduSpaces, s = S.floorProfile(S.bySpace(pv.lesson, pv.actor.spaceId), pv.actor.floorId).stairs; Object.assign(pv.actor, { x: s.x, z: s.z }); pv.update(); });
  await press('KeyE');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().entryPreview.actor.floorId === 'floor-01' && window.EduWorldTeacher.mapEditor().entryPreview.view.metrics()?.interior, null, { timeout: 15000 });
  await toStairs();
  await f.waitForFunction(() => !document.querySelector('dialog.entry-preview-dialog [data-entry="stairs-up"]').hidden, null, { timeout: 5000 });
  assert.match(await f.textContent('dialog.entry-preview-dialog [data-entry="stairs-up"]'), /↑ 2층으로 · E/);
  assert.match(await f.textContent('dialog.entry-preview-dialog [data-entry="stairs-down"]'), /↓ 지하 1층으로/);
  await press('KeyE');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().entryPreview.actor.floorId === 'floor-02', null, { timeout: 10000 });
  await f.waitForFunction(() => { const pv = window.EduWorldTeacher.mapEditor().entryPreview, S = window.EduSpaces; return pv.view.metrics()?.interior?.profileId === S.floorProfile(S.bySpace(pv.lesson, pv.actor.spaceId), 'floor-02').id; }, null, { timeout: 10000 });
  let now = await shown();
  assert.match(now.location, /2층$/);
  if (process.env.EDUWORLD_SHOTS) { await page.waitForTimeout(1000); await (await f.$('dialog.entry-preview-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'floor-2.png') }); }
  // down: the ground floor, then the basement (on the ground floor's stairs, "down" is a button)
  await toStairs(); await page.waitForTimeout(300); await press('KeyE');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().entryPreview.actor.floorId === 'floor-01', null, { timeout: 10000 });
  await toStairs(); await page.waitForTimeout(300);
  await f.click('dialog.entry-preview-dialog [data-entry="stairs-down"]');
  await f.waitForFunction(() => window.EduWorldTeacher.mapEditor().entryPreview.actor.floorId === 'floor-b1', null, { timeout: 10000 });
  await f.waitForFunction(() => { const pv = window.EduWorldTeacher.mapEditor().entryPreview, S = window.EduSpaces; return pv.view.metrics()?.interior?.profileId === S.floorProfile(S.bySpace(pv.lesson, pv.actor.spaceId), 'floor-b1').id; }, null, { timeout: 10000 });
  now = await shown();
  assert.match(now.location, /지하 1층$/);
  if (process.env.EDUWORLD_SHOTS) { await page.waitForTimeout(1000); await (await f.$('dialog.entry-preview-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'floor-b1.png') }); }
});

t('map editor: room editor: floors added, the 2nd floor edited, a floor with something on it is not taken away', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c31');
  await page.setViewportSize({ width: 1440, height: 900 });
  await f.waitForSelector('.e3d-launch', { state: 'visible', timeout: 30000 });
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().e3d.api().loadModels());
  await f.evaluate((data) => window.EduWorldTeacher.mapEditor().commit(data, '층 편집 지도'), generatedLesson(['shop']));
  await f.evaluate(() => window.EduWorldTeacher.mapEditor().entryEditor.openInterior('b-shop'));
  await f.waitForSelector('dialog.interior-editor-dialog[open]', { timeout: 10000 });
  const ie = (name) => `dialog.interior-editor-dialog [data-ie="${name}"]`;
  const plan = () => f.evaluate(() => window.EduWorldTeacher.mapEditor().lesson.interiors.bindings[0].plan || null);
  assert.equal(await f.isHidden(ie('floor-tabs')), true, 'one floor: no tabs');
  await f.selectOption(ie('floors-up'), '2'); await f.selectOption(ie('floors-down'), '1');
  await f.click(ie('floors-save')); await page.waitForTimeout(500);
  assert.deepEqual(await plan(), { version: 1, rooms: 'single', floors: 2, basements: 1 });
  assert.deepEqual(await f.$$eval(ie('floor-tabs') + ' button', (b) => b.map((x) => x.textContent)), ['지하 1층', '1층', '2층']);
  await f.click(ie('floor-tabs') + ' button:has-text("2층")'); await page.waitForTimeout(300);
  assert.match(await f.textContent(ie('title')), /· 2층 \(/);
  // a stool put on the 2nd floor: kept in that floor's settings
  const frameBox = await page.locator('iframe').first().boundingBox();
  const at = (x, z) => f.evaluate(([x, z]) => { const e = window.EduWorldTeacher.mapEditor().interiorEditor, v = new THREE.Vector3(x, 0, z).project(e.camera), r = e.canvas.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; }, [x, z]).then((p) => ({ x: p.x + frameBox.x, y: p.y + frameBox.y }));
  await f.selectOption(ie('piece'), 'stool'); await f.click(ie('add-piece'));
  await f.$eval(ie('scene'), (c) => c.scrollIntoView({ block: 'center' }));
  const spot = await f.evaluate(() => { const e = window.EduWorldTeacher.mapEditor().interiorEditor, S = window.EduSpaces, p = e.room; for (let z = -2; z <= 2; z += 0.5) for (let x = -2; x <= 2; x += 0.5) if (S.interiorWalkable(p, x, z) && Math.abs(x - p.stairs.x) > 2 && Math.abs(z - p.stairs.z) > 0) return { x, z }; return null; });
  const p = await at(spot.x, spot.z); await page.mouse.click(p.x, p.y); await page.waitForTimeout(500);
  const saved = await plan();
  assert.deepEqual(saved.levels['2'].layout.added.map((a) => a.id), ['my-stool-1']);
  if (process.env.EDUWORLD_SHOTS) await (await f.$('dialog.interior-editor-dialog[open]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'floors-editor.png') });
  // taking the 2nd floor away is refused while the stool is there
  await f.selectOption(ie('floors-up'), '1'); await f.click(ie('floors-save')); await page.waitForTimeout(400);
  assert.match(await f.textContent(ie('status')), /2층에 직접 놓은 물건이\(가\) 있어 층을 줄일 수 없습니다/);
  assert.equal((await plan()).floors, 2);
});

// Kinds of road: the map settings make the automatic main roads stone and the others dirt; a hand-drawn road is a
// wooden deck; the road style tool turns a segment into a sidewalk. The 3D view draws each kind.
t('map editor: kinds and widths of road: automatic main and side roads, a deck drawn, a segment restyled', async () => {
  const context = await newContext();
  const { page, frame: f } = await teacher(context, 'c32');
  await page.setViewportSize({ width: 1440, height: 900 });
  const ed = (fn, arg) => f.evaluate(fn, arg);
  await f.waitForFunction(() => Boolean(window.EduWorldTeacher.mapEditor()?.e3d?.fold), null, { timeout: 30000 });
  await ed(() => window.EduWorldTeacher.mapEditor().e3d.fold(false));
  // (the map settings are folded away in the card: set and applied as the form does)
  await ed(() => { const e = window.EduWorldTeacher.mapEditor(), set = (id, v) => { e.$(id).value = v; }; set('roads-main-kind', 'stone'); set('roads-main-width', '5'); set('roads-side-kind', 'dirt'); set('roads-side-width', '3'); e.$('apply').click(); });
  await page.waitForTimeout(600);
  let s = await ed(() => { const e = window.EduWorldTeacher.mapEditor(), w = window.EduLessons.worldFor(e.lesson); return { roads: e.lesson.map.roads, kinds: [...new Set(w.segments.map((x) => (x.kind || 'avenue') + ':' + x.width))].sort() }; });
  assert.deepEqual(s.roads, { main: { kind: 'stone', width: 5 }, side: { kind: 'dirt', width: 3 } });
  assert.ok(s.kinds.includes('stone:5') && s.kinds.includes('dirt:3'), s.kinds.join(' '));
  // the 3D view draws them (a map with no avenue at all once failed to build: no asphalt to draw)
  await f.waitForFunction(() => { const sc = window.EduWorldTeacher.mapEditor().view?.scene; return sc && ['stone', 'dirt'].every((k) => sc.children.some((m) => m.material?.userData?.road === k)); }, null, { timeout: 15000 });
  assert.equal(await f.evaluate(() => window.EduWorldTeacher.mapEditor().$('preview-error')?.hidden ?? true), true, 'no preview error');
  if (process.env.EDUWORLD_SHOTS) { await page.waitForTimeout(1500); await (await f.$('[data-map="preview"]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'roads-auto.png') }); }
  // a hand-drawn deck: the road bar's kind sets its width
  await ed(() => { const e = window.EduWorldTeacher.mapEditor(); e.$('tool').value = 'road-straight'; e.$('tool').dispatchEvent(new Event('change', { bubbles: true })); });
  await ed(() => { const e = window.EduWorldTeacher.mapEditor(); e.$('road-kind').value = 'deck'; e.$('road-kind').dispatchEvent(new Event('change', { bubbles: true })); });
  assert.equal(await ed(() => window.EduWorldTeacher.mapEditor().$('road-width').value), '2.4');
  const drawn = await ed(() => { const e = window.EduWorldTeacher.mapEditor(); e.handleRoadToolClick(6, 6); e.handleRoadToolClick(30, 6); const g = e.lesson.map.roadGraph; return { mode: e.lesson.map.roadMode, decks: g.segments.filter((x) => x.kind === 'deck') }; });
  assert.equal(drawn.mode, 'manual');
  assert.ok(drawn.decks.length >= 1 && drawn.decks.every((x) => x.width === 2.4), 'a deck of 2.4 (split where it crosses roads)');
  // the road style tool: a segment becomes a 4m sidewalk
  const target = await ed(() => { const e = window.EduWorldTeacher.mapEditor(), w = window.EduLessons.worldFor(e.lesson), seg = w.segments.filter((x) => x.kind === 'dirt' && x.type !== 'bridge').sort((p, q) => Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z) - Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z))[0]; /* (the longest: its middle is far from any point) */ return { id: seg.id, x: (seg.a.x + seg.b.x) / 2, z: (seg.a.z + seg.b.z) / 2 }; });
  await ed(() => { const e = window.EduWorldTeacher.mapEditor(); e.$('tool').value = 'road-style'; e.$('tool').dispatchEvent(new Event('change', { bubbles: true })); });
  await ed(() => { const e = window.EduWorldTeacher.mapEditor(); e.$('road-kind').value = 'sidewalk'; e.$('road-width').value = '4'; });
  const styled = await ed((t) => { const e = window.EduWorldTeacher.mapEditor(); e.handleRoadToolClick(t.x, t.z); return e.lesson.map.roadGraph.segments.find((x) => x.id === t.id); }, target);
  assert.deepEqual([styled.kind, styled.width], ['sidewalk', 4]);
  if (process.env.EDUWORLD_SHOTS) { await page.waitForTimeout(1500); await (await f.$('[data-map="preview"]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'roads-styled.png') }); await (await f.$('[data-map="canvas"]')).screenshot({ path: join(process.env.EDUWORLD_SHOTS, 'roads-2d.png') }).catch(() => {}); }
});

t('no page errors, and no console errors beyond the expected ones', async () => {
  const expected = [
    /GLB texture skipped/, // the test of a texture that cannot be decoded
    /status of 404|GLB load failed/, // models that are not in the fake pack
    /status of 503/, // state restore while the game server starts
    /GL Driver|GPU stall|WebGL|webgl|GroupMarker/i, // software GL notes and the test that removes WebGL
    /ERR_|EventSource|stream|connection/i, // a stream cut when the same student opens a second window
    /Failed to load resource/, // the resource lines the browser logs for the above
  ];
  const pageErrors = problems.filter((p) => p.type === 'pageerror');
  assert.deepEqual(pageErrors, []);
  const unexpected = problems.filter((p) => !expected.some((re) => re.test(p.text)));
  assert.deepEqual(unexpected, []);
});
