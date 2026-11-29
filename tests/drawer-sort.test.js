// games/drawer-sort (built from sources/drawer-sort): the package passes the packager, the built
// files satisfy the game CSP, and in headless Chrome the game talks to the dev shell.
// Browser tests need Playwright and Google Chrome; TG_SKIP_BROWSER=1 skips them.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildPackage, inspectZip } from '../tools/lib/build.js';
import { checkCss, checkHtml } from '../tools/lib/content-rules.js';
import { checkManifest } from '../tools/lib/manifest.js';
import { readZip } from '../tools/lib/zip.js';
import { DEFAULT_START_INFO, startDevShell } from '../tools/dev-shell/server.js';
import { ROOT } from './helpers.js';

const GAME_DIR = join(ROOT, 'games', 'drawer-sort');
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : false;

// What a student has to do in each stage: item name -> drawer label (sources/drawer-sort/src/data/stages.ts).
const SOLUTION = [
  ['1-1. 과학실 준비대', [['각얼음', '고체 서랍'], ['나무 블록', '고체 서랍'], ['비커 속 파란 물', '액체 트레이'], ['우유팩', '액체 트레이'], ['공기 주머니', '기체 보관함'], ['헬륨 풍선', '기체 보관함']]],
  ['1-2. 자석 실험 상자', [['철 클립', '🧲 자석 트레이'], ['쇠못', '🧲 자석 트레이'], ['철 핀 (압정)', '🧲 자석 트레이'], ['알루미늄 캔', '일반 보관함'], ['유리구슬', '일반 보관함'], ['고무 지우개', '일반 보관함']]],
  ['1-3. 용해 실험 선반', [['소금 병', '물에 녹는 물질 (용해)'], ['각설탕', '물에 녹는 물질 (용해)'], ['식용 색소 가루', '물에 녹는 물질 (용해)'], ['모래 병', '물에 녹지 않는 물질'], ['철가루 병', '물에 녹지 않는 물질'], ['분필 가루', '물에 녹지 않는 물질']]],
  ['2-1. 낱말 카드 바인더', [['구름', '이름씨 (명사)'], ['강아지', '이름씨 (명사)'], ['달리다', '움직씨 (동사)'], ['웃다', '움직씨 (동사)'], ['노랗다', '그림씨 (형용사)'], ['깨끗하다', '그림씨 (형용사)']]],
  ['2-2. 국어사전 책장', [['가방', '1번'], ['나비', '2번'], ['다람쥐', '3번'], ['라디오', '4번'], ['마차', '5번'], ['바나나', '6번']]],
  ['2-3. 이야기 필름 상자', [['다친 제비 치료', '1번째 장면'], ['박씨 선물', '2번째 장면'], ['커다란 박 타기', '3번째 장면'], ['금은보화 펑!', '4번째 장면']]],
  ['3-1. 색연필 필통', [['파란 연필', '1 (가장 짧음)'], ['주황 연필', '2'], ['초록 연필', '3'], ['빨간 연필', '4 (중간)'], ['노란 연필', '5'], ['남색 연필', '6'], ['보라 연필', '7 (가장 긺)']]],
  ['3-2. 도형 조각 퍼즐판', [['나무 조각 가', '직각이 1개인 상자'], ['나무 조각 나', '직각이 1개인 상자'], ['나무 조각 다', '직각이 1개인 상자'], ['나무 조각 라', '직각이 4개인 상자'], ['나무 조각 마', '직각이 4개인 상자'], ['나무 조각 바', '직각이 4개인 상자']]],
  ['3-3. 규칙 구슬 실꿰기', [['빨간 구슬 (2)', '1번 [2]'], ['파란 구슬 (4)', '2번 [4]'], ['노란 구슬 (6)', '3번 [6]'], ['빨간 구슬 (8)', '4번 [ ? ]'], ['파란 구슬 (10)', '5번 [10]']]],
  ['4-1. 방과 후 교실 대청소 (FINAL)', null], // filled from the drawer labels below
];
const STAGE_COUNT = SOLUTION.length;

test('drawer-sort manifest passes the manifest check', () => {
  const manifest = JSON.parse(readFileSync(join(GAME_DIR, 'manifest.json'), 'utf8'));
  const r = checkManifest(manifest);
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.warnings, []);
  assert.equal(manifest.id, 'tg-drawer-sort');
  assert.deepEqual(manifest.permissions, ['result', 'progress']);
});

