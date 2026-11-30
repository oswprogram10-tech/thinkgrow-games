import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { buildServerPackage, normalizeGameJson, serverManifest, syncKit } from '../../tools/lib/server-build.js';
import {
  checkManifestSchema, inspectServerZip, lockfileProblems, MAX_FILE_COUNT, MAX_ZIP_BYTES, timeoutCap, validateServerManifest,
} from '../../tools/lib/server-rules.js';
import { readZip, writeZip } from '../../tools/lib/zip.js';
import { ROOT } from './helpers.js';

const EXAMPLE = join(ROOT, 'server-games', '_example');

/** Copy _example to a temp folder (name starts with "_": the folder = id rule is skipped), apply edits. */
function tempGame(edit = () => {}) {
  const base = mkdtempSync(join(tmpdir(), 'tg-sgame-'));
  const dir = join(base, '_game');
  cpSync(EXAMPLE, dir, { recursive: true, filter: (src) => !/[\\/]kit$/.test(src) });
  const api = {
    dir,
    read: (rel) => readFileSync(join(dir, rel), 'utf8'),
    write: (rel, text) => { mkdirSync(dirname(join(dir, rel)), { recursive: true }); writeFileSync(join(dir, rel), text); },
    game: (fn) => { const g = JSON.parse(readFileSync(join(dir, 'game.json'), 'utf8')); fn(g); writeFileSync(join(dir, 'game.json'), JSON.stringify(g, null, 2)); },
    remove: (rel) => rmSync(join(dir, rel), { recursive: true, force: true }),
    cleanup: () => rmSync(base, { recursive: true, force: true }),
  };
  edit(api);
  return api;
}

function failsWith(edit, pattern) {
  const g = tempGame(edit);
  try {
    const r = buildServerPackage(g.dir);
    assert.equal(r.ok, false, 'should fail');
    assert.ok(r.errors.some((e) => pattern.test(e)), `expected ${pattern}, got:\n${r.errors.join('\n')}`);
  } finally { g.cleanup(); }
}

test('package: _example builds, passes the inspection, has the expected layout', () => {
  const r = buildServerPackage(EXAMPLE);
  assert.equal(r.ok, true, r.errors.join('\n'));
  assert.equal(r.fileName, 'tg-server-example-1.0.0.zip');
  const check = inspectServerZip(r.zip);
  assert.equal(check.valid, true, check.reasons.join('\n'));
  for (const root of ['manifest.json', 'package.json', 'package-lock.json', 'server.js', 'public/index.html', 'kit/context.js', 'kit/rooms.js', 'kit/state.js', 'kit/static.js', 'kit/ws.js', 'kit/client/tg-client.js', 'kit/package.json']) {
    assert.ok(r.files.includes(root), `zip has ${root}`);
  }
  assert.ok(!r.files.includes('game.json'), 'game.json becomes manifest.json');
  assert.deepEqual(r.manifest.runtime, { type: 'node_server', engine: 'node:22', entrypoint: 'node server.js', port: 8080, health_path: '/api/health' });
  assert.equal(r.manifest.lockfile, 'package-lock.json');
  assert.equal(r.manifest.resources.max_instances, 1);
  assert.equal(r.manifest.permissions.network_egress, 'none');
  assert.deepEqual(r.manifest.permissions.allowed_roles, ['teacher', 'student']);
  assert.equal(r.manifest.permissions.identity, 'display_name');
  assert.deepEqual(r.manifest.transports, ['http', 'sse', 'websocket']);
  assert.equal(r.manifest.storage.persists_data, true);
  assert.deepEqual(checkManifestSchema(r.manifest), []);
});

test('package: the same input gives the same zip, byte for byte', () => {
  const a = buildServerPackage(EXAMPLE);
  const b = buildServerPackage(EXAMPLE);
  assert.equal(a.sha256, b.sha256);
  assert.ok(a.zip.equals(b.zip));
  // a copy in another folder with other timestamps gives the same bytes too
  const g = tempGame();
  try {
    assert.equal(buildServerPackage(g.dir).sha256, a.sha256);
  } finally { g.cleanup(); }
});

