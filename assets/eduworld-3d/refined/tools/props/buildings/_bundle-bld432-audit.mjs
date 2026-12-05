import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const close = (a, b) => Math.abs(a - b) < 0.00001;
const bundleImages = [];

for (let variant = 1; variant <= 4; variant++) {
  const row = buildingRow(`model:ew3d-bld-res-urban-terraced-apartment-00${variant}-v1`);
  const file = basename(row.path), bytes = readFileSync(resolve(root, file)), jsonSize = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize)), binary = bytes.subarray(28 + jsonSize);
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const accessors = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  assert(points <= 10000, `${row.short}: point budget`);
  assert(bytes.length <= 450 * 1024, `${row.short}: size budget`);
  assert((gltf.textures?.length ?? 0) <= 6, `${row.short}: texture budget`);
  for (const [k, low, high] of [[0, -row.w / 2, row.w / 2], [1, 0, row.h], [2, -row.d / 2, row.d / 2]]) {
    assert(close(min[k], low) && close(max[k], high), `${row.short}: exact centered bounds on axis ${k}`);
  }
  const doorMaterial = gltf.materials.findIndex(m => m.name === 'Original saturated dark green entry leaf and passage');
  const doorPrimitive = primitives.find(p => p.material === doorMaterial), a = gltf.accessors[doorPrimitive.attributes.POSITION];
  const view = gltf.bufferViews[a.bufferView], offset = binary.byteOffset + (view.byteOffset || 0) + (a.byteOffset || 0);
  const positions = new Float32Array(binary.buffer, offset, a.count * 3);
  for (const x of [row.entrance.x - .41, row.entrance.x + .41]) {
    assert(Array.from({ length: a.count }, (_, i) => i).some(i => close(positions[i * 3], x) && close(positions[i * 3 + 1], .16) && close(positions[i * 3 + 2], row.entrance.z)), `${row.short}: entrance leaf at marker`);
  }
  const hashes = [];
  for (const image of gltf.images || []) {
    const v = gltf.bufferViews[image.bufferView], data = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength), meta = await sharp(data).metadata();
    assert(meta.width <= 256 && meta.height <= 256, `${row.short}: image resolution`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  bundleImages.push(hashes);
  const manifest = JSON.parse(readFileSync(resolve(root, 'manifest', `building-${row.short}.json`), 'utf8'));
  assert.equal(manifest[row.id].file, file);
  console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB | ${points} points | ${gltf.textures.length} shared textures`);
  console.log(`  ${(max[0] - min[0]).toFixed(3)} x ${(max[2] - min[2]).toFixed(3)} x ${(max[1] - min[1]).toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`);
  console.log(`  centered bounds and entrance (${row.entrance.x}, ${row.entrance.z}; normal ${row.entrance.nx}, ${row.entrance.nz}) PASS`);
}
for (const hashes of bundleImages.slice(1)) assert.deepEqual(hashes, bundleImages[0], 'all textures reused across the bundle');
console.log('PASS: all budgets, exact centered dimensions, floor levels, entrance markers, image sizes, texture reuse, and manifests.');
