// Bounded, sequential build/render and GLB budget verification for nat009 only.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat009`, viewer = `${scratch}/refine`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [command = 'audit', ...numbers] = process.argv.slice(2);
const selected = numbers.length ? numbers.map(n => rows[Number(n) - 1]) : rows;
if (selected.some(r => !r)) throw Error('Invalid 1-based row selection.');
function execute(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Command failed: ${args.join(' ')}`);
}
function parse(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  return { data, json, bin: data.subarray(28 + length) };
}
if (command === 'build') {
  for (const row of selected) execute(['build.mjs', '--asset', row.id], tools);
} else if (command === 'render' || command === 'render-back') {
  // Six different species, including ribbon, broad-leaf, blue and fine rushes.
  const examples = numbers.length ? selected : [rows[1], rows[10], rows[13], rows[16], rows[21], rows[23]];
  if (examples.length > 6) throw Error('Render at most six original/refined pairs.');
  const args = ['ev.cjs', `${run}/cmp.png`];
  for (const row of examples) {
    const distance = Math.max(.90, row.h * 2.65, row.w * 2.20);
    const label = row.name.replace(' · ', ' '), target = (row.h * .43).toFixed(3);
    args.push(`${label} 원본@${distance}@${target}=orig-bld/${row.short}.glb`);
    args.push(`${label} 개선@${distance}@${target}=${refined}/${basename(row.path)}`);
  }
  execute(args, viewer, { ...process.env, VIEWS: command === 'render-back' ? '[["뒤",3.84]]' : '[["앞",0.55]]' });
} else if (command === 'audit' || command === 'originals') {
  const reports = [], textureHashes = new Set();
  for (const row of selected) {
    const file = command === 'originals' ? `${viewer}/orig-bld/${row.short}.glb` : `${refined}/${basename(row.path)}`;
    const { data, json, bin } = parse(file);
    const positionAccessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positionAccessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positionAccessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positionAccessors.map(a => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const errors = dimensions.map((v, k) => Math.abs(v - [row.w, row.d, row.h][k]));
    const textures = [];
    for (const image of json.images ?? []) {
      const view = json.bufferViews[image.bufferView];
      const bytes = bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      textures.push({ width: meta.width, height: meta.height, alpha: meta.hasAlpha });
      textureHashes.add(createHash('sha256').update(bytes).digest('hex'));
    }
    const materialsOpaque = json.materials.every(m => (m.alphaMode ?? 'OPAQUE') === 'OPAQUE' && (m.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) === 1);
    const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6 && Math.abs(min[1]) < 1e-6;
    const ok = points <= 2500 && data.length <= 120 * 1024 && errors.every(v => v < 1e-6) && centered && textures.length <= 4 && textures.every(t => !t.alpha && t.width >= 128 && t.width <= 256 && t.height >= 128 && t.height <= 256) && materialsOpaque;
    reports.push({ short: row.short, points, KB: +(data.length / 1024).toFixed(2), dimensions: dimensions.map(v => +v.toFixed(7)), centered, textures, opaque: materialsOpaque, ok });
    if (command === 'originals') console.log(JSON.stringify({ short: row.short, points, materials: json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })) }));
    else console.log(JSON.stringify(reports.at(-1)));
  }
  console.log(JSON.stringify({ count: reports.length, points: [Math.min(...reports.map(r => r.points)), Math.max(...reports.map(r => r.points))], KB: [Math.min(...reports.map(r => r.KB)), Math.max(...reports.map(r => r.KB))], uniqueTextures: textureHashes.size, allPass: reports.every(r => r.ok) }));
  if (command === 'audit' && reports.some(r => !r.ok)) process.exitCode = 1;
} else {
  throw Error(`Unknown nat009 command: ${command}`);
}
