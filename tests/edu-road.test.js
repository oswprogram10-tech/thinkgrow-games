// games/edu-road (built from sources/edu-road): the package passes the packager, the built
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

const GAME_DIR = join(ROOT, 'games', 'edu-road');
const STAGE_COUNT = 4; // stages.ts (stages with stage_number > 0; the sandbox stage is not counted) in sources/edu-road/src
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

test('edu-road manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-edu-road');
  assert.deepEqual(manifest.permissions, ['result', 'progress']);
});

test('edu-road builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  // The bundle (React) mentions network calls; the game never makes one. Nothing else may warn.
  assert.deepEqual(built.warnings.filter((w) => !/네트워크 호출은 CSP/.test(w)), []);
  assert.equal(built.fileName, 'tg-edu-road-1.0.0.zip');
  assert.ok(built.files.includes('thinkgrow-game-sdk.js'), 'the SDK file is in the package');
  const check = inspectZip(built.zip);
  assert.equal(check.ok, true, check.errors.join('\n'));
  assert.equal(check.manifest.sdk, '1');
  assert.deepEqual(check.manifest.permissions, ['result', 'progress']);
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

test('browser: edu-road runs as a student, starts on the game and ends with a result and exit', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  tmp = mkdtempSync(join(tmpdir(), 'tg-edu-road-'));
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
    await closeGuide(game);
    const text = await game.locator('body').innerText();
    for (const word of ['교사 지도안', '교사용']) {
      assert.ok(!text.includes(word), `teacher screen text "${word}" must not show`);
    }
    assert.ok(text.includes('스테이지'));
    assert.notEqual((await game.locator('#root').innerHTML()).trim(), '');

    // Ending asks first: cancelling sends nothing, confirming sends the result.
    await game.getByRole('button', { name: /게임 끝내기/ }).click();
    const dialog = game.getByRole('dialog');
    await dialog.getByText('게임을 끝내고 결과를 보낼까요?').waitFor({ timeout: 5000 });
    await dialog.getByRole('button', { name: '취소' }).click();
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__devShell.state.result ?? null), null, 'no result before the confirmation');
    await game.getByRole('button', { name: /게임 끝내기/ }).click();
    await dialog.waitFor({ timeout: 5000 });
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__devShell.state.result ?? null), null, 'no result while the dialog is open');
    // Ending without playing sends score 0 of 4 (one point per stage cleared, no stars), then exits.
    await dialog.getByRole('button', { name: '끝내고 보내기' }).click();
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
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-edu-road-'));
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

// Game time (seconds) from the HUD props, read through the React fiber of the top bar.
const readElapsed = (frame) => frame.evaluate(() => {
  const h = document.querySelector('header');
  const key = Object.keys(h).find((k) => k.startsWith('__reactFiber$'));
  let f = h[key];
  while (f && !(f.memoizedProps && 'elapsedSeconds' in f.memoizedProps)) f = f.return;
  return f.memoizedProps.elapsedSeconds;
});

// The first-run guide opens when the game starts and covers the board: close it with Esc.
// `target` is a page, a frame or a frameLocator.
async function closeGuide(target) {
  const guide = target.getByRole('dialog', { name: '처음 안내' });
  await guide.waitFor({ timeout: 15000 });
  await guide.press('Escape');
  await guide.waitFor({ state: 'detached', timeout: 5000 });
}

