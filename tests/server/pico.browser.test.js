// tg-pico (the shared-engine game) in headless Chrome through the local test gateway. A teacher and three
// students enter (no name, no join code) and pick groups; two students of one group see each other move
// (real key presses); the teacher's buttons (start, door, block reset, hint, end, stage set) work and start
// is not offered twice; a stage is cleared only when both students are in the exit and only the server
// decides it (a clear sent from a student's devtools does nothing); one student's connection is cut and the
// character stays and comes back; the results CSV is really downloaded; the studio keeps maps on the server;
// the game server is killed and revived; reopening the room starts a new run; phones get an undistorted board
// with touch buttons outside it; a gateway that does not allow downloads leaves the screen working.
// Needs Playwright (NODE_PATH) and Chrome (TEST_BROWSER_EXECUTABLE). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ROOT, sleep, startTestGateway, waitUntil } from './helpers.js';

// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;
const GAME = 'tg-pico';

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}

let browser;
let pw;
let gw;
let context;
let tempDir;
const phoneContexts = [];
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
  pw = await loadPlaywright();
  browser = await pw.chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true }
    : { channel: 'chrome', headless: true });
  context = await browser.newContext({ viewport: { width: 1500, height: 800 }, acceptDownloads: true });
  await context.addInitScript(TRACK_WS);
  context.on('request', (r) => requests.push({ at: Date.now(), url: r.url(), method: r.method() }));
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  for (const c of phoneContexts) await c.close().catch(() => {});
  await browser?.close();
  await gw?.close();
  if (tempDir) rmSync(tempDir, { recursive: true, force: true });
});

async function launcher(klass, gateway = gw, ctx = context) {
  ctx.__launchers ||= new Map();
  const key = `${gateway.appOrigin}/${klass}`;
  let page = ctx.__launchers.get(key);
  if (!page) { page = await ctx.newPage(); ctx.__launchers.set(key, page); }
  await page.goto(`${gateway.appOrigin}/?game=${GAME}&class=${klass}&students=3`);
  return page;
}

async function enterAs(klass, role, student = 1, gateway = gw, ctx = context) {
  const panel = await launcher(klass, gateway, ctx);
  const popup = ctx.waitForEvent('page');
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

async function phone(name) {
  const devices = pw.devices || pw.default?.devices;
  const { defaultBrowserType, ...options } = devices[name];
  const ctx = await browser.newContext({ ...options, acceptDownloads: true });
  await ctx.addInitScript(TRACK_WS);
  phoneContexts.push(ctx);
  return ctx;
}

const T = 30000;
const screenOf = (who) => who.frame.evaluate(() => document.querySelector('.screen.active')?.id);
const waitScreen = (who, id, timeout = T) => who.frame.waitForFunction((i) => document.querySelector('.screen.active')?.id === i, id, { timeout, polling: 100 });
const waitText = (who, selector, text, timeout = T) => who.frame.waitForFunction(([s, t]) => (document.querySelector(s)?.textContent || '').includes(t), [selector, text], { timeout, polling: 100 });
const cardOf = (group) => `.group-card[data-group="${group}"]`;
const banner = (who) => who.frame.evaluate(() => (document.getElementById('gameStateBanner').classList.contains('visible') ? document.getElementById('gameStateTitle').textContent : ''));
const waitBanner = (who, title, timeout = T) => who.frame.waitForFunction((t) => document.getElementById('gameStateBanner').classList.contains('visible') && document.getElementById('gameStateTitle').textContent.startsWith(t), title, { timeout, polling: 100 });
const waitNoBanner = (who, timeout = T) => who.frame.waitForFunction(() => !document.getElementById('gameStateBanner').classList.contains('visible'), null, { timeout, polling: 100 });
const dialogOpen = (who, id = 'dlg') => who.frame.waitForFunction((i) => !document.getElementById(i).hidden, id, { timeout: T, polling: 100 });
const dialogClosed = (who, id = 'dlg') => who.frame.waitForFunction((i) => document.getElementById(i).hidden, id, { timeout: T, polling: 100 });
const toastShown = (who) => who.frame.evaluate(() => document.getElementById('teacherToast').classList.contains('show'));
const pickGroup = async (who, group) => {
  await who.frame.selectOption('#selectGroup', String(group));
  await who.frame.click('#btnEnterRoom');
  await waitScreen(who, 'screenWaiting');
};

// ---- reading the student screen through window.picoState()
// `pick` is a function of the state; it runs inside the page.
const stateOf = (who, pick) => who.frame.evaluate(`(${pick})(window.picoState())`);
// (the sandbox page does not allow eval, so this polls from here instead of using waitForFunction)
const waitState = (who, pick, timeout = T) => waitUntil(() => stateOf(who, pick), { timeout, every: 100, message: `page state ${String(pick).slice(0, 90)}` });
const slotOf = (who) => stateOf(who, (s) => s.mySlot);
const xOf = (who, slot) => who.frame.evaluate((sl) => { const s = window.picoState(); const p = s.world && s.world.players.find((q) => q.slot === sl); return p ? p.x : null; }, slot);
const doorProgress = (who) => stateOf(who, (s) => s.world.doors[0].progress);
const movedBlocks = (who) => stateOf(who, (s) => s.world.blocks.filter((b) => !b.locked && Math.abs(b.x - b.home.x) + Math.abs(b.y - b.home.y) > 4).length);
const secondsOf = (text) => { const m = /(\d+):(\d+)/.exec(text); return Number(m[1]) * 60 + Number(m[2]); };

/** Focus the page and hold a key (a real key press) for `ms`. */
async function hold(who, key, ms) {
  await who.page.bringToFront();
  await who.page.keyboard.down(key);
  await sleep(ms);
  await who.page.keyboard.up(key);
}
const closeHelp = async (who) => {
  await who.frame.waitForFunction(() => document.getElementById('helpOverlay').classList.contains('visible'), null, { timeout: T });
  await who.frame.click('#btnHelpClose');
  await who.frame.waitForFunction(() => !document.getElementById('helpOverlay').classList.contains('visible'), null, { timeout: T });
};
const running = (who) => waitState(who, (s) => s.running === true && s.mySlot !== null && s.world && s.snapCount > 0);
const startCard = (g) => `${cardOf(g)} [data-act="start"]`;

/** A tiny walk-style stage: start at x=2, a wall at x=7, the exit at x=6, no sockets (walking right clears it). */
const walkMap = (title = '걸어서 탈출') => {
  const grid = Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, (_, c) => (r === 17 || (r === 16 && c === 7) ? 1 : 0)));
  return { title, subject: 'CUSTOM', time_limit: 60, grid, entities: { playersSpawn: { x: 2, y: 16 }, exitDoor: { x: 6, y: 16 }, switches: [], doors: [], sockets: [], blocks: [] } };
};

let teacher; let anna; let bom; let chan;
let annaSlot; let bomSlot;
let walkId;
const dialogs = [];

test('browser: entering is automatic (no name, no join code, no QR); the group is picked from a list; the teacher sees who is where', { skip, timeout: 180000 }, async () => {
  teacher = await enterAs('c1', 'teacher');
  anna = await enterAs('c1', 'student', 1);
  bom = await enterAs('c1', 'student', 2);
  chan = await enterAs('c1', 'student', 3);
  for (const who of [teacher, anna, bom, chan]) {
    who.page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
    assert.equal(await who.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms allow-downloads');
    assert.equal(await who.page.locator('iframe').getAttribute('allow'), null, 'no fullscreen is asked for');
    assert.equal(await who.frame.locator('input, textarea:visible').count(), 0, 'no name or join code fields');
  }
  for (const who of [anna, bom, chan]) {
    await waitScreen(who, 'screenLobby');
    await who.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
    assert.equal(await who.frame.locator('#qr, [id*="Qr"], [id*="Code"]').count(), 0);
  }
  const names = await Promise.all([anna, bom, chan].map((who) => who.frame.locator('#myNameText').textContent()));
  assert.deepEqual(names, ['김하늘', '이서준', '박지우'], 'names come from the identity, not from a form');
  await teacher.frame.waitForFunction(() => document.querySelectorAll('.group-card').length === 6, null, { timeout: T });
  assert.equal(await teacher.frame.locator('[id^="picoJoin"]').count(), 0, 'no join code or QR on the teacher screen');
  await pickGroup(anna, 1);
  await pickGroup(bom, 1);
  await pickGroup(chan, 2);
  await waitText(teacher, cardOf(1), '김하늘');
  await waitText(teacher, cardOf(1), '이서준');
  await waitText(teacher, cardOf(1), '(2명)');
  await waitText(teacher, cardOf(2), '박지우');
  await waitText(anna, '#waitingMemberList', '이서준');
  assert.equal(await anna.frame.locator('#waitGroupNameText').textContent(), '1모둠 대기실');
  // an empty group cannot be sent hints, and the "start" label is the plain one
  assert.equal(await teacher.frame.locator(`${cardOf(3)} [data-act="hint"]`).isDisabled(), true, 'nobody in group 3: no hint');
  assert.equal((await teacher.frame.locator(startCard(1)).textContent()).trim(), '▶ 시작');
  assert.equal(await teacher.frame.locator(startCard(1)).isDisabled(), false);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});

test('browser: no status polling while the socket is connected (zero HTTP requests from the game pages in steady state); one socket each', { skip, timeout: 60000 }, async () => {
  const from = Date.now();
  await sleep(8000);
  const during = requests.filter((r) => r.at >= from && !/^data:|^blob:/.test(r.url) && !r.url.startsWith(gw.appOrigin));
  assert.deepEqual(during.map((r) => `${r.method} ${r.url}`), [], 'the pages make no requests while connected');
  for (const who of [teacher, anna, bom, chan]) {
    assert.equal(await who.frame.evaluate(() => window.__wss.filter((w) => w.readyState === 1).length), 1, 'one WebSocket per screen');
  }
});

test('browser: the teacher starts group 1; the controls card shows first; the two students see each other move (real key presses)', { skip, timeout: 120000 }, async () => {
  await teacher.frame.click(startCard(1));
  for (const who of [anna, bom]) {
    await waitScreen(who, 'screenGame');
    await running(who);
    await who.frame.waitForFunction(() => document.getElementById('helpOverlay').classList.contains('visible'), null, { timeout: T });
    assert.match(await who.frame.locator('#helpOverlay').textContent(), /알겠어요/, 'the controls card is shown on the first start');
    await closeHelp(who);
  }
  await waitText(teacher, cardOf(1), '진행 중');
  assert.equal(await teacher.frame.locator(startCard(1)).isDisabled(), true, 'a running group cannot be started again');
  assert.match(await anna.frame.locator('#hudGroupName').textContent(), /1모둠/);
  assert.equal(await banner(anna), '');
  annaSlot = await slotOf(anna);
  bomSlot = await slotOf(bom);
  assert.notEqual(annaSlot, null);
  assert.notEqual(bomSlot, null);
  assert.notEqual(annaSlot, bomSlot, 'one character each');
  for (const who of [anna, bom]) {
    const roster = await stateOf(who, (s) => Object.values(s.roster).map((r) => r.name).sort());
    assert.deepEqual(roster, ['김하늘', '이서준'], 'both characters are on the board');
    await waitState(who, (s) => s.world.players.length === 2);
  }
  // the canvas is drawn (terrain, blocks and characters are not the plain background)
  const colors = await anna.frame.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const set = new Set();
    for (let i = 0; i < px.length; i += 4 * 211) set.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    return set.size;
  });
  assert.ok(colors > 4, `the game canvas is drawn (${colors} colours)`);
  // Anna holds ArrowRight: on Bom's screen Anna's character goes right, Bom's own character stays
  const aBefore = await xOf(bom, annaSlot);
  const bBefore = await xOf(bom, bomSlot);
  const aOwnBefore = await xOf(anna, annaSlot);
  await anna.page.bringToFront();
  await anna.page.keyboard.down('ArrowRight');
  await waitUntil(async () => (await xOf(bom, annaSlot)) > aBefore + 40, { timeout: 8000, message: 'Anna moves on Bom\'s screen' });
  assert.equal(await stateOf(anna, (s) => s.input.right), true, 'the page reports the held key');
  // she keeps walking, pushing the stone and the blocks ahead of her, until she is past the switch (the heavy block stops the row beyond that)
  await waitUntil(async () => (await xOf(anna, annaSlot)) > 340, { timeout: 10000, message: 'Anna walks on' });
  await anna.page.keyboard.up('ArrowRight');
  await waitUntil(async () => (await stateOf(anna, (s) => s.input.right)) === false, { timeout: 3000, message: 'key up' });
  assert.ok((await xOf(anna, annaSlot)) > aOwnBefore + 100, 'Anna moves on her own screen');
  assert.ok(Math.abs((await xOf(bom, bomSlot)) - bBefore) < 1, 'Bom\'s own character did not move');
  await sleep(300);
  const aAfter = await xOf(bom, annaSlot);
  assert.ok(aAfter > aBefore + 100, `Anna's character is further right on Bom's screen (${aBefore} -> ${aAfter})`);
  assert.ok(Math.abs((await xOf(anna, annaSlot)) - aAfter) < 6, 'both screens agree where Anna stands');
  assert.ok((await movedBlocks(bom)) > 0, 'a block was pushed (seen on Bom\'s screen too)');
  assert.equal(await teacher.frame.evaluate(() => document.querySelectorAll('.group-card[data-group="1"] .history-item').length), 0);
});

