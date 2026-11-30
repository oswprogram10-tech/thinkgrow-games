// Read-only delivery audit for this building. No shared files are modified.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cct-c21-01-a-v1.glb', import.meta.url);
const b = readFileSync(file);
assert.equal(b.readUInt32LE(0), 0x46546c67);
assert.equal(b.readUInt32LE(8), b.length);
const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n));
const bin = b.subarray(28 + n);
const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
const points = positions.reduce((sum, p) => sum + p.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
const images = await Promise.all(j.images.map(async image => {
  const v = j.bufferViews[image.bufferView];
  const imageBytes = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const metadata = await sharp(imageBytes).metadata();
  return { width: metadata.width, height: metadata.height };
}));
assert(points <= 10000, `Point budget exceeded: ${points}`);
assert(b.length <= 450 * 1024, `File budget exceeded: ${b.length} bytes`);
assert(j.textures.length <= 6);
images.forEach((image, i) => {
  assert(image.width <= (i === 4 ? 512 : 256));
  assert(image.height <= 256);
});
assert(j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'));
[5.12, 4.555, 3.33].forEach((v, k) => assert(Math.abs(v - size[k]) < 0.00001));
assert(Math.abs(min[1]) < 0.00001);
assert(Math.abs(min[0] + max[0]) < 0.00001);
assert(Math.abs(min[2] + max[2]) < 0.00001);
console.log(JSON.stringify({ file: file.pathname, bytes: b.length,
  KB: +(b.length / 1024).toFixed(2), points, textures: j.textures.length,
  images, size_w_d_h: size.map(v => +v.toFixed(5)),
  min: min.map(v => +v.toFixed(5)), max: max.map(v => +v.toFixed(5)),
  opaque: true, result: 'PASS' }, null, 2));
