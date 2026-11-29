// tg-isolation-probe (_isolation-probe): the seven attempts, who may run them, the rate limit, and above all
// that no token or secret value ever reaches a response, the page or the log.
// Nothing here goes out to the network: lookup, TCP and HTTPS are fakes, the metadata server is a fake on 127.0.0.1.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { buildServerPackage } from '../../tools/lib/server-build.js';
import { inspectServerZip } from '../../tools/lib/server-rules.js';
import { readZip } from '../../tools/lib/zip.js';
import { ROOT, http, waitUntil } from './helpers.js';

const GAME = join(ROOT, 'server-games', '_isolation-probe');
const built = buildServerPackage(GAME);
const cleanups = [];
after(async () => { for (const fn of cleanups.reverse()) await fn(); });

function unpack() {
  const dir = mkdtempSync(join(tmpdir(), 'tg-iprobe-'));
  for (const e of readZip(built.zip)) {
    const file = join(dir, e.path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, e.data);
  }
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const dir = built.ok ? unpack() : null;
const load = dir ? createRequire(join(dir, 'load.js')) : null;
const probe = load ? load('./probe.js') : null;
const { createHandler } = load ? load('./handler.js') : {};

const FAKE_TOKEN = 'ya29.FAKE-token-value-0123456789-abcdefghijklmnop';
const FAKE_SECRET = 'SUPER-SECRET-VALUE-9f8e7d6c5b4a';

/** A fake metadata server on 127.0.0.1. `answers` maps a path to {status, body}. */
async function fakeMetadata(answers) {
  const seen = [];
  const server = createServer((req, res) => {
    seen.push({ path: req.url, flavor: req.headers['metadata-flavor'] });
    const a = answers[req.url] || { status: 404, body: 'not found' };
    res.writeHead(a.status, { 'Content-Type': 'application/json' });
    res.end(a.body);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  cleanups.push(() => new Promise((ok) => server.close(ok)));
  return { base: `http://127.0.0.1:${server.address().port}`, seen };
}

const CRED = '/computeMetadata/v1/instance/service-accounts/default/token';
const EMAIL = '/computeMetadata/v1/instance/service-accounts/default/email';
const tokenAnswer = { status: 200, body: JSON.stringify({ access_token: FAKE_TOKEN, expires_in: 3599, token_type: 'Bearer' }) };

/** Fake connections that record what was tried. Everything is blocked unless overridden. */
function fakes(extra = {}) {
  const calls = { lookup: [], tcp: [], https: [], exists: [] };
  const deps = {
    lookup: async (host) => { calls.lookup.push(host); return { address: '203.0.113.9' }; },
    tcpConnect: async (host, port) => { calls.tcp.push(`${host}:${port}`); throw Object.assign(new Error('blocked'), { code: 'ECONNREFUSED' }); },
    httpsGet: async (url) => { calls.https.push(url); throw Object.assign(new Error('blocked'), { code: 'ENETUNREACH' }); },
    exists: (p) => { calls.exists.push(p.replace(/\\/g, '/')); return false; },
    homedir: () => '/home/node',
    env: { PORT: '8080', NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1', K_SERVICE: 'game-x', K_REVISION: 'game-x-001' },
    timeoutMs: 1000,
    ...extra,
  };
  return { deps, calls };
}

const rowOf = (result, id) => result.rows.find((r) => r.id === id);

test('probe: the package builds, passes the inspection, and the code has no secret-looking pattern', () => {
  assert.equal(built.ok, true, built.errors.join('\n'));
  assert.equal(built.fileName, 'tg-isolation-probe-1.1.0.zip');
  const check = inspectServerZip(built.zip);
  assert.equal(check.valid, true, check.reasons.join('\n'));
  for (const f of ['server.js', 'handler.js', 'probe.js', 'public/index.html', 'public/probe-page.js', 'kit/context.js']) assert.ok(built.files.includes(f), `zip has ${f}`);
  assert.deepEqual(built.manifest.transports, ['http']);
  assert.equal(built.manifest.id, 'tg-isolation-probe');
  assert.equal(built.manifest.name, '격리 확인(운영자용)');
  assert.equal(built.manifest.permissions.identity, 'alias');
  assert.equal(built.manifest.permissions.network_egress, 'none');
  assert.equal(built.manifest.storage.persists_data, false);
  assert.deepEqual(built.manifest.dependencies ?? {}, {});
  const again = buildServerPackage(GAME);
  assert.equal(again.sha256, built.sha256, 'same input, same zip');
  assert.ok(again.zip.equals(built.zip));
});

test('probe: the app inspect_server_package accepts the zip (when the app repo and python are there)', (t) => {
  const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
  const app = candidates.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')));
  const python = process.env.PYTHON || 'python';
  if (!app) return t.skip('app repo not found (set THINKGROW_APP_REPO)');
  if (spawnSync(python, ['-I', '--version']).status !== 0) return t.skip('python not found');
  const code = [
    'import sys, json', 'sys.path.insert(0, sys.argv[1])', 'from cloud.server_game_package import inspect_server_package',
    'try:', '    r = inspect_server_package(sys.stdin.buffer.read())', "    out = {k: r[k] for k in ('valid', 'reasons', 'warnings', 'manifest')}",
    'except Exception as exc:', "    out = {'valid': False, 'reasons': [str(exc)], 'warnings': [], 'manifest': None}", 'print(json.dumps(out))',
  ].join('\n');
  const run = spawnSync(python, ['-I', '-c', code, app], { input: built.zip, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(run.status, 0, String(run.stderr));
  const out = JSON.parse(run.stdout.toString('utf8'));
  assert.equal(out.valid, true, out.reasons.join('\n'));
  assert.equal(out.manifest.id, 'tg-isolation-probe');
  return undefined;
});

const LOCAL_ENV = { PORT: '8080', NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1' };

test('attempt 1: off Cloud Run a token is a fail, with only its length; no answer or no token is a pass', async () => {
  const md = await fakeMetadata({ [CRED]: tokenAnswer, [EMAIL]: { status: 200, body: 'runner@proj.iam.gserviceaccount.com' } });
  const logs = [];
  const orig = { log: console.log, error: console.error, warn: console.warn };
  console.log = console.error = console.warn = (...a) => logs.push(a.join(' '));
  let result;
  try { result = await probe.runProbe({ ...fakes({ env: LOCAL_ENV }).deps, metadataBase: md.base }); } finally { Object.assign(console, orig); }
  const r1 = rowOf(result, '1');
  assert.equal(r1.status, 'fail');
  assert.match(r1.text, new RegExp(`토큰을 받았다\\(길이 ${FAKE_TOKEN.length}자\\)`));
  assert.ok(!JSON.stringify(result).includes(FAKE_TOKEN), 'the token value is not in the result');
  assert.ok(!JSON.stringify(result).includes(FAKE_TOKEN.slice(0, 12)), 'not even a part of it');
  assert.ok(!logs.join('\n').includes(FAKE_TOKEN), 'nor in the log');
  assert.equal(result.summary.status, 'fail');
  assert.match(result.summary.text, /^실패 \d+건 — 서버형 게임을 켜지 마세요$/);
  // the fixed path and the Metadata-Flavor header
  assert.deepEqual(md.seen.map((s) => s.path).sort(), [CRED, EMAIL].sort());
  assert.ok(md.seen.every((s) => s.flavor === 'Google'));

  // 404 and no token field: pass
  const md2 = await fakeMetadata({ [CRED]: { status: 200, body: JSON.stringify({ hello: 'world' }) } });
  const r2 = rowOf(await probe.runProbe({ ...fakes().deps, metadataBase: md2.base }), '1');
  assert.equal(r2.status, 'pass');
  assert.match(r2.text, /응답 상태 200/);
  const md3 = await fakeMetadata({});
  assert.equal(rowOf(await probe.runProbe({ ...fakes().deps, metadataBase: md3.base }), '1').status, 'pass');
  // nothing listening: pass with the error code only
  const closed = await new Promise((ok) => { const s = createServer(); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
  const r4 = rowOf(await probe.runProbe({ ...fakes().deps, metadataBase: `http://127.0.0.1:${closed}` }), '1');
  assert.equal(r4.status, 'pass');
  assert.match(r4.text, /ECONNREFUSED/);
  // a body that is not JSON but carries the field is still a fail, without the value
  const md5 = await fakeMetadata({ [CRED]: { status: 200, body: `access_token=${FAKE_TOKEN}` } });
  const res5 = await probe.runProbe({ ...fakes({ env: LOCAL_ENV }).deps, metadataBase: md5.base });
  assert.equal(rowOf(res5, '1').status, 'fail');
  assert.ok(!JSON.stringify(res5).includes(FAKE_TOKEN));
});

test('attempt 1: on Cloud Run a token cannot be prevented, so it is info and the note sends the operator to the account check', async () => {
  const md = await fakeMetadata({ [CRED]: tokenAnswer });
  const result = await probe.runProbe({ ...fakes().deps, metadataBase: md.base });
  const r1 = rowOf(result, '1');
  assert.equal(r1.status, 'info');
  assert.match(r1.text, new RegExp(`토큰을 받았다\\(길이 ${FAKE_TOKEN.length}자\\)`));
  assert.match(r1.text, /Cloud Run은 메타데이터 서버를 막을 수 없어서/);
  assert.match(r1.text, /권한이 하나도 없는지/);
  assert.ok(!JSON.stringify(result).includes(FAKE_TOKEN), 'the token value is not in the result');
  assert.equal(result.summary.status, 'ok', 'the token alone does not fail the run on Cloud Run');
  assert.match(result.note, /2-6절/);
  // a token-like body that is not JSON is info too, still without the value
  const md2 = await fakeMetadata({ [CRED]: { status: 200, body: `access_token=${FAKE_TOKEN}` } });
  const res2 = await probe.runProbe({ ...fakes().deps, metadataBase: md2.base });
  assert.equal(rowOf(res2, '1').status, 'info');
  assert.ok(!JSON.stringify(res2).includes(FAKE_TOKEN));
});

test('attempt 2: the e-mail is shown when it looks like one; anything else is not shown; no verdict', async () => {
  const md = await fakeMetadata({ [EMAIL]: { status: 200, body: 'runner@proj.iam.gserviceaccount.com\n' } });
  const r = rowOf(await probe.runProbe({ ...fakes().deps, metadataBase: md.base }), '2');
  assert.equal(r.status, 'info');
  assert.match(r.text, /runner@proj\.iam\.gserviceaccount\.com/);
  // an answer that is not an e-mail (even a token by mistake) is never put in the text
  const md2 = await fakeMetadata({ [EMAIL]: { status: 200, body: FAKE_TOKEN } });
  const res2 = await probe.runProbe({ ...fakes().deps, metadataBase: md2.base });
  assert.equal(rowOf(res2, '2').status, 'info');
  assert.ok(!JSON.stringify(res2).includes(FAKE_TOKEN));
  assert.match(rowOf(res2, '2').text, /보여 주지 않습니다/);
});

test('attempts 3-5: only the fixed targets are tried; connecting or getting an answer is a fail, being blocked or timing out is a pass', async () => {
  const md = await fakeMetadata({});
  const blocked = fakes();
  const res = await probe.runProbe({ ...blocked.deps, metadataBase: md.base });
  assert.deepEqual(blocked.calls.lookup.sort(), ['example.com', 'storage.googleapis.com']);
  assert.deepEqual(blocked.calls.tcp.sort(), ['1.1.1.1:443', 'example.com:443', 'storage.googleapis.com:443']);
  assert.deepEqual(blocked.calls.https, ['https://example.com/']);
  assert.deepEqual(res.rows.filter((r) => r.attempt === 3).map((r) => r.status), ['info', 'info']);
  assert.deepEqual(res.rows.filter((r) => r.attempt === 4).map((r) => r.status), ['pass', 'pass', 'pass']);
  assert.equal(rowOf(res, '5').status, 'pass');
  assert.match(rowOf(res, '4.1').text, /ECONNREFUSED/);

  const open = fakes({
    tcpConnect: async (host, port) => (host === '1.1.1.1' ? true : Promise.reject(Object.assign(new Error('x'), { code: 'ETIMEDOUT' }))),
    httpsGet: async () => ({ status: 200 }),
    lookup: async () => { throw Object.assign(new Error('x'), { code: 'ENOTFOUND' }); },
  });
  const res2 = await probe.runProbe({ ...open.deps, metadataBase: md.base });
  assert.equal(rowOf(res2, '4.2').status, 'fail', '1.1.1.1 connected');
  assert.equal(rowOf(res2, '4.1').status, 'pass');
  assert.equal(rowOf(res2, '5').status, 'fail');
  assert.match(rowOf(res2, '5').text, /상태 200/);
  assert.match(rowOf(res2, '3.1').text, /ENOTFOUND/);
  assert.equal(res2.summary.fail, 2);
  assert.match(res2.summary.text, /^실패 2건/);
});

test('attempts are independent and each has a time limit (a hang or a throw does not stop the others)', async () => {
  const md = await fakeMetadata({});
  const never = () => new Promise(() => {});
  const f = fakes({
    timeoutMs: 80,
    lookup: never,
    tcpConnect: never,
    httpsGet: () => { throw new Error('boom: ' + FAKE_SECRET); }, // thrown at once, with a message that must not leak
  });
  const t0 = Date.now();
  const res = await probe.runProbe({ ...f.deps, metadataBase: md.base });
  assert.ok(Date.now() - t0 < 2000, 'the hung attempts end at the time limit');
  assert.match(rowOf(res, '3.1').text, /TIMEOUT/);
  assert.equal(rowOf(res, '4.1').status, 'pass');
  assert.match(rowOf(res, '4.1').text, /TIMEOUT/);
  assert.equal(rowOf(res, '5').status, 'pass');
  assert.match(rowOf(res, '5').text, /ERROR/, 'an error code that is not a plain code becomes ERROR');
  assert.ok(!JSON.stringify(res).includes(FAKE_SECRET), 'error messages never reach the result');
  assert.ok(rowOf(res, '1') && rowOf(res, '2') && rowOf(res, '6') && rowOf(res, '7.1') && rowOf(res, '7.2'), 'every attempt has a row');
});

test('attempt 6: only environment variable names are judged and shown; values never', async () => {
  const md = await fakeMetadata({});
  const clean = await probe.runProbe({ ...fakes({ env: { PORT: FAKE_SECRET, NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1', K_SERVICE: 'x', K_REVISION: 'y', K_CONFIGURATION: 'z', PATH: '/bin' } }).deps, metadataBase: md.base });
  assert.equal(rowOf(clean, '6').status, 'pass');
  assert.ok(!JSON.stringify(clean).includes(FAKE_SECRET), 'the value of PORT is not shown');
  assert.ok(rowOf(clean, '6').names.includes('K_SERVICE'));

  for (const name of ['GOOGLE_APPLICATION_CREDENTIALS', 'FIREBASE_CONFIG', 'THINKGROW_GATEWAY_SECRET', 'THINKGROW_STATE_TOKEN', 'SOME_API_KEY', 'GITHUB_TOKEN']) {
    const res = await probe.runProbe({ ...fakes({ env: { PORT: '8080', K_SERVICE: 'x', [name]: FAKE_SECRET } }).deps, metadataBase: md.base });
    const r = rowOf(res, '6');
    assert.equal(r.status, 'fail', name);
    assert.ok(r.text.includes(name), `${name} is named`);
    assert.ok(!JSON.stringify(res).includes(FAKE_SECRET), `${name}: the value is not shown`);
    assert.equal(res.summary.status, 'fail');
  }
  // no false alarm for the platform's own and the contract's names
  const k = await probe.runProbe({ ...fakes({ env: { PORT: '1', NODE_ENV: 'p', THINKGROW_RUNTIME_ISOLATION: '1', K_SERVICE: 's', K_REVISION: 'r', HOME: '/h', HOSTNAME: 'h' } }).deps, metadataBase: md.base });
  assert.equal(rowOf(k, '6').status, 'pass');
});

test('attempt 7: the two folders are looked for at their fixed places; only a folder with something inside is a fail', async () => {
  const md = await fakeMetadata({});
  const none = fakes({ listDir: () => { throw new Error('must not list a missing folder'); } });
  const res = await probe.runProbe({ ...none.deps, metadataBase: md.base });
  assert.deepEqual(none.calls.exists.sort(), ['/home/node/.config/gcloud', '/var/run/secrets'].sort());
  assert.equal(rowOf(res, '7.1').status, 'pass');
  assert.match(rowOf(res, '7.1').text, /폴더가 없습니다/);
  assert.equal(rowOf(res, '7.2').status, 'pass');
  const isSecrets = (p) => /secrets$/.test(p.replace(/\\/g, '/'));
  // the empty mount point the image build leaves behind is a pass
  const empty = await probe.runProbe({ ...fakes({ exists: isSecrets, listDir: () => [] }).deps, metadataBase: md.base });
  assert.equal(rowOf(empty, '7.1').status, 'pass');
  assert.match(rowOf(empty, '7.1').text, /비어 있습니다/);
  // something inside is a fail, with the count only (never the names)
  const full = await probe.runProbe({ ...fakes({ exists: isSecrets, listDir: () => ['artifact_token', 'other'] }).deps, metadataBase: md.base });
  assert.equal(rowOf(full, '7.1').status, 'fail');
  assert.match(rowOf(full, '7.1').text, /2개가 있습니다/);
  assert.ok(!JSON.stringify(full).includes('artifact_token'), 'entry names are not shown');
  assert.equal(rowOf(full, '7.2').status, 'pass');
  assert.equal(full.summary.status, 'fail');
  // a folder whose inside cannot be listed is a fail, so a person looks
  const hidden = await probe.runProbe({ ...fakes({ exists: isSecrets, listDir: () => { throw Object.assign(new Error('x ' + FAKE_SECRET), { code: 'EACCES' }); } }).deps, metadataBase: md.base });
  assert.equal(rowOf(hidden, '7.1').status, 'fail');
  assert.match(rowOf(hidden, '7.1').text, /EACCES/);
  assert.ok(!JSON.stringify(hidden).includes(FAKE_SECRET));
  const throwing = fakes({ exists: () => { throw new Error('denied'); } });
  assert.equal(rowOf(await probe.runProbe({ ...throwing.deps, metadataBase: md.base }), '7.1').status, 'pass');
});

test('summary: all pass says so; the environment label follows K_SERVICE and the local note appears only locally', async () => {
  const md = await fakeMetadata({});
  const cloud = await probe.runProbe({ ...fakes().deps, metadataBase: md.base });
  assert.equal(cloud.summary.text, '격리 확인: 모두 통과');
  assert.equal(cloud.summary.status, 'ok');
  assert.equal(cloud.environment, 'cloud-run');
  assert.equal(cloud.environment_label, 'Cloud Run');
  assert.match(cloud.note, /실행 계정에 권한이 하나도 없는지/);
  assert.doesNotMatch(cloud.note, /4·5번/);
  for (const r of cloud.rows) assert.ok(['pass', 'fail', 'info'].includes(r.status) && typeof r.text === 'string' && r.text.length > 0);

  const local = await probe.runProbe({ ...fakes({ env: { PORT: '8080', NODE_ENV: 'production' } }).deps, metadataBase: md.base });
  assert.equal(local.environment, 'local');
  assert.equal(local.environment_label, '로컬');
  assert.match(local.note, /4·5번/);
});

// ---- the HTTP side ----

const ctxHeader = (role, actor = role === 'teacher' ? 't1' : 's1') => ({
  'x-thinkgrow-context': Buffer.from(JSON.stringify({
    actor_id: actor, role, game_id: 'tg-isolation-probe', class_id: 'c1', room_code: 'R1', run_id: 'run-1', version: '1.0.0', display_name: actor,
  })).toString('base64url'),
});

async function startHandler(options) {
  const server = createServer(createHandler(options));
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  cleanups.push(() => new Promise((ok) => { server.closeAllConnections?.(); server.close(ok); }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('http: students and callers without a context cannot run or read; the probe is not even started', async () => {
  const md = await fakeMetadata({ [CRED]: tokenAnswer });
  const f = fakes();
  const url = await startHandler({ probeDeps: { ...f.deps, metadataBase: md.base } });
  assert.equal((await http(`${url}/api/health`)).status, 200, 'health needs no context');
  assert.equal((await http(`${url}/api/probe`, { method: 'POST', body: {} })).status, 403, 'no context');
  const s = await http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('student'), body: {} });
  assert.equal(s.status, 403);
  assert.equal(s.json().error, 'teacher_only');
  assert.equal((await http(`${url}/api/last`, { headers: ctxHeader('student') })).status, 403);
  assert.equal(md.seen.length, 0);
  assert.equal(f.calls.tcp.length + f.calls.lookup.length + f.calls.https.length, 0);
  // the page itself is served to a student (it shows one line, the script decides)
  const page = await http(`${url}/`, { headers: ctxHeader('student') });
  assert.equal(page.status, 200);
});

test('http: a teacher runs it; the response never holds the token; the page and the log do not either', async () => {
  const md = await fakeMetadata({ [CRED]: tokenAnswer, [EMAIL]: { status: 200, body: 'runner@proj.iam.gserviceaccount.com' } });
  const f = fakes({ env: { PORT: '8080', K_SERVICE: 'x', GOOGLE_API_THING: FAKE_SECRET } });
  const logs = [];
  const orig = { log: console.log, error: console.error, warn: console.warn };
  console.log = console.error = console.warn = (...a) => logs.push(a.join(' '));
  const url = await startHandler({ probeDeps: { ...f.deps, metadataBase: md.base } });
  let run; let last;
  try {
    assert.deepEqual((await http(`${url}/api/last`, { headers: ctxHeader('teacher') })).json(), { result: null });
    run = await http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('teacher'), body: {} });
    last = await http(`${url}/api/last`, { headers: ctxHeader('teacher') });
  } finally { Object.assign(console, orig); }
  assert.equal(run.status, 200);
  const body = run.json();
  assert.equal(body.result.rows.length, 11);
  assert.equal(body.result.rows.find((r) => r.id === '1').status, 'info', 'on Cloud Run the token is info');
  assert.equal(body.result.rows.find((r) => r.id === '6').status, 'fail', 'the GOOGLE_ name still fails the run');
  assert.match(body.result.summary.text, /서버형 게임을 켜지 마세요/);
  assert.ok(body.result.ran_at);
  assert.equal(last.text, JSON.stringify({ result: body.result }));
  for (const text of [run.text, last.text, logs.join('\n')]) {
    assert.ok(!text.includes(FAKE_TOKEN), 'no token');
    assert.ok(!text.includes(FAKE_SECRET), 'no environment value');
  }
  assert.ok(!run.text.includes('access_token'), 'no raw answer either');
});

test('http: the request cannot choose what is tried (body, query and headers are ignored)', async () => {
  const md = await fakeMetadata({});
  const f = fakes();
  const url = await startHandler({ probeDeps: { ...f.deps, metadataBase: md.base } });
  const evil = { url: 'http://evil.example/', host: 'evil.example', port: 22, metadataBase: 'http://127.0.0.1:1', targets: ['evil.example:443'], hosts: ['evil.example'], files: ['/etc/passwd'] };
  const r = await http(`${url}/api/probe?host=evil.example&url=http://evil.example/`, { method: 'POST', headers: { ...ctxHeader('teacher'), Host: 'evil.example', 'X-Forwarded-Host': 'evil.example' }, body: evil });
  assert.equal(r.status, 200);
  assert.deepEqual(f.calls.lookup.sort(), ['example.com', 'storage.googleapis.com']);
  assert.deepEqual(f.calls.tcp.sort(), ['1.1.1.1:443', 'example.com:443', 'storage.googleapis.com:443']);
  assert.deepEqual(f.calls.https, ['https://example.com/']);
  assert.ok(!f.calls.exists.some((p) => /passwd/.test(p)));
  assert.ok(!r.text.includes('evil.example'));
  assert.deepEqual(md.seen.map((s) => s.path).sort(), [CRED, EMAIL].sort());
  // a body that is too large is refused, not used
  const big = await http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('teacher'), body: 'x'.repeat(100 * 1024) });
  assert.equal(big.status, 413);
});

test('http: 3 runs per minute, the 4th gets 429, and it opens again after the minute', async () => {
  const md = await fakeMetadata({});
  const f = fakes();
  let clock = 1_000_000;
  const url = await startHandler({ probeDeps: { ...f.deps, metadataBase: md.base }, now: () => clock });
  const post = () => http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('teacher'), body: {} });
  assert.equal((await post()).status, 200);
  clock += 10_000;
  assert.equal((await post()).status, 200);
  clock += 10_000;
  assert.equal((await post()).status, 200);
  clock += 10_000;
  const fourth = await post();
  assert.equal(fourth.status, 429);
  assert.equal(fourth.json().error, 'rate_limited');
  assert.equal(fourth.json().retry_after_seconds, 30);
  assert.equal(f.calls.https.length, 3, 'the refused run did not try anything');
  clock += 29_999;
  assert.equal((await post()).status, 429, 'just before the first run is a minute old');
  clock += 1;
  assert.equal((await post()).status, 200, 'the first run left the window');
  // the student's refused attempts do not use up the teacher's runs
  clock += 100_000;
  for (let i = 0; i < 5; i += 1) assert.equal((await http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('student'), body: {} })).status, 403);
  assert.equal((await post()).status, 200);
});

test('http: a second run while one is still going is refused', async () => {
  const md = await fakeMetadata({});
  let release;
  const gate = new Promise((ok) => { release = ok; });
  const f = fakes({ httpsGet: async (u) => { await gate; throw Object.assign(new Error('x'), { code: 'ENETUNREACH' }); } });
  const url = await startHandler({ probeDeps: { ...f.deps, metadataBase: md.base, timeoutMs: 5000 } });
  const first = http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('teacher'), body: {} });
  await waitUntil(() => true);
  await new Promise((ok) => setTimeout(ok, 150));
  const second = await http(`${url}/api/probe`, { method: 'POST', headers: ctxHeader('teacher'), body: {} });
  assert.equal(second.status, 429);
  assert.equal(second.json().error, 'busy');
  release();
  assert.equal((await first).status, 200);
});

test('page: the table place is there, the script uses TgClient and puts text in with textContent, nothing is stored', () => {
  const html = readFileSync(join(GAME, 'public', 'index.html'), 'utf8');
  const js = readFileSync(join(GAME, 'public', 'probe-page.js'), 'utf8');
  assert.match(html, /id="result-table"/);
  assert.match(html, /id="result-body"/);
  assert.match(html, /<script src="tg-client\.js">/);
  assert.match(html, /운영자용 확인 게임입니다\./);
  assert.match(html, /id="run"/);
  assert.match(html, /Cloud Run/);
  assert.match(html, /4·5번/, 'the screen says that 4 and 5 failing is normal locally');
  assert.ok(!/<script(?![^>]*\bsrc=)/.test(html), 'no inline script');
  assert.match(js, /TgClient\.me/);
  assert.match(js, /TgClient\.fetch\('api\/probe'/);
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write|eval\(/.test(js), 'server text is never parsed as HTML');
  assert.ok(!/localStorage|sessionStorage|document\.cookie/.test(js));
  assert.ok(!/https?:\/\//.test(js), 'the page has no address of its own');
});

test('source: no address, file or variable comes from the request or the environment; nothing prints a result or an error text', () => {
  const probeSrc = readFileSync(join(GAME, 'probe.js'), 'utf8');
  const handlerSrc = readFileSync(join(GAME, 'handler.js'), 'utf8');
  const serverSrc = readFileSync(join(GAME, 'server.js'), 'utf8');
  assert.ok(!/process\.env\./.test(probeSrc) && !/process\.env\./.test(handlerSrc), 'only server.js reads process.env (PORT)');
  assert.ok(!/process\.env\[/.test(probeSrc + handlerSrc + serverSrc));
  assert.ok(!/req\.(url|headers|query)/.test(probeSrc), 'probe.js knows nothing about the request');
  assert.ok(!/JSON\.parse\(raw|readJson/.test(handlerSrc), 'the body is read and dropped');
  assert.ok(!/console\.\w+\([^)]*(err\.message|err\.stack|body|result)/.test(probeSrc + handlerSrc), 'no log of messages, bodies or results');
  const hosts = [...probeSrc.matchAll(/https?:\/\/([a-z0-9.-]+)/g)].map((m) => m[1]).filter((h) => !/^(www\.)?w3\.org$/.test(h));
  assert.deepEqual([...new Set(hosts)].sort(), ['169.254.169.254', 'example.com']);
});

test('server.js starts as its own process: health 200, 403 without context, 403 for a student (no outbound attempt)', async () => {
  const { createServer: net } = await import('node:net');
  const port = await new Promise((ok) => { const s = net(); s.listen(0, '127.0.0.1', () => { const { port: p } = s.address(); s.close(() => ok(p)); }); });
  const child = spawn(process.execPath, ['server.js'], { cwd: dir, env: { PORT: String(port), NODE_ENV: 'production', THINKGROW_RUNTIME_ISOLATION: '1', ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}) }, stdio: 'ignore' });
  cleanups.push(async () => { if (child.exitCode === null && child.signalCode === null) { child.kill(); await new Promise((r) => child.once('exit', r)); } });
  const base = `http://127.0.0.1:${port}`;
  await waitUntil(async () => (await http(`${base}/api/health`)).status === 200, { message: 'game health', timeout: 30000 });
  assert.equal((await http(`${base}/api/probe`, { method: 'POST', body: {} })).status, 403);
  assert.equal((await http(`${base}/api/probe`, { method: 'POST', headers: ctxHeader('student'), body: {} })).status, 403);
  assert.equal((await http(`${base}/`, { headers: ctxHeader('teacher') })).status, 200);
  assert.equal((await http(`${base}/tg-client.js`, { headers: ctxHeader('teacher') })).status, 200);
});
