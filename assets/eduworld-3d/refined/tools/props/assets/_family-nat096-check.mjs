// Family-local sequential runner and independent exported-GLB budget checks.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat096`;
const VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: Number(w), d: Number(d), h: Number(h) };
});
function run(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}
function glb(path) {
  const data = readFileSync(path);
  if (data.toString('ascii', 0, 4) !== 'glTF') throw new Error(`Not GLB: ${path}`);
  const length = data.readUInt32LE(12), json = JSON.parse(data.toString('utf8', 20, 20 + length));
  return { data, json };
}
const selected = process.argv[3] ? process.argv[3].split(',').map(Number).map(n => rows[n - 1]) : rows;
if (selected.some(row => !row)) throw new Error('Invalid row number');
const command = process.argv[2] || 'check';
if (command === 'build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (command === 'compare' || command === 'gallery') {
  const items = [];
  for (const row of selected.slice(0, 6)) {
    if (command === 'compare') items.push(`${row.name} 원본@2.4@0.35=${VIEW}/orig-bld/${row.short}.glb`);
    items.push(`${row.name} 개선@2.4@0.35=${REFINED}/${basename(row.path)}`);
  }
  run(['ev.cjs', `${RUN}/cmp.png`, ...items], VIEW, command === 'compare' ? { VIEWS: JSON.stringify([['앞', 0.55]]) } : {});
} else if (command === 'check' || command === 'originals') {
  const summary = [];
  for (const row of selected) {
    const path = command === 'originals' ? `${VIEW}/orig-bld/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
    const { data, json } = glb(path);
    const pos = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = pos.reduce((s, a) => s + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...pos.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...pos.map(a => a.max[k])));
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const error = Math.max(...dims.map((v, i) => Math.abs(v - [row.w, row.d, row.h][i])));
    const images = [];
    for (const image of json.images || []) {
      if (image.bufferView === undefined) throw new Error(`External image: ${row.short}`);
      const view = json.bufferViews[image.bufferView];
      const offset = 20 + data.readUInt32LE(12) + 8 + (view.byteOffset || 0);
      const meta = await sharp(data.subarray(offset, offset + view.byteLength)).metadata();
      images.push({ width: meta.width, height: meta.height, channels: meta.channels });
    }
    if (command === 'check') {
      const wrapper = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
      if (wrapper !== "export { default } from './_family-nat096.mjs';\n") throw new Error(`Invalid wrapper: ${row.short}`);
      if (points > 3000 || data.length > 150 * 1024 || error > 0.00001 || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw new Error(`Budget or bounds failure: ${row.short}`);
      if (images.length > 4 || images.some(m => m.width < 128 || m.width > 256 || m.height < 128 || m.height > 256 || m.channels !== 3)) throw new Error(`Texture budget/opacity failure: ${row.short}`);
      if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Transparent material: ${row.short}`);
      const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
    }
    const record = { form: Number(row.short.match(/stump-(\d+)/)[1]), name: row.name, KB: +(statSync(path).size / 1024).toFixed(2), points, dimensions: dims.map(v => +v.toFixed(6)).join(' × '), images: images.map(m => `${m.width}x${m.height}`).join(',') };
    summary.push(record);
    console.log(JSON.stringify(record));
  }
  console.log(JSON.stringify({ count: summary.length, KB: [Math.min(...summary.map(r => r.KB)), Math.max(...summary.map(r => r.KB))], points: [Math.min(...summary.map(r => r.points)), Math.max(...summary.map(r => r.points))] }));
} else throw new Error(`Unknown command: ${command}`);
