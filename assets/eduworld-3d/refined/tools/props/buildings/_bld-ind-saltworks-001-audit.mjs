import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import sharp from 'sharp';

const path = new URL('../../../ew3d-bld-ind-saltworks-001-v1.glb', import.meta.url);
const bytes = readFileSync(path);
assert.equal(bytes.readUInt32LE(0), 0x46546c67, 'GLB magic');
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binStart = 20 + jsonLength + 8;
const positionAccessors = new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
const points = [...positionAccessors].reduce((sum, i) => sum + gltf.accessors[i].count, 0);
const accessors = [...positionAccessors].map(i => gltf.accessors[i]);
const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
const images = [];
for (const image of gltf.images) {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(bytes.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength)).metadata();
  images.push({ width: metadata.width, height: metadata.height, bytes: view.byteLength });
}
assert.ok(points <= 10000, `Vertex budget exceeded: ${points}`);
assert.ok(bytes.length <= 450 * 1024, `File budget exceeded: ${bytes.length}`);
assert.ok(gltf.textures.length <= 6, 'Texture budget exceeded');
assert.ok(images.every((im, i) => im.width <= (i === 5 ? 512 : 256) && im.height <= 256), 'Texture dimensions exceeded');
for (const [k, target] of [[0, 4.96], [1, 5.86], [2, 4.56]]) {
  assert.ok(Math.abs(max[k] - min[k] - target) < .005, `Dimension ${k}: ${max[k] - min[k]} != ${target}`);
}
assert.ok(Math.abs(min[1]) < .0001, 'Building must stand on y = 0');
assert.ok(Math.abs(min[0] + max[0]) < .005 && Math.abs(min[2] + max[2]) < .005, 'Footprint must be centred');
assert.ok(gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'), 'Glass must remain opaque');
console.log(JSON.stringify({ bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  bounds: { min, max }, textures: images, status: 'PASS' }, null, 2));
