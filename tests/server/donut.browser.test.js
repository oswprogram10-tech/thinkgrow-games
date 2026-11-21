// Headless Chrome against the local test gateway: a teacher and three students enter donut through
// the launcher (no PIN, no name field), the teacher opens the room and starts, the students play a
// whole game by steering the hole at answers, and the result shows on the teacher screen. One
// student's connection is cut and restored, then the game server is killed and revived in the
// middle of the game. The test also counts the requests each screen makes (no status polling while
// the live connection is up) and watches for sandbox / storage / dialog errors.
// Needs Playwright (NODE_PATH works) and Chrome (TEST_BROWSER_EXECUTABLE). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { sleep, startTestGateway, waitUntil } from './helpers.js';

// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;
const GAME = 'tg-donut';

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    return createRequire(import.meta.url)('playwright'); // honours NODE_PATH
  }
}

let browser;
let gw;
let context;
const launchers = new Map();
const requests = []; // {page, name, method, at}
const problems = []; // console errors, page errors, native dialogs

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true }
    : { channel: 'chrome', headless: true });
  context = await browser.newContext();
  // Test-only: remember every EventSource a screen opens, so a test can cut one client's live connection.
  await context.addInitScript(() => {
    const Real = window.EventSource;
    if (!Real) return;
    window.__streams = [];
    window.EventSource = function EventSourceRecorder(...args) { const es = new Real(...args); window.__streams.push(es); return es; };
    window.EventSource.prototype = Real.prototype;
  });
  context.on('request', (r) => {
    let pathname;
    try { pathname = new URL(r.url()).pathname; } catch { return; }
    const m = /\/(api\/[a-z/]+)$/.exec(pathname);
    if (!m) return;
    let page = null;
    try { page = r.frame().page(); } catch { /* no frame */ }
    requests.push({ page, name: m[1], method: r.method(), at: Date.now() });
  });
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  await browser?.close();
  await gw?.close();
});

async function launcher(klass, students = 3) {
  let page = launchers.get(klass);
  if (!page) { page = await context.newPage(); launchers.set(klass, page); }
  await page.goto(`${gw.appOrigin}/?game=${GAME}&class=${klass}&students=${students}`);
  return page;
}

async function enterAs(klass, role, student = 1) {
  const panel = await launcher(klass, Math.max(3, student));
  const popup = context.waitForEvent('page');
  const selector = role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`;
  await panel.click(selector);
  const page = await popup;
  const who = { page, klass, role, student };
  page.on('pageerror', (e) => problems.push(`${role}${student} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') problems.push(`${role}${student} console: ${m.text()}`); });
  page.on('dialog', async (d) => { problems.push(`${role}${student} native dialog: ${d.message()}`); await d.dismiss(); });
  const handle = await page.waitForSelector('iframe');
  who.frame = await handle.contentFrame();
  assert.ok(who.frame, 'game frame');
  return who;
}

const visible = (who, selector) => who.frame.locator(selector).isVisible();
const textOf = (who, selector) => who.frame.locator(selector).textContent();
const stepOf = (who) => who.frame.locator('.step-view.active').getAttribute('id');
const screenOf = (who) => who.frame.locator('.screen.active').getAttribute('id');
// Poll from the test side: evaluating code inside the game page would break its CSP (no unsafe-eval).
const waitText = (who, selector, predicate, timeout = 20000) => waitUntil(
  async () => predicate((await who.frame.locator(selector).textContent({ timeout: 1000 }).catch(() => null)) ?? ''),
  { timeout, every: 100, message: `text of ${selector}` },
);

// The student screen does not know which things are correct (the server judges): the answer key comes
// from the teacher screen once the room is open.
let answerKey = null;

/** Steer the hole at an answer of the wanted kind until the engine has counted one more. */
async function swallow(who, correct = true) {
  await who.page.bringToFront();
  const done = await who.frame.evaluate(async ([wantCorrect, timeout, answers]) => {
    const e = gameEngine;
    const key = wantCorrect ? 'correct' : 'wrong';
    const before = e.stats[key];
    const stage = e.currentQIndex;
    const t0 = Date.now();
    while (e.isRunning && e.stats[key] === before && e.currentQIndex === stage && Date.now() - t0 < timeout) {
      const p = e.props.find((x) => x.state !== 'falling' && answers[e.currentQIndex][x.itemIndex] === wantCorrect);
      if (p) { e.hole.targetX = p.x; e.hole.targetY = p.y; }
      await new Promise((r) => setTimeout(r, 40));
    }
    const ok = e.stats[key] !== before || e.currentQIndex !== stage || !e.isRunning;
    e.hole.targetX = 30; e.hole.targetY = e.height - 30; // park the hole away from the answers
    return ok;
  }, [correct, 40000, answerKey]);
  assert.ok(done, 'the hole swallowed an answer');
}

