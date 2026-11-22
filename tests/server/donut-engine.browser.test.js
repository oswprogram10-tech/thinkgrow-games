// Headless Chrome against the local test gateway: the student game engine of donut on real screen sizes.
// Regression tests for docs/reviews/donut-analysis-2026-11-21.md:
//   H1 a small phone froze when the hole grew (endless search for a free spot)
//   H3 an answer of the previous question came back in the next one (and counted as correct)
//   M1 one thing of the next question vanished when a question was done (splice on the new list)
//   M2 the size sent to the teacher lagged one answer behind; L3 a finished student showed as "Q5"
//   M4 turning the phone left answers stuck outside the screen
//   M5/M6 the question text was cut on phones and the teacher screen overflowed sideways
//   H2 a reloaded screen started over from zero and wiped the teacher's record
//   M3 the same correct answer counted twice; a wrong answer had no words; H4 no time on the student screen
//   L4 the screen kept drawing 60 times a second after the game
//   H5 keyboard play and the "pick with buttons" mode; M7 the server judges (the student screen has no answers)
// The hole is parked off the screen so nothing drifts into it by chance.
// "The hole reaches a thing" is done by setting that thing's state to 'falling': swallowing, onSwallow and
// the answer to the server then run as in a real game. The student screen does not know which things are
// correct, so the tests take the answer key from the teacher screen (selectedQuiz).
// Needs Playwright (NODE_PATH works) and Chrome (TEST_BROWSER_EXECUTABLE). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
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

let pw;
let browser;
let gw;
const problems = [];

before(async () => {
  if (skip) return;
  pw = await loadPlaywright();
  browser = await pw.chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true }
    : { channel: 'chrome', headless: true });
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  await browser?.close();
  await gw?.close();
});

