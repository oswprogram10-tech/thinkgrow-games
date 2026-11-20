// The local test gateway, driven over plain HTTP (no browser): the launcher flow, what the run
// page and game responses carry, the context header, /__thinkgrow/ blocking, state keeping across
// a killed and revived game server, classes and runs. tests/server/gateway.browser.test.js covers
// what only a browser can show (sandbox, CSP, localStorage, reconnecting screens).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { isInternalPath, route, teacherNameOf } from '../../tools/dev-gateway/server.js';
import { NEVER_ALLOWED, gameCsp, iframeAllow, iframeSandbox, sandboxTokens } from '../../tools/dev-gateway/sandbox.js';
import { ROOT, asGame, control, enter, http, openStream, sleep, startTestGateway, waitUntil, wsConnect } from './helpers.js';

const JSON_HEADERS = { 'Content-Type': 'application/json' };
let gw;
let tempGames;

/** A game that only reports what it is given: its environment and its context header. */
const ENV_SERVER = () => `
const PAGE = ${JSON.stringify(PLAIN_PAGE)};
const http = require('node:http');
http.createServer((req, res) => {
  if (req.url === '/api/health') { res.writeHead(200); res.end('ok'); return; }
  if (req.url === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); res.end(PAGE); return; }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ env: Object.keys(process.env).sort(), values: { PORT: process.env.PORT, NODE_ENV: process.env.NODE_ENV, ISO: process.env.THINKGROW_RUNTIME_ISOLATION },
    context: req.headers['x-thinkgrow-context'] ? JSON.parse(Buffer.from(req.headers['x-thinkgrow-context'], 'base64url').toString()) : null,
    headers: Object.keys(req.headers).sort(), url: req.url }));
}).listen(Number(process.env.PORT), '0.0.0.0');
`;
const PLAIN_PAGE = '<!doctype html><html><head><title>t</title></head><body><a href="/x">x</a><script src="/app.js"></script><img src="//cdn.example/a.png"></body></html>';

before(async () => {
  tempGames = mkdtempSync(join(tmpdir(), 'tg-gw-games-'));
  const mk = (name, edit) => {
    cpSync(join(ROOT, 'server-games', '_example'), join(tempGames, name), { recursive: true, filter: (s) => !/[\\/]kit$/.test(s) });
    const gj = join(tempGames, name, 'game.json');
    const g = JSON.parse(readFileSync(gj, 'utf8'));
    edit(g);
    writeFileSync(gj, JSON.stringify(g, null, 2));
  };
  mk('_example', () => {});
  mk('_alias', (g) => { g.permissions = { identity: 'alias' }; });
  mk('_ui', (g) => { g.ui = { modals: true, pointer_lock: true, fullscreen: true, downloads: true }; });
  mk('_env', (g) => { g.storage = { persists_data: false }; });
  writeFileSync(join(tempGames, '_env', 'server.js'), ENV_SERVER());
  writeFileSync(join(tempGames, '_env', 'public', 'index.html'), PLAIN_PAGE);
  gw = await startTestGateway({ serverGamesDir: tempGames, writeDelayMs: 200, intervalMs: 400 });
});
after(async () => {
  await gw.close();
  rmSync(tempGames, { recursive: true, force: true });
});

// ------------------------------------------------------------------ pure helpers
test('sandbox: base tokens, ui tokens, and never the forbidden ones', () => {
  assert.equal(iframeSandbox({}), 'allow-scripts allow-forms');
  assert.equal(iframeSandbox(undefined), 'allow-scripts allow-forms');
  assert.equal(iframeSandbox({ modals: true }), 'allow-scripts allow-forms allow-modals');
  assert.equal(iframeSandbox({ modals: true, pointer_lock: true, downloads: true, fullscreen: true }), 'allow-scripts allow-forms allow-modals allow-pointer-lock allow-downloads');
  assert.equal(iframeAllow({ fullscreen: true }), 'fullscreen');
  assert.equal(iframeAllow({ fullscreen: false }), null);
  assert.equal(iframeAllow({}), null);
  const hostile = [
    { 'allow-same-origin': true, 'allow-popups': true, 'allow-top-navigation': true },
    { modals: 'allow-same-origin', pointer_lock: ['allow-popups'], downloads: 'yes', fullscreen: 1 },
    { modals: true, __proto__: { same_origin: true } }, null, 'allow-same-origin', 7, [],
  ];
  for (const ui of hostile) {
    for (const forbidden of NEVER_ALLOWED) {
      assert.ok(!sandboxTokens(ui).includes(forbidden), `${forbidden} for ${JSON.stringify(ui)}`);
      assert.ok(!gameCsp('http://x', ui).includes(forbidden));
    }
  }
  assert.equal(iframeSandbox({ modals: 'true' }), 'allow-scripts allow-forms', 'only real booleans count');
});

