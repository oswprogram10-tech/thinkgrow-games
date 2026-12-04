// Bundle-only review utility: verifies final budgets, then presents each original/refined view side by side.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld070';
const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const R = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function verify(row) {
  const file = join(R, basename(row.path)), b = readFileSync(file);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const position = j.meshes.flatMap((m) => m.primitives.map((p) => j.accessors[p.attributes.POSITION]));
  const points = position.reduce((sum, p) => sum + p.count, 0), kb = statSync(file).size / 1024;
  const min = [0, 1, 2].map((k) => Math.min(...position.map((p) => p.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...position.map((p) => p.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const expected = [row.w, row.d, row.h];
  if (points > 10000 || kb > 450 || (j.textures?.length || 0) > 6) throw Error('Budget exceeded: ' + row.short);
  if (size.some((v, i) => Math.abs(v - expected[i]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) {
    throw Error(`Bounds differ: ${row.short} ${JSON.stringify({ size, expected, min, max })}`);
  }
  console.log(`${row.short}: ${kb.toFixed(1)} KB; ${points} points; ${j.textures.length} textures; ${size.map((v) => v.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(3)}`);
}

for (const row of rows) verify(row);
if (process.argv.includes('--render')) {
  const out = join(RUN, 'cmp.png');
  const args = rows.flatMap((r) => {
    const distance = r.short.includes('-b-') ? 12.6 : 10.1;
    return [`${r.name} 원본@${distance}@2.29=orig-bld/${r.short}.glb`, `${r.name} 개선@${distance}@2.29=${join(R, basename(r.path))}`];
  });
  const p = spawnSync(process.execPath, [join(REFINE, 'ev.cjs'), out, ...args], { cwd: REFINE, stdio: 'inherit', env: { ...process.env, VIEWS: '[["앞",0.55],["뒤",3.8415926535897933]]' } });
  if (p.status !== 0) process.exit(p.status || 1);
  const png = readFileSync(out), composite = [], cellHeight = 378;
  // ev.cjs draws front/back in adjacent columns. Reorder its cells to original/refined columns.
  for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let refined = 0; refined < 2; refined++) {
    const input = await sharp(png).extract({ left: view * 480, top: (model * 2 + refined) * cellHeight, width: 480, height: cellHeight }).png().toBuffer();
    composite.push({ input, left: refined * 480, top: (model * 2 + view) * cellHeight });
  }
  writeFileSync(out, await sharp({ create: { width: 960, height: rows.length * 2 * cellHeight, channels: 3, background: '#e6e5d9' } }).composite(composite).png().toBuffer());
  console.log('Comparison:', out);
}
