// Read-only acceptance checks for this bundle; run after the four sequential builds.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { sourceComponents } from './_bundle-bld135-source.mjs';

const root = new URL('../../../', import.meta.url);
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld135/';
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
let sharedTextures;
for (const row of rows) {
  const file = readFileSync(new URL('ew3d-' + row.short + '.glb', root));
  const jsonLength = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + jsonLength));
  const binary = file.subarray(28 + jsonLength), primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const tolerance = 0.00002;
  assert(points <= 10000, row.short + ': point budget');
  assert(file.length <= 450 * 1024, row.short + ': file budget');
  assert(Math.abs(min[1]) < tolerance, row.short + ': floor');
  assert(Math.abs(min[0] + max[0]) < tolerance && Math.abs(min[2] + max[2]) < tolerance, row.short + ': centered');
  size.forEach((value, k) => assert(Math.abs(value - [row.w, row.d, row.h][k]) < tolerance, row.short + ': precise size'));
  assert(json.textures.length <= 6, row.short + ': texture budget');
  const textureHashes = [], textureSizes = [];
  for (const [i, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView];
    const bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(bytes).metadata();
    const limit = i === 0 ? 512 : 256;
    assert(metadata.width <= limit && metadata.height <= limit, row.short + ': texture resolution');
    textureSizes.push(metadata.width + 'x' + metadata.height);
    textureHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (sharedTextures) assert.deepEqual(textureHashes, sharedTextures, 'bundle textures must be reused');
  else sharedTextures = textureHashes;

  // Verify every original roof, entrance and glazing vertex survives the refinement.
  const vertexKeys = new Set();
  for (const a of positions) {
    const v = json.bufferViews[a.bufferView], base = (v.byteOffset || 0) + (a.byteOffset || 0);
    for (let i = 0; i < a.count; i++) vertexKeys.add([0, 1, 2].map(k => binary.readFloatLE(base + i * 12 + k * 4).toFixed(5)).join(','));
  }
  let preserved = 0;
  for (const component of sourceComponents(row.short)) {
    const isRoof = component.color[0] > 0.11 && component.color[0] < 0.13;
    const isGlass = Math.abs(component.color[0] - 0.3467) < 0.008;
    const isDoor = Math.abs(component.color[0] - 0.1384) < 0.008 && component.max[1] - component.min[1] > 1;
    if (!isRoof && !isGlass && !isDoor) continue;
    for (let i = 0; i < component.positions.length; i += 3) {
      assert(vertexKeys.has(component.positions.slice(i, i + 3).map(v => v.toFixed(5)).join(',')), row.short + ': source landmark vertex');
      preserved++;
    }
  }
  console.log(JSON.stringify({ model: row.short, KB: +(file.length / 1024).toFixed(1), points,
    sizeLine: size.map(v => v.toFixed(3)).join(' x ') + ` (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`,
    textures: textureSizes, sourceLandmarkVerticesPreserved: preserved, entrance: row.entrance }));
}
const comparison = await sharp(run + 'cmp.png').metadata();
assert(comparison.width === 960 && comparison.height === 3040, 'final comparison includes all original/refined front/back views');
console.log('PASS: all four budgets, dimensions, centers, floors, shared textures, landmark vertices, and final comparison.');
