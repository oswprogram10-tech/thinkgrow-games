// Content sharing in the local test gateway (GAME-S3), without a browser: the path
// /__thinkgrow_library, the six operations of ThinkgrowGame.library, the rules the stand-in store keeps
// (copied from the app's GAME-S1/S2: two confirmations, withdraw, hide, paging, import counting, reports,
// limits), who can reach it (a teacher session of a game with permissions.content_sharing, nobody else),
// and that nothing of it reaches the game server. The browser side is in edu-runner.browser.test.js.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { LIBRARY_PATH, MAX_LIBRARY_BODY, approvedKinds, libraryClientScript } from '../../tools/dev-gateway/library.js';
import { LibraryError, LibraryStore } from '../../tools/dev-gateway/library-store.js';
import { shimScript } from '../../tools/dev-gateway/shim.js';
import { teacherNameOf } from '../../tools/dev-gateway/server.js';
import { ROOT, asGame, control, enter, http, startTestGateway, waitUntil, wsConnect } from './helpers.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
let gw;
let tempGames;

// A game server that remembers every path it was asked for (/__seen lists them). It is the proof that
// a library request is answered by the gateway and goes no further.
const RECORDING_SERVER = `
const http = require('node:http');
const seen = [];
const PAGE = '<!doctype html><html><head><title>t</title></head><body>page</body></html>';
http.createServer((req, res) => {
  if (req.url === '/api/health') { res.writeHead(200); res.end('ok'); return; }
  if (req.url === '/__seen') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(seen)); return; }
  seen.push(req.method + ' ' + req.url);
  if (req.url === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(PAGE); return; }
  res.writeHead(404, { 'Content-Type': 'application/json' }); res.end('{"error":"not_found"}');
}).listen(Number(process.env.PORT), '0.0.0.0');
`;

