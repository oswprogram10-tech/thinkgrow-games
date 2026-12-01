// Read-only bundle audit: source colours and geometry, plus strict final GLB budgets.
import { readFileSync, existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp127';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const OUTPUT = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function parse(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  const dims = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const formats = { 5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1] };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView], [method, size, divisor] = formats[a.componentType];
    const count = dims[a.type], stride = v.byteStride || size * count, offset = (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => {
      const n = bin[method](offset + i * stride + k * size);
      return a.normalized ? n / divisor : n;
    }));
  }
  return { bytes, json, accessor };
}

function source(row) {
  const { bytes, json, accessor } = parse(join(ORIGINALS, `${row.short}.glb`));
  const primitives = json.meshes.flatMap(mesh => mesh.primitives).map(p => {
    const positions = accessor(p.attributes.POSITION), colors = p.attributes.COLOR_0 === undefined ? null : accessor(p.attributes.COLOR_0);
    const indices = accessor(p.indices).flat(), parents = positions.map((_, i) => i), weld = new Map();
    const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
    const union = (a, b) => { parents[root(a)] = root(b); };
    for (let i = 0; i < positions.length; i++) {
      const key = `${positions[i].map(n => n.toFixed(6)).join(',')}:${colors?.[i]?.join(',')}`;
      if (weld.has(key)) union(i, weld.get(key)); else weld.set(key, i);
    }
    for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
    const connected = new Map();
    for (let i = 0; i < positions.length; i++) {
      const key = root(i);
      if (!connected.has(key)) connected.set(key, { color: colors?.[i]?.slice(0, 3), count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
      const g = connected.get(key); g.count++;
      for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], positions[i][k]); g.max[k] = Math.max(g.max[k], positions[i][k]); }
    }
    const groups = new Map();
    for (let i = 0; colors && i < colors.length; i++) {
      const key = colors[i].slice(0, 3).map(n => +n.toFixed(4)).join(',');
      if (!groups.has(key)) groups.set(key, { color: colors[i].slice(0, 3), count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
      const g = groups.get(key); g.count++;
      for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], positions[i][k]); g.max[k] = Math.max(g.max[k], positions[i][k]); }
    }
    return { material: p.material, count: positions.length, bounds: json.accessors[p.attributes.POSITION], colors: [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 12), components: [...connected.values()] };
  });
  console.log(JSON.stringify({ source: row.short, bytes: bytes.length, materials: json.materials, nodes: json.nodes, primitives }));
}

function final(row, strict) {
  const path = join(OUTPUT, basename(row.path));
  if (!existsSync(path)) { console.log(JSON.stringify({ short: row.short, missing: true })); return false; }
  const { bytes, json, accessor } = parse(path);
  const primitives = json.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  const positions = primitives.flatMap(p => accessor(p.attributes.POSITION));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
  const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  const exact = actual.every((n, k) => Math.abs(n - expected[k]) < 0.000001) && Math.abs(min[1]) < 0.000001 && Math.abs(min[0] + max[0]) < 0.000001 && Math.abs(min[2] + max[2]) < 0.000001;
  const textureCount = json.textures?.length || 0;
  const pass = points <= 6000 && bytes.length <= 300000 && textureCount <= 6 && exact;
  console.log(JSON.stringify({ short: row.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures: textureCount, size: actual.map(n => +n.toFixed(7)), catalog: expected, min, max, exact, pass, sizeLine: `${actual.map(n => n.toFixed(3)).join(' x ')} (catalog ${expected.join(' x ')}), floor at ${min[1].toFixed(3)}` }));
  if (strict && !pass) process.exitCode = 1;
  return pass;
}

if (process.argv.includes('--sources')) rows.forEach(source);
else rows.forEach(row => final(row, process.argv.includes('--strict')));
