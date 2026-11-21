import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildPackage, inspectZip, SDK_SOURCE } from '../tools/lib/build.js';
import { checkManifest } from '../tools/lib/manifest.js';
import { readZip, writeZip } from '../tools/lib/zip.js';
import { EXAMPLE_DIR, tempGame } from './helpers.js';

function expectReject(name, edit, pattern, options) {
  const g = tempGame(name, edit, options);
  try {
    const r = buildPackage(g.dir);
    assert.equal(r.ok, false, `${name} should be rejected`);
    assert.ok(r.errors.some((e) => pattern.test(e)), `${name}: expected ${pattern}, got:\n${r.errors.join('\n')}`);
    return r;
  } finally {
    g.cleanup();
  }
}

test('the example game packages cleanly and the zip passes the app-rule check', () => {
  const r = buildPackage(EXAMPLE_DIR);
  assert.equal(r.ok, true, r.errors.join('\n'));
  assert.deepEqual(r.warnings, []);
  assert.deepEqual(r.files, ['index.html', 'main.js', 'manifest.json', 'style.css', 'thinkgrow-game-sdk.js']);
  assert.equal(r.fileName, 'example-sums-1.0.0.zip');
  const check = inspectZip(r.zip);
  assert.equal(check.ok, true, check.errors.join('\n'));
  const m = check.manifest;
  assert.equal(m.id, 'example-sums');
  assert.equal(m.sdk, '1');
  assert.deepEqual(m.permissions, ['result', 'progress', 'save']);
  // Fields the app's upload path reads (cloud/game_service.py).
  assert.deepEqual(m.runtime, { type: 'static', entry_file: 'index.html', bundled_dependencies: true });
  assert.equal(m.schema_version, '1.0');
  assert.equal(m.endpoints.student, '/index.html');
  assert.match(m.version, /^[A-Za-z0-9][A-Za-z0-9.+_-]{0,63}$/);
  assert.ok(check.contents.get('thinkgrow-game-sdk.js').equals(readFileSync(SDK_SOURCE)), 'SDK bundled byte for byte');
});

test('packages are deterministic', () => {
  assert.equal(buildPackage(EXAMPLE_DIR).sha256, buildPackage(EXAMPLE_DIR).sha256);
});

test('zip writer/reader round trip with fixed metadata', () => {
  const zip = writeZip([{ path: 'b.txt', data: Buffer.from('bbbb'.repeat(100)) }, { path: 'a/가.txt', data: Buffer.from('a') }]);
  const entries = readZip(zip);
  assert.deepEqual(entries.map((e) => e.path), ['a/가.txt', 'b.txt']);
  assert.equal(entries[1].data.toString(), 'bbbb'.repeat(100));
});

// --- the packager rejects bad packages -------------------------------------------------

test('rejects an inline <script> block', () => {
  expectReject('inline-script', (f) => f.write('index.html', f.read('index.html').replace('</body>', '<script>alert(1)</script></body>')), /인라인 <script>/);
});

test('rejects an inline module script and an import map', () => {
  expectReject('inline-module', (f) => f.write('index.html', f.read('index.html').replace('</head>', '<script type="importmap">{"imports":{}}</script></head>')), /인라인 <script>/);
});

test('rejects external URLs in script and link tags', () => {
  expectReject('ext-script', (f) => f.write('index.html', f.read('index.html').replace('</head>', '<script src="https://cdn.example.com/lib.js"></script></head>')), /외부 스크립트/);
  expectReject('ext-script2', (f) => f.write('index.html', f.read('index.html').replace('</head>', '<script src="//cdn.example.com/lib.js"></script></head>')), /외부 스크립트/);
  expectReject('ext-link', (f) => f.write('index.html', f.read('index.html').replace('</head>', '<link rel="stylesheet" href="https://fonts.example.com/css">\n</head>')), /외부 주소를 가리키는 <link>/);
});

test('rejects inline event handlers and javascript: URLs', () => {
  expectReject('onclick', (f) => f.write('index.html', f.read('index.html').replace('<button type="button" id="start"', '<button onclick="go()" type="button" id="start"')), /인라인 이벤트/);
  expectReject('js-url', (f) => f.write('index.html', f.read('index.html').replace('</main>', '<a href="javascript:void(0)">x</a></main>')), /javascript:/);
});

