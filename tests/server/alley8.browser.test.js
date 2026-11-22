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

// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;
const GAME = 'tg-alley8';
// The server gives each student its own order of questions ("문제 순서 섞기" is on by default) and never the
// answers: the answer of a stage is found by its question in the teacher's quiz list.
const quizOnTeacher = (t, text) => t.frame.evaluate((q) => {
  const item = [...document.querySelectorAll('#quiz-list-view .quiz-item')].find((el) => el.querySelector('.quiz-question').textContent === q);
  return item ? { answer: item.querySelector('.quiz-answer').textContent.replace('정답:', '').trim(), explanation: item.querySelector('.quiz-explanation').textContent } : null;
}, text);
const answerAt = async (who, stage, t = teacher) => {
  if (stage === 0) return 'O';
  const text = await who.frame.evaluate((st) => window._game.quizFor(st).question, stage);
  return (await quizOnTeacher(t, text)).answer;
};
const wrongWay = (answer) => (answer === 'O' ? 'X' : 'O');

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
async function playTo(who, stage, t = teacher) {
  for (;;) {
    const at = await stageOf(who);
    if (at >= stage) return;
    await who.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000, polling: 100 });
    await walk(who, await answerAt(who, at, t));
    await who.frame.waitForFunction((from) => window._game.currentStage > from, at, { timeout: 15000, polling: 100 });
  }
}
async function finishGame(who) {
  await playTo(who, 8);
  await who.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000, polling: 100 });
  await walk(who, await answerAt(who, 8));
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
  // the game starts at the tutorial; the teacher sees it named as on the students' screen
  await teacherSees(teacher, '김하늘', '연습 골목');
  assert.equal(await teacher.frame.locator('#stage-rail .stage-circle').first().textContent(), '연습');
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});

test('browser: the sound button mutes the ambient noise too; changing the stage does not pile up GPU textures', { skip, timeout: 60000 }, async () => {
  // anna pressed start, so the sound is running
  const gain = () => anna.frame.evaluate(() => window._game.sound.ambientNode.gain.value);
  assert.ok(Math.abs((await gain()) - 0.04) < 1e-6, 'the ambient noise plays');
  await anna.frame.evaluate(() => document.getElementById('btn-sound').click());
  assert.equal(await gain(), 0, 'muted: the endless ambient node is silent as well');
  await anna.frame.evaluate(() => document.getElementById('btn-sound').click());
  assert.ok(Math.abs((await gain()) - 0.04) < 1e-6, 'unmuted again');
  // every stage change draws a new quiz board and sign; the old ones must leave the GPU
  const counts = await bom.frame.evaluate(async () => {
    const g = window._game;
    // draw right away (the textures reach the GPU when drawn), so that a leak shows as +2 per change
    const draw = () => g.renderer.render(g.scene, g.camera);
    draw();
    const before = g.renderer.info.memory.textures;
    for (const stage of [1, 2, 3, 4, 5, 0]) { g.loadStage(stage); draw(); }
    return { before, after: g.renderer.info.memory.textures };
  });
  assert.equal(counts.after, counts.before, `textures after six stage changes: ${counts.after}, before: ${counts.before}`);
  assert.equal(await stageOf(bom), 0, 'bom is back at the tutorial');
  // the quiz board fits the question: smaller letters for a long one (up to the 120 a teacher may write)
  const layout = (text) => bom.frame.evaluate((t) => { const l = window._game.boardLayout(t); return { size: l.size, lines: l.lines.length, height: l.lines.length * l.lineHeight, cut: l.cut, text: l.lines.join('') }; }, text);
  const short = await layout('식물은 햇빛을 받아 잎에서 스스로 영양분을 만든다.');
  assert.deepEqual([short.size, short.lines, short.cut], [38, 1, false], 'a short question stays large');
  const long = await layout('가나다라마바사아자차'.repeat(12));
  assert.equal(long.cut, false, '120 characters fit whole');
  assert.ok(long.size < 38 && long.height <= 204, `120 characters: ${long.size}px, ${long.lines} lines, ${long.height}px high`);
  assert.equal(long.text, '가나다라마바사아자차'.repeat(12));
  const old = await layout('가'.repeat(300)); // only an old saved quiz can be this long
  assert.ok(old.cut && old.height <= 204, 'too long even when small: what fits, ending with …');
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
  // anna chooses wrongly in corridor 3: the explanation of that question shows, the teacher sees one wrong answer
  await anna.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
  const third = await anna.frame.evaluate(() => window._game.quizFor(3));
  assert.equal('answer' in third, false, 'the screen does not know the answer');
  assert.equal(await anna.frame.locator('#qb-text').textContent(), third.question, 'the question band shows the question of this alley');
  const key = await quizOnTeacher(teacher, third.question);
  await walk(anna, wrongWay(key.answer));
  await waitShown(anna, 'explanation-modal');
  assert.equal(await anna.frame.locator('#modal-explanation-text').textContent(), key.explanation, 'the server sends the explanation with its verdict');
  await anna.frame.waitForFunction(() => document.activeElement && document.activeElement.id === 'modal-retry-btn', null, { timeout: 5000 });
  await teacherSees(teacher, '김하늘', '틀린 횟수: 1회');
  await anna.frame.click('#modal-retry-btn');
  await anna.frame.waitForFunction(() => window._game.currentStage === 1 && !window._game.isTransitioning, null, { timeout: 15000 });
  await waitShown(anna, 'explanation-modal', false);
  assert.equal(await anna.frame.evaluate(() => window._game.isLocked), true, 'playing again after the retry');
  // anna and bom escape; chan stays at stage 3
  await finishGame(anna);
  await playTo(bom, 8);
  await bom.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
  await walk(bom, await answerAt(bom, 8));
  await waitShown(bom, 'victory-screen');
  await playTo(chan, 3);
  await teacher.frame.waitForFunction(() => document.getElementById('cnt-finished').textContent === '2' && document.getElementById('cnt-playing').textContent === '1', null, { timeout: 20000 });
  await teacherSees(teacher, '김하늘', '탈출 성공');
  await teacherSees(teacher, '박지우', '3번 골목');
  // a window of the teacher's stage rail: the escaped are on the exit node
  assert.equal(await teacher.frame.locator('#avatars-9 .student-tag').count(), 2);
});

