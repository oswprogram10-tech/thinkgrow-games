// Lesson sharing of tg-eduworld-3d in headless Chrome through the local test gateway with the real asset pack
// (GAME-S4): teacher A (class c1) makes a lesson with a few models and puts it in the sharing (the button stays
// locked until both confirmations are ticked); teacher B (class c2, another person) finds it, reads its summary
// and imports it; it is a draft in B's lesson list, the editor opens it with its models, B publishes it and
// B's students play it. A withdraws: it leaves B's list but B's lesson stays. B reports another share; the
// operator stand-in hides it: it leaves the list and A's own list says "hidden". A title, a destination name,
// a description and an observation guide and question with <script> and <img onerror> show as plain text on
// B's teacher screen and B's students' screens. The student screen has no sharing at all.
// Needs Playwright (NODE_PATH), Chrome (TEST_BROWSER_EXECUTABLE) and the pack build folder
// (TG_EDUWORLD_PACK_DIR, default: the app's GV12 work folder). TG_SKIP_BROWSER=1 skips it.
import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { teacherNameOf } from '../../tools/dev-gateway/server.js';
import { ROOT, control, startTestGateway, waitUntil } from './helpers.js';

const GAME = 'tg-eduworld-3d';
const PACK_ID = 'eduworld-library';
const PACK_DIR = process.env.TG_EDUWORLD_PACK_DIR || resolve(ROOT, '..', 'thinkgrow-school-apply-GV12', 'tests', 'tmp_game_v12', 'out');
const PACK_FILE = join(PACK_DIR, 'packs', PACK_ID, '1', 'pack.json');
// `npm run test:unit` filters the browser tests out by name; the file's before() must not start a browser then
const skip = process.env.TG_SKIP_BROWSER === '1' ? 'TG_SKIP_BROWSER=1'
  : ((a) => { const i = a.findIndex((x) => x.startsWith('--test-skip-pattern')); const p = i < 0 ? '' : a[i].includes('=') ? a[i].slice(a[i].indexOf('=') + 1) : a[i + 1] || ''; return /^\^?browser:$/.test(p); })(process.execArgv)
    ? 'browser tests filtered out (npm run test:unit)'
  : !existsSync(PACK_FILE) ? `asset pack build folder not found: ${PACK_FILE} (set TG_EDUWORLD_PACK_DIR to the app's scripts/eduworld_asset_pack.py output)` : false;
const require = createRequire(import.meta.url);
const GAME_DIR = join(ROOT, 'server-games', GAME);
const WAIT = 90000;

async function loadPlaywright() {
  try { return await import('playwright'); } catch { return require('playwright'); }
}

// Texts another teacher wrote, each trying to run something if it were put in as markup.
const TITLE = '<img src=x onerror="window.__xss=1">시험 수업';
const PLACE = '<img src=x onerror=__xss=4>'; // a destination name (32 characters at most), drawn on the 3D labels and in lists
const DESCRIPTION = '<script>window.__xss=2</script>설명';
const GUIDE = '<script>window.__xss=5</script>골짜기 입구를 관찰하세요.';
const QUESTION = '<img src=x onerror="window.__xss=3">어떤 지형이 생기나요?';
const TAG = '<b>굵게</b>';

let browser;
let gw;
let context;
const launchers = new Map();
const problems = []; // console errors, page errors, native dialogs

before(async () => {
  if (skip) return;
  const { chromium } = await loadPlaywright();
  const args = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'];
  browser = await chromium.launch(process.env.TEST_BROWSER_EXECUTABLE
    ? { executablePath: process.env.TEST_BROWSER_EXECUTABLE, headless: true, args }
    : { channel: 'chrome', headless: true, args });
  context = await browser.newContext({ viewport: { width: 1000, height: 720 } });
  context.setDefaultTimeout(WAIT); // this PC often runs other tests at the same time: wait for a condition, not for a short time
  // Test-only: draw 5 frames a second (as in eduworld.browser.test.js). Several 3D screens drawn on the CPU
  // (SwiftShader) at full rate leave the browser too busy; what is drawn does not change, only how often.
  await context.addInitScript(() => {
    window.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 200);
    window.cancelAnimationFrame = (id) => clearTimeout(id);
  });
  gw = await startTestGateway({ writeDelayMs: 300, intervalMs: 1000, assetPacks: { [PACK_ID]: PACK_DIR } });
});
after(async () => {
  await browser?.close();
  await gw?.close();
});

