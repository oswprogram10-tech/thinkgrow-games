import fs from 'node:fs';
import path from 'node:path';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp025';
const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const OUTPUT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(l => {
  const [id, short, file, name, w, d, h] = l.split('\t');
  return { id, short, file, name, w: +w, d: +d, h: +h };
});
function load(file) {
  const buffer = fs.readFileSync(file), length = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + length));
  const bin = buffer.subarray(28 + length);
  function values(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0);
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => bin[read](start + i * (view.byteStride || width * bytes) + k * bytes)));
  }
  return { gltf, values, bytes: buffer.length };
}
const fmt = v => v.map(x => +x.toFixed(5));
for (const row of rows) {
  const original = process.argv.includes('--original');
  const file = original ? path.join(REFINE, 'orig-bld', row.short + '.glb') : path.join(OUTPUT, path.basename(row.file));
  const { gltf, values, bytes } = load(file);
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
  const all = primitives.flatMap(p => values(p.attributes.POSITION));
  const min = [0, 1, 2].map(k => Math.min(...all.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...all.map(p => p[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  console.log(JSON.stringify({ short: row.short, name: row.name, KB: +(bytes / 1024).toFixed(2), bytes, points, textures: gltf.textures?.length || 0, size: fmt(size), min: fmt(min), max: fmt(max), catalog: [row.w, row.d, row.h] }));
  if (!original) {
    if (points > 10000 || bytes > 450 * 1024 || (gltf.textures?.length || 0) > 6 || Math.abs(min[1]) > 1e-5 || Math.abs(min[0] + max[0]) > 1e-5 || Math.abs(min[2] + max[2]) > 1e-5 || size.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error('Budget, centering, or exact dimension check failed: ' + row.short);
  } else {
    for (const p of primitives) {
      const P = values(p.attributes.POSITION), C = values(p.attributes.COLOR_0);
      const indices = p.indices === undefined ? P.map((_, i) => i) : values(p.indices).flat();
      const parents = P.map((_, i) => i), key = new Map();
      function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
      function join(a, b) { parents[root(b)] = root(a); }
      P.forEach((v, i) => { const s = v.map(x => x.toFixed(5)).join(','); if (key.has(s)) join(i, key.get(s)); else key.set(s, i); });
      for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
      const groups = new Map();
      P.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
      for (const ids of groups.values()) {
        const lo = [0, 1, 2].map(k => Math.min(...ids.map(i => P[i][k]))), hi = [0, 1, 2].map(k => Math.max(...ids.map(i => P[i][k])));
        console.log('  ' + JSON.stringify({ n: ids.length, min: fmt(lo), max: fmt(hi), color: fmt(C[ids[0]]) }));
      }
    }
  }
}