test('browser: playing again after escaping ("처음부터 다시 플레이") keeps the escape and the attempts on the teacher\'s screen', { skip, timeout: 60000 }, async () => {
  await teacherSees(teacher, '김하늘', '틀린 횟수: 1회');
  assert.match(await anna.frame.locator('#victory-screen').textContent(), /기록은 그대로/);
  await anna.frame.click('#victory-restart-btn');
  await anna.frame.waitForFunction(() => window._game.currentStage === 1 && !window._game.isTransitioning, null, { timeout: 15000 });
  await teacherSees(teacher, '김하늘', '탈출 성공 · 다시 하는 중(1번 골목)');
  await teacherSees(teacher, '김하늘', '틀린 횟수: 1회');
  assert.equal(await teacher.frame.locator('#cnt-finished').textContent(), '2', 'still two escaped');
  assert.equal(await teacher.frame.locator('#avatars-9 .student-tag').count(), 2, 'still on the exit node');
});

test('browser: one student\'s connection is cut; the game goes on locally, comes back by itself and the teacher sees the same progress', { skip, timeout: 120000 }, async () => {
  await chan.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  await teacherSees(teacher, '박지우', '접속 끊김');
  await waitShown(chan, 'conn-banner');
  assert.equal(await chan.frame.evaluate(() => window._game.currentStage), 3, 'the screen keeps the game');
  await teacherSees(teacher, '박지우', '3번 골목'); // still on stage 3 in the list
  await waitShown(chan, 'conn-banner', false, 30000);
  await teacher.frame.waitForFunction(() => [...document.querySelectorAll('#student-list .student-item')].some((el) => el.textContent.includes('박지우') && el.textContent.includes('진행 중') && !el.textContent.includes('접속 끊김')), null, { timeout: 20000, polling: 100 });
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
  // a blank question is stopped in the editor, with its number, before anything is asked or sent
  const second = await teacher.frame.inputValue('#edit-q-1');
  await teacher.frame.fill('#edit-q-1', '  ');
  await teacher.frame.click('#btn-broadcast-quiz');
  assert.match(await teacher.frame.locator('#quiz-edit-error').textContent(), /2번 문제의 질문이 비어/);
  assert.equal(await teacher.frame.locator('#confirm-modal.active').count(), 0, 'no confirm for a list that would be refused');
  await teacher.frame.fill('#edit-q-1', second);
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
  assert.match(ranking, /진행 중\(4번 골목\)/);
  assert.doesNotMatch(ranking, /Stage/);
  assert.deepEqual(await teacher.frame.locator('#stats-ranking .rank-medal').allTextContents(), ['1', '2', '–'], 'places only for the two who escaped');
  assert.equal(await teacher.frame.locator('#stats-ranking .rank-item.top').count(), 2, 'the two who escaped are highlighted');
  assert.equal(await teacher.frame.locator('#stats-summary').textContent().then((t) => t.replace(/\s+/g, '')), '2/3탈출한학생/전체학생');
  assert.equal(await teacher.frame.locator('#ended-banner').isVisible(), true, 'the teacher sees that the run is ended');
  assert.equal(await teacher.frame.locator('#btn-end-session').isDisabled(), true);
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
  await teacherSees(teacher, '김하늘', '연습 골목');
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
    // the teacher turns the shuffling off: the next start from stage 1 takes the questions in the list's order
    await t.frame.waitForFunction(() => document.getElementById('set-shuffle') && document.getElementById('set-shuffle').checked === true, null, { timeout: 20000 });
    await t.frame.uncheck('#set-shuffle');
    await t.frame.waitForFunction(() => document.getElementById('notice').textContent.includes('수업 설정을 저장'), null, { timeout: 10000 });
    await s.frame.click('#start-btn');
    await s.frame.waitForFunction(() => window._game.isLocked === true, null, { timeout: 10000 });
    assert.equal(await s.frame.evaluate(() => !!document.pointerLockElement), false, 'no pointer lock was given');
    await s.frame.waitForFunction(() => getComputedStyle(document.getElementById('blocker')).opacity === '0', null, { timeout: 10000 });
    await playTo(s, 3, t);
    await t.frame.waitForFunction(() => [...document.querySelectorAll('#student-list .student-item')].some((el) => el.textContent.includes('3번 골목')), null, { timeout: 20000 });
    // a wrong answer opens the explanation (the lock state is released) and retrying goes on
    await s.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
    await walk(s, wrongWay(await answerAt(s, 3, t)));
    await waitShown(s, 'explanation-modal');
    assert.equal(await s.frame.locator('#modal-retry-btn').textContent(), '1번 골목부터 다시 하기');
    assert.equal(await s.frame.evaluate(() => window._game.isLocked), false, 'standing still while the explanation is open');
    await s.frame.click('#modal-retry-btn');
    await s.frame.waitForFunction(() => window._game.isLocked === true && window._game.currentStage === 1 && !window._game.isTransitioning, null, { timeout: 15000 });
    // back at stage 1 with a new order, not shuffled now: stage 1 is question 1 of the list (answer X)
    assert.equal(await s.frame.evaluate(() => window._game.quizFor(1).question), '횡단보도의 초록불이 깜빡일 때는 지금 바로 뛰어 건너야 한다.');
    assert.equal(await answerAt(s, 1, t), 'X');
    // stage 1 (answer X) by really walking back with the S key, through the movement limits (no teleport
    // over them): the U-turn passage must be reachable on foot. Start near it, the software renderer is slow.
    await s.frame.evaluate(() => { window._game.playerPos.z = -16; });
    await s.page.keyboard.down('KeyS');
    try {
      await s.frame.waitForFunction(() => window._game.currentStage === 2, null, { timeout: 30000, polling: 100 });
    } finally { await s.page.keyboard.up('KeyS'); }
    // a key held while the window loses focus is let go (no keyup would come)
    await s.page.keyboard.down('KeyW');
    await s.frame.waitForFunction(() => window._game.keys.forward === true, null, { timeout: 5000 });
    await s.frame.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await s.frame.evaluate(() => window._game.keys.forward), false, 'released on blur');
    await s.page.keyboard.up('KeyW');
    // keyboard only: ← turns, R faces the quiz board
    const yaw0 = await s.frame.evaluate(() => window._game.yaw);
    await s.page.keyboard.down('ArrowLeft');
    await s.frame.waitForFunction((y) => window._game.yaw > y + 0.2, yaw0, { timeout: 15000, polling: 100 });
    await s.page.keyboard.up('ArrowLeft');
    assert.equal(await s.frame.evaluate(() => window._game.keys.left), false, '← turns, it does not step sideways');
    await s.page.keyboard.press('KeyR');
    const facing = await s.frame.evaluate(() => { const g = window._game; return { yaw: g.yaw, want: Math.atan2(2.15 + g.playerPos.x, g.playerPos.z) }; });
    assert.ok(Math.abs(facing.yaw - facing.want) < 1e-6, 'R turns to the board');
    // the teacher sets "틀리면 그 골목만 다시": a wrong answer at stage 2 goes back to stage 2
    await t.frame.check('input[name="set-onwrong"][value="retry"]');
    await s.frame.waitForFunction(() => document.getElementById('rule-wrong').textContent.includes('그 골목'), null, { timeout: 10000 });
    await s.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
    await walk(s, wrongWay(await answerAt(s, 2, t)));
    await waitShown(s, 'explanation-modal');
    assert.equal(await s.frame.locator('#modal-retry-btn').textContent(), '2번 골목 다시 하기');
    await s.frame.click('#modal-retry-btn');
    await s.frame.waitForFunction(() => window._game.currentStage === 2 && !window._game.isTransitioning, null, { timeout: 15000 });
    await t.frame.waitForFunction(() => [...document.querySelectorAll('#student-list .student-item')].some((el) => el.textContent.includes('2번 골목') && el.textContent.includes('틀린 횟수: 2회')), null, { timeout: 20000 });
    assert.equal(await s.frame.evaluate(() => document.getElementById('blocker').inert), true, 'the hidden start screen is out of the Tab order');
    // the game server goes down with the explanation open: "다시 하기" and the next passage wait, and are done
    // when it is back (the retry first, then the choice)
    await s.frame.waitForFunction(() => !window._game.isTransitioning, null, { timeout: 15000 });
    await walk(s, wrongWay(await answerAt(s, 2, t)));
    await waitShown(s, 'explanation-modal');
    const right = await answerAt(s, 2, t);
    await sleep(1500); // the gateway keeps the state
    const panel2 = await launcher('n1', gw2);
    await panel2.click('#kill', { noWaitAfter: true });
    await panel2.waitForSelector('#server-status:has-text("killed")');
    await s.frame.waitForFunction(() => document.getElementById('server-status-text').textContent.includes('끊겼'), null, { timeout: 20000 });
    await s.frame.click('#modal-retry-btn');
    await s.frame.waitForFunction(() => window._game.currentStage === 2 && !window._game.isTransitioning, null, { timeout: 15000 });
    await walk(s, right);
    await s.frame.waitForFunction(() => document.getElementById('judge-wait').style.display === 'block', null, { timeout: 5000 });
    await panel2.click('#revive', { noWaitAfter: true });
    await panel2.waitForSelector('#server-status:has-text("running")');
    await s.frame.waitForFunction(() => window._game.currentStage === 3, null, { timeout: 30000, polling: 100 });
    assert.equal(await s.frame.evaluate(() => document.getElementById('judge-wait').style.display), 'none');
    assert.deepEqual(s.errors, []);
    // the browser says why (once per try) and nothing else is wrong; that message belongs to this test only
    const mine = consoleErrors.splice(errorsBefore);
    assert.ok(mine.some((m) => /pointer lock/i.test(m)), 'the browser refused the lock');
    // the game server was killed on purpose above: its WebSocket errors belong here too
    assert.deepEqual(mine.filter((m) => !/pointer lock|Failed to load resource|WebSocket connection to/i.test(m)), []);
  } finally {
    await gw2.close();
  }
});

