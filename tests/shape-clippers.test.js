// games/shape-clippers (built from sources/shape-clippers): the package passes the packager, the built
// files satisfy the game CSP, and in headless Chrome the game talks to the dev shell as a student run.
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

const GAME_DIR = join(ROOT, 'games', 'shape-clippers');
const STAGE_COUNT = 14; // stages.ts (STAGES.length) in sources/shape-clippers/src
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

test('shape-clippers manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-shape-clippers');
  assert.deepEqual(manifest.permissions, ['result', 'progress', 'save']);
});

test('shape-clippers builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  // The bundle (React) mentions network calls; the game never makes one. Nothing else may warn.
  assert.deepEqual(built.warnings.filter((w) => !/네트워크 호출은 CSP/.test(w)), []);
  assert.equal(built.fileName, 'tg-shape-clippers-1.0.0.zip');
  assert.ok(built.files.includes('thinkgrow-game-sdk.js'), 'the SDK file is in the package');
  const check = inspectZip(built.zip);
  assert.equal(check.ok, true, check.errors.join('\n'));
  assert.equal(check.manifest.sdk, '1');
  assert.deepEqual(check.manifest.permissions, ['result', 'progress', 'save']);
  const paths = readZip(built.zip).map((e) => e.path);
  assert.ok(paths.includes('thinkgrow-game-sdk.js'));
  assert.ok(paths.includes('index.html'));
});