test('browser: Escape and Tab in the teacher\'s confirm window; "블록 제자리" sends a moved block home; "문 열기" keeps the door open', { skip, timeout: 120000 }, async () => {
  assert.ok((await movedBlocks(bom)) > 0, 'a block is away from its place');
  // the reset confirmation: Tab stays inside, Escape cancels and nothing is sent
  await teacher.frame.click(`${cardOf(1)} [data-act="reset"]`);
  await dialogOpen(teacher);
  for (let i = 0; i < 5; i += 1) {
    await teacher.page.keyboard.press('Tab');
    assert.equal(await teacher.frame.evaluate(() => document.getElementById('dlg').contains(document.activeElement)), true, 'focus stays inside the window');
  }
  await teacher.page.keyboard.press('Escape');
  await dialogClosed(teacher);
  assert.equal(await teacher.frame.evaluate(() => document.activeElement && document.activeElement.dataset.act), 'reset', 'focus goes back to the button that opened it');
  await sleep(600);
  assert.ok((await movedBlocks(bom)) > 0, 'Escape sent nothing: the block is still away');
  assert.equal(await toastShown(bom), false);
  // confirm: the block goes back (both screens)
  await teacher.frame.click(`${cardOf(1)} [data-act="reset"]`);
  await dialogOpen(teacher);
  await teacher.frame.click('#dlgYes');
  await dialogClosed(teacher);
  for (const who of [anna, bom]) await waitState(who, (s) => s.world.blocks.filter((b) => !b.locked && Math.abs(b.x - b.home.x) + Math.abs(b.y - b.home.y) > 4).length === 0);
  await waitText(bom, '#teacherToast', '블록을 제자리로');
  assert.equal(await toastShown(chan), false, 'group 2 got nothing');
  // the door: closed (nobody on the switch), then "문 열기" opens it and it stays open
  await waitState(bom, (s) => s.world.doors[0].progress < 0.2);
  await teacher.frame.click(`${cardOf(1)} [data-act="door"]`);
  await dialogOpen(teacher);
  await teacher.frame.click('#dlgNo');
  await dialogClosed(teacher);
  await sleep(600);
  assert.ok((await doorProgress(bom)) < 0.2, 'cancelled: the door stays closed');
  await teacher.frame.click(`${cardOf(1)} [data-act="door"]`);
  await dialogOpen(teacher);
  await teacher.frame.click('#dlgYes');
  await dialogClosed(teacher);
  await waitText(bom, '#teacherToast', '문을 열어');
  for (const who of [anna, bom]) await waitState(who, (s) => s.world.doors[0].progress >= 0.8);
  const low = [];
  const end = Date.now() + 3000;
  while (Date.now() < end) {
    low.push(await doorProgress(anna), await doorProgress(bom));
    await sleep(150);
  }
  assert.ok(Math.min(...low) >= 0.8, `the door stays open while nobody is on the switch (min ${Math.min(...low)})`);
  assert.equal(await toastShown(chan), false, 'the other group got no door command');
  assert.deepEqual(dialogs, [], 'no alert, confirm or prompt reached the browser');
});

test('browser: start is off on a running card; "기다리는 모둠 모두 시작" starts the waiting group and leaves the running one alone', { skip, timeout: 120000 }, async () => {
  assert.equal(await teacher.frame.locator(startCard(1)).isDisabled(), true);
  const attempt = await stateOf(anna, (s) => s.attempt);
  const stage = await stateOf(anna, (s) => s.stageId);
  const elapsed = secondsOf(await anna.frame.locator('#hudTimerMain').textContent());
  const cardElapsed = secondsOf(await teacher.frame.locator('#timer_1').textContent());
  assert.ok(elapsed >= 2, `group 1 has been running for a while (${elapsed}s)`);
  assert.equal(await screenOf(chan), 'screenWaiting', 'group 2 waits');
  await teacher.frame.getByText('▶ 기다리는 모둠 모두 시작').click();
  await waitScreen(chan, 'screenGame');
  await running(chan);
  await closeHelp(chan);
  await waitText(teacher, cardOf(2), '진행 중');
  await sleep(1500);
  assert.equal(await stateOf(anna, (s) => s.attempt), attempt, 'group 1 was not restarted');
  assert.equal(await stateOf(anna, (s) => s.stageId), stage);
  assert.equal(await stateOf(bom, (s) => s.running), true);
  assert.ok(secondsOf(await anna.frame.locator('#hudTimerMain').textContent()) >= elapsed + 1, 'group 1\'s time went on');
  assert.ok(secondsOf(await teacher.frame.locator('#timer_1').textContent()) >= cardElapsed + 1, 'the teacher\'s timer went on');
  assert.equal(await stateOf(chan, (s) => s.attempt), 1);
  assert.equal(await banner(anna), '');
  // the door the teacher forced open is still open (a restart would have closed it)
  assert.ok((await doorProgress(anna)) >= 0.8);
});

test('browser: a hint is a window inside the page (cut to 200 characters); a clear sent from a student\'s devtools changes nothing', { skip, timeout: 120000 }, async () => {
  await bom.frame.waitForFunction(() => !document.getElementById('teacherToast').classList.contains('show'), null, { timeout: 15000, polling: 100 });
  await teacher.frame.click(`${cardOf(1)} [data-act="hint"]`);
  await dialogOpen(teacher);
  assert.equal(await teacher.frame.locator('#dlgInput').isVisible(), true);
  await teacher.frame.evaluate(() => { document.getElementById('dlgInput').value = `가${'나'.repeat(400)}`; });
  await teacher.frame.click('#dlgNo'); // cancel: nothing is sent
  await dialogClosed(teacher);
  assert.equal(await toastShown(bom), false, 'no toast after a cancel');
  await teacher.frame.click(`${cardOf(1)} [data-act="hint"]`);
  await dialogOpen(teacher);
  assert.equal(await teacher.frame.evaluate(() => document.getElementById('dlgInput').maxLength), 200, 'the box itself stops at 200');
  await teacher.frame.fill('#dlgInput', '인간 사다리를 쌓아 보세요');
  await teacher.frame.click('#dlgYes');
  await dialogClosed(teacher);
  await waitText(bom, '#teacherToast', '선생님 힌트: 인간 사다리를 쌓아 보세요');
  assert.equal(await toastShown(chan), false, 'group 2 got no hint');
  // a hint that is too long even for the box (the page is not the only caller): the server cuts it
  await teacher.frame.evaluate(() => sock.send(JSON.stringify({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'SEND_HINT', message: `가${'나'.repeat(400)}` })));
  await bom.frame.waitForFunction(() => document.getElementById('teacherToast').textContent.startsWith('선생님 힌트: 가나') && Array.from(document.getElementById('teacherToast').textContent).length === Array.from('선생님 힌트: ').length + 200, null, { timeout: T });
  // a student's devtools: "the stage is cleared" is only a message nobody believes
  await teacher.frame.waitForFunction(() => document.querySelectorAll('.history-item').length === 0, null, { timeout: T });
  for (const who of [anna, chan]) await who.frame.evaluate(() => sock.send(JSON.stringify({ event: 'STAGE_CLEARED_EVENT', stageId: 1, clearTimeStr: '00:01' })));
  await sleep(1500);
  assert.equal(await teacher.frame.locator('.history-item').count(), 0, 'no clear on any card');
  assert.doesNotMatch(await teacher.frame.locator('#feedContainer').textContent(), /클리어!/);
  for (const g of [1, 2]) await waitText(teacher, cardOf(g), '진행 중');
  for (const who of [anna, bom, chan]) {
    assert.equal(await banner(who), '', 'nobody is shown a clear');
    assert.equal(await stateOf(who, (s) => s.running), true);
    assert.equal(await stateOf(who, (s) => s.cleared), false);
  }
  assert.deepEqual(dialogs, []);
});

test('browser: pause and continue; ending a group needs a confirmation; the ended group is closed and cannot be joined', { skip, timeout: 180000 }, async () => {
  assert.equal(await teacher.frame.locator(`${cardOf(1)} [data-act="pause"]`).isDisabled(), false);
  await teacher.frame.click(`${cardOf(1)} [data-act="pause"]`);
  await waitBanner(anna, '잠깐 멈춤');
  await waitBanner(bom, '잠깐 멈춤');
  assert.equal(await banner(chan), '', 'group 2 is not paused');
  await waitText(teacher, cardOf(1), '일시 정지');
  assert.equal((await teacher.frame.locator(startCard(1)).textContent()).trim(), '▶ 계속');
  const attempt = await stateOf(anna, (s) => s.attempt);
  await teacher.frame.click(startCard(1)); // "계속"
  await waitNoBanner(anna);
  await waitNoBanner(bom);
  assert.equal(await stateOf(anna, (s) => s.running), true);
  assert.equal(await stateOf(anna, (s) => s.attempt), attempt, 'continuing is not a new attempt');
  // end group 1: Escape cancels first
  await teacher.frame.click(`${cardOf(1)} [data-act="end"]`);
  await dialogOpen(teacher);
  await teacher.page.keyboard.press('Escape');
  await dialogClosed(teacher);
  assert.equal(await banner(anna), '', 'cancelled: nothing ended');
  await teacher.frame.click(`${cardOf(1)} [data-act="end"]`);
  await dialogOpen(teacher);
  assert.doesNotMatch(await teacher.frame.locator('#dlgText').textContent(), /접속 코드/);
  await teacher.frame.click('#dlgYes');
  await waitBanner(anna, '게임이 끝났어요');
  await waitBanner(bom, '게임이 끝났어요');
  assert.doesNotMatch(await anna.frame.locator('#gameStateMessage').textContent(), /코드/);
  await waitText(teacher, cardOf(1), '종료됨');
  assert.equal(await teacher.frame.locator(startCard(1)).isDisabled(), true, 'an ended group cannot be started');
  assert.equal(await banner(chan), '', 'group 2 is not ended');
  assert.equal(await stateOf(chan, (s) => s.running), true);
  assert.deepEqual(dialogs, []);
  // the ended students go back to the list; the ended group is greyed out
  for (const who of [anna, bom]) {
    await who.frame.click('#btnBannerAction');
    await waitScreen(who, 'screenLobby');
  }
  assert.equal(await anna.frame.locator('#selectGroup option[value="1"]').isDisabled(), true);
});

