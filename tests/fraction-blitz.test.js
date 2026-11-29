// games/fraction_blitz (a no-build HTML game): the package passes the packager, the files satisfy the game CSP,
// the score helpers hold, and in headless Chrome the game talks to the dev shell as a student run.
// Browser tests need Playwright and Google Chrome; TG_SKIP_BROWSER=1 skips them.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPackage, inspectZip } from '../tools/lib/build.js';
import { checkCss, checkHtml } from '../tools/lib/content-rules.js';
import { checkManifest } from '../tools/lib/manifest.js';
import { readZip } from '../tools/lib/zip.js';
import { DEFAULT_START_INFO, startDevShell } from '../tools/dev-shell/server.js';
import { ROOT } from './helpers.js';
import { MAX_SCORE, RIGHT_DELAY_MS, THINK_MS, TOTAL_TIME_SEC, WRONG_DELAY_MS, buildResult, gainFor, maxAnswers, maxScore, runSeconds } from '../games/fraction_blitz/result.js';
import { LEVELS, explain, frac, isLowest, keyOf, makeQuestion, mul, parts, sameValue, shuffle, speak, text } from '../games/fraction_blitz/fractions.js';

const GAME_DIR = join(ROOT, 'games', 'fraction_blitz');
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

test('fraction_blitz manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-fraction-blitz');
  assert.deepEqual(manifest.permissions, ['result', 'progress']);
});

test('fraction_blitz builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  assert.deepEqual(built.warnings, []);
  assert.equal(built.fileName, 'tg-fraction-blitz-1.2.0.zip');
  assert.ok(built.files.includes('thinkgrow-game-sdk.js'));
  const check = inspectZip(built.zip);
  assert.equal(check.ok, true, check.errors.join('\n'));
  const paths = readZip(built.zip).map((e) => e.path).sort();
  assert.deepEqual(paths, ['fonts/OFL.txt', 'fonts/nunito-900.woff2', 'fractions.js', 'game.js', 'index.html', 'manifest.json', 'result.js', 'thinkgrow-game-sdk.js']);
});

