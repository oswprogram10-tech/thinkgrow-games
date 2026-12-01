import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const norm = a.normalized ? ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) =>
      bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * n) + k * size) / norm));
  }
  const primitives = json.meshes.flatMap(m => m.primitives.map(p => ({
    positions: accessor(p.attributes.POSITION),
    normals: p.attributes.NORMAL === undefined ? null : accessor(p.attributes.NORMAL),
    colors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0),
    indices: p.indices === undefined ? Array.from({ length: json.accessors[p.attributes.POSITION].count }, (_, i) => i) : accessor(p.indices).flat(),
    material: p.material,
  })));
  return { json, primitives, bytes: bytes.length, bin };
}

export const bounds = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...positions.map(p => p[k]))),
});

export function source(short) {
  const model = readGlb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  model.bounds = bounds(model.primitives.flatMap(p => p.positions));
  model.colors = [];
  for (const p of model.primitives) for (const color of p.colors || []) {
    const key = color.map(v => v.toFixed(5)).join(',');
    if (!model.colors.some(c => c.key === key)) model.colors.push({ key, color });
  }
  return model;
}

export function components(model) {
  const vertices = [], triangles = [];
  for (const p of model.primitives) {
    const offset = vertices.length;
    vertices.push(...p.positions.map((position, i) => ({ position, color: p.colors?.[i], normal: p.normals?.[i] })));
    for (let i = 0; i < p.indices.length; i += 3) triangles.push(p.indices.slice(i, i + 3).map(v => v + offset));
  }
  const parent = triangles.map((_, i) => i), owner = new Map();
  const find = i => parent[i] === i ? i : (parent[i] = find(parent[i]));
  triangles.forEach((t, i) => t.forEach(v => {
    const key = vertices[v].position.map(x => x.toFixed(5)).join(',');
    if (owner.has(key)) parent[find(i)] = find(owner.get(key)); else owner.set(key, i);
  }));
  const groups = new Map();
  triangles.forEach((t, i) => {
    const key = find(i);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(...t.map(v => vertices[v]));
  });
  return [...groups.values()].map(v => ({ vertices: v, ...bounds(v.map(p => p.position)), colors: [...new Set(v.map(p => p.color?.map(x => x.toFixed(4)).join(',')))] }));
}
