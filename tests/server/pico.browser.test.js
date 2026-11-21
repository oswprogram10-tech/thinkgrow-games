// tg-pico in headless Chrome through the local test gateway: a teacher and three students enter (no name,
// no join code), pick groups, the teacher starts them, a group clears the stage, the results CSV is really
// downloaded, hints and confirmations are windows inside the page, one student's connection is cut and
// comes back (even a clear made while offline is reported), the game server is killed and revived, a map
// from the studio is kept on the server (and through a reopened room), and a gateway that does not allow
// downloads leaves the screen working.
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
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true }
    : { channel: 'chrome', headless: true });
  context = await browser.newContext({ viewport: { width: 1500, height: 800 }, acceptDownloads: true });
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

const T = 30000;
const screenOf = (who) => who.frame.evaluate(() => document.querySelector('.screen.active')?.id);
const waitScreen = (who, id, timeout = T) => who.frame.waitForFunction((i) => document.querySelector('.screen.active')?.id === i, id, { timeout, polling: 100 });
const waitText = (who, selector, text, timeout = T) => who.frame.waitForFunction(([s, t]) => (document.querySelector(s)?.textContent || '').includes(t), [selector, text], { timeout, polling: 100 });
const waitGone = (who, selector, text, timeout = T) => who.frame.waitForFunction(([s, t]) => !(document.querySelector(s)?.textContent || '').includes(t), [selector, text], { timeout, polling: 100 });
const cardOf = (group) => `.group-card[data-group="${group}"]`;
const banner = (who) => who.frame.evaluate(() => (document.getElementById('gameStateBanner').classList.contains('visible') ? document.getElementById('gameStateTitle').textContent : ''));
const waitBanner = (who, title, timeout = T) => who.frame.waitForFunction((t) => document.getElementById('gameStateBanner').classList.contains('visible') && document.getElementById('gameStateTitle').textContent === t, title, { timeout, polling: 100 });
const waitNoBanner = (who, timeout = T) => who.frame.waitForFunction(() => !document.getElementById('gameStateBanner').classList.contains('visible'), null, { timeout, polling: 100 });
const dialogOpen = (who, id = 'dlg') => who.frame.waitForFunction((i) => !document.getElementById(i).hidden, id, { timeout: T, polling: 100 });
const dialogClosed = (who, id = 'dlg') => who.frame.waitForFunction((i) => document.getElementById(i).hidden, id, { timeout: T, polling: 100 });
const pickGroup = async (who, group) => {
  await who.frame.selectOption('#selectGroup', String(group));
  await who.frame.click('#btnEnterRoom');
  await waitScreen(who, 'screenWaiting');
};
/** Put a student's first character into the exit door: the game's own rules clear the stage. */
const reachExit = (who) => who.frame.evaluate(() => {
  const p = engine.players[0];
  p.x = engine.exitDoor.x * engine.CELL_SIZE + 4;
  p.y = engine.exitDoor.y * engine.CELL_SIZE - 10;
  p.vy = 0;
});
const cleared = (who) => who.frame.waitForFunction(() => engine.stageCleared === true, null, { timeout: T, polling: 100 });

let teacher; let anna; let bom; let chan;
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
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});

test('browser: no status polling while the socket is connected (zero HTTP requests from the game pages in steady state); one socket each', { skip, timeout: 60000 }, async () => {
  const from = Date.now();
  await sleep(8000); // the old 3.5 s status poll would show up here, from every student
  const during = requests.filter((r) => r.at >= from && !/^data:|^blob:/.test(r.url) && !r.url.startsWith(gw.appOrigin));
  assert.deepEqual(during.map((r) => `${r.method} ${r.url}`), [], 'the pages make no requests while connected');
  for (const who of [teacher, anna, bom, chan]) {
    assert.equal(await who.frame.evaluate(() => window.__wss.filter((w) => w.readyState === 1).length), 1, 'one WebSocket per screen');
  }
});