/** Enter one class as teacher or student through the launcher. */
async function enterAs(context, klass, role, student = 1) {
  const panel = await context.newPage();
  await panel.goto(`${gw.appOrigin}/?game=${GAME}&class=${klass}&students=3`);
  const popup = context.waitForEvent('page');
  await panel.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`);
  const page = await popup;
  await panel.close();
  page.on('pageerror', (e) => problems.push(`${klass} ${role}${student}: ${e.message}`));
  const handle = await page.waitForSelector('iframe');
  return { page, handle, frame: await handle.contentFrame() };
}

const waitText = (who, selector, predicate) => waitUntil(
  async () => predicate((await who.frame.locator(selector).textContent({ timeout: 1000 }).catch(() => null)) ?? ''),
  { timeout: 20000, every: 100, message: `text of ${selector}` },
);

/** A class with a teacher (desktop) and one student on the given device; the default quiz is open and started. */
async function startClass(klass, studentContextOptions) {
  const teacherContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const studentContext = await browser.newContext(studentContextOptions);
  const teacher = await enterAs(teacherContext, klass, 'teacher');
  const student = await enterAs(studentContext, klass, 'student', 1);
  await waitText(teacher, '#connText', (t) => t === '서버 연결됨');
  await teacher.frame.click('button:has-text("학생 참여 방 열기")'); // default preset: climate, 4 questions x 2 answers
  await teacher.frame.waitForSelector('#viewLobby.active');
  await waitText(teacher, '#studentCount', (t) => t === '1');
  await teacher.frame.click('button:has-text("게임 일괄 시작")');
  await student.frame.waitForSelector('#screenGame.active', { timeout: 20000 });
  await sleep(500);
  student.key = await teacher.frame.evaluate(() => selectedQuiz.questions.map((q) => q.items.map((it) => it.isCorrect === true)));
  const close = async () => { await teacherContext.close(); await studentContext.close(); };
  return { teacher, student, close };
}

/** The teacher ends the game (the end button asks first). */
async function endByTeacher(teacher) {
  await teacher.frame.click('button:has-text("게임 종료")');
  const ask = teacher.frame.locator('#confirmOverlay');
  if (await ask.isVisible().catch(() => false)) await teacher.frame.click('#confirmYes');
}

/** Let one correct (or wrong) thing fall into the hole, then wait for it to be swallowed. */
const fall = (student, correct = true, waitMs = 600) => student.frame.evaluate(async ([wantCorrect, ms, key]) => {
  const e = gameEngine;
  const p = e.props.find((x) => x.state !== 'falling' && key[e.currentQIndex][x.itemIndex] === wantCorrect);
  if (!p || !e.isRunning) return null;
  p.state = 'falling';
  await new Promise((r) => setTimeout(r, ms));
  return { q: e.currentQIndex, correct: e.stats.correct, size: e.hole.targetRadius };
}, [correct, waitMs, student.key]);

/** A page whose main thread is stuck does not answer: race the call against a timeout. */
const answers = (promise, ms = 8000) => Promise.race([promise.then((v) => ({ ok: true, v })), sleep(ms).then(() => ({ ok: false }))]);

test('browser: donut engine — small phones play the whole default quiz without freezing (H1)', { skip, timeout: 240000 }, async () => {
  for (const device of ['iPhone SE', 'Galaxy S8']) {
    const { student, close } = await startClass(device === 'iPhone SE' ? 'c1' : 'c2', { ...pw.devices[device] });
    // the finger stays in the middle of the screen: the worst place for finding a free spot
    for (let n = 0; n < 12; n += 1) {
      const step = await answers(student.frame.evaluate(async (key) => {
        const e = gameEngine;
        e.hole.targetX = e.width / 2; e.hole.targetY = e.height / 2;
        const p = e.props.find((x) => key[e.currentQIndex] && key[e.currentQIndex][x.itemIndex] && x.state !== 'falling');
        if (!e.isRunning) return { done: true };
        if (p) p.state = 'falling';
        await new Promise((r) => setTimeout(r, 2000)); // past the 1.5 s re-spawn of the swallowed answer
        return { done: !e.isRunning, hole: e.hole.radius, short: Math.min(e.width, e.height) };
      }, student.key));
      assert.ok(step.ok, `${device}: the page stopped answering after ${n} correct answers`);
      if (step.v.done) break;
      assert.ok(step.v.hole <= Math.max(70, step.v.short * 0.3) + 1, `${device}: the hole is ${Math.round(step.v.hole)} px on a ${step.v.short} px screen`);
    }
    assert.equal(await student.frame.locator('#resultOverlay.show').count(), 1, `${device}: the quiz was finished`);
    await close();
  }
});

test('browser: donut engine — the next question gets exactly its own things (H3, M1)', { skip, timeout: 120000 }, async () => {
  const { student, close } = await startClass('c3', { viewport: { width: 1280, height: 800 } });
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  for (let stage = 0; stage < 3; stage += 1) {
    // two correct answers in quick succession: the first one's 1.5 s re-spawn is still pending when the question changes
    const one = await fall(student, true, 150);
    const two = await fall(student, true, 900);
    assert.ok(two.q === one.q + 1 || two.q === stage + 1, `question ${stage + 1} is done after two answers`);
    const seen = await student.frame.evaluate(async () => {
      const e = gameEngine;
      const items = e.quizData.questions[e.currentQIndex].items.map((i) => i.text);
      const right = () => e.props.filter((p) => p.state !== 'falling').map((p) => p.text);
      const first = right();
      await new Promise((r) => setTimeout(r, 2000)); // the old re-spawns would land now
      return { items, first, later: right() };
    });
    assert.deepEqual([...seen.first].sort(), [...seen.items].sort(), 'every thing of the new question is there, and nothing else');
    assert.deepEqual(seen.later.filter((t) => !seen.items.includes(t)), [], 'no thing of the previous question comes back');
  }
  await close();
});

test('browser: donut engine — the server judges; both screens show its numbers and "완료" at the end (M7, M2, L3)', { skip, timeout: 120000 }, async () => {
  const { teacher, student, close } = await startClass('c4', { viewport: { width: 1280, height: 800 } });
  const sent = [];
  student.page.on('request', (r) => { if (r.url().endsWith('api/student/answer')) sent.push(JSON.parse(r.postData() || '{}')); });
  assert.equal(await student.frame.evaluate(() => gameEngine.quizData.questions.some((q) => q.items.some((it) => 'isCorrect' in it))), false, 'no answers on the student screen');
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  const first = await fall(student, true);
  assert.equal(first.size, 65, 'the size the server gave');
  assert.deepEqual(Object.keys(sent[0]).sort(), ['game_id', 'item', 'seq', 'stage'], 'the screen says only what it swallowed');
  await waitUntil(async () => (await teacher.frame.locator('#liveLeaderboard .rank-row').allTextContents()).some((r) => r.includes('65px')), { timeout: 15000, message: 'teacher sees 65px' });
  for (let i = 0; i < 12; i += 1) {
    if (!(await fall(student, true))) break;
  }
  await student.frame.waitForSelector('#resultOverlay.show');
  const shown = await student.frame.evaluate(() => ({ size: document.getElementById('resRadius').textContent, correct: document.getElementById('resCorrect').textContent }));
  assert.deepEqual(shown, { size: String(40 + 25 * 8), correct: '8' });
  assert.ok(sent.every((a, i) => i === 0 || a.seq > sent[i - 1].seq), 'answer numbers go up');
  await waitUntil(async () => (await teacher.frame.locator('#liveLeaderboard .rank-row').allTextContents()).some((r) => r.includes('완료') && r.includes('240px')), { timeout: 15000, message: 'teacher row shows 완료' });
  await close();
});

test('browser: donut engine — turning the phone keeps every thing on the screen (M4)', { skip, timeout: 120000 }, async () => {
  const { student, close } = await startClass('c5', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  await sleep(1000);
  await student.page.setViewportSize({ width: 390, height: 844 });
  await sleep(1500);
  const outside = await student.frame.evaluate(() => gameEngine.props.filter((p) => p.x < 0 || p.x > gameEngine.width || p.y < 0 || p.y > gameEngine.height).map((p) => [Math.round(p.x), Math.round(p.y)]));
  assert.deepEqual(outside, []);
  await close();
});

test('browser: donut screens — the question is readable on a phone and the teacher screen never scrolls sideways (M5, M6)', { skip, timeout: 120000 }, async () => {
  const { teacher, student, close } = await startClass('c6', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const prompt = await student.frame.evaluate(() => { const el = document.getElementById('gameHUDPrompt'); return { text: el.textContent, cut: el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1 }; });
  assert.equal(prompt.cut, false, `question text is cut: ${prompt.text}`);
  const hudInside = await student.frame.evaluate(() => [...document.querySelectorAll('.hud-card')].every((c) => c.getBoundingClientRect().right <= innerWidth + 1));
  assert.ok(hudInside, 'every HUD card is inside the screen');
  await fall(student, true);
  for (const [w, h] of [[390, 844], [768, 1024], [1366, 768]]) {
    await teacher.page.setViewportSize({ width: w, height: h });
    await sleep(300);
    const m = await teacher.frame.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    assert.ok(m.scroll <= m.client, `teacher live view at ${w}px scrolls sideways (${m.scroll} > ${m.client})`);
  }
  await close();
});

test('browser: donut engine — a reloaded screen goes on where it was; each correct answer counts once (H2, M3)', { skip, timeout: 120000 }, async () => {
  const { teacher, student, close } = await startClass('c7', { viewport: { width: 1280, height: 800 } });
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  const first = await fall(student, true);
  // the swallowed answer does not come back: the other correct answer is the only one left
  const left = await student.frame.evaluate(async (key) => {
    await new Promise((r) => setTimeout(r, 2000));
    const e = gameEngine;
    return { q: e.currentQIndex, correct: e.props.filter((p) => key[e.currentQIndex][p.itemIndex]).map((p) => p.text) };
  }, student.key);
  assert.equal(left.q, first.q);
  assert.equal(left.correct.length, 1, `one correct answer left: ${left.correct}`);
  await fall(student, false);
  assert.match(await student.frame.locator('#feedback').textContent(), /다시 생각해 봐요/);
  await fall(student, true); // question 1 done
  await fall(student, true); // one correct answer of question 2
  await sleep(500);
  const before = await student.frame.evaluate(() => ({ q: gameEngine.currentQIndex, correct: gameEngine.stats.correct, wrong: gameEngine.stats.wrong, size: gameEngine.hole.targetRadius, taken: [...gameEngine.taken] }));
  // the game frame is loaded again (a refresh, or leaving and coming back)
  await student.frame.evaluate(() => location.reload());
  await sleep(1500);
  student.frame = await (await student.page.waitForSelector('iframe')).contentFrame();
  await student.frame.waitForSelector('#screenGame.active', { timeout: 20000 });
  await sleep(800);
  const after = await student.frame.evaluate(() => ({ q: gameEngine.currentQIndex, correct: gameEngine.stats.correct, wrong: gameEngine.stats.wrong, size: gameEngine.hole.targetRadius, taken: [...gameEngine.taken] }));
  assert.deepEqual(after, before, 'the screen goes on from the server record');
  const row = (await teacher.frame.locator('#liveLeaderboard .rank-row').allTextContents()).join('|');
  assert.ok(row.includes(`정답: ${before.correct}개`) && row.includes('Q2'), `the teacher still sees the progress: ${row}`);
  assert.match(await student.frame.locator('#gameHUDTime').textContent(), /^[23]:\d\d$/, 'the student sees the time left');
  await close();
});

test('browser: donut engine — the screen stops drawing when the game is over (L4); coming back after the end shows my result', { skip, timeout: 120000 }, async () => {
  const { teacher, student, close } = await startClass('c8', { viewport: { width: 1280, height: 800 } });
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  await fall(student, true);
  await sleep(500);
  await endByTeacher(teacher);
  await student.frame.waitForSelector('#resultOverlay.show');
  const draws = await student.frame.evaluate(async () => {
    let n = 0; const d = gameEngine.draw.bind(gameEngine); gameEngine.draw = () => { n += 1; d(); };
    await new Promise((r) => setTimeout(r, 1000));
    return n;
  });
  assert.equal(draws, 0);
  // a student who comes back after the end sees their own result, not an empty waiting screen
  await student.frame.evaluate(() => location.reload());
  await sleep(1500);
  student.frame = await (await student.page.waitForSelector('iframe')).contentFrame();
  await student.frame.waitForSelector('#resultOverlay.show', { timeout: 20000 });
  assert.equal(await student.frame.locator('#resCorrect').textContent(), '1');
  await close();
});

test('browser: donut engine — keyboard play and "pick with buttons" (H5)', { skip, timeout: 120000 }, async () => {
  const { student, close } = await startClass('c9', { viewport: { width: 1280, height: 800 } });
  // the game board takes the keyboard focus when the game starts; arrow keys move the hole
  assert.equal(await student.frame.evaluate(() => document.activeElement && document.activeElement.id), 'gameCanvas');
  const x0 = await student.frame.evaluate(() => gameEngine.hole.targetX);
  await student.page.keyboard.down('ArrowRight');
  await sleep(500);
  await student.page.keyboard.up('ArrowRight');
  const x1 = await student.frame.evaluate(() => gameEngine.hole.targetX);
  assert.ok(x1 > x0 + 50, `the hole moved right (${x0} -> ${x1})`);
  // W A S D by key position, also when the keyboard is in Korean input (the key is then 'ㅁ' for A)
  const y0 = await student.frame.evaluate(() => gameEngine.hole.targetY);
  await student.frame.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ㄴ', code: 'KeyS' })));
  await sleep(400);
  await student.frame.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'S', code: 'KeyS' })));
  const y1 = await student.frame.evaluate(() => gameEngine.hole.targetY);
  assert.ok(y1 > y0 + 30, `S moved the hole down (${y0} -> ${y1})`);
  await sleep(200);
  assert.equal(await student.frame.evaluate(() => gameEngine.keys.size), 0, 'no key is left held after a shifted keyup');
  // "pick with buttons": every thing on the board is a button; pressing one swallows it
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  await student.frame.click('#pickToggle');
  const labels = await student.frame.locator('#pickList button').allTextContents();
  const items = await student.frame.evaluate(() => gameEngine.quizData.questions[0].items.map((it) => it.text));
  assert.equal(labels.length, items.length);
  const wrongIndex = student.key[0].indexOf(false);
  await student.frame.locator('#pickList button', { hasText: items[wrongIndex] }).click();
  await waitUntil(async () => /다시 생각해 봐요/.test(await student.frame.locator('#feedback').textContent()), { timeout: 10000, message: 'feedback for a wrong pick' });
  const rightIndex = student.key[0].indexOf(true);
  await student.frame.locator('#pickList button', { hasText: items[rightIndex] }).click();
  await waitUntil(async () => (await student.frame.locator('#feedback').textContent()).includes('정답'), { timeout: 10000, message: 'feedback for a right pick' });
  assert.equal(await student.frame.evaluate(() => gameEngine.stats.correct), 1);
  await close();
});

test('browser: donut engine — no page errors', { skip }, () => {
  assert.deepEqual(problems, []);
});
