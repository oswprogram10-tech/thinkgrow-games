import fs from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw Error('Pass a GLB path.');
const bytes = fs.readFileSync(file);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const binStart = 28 + jsonLength;
const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
const positionAccessors = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const a of positionAccessors) for (let k = 0; k < 3; k++) {
  bounds.min[k] = Math.min(bounds.min[k], a.min[k]);
  bounds.max[k] = Math.max(bounds.max[k], a.max[k]);
}
const images = [];
for (const image of gltf.images ?? []) {
  const view = gltf.bufferViews[image.bufferView];
  const data = bytes.subarray(binStart + (view.byteOffset ?? 0), binStart + (view.byteOffset ?? 0) + view.byteLength);
  const meta = await sharp(data).metadata();
  images.push({ width: meta.width, height: meta.height, bytes: data.length });
}
const points = positionAccessors.reduce((n, a) => n + a.count, 0);
console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  textures: (gltf.textures ?? []).length, images, bounds,
  dimensions: { w: bounds.max[0] - bounds.min[0], d: bounds.max[2] - bounds.min[2], h: bounds.max[1] - bounds.min[1] },
  nodes: gltf.nodes.map(n => ({ name: n.name, translation: n.translation, scale: n.scale })),
  budgetPass: points <= 10000 && bytes.length <= 450 * 1024 && (gltf.textures ?? []).length <= 6,
}, null, 2));
