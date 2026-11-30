// Read-only binary audit for this building's GLB: town budgets and exact bounds.
import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

const file = new URL('../../../ew3d-bld-cct-c24-01-b-v1.glb', import.meta.url);
const data = readFileSync(file), jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const binary = 28 + jsonLength;
const positionIds = new Set(gltf.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
const accessors = [...positionIds].map((id) => gltf.accessors[id]);
const points = accessors.reduce((sum, a) => sum + a.count, 0);
const bytes = statSync(file).size, kb = bytes / 1024;
const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k])));
const max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
const textureSizes = [];
for (const image of gltf.images || []) {
  const v = gltf.bufferViews[image.bufferView], start = binary + (v.byteOffset || 0);
  const meta = await sharp(data.subarray(start, start + v.byteLength)).metadata();
  textureSizes.push([meta.width, meta.height]);
}
const expectedMin = [-4.2852, 0, -2.75075], expectedMax = [4.2852, 5.17, 3.15075];
const exact = [0, 1, 2].every((k) => Math.abs(min[k] - expectedMin[k]) < 0.00001 && Math.abs(max[k] - expectedMax[k]) < 0.00001);
const validTextures = textureSizes.length <= 6 && textureSizes.every(([w, h], i) => i === 5 ? w <= 512 && h <= 256 : w <= 256 && h <= 256);
console.log(JSON.stringify({ kb: +kb.toFixed(2), bytes, points, textures: textureSizes, min, max,
  size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
  envelopeCenterZ: (min[2] + max[2]) / 2, entrance: { x: 0, z: 3.15075, nx: 0, nz: 1 },
  opaque: gltf.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  budgetPass: kb <= 450 && points <= 10000 && validTextures, exactBounds: exact }, null, 2));
if (kb > 450 || points > 10000 || !validTextures || !exact) process.exitCode = 1;
