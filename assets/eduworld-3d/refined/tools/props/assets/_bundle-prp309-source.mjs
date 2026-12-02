// Read the actual teaching geometry and vertex colours; lesson marks stay in their original places.
import { readFileSync, existsSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((n, k) => (n + max[k]) / 2), size: min.map((n, k) => max[k] - n) };
}

export function readOriginal(row) {
  const saved = ORIGINALS + row.short + '.glb';
  const fallback = new URL('../../../../../..//server-games/tg-eduworld-3d/' + row.path, import.meta.url);
  const data = readFileSync(existsSync(saved) ? saved : fallback);
  const jsonLength = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let value = bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : 65535;
      out.push(value);
    }
    return { values: out, n };
  }
  const components = [];
  gltf.meshes[0].primitives.forEach((primitive, primitiveIndex) => {
    const p = accessor(primitive.attributes.POSITION).values;
    const normals = accessor(primitive.attributes.NORMAL).values;
    const color = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? Array.from({ length: p.length / 3 }, (_, i) => i) : accessor(primitive.indices).values;
    const parents = Array.from({ length: p.length / 3 }, (_, i) => i);
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    const at = new Map();
    for (let i = 0; i < p.length / 3; i++) {
      const key = p.slice(i * 3, i * 3 + 3).map(n => Math.round(n * 1e5)).join(',');
      if (at.has(key)) join(i, at.get(key));
      else at.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const positions = [], ns = [], colors = [], ids = [], unique = new Map();
      for (const old of sourceIndices) {
        const pt = p.slice(old * 3, old * 3 + 3), normal = normals.slice(old * 3, old * 3 + 3);
        const c = color.values.slice(old * color.n, old * color.n + 3);
        const key = [...pt, ...normal, ...c].map(n => Math.round(n * 1e6)).join(',');
        if (!unique.has(key)) {
          unique.set(key, positions.length / 3);
          positions.push(...pt); ns.push(...normal); colors.push(...c);
        }
        ids.push(unique.get(key));
      }
      const info = bounds(positions), rgb = colors.slice(0, 3);
      components.push({ primitiveIndex, sourceMaterial: gltf.materials[primitive.material], positions, normals: ns, colors, indices: ids, ...info, rgb });
    }
  });
  return { gltf, components, bytes: data.length };
}