const savedCount = (n) => teacher.frame.waitForFunction((c) => document.querySelectorAll('#savedMaps .saved-row').length === c, n, { timeout: T, polling: 100 });
/** Press "서버로 전송"; when the map check stops it, press once more (that is the rule). Returns true when it did stop. */
async function sendMap() {
  await teacher.frame.click('#btnSendToRoom');
  const stopped = await teacher.frame.waitForFunction(() => /문제 \d+개/.test(document.getElementById('notice').textContent) || /보관|바꿔|많습니다|못했/.test(document.getElementById('notice').textContent), null, { timeout: T, polling: 100 })
    .then(() => teacher.frame.evaluate(() => /그래도 보내려면/.test(document.getElementById('notice').textContent)));
  if (stopped) await teacher.frame.click('#btnSendToRoom');
  return stopped;
}

test('browser: the studio starts from the built-in stage and sends a map to the server (a map with problems needs a second press); JSON is downloaded; a map that is too big is refused with a reason', { skip, timeout: 120000 }, async () => {
  await teacher.frame.click('text=맵 커스텀 스튜디오');
  await teacher.frame.waitForSelector('#btnSendToRoom');
  assert.equal(await teacher.frame.locator('#btnShareCode').count(), 0, 'the share-code button is gone');
  await savedCount(0);
  assert.equal(await teacher.frame.evaluate(() => entities.blocks.length), 6, 'the built-in stage has six blocks');
  await waitText(teacher, '#problemList', '문제 없음');
  const download = teacher.page.waitForEvent('download', { timeout: T });
  await teacher.frame.click('#btnExportJson');
  const file = await download;
  assert.match(file.suggestedFilename(), /^pico_stage_\d+\.json$/);
  const json = JSON.parse(readFileSync(await file.path(), 'utf8'));
  assert.equal(json.grid.length, 18);
  assert.equal(json.entities.playersSpawn.x, 3, 'the studio moves the start one cell right of the built-in stage');
  assert.equal(json.entities.blocks.length, 6);
  // paint over the grid with a tool that adds things: one per cell
  await teacher.frame.click('[data-tool="PLACE_BLOCK"]');
  const box = await teacher.frame.locator('#editorCanvas').boundingBox();
  const cw = box.width / 32;
  const ch = box.height / 18;
  const at = (c, r) => ({ x: box.x + c * cw + cw / 2, y: box.y + r * ch + ch / 2 });
  await teacher.page.mouse.move(at(2, 2).x, at(2, 2).y);
  await teacher.page.mouse.down();
  for (let i = 0; i < 6; i += 1) { await teacher.page.mouse.move(at(2 + i, 2).x, at(2 + i, 2).y, { steps: 4 }); }
  await teacher.page.mouse.up();
  const blocks = await teacher.frame.evaluate(() => entities.blocks.length);
  assert.equal(blocks, 6 + 6, 'dragging over six cells adds six blocks, not dozens');
  await teacher.frame.fill('#mapTitleInput', '곱셈 공장 2');
  // the extra blocks have no sockets, but the sockets still all have their blocks: no problem, one press is enough
  await waitText(teacher, '#problemList', '문제 없음');
  assert.equal(await sendMap(), false);
  await savedCount(1);
  await waitText(teacher, '#notice', '서버에 보관');
  // the same title again replaces
  await sendMap();
  await waitText(teacher, '#notice', '바꿔');
  await savedCount(1);
  // a map with a problem (no block for the sockets): the first press only warns, the second sends
  await teacher.frame.evaluate(() => { entities.blocks = []; });
  await teacher.frame.fill('#mapTitleInput', '블록이 없는 맵');
  await teacher.frame.click('#btnSendToRoom');
  await waitText(teacher, '#notice', '그래도 보내려면');
  assert.equal(await teacher.frame.locator('#notice.error').count(), 1);
  await sleep(500);
  await savedCount(1);
  await teacher.frame.click('#btnSendToRoom');
  await savedCount(2);
  await waitText(teacher, '#notice', '서버에 보관');
  // a map the server refuses: 129 blocks
  await teacher.frame.evaluate(() => { entities.blocks = Array.from({ length: 129 }, (_, i) => ({ text: 'x', x: i % 32, y: 2 + Math.floor(i / 32), heavy: false })); });
  await teacher.frame.fill('#mapTitleInput', '너무 많은 블록');
  await sendMap();
  await waitText(teacher, '#notice', '너무 많습니다');
  assert.equal(await teacher.frame.locator('#notice.error').count(), 1);
  await savedCount(2);
  // load one back
  await teacher.frame.click('#savedMaps .saved-row:has-text("곱셈 공장 2") button:has-text("불러오기")');
  await waitText(teacher, '#notice', '불러왔어요');
  assert.equal(await teacher.frame.evaluate(() => entities.blocks.length), 12);
  assert.equal(await teacher.frame.inputValue('#mapTitleInput'), '곱셈 공장 2');
  // the quiz generator reads the teacher's problem syntax: [word] is a blank (hidden socket + loose block), the rest is printed
  assert.equal(await teacher.frame.evaluate(() => entities.blocks.filter((b) => b.y === 2).length), 6, 'six painted blocks (they count as decoys) are on the map');
  await teacher.frame.fill('#quizInput', '5 × [4 = 20');
  await teacher.frame.click('#btnGenerateBlocks');
  await waitText(teacher, '#notice', '[ ] 는 낱말 하나를 통째로 감싸야 해요');
  assert.equal(await teacher.frame.locator('#notice.error').count(), 1);
  await teacher.frame.fill('#quizInput', '5 × [4] = [20]');
  await teacher.frame.fill('#decoyInput', '8');
  await teacher.frame.click('#btnGenerateBlocks');
  await waitText(teacher, '#notice', '정답 칸 5개');
  const made = await teacher.frame.evaluate(() => ({
    sockets: entities.sockets.map((s) => ({ t: s.token, h: s.hidden === true })),
    fixed: entities.blocks.filter((b) => b.fixed === true).map((b) => b.text),
    loose: entities.blocks.filter((b) => b.fixed !== true && b.text !== '').map((b) => b.text).sort(),
  }));
  assert.deepEqual(made.sockets.map((s) => s.t), ['5', '×', '4', '=', '20']);
  assert.deepEqual(made.sockets.map((s) => s.h), [false, false, true, false, true]);
  assert.deepEqual(made.fixed, ['5', '×', '=']);
  assert.deepEqual(made.loose, ['20', '4', '8']);
  assert.equal(await teacher.frame.evaluate(() => entities.blocks.filter((b) => b.y === 2).length), 0, 'generating replaced the old decoys with the ones typed in the field');
  assert.deepEqual(await teacher.frame.evaluate(() => entities.blocks.filter((b) => b.heavy).map((b) => b.text).filter((t) => t === '4' || t === '20').length), 1, 'one asked block is heavy');
  await waitText(teacher, '#problemList', '문제 없음');
  const sent = await teacher.frame.evaluate(() => currentStageData().entities);
  assert.equal(sent.sockets.filter((s) => s.hidden === true).length, 2);
  assert.equal(sent.blocks.filter((b) => b.fixed === true).length, 3);
  // delete the empty-block one again (needs a second press), leaving one map
  const row = '#savedMaps .saved-row:has-text("블록이 없는 맵") button:has-text("지우기")';
  await teacher.frame.click(row);
  await waitText(teacher, '#notice', '한 번 더');
  await savedCount(2);
  await teacher.frame.click(row);
  await savedCount(1);
  // back to the dashboard: it knows about the map
  await teacher.frame.click('#backLink');
  await waitText(teacher, '#mapInfo', '1개');
  assert.equal(await teacher.frame.locator('.group-card').count(), 6);
  assert.deepEqual(dialogs, []);
});

