import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp055';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = new URL('../../../', import.meta.url).pathname;
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  const binary = data.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
    const read = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE', 5121: 'readUInt8' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: size }, (_, k) => binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * bytes) + k * bytes)));
  };
  return { json, accessor, bytes: statSync(file).size };
}

function inspectOriginal(row) {
  const { json: j, accessor } = glb(join(ORIGINAL, row.short + '.glb'));
  console.log('\n' + row.short, JSON.stringify({ nodes: j.nodes, materials: j.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })) }));
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    const positions = accessor(p.attributes.POSITION);
    const indices = p.indices === undefined ? positions.map((_, i) => [i]).flat() : accessor(p.indices).flat();
    const parents = positions.map((_, i) => i);
    function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
    const weld = new Map();
    positions.forEach((v, i) => { const key = v.map(x => x.toFixed(5)).join(','); if (weld.has(key)) parents[root(i)] = root(weld.get(key)); else weld.set(key, i); });
    for (let i = 0; i < indices.length; i += 3) { const r = root(indices[i]); parents[root(indices[i + 1])] = r; parents[root(indices[i + 2])] = r; }
    const groups = new Map();
    positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(v); });
    console.log('material', p.material, j.materials[p.material]?.name, 'points', positions.length, 'components', groups.size);
    for (const group of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...group.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...group.map(v => v[k])));
      console.log(JSON.stringify({ center: min.map((v, k) => +(0.5 * (v + max[k])).toFixed(4)), size: min.map((v, k) => +(max[k] - v).toFixed(4)) }));
    }
  }
}

function audit(row) {
  const { json: j, bytes } = glb(join(REFINED, basename(row.path)));
  const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const points = positions.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = min.map((v, k) => max[k] - v), target = [row.w, row.h, row.d];
  const exact = size.every((v, k) => Math.abs(v - target[k]) < 1e-6) && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6;
  const pass = points <= 6000 && bytes <= 300000 && (j.textures?.length || 0) <= 6 && exact;
  console.log(JSON.stringify({ short: row.short, bytes, KB: +(bytes / 1024).toFixed(2), points, textures: j.textures?.length || 0, min, max, size: `${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}`, catalog: `${row.w} x ${row.d} x ${row.h}`, exact, pass }));
  return pass;
}

if (process.argv.includes('--original')) {
  for (const row of rows.filter(r => !process.argv[3] || r.short.includes(process.argv[3]))) inspectOriginal(row);
} else {
  const results = rows.map(audit);
  if (results.some(pass => !pass)) process.exitCode = 1;
}
