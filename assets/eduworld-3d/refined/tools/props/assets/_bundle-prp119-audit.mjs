import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SOURCE } from './_bundle-prp119-materials.mjs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp119';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export function rows() {
  return readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}
export function readGlb(file) {
  const buffer = readFileSync(file);
  if (buffer.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${file}`);
  return { buffer, json: JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString()) };
}
export function accessorData(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const kinds = { 5126: ['readFloatLE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1], 5125: ['readUInt32LE', 4] };
  const [method, bytes] = kinds[a.componentType], width = widths[a.type];
  const base = 20 + glb.buffer.readUInt32LE(12) + 8 + (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => glb.buffer[method](base + i * (v.byteStride || width * bytes) + k * bytes)));
}
export function original(short) { return readGlb(join(ORIGINALS, short + '.glb')); }
export function bounds(points) {
  return { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) };
}
function inspect() {
  for (const row of rows()) {
    const glb = original(row.short), j = glb.json;
    console.log(JSON.stringify({ short: row.short, materials: j.materials, nodes: j.nodes, meshes: j.meshes.map(m => ({ name: m.name, primitives: m.primitives.map(p => ({ material: p.material, count: j.accessors[p.attributes.POSITION].count, ...bounds(accessorData(glb, p.attributes.POSITION)), attributes: Object.keys(p.attributes) })) })) }));
  }
}
function pieces() {
  for (const row of rows()) {
    const glb = original(row.short), j = glb.json;
    console.log(row.short);
    for (const m of j.meshes) for (const p of m.primitives) {
      const positions = accessorData(glb, p.attributes.POSITION);
      const indices = p.indices === undefined ? positions.map((_, i) => i) : accessorData(glb, p.indices).flat();
      const parent = positions.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
      const byPosition = new Map();
      positions.forEach((v, i) => { const key = v.map(x => x.toFixed(5)).join(','); if (byPosition.has(key)) parent[root(i)] = root(byPosition.get(key)); else byPosition.set(key, i); });
      for (let i = 0; i < indices.length; i += 3) { parent[root(indices[i + 1])] = root(indices[i]); parent[root(indices[i + 2])] = root(indices[i]); }
      const groups = new Map();
      positions.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(v); });
      console.log(JSON.stringify({ material: p.material, pieces: [...groups.values()].map(ps => ({ count: ps.length, ...bounds(ps) })) }));
    }
  }
}
function colors() {
  for (const row of rows()) {
    const glb = original(row.short), groups = new Map();
    for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
      const positions = accessorData(glb, p.attributes.POSITION), colors = accessorData(glb, p.attributes.COLOR_0);
      colors.forEach((c, i) => { const key = c.map(v => +v.toFixed(5)).join(','); if (!groups.has(key)) groups.set(key, { color: c, positions: [] }); groups.get(key).positions.push(positions[i]); });
    }
    console.log(JSON.stringify({ short: row.short, colors: [...groups.values()].map(g => ({ color: g.color.map(v => +v.toFixed(6)), count: g.positions.length, ...bounds(g.positions) })) }));
  }
}
export async function audit() {
  let failed = false, firstImages;
  for (const row of rows()) {
    const file = join(REFINED, basename(row.path)), glb = readGlb(file), { json: j } = glb;
    const accessors = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const target = [row.w, row.d, row.h], bytes = statSync(file).size, textures = j.textures?.length || 0;
    const exact = size.every((v, i) => Math.abs(v - target[i]) < 0.000001) && Math.abs(min[1]) < 0.000001 && Math.abs(max[0] + min[0]) < 0.000001 && Math.abs(max[2] + min[2]) < 0.000001;
    const source = original(row.short), originalColors = source.json.meshes.flatMap(m => m.primitives.flatMap(p => accessorData(source, p.attributes.COLOR_0)));
    const colorsMatch = Object.entries(SOURCE[row.short]).every(([key, color]) => {
      const refinedColor = j.materials.find(m => m.name === `${row.short} / original ${key}`)?.pbrMetallicRoughness.baseColorFactor;
      return refinedColor && color.every((v, k) => Math.abs(v - refinedColor[k]) < 0.000001) && originalColors.some(c => color.every((v, k) => Math.abs(v - c[k]) < 0.000001));
    });
    const binStart = 20 + glb.buffer.readUInt32LE(12) + 8;
    const images = await Promise.all(j.images.map(async img => {
      const view = j.bufferViews[img.bufferView], buffer = glb.buffer.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength), meta = await sharp(buffer).metadata();
      return { hash: createHash('sha256').update(buffer).digest('hex'), w: meta.width, h: meta.height };
    }));
    firstImages ||= images;
    const reused = images.every((img, i) => img.hash === firstImages[i].hash), textureSizeOK = images.every(img => img.w <= 512 && img.h <= 512);
    const allPositions = j.meshes.flatMap(m => m.primitives.flatMap(p => accessorData(glb, p.attributes.POSITION)));
    const actualBounds = bounds(allPositions), storedBoundsOK = min.every((v, k) => Math.abs(v - actualBounds.min[k]) < 0.000001) && max.every((v, k) => Math.abs(v - actualBounds.max[k]) < 0.000001);
    const normalsOK = j.meshes.every(m => m.primitives.every(p => accessorData(glb, p.attributes.NORMAL).every(n => n.every(Number.isFinite) && Math.abs(Math.hypot(...n) - 1) < 0.0001)));
    const ok = exact && points <= 6000 && bytes <= 300000 && textures <= 6 && colorsMatch && reused && textureSizeOK && storedBoundsOK && normalsOK;
    failed ||= !ok;
    console.log(JSON.stringify({ short: row.short, KB: +(bytes / 1024).toFixed(2), bytes, points, textures, size: size.map(v => +v.toFixed(6)), floor: min[1], centered: [max[0] + min[0], max[2] + min[2]], exact, colorsMatch, reused, textureSizeOK, storedBoundsOK, normalsOK, ok }));
  }
  if (failed) process.exitCode = 1;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'inspect') inspect();
  else if (process.argv[2] === 'pieces') pieces();
  else if (process.argv[2] === 'colors') colors();
  else if (process.argv[2] === 'audit') await audit();
  else throw Error('Use inspect, pieces, or audit');
}