test('browser: the teacher starts everybody; a group clears the stage and only that group is marked; the results CSV is really downloaded', { skip, timeout: 180000 }, async () => {
  await teacher.frame.getByText('전체 일괄 시작').click();
  for (const who of [anna, bom, chan]) {
    await waitScreen(who, 'screenGame');
    await who.frame.waitForFunction(() => isStageRunning === true, null, { timeout: T });
  }
  await waitText(teacher, cardOf(1), '진행 중');
  assert.match(await anna.frame.locator('#hudGroupName').textContent(), /1모둠/);
  // the canvas is drawn (the terrain, blocks and players are not the plain background)
  const colors = await anna.frame.evaluate(() => {
    const c = document.getElementById('gameCanvas');
    const px = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    const set = new Set();
    for (let i = 0; i < px.length; i += 4 * 211) set.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    return set.size;
  });
  assert.ok(colors > 4, `the game canvas is drawn (${colors} colours)`);
  await reachExit(anna);
  await cleared(anna);
  await waitText(teacher, cardOf(1), 'Stage 1');
  await waitText(teacher, cardOf(1), '다음 단계 대기');
  await waitText(teacher, '#feedContainer', '[1모둠] Stage 1 클리어');
  assert.equal(await teacher.frame.locator(`${cardOf(2)} .history-item`).count(), 0, 'group 2 has no clear');
  assert.equal(await chan.frame.evaluate(() => engine.stageCleared), false);
  assert.equal(await chan.frame.evaluate(() => isStageRunning), true, 'group 2 goes on playing');
  // CSV: a window inside the page, then a real file
  await teacher.frame.getByText('결과 CSV 다운로드').click();
  await dialogOpen(teacher, 'csvDlg');
  const preview = await teacher.frame.locator('#csvText').inputValue();
  assert.match(preview, /1모둠.*김하늘 \/ 이서준.*Stage 1\(/);
  const download = teacher.page.waitForEvent('download', { timeout: T });
  await teacher.frame.click('#csvSave');
  const file = await download;
  assert.equal(file.suggestedFilename(), 'edupark_class_report.csv');
  const saved = readFileSync(await file.path(), 'utf8');
  assert.ok(saved.startsWith('﻿모둠,과목,단원,조원 명단'), 'with the byte order mark so a spreadsheet reads the Korean');
  assert.match(saved, /1모둠.*김하늘 \/ 이서준/);
  assert.match(saved, /2모둠.*박지우/);
  assert.equal(saved.trim().split('\n').length, 7);
  await teacher.frame.click('#csvClose');
  await dialogClosed(teacher, 'csvDlg');
});

test('browser: hint and confirmations are windows inside the page (no browser dialogs); the hint is cut to 200 characters; opening the door reaches one group', { skip, timeout: 120000 }, async () => {
  await teacher.frame.click(`${cardOf(1)} [data-act="hint"]`);
  await dialogOpen(teacher);
  assert.equal(await teacher.frame.locator('#dlgInput').isVisible(), true);
  await teacher.frame.evaluate(() => { document.getElementById('dlgInput').value = `가${'나'.repeat(400)}`; });
  await teacher.frame.click('#dlgNo'); // cancel: nothing is sent
  await dialogClosed(teacher);
  assert.equal(await bom.frame.locator('#teacherToast').evaluate((el) => el.style.display), '', 'no toast after a cancel');
  await teacher.frame.click(`${cardOf(1)} [data-act="hint"]`);
  await dialogOpen(teacher);
  assert.equal(await teacher.frame.evaluate(() => document.getElementById('dlgInput').maxLength), 200, 'the box itself stops at 200');
  await teacher.frame.fill('#dlgInput', '인간 사다리를 쌓아 보세요');
  await teacher.frame.click('#dlgYes');
  await dialogClosed(teacher);
  await waitText(bom, '#teacherToast', '선생님 힌트: 인간 사다리를 쌓아 보세요');
  assert.equal(await chan.frame.locator('#teacherToast').evaluate((el) => el.style.display), '', 'group 2 got no hint');
  // a hint that is too long even for the box (the page is not the only caller): the server cuts it
  await teacher.frame.evaluate(() => sock.send(JSON.stringify({ event: 'TEACHER_INTERVENE', groupId: 1, action: 'SEND_HINT', message: `가${'나'.repeat(400)}` })));
  await bom.frame.waitForFunction(() => document.getElementById('teacherToast').textContent.startsWith('💡 선생님 힌트: 가나') && Array.from(document.getElementById('teacherToast').textContent).length === Array.from('💡 선생님 힌트: ').length + 200, null, { timeout: T });
  // the door: confirm window, then the group's doors open
  await teacher.frame.click(`${cardOf(1)} [data-act="door"]`);
  await dialogOpen(teacher);
  await teacher.frame.click('#dlgNo');
  await dialogClosed(teacher);
  // The game itself closes a forced-open door again within a few frames (the switch decides every frame):
  // that is how the LAN original behaves, it is reported and not changed. Only the command reaching the
  // right group is checked here.
  const spy = () => { window.__forced = 0; const f = engine.forceOpenDoors.bind(engine); engine.forceOpenDoors = () => { window.__forced += 1; f(); }; };
  await bom.frame.evaluate(spy);
  await chan.frame.evaluate(spy);
  assert.equal(await bom.frame.evaluate(() => window.__forced), 0, 'cancelled: no door command was sent');
  await teacher.frame.click(`${cardOf(1)} [data-act="door"]`);
  await dialogOpen(teacher);
  await teacher.frame.click('#dlgYes');
  await bom.frame.waitForFunction(() => window.__forced === 1, null, { timeout: T });
  await waitText(bom, '#teacherToast', '문을 열어주었습니다');
  await sleep(500);
  assert.equal(await chan.frame.evaluate(() => window.__forced), 0, 'the other group got no door command');
  assert.deepEqual(dialogs, [], 'no alert, confirm or prompt reached the browser');
});

test('browser: one student\'s connection is cut; the screen keeps its game, comes back by itself, and a clear made while offline is reported', { skip, timeout: 120000 }, async () => {
  await chan.frame.evaluate(() => { engine.players[0].x = 400; });
  await chan.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  await waitText(teacher, cardOf(2), '접속자 없음');
  await waitText(chan, '#picoServerStatusText', '끊겼', 5000).catch(() => {}); // the lobby text is hidden; only the state matters
  await chan.frame.waitForFunction(() => !sock.isOpen, null, { timeout: T });
  assert.equal(await screenOf(chan), 'screenGame', 'the screen keeps the game');
  assert.equal(await chan.frame.evaluate(() => Math.round(engine.players[0].x)), 400, 'the character did not move');
  // a clear while offline
  await reachExit(chan);
  await cleared(chan);
  assert.equal(await chan.frame.evaluate(() => pendingClear), true);
  await waitText(teacher, cardOf(2), '박지우', 30000); // back (the first retry is after 1 s)
  await waitText(teacher, cardOf(2), 'Stage 1');
  await chan.frame.waitForFunction(() => pendingClear === false, null, { timeout: T });
  await waitText(teacher, cardOf(2), '다음 단계 대기');
  assert.equal(await screenOf(chan), 'screenGame');
  assert.equal(await chan.frame.evaluate(() => window.__wss.filter((w) => w.readyState === 1).length), 1);
});

test('browser: pause and continue; ending a group needs a confirmation; the ended group is closed and cannot be joined', { skip, timeout: 180000 }, async () => {
  await teacher.frame.getByText('전체 일괄 시작').click(); // group 1 -> stage 2, group 2 -> stage 2
  await waitText(teacher, cardOf(1), '진행 중');
  await anna.frame.waitForFunction(() => isStageRunning === true && currentStage === 2, null, { timeout: T });
  await teacher.frame.click(`${cardOf(1)} [data-act="pause"]`);
  await waitBanner(anna, '일시 정지');
  await waitBanner(bom, '일시 정지');
  assert.equal(await banner(chan), '', 'group 2 is not paused');
  await waitText(teacher, cardOf(1), '일시 정지');
  await teacher.frame.click(`${cardOf(1)} [data-act="start"]`); // "계속"
  await waitNoBanner(anna);
  assert.equal(await anna.frame.evaluate(() => isStageRunning), true);
  // end group 1: cancel first
  await teacher.frame.click(`${cardOf(1)} [data-act="end"]`);
  await dialogOpen(teacher);
  await teacher.frame.click('#dlgNo');
  await dialogClosed(teacher);
  assert.equal(await banner(anna), '', 'cancelled: nothing ended');
  await teacher.frame.click(`${cardOf(1)} [data-act="end"]`);
  await dialogOpen(teacher);
  assert.doesNotMatch(await teacher.frame.locator('#dlgText').textContent(), /접속 코드/);
  await teacher.frame.click('#dlgYes');
  await waitBanner(anna, '게임 종료');
  await waitBanner(bom, '게임 종료');
  assert.doesNotMatch(await anna.frame.locator('#gameStateMessage').textContent(), /코드/);
  await waitText(teacher, cardOf(1), '종료됨');
  assert.equal(await teacher.frame.locator(`${cardOf(1)} [data-act="start"]`).isDisabled(), true, 'an ended group cannot be started');
  assert.equal(await banner(chan), '', 'group 2 is not ended');
  assert.equal(await chan.frame.evaluate(() => isStageRunning), true);
  assert.deepEqual(dialogs, []);
});

const savedCount = (n) => teacher.frame.waitForFunction((c) => document.querySelectorAll('#savedMaps .saved-row').length === c, n, { timeout: T, polling: 100 });

test('browser: the studio sends a map to the server (it is kept); JSON is downloaded; a map that is too big is refused with a reason; no clipboard or alert', { skip, timeout: 120000 }, async () => {
  await teacher.frame.click('text=맵 커스텀 스튜디오');
  await teacher.frame.waitForSelector('#btnSendToRoom');
  assert.equal(await teacher.frame.locator('#btnShareCode').count(), 0, 'the share-code button is gone');
  await savedCount(0);
  const download = teacher.page.waitForEvent('download', { timeout: T });
  await teacher.frame.click('#btnExportJson');
  const file = await download;
  assert.match(file.suggestedFilename(), /^edupark_stage_\d+\.json$/);
  const json = JSON.parse(readFileSync(await file.path(), 'utf8'));
  assert.equal(json.grid.length, 18);
  assert.equal(json.entities.playersSpawn.x, 3);
  // paint over the grid with a tool that adds things: one per cell
  await teacher.frame.click('[data-tool="PLACE_BLOCK"]');
  const box = await teacher.frame.locator('#editorCanvas').boundingBox();
  const at = (c, r) => ({ x: box.x + c * 30 + 15, y: box.y + r * 30 + 15 });
  await teacher.page.mouse.move(at(2, 2).x, at(2, 2).y);
  await teacher.page.mouse.down();
  for (let i = 0; i < 6; i += 1) { await teacher.page.mouse.move(at(2 + i, 2).x, at(2 + i, 2).y, { steps: 4 }); }
  await teacher.page.mouse.up();
  const blocks = await teacher.frame.evaluate(() => entities.blocks.length);
  assert.equal(blocks, 5 + 6, 'dragging over six cells adds six blocks, not dozens');
  await teacher.frame.fill('#mapTitleInput', '곱셈 공장 2');
  await teacher.frame.click('#btnSendToRoom');
  await savedCount(1);
  await waitText(teacher, '#notice', '서버에 보관');
  // the same title again replaces
  await teacher.frame.click('#btnSendToRoom');
  await waitText(teacher, '#notice', '바꿔');
  await savedCount(1);
  // a map the server refuses: 129 blocks
  await teacher.frame.evaluate(() => { entities.blocks = Array.from({ length: 129 }, (_, i) => ({ text: 'x', x: i % 32, y: 2 + Math.floor(i / 32), heavy: false })); });
  await teacher.frame.fill('#mapTitleInput', '너무 많은 블록');
  await teacher.frame.click('#btnSendToRoom');
  await waitText(teacher, '#notice', '너무 많습니다');
  assert.equal(await teacher.frame.locator('#notice.error').count(), 1);
  await savedCount(1);
  // load it back
  await teacher.frame.click('#savedMaps .saved-row button:has-text("불러오기")');
  await waitText(teacher, '#notice', '불러왔어요');
  assert.equal(await teacher.frame.evaluate(() => entities.blocks.length), 11);
  assert.equal(await teacher.frame.inputValue('#mapTitleInput'), '곱셈 공장 2');
  // back to the dashboard: it knows about the map
  await teacher.frame.click('#backLink');
  await waitText(teacher, '#mapInfo', '1개');
  assert.equal(await teacher.frame.locator('.group-card').count(), 6);
  assert.deepEqual(dialogs, []);
});

test('browser: kill the game server; the screens reconnect by themselves after it is back, and the groups, the progress, the map and the running game come back', { skip, timeout: 180000 }, async () => {
  const panel = await launcher('c1');
  const file = gw.keeper.file(GAME, 'c1');
  await chan.frame.evaluate(() => { engine.players[0].x = 520; });
  await waitUntil(() => {
    if (!existsSync(file)) return false;
    const data = JSON.parse(readFileSync(file, 'utf8')).state.data;
    return data.maps.length === 1 && data.groups[1].isClosed === true && data.groups[2].isStarted === true;
  }, { message: 'the saved copy has the map and the groups', timeout: 20000 });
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
  await waitText(teacher, cardOf(2), 'Stage 2');
  await waitText(teacher, '#mapInfo', '1개');
  assert.equal(gw.runners.get(GAME).starts, 2);
  assert.equal(await screenOf(chan), 'screenGame');
  assert.equal(await chan.frame.evaluate(() => isStageRunning), true, 'chan is still in the game');
  assert.equal(await chan.frame.evaluate(() => Math.round(engine.players[0].x)), 520, 'the screen kept its game state');
  // the ended students stay ended
  assert.equal(await banner(anna), '게임 종료');
  assert.equal(await banner(bom), '게임 종료');
  assert.equal(await teacher.frame.locator(`${cardOf(1)} [data-act="start"]`).isDisabled(), true);
});

test('browser: reopening the room starts a new run: the students are back at the group list, everything of the run is empty, the map stays', { skip, timeout: 180000 }, async () => {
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
  await waitText(teacher, '#mapInfo', '1개');
  // and a new run can be played: the old group 1 is open again
  await anna.frame.waitForFunction(() => !document.getElementById('btnEnterRoom').disabled, null, { timeout: T });
  await pickGroup(anna, 1);
  await pickGroup(bom, 1);
  await teacher.frame.click(`${cardOf(1)} [data-act="start"]`);
  for (const who of [anna, bom]) {
    await waitScreen(who, 'screenGame');
    await who.frame.waitForFunction(() => isStageRunning === true && currentStage === 1, null, { timeout: T });
    assert.equal(await who.frame.evaluate(() => engine.stageCleared), false, 'a fresh stage');
  }
  // the map is still there for the studio
  await teacher.frame.click('text=맵 커스텀 스튜디오');
  await teacher.frame.waitForSelector('#btnSendToRoom');
  await savedCount(1);
  await teacher.frame.click('#savedMaps .saved-row button:has-text("지우기")');
  await waitText(teacher, '#notice', '한 번 더');
  await savedCount(1);
  await teacher.frame.click('#savedMaps .saved-row button:has-text("지우기")');
  await savedCount(0);
  await teacher.frame.click('#backLink');
  await waitText(teacher, '#mapInfo', '');
  await teacher.frame.waitForFunction(() => document.getElementById('mapInfo').textContent === '', null, { timeout: T });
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
    await t.frame.getByText('전체 일괄 시작').click();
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

test('browser: the sandbox console shows no storage, modal or other blocked-feature errors, and no page threw', { skip }, async () => {
  const bad = consoleErrors.filter((m) => /localStorage|sessionStorage|storage|modal|alert|confirm|prompt|sandbox|SecurityError|Content Security|Refused to|Blocked|clipboard/i.test(m));
  assert.deepEqual(bad, [], `console errors: ${consoleErrors.join(' | ')}`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
  assert.deepEqual(dialogs, []);
});
