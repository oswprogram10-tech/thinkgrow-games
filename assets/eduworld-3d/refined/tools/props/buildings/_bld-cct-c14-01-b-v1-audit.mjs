import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cct-c14-01-b-v1.glb', import.meta.url);
const data = readFileSync(file);
assert.equal(data.readUInt32LE(0), 0x46546c67);
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
const binaryStart = 28 + jsonLength;
const primitives = gltf.meshes.flatMap((m) => m.primitives);
const positionIds = [...new Set(primitives.map((p) => p.attributes.POSITION))];
const points = positionIds.reduce((sum, i) => sum + gltf.accessors[i].count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const i of positionIds) {
  const a = gltf.accessors[i], view = gltf.bufferViews[a.bufferView];
  assert.equal(a.componentType, 5126);
  const stride = view.byteStride || 12;
  const offset = binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0);
  for (let p = 0; p < a.count; p++) for (let axis = 0; axis < 3; axis++) {
    const v = data.readFloatLE(offset + p * stride + axis * 4);
    assert.ok(Number.isFinite(v));
    min[axis] = Math.min(min[axis], v);
    max[axis] = Math.max(max[axis], v);
  }
}
const images = [];
for (const image of gltf.images || []) {
  const v = gltf.bufferViews[image.bufferView];
  const offset = binaryStart + (v.byteOffset || 0);
  const m = await sharp(data.subarray(offset, offset + v.byteLength)).metadata();
  images.push({ width: m.width, height: m.height });
}
const size = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
assert.ok(points <= 10000, `Point budget: ${points}`);
assert.ok(data.length <= 450 * 1024, `Byte budget: ${data.length}`);
assert.ok(images.length <= 6);
images.forEach((image, i) => {
  const limit = i === 4 ? 512 : 256;
  assert.ok(image.width <= limit && image.height <= limit);
});
assert.ok(gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'));
for (const [axis, wanted] of Object.entries({ w: 6.5704, d: 4.4864, h: 5.2 })) {
  assert.ok(Math.abs(size[axis] - wanted) < 0.001, `${axis}: ${size[axis]} vs ${wanted}`);
}
assert.ok(Math.abs(min[1]) < 0.00001);
assert.ok(Math.abs(min[0] + max[0]) < 0.00001);
assert.ok(Math.abs(min[2] + max[2]) < 0.00001);
console.log(JSON.stringify({ file: file.pathname, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: images.length, images, min, max, size, opaque: true, status: 'PASS' }, null, 2));
