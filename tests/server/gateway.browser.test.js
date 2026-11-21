// Headless Chrome against the local test gateway: a teacher and two students enter the _example
// server game through the launcher, and the screens talk over SSE, WebSocket and POST. Then the
// game server is killed and revived (screens reconnect by themselves, the counter is restored),
// two classes stay apart, reopening the room starts fresh, and the sandbox really blocks what it
// should (localStorage, cookies, /__thinkgrow/, top navigation, popups).
// Needs Playwright (devDependency, or NODE_PATH to an install) and Chrome
// (TEST_BROWSER_EXECUTABLE can point at one). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { http, sleep, startTestGateway, waitUntil } from './helpers.js';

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

let browser;
let gw;
let context;
const opened = []; // run pages, closed at the end
const launchers = new Map(); // class id -> launcher page

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true }
    : { channel: 'chrome', headless: true });
  context = await browser.newContext();
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000 });
});
after(async () => {
  await browser?.close();
  await gw?.close();
});

/** The launcher page for a class (kept open: it is the control panel). */
async function launcher(klass, students = 2) {
  let page = launchers.get(klass);
  if (!page) {
    page = await context.newPage();
    launchers.set(klass, page);
  }
  await page.goto(`${gw.appOrigin}/?game=_example&class=${klass}&students=${students}`);
  return page;
}

