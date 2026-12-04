// Final artifact checks for bld062, including true GLB accessor counts/bounds.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { accessor, bounds, readGlb } from './_bundle-bld062-source.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld062/list.tsv';
const rows = readFileSync(list, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

let sharedTextures;
for (const row of rows) {
  const file = row.path.split('/').pop(), glb = readGlb(root + file), { json } = glb;
  const primitives = json.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const all = bounds(primitives.flatMap((p) => accessor(glb, p.attributes.POSITION)));
  const got = [all.max[0] - all.min[0], all.max[2] - all.min[2], all.max[1] - all.min[1]];
  if (got.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error(row.short + ': catalog envelope mismatch');
  if (Math.abs(all.min[1]) > 1e-6 || Math.abs(all.min[0] + all.max[0]) > 1e-6 || Math.abs(all.min[2] + all.max[2]) > 1e-6) throw Error(row.short + ': ground or center mismatch');
  if (points > 15000 || glb.bytes.length > 700 * 1024 || json.textures.length > 6) throw Error(row.short + ': budget exceeded');
  for (const p of primitives) {
    const position = accessor(glb, p.attributes.POSITION), normal = accessor(glb, p.attributes.NORMAL), indices = accessor(glb, p.indices);
    if ([...position, ...normal].some((v) => !Number.isFinite(v))) throw Error('Nonfinite geometry');
    if (indices.some((v) => v < 0 || v >= position.length / 3)) throw Error('Index outside accessor');
  }
  const doorMaterial = json.materials.findIndex((m) => m.name === 'Original flat door glass at entrance');
  const door = bounds(primitives.filter((p) => p.material === doorMaterial).flatMap((p) => accessor(glb, p.attributes.POSITION)));
  if (Math.abs((door.min[0] + door.max[0]) / 2 - row.entrance.x) > 1e-6 || Math.abs(door.max[2] - row.entrance.z) > 1e-6) throw Error(row.short + ': entrance misplaced');
  const hashes = [], textureSizes = [];
  for (let i = 0; i < json.images.length; i++) {
    const image = json.images[i], view = json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const meta = await sharp(bytes).metadata(), limit = i === 0 ? 512 : 256;
    if (meta.width > limit || meta.height > limit) throw Error(row.short + ': texture too large');
    hashes.push(createHash('sha256').update(bytes).digest('hex')); textureSizes.push(`${meta.width}x${meta.height}`);
  }
  if (sharedTextures && hashes.some((hash, i) => hash !== sharedTextures[i])) throw Error('Textures differ across bundle');
  sharedTextures = hashes;
  const manifest = JSON.parse(readFileSync(root + 'manifest/building-' + row.short + '.json', 'utf8'));
  if (manifest[row.id]?.file !== file || manifest[row.id]?.path !== row.path) throw Error(row.short + ': manifest mismatch');
  console.log(`${row.name} | ${row.short} | ${(glb.bytes.length / 1024).toFixed(2)} KB | ${points} points | ${json.textures.length} shared textures (${textureSizes.join(', ')})`);
  console.log(`${got.map((v) => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${all.min[1].toFixed(3)}; centered; entrance (${row.entrance.x}, ${row.entrance.z}) facing +z`);
}
console.log('PASS: exact catalog envelopes, centered, y=0, entrance planes, geometry, budgets, shared textures and manifests.');
