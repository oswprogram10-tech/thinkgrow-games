import { readFileSync } from 'node:fs';
import sharp from 'sharp';

if (process.argv.includes('--geometry')) {
  const { reset, allParts } = await import('../../kit.mjs');
  const { default: make } = await import('./bld-res-chalet-001.mjs');
  reset();
  await make({ w: 4.96, d: 4.56, h: 5.86 });
  const parts = allParts().map((p, index) => ({ index, material: p.material, points: p.positions.length / 3, min: p.box.min, max: p.box.max }));
  console.log(JSON.stringify({ points: parts.reduce((n, p) => n + p.points, 0), parts: parts.length,
    largest: parts.sort((a, b) => b.points - a.points).slice(0, 24) }, null, 2));
  process.exit(0);
}

const path = process.argv[2] || '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-res-chalet-001-v1.glb';
const data = readFileSync(path);
if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Not a GLB');
const jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const bin = data.subarray(28 + jsonLength);
const positionIds = new Set(gltf.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
const points = [...positionIds].reduce((n, i) => n + gltf.accessors[i].count, 0);
const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
for (const i of positionIds) {
  const accessor = gltf.accessors[i], view = gltf.bufferViews[accessor.bufferView];
  if (accessor.componentType !== 5126) throw Error('Expected float positions');
  for (let v = 0; v < accessor.count; v++) for (let axis = 0; axis < 3; axis++) {
    const value = bin.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + v * (view.byteStride || 12) + axis * 4);
    if (!Number.isFinite(value)) throw Error('Invalid coordinate');
    min[axis] = Math.min(min[axis], value); max[axis] = Math.max(max[axis], value);
  }
}
const images = await Promise.all((gltf.images || []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const { width, height } = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  return [width, height];
}));
const dimensions = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
const result = { path, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: gltf.textures?.length || 0, images, min, max, dimensions, materials: gltf.materials.length };
if (!process.argv.includes('--original')) {
  if (points > 10000 || data.length > 450 * 1024 || images.length > 6) throw Error(JSON.stringify(result));
  if (images.some(([w, h]) => w > 512 || h > 256)) throw Error('Texture too large');
  if (Math.abs(min[0] + 2.48) > 0.005 || Math.abs(max[0] - 2.48) > 0.005 ||
      Math.abs(min[2] + 2.28) > 0.005 || Math.abs(max[2] - 2.28) > 0.005 ||
      Math.abs(min[1]) > 0.005 || Math.abs(max[1] - 5.86) > 0.005) throw Error(`Bounds mismatch: ${JSON.stringify(result)}`);
}
console.log(JSON.stringify(result, null, 2));
