// Read-only GLB inspection for the coding academy's original and refined asset.
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const original = process.argv.includes('--original');
const file = original
  ? '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/bld-edu-coding-001.glb'
  : new URL('../../../ew3d-bld-edu-coding-001-v1.glb', import.meta.url);
const buffer = readFileSync(file);
const jsonLength = buffer.readUInt32LE(12);
const gltf = JSON.parse(buffer.subarray(20, 20 + jsonLength));
const binStart = 28 + jsonLength;
const primitives = gltf.meshes.flatMap((mesh) => mesh.primitives);
const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
const errors = [];
for (const primitive of primitives) {
  const a = gltf.accessors[primitive.attributes.POSITION];
  const view = gltf.bufferViews[a.bufferView];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
    const value = buffer.readFloatLE(binStart + (view.byteOffset || 0) + (a.byteOffset || 0)
      + i * (view.byteStride || 12) + k * 4);
    if (!Number.isFinite(value)) errors.push('Non-finite position');
    bounds.min[k] = Math.min(bounds.min[k], value);
    bounds.max[k] = Math.max(bounds.max[k], value);
  }
}
const textures = [];
for (const image of gltf.images || []) {
  const view = gltf.bufferViews[image.bufferView];
  const data = buffer.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
  const info = await sharp(data).metadata();
  textures.push({ width: info.width, height: info.height, format: info.format });
}
const dims = bounds.max.map((v, k) => v - bounds.min[k]);
if (!original) {
  if (points > 10000) errors.push('Over 10,000 points');
  if (buffer.length > 450000) errors.push('Over 450 decimal KB');
  if (textures.length > 6) errors.push('Over six textures');
  for (const [i, t] of textures.entries()) {
    if (Math.max(t.width, t.height) > (i === 4 ? 512 : 256)) errors.push('Oversized texture ' + i);
  }
  for (const [k, want] of [5.3, 5.78, 4.9].entries()) {
    if (Math.abs(dims[k] - want) > 0.002) errors.push('Wrong dimension ' + k);
  }
  if (Math.abs(bounds.min[1]) > 0.002) errors.push('Not on y = 0');
  if (Math.abs(bounds.min[0] + bounds.max[0]) > 0.002
      || Math.abs(bounds.min[2] + bounds.max[2]) > 0.002) errors.push('Not centred');
  if (gltf.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) errors.push('Non-opaque material');
}
console.log(JSON.stringify({
  file: file.pathname || file,
  bytes: buffer.length,
  KB: Number((buffer.length / 1000).toFixed(2)),
  KiB: Number((buffer.length / 1024).toFixed(2)),
  points, textures, bounds,
  dimensions: { w: dims[0], d: dims[2], h: dims[1] },
  ...(original ? {
    nodes: gltf.nodes,
    meshes: gltf.meshes.map((m) => ({ name: m.name, primitives: m.primitives.map((p) => ({
      material: gltf.materials[p.material]?.name,
      points: gltf.accessors[p.attributes.POSITION].count,
      bounds: { min: gltf.accessors[p.attributes.POSITION].min, max: gltf.accessors[p.attributes.POSITION].max },
      ...(p.material === 0 ? { boxGroups: (() => {
        const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView], groups = [];
        for (let i = 0; i + 36 <= a.count; i += 36) {
          const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
          for (let j = i; j < i + 36; j++) for (let k = 0; k < 3; k++) {
            const value = buffer.readFloatLE(binStart + (v.byteOffset || 0) + (a.byteOffset || 0) + j * (v.byteStride || 12) + k * 4);
            min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
          }
          groups.push({ min: min.map((n) => +n.toFixed(3)), max: max.map((n) => +n.toFixed(3)) });
        }
        return groups;
      })() } : {}),
    })) })),
  } : {}),
  errors,
}, null, 2));
if (errors.length) process.exitCode = 1;
