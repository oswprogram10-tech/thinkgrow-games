import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/prp020'), out = path.join(run, 'cmp.png');
const refined = path.resolve(import.meta.dirname, '../../..');
const frontOnly = process.argv.includes('--front');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = rows.flatMap(([, short, file, name]) => [
  `${name} 원본@9.5@1.27=orig-bld/${short}.glb`,
  `${name} 개선@9.5@1.27=${path.join(refined, path.basename(file))}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', out, ...args], { cwd: path.join(scratch, 'refine'), stdio: 'inherit', timeout: 120000, env: { ...process.env, VIEWS: frontOnly ? '[["앞",0.55]]' : '[["앞",0.55],["뒤",3.8415926535897933]]' } });
if (result.status !== 0) throw Error('Comparison render failed: ' + result.status);
// ev.cjs draws each object's front/back on one row. Reorder the resulting tiles so
// originals are in the left column and refinements are in the right, for both views.
const input = fs.readFileSync(out), cellH = 378, layers = [];
if (frontOnly) {
  const png = await sharp(input).extract({ left: 0, top: 0, width: 960, height: cellH * rows.length }).png().toBuffer();
  fs.writeFileSync(out, png);
  console.log(`Comparison: ${out} (original left, refined right; six front pairs)`);
  process.exit(0);
}
for (let i = 0; i < rows.length; i++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const tile = await sharp(input).extract({ left: view * 480, top: (i * 2 + version) * cellH, width: 480, height: cellH }).toBuffer();
  layers.push({ input: tile, left: version * 480, top: (i * 2 + view) * cellH });
}
const png = await sharp({ create: { width: 960, height: cellH * rows.length * 2, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toBuffer();
fs.writeFileSync(out, png);
console.log(`Comparison: ${out} (original left, refined right; front and back for all six props)`);
