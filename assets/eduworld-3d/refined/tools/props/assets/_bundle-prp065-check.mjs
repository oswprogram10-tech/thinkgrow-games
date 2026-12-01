import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { sourceColors } from './_bundle-prp065-materials.mjs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = readFileSync(join(SCRATCH, 'oc/runs/prp065/list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(file) {
  const buffer = readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const binStart = 28 + jsonLength;
  const types = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const methods = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = types[a.type], step = bytes[a.componentType];
    const start = binStart + (v.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => buffer[methods[a.componentType]](start + i * (v.byteStride || width * step) + k * step)));
  };
  return { buffer, json, accessor };
}

function bounds(points) {
  return {
    min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
    max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))),
  };
}

const format = (values) => values.map((v) => +v.toFixed(6)).join(', ');

function inspectOriginals() {
  for (const row of rows) {
    const { json, accessor } = readGlb(join(SCRATCH, 'refine/orig-bld', row.short + '.glb'));
    console.log('\n' + row.short + ' — ' + row.name);
    console.log('NODES', JSON.stringify(json.nodes));
    for (const [i, mat] of (json.materials || []).entries()) console.log('MATERIAL', i, mat.name, JSON.stringify(mat.pbrMetallicRoughness));
    for (const [mi, mesh] of json.meshes.entries()) for (const [pi, primitive] of mesh.primitives.entries()) {
      const points = accessor(primitive.attributes.POSITION), b = bounds(points);
      console.log('PART', mi, pi, 'material', primitive.material, 'points', points.length, 'bounds', format(b.min), '/', format(b.max));
      const parent = points.map((_, i) => i), welded = new Map();
      const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
      const link = (a, c) => { parent[root(c)] = root(a); };
      points.forEach((p, i) => { const key = p.map((v) => v.toFixed(6)).join(','); if (welded.has(key)) link(welded.get(key), i); else welded.set(key, i); });
      const indices = primitive.indices === undefined ? points.map((_, i) => i) : accessor(primitive.indices).flat();
      for (let i = 0; i < indices.length; i += 3) { link(indices[i], indices[i + 1]); link(indices[i], indices[i + 2]); }
      const components = new Map();
      points.forEach((p, i) => { const key = root(i); if (!components.has(key)) components.set(key, []); components.get(key).push(p); });
      for (const ps of components.values()) {
        const cb = bounds(ps);
        console.log('COMPONENT', ps.length, 'bounds', format(cb.min), '/', format(cb.max));
      }
      if (primitive.attributes.COLOR_0 !== undefined) {
        const colors = accessor(primitive.attributes.COLOR_0), runs = [];
        for (let i = 0; i < colors.length; i++) {
          const key = colors[i].map((v) => +v.toFixed(5)).join(',');
          if (runs.at(-1)?.key === key) runs.at(-1).points.push(points[i]);
          else runs.push({ key, start: i, points: [points[i]] });
        }
        console.log('COLOR ACCESSOR', JSON.stringify(json.accessors[primitive.attributes.COLOR_0]));
        for (const run of runs) {
          const rb = bounds(run.points);
          console.log('COLOR RUN', run.start, run.points.length, run.key, 'bounds', format(rb.min), '/', format(rb.max));
        }
      }
    }
  }
}

async function auditFinal() {
  const shared = new Map();
  for (const row of rows) {
    const file = join(REFINED, basename(row.path));
    const { buffer, json, accessor } = readGlb(file);
    const primitives = json.meshes.flatMap((mesh) => mesh.primitives);
    const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
    const b = bounds(primitives.flatMap((p) => accessor(p.attributes.POSITION)));
    const size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
    const center = [(b.max[0] + b.min[0]) / 2, (b.max[2] + b.min[2]) / 2];
    const kb = statSync(file).size / 1024;
    const textures = json.textures?.length || 0;
    const valid = points <= 6000 && kb <= 300 && textures <= 6 && Math.abs(b.min[1]) < 1e-6 && center.every((v) => Math.abs(v) < 1e-6) && size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-6);
    console.log(`${valid ? 'PASS' : 'FAIL'} ${row.short}: ${kb.toFixed(1)} KB; ${points} points; ${textures} textures; ${format(size)} (catalog ${row.w}, ${row.d}, ${row.h}); floor ${b.min[1].toFixed(6)}; x/z center ${format(center)}`);
    if (!valid) process.exitCode = 1;
    const images = [];
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], offset = 28 + buffer.readUInt32LE(12) + (view.byteOffset || 0);
      const data = buffer.subarray(offset, offset + view.byteLength), metadata = await sharp(data).metadata(), stats = await sharp(data).stats();
      if (metadata.width > 512 || metadata.height > 512 || metadata.hasAlpha) { console.log('FAIL image dimensions/alpha'); process.exitCode = 1; }
      images.push({ mean: stats.channels.slice(0, 3).map((c) => c.mean), hash: createHash('sha256').update(data).digest('hex') });
    }
    const original = sourceColors(row.short);
    const sourceSrgb = (color) => color.map((v) => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255);
    for (const [name, materialIndex] of [['wood', 0], ['frame', 1], ['seat', 2]]) {
      if (!original[name]) continue;
      const textureIndex = json.materials[materialIndex].pbrMetallicRoughness.baseColorTexture.index;
      const mean = images[textureIndex].mean, rgb = sourceSrgb(original[name]);
      const delta = Math.max(...mean.map((v, k) => Math.abs(v - rgb[k])));
      console.log(`  ${name}: original sRGB ${format(rgb)}; texture mean ${format(mean)}; max channel difference ${delta.toFixed(2)}/255`);
      if (delta > 3) { console.log('FAIL original colour fidelity'); process.exitCode = 1; }
    }
    for (const index of [1, 2, 3]) {
      const previous = shared.get(index);
      if (previous && previous !== images[index].hash) { console.log('FAIL shared texture reuse', index); process.exitCode = 1; }
      shared.set(index, images[index].hash);
    }
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path) || manifest[row.id]?.path !== row.path) { console.log('FAIL manifest'); process.exitCode = 1; }
  }
  console.log('Shared frame, metal, and Korean-label textures are byte-identical across all six models.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--originals')) inspectOriginals();
  else await auditFinal();
}
