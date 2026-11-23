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
import { MISS_PENALTY, PAIR_POINTS, buildResult, maxScore, scoreOf } from '../games/word_match/result.js';
import { DEFAULT_PAIR_COUNT, DEFAULT_SET_ID, MAX_PAIR_COUNT, MIN_PAIR_COUNT, WORD_SETS, pickPairs, readConfig, shuffle } from '../games/word_match/words.js';

const GAME_DIR = join(ROOT, 'games', 'word_match');
const PAIR_COUNT = DEFAULT_PAIR_COUNT; // pairs per game without a teacher config
const DEF_OF = new Map(WORD_SETS.flatMap((set) => set.pairs.map((p) => [p.term, p.def])));
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1' : false;

test('word_match manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-word-match');
  assert.deepEqual(manifest.permissions, ['result', 'progress', 'content']);
  // The app recomputes a teacher-content score with this rule: it must be the game's own formula.
  assert.deepEqual(manifest.contentScoring, { pointsPerPair: PAIR_POINTS, pointsPerMiss: MISS_PENALTY });
});

test('word_match builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  assert.deepEqual(built.warnings, []);
  assert.equal(built.fileName, 'tg-word-match-1.1.0.zip');
  assert.ok(built.files.includes('thinkgrow-game-sdk.js'));
  const check = inspectZip(built.zip);
  assert.equal(check.ok, true, check.errors.join('\n'));
  assert.deepEqual(check.manifest.contentScoring, { pointsPerPair: 25, pointsPerMiss: 10 }, 'the app reads the scoring rule from the package');
  const paths = readZip(built.zip).map((e) => e.path).sort();
  assert.deepEqual(paths, ['game.js', 'index.html', 'manifest.json', 'result.js', 'thinkgrow-game-sdk.js', 'words.js']);
});

