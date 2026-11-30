// Read-only budget and geometry audit for this building's generated GLB.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-sci-seismology-001-v1.glb', import.meta.url);
const b = readFileSync(file);
if (b.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB header.');
const jsonLength = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jsonLength));
const bin = 28 + jsonLength;
const positionAccessors = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
const positions = [...positionAccessors].map(i => j.accessors[i]);
const points = positions.reduce((sum, a) => sum + a.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
const textures = await Promise.all((j.images || []).map(async image => {
  const v = j.bufferViews[image.bufferView];
  const m = await sharp(b.subarray(bin + (v.byteOffset || 0), bin + (v.byteOffset || 0) + v.byteLength)).metadata();
  return { width: m.width, height: m.height, bytes: v.byteLength };
}));
for (const a of positions) {
  const v = j.bufferViews[a.bufferView], at = bin + (v.byteOffset || 0) + (a.byteOffset || 0);
  for (let i = 0; i < a.count * 3; i++) if (!Number.isFinite(b.readFloatLE(at + i * 4))) throw new Error('Non-finite POSITION.');
}
const expected = [5.3, 5.84, 4.9], dimensions = max.map((v, k) => v - min[k]);
const valid = points <= 10000 && b.length <= 450 * 1024 && textures.length <= 6 &&
  textures.every((t, i) => t.width <= (i === 4 ? 512 : 256) && t.height <= 256) &&
  dimensions.every((d, k) => Math.abs(d - expected[k]) < 0.005) && Math.abs(min[1]) < 0.001 &&
  Math.abs(min[0] + max[0]) < 0.005 && Math.abs(min[2] + max[2]) < 0.005 &&
  j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
console.log(JSON.stringify({ valid, bytes: b.length, KB: +(b.length / 1024).toFixed(2), points, textures, bounds: { min, max }, dimensions: { w: dimensions[0], d: dimensions[2], h: dimensions[1] } }, null, 2));
if (!valid) process.exitCode = 1;
