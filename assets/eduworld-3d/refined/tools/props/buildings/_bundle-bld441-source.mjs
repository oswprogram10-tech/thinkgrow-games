import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const round = v => +v.toFixed(5);

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

// Measure the source's separate solids. This retains the exact floor heights,
// setbacks, canopy depths, roof/parapet sections and the third tower's sky deck.
export function source(short) {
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
  const solids = [], raw = new Map();
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), cs = widths[json.accessors[primitive.attributes.COLOR_0].type];
    const indices = accessor(primitive.indices), material = json.materials[primitive.material];
    const factor = material.pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const positions = indices.flatMap(i => P.slice(i * 3, i * 3 + 3).map(round));
    const normals = indices.flatMap(i => N.slice(i * 3, i * 3 + 3).map(round));
    const colorAt = i => [0, 1, 2, 3].map(k => round(factor[k] * (k < cs ? C[indices[i] * cs + k] : 1)));
    for (let t = 0; t < indices.length;) {
      const positions36 = positions.slice(t * 3, (t + 36) * 3), b = bounds(positions36);
      const color = colorAt(t), n36 = normals.slice(t * 3, (t + 36) * 3);
      const xyz = new Set(), ns = new Set();
      for (let i = 0; i < positions36.length; i += 3) {
        xyz.add(positions36.slice(i, i + 3).join(',')); ns.add(n36.slice(i, i + 3).join(','));
      }
      const isBox = positions36.length === 108 && xyz.size === 8 && ns.size === 6 &&
        positions36.every((v, i) => v === b.min[i % 3] || v === b.max[i % 3]) &&
        Array.from({ length: 36 }, (_, i) => colorAt(t + i).join(',')).every(c => c === color.join(','));
      if (isBox) {
        solids.push({ ...b, c: b.min.map((v, k) => round((v + b.max[k]) / 2)),
          d: b.min.map((v, k) => round(b.max[k] - v)), color, sourceMaterial: primitive.material,
          sourceIndex: t / 36, metallic: material.pbrMetallicRoughness.metallicFactor || 0,
          alpha: material.alphaMode });
        t += 36;
      } else {
        const key = `${primitive.material}:${color.join(',')}`;
        if (!raw.has(key)) raw.set(key, { color, sourceMaterial: primitive.material,
          positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
        const g = raw.get(key);
        for (let j = 0; j < 3; j++) {
          const pos = positions.slice((t + j) * 3, (t + j + 1) * 3);
          const normal = normals.slice((t + j) * 3, (t + j + 1) * 3), id = [...pos, ...normal].join(',');
          if (!g.vertices.has(id)) {
            g.vertices.set(id, g.positions.length / 3); g.positions.push(...pos); g.normals.push(...normal); g.uvs.push(0, 0);
          }
          g.indices.push(g.vertices.get(id));
        }
        t += 3;
      }
    }
  }
  return { solids, raw: [...raw.values()].map(({ vertices, ...g }) => ({ ...g, box: bounds(g.positions) })) };
}

export function emitRaw(part, material) {
  allParts().push({ ...part, material });
}

// Discard only the hidden rear/underside faces of small attached window parts.
// Their visible surfaces and all in-plane section widths stay at source sizes.
export function trimFaces(part, keep) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let f = 0; f < 6; f++) {
    if (!keep(part.normals.slice(f * 12, f * 12 + 3))) continue;
    const base = positions.length / 3;
    positions.push(...part.positions.slice(f * 12, (f + 1) * 12));
    normals.push(...part.normals.slice(f * 12, (f + 1) * 12));
    uvs.push(...part.uvs.slice(f * 8, (f + 1) * 8));
    indices.push(...part.indices.slice(f * 6, (f + 1) * 6).map(i => i - f * 4 + base));
  }
  Object.assign(part, { positions, normals, uvs, indices });
  return part;
}
