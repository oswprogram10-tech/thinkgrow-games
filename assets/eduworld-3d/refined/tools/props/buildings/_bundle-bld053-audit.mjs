import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';
import make from './_bundle-bld053.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
let sharedImages;
for (const n of [205, 206, 207, 208]) {
  const id = `model:ew3d-fac-mf-${n}-v1`, row = buildingRow(id);
  const data = readFileSync(`${root}ew3d-${row.short}.glb`);
  assert.equal(data.readUInt32LE(0), 0x46546c67);
  assert.equal(data.readUInt32LE(8), data.length);
  const jsonLength = data.readUInt32LE(12), gltf = JSON.parse(data.subarray(20, 20 + jsonLength));
  const binary = data.subarray(28 + jsonLength);
  const positions = gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => gltf.accessors[p.attributes.POSITION]));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) assert.ok(Math.abs(max[k] - min[k] - expected[k]) < 0.000002, `${id}: exact dimension ${k}`);
  assert.ok(Math.abs(min[1]) < 0.000001, `${id}: floor`);
  for (const k of [0, 2]) assert.ok(Math.abs(max[k] + min[k]) < 0.000002, `${id}: centered ${k}`);
  assert.ok(points <= 10000, `${id}: points ${points}`);
  assert.ok(data.length <= 450 * 1024, `${id}: size ${data.length}`);
  assert.ok(gltf.images.length <= 6, `${id}: textures`);
  const hashes = [];
  const images = [];
  for (const [i, image] of gltf.images.entries()) {
    const view = gltf.bufferViews[image.bufferView];
    const bytes = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const metadata = await sharp(bytes).metadata();
    assert.ok(metadata.width <= (i === 0 ? 512 : 256) && metadata.height <= 256);
    hashes.push(createHash('sha256').update(bytes).digest('hex'));
    images.push(`${metadata.width}x${metadata.height}`);
  }
  if (sharedImages) assert.deepEqual(hashes, sharedImages, 'Bundle image reuse');
  else sharedImages = hashes;
  const manifest = JSON.parse(readFileSync(`${root}manifest/building-${row.short}.json`, 'utf8'));
  assert.equal(manifest[id].file, `ew3d-${row.short}.glb`);
  reset();
  const { bake } = await make(row);
  assert.equal(allParts().reduce((sum, p) => sum + p.positions.length / 3, 0), points, 'GLB is the current script output');
  assert.equal(bake.strength, 0.15);
  assert.ok(sizeCheck(row).ok);
  console.log(`${row.short}: ${(data.length / 1024).toFixed(1)} KB; ${points} points; ${gltf.images.length} shared textures (${images.join(', ')})`);
  console.log(sizeCheck(row).line);
}
console.log('PASS: exact dimensions, centered footprints, y=0, current geometry, manifests, shared textures, and all budgets.');
