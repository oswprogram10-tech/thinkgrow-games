// Builds refined props for library models used to furnish rooms (spaces.js DRESS_MODELS).
//   node build.mjs <role> [--only <model id>] [--out <folder>]
//   node build.mjs --building <id>   (props/buildings/<short>.mjs)
//   node build.mjs --asset <model id> (any catalog prop or nature asset: props/assets/<short>.mjs)
// For each library model of the role, props/<role>.mjs makes the shape at the model's catalog size (width x, depth z,
// height y in metres; front +z; standing on y = 0). This bakes the shade, checks the size, writes
// ../<the library file's name> and records it in ../manifest/<role>.json: { "<model id>": { file, refines (old hash), role } }.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reset, bakeOcclusion, writeGlb, sizeCheck } from './kit.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url)), REFINED = join(HERE, '..'), GAME = join(REFINED, '..', '..', '..', 'server-games', 'tg-eduworld-3d');
const require = createRequire(import.meta.url);
globalThis.window ??= globalThis;
const S = require(join(GAME, 'public', 'src', 'spaces.js')), catalog = require(join(GAME, 'data', 'asset-catalog.json'));
const field = (k) => catalog.fields.indexOf(k);

/** The catalog rows of a role's models: { id, name, w, d, h, path, hash, variant (0, 1, 2 ...) }. */
export function rowsOf(role) {
  const ids = S.DRESS_MODELS[role]; if (!ids) throw Error('no role ' + role + '; roles: ' + Object.keys(S.DRESS_MODELS).join(' '));
  return ids.map((short, variant) => {
    const id = 'model:ew3d-' + short, r = catalog.assets.find((a) => a[field('id')] === id);
    return { id, name: r[field('name')], w: r[field('width')], d: r[field('depth')], h: r[field('height')], scale: r[field('modelScale')], path: r[field('path')], hash: r[field('hash')], variant, short };
  });
}

/** A building's row: a town model (catalog) or a built-in building (assets.js glb:*), with its entrance
 * ({x, z, nx, nz}: the door's place on the footprint and the way it faces; built-ins: the middle of the +z side). */
export function buildingRow(id) {
  const A = require(join(GAME, 'public', 'src', 'assets.js')), spec = A.get(id);
  if (!spec || spec.category !== 'building') throw Error('not a building: ' + id);
  const r = catalog.assets.find((a) => a[field('id')] === id);
  const entrance = spec.entrance ? { x: spec.entrance.x, z: spec.entrance.z, nx: spec.entrance.normalX ?? 0, nz: spec.entrance.normalZ ?? 1 } : null;
  return { id, name: spec.name, w: spec.dimensions.width, d: spec.dimensions.depth, h: spec.dimensions.height, scale: r ? r[field('modelScale')] : 1,
    path: spec.package.path, hash: spec.glb.hash, entrance, variant: 0, short: id.replace(/^model:ew3d-|^glb:/, '') };
}

/** Any catalog asset's row (props, nature): { id, name, category, subcategory, w, d, h, path, hash, short }. */
export function assetRow(id) {
  const r = catalog.assets.find((a) => a[field('id')] === id);
  if (!r) throw Error('no asset ' + id);
  return { id, name: r[field('name')], category: r[field('category')], subcategory: r[field('subcategory')], w: r[field('width')], d: r[field('depth')], h: r[field('height')],
    scale: r[field('modelScale')], path: r[field('path')], hash: r[field('hash')], variant: 0, short: id.replace(/^model:(ew3d-)?/, '') };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] === '--asset') {
  // node build.mjs --asset <model id>: props/assets/<short>.mjs, written as the library file; manifest/asset-<short>.json
  const row = assetRow(process.argv[3]), make = (await import(join(HERE, 'props', 'assets', row.short + '.mjs'))).default;
  if (row.scale !== 1) { console.log(`${row.id}: catalog modelScale ${row.scale} (not 1)`); process.exit(1); }
  reset();
  const { materials, textures, bake = {} } = await make(row);
  bakeOcclusion({ rays: 48, far: Math.max(0.3, Math.min(1.2, row.h * 0.2)), strength: 0.55, ...bake });
  const size = sizeCheck(row), glb = writeGlb(materials, textures, { name: row.short, extras: { refines: row.id, style: 'refined pastel v1' } }), file = basename(row.path);
  writeFileSync(join(REFINED, file), glb);
  mkdirSync(join(REFINED, 'manifest'), { recursive: true });
  writeFileSync(join(REFINED, 'manifest', 'asset-' + row.short + '.json'), JSON.stringify({ [row.id]: { file, refines: row.hash, role: row.category, path: row.path } }, null, 1) + '\n');
  console.log(`${row.id} -> ${file}  ${(glb.length / 1024).toFixed(0)} KB  ${size.line}${glb.length > 700 * 1024 ? '  TOO BIG (700 KB)' : ''}`);
  process.exit(!size.ok || glb.length > 700 * 1024 ? 1 : 0);
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv[2] === '--building') {
  // node build.mjs --building <model id or glb id>: props/buildings/<short>.mjs, written as the library or pack file
  const row = buildingRow(process.argv[3]), make = (await import(join(HERE, 'props', 'buildings', row.short + '.mjs'))).default;
  reset();
  const { materials, textures, bake = {} } = await make(row);
  bakeOcclusion({ rays: 48, far: 1.2, strength: 0.55, ...bake });
  const size = sizeCheck(row), glb = writeGlb(materials, textures, { name: row.short, extras: { refines: row.id, style: 'refined pastel v1' } }), file = basename(row.path);
  writeFileSync(join(REFINED, file), glb);
  mkdirSync(join(REFINED, 'manifest'), { recursive: true });
  writeFileSync(join(REFINED, 'manifest', 'building-' + row.short + '.json'), JSON.stringify({ [row.id]: { file, refines: row.hash, role: 'building', path: row.path } }, null, 1) + '\n');
  console.log(`${row.id} -> ${file}  ${(glb.length / 1024).toFixed(0)} KB  ${size.line}${glb.length > 700 * 1024 ? '  TOO BIG (700 KB)' : ''}`);
  process.exit(!size.ok || glb.length > 700 * 1024 ? 1 : 0);
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2), role = args[0], only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
  const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : REFINED;
  const make = (await import(join(HERE, 'props', role + '.mjs'))).default;
  mkdirSync(join(REFINED, 'manifest'), { recursive: true });
  const manifestFile = join(REFINED, 'manifest', role + '.json'), manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, 'utf8')) : {};
  let bad = 0;
  for (const row of rowsOf(role)) {
    if (only && row.id !== only && row.short !== only) continue;
    if (row.scale !== 1) { console.log(`${row.id}: catalog modelScale ${row.scale} (not 1) - skipped`); continue; }
    reset();
    const { materials, textures, bake = {} } = await make(row);
    bakeOcclusion({ rays: 64, far: 0.32, strength: 0.6, ...bake });
    const size = sizeCheck(row), glb = writeGlb(materials, textures, { name: row.short, extras: { refines: row.id, style: 'refined pastel v1' } });
    const file = basename(row.path);
    writeFileSync(join(out, file), glb);
    if (out === REFINED) manifest[row.id] = { file, refines: row.hash, role };
    console.log(`${row.id} -> ${file}  ${(glb.length / 1024).toFixed(0)} KB  ${size.line}${glb.length > 700 * 1024 ? '  TOO BIG (700 KB)' : ''}`);
    if (!size.ok || glb.length > 700 * 1024) bad++;
  }
  if (out === REFINED) writeFileSync(manifestFile, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 1) + '\n');
  process.exit(bad ? 1 : 0);
}
