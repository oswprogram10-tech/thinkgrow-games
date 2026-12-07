import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const TYPES = { 5121: ['getUint8', 1, 255], 5123: ['getUint16', 2, 65535], 5125: ['getUint32', 4, 4294967295], 5126: ['getFloat32', 4, 1] };

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString().trim());
  const bin = data.subarray(28 + length), view = new DataView(bin.buffer, bin.byteOffset, bin.length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], [method, bytes, max] = TYPES[a.componentType];
    const width = WIDTH[a.type], stride = v.byteStride || bytes * width, start = (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = view[method](start + i * stride + k * bytes, true);
      return a.normalized ? value / max : value;
    }));
  }
  return { json, accessor, bytes: data.length };
}

export function source(short) {
  const { json, accessor } = readGlb(`${ORIGINALS}/${short}.glb`), groups = new Map();
  if (json.nodes.some(n => n.translation?.some(v => v !== 0) || n.rotation || n.scale || n.matrix)) throw Error('Unexpected source transform');
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const P = accessor(p.attributes.POSITION), N = accessor(p.attributes.NORMAL), C = accessor(p.attributes.COLOR_0);
    const I = p.indices === undefined ? P.map((_, i) => i) : accessor(p.indices).flat();
    const factor = json.materials[p.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    for (let i = 0; i < I.length; i += 3) {
      const ids = I.slice(i, i + 3), colors = ids.map(id => C[id].map((v, k) => v * factor[k]));
      const key = colors[0].map(v => v.toFixed(5)).join(',');
      if (colors.some(c => c.some((v, k) => Math.abs(v - colors[0][k]) > .0001))) throw Error('Nonuniform source triangle');
      if (!groups.has(key)) groups.set(key, { color: colors[0], positions: [], normals: [], indices: [], weld: new Map() });
      const g = groups.get(key);
      for (const id of ids) {
        const p = P[id], n = N[id], hash = [...p, ...n].map(v => v.toFixed(5)).join(',');
        let index = g.weld.get(hash);
        if (index === undefined) { index = g.positions.length / 3; g.weld.set(hash, index); g.positions.push(...p); g.normals.push(...n); }
        g.indices.push(index);
      }
    }
  }
  return [...groups.values()].map(({ weld, ...g }) => g);
}

// Position-only welding is limited to curved skins and tiny curved ornaments.
// Large boxes retain their original face normals and architectural hard edges.
export function smoothWeld(group) {
  const positions = [], indices = [], weld = new Map(), remap = [];
  for (let i = 0; i < group.positions.length; i += 3) {
    const p = group.positions.slice(i, i + 3), key = p.map(v => v.toFixed(5)).join(',');
    let index = weld.get(key);
    if (index === undefined) { index = positions.length / 3; weld.set(key, index); positions.push(...p); }
    remap.push(index);
  }
  for (const i of group.indices) indices.push(remap[i]);
  return { ...group, positions, indices, normals: null };
}

export function components(group) {
  const count = group.positions.length / 3, parent = Array.from({ length: count }, (_, i) => i), weld = new Map();
  function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
  function union(a, b) { a = root(a); b = root(b); if (a !== b) parent[b] = a; }
  for (let i = 0; i < count; i++) {
    const key = group.positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(5)).join(',');
    if (weld.has(key)) union(i, weld.get(key)); else weld.set(key, i);
  }
  for (let i = 0; i < group.indices.length; i += 3) {
    union(group.indices[i], group.indices[i + 1]); union(group.indices[i], group.indices[i + 2]);
  }
  const chunks = new Map();
  for (let i = 0; i < group.indices.length; i += 3) {
    const key = root(group.indices[i]);
    if (!chunks.has(key)) chunks.set(key, { color: group.color, positions: [], normals: group.normals ? [] : null, indices: [], remap: new Map() });
    const c = chunks.get(key);
    for (const id of group.indices.slice(i, i + 3)) {
      let index = c.remap.get(id);
      if (index === undefined) {
        index = c.positions.length / 3; c.remap.set(id, index);
        c.positions.push(...group.positions.slice(id * 3, id * 3 + 3));
        if (c.normals) c.normals.push(...group.normals.slice(id * 3, id * 3 + 3));
      }
      c.indices.push(index);
    }
  }
  return [...chunks.values()].map(({ remap, ...chunk }) => chunk);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const n of ['08', '09', '10', '11']) {
    const short = `landmark-cul-${n}-v1`, groups = source(short);
    console.log(short, 'welded vertices', groups.reduce((s, g) => s + g.positions.length / 3, 0));
    console.log(JSON.stringify(groups.map(g => {
      const min = [0, 1, 2].map(k => Math.min(...g.positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...g.positions.filter((_, i) => i % 3 === k)));
      return { color: g.color.map(v => +v.toFixed(4)), count: g.positions.length / 3,
        bounds: [min, max].map(p => p.map(v => +v.toFixed(3))) };
    }), null, 2));
  }
}