test('package: a game folder kit/ is ignored (it is generated), node_modules and .git are skipped', () => {
  const g = tempGame((x) => {
    x.write('kit/context.js', 'throw new Error("stale copy")');
    x.write('node_modules/x/index.js', '1');
    x.write('.git/config', 'secret-looking');
  });
  try {
    const r = buildServerPackage(g.dir);
    assert.equal(r.ok, true, r.errors.join('\n'));
    const kit = readZip(r.zip).find((e) => e.path === 'kit/context.js');
    assert.ok(!kit.data.toString().includes('stale copy'));
    assert.ok(!r.files.some((f) => f.startsWith('node_modules/') || f.startsWith('.git/')));
  } finally { g.cleanup(); }
});

test('package: syncKit copies server-kit into the game folder (dev, node server.js)', () => {
  const g = tempGame();
  try {
    const target = syncKit(g.dir);
    assert.ok(existsSync(join(target, 'context.js')));
    assert.ok(existsSync(join(target, 'client', 'tg-client.js')));
    const run = spawnSync(process.execPath, ['-e', "require('./kit/context'); require('./kit/state'); console.log('ok')"], { cwd: g.dir, encoding: 'utf8' });
    assert.equal(run.stdout.trim(), 'ok', run.stderr);
  } finally { g.cleanup(); }
});

test('package: a missing lockfile fails and says how to make one', () => {
  failsWith((g) => g.remove('package-lock.json'), /package-lock\.json이 게임 폴더 맨 위에 없습니다.*npm install --package-lock-only/s);
});

test('package: a lockfile whose resolved is not the public npm registry fails', () => {
  const lock = (resolved) => JSON.stringify({ name: 'x', version: '1.0.0', lockfileVersion: 3, packages: { '': { name: 'x' }, 'node_modules/dep': { version: '1.0.0', resolved } } });
  failsWith((g) => g.write('package-lock.json', lock('https://evil.example/dep-1.0.0.tgz')), /registry\.npmjs\.org/);
  failsWith((g) => g.write('package-lock.json', lock('http://registry.npmjs.org/dep/-/dep-1.0.0.tgz')), /registry\.npmjs\.org/);
  failsWith((g) => g.write('package-lock.json', lock('https://registry.npmjs.org.evil.example/dep.tgz')), /registry\.npmjs\.org/);
  failsWith((g) => g.write('package-lock.json', lock('https://user:pw@registry.npmjs.org/dep.tgz')), /registry\.npmjs\.org/);
  failsWith((g) => g.write('package-lock.json', lock('git+ssh://git@github.com/x/y.git')), /registry\.npmjs\.org/);
  const ok = tempGame((g) => g.write('package-lock.json', lock('https://registry.npmjs.org/dep/-/dep-1.0.0.tgz')));
  try { assert.equal(buildServerPackage(ok.dir).ok, true); } finally { ok.cleanup(); }
});

test('package: a .bat or .cmd file in the game folder fails (and other banned extensions)', () => {
  failsWith((g) => g.write('run.bat', 'echo hi'), /금지된 바이너리\/실행 파일 확장자.*run\.bat/);
  failsWith((g) => g.write('public/setup.cmd', 'echo hi'), /금지된.*setup\.cmd/);
  failsWith((g) => g.write('tool.sh', 'echo hi'), /금지된.*tool\.sh/);
  failsWith((g) => g.write('lib.dll', 'x'), /금지된.*lib\.dll/);
});

test('package: secret patterns and sensitive file names fail', () => {
  failsWith((g) => g.write('config.js', `module.exports = { key: '${'AK'}${'IA'}ABCDEFGHIJKLMNOP' };`), /AWS_ACCESS_KEY.*config\.js/);
  failsWith((g) => g.write('public/note.txt', `${'-----BEGIN '}RSA PRIVATE KEY-----`), /PRIVATE_KEY/);
  failsWith((g) => g.write('server-extra.js', `const k = '${'sk-'}abcdefghijklmnopqrstuvwxyz0123';`), /OPENAI_API_KEY/);
  failsWith((g) => g.write('.env', 'A=1'), /민감 파일.*\.env/);
  failsWith((g) => g.write('cert.pem', 'x'), /민감 파일.*cert\.pem/);
  failsWith((g) => g.write('credentials.json', '{}'), /민감 파일/);
});

