// Family-local build, visual review, and strict GLB budget checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const here = path.dirname(fileURLToPath(import.meta.url));
const tools = path.resolve(here, '../..');
const refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/nat007');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
function readGlb(file) {
  const buffer = fs.readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  return { buffer, json, bin: buffer.subarray(28 + jsonLength) };
}
function execute(command, args, options = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw new Error(`${command} failed (${result.status}): ${result.error || args.join(' ')}`);
}
const mode = process.argv[2] || '--verify';
const filters = process.argv.slice(3);
const selected = filters.length ? rows.filter(r => filters.some(f => r.short.includes(f))) : rows;
if (mode === '--originals') {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { buffer, json } = readGlb(path.join(scratch, 'refine/orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, kb: +(buffer.length / 1024).toFixed(1), materials: json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })), meshes: json.meshes.map(m => ({ name: m.name, points: m.primitives.map(p => json.accessors[p.attributes.POSITION].count) })) }));
  }
} else if (mode === '--build') {
  for (const row of selected) execute(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools });
} else if (mode === '--render' || mode === '--render-other' || mode === '--render-originals') {
  const species = mode === '--render-originals'
    ? ['laxiculmis', 'comans', 'testacea', 'buchananii', 'flagellifera', 'muskingumensis']
    : mode === '--render-other'
    ? ['oshimensis', 'pensylvanica', 'divulsa', 'laxiculmis', 'buchananii', 'flagellifera']
    : ['morrowii', 'conica', 'flacca', 'comans', 'testacea', 'muskingumensis'];
  const items = [];
  for (const [index, speciesName] of species.entries()) {
    const form = mode !== '--render-originals' && index % 2 === 0 ? '002' : '001';
    const row = rows.find(r => r.short.includes(speciesName + '-' + form));
    const dist = Math.max(0.72, Math.max(row.w, row.d, row.h) * 2.25);
    items.push(`${row.name} 원본@${dist}@${row.h * 0.48}=${path.join(scratch, 'refine/orig-bld', row.short + '.glb')}`);
    if (mode !== '--render-originals') items.push(`${row.name} 개선@${dist}@${row.h * 0.48}=${path.join(refined, path.basename(row.library))}`);
  }
  execute(process.execPath, ['ev.cjs', path.join(run, 'cmp.png'), ...items], {
    cwd: path.join(scratch, 'refine'),
    env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) },
  });
} else if (mode === '--verify') {
  const results = [];
  const textureHashes = new Set();
  for (const row of selected) {
    const { buffer, json, bin } = readGlb(path.join(refined, path.basename(row.library)));
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const accessor = json.accessors[p.attributes.POSITION];
      points += accessor.count;
      const view = json.bufferViews[accessor.bufferView];
      const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(start + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error(`Non-finite vertex in ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    if (dims.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.000002)) throw new Error(`Dimensions differ: ${row.short} ${dims}`);
    if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error(`Off floor or centre: ${row.short}`);
    if (points > 2500 || buffer.length > 120 * 1024 || (json.textures || []).length > 4) throw new Error(`Budget exceeded: ${row.short}`);
    for (const m of json.materials) if ((m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness?.baseColorFactor?.[3] < 1) throw new Error(`Transparency: ${row.short}`);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const metadata = await sharp(data).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw new Error(`Texture dimensions or alpha: ${row.short}`);
      textureHashes.add(data.toString('base64'));
    }
    const forwarder = fs.readFileSync(path.join(here, row.short + '.mjs'), 'utf8');
    if (forwarder !== "export { default } from './_family-nat007.mjs';\n") throw new Error(`Incorrect forwarder: ${row.short}`);
    const record = { short: row.short, name: row.name, points, kb: +(buffer.length / 1024).toFixed(2), size: dims.map(v => +v.toFixed(4)), textures: json.textures?.length || 0 };
    results.push(record);
    console.log(JSON.stringify(record));
  }
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], kb: [Math.min(...results.map(r => r.kb)), Math.max(...results.map(r => r.kb))], distinctFamilyTextureImages: textureHashes.size, status: 'all strict checks passed' }));
} else throw new Error(`Unknown mode ${mode}`);
