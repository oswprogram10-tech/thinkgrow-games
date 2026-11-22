// games/colorful-lab (built from sources/colorful-lab): the package passes the packager, the built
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

const GAME_DIR = join(ROOT, 'games', 'colorful-lab');
const STAGE_COUNT = 12; // chapters.ts (stages of all chapters) in sources/colorful-lab/src
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

test('colorful-lab manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-colorful-lab');
  assert.deepEqual(manifest.permissions, ['result', 'progress', 'save']);
});

test('colorful-lab builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  // The bundle (React) mentions network calls; the game never makes one. Nothing else may warn.
  assert.deepEqual(built.warnings.filter((w) => !/네트워크 호출은 CSP/.test(w)), []);
  assert.equal(built.fileName, 'tg-colorful-lab-1.1.1.zip');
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

test('browser: colorful-lab runs as a student, starts on the game and ends with a result and exit', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  tmp = mkdtempSync(join(tmpdir(), 'tg-colorful-lab-'));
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
    assert.ok(text.includes('관찰 일지'));
    assert.notEqual((await game.locator('#root').innerHTML()).trim(), '');

    // Ending without playing sends score 0 of 12 (one point per stage cleared, no stars), then exits.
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
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-colorful-lab-'));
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

// Open the built package in the dev shell as a student run; returns the page, the game frame and console problems.
async function openStudentRun(startInfo = {}) {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  tmp ??= mkdtempSync(join(tmpdir(), 'tg-colorful-lab-'));
  const built = buildPackage(GAME_DIR);
  const zipPath = join(tmp, `run-${Date.now()}-${built.fileName}`);
  writeFileSync(zipPath, built.zip);
  const shell = await startDevShell({ source: zipPath, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, mode: 'play', ...startInfo } });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const problems = [];
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (/favicon/.test(msg.location().url)) return;
    if (msg.type() === 'error' || /content security policy|refused to|violates/i.test(msg.text())) problems.push(`console ${msg.type()}: ${msg.text()}`);
  });
  await page.goto(shell.shellUrl);
  await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
  const game = page.frameLocator('iframe');
  await game.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
  return { shell, page, game, problems };
}

test('browser: stage 1-1 played for real - lotus bridge, clear window, progress and save, no CSP errors', { skip, timeout: 90000 }, async () => {
  const { shell, page, game, problems } = await openStudentRun();
  try {
    // Paint both seeds with water (the default brush of 1-1), drawing in world coordinates (800x600).
    const box = await game.locator('canvas').nth(1).boundingBox();
    const at = (x, y) => [box.x + (x / 800) * box.width, box.y + (y / 600) * box.height];
    await page.mouse.move(...at(322, 262));
    await page.mouse.down();
    for (let row = 0; row <= 7; row++) {
      const y = 262 + (76 * row) / 7;
      for (let k = 0; k <= 20; k++) await page.mouse.move(...at(row % 2 ? 478 - 7.8 * k : 322 + 7.8 * k, y));
    }
    await page.mouse.up();
    // Walk right across the lotus pads into the exit with the keyboard.
    await page.keyboard.down('ArrowRight');
    await game.getByText('이번 방을 통과했어요').waitFor({ timeout: 15000 });
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(500); // confetti
    const log = await page.evaluate(() => window.__devShell.log.filter((e) => e.dir === 'in').map((e) => e.type));
    assert.ok(log.includes('progress'), 'progress sent');
    assert.ok(log.includes('save'), 'progress saved');
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.deepEqual(state.saved.cleared, ['stage-1-1']);
    assert.deepEqual(problems, []);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: the teacher picks the chapters - only chapter 3, score out of 3', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openStudentRun({ config: { chapters: [3] } });
  try {
    assert.deepEqual(await game.locator('header select option').allInnerTexts(), ['3장 알록달록 화학 실험실']);
    await game.getByRole('button', { name: /게임 끝내기/ }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000 });
    const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
    assert.equal(state.result.maxScore, 3);
    assert.equal(state.result.total, 3);
  } finally {
    await page.close();
    await shell.close();
  }
});

test('browser: a teacher pause shows a notice and the resume hides it', { skip, timeout: 90000 }, async () => {
  const { shell, page, game } = await openStudentRun();
  try {
    await page.click('#pause');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ timeout: 5000 });
    await page.click('#resume');
    await game.getByText('선생님이 잠시 멈췄어요').waitFor({ state: 'detached', timeout: 5000 });
  } finally {
    await page.close();
    await shell.close();
  }
});

// A minimal stand-in for the app: the built package on one origin (with CORS, as the real game host),
// a page that frames it on another origin and runs `shellScript` (it answers the SDK messages).
async function startFakeShell(shellScript) {
  const { contents } = inspectZip(buildPackage(GAME_DIR).zip);
  const { createServer } = await import('node:http');
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const gameServer = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
    res.end(data);
  });
  await new Promise((resolve) => gameServer.listen(0, '127.0.0.1', resolve));
  const html = `<!doctype html><body style="margin:0"><iframe id="g" sandbox="allow-scripts allow-forms" style="width:1200px;height:800px;border:0"
    src="http://127.0.0.1:${gameServer.address().port}/index.html"></iframe><script>
    const START = { runId: 'r', alias: 'a', lang: 'ko', mode: 'play', config: {}, permissions: ['result', 'progress', 'save'] };
    const reply = (e, m, data) => e.source.postMessage({ sdk: 'thinkgrow', v: m.v, id: m.id, type: 'reply', payload: { ok: true, data } }, '*');
    const refuse = (e, m, code) => e.source.postMessage({ sdk: 'thinkgrow', v: m.v, id: m.id, type: 'reply', payload: { ok: false, error: { code, message: code } } }, '*');
    ${shellScript}
  </script></body>`;
  const shellServer = createServer((req, res) => { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(html); });
  await new Promise((resolve) => shellServer.listen(0, '127.0.0.1', resolve));
  return {
    url: `http://127.0.0.1:${shellServer.address().port}/`,
    close: async () => {
      await new Promise((resolve) => gameServer.close(resolve));
      await new Promise((resolve) => shellServer.close(resolve));
    },
  };
}

