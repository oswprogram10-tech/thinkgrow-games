import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cct-l18-01-a-v1.glb', import.meta.url);
const buffer = readFileSync(file), jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
const binary = buffer.subarray(28 + jsonLength);
const primitives = gltf.meshes.flatMap(m => m.primitives);
const accessors = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
const points = accessors.reduce((sum, a) => sum + a.count, 0);
const bounds = { min: [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max: [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k]))) };
const textures = await Promise.all((gltf.images || []).map(async image => {
  const view = gltf.bufferViews[image.bufferView];
  const imageBuffer = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
  const meta = await sharp(imageBuffer).metadata();
  return { width: meta.width, height: meta.height, bytes: view.byteLength, channels: meta.channels };
}));
const result = { file: file.pathname, bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2), points, bounds,
  size: { w: bounds.max[0] - bounds.min[0], d: bounds.max[2] - bounds.min[2], h: bounds.max[1] - bounds.min[1] },
  textures, opaque: gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE') };
console.log(JSON.stringify(result, null, 2));
const expectedMin = [-3.75, 0, -3.615], expectedMax = [3.75, 4.1016, 3.615];
const correctBounds = expectedMin.every((v, i) => Math.abs(bounds.min[i] - v) < .0001) && expectedMax.every((v, i) => Math.abs(bounds.max[i] - v) < .0001);
const correctTextures = textures.every((t, i) => t.width <= (i === 5 ? 512 : 256) && t.height <= 256 && t.channels === 3);
if (points > 10000 || buffer.length > 450 * 1024 || textures.length > 6 || !result.opaque || !correctBounds || !correctTextures) process.exitCode = 1;
