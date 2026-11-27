// tg-eduworld-3d in headless Chrome through the local test gateway with the real asset pack
// (the app's pack build folder: blobs/ and packs/eduworld-library/1/pack.json, about 280MB, not
// copied here). A teacher and three students enter without any login; the teacher's catalog shows
// the kinds and loads one kind's part when it is chosen; the students fetch only the lesson's models
// and the built-in files, never the catalog; a second visit is served from the browser cache; the
// teacher screen does not poll while its stream is open; the broker refuses bad requests; one
// student's connection is cut and comes back; the game server is killed and revived.
// Needs Playwright (NODE_PATH), Chrome (TEST_BROWSER_EXECUTABLE) and the pack build folder
// (TG_EDUWORLD_PACK_DIR, default: the app's GV12 work folder). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { ROOT, control, http, sleep, startTestGateway, waitUntil } from './helpers.js';

const GAME = 'tg-eduworld-3d';
const PACK_ID = 'eduworld-library';
const PACK_DIR = process.env.TG_EDUWORLD_PACK_DIR || resolve(ROOT, '..', 'thinkgrow-school-apply-GV12', 'tests', 'tmp_game_v12', 'out');
const PACK_FILE = join(PACK_DIR, 'packs', PACK_ID, '1', 'pack.json');
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)'
  : !existsSync(PACK_FILE) ? `asset pack build folder not found: ${PACK_FILE} (set TG_EDUWORLD_PACK_DIR to the app's scripts/eduworld_asset_pack.py output)` : false;

const require = createRequire(import.meta.url);
const GAME_DIR = join(ROOT, 'server-games', GAME);
const HASH_FILE = /\/blobs\/[a-f0-9]{2}\/([a-f0-9]{64})\.(glb|json)$/;

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return require('playwright'); }
}