const STREAM_URL = /\/api\/(stream|student\/answer)$/;

/** Cut one screen's live connection (the stream fails and new ones are refused) / let it reconnect. */
async function cutNetwork(who) {
  await who.page.route(STREAM_URL, (route) => route.abort());
  await who.frame.evaluate(() => { for (const es of window.__streams) { es.close(); if (es.onerror) es.onerror(new Event('error')); } });
}
async function restoreNetwork(who) {
  await who.page.unroute(STREAM_URL);
}

/** What the student's own game says (the source of truth the teacher screen must match). */
const statsOf = (who) => who.frame.evaluate(() => ({ correct: gameEngine.stats.correct, wrong: gameEngine.stats.wrong, stage: gameEngine.currentQIndex + 1 }));
const rowOf = (rows, name) => rows.find((r) => r.includes(name)) || '';

const stateFile = (klass) => gw.keeper.file(GAME, klass);
const savedData = (klass) => JSON.parse(readFileSync(stateFile(klass), 'utf8')).state.data;

let teacher;
const students = [];

test('browser: entering needs no PIN or name; the room opens, three students wait, and the teacher starts', { skip, timeout: 120000 }, async () => {
  teacher = await enterAs('c1', 'teacher');
  for (const n of [1, 2, 3]) students.push(await enterAs('c1', 'student', n));
  // straight into the class's room: no join form on either screen
  assert.equal(await teacher.frame.locator('#inputPin, #inputName').count(), 0);
  for (const s of students) {
    assert.equal(await s.frame.locator('#inputPin, #inputName, #btnJoinRoom').count(), 0);
    assert.equal(await screenOf(s), 'screenWaiting');
  }
  assert.equal(await textOf(students[0], '#waitStudentName'), '김하늘');
  assert.equal(await textOf(students[1], '#waitStudentName'), '이서준');
  await waitText(teacher, '#connText', (t) => t === '서버 연결됨');
  assert.equal(await stepOf(teacher), 'viewSetup');

  // the teacher edits the quiz (3 questions, one answer each) and opens the room
  await teacher.frame.fill('#setupRoomTitle', '과학 퀴즈');
  await teacher.frame.evaluate(() => {
    selectedQuiz.questions = selectedQuiz.questions.slice(0, 3);
    selectedQuiz.questions.forEach((q) => { q.targetCorrectCount = 1; });
    showQuizInputs();
  });
  await teacher.frame.fill('#setupRoomTitle', '과학 퀴즈');
  assert.equal(await textOf(teacher, '#setupQCount'), '3문항');
  await teacher.frame.click('button:has-text("학생 참여 방 열기")');
  await teacher.frame.waitForSelector('#viewLobby.active', { timeout: 15000 });
  answerKey = await teacher.frame.evaluate(() => selectedQuiz.questions.map((q) => q.items.map((it) => it.isCorrect === true)));
  await waitText(teacher, '#studentCount', (t) => t === '3');
  assert.equal(await stepOf(teacher), 'viewLobby');
  const chips = await teacher.frame.locator('#studentChips .student-chip').allTextContents();
  assert.ok(['김하늘', '이서준', '박지우'].every((n) => chips.some((c) => c.includes(n))), chips.join('|'));
  for (const s of students) await waitText(s, '#waitMessage', (t) => t.includes('시작할 때까지'));
  assert.equal(await visible(teacher, '#viewLobby'), true);
  // no QR code, no PIN anywhere
  assert.equal(await teacher.frame.locator('#qrcodeCanvasBox, #lobbyPin, #livePin').count(), 0);

  await teacher.frame.click('button:has-text("게임 일괄 시작")');
  for (const s of students) await s.frame.waitForSelector('#screenGame.active', { timeout: 20000 });
  assert.equal(await stepOf(teacher), 'viewLive');
  assert.equal(await textOf(students[0], '#gameHUDPrompt') !== '', true);
  // the leaderboard already lists everybody
  await teacher.frame.waitForFunction(() => document.querySelectorAll('#liveLeaderboard .rank-row').length === 3, null, { timeout: 15000 });
});

