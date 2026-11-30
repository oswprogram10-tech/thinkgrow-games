import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const path = new URL('../../../ew3d-bld-cct-c15-01-b-v1.glb', import.meta.url);
const bytes = readFileSync(path);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
const binOffset = 28 + jsonLength;
const positions = gltf.meshes.flatMap((mesh) => mesh.primitives.map((p) => gltf.accessors[p.attributes.POSITION]));
const pointCount = positions.reduce((sum, accessor) => sum + accessor.count, 0);
const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
const textures = await Promise.all((gltf.images || []).map(async (image) => {
  const view = gltf.bufferViews[image.bufferView];
  const imageBytes = bytes.subarray(binOffset + (view.byteOffset || 0), binOffset + (view.byteOffset || 0) + view.byteLength);
  const metadata = await sharp(imageBytes).metadata();
  return { width: metadata.width, height: metadata.height, bytes: view.byteLength };
}));
let finite = true;
for (const accessor of positions) {
  const view = gltf.bufferViews[accessor.bufferView];
  const start = binOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0);
  for (let i = 0; i < accessor.count * 3; i++) if (!Number.isFinite(bytes.readFloatLE(start + i * 4))) finite = false;
}
const report = { bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), pointCount,
  min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
  textures, opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'), finite };
console.log(JSON.stringify(report, null, 2));
const exactBounds = min.every((n, i) => Math.abs(n - [-6.487 / 2, 0, -5.0515 / 2][i]) < .00001)
  && max.every((n, i) => Math.abs(n - [6.487 / 2, 5.7183, 5.0515 / 2][i]) < .00001);
const textureSizes = textures.every((t, i) => Math.max(t.width, t.height) <= (i === 5 ? 512 : 256));
if (pointCount > 10000 || bytes.length > 450 * 1024 || textures.length > 6 || !finite || !report.opaque || !exactBounds || !textureSizes) process.exitCode = 1;
