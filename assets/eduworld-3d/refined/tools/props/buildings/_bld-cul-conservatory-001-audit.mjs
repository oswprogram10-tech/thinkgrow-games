import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { allParts, reset, sizeCheck } from '../../kit.mjs';
import make from './bld-cul-conservatory-001.mjs';

const row = { id: 'model:ew3d-bld-cul-conservatory-001', name: '음악 콘서바토리 & 하프홀', w: 5.2, d: 4.9, h: 5.56, entrance: { x: 0, z: 2.45, nx: 0, nz: 1 } };
const output = new URL('../../../ew3d-bld-cul-conservatory-001-v1.glb', import.meta.url);
const bytes = readFileSync(output);
assert.equal(bytes.readUInt32LE(0), 0x46546c67);
assert.equal(bytes.readUInt32LE(8), bytes.length);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binStart = 28 + jsonLength;
let points = 0;
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
  const accessor = gltf.accessors[primitive.attributes.POSITION];
  points += accessor.count;
  const view = gltf.bufferViews[accessor.bufferView];
  for (let i = 0; i < accessor.count; i++) for (let axis = 0; axis < 3; axis++) {
    const v = bytes.readFloatLE(binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + axis * 4);
    assert.ok(Number.isFinite(v));
    min[axis] = Math.min(min[axis], v); max[axis] = Math.max(max[axis], v);
  }
}
assert.ok(points <= 10_000, `${points} points exceeds 10,000`);
assert.ok(bytes.length <= 450 * 1024, 'Exceeds 450 KB');
assert.ok(gltf.textures.length <= 6, 'Exceeds six textures');
const textureSizes = [];
for (let i = 0; i < gltf.images.length; i++) {
  const view = gltf.bufferViews[gltf.images[i].bufferView];
  const meta = await sharp(bytes.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength)).metadata();
  assert.ok(meta.width <= (i === 4 ? 512 : 256) && meta.height <= 256, 'Texture dimensions exceed the spec');
  textureSizes.push(`${meta.width}x${meta.height}`);
}
for (let axis = 0; axis < 3; axis++) {
  assert.ok(Math.abs(min[axis] - [-2.6, 0, -2.45][axis]) < .00001);
  assert.ok(Math.abs(max[axis] - [2.6, 5.56, 2.45][axis]) < .00001);
}
assert.ok(gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'));

// Structural contact audit: every solid must join the ground-supported assembly.
// This catches accidental gaps in small props, brackets, and roof ornaments.
reset();
await make(row);
const solids = allParts().map((p, index) => ({ ...p, index })).filter((p) => !p.decal);
const joined = new Set([0]);
const touch = (a, b) => [0, 1, 2].every((axis) => a.box.min[axis] <= b.box.max[axis] + .006 && b.box.min[axis] <= a.box.max[axis] + .006);
let changed = true;
while (changed) {
  changed = false;
  for (let i = 0; i < solids.length; i++) if (!joined.has(i)) {
    for (const j of joined) if (touch(solids[i], solids[j])) { joined.add(i); changed = true; break; }
  }
}
const unsupported = solids.filter((_, i) => !joined.has(i)).map((p) => ({ index: p.index, material: p.material, box: p.box }));
const size = sizeCheck(row);
console.log(JSON.stringify({ KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points, textures: textureSizes, bounds: { min, max }, size: size.line, solidParts: solids.length, unsupported }, null, 2));
assert.ok(size.ok);
assert.equal(unsupported.length, 0, 'Some solid parts have no contact with the building or ground');
