// Source inspection shared by this bundle: preserve each character's own pose and colours.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const SHORTS = [
  'c132-traveller-001-v1', 'c132-traveller-002-v1',
  'c132-train-driver-001-v1', 'c132-train-driver-002-v1',
  'c132-aircraft-pilot-001-v1', 'c132-aircraft-pilot-002-v1',
];

export function readGlb(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Expected GLB: ' + file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const readers = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
    const [method, bytes] = readers[a.componentType], out = [];
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || components * bytes;
    for (let i = 0; i < a.count; i++) for (let j = 0; j < components; j++) {
      let n = bin[method](offset + i * stride + j * bytes);
      if (a.normalized) n /= { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] || 1;
      out.push(n);
    }
    return out;
  }
  return { json, bin, data, accessor };
}

export function readSource(short) { return readGlb(`${ORIGINALS}/${short}.glb`); }

export function sourceParts(short) {
  const source = readSource(short), out = [];
  for (const primitive of source.json.meshes[0].primitives) {
    const positions = source.accessor(primitive.attributes.POSITION);
    const normals = source.accessor(primitive.attributes.NORMAL);
    const colors = source.accessor(primitive.attributes.COLOR_0);
    const colorSize = source.json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const indices = primitive.indices !== undefined ? source.accessor(primitive.indices) : Array.from({ length: positions.length / 3 }, (_, i) => i);
    const byPosition = new Map(), parents = indices.map((_, i) => i);
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    for (let i = 0; i < positions.length / 3; i++) {
      const key = positions.slice(i * 3, i * 3 + 3).map(v => v.toFixed(6)).join(',');
      if (byPosition.has(key)) join(i, byPosition.get(key)); else byPosition.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < positions.length / 3; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    for (const group of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...group.map(i => positions[i * 3 + k])));
      const max = [0, 1, 2].map(k => Math.max(...group.map(i => positions[i * 3 + k])));
      const histogram = new Map();
      for (const i of group) { const rgb = colors.slice(i * colorSize, i * colorSize + 3).map(v => Math.round(v * 255)); const key = rgb.join(','); histogram.set(key, (histogram.get(key) || 0) + 1); }
      const palette = [...histogram].sort((a, b) => b[1] - a[1]);
      const vertices = new Map(), P = [], N = [], C = [], I = [];
      const groupSet = new Set(group);
      for (const index of indices) if (groupSet.has(index)) {
        const p = positions.slice(index * 3, index * 3 + 3), n = normals.slice(index * 3, index * 3 + 3), c = colors.slice(index * colorSize, index * colorSize + 3);
        const key = [...p, ...n, ...c].map(v => v.toFixed(6)).join(',');
        if (!vertices.has(key)) { vertices.set(key, P.length / 3); P.push(...p); N.push(...n); C.push(...c); }
        I.push(vertices.get(key));
      }
      out.push({ material: primitive.material, min, max, centre: min.map((v, i) => (v + max[i]) / 2), size: min.map((v, i) => max[i] - v), palette, positions: P, normals: N, colors: C, indices: I });
    }
  }
  return { ...source, parts: out };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of process.argv.slice(2).length ? process.argv.slice(2) : SHORTS) {
    const source = sourceParts(short), { json } = source;
    console.log('\n' + short + ': ' + (source.data.length / 1024).toFixed(1) + ' KB');
    console.log('materials', JSON.stringify(json.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness }))));
    console.log('nodes', JSON.stringify(json.nodes.filter(n => n.extras)));
    console.log('meshes', JSON.stringify(json.meshes.map((m, i) => ({ i, name: m.name, primitives: m.primitives.map(p => ({ material: p.material, count: json.accessors[p.attributes.POSITION].count, min: json.accessors[p.attributes.POSITION].min, max: json.accessors[p.attributes.POSITION].max })) }))));
    for (const [i, p] of source.parts.entries()) console.log(JSON.stringify({ i, mat: p.material, count: p.positions.length / 3, centre: p.centre.map(v => +v.toFixed(4)), size: p.size.map(v => +v.toFixed(4)), palette: p.palette.slice(0, 3) }));
  }
}
