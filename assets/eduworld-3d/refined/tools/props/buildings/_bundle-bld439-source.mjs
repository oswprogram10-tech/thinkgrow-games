import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

// Read the measured architectural shell rather than approximating these three
// distinctive landmarks with generic domes or barrels. Colour groups retain
// the source's opaque glazing, structural members and separate entrance parts.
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
    const cs = C ? widths[json.accessors[p.attributes.COLOR_0].type] : 4;
    const indices = p.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(p.indices);
    const source = json.materials[p.material], factor = source.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    for (let t = 0; t < indices.length; t += 3) {
      const first = indices[t], color = [0, 1, 2, 3].map(k =>
        +(factor[k] * (C && k < cs ? C[first * cs + k] : 1)).toFixed(5));
      const key = `${p.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { color, sourceMaterial: p.material,
        metallic: source.pbrMetallicRoughness?.metallicFactor || 0, alpha: source.alphaMode,
        positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
      const g = groups.get(key);
      for (let j = 0; j < 3; j++) {
        const v = indices[t + j], pos = P.slice(v * 3, v * 3 + 3), normal = N.slice(v * 3, v * 3 + 3);
        const id = [...pos, ...normal].map(x => x.toFixed(5)).join(',');
        if (!g.vertices.has(id)) {
          g.vertices.set(id, g.positions.length / 3); g.positions.push(...pos); g.normals.push(...normal); g.uvs.push(0, 0);
        }
        g.indices.push(g.vertices.get(id));
      }
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

export function components(part) {
  const parents = Array.from({ length: part.indices.length / 3 }, (_, i) => i), seen = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  for (let t = 0; t < parents.length; t++) for (let j = 0; j < 3; j++) {
    const v = part.indices[t * 3 + j], key = part.positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(4)).join(',');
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

// Weld only redundant triangle corners. All source positions, beam thicknesses,
// panes, oculus and roof curves remain; tiny structural edges get soft normals.
export function emit(source, material, smooth = false) {
  const part = { ...source, material };
  if (smooth) {
    const vertices = new Map(), map = [], positions = [], normals = [], fallback = [], uvs = [];
    for (let i = 0; i < source.positions.length / 3; i++) {
      const xyz = source.positions.slice(i * 3, i * 3 + 3), key = xyz.map(v => v.toFixed(5)).join(',');
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3); positions.push(...xyz); normals.push(0, 0, 0); uvs.push(0, 0);
        fallback.push(...source.normals.slice(i * 3, i * 3 + 3));
      }
      const v = vertices.get(key); map.push(v);
      for (let k = 0; k < 3; k++) normals[v * 3 + k] += source.normals[i * 3 + k];
    }
    for (let i = 0; i < normals.length; i += 3) {
      const length = Math.hypot(...normals.slice(i, i + 3));
      // Opposite coincident end caps at a rib joint can cancel exactly.
      // Retain a valid source normal for those internal seam vertices.
      for (let k = 0; k < 3; k++) normals[i + k] = length < 1e-5 ? fallback[i + k] : normals[i + k] / length;
    }
    Object.assign(part, { positions, normals, uvs, indices: source.indices.map(i => map[i]) });
  }
  part.box = bounds(part.positions); allParts().push(part);
  return part;
}
