// Family-local sequential build/render runner and binary GLB budget audit.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat112`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2] || 'check';
const only = process.argv[3];
function run(args, cwd, env = process.env) {
  const child = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (child.status !== 0) throw new Error(`Command failed (${child.status}): ${args.join(' ')}`);
}
function parse(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67 || data.readUInt32LE(8) !== data.length) throw new Error(`Invalid GLB: ${file}`);
  const n = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + n).toString()), bin: data.subarray(28 + n) };
}

if (command === 'build') {
  for (const row of rows.filter((r) => !only || r.short.includes(only))) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (command === 'render') {
  // Six comparisons: one of each species plus the expanded umbrella crown.
  const selected = [rows[0], rows[1], rows[3], rows[5], rows[7], rows[9]];
  const items = selected.flatMap((row) => {
    const dist = Math.max(row.w * 2.10, row.d * 2.1, row.h * 2.05);
    const view = `@${dist.toFixed(3)}@${(row.h * 0.49).toFixed(3)}`;
    return [`${row.name} 원본${view}=${SCRATCH}/refine/orig-bld/${row.short}.glb`, `${row.name} 개선${view}=${REFINED}/${basename(row.path)}`];
  });
  run(['ev.cjs', `${RUN}/cmp.png`, ...items], `${SCRATCH}/refine`, { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) });
  console.log(`Final comparison: ${RUN}/cmp.png`);
} else if (command === 'check' || command === 'originals') {
  const source = command === 'originals';
  const results = [];
  let shared;
  for (const row of rows) {
    const file = source ? `${SCRATCH}/refine/orig-bld/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
    const { data, json: g, bin } = parse(file);
    const primitives = g.meshes.flatMap((m) => m.primitives);
    const positions = primitives.map((p) => g.accessors[p.attributes.POSITION]);
    const points = positions.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
    const sizes = [], hashes = [];
    for (const image of g.images || []) {
      const v = g.bufferViews[image.bufferView];
      const bytes = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const meta = await sharp(bytes).metadata();
      sizes.push(`${meta.width}x${meta.height}/${meta.channels}ch`);
      hashes.push(createHash('sha256').update(bytes).digest('hex'));
      if (!source && (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha)) throw new Error(`${row.short}: texture size/opacity failed`);
    }
    if (!source) {
      const exact = dimensions.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.000005);
      const centered = center.every((v) => Math.abs(v) < 0.000005);
      if (!exact || !centered || points > 6000 || data.length > 300 * 1024 || (g.textures || []).length > 4) throw new Error(`${row.short}: dimensions/budget failed`);
      if (g.materials.some((m) => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw new Error(`${row.short}: material alpha failed`);
      if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw new Error(`${row.short}: family textures differ`);
      shared = hashes;
      if (readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8') !== "export { default } from './_family-nat112.mjs';\n") throw new Error(`${row.short}: re-export is not exact`);
    }
    const result = { short: row.short, KB: +(data.length / 1024).toFixed(1), points, dimensions: dimensions.map((v) => +v.toFixed(4)), floor: +min[1].toFixed(6), center: [center[0], center[2]].map((v) => +v.toFixed(6)), textures: sizes };
    if (source) result.colors = g.materials.map((m) => ({ name: m.name, rgba: m.pbrMetallicRoughness?.baseColorFactor }));
    console.log(JSON.stringify(result));
    results.push(result);
  }
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map((r) => r.KB)), Math.max(...results.map((r) => r.KB))], points: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], sharedOpaqueTextures: !source && shared.length }));
} else throw new Error(`Unknown command: ${command}`);