test('browser: the stage-making window (Escape, kept focus) puts a studio map first; group 3 starts it', { skip, timeout: 120000 }, async () => {
  // a walk-style stage is sent to the server like any studio map (the studio is the same call)
  const status = await teacher.frame.evaluate(async (m) => (await TgClient.fetch('api/maps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m) })).status, walkMap());
  assert.equal(status, 201);
  await waitText(teacher, '#mapInfo', '2개');
  assert.equal((await teacher.frame.locator('#stageSetInfo').textContent()).trim(), '기본 스테이지');
  // open, Tab stays inside, Escape closes and focus goes back
  await teacher.frame.click('#btnStageSet');
  await dialogOpen(teacher, 'setDlg');
  for (let i = 0; i < 8; i += 1) {
    await teacher.page.keyboard.press('Tab');
    assert.equal(await teacher.frame.evaluate(() => document.getElementById('setDlg').contains(document.activeElement)), true, 'focus stays inside the stage-set window');
  }
  await teacher.page.keyboard.press('Escape');
  await dialogClosed(teacher, 'setDlg');
  assert.equal(await teacher.frame.evaluate(() => document.activeElement && document.activeElement.id), 'btnStageSet');
  assert.equal((await teacher.frame.locator('#stageSetInfo').textContent()).trim(), '기본 스테이지', 'Escape changed nothing');
  // pick the walk map as stage 1 and save
  await teacher.frame.click('#btnStageSet');
  await dialogOpen(teacher, 'setDlg');
  await teacher.frame.selectOption('#setMapPick', { label: '걸어서 탈출' });
  await teacher.frame.click('#setAddMap');
  await waitText(teacher, '#setList', '1단계');
  await waitText(teacher, '#setList', '(맵) 걸어서 탈출');
  await teacher.frame.click('#setYes');
  await dialogClosed(teacher, 'setDlg');
  await waitText(teacher, '#stageSetInfo', '1단계: (맵) 걸어서 탈출');
  walkId = await teacher.frame.evaluate(() => stageSet[0].mapId);
  assert.ok(walkId);
  // anna and bom join group 3, the teacher starts it: the stage is the walk stage
  await pickGroup(anna, 3);
  await pickGroup(bom, 3);
  await waitText(teacher, cardOf(3), '이서준');
  await teacher.frame.click(startCard(3));
  for (const who of [anna, bom]) {
    await waitScreen(who, 'screenGame');
    await running(who);
    assert.equal(await stateOf(who, (s) => s.stageId), 1);
    assert.equal(await stateOf(who, (s) => s.world.exit.x), 6, 'the walk stage is on the board');
    await waitState(who, (s) => s.world.players.length === 2); // drawn from the first snapshots
  }
  await waitText(teacher, cardOf(3), '걸어서 탈출');
  annaSlot = await slotOf(anna);
  bomSlot = await slotOf(bom);
});

test('browser: a student\'s connection is cut: the character stays on the board (inactive, semi-transparent) and the student comes back to the same slot', { skip, timeout: 120000 }, async () => {
  // Bom walks a little so his place is not the start, then stands still
  await hold(bom, 'ArrowRight', 400);
  await sleep(300);
  const xBefore = await xOf(anna, bomSlot);
  assert.ok(xBefore > (await xOf(anna, annaSlot)) + 20, 'Bom stands right of Anna');
  await anna.frame.evaluate(() => {
    const proto = CanvasRenderingContext2D.prototype;
    const d = Object.getOwnPropertyDescriptor(proto, 'globalAlpha');
    window.__alphas = new Set();
    Object.defineProperty(proto, 'globalAlpha', { configurable: true, get() { return d.get.call(this); }, set(v) { window.__alphas.add(v); d.set.call(this, v); } });
  });
  await bom.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  // Anna still sees Bom's character, as inactive, drawn semi-transparent
  await waitState(anna, (s) => s.world.players.length === 2 && s.world.players.some((p) => p.active === false));
  assert.equal(await stateOf(anna, (s) => s.world.players.find((p) => !p.active).slot), bomSlot);
  await anna.frame.waitForFunction(() => window.__alphas.has(0.38), null, { timeout: T, polling: 100 });
  assert.ok(Math.abs((await xOf(anna, bomSlot)) - xBefore) < 2, 'the character did not move');
  assert.equal(await screenOf(bom), 'screenGame', 'Bom\'s screen keeps its game');
  // he comes back by himself, to the same character
  await bom.frame.waitForFunction(() => window.__wss.filter((w) => w.readyState === 1).length === 1 && window.picoState().running && window.picoState().snapCount > 0, null, { timeout: 40000, polling: 200 });
  assert.equal(await slotOf(bom), bomSlot, 'the same slot');
  await waitState(anna, (s) => s.world.players.length === 2 && s.world.players.every((p) => p.active === true));
  assert.equal(await stateOf(anna, (s) => s.world.players.length), 2, 'still two characters, not three');
  assert.ok(Math.abs((await xOf(bom, bomSlot)) - xBefore) < 3, 'Bom is where he was');
  assert.equal(await banner(bom), '');
  assert.equal(await teacher.frame.locator(`${cardOf(3)} .tag`).filter({ hasText: '이서준' }).count() > 0, true);
});

test('browser: the stage is cleared only when both are in the exit, and only the server says so (a devtools clear does nothing)', { skip, timeout: 180000 }, async () => {
  // a fake clear while nobody is in the exit
  for (const who of [anna, bom]) await who.frame.evaluate(() => sock.send(JSON.stringify({ event: 'STAGE_CLEARED_EVENT' })));
  await sleep(1200);
  assert.equal(await teacher.frame.locator(`${cardOf(3)} .history-item`).count(), 0, 'the fake clear changed nothing on the card');
  assert.equal(await banner(anna), '');
  // Anna walks into the exit (right to the wall) and stands there
  await hold(anna, 'ArrowRight', 2200);
  await waitState(anna, (s) => { const me = s.world.players.find((p) => p.slot === s.mySlot); return me.x > 6 * 36 && me.x < 7 * 36; });
  await sleep(1500);
  assert.equal(await teacher.frame.locator(`${cardOf(3)} .history-item`).count(), 0, 'one in the exit is not a clear');
  assert.doesNotMatch(await teacher.frame.locator('#feedContainer').textContent(), /3모둠\] 1단계 탈출 성공/);
  assert.equal(await banner(anna), '');
  assert.equal(await banner(bom), '');
  assert.equal(await stateOf(bom, (s) => s.cleared), false);
  // Bom walks in as well: the server clears the stage
  await hold(bom, 'ArrowRight', 2200);
  await waitBanner(anna, '탈출 성공!');
  await waitBanner(bom, '탈출 성공!');
  assert.equal(await stateOf(anna, (s) => s.cleared), true);
  assert.equal(await stateOf(bom, (s) => s.running), false);
  await waitText(teacher, cardOf(3), '1단계');
  await waitText(teacher, cardOf(3), '다음 단계 대기');
  await waitText(teacher, '#feedContainer', '[3모둠] 1단계 탈출 성공');
  assert.equal((await teacher.frame.locator(startCard(3)).textContent()).trim(), '▶ 다음 단계');
  assert.equal(await teacher.frame.locator(`${cardOf(3)} .history-item`).count(), 1);
  assert.equal(await teacher.frame.locator(`${cardOf(1)} .history-item`).count(), 0, 'group 1 has no clear');
  assert.equal(await teacher.frame.locator(`${cardOf(2)} .history-item`).count(), 0, 'group 2 has no clear');
  assert.equal(await stateOf(chan, (s) => s.running), true, 'group 2 goes on playing');
  assert.equal(await banner(chan), '');
  // CSV: a window inside the page, then a real file
  await teacher.frame.getByText('결과 CSV 다운로드').click();
  await dialogOpen(teacher, 'csvDlg');
  const preview = await teacher.frame.locator('#csvText').inputValue();
  assert.match(preview, /3모둠.*김하늘 \/ 이서준.*1단계\(/);
  const download = teacher.page.waitForEvent('download', { timeout: T });
  await teacher.frame.click('#csvSave');
  const file = await download;
  assert.match(file.suggestedFilename(), /^pico_class_report_\d{4}-\d{2}-\d{2}\.csv$/);
  const saved = readFileSync(await file.path(), 'utf8');
  assert.ok(saved.startsWith('﻿모둠,조원 명단'), 'with the byte order mark so a spreadsheet reads the Korean');
  assert.match(saved, /3모둠.*김하늘 \/ 이서준.*1단계\(/);
  assert.match(saved, /2모둠.*박지우/);
  assert.equal(saved.trim().split('\n').length, 7);
  await teacher.page.keyboard.press('Escape'); // the CSV window closes with Escape too
  await dialogClosed(teacher, 'csvDlg');
});

test('browser: kill the game server; the screens reconnect by themselves after it is back, and the groups, the progress, the maps, the stage set and the running game come back', { skip, timeout: 180000 }, async () => {
  const panel = await launcher('c1');
  const file = gw.keeper.file(GAME, 'c1');
  await waitUntil(() => {
    if (!existsSync(file)) return false;
    const data = JSON.parse(readFileSync(file, 'utf8')).state.data;
    return data.maps.length === 2 && data.groups[1].isClosed === true && data.groups[2].isStarted === true && data.groups[3].clearedStages.length === 1 && data.config.stageSet.length === 1;
  }, { message: 'the saved copy has the maps, the stage set and the groups', timeout: 20000 });
  await panel.click('#kill', { noWaitAfter: true });
  await panel.waitForSelector('#server-status:has-text("killed")');
  await teacher.frame.waitForFunction(() => document.getElementById('serverInfoText').textContent.includes('OFFLINE'), null, { timeout: T });
  await chan.frame.waitForFunction(() => !sock.isOpen, null, { timeout: T });
  await sleep(1500);
  await panel.click('#revive', { noWaitAfter: true });
  await panel.waitForSelector('#server-status:has-text("running")');
  await teacher.frame.waitForFunction(() => document.getElementById('serverInfoText').textContent.includes('ONLINE'), null, { timeout: 40000 });
  await chan.frame.waitForFunction(() => sock.isOpen && document.getElementById('picoServerStatusText').textContent.includes('연결됨'), null, { timeout: 40000 });
  await waitText(teacher, cardOf(1), '종료됨');
  await waitText(teacher, cardOf(2), '박지우');
  await waitText(teacher, cardOf(2), '진행 중');
  await waitText(teacher, cardOf(3), '다음 단계 대기');
  await waitText(teacher, cardOf(3), '1단계');
  await waitText(teacher, '#mapInfo', '2개');
  await waitText(teacher, '#stageSetInfo', '1단계: (맵) 걸어서 탈출');
  assert.equal(gw.runners.get(GAME).starts, 2);
  // chan's game is laid out again and keeps coming
  assert.equal(await screenOf(chan), 'screenGame');
  await waitState(chan, (s) => s.running === true && s.mySlot !== null);
  const seen = await stateOf(chan, (s) => s.world.tick);
  await sleep(1500);
  assert.ok((await stateOf(chan, (s) => s.world.tick)) > seen, 'the board runs again');
  // the cleared and ended students stay as they were
  await waitBanner(anna, '탈출 성공!');
  assert.equal(await stateOf(anna, (s) => s.running), false);
  assert.equal(await teacher.frame.locator(startCard(1)).isDisabled(), true);
});

test('browser: reopening the room starts a new run: the students are back at the group list, everything of the run is empty, the maps and the stage set stay', { skip, timeout: 180000 }, async () => {
  const panel = await launcher('c1');
  const before = gw.classes.get('c1').run_id;
  await panel.click('[data-class="c1"] .reopen', { noWaitAfter: true });
  await panel.waitForFunction((old) => document.querySelector('[data-class="c1"]').dataset.runId !== old, before);
  for (const who of [anna, bom, chan]) {
    await waitScreen(who, 'screenLobby', 40000);
    await waitNoBanner(who);
    await waitText(who, '#lobbyErrorText', '새 판');
  }
  await teacher.frame.waitForFunction(() => [...document.querySelectorAll('.group-card')].every((c) => c.textContent.includes('접속자 없음') && c.textContent.includes('클리어 기록 없음') && !c.textContent.includes('종료됨')), null, { timeout: 40000 });
  await waitText(teacher, '#mapInfo', '2개');
  await waitText(teacher, '#stageSetInfo', '1단계: (맵) 걸어서 탈출');
  // and a new run can be played: the old group 1 is open again, and its first stage is the walk stage
  await anna.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  await pickGroup(anna, 1);
  await pickGroup(bom, 1);
  await teacher.frame.click(startCard(1));
  for (const who of [anna, bom]) {
    await waitScreen(who, 'screenGame');
    await running(who);
    assert.equal(await stateOf(who, (s) => s.stageId), 1);
    assert.equal(await stateOf(who, (s) => s.cleared), false, 'a fresh stage');
    assert.equal(await stateOf(who, (s) => s.world.exit.x), 6, 'the stage set is still the walk stage');
  }
  // the maps are still there for the studio; deleting needs a second press
  await teacher.frame.click('text=맵 커스텀 스튜디오');
  await teacher.frame.waitForSelector('#btnSendToRoom');
  await savedCount(2);
  for (const title of ['곱셈 공장 2', '걸어서 탈출']) {
    const del = `#savedMaps .saved-row:has-text("${title}") button:has-text("지우기")`;
    await teacher.frame.click(del);
    await waitText(teacher, '#notice', '한 번 더');
    await teacher.frame.click(del);
  }
  await savedCount(0);
  await teacher.frame.click('#backLink');
  await teacher.frame.waitForFunction(() => document.getElementById('mapInfo').textContent === '' && document.getElementById('stageSetInfo').textContent.trim() === '기본 스테이지', null, { timeout: T });
});

const overlap = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

test('browser: ↓ lifts the block in front over the head and puts it down in the next cell; a press that does nothing says why', { skip, timeout: 120000 }, async () => {
  const t = await enterAs('lift', 'teacher');
  const s = await enterAs('lift', 'student', 1);
  await waitScreen(s, 'screenLobby');
  await s.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  await pickGroup(s, 1);
  await waitText(t, cardOf(1), '(1명)');
  await t.frame.click(startCard(1));
  await closeHelp(s);
  await running(s);
  const slot = await slotOf(s);
  const me = (pick) => stateOf(s, `(st) => (${pick})(st.world.players.find((p) => p.slot === ${slot}), st.world)`);
  // nothing in front at the start: the press says so
  await waitUntil(() => me((p) => p.onGround), { timeout: 4000, message: 'standing on the floor' });
  await hold(s, 'ArrowDown', 80);
  await waitUntil(() => toastShown(s), { timeout: 4000, message: 'a hint after a press that lifted nothing' });
  assert.match(await s.frame.locator('#teacherToast').textContent(), /바로 앞에 붙어 있는 블록만/);
  // walk right up to the stone (the built-in stage: start at 2, the stone at 5)
  await s.page.bringToFront();
  await s.page.keyboard.down('ArrowRight');
  try {
    await waitUntil(() => me((p, w) => w.blocks[0].x - (p.x + p.w) <= 2), { timeout: 8000, every: 30, message: 'next to the stone' });
  } finally { await s.page.keyboard.up('ArrowRight'); }
  await sleep(400);
  await hold(s, 'ArrowDown', 80);
  await waitUntil(() => me((p) => p.carrying === 0), { timeout: 4000, message: 'the stone is lifted' });
  // (the screen draws 0.1 s behind the server and smooths the rise, so wait for it to settle)
  await waitUntil(() => me((p, w) => Math.abs(w.blocks[0].y + w.blocks[0].h - p.y) < 2), { timeout: 3000, message: 'the stone sits on the head' });
  assert.equal((await s.frame.locator('#hudNearBlock').textContent()).trim(), '들고 있는 블록: 돌');
  // carrying, the character walks as fast as before
  const x0 = await me((p) => p.x);
  await hold(s, 'ArrowRight', 500);
  await sleep(300);
  const x1 = await me((p) => p.x);
  assert.ok(x1 > x0 + 60, `walks while carrying (${x0} -> ${x1})`);
  // ↓ again: the stone goes down in the next cell ahead, on the floor
  await hold(s, 'ArrowDown', 80);
  await waitUntil(() => me((p) => p.carrying === -1), { timeout: 4000, message: 'the stone is put down' });
  await sleep(300);
  assert.ok(await me((p, w) => w.blocks[0].x > p.x + p.w - 1 && Math.abs(w.blocks[0].y + w.blocks[0].h - (p.y + p.h)) < 2), 'in front, on the floor');
  await t.page.close();
  await s.page.close();
});

test('browser: phones (iPhone 13 and landscape): the board keeps its shape, the touch buttons stay off the board, and the ▶ button moves the character', { skip, timeout: 180000 }, async () => {
  const portraitCtx = await phone('iPhone 13');
  const landscapeCtx = await phone('iPhone 13 landscape');
  const t = await enterAs('p1', 'teacher');
  t.page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  const p1 = await enterAs('p1', 'student', 1, gw, portraitCtx);
  const p2 = await enterAs('p1', 'student', 2, gw, landscapeCtx);
  for (const who of [p1, p2]) {
    await waitScreen(who, 'screenLobby');
    await who.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
    await pickGroup(who, 1);
  }
  await waitText(t, cardOf(1), '(2명)');
  await t.frame.click(startCard(1));
  for (const [who, label] of [[p1, 'portrait'], [p2, 'landscape']]) {
    await waitScreen(who, 'screenGame');
    await running(who);
    await closeHelp(who);
    await sleep(300);
    const info = await who.frame.evaluate(() => ({ view: window.picoState().view, w: innerWidth, h: innerHeight, scrollW: document.documentElement.scrollWidth, touch: document.getElementById('stageArea').classList.contains('touch') }));
    assert.equal(info.touch, true, `${label}: the touch buttons are on`);
    // the board keeps the aspect ratio of 32 x 18 cells (1152 x 648): one scale for both directions
    const { k, cssW, cssH } = info.view;
    assert.ok(Math.abs(cssW - 1152 * k) < 1 && Math.abs(cssH - 648 * k) < 1, `${label}: width and height use the same scale (${cssW} x ${cssH}, k ${k})`);
    const shell = await who.page.locator('iframe').boundingBox(); // the game's frame sits a little inside the page
    const canvas = await who.frame.locator('#gameCanvas').boundingBox();
    canvas.x -= shell.x; canvas.y -= shell.y;
    assert.ok(Math.abs(canvas.width / canvas.height - 1152 / 648) < 0.02, `${label}: the board is not distorted (${canvas.width} x ${canvas.height})`);
    assert.ok(Math.abs(canvas.width - cssW) < 1.5 && Math.abs(canvas.height - cssH) < 1.5, `${label}: what is on the screen is what the page computed`);
    assert.ok(canvas.x >= -1 && canvas.x + canvas.width <= info.w + 1, `${label}: the board is inside the screen (x ${canvas.x}, w ${canvas.width}, screen ${info.w})`);
    assert.ok(info.scrollW <= info.w + 1, `${label}: no sideways scrolling`);
    const buttons = {};
    for (const [label2, name] of [['왼쪽', 'left'], ['오른쪽', 'right'], ['점프', 'jump'], ['들기', 'grab']]) {
      const loc = who.frame.locator(`button[aria-label="${label2}"]`);
      assert.equal(await loc.count(), 1);
      assert.equal(await loc.isVisible(), true, `${label}: ${name} button is visible`);
      const b = await loc.boundingBox();
      b.x -= shell.x; b.y -= shell.y;
      assert.ok(!overlap(b, canvas), `${label}: the ${name} button does not cover the board`);
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= info.w + 1 && b.y + b.height <= info.h + 1, `${label}: the ${name} button is on the screen`);
      assert.ok(b.width >= 40 && b.height >= 40, `${label}: the ${name} button is big enough to touch`);
      buttons[name] = b;
    }
    // press ▶ (pointer): the character goes right
    const slot = await slotOf(who);
    const x0 = await xOf(who, slot);
    const r = buttons.right;
    await who.page.mouse.move(shell.x + r.x + r.width / 2, shell.y + r.y + r.height / 2);
    await who.page.mouse.down();
    await waitUntil(async () => (await stateOf(who, (s) => s.input.right)) === true, { timeout: 3000, message: `${label}: the page sees the ▶ press` });
    await sleep(700);
    await who.page.mouse.up();
    await waitUntil(async () => (await stateOf(who, (s) => s.input.right)) === false, { timeout: 3000, message: `${label}: released` });
    await sleep(200);
    const x1 = await xOf(who, slot);
    assert.ok(x1 > x0 + 40, `${label}: the character moved right (${x0} -> ${x1})`);
  }
  await t.page.close();
  await p1.page.close();
  await p2.page.close();
});

test('browser: teachers type the problems: live check, saved stages, hidden answers on the students\' screens, a student pushes the right block into a blank', { skip, timeout: 240000 }, async () => {
  const t = await enterAs('q1', 'teacher');
  const a = await enterAs('q1', 'student', 1);
  const b = await enterAs('q1', 'student', 2);
  const c = await enterAs('q1', 'student', 3);
  for (const who of [t, a, b, c]) who.page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  for (const who of [a, b, c]) {
    await waitScreen(who, 'screenLobby');
    await who.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  }
  const rowOf = (n) => t.frame.locator('#setList .set-row').nth(n);
  await t.frame.click('#btnStageSet');
  await dialogOpen(t, 'setDlg');
  // 1단계: a typed problem; a bad one shows its error in red and turns the save button off
  await t.frame.click('#setAddProblem');
  await rowOf(0).locator('.set-problem').fill('5 × [4 = 20');
  await waitText(t, '#setList', '[ ] 는 낱말 하나를 통째로');
  assert.equal(await rowOf(0).locator('.set-check.err').count(), 1, 'the error is shown as an error');
  assert.equal(await t.frame.locator('#setYes').isDisabled(), true, 'a problem with an error cannot be saved');
  await rowOf(0).locator('.set-problem').fill('5 × [4] = [20]');
  await rowOf(0).locator('.set-decoys').fill('8');
  await waitText(t, '#setList', '학생 화면: 5 × □ = □ · 블록: 4, 20 (+함정 8)');
  assert.equal(await rowOf(0).locator('.set-check.err').count(), 0);
  assert.equal(await t.frame.locator('#setYes').isDisabled(), false);
  // too many wrong blocks is an error as well
  await rowOf(0).locator('.set-decoys').fill('1 2 3 4');
  await waitText(t, '#setList', '함정 블록은 3개까지예요');
  assert.equal(await t.frame.locator('#setYes').isDisabled(), true);
  await rowOf(0).locator('.set-decoys').fill('8');
  // 2단계: put every word in order
  await t.frame.click('#setAddProblem');
  assert.equal(await t.frame.locator('#setYes').isDisabled(), true, 'an empty problem cannot be saved');
  await rowOf(1).locator('.set-problem').fill('나는 학교에 갑니다');
  await waitText(t, '#setList', '학생 화면: 낱말 3개를 순서대로 · 블록: 나는, 학교에, 갑니다');
  // every problem has a time limit field, 5 minutes by default; stage 2 gets 2 minutes
  assert.equal(await rowOf(0).locator('.set-limit').inputValue(), '300', 'default: 5 minutes');
  assert.equal(await rowOf(0).locator('.set-limit option:checked').textContent(), '5분');
  await rowOf(1).locator('.set-limit').selectOption('120');
  await t.frame.click('#setYes');
  await dialogClosed(t, 'setDlg');
  await waitText(t, '#stageSetInfo', '1단계: 5 × [4] = [20] (5분), 2단계: 나는 학교에 갑니다 (2분)');
  assert.deepEqual(await t.frame.evaluate(() => stageSet), [{ problem: '5 × [4] = [20]', decoys: ['8'], timeLimit: 300 }, { problem: '나는 학교에 갑니다', decoys: [], timeLimit: 120 }]);

  // group 1 (Anna and Bom) plays stage 1
  await pickGroup(a, 1);
  await pickGroup(b, 1);
  await waitText(t, cardOf(1), '(2명)');
  await t.frame.click(startCard(1));
  for (const who of [a, b]) { await waitScreen(who, 'screenGame'); await running(who); await closeHelp(who); }
  await waitText(t, cardOf(1), '5 × [4] = [20]'); // the teacher sees the problem with its answer
  const slotA = await slotOf(a);
  const slotB = await slotOf(b);
  for (const who of [a, b]) {
    const w = await stateOf(who, (s) => ({
      sockets: s.world.sockets.map((q) => [q.cx, q.hidden, q.token, q.filled]),
      fixed: s.world.blocks.filter((x) => x.fixed).map((x) => [x.text, x.locked]),
      loose: s.world.blocks.filter((x) => !x.fixed && x.text).map((x) => x.text).sort(),
    }));
    assert.deepEqual(w.sockets.map((q) => q[1]), [false, false, true, false, true], 'the two blanks are hidden');
    assert.deepEqual(w.sockets.filter((q) => q[1]).map((q) => q[2]), ['', ''], 'the answers are not sent to the students');
    assert.deepEqual(w.fixed, [['5', true], ['×', true], ['=', true]], 'printed words sit locked in their sockets');
    assert.deepEqual(w.loose, ['20', '4', '8']);
    assert.equal((await who.frame.locator('#hudQuizGoal').textContent()).trim(), '목표: 「5 × □ = □」 완성하고 모두 출구로!');
    assert.doesNotMatch(await who.frame.locator('body').innerText(), /\[4\]|\[20\]/);
  }
  // readability: the goal line shows □ for each empty blank; nothing "in front" while nobody stands next to a loose word block
  for (const who of [a, b]) {
    assert.equal(await who.frame.locator('#hudNearBlock').textContent(), '', 'no block next to the character at the start');
    assert.equal(await who.frame.locator('#hudNearBlock').isVisible(), false, 'the line is empty (and hidden) when nothing is in front');
  }
  const cell = (who, n) => stateOf(who, (s) => s.world.sockets.find((q) => q.cx === 25).filled);
  assert.equal(await cell(a), -1, 'the blank for 4 is empty');
  const blockOf = (who, text) => who.frame.evaluate((tx) => window.picoState().world.blocks.find((x) => x.text === tx && !x.fixed), text);
  const press = async (who, keys, fn) => {
    await who.page.bringToFront();
    for (const k of keys) await who.page.keyboard.down(k);
    try { await fn(); } finally { for (const k of keys) await who.page.keyboard.up(k); }
  };
  // words of 1-6 Korean characters and 1-4 digit numbers fit a block: three characters or more go on two lines, numbers stay on one
  const fit = await a.frame.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    const out = {};
    for (const w of ['가', '사과', '학교에', '갑니다', '대한민국', '먹었습니다', '5', '12', '123', '1000', '×', '=']) {
      const r = PicoRender.fitText(ctx, w, 26, 26, 16); // the block text rule lives in shared/render.js
      out[w] = { lines: r.lines, size: r.size, width: Math.max(...r.lines.map((l) => ctx.measureText(l).width)) };
    }
    return out;
  });
  for (const [w, r] of Object.entries(fit)) {
    assert.ok(r.width <= 26.5, `"${w}" fits the block (${r.width}px)`);
    assert.ok(r.size >= 8, `"${w}" is not tiny (${r.size}px)`);
    assert.equal(r.lines.join(''), w, 'no character is lost');
    assert.equal(r.lines.length, /^[가-힣]{3,}$/.test(w) ? 2 : 1, `"${w}" lines: ${r.lines.join(' / ')}`);
  }
  assert.deepEqual(fit['학교에'].lines, ['학교', '에']);
  assert.deepEqual(fit['갑니다'].lines, ['갑니', '다']);
  assert.deepEqual(fit['먹었습니다'].lines, ['먹었', '습니다']);
  assert.ok(fit['사과'].size >= fit['학교에'].size, 'shorter words are drawn at least as large');
  // Anna pushes the stone onto the switch (it opens the door and keeps it open)
  await press(a, ['ArrowRight'], () => waitUntil(async () => (await stateOf(a, (s) => s.world.blocks.find((x) => x.text === '' && !x.fixed).x)) >= 168, { timeout: 8000, every: 30, message: 'the stone reaches the switch' }));
  await waitUntil(() => stateOf(a, (s) => s.world.switches[0].pressed), { timeout: 4000, message: 'the stone holds the switch' });
  await waitUntil(() => stateOf(a, (s) => s.world.doors[0].progress >= 0.99), { timeout: 4000, message: 'the door is open' });
  // the low wall (column 15) stops pushed blocks: the "4" (heavy, it cannot be lifted) starts beyond it, the "20" before it
  assert.ok((await blockOf(a, '4')).heavy && (await blockOf(a, '4')).x > 15 * 36, 'the heavy word starts beyond the wall');
  assert.ok((await blockOf(a, '20')).x < 15 * 36, 'the other word has to be lifted over the wall');
  // both hop over the stone, the blocks and the wall (right + jump) until they are above the wall, then walk on
  // (holding → alone) until they touch the 4: one pusher does not move a heavy block when two are playing
  const meOf = (who) => stateOf(who, (s) => { const p = s.world.players.find((q) => q.slot === s.mySlot); const f = s.world.blocks.find((x) => x.text === '4'); return { x: p.x, right: p.x + p.w, foot: p.y + p.h, onGround: p.onGround, four: f.x }; });
  const WALL_L = 15 * 36; const WALL_R = 16 * 36; const FLOOR = 17 * 36;
  const behindFour = (m) => m.onGround && m.foot === FLOOR && m.x >= WALL_R - 1 && m.right <= m.four + 1 && m.right >= m.four - 1.5;
  async function upToFour(who) {
    for (let tries = 0; tries < 10; tries += 1) {
      const m = await meOf(who);
      if (behindFour(m)) return;
      if (m.right <= WALL_L + 1 && m.foot === FLOOR) {
        // still before the wall: hop until above it (the screen is 0.1 s late, so stop early: never as far as the 4)
        await press(who, ['ArrowRight', 'Space'], () => waitUntil(async () => (await meOf(who)).x > WALL_L + 2, { timeout: 12000, every: 20, message: 'up to the wall' }))
          .catch(async (e) => { throw new Error(`${e.message}: ${JSON.stringify(await stateOf(who, (s) => ({ me: s.mySlot, players: s.world.players.map((p) => [p.slot, p.x, p.y, p.onGround]), blocks: s.world.blocks.map((x) => [x.text, x.x, x.y]) })))}`); });
        await sleep(600);
      } else if (m.foot < FLOOR && m.right > m.four) {
        // landed on top of the 4: step back off it, into the gap before it
        await press(who, ['ArrowLeft'], () => waitUntil(async () => (await meOf(who)).foot === FLOOR, { timeout: 3000, every: 20, message: 'off the 4' }).catch(() => {}));
        await sleep(300);
      } else if (m.x > m.four) {
        // beyond it: hop back over it to the left
        await press(who, ['ArrowLeft', 'Space'], () => waitUntil(async () => (await meOf(who)).right < m.four - 2, { timeout: 4000, every: 20, message: 'back over the 4' }).catch(() => {}));
        await sleep(600);
      } else {
        // on the wall or between the wall and the 4: walk right until stopped by the 4 (one pusher cannot move it)
        await press(who, ['ArrowRight'], () => waitUntil(async () => { const n = await meOf(who); return behindFour(n) || (n.foot < FLOOR && n.right > n.four); }, { timeout: 3000, every: 30, message: 'touching the 4' }).catch(() => {}));
      }
    }
    assert.ok(behindFour(await meOf(who)), `stands behind the 4: ${JSON.stringify(await meOf(who))}`);
  }
  for (const who of [a, b]) await upToFour(who);
  assert.equal(await stateOf(a, (s) => Math.abs(s.world.blocks.find((x) => x.text === '4').x - s.world.blocks.find((x) => x.text === '4').home.x)) < 1, true, 'one pusher alone did not move the heavy 4');
  assert.equal(await stateOf(a, (s) => s.world.switches[0].pressed), true, 'the stone still holds the switch');
  // push the "4" together (two pushers)
  const target = 25 * 36 + 18; // the middle of the blank for 4
  const four = async () => { const x = (await blockOf(a, '4')).x + 15; return x; };
  await a.page.bringToFront();
  await b.page.bringToFront();
  await Promise.all([a.page.keyboard.down('ArrowRight'), b.page.keyboard.down('ArrowRight')]);
  try {
    // a page that lost focus to the other one lets go of its keys (window blur): press again if so
    const keepHeld = async () => { for (const who of [a, b]) if (!(await stateOf(who, (s) => s.input.right))) { await who.page.keyboard.up('ArrowRight'); await who.page.keyboard.down('ArrowRight'); } };
    await waitUntil(async () => { await keepHeld(); return (await four()) >= target - 120; }, { timeout: 40000, every: 40, message: 'the 4 comes near the blank' })
      .catch(async (e) => { // say where everyone was (a flaky push is easier to read)
        const at = await stateOf(a, (s) => ({ players: s.world.players.map((p) => [p.slot, p.x, p.y, p.onGround]), four: s.world.blocks.find((x) => x.text === '4').x }));
        throw new Error(`${e.message}: ${JSON.stringify(at)}`);
      });
  } finally { await Promise.all([a.page.keyboard.up('ArrowRight'), b.page.keyboard.up('ArrowRight')]); }
  // standing right behind the row, a loose word block is "in front": its word is shown big in the HUD
  // (of whoever stands on the floor behind it: after hopping over the stone one of them may be standing on a block)
  const near = async (who) => /^앞에 있는 블록: 「(20|4|8)」$/.test((await who.frame.locator('#hudNearBlock').textContent()).trim());
  const pusher = await waitUntil(async () => ((await near(a)) ? a : (await near(b)) ? b : null), { timeout: 8000, message: 'the block in front of a pusher is named in the HUD' });
  assert.equal(await pusher.frame.locator('#hudNearBlock').isVisible(), true);
  assert.ok(parseFloat(await pusher.frame.locator('#hudNearBlock').evaluate((el) => getComputedStyle(el).fontSize)) >= 20, 'large font');
  // short taps until the block is over the blank
  for (let i = 0; i < 60 && (await four()) < target - 8; i += 1) {
    await Promise.all([a.page.keyboard.down('ArrowRight'), b.page.keyboard.down('ArrowRight')]);
    await sleep(60);
    await Promise.all([a.page.keyboard.up('ArrowRight'), b.page.keyboard.up('ArrowRight')]);
    await sleep(200);
  }
  await waitUntil(() => stateOf(a, (s) => s.world.sockets.find((q) => q.cx === 25).filled >= 0), { timeout: 8000, message: 'the block 4 locks into its blank' });
  // the goal line follows the board: the filled blank shows its word, the other is still □ (on both screens)
  for (const who of [a, b]) await waitText(who, '#hudQuizGoal', '목표: 「5 × 4 = □」 완성하고 모두 출구로!');
  assert.doesNotMatch(await a.frame.locator('#hudQuizGoal').textContent(), /5 × □/, 'the filled blank no longer shows □');
  assert.equal(await stateOf(b, (s) => s.world.blocks.find((x) => x.text === '4').locked), true);
  assert.equal(await stateOf(a, (s) => s.world.sockets.find((q) => q.cx === 27).filled), -1, 'the blank for 20 is still empty');

  // stage order: put the second problem first, save again; Chan alone starts group 2 on "나는 학교에 갑니다"
  await t.frame.click('#btnStageSet');
  await dialogOpen(t, 'setDlg');
  assert.equal(await rowOf(0).locator('.set-problem').inputValue(), '5 × [4] = [20]');
  assert.equal(await rowOf(0).locator('.set-decoys').inputValue(), '8');
  await t.frame.click('#setList .set-row:nth-child(2) button[aria-label="2단계 앞으로"]');
  await waitUntil(async () => (await rowOf(0).locator('.set-problem').inputValue()) === '나는 학교에 갑니다', { timeout: T, message: 'the order changed' });
  await t.frame.click('#setYes');
  await dialogClosed(t, 'setDlg');
  await waitText(t, '#stageSetInfo', '1단계: 나는 학교에 갑니다 (2분), 2단계: 5 × [4] = [20] (5분)');
  await pickGroup(c, 2);
  await t.frame.click(startCard(2));
  await waitScreen(c, 'screenGame');
  await running(c);
  const w2 = await stateOf(c, (s) => ({ title: null, sockets: s.world.sockets.map((q) => [q.hidden, q.token]), fixed: s.world.blocks.filter((x) => x.fixed).length, loose: s.world.blocks.filter((x) => x.text).map((x) => x.text).sort() }));
  assert.deepEqual(w2.sockets, [[true, ''], [true, ''], [true, '']]);
  assert.equal(w2.fixed, 0);
  assert.deepEqual(w2.loose, ['갑니다', '나는', '학교에'].sort());
  assert.equal((await c.frame.locator('#hudQuizGoal').textContent()).trim(), '목표: 낱말을 순서대로 맞추고 모두 출구로!');
  await waitText(t, cardOf(2), '나는 학교에 갑니다');
  // a wrong block in a blank: the toast does not tell the answer
  await c.frame.evaluate(() => onStageEvent({ kind: 'socket_wrong', text: '8' }));
  assert.equal(await c.frame.locator('#teacherToast').textContent(), '「8」은 여기 들어갈 블록이 아니에요');
  for (const who of [t, a, b, c]) assert.deepEqual(who.errors, [], 'no page errors');
  for (const who of [t, a, b, c]) await who.page.close();
});

/** A class with a teacher and two students (Anna, Bom) in the lobby, for the classroom-management tests. */
async function classOf(klass) {
  const t = await enterAs(klass, 'teacher');
  const a = await enterAs(klass, 'student', 1);
  const b = await enterAs(klass, 'student', 2);
  for (const who of [t, a, b]) who.page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await t.frame.waitForFunction(() => document.querySelectorAll('.group-card').length === 6, null, { timeout: T });
  for (const who of [a, b]) {
    await waitScreen(who, 'screenLobby');
    await who.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  }
  return { t, a, b };
}
const closeClass = async (...pages) => { for (const who of pages) await who.page.close(); };
const pickLimit = async (t, n, value) => t.frame.locator('#setList .set-row').nth(n).locator('.set-limit').selectOption(String(value));

test('browser: time is up (30 s): the teacher gets a persistent alert bar, the students stop and see a banner, "1분 더 주고 계속" goes on', { skip, timeout: 240000 }, async () => {
  const { t, a, b } = await classOf('r1');
  // stage 1: a typed problem with a 30 second limit
  await t.frame.click('#btnStageSet');
  await dialogOpen(t, 'setDlg');
  await t.frame.click('#setAddProblem');
  await t.frame.locator('#setList .set-row').nth(0).locator('.set-problem').fill('나는 학교에 갑니다');
  await pickLimit(t, 0, 30);
  await t.frame.click('#setYes');
  await dialogClosed(t, 'setDlg');
  await waitText(t, '#stageSetInfo', '1단계: 나는 학교에 갑니다 (30초)');
  assert.deepEqual(await t.frame.evaluate(() => stageSet), [{ problem: '나는 학교에 갑니다', decoys: [], timeLimit: 30 }]);
  await pickGroup(a, 1);
  await pickGroup(b, 1);
  await waitText(t, cardOf(1), '(2명)');
  await t.frame.click(startCard(1));
  for (const who of [a, b]) { await waitScreen(who, 'screenGame'); await running(who); await closeHelp(who); }
  const slotA = await slotOf(a);
  assert.equal(await t.frame.locator('#timeUpBar').isVisible(), false, 'no alert while time is left');
  await waitText(t, '#timeleft_1', '남은 0:');
  await waitText(a, '#hudTimerLeft', '남은 0:');
  assert.equal(await t.frame.locator('#timeleft_1').isVisible(), true);
  // before the time is up Anna walks (real key press)
  const x0 = await xOf(a, slotA);
  await hold(a, 'ArrowRight', 500);
  await sleep(200);
  const x1 = await xOf(a, slotA);
  assert.ok(x1 > x0 + 40, `Anna walks while the stage runs (${x0} -> ${x1})`);
  // ... and then the 30 seconds run out
  await waitBanner(a, '⏰ 시간이 다 됐어요!', 60000);
  await waitBanner(b, '⏰ 시간이 다 됐어요!');
  assert.match(await a.frame.locator('#gameStateMessage').textContent(), /선생님 안내를 기다려요/);
  await waitText(t, '#timeUpBar', '⏰ 1모둠 시간이 다 됐어요');
  assert.equal(await t.frame.locator('#timeUpBar').getAttribute('role'), 'alert');
  assert.equal(await t.frame.locator('#timeUpBar').isVisible(), true);
  for (const label of ['1분 더 주고 계속', '처음부터 다시', '닫기']) assert.equal(await t.frame.locator('#timeUpBar button').filter({ hasText: label }).count(), 1, `bar button ${label}`);
  await waitText(t, cardOf(1), '시간 종료');
  assert.equal((await t.frame.locator(startCard(1)).textContent()).trim(), '▶ 1분 더 주고 계속');
  assert.equal(await t.frame.locator(startCard(1)).isDisabled(), false);
  assert.equal((await t.frame.locator(`${cardOf(1)} [data-act="restart"]`).textContent()).trim(), '↺ 처음부터 다시');
  assert.equal(await t.frame.locator(`${cardOf(1)} [data-act="restart"]`).isDisabled(), false);
  assert.match(await t.frame.locator('#feedContainer').textContent(), /⏰ \[1모둠\] 시간이 다 됐어요/);
  assert.equal(await t.frame.locator('#timeleft_1').textContent(), '남은 0:00');
  assert.equal(await t.frame.locator('#timeleft_1').evaluate((el) => el.classList.contains('low')), true, 'red under 30 seconds');
  assert.deepEqual(await stateOf(a, (s) => [s.timeUp, s.running]), [true, false]);
  // key presses no longer move the character (on either screen)
  const frozen = await xOf(a, slotA);
  await hold(a, 'ArrowRight', 600);
  await hold(a, 'ArrowLeft', 600);
  await sleep(300);
  assert.ok(Math.abs((await xOf(a, slotA)) - frozen) < 1, 'Anna does not move after the time is up');
  assert.ok(Math.abs((await xOf(b, slotA)) - frozen) < 1, 'nor on Bom\'s screen');
  // Bom's connection is cut: after he comes back the server sends the pause and then the time-up, the banner is the time-up one
  await b.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  await b.frame.waitForFunction(() => window.__wss.filter((w) => w.readyState === 1).length === 1, null, { timeout: 40000, polling: 200 });
  await waitBanner(b, '⏰ 시간이 다 됐어요!', 40000);
  // a second teacher screen opens while the group is out of time: the bar is there at once, and "닫기" only closes it on that screen
  const t2 = await enterAs('r1', 'teacher');
  await waitText(t2, '#timeUpBar', '⏰ 1모둠 시간이 다 됐어요');
  await t2.frame.click('#tuClose_1');
  await t2.frame.waitForFunction(() => document.getElementById('timeUpBar').hidden, null, { timeout: T, polling: 100 });
  await sleep(600);
  assert.equal(await t2.frame.locator('#timeUpBar').isVisible(), false, 'stays closed');
  assert.equal(await t2.frame.locator(cardOf(1)).textContent().then((x) => x.includes('시간 종료')), true, 'the card still says so');
  assert.equal(await t.frame.locator('#timeUpBar').isVisible(), true, 'the first teacher screen still has its bar');
  await t2.page.close();
  // "1분 더 주고 계속" from the bar: the same board goes on, the banner goes, the bar goes, the character moves again
  const attempt = await stateOf(a, (s) => s.attempt);
  await t.frame.click('#tuGo_1');
  await waitNoBanner(a);
  await waitNoBanner(b);
  await waitText(t, cardOf(1), '진행 중');
  await t.frame.waitForFunction(() => document.getElementById('timeUpBar').hidden, null, { timeout: T, polling: 100 });
  assert.equal(await stateOf(a, (s) => s.attempt), attempt, 'the same attempt goes on');
  assert.deepEqual(await stateOf(a, (s) => [s.timeUp, s.running]), [false, true]);
  const left = secondsOf(await a.frame.locator('#hudTimerLeft').textContent());
  assert.ok(left >= 45 && left <= 61, `about a minute more (${left}s)`);
  assert.ok(Math.abs((await xOf(a, slotA)) - frozen) < 30, 'the board was not reset');
  const before = await xOf(a, slotA);
  await hold(a, 'ArrowLeft', 500);
  await sleep(200);
  assert.ok((await xOf(a, slotA)) < before - 30, 'Anna moves again');
  assert.deepEqual(dialogs, []);
  for (const who of [t, a, b]) assert.deepEqual(who.errors, [], 'no page errors');
  await closeClass(t, a, b);
});

test('browser: taking a student out of a stage: the tag asks first, the student rests (notice, no input), the other student clears alone, "다시 넣기" puts them back; "처음부터 다시" restarts', { skip, timeout: 240000 }, async () => {
  const { t, a, b } = await classOf('r2');
  const status = await t.frame.evaluate(async (m) => (await TgClient.fetch('api/maps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(m) })).status, walkMap('걸어서 탈출 2'));
  assert.equal(status, 201);
  await waitText(t, '#mapInfo', '1개');
  await t.frame.click('#btnStageSet');
  await dialogOpen(t, 'setDlg');
  await t.frame.click('#setAddMap');
  await t.frame.click('#setYes');
  await dialogClosed(t, 'setDlg');
  await waitText(t, '#stageSetInfo', '1단계: (맵) 걸어서 탈출 2');
  await pickGroup(a, 1);
  await pickGroup(b, 1);
  await waitText(t, cardOf(1), '(2명)');
  assert.equal(await t.frame.locator(`${cardOf(1)} [data-act="restart"]`).isDisabled(), true, 'nothing to restart before the start');
  await t.frame.click(startCard(1));
  for (const who of [a, b]) { await waitScreen(who, 'screenGame'); await running(who); await closeHelp(who); }
  const slotA = await slotOf(a);
  const slotB = await slotOf(b);
  const tag = (slot) => t.frame.locator(`${cardOf(1)} [data-act="bench"][data-slot="${slot}"]`);
  // each member with a character is a button
  assert.equal(await t.frame.locator(`${cardOf(1)} [data-act="bench"]`).count(), 2);
  assert.equal((await tag(slotA).textContent()).trim(), '김하늘');
  assert.match(await tag(slotA).getAttribute('aria-label'), /김하늘.*빼기/);
  // keyboard: Tab reaches the tag, Enter opens the question; Escape cancels and nothing is sent
  await tag(slotA).focus();
  await t.page.keyboard.press('Enter');
  await dialogOpen(t);
  assert.equal(await t.frame.locator('#dlgText').textContent(), '「김하늘」을(를) 이번 단계에서 뺄까요? 캐릭터는 흐리게 남고 출구 조건에서 빠져요. 다음 단계에서 다시 함께해요.');
  await t.page.keyboard.press('Escape');
  await dialogClosed(t);
  await sleep(500);
  assert.equal(await a.frame.locator('#benchNotice').isVisible(), false, 'cancelled: nobody rests');
  assert.equal(await t.frame.evaluate(() => document.activeElement && document.activeElement.dataset.slot), String(slotA), 'focus goes back to the tag');
  // confirm
  await tag(slotA).click();
  await dialogOpen(t);
  await t.frame.click('#dlgYes');
  await dialogClosed(t);
  await a.frame.waitForFunction(() => document.getElementById('benchNotice').classList.contains('visible'), null, { timeout: T, polling: 100 });
  assert.equal((await a.frame.locator('#benchNotice').textContent()).trim(), '이번 단계는 쉬어요. 친구들을 응원해 주세요!');
  assert.equal(await stateOf(a, (s) => s.benched), true);
  assert.equal(await b.frame.locator('#benchNotice').isVisible(), false, 'only Anna rests');
  await waitText(t, cardOf(1), '쉬는 중');
  assert.equal(await t.frame.locator(`${cardOf(1)} [data-act="unbench"]`).textContent().then((x) => x.trim()), '다시 넣기');
  assert.equal(await t.frame.locator(`${cardOf(1)} [data-act="bench"]`).count(), 1, 'Bom is still a tag button');
  await waitState(b, (s) => s.world.players.some((p) => p.active === false));
  // her key presses do nothing (Bom's screen is the judge), and her character is drawn faded on her own screen too
  const xr = await xOf(b, slotA);
  await hold(a, 'ArrowRight', 700);
  await sleep(300);
  assert.ok(Math.abs((await xOf(b, slotA)) - xr) < 1, 'a resting student does not move');
  assert.equal(await stateOf(a, (s) => s.world.players.find((p) => p.slot === s.mySlot).active), false);
  // "다시 넣기": she walks again
  await t.frame.click(`${cardOf(1)} [data-act="unbench"]`);
  await a.frame.waitForFunction(() => !document.getElementById('benchNotice').classList.contains('visible'), null, { timeout: T, polling: 100 });
  assert.equal(await stateOf(a, (s) => s.benched), false);
  await waitState(b, (s) => s.world.players.every((p) => p.active === true));
  await waitText(t, cardOf(1), '김하늘');
  assert.equal(await t.frame.locator(`${cardOf(1)} [data-act="bench"]`).count(), 2, 'both are tag buttons again');
  await hold(a, 'ArrowRight', 400);
  await sleep(300);
  assert.ok((await xOf(b, slotA)) > xr + 30, 'Anna walks again after she is put back');
  // out again: now Bom alone walks into the exit and the stage is cleared without her
  await tag(slotA).click();
  await dialogOpen(t);
  await t.frame.click('#dlgYes');
  await dialogClosed(t);
  await a.frame.waitForFunction(() => document.getElementById('benchNotice').classList.contains('visible'), null, { timeout: T, polling: 100 });
  await hold(b, 'ArrowRight', 2200);
  await waitBanner(b, '탈출 성공!');
  await waitBanner(a, '탈출 성공!');
  await waitText(t, cardOf(1), '다음 단계 대기');
  assert.equal(await t.frame.locator(`${cardOf(1)} .history-item`).count(), 1, 'cleared by the one who played');
  // the next stage: everybody plays again (the notice is gone, both are active)
  await t.frame.click(startCard(1));
  for (const who of [a, b]) await waitState(who, (s) => s.running === true && s.attempt === 2);
  assert.equal(await a.frame.locator('#benchNotice').isVisible(), false, 'the next stage brings her back');
  assert.equal(await stateOf(a, (s) => s.benched), false);
  await waitState(b, (s) => s.world.players.length === 2 && s.world.players.every((p) => p.active === true));
  await waitText(t, cardOf(1), '진행 중');
  // "처음부터 다시" on a running card: asks first, then the board starts over (new attempt, characters at the start)
  const startX = await xOf(b, slotA);
  await hold(a, 'ArrowRight', 500);
  await sleep(300);
  assert.ok((await xOf(b, slotA)) > startX + 30, 'Anna has walked away from the start');
  const restart = `${cardOf(1)} [data-act="restart"]`;
  assert.equal(await t.frame.locator(restart).isDisabled(), false);
  await t.frame.click(restart);
  await dialogOpen(t);
  await t.frame.click('#dlgNo');
  await dialogClosed(t);
  await sleep(500);
  assert.equal(await stateOf(a, (s) => s.attempt), 2, 'cancelled: no restart');
  await t.frame.click(restart);
  await dialogOpen(t);
  await t.frame.click('#dlgYes');
  await dialogClosed(t);
  for (const who of [a, b]) await waitState(who, (s) => s.attempt === 3 && s.running === true);
  await waitText(a, '#teacherToast', '처음부터 다시 시작했어요');
  await waitUntil(async () => Math.abs((await xOf(b, slotA)) - startX) < 2, { timeout: T, message: 'Anna is back at the start on Bom\'s screen' });
  assert.ok(Math.abs((await xOf(a, slotA)) - startX) < 2, 'Anna is back at the start on her own screen');
  assert.equal(await t.frame.locator(`${cardOf(1)} .history-item`).count(), 1, 'the earlier clear is kept');
  // the restart is also offered on a paused card
  await t.frame.click(`${cardOf(1)} [data-act="pause"]`);
  await waitText(t, cardOf(1), '일시 정지');
  assert.equal(await t.frame.locator(restart).isDisabled(), false, 'restart is possible while paused');
  assert.deepEqual(dialogs, []);
  for (const who of [t, a, b]) assert.deepEqual(who.errors, [], 'no page errors');
  await closeClass(t, a, b);
});

test('browser: the gateway does not allow downloads (the game does not ask): the screen keeps working, the results can still be copied', { skip, timeout: 180000 }, async () => {
  tempDir = mkdtempSync(join(tmpdir(), 'tg-pico-nodl-'));
  const games = join(tempDir, 'games');
  mkdirSync(games, { recursive: true });
  cpSync(join(ROOT, 'server-games', GAME), join(games, GAME), { recursive: true, filter: (s) => !/[\\/]kit$/.test(s) });
  const gj = join(games, GAME, 'game.json');
  const manifest = JSON.parse(readFileSync(gj, 'utf8'));
  manifest.ui.downloads = false;
  writeFileSync(gj, JSON.stringify(manifest, null, 2));
  const gw2 = await startTestGateway({ serverGamesDir: games, writeDelayMs: 300, intervalMs: 1000 });
  const errorsBefore = consoleErrors.length;
  try {
    const t = await enterAs('n1', 'teacher', 1, gw2);
    const s = await enterAs('n1', 'student', 1, gw2);
    assert.equal(await t.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');
    await waitScreen(s, 'screenLobby');
    await s.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
    await pickGroup(s, 3);
    await t.frame.waitForFunction(() => document.querySelector('.group-card[data-group="3"]')?.textContent.includes('김하늘'), null, { timeout: T });
    await t.frame.getByText('결과 CSV 다운로드').click();
    await dialogOpen(t, 'csvDlg');
    let downloaded = false;
    t.page.on('download', () => { downloaded = true; });
    await t.frame.click('#csvSave');
    await waitText(t, '#csvNote', '복사');
    await sleep(500);
    assert.equal(downloaded, false, 'the browser did not save anything');
    assert.match(await t.frame.locator('#csvText').inputValue(), /3모둠.*김하늘/, 'the text is there to copy');
    await t.frame.click('#csvClose');
    await dialogClosed(t, 'csvDlg');
    // the screen is not broken: other buttons still work, the studio JSON button does not throw
    await t.frame.getByText('▶ 기다리는 모둠 모두 시작').click();
    await waitScreen(s, 'screenGame');
    await t.frame.click('text=맵 커스텀 스튜디오');
    await t.frame.waitForSelector('#btnExportJson');
    await t.frame.click('#btnExportJson');
    await waitText(t, '#notice', 'JSON');
    await t.frame.click('#btnSendToRoom');
    await waitText(t, '#notice', '서버에 보관');
    assert.deepEqual(t.errors, []);
    assert.deepEqual(s.errors, []);
    // what the browser says about the refused download belongs to this test only
    const mine = consoleErrors.splice(errorsBefore);
    assert.deepEqual(mine.filter((m) => !/download|Failed to load resource/i.test(m)), []);
  } finally {
    await gw2.close();
  }
});

/** A stage where a wrong block always stops in a hidden socket (asks "A"): start x=1, block X at 5, the socket at 7, a stopper at 8 against a wall at 9. */
const wrongMap = () => {
  const grid = Array.from({ length: 18 }, (_, r) => Array.from({ length: 32 }, (_, c) => (r === 17 || (r === 16 && c === 9) ? 1 : 0)));
  return {
    title: '틀린 블록', subject: 'CUSTOM', time_limit: 120, grid,
    entities: { playersSpawn: { x: 1, y: 16 }, exitDoor: { x: 20, y: 16 }, switches: [], doors: [], sockets: [{ x: 7, y: 16, token: 'A', hidden: true }], blocks: [{ text: 'X', x: 5, y: 16 }, { text: 'S', x: 8, y: 16 }] },
  };
};

test('browser: the goal line of the built-in stage (words shown in the sockets) is not "완성!" before any block is in', { skip, timeout: 120000 }, async () => {
  const t = await enterAs('g1', 'teacher');
  const a = await enterAs('g1', 'student', 1);
  await t.frame.waitForSelector('.group-card');
  await waitScreen(a, 'screenLobby');
  await a.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  await pickGroup(a, 1);
  await t.frame.click(startCard(1));
  await closeHelp(a);
  await running(a);
  const goal = (await a.frame.locator('#hudQuizGoal').textContent()).trim();
  assert.doesNotMatch(goal, /^완성!/, goal);
  assert.match(goal, /^목표:/);
  assert.match(goal, /5 × 4 = 20/);
});

test('browser: a wrong block pushed into a blank (real key presses) shows the notice without the answer; a problem the server refuses shows its reason in the stage window', { skip, timeout: 180000 }, async () => {
  const t = await enterAs('w2', 'teacher');
  const a = await enterAs('w2', 'student', 1);
  for (const who of [t, a]) who.page.on('dialog', (d) => { dialogs.push(d.message()); d.dismiss(); });
  await t.frame.waitForSelector('.group-card');
  const mapId = await t.frame.evaluate(async (map) => {
    const res = await TgClient.fetch('api/maps', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(map) });
    return (await res.json()).map.id;
  }, wrongMap());
  await t.frame.evaluate((id) => sock.send(JSON.stringify({ event: 'SET_STAGE_SET', stages: [{ mapId: id }] })), mapId);
  await waitText(t, '#stageSetInfo', '틀린 블록');
  await waitScreen(a, 'screenLobby');
  await a.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  await pickGroup(a, 1);
  await t.frame.click(startCard(1));
  await closeHelp(a);
  await running(a);
  assert.equal(await stateOf(a, (s) => s.world.sockets[0].token), '', 'the asked word is not on the student\'s board');
  await hold(a, 'ArrowRight', 2500); // pushes X until the stopper holds it inside the blank
  await waitText(a, '#teacherToast', '「X」은 여기 들어갈 블록이 아니에요', 8000);
  assert.doesNotMatch(await a.frame.locator('#teacherToast').textContent(), /A/, 'the right word is not shown');
  // the stage window shows the server's own refusal (the page's check is switched off here to let a bad problem through)
  await t.frame.click('#btnStageSet');
  await dialogOpen(t, 'setDlg');
  await t.frame.click('#setAddProblem');
  await t.frame.evaluate(() => { window.PicoEngine.parseProblem = () => ({ ok: true, tokens: [{ text: '?', blank: true }], decoys: [], display: '?' }); });
  await t.frame.locator('#setList .set-row').last().locator('.set-problem').fill('가나다라마바사 1');
  await t.frame.waitForFunction(() => !document.getElementById('setYes').disabled, null, { timeout: T });
  await t.frame.click('#setYes');
  await waitText(t, '#setError', '너무 길어요');
  assert.match(await t.frame.locator('#setError').textContent(), /단계 문제: /);
  assert.equal(await t.frame.evaluate(() => document.getElementById('setDlg').hidden), false, 'the window stays open to fix the problem');
  await t.page.keyboard.press('Escape');
  await dialogClosed(t, 'setDlg');
  await waitText(t, '#stageSetInfo', '틀린 블록'); // nothing changed on the server
});

test('browser: the sandbox console shows no storage, modal or other blocked-feature errors, and no page threw', { skip }, async () => {
  const bad = consoleErrors.filter((m) => /localStorage|sessionStorage|storage|modal|alert|confirm|prompt|sandbox|SecurityError|Content Security|Refused to|Blocked|clipboard/i.test(m));
  assert.deepEqual(bad, [], `console errors: ${consoleErrors.join(' | ')}`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
  assert.deepEqual(dialogs, []);
});
