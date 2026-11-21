// Map sharing of tg-edu-runner-3d in headless Chrome through the local test gateway (GAME-S3): teacher A
// (class c1) makes a map and puts it in the sharing (the button stays locked until both confirmations are
// ticked), teacher B (class c2, another person) finds it in the sharing tab, previews it, imports it, opens a
// lesson with it and a student runs it. A withdraws: it leaves B's list but B's copy stays. B reports another
// share; the operator stand-in hides it: it leaves the list and A's own list says "hidden". Titles and questions
// with <img onerror> and <script> must show as plain text in the teacher screen, the preview and the student game.
// The student screen has no sharing at all.
// Needs Playwright (NODE_PATH) and Chrome (TEST_BROWSER_EXECUTABLE). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { teacherNameOf } from '../../tools/dev-gateway/server.js';
import { ROOT, control, sleep, startTestGateway, waitUntil } from './helpers.js';

const installed = existsSync(join(ROOT, 'server-games', 'tg-edu-runner-3d', 'node_modules', 'socket.io'));
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)' : !installed ? 'run "npm ci --ignore-scripts" in server-games/tg-edu-runner-3d first' : false;
const GAME = 'tg-edu-runner-3d';
const WAIT = 60000;

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return createRequire(import.meta.url)('playwright'); }
}

let browser;
let gw;
let context;
const launchers = new Map();
const consoleErrors = [];

const TITLE = '<img src=x onerror="window.__xss=1">시험 맵';
const DESCRIPTION = '<script>window.__xss=2</script>설명';
const STATEMENT = '<img src=x onerror="window.__xss=3">지구는 둥글다.';
const TAG = '<b>굵게</b>';

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true, args }
    : { channel: 'chrome', headless: true, args });
  context = await browser.newContext({ viewport: { width: 1100, height: 800 } });
  context.setDefaultTimeout(90000); // this PC often runs other tests at the same time: wait for a condition, not for a short time
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  await browser?.close();
  await gw?.close();
});

async function launcher(klass) {
  let page = launchers.get(klass);
  if (!page) { page = await context.newPage(); launchers.set(klass, page); }
  await page.goto(`${gw.appOrigin}/?game=${GAME}&class=${klass}&students=2`);
  return page;
}