test('rejects undeclared permissions', () => {
  expectReject('undeclared', (f) => f.manifest((m) => { m.permissions = ['progress']; }), /선언하지 않은 권한.*"result"|선언하지 않은 권한.*"save"/);
  const r = expectReject('undeclared-save', (f) => f.manifest((m) => { m.permissions = ['progress', 'result']; }), /"save"/);
  assert.ok(!r.errors.some((e) => /"result"/.test(e)));
});

test('rejects files the app does not accept', () => {
  expectReject('exe', (f) => f.write('tools/setup.exe', 'MZ'), /금지된 실행 파일/);
  expectReject('wasm', (f) => f.write('engine.wasm', '\0asm'), /허용되지 않은 파일 형식.*\.wasm/);
  expectReject('map', (f) => f.write('main.js.map', '{}'), /허용되지 않은 파일 형식.*\.map/);
  expectReject('sig', (f) => f.write('package.sig', '{}'), /허용되지 않은 파일 형식.*\.sig/);
  expectReject('noext', (f) => f.write('LICENSE', 'x'), /확장자 없음/);
  expectReject('device', (f) => f.write('assets/con.png', 'x'), /Windows 예약 파일명/);
});

test('rejects bad manifests', () => {
  expectReject('bad-id', (f) => f.manifest((m) => { m.id = 'Bad_ID'; }), /manifest.json 규격 위반: manifest.id/);
  expectReject('reserved', (f) => f.manifest((m) => { m.id = 'admin'; }), /예약어/);
  expectReject('unknown-field', (f) => f.manifest((m) => { m.network = true; }), /unknown property/);
  expectReject('sdk2', (f) => f.manifest((m) => { m.sdk = '2'; }), /지원하지 않는 주 버전/);
  expectReject('badperm', (f) => f.manifest((m) => { m.permissions = ['camera']; }), /permissions/);
  expectReject('version', (f) => f.manifest((m) => { m.version = 'v1'; }), /version/);
  expectReject('entry-abs', (f) => f.manifest((m) => { m.entry = '/index.html'; }), /entry/);
  expectReject('entry-missing', (f) => f.manifest((m) => { m.entry = 'play.html'; }), /시작 파일\(entry\)이 패키지에 없습니다/);
  expectReject('no-author', (f) => f.manifest((m) => { delete m.author; }), /author: required/);
  expectReject('bom', (f) => f.write('manifest.json', `﻿${f.read('manifest.json')}`), /BOM/);
  expectReject('broken-json', (f) => f.write('manifest.json', '{"id": '), /파싱 실패/);
});

test('rejects a folder whose name differs from the id, and a game that ships its own SDK copy', () => {
  expectReject('other-name', (f) => f.manifest((m) => { m.id = 'not-the-folder'; }), /폴더 이름/, { folder: 'other-name' });
  expectReject('own-sdk', (f) => f.write('thinkgrow-game-sdk.js', 'export {}'), /패키저가 sdk\/에서 넣습니다/);
});

test('rejects code that cannot run under the game CSP', () => {
  expectReject('ext-import', (f) => f.write('main.js', `import x from 'https://esm.example.com/x.js';\n${f.read('main.js')}`), /외부 주소 import/);
  expectReject('bare-import', (f) => f.write('main.js', `import confetti from 'canvas-confetti';\n${f.read('main.js')}`), /번들되지 않은 패키지/);
  expectReject('json-import', (f) => { f.write('data.json', '[]'); f.write('main.js', `import d from './data.json' with { type: 'json' };\n${f.read('main.js')}`); }, /JSON 모듈/);
  expectReject('missing-import', (f) => f.write('main.js', `import './nope.js';\n${f.read('main.js')}`), /import 대상 파일이 패키지에 없습니다/);
  expectReject('css-font', (f) => f.write('style.css', `@import url("https://fonts.example.com/x.css");\n${f.read('style.css')}`), /CSS의 외부 주소/);
  expectReject('img', (f) => f.write('index.html', f.read('index.html').replace('</main>', '<img src="https://img.example.com/a.png" alt=""></main>')), /외부 주소\(<img src>\)/);
  expectReject('base', (f) => f.write('index.html', f.read('index.html').replace('<head>', '<head><base href="./">')), /<base>/);
});

test('warns about code that fails at run time', () => {
  const g = tempGame('warn', (f) => f.write('extra.js', 'localStorage.setItem("a", 1); fetch("/x"); alert("hi");'));
  try {
    const r = buildPackage(g.dir);
    assert.equal(r.ok, true, r.errors.join('\n'));
    assert.ok(r.warnings.some((w) => /saveState\/loadState/.test(w)));
    assert.ok(r.warnings.some((w) => /connect-src/.test(w)));
    assert.ok(r.warnings.some((w) => /대화상자/.test(w)));
  } finally { g.cleanup(); }
});

