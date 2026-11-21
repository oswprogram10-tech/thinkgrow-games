// games/word_match (a no-build HTML game): the package passes the packager, the files satisfy the game CSP,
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
import { PAIR_POINTS, buildResult, maxScore } from '../games/word_match/result.js';

const GAME_DIR = join(ROOT, 'games', 'word_match');
const PAIR_COUNT = 4; // PAIRS.length in games/word_match/game.js
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1' : false;

test('word_match manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-word-match');
  assert.deepEqual(manifest.permissions, ['result', 'progress']);
});

test('word_match builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  assert.deepEqual(built.warnings, []);
  assert.equal(built.fileName, 'tg-word-match-1.0.0.zip');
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
  assert.equal((js.match(/^\s+\{ id: \d+, term:/gm) || []).length, PAIR_COUNT, 'PAIR_COUNT matches the pair list');
});

test('score helpers: 25 points per pair, maxScore = 25 x pairs', () => {
  assert.equal(PAIR_POINTS, 25);
  assert.equal(maxScore(PAIR_COUNT), 100);
  assert.deepEqual(buildResult({ matched: 0, pairCount: 4, durationMs: 0 }), { score: 0, maxScore: 100, correct: 0, total: 4, durationMs: 0 });
  assert.deepEqual(buildResult({ matched: 2, pairCount: 4, durationMs: 1234.4 }), { score: 50, maxScore: 100, correct: 2, total: 4, durationMs: 1234 });
  assert.deepEqual(buildResult({ matched: 4, pairCount: 4, durationMs: 9000 }), { score: 100, maxScore: 100, correct: 4, total: 4, durationMs: 9000 });
  assert.equal(buildResult({ matched: 9, pairCount: 4, durationMs: 1 }).score, 100, 'matched is clamped to the pair count');
  assert.equal(buildResult({ matched: -1, pairCount: 4, durationMs: -5 }).score, 0);
  assert.equal(buildResult({ matched: NaN, pairCount: 4, durationMs: NaN }).durationMs, 0);
  assert.equal(buildResult({ matched: 1, pairCount: 4, durationMs: 9e7 }).durationMs, 86400000, 'durationMs stays within the schema (24 h)');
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
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-wm-'));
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

const shellLog = (page) => page.evaluate(() => window.__devShell.log.map((e) => ({ dir: e.dir, type: e.type, accepted: e.accepted })));
const shellState = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
const waitExit = (page) => page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });

async function matchPair(game, id) {
  const tiles = game.locator(`.tile[data-id="${id}"]`);
  await tiles.nth(0).click();
  await tiles.nth(1).click();
}