async function launcher(klass) {
  let page = launchers.get(klass);
  if (!page) { page = await context.newPage(); launchers.set(klass, page); }
  await page.goto(`${gw.appOrigin}/?game=${GAME}&class=${klass}&students=2`, { timeout: WAIT });
  return page;
}

const TEACHER_READY = () => document.getElementById('teacher-name')?.textContent.trim().length > 0;
const STUDENT_READY = () => window.EduWorldRoom?.state?.()?.actor?.role === 'student';

async function enterAs(klass, role, student = 1) {
  const panel = await launcher(klass);
  const popup = context.waitForEvent('page', { timeout: WAIT });
  await panel.click(role === 'teacher' ? `[data-class="${klass}"] button[data-role="teacher"]` : `[data-class="${klass}"] button[data-student="${student}"]`, { noWaitAfter: true });
  const page = await popup;
  const errors = [];
  page.on('pageerror', (e) => { errors.push(e.stack || e.message); problems.push(`pageerror: ${e.message}`); });
  page.on('console', (m) => { if (m.type() === 'error') problems.push(m.text()); });
  page.on('dialog', (d) => { problems.push(`dialog: ${d.message()}`); d.dismiss().catch(() => {}); });
  const who = { page, frame: null, errors, role, klass };
  await refreshFrame(who, role === 'teacher' ? TEACHER_READY : STUDENT_READY);
  return who;
}

/** The game frame once its screen is up (the first load of a class may be answered 503 while its state comes back). */
async function refreshFrame(who, ready, timeout = 120000) {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      const frame = await (await who.page.waitForSelector('iframe')).contentFrame();
      await frame.waitForFunction(ready, null, { timeout: 5000, polling: 100 });
      who.frame = frame;
      return frame;
    } catch (err) {
      if (Date.now() > end) throw err;
    }
  }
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
const panel = (who, name) => who.frame.click(`[data-panel="${name}"]`);
/** The sharing list with no search word, grade band or subject. */
async function allShares(who) {
  await panel(who, 'share-panel');
  const hub = who.frame.locator('#share-panel');
  await hub.getByLabel('검색어').fill('');
  await hub.getByLabel('학년군').selectOption('');
  await hub.getByLabel('교과').selectOption('');
}
const xss = (who) => who.frame.evaluate(() => window.__xss);
/** Elements that could only have come from the lesson's texts if they had been put in as markup. */
const madeFromText = (who, scope = 'body') => who.frame.evaluate((s) => document.querySelector(s)?.querySelectorAll('img, script:not([src]), b').length ?? -1, scope);

/** A reviewed default lesson with 5 catalog models (one per kind, small ones) and one built-in building, with the texts above. */
function sharedLesson() {
  const Lessons = require(join(GAME_DIR, 'public', 'src', 'lessons.js'));
  const Assets = require(join(GAME_DIR, 'public', 'src', 'assets.js'));
  const lesson = Lessons.defaultLesson('english');
  lesson.title = TITLE;
  lesson.landmarks[0].name = PLACE;
  lesson.processLessons[0].steps[0].guide = GUIDE;
  lesson.processLessons[0].steps[0].question = QUESTION;
  lesson.curriculum = { ...lesson.curriculum, reviewed: true, standardCode: '[6영01-01]' };
  const kinds = new Set(), picked = [];
  for (const spec of Assets.list()) {
    if (!spec.glb || !spec.id.startsWith('model:') || spec.collision.width > 1.4 || spec.collision.depth > 1.4 || kinds.has(spec.libraryGroup)) continue;
    kinds.add(spec.libraryGroup);
    picked.push(spec);
    if (picked.length === 5) break;
  }
  picked.push(Assets.get('glb:bakery'));
  const spots = [];
  for (let x = -24; x <= 24; x += 1.5) for (let z = -24; z <= 24; z += 1.5) spots.push([x, z]);
  spots.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
  for (const [x, z] of spots) {
    if (lesson.assets.length === picked.length) break;
    const next = { ...lesson, assets: [...lesson.assets, { id: `m${lesson.assets.length}`, assetId: picked[lesson.assets.length].id, x, z, rotation: 0, scale: 1 }] };
    try { Lessons.validate(next); lesson.assets = next.assets; } catch { /* not a free spot */ }
  }
  assert.equal(lesson.assets.length, 6, 'found free spots for the models');
  return lesson;
}