test('sources have no inline scripts, no on*= attributes, no external addresses and no old SDK', () => {
  const html = readFileSync(join(GAME_DIR, 'index.html'), 'utf8');
  const js = readFileSync(join(GAME_DIR, 'game.js'), 'utf8');
  assert.deepEqual(checkHtml('index.html', html, new Set(['index.html', 'game.js', 'result.js', 'fractions.js', 'thinkgrow-game-sdk.js'])).errors, []);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i, 'no inline <script>');
  assert.doesNotMatch(html, /<[a-z][^>]*?\son[a-z]+\s*=/i, 'no on*= attributes');
  assert.doesNotMatch(html, /(?:href|src)=["']https?:|googleapis|gstatic/i);
  assert.deepEqual(checkCss('index.html', html.match(/<style>([\s\S]*?)<\/style>/)[1]).errors, []);
  for (const [name, text] of [['index.html', html], ['game.js', js]]) {
    assert.doesNotMatch(text, /game_sdk\.js|ClassroomGame/, `${name} has no old SDK reference`);
  }
  assert.match(js, /from '\.\/thinkgrow-game-sdk\.js'/);
  assert.match(html, /게임 끝내기/);
});

test('maxScore is the fixed bound derived from the game rules', () => {
  assert.equal(TOTAL_TIME_SEC, 30);
  assert.equal(THINK_MS, 800);
  assert.equal(RIGHT_DELAY_MS, 550);
  assert.ok(WRONG_DELAY_MS > RIGHT_DELAY_MS, 'a wrong answer costs time');
  assert.equal(maxAnswers(), 22); // answers at t = 800, 2150, ..., 29150 ms
  assert.equal(maxAnswers(1), 1);
  assert.equal(maxAnswers(0.5), 0);
  assert.deepEqual([1, 2, 5, 6, 40].map(gainFor), [12, 14, 20, 20, 20]); // the combo bonus stops at 5
  assert.equal(MAX_SCORE, 420); // 12 + 14 + 16 + 18 + 20 + 17 * 20
  assert.equal(maxScore(), MAX_SCORE);
  assert.equal(maxScore(60), 80 + (maxAnswers(60) - 5) * 20);
  assert.deepEqual([undefined, 19, 20, 45, 120, 121, 30.5, '60'].map(runSeconds), [30, 30, 20, 45, 120, 30, 30, 30]);
});

test('random pressing scores less than solving', () => {
  // Expected time per answer of a blind guess (1 in 4) vs a pupil who takes 3 s and is right 90% of the time.
  const guess = THINK_MS + 0.25 * RIGHT_DELAY_MS + 0.75 * WRONG_DELAY_MS;
  const guessPoints = (30000 / guess) * 0.25 * gainFor(1);
  const solvePoints = (30000 / (3000 + 0.9 * RIGHT_DELAY_MS + 0.1 * WRONG_DELAY_MS)) * 0.9 * gainFor(1);
  assert.ok(solvePoints > 2 * guessPoints, `${solvePoints} vs ${guessPoints}`);
});

test('buildResult keeps the score inside 0..maxScore and the counts consistent', () => {
  assert.deepEqual(buildResult({ score: 0, correct: 0, total: 0, durationMs: 0 }), { score: 0, maxScore: 420, correct: 0, total: 0, durationMs: 0 });
  assert.deepEqual(buildResult({ score: 36, correct: 3, total: 4, durationMs: 30012.6 }), { score: 36, maxScore: 420, correct: 3, total: 4, durationMs: 30013 });
  assert.equal(buildResult({ score: MAX_SCORE, correct: 22, total: 22, durationMs: 29150 }).score, MAX_SCORE);
  assert.equal(buildResult({ score: MAX_SCORE + 1, correct: 1, total: 1, durationMs: 1 }).score, MAX_SCORE, 'clamped to the maximum');
  assert.equal(buildResult({ score: -5, correct: 0, total: 0, durationMs: -1 }).score, 0);
  assert.equal(buildResult({ score: -5, correct: 0, total: 0, durationMs: -1 }).durationMs, 0);
  assert.equal(buildResult({ score: 10, correct: 9, total: 4, durationMs: 1 }).correct, 4, 'correct never exceeds total');
  assert.equal(buildResult({ score: NaN, correct: NaN, total: NaN, durationMs: NaN }).score, 0);
  assert.equal(buildResult({ score: 900, correct: 40, total: 40, durationMs: 60000, seconds: 60 }).maxScore, maxScore(60));
  assert.equal(buildResult({ score: 0, correct: 0, total: 0, durationMs: 0, seconds: 999 }).maxScore, MAX_SCORE, 'a bad length falls back to 30 s');
});

test('fractions: lowest terms, value comparison, textbook forms and Korean reading', () => {
  assert.deepEqual(frac(6, 12), { n: 1, d: 2 });
  assert.deepEqual(frac(0, 5), { n: 0, d: 1 });
  assert.deepEqual(frac(3, -6), { n: -1, d: 2 });
  assert.throws(() => frac(1, 0), RangeError);
  assert.deepEqual(mul(frac(2, 3), frac(3, 4)), { n: 1, d: 2 });
  assert.deepEqual(mul(frac(7), frac(1, 2)), { n: 7, d: 2 });
  assert.equal(sameValue({ n: 6, d: 12 }, { n: 1, d: 2 }), true);
  assert.equal(sameValue({ n: 2, d: 2 }, frac(1)), true);
  assert.equal(sameValue(frac(1, 3), frac(1, 2)), false);
  assert.deepEqual(parts(frac(7, 2)), { whole: 3, n: 1, d: 2 });
  assert.deepEqual(parts(frac(4, 2)), { whole: 2, n: 0, d: 1 });
  assert.deepEqual(parts(frac(0, 3)), { whole: 0, n: 0, d: 1 });
  assert.equal(speak(frac(2, 3)), '3분의 2');
  assert.equal(speak(frac(3, 2)), '1과 2분의 1');
  assert.equal(speak(frac(6, 3)), '2');
  assert.equal(text(frac(7, 2)), '3 1/2');
  assert.equal(text(frac(1, 10)), '1/10');
  assert.equal(explain(frac(2, 3), frac(3, 4)), '분자 2×3=6, 분모 3×4=12 → 6/12 = 1/2');
  assert.equal(explain(frac(1, 3), frac(1, 4)), '분자 1×1=1, 분모 3×4=12 → 1/12');
  assert.equal(explain(frac(7), frac(1, 2)), '7×1=7, 분모 2 그대로 → 7/2 = 3 1/2');
});

test('every generated question has four different choices in lowest terms and exactly one right answer', () => {
  for (const level of Object.keys(LEVELS).map(Number)) {
    let previous = null;
    for (let i = 0; i < 3000; i += 1) {
      const q = makeQuestion(level, Math.random, previous);
      assert.notEqual(q.key, previous, 'the same question is not asked twice in a row');
      previous = q.key;
      assert.deepEqual(q.answer, mul(q.left, q.right));
      assert.equal(q.choices.length, 4);
      assert.equal(new Set(q.choices.map(keyOf)).size, 4, `different values: ${q.choices.map(keyOf)}`);
      assert.equal(q.choices.filter((c) => sameValue(c, q.answer)).length, 1);
      assert.ok(q.choices.every((c) => isLowest(c) && c.n > 0 && c.d <= 99));
      if (level === 1) assert.ok(q.left.n === 1 && q.right.n === 1);
      if (level === 2) assert.ok(q.left.d > 1 && q.right.d > 1 && q.left.n < q.left.d && q.right.n < q.right.d);
      if (level === 3) assert.ok((q.left.d === 1) !== (q.right.d === 1));
    }
  }
});

test('the right answer lands on each of the four buttons about equally often', () => {
  const counts = [0, 0, 0, 0];
  const N = 40000;
  for (let i = 0; i < N; i += 1) {
    const q = makeQuestion(2);
    counts[q.choices.findIndex((c) => sameValue(c, q.answer))] += 1;
  }
  for (const c of counts) assert.ok(Math.abs(c / N - 0.25) < 0.015, `positions ${counts}`);
  // shuffle() is Fisher–Yates: a fixed rng gives a known order, and items are kept
  assert.deepEqual(shuffle([1, 2, 3, 4], () => 0), [2, 3, 4, 1]);
  assert.deepEqual(shuffle([1, 2, 3, 4]).sort(), [1, 2, 3, 4]);
});

// --- headless Chrome -------------------------------------------------------------------------

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    return createRequire(import.meta.url)('playwright'); // honours NODE_PATH
  }
}

