// Feed the packaged _example to the app's own inspect_server_package (Python) when the app repo
// is next to this one (or THINKGROW_APP_REPO). Skipped when the app repo or python is missing.
//
// While the app's GAME-V1 is not merged, the app refuses timeout_seconds above 300 and
// max_concurrency above 100. Those two are the only reasons accepted here for a first rejection;
// the zip is then checked again with the two values lowered and must pass.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { buildServerPackage } from '../../tools/lib/server-build.js';
import { readZip, writeZip } from '../../tools/lib/zip.js';
import { ROOT } from './helpers.js';

const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP = candidates.find((p) => existsSync(join(p, 'cloud', 'server_game_package.py')));
const PYTHON = process.env.PYTHON || 'python';
const hasPython = APP ? spawnSync(PYTHON, ['-I', '--version']).status === 0 : false;
const skip = !APP ? 'app repo not found (set THINKGROW_APP_REPO)' : !hasPython ? 'python not found' : false;
// The app learned permissions.content_sharing in its GAME-S2. An app checkout from before that
// (for example the main checkout next to this repo) cannot be asked about it.
const appKnowsSharing = APP ? readFileSync(join(APP, 'cloud', 'server_game_package.py'), 'utf8').includes('content_sharing') : false;
const skipSharing = skip || (appKnowsSharing ? false : 'this app checkout is from before GAME-S2 (no permissions.content_sharing)');

const CODE = `
import sys, json
sys.path.insert(0, sys.argv[1])
from cloud.server_game_package import inspect_server_package
try:
    r = inspect_server_package(sys.stdin.buffer.read())
    out = {k: r[k] for k in ('valid', 'reasons', 'warnings', 'file_count', 'manifest')}
except Exception as exc:  # IdentityError and friends: report as a rejection
    out = {'valid': False, 'reasons': [str(exc)], 'warnings': [], 'file_count': 0, 'manifest': None}
print(json.dumps(out))
`;

function inspectWithApp(zip) {
  const run = spawnSync(PYTHON, ['-I', '-c', CODE, APP], { input: zip, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  assert.equal(run.status, 0, String(run.stderr));
  return JSON.parse(run.stdout.toString('utf8'));
}

test('app inspect_server_package accepts the _example zip (only the GAME-V1 limits may differ)', { skip }, (t) => {
  const built = buildServerPackage(join(ROOT, 'server-games', '_example'));
  assert.equal(built.ok, true, built.errors.join('\n'));
  const first = inspectWithApp(built.zip);
  if (first.valid) {
    t.diagnostic('the app accepted the zip as it is');
  } else {
    t.diagnostic(`first answer of the app (expected until app GAME-V1 merges): ${first.reasons.join(' | ')}`);
    assert.ok(first.reasons.every((r) => /timeout_seconds|max_concurrency/.test(r)), `unexpected reasons: ${first.reasons.join('\n')}`);
    const entries = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
    const manifest = JSON.parse(entries.find((e) => e.path === 'manifest.json').data.toString('utf8'));
    manifest.resources.timeout_seconds = 300;
    manifest.resources.max_concurrency = Math.min(manifest.resources.max_concurrency, 100);
    entries.find((e) => e.path === 'manifest.json').data = Buffer.from(JSON.stringify(manifest));
    const second = inspectWithApp(writeZip(entries));
    assert.equal(second.valid, true, `the app still refuses: ${second.reasons.join('\n')}`);
    first.manifest = second.manifest;
  }
  const m = first.manifest;
  assert.ok(m, 'the app normalised the manifest');
  assert.equal(m.runtime.engine, 'node:22');
  assert.equal(m.runtime.entrypoint, 'node server.js');
  assert.equal(m.runtime.port, 8080);
  assert.equal(m.runtime.health_path, '/api/health');
  assert.equal(m.resources.max_instances, 1);
  assert.equal(m.permissions.network_egress, 'none');
  assert.deepEqual(m.transports, ['http', 'sse', 'websocket']);
  // What the app does not know yet (GAME-V1/V3/V5): reported, not asserted.
  t.diagnostic(`app-normalised keys: ${Object.keys(m).join(', ')}; permissions: ${JSON.stringify(m.permissions)}; ui kept: ${'ui' in m}`);
});

test('app inspect_server_package rejects what our inspection rejects (spot checks)', { skip }, () => {
  const built = buildServerPackage(join(ROOT, 'server-games', '_example'));
  const entries = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
  const rejects = (extra, pattern) => {
    const r = inspectWithApp(writeZip([...entries, ...extra]));
    assert.equal(r.valid, false);
    assert.match(r.reasons.join('\n'), pattern);
  };
  rejects([{ path: 'run.bat', data: Buffer.from('x') }], /금지된/);
  rejects([{ path: '.env', data: Buffer.from('A=1') }], /민감/);
  rejects([{ path: 'x.txt', data: Buffer.from(`${'AK'}${'IA'}ABCDEFGHIJKLMNOP`) }], /AWS_ACCESS_KEY/);
  rejects([{ path: 'a/../b.js', data: Buffer.from('x') }], /경로 순회/);
  const noLock = writeZip(entries.filter((e) => e.path !== 'package-lock.json'));
  assert.match(inspectWithApp(noLock).reasons.join('\n'), /package-lock\.json/);
});

test('app inspect_server_package keeps permissions.content_sharing and rejects a bad list (GAME-S3)', { skip: skipSharing }, () => {
  const built = buildServerPackage(join(ROOT, 'server-games', 'tg-edu-runner-3d'));
  assert.equal(built.ok, true, built.errors.join('\n'));
  assert.deepEqual(built.manifest.permissions.content_sharing, ['question_set']);
  const withManifest = (change) => {
    const entries = readZip(built.zip).map((e) => ({ path: e.path, data: e.data }));
    const slot = entries.find((e) => e.path === 'manifest.json');
    const manifest = JSON.parse(slot.data.toString('utf8'));
    // Until the app's GAME-V1 is merged it refuses the two realtime limits (see the top of this file).
    manifest.resources.timeout_seconds = Math.min(manifest.resources.timeout_seconds, 300);
    manifest.resources.max_concurrency = Math.min(manifest.resources.max_concurrency, 100);
    change(manifest);
    slot.data = Buffer.from(JSON.stringify(manifest));
    return inspectWithApp(writeZip(entries));
  };
  const good = withManifest(() => {});
  assert.equal(good.valid, true, good.reasons.join('\n'));
  assert.deepEqual(good.manifest.permissions.content_sharing, ['question_set']);
  const bad = withManifest((m) => { m.permissions.content_sharing = ['Question', 'Question']; });
  assert.equal(bad.valid, false);
  assert.match(bad.reasons.join('\n'), /content_sharing/);
});