test('sources have no inline scripts, no on*= attributes, no external addresses and no old SDK', () => {
  const html = readFileSync(join(GAME_DIR, 'index.html'), 'utf8');
  const js = readFileSync(join(GAME_DIR, 'game.js'), 'utf8');
  assert.deepEqual(checkHtml('index.html', html, new Set(['index.html', 'game.js', 'result.js', 'words.js', 'thinkgrow-game-sdk.js'])).errors, []);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i, 'no inline <script>');
  assert.doesNotMatch(html, /<[a-z][^>]*?\son[a-z]+\s*=/i, 'no on*= attributes');
  assert.doesNotMatch(html, /(?:href|src)=["']https?:|googleapis|gstatic/i);
  assert.deepEqual(checkCss('index.html', html.match(/<style>([\s\S]*?)<\/style>/)[1]).errors, []);
  for (const [name, text] of [['index.html', html], ['game.js', js]]) {
    assert.doesNotMatch(text, /game_sdk\.js|ClassroomGame/, `${name} has no old SDK reference`);
  }
  assert.match(js, /from '\.\/thinkgrow-game-sdk\.js'/);
  assert.match(html, /게임 끝내기/);
  assert.ok(html.includes(`틀리면 ${MISS_PENALTY}점이 깎여요`), 'the start screen states the penalty');
  assert.doesNotMatch(js, /dataset\.id|data-id/, 'the pair of a card is not written into the DOM');
});

test('score helpers: 25 points per pair, minus 10 per wrong try (not below 0), maxScore = 25 x pairs', () => {
  assert.equal(PAIR_POINTS, 25);
  assert.equal(MISS_PENALTY, 10);
  assert.equal(maxScore(PAIR_COUNT), 150);
  assert.deepEqual(buildResult({ matched: 0, pairCount: 6, durationMs: 0 }), { score: 0, maxScore: 150, correct: 0, total: 6, durationMs: 0 });
  assert.deepEqual(buildResult({ matched: 2, mistakes: 3, pairCount: 6, durationMs: 1234.4 }), { score: 20, maxScore: 150, correct: 2, total: 6, durationMs: 1234 });
  assert.deepEqual(buildResult({ matched: 6, pairCount: 6, durationMs: 9000 }), { score: 150, maxScore: 150, correct: 6, total: 6, durationMs: 9000 });
  assert.equal(buildResult({ matched: 1, mistakes: 9, pairCount: 6, durationMs: 1 }).score, 0, 'never below 0');
  assert.equal(buildResult({ matched: 9, pairCount: 6, durationMs: 1 }).score, 150, 'matched is clamped to the pair count');
  assert.equal(buildResult({ matched: -1, mistakes: -4, pairCount: 6, durationMs: -5 }).score, 0);
  assert.equal(buildResult({ matched: NaN, pairCount: 6, durationMs: NaN }).durationMs, 0);
  assert.equal(buildResult({ matched: 1, pairCount: 6, durationMs: 9e7 }).durationMs, 86400000, 'durationMs stays within the schema (24 h)');
  assert.equal(scoreOf(3, 2), 55);
});

test('word sets: no definition contains its own term, cards stay short, terms are unique', () => {
  assert.deepEqual(WORD_SETS.map((s) => s.id), ['g12', 'g34', 'g56']);
  const squash = (t) => t.replace(/\s+/g, '');
  for (const set of WORD_SETS) {
    assert.ok(set.pairs.length >= MAX_PAIR_COUNT, `${set.id} has enough pairs for the largest game`);
    assert.equal(new Set(set.pairs.map((p) => p.term)).size, set.pairs.length, `${set.id}: terms are unique`);
    assert.equal(new Set(set.pairs.map((p) => p.def)).size, set.pairs.length, `${set.id}: definitions are unique`);
    for (const { term, def } of set.pairs) {
      assert.ok(!squash(def).includes(squash(term)), `${set.id}: "${def}" gives away "${term}"`);
      assert.ok(term.length <= 10 && def.length <= 30, `${set.id}: "${term}" / "${def}" is too long`);
    }
  }
});

test('word sets: teacher config is checked and falls back to the defaults', () => {
  const def = readConfig(undefined);
  assert.equal(def.set.id, DEFAULT_SET_ID);
  assert.equal(def.pairCount, DEFAULT_PAIR_COUNT);
  assert.equal(readConfig({ set: 'g56', pairs: 4 }).set.id, 'g56');
  assert.equal(readConfig({ set: 'g56', pairs: 4 }).pairCount, 4);
  assert.equal(readConfig({ grade: 1 }).set.id, 'g12');
  assert.equal(readConfig({ grade: 6 }).set.id, 'g56');
  assert.equal(readConfig({ set: 'g12', grade: 6 }).set.id, 'g12', 'set wins over grade');
  assert.equal(readConfig({ set: 'nope', grade: 9, pairs: 'x' }).set.id, DEFAULT_SET_ID);
  assert.equal(readConfig({ pairs: 1 }).pairCount, MIN_PAIR_COUNT);
  assert.equal(readConfig({ pairs: 99 }).pairCount, MAX_PAIR_COUNT);
  assert.equal(readConfig({ pairs: 4.5 }).pairCount, DEFAULT_PAIR_COUNT);
  assert.equal(readConfig([1, 2]).set.id, DEFAULT_SET_ID);
});

test('shuffle is a uniform permutation and pickPairs picks different pairs', () => {
  let seed = 12345;
  const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const items = [0, 1, 2, 3, 4, 5, 6, 7];
  const firstSlot = new Array(8).fill(0);
  const runs = 40000;
  for (let n = 0; n < runs; n += 1) {
    const out = shuffle(items, rng);
    assert.deepEqual([...out].sort(), items);
    firstSlot[out[0]] += 1;
  }
  for (const c of firstSlot) assert.ok(Math.abs(c / runs - 1 / 8) < 0.015, `slot share ${c / runs}`);
  assert.deepEqual(items, [0, 1, 2, 3, 4, 5, 6, 7], 'the input is not changed');
  const picked = pickPairs(WORD_SETS[0], 5, rng);
  assert.equal(picked.length, 5);
  assert.equal(new Set(picked.map((p) => p.term)).size, 5);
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

async function openShell(name, { mode = 'play', config = {}, content = null, delayResultMs = null, dropResult = false, refuseResult = null, dropCheck = false } = {}) {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-wm-'));
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  const zipPath = join(tmp, `${name}-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode, config }, content });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  if (dropCheck) {
    // The shell never answers a check (as if the app server did not respond); window.__dropCheck switches it off.
    await page.addInitScript(() => {
      window.__dropCheck = true;
      window.addEventListener('message', (e) => {
        if (window.__dropCheck && e.data && e.data.type === 'check') e.stopImmediatePropagation();
      });
    });
  }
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

// The game keeps the pair of a card out of the DOM, so the tests find pairs by their text (words.js).
const exactly = (text) => new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const card = (root, text) => root.locator('.tile').filter({ hasText: exactly(text) });
const openTerms = (root) => root.locator('.tile.term:not(.matched)').allInnerTexts();

async function matchOne(root, options) {
  const [term] = await openTerms(root);
  await card(root, term).click(options);
  await card(root, DEF_OF.get(term)).click(options);
}

async function matchAll(root) {
  for (let left = (await openTerms(root)).length; left > 0; left -= 1) await matchOne(root);
}

/** One wrong try: a term with the definition of another term. */
async function wrongPair(root) {
  const [a, b] = await openTerms(root);
  await card(root, a).click();
  await card(root, DEF_OF.get(b)).click();
  await root.locator('.tile.wrong').first().waitFor({ state: 'detached', timeout: 3000 });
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

    // A wrong pair first: no points (not below 0), one mistake counted, and the tiles unlock again.
    await wrongPair(game);
    assert.equal(await game.locator('#scoreDisplay').innerText(), '0점');
    assert.equal(await game.locator('#missDisplay').innerText(), '틀린 횟수 1');

    await matchAll(game);
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 10000 });
    const state = await shellState(page);
    assert.equal(state.result.score, PAIR_POINTS * PAIR_COUNT - MISS_PENALTY, 'one wrong try costs 10 points');
    assert.equal(state.result.maxScore, maxScore(PAIR_COUNT));
    assert.equal(state.result.correct, PAIR_COUNT);
    assert.equal(state.result.total, PAIR_COUNT);
    assert.ok(Number.isInteger(state.result.durationMs));
    assert.equal(state.exited, false, 'the game does not exit by itself');

    // Retry in the shell: practice only, with the notice, and no second result.
    await game.getByRole('button', { name: '다시 하기' }).click();
    await game.getByText('이번 판은 연습이라 결과를 보내지 않아요.').waitFor({ timeout: 3000 });
    await matchAll(game);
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
    await matchOne(game);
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
    assert.deepEqual({ ...state.result, durationMs: 0 }, { score: 0, maxScore: maxScore(PAIR_COUNT), correct: 0, total: PAIR_COUNT, durationMs: 0 });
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
    await matchOne(game);
    await matchOne(game);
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
    await matchAll(game);
    assert.equal(await game.locator('#endScreen').isHidden(), true, 'still inside the 500 ms before the end screen');
    await page.click('#end');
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
    await game.locator('#pauseScreen').waitFor({ state: 'visible', timeout: 3000 });
    assert.equal(await game.locator('#notice').innerText(), '선생님이 잠시 멈췄어요.', 'said in the live region');
    assert.equal(await game.getByRole('button', { name: '게임 끝내기', exact: true }).isDisabled(), true);
    // Click events sent straight to the cards (past the overlay and inert): the game itself ignores them.
    const [term] = await openTerms(game);
    const frame = page.frames().find((f) => f !== page.mainFrame());
    await frame.evaluate(([t, d]) => {
      for (const text of [t, d]) [...document.querySelectorAll('.tile')].find((b) => b.textContent === text).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }, [term, DEF_OF.get(term)]);
    assert.equal(await game.locator('#scoreDisplay').innerText(), '0점');
    assert.equal(await card(game, term).getAttribute('aria-pressed'), 'false');
    await page.waitForTimeout(3000);
    await page.click('#resume');
    await game.locator('#pauseScreen').waitFor({ state: 'hidden', timeout: 3000 });
    await matchOne(game);
    assert.equal(await game.locator('#scoreDisplay').innerText(), `${PAIR_POINTS}점`);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await waitExit(page);
    assert.ok((await shellState(page)).result.durationMs < 2500, 'the 3 s pause is not counted');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: pressing the end button while the automatic send is in flight exits once it is delivered', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('exit-sending', { delayResultMs: 1500 });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchAll(game);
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

test('browser: choosing in the same column moves the choice for free, a second press puts it down, and choosing never re-wraps a card', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('choose');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    const [a, b] = await openTerms(game);
    await card(game, a).click();
    await card(game, b).click(); // same column: b is chosen instead
    assert.equal(await card(game, a).getAttribute('aria-pressed'), 'false');
    assert.equal(await card(game, b).getAttribute('aria-pressed'), 'true');
    await card(game, b).click(); // put down
    assert.equal(await card(game, b).getAttribute('aria-pressed'), 'false');
    assert.equal(await game.locator('#missDisplay').innerText(), '틀린 횟수 0');
    const defs = game.locator('.tile.def');
    const heights = async () => defs.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)));
    const before = await heights();
    for (let i = 0; i < before.length; i += 1) {
      await defs.nth(i).click();
      assert.deepEqual(await heights(), before, 'the chosen card keeps its size');
    }
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher end while the end button waits for the send does not exit the game', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('exit-then-end', { delayResultMs: 1500 });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchOne(game);
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
    await page.click('#end');
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    await page.waitForTimeout(2000);
    assert.equal((await shellState(page)).exited, false);
    assert.equal((await shellLog(page)).filter((e) => e.dir === 'in' && e.type === 'result').length, 1);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the end button right after the last pair keeps the sent status', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('exit-finish');
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchAll(game);
    assert.equal(await game.locator('#endScreen').isHidden(), true, 'still inside the 500 ms finish delay');
    await game.getByRole('button', { name: '게임 끝내기', exact: true }).click();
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
    await matchOne(game);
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

test('browser: the app refusing a result because the room closed does not trap the player', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('refused-app', { refuseResult: 'ROOM_STOPPED' });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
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
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchOne(game);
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

test('browser: after a refused result, 다시 하기 is practice and says so', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('refused-retry', { config: { pairs: 3 }, refuseResult: 'RUN_ENDED' });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await matchAll(game);
    await game.getByText('결과를 보내지 못했어요. 선생님께 알려 주세요.').waitFor({ timeout: 5000 });
    const progressBefore = (await shellLog(page)).filter((e) => e.type === 'progress').length;
    await game.getByRole('button', { name: '다시 하기' }).click();
    await game.getByText('이번 판은 연습이라 결과를 보내지 않아요.').first().waitFor({ timeout: 3000 });
    await matchAll(game);
    await game.locator('#sendStatus').getByText('이번 판은 연습이라 결과를 보내지 않아요.').waitFor({ timeout: 3000 });
    assert.equal((await shellLog(page)).filter((e) => e.type === 'progress').length, progressBefore, 'a practice run reports no progress');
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
    await matchAll(game);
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

test('browser: the teacher config picks the word set and the number of pairs', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('config', { config: { set: 'g12', pairs: 3 } });
  try {
    await game.getByText('1~2학년 낱말 · 3쌍').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '게임 시작' }).click();
    await game.locator('.tile').first().waitFor();
    const texts = await game.locator('.tile').allInnerTexts();
    assert.equal(texts.length, 6);
    const g12 = WORD_SETS.find((s) => s.id === 'g12').pairs.flatMap((p) => [p.term, p.def]);
    for (const t of texts) assert.ok(g12.includes(t), `${t} is from the 1~2학년 set`);
    await matchAll(game);
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    assert.deepEqual({ ...(await shellState(page)).result, durationMs: 0 }, { score: 75, maxScore: 75, correct: 3, total: 3, durationMs: 0 });
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: keyboard only: every card is a Tab stop, Enter and Space choose, and the run ends with the result', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('keyboard');
  try {
    await game.getByRole('button', { name: '게임 시작' }).focus();
    await page.keyboard.press('Enter');
    await game.locator('.tile').first().waitFor();
    // Tab from the first card visits all 12 cards (6 terms, then 6 definitions).
    const frame = page.frames().find((f) => f !== page.mainFrame());
    const visited = new Set();
    for (let i = 0; i < PAIR_COUNT * 2; i += 1) {
      visited.add(await frame.evaluate(() => document.activeElement.textContent));
      await page.keyboard.press('Tab');
    }
    assert.equal(visited.size, PAIR_COUNT * 2, 'each card takes focus');
    assert.equal(await game.getByRole('group', { name: '낱말' }).getByRole('button').count(), PAIR_COUNT);
    let key = 'Enter';
    for (let left = (await openTerms(game)).length; left > 0; left -= 1) {
      const [term] = await openTerms(game);
      await card(game, term).focus();
      await page.keyboard.press(key);
      assert.equal(await card(game, term).getAttribute('aria-pressed'), 'true');
      await card(game, DEF_OF.get(term)).focus();
      await page.keyboard.press(key);
      key = key === 'Enter' ? 'Space' : 'Enter';
    }
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    assert.equal(await frame.evaluate(() => document.activeElement.id), 'endTitle', 'focus moves to the end screen');
    assert.equal((await shellState(page)).result.correct, PAIR_COUNT);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: layout from a 320px phone to a 1920px TV: nothing outside the card, no word split, no sideways scroll, cards line up in rows', { skip, timeout: 120000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': name.endsWith('.html') ? 'text/html; charset=utf-8' : 'text/javascript; charset=utf-8' });
    res.end(data);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const measure = () => {
    const g = document.getElementById('game').getBoundingClientRect();
    const outside = [...document.querySelectorAll('#game *')].filter((el) => {
      if (!el.getClientRects().length) return false;
      const r = el.getBoundingClientRect();
      return r.left < g.left - 1 || r.right > g.right + 1 || r.top < g.top - 1 || r.bottom > g.bottom + 1;
    }).map((el) => el.id || el.className || el.tagName);
    const split = [];
    for (const t of document.querySelectorAll('.tile, .review li')) {
      const walker = document.createTreeWalker(t, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const text = node.textContent;
        let from = 0;
        for (const w of text.split(/\s+/).filter(Boolean)) {
          const start = text.indexOf(w, from);
          from = start + w.length;
          const r = document.createRange();
          r.setStart(node, start);
          r.setEnd(node, start + w.length);
          if (new Set([...r.getClientRects()].filter((x) => x.width > 1).map((x) => Math.round(x.top))).size > 1) split.push(w);
        }
      }
    }
    // each left card sits on the same line as the right card in the same place: centred on it, never taller
    const box = (el) => { const r = el.getBoundingClientRect(); return [Math.round(r.top + r.height / 2), Math.round(r.height)]; };
    const lefts = [...document.querySelectorAll('#terms .tile')].filter((el) => el.getClientRects().length);
    const rights = [...document.querySelectorAll('#defs .tile')].filter((el) => el.getClientRects().length);
    const unaligned = lefts.slice(0, rights.length).flatMap((el, i) => {
      const [a, b] = [box(el), box(rights[i])];
      return Math.abs(a[0] - b[0]) > 1 || a[1] > b[1] + 1 ? [`${el.textContent}/${rights[i].textContent}`] : [];
    });
    return { outside, split, sideways: document.documentElement.scrollWidth > innerWidth, unaligned };
  };
  try {
    for (const [width, height] of [[320, 568], [390, 844], [844, 390], [768, 1024], [1366, 768], [1920, 1080]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      try {
        await page.goto(`http://127.0.0.1:${server.address().port}/`);
        await page.locator('#startBtn:not([disabled])').waitFor({ timeout: 10000 });
        const clean = { outside: [], split: [], sideways: false, unaligned: [] };
        assert.deepEqual(await page.evaluate(measure), clean, `${width}x${height} start`);
        await page.click('#startBtn');
        assert.deepEqual(await page.evaluate(measure), clean, `${width}x${height} cards`);
        await matchAll(page);
        await page.locator('#endScreen').waitFor({ state: 'visible' });
        assert.deepEqual(await page.evaluate(measure), clean, `${width}x${height} end`);
        if (width >= 1024) {
          const bottom = await page.locator('#retryBtn').evaluate((el) => el.getBoundingClientRect().bottom);
          assert.ok(bottom <= height, `${width}x${height}: 다시 하기 is on screen without scrolling (${bottom}px)`);
        }
      } finally {
        await page.close();
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

// A teacher's content set as the dev shell takes it (answers included); the game sees it without them.
const TEACHER_SET = { id: 'set-7', title: '3단원 복습', items: [
  { id: 'p-capital', title: '나라와 수도', pairs: [{ left: '한국', right: '서울' }, { left: '일본', right: '도쿄' }, { left: '프랑스', right: '파리' }], extraRight: ['베를린'] },
  { id: 'p-animal', title: '동물과 사는 곳', pairs: [{ left: '펭귄', right: '남극' }, { left: '낙타', right: '사막' }] },
] };
const TEACHER_ANSWER = new Map(TEACHER_SET.items.flatMap((item) => item.pairs.map((p) => [p.left, p.right])));

async function matchTeacherRound(game) {
  for (;;) {
    const lefts = await game.locator('.tile.term:not(.matched)').allInnerTexts();
    const left = lefts.find((t) => TEACHER_ANSWER.has(t));
    if (!left) return;
    const before = await game.locator('.tile.matched').count();
    await card(game, left).click();
    await card(game, TEACHER_ANSWER.get(left)).click();
    await game.locator('.tile.matched').nth(before + 1).waitFor({ timeout: 5000 }).catch(() => {});
    if (await game.locator('.tile.term:not(.matched)').count() === 0 || !(await game.locator('#board').isVisible())) return;
  }
}

test('browser: teacher content: rounds from the set, the shell decides each pair, the result counts all pairs', { skip, timeout: 90000 }, async () => {
  const { shell, page, problems, game } = await openShell('teacher-set', { content: TEACHER_SET });
  try {
    await game.getByText('선생님 문항 · 3단원 복습 · 문항 2개 · 짝 5개').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '게임 시작' }).click();
    await game.getByText('문항 1/2 · 나라와 수도').waitFor({ timeout: 3000 });
    assert.equal(await game.locator('.tile.def').count(), 4, 'the card without a partner is on the board');
    assert.equal(await game.locator('#termHead').innerText(), '왼쪽');
    // The page holds no answer: no card id, no pair, only the texts.
    const frame = page.frames().find((f) => f !== page.mainFrame());
    const attrs = await frame.evaluate(() => [...new Set([...document.querySelectorAll('.tile')].flatMap((t) => t.getAttributeNames()))].sort());
    assert.deepEqual(attrs, ['aria-pressed', 'class', 'type'], 'cards carry no ids or answers');
    // One wrong try: 한국 with 베를린 (a card without a partner).
    await card(game, '한국').click();
    await card(game, '베를린').click();
    await game.locator('.tile.wrong').first().waitFor({ state: 'detached', timeout: 3000 });
    assert.equal(await game.locator('#missDisplay').innerText(), '틀린 횟수 1');
    await matchTeacherRound(game);
    await game.getByText('문항 2/2 · 동물과 사는 곳').waitFor({ timeout: 5000 });
    assert.equal(await game.locator('#feedback').innerText(), '', 'the message of the previous item is gone');
    await matchTeacherRound(game);
    await game.getByText('결과를 보냈어요.').waitFor({ timeout: 5000 });
    const state = await shellState(page);
    assert.deepEqual({ ...state.result, durationMs: 0 }, { score: 5 * PAIR_POINTS - MISS_PENALTY, maxScore: 5 * PAIR_POINTS, correct: 5, total: 5, durationMs: 0 });
    assert.deepEqual(state.checks.map((c) => c.correct), [false, true, true, true, true, true]);
    assert.equal(await game.locator('#reviewList li.found').count(), 5);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: teacher content: a check the shell does not answer costs nothing and can be tried again', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openShell('teacher-set-lost', { content: TEACHER_SET, dropCheck: true });
  try {
    await game.getByRole('button', { name: '게임 시작' }).click();
    await card(game, '한국').click();
    await card(game, '서울').click();
    await game.getByText('짝인지 확인하지 못했어요. 다시 골라 주세요.').waitFor({ timeout: 10000 });
    assert.equal(await game.locator('#missDisplay').innerText(), '틀린 횟수 0');
    assert.equal(await game.locator('.tile.matched').count(), 0);
    await page.evaluate(() => { window.__dropCheck = false; });
    await card(game, '한국').click();
    await card(game, '서울').click();
    await game.locator('.tile.matched').nth(1).waitFor({ timeout: 5000 });
    assert.equal(await game.locator('#scoreDisplay').innerText(), `${PAIR_POINTS}점`);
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
    await matchAll(page);
    await page.getByText('연습 모드라 결과를 보내지 않아요.').waitFor({ timeout: 5000 });
    assert.equal(await page.getByRole('button', { name: '게임 끝내기' }).isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
