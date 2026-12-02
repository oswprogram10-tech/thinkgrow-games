// Source-GLB measurements for this bundle only. No files are written by this helper.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const LIST = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp197/list.tsv';
export const rows = () => readFileSync(LIST, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${path}`);
  let json, binary;
  for (let at = 12; at < data.length;) {
    const length = data.readUInt32LE(at), type = data.readUInt32LE(at + 4);
    const chunk = data.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) binary = chunk;
    at += 8 + length;
  }
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = components[a.type], [bytes, method, divisor] = types[a.componentType];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const x = binary[method](start + i * stride + k * bytes);
      return a.normalized ? Math.max(-1, x / divisor) : x;
    }));
  };
  return { json, binary, accessor, bytes: data.length };
}

export function sourceParts(g) {
  const parts = [];
  for (const mesh of g.json.meshes) for (const p of mesh.primitives) {
    const positions = g.accessor(p.attributes.POSITION), normals = g.accessor(p.attributes.NORMAL);
    const colors = g.accessor(p.attributes.COLOR_0), indices = g.accessor(p.indices).flat();
    const parent = positions.map((_, i) => i), keys = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((v, i) => {
      const key = `${v.map(x => x.toFixed(5)).join(',')}/${colors[i].map(x => x.toFixed(4)).join(',')}`;
      if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const vertices of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...vertices.map(i => positions[i][k])));
      const set = new Set(vertices), triangles = [];
      for (let i = 0; i < indices.length; i += 3) if (set.has(indices[i])) triangles.push(indices.slice(i, i + 3));
      parts.push({ material: p.material, color: colors[vertices[0]].slice(0, 3), min, max,
        size: min.map((x, k) => max[k] - x), center: min.map((x, k) => (max[k] + x) / 2),
        vertices, triangles, positions, normals });
    }
  }
  return parts;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const g = readGlb(`${SOURCE}/${row.short}.glb`);
    console.log(row.short);
    sourceParts(g).forEach((p, i) => console.log(JSON.stringify({ i, rgb: p.color.map(x => Math.round(x * 255)), points: p.vertices.length, min: p.min.map(x => +x.toFixed(5)), max: p.max.map(x => +x.toFixed(5)) })));
  }
}
