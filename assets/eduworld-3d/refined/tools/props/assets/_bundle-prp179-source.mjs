// Bundle-local original-GLB reader. Each vehicle reads its own material colours.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp179';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export function readGlb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error('Not GLB: ' + path);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  return { json, bin: data.subarray(28 + jsonLength), bytes: data.length };
}
export function accessorData(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const width = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const method = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || components * width;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => glb.bin[method](offset + i * stride + k * width)));
}
export function loadSource(short) {
  return readGlb(`${ORIGINALS}/${short}.glb`);
}
const round = a => a.map(v => +v.toFixed(5));
export function sourceParts(glb) {
  const parts = [];
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessorData(glb, primitive.attributes.POSITION);
    const colors = primitive.attributes.COLOR_0 === undefined ? null : accessorData(glb, primitive.attributes.COLOR_0);
    const order = primitive.indices === undefined ? positions.map((_, i) => i) : accessorData(glb, primitive.indices).flat();
    const parent = positions.map((_, i) => i), keys = new Map();
    function root(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    function join(a, b) { parent[root(a)] = root(b); }
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(6)).join(',');
      if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
    }
    for (let i = 0; i < order.length; i += 3) { join(order[i], order[i + 1]); join(order[i], order[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < positions.length; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
    for (const ids of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      const palette = colors ? [...new Set(ids.map(i => JSON.stringify(round(colors[i]))))].map(s => JSON.parse(s)) : [];
      parts.push({ material: primitive.material, count: ids.length, min, max, palette, ids, primitive });
    }
  }
  return parts;
}
export function sourceSummary(short) {
  const glb = loadSource(short), j = glb.json;
  return {
    short, bytes: glb.bytes,
    materials: j.materials?.map((m, i) => ({ i, name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
    nodes: j.nodes, textures: j.textures, images: j.images,
    meshes: j.meshes?.map((m, i) => ({ i, name: m.name, primitives: m.primitives.map(p => {
      const a = j.accessors[p.attributes.POSITION];
      return { material: p.material, points: a.count, min: round(a.min || []), max: round(a.max || []) };
    }) })),
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === '--forms') {
    for (const line of readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n')) {
      const short = line.split('\t')[1], glb = loadSource(short), parts = sourceParts(glb);
      console.log(JSON.stringify({ short, palette: [...new Set(parts.flatMap(p => p.palette.map(c => JSON.stringify(c))))].map(s => JSON.parse(s)), forms: parts.filter((p, i) => [5, 6, 7, 12, 13, 14].includes(i) || (p.count === 6 && p.min[2] < -0.5 && p.min[0] < 0 && p.max[0] > 0)).map(p => ({ i: parts.indexOf(p), min: round(p.min), max: round(p.max), corners: [...new Set(p.ids.map(i => JSON.stringify(round(accessorData(glb, p.primitive.attributes.POSITION)[i]))))].map(s => JSON.parse(s)) })) }));
    }
  } else if (process.argv[2] === '--parts') {
    const short = process.argv[3], glb = loadSource(short);
    console.log(JSON.stringify({ short, accessors: glb.json.meshes[0].primitives.map(p => p.attributes), parts: sourceParts(glb).map(({ ids, primitive, min, max, ...p }, i) => ({ i, ...p, min: round(min), max: round(max) })) }));
  } else {
  for (const line of readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n')) {
    const short = line.split('\t')[1];
    console.log(JSON.stringify(sourceSummary(short)));
  }
  }
}
