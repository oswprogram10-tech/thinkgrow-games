// Read-only inspection for this building's original and refined GLBs.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const file = process.argv[2] || new URL('../../../ew3d-bld-cct-l08-01-b-v1.glb', import.meta.url);
const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
const bin = bytes.subarray(28 + jsonLength), primitives = gltf.meshes.flatMap(m => m.primitives);
const ids = [...new Set(primitives.map(p => p.attributes.POSITION))];
const points = ids.reduce((n, id) => n + gltf.accessors[id].count, 0);
const read = (accessor, i, dim = 3) => {
  const view = gltf.bufferViews[accessor.bufferView];
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || dim * 4);
  return Array.from({ length: dim }, (_, k) => bin.readFloatLE(start + k * 4));
};
const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
for (const id of ids) {
  const a = gltf.accessors[id];
  for (let i = 0; i < a.count; i++) for (const [k, v] of read(a, i).entries()) {
    if (!Number.isFinite(v)) throw Error('Non-finite position');
    bounds.min[k] = Math.min(bounds.min[k], v); bounds.max[k] = Math.max(bounds.max[k], v);
  }
}
const require = createRequire(import.meta.url), sharp = require('sharp');
const textures = [];
for (const im of gltf.images || []) {
  const v = gltf.bufferViews[im.bufferView];
  const m = await sharp(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).metadata();
  textures.push({ width: m.width, height: m.height, format: m.format });
}
const summary = {
  file: String(file), bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points,
  positionAccessorCount: ids.length, textures, bounds,
  size: { w: bounds.max[0] - bounds.min[0], d: bounds.max[2] - bounds.min[2], h: bounds.max[1] - bounds.min[1] },
};
console.log(JSON.stringify(summary, null, 2));

if (process.argv.includes('--profile')) {
  const profile = new Map();
  for (const id of ids) {
    const a = gltf.accessors[id];
    for (let i = 0; i < a.count; i++) {
      const [x, y, z] = read(a, i);
      if (Math.abs(z + 4.2432) < .001 && y >= 3.97) profile.set(`${x.toFixed(4)},${y.toFixed(4)}`, [x, y]);
    }
  }
  console.log(JSON.stringify({ roofProfile: [...profile.values()].sort((a, b) => a[0] - b[0]) }, null, 2));
}

if (process.argv.includes('--parts')) for (const [pi, p] of primitives.entries()) {
  const a = gltf.accessors[p.attributes.POSITION], positions = Array.from({ length: a.count }, (_, i) => read(a, i));
  const root = Array.from({ length: a.count }, (_, i) => i), seen = new Map();
  const parent = i => root[i] === i ? i : root[i] = parent(root[i]);
  const union = (a, b) => { root[parent(b)] = parent(a); };
  for (let i = 0; i < positions.length; i++) {
    const key = positions[i].map(n => n.toFixed(4)).join(',');
    if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
  }
  const indices = [];
  if (p.indices !== undefined) {
    const ia = gltf.accessors[p.indices], view = gltf.bufferViews[ia.bufferView];
    const size = ia.componentType === 5125 ? 4 : 2;
    for (let i = 0; i < ia.count; i++) indices.push(size === 4
      ? bin.readUInt32LE((view.byteOffset || 0) + (ia.byteOffset || 0) + i * size)
      : bin.readUInt16LE((view.byteOffset || 0) + (ia.byteOffset || 0) + i * size));
  } else indices.push(...positions.map((_, i) => i));
  for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < positions.length; i++) {
    const r = parent(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(positions[i]);
  }
  const parts = [...groups.values()].map(group => ({
    n: group.length,
    min: [0, 1, 2].map(k => +Math.min(...group.map(v => v[k])).toFixed(4)),
    max: [0, 1, 2].map(k => +Math.max(...group.map(v => v[k])).toFixed(4)),
  }));
  console.log(JSON.stringify({ primitive: pi, material: gltf.materials[p.material]?.name, components: parts }, null, 2));
}
if (!process.argv.includes('--parts')) {
  if (points > 10000) throw Error('Town point budget exceeded');
  if (bytes.length > 450 * 1024) throw Error('Town file budget exceeded');
  if (textures.length > 6) throw Error('Texture budget exceeded');
  for (const t of textures) if (t.width > 512 || t.height > 256) throw Error('Texture dimensions exceeded');
}