/** Click an entrance on the launcher, return {page, frame}: the run page and the game's iframe. */
async function enterAs(klass, role, student = 1) {
  const panel = await launcher(klass, Math.max(2, student));
  const popup = context.waitForEvent('page');
  const selector = role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`;
  await panel.click(selector);
  const page = await popup;
  opened.push(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const handle = await page.waitForSelector('iframe');
  const frame = await handle.contentFrame();
  assert.ok(frame, 'game frame');
  return { page, frame, errors, klass, role };
}

const text = (who, id) => who.frame.locator(`#${id}`).textContent();
async function until(who, id, expected, timeout = 20000) {
  await who.frame.waitForFunction(([i, want]) => document.getElementById(i)?.textContent === want, [id, expected], { timeout, polling: 100 });
}
async function connected(who) {
  await until(who, 'sse-status', '연결됨');
  await until(who, 'ws-status', '연결됨');
}

let teacher;
let anna;
let bom;

test('browser: a teacher and two students enter; SSE, WebSocket and POST all work', { skip, timeout: 120000 }, async () => {
  teacher = await enterAs('c1', 'teacher');
  anna = await enterAs('c1', 'student', 1);
  bom = await enterAs('c1', 'student', 2);
  for (const who of [teacher, anna, bom]) await connected(who);
  assert.equal(await text(teacher, 'me-name'), '김은지 선생님');
  assert.equal(await text(anna, 'me-name'), '김하늘');
  assert.equal(await text(bom, 'me-name'), '이서준');
  assert.equal(await text(teacher, 'role'), '교사 화면');
  assert.equal(await text(anna, 'role'), '학생 화면');
  assert.equal(await teacher.frame.locator('#reset').isVisible(), true);
  assert.equal(await anna.frame.locator('#reset').isVisible(), false);
  // POST: the clicking student sees the answer, everybody else gets it over SSE and WebSocket
  await anna.frame.click('#click');
  await until(anna, 'post-result', '1');
  for (const who of [teacher, anna, bom]) { await until(who, 'sse-counter', '1'); await until(who, 'ws-counter', '1'); }
  await bom.frame.click('#click');
  for (const who of [teacher, anna, bom]) await until(who, 'sse-counter', '2');
  // participants over SSE: all three show up on the teacher screen
  await teacher.frame.waitForFunction(() => document.querySelectorAll('#participants li').length === 3, null, { timeout: 15000 });
  const names = await teacher.frame.locator('#participants li').allTextContents();
  assert.ok(names.some((n) => n.includes('김하늘')) && names.some((n) => n.includes('이서준')) && names.some((n) => n.includes('김은지 선생님')));
  // WebSocket message from a student reaches the teacher
  await anna.frame.fill('#echo-input', '안녕하세요');
  await anna.frame.click('#echo-send');
  await teacher.frame.waitForFunction(() => [...document.querySelectorAll('#echo-log li')].some((li) => li.textContent === '김하늘: 안녕하세요'), null, { timeout: 10000 });
  // only the teacher can reset
  await teacher.frame.click('#reset');
  for (const who of [teacher, anna, bom]) await until(who, 'sse-counter', '0');
  await anna.frame.click('#click');
  await anna.frame.click('#click');
  await anna.frame.click('#click');
  for (const who of [teacher, anna, bom]) await until(who, 'sse-counter', '3');
  for (const who of [teacher, anna, bom]) assert.deepEqual(who.errors, [], 'no page errors');
});

test('browser: the sandbox blocks storage, cookies, /__thinkgrow/, top navigation and popups', { skip, timeout: 60000 }, async () => {
  const sandbox = await anna.page.locator('iframe').getAttribute('sandbox');
  assert.equal(sandbox, 'allow-scripts allow-forms');
  assert.equal(await anna.page.evaluate(() => document.querySelector('iframe').sandbox.contains('allow-same-origin')), false);
  assert.equal(await text(anna, 'storage-check'), 'localStorage 막힘');
  const probe = await anna.frame.evaluate(async () => {
    const out = {};
    for (const name of ['localStorage', 'sessionStorage']) {
      try { window[name].getItem('x'); out[name] = 'open'; } catch (e) { out[name] = e.name; }
    }
    try { out.cookie = document.cookie === '' ? 'empty' : 'has'; document.cookie = 'a=b'; out.cookieWrite = document.cookie; } catch (e) { out.cookie = e.name; }
    try { out.indexedDB = indexedDB.open('x') ? 'open' : 'no'; } catch (e) { out.indexedDB = e.name; }
    out.origin = window.origin;
    // The gateway's own error answers carry no CORS headers (same in the app), so a sandboxed page sees a TypeError
    // instead of the 404 (tests/server/gateway.test.js checks the 404 itself).
    const tryFetch = (url, init) => fetch(url, init).then((r) => r.status, (e) => e.name);
    out.internalGet = await tryFetch(TgClient.url('__thinkgrow/state?class_id=c1'));
    out.internalPut = await tryFetch(TgClient.url('__thinkgrow/state?class_id=c1'), { method: 'PUT', body: '{"state":null}' });
    out.base = window.ThinkgrowGame.base_path;
    out.me = TgClient.me;
    out.memory = (() => { TgClient.memory.setItem('k', 'v'); return TgClient.memory.getItem('k'); })();
    out.popup = window.open('about:blank') === null;
    return out;
  });
  assert.equal(probe.localStorage, 'SecurityError');
  assert.equal(probe.sessionStorage, 'SecurityError');
  assert.notEqual(probe.cookie, 'has');
  assert.ok(probe.cookieWrite === undefined || probe.cookieWrite === '', 'no cookie can be set');
  assert.equal(probe.origin, 'null', 'opaque origin');
  assert.ok([404, 'TypeError'].includes(probe.internalGet), `GET /__thinkgrow/state: ${probe.internalGet}`);
  assert.ok([404, 'TypeError'].includes(probe.internalPut), `PUT /__thinkgrow/state: ${probe.internalPut}`);
  assert.match(probe.base, /^\/api\/games\/server-sessions\/play\/[a-f0-9]{32}\/[A-Za-z0-9_-]{32,100}$/);
  assert.deepEqual(probe.me, { role: 'student', display_name: '김하늘', actor_id: 'student-c1-1' });
  assert.equal(probe.memory, 'v');
  assert.equal(probe.popup, true, 'popups are blocked');
  const before = anna.page.url();
  const pagesBefore = context.pages().length;
  await anna.frame.evaluate(() => { try { window.top.location.href = 'about:blank#hijack'; } catch { /* blocked */ } });
  await sleep(300);
  assert.equal(anna.page.url(), before, 'the frame cannot navigate the run page');
  assert.equal(context.pages().length, pagesBefore, 'no popup window opened');
});

test('browser: kill the game server, the screens reconnect by themselves after it is revived, the counter comes back', { skip, timeout: 120000 }, async () => {
  const panel = await launcher('c1');
  const file = gw.keeper.file('_example', 'c1');
  await waitUntil(() => existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).state.data.counter === 3, { message: 'the 1 s write copy of counter 3' });
  await panel.click('#kill');
  await panel.waitForSelector('#server-status:has-text("killed")');
  for (const who of [teacher, anna, bom]) {
    await until(who, 'sse-status', '끊김, 다시 연결 중');
    await until(who, 'ws-status', '끊김, 다시 연결 중');
  }
  assert.equal((await http(`${gw.appOrigin}/control/status`)).json().games._example.status, 'killed');
  await sleep(1500); // stay dead for a while: screens keep backing off
  await panel.click('#revive');
  await panel.waitForSelector('#server-status:has-text("running")');
  for (const who of [teacher, anna, bom]) await connected(who);
  for (const who of [teacher, anna, bom]) { await until(who, 'sse-counter', '3'); await until(who, 'ws-counter', '3'); }
  assert.equal(await teacher.frame.locator('#participants li').count(), 3, 'participants restored too');
  await bom.frame.click('#click');
  for (const who of [teacher, anna, bom]) await until(who, 'sse-counter', '4');
  assert.equal(gw.runners.get('_example').starts, 2);
});