test('sandbox: the game CSP has the same sandbox tokens as the iframe', () => {
  const csp = gameCsp('http://127.0.0.1:4721', { modals: true });
  assert.ok(csp.startsWith('sandbox allow-scripts allow-forms allow-modals; default-src http://127.0.0.1:4721 data: blob:;'));
  assert.ok(csp.includes("script-src http://127.0.0.1:4721 'unsafe-inline' blob:"));
  assert.ok(csp.includes('connect-src http://127.0.0.1:4721 ws://127.0.0.1:4721'));
  assert.ok(csp.includes('frame-ancestors http://127.0.0.1:4721'));
  assert.ok(csp.includes("base-uri 'none'") && csp.includes('form-action http://127.0.0.1:4721'));
});

test('route: parses the session path and refuses odd ones', () => {
  const id = 'a'.repeat(32);
  const session = 'S'.repeat(40);
  const ok = route(`/api/games/server-sessions/play/${id}/${session}/x/y?z=1`);
  assert.deepEqual(ok, { id, session, prefix: `/api/games/server-sessions/play/${id}/${session}`, path: '/x/y?z=1' });
  assert.equal(route('/other'), null);
  assert.throws(() => route(`/api/games/server-sessions/play/${id}/${session}/a/../b`));
  assert.throws(() => route(`/api/games/server-sessions/play/${id}/${session}/a/%2e%2e/b`));
  assert.throws(() => route(`/api/games/server-sessions/play/${id}/${session}/a%5cb`));
  assert.throws(() => route(`/api/games/server-sessions/play/${id}/short/x`));
  assert.throws(() => route(`/api/games/server-sessions/play/${id}/${session}`), 'a path is required');
});

test('isInternalPath: /__thinkgrow/ in any spelling', () => {
  for (const p of ['/__thinkgrow/state', '/__thinkgrow', '//__thinkgrow/state', '/__THINKGROW/state', '/%5f%5fthinkgrow/state', '/%5F%5Fthinkgrow%2Fstate',
    '/%255f%255fthinkgrow/state', '/__thinkgrow/state?x=1', '/%zz']) {
    assert.equal(isInternalPath(p), true, p);
  }
  for (const p of ['/', '/api/state', '/__thinkgrow_gateway.js', '/a/__thinkgrow/state', '/__thinkgrowth/x']) assert.equal(isInternalPath(p), false, p);
});

// ------------------------------------------------------------------ launch flow and run page
test('launcher: lists a teacher and N students per class, and games without a game id', async () => {
  const page = await http(`${gw.appOrigin}/?game=_example&class=c1&students=3&class=c2&students=1`);
  assert.equal(page.status, 200);
  assert.match(page.headers['content-security-policy'], /form-action 'self' http:\/\/127\.0\.0\.1:\d+/);
  assert.equal([...page.text.matchAll(/data-role="teacher"/g)].length, 2);
  assert.equal([...page.text.matchAll(/data-role="student"/g)].length, 4);
  assert.match(page.text, /data-class="c1" data-run-id="run-1-/);
  assert.match(page.text, /data-class="c2"/);
  const index = await http(`${gw.appOrigin}/`);
  assert.match(index.text, /_example/);
  assert.equal((await http(`${gw.appOrigin}/?game=nope`)).status, 404);
  assert.equal((await http(`${gw.appOrigin}/?game=_example&class=bad%20id`)).status, 400);
  assert.equal((await http(`${gw.appOrigin}/?game=_example&class=a&class=a`)).status, 400, 'duplicate class');
  assert.equal((await http(`${gw.appOrigin}/?game=_example&class=a&class=b&class=c&class=d&class=e`)).status, 400, 'at most four classes');
});

test('launch: needs the app origin, a POST and a live ticket', async () => {
  const noOrigin = await http(`${gw.gatewayOrigin}/server-game-launch`, { method: 'POST', body: 'ticket=x', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } });
  assert.equal(noOrigin.status, 403);
  const wrongOrigin = await http(`${gw.gatewayOrigin}/server-game-launch`, { method: 'POST', body: 'ticket=x', headers: { Origin: 'http://evil.example', 'Content-Type': 'application/x-www-form-urlencoded' } });
  assert.equal(wrongOrigin.status, 403);
  assert.equal((await http(`${gw.gatewayOrigin}/server-game-launch`)).status, 405);
  const badTicket = await http(`${gw.gatewayOrigin}/server-game-launch`, { method: 'POST', body: 'ticket=nope', headers: { Origin: gw.appOrigin, 'Content-Type': 'application/x-www-form-urlencoded' } });
  assert.equal(badTicket.status, 403);
  assert.equal((await http(`${gw.gatewayOrigin}/nothing-here`)).status, 404);
});

