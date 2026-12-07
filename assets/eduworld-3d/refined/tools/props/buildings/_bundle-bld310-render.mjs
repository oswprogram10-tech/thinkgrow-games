import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld310';
const work = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const out = `${run}/cmp.png`, args = [];
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(s => s.split('\t'));
for (const [, short, path, name] of rows) {
  args.push(`${name} 원본@19.2@1.64=orig-bld/${short}.glb`);
  args.push(`${name} 개선@19.2@1.64=${refined}/${basename(path)}`);
}
const result = spawnSync(process.execPath, ['ev.cjs', out, ...args], { cwd: work, encoding: 'utf8', timeout: 120000 });
if (result.stdout) console.log(result.stdout);
if (result.status !== 0) throw Error(result.stderr || result.error?.message || 'Comparison render failed');
// ev.cjs emits front/back pairs by model. Reorder cells so each original is
// directly beside its corresponding refinement, preserving all front/back views.
const input = readFileSync(out), composite = [], order = [];
for (let i = 0; i < rows.length; i++) order.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 3);
for (let dest = 0; dest < order.length; dest++) {
  const source = order[dest];
  const tile = await sharp(input).extract({ left: source % 2 * 480, top: Math.floor(source / 2) * 380, width: 480, height: 380 }).png().toBuffer();
  composite.push({ input: tile, left: dest % 2 * 480, top: Math.floor(dest / 2) * 380 });
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(composite).png().toFile(out);
console.log(`Final comparison: ${out} (original left / refined right; front then back)`);