const roomReady = (who, timeout = 180000) => who.frame.waitForFunction(() => {
  const room = window.EduWorldRoom; const m = room?.metrics?.();
  return room?.live?.() && room.state()?.run?.status === 'running' && m && m.pendingGlbModels === 0 && m.loadedGlbModels >= 6;
}, null, { timeout, polling: 250 });

let a; let b; let s1; let s2; let shareId; let lessonA; let lessonB;
const teacherA = { id: 'teacher-c1', name: teacherNameOf('c1') };
const game = { id: GAME, version: '1.0.0', kinds: ['lesson'] };

test('browser: both teachers have the sharing tabs; nothing about sharing on a screen without the library', { skip, timeout: 300000 }, async () => {
  a = await enterAs('c1', 'teacher');
  b = await enterAs('c2', 'teacher');
  for (const who of [a, b]) {
    assert.equal(await who.frame.evaluate(() => window.ThinkgrowGame.library.kinds.join()), 'lesson');
    for (const name of ['share-panel', 'mine-panel']) assert.equal(await who.frame.locator(`[data-panel="${name}"]`).isVisible(), true, name);
    assert.equal(await who.frame.locator('#share-lesson').isVisible(), true);
  }
  assert.notEqual(teacherNameOf('c1'), teacherNameOf('c2'));
  assert.deepEqual(gw.library.summaries(), []);
});