let browser;
let gw;
let context;
let tempDir;
const launchers = new Map();
const problems = []; // console errors, page errors, native dialogs
const bucketHits = []; // {page, hash, kind, path} every request a page made to the asset bucket
const apiHits = []; // {page, name, at}

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true, args }
    : { channel: 'chrome', headless: true, args });
  context = await browser.newContext({ viewport: { width: 640, height: 420 } });
  // Test-only: remember every EventSource a screen opens, so a test can cut one client's live connection.
  await context.addInitScript(() => {
    const Real = window.EventSource;
    if (!Real) return;
    window.__streams = [];
    window.EventSource = function EventSourceRecorder(...args) { const es = new Real(...args); window.__streams.push(es); return es; };
    window.EventSource.prototype = Real.prototype;
  });
  // Test-only: draw 5 frames a second. Four 3D screens drawn on the CPU (SwiftShader) at full rate
  // leave the browser too busy to open pages; what is drawn does not change, only how often.
  await context.addInitScript(() => {
    window.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 200);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
  context.on('request', (r) => {
    let page = null;
    try { page = r.frame().page(); } catch { /* no frame */ }
    const url = r.url();
    if (gw && url.startsWith(`${gw.buckets.get(PACK_ID).base}/`)) {
      const path = new URL(url).pathname;
      const m = HASH_FILE.exec(path);
      bucketHits.push({ page, path, hash: m?.[1] ?? null, kind: m?.[2] ?? (path.endsWith('pack.json') ? 'pack' : null) });
      return;
    }
    const api = /\/(api\/[a-z/]+)(\?|$)/.exec(url);
    if (api) apiHits.push({ page, name: api[1], at: Date.now() });
  });
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000, assetPacks: { [PACK_ID]: PACK_DIR } });
});
after(async () => {
  await browser?.close();
  await gw?.close();
  if (tempDir) rmSync(tempDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

async function launcher(klass, gateway = gw, game = GAME) {
  const key = `${gateway.appOrigin}/${klass}/${game}`;
  let page = launchers.get(key);
  if (!page) { page = await context.newPage(); launchers.set(key, page); }
  await page.goto(`${gateway.appOrigin}/?game=${game}&class=${klass}&students=3`, { timeout: 90000 });
  return page;
}

async function enterAs(klass, role, student = 1, gateway = gw, game = GAME) {
  const panel = await launcher(klass, gateway, game);
  const popup = context.waitForEvent('page', { timeout: 90000 });
  await panel.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`, { noWaitAfter: true, timeout: 90000 });
  const page = await popup;
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.stack || e.message); problems.push(`pageerror: ${e.message}`); });
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('dialog', (d) => { problems.push(`dialog: ${d.message()}`); d.dismiss().catch(() => {}); });
  const who = { page, frame: null, errors, role, klass };
  await refreshFrame(who, game === GAME ? (role === 'teacher' ? TEACHER_READY : STUDENT_READY) : () => true);
  return who;
}
const TEACHER_READY = () => document.getElementById('teacher-name')?.textContent.trim().length > 0;
const STUDENT_READY = () => window.EduWorldRoom?.state?.()?.actor?.role === 'student';
/**
 * The game frame once its screen is up. The first load of a class may be answered 503 while the
 * gateway brings the saved state back, and the frame loads again: wait through that.
 */
async function refreshFrame(who, ready = STUDENT_READY, timeout = 120000) {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      const frame = await (await who.page.waitForSelector('iframe')).contentFrame();
      await frame.waitForFunction(ready, null, { timeout: 5000, polling: 100 });
      who.frame = frame;
      return frame;
    } catch (err) {
      if (Date.now() > end) throw err;
    }
  }
}

const hitsOf = (who) => bucketHits.filter((h) => h.page === who.page);
const pack = () => JSON.parse(readFileSync(PACK_FILE, 'utf8'));
const builtinHashes = () => new Set(Object.values(JSON.parse(readFileSync(join(GAME_DIR, 'data', 'asset-pack.json'), 'utf8')).files).map((f) => f.hash));

/** A reviewed default lesson with 5 catalog models (one per kind, small ones) and one built-in building near the middle. */
function lessonWithModels(count = 5) {
  const Lessons = require(join(GAME_DIR, 'public', 'src', 'lessons.js'));
  const Assets = require(join(GAME_DIR, 'public', 'src', 'assets.js'));
  const lesson = Lessons.defaultLesson('english');
  lesson.title = '모델 다섯 개 수업';
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: '[4사01-01]' };
  const kinds = new Set(), picked = [];
  for (const spec of Assets.list()) {
    if (!spec.glb || !spec.id.startsWith('model:') || spec.collision.width > 1.4 || spec.collision.depth > 1.4 || kinds.has(spec.libraryGroup)) continue;
    kinds.add(spec.libraryGroup);
    picked.push(spec);
    if (picked.length === count) break;
  }
  // a built-in model (its hash comes from the pack's file list, src/asset-files.js)
  picked.push(Assets.get('glb:bakery'));
  const spots = [];
  for (let x = -24; x <= 24; x += 1.5) for (let z = -24; z <= 24; z += 1.5) spots.push([x, z]);
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [x, z] of spots) {
    if (lesson.assets.length === picked.length) break;
    const next = { ...lesson, assets: [...lesson.assets, { id: `m${lesson.assets.length}`, assetId: picked[lesson.assets.length].id, x, z, rotation: 0, scale: 1 }] };
    try { Lessons.validate(next); lesson.assets = next.assets; } catch { /* not a free spot */ }
  }
  assert.equal(lesson.assets.length, count + 1, 'found free spots for the models');
  return { lesson, hashes: picked.map((s) => s.glb.hash), builtin: picked[count].glb.hash };
}

const roomReady = (who, timeout = 180000) => who.frame.waitForFunction(() => {
  const room = window.EduWorldRoom; const m = room?.metrics?.();
  return room?.live?.() && room.state()?.run?.status === 'running' && m && m.pendingGlbModels === 0 && m.loadedGlbModels >= 6;
}, null, { timeout, polling: 250 });
const connectionText = (who) => who.frame.evaluate(() => document.getElementById('connection').textContent);

let teacher; let anna; let bom; let chan; let lessonHashes; let lessonId;

test('browser: the teacher enters without a login; the catalog shows the kinds and one chosen kind loads one part', { skip, timeout: 120000 }, async () => {
  teacher = await enterAs('c1', 'teacher');
  assert.equal(await teacher.frame.locator('#auth-section, #logout, [data-panel="class-panel"]').count(), 0, 'no login, logout or class codes');
  const parts = pack().catalog.parts;
  await teacher.frame.waitForFunction((n) => document.querySelector('[data-map="asset-category"]').options.length >= n, parts.length, { timeout: 30000 });
  assert.equal(hitsOf(teacher).filter((h) => h.kind === 'pack').length, 1, 'pack.json once');
  assert.equal(hitsOf(teacher).filter((h) => h.kind === 'json').length, 0, 'no part before a kind is chosen');
  const smallest = [...parts].sort((a, b) => a.count - b.count)[0];
  await teacher.frame.click('.editor-menu-chip:has-text("건물·모델")'); // the model search sits under the editor menu's "건물·모델" chip
  await teacher.frame.selectOption('[data-map="asset-category"]', smallest.key);
  await teacher.frame.waitForFunction(() => /GLB 모델/.test(document.querySelector('[data-map="asset-count"]').textContent), null, { timeout: 30000 });
  const partHits = hitsOf(teacher).filter((h) => h.kind === 'json');
  assert.deepEqual(partHits.map((h) => h.hash), [smallest.hash], 'exactly the chosen part');
  const listed = await teacher.frame.evaluate((key) => [...document.querySelectorAll('[data-map="tool"] option')].filter((o) => o.value.startsWith('asset:model:') && o.textContent.startsWith(key)).length, smallest.key);
  assert.ok(listed > 0 && listed <= smallest.count, `${listed} models of ${smallest.key} listed`);
  // choosing it again does not fetch it again
  await teacher.frame.selectOption('[data-map="asset-category"]', '');
  await teacher.frame.selectOption('[data-map="asset-category"]', smallest.key);
  await sleep(500);
  assert.equal(hitsOf(teacher).filter((h) => h.kind === 'json').length, 1);
});

test('browser: three students see the started lesson; they fetch only its 6 models (5 catalog + 1 built-in), never the catalog', { skip, timeout: 240000 }, async (t) => {
  const built = lessonWithModels(5);
  lessonHashes = built.hashes;
  // The teacher brings the lesson in as a file (the import button), then saves and publishes it.
  await teacher.frame.click('[data-panel="lesson-panel"]');
  await teacher.frame.setInputFiles('#import-lesson', { name: 'lesson.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(built.lesson)) });
  await teacher.frame.waitForFunction((title) => document.getElementById('lesson-title').value === title, built.lesson.title, { timeout: 20000 });
  await teacher.frame.click('#publish-lesson');
  await teacher.frame.waitForFunction(() => /판본 1개/.test(document.getElementById('lesson-version').textContent), null, { timeout: 30000 });
  const record = (await teacher.frame.evaluate(() => window.EduApi.request('lessons'))).find((l) => l.draft.title === built.lesson.title);
  assert.ok(record && record.revisions.length === 1, 'saved and published');
  assert.equal(record.draft.assets.length, 6);
  lessonId = record.id;
  anna = await enterAs('c1', 'student', 1);
  bom = await enterAs('c1', 'student', 2);
  chan = await enterAs('c1', 'student', 3);

  await teacher.frame.click('[data-panel="run-panel"]');
  await teacher.frame.waitForFunction((id) => [...document.querySelectorAll('#run-lesson option')].some((o) => o.value === id), lessonId, { timeout: 20000 });
  await teacher.frame.selectOption('#run-lesson', lessonId);
  await teacher.frame.selectOption('#run-revision', record.revisions[0].id);
  await teacher.frame.click('#start-run');
  await teacher.frame.waitForFunction(() => /진행 중/.test(document.getElementById('live-summary').textContent), null, { timeout: 30000 });
  for (const who of [anna, bom, chan]) await roomReady(who);

  const builtins = builtinHashes();
  const lessonSet = new Set(lessonHashes);
  const fetched = new Set();
  for (const who of [anna, bom, chan]) {
    const hits = hitsOf(who);
    assert.equal(hits.filter((h) => h.kind === 'pack' || h.kind === 'json').length, 0, 'a student never fetches pack.json or a catalog part');
    for (const h of hits) {
      assert.equal(h.kind, 'glb', h.path);
      assert.ok(lessonSet.has(h.hash) || builtins.has(h.hash), `only lesson or built-in models: ${h.path}`);
      fetched.add(h.hash);
    }
    const m = await who.frame.evaluate(() => window.EduWorldRoom.metrics());
    assert.equal(m.failedGlbModels, 0);
    t.diagnostic(`student page: ${hits.length} bucket requests, ${m.loadedGlbModels} models, ${(m.glbLoadedBytes / 1048576).toFixed(1)}MB, draw calls ${m.drawCalls}`);
  }
  for (const h of lessonHashes) assert.ok(fetched.has(h), `lesson model ${h} fetched`);
  assert.ok(builtins.has(built.builtin) && fetched.has(built.builtin), 'the built-in building was found by its file hash');
  t.diagnostic(`distinct models fetched by the students: ${fetched.size} (of them found through the built-in file list: ${[...fetched].filter((h) => builtins.has(h)).length}); bucket requests by students: ${[anna, bom, chan].reduce((n, w) => n + hitsOf(w).length, 0)}`);
});

test('browser: a second visit is served from the browser cache (no new bucket request)', { skip, timeout: 240000 }, async (t) => {
  // (the run page is the answer to a one-time ticket POST, so a second visit is a new entry, not a reload)
  const bucket = gw.buckets.get(PACK_ID);
  const before = bucket.requests.length;
  await anna.page.close();
  anna = await enterAs('c1', 'student', 1);
  await roomReady(anna);
  const after = bucket.requests.slice(before);
  t.diagnostic(`requests the bucket saw during the second visit: ${after.length}`);
  assert.deepEqual(after, [], 'immutable blobs come from the cache');
});

test('browser: while the streams are open nobody polls the state', { skip, timeout: 120000 }, async () => {
  await teacher.frame.waitForFunction(() => window.EduWorldTeacher?.live?.() === true, null, { timeout: 60000 });
  const from = Date.now();
  await sleep(12000);
  const polled = apiHits.filter((h) => h.at >= from && /api\/(state|status|classes)$/.test(h.name));
  assert.deepEqual(polled.map((h) => h.name), [], 'no state reads while the streams are open');
});

test('browser: the parent page refuses bad asset requests and reports a missing file', { skip, timeout: 120000 }, async () => {
  const results = await anna.frame.evaluate(async (good) => {
    const a = window.ThinkgrowGame.assets;
    const out = {};
    const tryIt = async (name, fn) => { try { const v = await fn(); out[name] = `ok ${v.byteLength ?? typeof v}`; } catch (e) { out[name] = e.message; } };
    await tryIt('badHash', () => a.load({ hash: 'not-a-hash' }));
    await tryIt('otherPack', () => a.load({ pack: 'someone-else', hash: good }));
    await tryIt('badKind', () => a.load({ hash: good, kind: 'exe' }));
    await tryIt('missing', () => a.load({ hash: '0'.repeat(64) }));
    await tryIt('good', () => a.load({ hash: good }));
    out.packs = a.packs.map((p) => `${p.id}@${p.version}`);
    out.base = JSON.stringify(a).includes('127.0.0.1');
    return out;
  }, lessonHashes[0]);
  assert.equal(results.badHash, 'asset bad-hash');
  assert.equal(results.otherPack, 'asset pack-not-approved');
  assert.equal(results.badKind, 'asset bad-kind');
  assert.equal(results.missing, 'asset http-404');
  assert.match(results.good, /^ok \d+$/);
  assert.deepEqual(results.packs, [`${PACK_ID}@1`]);
  assert.equal(results.base, false, 'the game does not learn where the pack is served from');
});

test('browser: one student\'s stream is cut; the screen says so and comes back by itself with the same run', { skip, timeout: 120000 }, async () => {
  const run = await chan.frame.evaluate(() => window.EduWorldRoom.state().run.id);
  await chan.frame.evaluate(() => { for (const es of window.__streams) { es.close(); if (es.onerror) es.onerror(new Event('error')); } });
  await chan.frame.waitForFunction(() => document.getElementById('connection').textContent === '재연결 중', null, { timeout: 10000 });
  await chan.frame.waitForFunction(() => document.getElementById('connection').textContent === '연결됨' && window.EduWorldRoom.live(), null, { timeout: 30000 });
  assert.equal(await chan.frame.evaluate(() => window.EduWorldRoom.state().run.id), run);
  // the others never noticed
  for (const who of [anna, bom]) assert.equal(await connectionText(who), '연결됨');
});

test('browser: kill the game server; the screens reconnect after it is back and the run comes back', { skip, timeout: 360000 }, async (t) => {
  // (the gateway's kill and revive buttons, called directly: the button page shares a busy renderer with the 3D screens)
  const run = await anna.frame.evaluate(() => window.EduWorldRoom.state().run.id);
  const file = gw.keeper.file(GAME, 'c1');
  await waitUntil(() => existsSync(file) && Object.keys(JSON.parse(readFileSync(file, 'utf8')).state.data.lessons).includes(lessonId), { message: 'the saved copy has the lesson', timeout: 15000 });
  assert.equal((await control(gw, 'kill', { game: GAME })).json().status, 'killed');
  for (const who of [anna, bom, chan]) await who.frame.waitForFunction(() => document.getElementById('connection').textContent === '재연결 중', null, { timeout: 20000 });
  await sleep(1500);
  control(gw, 'revive', { game: GAME }).catch(() => null); // (rebuilding and starting can take longer than one HTTP wait while the browser is busy)
  const runner = gw.runners.get(GAME);
  await waitUntil(() => runner.status === 'running', { timeout: 200000, message: 'the game server is back' })
    .catch(async (err) => {
      const probe = runner.port ? await http(`http://127.0.0.1:${runner.port}/api/health`).then((r) => r.status, (e) => e.message) : 'no port';
      throw new Error(`${err.message} (status ${runner.status}, starts ${runner.starts}, pid ${runner.pid}, port ${runner.port}, health ${probe}, log ${runner.log.length} lines: ${runner.log.slice(-8).join(' / ')})`);
    });
  for (const who of [anna, bom, chan]) {
    await who.frame.waitForFunction(() => document.getElementById('connection').textContent === '연결됨' && window.EduWorldRoom.live(), null, { timeout: 40000 });
    assert.equal(await who.frame.evaluate(() => window.EduWorldRoom.state().run.id), run);
  }
  await teacher.frame.waitForFunction(() => window.EduWorldTeacher.live() && window.EduWorldTeacher.state()?.run, null, { timeout: 40000 });
  // (on a machine this busy a start can miss the gateway's 15 s health window; the next request starts it again)
  assert.ok(runner.starts >= 2, 'started again');
  t.diagnostic(`game server starts: ${runner.starts}`);
});

