import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = SCRATCH + '/oc/runs/prp049';
const rows = readFileSync(RUN + '/list.tsv', 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] ?? 'audit';
const run = (args, cwd, env = {}) => {
  const p = spawnSync(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (p.status !== 0) throw Error('Failed: node ' + args.join(' '));
};
if (mode === 'build') {
  for (const row of rows) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render' || mode === 'back') {
  const pairs = rows.flatMap((r) => [
    `${r.name} 원본@2.4@0.45=orig-bld/${r.short}.glb`,
    `${r.name} 개선@2.4@0.45=${REFINED}/${basename(r.path)}`,
  ]);
  const views = mode === 'back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  run(['ev.cjs', RUN + (mode === 'back' ? '/cmp-back.png' : '/cmp.png'), ...pairs], SCRATCH + '/refine', { VIEWS: JSON.stringify(views) });
} else if (mode === 'audit') {
  const hashes = new Set();
  for (const row of rows) {
    const file = REFINED + '/' + basename(row.path), b = readFileSync(file), n = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + n)), bin = 28 + n;
    const primitives = j.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
    const mins = [0, 1, 2].map((k) => Math.min(...primitives.map((p) => j.accessors[p.attributes.POSITION].min[k])));
    const maxs = [0, 1, 2].map((k) => Math.max(...primitives.map((p) => j.accessors[p.attributes.POSITION].max[k])));
    const size = [maxs[0] - mins[0], maxs[2] - mins[2], maxs[1] - mins[1]], target = [row.w, row.d, row.h];
    const exact = size.every((v, k) => Math.abs(v - target[k]) < 1e-6);
    const centered = Math.abs(mins[0] + maxs[0]) < 1e-6 && Math.abs(mins[2] + maxs[2]) < 1e-6;
    const floor = Math.abs(mins[1]) < 1e-6;
    for (const im of j.images ?? []) {
      const v = j.bufferViews[im.bufferView];
      hashes.add(createHash('sha256').update(b.subarray(bin + v.byteOffset, bin + v.byteOffset + v.byteLength)).digest('hex'));
    }
    console.log(`${row.short}: ${(b.length / 1024).toFixed(1)} KB; ${points} points; ${(j.textures ?? []).length} textures; ${size.map((v) => v.toFixed(6)).join(' x ')} (catalog ${target.join(' x ')}); floor ${mins[1].toFixed(6)}; centered ${centered}; exact ${exact}`);
    if (statSync(file).size > 300000 || points > 6000 || (j.textures ?? []).length > 6 || !exact || !centered || !floor) process.exitCode = 1;
  }
  console.log('Unique embedded textures across the six models: ' + hashes.size);
} else throw Error('Expected build, render, back, or audit');
