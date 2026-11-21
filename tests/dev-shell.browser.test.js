// Headless Chrome: the example game, built as a zip, runs in the dev shell under
// the production sandbox + CSP and completes ready -> load -> save/progress ->
// result -> pause/resume -> exit.
// Needs Playwright (devDependency, or NODE_PATH to an install) and Google Chrome.
// TG_SKIP_BROWSER=1 skips it.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPackage } from '../tools/lib/build.js';
import { startDevShell } from '../tools/dev-shell/server.js';
import { EXAMPLE_DIR } from './helpers.js';

// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

async function loadPlaywright() {
  try {
    return await import('playwright');
  } catch {
    return createRequire(import.meta.url)('playwright'); // honours NODE_PATH
  }
}

// Launched on first use, so a run that skips these tests never starts Chrome.
let browser;
let tmp;
async function getBrowser() {
  if (!browser) {
    const { chromium } = await loadPlaywright();
    browser = await chromium.launch({ channel: 'chrome', headless: true });
    tmp = mkdtempSync(join(tmpdir(), 'tg-browser-'));
  }
  return browser;
}
after(async () => {
  await browser?.close();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

async function waitFor(page, fn, arg, timeout = 10000) {
  return page.waitForFunction(fn, arg, { timeout, polling: 50 });
}

for (const mode of ['zip', 'folder']) {
  test(`browser: example game talks to the dev shell (${mode})`, { skip, timeout: 60000 }, async () => {
    await getBrowser();
    let source = EXAMPLE_DIR;
    if (mode === 'zip') {
      const built = buildPackage(EXAMPLE_DIR);
      assert.equal(built.ok, true, built.errors.join('\n'));
      source = join(tmp, built.fileName);
      writeFileSync(source, built.zip);
    }
    const shell = await startDevShell({ source, port: 0, quiet: true });
    const page = await browser.newPage();
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    try {
      await page.goto(shell.shellUrl);
      await waitFor(page, () => window.__devShell?.loaded && window.__devShell.state?.ready === true);

      const iframe = page.locator('iframe');
      assert.equal(await iframe.getAttribute('sandbox'), 'allow-scripts allow-forms');
      const frame = page.frames().find((f) => f.url().startsWith(shell.gameOrigin));
      assert.ok(frame, 'game frame loaded from the game origin');
      await frame.waitForFunction(() => document.body.dataset.phase === 'ready');

      // The sandbox and CSP hold inside the game frame.
      const probe = await frame.evaluate(async ({ shellOrigin, gameOrigin }) => {
        const fails = async (fn) => { try { await fn(); return false; } catch { return true; } };
        const s = document.createElement('script');
        s.textContent = 'window.__inlineRan = true';
        document.head.append(s);
        await new Promise((r) => setTimeout(r, 50));
        return {
          origin: self.origin,
          cookie: await fails(() => document.cookie),
          localStorage: await fails(() => window.localStorage.getItem('x')),
          parentDom: await fails(() => window.parent.document.body),
          fetchShell: await fails(() => fetch(`${shellOrigin}/api/info`)),
          fetchOwn: await fails(() => fetch(`${gameOrigin}/index.html`)),
          inlineScriptRan: window.__inlineRan === true,
        };
      }, { shellOrigin: shell.shellOrigin, gameOrigin: shell.gameOrigin });
      assert.deepEqual(probe, {
        origin: 'null', cookie: true, localStorage: true, parentDom: true,
        fetchShell: true, fetchOwn: true, inlineScriptRan: false,
      });

      // Play: five correct answers.
      const game = page.frameLocator('iframe');
      await game.locator('#start').click();
      for (let i = 0; i < 5; i += 1) {
        const text = await game.locator('#question').textContent();
        const [a, b] = text.match(/\d+/g).map(Number);
        await game.locator(`#choices button[data-answer="${a + b}"]`).click();
      }
      await frame.waitForFunction(() => document.body.dataset.phase === 'submitted');
      await waitFor(page, () => window.__devShell.state.progress?.value === 1); // last progress is sent after the 1s merge window

      const state = await page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
      assert.equal(state.result.score, 100);
      assert.equal(state.result.maxScore, 100);
      assert.equal(state.result.correct, 5);
      assert.equal(state.result.total, 5);
      assert.ok(Number.isInteger(state.result.durationMs));
      assert.deepEqual(state.saved, { index: 5, score: 100, correct: 5 });
      assert.equal(state.progress.stage, 'q5');

      // Teacher pause / resume reach the game.
      await page.click('#pause');
      await frame.waitForFunction(() => document.body.dataset.phase === 'paused');
      assert.match(await game.locator('#notice').textContent(), /멈췄어요/);
      await page.click('#resume');
      await frame.waitForFunction(() => document.body.dataset.phase === 'submitted');

      // The game ends itself.
      await game.locator('#exit').click();
      await waitFor(page, () => window.__devShell.state.exited === true);

      const log = await page.evaluate(() => window.__devShell.log.map((e) => ({ dir: e.dir, type: e.type, accepted: e.accepted, code: e.code, origin: e.origin })));
      const incoming = log.filter((e) => e.dir === 'in');
      assert.deepEqual(incoming.filter((e) => !e.accepted), [], 'the shell accepted every game message');
      assert.ok(incoming.every((e) => e.origin === 'null'), 'messages come from an opaque origin');
      const types = new Set(incoming.map((e) => e.type));
      for (const t of ['ready', 'load', 'save', 'progress', 'result', 'exit']) assert.ok(types.has(t), `saw ${t}`);
      assert.equal(incoming.filter((e) => e.type === 'result').length, 1);
      assert.ok(incoming.filter((e) => e.type === 'progress').length <= 3, 'progress was merged, not sent per answer');
      assert.deepEqual(pageErrors, []);
    } finally {
      await page.close();
      await shell.close();
    }
  });
}
