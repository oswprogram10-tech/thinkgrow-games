import { readFileSync } from 'node:fs';
import { allParts, transform } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

// The source stores its actual colours in COLOR_0, with white material factors.
// Read each variant independently, including every peg and support's original bounds.
export function source(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const read = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const component = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || component[0] * width) + k * component[0];
      return binary[component[1]](offset) / (a.normalized ? component[2] : 1);
    }));
  };
  const primitives = json.meshes[0].primitives.map(p => {
    const factor = json.materials[p.material].pbrMetallicRoughness;
    const positions = read(p.attributes.POSITION), normals = read(p.attributes.NORMAL);
    const colors = read(p.attributes.COLOR_0).map(c => c.map((v, k) => v * (factor.baseColorFactor?.[k] ?? 1)));
    return { material: p.material, metallic: factor.metallicFactor || 0, positions, normals, colors, indices: read(p.indices).flat() };
  });
  const solids = [];
  for (const p of primitives.slice(0, 2)) {
    const parents = p.positions.map((_, i) => i), keys = new Map();
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    p.positions.forEach((v, i) => {
      const key = [...v.map(x => Math.round(x * 1e5)), ...p.colors[i].map(x => Math.round(x * 1e5))].join(',');
      if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
    });
    for (let i = 0; i < p.indices.length; i += 3) {
      join(p.indices[i], p.indices[i + 1]); join(p.indices[i], p.indices[i + 2]);
    }
    const groups = new Map();
    p.positions.forEach((_, i) => {
      const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i);
    });
    for (const vertices of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(i => p.positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...vertices.map(i => p.positions[i][k])));
      solids.push({ material: p.material, metallic: p.metallic, color: p.colors[vertices[0]], min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v), points: vertices.length });
    }
  }
  return { solids, bands: primitives[2] };
}

export const colorKey = color => color.slice(0, 3).map(x => x.toFixed(6)).join(',');

// Retain the source's elastic paths, crossings, thickness, and orientation exactly.
// Weld repeated triangle vertices; do not spend the point budget on duplicate data.
export function originalBands(original, materialFor) {
  const p = original.bands, groups = new Map();
  for (let t = 0; t < p.indices.length; t += 3) {
    const triangle = p.indices.slice(t, t + 3), color = p.colors[triangle[0]], key = colorKey(color);
    if (!groups.has(key)) groups.set(key, { color, triangles: [] });
    groups.get(key).triangles.push(triangle);
  }
  for (const { color, triangles } of groups.values()) {
    const part = { material: materialFor(color), positions: [], normals: [], uvs: [], indices: [] }, vertices = new Map();
    for (const triangle of triangles) for (const i of triangle) {
      const key = [...p.positions[i], ...p.normals[i]].map(x => x.toFixed(7)).join(',');
      if (!vertices.has(key)) {
        vertices.set(key, part.positions.length / 3);
        part.positions.push(...p.positions[i]); part.normals.push(...p.normals[i]);
        part.uvs.push(p.positions[i][0] * 3, (p.positions[i][1] + p.positions[i][2]) * 3);
      }
      part.indices.push(vertices.get(key));
    }
    allParts().push(part); transform(part);
  }
}

export function exactEnvelope(row) {
  const parts = allParts(), geometry = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...geometry.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...geometry.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  if (scale.some(v => Math.abs(v - 1) > 0.001)) throw Error('Original envelope changed: ' + scale.join(', '));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k] / length;
    }
    transform(part);
  }
  // Collapse repeated cap-centre vertices while retaining hard normals and UV seams.
  // This saves room for useful fittings without changing the rendered shape.
  for (const part of parts) {
    const positions = [], normals = [], uvs = [], indices = [], keys = new Map(), remap = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map(v => v.toFixed(9)).join(',');
      if (!keys.has(key)) {
        keys.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
      remap.push(keys.get(key));
    }
    for (let i = 0; i < part.indices.length; i += 3) {
      const triangle = part.indices.slice(i, i + 3).map(j => remap[j]);
      if (new Set(triangle).size === 3) indices.push(...triangle);
    }
    Object.assign(part, { positions, normals, uvs, indices });
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error('6000 point budget exceeded: ' + points);
}
