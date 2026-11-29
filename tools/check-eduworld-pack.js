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
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
export const GAME_DIR = join(ROOT, 'server-games', 'tg-eduworld-3d');
const HASH = /^[a-f0-9]{64}$/;

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const blobPath = (hash, kind) => `blobs/${hash.slice(0, 2)}/${hash}.${kind}`;

const list = (items) => `${items.length}개: ${items.slice(0, 10).join(', ')}${items.length > 10 ? ' …' : ''}`;
const repeated = (ids) => [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];

/** The problems (Korean sentences, empty when there are none) and what was compared. A file that cannot be read
 * or is not in the expected shape is a problem too, not a crash. */
export function checkPack(buildDir, gameDir = GAME_DIR) {
  const problems = [], say = (text) => problems.push(text);
  const read = (file, what, gz = false) => {
    try { return JSON.parse((gz ? gunzipSync(readFileSync(file)) : readFileSync(file)).toString('utf8')); } catch (error) { say(`${what}을(를) 읽지 못했습니다: ${file} (${error.code || error.message})`); return null; }
  };
  const manifest = read(join(buildDir, 'upload-manifest.json'), 'upload-manifest.json');
  const game = read(join(gameDir, 'game.json'), 'game.json'), catalog = read(join(gameDir, 'data', 'asset-catalog.json'), '게임 카탈로그');
  const fileList = read(join(gameDir, 'data', 'asset-pack.json'), '게임 파일 목록');
  if (!manifest || !game || !catalog || !fileList) return { problems, counts: null };
  if (!Array.isArray(manifest.files) || !manifest.files.length) say('upload-manifest.json에 파일이 없습니다.');
  if (!Array.isArray(catalog.fields) || !Array.isArray(catalog.assets) || !catalog.assets.length) { say('게임 카탈로그에 열(fields)이나 모델(assets)이 없습니다.'); return { problems, counts: null }; }
  const files = fileList.files && typeof fileList.files === 'object' ? fileList.files : {};
  if (!Object.keys(files).length) say('게임 파일 목록(data/asset-pack.json)에 파일이 없습니다.');
  const uploaded = new Set((manifest.files || []).map((f) => f && f.path));

  // 1. the same pack, the same version
  const wanted = (game.asset_packs || []).find((p) => p && p.id === manifest.id);
  if (!wanted) say(`game.json의 asset_packs에 빌드의 묶음(${manifest.id})이 없습니다.`);
  else if (wanted.version !== manifest.version) say(`game.json은 ${wanted.id}@${wanted.version}을 쓰는데 빌드는 ${manifest.version}판입니다.`);
  if (fileList.id !== manifest.id || fileList.version !== manifest.version) say(`data/asset-pack.json은 ${fileList.id}@${fileList.version}인데 빌드는 ${manifest.id}@${manifest.version}입니다.`);

  // 2. every model and file the game names is a blob of the build
  const idAt = catalog.fields.indexOf('id'), hashAt = catalog.fields.indexOf('hash');
  if (idAt < 0 || hashAt < 0) { say('게임 카탈로그에 id나 hash 열이 없습니다.'); return { problems, counts: null }; }
  const ids = catalog.assets.map((row) => row[idAt]), twice = repeated(ids);
  if (twice.length) say(`게임 카탈로그에 두 번 나오는 모델 ${list(twice)}`);
  const missing = [], badHash = [];
  for (const row of catalog.assets) {
    const hash = row[hashAt];
    if (typeof hash !== 'string' || !HASH.test(hash)) badHash.push(row[idAt]);
    else if (!uploaded.has(blobPath(hash, 'glb'))) missing.push(row[idAt]);
  }
  for (const [path, entry] of Object.entries(files)) {
    const kind = path.split('.').pop();
    if (!entry || typeof entry.hash !== 'string' || !HASH.test(entry.hash)) badHash.push(path);
    else if (!uploaded.has(blobPath(entry.hash, kind))) missing.push(path);
  }
  if (badHash.length) say(`해시가 올바르지 않은 것 ${list(badHash)}`);
  if (missing.length) say(`빌드에 없는 파일 ${list(missing)}`);

  // 3. what the pack serves (pack.json and its catalog parts, uploaded with it) is what the game has
  const packPath = `packs/${manifest.id}/${manifest.version}/pack.json`;
  if (!uploaded.has(packPath)) say(`올릴 목록에 ${packPath}가 없습니다.`);
  const pack = read(join(buildDir, packPath), 'pack.json');
  if (pack) {
    if (JSON.stringify(pack.catalog?.fields) !== JSON.stringify(catalog.fields)) say('pack.json 카탈로그의 열(fields)이 게임 카탈로그와 다릅니다 (이름과 순서).');
    const parts = Array.isArray(pack.catalog?.parts) ? pack.catalog.parts : [], served = [];
    if (!parts.length) say('pack.json에 카탈로그 조각이 없습니다.');
    for (const part of parts) {
      if (!part || typeof part.hash !== 'string' || !HASH.test(part.hash)) { say(`카탈로그 조각의 해시가 올바르지 않습니다: ${part && part.key}`); continue; }
      const path = blobPath(part.hash, 'json');
      if (!uploaded.has(path)) say(`올릴 목록에 카탈로그 조각이 없습니다: ${part.key} (${path})`);
      const body = read(join(buildDir, path), `카탈로그 조각 ${part.key}`, true);
      if (!body) continue;
      const rows = Array.isArray(body.assets) ? body.assets : [];
      if (rows.length !== part.count) say(`카탈로그 조각 ${part.key}: pack.json은 ${part.count}개라는데 ${rows.length}개입니다.`);
      served.push(...rows);
    }
    const servedIds = served.map((row) => row[idAt]), servedTwice = repeated(servedIds);
    if (servedTwice.length) say(`묶음의 카탈로그에 두 번 나오는 모델 ${list(servedTwice)}`);
    const byId = new Map(served.map((row) => [row[idAt], row]));
    const differ = catalog.assets.filter((row) => JSON.stringify(byId.get(row[idAt])) !== JSON.stringify(row)).map((row) => row[idAt]);
    if (differ.length) say(`묶음의 카탈로그와 다른 모델 ${list(differ)}`);
    const ours = new Set(ids), extra = [...byId.keys()].filter((id) => !ours.has(id));
    if (extra.length) say(`묶음의 카탈로그에만 있는 모델 ${list(extra)} (게임 카탈로그를 다시 만들어야 합니다)`);
    if (JSON.stringify(pack.files) !== JSON.stringify(fileList.files)) say('pack.json의 파일 목록(files)이 data/asset-pack.json과 다릅니다.');
  }

  return { problems, counts: { models: catalog.assets.length, files: Object.keys(files).length, uploaded: uploaded.size, pack: `${manifest.id}@${manifest.version}` } };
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
