#!/usr/bin/env node
// Does tg-eduworld-3d ask only for files its asset pack has?
//   node tools/check-eduworld-pack.js <build folder>
// <build folder> is what the app repository's scripts/eduworld_asset_pack.py `build` wrote and `upload` sent to the
// bucket: upload-manifest.json, packs/<id>/<version>/pack.json and blobs/. The game only knows files by hash (the
// launch page fetches blobs/<h2>/<hash>.<kind> without reading pack.json), so a hash the game names that the pack
// does not have shows up only in a classroom, as a box. Run this before uploading the game package; the app's
// `verify` then checks the bucket against the same build folder.
// Checks: the manifest's pack (game.json asset_packs) is the build's id and version; every model in the game's
// catalog (data/asset-catalog.json) and every file in its list (data/asset-pack.json) is a blob of the build; the
// catalog the pack serves (pack.json catalog parts) and its file list are the game's, row for row.
// Exit code 1 on any problem.
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const GAME_DIR = join(ROOT, 'server-games', 'tg-eduworld-3d');
const HASH = /^[a-f0-9]{64}$/;

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const blobPath = (hash, kind) => `blobs/${hash.slice(0, 2)}/${hash}.${kind}`;

/** The problems (Korean sentences, empty when there are none) and what was compared. */
export function checkPack(buildDir, gameDir = GAME_DIR) {
  const problems = [], say = (text) => problems.push(text);
  const manifestFile = join(buildDir, 'upload-manifest.json');
  if (!existsSync(manifestFile)) return { problems: [`upload-manifest.json이 없습니다: ${buildDir}`], counts: null };
  const manifest = readJson(manifestFile), uploaded = new Set((manifest.files || []).map((f) => f.path));
  const game = readJson(join(gameDir, 'game.json')), catalog = readJson(join(gameDir, 'data', 'asset-catalog.json'));
  const fileList = readJson(join(gameDir, 'data', 'asset-pack.json'));

  // 1. the same pack, the same version
  const wanted = (game.asset_packs || []).find((p) => p.id === manifest.id);
  if (!wanted) say(`game.json의 asset_packs에 빌드의 묶음(${manifest.id})이 없습니다.`);
  else if (wanted.version !== manifest.version) say(`game.json은 ${wanted.id}@${wanted.version}을 쓰는데 빌드는 ${manifest.version}판입니다.`);
  if (fileList.id !== manifest.id || fileList.version !== manifest.version) say(`data/asset-pack.json은 ${fileList.id}@${fileList.version}인데 빌드는 ${manifest.id}@${manifest.version}입니다.`);
  const packFile = join(buildDir, 'packs', manifest.id, manifest.version, 'pack.json');
  if (!existsSync(packFile)) { say(`pack.json이 없습니다: ${packFile}`); return { problems, counts: null }; }
  const pack = readJson(packFile);

  // 2. every model and file the game names is a blob of the build
  const idAt = catalog.fields.indexOf('id'), hashAt = catalog.fields.indexOf('hash');
  if (idAt < 0 || hashAt < 0) say('data/asset-catalog.json에 id나 hash 열이 없습니다.');
  const missing = [];
  for (const row of catalog.assets) {
    const hash = row[hashAt];
    if (typeof hash !== 'string' || !HASH.test(hash)) { say(`카탈로그 ${row[idAt]}의 해시가 올바르지 않습니다.`); continue; }
    if (!uploaded.has(blobPath(hash, 'glb'))) missing.push(row[idAt]);
  }
  for (const [path, entry] of Object.entries(fileList.files || {})) {
    const kind = path.split('.').pop();
    if (!entry || !HASH.test(entry.hash || '')) say(`파일 목록 ${path}의 해시가 올바르지 않습니다.`);
    else if (!uploaded.has(blobPath(entry.hash, kind))) missing.push(path);
  }
  if (missing.length) say(`빌드에 없는 파일 ${missing.length}개: ${missing.slice(0, 10).join(', ')}${missing.length > 10 ? ' …' : ''}`);

  // 3. what the pack serves is what the game has
  const served = new Map();
  if (JSON.stringify(pack.catalog?.fields) !== JSON.stringify(catalog.fields)) say('pack.json 카탈로그의 열(fields)이 게임 카탈로그와 다릅니다.');
  for (const part of pack.catalog?.parts || []) {
    const file = join(buildDir, blobPath(part.hash, 'json'));
    if (!existsSync(file)) { say(`카탈로그 조각이 빌드 폴더에 없습니다: ${part.key} (${part.hash})`); continue; }
    for (const row of JSON.parse(gunzipSync(readFileSync(file)).toString('utf8')).assets || []) served.set(row[idAt], row);
  }
  const differ = catalog.assets.filter((row) => JSON.stringify(served.get(row[idAt])) !== JSON.stringify(row)).map((row) => row[idAt]);
  if (differ.length) say(`묶음의 카탈로그와 다른 모델 ${differ.length}개: ${differ.slice(0, 10).join(', ')}${differ.length > 10 ? ' …' : ''}`);
  const ours = new Set(catalog.assets.map((row) => row[idAt])), extra = [...served.keys()].filter((id) => !ours.has(id)).length;
  if (extra > 0) say(`묶음의 카탈로그에만 있는 모델 ${extra}개가 있습니다 (게임 카탈로그를 다시 만들어야 합니다).`);
  if (JSON.stringify(pack.files) !== JSON.stringify(fileList.files)) say('pack.json의 파일 목록(files)이 data/asset-pack.json과 다릅니다.');

  return { problems, counts: { models: catalog.assets.length, files: Object.keys(fileList.files || {}).length, uploaded: uploaded.size, pack: `${manifest.id}@${manifest.version}` } };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir || dir === '--help' || dir === '-h') {
    console.log('사용법: node tools/check-eduworld-pack.js <eduworld_asset_pack.py build 결과 폴더>');
    process.exit(dir ? 0 : 1);
  }
  const { problems, counts } = checkPack(resolve(dir));
  if (counts) console.log(`${counts.pack}: 게임 모델 ${counts.models}개, 파일 ${counts.files}개를 빌드의 ${counts.uploaded}개 파일과 비교했습니다.`);
  for (const p of problems) console.log('  문제: ' + p);
  console.log(problems.length ? `문제 ${problems.length}건` : '문제 없음');
  process.exit(problems.length ? 1 : 0);
}