async function enterAs(klass, role, student = 1) {
  const panel = await launcher(klass);
  const popup = context.waitForEvent('page');
  await panel.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`);
  const page = await popup;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('dialog', (d) => { errors.push(`dialog: ${d.message()}`); d.dismiss(); });
  const handle = await page.waitForSelector('iframe');
  const frame = await handle.contentFrame();
  assert.ok(frame, 'game frame');
  return { page, frame, errors, role, klass };
}

const flat = (text) => text.replace(/\s+/g, '');
const frameText = async (who) => flat(await who.frame.locator('body').innerText());
const waitText = async (who, text, timeout = WAIT) => {
  try {
    await who.frame.waitForFunction((t) => (document.body?.innerText || '').replace(/\s+/g, '').includes(t), flat(text), { timeout, polling: 100 });
  } catch (error) {
    throw new Error(`waiting for "${text}" in ${who.role} ${who.klass}; the page says: ${(await frameText(who).catch(() => '?')).slice(0, 600)} (${error.message})`);
  }
};
const waitNoText = (who, text, timeout = WAIT) => who.frame.waitForFunction((t) => !(document.body?.innerText || '').replace(/\s+/g, '').includes(t), flat(text), { timeout, polling: 100 });
const waitOverlay = (who, re, timeout = WAIT) => who.frame.waitForFunction((src) => { const o = document.getElementById('overlay'); return !!o && getComputedStyle(o).display !== 'none' && new RegExp(src).test(o.textContent); }, re.source, { timeout, polling: 100 });
const autopilot = (who, key) => who.frame.evaluate((k) => {
  clearInterval(window.__auto);
  window.__auto = setInterval(() => dispatchEvent(new KeyboardEvent('keydown', { key: k })), 60);
}, key);
const tab = (who, name) => who.frame.getByRole('button', { name, exact: true }).first().click();
const xss = (who) => who.frame.evaluate(() => window.__xss);

let a; let b; let student; let shareId;
const teacherA = { id: 'teacher-c1', name: teacherNameOf('c1') };
const game = { id: GAME, version: '1.0.0', kinds: ['question_set'] };

test('browser: both teachers have the sharing tabs, the student screen has no sharing', { skip, timeout: 420000 }, async () => {
  a = await enterAs('c1', 'teacher');
  b = await enterAs('c2', 'teacher');
  for (const who of [a, b]) {
    await waitText(who, '내 퀴즈 보관함');
    assert.equal(await who.frame.getByRole('button', { name: '나눔', exact: true }).count(), 1, 'the sharing tab');
    assert.equal(await who.frame.getByRole('button', { name: '내 나눔', exact: true }).count(), 1);
    assert.equal(await who.frame.evaluate(() => !!window.ThinkgrowGame.library && window.ThinkgrowGame.library.kinds.join()), 'question_set');
  }
  assert.match(flat(await a.frame.evaluate(() => document.body.textContent)), new RegExp(flat(teacherNameOf('c1'))));
  assert.match(flat(await b.frame.evaluate(() => document.body.textContent)), new RegExp(flat(teacherNameOf('c2'))));
  assert.notEqual(teacherNameOf('c1'), teacherNameOf('c2'));
  student = await enterAs('c2', 'student', 1);
  assert.equal(await student.frame.evaluate(() => window.ThinkgrowGame.library), undefined, 'no library for a student');
  const answer = await student.frame.evaluate(async () => {
    try { return (await fetch(window.TgClient.url('__thinkgrow_library'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"op":"list","args":{}}' })).status; } catch { return 'blocked'; }
  });
  assert.notEqual(answer, 200, 'a student session cannot read the sharing');
  assert.deepEqual(gw.library.summaries(), []);
});

test('browser: A makes a map and puts it in the sharing; the button is locked until both confirmations are ticked', { skip, timeout: 420000 }, async () => {
  await tab(a, /퀴즈 만들기/);
  await a.frame.getByPlaceholder(/지구와 달 형성평가/).fill(TITLE);
  await a.frame.getByPlaceholder(/단원 마무리 5분/).fill(DESCRIPTION);
  await a.frame.getByPlaceholder('지구와달, 형성평가').fill(TAG);
  await a.frame.locator('button[title="삭제"]').last().click();
  await a.frame.locator('button[title="삭제"]').last().click();
  await a.frame.getByPlaceholder(/^지문/).fill(STATEMENT);
  await a.frame.getByRole('button', { name: '저장' }).click();
  await waitText(a, '퀴즈 세트 편집');
  await a.frame.getByRole('button', { name: /나눔에 올리기/ }).first().click();
  const dialog = a.frame.getByRole('dialog', { name: '나눔에 올리기' });
  await dialog.waitFor();
  const submit = dialog.locator('#publish-submit');
  assert.equal(await submit.isDisabled(), true, 'locked at first');
  const boxes = dialog.getByRole('checkbox');
  assert.equal(await boxes.count(), 2);
  await boxes.nth(0).check();
  assert.equal(await submit.isDisabled(), true, 'one confirmation is not enough');
  await boxes.nth(0).uncheck();
  await boxes.nth(1).check();
  assert.equal(await submit.isDisabled(), true, 'the other one alone is not enough either');
  await boxes.nth(0).check();
  assert.equal(await submit.isDisabled(), false, 'both ticked');
  const text = await dialog.innerText();
  assert.match(flat(text), /올린것은고칠수없습니다\.고치려면철회하고다시올리세요\./);
  assert.match(flat(text), /내가만들었거나나눌권리가있는자료입니다/);
  assert.match(flat(text), /학생이름·사진등개인정보가들어있지않습니다/);
  assert.doesNotMatch(text, /중등|고등|중학|고교/);
  await submit.click();
  await dialog.waitFor({ state: 'detached' });
  await tab(a, '내 나눔');
  await waitText(a, TITLE);
  assert.ok((await frameText(a)).includes('나눔중'), 'it says it is being shared');
  const rows = gw.library.summaries(GAME);
  assert.equal(rows.length, 1);
  shareId = rows[0].id;
  assert.equal(rows[0].author_name, teacherNameOf('c1'));
});

test('browser: B finds it, previews it as plain text, imports it, and a lesson with it can be played', { skip, timeout: 420000 }, async () => {
  await tab(b, '나눔');
  await waitText(b, TITLE);
  // the filters work: nothing for another word or another subject
  await b.frame.getByLabel('검색어').fill('전혀없는말');
  await waitText(b, '조건에 맞는 나눔 맵이 없습니다');
  await b.frame.getByLabel('검색어').fill('시험 맵');
  await waitText(b, TITLE);
  await b.frame.getByRole('button', { name: '수학', exact: true }).click();
  await waitText(b, '조건에 맞는 나눔 맵이 없습니다');
  await b.frame.getByRole('button', { name: '수학', exact: true }).click();
  await waitText(b, TITLE);
  const card = b.frame.locator(`[data-share-id="${shareId}"]`);
  assert.ok(flat(await card.innerText()).includes(flat(`${teacherNameOf('c1')}선생님`)), 'the sharer is named');
  assert.ok(flat(await card.innerText()).includes('가져간횟수0'));
  await card.getByRole('button', { name: '자세히 보기' }).click();
  await waitText(b, '문항1개(미리보기)');
  await waitText(b, STATEMENT);
  assert.equal(await b.frame.locator('#share-detail img, [aria-label="문항 미리보기"] img, #share-detail script').count(), 0, 'no element made from the texts');
  assert.equal(await xss(b), undefined, 'nothing ran in the preview');
  assert.equal(await b.frame.getByRole('button', { name: /신고/ }).count(), 1, 'someone else\'s share can be reported');
  // import
  await b.frame.getByRole('button', { name: '내 보관함으로 가져오기' }).click();
  await waitText(b, '이미 가져옴');
  assert.equal(gw.library.summaries(GAME)[0].import_count, 1, 'the import was counted');
  await b.frame.getByRole('button', { name: '다시 가져오기' }).waitFor();
  assert.ok((await frameText(b)).includes(flat('다시 가져오면 사본이 하나 더 생깁니다')));
  await tab(b, /내 보관함/);
  await waitText(b, `${teacherNameOf('c1')} 선생님의 나눔에서 가져옴`);
  const copy = b.frame.locator('.card', { hasText: '시험 맵' }).filter({ has: b.frame.getByRole('button', { name: /즉시 방 만들기/ }) });
  assert.equal(await copy.count(), 1);
  assert.equal(await b.frame.locator('.card img, .card script').count(), 0, 'the title is text in the library too');
  assert.equal(await xss(b), undefined);
  // list again: the card says it is already imported
  await tab(b, '나눔');
  await waitText(b, '이미 가져옴');
  // a lesson with the imported map; student 1 of class c2 runs it
  await tab(b, /내 보관함/);
  await copy.first().getByRole('button', { name: /즉시 방 만들기/ }).click();
  await waitText(b, '교실 대기실 투사 모드');
  await student.frame.evaluate(() => location.reload());
  await waitOverlay(student, /대기실 입장 완료/);
  await b.frame.getByRole('button', { name: /게임 시작/ }).click();
  await autopilot(student, 'ArrowLeft');
  await waitOverlay(student, /레이스 완주!/, 120000);
  const result = await student.frame.evaluate(() => ({ text: document.getElementById('overlay').textContent, images: document.querySelectorAll('#overlay img, #expl img, #box img').length, xss: window.__xss }));
  assert.ok(flat(result.text).includes(flat(STATEMENT)), 'the question shows as text in the review');
  assert.equal(result.images, 0, 'no image element came out of the question text');
  assert.equal(result.xss, undefined, 'nothing ran in the student game');
  await waitText(b, '완주: 1명');
});

test('browser: A withdraws: it leaves B\'s list, B\'s copy stays', { skip, timeout: 420000 }, async () => {
  await tab(a, '나눔'); // away and back: the list is read again
  await tab(a, '내 나눔');
  await waitText(a, TITLE);
  assert.ok((await frameText(a)).includes('가져간횟수1'));
  await a.frame.getByRole('button', { name: '철회', exact: true }).click();
  await a.frame.getByRole('alertdialog').waitFor();
  await a.frame.getByRole('alertdialog').getByRole('button', { name: '취소' }).click();
  assert.equal(gw.library.summaries(GAME)[0].status, 'published', 'cancelled: still shared');
  await a.frame.getByRole('button', { name: '철회', exact: true }).click();
  await a.frame.getByRole('alertdialog').getByRole('button', { name: '철회' }).click();
  await waitText(a, '철회함');
  assert.equal(gw.library.summaries(GAME)[0].status, 'withdrawn');
  await tab(b, /내 보관함/);
  await tab(b, '나눔');
  await waitText(b, '조건에 맞는 나눔 맵이 없습니다');
  assert.equal(await b.frame.locator(`[data-share-id="${shareId}"]`).count(), 0, 'withdrawn: gone from the other teacher list');
  await tab(b, /내 보관함/);
  await waitText(b, `${teacherNameOf('c1')} 선생님의 나눔에서 가져옴`);
  assert.equal(await b.frame.locator('.card', { hasText: '시험 맵' }).filter({ has: b.frame.getByRole('button', { name: /즉시 방 만들기/ }) }).count(), 1, 'the copy is still there');
});

test('browser: B reports another share; the operator hides it: it leaves the list and A sees "hidden"', { skip, timeout: 420000 }, async () => {
  // a second share of A, put in by the store directly (the screen already made the first one)
  const made = gw.library.call(teacherA, game, 'publish', {
    kind: 'question_set', title: '신고 받을 맵', description: '신고 시험', subject: '수학', grade_band: '초등 3~4학년', tags: [], rights_confirmed: true, privacy_reviewed: true,
    data: { format: 'tg-edu-runner-map/v1', title: '신고 받을 맵', questions: [{ statement: '1+1=2', correctAnswer: 'O', explanation: '' }] },
  }, 'seed');
  await tab(b, /내 보관함/);
  await tab(b, '나눔');
  await waitText(b, '신고 받을 맵');
  await b.frame.locator(`[data-share-id="${made.id}"]`).getByRole('button', { name: '자세히 보기' }).click();
  await b.frame.getByRole('button', { name: /신고/ }).click();
  const dialog = b.frame.getByRole('dialog', { name: '신고' });
  await dialog.waitFor();
  await dialog.getByRole('radio').nth(0).check();
  await dialog.getByRole('button', { name: '신고하기' }).click();
  await dialog.waitFor({ state: 'detached' });
  await waitUntil(() => gw.library.reportsFor(made.id).length === 1, { message: 'the report arrived' });
  assert.match(gw.library.reportsFor(made.id)[0].reason, /개인정보/);
  assert.equal(gw.library.reportsFor(made.id)[0].reporter_id, 'teacher-c2');
  // the operator stand-in (a launcher button in the app's place)
  assert.equal((await control(gw, 'library-hide', { id: made.id })).status, 200);
  await tab(b, /내 보관함/);
  await tab(b, '나눔');
  await waitText(b, '조건에 맞는 나눔 맵이 없습니다');
  assert.ok(!(await frameText(b)).includes('신고받을맵'), 'hidden: gone from the list');
  await tab(a, '나눔');
  await tab(a, '내 나눔');
  await waitText(a, '신고 받을 맵');
  await waitText(a, '운영자가 숨김');
  assert.equal(await a.frame.locator(`[data-share-id="${made.id}"]`).getAttribute('data-status'), 'hidden');
  assert.equal(await a.frame.locator(`[data-share-id="${made.id}"]`).getByRole('button', { name: '철회', exact: true }).count(), 0, 'a hidden share cannot be withdrawn');
});

test('browser: nothing ran anywhere, no page errors, no storage or modal errors in the sandbox', { skip }, async () => {
  for (const who of [a, b, student]) {
    assert.equal(await xss(who), undefined, `${who.role} ${who.klass}`);
    assert.deepEqual(who.errors, [], `${who.role} ${who.klass}: no page errors, dialogs or popups`);
  }
  assert.deepEqual(consoleErrors.filter((m) => !m.includes('__thinkgrow_library')).filter((m) => /localStorage|sessionStorage|sandbox|Blocked|not allowed|\balert\b|confirm|Failed to read the/i.test(m)), []);
  await sleep(0);
});
