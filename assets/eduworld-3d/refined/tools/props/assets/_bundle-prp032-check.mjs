import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp032';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const fixed = (v) => v.map((n) => +n.toFixed(5));
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const col = Math.floor(i / 4), row = i % 4;
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}
function inspect(file, verbose = false) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const g = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  const bin = bytes.subarray(28 + jsonLength);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const reader = { 5126: ['readFloatLE', 4], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5122: ['readInt16LE', 2], 5121: ['readUInt8', 1], 5120: ['readInt8', 1] };
  let points = 0;
  for (const mesh of g.meshes) for (const p of mesh.primitives) points += g.accessors[p.attributes.POSITION].count;
  function visit(index, parent) {
    const n = g.nodes[index], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const [j, p] of g.meshes[n.mesh].primitives.entries()) {
      const a = g.accessors[p.attributes.POSITION], view = g.bufferViews[a.bufferView], [read, width] = reader[a.componentType];
      const off = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * 3;
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      const colors = new Map(), yz = new Set(), ca = g.accessors[p.attributes.COLOR_0], cv = ca && g.bufferViews[ca.bufferView];
      for (let i = 0; i < a.count; i++) {
        const xyz = [0, 1, 2].map((k) => bin[read](off + i * stride + k * width));
        const v = [0, 1, 2].map((k) => m[k] * xyz[0] + m[k + 4] * xyz[1] + m[k + 8] * xyz[2] + m[k + 12]);
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], v[k]); hi[k] = Math.max(hi[k], v[k]); min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); }
        if (verbose && ca) {
          const [cr, cw] = reader[ca.componentType], count = ca.type === 'VEC4' ? 4 : 3;
          const coff = (cv.byteOffset || 0) + (ca.byteOffset || 0) + i * (cv.byteStride || cw * count);
          const c = [0, 1, 2].map((k) => +bin[cr](coff + k * cw).toFixed(3)).join(',');
          if (!colors.has(c)) colors.set(c, { count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
          const group = colors.get(c); group.count++;
          for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], v[k]); group.max[k] = Math.max(group.max[k], v[k]); }
          if (j === 0 && c === '0.839,0.784,0.665') yz.add(fixed([v[1], v[2]]).join(','));
        }
      }
      if (verbose) console.log(JSON.stringify({ node: n.name || index, primitive: j, min: fixed(lo), max: fixed(hi), rotation: n.rotation, color: g.materials?.[p.material]?.pbrMetallicRoughness?.baseColorFactor }));
      if (verbose && colors.size <= 12) for (const [color, group] of colors) console.log(JSON.stringify({ vertexColor: color, count: group.count, min: fixed(group.min), max: fixed(group.max) }));
      if (verbose && yz.size) console.log('Raised mattress y,z corners: ' + [...yz].join(' / '));
    }
    for (const child of n.children || []) visit(child, m);
  }
  for (const root of g.scenes[g.scene || 0].nodes) visit(root, identity);
  return { KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points, textures: g.textures?.length || 0, min: fixed(min), max: fixed(max), size: fixed([max[0] - min[0], max[2] - min[2], max[1] - min[1]]), textureHashes: (g.images || []).map((image) => { const v = g.bufferViews[image.bufferView]; return createHash('sha256').update(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).digest('hex').slice(0, 12); }) };
}

const mode = process.argv[2] || 'final';
if (mode === 'preflight') {
  const { reset, allParts, sizeCheck } = await import('../../kit.mjs');
  const make = (await import('./_bundle-prp032.mjs')).default;
  for (const row of rows) {
    reset();
    const result = await make(row);
    const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
    console.log(`${row.short}: ${points} points, ${allParts().length} parts, ${result.textures.length} textures; ${sizeCheck(row).line}`);
    if (points > 6000 || result.textures.length > 6) throw Error('Budget exceeded: ' + row.short);
  }
} else {
  for (const row of rows) {
    console.log(row.short);
    const result = inspect(mode === 'originals' ? join(ORIGINALS, row.short + '.glb') : join(REFINED, basename(row.path)), mode === 'originals');
    console.log(JSON.stringify(result));
    if (mode !== 'originals') {
      const target = [row.w, row.d, row.h];
      if (result.points > 6000 || result.bytes > 300000 || result.textures > 6) throw Error('Budget exceeded: ' + row.short);
      if (result.size.some((n, k) => Math.abs(n - target[k]) > 0.00002) || Math.abs(result.min[1]) > 0.00002 || Math.abs(result.min[0] + result.max[0]) > 0.00002 || Math.abs(result.min[2] + result.max[2]) > 0.00002) throw Error('Bounds mismatch: ' + row.short);
    }
  }
}
