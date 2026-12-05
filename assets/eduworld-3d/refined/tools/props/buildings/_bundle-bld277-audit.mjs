import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = resolve(fileURLToPath(new URL('../../../', import.meta.url)));
const rows = readFileSync(`${scratch}/oc/runs/bld277/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});
const round = v => +v.toFixed(5);
function parse(file) {
  const b = readFileSync(file), length = b.readUInt32LE(12);
  return { b, j: JSON.parse(b.subarray(20, 20 + length).toString()), binary: 28 + length };
}
function multiply(a, b) {
  const out = Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) out[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return out;
}
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function matrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation ?? [0, 0, 0, 1], s = n.scale ?? [1, 1, 1], t = n.translation ?? [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1];
}
function geometry(file, detail = false) {
  const { b, j, binary } = parse(file), records = [], min = [Infinity, Infinity, Infinity], max = min.map(() => -Infinity);
  function visit(ni, parent) {
    const n = j.nodes[ni], m = multiply(parent, matrix(n));
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView], lo = min.map(() => Infinity), hi = min.map(() => -Infinity), groups = [];
      const ca = j.accessors[p.attributes.COLOR_0], cv = ca ? j.bufferViews[ca.bufferView] : undefined;
      if (a.componentType !== 5126) throw Error('Expected float positions');
      for (let i = 0; i < a.count; i++) {
        const at = binary + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? 12);
        const q = [0, 4, 8].map(k => b.readFloatLE(at + k));
        const color = !ca ? [] : [0, 1, 2].map(k => {
          const bytes = ca.componentType === 5126 ? 4 : 1, components = ca.type === 'VEC4' ? 4 : 3;
          const at = binary + (cv.byteOffset ?? 0) + (ca.byteOffset ?? 0) + i * (cv.byteStride ?? components * bytes) + k * bytes;
          return round(bytes === 4 ? b.readFloatLE(at) : b[at] / 255);
        });
        let group = groups[groups.length - 1];
        if (!group || JSON.stringify(group.color) !== JSON.stringify(color) || group.points >= 24) {
          group = { color, points: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
          groups.push(group);
        }
        group.points++;
        for (let k = 0; k < 3; k++) {
          const value = m[k] * q[0] + m[4 + k] * q[1] + m[8 + k] * q[2] + m[12 + k];
          min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
          lo[k] = Math.min(lo[k], value); hi[k] = Math.max(hi[k], value);
          group.min[k] = Math.min(group.min[k], value); group.max[k] = Math.max(group.max[k], value);
        }
      }
      records.push({ name: n.name ?? j.meshes[n.mesh].name, material: p.material, points: a.count, min: lo.map(round), max: hi.map(round),
        ...(detail ? { groups: groups.map(g => ({ color: g.color, points: g.points, min: g.min.map(round), max: g.max.map(round) })) } : {}) });
    }
    for (const c of n.children ?? []) visit(c, m);
  }
  for (const n of j.scenes[j.scene ?? 0].nodes) visit(n, identity);
  const points = (j.meshes ?? []).flatMap(m => m.primitives).reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
  return { file, kb: round(b.length / 1024), points, textures: j.textures?.length ?? 0,
    min: min.map(round), max: max.map(round), size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(round),
    ...(detail ? { materials: j.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), parts: records } : {}) };
}
let sharedTextureHashes;
for (const row of rows) {
  if (process.argv[3] && !row.short.includes(process.argv[3])) continue;
  const original = process.argv[2] === '--original';
  const file = original ? `${scratch}/refine/orig-bld/${row.short}.glb` : `${refined}/${basename(row.path)}`;
  const result = geometry(file, original);
  if (!original) {
    const { b, j, binary } = parse(file), textureInfo = [];
    for (const image of j.images ?? []) {
      const view = j.bufferViews[image.bufferView], bytes = b.subarray(binary + (view.byteOffset ?? 0), binary + (view.byteOffset ?? 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      textureInfo.push({ width: meta.width, height: meta.height, hash: createHash('sha256').update(bytes).digest('hex') });
    }
    const hashes = textureInfo.map(t => t.hash);
    sharedTextureHashes ??= hashes;
    result.textureSizes = textureInfo.map(t => `${t.width}x${t.height}`);
    result.texturesShared = JSON.stringify(hashes) === JSON.stringify(sharedTextureHashes);
    if (!result.texturesShared || textureInfo.some((t, i) => Math.max(t.width, t.height) > (i === 0 ? 512 : 256))) process.exitCode = 1;
  }
  const { parts, ...summary } = result;
  console.log(JSON.stringify({ short: row.short, catalog: [row.w, row.d, row.h], entrance: row.entrance, ...summary }));
  if (original) for (const part of parts) {
    console.log(JSON.stringify({ material: part.material, points: part.points }));
    for (const group of part.groups) console.log(JSON.stringify(group));
  }
  if (!original && (result.kb > 450 || result.points > 10000 || result.textures > 6 || result.size.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > .0001) || Math.abs(result.min[1]) > .0001 || Math.abs(result.min[0] + result.max[0]) > .0001 || Math.abs(result.min[2] + result.max[2]) > .0001)) process.exitCode = 1;
}
