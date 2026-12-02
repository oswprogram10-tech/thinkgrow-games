// Source measurements are taken from each individual original, including its vertex-colour palette.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function original(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binStart = 20 + jsonLength + 8;
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const sizes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }, size = sizes[a.componentType];
    const readers = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let value = bytes[readers[a.componentType]](binStart + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * size) + k * size);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : 65535;
      out.push(value);
    }
    return out;
  }
  const components = [], allPositions = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const p = accessor(primitive.attributes.POSITION), n = accessor(primitive.attributes.NORMAL);
    const c = accessor(primitive.attributes.COLOR_0), indices = accessor(primitive.indices);
    const channels = gltf.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const parent = Array.from({ length: p.length / 3 }, (_, i) => i), coincident = new Map();
    const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
    const union = (a, b) => { parent[find(a)] = find(b); };
    for (let i = 0; i < parent.length; i++) {
      const key = [...p.slice(i * 3, i * 3 + 3).map(v => v.toFixed(5)), ...c.slice(i * channels, i * channels + 3).map(v => v.toFixed(4))].join(',');
      if (coincident.has(key)) union(i, coincident.get(key));
      else coincident.set(key, i);
    }
    for (let t = 0; t < indices.length; t += 3) { union(indices[t], indices[t + 1]); union(indices[t], indices[t + 2]); }
    const groups = new Map();
    for (let t = 0; t < indices.length; t += 3) {
      const root = find(indices[t]);
      if (!groups.has(root)) groups.set(root, []);
      groups.get(root).push(...indices.slice(t, t + 3));
    }
    for (const ids of groups.values()) {
      const remap = new Map(), positions = [], normals = [], triangles = [];
      for (const id of ids) {
        if (!remap.has(id)) {
          remap.set(id, positions.length / 3);
          positions.push(...p.slice(id * 3, id * 3 + 3));
          normals.push(...n.slice(id * 3, id * 3 + 3));
        }
        triangles.push(remap.get(id));
      }
      const rgba = [...c.slice(ids[0] * channels, ids[0] * channels + 3), 1];
      const base = gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
      const color = rgba.map((v, k) => v * base[k]);
      components.push({ positions, normals, indices: triangles, color, material: primitive.material, ...bounds(positions) });
    }
    allPositions.push(...p);
  }
  components.forEach((part, index) => { part.index = index; });
  return { components, references: Object.fromEntries(gltf.nodes.filter(n => n.translation).map(n => [n.name, n.translation])), ...bounds(allPositions) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of process.argv.slice(2)) {
    const source = original(short);
    console.log(short, JSON.stringify({ min: source.min, max: source.max }));
    for (const c of source.components) console.log(JSON.stringify({ i: c.index, rgb: c.color.slice(0, 3).map(v => Math.round(v * 255)), points: c.positions.length / 3, triangles: c.indices.length / 3, center: c.center.map(v => +v.toFixed(5)), size: c.size.map(v => +v.toFixed(5)) }));
  }
}
