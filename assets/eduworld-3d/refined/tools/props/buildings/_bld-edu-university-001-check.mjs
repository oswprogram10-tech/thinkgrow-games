// Read-only GLB budget, texture, and geometry checks for this building only.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-edu-university-001-v1.glb', import.meta.url);
const data = readFileSync(file);
assert.equal(data.readUInt32LE(0), 0x46546c67, 'GLB magic');
assert.equal(data.readUInt32LE(8), data.length, 'GLB length');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const bin = data.subarray(28 + jsonLength);
const positions = gltf.meshes.flatMap(mesh => mesh.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
const points = positions.reduce((sum, accessor) => sum + accessor.count, 0);
const min = [0,1,2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0,1,2].map(k => Math.max(...positions.map(a => a.max[k])));
const textureSizes = [];
for (const image of gltf.images ?? []) {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  textureSizes.push([metadata.width, metadata.height]);
}
assert(points <= 10000, `Points ${points} exceed 10000`);
assert(data.length <= 450 * 1024, `${data.length} bytes exceed 450 KB`);
assert((gltf.textures?.length ?? 0) <= 6, 'More than six textures');
assert(textureSizes.every(([w,h], i) => w <= (i === 4 ? 512 : 256) && h <= (i === 4 ? 512 : 256)), 'Texture size limit');
assert(gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'Opaque materials');
const expected = [5.3,5.82,4.9];
for (let k = 0; k < 3; k++) assert(Math.abs(max[k] - min[k] - expected[k]) < .001, `Wrong dimension ${k}`);
assert(Math.abs(min[1]) < .001, 'Building must stand at y=0');
assert(Math.abs(min[0] + max[0]) < .001 && Math.abs(min[2] + max[2]) < .001, 'Footprint must be centred');
console.log(JSON.stringify({ file: file.pathname, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures: gltf.textures.length, textureSizes, min, max, dimensions: { w: max[0]-min[0], d: max[2]-min[2], h: max[1]-min[1] } }, null, 2));