test('browser: the parent page checks the hash of every file it hands over (a file that does not match is refused)', { skip, timeout: 90000 }, async () => {
  // A small fake pack with one blob stored under the wrong hash, used by a copy of _example.
  tempDir = mkdtempSync(join(tmpdir(), 'tg-eduworld-fakepack-'));
  const fake = join(tempDir, 'pack');
  const good = Buffer.from('the right bytes');
  const goodHash = createHash('sha256').update(good).digest('hex');
  const wrongHash = createHash('sha256').update('some other bytes').digest('hex');
  for (const [hash, data] of [[goodHash, good], [wrongHash, good]]) {
    mkdirSync(join(fake, 'blobs', hash.slice(0, 2)), { recursive: true });
    writeFileSync(join(fake, 'blobs', hash.slice(0, 2), `${hash}.glb`), gzipSync(data));
  }
  mkdirSync(join(fake, 'packs', 'fake-pack', '1'), { recursive: true });
  writeFileSync(join(fake, 'packs', 'fake-pack', '1', 'pack.json'), JSON.stringify({ id: 'fake-pack', version: '1' }));
  const games = join(tempDir, 'games');
  cpSync(join(ROOT, 'server-games', '_example'), join(games, 'tg-fakepack'), { recursive: true, filter: (s) => !/[\\/]kit$/.test(s) });
  const gj = join(games, 'tg-fakepack', 'game.json');
  const manifest = JSON.parse(readFileSync(gj, 'utf8'));
  manifest.id = 'tg-fakepack';
  manifest.asset_packs = [{ id: 'fake-pack', version: '1' }];
  writeFileSync(gj, JSON.stringify(manifest, null, 2));
  const gw2 = await startTestGateway({ serverGamesDir: games, writeDelayMs: 300, intervalMs: 1000, assetPacks: { 'fake-pack': fake } });
  try {
    const s = await enterAs('f1', 'student', 1, gw2, 'tg-fakepack');
    await refreshFrame(s, () => !!window.ThinkgrowGame?.assets);
    const out = await s.frame.evaluate(async ([g, w]) => {
      const a = window.ThinkgrowGame.assets;
      const r = {};
      try { r.good = new TextDecoder().decode(await a.load({ hash: g })); } catch (e) { r.good = e.message; }
      try { await a.load({ hash: w }); r.wrong = 'loaded'; } catch (e) { r.wrong = e.message; }
      try { r.manifest = (await a.manifest()).id; } catch (e) { r.manifest = e.message; }
      return r;
    }, [goodHash, wrongHash]);
    assert.deepEqual(out, { good: 'the right bytes', wrong: 'asset hash-mismatch', manifest: 'fake-pack' });
    await s.page.close();
  } finally {
    await gw2.close();
  }
});

test('browser: the sandbox console shows no storage, modal or other blocked-feature errors', { skip }, async () => {
  // (while the game server is killed the gateway answers 502 without CORS headers: "blocked by CORS policy" is that, not the sandbox)
  const bad = problems.filter((m) => !/blocked by CORS policy/.test(m) && /dialog:|localStorage|sessionStorage|storage|modal|alert|confirm|sandbox|SecurityError|Content Security|Refused to|Blocked/i.test(m));
  assert.deepEqual(bad, [], `console errors: ${problems.join(' | ')}`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});
