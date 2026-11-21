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
import { ANSWER_DELAY_MS, MAX_SCORE, TOTAL_TIME_SEC, buildResult, gainFor, maxAnswers, maxScore } from '../games/fraction_blitz/result.js';

const GAME_DIR = join(ROOT, 'games', 'fraction_blitz');
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1' : false;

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
  assert.equal(built.fileName, 'tg-fraction-blitz-1.0.1.zip');
  assert.ok(built.files.includes('thinkgrow-game-sdk.js'));
  const check = inspectZip(built.zip);
  assert.equal(check.ok, true, check.errors.join('\n'));
  const paths = readZip(built.zip).map((e) => e.path).sort();
  assert.deepEqual(paths, ['game.js', 'index.html', 'manifest.json', 'result.js', 'thinkgrow-game-sdk.js']);
});

test('sources have no inline scripts, no on*= attributes, no external addresses and no old SDK', () => {
  const html = readFileSync(join(GAME_DIR, 'index.html'), 'utf8');
  const js = readFileSync(join(GAME_DIR, 'game.js'), 'utf8');
  assert.deepEqual(checkHtml('index.html', html, new Set(['index.html', 'game.js', 'result.js', 'thinkgrow-game-sdk.js'])).errors, []);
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
  assert.equal(ANSWER_DELAY_MS, 550);
  assert.equal(maxAnswers(), 55); // answers at t = 0, 550, ..., 29700 ms
  assert.equal(maxAnswers(30, 1000), 30);
  assert.equal(gainFor(1), 12);
  assert.equal(gainFor(55), 120);
  assert.equal(MAX_SCORE, 3630); // 55 * 10 + 2 * (55 * 56 / 2)
  assert.equal(maxScore(), MAX_SCORE);
  assert.equal(maxScore(1, 1000), 12); // one answer, combo 1
});

