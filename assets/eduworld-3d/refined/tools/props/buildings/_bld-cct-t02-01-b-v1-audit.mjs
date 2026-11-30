import fs from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t02-01-b-v1.glb';
const buf = fs.readFileSync(file);
assert.equal(buf.readUInt32LE(0), 0x46546c67);
assert.equal(buf.readUInt32LE(4), 2);
assert.equal(buf.readUInt32LE(8), buf.length);
const jsonLength = buf.readUInt32LE(12);
const j = JSON.parse(buf.subarray(20, 20 + jsonLength));
const bin = buf.subarray(28 + jsonLength);
const primitives = j.meshes.flatMap(m => m.primitives);
const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => j.accessors[p.attributes.POSITION].min[k])));
const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => j.accessors[p.attributes.POSITION].max[k])));
const expectedMin = [-9.3744 / 2, 0, -7.3221 / 2], expectedMax = [9.3744 / 2, 4.73, 7.3221 / 2];
for (let k = 0; k < 3; k++) {
  assert.ok(Math.abs(min[k] - expectedMin[k]) < 1e-6, `minimum axis ${k}: ${min[k]}`);
  assert.ok(Math.abs(max[k] - expectedMax[k]) < 1e-6, `maximum axis ${k}: ${max[k]}`);
}
assert.ok(points <= 10000, `point budget: ${points}`);
assert.ok(buf.length <= 450 * 1024, `file budget: ${buf.length}`);
assert.ok(j.textures.length <= 6);
const textures = [];
for (const image of j.images) {
  const view = j.bufferViews[image.bufferView];
  const data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const metadata = await sharp(data).metadata();
  assert.ok(metadata.width <= 256 && metadata.height <= 256);
  textures.push(`${metadata.width}x${metadata.height}`);
}
for (const p of primitives) {
  const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
  const offset = (v.byteOffset || 0) + (a.byteOffset || 0);
  for (let i = 0; i < a.count * 3; i++) assert.ok(Number.isFinite(bin.readFloatLE(offset + i * 4)));
  assert.equal(j.accessors[p.attributes.NORMAL].count, a.count);
  assert.equal(j.accessors[p.attributes.COLOR_0].count, a.count);
  assert.equal(j.accessors[p.attributes.TEXCOORD_0].count, a.count);
  const index = j.accessors[p.indices], indexView = j.bufferViews[index.bufferView];
  const start = (indexView.byteOffset || 0) + (index.byteOffset || 0);
  assert.equal(index.componentType, 5123);
  for (let i = 0; i < index.count; i++) assert.ok(bin.readUInt16LE(start + i * 2) < a.count);
}
assert.ok(j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'));
console.log(JSON.stringify({ file, bytes: buf.length, KB: +(buf.length / 1024).toFixed(2), points,
  textures: textures.length, textureSizes: textures, bounds: { min, max },
  size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
  entrance: { x: 3.7372, z: 2.66954, nx: 0, nz: 1 },
  checks: 'Exact centered bounds, ground level, budgets, opaque materials, finite geometry, and index ranges passed.',
}, null, 2));