test('browser: a second class has its own values and its screens never see the first class', { skip, timeout: 120000 }, async () => {
  const t2 = await enterAs('c2', 'teacher');
  const s2 = await enterAs('c2', 'student', 1);
  await connected(t2);
  await connected(s2);
  await until(t2, 'sse-counter', '0');
  await s2.frame.click('#click');
  await until(t2, 'sse-counter', '1');
  await until(s2, 'ws-counter', '1');
  await sleep(500);
  assert.equal(await text(teacher, 'sse-counter'), '4', 'class c1 is untouched');
  assert.equal(await t2.frame.locator('#participants li').count(), 2);
  await teacher.frame.click('#reset');
  await until(teacher, 'sse-counter', '0');
  await sleep(300);
  assert.equal(await text(t2, 'sse-counter'), '1', 'a reset in c1 does not reset c2');
  await anna.frame.click('#click');
  await until(teacher, 'sse-counter', '1');
});

test('browser: reopening the room starts the class again and the screens reconnect into the new run', { skip, timeout: 120000 }, async () => {
  const before = gw.classes.get('c1').run_id;
  const panel = await launcher('c1');
  await panel.click('[data-class="c1"] .reopen');
  await panel.waitForFunction((old) => document.querySelector('[data-class="c1"]').dataset.runId !== old, before);
  assert.notEqual(gw.classes.get('c1').run_id, before);
  for (const who of [teacher, anna, bom]) {
    await connected(who);
    await until(who, 'sse-counter', '0'); // a fresh room, not the old counter
  }
  assert.equal(await teacher.frame.locator('#participants li').count() <= 3, true);
  await anna.frame.click('#click');
  for (const who of [teacher, anna, bom]) await until(who, 'sse-counter', '1');
  assert.equal(await text(teacher, 'sse-counter'), '1');
});

test('browser: the identity button switches the screens between real names and aliases', { skip, timeout: 60000 }, async () => {
  const panel = await launcher('c1');
  assert.equal(await panel.locator('#game').getAttribute('data-identity'), 'display_name');
  await panel.click('#identity');
  await panel.waitForSelector('#game[data-identity="alias"]');
  const fresh = await enterAs('c1', 'student', 1);
  await connected(fresh);
  assert.match(await text(fresh, 'me-name'), /^플레이어-[0-9a-f]{4}$/);
  await panel.click('#identity');
  await panel.waitForSelector('#game[data-identity="display_name"]');
});
