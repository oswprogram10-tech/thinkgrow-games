import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

function mesh() { return { positions: [], normals: [], uvs: [], indices: [], seen: new Map() }; }
function vertex(to, from, i) {
  const p = from.positions.slice(i * 3, i * 3 + 3), n = from.normals.slice(i * 3, i * 3 + 3);
  const key = [...p, ...n].map(v => v.toFixed(6)).join(',');
  if (!to.seen.has(key)) {
    to.seen.set(key, to.positions.length / 3);
    to.positions.push(...p); to.normals.push(...n); to.uvs.push(0, 0);
  }
  to.indices.push(to.seen.get(key));
}
function finish({ seen, ...p }) { return { ...p, box: bounds(p.positions) }; }

// Retain the source's actual solids, including all open court space, the
// entrance tunnel, three flat roof wings, thin parapets, arches and galleries.
export function original(row) {
  const bytes = readFileSync(`${ORIGINALS}/${row.short}.glb`), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), binary = bytes.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
    5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [size, method, scale] = types[a.componentType], width = widths[a.type];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || size * width;
    return Array.from({ length: a.count * width }, (_, i) =>
      binary[method](start + Math.floor(i / width) * stride + i % width * size) / (a.normalized ? scale : 1));
  }
  const groups = new Map();
  for (const p of json.meshes.flatMap(m => m.primitives)) {
    const positions = accessor(p.attributes.POSITION), normals = accessor(p.attributes.NORMAL);
    const colors = accessor(p.attributes.COLOR_0), cw = widths[json.accessors[p.attributes.COLOR_0].type];
    const indices = p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices);
    for (let t = 0; t < indices.length; t += 3) {
      const color = colors.slice(indices[t] * cw, indices[t] * cw + 3).map(v => +v.toFixed(5));
      const key = `${p.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { ...mesh(), color, sourceMaterial: p.material });
      for (let j = 0; j < 3; j++) vertex(groups.get(key), { positions, normals }, indices[t + j]);
    }
  }
  const result = [...groups.values()].map(finish), b = bounds(result.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (b.max[k] - b.min[k]));
  for (const p of result) {
    p.positions = p.positions.map((v, i) => (v - (i % 3 === 1 ? b.min[1] : (b.max[i % 3] + b.min[i % 3]) / 2)) * scale[i % 3]);
    p.box = bounds(p.positions);
  }
  return result;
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

// The nonconvex house shell must never shade as a solid box across its court.
export function planes(part) {
  const groups = new Map();
  for (let t = 0; t < part.indices.length; t += 3) {
    const v = part.indices[t], n = part.normals.slice(v * 3, v * 3 + 3), p = part.positions.slice(v * 3, v * 3 + 3);
    const key = [...n, n.reduce((sum, a, k) => sum + a * p[k], 0)].map(x => x.toFixed(5)).join(',');
    if (!groups.has(key)) groups.set(key, mesh());
    for (let j = 0; j < 3; j++) vertex(groups.get(key), part, part.indices[t + j]);
  }
  return [...groups.values()].map(finish);
}
