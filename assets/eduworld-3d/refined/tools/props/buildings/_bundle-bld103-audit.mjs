import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const rows = readFileSync(`${scratch}/oc/runs/bld103/list.tsv`, 'utf8').trim().split('\n').map((s) => s.split('\t'));
function glb(file) {
  const bytes = readFileSync(file), size = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + size));
  const binary = bytes.subarray(28 + size);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    assert.equal(a.componentType, 5126);
    const components = { VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) =>
      binary.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || components * 4) + k * 4)));
  };
  return { bytes, json, binary, accessor };
}
const bounds = (p) => ({ min: [0, 1, 2].map((k) => Math.min(...p.map((v) => v[k]))),
  max: [0, 1, 2].map((k) => Math.max(...p.map((v) => v[k]))) });
const close = (a, b, message) => assert(Math.abs(a - b) < 1e-5, `${message}: ${a} != ${b}`);
const sameBounds = (a, b, name) => {
  for (const key of ['min', 'max']) for (let k = 0; k < 3; k++) close(a[key][k], b[key][k], `${name} ${key}[${k}]`);
};
let sharedHashes;
for (const [id, short, path, name, ws, ds, hs] of rows) {
  const refined = glb(`${root}/${path.split('/').at(-1)}`);
  const original = glb(`${scratch}/refine/orig-bld/${short}.glb`);
  const j = refined.json, primitives = j.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
  const all = primitives.flatMap((p) => refined.accessor(p.attributes.POSITION));
  const b = bounds(all), W = +ws, D = +ds, H = +hs;
  close(b.min[0], -W / 2, `${short} x minimum`); close(b.max[0], W / 2, `${short} x maximum`);
  close(b.min[1], 0, `${short} floor`); close(b.max[1], H, `${short} height`);
  close(b.min[2], -D / 2, `${short} z minimum`); close(b.max[2], D / 2, `${short} z maximum`);
  assert(points <= 10000, `${short}: too many points`);
  assert(refined.bytes.length <= 450 * 1024, `${short}: too many bytes`);
  assert(j.textures.length <= 6, `${short}: too many textures`);
  assert(all.every((v) => v.every(Number.isFinite)), `${short}: invalid positions`);
  for (const p of primitives) for (const normal of refined.accessor(p.attributes.NORMAL)) {
    assert(Math.abs(Math.hypot(...normal) - 1) < 1e-5, `${short}: invalid normal`);
  }
  // Compare the defining original structures independently of overall dimensions.
  const oldPrimitives = original.json.meshes[0].primitives;
  const oldMasonry = original.accessor(oldPrimitives[0].attributes.POSITION);
  const originalTower = bounds(oldMasonry.slice(360, 396));
  const primitiveOf = (mat) => primitives.find((p) => p.material === mat);
  sameBounds(originalTower, bounds(refined.accessor(primitiveOf(2).attributes.POSITION)), `${short} original tower`);
  const oldRoofAndWood = original.accessor(oldPrimitives[1].attributes.POSITION);
  const oldColors = original.accessor(oldPrimitives[1].attributes.COLOR_0);
  const canopy = oldRoofAndWood.filter((_, i) => Math.abs(oldColors[i][0] - 0.4851) < 0.0001);
  sameBounds(bounds(canopy), bounds(refined.accessor(primitiveOf(5).attributes.POSITION)), `${short} original canopy`);
  if (H > 10) {
    const originalHip = oldRoofAndWood.slice(624, 642);
    const currentHip = refined.accessor(primitiveOf(17).attributes.POSITION);
    const key = (p) => p.map((v) => v.toFixed(4)).join(',');
    assert.deepEqual([...new Set(currentHip.map(key))].sort(), [...new Set(originalHip.map(key))].sort(), `${short}: hipped roof changed`);
  }
  const hashes = [];
  for (const image of j.images) {
    const view = j.bufferViews[image.bufferView];
    const data = refined.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const info = await sharp(data).metadata();
    assert(info.width <= 256 && info.height <= 256, `${short}: oversized texture`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedHashes) assert.deepEqual(hashes, sharedHashes, `${short}: textures were not reused`);
  else sharedHashes = hashes;
  const manifest = JSON.parse(readFileSync(`${root}/manifest/building-${short}.json`, 'utf8'));
  assert.equal(manifest[id].file, path.split('/').at(-1));
  console.log(`${name}: ${(refined.bytes.length / 1024).toFixed(1)} KB | ${points} points | ${W} x ${D} x ${H} | floor 0 | ${j.textures.length} shared textures`);
}
console.log('PASS: exact centred bounds, budgets, normals, original tower/canopy/hip geometry, texture reuse, manifests.');
