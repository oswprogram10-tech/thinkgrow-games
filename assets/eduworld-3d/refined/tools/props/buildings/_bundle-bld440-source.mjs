import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]);
    max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

// Retain the measured separate logs, cut log ends, roofs, porch posts and
// extension rather than approximating the three izbas with generic boxes.
export function original(short) {
  const data = readFileSync(`${ROOT}/${short}.glb`), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length)), binary = data.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
    5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [bytes, method, scale] = types[a.componentType], width = widths[a.type];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count * width }, (_, i) =>
      binary[method](start + Math.floor(i / width) * stride + i % width * bytes) / (a.normalized ? scale : 1));
  }
  const groups = new Map();
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const P = accessor(p.attributes.POSITION), N = accessor(p.attributes.NORMAL);
    const C = p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0);
    const width = C ? widths[json.accessors[p.attributes.COLOR_0].type] : 4;
    const indices = p.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(p.indices);
    const material = json.materials[p.material], factor = material.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (let t = 0; t < indices.length; t += 3) {
      const first = indices[t], color = [0, 1, 2, 3].map(k =>
        +(factor[k] * (C && k < width ? C[first * width + k] : 1)).toFixed(5));
      const key = `${p.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { color, sourceMaterial: p.material,
        metallic: material.pbrMetallicRoughness?.metallicFactor || 0, alpha: material.alphaMode,
        positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
      const g = groups.get(key);
      for (let j = 0; j < 3; j++) {
        const v = indices[t + j], pos = P.slice(v * 3, v * 3 + 3), normal = N.slice(v * 3, v * 3 + 3);
        const key = [...pos, ...normal].map(x => x.toFixed(6)).join(',');
        if (!g.vertices.has(key)) {
          g.vertices.set(key, g.positions.length / 3);
          g.positions.push(...pos); g.normals.push(...normal); g.uvs.push(0, 0);
        }
        g.indices.push(g.vertices.get(key));
      }
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

export function components(part) {
  const parents = Array.from({ length: part.indices.length / 3 }, (_, i) => i), seen = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  for (let t = 0; t < parents.length; t++) for (let j = 0; j < 3; j++) {
    const v = part.indices[t * 3 + j], key = part.positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(5)).join(',');
    if (seen.has(key)) parents[root(t)] = root(seen.get(key)); else seen.set(key, t);
  }
  const groups = new Map();
  for (let t = 0; t < parents.length; t++) {
    const r = root(t);
    if (!groups.has(r)) groups.set(r, { color: part.color, sourceMaterial: part.sourceMaterial,
      positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
    const g = groups.get(r);
    for (let j = 0; j < 3; j++) {
      const v = part.indices[t * 3 + j];
      if (!g.vertices.has(v)) {
        g.vertices.set(v, g.positions.length / 3); g.positions.push(...part.positions.slice(v * 3, v * 3 + 3));
        g.normals.push(...part.normals.slice(v * 3, v * 3 + 3)); g.uvs.push(0, 0);
      }
      g.indices.push(g.vertices.get(v));
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

// Smooth only the cylindrical log ends. Flat roof slopes and structural
// boxes keep their hard boundaries; no original solid is merged with another.
export function emit(source, material, smooth = false) {
  const p = { ...source, material };
  if (smooth) {
    const seen = new Map(), map = [], positions = [], normals = [], uvs = [];
    for (let i = 0; i < source.positions.length / 3; i++) {
      const xyz = source.positions.slice(i * 3, i * 3 + 3), key = xyz.map(v => v.toFixed(6)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3); positions.push(...xyz); normals.push(0, 0, 0); uvs.push(0, 0);
      }
      const v = seen.get(key); map.push(v);
      for (let k = 0; k < 3; k++) normals[v * 3 + k] += source.normals[i * 3 + k];
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(...normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) normals[i + k] /= length;
    }
    Object.assign(p, { positions, normals, uvs, indices: source.indices.map(i => map[i]) });
  }
  p.box = bounds(p.positions); allParts().push(p);
  return p;
}

// Face-sized shade bounds prevent a solid roof's bounding box from shading
// its own opposite slope. Vertices, colour and silhouette are untouched.
export function planes(part) {
  const groups = new Map();
  for (let t = 0; t < part.indices.length; t += 3) {
    const v = part.indices[t], n = part.normals.slice(v * 3, v * 3 + 3);
    const at = part.positions.slice(v * 3, v * 3 + 3);
    const distance = n.reduce((sum, q, k) => sum + q * at[k], 0);
    const key = [...n, distance].map(q => q.toFixed(5)).join(',');
    if (!groups.has(key)) groups.set(key, { positions: [], normals: [], uvs: [], indices: [], seen: new Map() });
    const g = groups.get(key);
    for (let j = 0; j < 3; j++) {
      const a = part.indices[t + j];
      if (!g.seen.has(a)) {
        g.seen.set(a, g.positions.length / 3);
        g.positions.push(...part.positions.slice(a * 3, a * 3 + 3));
        g.normals.push(...part.normals.slice(a * 3, a * 3 + 3)); g.uvs.push(0, 0);
      }
      g.indices.push(g.seen.get(a));
    }
  }
  return [...groups.values()].map(({ seen, ...p }) => ({ ...p, box: bounds(p.positions) }));
}
