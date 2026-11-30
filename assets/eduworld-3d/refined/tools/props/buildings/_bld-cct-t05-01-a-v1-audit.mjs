import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const path = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t05-01-a-v1.glb';
const glb = readFileSync(path);
assert.equal(glb.readUInt32LE(0), 0x46546c67);
const jsonLength = glb.readUInt32LE(12);
const json = JSON.parse(glb.subarray(20, 20 + jsonLength));
const binOffset = 28 + jsonLength;
const positions = json.meshes.flatMap((m) => m.primitives.map((p) => json.accessors[p.attributes.POSITION]));
const points = positions.reduce((sum, a) => sum + a.count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const a of positions) {
  const v = json.bufferViews[a.bufferView];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
    const n = glb.readFloatLE(binOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
    assert(Number.isFinite(n));
    min[k] = Math.min(min[k], n);
    max[k] = Math.max(max[k], n);
  }
}
const textures = [];
for (const image of json.images || []) {
  const v = json.bufferViews[image.bufferView];
  const meta = await sharp(glb.subarray(binOffset + (v.byteOffset || 0), binOffset + (v.byteOffset || 0) + v.byteLength)).metadata();
  textures.push({ width: meta.width, height: meta.height });
}
const result = {
  file: path, bytes: glb.length, KB: Number((glb.length / 1024).toFixed(2)), points,
  textures, min, max, dimensions: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
};
console.log(JSON.stringify(result, null, 2));
assert(points <= 10000, 'Point budget exceeded');
assert(glb.length <= 450 * 1024, '450 KB budget exceeded');
assert(textures.length <= 6, 'Texture count exceeded');
assert(textures.every((t, i) => t.width <= (i === 5 ? 512 : 256) && t.height <= 256));
for (const [axis, expected] of [[0, 7.34], [1, 4.1983], [2, 7.722]])
  assert(Math.abs(max[axis] - min[axis] - expected) < 0.00001, 'Incorrect dimensions');
assert(Math.abs(min[1]) < 0.000001, 'Model not grounded');
assert(Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001, 'Model not centered');
console.log('PASS: geometry, exact dimensions, centering, grounding and texture budgets.');
