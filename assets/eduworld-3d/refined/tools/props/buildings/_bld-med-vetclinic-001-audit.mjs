import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import make from './bld-med-vetclinic-001.mjs';
import { allParts, reset, sizeCheck } from '../../kit.mjs';

const file = new URL('../../../ew3d-bld-med-vetclinic-001-v1.glb', import.meta.url);
const row = {
  id: 'model:ew3d-bld-med-vetclinic-001', name: '반려동물 병원 & 놀이터',
  w: 5.1, d: 4.8, h: 5.24, entrance: { x: 0, z: 2.4, nx: 0, nz: 1 },
};
const data = readFileSync(file);
assert.equal(data.readUInt32LE(0), 0x46546c67);
assert.equal(data.readUInt32LE(8), data.length);
const jsonBytes = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonBytes).toString());
const binaryStart = 28 + jsonBytes;
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
const positionIds = [...new Set(primitives.map((p) => p.attributes.POSITION))];
const points = positionIds.reduce((sum, id) => sum + gltf.accessors[id].count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const id of positionIds) {
  const accessor = gltf.accessors[id], view = gltf.bufferViews[accessor.bufferView];
  const start = binaryStart + (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
  for (let i = 0; i < accessor.count; i++) for (let axis = 0; axis < 3; axis++) {
    const value = data.readFloatLE(start + i * stride + axis * 4);
    assert.ok(Number.isFinite(value), 'Nonfinite vertex');
    min[axis] = Math.min(min[axis], value); max[axis] = Math.max(max[axis], value);
  }
}
assert.ok(points <= 10000, `${points} points exceeds budget`);
assert.ok(data.length <= 450 * 1024, 'GLB exceeds 450 KB');
assert.ok(gltf.textures.length <= 6, 'Texture budget exceeded');
for (const [axis, size] of [[0, row.w], [1, row.h], [2, row.d]]) assert.ok(Math.abs(max[axis] - min[axis] - size) < 0.00001, 'Incorrect bounds');
assert.ok(Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001, 'Off-center plot');
assert.ok(Math.abs(min[1]) < 0.00001, 'Floor not at zero');
const images = [];
for (const image of gltf.images) {
  const view = gltf.bufferViews[image.bufferView], start = binaryStart + (view.byteOffset || 0);
  const { width, height } = await sharp(data.subarray(start, start + view.byteLength)).metadata();
  images.push({ width, height });
  assert.ok(width <= 512 && height <= 512, 'Oversized texture');
}
assert.equal(images.filter((image) => image.width > 256 || image.height > 256).length, 1, 'Only sign atlas may exceed 256 px');
assert.ok(gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'Glass must be opaque');
assert.equal(gltf.asset.extras.refines, row.id);
const manifest = JSON.parse(readFileSync(new URL('../../../manifest/building-bld-med-vetclinic-001.json', import.meta.url), 'utf8'));
assert.equal(manifest[row.id].refines, '7af22325bbfb657d8492833217ce9c1cae978a1a6ec37892356c4d7479266384');

reset();
const { materials } = await make(row);
for (const part of allParts()) assert.ok(Number.isInteger(part.material) && materials[part.material], 'Missing material reference');
const geometryPoints = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
assert.equal(geometryPoints, points, 'Generated geometry missing from GLB');
const glass = materials.findIndex((m) => m.name === 'opaque window glass');
const door = allParts().find((p) => p.material === glass && Math.abs((p.box.min[0] + p.box.max[0]) / 2 - row.entrance.x) < 0.0001 && p.box.min[2] > 2.3);
assert.ok(door && door.normals[2] === 1, 'Missing +z entrance glass');
assert.ok(Math.abs(door.positions[2] - row.entrance.z) < 0.02, 'Entrance does not align');
const signs = materials.findIndex((m) => m.name === 'clinic and play signs');
assert.ok(allParts().filter((p) => p.material === signs).length >= 7, 'Missing sign drawings');
console.log(JSON.stringify({
  file: file.pathname, bytes: data.length, KB: +(data.length / 1024).toFixed(2), decimalKB: +(data.length / 1000).toFixed(2),
  points, textures: gltf.textures.length, images,
  bounds: { min, max }, sizeLine: sizeCheck(row).line,
  entrance: { x: row.entrance.x, glassZ: door.positions[2], facing: '+z' },
  generatedParts: allParts().length, allPartsExported: geometryPoints === points, status: 'PASS',
}, null, 2));
