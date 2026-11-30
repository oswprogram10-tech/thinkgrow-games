import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-civ-archives-001-v1.glb', import.meta.url);
const buffer = readFileSync(file);
assert.equal(buffer.readUInt32LE(0), 0x46546c67);
assert.equal(buffer.readUInt32LE(8), buffer.length);
const jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
const binary = 28 + jsonLength;
const positions = gltf.meshes.flatMap(mesh => mesh.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
const points = positions.reduce((sum, accessor) => sum + accessor.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
const expectedMin = [-2.46, 0, -2.26], expectedMax = [2.46, 5.88, 2.26];
for (let k = 0; k < 3; k++) {
  assert(Math.abs(min[k] - expectedMin[k]) < .00001, `min ${k}: ${min[k]}`);
  assert(Math.abs(max[k] - expectedMax[k]) < .00001, `max ${k}: ${max[k]}`);
}
assert(points <= 10000, `${points} points exceeds town budget`);
assert(buffer.length <= 450 * 1024, `${buffer.length} bytes exceeds town budget`);
assert(gltf.textures.length <= 6, 'texture budget');
assert(gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'all surfaces must be opaque');
const textures = [];
for (const [i, image] of gltf.images.entries()) {
  const view = gltf.bufferViews[image.bufferView];
  const start = binary + (view.byteOffset || 0);
  const metadata = await sharp(buffer.subarray(start, start + view.byteLength)).metadata();
  assert(metadata.width <= (i === 5 ? 512 : 256));
  assert(metadata.height <= 256);
  textures.push(`${metadata.width}x${metadata.height}`);
}
const manifest = JSON.parse(readFileSync(new URL('../../../manifest/building-bld-civ-archives-001.json', import.meta.url), 'utf8'));
assert.equal(manifest['model:ew3d-bld-civ-archives-001'].refines, '9c2a6c859626d90c13b9f0cfd9ebc097575d3133175870406cfeb1f47e301d18');
console.log(JSON.stringify({ KB: +(buffer.length / 1024).toFixed(2), bytes: buffer.length, points, bounds: { min, max }, textures }, null, 2));
