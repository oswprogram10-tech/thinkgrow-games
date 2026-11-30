// Read-only GLB audit for this building. Run after each build.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const file = process.argv[2] || fileURLToPath(new URL('../../../ew3d-bld-ind-weavingmill-001-v1.glb', import.meta.url));
const data = readFileSync(file);
if (data.readUInt32LE(0) !== 0x46546c67 || data.readUInt32LE(4) !== 2) throw Error('Invalid GLB header');
if (data.readUInt32LE(8) !== data.length) throw Error('Invalid GLB length');
const jsonLength = data.readUInt32LE(12), gltf = JSON.parse(data.subarray(20, 20 + jsonLength));
const binOffset = 20 + jsonLength + 8;
const positions = new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
const points = [...positions].reduce((sum, index) => sum + gltf.accessors[index].count, 0);
const bounds = {
  min: [0, 1, 2].map(k => Math.min(...[...positions].map(i => gltf.accessors[i].min[k]))),
  max: [0, 1, 2].map(k => Math.max(...[...positions].map(i => gltf.accessors[i].max[k]))),
};
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const offset = binOffset + (view.byteOffset || 0);
  const info = await sharp(data.subarray(offset, offset + view.byteLength)).metadata();
  images.push({ width: info.width, height: info.height, bytes: view.byteLength });
}
const dimension = [bounds.max[0] - bounds.min[0], bounds.max[2] - bounds.min[2], bounds.max[1] - bounds.min[1]];
const result = {
  file, bytes: data.length, KB: Number((data.length / 1024).toFixed(2)), points,
  dimensions: dimension.map(v => Number(v.toFixed(5))), bounds,
  textures: gltf.textures?.length || 0, images,
  triangles: gltf.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + gltf.accessors[p.indices].count / 3, 0), 0),
  opaque: (gltf.materials || []).every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
};
console.log(JSON.stringify(result, null, 2));
if (points > 10000 || data.length > 450 * 1024 || result.textures > 6) throw Error('Town budget exceeded');
if (Math.abs(bounds.min[1]) > .00001) throw Error('Building must stand on y = 0');
if (dimension.some((v, i) => Math.abs(v - [4.96, 4.56, 5.88][i]) > .002)) throw Error('Building dimensions drifted');
if (Math.abs(bounds.min[0] + bounds.max[0]) > .002 || Math.abs(bounds.min[2] + bounds.max[2]) > .002) throw Error('Footprint is not centred');
if (images.some(i => i.width > 512 || i.height > 256 || (i.width > 256 && i.height !== 128))) throw Error('Unexpected texture dimensions');
if (!result.opaque) throw Error('Building uses unsupported transparent glazing');
