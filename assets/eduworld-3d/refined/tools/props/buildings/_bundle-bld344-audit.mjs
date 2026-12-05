import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function readGlb(path) {
  const bytes = readFileSync(path);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  return { gltf, bin, bytes: bytes.length };
}

export function accessorData(gltf, bin, id) {
  const a = gltf.accessors[id], v = gltf.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const sizes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const readers = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const size = sizes[a.componentType], stride = v.byteStride || width * size, offset = (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, j) => bin[readers[a.componentType]](offset + i * stride + j * size)));
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0, ...t, 1];
}
const point = (p, m) => [0, 1, 2].map(k => p[0] * m[k] + p[1] * m[4 + k] + p[2] * m[8 + k] + m[12 + k]);
const round = x => Math.round(x * 100000) / 100000;

export function audit(path, detailed = false, components = false) {
  const { gltf: g, bin, bytes } = readGlb(path), parts = [];
  function visit(id, parent) {
    const n = g.nodes[id], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const positions = accessorData(g, bin, p.attributes.POSITION).map(v => point(v, m));
      parts.push({ name: n.name || g.meshes[n.mesh].name || `node-${id}`, material: p.material, points: positions.length,
        min: [0, 1, 2].map(k => Math.min(...positions.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...positions.map(v => v[k]))) });
      if (components) {
        const colors = p.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessorData(g, bin, p.attributes.COLOR_0);
        const roots = positions.map((_, i) => i), seen = new Map();
        const root = a => roots[a] === a ? a : roots[a] = root(roots[a]);
        const join = (a, b) => { roots[root(a)] = root(b); };
        positions.forEach((v, i) => {
          const key = [...v.map(round), ...colors[i].map(round)].join(',');
          if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
        });
        const indices = p.indices === undefined ? positions.map((_, i) => i) : accessorData(g, bin, p.indices).flat();
        for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
        const groups = new Map();
        positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
        parts.at(-1).components = [...groups.values()].map(ids => ({ points: ids.length, color: colors[ids[0]].map(round),
          min: [0, 1, 2].map(k => round(Math.min(...ids.map(i => positions[i][k])))),
          max: [0, 1, 2].map(k => round(Math.max(...ids.map(i => positions[i][k])))) }));
      }
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const id of g.scenes[g.scene || 0].nodes) visit(id, identity());
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
  const points = g.meshes.reduce((s, mesh) => s + mesh.primitives.reduce((n, p) => n + g.accessors[p.attributes.POSITION].count, 0), 0);
  return { path, KB: round(bytes / 1024), points, textures: (g.textures || []).length, min: min.map(round), max: max.map(round),
    size: { w: round(max[0] - min[0]), d: round(max[2] - min[2]), h: round(max[1] - min[1]) },
    ...(detailed ? { materials: g.materials.map((m, i) => ({ id: i, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
      parts: parts.map(p => ({ ...p, min: p.min.map(round), max: p.max.map(round) })) } : {}) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const path of process.argv.slice(2).filter(p => !p.startsWith('--'))) {
    const a = audit(path, process.argv.includes('--details'), process.argv.includes('--components'));
    if (process.argv.includes('--compact')) {
      console.log(a.path);
      for (const p of a.parts || []) for (const c of p.components || []) console.log(JSON.stringify({ mat: p.material, ...c }));
    } else console.log(JSON.stringify(a, null, 2));
  }
}
