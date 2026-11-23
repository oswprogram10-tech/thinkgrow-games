// tg-edu-runner-3d in headless Chrome through the local test gateway: a teacher and three students
// enter (no login, no name, no room code, no sessionStorage), the 3D track is really drawn, the teacher
// makes a map and opens a lesson, the students run it to the end (autopilot on the game's own keys, the
// server's rules decide the rest), the dashboard and the CSV show the result, one student's connection is cut
// and comes back, the game server is killed and revived, practice mode goes and comes back in the same
// window, and Socket.IO connects by WebSocket (and by polling when WebSocket is blocked).
// Needs Playwright (NODE_PATH) and Chrome (TEST_BROWSER_EXECUTABLE), and `npm ci --ignore-scripts` in
// server-games/tg-edu-runner-3d (the gateway puts its node_modules on NODE_PATH). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sleep, startTestGateway, waitUntil } from './helpers.js';

const installed = existsSync(join(ROOT, 'server-games', 'tg-edu-runner-3d', 'node_modules', 'socket.io'));
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : !installed ? 'run "npm ci --ignore-scripts" in server-games/tg-edu-runner-3d first' : false;
const GAME = 'tg-edu-runner-3d';
const WAIT = 60000;

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}

let browser;
let gw;
let context;
let blocked; // a second browser context where WebSocket cannot be opened
const launchers = new Map();
const consoleErrors = [];
const requests = [];

// Remember every WebSocket a game page opens (to cut one, and to count them).
const TRACK_WS = () => {
  const W = window.WebSocket;
  window.__wss = [];
  window.WebSocket = class extends W { constructor(...a) { super(...a); window.__wss.push(this); } };
};
// A page that cannot open a WebSocket at all (a school network that blocks it).
const NO_WS = () => {
  window.__wss = [];
  // the connection is refused on its way (what a proxy that drops the upgrade looks like): error, then close
  window.WebSocket = class {
    constructor() { setTimeout(() => { this.onerror && this.onerror(new Event('error')); this.onclose && this.onclose({ code: 1006, reason: 'blocked' }); }, 20); }
    send() {}
    close() {}
  };
};

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true, args }
    : { channel: 'chrome', headless: true, args });
  context = await browser.newContext({ viewport: { width: 480, height: 340 }, acceptDownloads: true });
  context.setDefaultTimeout(90000); // this PC often runs other tests at the same time: wait for a condition, not for a short time
  await context.addInitScript(TRACK_WS);
  context.on('request', (r) => requests.push({ at: Date.now(), url: r.url(), method: r.method() }));
  blocked = await browser.newContext({ viewport: { width: 480, height: 340 } });
  blocked.setDefaultTimeout(90000);
  await blocked.addInitScript(NO_WS);
  blocked.on('request', (r) => requests.push({ at: Date.now(), url: r.url(), method: r.method(), blocked: true }));
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  await browser?.close();
  await gw?.close();
});

async function launcher(ctx, klass) {
  const key = `${ctx === blocked ? 'b' : 'a'}/${klass}`;
  let page = launchers.get(key);
  if (!page) { page = await ctx.newPage(); launchers.set(key, page); }
  await page.goto(`${gw.appOrigin}/?game=${GAME}&class=${klass}&students=3`);
  return page;
}

