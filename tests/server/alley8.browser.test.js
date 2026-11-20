// tg-alley8 in headless Chrome through the local test gateway: a teacher and three students enter
// (no name, no room code), the 3D screens are drawn, the students play the game to the end
// (the walking itself is a teleport to the corridor end; the game's own rules decide the rest),
// the teacher watches, edits quizzes, ends the session and reopens the room. One student's
// connection is cut and comes back, the game server is killed and revived, and the pointer lock
// is both granted (ui.pointer_lock) and refused (a gateway whose game.json does not ask for it).
// Needs Playwright (NODE_PATH) and Chrome (TEST_BROWSER_EXECUTABLE). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, http, sleep, startTestGateway, waitUntil } from './helpers.js';

const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1' : false;
const GAME = 'tg-alley8';
const ANSWERS = ['X', 'O', 'X', 'O', 'X', 'O', 'X', 'O']; // default quizzes, stages 1..8

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}

let browser;
let gw;
let context;
let tempDir;
const launchers = new Map();
const consoleErrors = [];
const requests = [];

// Remember every WebSocket a game page opens, so the test can cut one connection.
const TRACK_WS = () => {
  const W = window.WebSocket;
  window.__wss = [];
  window.WebSocket = class extends W { constructor(...a) { super(...a); window.__wss.push(this); } };
};

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true, args }
    : { channel: 'chrome', headless: true, args });
  context = await browser.newContext({ viewport: { width: 900, height: 600 } });
  await context.addInitScript(TRACK_WS);
  context.on('request', (r) => requests.push({ at: Date.now(), url: r.url(), method: r.method() }));
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  await browser?.close();
  await gw?.close();
  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

async function launcher(klass, gateway = gw) {
  const key = `${gateway.appOrigin}/${klass}`;
  let page = launchers.get(key);
  if (!page) { page = await context.newPage(); launchers.set(key, page); }
  await page.goto(`${gateway.appOrigin}/?game=${GAME}&class=${klass}&students=3`);
  return page;
}