test('run page: sandbox without allow-same-origin / top-navigation / popups, parent CSP, no-store, back link', async () => {
  const s = await enter(gw, { role: 'student', student: 1 });
  assert.equal(s.status, 200);
  assert.equal(s.sandbox, 'allow-scripts allow-forms');
  assert.equal(s.allow, null);
  for (const forbidden of NEVER_ALLOWED) assert.ok(!s.page.includes(forbidden), forbidden);
  assert.equal(s.headers['content-security-policy'], "default-src 'none'; frame-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'");
  assert.equal(s.headers['cache-control'], 'no-store');
  assert.equal(s.headers['referrer-policy'], 'no-referrer');
  assert.match(s.page, /referrerpolicy="no-referrer"/);
  assert.match(s.page, /← 학생 배움터/);
  assert.match(s.src, /\/api\/games\/server-sessions\/play\/[a-f0-9]{32}\/[A-Za-z0-9_-]{32,100}\/$/);
  const t = await enter(gw, { role: 'teacher' });
  assert.match(t.page, /← 게임 관제실/);
});

test('run page: ui from game.json decides the sandbox and allow attributes (and still never the forbidden ones)', async () => {
  const s = await enter(gw, { game: '_ui', role: 'student', student: 1 });
  assert.equal(s.sandbox, 'allow-scripts allow-forms allow-modals allow-pointer-lock allow-downloads');
  assert.equal(s.allow, 'fullscreen');
  for (const forbidden of NEVER_ALLOWED) assert.ok(!s.page.includes(forbidden), forbidden);
  const page = await asGame(s, '/');
  assert.ok(page.headers['content-security-policy'].startsWith('sandbox allow-scripts allow-forms allow-modals allow-pointer-lock allow-downloads;'));
});

