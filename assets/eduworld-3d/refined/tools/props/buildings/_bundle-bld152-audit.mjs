// Read-only verification of the four final artifacts and their shared textures.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import make from './_bundle-bld152.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld152';
const output = new URL('../../../', import.meta.url);
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedImages;
for (const row of rows) {
  reset();
  const recipe = await make(row), expectedCount = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  const file = basename(row.path), data = readFileSync(new URL(file, output));
  const jsonLength = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + jsonLength));
  const bin = data.subarray(28 + jsonLength), primitives = json.meshes.flatMap((m) => m.primitives);
  const accessors = primitives.map((p) => json.accessors[p.attributes.POSITION]);
  const points = accessors.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const desired = [row.w, row.d, row.h];
  if (points !== expectedCount || points > 15000 || data.length > 700 * 1024) throw new Error(`Budget / stale artifact: ${row.short}`);
  if (actual.some((v, i) => Math.abs(v - desired[i]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001)
    throw new Error(`Exact bounds: ${row.short} ${JSON.stringify({ min, max })}`);
  if (json.textures.length > 6 || recipe.bake.strength !== 0.15) throw new Error(`Texture / shade rules: ${row.short}`);
  const glass = json.materials.find((m) => m.name === 'glass');
  if (glass.alphaMode || glass.pbrMetallicRoughness.baseColorFactor.join(',') !== '0.3467040658,0.6239603758,0.5583403707,1') throw new Error(`Original glass: ${row.short}`);
  const images = await Promise.all(json.images.map(async (image, i) => {
    const view = json.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    if (width > (i === 0 ? 512 : 256) || height > (i === 0 ? 512 : 256)) throw new Error(`Texture resolution: ${row.short}`);
    return createHash('sha256').update(bytes).digest('hex');
  }));
  if (sharedImages && images.join(',') !== sharedImages.join(',')) throw new Error(`Textures are not reused: ${row.short}`);
  sharedImages = images;
  for (const part of allParts()) {
    if (!part.positions.every(Number.isFinite) || !part.normals.every(Number.isFinite) || part.indices.some((i) => i < 0 || i >= part.positions.length / 3)) throw new Error(`Invalid geometry: ${row.short}`);
  }
  console.log(`${row.short}: ${(data.length / 1024).toFixed(1)} KB | ${points} points | ${json.textures.length} shared textures`);
  console.log(`  ${sizeCheck(row).line}`);
  console.log(`  Exact w x d x h: ${actual.map((v) => v.toFixed(6)).join(' x ')}; entrance ${JSON.stringify(row.entrance)}`);
}
console.log('PASS: exact centered bounds, floor y=0, point and file budgets, original flat glass, shared texture hashes, and valid geometry.');
