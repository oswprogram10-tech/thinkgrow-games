import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const SHORTS = ['prop-street-treeguard-002', 'prop-street-treeguard-003', 'prop-street-treeguard-001'];
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  const c = Array(16).fill(0);
  for (let col = 0; col < 4; col++) for (let row = 0; row < 4; row++)
    for (let k = 0; k < 4; k++) c[col * 4 + row] += a[k * 4 + row] * b[col * 4 + k];
  return c;
}
function localMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1-2*y*y-2*z*z)*s[0], (2*x*y+2*z*w)*s[0], (2*x*z-2*y*w)*s[0], 0,
    (2*x*y-2*z*w)*s[1], (1-2*x*x-2*z*z)*s[1], (2*y*z+2*x*w)*s[1], 0,
    (2*x*z+2*y*w)*s[2], (2*y*z-2*x*w)*s[2], (1-2*x*x-2*y*y)*s[2], 0, ...t, 1];
}
export function parseGlb(path) {
  const data = readFileSync(path);
  const length = data.readUInt32LE(12), json = JSON.parse(data.subarray(20, 20 + length).toString());
  const bin = data.subarray(28 + length);
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [read, bytes] = types[a.componentType];
    const count = components[a.type], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * count;
    const divisor = a.normalized ? ({ 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1) : 1;
    return Array.from({ length: a.count * count }, (_, i) => bin[read](start + Math.floor(i / count) * stride + i % count * bytes) / divisor);
  };
  const parts = [];
  function visit(index, parent) {
    const n = json.nodes[index], matrix = multiply(parent, localMatrix(n));
    if (n.mesh !== undefined) for (const [pi, primitive] of json.meshes[n.mesh].primitives.entries()) {
      const raw = accessor(primitive.attributes.POSITION), positions = [];
      for (let i = 0; i < raw.length; i += 3) for (let k = 0; k < 3; k++)
        positions.push(matrix[k] * raw[i] + matrix[4+k] * raw[i+1] + matrix[8+k] * raw[i+2] + matrix[12+k]);
      const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
      const rawColors = primitive.attributes.COLOR_0 === undefined ? [] : accessor(primitive.attributes.COLOR_0);
      const colorSize = rawColors.length / (raw.length / 3);
      const colors = Array.from({ length: raw.length / 3 }, (_, i) => rawColors.length ? rawColors.slice(i * colorSize, i * colorSize + 3) : [1,1,1]);
      parts.push({ name: n.name || json.meshes[n.mesh].name || `${index}:${pi}`, material: primitive.material, colors,
        positions, indices: primitive.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(primitive.indices),
        min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
    for (const child of n.children || []) visit(child, matrix);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity());
  return { json, parts, bytes: data.length };
}
export const original = short => parseGlb(`${ROOT}/refine/orig-bld/${short}.glb`);

export function components(part) {
  const count = part.positions.length / 3, roots = Array.from({ length: count }, (_, i) => i), seen = new Map();
  const root = i => roots[i] === i ? i : (roots[i] = root(roots[i]));
  const union = (a,b) => { roots[root(a)] = root(b); };
  for (let i = 0; i < count; i++) {
    const key = part.positions.slice(i*3, i*3+3).map(v => v.toFixed(5)).join(',');
    if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
  }
  for (let i = 0; i < part.indices.length; i+=3) { union(part.indices[i],part.indices[i+1]); union(part.indices[i],part.indices[i+2]); }
  const groups = new Map();
  for (let i=0;i<count;i++) { const key=root(i); if (!groups.has(key)) groups.set(key,[]); groups.get(key).push(i); }
  return [...groups.values()].map((ids,index) => {
    const min=[0,1,2].map(k=>Math.min(...ids.map(i=>part.positions[i*3+k])));
    const max=[0,1,2].map(k=>Math.max(...ids.map(i=>part.positions[i*3+k])));
    const palette=[...new Set(ids.map(i=>part.colors[i].map(v=>+v.toFixed(5)).join(',')))].map(v=>v.split(',').map(Number));
    return { index, material: part.material, ids, min, max, center:min.map((v,k)=>(v+max[k])/2), size:min.map((v,k)=>max[k]-v), palette };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const path = process.argv.includes('--final')
      ? fileURLToPath(new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url))
      : `${ROOT}/refine/orig-bld/${short}.glb`;
    const { json, parts, bytes } = parseGlb(path);
    const min = [0,1,2].map(k => Math.min(...parts.map(p => p.min[k])));
    const max = [0,1,2].map(k => Math.max(...parts.map(p => p.max[k])));
    const points = json.meshes.reduce((n, m) => n + m.primitives.reduce((s,p) => s + json.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(JSON.stringify({ short, bytes, KB: bytes / 1024, points, textures: json.textures?.length || 0,
      bounds: { min, max, size: min.map((v,k) => max[k]-v) },
      materials: json.materials.map((m, i) => ({ index: i, name: m.name, ...m.pbrMetallicRoughness })),
      parts: process.argv.includes('--final') ? undefined : parts.flatMap(p => components(p).map(({ids,...c}) => ({...c,points:ids.length}))) }, null, 2));
  }
}
