// Read-only check of the built bundle: actual POSITION counts and bounds, byte
// budgets, opaque materials, image dimensions and byte-identical shared textures.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const MODELS = [
  ['fac-mf-227-v1', 3.6, 3, 1.65], ['fac-mf-436-v1', 3.6, 3, 1.65],
  ['fac-mf-448-v1', 3.6, 3, 1.65], ['fac-mf-447-v1', 5, 4, 2],
  ['fac-mf-225-v1', 3.6, 3, 1.65], ['fac-mf-229-v1', 3.6, 3, 1.65],
];
let sharedImages;
for (const [short, w, d, h] of MODELS) {
  const data = readFileSync(new URL('../../../ew3d-' + short + '.glb', import.meta.url));
  const jsonLength = data.readUInt32LE(12), j = JSON.parse(data.subarray(20, 20 + jsonLength));
  const binary = data.subarray(28 + jsonLength), positions = new Set();
  for (const mesh of j.meshes) for (const p of mesh.primitives) positions.add(p.attributes.POSITION);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  for (const ai of positions) {
    const a = j.accessors[ai], v = j.bufferViews[a.bufferView]; points += a.count;
    for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
      const x = binary.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
      assert(Number.isFinite(x), `${short}: non-finite position`);
      min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
    }
  }
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], wanted = [w, d, h];
  got.forEach((v, k) => assert(Math.abs(v - wanted[k]) < 1e-5, `${short}: incorrect catalog dimension`));
  assert(Math.abs(min[1]) < 1e-6 && Math.abs(max[0] + min[0]) < 1e-6 && Math.abs(max[2] + min[2]) < 1e-6, `${short}: floor/centering`);
  assert(points <= 10000, `${short}: point budget`);
  assert(data.length <= 450 * 1024, `${short}: file budget`);
  assert((j.textures || []).length <= 6, `${short}: texture budget`);
  assert(j.materials.every((m) => (!m.alphaMode || m.alphaMode === 'OPAQUE') && m.pbrMetallicRoughness.baseColorFactor[3] === 1), `${short}: transparency`);
  const imageHashes = [];
  for (const image of j.images) {
    const v = j.bufferViews[image.bufferView], bytes = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
    const info = await sharp(bytes).metadata();
    assert(info.width <= 512 && info.height <= 512, `${short}: image dimensions`);
    if (info.hasAlpha) {
      const stats = await sharp(bytes).ensureAlpha().stats();
      assert(stats.channels[3].min === 255, `${short}: non-opaque texture`);
    }
    imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(imageHashes, sharedImages, `${short}: shared texture bytes differ`);
  else sharedImages = imageHashes;
  console.log(`${short}: ${(data.length / 1024).toFixed(1)} KB (${data.length} bytes), ${points} points, ${j.textures.length} textures; ${got.map((v) => v.toFixed(3)).join(' x ')} (catalog ${w} x ${d} x ${h}), floor at ${min[1].toFixed(3)}`);
}
console.log('PASS: all six catalog envelopes, point/file budgets and shared opaque textures.');
