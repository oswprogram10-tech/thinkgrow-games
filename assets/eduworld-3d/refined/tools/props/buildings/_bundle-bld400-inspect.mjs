import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export function readGlb(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = data.subarray(28 + jsonLength);
  const array = index => {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || count * size;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, j) => binary[method](start + i * stride + j * size)));
  };
  return { gltf, binary, array, bytes: statSync(file).size };
}

function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2*y*y - 2*z*z)*s[0], (2*x*y + 2*z*w)*s[0], (2*x*z - 2*y*w)*s[0], 0,
    (2*x*y - 2*z*w)*s[1], (1 - 2*x*x - 2*z*z)*s[1], (2*y*z + 2*x*w)*s[1], 0,
    (2*x*z + 2*y*w)*s[2], (2*y*z - 2*x*w)*s[2], (1 - 2*x*x - 2*y*y)*s[2], 0, ...t, 1];
}

function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k*4 + row]*b[col*4 + k], 0);
  });
}

export function summarize(file, detailed = false) {
  const { gltf: g, array, bytes } = readGlb(file), parts = [];
  function visit(index, parent) {
    const node = g.nodes[index], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of g.meshes[node.mesh].primitives) {
      const points = array(p.attributes.POSITION).map(v => [0, 1, 2].map(k => m[k]*v[0] + m[k + 4]*v[1] + m[k + 8]*v[2] + m[k + 12]));
      const min = [0, 1, 2].map(k => Math.min(...points.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(v => v[k])));
      const components = [];
      if (detailed) {
        const colors = p.attributes.COLOR_0 === undefined ? [] : array(p.attributes.COLOR_0), parent = points.map((_, i) => i), seen = new Map();
        const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
        const join = (a, b) => { parent[root(b)] = root(a); };
        points.forEach((v, i) => { const key = [...v, ...(colors[i] || [])].map(n => n.toFixed(5)).join(','); if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i); });
        const ids = p.indices === undefined ? points.map((_, i) => i) : array(p.indices).flat();
        for (let i = 0; i < ids.length; i += 3) { join(ids[i], ids[i + 1]); join(ids[i], ids[i + 2]); }
        const groups = new Map();
        points.forEach((v, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
        for (const ids of groups.values()) components.push({ points: ids.length,
          min: [0, 1, 2].map(k => +Math.min(...ids.map(i => points[i][k])).toFixed(5)),
          max: [0, 1, 2].map(k => +Math.max(...ids.map(i => points[i][k])).toFixed(5)),
          color: colors[ids[0]] });
      }
      parts.push({ name: node.name || g.meshes[node.mesh].name, material: p.material, points: points.length,
        min: min.map(v => +v.toFixed(5)), max: max.map(v => +v.toFixed(5)), ...(detailed ? { components } : {}) });
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const index of g.scenes[g.scene || 0].nodes) visit(index, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
  return { file, KB: +(bytes/1024).toFixed(2), points: parts.reduce((n, p) => n + p.points, 0),
    textures: g.textures?.length || 0, min, max, size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    materials: g.materials?.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
    ...(detailed ? { parts } : {}) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const file of process.argv.slice(2).filter(v => v !== '--detail')) console.log(JSON.stringify(summarize(file, process.argv.includes('--detail')), null, 2));
}
