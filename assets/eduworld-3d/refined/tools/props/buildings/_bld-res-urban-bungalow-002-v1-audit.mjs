import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-res-urban-bungalow-002-v1.glb', import.meta.url);
const bytes = readFileSync(file);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binary = bytes.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
const positions = primitives.map((p) => gltf.accessors[p.attributes.POSITION]);
const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
const textures = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  textures.push([metadata.width, metadata.height]);
}
const doorPrimitive = primitives.find((p) => gltf.materials[p.material].name === 'Entrance door facing +z');
const door = gltf.accessors[doorPrimitive.attributes.POSITION];
const doorView = gltf.bufferViews[gltf.accessors[doorPrimitive.attributes.NORMAL].bufferView];
const doorNormals = Array.from({ length: door.count }, (_, i) => [0, 1, 2].map((k) =>
  binary.readFloatLE((doorView.byteOffset || 0) + (i * 3 + k) * 4)));

console.log(JSON.stringify({
  file: file.pathname,
  bytes: bytes.length,
  KB: +(bytes.length / 1024).toFixed(2),
  points,
  textureCount: textures.length,
  texturePixels: textures,
  bounds: { min, max },
  dimensions: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
  entrance: { x: (door.min[0] + door.max[0]) / 2, z: door.max[2], frontNormal: [0, 0, 1] },
  opaqueMaterials: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
}, null, 2));

assert(points <= 10000, 'town point budget');
assert(bytes.length <= 450 * 1024, 'town file-size budget');
assert(textures.length <= 6, 'texture count');
assert(textures.every(([w, h]) => w <= 256 && h <= 256), 'texture resolution');
assert(Math.abs(min[1]) < 0.00001, 'ground level');
assert(Math.abs(max[0] - min[0] - 5.76) < 0.00001, 'catalog width');
assert(Math.abs(max[2] - min[2] - 4.765) < 0.00001, 'catalog depth');
assert(Math.abs(max[1] - min[1] - 2.6783) < 0.00001, 'catalog height');
assert(Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001, 'centered footprint');
assert(Math.abs((door.min[0] + door.max[0]) / 2 - 0.7) < 0.00001, 'door entrance x');
assert(Math.abs(door.max[2] - 2.3025) < 0.00001, 'door entrance z');
assert(doorNormals.some((n) => n[0] === 0 && n[1] === 0 && n[2] === 1), 'door faces +z');
assert(gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'opaque glass');

if (process.argv.includes('--parts')) {
  const { reset, allParts } = await import('../../kit.mjs');
  const make = (await import('./bld-res-urban-bungalow-002-v1.mjs')).default;
  reset();
  await make({ w: 5.76, d: 4.765, h: 2.6783, entrance: { x: 0.7, z: 2.3025, nx: 0, nz: 1 } });
  for (const [i, p] of allParts().entries()) {
    if (p.box.min[2] < -2.38251 || p.box.max[2] > 2.38251 || p.box.min[0] < -2.88001 || p.box.max[0] > 2.88001) {
      console.log('Outline part', i, gltf.materials[p.material].name, p.box);
    }
  }
}