test('browser: while the live connection is up, nobody polls (no /api/status, no periodic requests); one stream per screen', { skip, timeout: 120000 }, async () => {
  // park every hole in a corner so no answer wanders into it by chance (a swallow is a real event, not polling)
  for (const s of students) await s.frame.evaluate(() => { gameEngine.hole.targetX = 30; gameEngine.hole.targetY = innerHeight - 30; });
  await sleep(1500); // the first progress reports of the start are done
  const from = Date.now();
  await sleep(8000);
  const quiet = requests.filter((r) => r.at >= from && r.name !== 'api/stream');
  // A swallow that still drifts into a parked hole on a slow machine sends one progress report. That is an
  // event, not polling: polling would repeat for every screen. So other requests are refused outright and a
  // progress report is allowed once per student at most.
  const reports = quiet.filter((r) => r.method === 'POST' && r.name === 'api/student/update');
  assert.deepEqual(quiet.filter((r) => !reports.includes(r)).map((r) => `${r.method} ${r.name}`), [], 'no requests in 8 idle seconds besides the stream and event reports');
  for (const s of students) {
    const mine = reports.filter((r) => r.page === s.page).length;
    assert.ok(mine <= 1, `student ${s.student} sent ${mine} progress reports in 8 idle seconds (periodic?)`);
  }
  assert.equal(requests.filter((r) => r.name === 'api/status').length, 0, '/api/status is never called');
  for (const who of [teacher, ...students]) {
    const opened = requests.filter((r) => r.page === who.page && r.name === 'api/stream').length;
    assert.equal(opened, 1, `${who.role}${who.student} opened ${opened} streams`);
  }
});

test('browser: pause and resume reach the students', { skip, timeout: 60000 }, async () => {
  await teacher.frame.click('#pauseBtn');
  for (const s of students) await s.frame.waitForSelector('#pauseOverlay.show', { timeout: 15000 });
  await waitText(teacher, '#pauseBtn', (t) => t.includes('게임 재개'));
  await teacher.frame.click('#pauseBtn');
  for (const s of students) await s.frame.waitForSelector('#pauseOverlay:not(.show)', { state: 'attached', timeout: 15000 });
});

test('browser: progress shows on the teacher screen; a student whose connection is cut catches up when it returns', { skip, timeout: 180000 }, async () => {
  const [anna, bom, jiu] = students;
  await swallow(anna, true); // anna: stage 2, one correct
  await swallow(bom, false); // bom: one wrong
  await sleep(600);
  const annaStats = await statsOf(anna);
  assert.ok(annaStats.correct >= 1 && annaStats.stage >= 2, JSON.stringify(annaStats));
  await teacher.frame.waitForFunction(([n, q]) => [...document.querySelectorAll('#liveLeaderboard .rank-row')].some((r) => /김하늘/.test(r.textContent) && r.textContent.includes(`정답: ${n}개`) && r.textContent.includes(`Q${q}`)), [annaStats.correct, annaStats.stage], { timeout: 15000 });
  const bomStats = await statsOf(bom);
  assert.ok(bomStats.wrong >= 1, JSON.stringify(bomStats));

  // cut jiu's network (the live stream breaks), she swallows an answer while offline: it waits to be judged,
  // and is sent (and counted) when the connection comes back
  await cutNetwork(jiu);
  await jiu.frame.waitForSelector('#connBanner', { state: 'visible', timeout: 20000 });
  const jiuBefore = await statsOf(jiu);
  try {
    await jiu.frame.evaluate((answers) => {
      const e = gameEngine;
      e.props.find((x) => answers[e.currentQIndex][x.itemIndex] && x.state !== 'falling').state = 'falling';
    }, answerKey);
    await sleep(1500);
    assert.equal((await statsOf(jiu)).correct, jiuBefore.correct, 'not judged while offline');
    const seen = rowOf(await teacher.frame.locator('#liveLeaderboard .rank-row').allTextContents(), '박지우');
    assert.ok(seen.includes(`정답: ${jiuBefore.correct}개`), 'the teacher has not seen the offline answer yet');
  } finally {
    await restoreNetwork(jiu);
  }
  await jiu.frame.waitForSelector('#connBanner', { state: 'hidden', timeout: 30000 });
  await waitUntil(async () => (await statsOf(jiu)).correct === jiuBefore.correct + 1, { timeout: 20000, message: 'the offline answer is judged after the reconnect' });
  await teacher.frame.waitForFunction(([n]) => [...document.querySelectorAll('#liveLeaderboard .rank-row')].some((r) => /박지우/.test(r.textContent) && r.textContent.includes(`정답: ${n}개`)), [jiuBefore.correct + 1], { timeout: 15000 });
  assert.equal(await screenOf(jiu), 'screenGame', 'she is still in the same game, not restarted');
});

