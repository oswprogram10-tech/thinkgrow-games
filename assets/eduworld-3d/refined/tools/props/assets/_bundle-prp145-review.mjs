import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ORIGINAL } from './_bundle-prp145-surfaces.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/prp145');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
function execute(file, args, cwd, env = {}) {
  const r = spawnSync(process.execPath, [file, ...args], { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) throw Error(`${file} exited ${r.status}`);
}
function parse(file) {
  const b = fs.readFileSync(file), len = b.readUInt32LE(12);
  return { b, g: JSON.parse(b.subarray(20, 20 + len)), bin: b.subarray(28 + len) };
}
function colors(g, bin, p) {
  const a = g.accessors[p.attributes.COLOR_0], v = g.bufferViews[a.bufferView], channels = a.type === 'VEC4' ? 4 : 3;
  return Array.from({ length: a.count }, (_, j) => Array.from({ length: 3 }, (_, k) => bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + j * (v.byteStride || channels * 4) + k * 4)));
}
function audit() {
  for (const row of rows) {
    const file = path.join(refined, path.basename(row.library)), { b, g } = parse(file);
    const primitives = g.meshes.flatMap(m => m.primitives), counts = primitives.map(p => g.accessors[p.attributes.POSITION].count);
    const points = counts.reduce((a, n) => a + n, 0), textures = g.textures?.length || 0;
    const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => g.accessors[p.attributes.POSITION].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => g.accessors[p.attributes.POSITION].max[k])));
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], want = [row.w, row.d, row.h];
    const src = parse(path.join(scratch, 'refine/orig-bld', row.short + '.glb'));
    const sourceColors = colors(src.g, src.bin, src.g.meshes[0].primitives[0]);
    if (!sourceColors.some(c => c.every((v, i) => Math.abs(v - ORIGINAL[row.short][i]) < 1e-7))) throw Error('Original body colour mismatch: ' + row.short);
    const ok = points <= 10000 && b.length <= 450000 && textures <= 6 && got.every((v, i) => Math.abs(v - want[i]) < 0.00002) && Math.abs(min[1]) < 0.000001 && Math.abs(max[0] + min[0]) < 0.00002 && Math.abs(max[2] + min[2]) < 0.00002;
    console.log(`${row.short}: ${(b.length / 1024).toFixed(1)} KB (${b.length} bytes), ${points} points, ${textures} textures; ${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${want.join(' x ')}), floor ${min[1].toFixed(6)}; ${ok ? 'PASS' : 'FAIL'}`);
    if (!ok) throw Error('Budget or dimensions: ' + row.short);
  }
}
const action = process.argv[2] || 'audit';
if (action === 'build') for (const row of rows) execute('build.mjs', ['--asset', row.id], tools);
if (action === 'audit' || action === 'build') audit();
if (action === 'render') {
  const args = [path.join(run, 'cmp.png')];
  for (const row of rows) {
    args.push(`${row.name} 원본@8.5@0.83=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@8.5@0.83=${path.join(refined, path.basename(row.library))}`);
  }
  execute('ev.cjs', args, path.join(scratch, 'refine'));
  console.log(path.join(run, 'cmp.png'));
}
