// Family-local sequential build, comparison and binary validation utility.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url)), TOOLS = resolve(HERE, '../..'), OUT = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat005`, VIEWER = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function run(args, cwd = TOOLS, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}
function glb(path) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${path}`);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  return { bytes, json, bin: bytes.subarray(28 + jsonLength) };
}
const [command = 'check', selector] = process.argv.slice(2);
const selected = selector && !['mixed', 'others', 'wide'].includes(selector) ? rows.filter(r => r.short.includes(selector) || r.name.includes(selector)) : rows;
if (command === 'build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id]);
} else if (command === 'render') {
  const indices = selector === 'others' ? [6, 8, 12, 14, 20, 22] : [0, 2, 4, 10, 16, 18];
  const list = indices.map(i => rows[i + (selector === 'wide' ? 1 : 0)]);
  const args = ['ev.cjs', `${RUN}/cmp.png`];
  for (const r of list) {
    const name = r.name.split(' · ')[0], dist = Math.max(1.1, Math.max(r.w, r.d, r.h) * 2.6), y = r.h * .47;
    args.push(`${name} 원본@${dist}@${y}=orig-bld/${r.short}.glb`, `${name} 개선@${dist}@${y}=${OUT}/${basename(r.path)}`);
  }
  run(args, VIEWER, { ...process.env, VIEWS: JSON.stringify([['앞', .55]]) });
  console.log(`Comparison: ${RUN}/cmp.png`);
} else if (command === 'check' || command === 'originals') {
  const data = [], hashes = new Set();
  for (const r of selected) {
    const original = command === 'originals', file = original ? `${VIEWER}/orig-bld/${r.short}.glb` : `${OUT}/${basename(r.path)}`;
    const { bytes, json, bin } = glb(file), positions = new Set();
    for (const m of json.meshes || []) for (const p of m.primitives || []) if (p.attributes.POSITION !== undefined) positions.add(p.attributes.POSITION);
    const accessors = [...positions].map(i => json.accessors[i]), points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [r.w, r.d, r.h];
    const centreError = Math.max(Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    let textureMax = 0;
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], imageBytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(imageBytes).metadata();
      textureMax = Math.max(textureMax, meta.width, meta.height);
      if (!original && (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha)) throw new Error(`${r.short}: texture format outside opaque 128–256px budget`);
      hashes.add(createHash('sha256').update(imageBytes).digest('hex'));
    }
    const bad = !original && (points > 2500 || bytes.length > 120 * 1024 || (json.images || []).length > 4 || textureMax > 256 || dimensions.some((v, i) => Math.abs(v - expected[i]) > 1e-6) || Math.abs(min[1]) > 1e-7 || centreError > 1e-6 || json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.roughnessFactor !== 1));
    if (!original) {
      const wrapper = readFileSync(`${HERE}/${r.short}.mjs`, 'utf8');
      if (wrapper !== "export { default } from './_family-nat005.mjs';\n") throw new Error(`Unexpected wrapper: ${r.short}`);
      const manifest = JSON.parse(readFileSync(`${OUT}/manifest/asset-${r.short}.json`, 'utf8'));
      if (manifest[r.id]?.file !== basename(r.path)) throw new Error(`Unexpected manifest: ${r.short}`);
      for (const p of json.meshes.flatMap(m => m.primitives)) {
        const a = json.accessors[p.attributes.NORMAL], view = json.bufferViews[a.bufferView];
        for (let i = 0; i < a.count; i++) {
          const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * 12;
          const length = Math.hypot(bin.readFloatLE(offset), bin.readFloatLE(offset + 4), bin.readFloatLE(offset + 8));
          if (!Number.isFinite(length) || Math.abs(length - 1) > .005) throw new Error(`Invalid normal: ${r.short} vertex ${i}`);
        }
      }
    }
    data.push({ name: r.name, short: r.short, points, KB: +(bytes.length / 1024).toFixed(2), dimensions: dimensions.map(v => +v.toFixed(4)).join(' × '), textures: json.images?.length || 0, bad });
    if (bad) throw new Error(`Budget/size/material validation failed: ${JSON.stringify(data.at(-1))}`);
  }
  console.table(data.map(({ short, ...d }) => d));
  console.log(JSON.stringify({ models: data.length, points: [Math.min(...data.map(d => d.points)), Math.max(...data.map(d => d.points))], KB: [Math.min(...data.map(d => d.KB)), Math.max(...data.map(d => d.KB))], distinctTextureImages: hashes.size, allPassed: data.every(d => !d.bad) }));
} else throw new Error(`Unknown command ${command}`);
