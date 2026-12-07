// Read-only source measurements shared by this bundle's builders and audit CLI.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const types = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
export function glb(path) {
  const file = readFileSync(path);
  const jsonLength = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + jsonLength).toString());
  const bin = file.subarray(28 + jsonLength);
  function accessor(id) {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView], [bytes, method, denominator] = types[a.componentType];
    const n = width[a.type], offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || n * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const v = bin[method](offset + i * stride + k * bytes);
      return a.normalized ? Math.max(-1, v / denominator) : v;
    }));
  }
  return { json, accessor, bytes: file.length };
}
const bounds = (p) => {
  const min = [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...p.map(v => v[k])));
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
};
export function original(short) {
  const { json, accessor, bytes } = glb(`${SOURCE}/${short}.glb`), components = [];
  const visit = (index, parent) => {
    const node = json.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const [primitiveIndex, primitive] of json.meshes[node.mesh].primitives.entries()) {
      const raw = accessor(primitive.attributes.POSITION), colors = primitive.attributes.COLOR_0 !== undefined ? accessor(primitive.attributes.COLOR_0) : undefined;
      const p = raw.map(v => [0, 1, 2].map(k => m[k] * v[0] + m[k + 4] * v[1] + m[k + 8] * v[2] + m[k + 12]));
      const indices = primitive.indices !== undefined ? accessor(primitive.indices).flat() : p.map((_, i) => i);
      const base = json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      const ds = p.map((_, i) => i), root = (i) => { while (ds[i] !== i) { ds[i] = ds[ds[i]]; i = ds[i]; } return i; };
      const link = (a, b) => { ds[root(b)] = root(a); }, weld = new Map();
      p.forEach((v, i) => { const key = v.map(n => n.toFixed(6)).join(',') + '|' + (colors?.[i] || base).join(','); if (weld.has(key)) link(weld.get(key), i); else weld.set(key, i); });
      for (let i = 0; i < indices.length; i += 3) { link(indices[i], indices[i + 1]); link(indices[i], indices[i + 2]); }
      const groups = new Map();
      for (let i = 0; i < indices.length; i += 3) { const r = root(indices[i]); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...indices.slice(i, i + 3)); }
      for (const group of groups.values()) {
        const old = [...new Set(group)], remap = new Map(old.map((v, i) => [v, i])), positions = old.map(i => p[i]);
        const color = [0, 1, 2, 3].map(k => base[k] * (colors ? old.reduce((s, i) => s + (colors[i][k] ?? 1), 0) / old.length : 1));
        components.push({ id: components.length, node: node.name, primitive: primitiveIndex, material: primitive.material, color,
          metallic: json.materials?.[primitive.material]?.pbrMetallicRoughness?.metallicFactor ?? 1,
          ...bounds(positions), positions, indices: group.map(i => remap.get(i)) });
      }
    }
    for (const child of node.children || []) visit(child, m);
  };
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity);
  return { components, materials: json.materials, bounds: bounds(components.flatMap(c => c.positions)), bytes };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const compact = process.argv.includes('--compact');
  if (process.argv.includes('--audit')) {
    for (const n of ['001', '002', '003']) {
      const path = new URL(`../../../ew3d-prop-edu-circulation-${n}-v1.glb`, import.meta.url);
      const result = glb(path), { json, accessor } = result;
      const points = json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0);
      const positions = json.meshes.flatMap(m => m.primitives).flatMap(p => accessor(p.attributes.POSITION));
      const b = bounds(positions), expected = n === '001' ? 1.0474 : n === '002' ? 1.045 : 0.8247;
      const errors = [];
      if (points > 6000) errors.push('points');
      if (result.bytes > 300000) errors.push('bytes');
      if ((json.textures?.length || 0) > 6) errors.push('textures');
      if (Math.abs(b.size[0] - 1) > 1e-6 || Math.abs(b.size[1] - expected) > 1e-6 || Math.abs(b.size[2] - 0.65) > 1e-6) errors.push('dimensions');
      if (Math.abs(b.min[1]) > 1e-6 || Math.abs(b.center[0]) > 1e-6 || Math.abs(b.center[2]) > 1e-6) errors.push('floor/centering');
      console.log(JSON.stringify({ model: n, bytes: result.bytes, KB: +(result.bytes / 1024).toFixed(2), points, textures: json.textures?.length || 0,
        size: b.size.map(v => +v.toFixed(7)), floor: b.min[1], centeredXZ: [b.center[0], b.center[2]], errors }));
      if (errors.length) process.exitCode = 1;
    }
  }
  for (const short of process.argv.slice(2).filter(s => !s.startsWith('--'))) {
    const source = original(short);
    if (compact) {
      console.log(short, JSON.stringify(source.materials));
      for (const c of source.components) console.log(c.id, 'mat', c.material, 'color', c.color.slice(0, 3).map(v => v.toFixed(4)).join(','), 'center', c.center.map(v => v.toFixed(5)).join(','), 'size', c.size.map(v => v.toFixed(5)).join(','), 'points', c.positions.length);
    } else console.log(JSON.stringify({ short, materials: source.materials, bounds: source.bounds, parts: source.components.map(({ positions, indices, ...c }) => ({ ...c, points: positions.length, triangles: indices.length / 3 })) }, (_, value) => typeof value === 'number' ? Math.round(value * 1e6) / 1e6 : value, 2));
  }
}
