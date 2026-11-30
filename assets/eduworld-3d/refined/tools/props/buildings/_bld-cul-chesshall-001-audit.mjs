// Read-only audit of this building's generated GLB, including embedded texture sizes.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cul-chesshall-001-v1.glb', import.meta.url);
const bytes = readFileSync(file);
assert.equal(bytes.readUInt32LE(0), 0x46546c67);
const jsonSize = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize));
const binaryOffset = 28 + jsonSize;
const accessors = [...new Set(gltf.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))];
const points = accessors.reduce((sum, index) => sum + gltf.accessors[index].count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const index of accessors) {
  const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
  const start = binaryOffset + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
    const value = bytes.readFloatLE(start + i * (view.byteStride ?? 12) + k * 4);
    assert(Number.isFinite(value));
    min[k] = Math.min(min[k], value);
    max[k] = Math.max(max[k], value);
  }
}
const images = [];
for (const image of gltf.images) {
  const view = gltf.bufferViews[image.bufferView];
  const start = binaryOffset + (view.byteOffset ?? 0);
  const meta = await sharp(bytes.subarray(start, start + view.byteLength)).metadata();
  images.push({ width: meta.width, height: meta.height });
}
assert(points <= 10_000, `${points} points`);
assert(bytes.length <= 450 * 1024, `${bytes.length} bytes`);
assert(gltf.textures.length <= 6);
assert(images.every((image, i) => image.width <= (i === 4 ? 512 : 256) && image.height <= 256));
assert(gltf.materials.every((material) => !material.alphaMode || material.alphaMode === 'OPAQUE'));
assert(Math.abs(min[0] + 2.6) < 1e-5 && Math.abs(max[0] - 2.6) < 1e-5);
assert(Math.abs(min[2] + 2.4) < 1e-5 && Math.abs(max[2] - 2.4) < 1e-5);
assert(Math.abs(min[1]) < 1e-5 && Math.abs(max[1] - 5.9) < 1e-5);
console.log(JSON.stringify({ file: file.pathname, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2),
  points, textures: gltf.textures.length, textureDimensions: images, min, max,
  size: { w: +(max[0] - min[0]).toFixed(3), d: +(max[2] - min[2]).toFixed(3), h: +(max[1] - min[1]).toFixed(3) },
  opaque: true, budgets: 'PASS' }, null, 2));