test('built files have no inline scripts, no external addresses and no SDK copy inside the bundle', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  const { contents } = inspectZip(built.zip);
  const paths = new Set(contents.keys());
  const html = contents.get('index.html').toString('utf8');
  assert.deepEqual(checkHtml('index.html', html, paths).errors, []);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i, 'no inline <script>');
  assert.doesNotMatch(html, /googleapis|gstatic/i);
  assert.doesNotMatch(html, /(?:href|src)=["']https?:/i);
  for (const [path, data] of contents) {
    const text = data.toString('utf8');
    if (path.endsWith('.css')) {
      assert.deepEqual(checkCss(path, text).errors, [], path);
      assert.doesNotMatch(text, /googleapis|gstatic|@import/i, path);
    }
    if (path.endsWith('.js') && path !== 'thinkgrow-game-sdk.js') {
      // The SDK is loaded at run time next to index.html, never bundled.
      assert.match(text, /thinkgrow-game-sdk\.js/, `${path} loads the SDK by name`);
      assert.doesNotMatch(text, /createGameSdk/, `${path} does not bundle the SDK`);
    }
  }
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

test('browser: shape-clippers runs as a student, starts on the game and ends with a result and exit', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  tmp = mkdtempSync(join(tmpdir(), 'tg-shape-clippers-'));
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  const zipPath = join(tmp, built.fileName);
  writeFileSync(zipPath, built.zip);

  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const problems = [];
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (/favicon/.test(msg.location().url)) return; // the dev shell has no favicon
    if (msg.type() === 'error' || /content security policy|refused to/i.test(msg.text())) problems.push(`console ${msg.type()}: ${msg.text()} ${msg.location().url}`);
  });
  try {
    await page.goto(shell.shellUrl);
    await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
    const game = page.frameLocator('iframe');
    assert.equal(await page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');

    // The first screen is the game: the end button is there, the teacher parts are not.
    await game.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
    const text = await game.locator('body').innerText();
    for (const word of ['교사용']) {
      assert.ok(!text.includes(word), `teacher screen text "${word}" must not show`);
    }
    assert.ok(text.includes('모험 모드'));
    assert.notEqual((await game.locator('#root').innerHTML()).trim(), '');

    // Ending without playing sends score 0 of 14 (one point per stage cleared, no stars), then exits.
    await game.getByRole('button', { name: /게임 끝내기/ }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.score, 0);
    assert.equal(state.result.maxScore, STAGE_COUNT);
    assert.equal(state.result.correct, 0);
    assert.equal(state.result.total, STAGE_COUNT);
    assert.ok(Number.isInteger(state.result.durationMs));

    const log = await page.evaluate(() => window.__devShell.log.map((e) => ({ dir: e.dir, type: e.type, accepted: e.accepted })));
    const incoming = log.filter((e) => e.dir === 'in');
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

test('browser: a teacher end shows a notice in the game', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-shape-clippers-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `end-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(shell.shellUrl);
    await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
    const game = page.frameLocator('iframe');
    await game.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
    await page.click('#end');
    await game.getByText('선생님이 게임을 끝냈습니다').waitFor({ timeout: 5000 });
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: clearing a stage sends progress and the confetti draws without breaking the CSP', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-shape-clippers-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `clear-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const problems = [];
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (/favicon/.test(msg.location().url)) return;
    if (msg.type() === 'error' || /content security policy|refused to/i.test(msg.text())) problems.push(`console ${msg.type()}: ${msg.text()}`);
  });
  try {
    await page.goto(shell.shellUrl);
    await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
    const game = page.frameLocator('iframe');
    await game.getByRole('button', { name: /스테이지:/ }).click();
    await game.getByRole('button', { name: /3-1\. 1\/2/ }).click();
    // Stage 3-1: semoni covers the right half of nemoni, nemoni is cut to 1/2 and moved onto the scale.
    await game.getByRole('img', { name: /놀이판. 네모니와 세모니/ }).click({ position: { x: 24, y: 24 } }); // an empty corner of the board
    await page.keyboard.press('2'); // semoni
    for (let i = 0; i < 11; i++) await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('1'); // nemoni
    await page.keyboard.press('Space');
    // What is left of nemoni (its left half) has to stand on the scale.
    for (let i = 0; i < 46; i++) await page.keyboard.press('ArrowRight');
    await game.getByText('스테이지 클리어!').waitFor({ timeout: 5000 });
    await page.waitForFunction(() => window.__devShell.state.progress?.stage === '3-1', null, { timeout: 5000, polling: 50 });
    const progress = await page.evaluate(() => window.__devShell.state.progress);
    assert.equal(progress.value, 1 / STAGE_COUNT);
    // The confetti canvas stays a normal 2D canvas (a blocked worker would have taken it over).
    const frame = page.frames().find((f) => f !== page.mainFrame());
    const confetti = await frame.evaluate(() => {
      const c = document.querySelector('body > canvas');
      try { return c ? (c.getContext('2d') ? 'ok' : 'no context') : 'no canvas'; } catch (err) { return err.name; }
    });
    assert.equal(confetti, 'ok');
    // The cleared stage is saved for the next lesson (permission "save").
    await page.waitForFunction(() => window.__devShell.state.hasSaved === true, null, { timeout: 5000, polling: 50 });
    assert.deepEqual(await page.evaluate(() => window.__devShell.state.saved), { v: 1, cleared: ['3-1'] });
    // Keyboard: the clear window takes focus on "next", and Enter moves on.
    await frame.waitForFunction(() => /다음 스테이지로/.test(document.activeElement?.textContent ?? ''), null, { timeout: 5000 });
    await page.keyboard.press('Enter');
    await game.getByRole('button', { name: /스테이지: 3-2/ }).waitFor({ timeout: 5000 });
    // Tab moves focus between buttons (the game no longer takes Tab for itself).
    await frame.evaluate(() => document.activeElement?.blur());
    await page.keyboard.press('Tab');
    assert.equal(await frame.evaluate(() => document.activeElement?.tagName), 'BUTTON');
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: tapping a shape picks it, pause freezes the board, Space after a click still cuts, switching tabs keeps the board', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-shape-clippers-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `pause-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(shell.shellUrl);
    await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
    const game = page.frameLocator('iframe');
    const frame = () => page.frames().find((f) => f !== page.mainFrame());
    await game.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
    // Stage 1-1: the fill gauge changes as soon as nemoni moves over the target frame.
    // The shape meter's small numbers line ("채움 N% · 넘침 …").
    const gauge = () => game.getByText(/채움 \d+%/).innerText();
    const right = async (n) => { for (let i = 0; i < n; i++) await page.keyboard.press('ArrowRight'); };
    // The HUD is updated as a non-urgent render: poll for a change, or wait a moment before saying "no change".
    const changedFrom = async (prev) => {
      for (let i = 0; i < 40; i++) { const now = await gauge(); if (now !== prev) return now; await page.waitForTimeout(50); }
      return prev;
    };
    const settled = async () => { await page.waitForTimeout(400); return gauge(); };
    // There are no character buttons: tapping a shape on the board picks it (stage 1-1: nemoni at 340,350 and
    // semoni at 500,350 on the 960x600 board).
    const board = game.getByRole('img', { name: /놀이판. 네모니와 세모니/ });
    const at = async (x, y) => { const b = await board.boundingBox(); return { x: (x / 960) * b.width, y: (y / 600) * b.height }; };
    const cutButton = game.getByRole('button', { name: /자르기$/ });
    assert.equal(await game.getByRole('group', { name: /잘릴 캐릭터/ }).count(), 0, 'no character switch buttons');
    await board.click({ position: await at(500, 350) });
    assert.match(await cutButton.innerText(), /세모니 자르기/, 'tapping semoni picks it');
    await board.click({ position: await at(340, 350) });
    assert.match(await cutButton.innerText(), /네모니 자르기/, 'tapping nemoni picks it back');
    await board.click({ position: { x: 24, y: 24 } });
    const g0 = await gauge();
    await right(45);
    await changedFrom(g0);
    const g1 = await settled();
    assert.notEqual(g1, g0, 'keys move nemoni before the pause (control)');

    // A mouse click on a tool button must not leave Space pressing that button.
    const grid = game.getByRole('button', { name: '모눈종이' }).first();
    await grid.click();
    const pressed = await grid.getAttribute('aria-pressed');
    await page.keyboard.press('Space');
    assert.equal(await grid.getAttribute('aria-pressed'), pressed, 'Space did not toggle the grid again');

    await page.click('#pause');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ timeout: 5000 });
    // The shell buttons take the keyboard focus; give it back to the game (here: the pause notice).
    await game.getByText('선생님이 잠시 멈췄어요').click();
    assert.equal(await frame().evaluate(() => document.hasFocus()), true, 'the game has the keyboard');
    await right(5);
    assert.equal(await settled(), g1, 'keys do nothing while paused');
    assert.equal(await game.getByRole('button', { name: /게임 끝내기/ }).isDisabled(), true, 'cannot hand in during a pause');
    await page.click('#resume');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ state: 'hidden', timeout: 5000 });
    await game.getByRole('img', { name: /놀이판. 네모니와 세모니/ }).click({ position: { x: 24, y: 24 } });
    await right(5);
    await changedFrom(g1);
    const g2 = await settled();
    assert.notEqual(g2, g1, 'keys work again after resume');

    // Leaving for the sandbox and coming back keeps the board as it was.
    await game.getByRole('button', { name: /자유 실험실/ }).click();
    await game.getByRole('button', { name: /모험 모드/ }).click();
    assert.equal(await settled(), g2);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: Tailwind spacing applies, nothing is out of reach and nothing covers the board', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-shape-clippers-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `layout-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play' } });
  try {
    // Phones (portrait, sideways at the 640px landscape threshold and at 844), a tablet, just under the 900px
    // side-panel threshold, a Chromebook and a classroom TV (the board is widest there).
    for (const [width, height] of [[360, 740], [640, 360], [844, 390], [768, 1024], [899, 700], [1366, 768], [1920, 1080]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      try {
        await page.goto(shell.shellUrl);
        await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
        const frame = page.frames().find((f) => f !== page.mainFrame());
        await frame.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
        const m = await frame.evaluate(() => {
          const end = [...document.querySelectorAll('button')].find((b) => /게임 끝내기/.test(b.textContent));
          const r = end.getBoundingClientRect();
          const main = document.querySelector('main');
          main.scrollTop = 0;
          const small = [...document.querySelectorAll('button')].map((b) => b.getBoundingClientRect()).filter((b) => b.width > 0 && b.height < 24);
          return {
            padding: parseFloat(getComputedStyle(end).paddingLeft),
            endInView: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
            hudBelowMainTop: main.querySelector('h2').getBoundingClientRect().top >= main.getBoundingClientRect().top,
            smallButtons: small.length,
            // Nothing sits on top of the board: no button and no instruction overlaps it.
            ...(() => {
              const board = document.querySelector('canvas[role="img"]').getBoundingClientRect();
              const overlaps = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.left < board.right && r.right > board.left && r.top < board.bottom && r.bottom > board.top; };
              const onBoard = [...document.querySelectorAll('#root button, #root h2, #root p, #root [role="group"]')].filter((el) => !el.closest('[role="dialog"]') && !el.closest('.sr-only') && overlaps(el));
              // The cut button can be reached: scrolled into view it is on screen and is what a tap there hits.
              const cut = [...document.querySelectorAll('button')].find((b) => / 자르기$/.test(b.textContent.trim()) && b.getBoundingClientRect().width > 0);
              cut.scrollIntoView({ block: 'nearest' });
              const c = cut.getBoundingClientRect();
              const hit = document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2);
              const cutReachable = c.top >= -1 && c.bottom <= innerHeight + 1 && c.left >= -1 && c.right <= innerWidth + 1 && !!hit && cut.contains(hit);
              return { onBoard: onBoard.map((el) => el.textContent.trim().slice(0, 12)), boardWidth: Math.round(board.width), cutReachable, docOverflowX: document.documentElement.scrollWidth - innerWidth };
            })(),
          };
        });
        const where = `${width}x${height}`;
        assert.ok(m.padding > 0, `${where}: button padding is applied (an unlayered * reset would zero it)`);
        assert.ok(m.endInView, `${where}: the end button is fully on screen`);
        assert.ok(m.hudBelowMainTop, `${where}: the top HUD can be scrolled to`);
        assert.equal(m.smallButtons, 0, `${where}: no button is shorter than 24px`);
        assert.deepEqual(m.onBoard, [], `${where}: nothing covers the board`);
        assert.ok(m.boardWidth >= 240, `${where}: the board is at least 240px wide (${m.boardWidth})`);
        assert.ok(m.cutReachable, `${where}: the cut button can be scrolled to and tapped`);
        assert.ok(m.docOverflowX <= 0, `${where}: no sideways scrolling (${m.docOverflowX}px)`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await shell.close();
  }
});

test('browser: without a shell the game runs as before, without the end button', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    const ext = name.slice(name.lastIndexOf('.'));
    res.writeHead(200, { 'Content-Type': types[ext] || 'application/octet-stream' });
    res.end(data); // note: thinkgrow-game-sdk.js is served too, but there is no parent window
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.getByText('자유 실험실').first().waitFor({ timeout: 10000 });
    assert.equal(await page.getByRole('button', { name: /게임 끝내기/ }).count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
