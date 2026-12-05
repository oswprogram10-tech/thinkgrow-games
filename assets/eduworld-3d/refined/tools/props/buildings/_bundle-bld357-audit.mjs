import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld357';
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = new URL('../../../', import.meta.url).pathname;
const source = process.argv.includes('--source');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return I.map((_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * w * z) * s[0], (2 * x * z - 2 * w * y) * s[0], 0,
    (2 * x * y - 2 * w * z) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * w * x) * s[1], 0,
    (2 * x * z + 2 * w * y) * s[2], (2 * y * z - 2 * w * x) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0,
    ...t, 1];
}
const f = a => a.map(v => +v.toFixed(5));
for (const row of rows) {
  const path = source ? join(ORIGINAL, row.short + '.glb') : join(REFINED, basename(row.path));
  const b = readFileSync(path), jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl));
  const binary = b.subarray(28 + jl), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  console.log('\n' + row.short + ' — ' + row.name);
  let points = 0;
  for (const mesh of j.meshes) for (const p of mesh.primitives) points += j.accessors[p.attributes.POSITION].count;
  if (source) for (const [i, m] of j.materials.entries()) console.log('material', i, m.name, JSON.stringify(m.pbrMetallicRoughness), m.alphaMode || 'OPAQUE');
  function visit(index, parent) {
    const n = j.nodes[index], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
      const pl = [Infinity, Infinity, Infinity], ph = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.count; i++) {
        const o = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12);
        const pos = [0, 1, 2].map(k => binary.readFloatLE(o + k * 4));
        for (let k = 0; k < 3; k++) {
          const x = m[k] * pos[0] + m[4 + k] * pos[1] + m[8 + k] * pos[2] + m[12 + k];
          pl[k] = Math.min(pl[k], x); ph[k] = Math.max(ph[k], x);
          lo[k] = Math.min(lo[k], x); hi[k] = Math.max(hi[k], x);
        }
      }
      if (source) console.log(n.name || index, 'mat=' + p.material, 'points=' + a.count, 'min=' + f(pl), 'max=' + f(ph), 'size=' + f(ph.map((v, k) => v - pl[k])));
    }
    for (const c of n.children || []) visit(c, m);
  }
  for (const n of j.scenes[j.scene || 0].nodes) visit(n, I);
  const dims = hi.map((v, k) => v - lo[k]);
  console.log(JSON.stringify({ KB: +(statSync(path).size / 1024).toFixed(2), points, textures: (j.textures || []).length,
    min: f(lo), max: f(hi), size: f([dims[0], dims[2], dims[1]]), centerXZ: f([(hi[0] + lo[0]) / 2, (hi[2] + lo[2]) / 2]), entrance: row.entrance }));
  if (!source && (points > 10000 || b.length > 450 * 1024 || (j.textures || []).length > 6 ||
      Math.abs(lo[1]) > 1e-5 || [row.w, row.h, row.d].some((v, k) => Math.abs(v - dims[k]) > 1e-5))) throw Error('Budget or exact size check failed');
}
