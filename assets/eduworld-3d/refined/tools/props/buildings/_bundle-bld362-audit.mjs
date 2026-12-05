import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld362';
const orig = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const mode = process.argv[2] || 'original';
const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
  return Array.from({ length: 16 }, (_, index) => {
    const r = index % 4, c = Math.floor(index / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1];
}
function point(m, p) { return [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); }
const round = a => a.map(x => +x.toFixed(4));
let sharedTextureHashes;
for (const row of rows) {
  if (process.argv[3] && !row.short.includes(process.argv[3])) continue;
  const file = ['original', 'detail'].includes(mode) ? join(orig, row.short + '.glb') : join(refined, basename(row.path));
  const buf = readFileSync(file), json = JSON.parse(buf.subarray(20, 20 + buf.readUInt32LE(12)).toString());
  const binOffset = 20 + buf.readUInt32LE(12) + 8, parts = [], details = [];
  const exactMin = [Infinity, Infinity, Infinity], exactMax = [-Infinity, -Infinity, -Infinity];
  const visit = (index, parent = I) => {
    const node = json.nodes[index], m = mul(parent, matrix(node));
    if (node.mesh !== undefined) for (const prim of json.meshes[node.mesh].primitives) {
      const a = json.accessors[prim.attributes.POSITION], view = json.bufferViews[a.bufferView];
      const points = [];
      for (let i = 0; i < a.count; i++) {
        const at = binOffset + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12);
        points.push(point(m, [buf.readFloatLE(at), buf.readFloatLE(at + 4), buf.readFloatLE(at + 8)]));
      }
      const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
      for (let k = 0; k < 3; k++) { exactMin[k] = Math.min(exactMin[k], min[k]); exactMax[k] = Math.max(exactMax[k], max[k]); }
      parts.push({ name: node.name || json.meshes[node.mesh].name, material: prim.material, count: a.count,
        min: round(min), max: round(max), center: round(min.map((v, k) => (v + max[k]) / 2)), size: round(min.map((v, k) => max[k] - v)) });
      if (mode === 'detail') {
        const colors = new Map(), ca = json.accessors[prim.attributes.COLOR_0], cv = ca && json.bufferViews[ca.bufferView];
        const parent = new Map(), keyFor = i => points[i].map(v => v.toFixed(5)).join(',');
        function root(k) { if (!parent.has(k)) parent.set(k, k); if (parent.get(k) !== k) parent.set(k, root(parent.get(k))); return parent.get(k); }
        const ia = prim.indices === undefined ? null : json.accessors[prim.indices], iv = ia && json.bufferViews[ia.bufferView];
        const ii = i => !ia ? i : ia.componentType === 5125 ? buf.readUInt32LE(binOffset + (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * 4) : buf.readUInt16LE(binOffset + (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * 2);
        for (let i = 0; i < (ia?.count || a.count); i += 3) {
          const k = root(keyFor(ii(i)));
          for (let j = 1; j < 3; j++) parent.set(root(keyFor(ii(i + j))), k);
        }
        const caSize = ca?.componentType === 5126 ? 4 : ca?.componentType === 5123 ? 2 : 1, channels = ca?.type === 'VEC4' ? 4 : 3;
        for (let i = 0; i < a.count; i++) {
          const at = binOffset + (cv?.byteOffset || 0) + (ca?.byteOffset || 0) + i * (cv?.byteStride || caSize * channels);
          const color = ca ? Array.from({ length: channels }, (_, k) => caSize === 4 ? +buf.readFloatLE(at + k * 4).toFixed(4) : caSize === 2 ? buf.readUInt16LE(at + k * 2) / 65535 : buf[at + k] / 255) : [];
          const key = JSON.stringify(color) + '|' + root(keyFor(i));
          if (!colors.has(key)) colors.set(key, []);
          colors.get(key).push(points[i]);
        }
        for (const [color, pp] of colors) {
          const low = [0, 1, 2].map(k => Math.min(...pp.map(p => p[k]))), high = [0, 1, 2].map(k => Math.max(...pp.map(p => p[k])));
          details.push({ color: JSON.parse(color.split('|')[0]), count: pp.length, min: round(low), max: round(high), center: round(low.map((v, k) => (v + high[k]) / 2)), size: round(low.map((v, k) => high[k] - v)) });
        }
      }
    }
    for (const child of node.children || []) visit(child, m);
  };
  for (const node of json.scenes[json.scene || 0].nodes) visit(node);
  const min = exactMin, max = exactMax, textureInfo = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView], bytes = buf.subarray(binOffset + (view.byteOffset || 0), binOffset + (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(bytes).metadata();
    textureInfo.push({ size: [metadata.width, metadata.height], sha256: createHash('sha256').update(bytes).digest('hex') });
  }
  const hashes = textureInfo.map(t => t.sha256);
  sharedTextureHashes ??= hashes;
  const texturesShared = JSON.stringify(sharedTextureHashes) === JSON.stringify(hashes);
  const total = json.meshes.flatMap(m => m.primitives).reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
  console.log(JSON.stringify({ short: row.short, name: row.name, catalog: [row.w, row.d, row.h], entrance: row.entrance,
    KB: +(statSync(file).size / 1024).toFixed(2), points: total, textures: json.textures?.length || 0,
    bounds: { min: round(min), max: round(max), size: round([max[0] - min[0], max[2] - min[2], max[1] - min[1]]) },
    ...(mode === 'final' ? { textureSizes: textureInfo.map(t => t.size), texturesShared, maxSizeErrorMetres: +Math.max(Math.abs(max[0] - min[0] - row.w), Math.abs(max[2] - min[2] - row.d), Math.abs(max[1] - min[1] - row.h)).toFixed(9) } : {}),
    ...(mode === 'original' ? { materials: json.materials, parts } : mode === 'detail' ? { details } : {}) }, null, 2));
  if (!['original', 'detail'].includes(mode) && (total > 10000 || statSync(file).size > 450 * 1024 || (json.textures?.length || 0) > 6 || !texturesShared ||
    textureInfo.some((t, i) => t.size[0] > (i === 0 ? 512 : 256) || t.size[1] > 256) ||
    Math.abs(min[1]) > .0002 || Math.abs(min[0] + max[0]) > .0002 || Math.abs(min[2] + max[2]) > .0002 ||
    [max[0] - min[0] - row.w, max[2] - min[2] - row.d, max[1] - min[1] - row.h].some(v => Math.abs(v) > .0002))) process.exitCode = 1;
}