test('buildResult keeps the score inside 0..maxScore and the counts consistent', () => {
  assert.equal(buildResult({ score: 1, correct: 1, total: 1, durationMs: 9e7 }).durationMs, 86400000, 'durationMs stays within the schema (24 h)');
  assert.deepEqual(buildResult({ score: 0, correct: 0, total: 0, durationMs: 0 }), { score: 0, maxScore: 3630, correct: 0, total: 0, durationMs: 0 });
  assert.deepEqual(buildResult({ score: 36, correct: 3, total: 4, durationMs: 30012.6 }), { score: 36, maxScore: 3630, correct: 3, total: 4, durationMs: 30013 });
  assert.equal(buildResult({ score: MAX_SCORE, correct: 55, total: 55, durationMs: 29700 }).score, MAX_SCORE);
  assert.equal(buildResult({ score: MAX_SCORE + 1, correct: 1, total: 1, durationMs: 1 }).score, MAX_SCORE, 'clamped to the maximum');
  assert.equal(buildResult({ score: -5, correct: 0, total: 0, durationMs: -1 }).score, 0);
  assert.equal(buildResult({ score: -5, correct: 0, total: 0, durationMs: -1 }).durationMs, 0);
  assert.equal(buildResult({ score: 10, correct: 9, total: 4, durationMs: 1 }).correct, 4, 'correct never exceeds total');
  assert.equal(buildResult({ score: NaN, correct: NaN, total: NaN, durationMs: NaN }).score, 0);
  // A best-case run (every answer right, as fast as the game allows) is exactly the maximum.
  let best = 0;
  for (let combo = 1; combo <= maxAnswers(); combo += 1) best += gainFor(combo);
  assert.equal(best, MAX_SCORE);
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

async function openShell(name, { mode = 'play', delayResultMs = null, dropResult = false, refuseResult = null } = {}) {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-fb-'));
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  const zipPath = join(tmp, `${name}-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  if (refuseResult) {
    // A shell that refuses every result with the given error code.
    await page.addInitScript((code) => {
      window.addEventListener('message', (e) => {
        if (!e.data || e.data.type !== 'result') return;
        e.stopImmediatePropagation();
        e.source.postMessage({ sdk: 'thinkgrow', v: e.data.v, id: e.data.id, type: 'reply', payload: { ok: false, error: { code, message: 'refused' } } }, '*');
      });
    }, refuseResult);
  }
  if (delayResultMs !== null || dropResult) {
    // A slow or lossy shell: hold back (or drop) the game's result messages before the dev shell sees them.
    // window.__dropResult can be switched off later to let the next result through.
    await page.addInitScript(({ delay, drop }) => {
      window.__dropResult = drop;
      window.addEventListener('message', (e) => {
        if (!e.data || e.data.type !== 'result' || e.__late) return;
        if (window.__dropResult) { e.stopImmediatePropagation(); return; }
        if (delay === null) return;
        e.stopImmediatePropagation();
        setTimeout(() => {
          const late = new MessageEvent('message', { data: e.data, source: e.source, origin: e.origin });
          late.__late = true;
          window.dispatchEvent(late);
        }, delay);
      });
    }, { delay: delayResultMs, drop: dropResult });
  }
  const problems = [];
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (/favicon/.test(msg.location().url)) return; // the dev shell has no favicon
    if (msg.type() === 'error' || /content security policy|refused to/i.test(msg.text())) problems.push(`console ${msg.type()}: ${msg.text()} ${msg.location().url}`);
  });
  await page.goto(shell.shellUrl);
  await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
  return { shell, page, problems, game: page.frameLocator('iframe') };
}

const shellState = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
const waitExit = (page) => page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
const gameFrame = (page) => page.frames().find((f) => f !== page.mainFrame());

/** Click the right choice of the question on screen (same value as top1/bot1 x top2/bot2). */
async function answerRight(game) {
  await game.locator('.choice-btn:not([disabled])').first().waitFor({ timeout: 5000 });
  const tops = (await game.locator('#mathExpr .frac-top').allInnerTexts()).map(Number);
  const bots = (await game.locator('#mathExpr .frac-bot').allInnerTexts()).map(Number);
  const choices = await game.locator('.choice-btn').allInnerTexts();
  const index = choices.findIndex((c) => {
    const [n, d] = c.split('/').map(Number);
    return n * bots[0] * bots[1] === tops[0] * tops[1] * d;
  });
  assert.ok(index >= 0, `a correct choice exists among ${choices}`);
  await game.locator('.choice-btn').nth(index).click();
}

const shellLog = (page) => page.evaluate(() => window.__devShell.log.map((e) => ({ dir: e.dir, type: e.type, accepted: e.accepted })));

test('browser: fraction_blitz starts, scores a correct answer, ends with one result and exit', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('end');
  try {
    assert.equal(await page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).waitFor({ timeout: 15000 });
    await game.getByText('참가자: 연습생 7').waitFor({ timeout: 5000 });
    const start = game.getByRole('button', { name: '도전 시작하기' });
    await start.click();
    await game.locator('#startScreen').waitFor({ state: 'hidden' });

    // Solve the shown question: the right choice has the same value as top1/bot1 * top2/bot2.
    const tops = (await game.locator('#mathExpr .frac-top').allInnerTexts()).map(Number);
    const bots = (await game.locator('#mathExpr .frac-bot').allInnerTexts()).map(Number);
    const choices = await game.locator('.choice-btn').allInnerTexts();
    const index = choices.findIndex((c) => {
      const [n, d] = c.split('/').map(Number);
      return n * bots[0] * bots[1] === tops[0] * tops[1] * d;
    });
    assert.ok(index >= 0, `a correct choice exists among ${choices}`);
    await game.locator('.choice-btn').nth(index).click();
    await game.getByText('1 콤보 달성').waitFor({ timeout: 3000 });

    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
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
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.deepEqual({ ...state.result, durationMs: 0 }, { score: 0, maxScore: MAX_SCORE, correct: 0, total: 0, durationMs: 0 });
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the 30 second timer sends the result once; retry then is practice and sends nothing', { skip, timeout: 120000 }, async () => {
  const { shell, page, problems, game } = await openShell('timer');
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 45000 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.score, 0);
    assert.equal(state.result.total, 0);
    assert.ok(state.result.durationMs >= 29000 && state.result.durationMs <= 33000, `durationMs ${state.result.durationMs}`);
    assert.ok(state.result.score <= state.result.maxScore);
    assert.equal(state.exited, false, 'the game does not exit by itself');

    // Retry: practice only, with the notice line, and the result is not sent again.
    await game.getByRole('button', { name: '다시 도전하기' }).click();
    await game.getByText('이번 도전은 연습이라 결과를 보내지 않아요.').waitFor({ timeout: 3000 });
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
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

test('browser: a teacher end in the middle of a run sends the score so far and locks the game', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('teacher');
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await answerRight(game);
    await game.getByText('1 콤보 달성').waitFor({ timeout: 3000 });
    await page.click('#end');
    await game.getByText('선생님이 게임을 끝냈어요.').waitFor({ timeout: 5000 });
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    const state = await shellState(page);
    assert.equal(state.result.correct, 1);
    assert.equal(state.result.score, gainFor(1));
    assert.equal(await game.getByRole('button', { name: '게임 끝내기', exact: true }).isDisabled(), true);
    assert.equal(await game.getByRole('button', { name: '다시 도전하기' }).isVisible(), false);
    assert.equal((await shellLog(page)).filter((e) => e.dir === 'in' && e.type === 'result').length, 1);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a pause stops the 30 s clock and the answers, and is left out of durationMs', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('pause');
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await page.waitForTimeout(1000);
    await page.click('#pause');
    await game.locator('#pauseScreen').waitFor({ state: 'visible', timeout: 3000 });
    assert.equal(await game.locator('#notice').innerText(), '선생님이 잠시 멈췄어요.');
    assert.equal(await game.getByRole('button', { name: '게임 끝내기', exact: true }).isDisabled(), true);
    const width = () => game.locator('#timerBar').evaluate((el) => parseFloat(el.style.width));
    const before = await width();
    // A click sent straight to a choice (past the overlay and inert): the game itself ignores it.
    await gameFrame(page).evaluate(() => document.querySelector('.choice-btn').dispatchEvent(new MouseEvent('click', { bubbles: true })));
    await page.waitForTimeout(3000);
    assert.equal(await width(), before, 'the clock does not run while paused');
    assert.equal(await game.locator('#comboTag').innerText(), '', 'no answer was taken');
    await page.click('#resume');
    await game.locator('#pauseScreen').waitFor({ state: 'hidden', timeout: 3000 });
    await answerRight(game);
    await game.getByText('1 콤보 달성').waitFor({ timeout: 3000 });
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    const { result } = await shellState(page);
    assert.ok(result.durationMs < 3000, `the 3 s pause is not counted (${result.durationMs} ms)`);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: pressing the end button again while the send is in flight keeps the status and exits once', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('exit-sending', { delayResultMs: 1500 });
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await answerRight(game);
    const exit = game.getByRole('button', { name: '게임 끝내기', exact: true });
    await exit.click();
    await game.getByText('결과를 보내는 중이에요…').waitFor({ timeout: 3000 });
    await exit.click();
    assert.equal(await game.locator('#sendStatus').innerText(), '결과를 보내는 중이에요…', 'the status is not wiped');
    await waitExit(page);
    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1);
    assert.equal(incoming.filter((e) => e.type === 'exit').length, 1);
    assert.deepEqual(incoming.filter((e) => !e.accepted), [], 'no progress arrives after the exit');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a lost result can be sent again, and the end button then exits', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('resend', { dropResult: true });
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await answerRight(game);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await game.getByText('결과를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.').waitFor({ timeout: 10000 });
    assert.equal(await game.getByRole('button', { name: '다시 도전하기' }).isVisible(), false);
    await page.evaluate(() => { window.__dropResult = false; });
    await game.getByRole('button', { name: '다시 보내기' }).click();
    await waitExit(page); // the player asked to end: no second press needed
    assert.equal((await shellState(page)).result.correct, 1);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the app refusing a result because the room closed does not trap the player', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('refused-app', { refuseResult: 'ROOM_STOPPED' });
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    assert.equal(await game.locator('#sendStatus').innerText(), '결과를 보내지 못했어요. 선생님께 알려 주세요.');
    assert.equal((await shellState(page)).exitReason, 'error');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a result the shell refuses for good does not trap the player', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('refused', { refuseResult: 'RUN_ENDED' });
  try {
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await answerRight(game);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    assert.equal(await game.locator('#sendStatus').innerText(), '결과를 보내지 못했어요. 선생님께 알려 주세요.');
    assert.equal((await shellState(page)).exitReason, 'error');
    assert.equal(await game.getByRole('button', { name: '다시 보내기' }).isVisible(), false);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: in preview mode nothing is sent', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('preview', { mode: 'preview' });
  try {
    await game.getByText('참가자: 연습생 7 (미리보기)').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '도전 시작하기' }).click();
    await answerRight(game);
    await page.waitForTimeout(1200);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    assert.equal(await game.locator('#sendStatus').innerText(), '미리보기라 결과를 보내지 않아요.');
    const types = (await shellLog(page)).filter((e) => e.dir === 'in').map((e) => e.type);
    assert.deepEqual(types.filter((t) => t === 'result' || t === 'progress'), []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: without a shell the game runs alone as practice and has no end button', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream' });
    res.end(data);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.getByText('참가자: 연습').waitFor({ timeout: 10000 });
    await page.getByRole('button', { name: '도전 시작하기' }).click();
    await page.locator('.choice-btn').first().click();
    assert.equal(await page.getByRole('button', { name: '게임 끝내기' }).isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
