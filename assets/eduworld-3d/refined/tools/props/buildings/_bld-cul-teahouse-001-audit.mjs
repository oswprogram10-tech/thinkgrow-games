// Local binary QA for this building only. Does not write files.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const path = fileURLToPath(new URL('../../../ew3d-bld-cul-teahouse-001-v1.glb', import.meta.url));
const b = readFileSync(path);
assert.equal(b.readUInt32LE(0), 0x46546c67);
assert.equal(b.readUInt32LE(8), b.length);
const length = b.readUInt32LE(12), json = JSON.parse(b.subarray(20, 20 + length));
const bin = b.subarray(28 + length);
let points = 0, triangles = 0;
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const mesh of json.meshes) for (const p of mesh.primitives) {
  const a = json.accessors[p.attributes.POSITION], view = json.bufferViews[a.bufferView];
  points += a.count;
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
    const value = bin.readFloatLE(offset + i * 12 + k * 4);
    assert(Number.isFinite(value));
    min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
  }
  const index = json.accessors[p.indices], iv = json.bufferViews[index.bufferView];
  const io = (iv.byteOffset || 0) + (index.byteOffset || 0);
  triangles += index.count / 3;
  for (let i = 0; i < index.count; i++) {
    const value = index.componentType === 5123 ? bin.readUInt16LE(io + i * 2) : bin.readUInt32LE(io + i * 4);
    assert(value >= 0 && value < a.count, 'index outside primitive');
  }
  for (const key of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
    assert.equal(json.accessors[p.attributes[key]].count, a.count, key + ' count');
  }
}
const images = [];
for (let i = 0; i < json.images.length; i++) {
  const view = json.bufferViews[json.images[i].bufferView];
  const image = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  const limit = i === 5 ? 512 : 256;
  assert(image.width <= limit && image.height <= limit, 'texture budget');
  images.push([image.width, image.height]);
}
const expected = [5.2, 5.32, 4.9];
for (let k = 0; k < 3; k++) assert(Math.abs(max[k] - min[k] - expected[k]) < 0.00001, 'catalog dimension');
assert(Math.abs(min[1]) < 0.00001, 'standing on y = 0');
assert(Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001, 'centred footprint');
assert(points <= 10000, 'town point budget');
assert(b.length <= 450000, '450 decimal KB budget');
assert(json.textures.length <= 6, 'six texture limit');
assert(json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'opaque materials');
const manifest = JSON.parse(readFileSync(new URL('../../../manifest/building-bld-cul-teahouse-001.json', import.meta.url)));
assert.equal(manifest['model:ew3d-bld-cul-teahouse-001'].file, 'ew3d-bld-cul-teahouse-001-v1.glb');
console.log(JSON.stringify({
  file: path, bytes: b.length, KB: +(b.length / 1024).toFixed(2), decimalKB: +(b.length / 1000).toFixed(2),
  points, triangles, textures: images, min, max, checks: 'all passed',
}, null, 2));
