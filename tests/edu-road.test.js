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
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1' : false;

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

    // Stage 1 is locked: choosing it changes nothing.
    await game.getByTitle('스테이지 목록 보기').click();
    await game.getByText('선생님이 고른 스테이지가 아니에요').first().waitFor({ timeout: 5000 });
    await game.getByText('우리 동네 길 찾기').first().click();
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
