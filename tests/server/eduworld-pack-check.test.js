// tools/check-eduworld-pack.js: the game's catalog and file list against a pack build folder (the app's
// scripts/eduworld_asset_pack.py output), made here from the game's own data.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { checkPack, GAME_DIR } from '../../tools/check-eduworld-pack.js';

const catalog = JSON.parse(readFileSync(join(GAME_DIR, 'data', 'asset-catalog.json'), 'utf8'));
const files = JSON.parse(readFileSync(join(GAME_DIR, 'data', 'asset-pack.json'), 'utf8'));
const hashAt = catalog.fields.indexOf('hash');

/** A build folder as the pack tool writes it; `change` edits {manifest, pack, rows} before it is written. */
function build(change = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'tg-pack-check-')), rows = catalog.assets.map((r) => [...r]);
  const manifest = { schema: 1, id: files.id, version: files.version, files: [] }, pack = { schema: 1, id: files.id, version: files.version, catalog: { fields: catalog.fields, parts: [] }, files: structuredClone(files.files) };
  const parts = [rows.slice(0, 3000), rows.slice(3000)];
  const write = { parts, manifest, pack, rows };
  change(write);
  for (const [n, part] of write.parts.entries()) {
    const body = Buffer.from(JSON.stringify({ fields: catalog.fields, assets: part })), hash = createHash('sha256').update(body).digest('hex');
    mkdirSync(join(dir, 'blobs', hash.slice(0, 2)), { recursive: true });
    writeFileSync(join(dir, 'blobs', hash.slice(0, 2), hash + '.json'), gzipSync(body));
    if (write.corrupt === n) writeFileSync(join(dir, 'blobs', hash.slice(0, 2), hash + '.json'), 'not gzip');
    pack.catalog.parts.push({ key: 'part' + n, hash, count: write.counts?.[n] ?? part.length });
    if (write.unlisted !== n) manifest.files.push({ path: `blobs/${hash.slice(0, 2)}/${hash}.json` });
  }
  if (!write.skipBlobs) {
    for (const r of catalog.assets) manifest.files.push({ path: `blobs/${r[hashAt].slice(0, 2)}/${r[hashAt]}.glb` });
    for (const e of Object.values(files.files)) manifest.files.push({ path: `blobs/${e.hash.slice(0, 2)}/${e.hash}.glb` });
  }
  if (write.drop) manifest.files = manifest.files.filter((f) => !write.drop.some((h) => f.path.includes(h)));
  mkdirSync(join(dir, 'packs', pack.id, pack.version), { recursive: true });
  writeFileSync(join(dir, 'packs', pack.id, pack.version, 'pack.json'), JSON.stringify(pack));
  manifest.files.push({ path: `packs/${pack.id}/${pack.version}/pack.json` });
  writeFileSync(join(dir, 'upload-manifest.json'), JSON.stringify(manifest));
  return dir;
}
const run = (change) => { const dir = build(change); try { return checkPack(dir).problems; } finally { rmSync(dir, { recursive: true, force: true }); } };

test('eduworld pack check: a build with every file the game names passes', () => {
  assert.deepEqual(run(), []);
});

test('eduworld pack check: a model, a character or a catalog row the build lacks, or another version, is a problem', () => {
  const character = files.files['characters/players/ew3d-player-kid1-v1.glb'].hash, model = catalog.assets[10][hashAt];
  const missing = run((w) => { w.drop = [character, model]; });
  assert.equal(missing.length, 1);
  assert.match(missing[0], /빌드에 없는 파일 2개/);
  assert.match(missing[0], /characters\/players\/ew3d-player-kid1-v1\.glb/);
  assert.match(run((w) => { w.parts[1] = w.parts[1].slice(1); })[0], /다른 모델 1개/, 'a row the pack does not serve');
  assert.match(run((w) => { w.parts[1][0][hashAt] = 'f'.repeat(64); }).join(), /다른 모델 1개/, 'a row with another hash');
  const next = String(Number(files.version) + 1);
  assert.match(run((w) => { w.manifest.version = w.pack.version = next; }).join(), new RegExp(`game\\.json은 eduworld-library@${files.version}을 쓰는데 빌드는 ${next}판`));
  assert.match(run((w) => { delete w.pack.files['characters/players/ew3d-player-kid2-v1.glb']; }).join(), /파일 목록\(files\)이 data\/asset-pack\.json과 다릅니다/);
});

test('eduworld pack check: a twice-served row, a wrong part count, a part left out of the upload or unreadable, an empty build', () => {
  const twice = run((w) => { w.parts[1] = [...w.parts[1], w.parts[0][0]]; });
  assert.match(twice.join('\n'), /두 번 나오는 모델 1개/);
  assert.match(run((w) => { w.counts = { 0: 2999 }; }).join(), /part0: pack\.json은 2999개라는데 3000개/);
  assert.match(run((w) => { w.unlisted = 1; }).join(), /올릴 목록에 카탈로그 조각이 없습니다: part1/);
  const corrupt = run((w) => { w.corrupt = 0; }).join('\n');
  assert.match(corrupt, /카탈로그 조각 part0을\(를\) 읽지 못했습니다/, 'told, not thrown');
  assert.match(run((w) => { w.skipBlobs = true; w.parts = []; }).join('\n'), /빌드에 없는 파일 \d+개[\s\S]*카탈로그 조각이 없습니다/);
});