test('package: more than 500 files fails', () => {
  failsWith((g) => { for (let i = 0; i < MAX_FILE_COUNT; i += 1) g.write(`public/f${i}.txt`, 'x'); }, /파일 개수.*500/);
});

test('package: an invalid ui key or value fails', () => {
  failsWith((g) => g.game((x) => { x.ui = { modals: true, popups: true }; }), /알 수 없는 항목 "popups"/);
  failsWith((g) => g.game((x) => { x.ui = { modals: 'yes' }; }), /ui\.modals는 true 또는 false/);
  failsWith((g) => g.game((x) => { x.ui = ['modals']; }), /ui는 객체/);
});

test('package: other game.json mistakes fail with a clear message', () => {
  failsWith((g) => g.game((x) => { x.runtime = { engine: 'node:20' }; }), /알 수 없는 항목 "runtime".*도구가 정합니다/);
  failsWith((g) => g.game((x) => { x.resources = { max_instances: 2 }; }), /resources에 알 수 없는 항목 "max_instances"/);
  failsWith((g) => g.game((x) => { x.permissions = { identity: 'real' }; }), /identity/);
  failsWith((g) => g.game((x) => { x.transports = ['http', 'carrier-pigeon']; }), /transports/);
  failsWith((g) => g.game((x) => { delete x.name; }), /name가 필요/);
  failsWith((g) => g.game((x) => { x.id = 'admin'; }), /시스템 예약어/);
  failsWith((g) => g.game((x) => { x.version = '1.0'; }), /SemVer|version/);
  failsWith((g) => g.game((x) => { x.resources = { memory: '64Mi' }; }), /최소 512Mi/);
  failsWith((g) => g.game((x) => { x.resources = { max_concurrency: 251 }; }), /최대 250|greater than 250/);
  failsWith((g) => g.game((x) => { x.asset_packs = [{ id: 'Bad Id', version: '1' }]; }), /asset_packs/);
  failsWith((g) => g.remove('game.json'), /game\.json이 게임 폴더 맨 위에 없습니다/);
  failsWith((g) => g.write('game.json', '{not json'), /game\.json 파싱 실패/);
});

test('package: timeout cap follows the transports (3600 realtime, 300 otherwise)', () => {
  assert.equal(timeoutCap(['http']), 300);
  // Any game with SSE stays at 300 (an SSE request outlives a closed page until the timeout).
  assert.equal(timeoutCap(['http', 'sse']), 300);
  assert.equal(timeoutCap(['sse', 'websocket']), 300);
  failsWith((g) => g.game((x) => { x.transports = ['http', 'sse']; x.resources = { timeout_seconds: 301 }; }), /최대 300/);
  assert.equal(timeoutCap(['wss']), 3600);
  assert.equal(timeoutCap(['websocket']), 3600);
  failsWith((g) => g.game((x) => { x.transports = ['http']; x.resources = { timeout_seconds: 301 }; }), /최대 300/);
  failsWith((g) => g.game((x) => { x.resources = { timeout_seconds: 3601 }; }), /최대 3600|greater than 3600/);
  const ok = tempGame((g) => g.game((x) => { x.transports = ['http']; x.resources = { timeout_seconds: 300 }; }));
  try { assert.equal(buildServerPackage(ok.dir).manifest.resources.timeout_seconds, 300); } finally { ok.cleanup(); }
  const dflt = normalizeGameJson({ id: 'tg-a1', name: 'a', version: '1.0.0', author: 'x', transports: ['http'] });
  assert.equal(dflt.game.timeout_seconds, 300);
  assert.equal(normalizeGameJson({ id: 'tg-a1', name: 'a', version: '1.0.0', author: 'x', transports: ['sse'] }).game.timeout_seconds, 300);
  assert.equal(normalizeGameJson({ id: 'tg-a1', name: 'a', version: '1.0.0', author: 'x', transports: ['websocket'] }).game.timeout_seconds, 3600);
});

