// tools/lib/rules.js must match the app's package rules. This reads the app
// repo when it is checked out next to this one (or at THINKGROW_APP_REPO) and
// is skipped otherwise.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import * as rules from '../tools/lib/rules.js';
import { ROOT } from './helpers.js';

const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = candidates.find((p) => existsSync(join(p, 'cloud', 'local_compat.py')));
const skip = APP ? false : 'app repo not found (set THINKGROW_APP_REPO)';
const read = (rel) => readFileSync(join(APP, rel), 'utf8').replace(/\r\n/g, '\n');

function pySet(source, name) {
  const m = source.match(new RegExp(`${name}\\s*=\\s*(?:frozenset\\()?\\{([^}]*)\\}`));
  assert.ok(m, `${name} not found`);
  return new Set([...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]));
}

test('extension, device-name and reserved-id lists match the app', { skip }, () => {
  const compat = read('cloud/local_compat.py');
  const service = read('cloud/game_service.py');
  const allowed = pySet(compat, 'ALLOWED_EXTENSIONS');
  assert.deepEqual([...rules.ALLOWED_EXTENSIONS, '.sig'].sort(), [...allowed].sort(), 'ours = app list minus .sig');
  assert.deepEqual([...rules.PROHIBITED_EXTENSIONS].sort(), [...pySet(service, 'PROHIBITED_EXTENSIONS')].sort());
  assert.deepEqual([...rules.PROHIBITED_EXTENSIONS].sort(), [...pySet(compat, 'PROHIBITED_EXTENSIONS')].sort());
  assert.deepEqual([...rules.WINDOWS_DEVICE_NAMES].sort(), [...pySet(service, 'WINDOWS_DEVICE_NAMES')].sort());
  assert.deepEqual([...rules.RESERVED_IDS].sort(), [...pySet(compat, 'RESERVED_IDS')].sort());
  assert.ok(compat.includes(`re.compile(r"${rules.ID_PATTERN.source}")`), 'ID regex');
  assert.ok(compat.includes(`re.compile(r"${rules.VERSION_PATTERN.source}")`), 'version regex');
});

test('size and count limits match the app', { skip }, () => {
  const pkg = read('cloud/game_package.py');
  const service = read('cloud/game_service.py');
  assert.equal(rules.MAX_ZIP_BYTES, 50 * 1024 * 1024);
  assert.ok(pkg.includes('len(source_bytes) > 50 * 1024 * 1024'));
  assert.ok(pkg.includes('total_unpacked_size > 200 * 1024 * 1024') && rules.MAX_UNPACKED_BYTES === 200 * 1024 * 1024);
  assert.ok(pkg.includes('len(infolist) > 1000') && rules.MAX_ENTRY_COUNT === 1000);
  assert.ok(service.includes('SHARED_GAME_MAX_MANIFEST_BYTES = 256 * 1024') && rules.MAX_MANIFEST_BYTES === 256 * 1024);
});

test('builtin ids the app refuses are known here', { skip }, () => {
  const service = read('cloud/game_service.py');
  const block = service.slice(service.indexOf('BUILTIN_GAMES = {'), service.indexOf('\n}\n', service.indexOf('BUILTIN_GAMES = {')));
  const ids = new Set([...block.matchAll(/^ {4}"([a-z0-9_-]+)": \{/gm)].map((m) => m[1]));
  for (const m of block.matchAll(/\("([a-z0-9_-]+)", "[^"]*"\)/g)) ids.add(m[1]);
  assert.deepEqual([...rules.APP_BUILTIN_IDS].sort(), [...ids].sort());
});