let browser;
let tmp;
after(async () => {
  await browser?.close();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

async function openShell(name, startInfo = {}, { clock = false } = {}) {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-fb-'));
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  const zipPath = join(tmp, `${name}-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play', ...startInfo } });
  // Fake-clock runs use reduced motion: CSS animations do not advance on the fake clock, and these tests check rules, not motion.
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, ...(clock ? { reducedMotion: 'reduce' } : {}) });
  const problems = [];
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (/favicon/.test(msg.location().url)) return; // the dev shell has no favicon
    if (msg.type() === 'error' || /content security policy|refused to/i.test(msg.text())) problems.push(`console ${msg.type()}: ${msg.text()} ${msg.location().url}`);
  });
  if (clock) await page.clock.install(); // fake timers in the shell and the game frame
  await page.goto(shell.shellUrl);
  await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
  return { shell, page, problems, game: page.frameLocator('iframe') };
}

/** Index of the right choice on screen: read the numbers drawn in the question and in each button. */
async function rightChoice(scope) {
  // Self-contained: Playwright sends its source into the game frame.
  const readAll = (els) => els.map((el) => {
    const w = el.querySelector('.whole');
    const top = el.querySelector('.frac-top');
    const bot = el.querySelector('.frac-bot');
    const d = bot ? Number(bot.textContent) : 1;
    return [(w ? Number(w.textContent) : 0) * d + (top ? Number(top.textContent) : 0), d];
  });
  const [[a, b], [c, d]] = await scope.locator('#mathExpr .num').evaluateAll(readAll);
  const values = await scope.locator('.choice-btn .num').evaluateAll(readAll);
  const index = values.findIndex(([n, m]) => n * b * d === a * c * m);
  assert.ok(index >= 0, `a right choice exists among ${JSON.stringify(values)}`);
  return index;
}

/** 게임 끝내기, then 끝내기 when the game asks to make sure. */
async function pressEnd(game) {
  await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
  const yes = game.getByRole('button', { name: '끝내기', exact: true });
  if (await yes.isVisible()) await yes.click();
}

const shellLog = (page) => page.evaluate(() => window.__devShell.log.map((e) => ({ dir: e.dir, type: e.type, accepted: e.accepted })));

test('browser: fraction_blitz starts, scores a correct answer, ends with one result and exit', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('end');
  try {
    assert.equal(await page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).waitFor({ timeout: 15000 });
    await game.getByText('참가자: 연습생 7').waitFor({ state: 'attached', timeout: 5000 });
    const start = game.getByRole('button', { name: '도전 시작하기' });
    await start.click();
    await game.locator('#startScreen').waitFor({ state: 'hidden' });

    const index = await rightChoice(game);
    await game.locator('.choice-btn').nth(index).click();
    await game.getByText('정답! (+12점)').waitFor({ timeout: 3000 });

    await pressEnd(game);
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.score, 12);
    assert.equal(state.result.maxScore, MAX_SCORE);
    assert.equal(state.result.correct, 1);
    assert.equal(state.result.total, 1);
    assert.ok(Number.isInteger(state.result.durationMs) && state.result.durationMs < 5000);

    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.deepEqual(incoming.filter((e) => !e.accepted), []);
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1, 'the result is sent once');
    const types = incoming.map((e) => e.type);
    assert.ok(types.indexOf('ready') >= 0 && types.indexOf('ready') < types.indexOf('result'));
    assert.ok(types.indexOf('result') < types.indexOf('exit'));
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: ending before the start sends score 0 and exits', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('zero');
  try {
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).waitFor({ timeout: 15000 });
    await pressEnd(game);
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.deepEqual({ ...state.result, durationMs: 0 }, { score: 0, maxScore: MAX_SCORE, correct: 0, total: 0, durationMs: 0 });
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the 30 second timer sends the result once; retry then is practice and sends nothing', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('timer', {}, { clock: true });
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    for (let s = 0; s < 31; s += 1) await page.clock.runFor(1000); // second by second, as the progress reports go
    await game.getByText('결과를 보냈습니다.').waitFor({ timeout: 5000 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.score, 0);
    assert.equal(state.result.total, 0);
    assert.equal(state.result.durationMs, 30000, 'play time is exactly the run length');
    assert.ok(state.result.score <= state.result.maxScore);
    assert.equal(state.exited, false, 'the game does not exit by itself');

    // Retry: practice only, with the notice line, and the result is not sent again.
    await game.getByRole('button', { name: '다시 도전하기' }).click();
    await game.getByText('이번 도전은 연습이라 결과를 보내지 않아요.').waitFor({ timeout: 3000 });
    await pressEnd(game);
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const log = await shellLog(page);
    const incoming = log.filter((e) => e.dir === 'in');
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1);
    assert.ok(incoming.filter((e) => e.type === 'progress').length >= 5, 'progress is reported while playing');
    assert.deepEqual(incoming.filter((e) => !e.accepted), []);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the fastest perfect player stays within maxScore', { skip, timeout: 120000 }, async () => {
  const { shell, page, problems, game } = await openShell('best', {}, { clock: true });
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    for (let step = 0; step < 320; step += 1) { // 32 s in 100 ms steps: answer right the moment the choices unlock
      await page.clock.runFor(100);
      if (await game.locator('#endScreen').isVisible()) break;
      if (await game.locator('.choice-btn:not([disabled])').count()) await game.locator('.choice-btn').nth(await rightChoice(game)).click();
    }
    await game.getByText('결과를 보냈습니다.').waitFor({ timeout: 5000 });
    const { result } = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(result.correct, result.total);
    assert.ok(result.total >= 18 && result.total <= maxAnswers(), `answers ${result.total}`);
    assert.ok(result.score <= result.maxScore && result.maxScore === MAX_SCORE, `score ${result.score} of ${result.maxScore}`);
    assert.ok(result.score >= 0.8 * MAX_SCORE, 'maxScore is reachable, not a far-off bound');
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher pause stops the clock and the choices until resume', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('pause');
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await game.locator('.choice-btn:not([disabled])').first().waitFor({ timeout: 3000 });
    await game.locator('.choice-btn').nth(1).focus();
    await page.click('#pause');
    await game.getByText('선생님이 잠시 멈췄어요.').waitFor({ timeout: 3000 });
    const before = await game.locator('#timeText').innerText();
    assert.equal(await game.locator('.choice-btn:not([disabled])').count(), 0, 'choices are locked while paused');
    await page.waitForTimeout(2500);
    assert.equal(await game.locator('#timeText').innerText(), before, 'the clock does not move while paused');
    await page.click('#resume');
    await game.locator('.choice-btn:not([disabled])').first().waitFor({ timeout: 3000 });
    assert.equal(await game.locator('#notice').innerText(), '');
    assert.equal(await game.locator('.choice-btn').first().evaluate((b) => b === document.activeElement), true, 'the keyboard focus comes back on resume');
    const index = await rightChoice(game);
    await game.locator('.choice-btn').nth(index).click();
    await game.getByText('정답! (+12점)').waitFor({ timeout: 3000 });
    await pressEnd(game);
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.score, 12);
    assert.ok(state.result.durationMs < 2500, `play time leaves the pause out: ${state.result.durationMs}`);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher end in the middle of a run stops it and says the score is not recorded', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('teacher');
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await game.locator('.choice-btn:not([disabled])').first().waitFor({ timeout: 3000 });
    await page.click('#end');
    await game.getByText('선생님이 게임을 끝냈어요.').waitFor({ timeout: 5000 });
    await game.getByText('선생님이 끝내서 이번 점수는 기록되지 않아요.').waitFor({ timeout: 3000 });
    assert.equal(await game.getByRole('button', { name: '다시 도전하기' }).isVisible(), false);
    assert.equal(await game.locator('button:not([disabled]):visible').count(), 0, 'nothing left to press');
    assert.equal((await page.evaluate(() => window.__devShell.state.result)), null);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: 게임 끝내기 asks first, and 계속하기 keeps playing', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('ask');
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await game.getByText('정말 끝낼까요? 지금 점수 0점이 기록되고 다시 기록할 수 없어요.').waitFor({ timeout: 3000 });
    await game.getByRole('button', { name: '계속하기' }).click();
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).waitFor({ timeout: 3000 });
    await game.locator('.choice-btn:not([disabled])').first().waitFor({ timeout: 3000 });
    assert.equal(await page.evaluate(() => window.__devShell.state.result), null, 'nothing was sent');
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: teacher settings (config.seconds, config.level) change the run and its maxScore', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('config', { config: { seconds: 20, level: 3 } });
  try {
    await game.getByText('자연수 × 진분수 · 20초').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await game.locator('#mathExpr .whole').first().waitFor({ state: 'attached', timeout: 3000 });
    assert.equal(await game.locator('#mathExpr .whole').count(), 1, 'one whole number in the question');
    assert.equal(await game.locator('#timerWrap').getAttribute('aria-valuemax'), '20');
    await pressEnd(game);
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.maxScore, maxScore(20));
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
  const bad = await openShell('config-bad', { config: { seconds: 5000, level: 'x' } });
  try {
    await bad.game.getByText('진분수 × 진분수 · 30초').waitFor({ timeout: 5000 });
  } finally {
    await bad.page.close();
    await bad.shell.close();
  }
});

for (const mode of ['preview', 'practice']) {
  test(`browser: mode ${mode} is not recorded: no result, no progress, and the exit leaves at once`, { skip, timeout: 90000 }, async () => {
    const { shell, page, problems, game } = await openShell(mode, { mode });
    try {
      await game.getByText(mode === 'preview' ? '미리보기예요. 결과는 기록되지 않아요.' : '연습 실행이에요. 결과는 기록되지 않아요.').waitFor({ timeout: 5000 });
      await game.getByRole('button', { name: '도전 시작하기' }).click();
      await page.waitForTimeout(2300);
      await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
      await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
      const types = (await shellLog(page)).filter((e) => e.dir === 'in').map((e) => e.type);
      assert.deepEqual(types, ['ready', 'exit']);
      assert.deepEqual(problems, []);
    } finally {
      await page.close();
      await shell.close();
    }
  });
}

/** Serve the built package alone (no shell), plus /parent.html: the game framed by a page that never answers. */
async function serveAlone() {
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    if (name === 'parent.html') {
      res.writeHead(200, { 'Content-Type': types['.html'] });
      res.end('<!doctype html><iframe src="/index.html" style="width:600px;height:800px"></iframe>');
      return;
    }
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream' });
    res.end(data);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((resolve) => server.close(resolve)) };
}

test('browser: without a shell the game runs alone as practice and has no end button', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const alone = await serveAlone();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(alone.url);
    await page.getByText('참가자: 연습').waitFor({ state: 'attached', timeout: 10000 });
    await page.getByRole('button', { name: '도전 시작하기' }).click();
    await page.locator('.choice-btn').first().click();
    await page.locator('#comboTag', { hasText: /정답!|오답!/ }).waitFor({ timeout: 3000 });
    assert.equal(await page.getByRole('button', { name: '게임 끝내기' }).isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await alone.close();
  }
});

test('browser: keyboard only, and what a screen reader gets', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const alone = await serveAlone();
  const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
  const focused = () => page.evaluate(() => document.activeElement?.className || document.activeElement?.id || document.activeElement?.tagName);
  try {
    await page.clock.install();
    await page.goto(alone.url);
    await page.locator('#startBtn:not([disabled])').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'startBtn', 'the start button has the focus');
    // Behind the start screen nothing can be read or focused.
    assert.doesNotMatch(await page.locator('body').ariaSnapshot(), /참가자|button "1번/);
    await page.keyboard.press('Enter');
    await page.clock.runFor(900);
    assert.match(await focused(), /choice-btn/, 'the first choice takes the focus');
    const snap = await page.locator('.question-card').ariaSnapshot();
    assert.match(snap, /img "\d+분의 \d+ 곱하기 \d+분의 \d+, 계산 결과는\?"/);
    assert.match(await page.locator('#choicesGrid').ariaSnapshot(), /button "1번, (\d+과 )?\d+분의 \d+"/);
    await page.keyboard.press('2'); // key 2 presses the second choice
    await page.locator('#comboTag', { hasText: /정답!|오답!/ }).waitFor({ timeout: 3000 });
    assert.ok(await page.locator('.choice-btn:nth-child(2)').evaluate((b) => b.classList.contains('correct') || b.classList.contains('wrong')));
    await page.clock.runFor(50);
    assert.match(await page.locator('#announceFeedback').textContent(), /^(정답! \d+점\.|오답! 정답은 [\d과분의 ]+\.)$/, 'the result is read out');
    await page.clock.runFor(2700); // next question unlocks
    assert.match(await focused(), /choice-btn/, 'focus comes back to the new choices');
    // Card and page colours change with every question.
    assert.equal(await page.evaluate(() => document.body.dataset.palette), '1', 'the second question has the second colour pair');
    await page.keyboard.press('Enter');
    await page.clock.runFor(40000);
    await page.locator('#endScreen').waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(() => document.activeElement.id), 'retryBtn', 'the end screen focuses 다시 도전하기');
    assert.equal(await page.locator('#timerWrap').getAttribute('aria-valuenow'), '0');
    assert.equal(await page.locator('.choice-btn:not([disabled])').count(), 0, 'no choice stays live after time is up');
    // The board is hidden at once (no fading transition on visibility): nothing shows through the end screen.
    assert.deepEqual(await page.locator('.choice-btn').evaluateAll((bs) => [...new Set(bs.map((b) => getComputedStyle(b).visibility))]), ['hidden']);
  } finally {
    await page.close();
    await alone.close();
  }
});

test('browser: the choices fit on phones (upright and sideways), a 40-character alias stays on one line, reduced motion has no transitions', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const alone = await serveAlone();
  try {
    for (const [w, h] of [[320, 568], [390, 844], [844, 390], [740, 360]]) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, reducedMotion: 'reduce' });
      try {
        await page.clock.install();
        await page.goto(alone.url);
        await page.locator('#startBtn:not([disabled])').waitFor();
        // As in the shell: the HUD is shown and the alias is as long as the start info allows.
        await page.evaluate(() => { document.getElementById('hud').hidden = false; document.getElementById('playerNameTag').innerText = `참가자: ${'가'.repeat(40)}`; });
        // The start screen fits its card: 도전 시작하기 is visible before anything is drawn.
        const start = await page.evaluate(() => {
          const card = document.getElementById('startScreen').getBoundingClientRect();
          const btn = document.getElementById('startBtn').getBoundingClientRect();
          return { card: [card.top, card.bottom], btn: [btn.top, btn.bottom] };
        });
        assert.ok(start.btn[0] >= start.card[0] && start.btn[1] <= start.card[1] && start.btn[1] <= h, `${w}x${h}: 도전 시작하기 ${start.btn} inside the card ${start.card}`);
        await page.click('#startBtn');
        await page.clock.runFor(900);
        const m = await page.evaluate(() => ({
          lastChoice: Math.max(...[...document.querySelectorAll('.choice-btn')].map((b) => b.getBoundingClientRect().bottom)),
          hScroll: document.documentElement.scrollWidth > innerWidth,
          nameHeight: document.getElementById('playerNameTag').getBoundingClientRect().height,
          scoreHeight: document.getElementById('scoreDisplay').getBoundingClientRect().height,
          transition: getComputedStyle(document.querySelector('.choice-btn')).transitionDuration,
        }));
        assert.ok(m.lastChoice <= h, `${w}x${h}: last choice ends at ${m.lastChoice}`);
        assert.equal(m.hScroll, false, `${w}x${h}: no sideways scroll`);
        assert.ok(m.nameHeight < 30 && m.scoreHeight < 30, `${w}x${h}: name and score on one line`);
        assert.equal(m.transition, '0s');
        // Let the run end: 다시 도전하기 must be inside the end screen card without scrolling.
        await page.clock.runFor(35000);
        await page.locator('#endScreen').waitFor({ state: 'visible' });
        const end = await page.evaluate(() => {
          const card = document.getElementById('endScreen').getBoundingClientRect();
          const btn = document.getElementById('retryBtn').getBoundingClientRect();
          return { card: [card.top, card.bottom], btn: [btn.top, btn.bottom] };
        });
        assert.ok(end.btn[0] >= end.card[0] && end.btn[1] <= end.card[1] && end.btn[1] <= h, `${w}x${h}: 다시 도전하기 ${end.btn} inside the card ${end.card}`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await alone.close();
  }
});

test('browser: motion: right answers pop, wrong ones shake, new choices rise in; reduced motion turns it all off', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const alone = await serveAlone();
  try {
    for (const reducedMotion of ['no-preference', 'reduce']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
      try {
        await page.goto(alone.url);
        await page.locator('#startBtn:not([disabled])').waitFor();
        await page.click('#startBtn');
        const rise = await page.locator('.choice-btn').nth(2).evaluate((b) => [getComputedStyle(b).animationName, getComputedStyle(b).animationDelay]);
        await page.locator('.choice-btn:not([disabled])').first().waitFor({ timeout: 3000 }); // real time: unlocks after 800 ms
        const right = await rightChoice(page);
        await page.locator('.choice-btn').nth((right + 1) % 4).click(); // a wrong pick
        const anim = await page.evaluate(() => ({
          wrong: getComputedStyle(document.querySelector('.choice-btn.wrong')).animationName,
          answer: getComputedStyle(document.querySelector('.choice-btn.answer')).animationName,
          tally: getComputedStyle(document.getElementById('wrongCount')).animationName,
        }));
        if (reducedMotion === 'reduce') {
          assert.deepEqual([rise[0], anim.wrong, anim.answer, anim.tally], ['none', 'none', 'none', 'none']);
        } else {
          assert.deepEqual(rise, ['rise-in', '0.08s'], 'the third choice rises in 80 ms after the first');
          assert.deepEqual(anim, { wrong: 'shake', answer: 'pop', tally: 'bump' });
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await alone.close();
  }
});

test('browser: framed by a page that is not a shell, the game says so and plays as practice', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const alone = await serveAlone();
  const page = await browser.newPage({ viewport: { width: 800, height: 900 } });
  try {
    await page.clock.install();
    await page.goto(`${alone.url}parent.html`);
    const game = page.frameLocator('iframe');
    await game.locator('#startBtn').waitFor();
    await page.clock.runFor(1000);
    await game.getByText('선생님 화면과 연결하는 중…').waitFor({ timeout: 3000 });
    assert.equal(await game.locator('#startBtn').isDisabled(), true);
    await page.clock.runFor(10000); // the SDK waits 10 s for ready
    await game.getByText('선생님 화면과 연결하지 못했어요 (TIMEOUT). 기록되지 않는 연습 모드로 해요.').waitFor({ timeout: 3000 });
    assert.equal(await game.locator('#startBtn').isEnabled(), true);
    assert.equal(await game.locator('#hud').isVisible(), false);
  } finally {
    await page.close();
    await alone.close();
  }
});