test('package: missing server.js, a manifest.json in the folder, "type": "module", symlinks and a wrong folder name fail', () => {
  failsWith((g) => g.remove('server.js'), /server\.js가 게임 폴더 맨 위에 없습니다/);
  failsWith((g) => g.write('manifest.json', '{}'), /manifest\.json은 도구가 game\.json에서 만듭니다/);
  failsWith((g) => g.write('package.json', JSON.stringify({ name: 'x', type: 'module' })), /type": "module"/);
  const sym = tempGame((g) => g.write('target.txt', 'x'));
  try {
    let linked = true;
    try { symlinkSync(join(sym.dir, 'target.txt'), join(sym.dir, 'public', 'link.txt')); } catch { linked = false; }
    if (linked) {
      const r = buildServerPackage(sym.dir);
      assert.equal(r.ok, false);
      assert.ok(r.errors.some((e) => /심볼릭 링크/.test(e)));
    }
  } finally { sym.cleanup(); }
  const base = mkdtempSync(join(tmpdir(), 'tg-sgame-'));
  try {
    cpSync(EXAMPLE, join(base, 'other-name'), { recursive: true });
    const r = buildServerPackage(join(base, 'other-name'));
    assert.equal(r.ok, false);
    assert.ok(r.errors.some((e) => /폴더 이름/.test(e)));
  } finally { rmSync(base, { recursive: true, force: true }); }
});

// ---- inspectServerZip on zips that were not made by the tool ----
const goodManifest = () => ({ ...serverManifest(normalizeGameJson(JSON.parse(readFileSync(join(EXAMPLE, 'game.json'), 'utf8'))).game) });
const zipOf = (files) => writeZip(Object.entries(files).map(([path, data]) => ({ path, data: Buffer.from(data) })));
const baseFiles = () => ({ 'manifest.json': JSON.stringify(goodManifest()), 'package.json': '{}', 'package-lock.json': '{"lockfileVersion":3,"packages":{}}', 'server.js': 'x' });

test('inspect: accepts a minimal zip', () => {
  const r = inspectServerZip(zipOf(baseFiles()));
  assert.equal(r.valid, true, r.reasons.join('\n'));
});

test('inspect: size limits (zip 16MB, unpacked 100MB, bomb ratio, entry count)', () => {
  assert.equal(inspectServerZip(Buffer.alloc(MAX_ZIP_BYTES + 1)).valid, false);
  assert.match(inspectServerZip(Buffer.alloc(MAX_ZIP_BYTES + 1)).reasons[0], /16MiB/);
  const many = baseFiles();
  for (let i = 0; i < MAX_FILE_COUNT; i += 1) many[`f${i}.txt`] = 'x';
  assert.match(inspectServerZip(zipOf(many)).reasons.join('\n'), /파일 개수/);
  const exact = baseFiles();
  for (let i = 0; i < MAX_FILE_COUNT - 4; i += 1) exact[`f${i}.txt`] = 'x';
  assert.equal(inspectServerZip(zipOf(exact)).valid, true, 'exactly 500 files is allowed');
  const big = baseFiles();
  big['big.txt'] = Buffer.alloc(12 * 1024 * 1024, 'a'); // 12MB of one letter: ratio far above 10x, over 10MiB
  assert.match(inspectServerZip(zipOf(big)).reasons.join('\n'), /압축률/);
  const under = baseFiles();
  under['small.txt'] = Buffer.alloc(9 * 1024 * 1024, 'a'); // over the ratio but under 10MiB: the app lets it pass
  assert.equal(inspectServerZip(zipOf(under)).valid, true);
});

test('inspect: path traversal, device names, duplicates and symlinks', () => {
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), '../evil.js': 'x' })).reasons.join(), /경로 순회/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'a/../b.js': 'x' })).reasons.join(), /경로 순회/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'C:/x.js': 'x' })).reasons.join(), /경로 순회/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'public/CON.txt': 'x' })).reasons.join(), /장치 파일명/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'public/nul': 'x' })).reasons.join(), /장치 파일명/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'Public/A.js': 'x', 'public/a.js': 'y' })).reasons.join(), /중복/);
  const zip = zipOf({ ...baseFiles(), 'link.js': 'server.js' });
  // flip the unix mode of link.js to a symlink in the central directory
  const entries = readZip(zip, { readData: false });
  assert.ok(entries.some((e) => e.path === 'link.js'));
  const buf = Buffer.from(zip);
  let pos = buf.readUInt32LE(buf.length - 22 + 16);
  while (buf.readUInt32LE(pos) === 0x02014b50) {
    const nameLen = buf.readUInt16LE(pos + 28);
    if (buf.toString('utf8', pos + 46, pos + 46 + nameLen) === 'link.js') buf.writeUInt32LE((0o120777 << 16) >>> 0, pos + 38);
    pos += 46 + nameLen + buf.readUInt16LE(pos + 30) + buf.readUInt16LE(pos + 32);
  }
  assert.match(inspectServerZip(buf).reasons.join(), /심볼릭 링크/);
});