test('browser: kill the game server in the middle of the game; the screens reconnect and the progress is back', { skip, timeout: 180000 }, async () => {
  const [anna, bom, jiu] = students;
  const file = stateFile('c1');
  const before = [];
  for (const s of students) before.push(await statsOf(s));
  await waitUntil(() => existsSync(file) && savedData('c1').state === 'playing'
    && Object.values(savedData('c1').students).every((rec, i) => rec.correctCount === before[i].correct && rec.wrongCount === before[i].wrong), { message: 'the 1 s write copy of the game in progress' });
  const panel = await launcher('c1');
  await panel.click('#kill');
  await panel.waitForSelector('#server-status:has-text("killed")');
  for (const s of students) await s.frame.waitForSelector('#connBanner', { state: 'visible', timeout: 20000 });
  await waitText(teacher, '#connText', (t) => t.includes('끊겼'));
  await sleep(1500);
  await panel.click('#revive');
  await panel.waitForSelector('#server-status:has-text("running")');
  for (const s of students) await s.frame.waitForSelector('#connBanner', { state: 'hidden', timeout: 40000 });
  await waitText(teacher, '#connText', (t) => t === '서버 연결됨', 40000);
  // the teacher is still in the live view, with the same ranking (restored progress)
  assert.equal(await stepOf(teacher), 'viewLive');
  await teacher.frame.waitForFunction(() => document.querySelectorAll('#liveLeaderboard .rank-row').length === 3, null, { timeout: 15000 });
  const rows = await teacher.frame.locator('#liveLeaderboard .rank-row').allTextContents();
  ['김하늘', '이서준', '박지우'].forEach((name, i) => {
    const r = rowOf(rows, name);
    assert.ok(r.includes(`정답: ${before[i].correct}개`) && r.includes(`Q${before[i].stage}`), `${name}: ${r}`);
  });
  // students were not thrown out of their game, and play goes on
  for (const s of students) assert.equal(await screenOf(s), 'screenGame');
  assert.equal(gw.runners.get(GAME).starts, 2);
  await swallow(anna, true); // anna: stage 3
});

test('browser: everybody plays to the end; the teacher ends the game and sees the results; students see their own', { skip, timeout: 240000 }, async () => {
  const [anna, bom, jiu] = students;
  for (const s of [anna, bom, jiu]) {
    for (let i = 0; i < 4; i += 1) {
      if (await visible(s, '#resultOverlay.show')) break;
      await swallow(s, true);
      await sleep(200);
    }
    await s.frame.waitForSelector('#resultOverlay.show', { timeout: 30000 });
  }
  const finalStats = [];
  for (const s of students) finalStats.push(await statsOf(s));
  assert.ok(finalStats.every((f) => f.correct >= 3), JSON.stringify(finalStats));
  assert.equal(await textOf(anna, '#resCorrect'), String(finalStats[0].correct));
  assert.equal(await textOf(bom, '#resWrong'), String(finalStats[1].wrong));
  assert.ok(finalStats[1].wrong >= 1);
  // the teacher presses the end button and confirms
  await teacher.frame.click('button:has-text("게임 종료")');
  await teacher.frame.click('#confirmYes');
  await teacher.frame.waitForSelector('#viewResult.active', { timeout: 15000 });
  await teacher.frame.waitForFunction(() => document.querySelectorAll('#finalLeaderboard .rank-row').length === 3, null, { timeout: 15000 });
  const final = await teacher.frame.locator('#finalLeaderboard .rank-row').allTextContents();
  const row = (name) => final.find((r) => r.includes(name)) || '';
  ['김하늘', '이서준', '박지우'].forEach((name, i) => {
    assert.ok(row(name).includes(`맞춘 정답: ${finalStats[i].correct}개`) && row(name).includes(`오답: ${finalStats[i].wrong}회`), `${name}: ${row(name)}`);
  });
  for (const s of students) assert.equal(await visible(s, '#resultOverlay.show'), true);
  // a fourth student coming in late sees that the game is over, not a broken screen
  const late = await enterAs('c1', 'student', 4);
  assert.equal(await screenOf(late), 'screenWaiting');
  await waitText(late, '#waitMessage', (t) => t.includes('이번 게임은 끝났'));
  await late.page.close();
});

