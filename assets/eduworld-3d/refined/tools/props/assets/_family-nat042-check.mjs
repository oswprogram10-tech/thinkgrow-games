// Family-only build, local comparison rendering, and binary GLB budget verification.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOLS = path.resolve(HERE, '../..'), REFINED = path.resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = path.join(SCRATCH, 'oc/runs/nat042'), VIEW = path.join(SCRATCH, 'refine');
const rows = fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
function run(command, args, cwd, extra = {}) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', ...extra });
  if (result.status !== 0) throw Error(`${command} exited ${result.status}`);
}
function load(file) {
  const data = fs.readFileSync(file), length = data.readUInt32LE(12);
  const gltf = JSON.parse(data.subarray(20, 20 + length).toString('utf8'));
  return { data, gltf, bin: data.subarray(28 + length) };
}
const mode = process.argv[2] || 'check';
const filters = process.argv.slice(3);
const selected = filters.length ? rows.filter(row => filters.some(key => row.short.includes(key))) : rows;
if (mode === 'build') {
  for (const row of selected) run(process.execPath, ['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render') {
  const defaults = ['zephyranthes-candida-001', 'amaryllis-belladonna-002', 'nerine-bowdenii-001', 'colchicum-autumnale-002', 'cyclamen-coum-001', 'tigridia-pavonia-001'];
  const sample = filters.length ? selected : rows.filter(row => defaults.some(key => row.short.includes(key)));
  if (sample.length > 6) throw Error('Choose at most six comparison species');
  const items = sample.flatMap(row => {
    const label = row.name.split(' · ')[0], dist = Math.max(row.w, row.d, row.h) * 2.3;
    const suffix = `@${dist}@${row.h * 0.48}`;
    return [`${label} 원본${suffix}=orig-bld/${row.short}.glb`, `${label} 개선${suffix}=${path.join(REFINED, path.basename(row.library))}`];
  });
  run(process.execPath, ['ev.cjs', path.join(RUN, 'cmp.png'), ...items], VIEW, { env: { ...process.env, VIEWS: '[["앞",0.55]]' } });
} else if (mode === 'originals') {
  for (const row of rows.filter(r => r.short.includes('-001-'))) {
    const { gltf } = load(path.join(VIEW, 'orig-bld', row.short + '.glb'));
    console.log(row.name, JSON.stringify(gltf.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
} else if (mode === 'check') {
  const report = [], textureHashes = new Set();
  for (const row of rows) {
    const file = path.join(REFINED, path.basename(row.library)), { data, gltf, bin } = load(file);
    const primitives = gltf.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0);
    const low = [Infinity, Infinity, Infinity], high = low.map(() => -Infinity);
    for (const p of primitives) {
      const a = gltf.accessors[p.attributes.POSITION], view = gltf.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw Error(`${row.short}: non-finite vertex`);
        low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v);
      }
    }
    const size = high.map((v, k) => v - low[k]), target = [row.w, row.h, row.d];
    if (size.some((v, k) => Math.abs(v - target[k]) > 1e-6) || Math.abs(low[1]) > 1e-6 || Math.abs(high[0] + low[0]) > 1e-6 || Math.abs(high[2] + low[2]) > 1e-6) throw Error(`${row.short}: size/floor/centering mismatch`);
    if (points > 2500 || data.length > 120000 || gltf.textures.length > 4) throw Error(`${row.short}: budget exceeded`);
    if (gltf.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) !== 1)) throw Error(`${row.short}: transparent material`);
    for (const primitive of primitives) {
      const normal = gltf.accessors[primitive.attributes.NORMAL], view = gltf.bufferViews[normal.bufferView];
      for (let i = 0; i < normal.count; i++) {
        const n = [0, 1, 2].map(k => bin.readFloatLE((view.byteOffset || 0) + (normal.byteOffset || 0) + i * (view.byteStride || 12) + k * 4));
        if (n.some(v => !Number.isFinite(v)) || Math.abs(Math.hypot(...n) - 1) > 0.0001) throw Error(`${row.short}: invalid normal`);
      }
      const accessor = gltf.accessors[primitive.indices], iv = gltf.bufferViews[accessor.bufferView];
      for (let i = 0; i < accessor.count; i++) {
        const offset = (iv.byteOffset || 0) + (accessor.byteOffset || 0) + i * 2;
        if (bin.readUInt16LE(offset) >= normal.count) throw Error(`${row.short}: invalid triangle index`);
      }
    }
    for (const image of gltf.images) {
      const v = gltf.bufferViews[image.bufferView];
      const png = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      if (image.mimeType !== 'image/png' || ![128, 256].includes(png.readUInt32BE(16)) || ![128, 256].includes(png.readUInt32BE(20))) throw Error(`${row.short}: texture dimensions`);
      textureHashes.add(crypto.createHash('sha256').update(png).digest('hex'));
    }
    const source = fs.readFileSync(path.join(HERE, row.short + '.mjs'), 'utf8');
    if (source !== "export { default } from './_family-nat042.mjs';\n") throw Error(`${row.short}: unexpected entry module`);
    const manifest = JSON.parse(fs.readFileSync(path.join(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== path.basename(file)) throw Error(`${row.short}: missing manifest`);
    report.push({ short: row.short.replace('nature-flower-groundcover-', ''), points, KB: +(data.length / 1024).toFixed(2), size: [size[0], size[2], size[1]].map(v => v.toFixed(4)).join(' x ') });
  }
  console.table(report);
  console.log(JSON.stringify({ models: report.length, points: [Math.min(...report.map(r => r.points)), Math.max(...report.map(r => r.points))], KB: [Math.min(...report.map(r => r.KB)), Math.max(...report.map(r => r.KB))], uniqueSharedTextures: textureHashes.size, exactDimensionsFloorAndCenter: true, opaque: true }));
} else throw Error(`Unknown mode ${mode}`);