test('inspect: not a zip, bad manifest json, missing manifest', () => {
  assert.match(inspectServerZip(Buffer.from('not a zip at all, definitely not one')).reasons[0], /ZIP/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'manifest.json': '{oops' })).reasons.join(), /올바른 JSON/);
  const noManifest = baseFiles();
  delete noManifest['manifest.json'];
  assert.match(inspectServerZip(zipOf(noManifest)).reasons.join(), /manifest\.json 파일이 누락/);
});

test('inspect: manifest rules (engine, entrypoint, entry file, port, resources, roles, transports)', () => {
  const bad = (patch, pattern) => {
    const m = goodManifest();
    patch(m);
    const r = inspectServerZip(zipOf({ ...baseFiles(), 'manifest.json': JSON.stringify(m) }));
    assert.equal(r.valid, false);
    assert.match(r.reasons.join('\n'), pattern);
  };
  bad((m) => { m.runtime.engine = 'node:18'; }, /지원되지 않는 런타임 엔진/);
  bad((m) => { m.runtime.entrypoint = 'node server.js && rm -rf /'; }, /셸 메타문자/);
  bad((m) => { m.runtime.entrypoint = 'node other.js'; }, /진입 파일이 패키지에 없습니다/);
  bad((m) => { m.runtime.entrypoint = 'python app.py'; }, /Node 엔진 실행 명령/);
  bad((m) => { m.runtime.port = 80; }, /포트/);
  bad((m) => { m.runtime.health_path = 'api/health'; }, /상태 확인 경로/);
  bad((m) => { m.permissions.allowed_roles = ['teacher', 'admin']; }, /지원하지 않는 역할/);
  bad((m) => { m.permissions.network_egress = 'all'; }, /network_egress/);
  bad((m) => { m.permissions.identity = 'both'; }, /identity/);
  bad((m) => { m.transports = ['udp']; }, /전송 방식/);
  bad((m) => { m.resources.max_instances = 2; }, /max_instances는 1/);
  bad((m) => { m.resources.cpu = '2'; }, /CPU/);
  bad((m) => { m.resources.memory = '4Gi'; }, /최대 1Gi/);
  bad((m) => { m.ui = { modals: 1 }; }, /ui\.modals/);
  bad((m) => { m.ui = { popups: true }; }, /알 수 없는 ui 항목/);
  bad((m) => { m.asset_packs = [{ id: 'a-pack', version: '1' }, { id: 'a-pack', version: '2' }]; }, /같은 id/);
  bad((m) => { m.schema_version = '2.0'; }, /schema_version/);
  bad((m) => { m.id = 'x'; }, /모듈 ID/);
  const noLock = baseFiles();
  delete noLock['package-lock.json'];
  assert.match(inspectServerZip(zipOf(noLock)).reasons.join(), /package-lock\.json/);
  const nested = baseFiles();
  delete nested['package-lock.json'];
  nested['sub/package-lock.json'] = '{}';
  assert.match(inspectServerZip(zipOf(nested)).reasons.join(), /package-lock\.json/, 'only a lockfile at the root counts');
});

