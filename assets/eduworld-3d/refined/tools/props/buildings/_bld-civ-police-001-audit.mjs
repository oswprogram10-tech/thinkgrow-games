import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw new Error('Pass a GLB path.');
const bytes = readFileSync(file);
if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error('Not a GLB.');
const jsonLength = bytes.readUInt32LE(12);
const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const accessors = new Set();
for (const mesh of doc.meshes || []) for (const part of mesh.primitives || []) accessors.add(part.attributes.POSITION);
const points = [...accessors].reduce((sum, index) => sum + doc.accessors[index].count, 0);
const minimum = [Infinity, Infinity, Infinity], maximum = [-Infinity, -Infinity, -Infinity];
for (const index of accessors) for (let k = 0; k < 3; k++) {
  minimum[k] = Math.min(minimum[k], doc.accessors[index].min?.[k] ?? Infinity);
  maximum[k] = Math.max(maximum[k], doc.accessors[index].max?.[k] ?? -Infinity);
}
const binOffset = 20 + jsonLength + 8;
const images = await Promise.all((doc.images || []).map(async image => {
  const view = doc.bufferViews[image.bufferView];
  const meta = await sharp(bytes.subarray(binOffset + (view.byteOffset || 0), binOffset + (view.byteOffset || 0) + view.byteLength)).metadata();
  return { width: meta.width, height: meta.height, format: meta.format };
}));
console.log(JSON.stringify({ file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures: doc.textures?.length || 0, images, localBounds: { minimum, maximum }, meshes: doc.meshes.length }, null, 2));
if (process.argv.includes('--original')) {
  console.log(JSON.stringify((doc.nodes || []).map(node => ({ name: node.name, mesh: node.mesh, translation: node.translation, scale: node.scale })), null, 2));
}
if (!process.argv.includes('--original') && (points > 10000 || bytes.length > 450 * 1024 || images.length > 6 || images.some(image => image.width > 512 || image.height > 512))) process.exitCode = 1;