test('browser: a shell that does not answer - the game says so, and "다시 연결하기" connects', { skip, timeout: 90000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  // Ignore the first "ready", answer everything after it.
  const fake = await startFakeShell(`
    let readies = 0;
    addEventListener('message', (e) => {
      const m = e.data;
      if (!m || m.sdk !== 'thinkgrow' || !m.id) return;
      if (m.type === 'ready') { if (++readies > 1) reply(e, m, START); }
      else if (m.type === 'load') reply(e, m, { state: null });
      else reply(e, m, {});
    });`);
  const page = await browser.newPage({ viewport: { width: 1250, height: 850 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(fake.url);
    const game = page.frameLocator('#g');
    await game.getByText('선생님 화면과 연결하지 못했어요').waitFor({ timeout: 20000 }); // after the SDK's 10 s ready timeout
    await game.getByRole('button', { name: '연결 없이 연습하기' }).click();
    await game.getByText('선생님 화면과 연결 안 됨').waitFor({ timeout: 5000 });
    await game.getByRole('button', { name: '다시 연결' }).click();
    await game.getByRole('button', { name: /게임 끝내기/ }).waitFor({ timeout: 15000 });
    assert.equal(await game.getByText('선생님 화면과 연결 안 됨').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await fake.close();
  }
});

test('browser: the teacher ends the run while the result is on its way - the end notice stays', { skip, timeout: 60000 }, async () => {
  const { chromium } = await loadPlaywright();
  browser ??= await chromium.launch({ channel: 'chrome', headless: true });
  // The result reply is late: the teacher's "end" comes first, then the shell refuses the result.
  const fake = await startFakeShell(`
    addEventListener('message', (e) => {
      const m = e.data;
      if (!m || m.sdk !== 'thinkgrow' || !m.id) return;
      if (m.type === 'ready') reply(e, m, START);
      else if (m.type === 'load') reply(e, m, { state: null });
      else if (m.type === 'result') {
        setTimeout(() => e.source.postMessage({ sdk: 'thinkgrow', v: m.v, id: 'shell-end-1', type: 'end', payload: {} }, '*'), 300);
        setTimeout(() => refuse(e, m, 'RUN_ENDED'), 1200);
      } else reply(e, m, {});
    });`);
  const page = await browser.newPage({ viewport: { width: 1250, height: 850 } });
  try {
    await page.goto(fake.url);
    const game = page.frameLocator('#g');
    await game.getByRole('button', { name: /게임 끝내기/ }).click();
    await game.getByText('선생님이 게임을 끝냈습니다').waitFor({ timeout: 5000 });
    await page.waitForTimeout(1500); // the refused reply arrives
    assert.equal(await game.getByText('선생님이 게임을 끝냈습니다').count(), 1);
    assert.equal(await game.getByRole('button', { name: '다시 보내기' }).count(), 0);
  } finally {
    await page.close();
    await fake.close();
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
    await page.getByText('관찰 일지').first().waitFor({ timeout: 10000 });
    assert.equal(await page.getByRole('button', { name: /게임 끝내기/ }).count(), 0);
    assert.equal(await page.getByText('선생님 화면과 연결').count(), 0, 'no connection notice without a shell');
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('browser: touch tablet - two fingers paint two strokes, joystick, 44 px controls, tap shows the tip', { skip, timeout: 60000 }, async () => {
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
  const context = await browser.newContext({ viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.getByText('관찰 일지').first().waitFor({ timeout: 10000 });
    assert.equal(await page.locator('.w-28.h-28').count(), 1, 'joystick on a touch tablet');
    const cdp = await context.newCDPSession(page);
    const box = await page.locator('canvas').nth(1).boundingBox();
    const at = (x, y) => ({ x: box.x + (x / 800) * box.width, y: box.y + (y / 600) * box.height });
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([id, x, y]) => ({ id, ...at(x, y) })) });
    await touch('touchStart', [[1, 100, 100], [2, 700, 100]]);
    for (let k = 1; k <= 10; k++) await touch('touchMove', [[1, 100, 100 + k * 10], [2, 700, 100 + k * 10]]);
    await touch('touchEnd', []);
    const alpha = (x, y) => page.evaluate(([x, y]) => document.querySelectorAll('canvas')[0].getContext('2d').getImageData(x, y, 1, 1).data[3], [x, y]);
    assert.ok((await alpha(100, 150)) > 0, 'finger 1 painted');
    assert.ok((await alpha(700, 150)) > 0, 'finger 2 painted');
    assert.equal(await alpha(400, 150), 0, 'no line between the two fingers');
    // Touch screens: every control at least 44 px, and a tapped brush shows its science tip.
    const small = await page.evaluate(() => [...document.querySelectorAll('button, select')]
      .filter((b) => b.offsetParent !== null)
      .map((b) => b.getBoundingClientRect())
      .filter((r) => r.width < 43.5 || r.height < 43.5).length);
    assert.equal(small, 0, 'controls under 44 px on a touch tablet');
    await page.locator('button', { hasText: '햇빛 광원 물감' }).tap();
    assert.equal(await page.locator('#tip-LIGHT').isVisible(), true, 'science tip after a tap');
  } finally {
    await context.close();
    await new Promise((resolve) => server.close(resolve));
  }
});
