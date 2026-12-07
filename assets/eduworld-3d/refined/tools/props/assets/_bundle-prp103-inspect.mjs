import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp103';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = () => fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
export function readGlb(file) {
  const buffer = fs.readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const bin = buffer.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const sizes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    const readers = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
    const stride = v.byteStride || dimensions * sizes[a.componentType], offset = (v.byteOffset || 0) + (a.byteOffset || 0);
    const denominators = { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 };
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: dimensions }, (_, k) => {
      const value = bin[readers[a.componentType]](offset + i * stride + k * sizes[a.componentType]);
      return a.normalized ? Math.max(-1, value / denominators[a.componentType]) : value;
    }));
  }
  return { json, accessor, bytes: buffer.length };
}
export function bounds(points) {
  return { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) };
}
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const c = Math.floor(i / 4), r = i % 4;
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0, ...t, 1];
}
export function originalParts(short) {
  const data = readGlb(path.join(ORIGINALS, short + '.glb')), parts = [];
  const { json, accessor } = data;
  function walk(index, parent) {
    const n = json.nodes[index], m = multiply(parent, matrix(n));
    const at = p => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
    if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) {
      const points = accessor(p.attributes.POSITION).map(at);
      const colors = p.attributes.COLOR_0 !== undefined ? accessor(p.attributes.COLOR_0) : points.map(() => [1, 1, 1, 1]);
      parts.push({ name: n.name || json.meshes[n.mesh].name, material: p.material || 0, points, colors, indices: p.indices !== undefined ? accessor(p.indices).flat() : points.map((_, i) => i), bounds: bounds(points) });
    }
    for (const c of n.children || []) walk(c, m);
  }
  for (const n of json.scenes[json.scene || 0].nodes) walk(n, identity());
  return { ...data, parts };
}
export function components(part) {
  const parents = part.points.map((_, i) => i), positionMap = new Map();
  function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
  function union(a, b) { parents[root(b)] = root(a); }
  part.points.forEach((p, i) => {
    const key = p.map(v => v.toFixed(5)).join(',');
    if (positionMap.has(key)) union(i, positionMap.get(key)); else positionMap.set(key, i);
  });
  for (let i = 0; i < part.indices.length; i += 3) { union(part.indices[i], part.indices[i + 1]); union(part.indices[i], part.indices[i + 2]); }
  const groups = new Map();
  part.points.forEach((p, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
  return [...groups.values()].map(ids => {
    const points = ids.map(i => part.points[i]), colors = ids.map(i => part.colors[i]);
    const histogram = new Map();
    for (const c of colors) { const key = c.slice(0, 3).map(v => +v.toFixed(4)).join(','); histogram.set(key, (histogram.get(key) || 0) + 1); }
    return { ids, points, bounds: bounds(points), colors, palette: [...histogram.entries()].sort((a, b) => b[1] - a[1]) };
  });
}
function rounded(v) { return JSON.parse(JSON.stringify(v, (k, x) => typeof x === 'number' ? +x.toFixed(5) : x)); }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--audit')) {
    for (const row of rows()) {
      const file = path.join(REFINED, path.basename(row.library));
      const { json, bytes } = readGlb(file);
      const positionAccessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
      const points = positionAccessors.reduce((n, a) => n + a.count, 0);
      const min = [0, 1, 2].map(k => Math.min(...positionAccessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positionAccessors.map(a => a.max[k])));
      const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      const sourceColors = originalParts(row.short).parts.flatMap(p => p.colors);
      const originalMaterials = json.materials.filter(m => m.name.startsWith('Original'));
      const maxSourceColorDelta = Math.max(...originalMaterials.map(m => Math.min(...sourceColors.map(c => Math.max(...m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).map((v, k) => Math.abs(v - c[k])))))));
      const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
      const ok = bytes <= 300 * 1024 && points <= 6000 && (json.textures?.length || 0) <= 6 && size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-5) && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-5 && Math.abs(min[2] + max[2]) < 1e-5 && maxSourceColorDelta < 0.00006 && opaque;
      console.log(JSON.stringify(rounded({ short: row.short, KB: bytes / 1024, bytes, points, textures: json.textures?.length || 0, min, max, size, maxSourceColorDelta, opaque, ok })));
      if (!ok) process.exitCode = 1;
    }
  } else {
    for (const row of rows()) {
      const { json, parts } = originalParts(row.short);
      console.log(JSON.stringify(rounded({ short: row.short, materials: json.materials, parts: parts.map(p => ({ name: p.name, material: p.material, points: p.points.length, bounds: p.bounds, components: components(p).map(c => ({ points: c.points.length, bounds: c.bounds, palette: c.palette })) })) }), null, 2));
    }
  }
}
