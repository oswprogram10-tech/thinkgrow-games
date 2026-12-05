import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const runDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld315';
export const sourceDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const refinedDir = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = () => readFileSync(join(runDir, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const data = readFileSync(path), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = data.subarray(28 + jsonLength);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) =>
      binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * components) + k * bytes)));
  };
  return { json, binary, accessor, bytes: data.length };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
});
const nodeMatrix = n => {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0,
    ...t, 1];
};
const apply = (m, p) => [0, 1, 2].map(r => p.reduce((sum, v, k) => sum + m[k * 4 + r] * v, m[12 + r]));
const bounds = points => ({ min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) });
const fmt = v => v.map(n => +n.toFixed(5));

export function inspect(path, detail = false) {
  const glb = readGlb(path), { json, accessor } = glb, parts = [];
  function visit(index, parent) {
    const n = json.nodes[index], m = multiply(parent, nodeMatrix(n));
    if (n.mesh !== undefined) for (const p of json.meshes[n.mesh].primitives) {
      const points = accessor(p.attributes.POSITION).map(v => apply(m, v));
      parts.push({ name: n.name || json.meshes[n.mesh].name, material: p.material, points, ...bounds(points) });
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const n of json.scenes[json.scene || 0].nodes) visit(n, identity());
  const b = bounds(parts.flatMap(p => [p.min, p.max]));
  const positionAccessors = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
  const points = [...positionAccessors].reduce((sum, a) => sum + json.accessors[a].count, 0);
  const result = { file: basename(path), KB: +(glb.bytes / 1024).toFixed(2), points, textures: json.textures?.length || 0,
    min: fmt(b.min), max: fmt(b.max), size: fmt([b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]]) };
  console.log(JSON.stringify(result));
  if (detail) {
    console.log('MATERIALS', JSON.stringify(json.materials.map((m, i) => ({ index: i, name: m.name,
      color: m.pbrMetallicRoughness?.baseColorFactor, metallic: m.pbrMetallicRoughness?.metallicFactor, alpha: m.alphaMode }))));
    for (const p of parts) console.log(JSON.stringify({ name: p.name, material: p.material, points: p.points.length, min: fmt(p.min), max: fmt(p.max) }));
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original'), detail = process.argv.includes('--detail');
  for (const row of rows()) {
    const path = original ? join(sourceDir, row.short + '.glb') : join(refinedDir, basename(row.path));
    const result = inspect(path, detail);
    if (!original) {
      if (result.points > 10000 || result.KB > 450 || result.textures > 6) throw Error(`Budget exceeded: ${row.short}`);
      if (result.min[1] !== 0 || Math.abs(result.min[0] + result.max[0]) > .00002 || Math.abs(result.min[2] + result.max[2]) > .00002) throw Error(`Uncentered bounds: ${row.short}`);
      for (let k = 0; k < 3; k++) if (Math.abs(result.size[k] - [row.w, row.d, row.h][k]) > .00002) throw Error(`Size mismatch: ${row.short}`);
    }
  }
}
