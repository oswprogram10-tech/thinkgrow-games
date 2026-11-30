// Audit the delivered GLB itself, including all POSITION accessors and images.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cul-marionette-001-v1.glb', import.meta.url);
const bytes = readFileSync(file);
assert.equal(bytes.readUInt32LE(0), 0x46546c67);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
const binaryOffset = 28 + jsonLength;
const positions = [...new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
const points = positions.reduce((sum, id) => sum + gltf.accessors[id].count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const id of positions) {
  const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
  const start = binaryOffset + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
    const value = bytes.readFloatLE(start + i * (view.byteStride ?? 12) + k * 4);
    assert(Number.isFinite(value));
    min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
  }
}
const images = [];
for (const image of gltf.images ?? []) {
  const view = gltf.bufferViews[image.bufferView], start = binaryOffset + (view.byteOffset ?? 0);
  const meta = await sharp(bytes.subarray(start, start + view.byteLength)).metadata();
  images.push({ width: meta.width, height: meta.height });
}
assert(points <= 10000, `${points} points exceeds 10000`);
assert(bytes.length <= 450 * 1024, `${bytes.length} bytes exceeds 450 KB`);
assert(gltf.textures.length <= 6);
assert(images.every((image, i) => image.width <= (i === 5 ? 512 : 256) && image.height <= 256));
assert(gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'));
const expectedMin = [-2.55, 0, -2.35], expectedMax = [2.55, 5.88, 2.35];
for (let k = 0; k < 3; k++) {
  assert(Math.abs(min[k] - expectedMin[k]) < 1e-5, `min ${k}: ${min[k]}`);
  assert(Math.abs(max[k] - expectedMax[k]) < 1e-5, `max ${k}: ${max[k]}`);
}
console.log(JSON.stringify({
  file: file.pathname, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
  points, textures: gltf.textures.length, images, min, max, opaque: true, budgets: 'PASS',
}, null, 2));
