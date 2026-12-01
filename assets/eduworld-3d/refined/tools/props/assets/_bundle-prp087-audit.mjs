import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { ORIGINAL_COLORS } from './_bundle-prp087-materials.mjs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp087';
export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(file) {
  const data = readFileSync(file);
  const len = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + len).toString('utf8'));
  return { data, json, bin: data.subarray(28 + len) };
}

export function accessorValues(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1] };
  const [method, bytes] = types[a.componentType], n = sizes[a.type], stride = view.byteStride || bytes * n;
  const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => glb.bin[method](offset + i * stride + k * bytes)));
}

const round = a => a.map(v => +v.toFixed(5));
const bounds = P => ({ min: [0, 1, 2].map(k => Math.min(...P.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...P.map(p => p[k]))) });

function inspectOriginal(row) {
  const g = readGlb(`${ORIGINAL}/${row.short}.glb`);
  console.log(`\n${row.short} ${row.name}`);
  console.log('materials', JSON.stringify(g.json.materials));
  console.log('nodes', JSON.stringify(g.json.nodes));
  g.json.meshes.forEach((m, mi) => m.primitives.forEach((p, pi) => {
    const P = accessorValues(g, p.attributes.POSITION), b = bounds(P);
    const colors = p.attributes.COLOR_0 === undefined ? null : accessorValues(g, p.attributes.COLOR_0);
    if (colors) {
      const counts = new Map();
      colors.forEach(c => { const key = round(c).join(','); counts.set(key, (counts.get(key) || 0) + 1); });
      console.log('vertex palette', JSON.stringify([...counts].sort((a, b) => b[1] - a[1])));
      console.log('sRGB palette', JSON.stringify([...counts.keys()].map(key => key.split(',').slice(0, 3).map(Number).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))))));
    }
    console.log(`mesh ${mi}/${pi} ${m.name || ''} material ${p.material} points ${P.length} bounds ${JSON.stringify({ min: round(b.min), max: round(b.max) })}`);
    if (process.argv.includes('--boxes')) for (let i = 0; i < P.length; i += 36) {
      const b = bounds(P.slice(i, i + 36));
      console.log(` box ${i / 36}`, JSON.stringify({ min: round(b.min), max: round(b.max), colors: colors ? [...new Set(colors.slice(i, i + 36).map(c => round(c).join(',')))] : [] }));
    }
    if (process.argv.includes('--parts')) {
      const I = p.indices === undefined ? P.map((_, i) => i) : accessorValues(g, p.indices).flat();
      const parent = P.map((_, i) => i), same = new Map();
      const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
      const join = (a, b) => { parent[root(a)] = root(b); };
      P.forEach((point, i) => {
        const key = point.map(v => v.toFixed(5)).join(',');
        if (same.has(key)) join(i, same.get(key)); else same.set(key, i);
      });
      for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
      const groups = new Map();
      P.forEach((point, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(point); });
      for (const points of groups.values()) { const b = bounds(points); console.log(' part', JSON.stringify({ min: round(b.min), max: round(b.max) })); }
    }
  }));
}

function auditFinal(row) {
  const g = readGlb(`${REFINED}/${basename(row.path)}`);
  const prims = g.json.meshes.flatMap(m => m.primitives), P = prims.flatMap(p => accessorValues(g, p.attributes.POSITION));
  const b = bounds(P), size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]], expected = [row.w, row.d, row.h];
  const points = prims.reduce((n, p) => n + g.json.accessors[p.attributes.POSITION].count, 0);
  const geometryOk = prims.every(p => {
    const count = g.json.accessors[p.attributes.POSITION].count;
    const indices = accessorValues(g, p.indices).flat();
    return g.json.accessors[p.attributes.NORMAL].count === count &&
      g.json.accessors[p.attributes.TEXCOORD_0].count === count &&
      g.json.accessors[p.attributes.COLOR_0].count === count && indices.length % 3 === 0 &&
      indices.every(i => Number.isInteger(i) && i >= 0 && i < count) &&
      accessorValues(g, p.attributes.POSITION).flat().every(Number.isFinite);
  });
  const ok = points <= 6000 && g.data.length <= 300000 && (g.json.textures || []).length <= 6 &&
    size.every((v, i) => Math.abs(v - expected[i]) < 0.00001) && Math.abs(b.min[1]) < 0.00001 &&
    Math.abs(b.max[0] + b.min[0]) < 0.00001 && Math.abs(b.max[2] + b.min[2]) < 0.00001 && geometryOk;
  console.log(`${row.short}: ${(g.data.length / 1024).toFixed(1)} KB (${g.data.length} bytes), ${points} points, ${(g.json.textures || []).length} textures | ${size.map(v => v.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}), floor ${b.min[1].toFixed(5)}, centre ${(b.max[0] + b.min[0]).toFixed(5)}, ${(b.max[2] + b.min[2]).toFixed(5)} | ${ok ? 'PASS' : 'FAIL'}`);
  return ok;
}

async function auditTexturesAndSourceColors(selected) {
  const hashes = new Map();
  for (const row of selected) {
    const original = readGlb(`${ORIGINAL}/${row.short}.glb`);
    const originalRGB = new Set(original.json.meshes.flatMap(m => m.primitives).flatMap(p => {
      const factor = original.json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
      return accessorValues(original, p.attributes.COLOR_0).map(c => c.slice(0, 3).map((v, k) => {
        const n = v * factor[k];
        return Math.round(255 * (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055));
      }).join(','));
    }));
    if (Object.values(ORIGINAL_COLORS[row.short]).some(c => !originalRGB.has(c.join(',')))) throw new Error(`Original color mismatch: ${row.short}`);
    const g = readGlb(`${REFINED}/${basename(row.path)}`);
    for (const image of g.json.images) {
      const view = g.json.bufferViews[image.bufferView], data = g.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(data).metadata();
      if (!metadata.width || !metadata.height || Math.max(metadata.width, metadata.height) > 512 || metadata.hasAlpha) throw new Error(`Invalid texture: ${row.short}`);
      const hash = createHash('sha256').update(data).digest('hex');
      if (!hashes.has(hash)) hashes.set(hash, new Set());
      hashes.get(hash).add(row.short);
    }
  }
  if (!Array.from(hashes.values()).some(models => models.size === selected.length)) throw new Error('Bundle atlas is not reused by every model.');
  console.log(`Source palettes: all ${selected.length} checked independently; textures: opaque, <=512 px, ${hashes.size} unique images; one identical detail atlas reused by every model.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const selected = rows.filter(r => !process.argv.includes('--short') || r.short === process.argv[process.argv.indexOf('--short') + 1]);
  if (process.argv.includes('--final')) {
    if (!selected.map(auditFinal).every(Boolean)) process.exitCode = 1;
    await auditTexturesAndSourceColors(selected);
  }
  else selected.forEach(inspectOriginal);
}
