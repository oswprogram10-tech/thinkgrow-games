import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-med-hotspring-001-v1.glb', import.meta.url);
const data = readFileSync(file);
if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Invalid GLB magic');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const binary = data.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
const points = primitives.reduce((sum, primitive) => sum + gltf.accessors[primitive.attributes.POSITION].count, 0);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const primitive of primitives) {
  const position = gltf.accessors[primitive.attributes.POSITION];
  for (let k = 0; k < 3; k++) {
    bounds.min[k] = Math.min(bounds.min[k], position.min[k]);
    bounds.max[k] = Math.max(bounds.max[k], position.max[k]);
  }
  const view = gltf.bufferViews[position.bufferView];
  for (let i = 0; i < position.count * 3; i++) {
    if (!Number.isFinite(binary.readFloatLE(view.byteOffset + (position.byteOffset || 0) + i * 4)))
      throw Error('Non-finite position');
  }
  for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
    if (gltf.accessors[primitive.attributes[attribute]].count !== position.count)
      throw Error('Attribute counts differ');
  }
  const index = gltf.accessors[primitive.indices], indexView = gltf.bufferViews[index.bufferView];
  const stride = index.componentType === 5123 ? 2 : 4;
  for (let i = 0; i < index.count; i++) {
    const offset = indexView.byteOffset + (index.byteOffset || 0) + i * stride;
    const value = stride === 2 ? binary.readUInt16LE(offset) : binary.readUInt32LE(offset);
    if (value >= position.count) throw Error('Index exceeds position accessor');
  }
}
const images = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const metadata = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  images.push({ width: metadata.width, height: metadata.height, bytes: view.byteLength });
}
const result = {
  file: file.pathname, bytes: data.length, KB: Number((data.length / 1024).toFixed(2)), points,
  textures: gltf.textures.length, images, bounds,
  dimensions: { w: bounds.max[0] - bounds.min[0], d: bounds.max[2] - bounds.min[2], h: bounds.max[1] - bounds.min[1] },
  materials: primitives.map(p => ({ name: gltf.materials[p.material].name, points: gltf.accessors[p.attributes.POSITION].count })),
};
console.log(JSON.stringify(result, null, 2));
if (points > 10000 || data.length > 450 * 1024 || gltf.textures.length > 6) throw Error('Town building budget exceeded');
for (const [i, image] of images.entries()) {
  const cap = i === 4 ? 512 : 256;
  if (image.width > cap || image.height > cap) throw Error('Texture dimensions exceed budget');
}
if (Math.abs(bounds.min[0] + 2.48) > 0.001 || Math.abs(bounds.max[0] - 2.48) > 0.001 ||
    Math.abs(bounds.min[2] + 2.28) > 0.001 || Math.abs(bounds.max[2] - 2.28) > 0.001 ||
    Math.abs(bounds.min[1]) > 0.001 || Math.abs(bounds.max[1] - 5.86) > 0.001)
  throw Error('Bounds do not match the centred catalogue size');