test('drawer-sort builds a package that passes the app-rule check, with the SDK on top', () => {
  const built = buildPackage(GAME_DIR);
  assert.equal(built.ok, true, built.errors.join('\n'));
  // The bundle (React) mentions network calls; the game never makes one. Nothing else may warn.
  assert.deepEqual(built.warnings.filter((w) => !/네트워크 호출은 CSP/.test(w)), []);
  assert.equal(built.fileName, 'tg-drawer-sort-1.2.0.zip');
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
  assert.doesNotMatch(html, /\r/, 'the built index.html has LF line ends');
  for (const [path, data] of contents) {
    const text = data.toString('utf8');
    if (path.endsWith('.css')) {
      assert.deepEqual(checkCss(path, text).errors, [], path);
      assert.doesNotMatch(text, /googleapis|gstatic|@import/i, path);
      assert.match(text, /prefers-reduced-motion/, `${path} honours reduced motion`);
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
let zipFile;
after(async () => {
  await browser?.close();
  if (tmp) rmSync(tmp, { recursive: true, force: true });
});

async function setup() {
  if (!browser) {
    const { chromium } = await loadPlaywright();
    browser = await chromium.launch({ channel: 'chrome', headless: true });
  }
  if (!zipFile) {
    tmp = mkdtempSync(join(tmpdir(), 'tg-drawer-'));
    const built = buildPackage(GAME_DIR);
    assert.equal(built.ok, true, built.errors.join('\n'));
    zipFile = join(tmp, built.fileName);
    writeFileSync(zipFile, built.zip);
  }
}

/** Start the dev shell with this start info, open it, wait for ready. Collects page errors and CSP reports. */
async function openShell(startInfo, viewport = { width: 1600, height: 1000 }) {
  await setup();
  const shell = await startDevShell({ source: zipFile, port: 0, quiet: true, startInfo: { ...DEFAULT_START_INFO, ...startInfo } });
  const page = await browser.newPage({ viewport });
  const problems = [];
  page.on('pageerror', (err) => problems.push(`pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (/favicon/.test(msg.location().url)) return; // the dev shell has no favicon
    if (msg.type() === 'error' || /content security policy|refused to/i.test(msg.text())) problems.push(`console ${msg.type()}: ${msg.text()}`);
  });
  await page.goto(shell.shellUrl);
  await page.waitForFunction(() => window.__devShell?.loaded && window.__devShell.state?.ready === true, null, { timeout: 15000, polling: 50 });
  const game = page.frameLocator('iframe');
  const close = async () => {
    await page.close();
    await shell.close();
  };
  return { shell, page, game, problems, close };
}

const shellState = (page) => page.evaluate(() => JSON.parse(JSON.stringify(window.__devShell.state)));
const shellLog = (page) => page.evaluate(() => window.__devShell.log.map((e) => ({ dir: e.dir, type: e.type, accepted: e.accepted, payload: e.payload })));

const esc = (s) => s.replace(/["\\]/g, '\\$&');
const itemIn = (game, name) => game.locator(`[role=button][aria-label="${esc(name)}"], [role=button][aria-label^="${esc(name)}, "]`).first();
const drawerIn = (game, label) => game.locator(`button[aria-label^="${esc(label)},"]`).first();

async function center(locator) {
  const b = await locator.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}

/** Drag an item onto a drawer with the mouse. */
async function drag(page, game, name, label) {
  // Workbench and drawers scroll on their own on small screens: bring both ends into view first.
  await drawerIn(game, label).scrollIntoViewIfNeeded();
  await itemIn(game, name).scrollIntoViewIfNeeded();
  const from = await center(itemIn(game, name));
  const to = await center(drawerIn(game, label));
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(40);
}

async function finalStagePairs(game) {
  // The final stage sorts by subject; each drawer's sub_label lists what goes in. Read the pairs from the hint list instead of hard-coding.
  const pairs = [];
  const drawers = { 실험: '🔬 과학 사물함', 자석: '🔬 과학 사물함', 얼음: '🔬 과학 사물함', 스티커: '📖 국어 사물함', 국어사전: '📖 국어 사물함', 삽화: '📖 국어 사물함', 색연필: '📐 수학 사물함', 삼각자: '📐 수학 사물함', 구슬: '📐 수학 사물함' };
  const items = game.locator('[role=group][aria-label="정리할 물건"] [role=button]');
  await items.first().waitFor(); // the new stage's items appear one render after its title
  const names = await items.evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  assert.equal(names.length, 9);
  for (const name of names) {
    const key = Object.keys(drawers).find((k) => name.includes(k));
    assert.ok(key, `final stage item ${name} has a known drawer`);
    pairs.push([name, drawers[key]]);
  }
  return pairs;
}

test('browser: a student run starts on the game; "게임 끝내기" asks first, then sends score 0 and exits', { skip, timeout: 90000 }, async () => {
  const { page, game, problems, close } = await openShell({ mode: 'play' });
  try {
    assert.equal(await page.locator('iframe').getAttribute('sandbox'), 'allow-scripts allow-forms');
    const end = game.getByRole('button', { name: '게임 끝내기' });
    await end.waitFor({ timeout: 15000 });
    const text = await game.locator('body').innerText();
    for (const word of ['교사용', '대시보드', '참여 코드', '학생 입장', '문제 제작']) {
      assert.ok(!text.includes(word), `teacher screen text "${word}" must not show`);
    }
    assert.ok(text.includes('힌트'));

    // One tap does not end the run: "계속하기" closes the question and nothing is sent.
    await end.click();
    const dialog = game.getByRole('dialog', { name: '게임을 끝낼까요?' });
    await dialog.waitFor();
    await game.getByRole('button', { name: '계속하기' }).click();
    await dialog.waitFor({ state: 'detached' });
    assert.equal((await shellState(page)).result, null);

    await end.click();
    await game.getByRole('button', { name: '끝내기', exact: true }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await shellState(page);
    assert.deepEqual(
      { score: state.result.score, maxScore: state.result.maxScore, correct: state.result.correct, total: state.result.total },
      { score: 0, maxScore: 2 * STAGE_COUNT, correct: 0, total: STAGE_COUNT },
    );
    assert.ok(Number.isInteger(state.result.durationMs));
    assert.equal(state.exitReason, 'completed');
    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.deepEqual(incoming.filter((e) => !e.accepted), []);
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1, 'the result is sent once');
    assert.deepEqual(problems, []);
  } finally {
    await close();
  }
});

test('browser: playing all ten stages: ★2 only without a wrong drop, one progress per stage, the result from the last card', { skip, timeout: 240000 }, async () => {
  const { page, game, problems, close } = await openShell({ mode: 'play' });
  try {
    await game.getByRole('button', { name: '게임 끝내기' }).waitFor({ timeout: 15000 });
    for (let i = 0; i < STAGE_COUNT; i += 1) {
      const [title, given] = SOLUTION[i];
      await game.locator('h1', { hasText: title }).waitFor({ timeout: 5000 });
      const pairs = given ?? (await finalStagePairs(game));
      if (i === 0) await drag(page, game, '우유팩', '고체 서랍'); // one wrong drop in the first stage
      for (const [name, label] of pairs) await drag(page, game, name, label);
      const card = game.getByRole('dialog');
      await card.waitFor({ timeout: 5000 });
      const heading = await card.locator('h2').innerText();
      if (i === 1) {
        // Confetti is drawn behind the card (its own canvas under the window), never over the text.
        const where = await card.evaluate((d) => ({
          first: d.parentElement.firstElementChild.tagName,
          confettiInLayer: !!d.parentElement.querySelector(':scope > canvas[data-confetti]'),
          canvasOnBody: [...document.body.children].some((e) => e.tagName === 'CANVAS'),
        }));
        assert.deepEqual(where, { first: 'CANVAS', confettiInLayer: true, canvasOnBody: false });
      }
      if (i === 0) assert.match(heading, /서랍 정돈 성공/, 'a wrong drop gives ★1');
      else assert.match(heading, /한 번에 정리 성공/, `${title}: no wrong drop gives ★2`);
      assert.match(await card.innerText(), /생각해 보기/);
      if (i < STAGE_COUNT - 1) await game.getByRole('button', { name: /다음 스테이지로/ }).click();
    }
    // Nothing is wider than the screen.
    const frame = page.frames().find((f) => f !== page.mainFrame());
    assert.equal(await frame.evaluate(() => [...document.querySelectorAll('*')].filter((e) => e.scrollLeft).length), 0);

    await game.getByRole('button', { name: /결과 보내고 마치기/ }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 15000, polling: 50 });
    const state = await shellState(page);
    assert.deepEqual(
      { score: state.result.score, maxScore: state.result.maxScore, correct: state.result.correct, total: state.result.total },
      { score: 2 * STAGE_COUNT - 1, maxScore: 2 * STAGE_COUNT, correct: STAGE_COUNT, total: STAGE_COUNT },
    );
    const incoming = (await shellLog(page)).filter((e) => e.dir === 'in');
    assert.deepEqual(incoming.filter((e) => !e.accepted), []);
    assert.equal(incoming.filter((e) => e.type === 'progress').length, STAGE_COUNT);
    assert.equal(incoming.filter((e) => e.type === 'result').length, 1);
    assert.deepEqual(problems, [], 'no page error and no CSP report, confetti included');
  } finally {
    await close();
  }
});

test('browser: config picks the stages (and turns the cat off); the result counts only those', { skip, timeout: 90000 }, async () => {
  const { page, game, problems, close } = await openShell({ mode: 'play', config: { stages: ['KOR_2_1', 'SCI_1_2'], cat: false } });
  try {
    await game.locator('h1', { hasText: '2-1. 낱말 카드 바인더' }).waitFor({ timeout: 15000 });
    await game.getByRole('button', { name: '전체 스테이지 목록' }).click();
    const list = game.getByRole('dialog', { name: '단원별 서랍장 선택' });
    await list.waitFor();
    assert.equal(await list.locator('button[aria-current], button[aria-label*="별 "]').count(), 2);
    await game.getByRole('button', { name: '닫기' }).click();
    for (const [name, label] of SOLUTION[3][1]) await drag(page, game, name, label);
    await game.getByRole('button', { name: /다음 스테이지로/ }).click();
    await game.locator('h1', { hasText: '1-2. 자석 실험 상자' }).waitFor();
    await game.getByRole('button', { name: '게임 끝내기' }).click();
    await game.getByRole('button', { name: '끝내기', exact: true }).click();
    await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
    const state = await shellState(page);
    assert.deepEqual({ score: state.result.score, maxScore: state.result.maxScore, correct: state.result.correct, total: state.result.total }, { score: 2, maxScore: 4, correct: 1, total: 2 });
    assert.deepEqual(problems, []);
  } finally {
    await close();
  }
});

test('browser: practice and preview show the game (not the teacher screens) and send nothing', { skip, timeout: 120000 }, async () => {
  for (const mode of ['practice', 'preview']) {
    const { page, game, problems, close } = await openShell({ mode });
    try {
      await game.getByRole('button', { name: '게임 끝내기' }).waitFor({ timeout: 15000 });
      const text = await game.locator('body').innerText();
      assert.ok(!text.includes('교사용 수업 관리 센터'), `${mode}: no teacher dashboard`);
      assert.ok(text.includes('결과를 보내지 않아요'), `${mode}: says nothing is sent`);
      for (const [name, label] of SOLUTION[0][1]) await drag(page, game, name, label);
      await game.getByRole('dialog').waitFor();
      await game.getByRole('button', { name: /다음 스테이지로/ }).click();
      await game.getByRole('button', { name: '게임 끝내기' }).click();
      await game.getByRole('button', { name: '끝내기', exact: true }).click();
      await page.waitForFunction(() => window.__devShell.state.exited === true, null, { timeout: 10000, polling: 50 });
      const state = await shellState(page);
      assert.equal(state.result, null, `${mode}: no result`);
      assert.equal(state.exitReason, 'quit');
      const types = (await shellLog(page)).filter((e) => e.dir === 'in').map((e) => e.type);
      assert.ok(!types.includes('progress'), `${mode}: no progress`);
      assert.deepEqual(problems, []);
    } finally {
      await close();
    }
  }
});

test('browser: a shell that never answers gets a "not connected" notice, never the teacher screens', { skip, timeout: 60000 }, async () => {
  await setup();
  const { contents } = inspectZip(readFileSync(zipFile));
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const gameServer = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream', 'Access-Control-Allow-Origin': '*' });
    res.end(data);
  });
  await new Promise((resolve) => gameServer.listen(0, '127.0.0.1', resolve));
  const silentParent = createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><iframe src="http://127.0.0.1:${gameServer.address().port}/" sandbox="allow-scripts allow-forms" style="width:1200px;height:700px;border:0"></iframe>`);
  });
  await new Promise((resolve) => silentParent.listen(0, '127.0.0.1', resolve));
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(`http://localhost:${silentParent.address().port}/`);
    const game = page.frameLocator('iframe');
    await game.getByText('선생님 화면과 연결하지 못했어요.').waitFor({ timeout: 20000 });
    assert.equal(await game.getByText('교사용 수업 관리 센터').count(), 0);
    assert.equal(await game.getByRole('button', { name: '다시 연결하기' }).count(), 1);
  } finally {
    await page.close();
    await new Promise((resolve) => gameServer.close(resolve));
    await new Promise((resolve) => silentParent.close(resolve));
  }
});

test('browser: a teacher end shows a notice in the game', { skip, timeout: 90000 }, async () => {
  const { page, game, close } = await openShell({ mode: 'play' });
  try {
    await game.getByRole('button', { name: '게임 끝내기' }).waitFor({ timeout: 15000 });
    await page.click('#end');
    await game.getByText('선생님이 게임을 끝냈습니다').waitFor({ timeout: 5000 });
  } finally {
    await close();
  }
});

test('browser: the cat waits while the teacher pauses; chased away in its warning it does not touch anything', { skip, timeout: 90000 }, async () => {
  const { page, game, problems, close } = await openShell({ mode: 'play', config: { cat: 5 } });
  try {
    await game.getByRole('button', { name: '게임 끝내기' }).waitFor({ timeout: 15000 });
    const warning = game.getByText('야옹~ (탭해서 쫓아내세요!)');
    await page.click('#pause');
    await game.getByText('선생님이 잠시 멈췄어요', { exact: false }).waitFor({ timeout: 5000 });
    assert.equal(await game.locator('#root').evaluate((el) => el.inert), true, 'nothing behind the pause notice can be used');
    await page.waitForTimeout(7000);
    assert.equal(await warning.count(), 0, 'no cat during a pause');
    await page.click('#resume');
    await warning.waitFor({ timeout: 9000 });
    // The paw mixes up the workbench (order and tilt); nothing may change once it is chased away.
    const positions = () => game.locator('[role=group][aria-label="정리할 물건"] [role=button]').evaluateAll((els) => els.map((e) => `${e.getAttribute('aria-label')} ${e.style.transform}`));
    const before = await positions();
    // Keyboard focus is on the shell's button after the click above: put it back in the game, as a student would.
    await itemIn(game, '각얼음').focus();
    await page.keyboard.press('Escape');
    await game.getByText('하악!!').waitFor({ timeout: 2000 });
    await page.waitForTimeout(2500);
    assert.deepEqual(await positions(), before, 'nothing moved after the cat was chased away');
    assert.deepEqual(problems, []);
  } finally {
    await close();
  }
});

test('browser: keyboard only: pick an item with Enter, put it in a drawer with Enter, hear it in the live region', { skip, timeout: 90000 }, async () => {
  const { page, game, problems, close } = await openShell({ mode: 'play' });
  try {
    await game.getByRole('button', { name: '게임 끝내기' }).waitFor({ timeout: 15000 });
    const ice = itemIn(game, '각얼음');
    await ice.focus();
    await ice.press('Enter');
    assert.equal(await ice.getAttribute('aria-pressed'), 'true');
    const drawer = drawerIn(game, '고체 서랍');
    await drawer.focus();
    await drawer.press('Enter');
    assert.match(await drawerIn(game, '고체 서랍').getAttribute('aria-label'), /2칸 중 1칸 참/);
    assert.match(await game.locator('[aria-live=polite].sr-only').innerText(), /맞아요/);
    // Windows are real dialogs: the game behind is inert, Tab stays inside, Esc closes it (even after a backdrop click).
    await game.getByRole('button', { name: '힌트' }).click();
    const hint = game.getByRole('dialog', { name: '관찰 힌트' });
    await hint.waitFor();
    assert.equal(await game.locator('#root').evaluate((el) => el.inert), true);
    const box = await game.locator('body').boundingBox();
    await page.mouse.click(box.x + 5, box.y + 5); // the dark backdrop
    for (let i = 0; i < 6; i += 1) await game.locator('body').press('Tab');
    assert.equal(await hint.evaluate((d) => d.contains(document.activeElement)), true, 'focus stays in the window');
    await game.locator('body').press('Escape');
    await hint.waitFor({ state: 'detached' });
    assert.equal(await game.locator('#root').evaluate((el) => el.inert), false);
    assert.deepEqual(problems, []);
  } finally {
    await close();
  }
});

test('browser: alone (no shell) the teacher dashboard shows, scrolls, and has no fake join code', { skip, timeout: 60000 }, async () => {
  await setup();
  const { contents } = inspectZip(readFileSync(zipFile));
  const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };
  const server = createServer((req, res) => {
    const name = new URL(req.url, 'http://x').pathname.replace(/^\/+/, '') || 'index.html';
    const data = contents.get(name);
    if (!data) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': types[name.slice(name.lastIndexOf('.'))] || 'application/octet-stream' });
    res.end(data); // note: thinkgrow-game-sdk.js is served too, but there is no parent window
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  const errors = [];
  page.on('pageerror', (err) => errors.push(err.message));
  try {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.getByText('교사용 수업 관리 센터').waitFor({ timeout: 10000 });
    assert.equal(await page.getByRole('button', { name: /게임 끝내기/ }).count(), 0);
    assert.equal(await page.getByText(/참여 코드|QR/).count(), 0);
    const last = page.getByText('4-1. 방과 후 교실 대청소 (FINAL)');
    const y0 = (await last.boundingBox()).y;
    await page.mouse.move(600, 500);
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(400);
    assert.ok((await last.boundingBox()).y < y0, 'the dashboard scrolls');

    // On a 1024x768 tablet the item names are real 15px+ text (no scaled-down board any more).
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.getByRole('button', { name: /첫 단계부터 시작/ }).click();
    const px = await page.locator('[role=button][aria-label="각얼음"] span').evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
    assert.ok(px >= 15, `item name is ${px.toFixed(1)}px`);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
    await new Promise((resolve) => server.close(resolve));
  }
});

test('browser: on a 390px phone held upright everything fits the width, text is 15px+, and tap item + tap drawer works', { skip, timeout: 90000 }, async () => {
  const { page, game, problems, close } = await openShell({ mode: 'play', config: { cat: false } }, { width: 390, height: 844 });
  try {
    await game.getByRole('button', { name: '게임 끝내기' }).waitFor({ timeout: 15000 });
    const frame = page.frames().find((f) => f !== page.mainFrame());
    const layout = await frame.evaluate(() => {
      const wide = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed');
      const label = document.querySelector('[role=group][aria-label="정리할 물건"] [role=button] span');
      return { wide: wide.length, labelPx: parseFloat(getComputedStyle(label).fontSize), drawers: document.querySelectorAll('[data-drop]:not([data-drop=tray])').length };
    });
    assert.deepEqual(layout, { wide: 0, labelPx: 15, drawers: 3 });
    // Touch-sized buttons (44px)
    const box = await game.getByRole('button', { name: '힌트' }).boundingBox();
    assert.ok(box.height >= 44, `hint button is ${box.height}px tall`);
    // Tap an item, then a drawer.
    await itemIn(game, '각얼음').scrollIntoViewIfNeeded();
    await itemIn(game, '각얼음').click();
    assert.equal(await itemIn(game, '각얼음').getAttribute('aria-pressed'), 'true');
    await drawerIn(game, '고체 서랍').scrollIntoViewIfNeeded();
    await drawerIn(game, '고체 서랍').click();
    assert.match(await drawerIn(game, '고체 서랍').getAttribute('aria-label'), /2칸 중 1칸 참/);
    assert.equal(await itemIn(game, '각얼음').getAttribute('aria-label'), '각얼음, 고체 서랍에 있음');
    // A placed item goes back to the workbench from the button that appears when it is picked.
    await itemIn(game, '각얼음').click();
    await game.getByRole('button', { name: '작업대로 돌려놓기' }).click();
    assert.equal(await itemIn(game, '각얼음').getAttribute('aria-label'), '각얼음');
    assert.equal(await itemIn(game, '각얼음').evaluate((el) => el === document.activeElement), true, 'focus follows the item back to the workbench');
    // With an item picked, tapping an item that sits in a drawer puts the picked one into that drawer.
    await itemIn(game, '나무 블록').click();
    await drawerIn(game, '고체 서랍').click();
    await itemIn(game, '각얼음').click();
    await itemIn(game, '나무 블록').click();
    assert.equal(await itemIn(game, '각얼음').getAttribute('aria-label'), '각얼음, 고체 서랍에 있음');
    assert.deepEqual(problems, []);
  } finally {
    await close();
  }
});