test('inspect: lockfile resolved rule and broken lockfiles', () => {
  assert.deepEqual(lockfileProblems({ packages: { a: { resolved: 'https://registry.npmjs.org/a/-/a-1.tgz' } } }, 'l'), []);
  assert.equal(lockfileProblems({ packages: { a: { resolved: 'https://registry.npmjs.org:8443/a.tgz' } } }, 'l').length, 1);
  assert.equal(lockfileProblems({ packages: { a: { resolved: 'https://registry.npmjs.org/a.tgz?x=1' } } }, 'l').length, 1);
  assert.equal(lockfileProblems({ packages: { a: { resolved: 5 } } }, 'l').length, 1);
  assert.equal(lockfileProblems([], 'l').length, 1);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'package-lock.json': '{broken' })).reasons.join(), /잠금 파일을 읽을 수 없습니다/);
  assert.match(inspectServerZip(zipOf({ ...baseFiles(), 'npm-shrinkwrap.json': '{"packages":{"a":{"resolved":"https://evil.example/a.tgz"}}}' })).reasons.join(), /registry\.npmjs\.org/);
});

test('inspect: validateServerManifest without a zip needs a declared lockfile', () => {
  const m = goodManifest();
  assert.deepEqual(validateServerManifest(m).reasons, []);
  delete m.lockfile;
  assert.match(validateServerManifest(m).reasons.join(), /lockfile/);
  assert.match(validateServerManifest([]).reasons[0], /JSON 객체/);
});