async function enterAs(klass, role, student = 1, ctx = context) {
  const panel = await launcher(ctx, klass);
  const popup = ctx.waitForEvent('page');
  await panel.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`);
  const page = await popup;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('dialog', (d) => { errors.push(`dialog: ${d.message()}`); d.dismiss(); });
  const handle = await page.waitForSelector('iframe');
  const frame = await handle.contentFrame();
  assert.ok(frame, 'game frame');
  return { page, frame, errors, role, klass, name: student };
}

const overlayText = (who) => who.frame.evaluate(() => { const o = document.getElementById('overlay'); return o && getComputedStyle(o).display !== 'none' ? o.textContent : ''; });
const waitOverlay = (who, re, timeout = WAIT) => who.frame.waitForFunction((src) => { const o = document.getElementById('overlay'); return !!o && getComputedStyle(o).display !== 'none' && new RegExp(src).test(o.textContent); }, re.source, { timeout, polling: 100 });
const diag = (who) => who.frame.evaluate(() => import('./js/game.js').then((m) => m.__thinkgrowDiagnostics()));
// Texts are compared without any white space (flex items put line breaks where JSX has none).
const flat = (text) => text.replace(/\s+/g, '');
const frameText = async (who) => flat(await who.frame.locator('body').innerText());
const waitText = (who, text, timeout = WAIT) => who.frame.waitForFunction((t) => (document.body?.innerText || '').replace(/\s+/g, '').includes(t), flat(text), { timeout, polling: 100 });
const waitNoText = (who, text, timeout = WAIT) => who.frame.waitForFunction((t) => !(document.body?.innerText || '').replace(/\s+/g, '').includes(t), flat(text), { timeout, polling: 100 });
/** The student runs on its own: keeps pressing one lane key (left = O, right = X). */
const autopilot = (who, key) => who.frame.evaluate((k) => {
  clearInterval(window.__auto);
  window.__auto = setInterval(() => dispatchEvent(new KeyboardEvent('keydown', { key: k })), 60);
}, key);
const startOverlayGone = (who) => who.frame.waitForFunction(() => { const o = document.getElementById('overlay'); return !o || getComputedStyle(o).display === 'none'; }, null, { timeout: WAIT });

let teacher; let anna; let bom; let chan;

test('browser: entering is automatic (no login, no name, no code); the 3D track is drawn; sandbox flags follow game.json', { skip, timeout: 420000 }, async () => {
  teacher = await enterAs('c1', 'teacher');
  anna = await enterAs('c1', 'student', 1);
  bom = await enterAs('c1', 'student', 2);
  chan = await enterAs('c1', 'student', 3);
  assert.equal(await teacher.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms allow-downloads');
  assert.equal(await teacher.page.locator('iframe').getAttribute('allow'), 'fullscreen');
  for (const who of [anna, bom, chan]) {
    assert.equal(await who.page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms allow-downloads', 'no pointer lock is asked for');
    assert.equal(await who.frame.locator('input').count(), 0, 'no name or code inputs');
    await waitOverlay(who, /선생님이 수업을 만들 때까지/);
    assert.match(await overlayText(who), /김하늘|이서준|박지우/, 'the name comes from the identity');
  }
  // the teacher: no login, no register form, the library with the 2 samples
  await waitText(teacher, '내 퀴즈 보관함');
  const text = await frameText(teacher);
  assert.doesNotMatch(text, /로그인|회원가입|비밀번호|이메일|로그아웃|QR|입장코드/);
  assert.match(text, /지구와달탐험/);
  assert.match(text, /홀수와짝수챌린지/);
  assert.match(flat(await teacher.frame.evaluate(() => document.body.textContent)), /김은지선생님/, 'the name is the gateway\'s');
  assert.doesNotMatch(text, /중등|고등/);
  // 3D: a WebGL context exists and the picture holds more than the plain background
  const drawn = await anna.frame.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => {
    const canvas = document.getElementById('c');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const copy = document.createElement('canvas');
    copy.width = canvas.width; copy.height = canvas.height;
    copy.getContext('2d').drawImage(canvas, 0, 0);
    const px = copy.getContext('2d').getImageData(0, 0, copy.width, copy.height).data;
    const colors = new Set();
    for (let i = 0; i < px.length; i += 4 * 61) colors.add((px[i] << 16) | (px[i + 1] << 8) | px[i + 2]);
    resolve({ webgl: !!gl && !gl.isContextLost(), width: canvas.width, height: canvas.height, colors: colors.size });
  })));
  assert.equal(drawn.webgl, true, 'WebGL works in headless Chrome');
  assert.ok(drawn.width > 100 && drawn.height > 100);
  assert.ok(drawn.colors > 12, `the canvas is not empty: ${drawn.colors} different colours`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors, [], 'no page errors');
});

test('browser: steady state: one WebSocket per page, no polling, no status requests, and the connection survives 14 seconds of silence', { skip, timeout: 420000 }, async () => {
  const from = Date.now();
  await sleep(14000); // longer than the 10 s idle timeout the local gateway puts on its upstream socket
  const during = requests.filter((r) => r.at >= from && !r.blocked && !/^data:|^blob:/.test(r.url) && !r.url.startsWith(gw.appOrigin));
  assert.deepEqual(during.map((r) => `${r.method} ${r.url}`), [], 'the pages make no requests while connected');
  for (const who of [anna, bom, chan]) { // (the teacher has no connection while it only looks at the library)
    const wss = await who.frame.evaluate(() => ({ made: window.__wss.length, open: window.__wss.filter((w) => w.readyState === 1).length }));
    assert.deepEqual(wss, { made: 1, open: 1 }, `${who.role} ${who.name}: one WebSocket, never reconnected`);
  }
  const socketRequests = requests.filter((r) => !r.blocked && r.url.includes('/socket.io/'));
  assert.deepEqual(socketRequests.filter((r) => r.url.includes('transport=polling')), [], 'no polling: WebSocket is used from the first message');
});

test('browser: the teacher makes a map (a confirm without browser dialogs), opens a lesson, the students come in; fullscreen does not fail', { skip, timeout: 420000 }, async () => {
  await teacher.frame.getByRole('button', { name: /퀴즈 만들기/ }).first().click();
  await teacher.frame.getByPlaceholder(/지구와 달 형성평가/).fill('시험 달리기');
  await teacher.frame.getByPlaceholder(/단원 마무리 5분/).fill('브라우저 시험');
  // the info fields are there (title, description, grade, subject, license, tags, allow fork)
  await teacher.frame.locator('select:has(option[value="초등 5~6학년"])').selectOption('초등 5~6학년');
  await teacher.frame.locator('select:has(option[value="과학"])').selectOption('과학');
  await teacher.frame.getByPlaceholder('지구와달, 형성평가').fill('시험, 달리기');
  assert.equal(await teacher.frame.getByText('이 학급의 다른 선생님이 복제해 고칠 수 있게 허용').count(), 1);
  assert.equal(await teacher.frame.getByText(/저작권 서약|허브에 발행|공개 발행/).count(), 0, 'the public switch and the pledge are hidden');
  // short and fast: 1 question, FAST, 5 s per gate, hearts unlimited
  await teacher.frame.locator('input[type=range]').fill('5');
  await teacher.frame.locator('select:has(option[value="FAST"])').selectOption('FAST');
  await teacher.frame.locator('select:has(option[value="5"])').selectOption('0');
  await teacher.frame.locator('button[title="삭제"]').last().click();
  await teacher.frame.locator('button[title="삭제"]').last().click();
  await teacher.frame.getByRole('button', { name: '저장' }).click();
  await waitText(teacher, '퀴즈 세트 편집'); // the heading changes once the server has saved (a toast would be gone in 2 seconds)
  // template download works (allow-downloads) and the CSV is real
  const dl = teacher.page.waitForEvent('download');
  await teacher.frame.getByRole('button', { name: /양식 받기/ }).click();
  const template = await dl;
  assert.equal(template.suggestedFilename(), 'edurun-ox-template.csv', 'an ASCII name (a Korean one came out as "download" in Chrome 153)');
  assert.match(readFileSync(await template.path(), 'utf8'), /"지문","정답\(O 또는 X\)"/);
  // library: the map is mine, the samples can be forked, deleting asks inside the page
  await teacher.frame.getByRole('button', { name: /내 보관함/ }).first().click();
  await waitText(teacher, '시험 달리기');
  const card = teacher.frame.locator('.card', { hasText: '시험 달리기' }).filter({ has: teacher.frame.getByRole('button', { name: /즉시 방 만들기/ }) }).last();
  assert.equal(await card.getByTitle('삭제').count(), 1);
  const sampleCard = teacher.frame.locator('.card', { hasText: '지구와 달 탐험' }).filter({ has: teacher.frame.getByRole('button', { name: /즉시 방 만들기/ }) }).last();
  assert.equal(await sampleCard.getByTitle('삭제').count(), 0, 'a sample cannot be deleted, only forked');
  await sampleCard.getByRole('button', { name: /복제/ }).click();
  await waitText(teacher, '지구와 달 탐험 (복사본)', 10000);
  const copy = teacher.frame.locator('.card', { hasText: '지구와 달 탐험 (복사본)' }).last();
  await copy.getByTitle('삭제').click();
  await teacher.frame.getByRole('alertdialog').waitFor();
  await teacher.frame.getByRole('alertdialog').getByRole('button', { name: '취소' }).click();
  assert.equal(await teacher.frame.locator('.card', { hasText: '지구와 달 탐험 (복사본)' }).filter({ has: teacher.frame.getByRole('button', { name: /즉시 방 만들기/ }) }).count(), 1, 'cancelled: the copy stays');
  await copy.getByTitle('삭제').click();
  await teacher.frame.getByRole('alertdialog').getByRole('button', { name: '삭제' }).click();
  await waitNoText(teacher, '지구와 달 탐험 (복사본)');
  // open the lesson
  await card.getByRole('button', { name: /즉시 방 만들기/ }).click();
  await waitText(teacher, '교실 대기실');
  const lobby = await frameText(teacher);
  assert.doesNotMatch(lobby, /QR|6자리|입장코드|코드복사|localhost|127\.0\.0\.1/);
  await teacher.frame.getByRole('button', { name: /전체 화면/ }).click();
  for (const who of [anna, bom, chan]) await waitOverlay(who, /대기실 입장 완료/);
  await waitText(teacher, '현재 접속한 학생(3명');
  for (const n of ['김하늘', '이서준', '박지우']) assert.ok((await frameText(teacher)).includes(n), `${n} is in the lobby`);
  assert.deepEqual(teacher.errors.filter((e) => !/Permissions check failed|fullscreen/i.test(e)), [], 'fullscreen (granted or refused) is no page error');
});

test('browser: the lesson is played to the end by 3 students; one connection is cut and comes back; the dashboard shows the result', { skip, timeout: 420000 }, async () => {
  await teacher.frame.getByRole('button', { name: /게임 시작/ }).click();
  for (const who of [anna, bom, chan]) await who.frame.waitForFunction(() => document.getElementById('countdown').style.display === 'block' || !!document.getElementById('hScore'), null, { timeout: 20000 });
  await autopilot(anna, 'ArrowLeft'); // O: right
  await autopilot(bom, 'ArrowLeft');
  await autopilot(chan, 'ArrowRight'); // X: wrong
  for (const who of [anna, bom, chan]) await waitFor(async () => (await diag(who))?.state === 'run', 'running', 30000);
  await waitText(teacher, '실시간 레이스 중');
  // cut chan's WebSocket in the middle of the run: the page says so, reconnects by itself and goes on
  await waitFor(async () => (await diag(chan)).d > 20, 'chan is running', 60000);
  await chan.frame.evaluate(() => window.__wss[window.__wss.length - 1].close());
  await waitOverlay(chan, /연결이 끊겼습니다/, 20000).catch(() => {}); // it may be back before we look
  await waitFor(async () => (await chan.frame.evaluate(() => window.__wss.length)) === 2, 'chan reconnected (second WebSocket)', 30000);
  for (const who of [anna, bom, chan]) await waitOverlay(who, /레이스 완주!/, 120000);
  assert.match(await overlayText(anna), /정답 1 \/ 1/);
  assert.match(await overlayText(chan), /정답 0 \/ 1/);
  assert.match(await overlayText(chan), /교사 관제 화면에 현재까지의 기록이 집계되었습니다/);
  assert.equal(await anna.frame.locator('#overlay a').count(), 0, 'no way back to a join screen');
  // the dashboard: 3 finished, the question rate 67%, the scores are the server's
  await waitText(teacher, '완주: 3명 (100%)');
  const board = await frameText(teacher);
  assert.match(board, /67%\(2\/3명\)/);
  const rows = await teacher.frame.locator('tbody tr').allInnerTexts();
  assert.equal(rows.length, 3);
  assert.ok(rows.every((r) => /완주/.test(r)));
  const scoreOf = (name) => Number(rows.find((r) => r.includes(name)).split('\t').map((c) => c.trim()).filter(Boolean).at(-2));
  assert.ok(scoreOf('김하늘') >= 120, 'a right answer gives at least 120');
  assert.ok(scoreOf('박지우') < scoreOf('김하늘'), 'a wrong answer scores less');
  // CSV: the report is a real download
  const dl = teacher.page.waitForEvent('download');
  await teacher.frame.getByRole('button', { name: /성적표 내려받기/ }).click();
  const csv = await dl;
  assert.match(csv.suggestedFilename(), /^edurun-results-\d{4}-\d{2}-\d{2}\.csv$/);
  const content = readFileSync(await csv.path(), 'utf8');
  assert.match(content, /순위.*닉네임.*획득 점수/);
  for (const n of ['김하늘', '이서준', '박지우']) assert.ok(content.includes(n), `${n} in the CSV`);
  assert.match(content, /완주/);
});

/** Poll until fn() answers true; any other answer is remembered and shown if the wait runs out. */
async function waitFor(fn, message, timeout = WAIT) {
  let last = 'no answer yet';
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { last = await fn(); if (last === true) return; } catch (err) { last = 'threw: ' + String(err.message).slice(0, 160); }
    await sleep(150);
  }
  throw new Error('timed out waiting for ' + message + '; the last answer was ' + JSON.stringify(last));
}

test('browser: the lesson end: results survive a teacher reload; the server is killed and revived and the screens come back with the progress', { skip, timeout: 420000 }, async () => {
  // the teacher ends the lesson: an in-page confirmation (no confirm())
  await teacher.frame.getByRole('button', { name: /게임 강제 종료/ }).click();
  await teacher.frame.getByRole('alertdialog').getByRole('button', { name: '종료' }).click();
  await waitText(teacher, '수업 종료됨');
  // reload: the library offers the finished lesson, the dashboard comes back
  await teacher.frame.evaluate(() => location.reload()); // the game page only (the run page was opened by a one-time ticket that is valid for 5 minutes)
  await teacher.frame.getByRole('button', { name: /결과 보기/ }).click();
  await waitText(teacher, '완주: 3명 (100%)');
  // wait for the saved copy to hold the lesson, then kill
  const panel = await launcher(context, 'c1');
  const file = gw.keeper.file(GAME, 'c1');
  await waitUntil(() => existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).state.data.players.length === 3, { message: 'the saved copy has the players', timeout: 15000 });
  await panel.click('#kill', { noWaitAfter: true });
  await panel.waitForSelector('#server-status:has-text("killed")');
  await waitText(teacher, '연결이 끊겼습니다');
  await sleep(1500);
  await panel.click('#revive', { noWaitAfter: true });
  await panel.waitForSelector('#server-status:has-text("running")');
  await waitNoText(teacher, '연결이 끊겼습니다', 40000);
  await waitText(teacher, '완주: 3명 (100%)');
  assert.equal(gw.runners.get(GAME).starts, 2);
  for (const who of [anna, bom, chan]) await waitOverlay(who, /레이스 완주!/, 40000);
  assert.match(await overlayText(anna), /정답 1 \/ 1/, 'a student that comes back to the server sees the same result');
  assert.ok((await frameText(teacher)).includes('67%(2/3명)'));
  // the maps are back too
  await teacher.frame.getByRole('button', { name: /내 보관함/ }).first().click();
  await waitText(teacher, '시험 달리기');
});

test('browser: practice mode goes to play.html in the same window and comes back by the teacher page link', { skip, timeout: 420000 }, async () => {
  const pagesBefore = context.pages().length;
  const card = teacher.frame.locator('.card', { hasText: '시험 달리기' }).filter({ has: teacher.frame.getByRole('button', { name: /즉시 방 만들기/ }) }).last();
  await card.getByRole('button', { name: /연습/ }).click();
  await teacher.frame.waitForFunction(() => /play\.html\?map=/.test(location.href), null, { timeout: 15000 });
  assert.equal(context.pages().length, pagesBefore, 'no new window');
  await waitOverlay(teacher, /연습 모드/);
  assert.equal(await teacher.frame.locator('#overlay a').count(), 1, 'the teacher gets the way back');
  // the practice run itself
  await teacher.page.bringToFront(); // this page is one of many windows of a busy browser
  let clicks = 0;
  await waitFor(async () => {
    const d = await diag(teacher);
    if (d?.state === 'run') return true;
    if (!d && clicks < 6 && /게임 시작/.test(await overlayText(teacher))) { clicks += 1; await teacher.frame.click('#st', { timeout: 10000 }); } // (the first click can be lost while the page is still busy compiling its shaders)
    return [d, clicks, await overlayText(teacher), teacher.errors];
  }, 'practice run', 90000);
  // and the way back: the link of the start screen (same window again)
  await teacher.frame.evaluate(() => { location.href = window.TgClient.url('play.html?map=' + new URLSearchParams(location.search).get('map')); });
  await waitOverlay(teacher, /연습 모드/);
  await teacher.frame.click('#overlay a');
  await waitText(teacher, '내 퀴즈 보관함', 15000).catch(async (e) => { throw new Error(`${e.message}; the page shows: ${(await teacher.frame.locator('body').innerText().catch((x) => x.message)).slice(0, 300)} at ${teacher.frame.url().slice(-50)}`); });
  assert.equal(context.pages().length, pagesBefore, 'still no new window');
  // a student cannot practise or read maps
  const refused = await anna.frame.evaluate(() => window.TgClient.fetch('api/maps').then((r) => r.status));
  assert.equal(refused, 403);
});

test('browser: when WebSocket cannot be opened Socket.IO works by polling (teacher and student in a lesson)', { skip, timeout: 420000 }, async () => {
  const t = await enterAs('p1', 'teacher', 1, blocked);
  const s = await enterAs('p1', 'student', 1, blocked);
  await waitText(t, '내 퀴즈 보관함');
  await waitOverlay(s, /선생님이 수업을 만들 때까지/);
  const card = t.frame.locator('.card', { hasText: '홀수와 짝수 챌린지' }).filter({ has: t.frame.getByRole('button', { name: /즉시 방 만들기/ }) }).last();
  await card.getByRole('button', { name: /즉시 방 만들기/ }).click();
  await waitText(t, '현재 접속한 학생(1명');
  await waitOverlay(s, /대기실 입장 완료/);
  await t.frame.getByRole('button', { name: /게임 시작/ }).click();
  await waitFor(async () => ['wait', 'run'].includes((await diag(s))?.state), 'the student got the start by polling', 30000);
  const mine = requests.filter((r) => r.blocked && r.url.includes('/socket.io/'));
  assert.ok(mine.some((r) => r.url.includes('transport=polling')), 'polling requests were made');
  assert.equal(mine.some((r) => r.url.includes('transport=websocket')), false, 'no WebSocket request');
  assert.deepEqual(await s.frame.evaluate(() => window.__wss.length), 0);
  assert.deepEqual(t.errors.concat(s.errors), []);
});

test('browser: the sandbox console shows no storage, modal, CSP or other blocked-feature errors', { skip }, async () => {
  // While the game server is killed (and the gateway answers 502 without CORS headers) a page's reconnect attempts show up as CORS / WebSocket failures: that is the kill, not a blocked feature.
  const bad = consoleErrors.filter((m) => /localStorage|sessionStorage|storage|modal|alert|confirm|sandbox|SecurityError|Content Security|Refused to|Blocked/i.test(m) && !/CORS policy|WebSocket connection to/.test(m));
  assert.deepEqual(bad, [], `console errors: ${consoleErrors.join(' | ')}`);
  for (const who of [teacher, anna, bom, chan]) assert.deepEqual(who.errors.filter((e) => !/Permissions check failed|fullscreen/i.test(e)), [], 'no page errors');
});