before(async () => {
  tempGames = mkdtempSync(join(tmpdir(), 'tg-gw-lib-games-'));
  const mk = (name, id, sharing) => {
    cpSync(join(ROOT, 'server-games', '_example'), join(tempGames, name), { recursive: true, filter: (s) => !/[\\/]kit$/.test(s) });
    const file = join(tempGames, name, 'game.json');
    const g = JSON.parse(readFileSync(file, 'utf8'));
    g.id = id;
    g.storage = { persists_data: false };
    g.permissions = { identity: 'display_name', ...(sharing ? { content_sharing: sharing } : {}) };
    writeFileSync(file, JSON.stringify(g, null, 2));
    writeFileSync(join(tempGames, name, 'server.js'), RECORDING_SERVER);
  };
  mk('_plain', 'tg-lib-plain', null);
  mk('_a', 'tg-lib-a', ['question_set', 'lesson']);
  mk('_b', 'tg-lib-b', ['question_set']);
  gw = await startTestGateway({ serverGamesDir: tempGames });
});
after(async () => {
  await gw.close();
  rmSync(tempGames, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

const teacherOf = (game, klass = 'c1') => enter(gw, { game, klass, role: 'teacher' });
const studentOf = (game, klass = 'c1', student = 1) => enter(gw, { game, klass, role: 'student', student });
const lib = (s, op, args = {}, options = {}) => asGame(s, LIBRARY_PATH, { method: 'POST', headers: JSON_HEADERS, body: { op, args }, ...options });
const ok = async (s, op, args) => { const r = await lib(s, op, args); assert.equal(r.status, 200, `${op}: ${r.text}`); return r.json(); };
const refused = async (s, op, args, status, code) => {
  const r = await lib(s, op, args);
  assert.equal(r.status, status, `${op}: ${r.text}`);
  assert.equal(r.json().code, code, r.text);
  assert.equal(typeof r.json().error, 'string');
  return r.json();
};
const seen = async (s) => (await asGame(s, '/__seen')).json();
const consent = { rights_confirmed: true, privacy_reviewed: true };
const body = (n = 1) => ({ format: 'test/v1', questions: Array.from({ length: n }, (_, i) => ({ statement: `문항 ${i + 1}`, correctAnswer: 'O' })) });
const item = (title, extra = {}) => ({ kind: 'question_set', title, description: '설명', subject: '과학', grade_band: '초등 3~4학년', tags: ['a', 'b'], data: body(2), ...consent, ...extra });
const FIELDS = ['id', 'game_id', 'kind', 'title', 'description', 'subject', 'grade_band', 'tags', 'author_name', 'game_version', 'bytes', 'content_sha256', 'import_count', 'published_at', 'is_owner'];

test('the fake teachers are different people in different classes (and c1 keeps the old name)', async () => {
  assert.equal(teacherNameOf('c1'), '김은지 선생님');
  assert.notEqual(teacherNameOf('c2'), teacherNameOf('c1'));
  assert.notEqual(teacherNameOf('c3'), teacherNameOf('c2'));
  assert.equal(teacherNameOf('room-x'), teacherNameOf('room-x'), 'stable for any class name');
  const a = await teacherOf('_a', 'c1');
  const b = await teacherOf('_a', 'c2');
  const pageA = (await asGame(a, '/')).text;
  const pageB = (await asGame(b, '/')).text;
  assert.match(pageA, /"actor_id":"teacher-c1"/);
  assert.match(pageB, /"actor_id":"teacher-c2"/);
  assert.match(pageA, new RegExp(teacherNameOf('c1')));
  assert.match(pageB, new RegExp(teacherNameOf('c2')));
});

test('who can reach it: a teacher session of a game with content_sharing; students and other games get the plain 404', async () => {
  const student = await studentOf('_a');
  const plainTeacher = await teacherOf('_plain');
  const plainStudent = await studentOf('_plain');
  for (const s of [student, plainTeacher, plainStudent]) {
    const r = await lib(s, 'list', {});
    assert.equal(r.status, 404, 'not a feature of this session: a plain 404, with no hint that the path means something');
    assert.equal(r.json().code, undefined);
  }
  // never sent to the game server, not even the refused ones
  assert.deepEqual((await seen(student)).filter((x) => x.includes('library')), []);
  assert.deepEqual((await seen(plainTeacher)).filter((x) => x.includes('library')), []);
});

test('the injected script: library for the teacher of a sharing game, byte-identical script for everyone else', async () => {
  const teacher = await teacherOf('_a');
  const page = (await asGame(teacher, '/')).text;
  assert.match(page, /game\.library = Object\.freeze\(/);
  assert.ok(page.includes(`"endpoint":"${teacher.prefix}${LIBRARY_PATH}"`), 'endpoint is the session path + /__thinkgrow_library');
  assert.ok(page.includes('"kinds":["question_set","lesson"]'));
  const shim = (await asGame(teacher, '/__thinkgrow_gateway.js')).text;
  assert.ok(shim.includes('game.library = Object.freeze('), 'the separate script carries it too');
  for (const s of [await studentOf('_a'), await teacherOf('_plain'), await studentOf('_plain')]) {
    assert.ok(!(await asGame(s, '/')).text.includes('library'), 'no library without the right');
    assert.ok(!(await asGame(s, '/__thinkgrow_gateway.js')).text.includes('library'));
  }
  const context = { actor_id: 'x', role: 'teacher' };
  assert.equal(shimScript('/p', context, []), shimScript('/p', context), 'no kinds: the script is what it was');
  assert.equal(shimScript('/p', context, [], []), shimScript('/p', context));
  assert.equal(shimScript('/p', context, [], ['question_set']), shimScript('/p', context) + libraryClientScript('/p', ['question_set']));
});

test('request checks: unknown op 400, GET 405, wrong Origin 403, 1.5MB limit 413, websocket 404, no body', async () => {
  const t = await teacherOf('_a');
  assert.equal((await lib(t, 'drop', {})).status, 400);
  assert.equal((await lib(t, 'list', [])).status, 400);
  assert.equal((await asGame(t, LIBRARY_PATH, { method: 'POST', headers: JSON_HEADERS, body: 'not json' })).status, 400);
  assert.equal((await asGame(t, LIBRARY_PATH, { method: 'GET' })).status, 405);
  assert.equal((await lib(t, 'list', {}, { headers: { ...JSON_HEADERS, Origin: 'http://evil.example' } })).status, 403);
  // Over the limit the gateway answers 413 at once and stops reading; a client still sending may see the
  // answer or a reset connection. Either way it was refused and nothing was kept.
  const bigText = JSON.stringify({ op: 'publish', args: { pad: 'x'.repeat(MAX_LIBRARY_BODY + 1024) } });
  const big = await asGame(t, LIBRARY_PATH, { method: 'POST', headers: JSON_HEADERS, body: bigText }).catch((error) => ({ error }));
  if (big.error) assert.match(String(big.error.code), /ECONNRESET|EPIPE/, String(big.error));
  else { assert.equal(big.status, 413); assert.equal(big.json().code, 'REQUEST_TOO_LARGE'); }
  assert.equal(gw.library.summaries('tg-lib-a').length, 0, 'nothing was published by it');
  const upgrade = await wsConnect(`${t.base.replace('http', 'ws')}${LIBRARY_PATH}`);
  assert.ok(upgrade.refused, 'websocket upgrade is refused');
  assert.equal(upgrade.refused, 404);
  const preflight = await http(`${t.base}${LIBRARY_PATH}`, { method: 'OPTIONS', headers: { Origin: 'null', 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
  assert.equal(preflight.status, 204);
  assert.deepEqual((await seen(t)).filter((x) => x.includes('library')), [], 'none of these reached the game server');
  // the other internal paths stay shut, the gateway script stays open
  assert.equal((await asGame(t, '/__thinkgrow/state?class_id=c1')).status, 404);
  assert.equal((await asGame(t, '/__thinkgrow/library', { method: 'POST', headers: JSON_HEADERS, body: { op: 'list' } })).status, 404);
  assert.equal((await asGame(t, '/__thinkgrow_gateway.js')).status, 200);
});

test('publish: both confirmations, a JSON object body of at most 1MB, the app\'s field checks', async () => {
  const t = await teacherOf('_b');
  await refused(t, 'publish', item('x', { rights_confirmed: false }), 400, 'SHARE_REVIEW_REQUIRED');
  await refused(t, 'publish', item('x', { privacy_reviewed: undefined }), 400, 'SHARE_REVIEW_REQUIRED');
  await refused(t, 'publish', item('x', { rights_confirmed: 'true' }), 400, 'SHARE_REVIEW_REQUIRED');
  await refused(t, 'publish', item('x', { data: [] }), 400, 'GAME_CONTENT_INVALID');
  await refused(t, 'publish', item('x', { data: 'text' }), 400, 'GAME_CONTENT_INVALID');
  await refused(t, 'publish', item('x', { data: undefined }), 400, 'GAME_CONTENT_INVALID');
  await refused(t, 'publish', item('x', { data: { text: 'y'.repeat(1024 * 1024) } }), 413, 'GAME_CONTENT_TOO_LARGE');
  assert.equal((await lib(t, 'publish', item('큰 것', { data: { text: 'y'.repeat(1024 * 1024 - 40) } }))).status, 200, 'just under 1MB is fine');
  await refused(t, 'publish', item(''), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('가'.repeat(81)), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { description: 'd'.repeat(501) }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { subject: '수학과 정보' }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { grade_band: '중학교 1학년' }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { grade_band: '전학년' }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { tags: Array.from({ length: 11 }, (_, i) => `t${i}`) }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { tags: ['가'.repeat(21)] }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { tags: [''] }), 400, 'INVALID_REQUEST');
  await refused(t, 'publish', item('t', { kind: 'lesson' }), 403, 'GAME_CONTENT_SHARING_NOT_ALLOWED');
  await refused(t, 'publish', item('t', { kind: 'Bad Kind' }), 403, 'GAME_CONTENT_SHARING_NOT_ALLOWED');
  assert.equal((await lib(t, 'publish', item('t', { subject: '', grade_band: '', tags: undefined }))).status, 200, 'subject, grade band and tags are optional');
});

test('six operations, end to end: publish, list, get (import counted once a day, never for the owner), mine, report, withdraw', async () => {
  const a = await teacherOf('_a', 'c1');
  const b = await teacherOf('_a', 'c2');
  const published = await ok(a, 'publish', item('에듀 맵 하나', { tags: ['지구', '지구', ' 달 '] }));
  assert.equal(published.status, 'published');
  assert.equal(published.already_published, false);
  assert.match(published.id, /^[0-9a-f]{64}$/);
  const again = await ok(a, 'publish', item('에듀 맵 하나', { tags: ['지구'] }));
  assert.equal(again.id, published.id, 'the same teacher and the same content give the same share');
  assert.equal(again.already_published, true);

  // B finds it. Public fields only: no owner id, no storage value.
  const listed = (await ok(b, 'list', { q: '맵' })).items.find((row) => row.id === published.id);
  assert.ok(listed, 'listed for the other teacher');
  assert.deepEqual(Object.keys(listed).sort(), [...FIELDS].sort());
  assert.equal(listed.is_owner, false);
  assert.equal(listed.author_name, teacherNameOf('c1'));
  assert.equal(listed.game_id, 'tg-lib-a');
  assert.deepEqual(listed.tags, ['지구', '달']);
  assert.equal(listed.import_count, 0);
  assert.ok(!('data' in listed), 'the list carries no body');
  assert.equal((await ok(a, 'list', {})).items.find((row) => row.id === published.id).is_owner, true);
  assert.deepEqual((await ok(b, 'list', { q: '없는 단어' })).items, []);
  assert.equal((await ok(b, 'list', { subject: '과학' })).items.some((row) => row.id === published.id), true);
  assert.equal((await ok(b, 'list', { subject: '수학' })).items.some((row) => row.id === published.id), false);
  assert.equal((await ok(b, 'list', { grade_band: '초등 5~6학년' })).items.some((row) => row.id === published.id), false);
  assert.equal((await ok(b, 'list', { kind: 'question_set' })).items.some((row) => row.id === published.id), true);
  assert.equal((await ok(b, 'list', { kind: 'lesson' })).items.some((row) => row.id === published.id), false);
  await refused(b, 'list', { kind: 'other_kind' }, 403, 'GAME_CONTENT_SHARING_NOT_ALLOWED');
  await refused(b, 'list', { cursor: '***' }, 400, 'INVALID_REQUEST');

  // get: a view does not count, an import counts once a day for B, never for the owner.
  const view = await ok(b, 'get', { id: published.id });
  assert.deepEqual(view.data, body(2));
  assert.equal(view.import_count, 0);
  assert.equal(view.status, 'published');
  assert.ok(!('owner_id' in view) && !('object' in view) && !('generation' in view) && !('body' in view));
  const imported = await ok(b, 'get', { id: published.id, purpose: 'import' });
  assert.equal(imported.import_count, 1);
  assert.equal((await ok(b, 'get', { id: published.id, purpose: 'import' })).import_count, 1, 'the second import the same day is not counted again');
  assert.equal((await ok(a, 'get', { id: published.id, purpose: 'import' })).import_count, 1, 'the owner is never counted');
  await refused(b, 'get', { id: published.id, purpose: 'sell' }, 400, 'INVALID_REQUEST');
  await refused(b, 'get', { id: 'not-an-id' }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  await refused(b, 'get', { id: 'a'.repeat(64) }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  assert.equal((await ok(b, 'list', {})).items.find((row) => row.id === published.id).import_count, 1);

  // mine: the owner's own, with the status
  const mine = (await ok(a, 'mine')).items.find((row) => row.id === published.id);
  assert.equal(mine.status, 'published');
  assert.equal(mine.hidden, false);
  assert.equal(mine.withdrawn_at, null);
  assert.equal(mine.import_count, 1);
  assert.deepEqual((await ok(b, 'mine')).items.filter((row) => row.id === published.id), [], 'not in the other teacher\'s own list');

  // report: not your own, a reason is needed, once per teacher
  await refused(a, 'report', { id: published.id, reason: '이유' }, 400, 'CANNOT_REPORT_OWN_GAME_CONTENT');
  await refused(b, 'report', { id: published.id, reason: '  ' }, 400, 'INVALID_REPORT_REASON');
  await refused(b, 'report', { id: published.id, reason: 'x'.repeat(501) }, 400, 'INVALID_REPORT_REASON');
  await refused(b, 'report', { id: published.id }, 400, 'INVALID_REPORT_REASON');
  const report = await ok(b, 'report', { id: published.id, reason: '개인정보가 있습니다' });
  assert.equal(report.status, 'open');
  assert.equal(report.already_reported, false);
  assert.equal((await ok(b, 'report', { id: published.id, reason: '또' })).already_reported, true);
  assert.equal(gw.library.reportsFor(published.id).length, 1);

  // withdraw: only the owner, then it is gone for everyone else but still readable by the owner
  await refused(b, 'withdraw', { id: published.id }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  assert.deepEqual(await ok(a, 'withdraw', { id: published.id }), { id: published.id, status: 'withdrawn' });
  assert.deepEqual(await ok(a, 'withdraw', { id: published.id }), { id: published.id, status: 'withdrawn' }, 'withdrawing twice is harmless');
  assert.equal((await ok(b, 'list', {})).items.some((row) => row.id === published.id), false, 'gone from the list');
  await refused(b, 'get', { id: published.id }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  await refused(b, 'report', { id: published.id, reason: 'x' }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  assert.equal((await ok(a, 'get', { id: published.id })).status, 'withdrawn', 'the owner still reads it');
  const gone = (await ok(a, 'mine')).items.find((row) => row.id === published.id);
  assert.equal(gone.status, 'withdrawn');
  assert.ok(gone.withdrawn_at);
  // publishing the same content again revives it
  const revived = await ok(a, 'publish', item('에듀 맵 하나', { tags: ['지구'] }));
  assert.equal(revived.id, published.id);
  assert.equal(revived.revived, true);
  assert.equal((await ok(b, 'list', {})).items.some((row) => row.id === published.id), true);
  assert.deepEqual((await seen(a)).filter((x) => x.includes('library')), [], 'the game server saw none of this');
});

test('hide (the operator\'s button): gone from list and detail for everyone, "hidden" in the owner\'s list, no revive', async () => {
  const a = await teacherOf('_b', 'c1');
  const b = await teacherOf('_b', 'c2');
  const made = await ok(a, 'publish', item('숨길 것', { data: body(3) }));
  assert.equal((await ok(b, 'list', {})).items.some((row) => row.id === made.id), true);
  // needs the app origin, like every control
  assert.equal((await http(`${gw.appOrigin}/control/library-hide`, { method: 'POST', headers: { ...JSON_HEADERS, Origin: 'http://evil.example' }, body: { id: made.id } })).status, 403);
  assert.equal((await control(gw, 'library-hide', { id: 'nope' })).status, 404);
  assert.equal((await control(gw, 'library-hide', { id: made.id })).status, 200);
  assert.equal((await ok(b, 'list', {})).items.some((row) => row.id === made.id), false);
  await refused(b, 'get', { id: made.id }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  await refused(a, 'get', { id: made.id }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  const mine = (await ok(a, 'mine')).items.find((row) => row.id === made.id);
  assert.equal(mine.status, 'hidden');
  assert.equal(mine.hidden, true);
  await refused(a, 'publish', item('숨길 것', { data: body(3) }), 409, 'GAME_CONTENT_SHARE_HIDDEN');
  assert.deepEqual(await ok(a, 'withdraw', { id: made.id }), { id: made.id, status: 'hidden' }, 'an owner cannot turn a hidden share into a withdrawn one');
  // the launcher shows it as hidden
  const launcher = (await http(`${gw.appOrigin}/?game=_b&class=c1&students=1`)).text;
  assert.match(launcher, new RegExp(`data-share-id="${made.id}" data-status="hidden"`));
});

test('sharing is per game: a share of one game is invisible to, and unreadable from, another game', async () => {
  const a = await teacherOf('_a', 'c1');
  const b = await teacherOf('_b', 'c1');
  const inA = await ok(a, 'publish', item('A 게임 자료', { data: body(4) }));
  assert.equal((await ok(b, 'list', {})).items.some((row) => row.id === inA.id), false);
  await refused(b, 'get', { id: inA.id }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  await refused(b, 'withdraw', { id: inA.id }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  await refused(b, 'report', { id: inA.id, reason: 'x' }, 404, 'GAME_CONTENT_SHARE_NOT_FOUND');
  assert.equal((await ok(b, 'mine')).items.some((row) => row.id === inA.id), false);
  // a game_id or kind put in the arguments changes nothing: the session's game decides
  const forged = await ok(b, 'list', { game_id: 'tg-lib-a' });
  assert.equal(forged.items.some((row) => row.id === inA.id), false);
  const other = await ok(b, 'publish', { ...item('B 게임 자료', { data: body(4) }), game_id: 'tg-lib-a' });
  const listedInA = (await ok(a, 'list', {})).items.map((row) => row.id);
  assert.equal(listedInA.includes(other.id), false, 'a publish in B stays in B');
  // a kind this game does not have never shows, even for a share of the same game
  const lesson = await ok(a, 'publish', item('수업 자료', { kind: 'lesson', data: body(5) }));
  assert.equal((await ok(a, 'list', { kind: 'lesson' })).items.some((row) => row.id === lesson.id), true);
  assert.equal((await ok(a, 'list', {})).items.some((row) => row.id === lesson.id), true, 'a game with two kinds lists both');
});

test('a student session has no way to the shares, whatever it sends', async () => {
  const t = await teacherOf('_a', 'c1');
  const made = await ok(t, 'publish', item('학생에게 안 보임', { data: body(6) }));
  const student = await studentOf('_a', 'c1', 1);
  for (const op of ['list', 'mine']) assert.equal((await lib(student, op, {})).status, 404);
  for (const op of ['get', 'withdraw']) assert.equal((await lib(student, op, { id: made.id })).status, 404);
  assert.equal((await lib(student, 'report', { id: made.id, reason: 'x' })).status, 404);
  assert.equal((await lib(student, 'publish', item('학생의 것'))).status, 404);
  assert.equal(gw.library.summaries('tg-lib-a').some((row) => row.title === '학생의 것'), false);
});

test('paging: 30 a page, newest first, a cursor to the rest, no repeats', async () => {
  const a = await teacherOf('_b', 'c3');
  const b = await teacherOf('_b', 'c4');
  const ids = [];
  for (let i = 0; i < 31; i += 1) ids.push((await ok(a, 'publish', item(`페이지 ${i}`, { description: 'paging', data: body(1 + i) }))).id);
  const first = await ok(b, 'list', { q: 'paging' });
  assert.equal(first.items.length, 30);
  assert.ok(first.next_cursor);
  assert.deepEqual(first.items.map((row) => row.id), ids.slice(1).reverse(), 'newest first');
  const second = await ok(b, 'list', { q: 'paging', cursor: first.next_cursor });
  assert.deepEqual(second.items.map((row) => row.id), [ids[0]]);
  assert.equal(second.next_cursor, null);
});

test('the clear button empties the store', async () => {
  const a = await teacherOf('_b', 'c1');
  await ok(a, 'publish', item('지워질 것', { data: body(7) }));
  assert.ok(gw.library.summaries().length > 0);
  assert.equal((await http(`${gw.appOrigin}/control/library-clear`, { method: 'POST', headers: { ...JSON_HEADERS, Origin: 'http://evil.example' }, body: {} })).status, 403);
  assert.equal((await control(gw, 'library-clear', {})).status, 200);
  assert.equal(gw.library.summaries().length, 0);
  assert.deepEqual((await ok(a, 'list', {})).items, []);
  const launcher = (await http(`${gw.appOrigin}/?game=_b&class=c1&students=1`)).text;
  assert.match(launcher, /id="library-empty"/);
  assert.match(launcher, /id="library-clear"/);
  const plain = (await http(`${gw.appOrigin}/?game=_plain&class=c1&students=1`)).text;
  assert.ok(!plain.includes('id="library"'), 'a game without the right has no sharing section in the launcher');
});

// ------------------------------------------------------------------ the store alone (clock: limits)
const teacher = (id) => ({ id, name: `${id} 선생님` });
const game = { id: 'g-test', version: '1.0.0', kinds: ['question_set'] };

test('store: the daily publish limit (50), the 200-published limit and the daily detail limit (500)', () => {
  let now = Date.parse('2026-11-20T09:00:00Z');
  const store = new LibraryStore({ clock: () => now });
  const t = teacher('t1');
  const publish = (n) => store.call(t, game, 'publish', item(`제목 ${n}`, { data: { n } }), 's1');
  const calls = () => { store.hits.clear(); };
  for (let n = 0; n < 50; n += 1) { publish(n); calls(); }
  assert.throws(() => publish(50), (e) => e instanceof LibraryError && e.status === 429 && e.code === 'GAME_CONTENT_DAILY_PUBLISH_LIMIT');
  now += 24 * 3600 * 1000;
  for (let n = 50; n < 200; n += 1) { if (n % 50 === 0) now += 24 * 3600 * 1000; publish(n); calls(); }
  now += 24 * 3600 * 1000;
  assert.throws(() => publish(200), (e) => e.status === 429 && e.code === 'GAME_CONTENT_SHARE_LIMIT');
  // an identical publish of a published share is answered before any limit
  assert.equal(publish(0).already_published, true);
  // detail limit
  const other = teacher('t2');
  const id = store.summaries('g-test')[0].id;
  for (let n = 0; n < 500; n += 1) { store.call(other, game, 'get', { id }, 's2'); calls(); }
  assert.throws(() => store.call(other, game, 'get', { id }, 's2'), (e) => e.status === 429 && e.code === 'GAME_CONTENT_DAILY_READ_LIMIT');
});

test('store: 60 requests a minute per session (429 GAME_CONTENT_RATE_LIMITED), counted per session', () => {
  let now = 1_000_000;
  const store = new LibraryStore({ clock: () => now });
  for (let i = 0; i < 60; i += 1) store.call(teacher('t1'), game, 'list', {}, 'sA');
  assert.throws(() => store.call(teacher('t1'), game, 'list', {}, 'sA'), (e) => e.status === 429 && e.code === 'GAME_CONTENT_RATE_LIMITED');
  store.call(teacher('t1'), game, 'list', {}, 'sB'); // another session is not blocked
  now += 60_000;
  store.call(teacher('t1'), game, 'list', {}, 'sA'); // a minute later it is fine again
});

test('store: the author name shown is the session\'s name, cleaned and cut to 40 characters', () => {
  const store = new LibraryStore();
  const t = { id: 't9', name: `  ${'가'.repeat(60)}\u0007  ` };
  const id = store.call(t, game, 'publish', item('이름'), 's').id;
  const row = store.call(teacher('t8'), game, 'get', { id }, 's2');
  assert.equal(Array.from(row.author_name).length, 40);
  assert.ok(!/[\u0000-\u001f]/.test(row.author_name));
  const nameless = store.call({ id: 't7', name: undefined }, game, 'publish', item('이름 없음', { data: { x: 1 } }), 's').id;
  assert.equal(store.call(teacher('t8'), game, 'get', { id: nameless }, 's2').author_name, '선생님');
});

test('store: the body of a share does not change when the original object changes, and a get returns a copy', () => {
  const store = new LibraryStore();
  const data = { a: [1, 2], b: { c: 'd' } };
  const id = store.call(teacher('t1'), game, 'publish', item('복사', { data }), 's').id;
  data.a.push(3);
  const first = store.call(teacher('t2'), game, 'get', { id }, 's2');
  assert.deepEqual(first.data, { a: [1, 2], b: { c: 'd' } });
  first.data.b.c = 'changed';
  assert.deepEqual(store.call(teacher('t2'), game, 'get', { id }, 's2').data, { a: [1, 2], b: { c: 'd' } });
  // key order does not matter: the same content is the same share
  const same = store.call(teacher('t1'), game, 'publish', item('복사', { data: { b: { c: 'd' }, a: [1, 2] } }), 's');
  assert.equal(same.id, id);
});

test('approvedKinds: the kind list is checked again (same code as the app)', () => {
  assert.deepEqual(approvedKinds(['question_set', 'question_set', 'Bad', 5, 'a', 'lesson']), ['question_set', 'lesson']);
  assert.deepEqual(approvedKinds(['aa', 'bb', 'cc', 'dd', 'ee']), ['aa', 'bb', 'cc', 'dd']);
  assert.deepEqual(approvedKinds('question_set'), []);
  assert.deepEqual(approvedKinds(undefined), []);
});

// The client, the request check and the answer helpers are copied from the app: when the app repository
// is next to this one, the copies must be the same code.
const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply-GSPLIT'), resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP_FILE = candidates.map((p) => join(p, 'cloud', 'server_game_library.js')).find((p) => existsSync(p));

test('gateway library: the copied code matches the app file', { skip: APP_FILE ? false : 'app cloud/server_game_library.js not found (set THINKGROW_APP_REPO)' }, () => {
  const clean = (text) => text.replace(/\r/g, '').replace(/[ \t]+$/gm, '');
  const app = clean(readFileSync(APP_FILE, 'utf8'));
  const ours = clean(readFileSync(join(ROOT, 'tools', 'dev-gateway', 'library.js'), 'utf8'));
  const pick = (source, startMarker, endMarker) => {
    const start = source.indexOf(startMarker);
    assert.ok(start >= 0, `${startMarker} not found`);
    const end = source.indexOf(endMarker, start);
    assert.ok(end > start, `${endMarker} not found after ${startMarker}`);
    return source.slice(start, end);
  };
  // from the first constant to the end of libraryClientScript
  const from = "const LIBRARY_PATH = '/__thinkgrow_library';";
  const to = "kinds}) + ');';\n}";
  assert.equal(pick(ours, from, to), pick(app, from, to), `tools/dev-gateway/library.js differs from ${APP_FILE}`);
});
