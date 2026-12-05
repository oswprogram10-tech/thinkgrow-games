import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${scratch}/oc/runs/bld335/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const round = n => +n.toFixed(5);

function load(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = 28 + jsonLength;
  function accessor(index) {
    const a = doc.accessors[index], v = doc.bufferViews[a.bufferView];
    const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const get = a.componentType === 5126 ? 'readFloatLE' : a.componentType === 5125 ? 'readUInt32LE' : a.componentType === 5123 ? 'readUInt16LE' : 'readUInt8';
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) =>
      bytes[get](binary + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * count) + k * size)));
  }
  return { bytes, doc, accessor };
}

function components(positions, indices) {
  const parents = positions.map((_, i) => i), keys = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  const join = (a, b) => { parents[root(b)] = root(a); };
  positions.forEach((p, i) => {
    const key = p.map(round).join(',');
    if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
  });
  for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
  const groups = new Map();
  positions.forEach((p, i) => {
    const key = root(i), g = groups.get(key) || [];
    g.push(p); groups.set(key, g);
  });
  return [...groups.values()].map(g => {
    const min = [0, 1, 2].map(k => Math.min(...g.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...g.map(p => p[k])));
    return { n: g.length, min: min.map(round), max: max.map(round), size: max.map((v, k) => round(v - min[k])) };
  });
}

const original = process.argv.includes('--original');
for (const row of rows.filter(r => !process.argv.includes('--short') || r.short === process.argv[process.argv.indexOf('--short') + 1])) {
  const file = original ? `${scratch}/refine/orig-bld/${row.short}.glb` : `${refined}/${basename(row.path)}`;
  const { bytes, doc, accessor } = load(file), primitives = doc.meshes.flatMap(m => m.primitives);
  const accessors = primitives.map(p => doc.accessors[p.attributes.POSITION]);
  const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
  const points = accessors.reduce((s, a) => s + a.count, 0);
  console.log(JSON.stringify({ short: row.short, KB: round(bytes.length / 1024), points, textures: doc.textures?.length || 0,
    min: min.map(round), max: max.map(round), size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(round),
    catalog: [row.w, row.d, row.h], entrance: row.entrance }));
  if (process.argv.includes('--materials')) console.log(JSON.stringify(doc.materials.map((m, i) => ({ i, ...m }))));
  if (process.argv.includes('--nodes')) console.log(JSON.stringify(doc.nodes));
  if (process.argv.includes('--colors')) for (const primitive of primitives) {
    const colors = accessor(primitive.attributes.COLOR_0), positions = accessor(primitive.attributes.POSITION), groups = new Map();
    colors.forEach((color, i) => {
      const key = color.map(round).join(','), g = groups.get(key) || { count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      g.count++;
      for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], positions[i][k]); g.max[k] = Math.max(g.max[k], positions[i][k]); }
      groups.set(key, g);
    });
    console.log(`${doc.materials[primitive.material].name} colors: ${JSON.stringify([...groups.entries()].map(([color, g]) => ({ color, count: g.count, min: g.min.map(round), max: g.max.map(round) })))}`);
  }
  if (process.argv.includes('--groups')) for (const primitive of primitives) {
    const p = accessor(primitive.attributes.POSITION), name = doc.materials[primitive.material]?.name || primitive.material;
    const indices = primitive.indices === undefined ? p.map((_, i) => i) : accessor(primitive.indices).flat();
    console.log(`${name}: ${JSON.stringify(components(p, indices))}`);
  }
  if (process.argv.includes('--profile')) for (const primitive of primitives) {
    const name = doc.materials[primitive.material]?.name || '';
    if (!/roof|지붕|slate/i.test(name)) continue;
    const p = accessor(primitive.attributes.POSITION).filter(a => a[1] > 3.5), zs = p.map(a => a[2]), front = Math.max(...zs);
    console.log(`${name} front profile: ${JSON.stringify([...new Set(p.filter(a => Math.abs(a[2] - front) < .002).map(a => a.map(round).join(',')))])}`);
  }
  if (!original) {
    if (points > 10000 || bytes.length > 450 * 1024 || (doc.textures?.length || 0) > 6) throw Error(`${row.short}: exceeds budget`);
    const target = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(max[k] - min[k] - target[k]) > 2e-5) throw Error(`${row.short}: wrong size on axis ${k}`);
    }
    if (Math.abs(min[1]) > 1e-5 || Math.abs(min[0] + max[0]) > 1e-5 || Math.abs(min[2] + max[2]) > 1e-5) throw Error(`${row.short}: not centred or grounded`);
  }
}
