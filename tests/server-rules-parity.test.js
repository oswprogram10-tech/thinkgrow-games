// tools/lib/server-rules.js must match the app's server-game package rules. This reads the
// app repo when it is checked out next to this one (or at THINKGROW_APP_REPO) and is skipped
// otherwise, like tests/rules-parity.test.js.
//
// Two limits are left out of the comparison on purpose, until the app's GAME-V1 is merged:
//   resources.timeout_seconds  app: 1..300 always; here: 3600 when transports has websocket/wss/sse
//   resources.max_concurrency  app: 1..100;         here: 1..250
// ("앱 V1 병합 뒤 맞춰짐"). When the app code already says 3600 / 250, the check for them turns on by itself.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as rules from '../tools/lib/server-rules.js';
import { ROOT } from './helpers.js';

const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = candidates.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')) && existsSync(join(p, 'cloud', 'server_game_build.py')));
const skip = APP ? false : 'app repo not found (set THINKGROW_APP_REPO)';
const read = (rel) => readFileSync(join(APP, rel), 'utf8').replace(/\r\n/g, '\n');

function pySet(source, name) {
  const m = source.match(new RegExp(`^${name}\\s*=\\s*(?:frozenset\\()?\\{([^}]*)\\}`, 'm'));
  assert.ok(m, `${name} not found in the app code`);
  return new Set([...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
}
const sorted = (set) => [...set].sort();

test('server rules: extension, device-name, reserved-id, sensitive-name, engine, transport and role lists match the app', { skip }, () => {
  const src = read('cloud/server_game_package.py');
  assert.deepEqual(sorted(rules.PROHIBITED_EXTENSIONS), sorted(pySet(src, 'PROHIBITED_EXTENSIONS')));
  assert.deepEqual(sorted(rules.WINDOWS_DEVICE_NAMES), sorted(pySet(src, 'WINDOWS_DEVICE_NAMES')));
  assert.deepEqual(sorted(rules.RESERVED_MODULE_IDS), sorted(pySet(src, 'RESERVED_MODULE_IDS')));
  assert.deepEqual(sorted(rules.SENSITIVE_FILENAMES), sorted(pySet(src, 'SENSITIVE_FILENAMES')));
  assert.deepEqual(sorted(rules.ALLOWED_ENGINES), sorted(pySet(src, 'ALLOWED_SERVER_ENGINES')));
  assert.deepEqual(sorted(rules.ALLOWED_TRANSPORTS), sorted(pySet(src, 'ALLOWED_TRANSPORTS')));
  assert.deepEqual(sorted(rules.ALLOWED_ROLES), sorted(pySet(src, 'ALLOWED_ROLES')));
  assert.deepEqual(sorted(rules.SUPPORTED_RUNTIMES), sorted(pySet(src, 'SUPPORTED_SERVER_RUNTIMES')));
  assert.ok(src.includes(`MODULE_ID_REGEX = re.compile(r"${rules.MODULE_ID_REGEX.source}")`), 'module id regex');
  assert.ok(src.includes(`SEMVER_REGEX = re.compile(r"${rules.SEMVER_REGEX.source}")`), 'semver regex');
  assert.equal(rules.MAX_ENTRYPOINT_TOKENS, Number(/MAX_ENTRYPOINT_TOKENS = (\d+)/.exec(src)[1]));
  for (const re of rules.NODE_ENTRY_PATTERNS) assert.ok(src.includes(`re.compile(r"${re.source}")`), `node entry pattern ${re.source}`);
  assert.equal([...rules.SHELL_METACHARACTERS].join(''), '&|;><$`\\\r\n\0(){}[]');
  assert.ok(src.includes('SHELL_METACHRACTERS = set("&|;><$`\\\\\\r\\n\\0(){}[]")'), 'shell metacharacters');
});

test('server rules: size and count limits match the app', { skip }, () => {
  const src = read('cloud/server_game_package.py');
  assert.equal(rules.MAX_ZIP_BYTES, 16 * 1024 * 1024);
  assert.ok(src.includes('MAX_SERVER_PACKAGE_BYTES = 16 * 1024 * 1024'));
  assert.equal(rules.MAX_UNPACKED_BYTES, 100 * 1024 * 1024);
  assert.ok(src.includes('MAX_SERVER_UNPACKED_BYTES = 100 * 1024 * 1024'));
  assert.equal(rules.MAX_FILE_COUNT, 500);
  assert.ok(src.includes('MAX_SERVER_FILE_COUNT = 500'));
  assert.equal(rules.MAX_ZIP_BOMB_RATIO, 10);
  assert.ok(src.includes('MAX_ZIP_BOMB_RATIO = 10.0'));
  assert.equal(rules.ZIP_BOMB_MIN_UNPACKED, 10 * 1024 * 1024);
  assert.ok(src.includes('total_unpacked_size > 10 * 1024 * 1024'), 'the bomb check only applies above 10MiB');
});

test('server rules: secret patterns match the app', { skip }, () => {
  const src = read('cloud/server_game_package.py');
  const block = src.slice(src.indexOf('SECRET_SCAN_PATTERNS = ['), src.indexOf(']\n', src.indexOf('SECRET_SCAN_PATTERNS = [')));
  const labels = [...block.matchAll(/\("([A-Z_]+)", re\.compile\((r?)(["'])(.*)\3\)\)/g)];
  assert.equal(labels.length, rules.SECRET_SCAN_PATTERNS.length);
  for (const [label, re] of rules.SECRET_SCAN_PATTERNS) {
    const hit = labels.find((m) => m[1] === label);
    assert.ok(hit, `${label} exists in the app`);
    assert.equal(hit[4], re.source.replace(/\\\//g, '/'), `${label} pattern`);
  }
});

test('server rules: resource caps match the app (timeout and concurrency only once the app has GAME-V1)', { skip }, () => {
  const src = read('cloud/server_game_package.py');
  assert.ok(src.includes('"max_instances"), 1, 1, 2'), 'instances 1..2 in the app (we force 1)');
  assert.ok(src.includes('return False, val_str, f"메모리 한도({val_str})는 최소 512Mi'));
  assert.ok(src.includes('mib > 1024'));
  // The app before GAME-V1 wrote the caps inline (300 / 100): nothing to compare yet.
  const oldTimeout = /resources\.get\("timeout_seconds"\), 300, 1, (\d+)/.exec(src)?.[1];
  const oldConcurrency = /resources\.get\("max_concurrency"\), 80, 1, (\d+)/.exec(src)?.[1];
  if (oldTimeout === '300' && oldConcurrency === '100') return;
  // GAME-V1 moved them into named constants.
  const constant = (name) => Number(new RegExp('^' + name + ' = ([0-9]+)[ \\t]*$', 'm').exec(src)?.[1]);
  assert.equal(rules.MAX_CONCURRENCY, constant('MAX_CONCURRENCY'), 'MAX_CONCURRENCY');
  assert.equal(rules.MAX_TIMEOUT_PLAIN_SECONDS, constant('MAX_TIMEOUT_SECONDS'), 'MAX_TIMEOUT_SECONDS');
  assert.equal(rules.MAX_TIMEOUT_REALTIME_SECONDS, constant('MAX_REALTIME_TIMEOUT_SECONDS'), 'MAX_REALTIME_TIMEOUT_SECONDS');
  assert.equal(rules.MAX_TIMEOUT_SSE_SECONDS, constant('MAX_SSE_TIMEOUT_SECONDS'), 'MAX_SSE_TIMEOUT_SECONDS');
  assert.ok(src.includes('if "sse" in names:\n        return MAX_SSE_TIMEOUT_SECONDS'), 'the app gives any SSE game the SSE cap');
  const realtime = /^REALTIME_TRANSPORTS = \{([^}]*)\}/m.exec(src);
  assert.ok(realtime, 'REALTIME_TRANSPORTS found in the app');
  assert.deepEqual([...realtime[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort(), ['sse', 'websocket', 'wss']);
});

test('server rules: the lockfile registry rule matches the app build step', { skip }, () => {
  const src = read('cloud/server_game_build.py');
  assert.ok(src.includes('parsed.hostname != "registry.npmjs.org"'));
  assert.ok(src.includes('parsed.scheme != "https"'));
  assert.ok(src.includes('parsed.username or parsed.password or parsed.port or parsed.query or parsed.fragment'));
  assert.ok(src.includes('"npm-shrinkwrap.json", "package-lock.json"'));
  assert.deepEqual(rules.NODE_LOCKFILES.slice().sort(), ['npm-shrinkwrap.json', 'package-lock.json']);
});