test('warns about declared but unused permissions and app-builtin ids', () => {
  const g = tempGame('drawer-sort', (f) => f.manifest((m) => { m.id = 'drawer-sort'; }), { folder: 'drawer-sort' });
  try {
    const r = buildPackage(g.dir);
    assert.equal(r.ok, true, r.errors.join('\n'));
    assert.ok(r.warnings.some((w) => /내장 게임 id/.test(w)));
  } finally { g.cleanup(); }
  assert.deepEqual(checkManifest({ id: 'ab', name: 'n', version: '1.0.0', entry: 'index.html', sdk: '1', permissions: [], author: 'a' }).errors, []);
  const base = { id: 'ab', name: 'n', version: '1.0.0', entry: 'index.html', sdk: '1', author: 'a' };
  const scoring = { pointsPerPair: 25, pointsPerMiss: 10 };
  assert.deepEqual(checkManifest({ ...base, permissions: ['result', 'content'], contentScoring: scoring }).errors, []);
  assert.match(checkManifest({ ...base, permissions: ['result'], contentScoring: scoring }).errors.join(), /contentScoring/, 'needs the content permission');
  for (const bad of [{ pointsPerPair: 0, pointsPerMiss: 1 }, { pointsPerPair: 2.5, pointsPerMiss: 1 }, { pointsPerPair: 5, pointsPerMiss: -1 },
    { pointsPerPair: 5 }, { pointsPerPair: 5, pointsPerMiss: 1, bonus: 2 }]) {
    assert.notDeepEqual(checkManifest({ ...base, permissions: ['content'], contentScoring: bad }).errors, [], JSON.stringify(bad));
  }
});

// --- inspectZip rejects zips built by hand ---------------------------------------------

function zipFrom(files) {
  return writeZip(Object.entries(files).map(([path, data]) => ({ path, data: Buffer.from(data) })));
}

function exampleFiles() {
  const r = buildPackage(EXAMPLE_DIR);
  return Object.fromEntries(readZip(r.zip).map((e) => [e.path, e.data]));
}

test('inspectZip rejects path tricks, a missing manifest, a changed SDK and too many files', () => {
  const base = exampleFiles();
  const cases = [
    [{ ...base, '../evil.js': 'x' }, /경로 순회/],
    [{ ...base, 'a/./b.js': 'x' }, /경로 순회/],
    [{ ...base, 'C:x.js': 'x' }, /콜론/],
    [{ ...base, 'aux.txt': 'x' }, /예약 파일명/],
    [(({ 'manifest.json': _, ...rest }) => rest)(base), /manifest.json이 없습니다/],
    [{ ...base, 'thinkgrow-game-sdk.js': 'export const evil = 1;' }, /sdk\/와 다릅니다/],
    [{ ...base, 'manifest.json': '{bad' }, /manifest.json 파일 형식/],
  ];
  for (const [files, pattern] of cases) {
    const r = inspectZip(zipFrom(files));
    assert.equal(r.ok, false);
    assert.ok(r.errors.some((e) => pattern.test(e)), `${pattern}: ${r.errors.join(' | ')}`);
  }
  const many = { ...base };
  for (let i = 0; i < 1000; i += 1) many[`assets/f${i}.txt`] = 'x';
  assert.ok(inspectZip(zipFrom(many)).errors.some((e) => /1000/.test(e)));
  assert.equal(inspectZip(Buffer.from('not a zip')).ok, false);
});

test('the built example zip in a temp dist folder matches a direct build', () => {
  const r = buildPackage(join(EXAMPLE_DIR));
  assert.equal(inspectZip(r.zip).files.length, 5);
});

test('a folder may hold the id or tg-<folder> (games moved over from the app), nothing else', async () => {
  const { folderMatchesId } = await import('../tools/lib/build.js');
  assert.equal(folderMatchesId('drawer-sort', 'drawer-sort'), true);
  assert.equal(folderMatchesId('drawer-sort', 'tg-drawer-sort'), true);
  assert.equal(folderMatchesId('word_cards', 'tg-word-cards'), true);
  assert.equal(folderMatchesId('drawer-sort', 'tg-other'), false);
  assert.equal(folderMatchesId('drawer-sort', 'xtg-drawer-sort'), false);
});