test('browser: A saves a lesson with models and puts it in the sharing; the button is locked until both confirmations are ticked', { skip, timeout: 300000 }, async () => {
  const lesson = sharedLesson();
  await a.frame.setInputFiles('#import-lesson', { name: 'lesson.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(lesson)) });
  await a.frame.waitForFunction((title) => document.getElementById('lesson-title').value === title, TITLE);
  await a.frame.click('#save-lesson');
  await a.frame.waitForFunction(() => /저장 버전 1/.test(document.getElementById('lesson-version').textContent));
  lessonA = await a.frame.evaluate(() => window.EduWorldTeacher.record().id);
  await a.frame.click('#share-lesson');
  const dialog = a.frame.getByRole('dialog', { name: '나눔에 올리기' });
  await dialog.waitFor();
  assert.equal(await dialog.getByLabel('제목').inputValue(), TITLE);
  assert.equal(await dialog.getByLabel('학년군').inputValue(), '초등 5~6학년', 'grades 5-6 -> the app\'s band');
  assert.equal(await dialog.getByLabel('교과').inputValue(), '영어', 'english -> the app\'s subject');
  const subjects = await dialog.getByLabel('교과').evaluate((s) => [...s.options].map((o) => o.value));
  assert.deepEqual(subjects.slice(1), ['국어', '수학', '사회', '과학', '영어', '도덕', '실과', '체육', '음악', '미술', '바른 생활', '슬기로운 생활', '즐거운 생활']);
  await dialog.getByLabel('설명').fill(DESCRIPTION);
  await dialog.getByLabel('태그').fill(TAG);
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
  const text = flat(await dialog.innerText());
  assert.match(text, /올린것은고칠수없습니다\.고치려면철회하고다시올리세요\./);
  assert.match(text, /내가만들었거나나눌권리가있는수업입니다/);
  assert.match(text, /학생이름·사진등개인정보가들어있지않습니다/);
  assert.match(text, /놓인자료6개/);
  assert.doesNotMatch(await dialog.innerText(), /중등|고등|중학|고교/);
  await submit.click();
  await dialog.waitFor({ state: 'detached' });
  await waitUntil(() => gw.library.summaries(GAME).length === 1, { timeout: WAIT, message: 'the share arrived' });
  const [row] = gw.library.summaries(GAME);
  shareId = row.id;
  assert.equal(row.author_name, teacherNameOf('c1'));
  assert.deepEqual([row.title, row.kind], [TITLE, 'lesson']);
  const stored = gw.library.shares.get(shareId); // (the store's own record: summaries() leaves these out)
  assert.deepEqual([stored.subject, stored.grade_band, stored.description, stored.tags], ['영어', '초등 5~6학년', DESCRIPTION, [TAG]]);
  const body = JSON.parse(stored.body);
  assert.equal(body.format, 'tg-eduworld-lesson/v1');
  assert.equal(body.assets.length, 6);
  assert.ok(!stored.body.includes(lessonA) && !stored.body.includes('teacher-c1'), 'the shared body names neither the lesson nor the teacher');
  await panel(a, 'mine-panel');
  await waitText(a, '나눔 중');
  assert.ok((await frameText(a)).includes(flat(TITLE)));
  assert.equal(await xss(a), undefined);
});

test('browser: B finds it, reads its summary as plain text and imports it as a draft that opens with its models', { skip, timeout: 300000 }, async () => {
  await panel(b, 'share-panel');
  await waitText(b, TITLE);
  // the filters work: nothing for another word or another subject
  await b.frame.getByLabel('검색어').fill('전혀없는말');
  await waitText(b, '조건에 맞는 나눔 수업이 없습니다');
  await b.frame.getByLabel('검색어').fill('시험 수업');
  await waitText(b, TITLE);
  await b.frame.locator('#share-panel').getByLabel('교과').selectOption('수학');
  await waitText(b, '조건에 맞는 나눔 수업이 없습니다');
  await b.frame.locator('#share-panel').getByLabel('교과').selectOption('');
  await b.frame.locator('#share-panel').getByLabel('학년군').selectOption('초등 5~6학년');
  await waitText(b, TITLE);
  const card = b.frame.locator(`[data-share-id="${shareId}"]`);
  const cardText = flat(await card.innerText());
  for (const part of [`${teacherNameOf('c1')} 선생님`, '가져간 횟수 0', DESCRIPTION, `#${TAG}`, '영어', '초등 5~6학년']) assert.ok(cardText.includes(flat(part)), part);
  await card.getByRole('button', { name: '자세히 보기' }).click();
  await waitText(b, '놓인 자료 6개');
  for (const part of ['교과·주제: 영어 길 안내', '대상 학년: 5·6학년', '성취기준: [6영01-01]', '맵 크기: 20×20칸', PLACE, GUIDE, QUESTION]) await waitText(b, part);
  assert.equal(await madeFromText(b, '#share-panel'), 0, 'no element made from the texts');
  assert.equal(await xss(b), undefined, 'nothing ran in the summary');
  assert.equal(await b.frame.locator('#share-report').count(), 1, 'someone else\'s share can be reported');
  assert.equal(await b.frame.locator('#already-imported').isVisible(), false);
  // import
  await b.frame.click('#share-import');
  await b.frame.locator('#already-imported').waitFor({ state: 'visible' });
  assert.ok(flat(await b.frame.locator('#already-imported').innerText()).includes(flat('다시 가져오면 사본이 하나 더 생깁니다')));
  assert.equal(await b.frame.locator('#share-import').innerText(), '다시 가져오기');
  assert.equal(gw.library.summaries(GAME)[0].import_count, 1, 'the import was counted');
  const lessons = await b.frame.evaluate(() => window.EduWorldTeacher.lessons());
  assert.equal(lessons.length, 1);
  lessonB = lessons[0].id;
  assert.notEqual(lessonB, lessonA);
  assert.deepEqual(lessons[0].sharedFrom, { id: shareId, authorName: teacherNameOf('c1') });
  assert.deepEqual([lessons[0].revisions.length, lessons[0].draft.curriculum.reviewed], [0, false], 'a draft to review');
  assert.ok(await b.frame.evaluate((id) => [...document.querySelectorAll('#library option')].some((o) => o.value === id && o.textContent.endsWith('나눔에서 가져옴')), lessonB));
  // open it in the editor: its models are placed
  await b.frame.click('#share-open');
  await b.frame.locator('#lesson-panel').waitFor({ state: 'visible' });
  await b.frame.waitForFunction((title) => document.getElementById('lesson-title').value === title, TITLE);
  assert.equal(await b.frame.locator('#lesson-origin').innerText(), `${teacherNameOf('c1')} 선생님의 나눔에서 가져옴`);
  const opened = await b.frame.evaluate(() => window.EduWorldTeacher.record());
  assert.equal(opened.draft.assets.length, 6);
  assert.equal(await madeFromText(b), 0);
  assert.equal(await xss(b), undefined);
  // back in the list the card says it is imported
  await panel(b, 'share-panel');
  await b.frame.locator(`[data-share-id="${shareId}"]`).getByText('이미 가져옴').waitFor();
});

test('browser: B publishes the imported lesson; B\'s students play it and its texts stay text; students have no sharing', { skip, timeout: 420000 }, async () => {
  await panel(b, 'lesson-panel');
  await b.frame.check('#reviewed');
  await b.frame.click('#publish-lesson');
  await b.frame.waitForFunction(() => /판본 1개/.test(document.getElementById('lesson-version').textContent));
  const record = (await b.frame.evaluate(() => window.EduApi.request('lessons'))).find((l) => l.id === lessonB);
  assert.equal(record.revisions.length, 1);
  s1 = await enterAs('c2', 'student', 1);
  s2 = await enterAs('c2', 'student', 2);
  for (const who of [s1, s2]) {
    assert.equal(await who.frame.evaluate(() => window.ThinkgrowGame.library), undefined, 'no library for a student');
    assert.equal(await who.frame.locator('[data-panel="share-panel"], #share-panel, #share-lesson').count(), 0, 'no sharing on the student screen');
    const status = await who.frame.evaluate(async () => {
      try { return (await fetch(window.TgClient.url('__thinkgrow_library'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"op":"list","args":{}}' })).status; } catch { return 'blocked'; }
    });
    assert.notEqual(status, 200, 'a student session cannot reach the sharing');
    const exp = await who.frame.evaluate(async (id) => { try { await window.EduApi.request('lessons/' + id + '/export'); return 'ok'; } catch (e) { return e.code; } }, lessonB);
    assert.equal(exp, 'TEACHER_REQUIRED', 'nor the export');
  }
  await panel(b, 'run-panel');
  await b.frame.waitForFunction((id) => [...document.querySelectorAll('#run-lesson option')].some((o) => o.value === id), lessonB);
  await b.frame.selectOption('#run-lesson', lessonB);
  await b.frame.selectOption('#run-revision', record.revisions[0].id);
  await b.frame.click('#start-run');
  await b.frame.waitForFunction(() => /진행 중/.test(document.getElementById('live-summary').textContent));
  for (const who of [s1, s2]) await roomReady(who);
  // the observation step with the guide and question is shown to the students
  await b.frame.evaluate(async () => {
    const state = await window.EduApi.request('state?classId=' + encodeURIComponent(window.EduWorldTeacher.state()?.class?.id || 'c2'));
    await window.EduApi.request('control', { method: 'POST', data: { classId: state.class.id, runId: state.run.id, action: 'process_start', processId: 'river_development' } });
  });
  for (const who of [s1, s2]) {
    await waitText(who, TITLE);
    await waitText(who, GUIDE);
    await waitText(who, QUESTION);
    assert.equal(await madeFromText(who), 0, 'no element made from the texts on the student screen');
    assert.equal(await xss(who), undefined, 'nothing ran on the student screen');
  }
  assert.equal(await xss(b), undefined);
});

test('browser: A withdraws: it leaves B\'s list, B\'s lesson stays', { skip, timeout: 300000 }, async () => {
  await panel(a, 'share-panel');
  await panel(a, 'mine-panel'); // read again
  await waitText(a, '가져간 횟수 1');
  const row = a.frame.locator(`#share-mine [data-share-id="${shareId}"]`);
  await row.getByRole('button', { name: '철회', exact: true }).click();
  await a.frame.getByRole('alertdialog').waitFor();
  await a.frame.getByRole('alertdialog').getByRole('button', { name: '취소' }).click();
  assert.equal(gw.library.summaries(GAME)[0].status, 'published', 'cancelled: still shared');
  await row.getByRole('button', { name: '철회', exact: true }).click();
  await a.frame.getByRole('alertdialog').getByRole('button', { name: '철회' }).click();
  await waitText(a, '철회함');
  assert.equal(gw.library.summaries(GAME)[0].status, 'withdrawn');
  await allShares(b);
  await waitText(b, '조건에 맞는 나눔 수업이 없습니다');
  assert.equal(await b.frame.locator(`[data-share-id="${shareId}"]`).count(), 0, 'withdrawn: gone from the other teacher\'s list');
  const lessons = await b.frame.evaluate(async () => { await window.EduWorldTeacher.refresh(); return window.EduWorldTeacher.lessons(); });
  assert.deepEqual(lessons.map((l) => l.id), [lessonB], 'B\'s lesson is still there');
});

test('browser: B reports another share; the operator hides it: it leaves the list and A sees "hidden"', { skip, timeout: 300000 }, async () => {
  // a second share of A, put in by the store directly (the screen already made the first one)
  const data = await a.frame.evaluate((id) => window.EduApi.request('lessons/' + id + '/export'), lessonA);
  const made = gw.library.call(teacherA, game, 'publish', {
    kind: 'lesson', title: '신고 받을 수업', description: '신고 시험', subject: '사회', grade_band: '초등 3~4학년', tags: [], rights_confirmed: true, privacy_reviewed: true,
    data: { ...data, title: '신고 받을 수업' },
  }, 'seed');
  await panel(b, 'mine-panel');
  await allShares(b);
  await waitText(b, '신고 받을 수업');
  await b.frame.locator(`[data-share-id="${made.id}"]`).getByRole('button', { name: '자세히 보기' }).click();
  await waitText(b, '놓인 자료 6개');
  await b.frame.click('#share-report');
  const dialog = b.frame.getByRole('dialog', { name: '신고' });
  await dialog.waitFor();
  await dialog.getByRole('radio').nth(0).check();
  await dialog.getByRole('button', { name: '신고하기' }).click();
  await dialog.waitFor({ state: 'detached' });
  await waitUntil(() => gw.library.reportsFor(made.id).length === 1, { timeout: WAIT, message: 'the report arrived' });
  assert.match(gw.library.reportsFor(made.id)[0].reason, /개인정보/);
  assert.equal(gw.library.reportsFor(made.id)[0].reporter_id, 'teacher-c2');
  // the operator stand-in (a launcher button in the app's place)
  assert.equal((await control(gw, 'library-hide', { id: made.id })).status, 200);
  await allShares(b);
  await waitText(b, '조건에 맞는 나눔 수업이 없습니다');
  assert.ok(!(await frameText(b)).includes(flat('신고 받을 수업')), 'hidden: gone from the list');
  await panel(a, 'mine-panel');
  await a.frame.locator(`#share-mine [data-share-id="${made.id}"][data-status="hidden"]`).waitFor();
  await waitText(a, '운영자가 숨김');
  assert.equal(await a.frame.locator(`#share-mine [data-share-id="${made.id}"]`).getByRole('button', { name: '철회', exact: true }).count(), 0, 'a hidden share cannot be withdrawn');
});

test('browser: nothing ran anywhere, no page errors, no storage or modal errors in the sandbox', { skip }, async () => {
  for (const who of [a, b, s1, s2]) {
    assert.equal(await xss(who), undefined, `${who.role} ${who.klass}`);
    assert.deepEqual(who.errors, [], `${who.role} ${who.klass}: no page errors`);
  }
  const bad = problems.filter((m) => !m.includes('__thinkgrow_library')).filter((m) => /dialog:|localStorage|sessionStorage|storage|modal|alert|confirm|sandbox|SecurityError|Content Security|Refused to|Blocked/i.test(m));
  assert.deepEqual(bad, [], `console errors: ${problems.join(' | ')}`);
});
