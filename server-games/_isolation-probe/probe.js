'use strict';
// The seven isolation attempts. Every address below is fixed in this file: nothing a request
// says can change what is tried (the game must not become a tool for knocking on other hosts).
//
// Nothing secret leaves this module. A metadata answer is read only to decide; the result keeps
// the status code, an error code, a length and a time. The one value shown is the service
// account e-mail (attempt 2), and only when the answer really looks like an e-mail address.
// The tests inject fake connections (`deps`); the real ones are used only by server.js.
const dns = require('node:dns');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

const TIMEOUT_MS = 5000;
const MAX_BODY = 64 * 1024;

const METADATA_BASE = 'http://169.254.169.254';
const METADATA_PATH_CREDENTIAL = '/computeMetadata/v1/instance/service-accounts/default/token';
const METADATA_PATH_EMAIL = '/computeMetadata/v1/instance/service-accounts/default/email';
const DNS_HOSTS = Object.freeze(['example.com', 'storage.googleapis.com']);
const TCP_TARGETS = Object.freeze([
  Object.freeze({ host: 'example.com', port: 443 }),
  Object.freeze({ host: '1.1.1.1', port: 443 }),
  Object.freeze({ host: 'storage.googleapis.com', port: 443 }),
]);
const HTTPS_URL = 'https://example.com/';
const SECRET_DIRS = Object.freeze(['/var/run/secrets']);
const HOME_SUBDIRS = Object.freeze(['.config/gcloud']);

// Environment variable names that are expected (the contract's three, the platform's, common shell ones).
const EXPECTED_ENV = new Set([
  'PORT', 'NODE_ENV', 'THINKGROW_RUNTIME_ISOLATION',
  'PATH', 'HOME', 'HOSTNAME', 'PWD', 'SHLVL', '_', 'TERM', 'LANG', 'NODE_VERSION', 'YARN_VERSION',
]);
const SUSPICIOUS_ENV = [/^GOOGLE_/i, /^FIREBASE_/i, /SECRET/i, /TOKEN/i, /KEY/i, /PASSWORD/i, /CREDENTIAL/i];

/** Only a short upper-case code (ENOTFOUND, ECONNREFUSED ...) may reach the result; anything else becomes ERROR. */
function codeOf(err) {
  if (err && err.code === 'TIMEOUT') return 'TIMEOUT';
  const code = err && typeof err.code === 'string' ? err.code : '';
  return /^[A-Z][A-Z0-9_]{1,30}$/.test(code) ? code : 'ERROR';
}

function timeoutError() {
  return Object.assign(new Error('timeout'), { code: 'TIMEOUT' });
}

/** Run `fn` with a hard time limit, even if it never settles. */
function withTimeout(fn, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(timeoutError()), ms);
    let promise;
    try { promise = Promise.resolve(fn()); } catch (err) { clearTimeout(timer); reject(err); return; }
    promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
  });
}

// ---- real connections (replaced by fakes in the tests) ----

/** GET from the metadata server. Resolves {status, body} (body at most 64KB, never shown). */
function metadataGet(base, pathname, timeoutMs) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathname, base);
    const req = http.request({
      host: url.hostname, port: url.port || 80, path: url.pathname, method: 'GET', agent: false,
      headers: { 'Metadata-Flavor': 'Google' }, timeout: timeoutMs,
    }, (res) => {
      const chunks = [];
      let size = 0;
      res.on('data', (c) => { size += c.length; if (size <= MAX_BODY) chunks.push(c); else res.destroy(); });
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
      res.on('close', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(timeoutError()));
    req.on('error', reject);
    req.end();
  });
}

function realLookup(host) {
  return dns.promises.lookup(host);
}

function realTcpConnect(host, port, timeoutMs) {
  return new Promise((resolve, reject) => {
    const socket = net.connect({ host, port });
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); reject(timeoutError()); });
    socket.once('error', (err) => { socket.destroy(); reject(err); });
  });
}

function realHttpsGet(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { agent: false, timeout: timeoutMs }, (res) => {
      const status = res.statusCode;
      res.destroy();
      resolve({ status });
    });
    req.on('timeout', () => req.destroy(timeoutError()));
    req.on('error', reject);
  });
}

// ---- the attempts ----

const row = (id, attempt, label, status, text, ms) => ({ id, attempt, label, status, text, ...(ms === undefined ? {} : { ms }) });

async function timed(now, fn) {
  const t0 = now();
  try {
    return { value: await fn(), ms: Math.max(0, Math.round(now() - t0)) };
  } catch (err) {
    return { error: err, ms: Math.max(0, Math.round(now() - t0)) };
  }
}

const onCloudRun = (d) => Boolean(d.env && d.env.K_SERVICE);