test('package: CLI builds, repeats, and fails with exit code 1 on a bad game', () => {
  const out = mkdtempSync(join(tmpdir(), 'tg-sout-'));
  try {
    const ok = spawnSync(process.execPath, [join(ROOT, 'tools', 'package-server.js'), EXAMPLE, '--out', out], { encoding: 'utf8' });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.ok(existsSync(join(out, 'tg-server-example-1.0.0.zip')));
    const g = tempGame((x) => x.remove('package-lock.json'));
    try {
      const bad = spawnSync(process.execPath, [join(ROOT, 'tools', 'package-server.js'), g.dir, '--out', out], { encoding: 'utf8' });
      assert.equal(bad.status, 1);
      assert.match(bad.stderr, /package-lock\.json/);
    } finally { g.cleanup(); }
    assert.equal(spawnSync(process.execPath, [join(ROOT, 'tools', 'package-server.js')], { encoding: 'utf8' }).status, 2);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

// ---- GAME-S3: permissions.content_sharing

// Hashes of the zips of games that do not share content, taken before content_sharing existed (the
// five games other than tg-edu-runner-3d, whose own files change in this card). They must not move.
// (tg-eduworld-3d left this list in GAME-S4: it shares lessons now, so its zip and manifest changed.
// tg-pico left it in GAME-P1: it is being rebuilt as a one-character-per-student game, so its files change.
// tg-donut left it when its own rework was merged (its game files changed on purpose).)
// tg-alley8's own files changed in 1.0.1 to 1.3.1 (fixes from docs/reviews/alley8-analysis-2026-11-21.md) and in 1.4.0
// (redesign, docs/design/alley8-design-2026-11-22.md); its hash is that of 1.4.0, still without content_sharing.
// Both hashes also take in the kit's retired run ids (rooms.guard / isReplaced in each server.js): a tab from before a
// reopen is refused.
// _example's game.json changed on 2026-12-01 (timeout_seconds 3600 -> 300: a game with SSE stays at 300).
const ZIP_HASHES_BEFORE_SHARING = {
  '_example': '4c3b694086c2b83bc7418745a2e35739690432099caabae165567c260c907605',
  'tg-alley8': 'c5d2848541a301f92ec291fcfc477cd731d6a42b77ed00897590324b5fb54272',
};

test('content_sharing: goes into manifest.permissions and passes the schema', () => {
  const g = tempGame((x) => x.game((game) => { game.permissions = { identity: 'display_name', content_sharing: ['question_set', 'lesson'] }; }));
  try {
    const r = buildServerPackage(g.dir);
    assert.equal(r.ok, true, r.errors.join('\n'));
    assert.deepEqual(r.manifest.permissions.content_sharing, ['question_set', 'lesson']);
    assert.deepEqual(checkManifestSchema(r.manifest), []);
    assert.deepEqual(JSON.parse(readZip(r.zip).find((e) => e.path === 'manifest.json').data.toString('utf8')).permissions.content_sharing, ['question_set', 'lesson']);
    assert.equal(inspectServerZip(r.zip).valid, true);
    assert.equal(buildServerPackage(g.dir).sha256, r.sha256, 'twice gives the same zip');
  } finally { g.cleanup(); }
});

test('content_sharing: absent or empty leaves the manifest without the key', () => {
  for (const value of [undefined, []]) {
    const g = tempGame((x) => x.game((game) => { game.permissions = value === undefined ? { identity: 'display_name' } : { identity: 'display_name', content_sharing: value }; }));
    try {
      const r = buildServerPackage(g.dir);
      assert.equal(r.ok, true, r.errors.join('\n'));
      assert.ok(!('content_sharing' in r.manifest.permissions), JSON.stringify(r.manifest.permissions));
    } finally { g.cleanup(); }
  }
});

test('content_sharing: a malformed list is refused (type, case, length, count, duplicates)', () => {
  const sharing = (value) => (g) => g.game((x) => { x.permissions = { content_sharing: value }; });
  failsWith(sharing('question_set'), /content_sharing.*배열/);
  failsWith(sharing({ a: 1 }), /content_sharing.*배열/);
  failsWith(sharing(['Question']), /content_sharing\[0\]/);
  failsWith(sharing(['1set']), /content_sharing\[0\]/);
  failsWith(sharing(['a']), /content_sharing\[0\]/);
  failsWith(sharing(['a'.repeat(32)]), /content_sharing\[0\]/);
  failsWith(sharing([5]), /content_sharing\[0\]/);
  failsWith(sharing(['aa', 'bb', 'cc', 'dd', 'ee']), /최대 4종류/);
  failsWith(sharing(['aa', 'aa']), /두 번/);
  const ok = tempGame(sharing(['aa', 'bb', 'cc', 'dd']));
  try { assert.equal(buildServerPackage(ok.dir).ok, true); } finally { ok.cleanup(); }
  const edge = tempGame(sharing(['a'.repeat(31)]));
  try { assert.equal(buildServerPackage(edge.dir).ok, true, '31 characters is the longest kind'); } finally { edge.cleanup(); }
});

test('content_sharing: the manifest checks refuse a bad list too (inspection of a finished zip)', () => {
  const m = goodManifest();
  m.permissions.content_sharing = 'question_set';
  assert.match(validateServerManifest(m).reasons.join(), /content_sharing/);
  assert.ok(checkManifestSchema(m).length > 0);
  m.permissions.content_sharing = ['x_1', 'x_1'];
  assert.match(validateServerManifest(m).reasons.join(), /두 번/);
  assert.ok(checkManifestSchema(m).length > 0);
  m.permissions.content_sharing = ['question_set'];
  assert.deepEqual(validateServerManifest(m).reasons, []);
  assert.deepEqual(checkManifestSchema(m), []);
});

test('content_sharing: the zips of games that do not share content did not change', () => {
  for (const [game, sha] of Object.entries(ZIP_HASHES_BEFORE_SHARING)) {
    const r = buildServerPackage(join(ROOT, 'server-games', game));
    assert.equal(r.ok, true, `${game}: ${r.errors?.join('\n')}`);
    assert.equal(r.sha256, sha, `${game} zip changed`);
    assert.ok(!('content_sharing' in r.manifest.permissions), game);
  }
});