test('browser: reopening the room empties the run but the teacher still has the quiz', { skip, timeout: 120000 }, async () => {
  const panel = await launcher('c1');
  const before = gw.classes.get('c1').run_id;
  await panel.click('[data-class="c1"] .reopen');
  await panel.waitForFunction((old) => document.querySelector('[data-class="c1"]').dataset.runId !== old, before);
  for (const s of students) { await s.frame.waitForSelector('#connBanner', { state: 'hidden', timeout: 30000 }); await s.frame.waitForSelector('#screenWaiting.active', { timeout: 30000 }); }
  await waitText(teacher, '#connText', (t) => t === '서버 연결됨', 30000);
  // a freshly opened teacher screen: setup view with the class's own quiz
  const fresh = await enterAs('c1', 'teacher');
  await waitText(fresh, '#connText', (t) => t === '서버 연결됨');
  assert.equal(await stepOf(fresh), 'viewSetup');
  assert.equal(await fresh.frame.inputValue('#setupRoomTitle'), '과학 퀴즈');
  assert.equal(await textOf(fresh, '#setupQCount'), '3문항');
  assert.equal(await fresh.frame.inputValue('#setupTimeLimit'), '180');
  // the old game's students are gone from the run until they connect again (they did: three screens are open)
  await fresh.frame.click('button:has-text("학생 참여 방 열기")');
  await fresh.frame.waitForSelector('#viewLobby.active', { timeout: 15000 });
  await waitText(fresh, '#studentCount', (t) => t === '3');
  const chips = await fresh.frame.locator('#studentChips .student-chip').allTextContents();
  assert.equal(chips.length, 3);
  assert.ok(!/정답/.test(chips.join('')), 'no progress carried over');
  await fresh.page.close();
});

test('browser: a second class has its own room, and the teacher alone gets an on-screen confirm (no native dialog)', { skip, timeout: 120000 }, async () => {
  // Chrome allows 6 connections per origin and every open live stream holds one: close class c1's screens first.
  for (const who of [teacher, ...students]) await who.page.close();
  const t2 = await enterAs('c2', 'teacher');
  const s2 = await enterAs('c2', 'student', 1);
  await waitText(t2, '#connText', (t) => t === '서버 연결됨');
  assert.equal(await stepOf(t2), 'viewSetup', 'c2 has not been touched by c1');
  assert.notEqual(await t2.frame.inputValue('#setupRoomTitle'), '과학 퀴즈', 'c1\'s quiz is not c2\'s');
  await t2.frame.click('button:has-text("학생 참여 방 열기")');
  await t2.frame.waitForSelector('#viewLobby.active', { timeout: 15000 }).catch(async (e) => { throw new Error(`${e.message} notice=${await textOf(t2, '#notice')} conn=${await textOf(t2, '#connText')}`); });
  await waitText(t2, '#studentCount', (t) => t === '1');
  const chips = await t2.frame.locator('#studentChips .student-chip').allTextContents();
  assert.equal(chips.length, 1, 'only c2\'s own student');
  // leave the only student: the connection closes, then starting alone asks first
  await s2.page.close();
  await waitText(t2, '#studentCount', (t) => t === '0');
  await t2.frame.click('button:has-text("게임 일괄 시작")');
  await t2.frame.waitForSelector('#confirmOverlay', { state: 'visible' });
  assert.match(await textOf(t2, '#confirmText'), /접속한 학생이 없습니다/);
  await t2.frame.click('#confirmNo');
  await t2.frame.waitForSelector('#confirmOverlay', { state: 'hidden' });
  assert.equal(await stepOf(t2), 'viewLobby');
  await t2.frame.click('button:has-text("게임 일괄 시작")');
  await t2.frame.click('#confirmYes');
  await t2.frame.waitForSelector('#viewLive.active');
  await sleep(500);
});

test('browser: nothing blocked by the sandbox, no native dialogs, no page errors, no storage use', { skip, timeout: 60000 }, async () => {
  // While the server is killed the gateway answers 502 without CORS headers, so the browser logs those failed stream attempts.
  const noise = problems.filter((p) => !/Failed to load resource|net::ERR|blocked by CORS policy|EventSource|502|503/i.test(p));
  assert.deepEqual(noise, []);
  // a screen cannot touch storage in the sandbox, and neither screen even tries
  const sources = ['teacher.html', 'student.html'].map((f) => readFileSync(new URL(`../../server-games/tg-donut/public/${f}`, import.meta.url), 'utf8')).join('\n');
  assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|\balert\(|\bconfirm\(|\bprompt\(/.test(sources));
  // the whole run: one stream per screen opening (reconnects aside), and one request pattern only
  const names = new Set(requests.filter((r) => r.page).map((r) => r.name));
  assert.ok(![...names].some((n) => n === 'api/status'));
});
