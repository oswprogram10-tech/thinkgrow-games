import { readFileSync } from 'node:fs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh() { return { positions: [], normals: [], uvs: [], indices: [], vertices: new Map() }; }

function vertex(to, from, i) {
  const p = from.positions.slice(i * 3, i * 3 + 3), n = from.normals.slice(i * 3, i * 3 + 3);
  const key = [...p, ...n].map(v => v.toFixed(5)).join(',');
  if (!to.vertices.has(key)) {
    to.vertices.set(key, to.positions.length / 3);
    to.positions.push(...p); to.normals.push(...n); to.uvs.push(0, 0);
  }
  to.indices.push(to.vertices.get(key));
}

function finish({ vertices, ...part }) { return { ...part, box: bounds(part.positions) }; }

// Read-only source geometry keeps every roof slope, gable, porch post,
// window rail, full wall, and the coastal cross-wing at its measured size.
export function original(short) {
  const bytes = readFileSync(`${ROOT}/${short}.glb`), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [size, fn, scale] = types[a.componentType];
    const width = widths[a.type], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || size * width;
    return Array.from({ length: a.count * width }, (_, i) => binary[fn](start + Math.floor(i / width) * stride + i % width * size) / (a.normalized ? scale : 1));
  }
  const groups = new Map();
  for (const primitive of json.meshes.flatMap(m => m.primitives)) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0), colorWidth = widths[json.accessors[primitive.attributes.COLOR_0].type];
    const indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    for (let t = 0; t < indices.length; t += 3) {
      const color = [0, 1, 2].map(k => +(colors[indices[t] * colorWidth + k] * factor[k]).toFixed(5));
      const key = `${primitive.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { ...mesh(), color, sourceMaterial: primitive.material });
      for (let k = 0; k < 3; k++) vertex(groups.get(key), { positions, normals }, indices[t + k]);
    }
  }
  return [...groups.values()].map(finish);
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
    if (!groups.has(r)) groups.set(r, mesh());
    for (let j = 0; j < 3; j++) vertex(groups.get(r), part, part.indices[t * 3 + j]);
  }
  return [...groups.values()].map(finish);
}

// Small, separate shade bounds prevent a roof's bounding box shading the
// entire house as though it were a solid cuboid.
export function planes(part) {
  const groups = new Map();
  for (let t = 0; t < part.indices.length; t += 3) {
    const v = part.indices[t], n = part.normals.slice(v * 3, v * 3 + 3), p = part.positions.slice(v * 3, v * 3 + 3);
    const key = [...n, n.reduce((s, x, k) => s + x * p[k], 0)].map(x => x.toFixed(5)).join(',');
    if (!groups.has(key)) groups.set(key, mesh());
    for (let j = 0; j < 3; j++) vertex(groups.get(key), part, part.indices[t + j]);
  }
  return [...groups.values()].map(finish);
}
