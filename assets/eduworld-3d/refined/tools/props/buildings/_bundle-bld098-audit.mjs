import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';

const shorts = ['bld-cct-l11-06-a-v1', 'bld-cct-l11-06-b-v1', 'bld-cct-l11-07-a-v1', 'bld-cct-l11-07-b-v1'];
let sharedImages;
for (const short of shorts) {
  const row = buildingRow('model:ew3d-' + short);
  const bytes = readFileSync(new URL('../../../' + basename(row.path), import.meta.url));
  const jsonLength = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const primitive of primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION], view = gltf.bufferViews[accessor.bufferView];
    const start = (accessor.byteOffset || 0) + (view.byteOffset || 0);
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const n = bin.readFloatLE(start + i * (view.byteStride || 12) + k * 4);
      assert(Number.isFinite(n));
      min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
    }
  }
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  for (const [i, expected] of [row.w, row.d, row.h].entries()) assert(Math.abs(got[i] - expected) < 0.000005, `${short}: size ${got[i]} != ${expected}`);
  assert(Math.abs(min[1]) < 0.000005, 'floor');
  assert(Math.abs(min[0] + max[0]) < 0.000005 && Math.abs(min[2] + max[2]) < 0.000005, 'centred');
  assert(points <= 10000, 'point budget');
  assert(bytes.length <= 450 * 1024, 'file budget');
  assert((gltf.textures || []).length <= 6, 'texture budget');
  const hashes = [];
  const sizes = [];
  for (const image of gltf.images || []) {
    const view = gltf.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const info = await sharp(data).metadata();
    assert(info.width <= 256 && info.height <= 256, 'texture dimensions');
    sizes.push(`${info.width}x${info.height}`);
    hashes.push(createHash('sha256').update(data).digest('hex'));
  }
  if (sharedImages) assert.deepEqual(hashes, sharedImages, 'textures shared across the bundle');
  sharedImages = hashes;
  reset();
  const make = (await import('./' + short + '.mjs')).default;
  const result = await make(row);
  const entrance = allParts().find((part) => part.feature === 'catalog entrance leaf');
  assert(entrance, 'physical entrance door');
  assert(Math.abs((entrance.box.min[0] + entrance.box.max[0]) / 2 - row.entrance.x) < 1e-8, 'entrance x');
  assert(Math.abs(entrance.box.max[2] - row.entrance.z) < 1e-8, 'entrance z');
  assert.equal(result.bake.strength, 0.15);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${sizes.join(', ')}; entrance (${row.entrance.x}, ${row.entrance.z}) +z`);
  console.log('  ' + sizeCheck(row).line);
}
console.log('PASS: exact bounds, floor, centring, doors, budgets, and two identical shared textures.');
