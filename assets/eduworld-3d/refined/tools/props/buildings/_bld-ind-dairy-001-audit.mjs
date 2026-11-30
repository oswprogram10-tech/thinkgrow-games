import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw Error('Pass a GLB path.');
const buffer = readFileSync(file);
if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error('Not a GLB.');
const jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
const binary = buffer.subarray(28 + jsonLength);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
let points = 0;
const primitives = [];
for (const [meshIndex, mesh] of gltf.meshes.entries()) {
  for (const primitive of mesh.primitives) {
    const accessor = gltf.accessors[primitive.attributes.POSITION];
    points += accessor.count;
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], accessor.min[k]);
      max[k] = Math.max(max[k], accessor.max[k]);
    }
    primitives.push({ meshIndex, mesh: mesh.name, material: gltf.materials?.[primitive.material]?.name,
      points: accessor.count, min: accessor.min, max: accessor.max });
  }
}
const images = [];
for (const image of gltf.images ?? []) {
  const view = gltf.bufferViews[image.bufferView];
  const imageData = binary.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
  const metadata = await sharp(imageData).metadata();
  images.push({ width: metadata.width, height: metadata.height, bytes: imageData.length });
}
const summary = { file, bytes: statSync(file).size, KB: +(statSync(file).size / 1024).toFixed(2), points,
  textures: gltf.textures?.length ?? 0, images, min, max,
  dimensions: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
  nodes: gltf.nodes?.map(n => ({ name: n.name, translation: n.translation, rotation: n.rotation, scale: n.scale })) };
if (process.argv.includes('--parts')) summary.primitives = primitives;
console.log(JSON.stringify(summary, null, 2));
if (process.argv.includes('--strict')) {
  if (points > 10000 || statSync(file).size > 450 * 1024 || images.length > 6) throw Error('Town budget exceeded.');
  if (images.some(i => i.width > 512 || i.height > 256)) throw Error('Texture dimensions exceeded.');
  for (const [k, wanted] of [[0, 2.65], [2, 2.45]]) {
    if (Math.abs(min[k] + wanted) > 1e-5 || Math.abs(max[k] - wanted) > 1e-5) throw Error('Footprint is off center.');
  }
  if (Math.abs(min[1]) > 1e-5 || Math.abs(max[1] - 5.3819) > 1e-5) throw Error('Height or floor mismatch.');
}