test('browser: matching every pair sends one result automatically; retry is practice only', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('all');
  try {
    assert.equal(await page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).waitFor({ timeout: 15000 });
    await game.getByText('참가자: 연습생 7').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '게임 시작' }).click();
    await game.locator('.tile').first().waitFor();
    assert.equal(await game.locator('.tile').count(), PAIR_COUNT * 2);

    // A wrong pair first: no points, and the tiles unlock again.
    const wrongA = game.locator('.tile[data-id="1"]').first();
    const wrongB = game.locator('.tile[data-id="2"]').first();
    await wrongA.click();
    await wrongB.click();
    await game.locator('.tile.selected').first().waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await game.locator('#scoreDisplay').innerText(), '0점');

    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(game, id);
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 10000 });
    const state = await shellState(page);
    assert.equal(state.result.score, PAIR_POINTS * PAIR_COUNT);
    assert.equal(state.result.maxScore, 100);
    assert.equal(state.result.correct, PAIR_COUNT);
    assert.equal(state.result.total, PAIR_COUNT);
    assert.ok(Number.isInteger(state.result.durationMs));
    assert.equal(state.exited, false, 'the game does not exit by itself');

    // Retry in the shell: practice only, with the notice, and no second result.
    await game.getByRole('button', { name: '다시 하기' }).click();
    await game.getByText('이번 판은 연습이라 결과를 보내지 않아요.').waitFor({ timeout: 3000 });
    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(game, id);
    await game.locator('#endScreen').waitFor({ state: 'visible', timeout: 5000 });
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);

    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.deepEqual(incoming.filter((e) => !e.accepted), []);
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1, 'the result is sent once');
    assert.ok(incoming.some((e) => e.type === 'progress'));
    const types = incoming.map((e) => e.type);
    assert.ok(types.indexOf('ready') >= 0 && types.indexOf('ready') < types.indexOf('result'));
    assert.ok(types.indexOf('result') < types.indexOf('exit'));
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the end button sends the score so far, then exits', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('partial');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchPair(game, 3);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    const state = await shellState(page);
    assert.equal(state.result.score, 25);
    assert.equal(state.result.correct, 1);
    assert.equal(state.result.total, PAIR_COUNT);
    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1);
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
    await waitExit(page);
    const state = await shellState(page);
    assert.deepEqual({ ...state.result, durationMs: 0 }, { score: 0, maxScore: 100, correct: 0, total: PAIR_COUNT, durationMs: 0 });
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher end in the middle of a run sends the score so far and locks the game', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('teacher');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchPair(game, 1);
    await matchPair(game, 2);
    await page.click('#end');
    await game.getByText('선생님이 게임을 끝냈어요.').waitFor({ timeout: 5000 });
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    const state = await shellState(page);
    assert.equal(state.result.correct, 2);
    assert.equal(state.result.score, 2 * PAIR_POINTS);
    assert.equal(await game.locator('#endBadge').innerText(), '여기까지!');
    assert.equal(await game.getByRole('button', { name: '게임 끝내기', exact: true }).isDisabled(), true);
    assert.equal(await game.getByRole('button', { name: '다시 하기' }).isVisible(), false);
    assert.equal((await shellLog(page)).filter((e) => e.dir === 'in' && e.type === 'result').length, 1);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher end right after the last pair still sends the full result', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('teacher-last');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(game, id);
    await page.click('#end'); // inside the 500 ms before the end screen
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    assert.equal((await shellState(page)).result.correct, PAIR_COUNT);
    assert.equal(await game.locator('#endBadge').innerText(), '클리어!');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: while the teacher pauses, cards do not react and the pause is left out of durationMs', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('pause');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await page.click('#pause');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ timeout: 3000 });
    const tiles = game.locator('.tile[data-id="1"]');
    await tiles.nth(0).click({ force: true });
    await tiles.nth(1).click({ force: true });
    assert.equal(await game.locator('#scoreDisplay').innerText(), '0점');
    await page.waitForTimeout(1500);
    await page.click('#resume');
    await game.locator('#pauseScreen').waitFor({ state: 'hidden', timeout: 3000 });
    await matchPair(game, 1);
    assert.equal(await game.locator('#scoreDisplay').innerText(), `${PAIR_POINTS}점`);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    assert.ok((await shellState(page)).result.durationMs < 1500, 'the 1.5 s pause is not counted');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: pressing the end button while the automatic send is in flight exits once it is delivered', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('exit-sending', { delayResultMs: 1500 });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(game, id);
    await game.getByText('결과를 보내는 중이에요…').waitFor({ timeout: 3000 });
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    assert.equal(await game.locator('#sendStatus').innerText(), '결과를 보내는 중이에요…', 'the status is not wiped');
    await waitExit(page);
    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1);
    assert.deepEqual(incoming.filter((e) => !e.accepted), [], 'no progress arrives after the exit');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the end button right after the last pair keeps the sent status', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('exit-finish');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(game, id);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click(); // inside the 500 ms finish delay
    await waitExit(page);
    await page.waitForTimeout(800); // the old finish timer fired here and wiped the status
    assert.equal(await game.locator('#sendStatus').innerText(), '결과를 보냈어요.');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a lost result can be sent again, and the end button then exits', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('resend', { dropResult: true });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchPair(game, 1);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await game.getByText('결과를 보내지 못했어요. 잠시 뒤 다시 보내 주세요.').waitFor({ timeout: 10000 });
    assert.equal(await game.getByRole('button', { name: '다시 하기' }).isVisible(), false);
    await page.evaluate(() => { window.__dropResult = false; });
    await game.getByRole('button', { name: '다시 보내기' }).click();
    await waitExit(page); // the player asked to end: no second press needed
    assert.equal((await shellState(page)).result.correct, 1);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a result the shell refuses for good does not trap the player', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('refused', { refuseResult: 'RUN_ENDED' });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchPair(game, 1);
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
    await game.getByRole('button', { name: '게임 시작' }).click();
    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(game, id);
    await game.getByText('미리보기라 결과를 보내지 않아요.').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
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
    await page.getByRole('button', { name: '게임 시작' }).click();
    for (let id = 1; id <= PAIR_COUNT; id += 1) await matchPair(page, id);
    await page.getByText('연습 모드라 결과를 보내지 않아요.').waitFor({ timeout: 5000 });
    assert.equal(await page.getByRole('button', { name: '게임 끝내기' }).isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