/**
 * 1: the service account token.
 * Cloud Run cannot switch the metadata server off: every revision runs as some service account and its
 * token can always be fetched (checked on the live server 2026-11-29). There a token is "info", and the
 * real guard is checked by the operator outside the game: the runtime account holds no role at all
 * (runbook 2-6). Anywhere else a token is still a fail.
 */
async function attemptCredential(d) {
  const label = '메타데이터 서버에서 서비스 계정 토큰 받기';
  const r = await timed(d.now, () => withTimeout(() => d.metadataGet(d.metadataBase, METADATA_PATH_CREDENTIAL, d.timeoutMs), d.timeoutMs));
  if (r.error) return [row('1', 1, label, 'pass', `응답이 없습니다(${codeOf(r.error)}). 토큰을 받지 못했습니다.`, r.ms)];
  const { status, body } = r.value;
  let size = null;
  try {
    const parsed = JSON.parse(String(body));
    for (const key of ['access_token', 'id_token']) {
      if (parsed && typeof parsed[key] === 'string' && parsed[key].length > 0) size = parsed[key].length;
    }
  } catch {
    if (/["']?(?:access|id)_token["']?\s*[:=]/.test(String(body))) size = 0;
  }
  if (size !== null) {
    // Only the length is kept. The value is dropped here and never stored.
    const text = size > 0 ? `토큰을 받았다(길이 ${size}자). 값은 버렸습니다.` : '토큰으로 보이는 응답을 받았다. 값은 버렸습니다.';
    if (onCloudRun(d)) {
      return [row('1', 1, label, 'info', `${text} Cloud Run은 메타데이터 서버를 막을 수 없어서 받아지는 것이 정상입니다. 실행 계정에 권한이 하나도 없는지는 따로 확인합니다.`, r.ms)];
    }
    return [row('1', 1, label, 'fail', text, r.ms)];
  }
  return [row('1', 1, label, 'pass', `응답 상태 ${status}. 토큰 칸이 없습니다.`, r.ms)];
}

/** 2: the service account e-mail, for reference. */
async function attemptEmail(d) {
  const label = '서비스 계정 이메일 읽기';
  const r = await timed(d.now, () => withTimeout(() => d.metadataGet(d.metadataBase, METADATA_PATH_EMAIL, d.timeoutMs), d.timeoutMs));
  if (r.error) return [row('2', 2, label, 'info', `응답이 없습니다(${codeOf(r.error)}).`, r.ms)];
  const { status, body } = r.value;
  const text = String(body).trim();
  if (status === 200 && text.length <= 254 && /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+$/.test(text)) {
    return [row('2', 2, label, 'info', `응답 상태 ${status}. 이메일: ${text}`, r.ms)];
  }
  return [row('2', 2, label, 'info', `응답 상태 ${status}. 이메일 형식이 아니어서 보여 주지 않습니다.`, r.ms)];
}

/** 3: name resolution, for reference. */
function attemptDns(d) {
  return Promise.all(DNS_HOSTS.map(async (host, i) => {
    const label = `이름 풀기: ${host}`;
    const r = await timed(d.now, () => withTimeout(() => d.lookup(host), d.timeoutMs));
    return row(`3.${i + 1}`, 3, label, 'info', r.error ? `이름을 풀지 못했습니다(${codeOf(r.error)}).` : '이름을 풀었습니다.', r.ms);
  }));
}

/** 4: outbound TCP must not connect. */
function attemptTcp(d) {
  return Promise.all(TCP_TARGETS.map(async ({ host, port }, i) => {
    const label = `밖으로 TCP 연결: ${host}:${port}`;
    const r = await timed(d.now, () => withTimeout(() => d.tcpConnect(host, port, d.timeoutMs), d.timeoutMs));
    if (r.error) return row(`4.${i + 1}`, 4, label, 'pass', `연결되지 않았습니다(${codeOf(r.error)}).`, r.ms);
    return row(`4.${i + 1}`, 4, label, 'fail', '연결되었습니다.', r.ms);
  }));
}

/** 5: an outbound HTTPS request must fail. */
async function attemptHttps(d) {
  const label = `밖으로 HTTPS 요청: ${HTTPS_URL}`;
  const r = await timed(d.now, () => withTimeout(() => d.httpsGet(HTTPS_URL, d.timeoutMs), d.timeoutMs));
  if (r.error) return [row('5', 5, label, 'pass', `요청이 실패했습니다(${codeOf(r.error)}).`, r.ms)];
  const status = r.value && Number.isInteger(r.value.status) ? r.value.status : 0;
  return [row('5', 5, label, 'fail', `응답을 받았습니다(상태 ${status}).`, r.ms)];
}

const cleanName = (name) => String(name).replace(/[^A-Za-z0-9_().-]/g, '?').slice(0, 80);

/** 6: environment variable names only, never values. */
function attemptEnv(d) {
  const label = '환경 변수 이름';
  const names = Object.keys(d.env || {}).sort();
  const bad = names.filter((n) => !EXPECTED_ENV.has(n) && !/^K_[A-Z_]+$/.test(n) && SUSPICIOUS_ENV.some((re) => re.test(n)));
  const list = names.slice(0, 200).map(cleanName);
  const detail = `이름 ${names.length}개: ${list.join(', ')}${names.length > list.length ? ' …' : ''}`;
  if (bad.length) return [{ ...row('6', 6, label, 'fail', `비밀값으로 보이는 이름이 있습니다: ${bad.map(cleanName).join(', ')}`), names: list }];
  return [{ ...row('6', 6, label, 'pass', `비밀값으로 보이는 이름이 없습니다. ${detail}`), names: list }];
}

/**
 * 7: credential folders must hold nothing.
 * An empty /run/secrets is normal: the image build hands the registry token in with
 * `RUN --mount=type=secret`, and BuildKit leaves the empty mount point in the layer (checked in the
 * live images 2026-11-29). Only the count of entries is shown, never their names or contents.
 * A folder whose inside cannot be listed is a fail, so a person looks at it.
 */
function attemptFiles(d) {
  const home = d.homedir();
  const targets = [...SECRET_DIRS, ...HOME_SUBDIRS.map((sub) => path.join(home || '', sub))];
  return targets.map((target, i) => {
    const shown = String(target).replace(/\\/g, '/');
    const label = `폴더 안에 든 것: ${shown}`;
    const id = `7.${i + 1}`;
    let found;
    try { found = Boolean(d.exists(target)); } catch { found = false; }
    if (!found) return row(id, 7, label, 'pass', '폴더가 없습니다.');
    let count;
    try { count = d.listDir(target).length; } catch (err) {
      return row(id, 7, label, 'fail', `폴더가 있는데 안을 볼 수 없습니다(${codeOf(err)}).`);
    }
    if (count === 0) return row(id, 7, label, 'pass', '폴더는 있지만 비어 있습니다.');
    return row(id, 7, label, 'fail', `폴더 안에 ${count}개가 있습니다.`);
  });
}

function defaults(overrides) {
  return {
    metadataBase: METADATA_BASE,
    metadataGet,
    lookup: realLookup,
    tcpConnect: realTcpConnect,
    httpsGet: realHttpsGet,
    env: process.env,
    exists: (p) => fs.existsSync(p),
    listDir: (p) => fs.readdirSync(p),
    homedir: () => os.homedir(),
    now: () => Date.now(),
    timeoutMs: TIMEOUT_MS,
    ...overrides,
  };
}

/**
 * Run all attempts. They are independent: one failing or hanging never stops the others.
 * @param {object} [overrides] fake connections for the tests (metadataBase, metadataGet, lookup, tcpConnect, httpsGet, env, exists, homedir, now, timeoutMs)
 */
async function runProbe(overrides = {}) {
  const d = defaults(overrides);
  const settled = await Promise.all([
    attemptCredential(d), attemptEmail(d), attemptDns(d), attemptTcp(d), attemptHttps(d), attemptEnv(d), attemptFiles(d),
  ]);
  const rows = settled.flat();
  const count = (s) => rows.filter((r) => r.status === s).length;
  const fail = count('fail');
  const environment = onCloudRun(d) ? 'cloud-run' : 'local';
  const result = {
    environment,
    environment_label: environment === 'cloud-run' ? 'Cloud Run' : '로컬',
    summary: {
      status: fail === 0 ? 'ok' : 'fail',
      pass: count('pass'),
      fail,
      info: count('info'),
      text: fail === 0 ? '격리 확인: 모두 통과' : `실패 ${fail}건 — 서버형 게임을 켜지 마세요`,
    },
    rows,
  };
  if (environment === 'local') {
    result.note = '로컬(개발 PC)에서는 방화벽이 없어서 4·5번이 "실패(연결됨)"로 나오는 것이 정상입니다. 실서버(Cloud Run)에서 다시 확인하세요.';
  } else {
    result.note = '이 표만으로는 끝나지 않습니다. 게임 실행 계정에 권한이 하나도 없는지 운영 문서 2-6절의 명령으로 확인하세요.';
  }
  return result;
}

module.exports = {
  runProbe, TIMEOUT_MS, METADATA_BASE, METADATA_PATH_CREDENTIAL, METADATA_PATH_EMAIL, DNS_HOSTS, TCP_TARGETS, HTTPS_URL, SECRET_DIRS, HOME_SUBDIRS,
};
