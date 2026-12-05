import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld269';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const root = new URL('../../../', import.meta.url);
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

const round = v => +v.toFixed(6);
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function localMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1], s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [(1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0, ...t, 1];
}

const originals = process.argv.includes('--originals');
let sharedHashes;
for (const row of rows) {
  const b = readFileSync(originals ? `${scratch}/orig-bld/${row.short}.glb` : new URL(basename(row.path), root));
  const jl = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  const parts = [];
  function visit(index, parent) {
    const n = j.nodes[index], matrix = multiply(parent, localMatrix(n));
    if (n.mesh !== undefined) for (const p of j.meshes[n.mesh].primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
      if (a.componentType !== 5126) throw Error('Expected float POSITION');
      points += a.count;
      const pmin = [Infinity, Infinity, Infinity], pmax = [-Infinity, -Infinity, -Infinity], colors = new Map();
      const ca = j.accessors[p.attributes.COLOR_0], cv = ca && j.bufferViews[ca.bufferView];
      for (let i = 0; i < a.count; i++) {
        const xyz = [0, 1, 2].map(k => bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4));
        const world = [];
        for (let k = 0; k < 3; k++) {
          const value = matrix[k] * xyz[0] + matrix[4 + k] * xyz[1] + matrix[8 + k] * xyz[2] + matrix[12 + k];
          world.push(value);
          min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
          pmin[k] = Math.min(pmin[k], value); pmax[k] = Math.max(pmax[k], value);
        }
        if (originals && ca) {
          const channels = ca.type === 'VEC4' ? 4 : 3, step = ca.componentType === 5126 ? 4 : 1;
          const color = Array.from({ length: channels }, (_, k) => {
            const offset = (cv.byteOffset || 0) + (ca.byteOffset || 0) + i * (cv.byteStride || channels * step) + k * step;
            return round(step === 4 ? bin.readFloatLE(offset) : bin[offset] / (ca.normalized ? 255 : 1));
          }).join(',');
          if (!colors.has(color)) colors.set(color, { color, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], points: 0 });
          const group = colors.get(color); group.points++;
          for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], world[k]); group.max[k] = Math.max(group.max[k], world[k]); }
        }
      }
      const material = j.materials[p.material];
      parts.push({ name: n.name, material: material.name, min: pmin.map(round), max: pmax.map(round),
        ...(originals && row.short.includes('-09-') ? { colors: [...colors.values()].map(c => ({ ...c, min: c.min.map(round), max: c.max.map(round) })) } : {}) });
    }
    for (const child of n.children || []) visit(child, matrix);
  }
  for (const n of j.scenes[j.scene || 0].nodes) visit(n, identity);
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
  if (originals) {
    console.log(JSON.stringify({ short: row.short, size: size.map(round), min: min.map(round), max: max.map(round), materials: j.materials.map(m => ({ name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), parts }));
    continue;
  }
  const errors = [];
  if (size.some((v, i) => Math.abs(v - expected[i]) > 1e-5)) errors.push('size');
  if (Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-5 || Math.abs(min[2] + max[2]) > 1e-5) errors.push('floor/centering');
  if (points > 10000 || b.length > 450 * 1024) errors.push('budget');
  if ((j.textures?.length || 0) > 6) errors.push('texture count');
  const textureInfo = await Promise.all((j.images || []).map(async (image, i) => {
    const view = j.bufferViews[image.bufferView], bytes = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    if (Math.max(width, height) > (i === 0 ? 512 : 256)) errors.push('texture resolution');
    return { width, height, hash: createHash('sha256').update(bytes).digest('hex') };
  }));
  const hashes = textureInfo.map(t => t.hash);
  if (sharedHashes && hashes.some((h, i) => h !== sharedHashes[i])) errors.push('bundle texture reuse');
  sharedHashes ??= hashes;
  const glass = j.materials.find(m => m.name === 'glass');
  if (!glass || glass.alphaMode || glass.pbrMetallicRoughness.baseColorTexture || glass.pbrMetallicRoughness.baseColorFactor[3] !== 1) errors.push('flat opaque glass');
  console.log(JSON.stringify({ short: row.short, KB: round(b.length / 1024), points, size: size.map(round), catalog: expected,
    floor: round(min[1]), center: [round((min[0] + max[0]) / 2), round((min[2] + max[2]) / 2)],
    textures: textureInfo.map(t => `${t.width}x${t.height}`), sharedTextures: true,
    entranceMarkerBeyondFootprint: round(row.entrance.z - row.d / 2), errors }));
  if (errors.length) process.exitCode = 1;
}