test('browser: teacher pause stops time with a notice, resume restarts it, end stops it', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-edu-road-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `pause-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play' } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(shell.shellUrl);
    await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
    const game = page.frameLocator('iframe');
    await game.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
    await closeGuide(game);
    const frame = page.frames().find((f) => f !== page.mainFrame());
    await page.waitForTimeout(500);

    await page.click('#pause');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ timeout: 5000 });
    const p0 = await readElapsed(frame);
    await page.waitForTimeout(1200);
    assert.equal(await readElapsed(frame), p0, 'time must not run while the teacher pauses');

    await page.click('#resume');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ state: 'detached', timeout: 5000 });
    await page.waitForTimeout(1200);
    assert.ok((await readElapsed(frame)) > p0 + 0.5, 'time runs again after resume');

    await page.click('#end');
    await game.getByText('선생님이 게임을 끝냈습니다').waitFor({ timeout: 5000 });
    const e0 = await readElapsed(frame);
    await page.waitForTimeout(1200);
    assert.equal(await readElapsed(frame), e0, 'time must not run after the teacher ends the run');
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher-assigned stage starts first, others are locked, and the result counts only it', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-edu-road-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `assign-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const startInfo = { ...DEFAULT_START_INFO, mode: 'play', config: { stages: ['stage_03_rush_hour'] } };
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(shell.shellUrl);
    await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
    const game = page.frameLocator('iframe');
    await game.getByRole('heading', { name: '복잡한 대도시의 출근길' }).waitFor({ timeout: 15000 });
    await closeGuide(game);

    // Stage 1 is locked: choosing it changes nothing.
    await game.getByTitle('스테이지 목록 보기').click();
    await game.getByText('선생님이 고른 스테이지가 아니에요').first().waitFor({ timeout: 5000 });
    const locked = game.getByRole('button', { name: /우리 동네 길 찾기/ });
    assert.equal(await locked.isDisabled(), true, 'the locked stage card is a disabled button');
    await locked.click({ force: true });
    await game.getByRole('button', { name: '닫기' }).click();
    assert.equal(await game.getByRole('heading', { name: '복잡한 대도시의 출근길' }).count(), 1);

    await game.getByRole('button', { name: /게임 끝내기/ }).click();
    await game.getByRole('button', { name: '끝내고 보내기' }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.maxScore, 1, 'only the assigned stage counts');
    assert.equal(state.result.total, 1);
    assert.equal(state.result.score, 0);
  } finally {
    await page.close();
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
    await page.getByText('교사 지도안').first().waitFor({ timeout: 10000 });
    assert.equal(await page.getByRole('button', { name: /게임 끝내기/ }).count(), 0);
    await closeGuide(page);
    // A help window holds time still.
    await page.getByTitle('게임 도움말').click();
    const h0 = await readElapsed(page.mainFrame());
    await page.waitForTimeout(1200);
    assert.equal(await readElapsed(page.mainFrame()), h0, 'time must not run while help is open');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('browser: the top bar and the tool bar never cover the grid (phone landscape, Chromebook, TV)', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream' });
    res.end(data);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    for (const viewport of [{ width: 844, height: 390 }, { width: 1280, height: 800 }, { width: 1366, height: 768 }, { width: 1920, height: 1080 }]) {
      const page = await browser.newPage({ viewport });
      try {
        await page.goto(`http://127.0.0.1:${server.address().port}/`);
        await page.locator('canvas').waitFor({ timeout: 10000 });
        const m = await page.evaluate(() => {
          const c = document.querySelector('canvas').getBoundingClientRect();
          const t = Math.min(c.width / 16, c.height / 10); // every stage is 16 x 10
          const top = c.top + (c.height - 10 * t) / 2;
          const header = document.querySelector('header').getBoundingClientRect();
          const footer = document.querySelector('footer').getBoundingClientRect();
          // Utilities must apply: an unlayered `* { padding: 0 }` once wiped every Tailwind spacing class.
          const pad = parseFloat(getComputedStyle(document.querySelector('footer button')).paddingLeft);
          return { gridTop: top, gridBottom: top + 10 * t, headerBottom: header.bottom, footerTop: footer.top, tile: t, pad, docWidth: document.documentElement.scrollWidth };
        });
        const where = `${viewport.width}x${viewport.height}`;
        assert.ok(m.headerBottom <= m.gridTop + 1, `${where}: the top bar covers the grid (${JSON.stringify(m)})`);
        assert.ok(m.footerTop >= m.gridBottom - 1, `${where}: the tool bar covers the grid (${JSON.stringify(m)})`);
        assert.ok(m.pad > 0, `${where}: Tailwind padding is not applied`);
        assert.equal(m.docWidth, viewport.width, `${where}: the page scrolls sideways`);
      } finally {
        await page.close();
      }
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

// Read a React prop object from the nearest fiber above `selector` that has all of `keys`.
const readProps = (frame, selector, keys) => frame.evaluate(([sel, ks]) => {
  const el = document.querySelector(sel);
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  let f = el[key];
  while (f && !(f.memoizedProps && ks.every((k) => k in f.memoizedProps))) f = f.return;
  const p = f.memoizedProps;
  return { grid: p.grid, score: p.score };
}, [selector, keys]);

test('browser: a failed run explains the missing road and "retry" keeps the roads', { skip, timeout: 120000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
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
    const canvas = page.locator('canvas');
    await canvas.waitFor({ timeout: 10000 });
    await closeGuide(page);

    // Stage 1: three road tiles right of the houses (2,2): (3,2) (4,2) (5,2). They lead nowhere.
    const m = await page.evaluate(() => {
      const c = document.querySelector('canvas').getBoundingClientRect();
      const t = Math.min(c.width / 16, c.height / 10);
      return { x0: c.left + (c.width - 16 * t) / 2, y0: c.top + (c.height - 10 * t) / 2, t };
    });
    const at = (gx, gy) => [m.x0 + (gx + 0.5) * m.t, m.y0 + (gy + 0.5) * m.t];
    await page.mouse.move(...at(3, 2));
    await page.mouse.down();
    await page.mouse.move(...at(4, 2), { steps: 4 });
    await page.mouse.move(...at(5, 2), { steps: 4 });
    await page.mouse.up();
    await page.waitForTimeout(150); // let React commit the last tile (the fiber props read below can lag one commit)
    const drawn = await readProps(page.mainFrame(), 'canvas', ['grid', 'onModifyTile']);
    assert.deepEqual([3, 4, 5].map((x) => drawn.grid[x][2]), ['road', 'road', 'road']);

    await page.keyboard.press('3'); // fastest speed: the stage fails after about 55 game seconds
    const title = page.getByRole('heading', { level: 2 });
    await title.filter({ hasText: '가는 길이 없어요' }).waitFor({ timeout: 40000 });
    const retry = page.getByRole('button', { name: '길은 그대로 두고 다시 해보기' });
    await retry.click();
    await retry.waitFor({ state: 'detached', timeout: 5000 });

    const after = await readProps(page.mainFrame(), 'canvas', ['grid', 'onModifyTile']);
    assert.deepEqual([3, 4, 5].map((x) => after.grid[x][2]), ['road', 'road', 'road'], 'the roads are still there');
    const hud = await readProps(page.mainFrame(), 'header', ['score', 'elapsedSeconds']);
    assert.equal(hud.score, 0);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

// --- accessibility (keyboard, dialogs, reduced motion, contrast) ------------------------------

// Serve the built game without a shell and run fn(page, url) on a fresh page.
async function withStaticGame(fn, { reducedMotion, viewport = { width: 1280, height: 800 }, keepGuide = false } = {}) {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream' });
    res.end(data);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    if (reducedMotion) await page.emulateMedia({ reducedMotion });
    const url = `http://127.0.0.1:${server.address().port}/`;
    await page.goto(url);
    await page.locator('canvas').waitFor({ timeout: 10000 });
    if (!keepGuide) await closeGuide(page);
    await fn(page, url);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

const readGrid = async (page) => {
  await page.waitForTimeout(150); // let React commit the last change
  return (await readProps(page.mainFrame(), 'canvas', ['grid', 'onModifyTile'])).grid;
};
const activeInfo = (page) => page.evaluate(() => {
  const a = document.activeElement;
  return { tag: a?.tagName, board: a?.hasAttribute('data-board') ?? false, label: a?.getAttribute('aria-label') ?? '', text: a?.textContent ?? '', inDialog: !!a?.closest('[role="dialog"]') };
});

test('browser: the board can be played with the keyboard alone, and Space presses a focused button', { skip, timeout: 60000 }, async () => {
  await withStaticGame(async (page) => {
    for (let i = 0; i < 40 && !(await activeInfo(page)).board; i++) await page.keyboard.press('Tab');
    assert.equal((await activeInfo(page)).board, true, 'Tab reaches the board');
    const board = page.locator('[data-board]');
    assert.equal(await board.getAttribute('role'), 'application');

    // The cursor starts on the houses (2,2). One step right, then draw three tiles with Shift.
    await page.keyboard.press('ArrowRight');
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+ArrowRight');
    let grid = await readGrid(page);
    assert.equal(grid[3][2], 'empty', 'moving alone draws nothing');
    assert.deepEqual([4, 5, 6].map((x) => grid[x][2]), ['road', 'road', 'road']);
    await page.keyboard.press('Delete'); // the cursor is on (6,2)
    grid = await readGrid(page);
    assert.deepEqual([4, 5, 6].map((x) => grid[x][2]), ['road', 'road', 'empty']);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Enter'); // (5,2) is already a road: nothing changes, the board says so
    await page.waitForFunction(() => /도로/.test(document.querySelector('#live-region')?.textContent ?? ''), null, { timeout: 4000 });
    const live = await page.locator('#live-region').textContent();
    assert.match(live, /도로|여기에는/);
    assert.match(await board.getAttribute('aria-describedby'), /board-summary/);
    assert.match(await page.locator('#board-summary').textContent(), /푸른마을 주택가\(출발, 초록 1번 짝\)/);

    // Space on a focused button presses it (and does not pause)
    const eraser = page.getByRole('button', { name: '지우개' });
    await eraser.focus();
    await page.keyboard.press('Space');
    assert.equal(await eraser.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.getByRole('button', { name: /^.{0,4}멈/ }).first().getAttribute('aria-pressed'), 'false', 'the game is not paused');
    // On the board Space still pauses
    await board.focus();
    await page.keyboard.press('Space');
    assert.equal(await page.getByRole('button', { name: /^.{0,4}멈/ }).first().getAttribute('aria-pressed'), 'true');
  });
});

test('browser: the stage list works by keyboard and gives focus back', { skip, timeout: 60000 }, async () => {
  await withStaticGame(async (page) => {
    const open = page.getByRole('button', { name: '스테이지 목록 보기' });
    await open.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ timeout: 5000 });
    assert.equal((await activeInfo(page)).inDialog, true, 'focus moved into the dialog');
    let info;
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab');
      info = await activeInfo(page);
      assert.equal(info.inDialog, true, 'Tab stays inside the dialog');
      if (info.text.includes('Stage 2.')) break;
    }
    assert.equal(info.tag, 'BUTTON');
    assert.match(info.text, /Stage 2\./);
    await page.keyboard.press('Enter');
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    await page.getByRole('heading', { level: 1, name: '농촌에서 식탁까지' }).waitFor({ timeout: 5000 });

    await open.focus();
    await page.keyboard.press('Enter');
    await dialog.waitFor({ timeout: 5000 });
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    assert.equal((await activeInfo(page)).label, '스테이지 목록 보기', 'focus returns to the stage button');
  });
});

test('browser: the weekly upgrade card is chosen by keyboard', { skip, timeout: 120000 }, async () => {
  await withStaticGame(async (page) => {
    const m = await page.evaluate(() => {
      const c = document.querySelector('canvas').getBoundingClientRect();
      const t = Math.min(c.width / 16, c.height / 10);
      return { x0: c.left + (c.width - 16 * t) / 2, y0: c.top + (c.height - 10 * t) / 2, t };
    });
    const at = ([gx, gy]) => [m.x0 + (gx + 0.5) * m.t, m.y0 + (gy + 0.5) * m.t];
    const drawPath = async (points) => {
      await page.mouse.move(...at(points[0]));
      await page.mouse.down();
      let prev = points[0];
      for (const p of points.slice(1)) {
        // several mouse moves per tile, so no tile is skipped
        await page.mouse.move(...at(p), { steps: 4 * (Math.abs(p[0] - prev[0]) + Math.abs(p[1] - prev[1])) });
        prev = p;
      }
      await page.mouse.up();
    };
    await drawPath([[3, 2], [7, 2], [7, 6]]); // houses -> school
    await drawPath([[13, 3], [13, 8], [3, 8]]); // fire station -> district
    const grid = await readGrid(page);
    assert.equal(grid[7][6], 'road');
    assert.equal(grid[3][8], 'road');
    await page.keyboard.press('3');
    const dialog = page.getByRole('dialog', { name: /교통 시설 카드/ });
    await dialog.waitFor({ timeout: 40000 });
    const info = await activeInfo(page);
    assert.equal(info.tag, 'BUTTON');
    assert.equal(info.inDialog, true, 'focus is on a card');
    const total = () => page.evaluate(() => [...document.querySelectorAll('footer button')]
      .reduce((sum, b) => sum + (parseInt((b.innerText.match(/\d+/g) ?? ['0']).pop(), 10) || 0), 0));
    const before = await total();
    await page.keyboard.press('Enter');
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    assert.ok((await total()) > before, 'the chosen card adds supplies');
  });
});

test('browser: reduced motion turns the CSS animations off', { skip, timeout: 60000 }, async () => {
  const probe = (page) => page.evaluate(() => {
    const el = document.createElement('div');
    el.className = 'motion-safe:animate-spin motion-safe:animate-bounce motion-safe:animate-pulse';
    el.textContent = 'x';
    document.body.append(el);
    const name = getComputedStyle(el).animationName;
    el.remove();
    return { name, running: document.getAnimations().filter((a) => a instanceof CSSAnimation).length };
  });
  await withStaticGame(async (page) => {
    const r = await probe(page);
    assert.equal(r.name, 'none');
    assert.equal(r.running, 0);
    // No visible element animates
    const animated = await page.evaluate(() => [...document.querySelectorAll('*')].filter((el) => getComputedStyle(el).animationName !== 'none').map((el) => el.className));
    assert.deepEqual(animated, []);
  }, { reducedMotion: 'reduce' });
  await withStaticGame(async (page) => {
    assert.notEqual((await probe(page)).name, 'none', 'the classes animate when motion is allowed');
  }, { reducedMotion: 'no-preference' });
});

test('browser: button text has enough contrast (WCAG AA) in every state', { skip, timeout: 90000 }, async () => {
  // Opaque-background buttons only: transparent ones depend on what is behind them.
  const check = (page) => page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d');
    const rgba = (css) => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = '#000';
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const lum = ([r, g, b]) => 0.2126 * ((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(r / 255)
      + 0.7152 * ((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(g / 255)
      + 0.0722 * ((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))(b / 255);
    const bad = [];
    let checked = 0;
    for (const b of document.querySelectorAll('button')) {
      if (b.disabled || b.getAttribute('aria-disabled') === 'true' || b.getClientRects().length === 0) continue;
      const cs = getComputedStyle(b);
      if (cs.visibility === 'hidden' || parseFloat(cs.opacity) < 1) continue;
      const bg = rgba(cs.backgroundColor);
      if (bg[3] < 0.999) continue;
      const fg = rgba(cs.color);
      const a = fg[3];
      const mixed = [0, 1, 2].map((i) => fg[i] * a + bg[i] * (1 - a));
      const [hi, lo] = [lum(mixed), lum(bg)].sort((x, y) => y - x);
      const ratio = (hi + 0.05) / (lo + 0.05);
      const size = parseFloat(cs.fontSize);
      const large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight, 10) >= 700);
      checked++;
      if (ratio < (large ? 3 : 4.5)) bad.push(`${(b.getAttribute('aria-label') || b.innerText).trim().slice(0, 30)}: ${ratio.toFixed(2)}`);
    }
    return { bad, checked };
  });
  await withStaticGame(async (page) => {
    let total = 0;
    const run = async (where) => {
      await page.waitForTimeout(350); // colour transitions end first
      const r = await check(page);
      total += r.checked;
      assert.deepEqual(r.bad, [], where);
    };
    // The first-run guide, every step
    await page.getByRole('dialog', { name: '처음 안내' }).waitFor({ timeout: 10000 });
    await run('guide step 1');
    await page.getByRole('button', { name: '다음' }).click();
    await run('guide step 2');
    await page.getByRole('button', { name: '다음' }).click();
    await run('guide step 3');
    await page.getByRole('button', { name: '시작하기' }).click();
    await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 5000 });
    await run('start');
    // Every selectable tool / speed in its selected state
    const names = await page.locator('footer button:not([disabled])').evaluateAll((els) => els.map((e) => e.getAttribute('aria-pressed') !== null));
    const count = names.length;
    for (let i = 0; i < count; i++) {
      await page.locator('footer button:not([disabled])').nth(i).click();
      await run(`tool ${i}`);
    }
    for (const label of ['0', '2', '3', '1']) {
      await page.locator('header button[aria-pressed]').nth(Number(label)).click();
      await run(`speed ${label}`);
    }
    await page.keyboard.press('Space'); // pause: the game stays still while windows are open
    for (const [opener, where] of [[page.getByTitle('게임 도움말'), 'help'], [page.getByRole('button', { name: '스테이지 목록 보기' }), 'stage list'], [page.getByRole('button', { name: '교사 지도안' }), 'teacher guide']]) {
      await opener.click();
      await run(where);
      await page.keyboard.press('Escape');
      await page.getByRole('dialog').waitFor({ state: 'detached', timeout: 5000 });
    }
    assert.ok(total > 30, `checked ${total} buttons`);
  }, { keepGuide: true });
});

test('browser: the first-run guide opens on load, holds time, steps through and closes with Esc; help reopens it', { skip, timeout: 60000 }, async () => {
  await withStaticGame(async (page) => {
    const guide = page.getByRole('dialog', { name: '처음 안내' });
    await guide.waitFor({ timeout: 10000 });
    assert.equal(await guide.locator('button').evaluateAll((els) => els.every((e) => e.getBoundingClientRect().height >= 44)), true, 'buttons are at least 44px high');
    await guide.getByText('같은 번호 건물끼리 길로 이어요').waitFor();
    // Time stands still while the guide is open.
    const t0 = await readElapsed(page.mainFrame());
    await page.waitForTimeout(1200);
    assert.equal(await readElapsed(page.mainFrame()), t0, 'time must not run while the guide is open');
    // Steps
    await guide.getByRole('button', { name: '다음' }).click();
    await guide.getByText('차가 짐을 나르면 점수가 올라요').waitFor();
    await guide.getByRole('button', { name: '다음' }).click();
    await guide.getByText('핀이 5개 쌓이면 위험해요').waitFor();
    await guide.getByRole('button', { name: '이전' }).click();
    await guide.getByText('차가 짐을 나르면 점수가 올라요').waitFor();
    // Esc closes it and time runs
    await page.keyboard.press('Escape');
    await guide.waitFor({ state: 'detached', timeout: 5000 });
    await page.waitForTimeout(1200);
    assert.ok((await readElapsed(page.mainFrame())) > t0 + 0.5, 'time runs after the guide is closed');
    // The help window can open it again, from step 1.
    await page.getByTitle('게임 도움말').click();
    await page.getByRole('button', { name: '처음 안내 다시 보기' }).click();
    await guide.getByText('같은 번호 건물끼리 길로 이어요').waitFor({ timeout: 5000 });
    await guide.getByRole('button', { name: '다음' }).click();
    await guide.getByRole('button', { name: '다음' }).click();
    await guide.getByRole('button', { name: '시작하기' }).click();
    await guide.waitFor({ state: 'detached', timeout: 5000 });
  }, { keepGuide: true });
});

test('browser: a report question shows its explanation only after "해설 보기"', { skip, timeout: 120000 }, async () => {
  await withStaticGame(async (page) => {
    await page.keyboard.press('3'); // no roads: the stage fails by itself
    await page.getByRole('heading', { level: 2 }).filter({ hasText: '가는 길이 없어요' }).waitFor({ timeout: 40000 });
    // The outcome shows as a banner first; the questions live in the full report.
    await page.getByRole('region', { name: '결과' }).getByRole('button', { name: '결과 자세히' }).click();
    const toggles = page.getByRole('button', { name: '해설 보기' });
    assert.equal(await toggles.count(), 2);
    assert.equal(await page.getByText('소방차는 먼저 지나가요. 길을 나누면').count(), 1);
    assert.equal(await page.getByText('소방차는 먼저 지나가요. 길을 나누면').isVisible(), false, 'explanation hidden by default');
    await toggles.first().click();
    assert.equal(await page.getByText('소방차는 먼저 지나가요. 길을 나누면').isVisible(), true);
    assert.equal(await page.getByRole('button', { name: '해설 닫기' }).getAttribute('aria-expanded'), 'true');
    // Reopening the report starts closed again.
    await page.getByRole('button', { name: '길은 그대로 두고 다시 해보기' }).click();
    await page.keyboard.press('3');
    await page.getByRole('heading', { level: 2 }).filter({ hasText: '가는 길이 없어요' }).waitFor({ timeout: 40000 });
    await page.getByRole('button', { name: '결과 자세히' }).click();
    assert.equal(await page.getByRole('button', { name: '해설 보기' }).count(), 2, 'closed again');
  });
});
