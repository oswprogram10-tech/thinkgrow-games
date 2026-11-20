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
// The hole is parked off the screen so nothing drifts into it by chance.
// "The hole reaches a thing" is done by setting that thing's state to 'falling': swallowing, onSwallow and
// the progress report then run as in a real game.
// Needs Playwright (NODE_PATH works) and Chrome (TEST_BROWSER_EXECUTABLE). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { sleep, startTestGateway, waitUntil } from './helpers.js';

const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1' : false;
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
  const close = async () => { await teacherContext.close(); await studentContext.close(); };
  return { teacher, student, close };
}

/** Let one correct (or wrong) thing fall into the hole, then wait for it to be swallowed. */
const fall = (student, correct = true, waitMs = 450) => student.frame.evaluate(async ([wantCorrect, ms]) => {
  const e = gameEngine;
  const p = e.props.find((x) => x.state !== 'falling' && x.isCorrect === wantCorrect);
  if (!p || !e.isRunning) return null;
  p.state = 'falling';
  await new Promise((r) => setTimeout(r, ms));
  return { q: e.currentQIndex, correct: e.stats.correct, size: e.hole.targetRadius };
}, [correct, waitMs]);

/** A page whose main thread is stuck does not answer: race the call against a timeout. */
const answers = (promise, ms = 8000) => Promise.race([promise.then((v) => ({ ok: true, v })), sleep(ms).then(() => ({ ok: false }))]);

test('browser: donut engine — small phones play the whole default quiz without freezing (H1)', { skip, timeout: 240000 }, async () => {
  for (const device of ['iPhone SE', 'Galaxy S8']) {
    const { student, close } = await startClass(device === 'iPhone SE' ? 'c1' : 'c2', { ...pw.devices[device] });
    // the finger stays in the middle of the screen: the worst place for finding a free spot
    for (let n = 0; n < 12; n += 1) {
      const step = await answers(student.frame.evaluate(async () => {
        const e = gameEngine;
        e.hole.targetX = e.width / 2; e.hole.targetY = e.height / 2;
        const p = e.props.find((x) => x.isCorrect && x.state !== 'falling');
        if (!e.isRunning) return { done: true };
        if (p) p.state = 'falling';
        await new Promise((r) => setTimeout(r, 2000)); // past the 1.5 s re-spawn of the swallowed answer
        return { done: !e.isRunning, hole: e.hole.radius, short: Math.min(e.width, e.height) };
      }));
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
    const one = await fall(student, true, 300);
    const two = await fall(student, true, 300);
    assert.equal(two.q, one.q + 1, `question ${stage + 1} is done after two answers`);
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

test('browser: donut engine — the teacher gets the size reached and sees "완료" at the end (M2, L3)', { skip, timeout: 120000 }, async () => {
  const { teacher, student, close } = await startClass('c4', { viewport: { width: 1280, height: 800 } });
  const reports = [];
  student.page.on('request', (r) => { if (r.url().endsWith('api/student/update')) reports.push(JSON.parse(r.postData() || '{}')); });
  await student.frame.evaluate(() => { gameEngine.hole.targetX = -500; gameEngine.hole.targetY = -500; });
  const first = await fall(student, true);
  await sleep(300);
  assert.equal(reports.at(-1).radius, first.size, 'the first report already has the grown size');
  for (let i = 0; i < 12; i += 1) {
    if (!(await fall(student, true))) break;
  }
  await student.frame.waitForSelector('#resultOverlay.show');
  await sleep(500);
  const end = await student.frame.evaluate(() => ({ size: gameEngine.hole.targetRadius, total: gameEngine.quizData.questions.length, shown: document.getElementById('resRadius').textContent }));
  const last = reports.at(-1);
  assert.deepEqual({ radius: last.radius, stage: last.stage, correctCount: last.correctCount, wrongCount: last.wrongCount, finished: last.finished },
    { radius: end.size, stage: end.total, correctCount: 8, wrongCount: 0, finished: true });
  assert.ok(reports.every((r, i) => i === 0 || r.seq > reports[i - 1].seq), 'report numbers go up');
  assert.equal(end.shown, String(end.size));
  await waitUntil(async () => (await teacher.frame.locator('#liveLeaderboard .rank-row').allTextContents()).some((r) => r.includes('완료') && r.includes(`${end.size}px`)), { timeout: 15000, message: 'teacher row shows 완료' });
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
  const left = await student.frame.evaluate(async () => {
    await new Promise((r) => setTimeout(r, 2000));
    const e = gameEngine;
    return { q: e.currentQIndex, correct: e.props.filter((p) => p.isCorrect).map((p) => p.text) };
  });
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
  await teacher.frame.click('button:has-text("게임 종료")');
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

test('browser: donut engine — no page errors', { skip }, () => {
  assert.deepEqual(problems, []);
});