// ------------------------------------------------------------------ game responses
test('game responses: no-store, CSP, nosniff, CORS for the opaque origin, and the injected script', async () => {
  const s = await enter(gw, { game: '_env', role: 'student', student: 1 });
  const page = await asGame(s, '/');
  assert.equal(page.status, 200);
  assert.equal(page.headers['cache-control'], 'no-store');
  assert.equal(page.headers['x-content-type-options'], 'nosniff');
  assert.equal(page.headers['referrer-policy'], 'no-referrer');
  assert.equal(page.headers['access-control-allow-origin'], 'null');
  assert.equal(page.headers['access-control-allow-credentials'], 'true');
  assert.equal(page.headers.vary, 'Origin');
  assert.equal(page.headers['content-security-policy'], gameCsp(gw.gatewayOrigin, {}));
  // the shim is the first thing in <head>; absolute paths get the session prefix, crossorigin on scripts
  assert.match(page.text, /<head><script>\(\(\)=>\{const p=/);
  assert.ok(page.text.includes(`href="${s.prefix}/x"`), 'absolute href rewritten');
  assert.ok(page.text.includes(`<script crossorigin="anonymous" src="${s.prefix}/app.js">`), 'script src rewritten, crossorigin added');
  assert.ok(page.text.includes('src="//cdn.example/a.png"'), 'protocol-relative URLs are left alone');
  assert.match(page.text, /window\.ThinkgrowGame=\{/);
  assert.ok(page.text.includes(`"base_path":"${s.prefix}"`));
  const shim = await asGame(s, '/__thinkgrow_gateway.js');
  assert.equal(shim.status, 200);
  assert.equal(shim.headers['content-type'], 'application/javascript');
  assert.match(shim.text, /window\.fetch=/);
  assert.match(shim.text, /window\.EventSource=class/);
  assert.match(shim.text, /credentials:'omit'/);
  assert.ok(shim.text.includes(`"base_path":"${s.prefix}"`));
});

test('game requests: the game gets the three environment variables of the contract and nothing of ours', async () => {
  process.env.TG_TEST_LEAK = 'leaked';
  const s = await enter(gw, { game: '_env', role: 'student', student: 1 });
  const r = (await asGame(s, '/api/env')).json();
  delete process.env.TG_TEST_LEAK;
  assert.equal(r.values.NODE_ENV, 'production');
  assert.equal(r.values.ISO, '1');
  assert.match(r.values.PORT, /^\d+$/);
  assert.ok(!r.env.includes('TG_TEST_LEAK'), 'the parent environment is not passed on');
  // Windows adds its own baseline to every process; nothing else may appear.
  const windowsBaseline = ['HOMEDRIVE', 'HOMEPATH', 'LOGONSERVER', 'PATH', 'SYSTEMDRIVE', 'SYSTEMROOT', 'TEMP', 'USERDOMAIN', 'USERNAME', 'USERPROFILE', 'WINDIR'];
  const allowed = new Set(['NODE_ENV', 'PORT', 'THINKGROW_RUNTIME_ISOLATION', ...(process.platform === 'win32' ? windowsBaseline : [])]);
  const extra = r.env.filter((k) => !allowed.has(k.toUpperCase()));
  assert.deepEqual(extra, [], `unexpected variables: ${extra.join(', ')}`);
});

test('game requests: the gateway adds x-thinkgrow-context and drops what the browser sent', async () => {
  const s = await enter(gw, { game: '_env', role: 'student', student: 2, klass: 'cx' });
  const forged = Buffer.from(JSON.stringify({ actor_id: 'teacher-evil', role: 'teacher', game_id: 'x', class_id: 'other', room_code: 'R', run_id: 'r', version: '1', display_name: 'evil' })).toString('base64url');
  const r = (await asGame(s, '/api/env', { headers: { 'x-thinkgrow-context': forged, 'x-thinkgrow-state': 'required', Cookie: 'a=b', Authorization: 'Bearer x', 'x-forwarded-for': '1.2.3.4' } })).json();
  assert.equal(r.context.role, 'student');
  assert.equal(r.context.actor_id, 'student-cx-2');
  assert.equal(r.context.class_id, 'cx');
  assert.equal(r.context.game_id, 'tg-server-example');
  assert.equal(r.context.version, '1.0.0');
  assert.match(r.context.run_id, /^run-1-/);
  assert.match(r.context.room_code, /^R[0-9A-F]{5}$/);
  assert.equal(r.context.display_name, '이서준', 'display_name identity shows the real name');
  for (const header of ['cookie', 'authorization', 'x-forwarded-for', 'x-thinkgrow-state']) assert.ok(!r.headers.includes(header), `${header} is not forwarded`);
  assert.equal(r.url, '/api/env');
});

test('game requests: alias identity gives 플레이어-xxxx, the identity button flips it, a new run changes the alias', async () => {
  const s = await enter(gw, { game: '_alias', role: 'student', student: 1, klass: 'ca' });
  const me = async () => (await retry(() => asGame(s, '/api/state'))).json().me.display_name;
  assert.match(await me(), /^플레이어-[0-9a-f]{4}$/);
  const alias1 = await me();
  assert.equal((await control(gw, 'identity', { mode: 'display_name' })).json().identity, 'display_name');
  assert.equal(await me(), '김하늘');
  assert.equal((await control(gw, 'identity', { mode: 'alias' })).json().identity, 'alias');
  assert.equal(await me(), alias1, 'alias is stable within a run');
  await control(gw, 'reopen', { class: 'ca' });
  assert.notEqual(await me(), alias1, 'alias follows the run id');
  const toggled = await control(gw, 'identity', {});
  assert.equal(toggled.json().identity, 'display_name', 'no mode: toggle');
  await control(gw, 'identity', { mode: 'display_name' });
});

/** The first request after a game server start meets 503 while the state comes back; retry like TgClient.fetch. */
async function retry(fn, tries = 8) {
  let last;
  for (let i = 0; i < tries; i += 1) {
    last = await fn();
    if (last.status !== 503) return last;
    await sleep(100);
  }
  return last;
}

// ------------------------------------------------------------------ /__thinkgrow/ and origin checks
test('browser requests to /__thinkgrow/ are 404, in every spelling, for http and websocket', async () => {
  const s = await enter(gw, { role: 'student', student: 1 });
  for (const path of ['/__thinkgrow/state?class_id=c1', '/__thinkgrow/', '/__thinkgrow', '//__thinkgrow/state?class_id=c1', '/__THINKGROW/state', '/%5f%5fthinkgrow/state?class_id=c1', '/%255f%255fthinkgrow/state']) {
    for (const method of ['GET', 'PUT', 'POST']) {
      const r = await asGame(s, path, { method, body: method === 'GET' ? undefined : '{"state":null}' });
      assert.equal(r.status, 404, `${method} ${path}`);
    }
  }
  const upgrade = await wsConnect(`${s.base.replace('http', 'ws')}/__thinkgrow/state`);
  assert.ok(upgrade.refused, 'websocket upgrade to /__thinkgrow/ is refused');
  assert.equal((await asGame(s, '/__thinkgrow_gateway.js')).status, 200, 'the injected script path stays');
});

test('a wrong session, a wrong secret or a foreign Origin is refused', async () => {
  const s = await enter(gw, { role: 'student', student: 1 });
  const parts = s.prefix.split('/');
  const secret = parts.pop();
  const id = parts.pop();
  const other = `${gw.gatewayOrigin}${parts.join('/')}`;
  assert.equal((await http(`${other}/${id}/${'x'.repeat(secret.length)}/`, { headers: { Origin: 'null' } })).status, 403);
  assert.equal((await http(`${other}/${'0'.repeat(32)}/${secret}/`, { headers: { Origin: 'null' } })).status, 403);
  assert.equal((await http(`${s.base}/`, { headers: { Origin: 'http://evil.example' } })).status, 403);
  assert.equal((await http(`${s.base}/api/state`, { method: 'OPTIONS', headers: { Origin: 'http://evil.example' } })).status, 403);
  const pre = await http(`${s.base}/api/click`, { method: 'OPTIONS', headers: { Origin: 'null' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers['access-control-allow-origin'], 'null');
  assert.equal((await http(`${s.base}/api/state`, { method: 'TRACE', headers: { Origin: 'null' } })).status, 405);
  assert.equal((await http(`${gw.gatewayOrigin}/api/games/server-sessions/play/not-a-route`)).status, 403);
});

test('control endpoints need the app origin and know their actions', async () => {
  const bad = await http(`${gw.appOrigin}/control/reopen`, { method: 'POST', headers: { Origin: 'http://evil.example', 'Content-Type': 'application/json' }, body: { class: 'c1' } });
  assert.equal(bad.status, 403);
  assert.equal((await http(`${gw.appOrigin}/control/reopen`, { method: 'POST', body: { class: 'c1' }, headers: JSON_HEADERS })).status, 403, 'no Origin');
  assert.equal((await control(gw, 'nothing', {})).status, 404);
  assert.equal((await control(gw, 'reopen', {})).status, 400);
  assert.equal((await control(gw, 'kill', { game: 'nope' })).status, 404);
  const status = (await http(`${gw.appOrigin}/control/status`)).json();
  assert.ok(status.games && status.classes);
});

// ------------------------------------------------------------------ the example game through the gateway
const post = (s, path, body = {}) => asGame(s, path, { method: 'POST', body, headers: JSON_HEADERS });
const counterOf = async (s) => (await retry(() => asGame(s, '/api/state'))).json().counter;

test('example: a student cannot reset, a teacher can; names show; classes do not mix', async () => {
  const t1 = await enter(gw, { klass: 'k1', role: 'teacher' });
  const s1 = await enter(gw, { klass: 'k1', role: 'student', student: 1 });
  const s2 = await enter(gw, { klass: 'k2', role: 'student', student: 1 });
  await retry(() => asGame(s1, '/api/state'));
  assert.equal((await post(s1, '/api/click')).json().counter, 1);
  assert.equal((await post(s1, '/api/click')).json().counter, 2);
  assert.equal((await retry(() => post(s2, '/api/click'))).json().counter, 1, 'class k2 has its own counter');
  assert.equal(await counterOf(t1), 2);
  assert.equal((await post(s1, '/api/reset')).status, 403);
  assert.equal((await post(t1, '/api/reset')).json().counter, 0);
  assert.equal(await counterOf(s2), 1, 'reset in k1 does not touch k2');
  const names = (await asGame(t1, '/api/state')).json().participants.map((p) => p.display_name);
  assert.ok(names.includes('김하늘') && names.includes(teacherNameOf('k1')), 'each class has its own fake teacher (GAME-S3)');
  assert.ok(!names.some((n) => n.includes('c2')));
});

test('example: SSE streams state changes through the gateway (no buffering) and survives as an event source', async () => {
  const s = await enter(gw, { klass: 'sse', role: 'student', student: 1 });
  await retry(() => asGame(s, '/api/state'));
  const stream = await openStream(`${s.base}/api/stream`, { Origin: 'null' });
  assert.equal(stream.status, 200);
  assert.match(stream.headers['content-type'], /text\/event-stream/);
  assert.equal(stream.headers['cache-control'], 'no-store');
  const first = await stream.next();
  assert.equal(first.event, 'state');
  assert.equal(JSON.parse(first.data).counter, 0);
  await post(s, '/api/click');
  const second = await stream.next();
  assert.equal(JSON.parse(second.data).counter, 1);
  stream.close();
});

test('example: WebSocket through the gateway echoes to the whole class and only that class', async () => {
  const a = await enter(gw, { klass: 'wsA', role: 'teacher' });
  const b = await enter(gw, { klass: 'wsA', role: 'student', student: 2 });
  const c = await enter(gw, { klass: 'wsB', role: 'student', student: 1 });
  await Promise.all([a, b, c].map((s) => retry(() => asGame(s, '/api/state'))));
  const wa = await wsConnect(`${a.base.replace('http', 'ws')}/ws`);
  const wb = await wsConnect(`${b.base.replace('http', 'ws')}/ws`);
  const wc = await wsConnect(`${c.base.replace('http', 'ws')}/ws`);
  for (const w of [wa, wb, wc]) assert.equal(w.refused, null);
  for (const w of [wa, wb, wc]) assert.equal(JSON.parse(await w.next()).type, 'hello');
  wb.send(JSON.stringify({ type: 'echo', text: '안녕하세요' }));
  const got = JSON.parse(await wa.next());
  assert.deepEqual({ type: got.type, text: got.text, from: got.from }, { type: 'echo', text: '안녕하세요', from: '이서준' });
  assert.equal(JSON.parse(await wb.next()).text, '안녕하세요', 'the sender hears its own echo too');
  await assert.rejects(wc.next(300), /no ws message/, 'the other class hears nothing');
  [wa, wb, wc].forEach((w) => w.close());
});

test('example: a wrong session cannot open the WebSocket', async () => {
  const s = await enter(gw, { klass: 'wsC', role: 'student', student: 1 });
  const bad = s.base.replace(/\/[^/]+$/, '/' + 'x'.repeat(32));
  const w = await wsConnect(`${bad.replace('http', 'ws')}/ws`);
  assert.ok(w.refused);
  const foreign = await wsConnect(`${s.base.replace('http', 'ws')}/ws`, { Origin: 'http://evil.example' });
  assert.ok(foreign.refused, 'a foreign Origin is refused');
});

// ------------------------------------------------------------------ state keeping across a killed game server
test('state: written after a write request, restored after kill and revive, never overwritten by an unloaded process', async () => {
  const t = await enter(gw, { klass: 'persist', role: 'teacher' });
  const s = await enter(gw, { klass: 'persist', role: 'student', student: 1 });
  await retry(() => asGame(s, '/api/state'));
  for (let i = 0; i < 3; i += 1) await post(s, '/api/click');
  const runner = gw.runners.get('_example');
  const file = gw.keeper.file('_example', 'persist');
  await waitUntil(() => existsSync(file) && JSON.parse(readFileSync(file, 'utf8')).state.data.counter === 3, { message: 'state file within the write delay' });
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  assert.deepEqual(saved.state.data.participants && Object.keys(saved.state.data.participants).sort(), ['student-persist-1']);
  assert.equal(saved.state.run_id, gw.classes.get('persist').run_id);
  const pidBefore = runner.pid;

  // kill: requests fail with 502 until revived; the page does not come back by itself
  assert.equal((await control(gw, 'kill', { game: '_example' })).json().status, 'killed');
  assert.equal((await asGame(s, '/api/state')).status, 502);
  assert.equal((await asGame(t, '/api/state')).status, 502);
  assert.equal((await http(`${gw.appOrigin}/control/status`)).json().games._example.status, 'killed');

  // revive: a fresh process; its first request is 503 (state required) and the gateway puts the saved state back
  assert.equal((await control(gw, 'revive', { game: '_example' })).json().status, 'running');
  assert.notEqual(runner.pid, pidBefore);
  assert.equal(await gw.keeper.pull(runner, '_example', 'persist'), 'not-loaded', 'an unrestored class is never saved');
  assert.equal(JSON.parse(readFileSync(file, 'utf8')).state.data.counter, 3, 'the good copy is still there');
  const first = await asGame(s, '/api/state');
  assert.equal(first.status, 503);
  assert.equal(first.headers['x-thinkgrow-state'], undefined, 'the browser does not see the header');
  assert.equal(await counterOf(s), 3, 'the counter is back');
  assert.equal(await counterOf(t), 3);
  assert.equal((await post(s, '/api/click')).json().counter, 4);
});

test('state: a crashed game server (not killed by the button) starts again on the next request', async () => {
  const s = await enter(gw, { klass: 'crash', role: 'student', student: 1 });
  await retry(() => asGame(s, '/api/state'));
  await post(s, '/api/click');
  const runner = gw.runners.get('_example');
  await waitUntil(() => existsSync(gw.keeper.file('_example', 'crash')), { message: 'saved' });
  const pid = runner.pid;
  runner.child.kill('SIGKILL');
  await waitUntil(() => runner.status === 'crashed', { message: 'crash noticed' });
  assert.equal(await counterOf(s), 1, 'restarted lazily and restored');
  assert.notEqual(runner.pid, pid);
});

test('state: a new run starts the class again; the saved copy follows the new run', async () => {
  const s = await enter(gw, { klass: 'rerun', role: 'student', student: 1 });
  await retry(() => asGame(s, '/api/state'));
  await post(s, '/api/click');
  const before = gw.classes.get('rerun').run_id;
  const r = await control(gw, 'reopen', { class: 'rerun' });
  assert.notEqual(r.json().run_id, before);
  const state = (await asGame(s, '/api/state')).json();
  assert.equal(state.counter, 0, 'fresh room');
  assert.equal(state.run_id, r.json().run_id);
  await post(s, '/api/click');
  const file = gw.keeper.file('_example', 'rerun');
  await waitUntil(() => JSON.parse(readFileSync(file, 'utf8')).state.run_id === r.json().run_id, { message: 'copy of the new run' });
});

test('state: open SSE connections are dropped when the run changes, so screens reconnect into the new run', async () => {
  const s = await enter(gw, { klass: 'drop', role: 'student', student: 1 });
  await retry(() => asGame(s, '/api/state'));
  const stream = await openStream(`${s.base}/api/stream`, { Origin: 'null' });
  await stream.next();
  await control(gw, 'reopen', { class: 'drop' });
  await Promise.race([stream.ended, sleep(3000).then(() => { throw new Error('stream not dropped'); })]);
});

test('state: files are per game and class, and the data folder is the one given', async () => {
  const f = gw.keeper.file('_example', 'persist');
  assert.ok(f.startsWith(gw.dataDir));
  assert.notEqual(gw.keeper.file('_example', 'a/b'), gw.keeper.file('_example', 'a_b'), 'different class ids never share a file');
  assert.ok(readdirSync(join(gw.dataDir, '_example')).length >= 1);
});

test('state: with no saved copy the gateway starts the class empty (PUT state null)', async () => {
  const s = await enter(gw, { klass: 'fresh', role: 'student', student: 1 });
  assert.equal(gw.keeper.load('_example', 'fresh'), null);
  assert.equal(await counterOf(s), 0);
});

test('a game that does not exist or does not build is shown, not served', async () => {
  const bad = mkdtempSync(join(tmpdir(), 'tg-gw-bad-'));
  mkdirSync(join(bad, '_broken'), { recursive: true });
  writeFileSync(join(bad, '_broken', 'game.json'), JSON.stringify({ id: 'tg-broken', name: 'x', version: '1.0.0', author: 'x' }));
  const other = await startTestGateway({ serverGamesDir: bad });
  try {
    const page = await http(`${other.appOrigin}/?game=_broken`);
    assert.equal(page.status, 200);
    assert.match(page.text, /패키지를 만들 수 없습니다/);
    assert.match(page.text, /server\.js가 게임 폴더 맨 위에 없습니다/);
  } finally { await other.close(); rmSync(bad, { recursive: true, force: true }); }
});