async function enterAs(klass, role, student = 1, gateway = gw) {
  const panel = await launcher(klass, gateway);
  const popup = context.waitForEvent('page');
  await panel.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`);
  const page = await popup;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  const handle = await page.waitForSelector('iframe');
  const frame = await handle.contentFrame();
  assert.ok(frame, 'game frame');
  return { page, frame, errors, role, klass };
}

const game = (who) => who.frame;
const shown = (who, id) => who.frame.evaluate((i) => { const el = document.getElementById(i); return !!el && getComputedStyle(el).display !== 'none'; }, id);
const waitShown = (who, id, on = true, timeout = 20000) => who.frame.waitForFunction(([i, want]) => { const el = document.getElementById(i); return (!!el && getComputedStyle(el).display !== 'none') === want; }, [id, on], { timeout, polling: 100 });
const stageOf = (who) => who.frame.evaluate(() => window._game.currentStage);

/**
 * Walk one corridor the way the answer says: forward for O, U-turn passage for X (teleport to its end).
 * The LAN original closed the back shutter in every corridor it arrived in, which kept the player at
 * z >= -15.5, so the U-turn passage (z <= -18) could not be reached by walking after the first
 * transition. tg-alley8 leaves the back shutter open, and this checks it: a closed back shutter while
 * a corridor is being played would make X corridors impassable again.
 */
async function walk(who, answer) {
  const backClosed = await who.frame.evaluate((a) => {
    const g = window._game; const closed = g.shutterBackClosed === true;
    g.playerPos.z = a === 'O' ? 18.5 : -18.5;
    return closed;
  }, answer);
  assert.equal(backClosed, false, 'the back shutter is open while a corridor is played (the U-turn passage is reachable)');
}
async function playTo(who, stage) {
  for (;;) {
    const at = await stageOf(who);
    if (at >= stage) return;
    await who.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000, polling: 100 });
    await walk(who, at === 0 ? 'O' : ANSWERS[at - 1]);
    await who.frame.waitForFunction((from) => window._game.currentStage > from, at, { timeout: 15000, polling: 100 });
  }
}
async function finishGame(who) {
  await playTo(who, 8);
  await who.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000, polling: 100 });
  await walk(who, 'O');
  await waitShown(who, 'victory-screen');
}
const teacherRow = (t, name) => t.frame.locator('#student-list .student-item', { hasText: name });
async function teacherSees(t, name, text, timeout = 20000) {
  await t.frame.waitForFunction(([n, want]) => [...document.querySelectorAll('#student-list .student-item')].some((el) => el.textContent.includes(n) && el.textContent.includes(want)), [name, text], { timeout, polling: 100 });
}

let teacher; let anna; let bom; let chan;
let names;

test('browser: entering is automatic (no name, no room code); the 3D screen is really drawn; the pointer lock works inside the sandbox', { skip, timeout: 180000 }, async (t) => {
  teacher = await enterAs('c1', 'teacher');
  anna = await enterAs('c1', 'student', 1);
  bom = await enterAs('c1', 'student', 2);
  chan = await enterAs('c1', 'student', 3);
  for (const who of [anna, bom, chan]) {
    assert.equal(await who.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms allow-pointer-lock');
    assert.equal(await who.page.locator('iframe').getAttribute('allow'), null, 'no fullscreen is asked for');
    assert.equal(await who.frame.locator('input').count(), 0, 'no name or room code inputs');
    await waitShown(who, 'blocker');
    await waitShown(who, 'lobby-modal', false);
  }
  names = await Promise.all([anna, bom, chan].map((who) => who.frame.locator('#hud-player-name').textContent()));
  assert.deepEqual(names.map((n) => n.replace('👤 ', '')), ['김하늘', '이서준', '박지우'], 'names come from the identity, not from a form');
  // the teacher sees them at once and has no room code
  await teacher.frame.waitForFunction(() => document.querySelectorAll('#student-list .student-item').length === 3, null, { timeout: 20000 });
  assert.equal(await teacher.frame.locator('#room-code-display').count(), 0);
  assert.equal(await teacher.frame.locator('#btn-new-code').count(), 0);
  assert.equal(await teacher.frame.locator('#student-entry-qr').count(), 0);
  // 3D: a WebGL context exists and the picture holds more than the plain background
  const drawn = await anna.frame.evaluate(() => {
    const g = window._game;
    g.renderer.render(g.scene, g.camera);
    const gl = g.renderer.getContext();
    const canvas = g.renderer.domElement;
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    const c2 = copy.getContext('2d');
    c2.drawImage(canvas, 0, 0);
    const px = c2.getImageData(0, 0, copy.width, copy.height).data;
    const colors = new Set();
    for (let i = 0; i < px.length; i += 4 * 97) colors.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    return { webgl: !!gl && !gl.isContextLost(), version: String(gl.getParameter(gl.VERSION)), width: canvas.width, height: canvas.height, colors: colors.size };
  });
  assert.equal(drawn.webgl, true, `WebGL works in headless Chrome (${drawn.version})`);
  assert.ok(drawn.width > 100 && drawn.height > 100);
  assert.ok(drawn.colors > 20, `the canvas is not empty: ${drawn.colors} different colours`);
  // start: the pointer lock is granted (sandbox has allow-pointer-lock) or, if the browser refuses, the game goes on without it
  for (const who of [anna, bom, chan]) {
    await who.frame.click('#start-btn');
    await who.frame.waitForFunction(() => window._game.isLocked === true, null, { timeout: 10000 });
  }
  const lock = await anna.frame.evaluate(() => ({ locked: !!document.pointerLockElement }));
  t.diagnostic(`pointer lock granted in headless Chrome: ${lock.locked}`);
  // the game starts at the tutorial; the teacher sees "튜토리얼"
  await teacherSees(teacher, '김하늘', '튜토리얼');
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});

test('browser: no status polling while the socket is connected (zero HTTP requests from the game pages in steady state)', { skip, timeout: 60000 }, async () => {
  const from = Date.now();
  await sleep(6000); // 3 polls of the old 1.8 s timer would show up here, from every student
  const during = requests.filter((r) => r.at >= from && !/^data:|^blob:/.test(r.url) && !r.url.startsWith(gw.appOrigin));
  assert.deepEqual(during.map((r) => `${r.method} ${r.url}`), [], 'the pages make no requests while connected');
  const open = await anna.frame.evaluate(() => window.__wss.filter((w) => w.readyState === 1).length);
  assert.equal(open, 1, 'one WebSocket per student');
});

test('browser: the students walk the game; the teacher follows them; a mistake is explained and counted', { skip, timeout: 240000 }, async () => {
  // tutorial -> stage 3
  await playTo(anna, 3);
  await teacherSees(teacher, '김하늘', '3번 골목');
  // anna chooses wrongly in corridor 3 (the answer is X, she walks forward): the explanation shows, the teacher sees one attempt
  await anna.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
  await walk(anna, 'O');
  await waitShown(anna, 'explanation-modal');
  assert.match(await anna.frame.locator('#modal-explanation-text').textContent(), /90도/);
  await teacherSees(teacher, '김하늘', '시도: 1회');
  await anna.frame.click('#modal-retry-btn');
  await anna.frame.waitForFunction(() => window._game.currentStage === 1 && !window._game.isTransitioning, null, { timeout: 15000 });
  await waitShown(anna, 'explanation-modal', false);
  assert.equal(await anna.frame.evaluate(() => window._game.isLocked), true, 'playing again after the retry');
  // anna and bom escape; chan stays at stage 3
  await finishGame(anna);
  await playTo(bom, 8);
  await bom.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
  await walk(bom, 'O');
  await waitShown(bom, 'victory-screen');
  await playTo(chan, 3);
  await teacher.frame.waitForFunction(() => document.getElementById('cnt-finished').textContent === '2' && document.getElementById('cnt-playing').textContent === '1', null, { timeout: 20000 });
  await teacherSees(teacher, '김하늘', '탈출 성공');
  await teacherSees(teacher, '박지우', '3번 골목');
  // a window of the teacher's stage rail: the escaped are on the exit node
  assert.equal(await teacher.frame.locator('#avatars-9 .student-tag').count(), 2);
});

test('browser: one student\'s connection is cut; the game goes on locally, comes back by itself and the teacher sees the same progress', { skip, timeout: 120000 }, async () => {
  await chan.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  await teacherSees(teacher, '박지우', '접속 끊김');
  await waitShown(chan, 'conn-banner');
  assert.equal(await chan.frame.evaluate(() => window._game.currentStage), 3, 'the screen keeps the game');
  await teacherSees(teacher, '박지우', '3번 골목'); // still on stage 3 in the list
  await waitShown(chan, 'conn-banner', false, 30000);
  await teacherSees(teacher, '박지우', '진행 중');
  // progress made offline is reported after reconnecting
  await chan.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  await waitShown(chan, 'conn-banner');
  await playTo(chan, 4);
  await waitShown(chan, 'conn-banner', false, 30000);
  await teacherSees(teacher, '박지우', '4번 골목');
  assert.equal(await stageOf(chan), 4);
});

test('browser: the teacher edits the quizzes (confirm inside the page, no browser dialogs) and the edit is kept', { skip, timeout: 120000 }, async () => {
  const dialogs = [];
  teacher.page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await teacher.frame.click('#btn-open-quiz-edit');
  await teacher.frame.fill('#edit-q-0', '횡단보도 신호가 깜빡이면 뛰어서 건넌다.');
  await teacher.frame.click('#btn-broadcast-quiz');
  await teacher.frame.waitForSelector('#confirm-modal.active');
  await teacher.frame.click('#confirm-no');
  assert.equal(await teacher.frame.locator('#quiz-edit-modal.active').count(), 1, 'cancelled: the editor stays open');
  await teacher.frame.click('#btn-broadcast-quiz');
  await teacher.frame.waitForSelector('#confirm-modal.active');
  await teacher.frame.click('#confirm-yes');
  await teacher.frame.waitForFunction(() => !document.getElementById('quiz-edit-modal').classList.contains('active'), null, { timeout: 10000 });
  await teacher.frame.waitForFunction(() => document.querySelector('#quiz-list-view .quiz-question').textContent.includes('깜빡이면 뛰어서'), null, { timeout: 10000 });
  assert.deepEqual(dialogs, [], 'no alert, confirm or prompt reached the browser');
});

test('browser: kill the game server; the screens reconnect by themselves after it is back, and the class, the quiz edit and the progress come back', { skip, timeout: 180000 }, async () => {
  const panel = await launcher('c1');
  const file = gw.keeper.file(GAME, 'c1');
  await waitUntil(() => existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).state.data.quizData[0].question.includes('깜빡이면 뛰어서'), { message: 'the saved copy has the quiz edit', timeout: 15000 });
  await panel.click('#kill', { noWaitAfter: true });
  await panel.waitForSelector('#server-status:has-text("killed")');
  for (const who of [anna, bom, chan]) await who.frame.waitForFunction(() => document.getElementById('server-status-text').textContent.includes('끊겼'), null, { timeout: 20000 });
  await teacher.frame.waitForFunction(() => document.getElementById('server-status-text').textContent.includes('끊김'), null, { timeout: 20000 });
  await sleep(1500);
  await panel.click('#revive', { noWaitAfter: true });
  await panel.waitForSelector('#server-status:has-text("running")');
  await teacher.frame.waitForFunction(() => document.getElementById('server-status-text').textContent === '서버 연결됨', null, { timeout: 30000 });
  for (const who of [anna, bom, chan]) await who.frame.waitForFunction(() => document.getElementById('server-status-text').textContent.includes('연결됨') && !document.getElementById('server-status-text').textContent.includes('끊'), null, { timeout: 30000 });
  await teacherSees(teacher, '김하늘', '탈출 성공');
  await teacherSees(teacher, '이서준', '탈출 성공');
  await teacherSees(teacher, '박지우', '4번 골목');
  await teacher.frame.waitForFunction(() => document.querySelector('#quiz-list-view .quiz-question').textContent.includes('깜빡이면 뛰어서'), null, { timeout: 10000 });
  assert.equal(gw.runners.get(GAME).starts, 2);
  assert.equal(await stageOf(chan), 4, 'chan was in the middle of the game and still is');
  await chan.frame.waitForFunction(() => window._game.isLocked === true);
});

test('browser: ending the session stops the students and shows the results; reopening the room starts a new run and keeps the quizzes', { skip, timeout: 180000 }, async () => {
  await teacher.frame.click('#btn-end-session');
  await teacher.frame.waitForSelector('#confirm-modal.active');
  await teacher.frame.click('#confirm-yes');
  await teacher.frame.waitForSelector('#stats-modal.active');
  assert.equal(await teacher.frame.locator('#stats-ranking .rank-item').count(), 3);
  const ranking = await teacher.frame.locator('#stats-ranking').textContent();
  assert.ok(ranking.includes('김하늘') && ranking.includes('이서준') && ranking.includes('박지우'));
  assert.match(ranking, /탈출/);
  assert.match(ranking, /진행중\(Stage 4\)/);
  for (const who of [anna, bom, chan]) await waitShown(who, 'session-ended-modal');
  // the teacher reloads the page of the results: they are still there
  await teacher.page.reload();
  const t2frame = await (await teacher.page.waitForSelector('iframe')).contentFrame();
  teacher.frame = t2frame;
  await teacher.frame.waitForSelector('#stats-modal.active', { timeout: 20000 });
  await teacher.frame.click('#btn-close-stats');
  // reopen the room
  const panel = await launcher('c1');
  const before = gw.classes.get('c1').run_id;
  await panel.click('[data-class="c1"] .reopen', { noWaitAfter: true });
  await panel.waitForFunction((old) => document.querySelector('[data-class="c1"]').dataset.runId !== old, before);
  for (const who of [anna, bom, chan]) {
    await waitShown(who, 'session-ended-modal', false, 30000);
    await waitShown(who, 'blocker');
    assert.equal(await stageOf(who), 0, 'a new run starts at the tutorial');
    assert.equal(await shown(who, 'victory-screen'), false);
  }
  await teacher.frame.waitForFunction(() => document.querySelectorAll('#student-list .student-item').length === 3 && document.getElementById('cnt-finished').textContent === '0', null, { timeout: 30000 });
  await teacherSees(teacher, '김하늘', '튜토리얼');
  await teacher.frame.waitForFunction(() => document.querySelector('#quiz-list-view .quiz-question').textContent.includes('깜빡이면 뛰어서'), null, { timeout: 10000 });
  assert.equal(await teacher.frame.locator('#stats-modal.active').count(), 0, 'the new run is not ended');
  // and the new run can be played
  await anna.frame.click('#start-btn');
  await anna.frame.waitForFunction(() => window._game.isLocked === true);
  await playTo(anna, 2);
  await teacherSees(teacher, '김하늘', '2번 골목');
});

test('browser: the pointer lock is refused (the game does not ask for it): the game still runs without it', { skip, timeout: 180000 }, async () => {
  tempDir = mkdtempSync(join(tmpdir(), 'tg-alley8-nolock-'));
  const games = join(tempDir, 'games');
  mkdirSync(games, { recursive: true });
  cpSync(join(ROOT, 'server-games', GAME), join(games, GAME), { recursive: true, filter: (s) => !/[\\/]kit$/.test(s) });
  const gj = join(games, GAME, 'game.json');
  const manifest = JSON.parse(readFileSync(gj, 'utf8'));
  manifest.ui.pointer_lock = false;
  writeFileSync(gj, JSON.stringify(manifest, null, 2));
  const gw2 = await startTestGateway({ serverGamesDir: games, writeDelayMs: 300, intervalMs: 1000 });
  const errorsBefore = consoleErrors.length;
  try {
    const t = await enterAs('n1', 'teacher', 1, gw2);
    const s = await enterAs('n1', 'student', 1, gw2);
    assert.equal(await s.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');
    await waitShown(s, 'blocker');
    await s.frame.click('#start-btn');
    await s.frame.waitForFunction(() => window._game.isLocked === true, null, { timeout: 10000 });
    assert.equal(await s.frame.evaluate(() => !!document.pointerLockElement), false, 'no pointer lock was given');
    await s.frame.waitForFunction(() => getComputedStyle(document.getElementById('blocker')).opacity === '0', null, { timeout: 10000 });
    await playTo(s, 3);
    await t.frame.waitForFunction(() => [...document.querySelectorAll('#student-list .student-item')].some((el) => el.textContent.includes('3번 골목')), null, { timeout: 20000 });
    // a wrong answer opens the explanation (the lock state is released) and retrying goes on
    await s.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
    await walk(s, 'O');
    await waitShown(s, 'explanation-modal');
    assert.equal(await s.frame.evaluate(() => window._game.isLocked), false, 'standing still while the explanation is open');
    await s.frame.click('#modal-retry-btn');
    await s.frame.waitForFunction(() => window._game.isLocked === true && window._game.currentStage === 1, null, { timeout: 15000 });
    assert.deepEqual(s.errors, []);
    // the browser says why (once per try) and nothing else is wrong; that message belongs to this test only
    const mine = consoleErrors.splice(errorsBefore);
    assert.ok(mine.some((m) => /pointer lock/i.test(m)), 'the browser refused the lock');
    assert.deepEqual(mine.filter((m) => !/pointer lock|Failed to load resource/i.test(m)), []);
  } finally {
    await gw2.close();
  }
});

test('browser: the sandbox console shows no storage, modal or other blocked-feature errors', { skip }, async () => {
  const bad = consoleErrors.filter((m) => /localStorage|sessionStorage|storage|modal|alert|confirm|sandbox|SecurityError|Content Security|Refused to|Blocked/i.test(m));
  assert.deepEqual(bad, [], `console errors: ${consoleErrors.join(' | ')}`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});
