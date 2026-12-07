import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = bytes.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const divisor = a.normalized ? ({ 5121: 255, 5123: 65535 }[a.componentType] || 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) =>
      bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || count * size) + k * size) / divisor));
  };
  return {
    json, bytes: bytes.length,
    primitives: json.meshes.flatMap(m => m.primitives.map(p => ({
      material: p.material,
      positions: accessor(p.attributes.POSITION),
      colors: p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0),
      indices: p.indices === undefined
        ? Array.from({ length: json.accessors[p.attributes.POSITION].count }, (_, i) => i)
        : accessor(p.indices).flat(),
    }))),
  };
}

export const bounds = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...positions.map(p => p[k]))),
});

export function source(short) {
  const model = readGlb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  const colors = new Map();
  // The originals' baseColorFactors are white. Their actual part colours are COLOR_0.
  // Always read the requested variant itself, including its material factor.
  for (const p of model.primitives) for (const c of p.colors || []) {
    const factor = model.json.materials[p.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const color = c.slice(0, 3).map((v, k) => v * factor[k]);
    colors.set(color.map(v => v.toFixed(6)).join(','), color);
  }
  return { ...model, colors: [...colors.values()], ...bounds(model.primitives.flatMap(p => p.positions)) };
}

export function components(model) {
  const verts = [], triangles = [];
  for (const p of model.primitives) {
    const offset = verts.length;
    verts.push(...p.positions.map((position, i) => ({ position, color: p.colors?.[i], material: p.material })));
    for (let i = 0; i < p.indices.length; i += 3) triangles.push(p.indices.slice(i, i + 3).map(v => v + offset));
  }
  const parent = triangles.map((_, i) => i), owner = new Map();
  const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
  triangles.forEach((t, i) => t.forEach(v => {
    const key = verts[v].position.map(x => x.toFixed(5)).join(',');
    if (owner.has(key)) parent[root(i)] = root(owner.get(key)); else owner.set(key, i);
  }));
  const groups = new Map();
  triangles.forEach((t, i) => {
    const r = root(i);
    if (!groups.has(r)) groups.set(r, []);
    groups.get(r).push(...t.map(v => verts[v]));
  });
  return [...groups.values()].map(vertices => ({
    vertices, ...bounds(vertices.map(v => v.position)),
    color: vertices[0].color,
  }));
}
