import { readFileSync } from 'node:fs';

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

// Measure the original's separate solids. Repeated window frames are rebuilt
// economically, while roof, stair core and entrance landmarks retain this plan.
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
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), cw = widths[json.accessors[primitive.attributes.COLOR_0].type];
    const I = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(primitive.indices);
    for (let t = 0; t < I.length; t += 3) {
      const color = C.slice(I[t] * cw, I[t] * cw + cw).map(v => +v.toFixed(5));
      const key = `${primitive.material}:${color.join(',')}`;
      if (!groups.has(key)) groups.set(key, { color, sourceMaterial: primitive.material,
        positions: [], normals: [], uvs: [], indices: [], seen: new Map() });
      const g = groups.get(key);
      for (let j = 0; j < 3; j++) {
        const i = I[t + j], pos = P.slice(i * 3, i * 3 + 3), normal = N.slice(i * 3, i * 3 + 3);
        const vkey = [...pos, ...normal].map(v => v.toFixed(6)).join(',');
        if (!g.seen.has(vkey)) {
          g.seen.set(vkey, g.positions.length / 3);
          g.positions.push(...pos); g.normals.push(...normal); g.uvs.push(0, 0);
        }
        g.indices.push(g.seen.get(vkey));
      }
    }
  }
  return [...groups.values()].map(({ seen, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

export function components(part) {
  const parents = Array.from({ length: part.indices.length / 3 }, (_, i) => i), seen = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  for (let t = 0; t < parents.length; t++) for (let j = 0; j < 3; j++) {
    const v = part.indices[t * 3 + j];
    const key = part.positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(5)).join(',');
    if (seen.has(key)) parents[root(t)] = root(seen.get(key)); else seen.set(key, t);
  }
  const groups = new Map();
  for (let t = 0; t < parents.length; t++) {
    const r = root(t);
    if (!groups.has(r)) groups.set(r, { color: part.color, sourceMaterial: part.sourceMaterial,
      positions: [], normals: [], uvs: [], indices: [], seen: new Map() });
    const g = groups.get(r);
    for (let j = 0; j < 3; j++) {
      const v = part.indices[t * 3 + j];
      if (!g.seen.has(v)) {
        g.seen.set(v, g.positions.length / 3);
        g.positions.push(...part.positions.slice(v * 3, v * 3 + 3));
        g.normals.push(...part.normals.slice(v * 3, v * 3 + 3)); g.uvs.push(0, 0);
      }
      g.indices.push(g.seen.get(v));
    }
  }
  return [...groups.values()].map(({ seen, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

if (process.argv[1]?.endsWith('_bundle-bld446-source.mjs')) {
  for (let kind = 1; kind <= 3; kind++) {
    const short = `bld-res-urban-corridor-00${kind}-v1`;
    console.log(`\n${short}`);
    for (const group of original(short)) {
      const solids = components(group);
      console.log('material', group.sourceMaterial, group.color, 'solids', solids.length,
        'points', group.positions.length / 3);
      if (group.sourceMaterial !== 2) console.log(JSON.stringify(solids.filter(p => {
        const d = p.box.max.map((v, k) => v - p.box.min[k]);
        return d[1] > 1.4 || d[0] > 1.5 || d[2] > 1.5 || p.box.max[1] < .3 || p.box.min[1] > 8.4;
      }).map(p => ({ n: p.positions.length / 3,
        min: p.box.min.map(v => +v.toFixed(4)), max: p.box.max.map(v => +v.toFixed(4)) })), null, 2));
      else console.log('sample windows', JSON.stringify(solids.slice(0, 8).map(p => p.box), null, 2));
    }
  }
}
