// Read-only source inspection and final budget/bounds audit for this bundle.
import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld175';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}
export function loadGlb(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || count * size;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => binary[read](offset + i * stride + k * size)));
  }
  return { json, bytes, accessor };
}
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((v, k) => v + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
const apply = (m, p) => [0, 1, 2].map(k => m[k] * p[0] + m[4 + k] * p[1] + m[8 + k] * p[2] + m[12 + k]);
export function primitives(glb) {
  const { json, accessor } = glb, out = [];
  function visit(index, parent) {
    const node = json.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION).map(p => apply(world, p));
      out.push({ name: node.name || json.meshes[node.mesh].name || `${index}`, primitive, positions,
        indices: primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat(),
        material: json.materials[primitive.material] });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const index of json.scenes[json.scene || 0].nodes) visit(index, identity);
  return out;
}
export function bounds(points) {
  return { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) };
}
function components(p) {
  const parent = p.positions.map((_, i) => i), seen = new Map();
  const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
  const join = (a, b) => { parent[root(b)] = root(a); };
  p.positions.forEach((v, i) => {
    const key = v.map(n => n.toFixed(5)).join(',');
    if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
  });
  for (let i = 0; i < p.indices.length; i += 3) {
    join(p.indices[i], p.indices[i + 1]); join(p.indices[i], p.indices[i + 2]);
  }
  const groups = new Map();
  p.positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(v); });
  return [...groups.values()].map(points => ({ points: points.length, ...bounds(points) }));
}
const fmt = nums => nums.map(n => n.toFixed(4)).join(', ');
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const source = process.argv.includes('--source');
  for (const row of rows()) {
    const file = source ? `${ORIGINALS}/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
    const glb = loadGlb(file), ps = primitives(glb), bb = bounds(ps.flatMap(p => p.positions));
    const points = glb.json.meshes.reduce((n, m) => n + m.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(`${row.short}: ${(statSync(file).size / 1024).toFixed(1)} KB, ${points} points, ${glb.json.textures?.length || 0} textures`);
    console.log(`  bounds [${fmt(bb.min)}] to [${fmt(bb.max)}]; w,d,h ${fmt([bb.max[0] - bb.min[0], bb.max[2] - bb.min[2], bb.max[1] - bb.min[1]])}`);
    if (source) for (const p of ps) {
      console.log(`  ${p.name}: ${p.material?.name}; color ${JSON.stringify(p.material?.pbrMetallicRoughness?.baseColorFactor)}, metallic ${p.material?.pbrMetallicRoughness?.metallicFactor}, alpha ${p.material?.alphaMode}`);
      for (const c of components(p)) console.log(`    ${c.points} points: [${fmt(c.min)}] to [${fmt(c.max)}]`);
    }
    else {
      const expected = [row.w, row.h, row.d];
      if (points > 10000 || statSync(file).size > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${row.short}: over budget`);
      if (expected.some((n, k) => Math.abs(bb.max[k] - bb.min[k] - n) > 0.00002) || Math.abs(bb.min[1]) > 0.00002 || Math.abs(bb.min[0] + bb.max[0]) > 0.00002 || Math.abs(bb.min[2] + bb.max[2]) > 0.00002) throw Error(`${row.short}: bounds are not exact/centred`);
    }
  }
}
