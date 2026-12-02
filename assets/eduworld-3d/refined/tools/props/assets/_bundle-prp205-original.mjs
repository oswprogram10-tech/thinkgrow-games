// Source measurements shared only by the six prp205 teacher figures.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const SHORTS = ['science', 'homeroom', 'art'].flatMap(role => [1, 2].map(n => `c132-${role}-teacher-00${n}-v1`));
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + z * w) * sx, 2 * (x * z - y * w) * sx, 0,
    2 * (x * y - z * w) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + x * w) * sy, 0,
    2 * (x * z + y * w) * sz, 2 * (y * z - x * w) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, ...t, 1];
}
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
export function loadGlb(file) {
  const buffer = readFileSync(file), jsonSize = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonSize).toString());
  const bin = buffer.subarray(28 + jsonSize);
  const get = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const types = { 5120: ['getInt8', 1], 5121: ['getUint8', 1], 5122: ['getInt16', 2], 5123: ['getUint16', 2], 5125: ['getUint32', 4], 5126: ['getFloat32', 4] };
    const [read, bytes] = types[a.componentType], view = new DataView(bin.buffer, bin.byteOffset, bin.byteLength);
    const out = [], stride = v.byteStride || width * bytes, offset = (v.byteOffset || 0) + (a.byteOffset || 0);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      const value = view[read](offset + i * stride + k * bytes, true);
      out.push(a.normalized && a.componentType !== 5126 ? value / ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : value);
    }
    return out;
  };
  const primitives = [];
  function visit(index, parent) {
    const n = json.nodes[index], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const [pi, p] of json.meshes[n.mesh].primitives.entries()) {
      const raw = get(p.attributes.POSITION), positions = [], normals = [];
      const rawNormals = p.attributes.NORMAL === undefined ? raw.map(() => 0) : get(p.attributes.NORMAL);
      for (let i = 0; i < raw.length; i += 3) {
        const [x, y, z] = raw.slice(i, i + 3), [nx, ny, nz] = rawNormals.slice(i, i + 3);
        positions.push(m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]);
        const ns = [m[0] * nx + m[4] * ny + m[8] * nz, m[1] * nx + m[5] * ny + m[9] * nz, m[2] * nx + m[6] * ny + m[10] * nz], len = Math.hypot(...ns) || 1;
        normals.push(...ns.map(v => v / len));
      }
      const colors = p.attributes.COLOR_0 === undefined ? Array(raw.length).fill(1) : get(p.attributes.COLOR_0);
      const colorWidth = p.attributes.COLOR_0 === undefined ? 3 : { VEC3: 3, VEC4: 4 }[json.accessors[p.attributes.COLOR_0].type];
      primitives.push({ name: n.name || json.meshes[n.mesh].name || `node${index}`, pi, material: p.material || 0, colors, colorWidth,
        positions, normals, indices: p.indices === undefined ? raw.map((_, i) => i).filter(i => i < raw.length / 3) : get(p.indices),
        uvs: p.attributes.TEXCOORD_0 === undefined ? Array(raw.length / 3 * 2).fill(0) : get(p.attributes.TEXCOORD_0), ...bounds(positions) });
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity());
  return { json, primitives, bytes: buffer.length, ...bounds(primitives.flatMap(p => p.positions)) };
}
export const loadOriginal = short => loadGlb(`${ROOT}/refine/orig-bld/${short}.glb`);

// Original exports merge named body parts into three primitives. Weld positions to recover the
// separate closed shells, retaining the original vertex-colour material assigned to each shell.
export function components(source) {
  const result = [];
  for (const p of source.primitives) {
    const parent = Array.from({ length: p.positions.length / 3 }, (_, i) => i), welded = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const union = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < parent.length; i++) {
      const key = p.positions.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 1e6)).join(',');
      if (welded.has(key)) union(i, welded.get(key)); else welded.set(key, i);
    }
    for (let i = 0; i < p.indices.length; i += 3) { union(p.indices[i], p.indices[i + 1]); union(p.indices[i], p.indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < parent.length; i++) {
      const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i);
    }
    for (const vertices of groups.values()) {
      const positions = vertices.flatMap(i => p.positions.slice(i * 3, i * 3 + 3));
      const colors = new Map();
      for (const i of vertices) {
        const color = p.colors.slice(i * p.colorWidth, i * p.colorWidth + 3).map(v => Math.round(v * 255));
        const key = color.join(','); colors.set(key, (colors.get(key) || 0) + 1);
      }
      const color = [...colors.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
      const set = new Set(vertices), indices = [];
      for (let i = 0; i < p.indices.length; i += 3) if (set.has(p.indices[i])) indices.push(...p.indices.slice(i, i + 3));
      result.push({ id: result.length, primitive: p, vertices, indices, color, ...bounds(positions) });
    }
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) {
    const s = loadOriginal(short);
    if (process.argv.includes('--stats')) {
      console.log(JSON.stringify({ short, parts: components(s).length, primitives: s.primitives.map(p => ({
        points: p.positions.length / 3,
        uniquePositions: new Set(Array.from({ length: p.positions.length / 3 }, (_, i) => p.positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(6)).join(','))).size,
        colors: [...new Set(Array.from({ length: p.positions.length / 3 }, (_, i) => p.colors.slice(i * p.colorWidth, i * p.colorWidth + 3).map(v => Math.round(v * 255)).join(',')))],
      })) }));
      continue;
    }
    console.log(JSON.stringify({ short, bytes: s.bytes, min: s.min, max: s.max,
      materials: s.json.materials.map((m, i) => ({ i, name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
      parts: components(s).map(p => ({ id: p.id, material: p.primitive.material, color: p.color,
        points: p.vertices.length, center: p.center.map(v => +v.toFixed(4)), size: p.size.map(v => +v.toFixed(4)) })) }));
  }
}
