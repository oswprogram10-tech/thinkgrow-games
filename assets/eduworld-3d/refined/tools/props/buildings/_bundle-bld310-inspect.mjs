import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld310';
const originals = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
function glb(file) {
  const b = readFileSync(file), n = b.readUInt32LE(12);
  const g = JSON.parse(b.subarray(20, 20 + n).toString());
  g.bin = b.subarray(28 + n);
  return g;
}
function values(g, ai) {
  const a = g.accessors[ai], v = g.bufferViews[a.bufferView], width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], data = [];
  const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  for (let i = 0; i < a.count; i++) {
    const row = [];
    for (let k = 0; k < width; k++) row.push(g.bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes) / (a.normalized ? a.componentType === 5121 ? 255 : 65535 : 1));
    data.push(row);
  }
  return data;
}
function components(g, p) {
  const ps = values(g, p.attributes.POSITION), cs = values(g, p.attributes.COLOR_0), ids = values(g, p.indices).flat();
  const parent = ps.map((_, i) => i), root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
  const join = (a, b) => parent[root(a)] = root(b), welded = new Map();
  for (let i = 0; i < ps.length; i++) {
    const key = [...ps[i], ...cs[i]].map(x => x.toFixed(5)).join(',');
    if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
  }
  for (let i = 0; i < ids.length; i += 3) { join(ids[i], ids[i + 1]); join(ids[i], ids[i + 2]); }
  const groups = new Map();
  for (let i = 0; i < ps.length; i++) { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); }
  return [...groups.values()].map(group => ({ n: group.length, color: cs[group[0]].map(x => +x.toFixed(4)),
    min: [0, 1, 2].map(k => +Math.min(...group.map(i => ps[i][k])).toFixed(4)),
    max: [0, 1, 2].map(k => +Math.max(...group.map(i => ps[i][k])).toFixed(4)) }));
}
function local(p, n) {
  if (n.matrix) return [0, 1, 2].map(i => n.matrix[i] * p[0] + n.matrix[4 + i] * p[1] + n.matrix[8 + i] * p[2] + n.matrix[12 + i]);
  const s = n.scale || [1, 1, 1], q = n.rotation || [0, 0, 0, 1], t = n.translation || [0, 0, 0];
  const v = p.map((x, i) => x * s[i]), [x, y, z, w] = q;
  const uv = [y * v[2] - z * v[1], z * v[0] - x * v[2], x * v[1] - y * v[0]];
  const uuv = [y * uv[2] - z * uv[1], z * uv[0] - x * uv[2], x * uv[1] - y * uv[0]];
  return v.map((c, i) => c + 2 * (w * uv[i] + uuv[i]) + t[i]);
}
for (const row of rows) {
  const only = process.argv.find(a => a.startsWith('--short='))?.split('=')[1];
  if (only && row.short !== only) continue;
  const final = process.argv.includes('--final'), file = final ? `${refined}/${basename(row.path)}` : `${originals}/${row.short}.glb`;
  const g = glb(file), total = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  console.log(`\n${row.short} ${final ? 'REFINED' : 'ORIGINAL'}`);
  if (!final) console.log('materials', JSON.stringify(g.materials.map((m, i) => ({ i, name: m.name, pbr: m.pbrMetallicRoughness, alpha: m.alphaMode }))));
  function visit(ni, parents = []) {
    const n = g.nodes[ni], chain = [n, ...parents];
    if (n.mesh !== undefined) {
      for (const p of g.meshes[n.mesh].primitives) {
        const a = g.accessors[p.attributes.POSITION], points = [];
        for (const x of [a.min[0], a.max[0]]) for (const y of [a.min[1], a.max[1]]) for (const z of [a.min[2], a.max[2]]) points.push(chain.reduce((v, node) => local(v, node), [x, y, z]));
        const min = [0, 1, 2].map(k => Math.min(...points.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(v => v[k])));
        for (let k = 0; k < 3; k++) { total.min[k] = Math.min(total.min[k], min[k]); total.max[k] = Math.max(total.max[k], max[k]); }
        if (!final) console.log(JSON.stringify({ name: n.name, mat: p.material, min: min.map(x => +x.toFixed(4)), max: max.map(x => +x.toFixed(4)), size: max.map((x, i) => +(x - min[i]).toFixed(4)) }));
        if (process.argv.includes('--parts')) for (const part of components(g, p)) console.log(JSON.stringify(part));
        if (process.argv.includes('--roof') && p.material === 1) {
          const pp = values(g, p.attributes.POSITION), cc = values(g, p.attributes.COLOR_0), ii = values(g, p.indices).flat();
          for (let k = 0; k < ii.length; k += 3) {
            const tri = ii.slice(k, k + 3).map(i => pp[i]);
            if (tri.every(v => v[1] >= 2.77) && cc[ii[k]][0] < .14) console.log('roof triangle', JSON.stringify(tri));
          }
        }
      }
    }
    for (const child of n.children || []) visit(child, chain);
  }
  for (const ni of g.scenes[g.scene || 0].nodes) visit(ni);
  const points = g.meshes.reduce((n, m) => n + m.primitives.reduce((a, p) => a + g.accessors[p.attributes.POSITION].count, 0), 0);
  const kb = statSync(file).size / 1024, size = { w: total.max[0] - total.min[0], d: total.max[2] - total.min[2], h: total.max[1] - total.min[1] };
  console.log(JSON.stringify({ kb: +kb.toFixed(2), points, textures: (g.textures || []).length, min: total.min, max: total.max, size, catalog: { w: row.w, d: row.d, h: row.h }, entrance: row.entrance }));
  if (final && (kb > 450 || points > 10000 || (g.textures || []).length > 6 || Math.abs(total.min[1]) > 1e-5 || Math.abs(total.min[0] + total.max[0]) > 1e-5 || Math.abs(total.min[2] + total.max[2]) > 1e-5 || ['w', 'd', 'h'].some(k => Math.abs(size[k] - row[k]) > 1e-5))) throw Error('Bundle budget or exact bounds failed');
}
