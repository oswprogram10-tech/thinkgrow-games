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

export function measuredSource(row) {
  const glb = readGlb(`${SOURCE}/${row.short}.glb`), raw = sourceParts(glb);
  const min = [0, 1, 2].map(k => Math.min(...raw.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...raw.map(p => p.max[k])));
  // Source catalog values are rounded to four decimal places. This correction is below 0.02%.
  const target = [row.w, row.h, row.d], scale = target.map((x, k) => x / (max[k] - min[k]));
  const center = min.map((x, k) => k === 1 ? x : (x + max[k]) / 2), cache = new Map();
  const fit = p => p.map((x, k) => (x - center[k]) * scale[k]);
  const parts = raw.map((p, sourceIndex) => {
    if (!cache.has(p.positions)) cache.set(p.positions, p.positions.map(fit));
    const a = fit(p.min), b = fit(p.max);
    return { ...p, sourceIndex, positions: cache.get(p.positions), min: a, max: b,
      center: a.map((x, k) => (x + b[k]) / 2), size: a.map((x, k) => b[k] - x),
      color: p.color.map((x, k) => x * (glb.json.materials[p.material].pbrMetallicRoughness?.baseColorFactor?.[k] ?? 1)) };
  });
  return { parts, scale, glb };
}

export function compactGeometry(p, material) {
  // Weld the source's triangle soup. Average its facet normals to soften the existing form;
  // every position remains identical, including the slim leg tapers and each hairstyle.
  const keys = new Map(), remap = new Map(), positions = [], normals = [], uvs = [], indices = [];
  for (const i of p.vertices) {
    const at = p.positions[i], key = at.map(x => x.toFixed(7)).join(',');
    let index = keys.get(key);
    if (index === undefined) {
      index = positions.length / 3; keys.set(key, index);
      positions.push(...at); normals.push(0, 0, 0); uvs.push(at[0] * 3, at[1] * 3);
    }
    remap.set(i, index);
    for (let k = 0; k < 3; k++) normals[index * 3 + k] += p.normals[i][k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const length = Math.hypot(...normals.slice(i, i + 3)) || 1;
    for (let k = 0; k < 3; k++) normals[i + k] /= length;
  }
  for (const t of p.triangles) indices.push(...t.map(i => remap.get(i)));
  return { material, positions, normals, uvs, indices, box: { min: [...p.min], max: [...p.max] }, sourceIndex: p.sourceIndex };
}

export function surfaceZ(p, x, y, side = 1) {
  const hits = [];
  for (const t of p.triangles) {
    const [a, b, c] = t.map(i => p.positions[i]);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) hits.push(u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  if (!hits.length) return side > 0 ? p.max[2] : p.min[2];
  return side > 0 ? Math.max(...hits) : Math.min(...hits);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const g = readGlb(`${SOURCE}/${row.short}.glb`);
    console.log(row.short);
    sourceParts(g).forEach((p, i) => console.log(JSON.stringify({ i, rgb: p.color.map(x => Math.round(x * 255)), points: p.vertices.length, min: p.min.map(x => +x.toFixed(5)), max: p.max.map(x => +x.toFixed(5)) })));
  }
}