test('browser: a phone held sideways: the start, retry and replay buttons can be reached; look around with a second finger while walking', { skip, timeout: 180000 }, async () => {
  const phone = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  try {
    const panel = await phone.newPage();
    await panel.goto(`${gw.appOrigin}/?game=${GAME}&class=p1&students=1`);
    const popup = phone.waitForEvent('page');
    await panel.click('[data-class="p1"] button[data-student="1"]');
    const page = await popup;
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const frame = await (await page.waitForSelector('iframe')).contentFrame();
    const who = { page, frame };
    await waitShown(who, 'blocker', true, 30000);
    // An overlay's button can be reached when its box is not cut off at the top and the button is in the
    // window, or comes into it when the overlay is scrolled to the end (a phone cannot scroll body: hidden).
    const reachable = (overlay, button) => frame.evaluate(([o, b]) => {
      const box = document.getElementById(o);
      box.scrollTop = box.scrollHeight;
      const r = document.getElementById(b).getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      const first = box.firstElementChild.getBoundingClientRect().top + box.scrollTop;
      return { inWindow: r.top >= 0 && r.bottom <= window.innerHeight, hit: !!hit && hit.closest(`#${b}`) !== null, topCut: first < 0 };
    }, [overlay, button]);
    assert.deepEqual(await reachable('blocker', 'start-btn'), { inWindow: true, hit: true, topCut: false });
    await frame.click('#start-btn');
    await frame.waitForFunction(() => window._game.isLocked === true, null, { timeout: 10000 });
    // a wrong answer in the tutorial (walking back): the explanation's retry button
    await frame.evaluate(() => { window._game.playerPos.z = -18.5; });
    await waitShown(who, 'explanation-modal');
    assert.deepEqual(await reachable('explanation-modal', 'modal-retry-btn'), { inWindow: true, hit: true, topCut: false });
    await frame.click('#modal-retry-btn');
    await frame.waitForFunction(() => window._game.isLocked === true && !window._game.isTransitioning, null, { timeout: 15000 });
    // two fingers: the left one holds the D-pad, the right one drags the view
    const cdp = await phone.newCDPSession(page);
    const pad = await frame.locator('#btn-touch-left').boundingBox();
    const hold = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2, id: 1 };
    const look = { x: 420, y: 160, id: 2 };
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    // touchmoves are merged and handed over with the next frame (slow in the software renderer): wait for it
    const yaw = async () => { await sleep(500); return frame.evaluate(() => window._game.yaw); };
    let y0 = await yaw();
    await touch('touchStart', [look]);
    for (let i = 1; i <= 5; i += 1) await touch('touchMove', [{ ...look, x: look.x + i * 30 }]);
    await touch('touchEnd', []);
    const single = (await yaw()) - y0;
    y0 = await yaw();
    await touch('touchStart', [hold]);
    assert.equal(await frame.evaluate(() => window._game.keys.left), true, 'the D-pad is held');
    await touch('touchStart', [hold, look]);
    for (let i = 1; i <= 5; i += 1) await touch('touchMove', [hold, { ...look, x: look.x + i * 30 }]);
    const twoFingers = (await yaw()) - y0;
    assert.ok(Math.abs(single) > 0.3, `one finger turns the view (${single})`);
    assert.ok(Math.abs(twoFingers - single) < 0.01, `with the D-pad held, the second finger turns it the same (${twoFingers} vs ${single})`);
    await touch('touchEnd', []);
    // the D-pad finger lifts while the view finger stays: the view finger goes on turning. CDP cannot lift
    // one finger of two, so these touches are made in the page (the game only reads identifiers and x/y).
    const lifted = await frame.evaluate(() => {
      const g = window._game;
      const canvas = document.querySelector('#canvas-container canvas');
      const btn = document.getElementById('btn-touch-left');
      const at = (id, el, x) => new Touch({ identifier: id, target: el, clientX: x, clientY: 120 });
      const fire = (el, type, changed, all) => el.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: changed, touches: all }));
      const pad = at(11, btn, 30);
      const view = at(12, canvas, 300);
      fire(btn, 'touchstart', [pad], [pad]);
      fire(canvas, 'touchstart', [view], [pad, view]);
      fire(btn, 'touchend', [pad], [view]);
      const y0 = g.yaw;
      const moved = at(12, canvas, 360);
      fire(canvas, 'touchmove', [moved], [moved]);
      const turned = g.yaw - y0;
      fire(canvas, 'touchend', [moved], []);
      return { turned, left: g.keys.left };
    });
    assert.equal(lifted.left, false, 'the D-pad is let go');
    assert.ok(Math.abs(lifted.turned) > 0.1, `still turning after the other finger lifted (${lifted.turned})`);
    // a held touch button is let go when the window loses focus
    await touch('touchStart', [hold]);
    await frame.evaluate(() => window.dispatchEvent(new Event('blur')));
    assert.equal(await frame.evaluate(() => window._game.keys.left), false, 'released on blur');
    assert.equal(await frame.locator('#touch-controls .pressed').count(), 0);
    await touch('touchEnd', []);
    // the victory screen's replay button
    await frame.evaluate(() => window._game.triggerVictory());
    await waitShown(who, 'victory-screen');
    assert.deepEqual(await reachable('victory-screen', 'victory-restart-btn'), { inWindow: true, hit: true, topCut: false });
    assert.deepEqual(errors, []);
  } finally {
    await phone.close();
  }
});

test('browser: the sandbox console shows no storage, modal or other blocked-feature errors', { skip }, async () => {
  const bad = consoleErrors.filter((m) => /localStorage|sessionStorage|storage|modal|alert|confirm|sandbox|SecurityError|Content Security|Refused to|Blocked/i.test(m));
  assert.deepEqual(bad, [], `console errors: ${consoleErrors.join(' | ')}`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});
