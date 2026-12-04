// Use the supplied game renderer, then arrange each original immediately beside
// its refinement. The output retains both of the renderer's prescribed views.
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const refine = scratch + 'refine/', run = scratch + 'oc/runs/bld052/';
const output = run + 'cmp.png', root = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = [refine + 'ev.cjs', output];
for (const [, short, , name] of rows) {
  args.push(`${name} 원본@11.1@1.65=orig-bld/${short}.glb`, `${name} 개선@11.1@1.65=${root}ew3d-${short}.glb`);
}
const result = spawnSync(process.execPath, args, { cwd: refine, stdio: 'inherit' });
if (result.status !== 0) throw Error('Game comparison renderer failed');
const image = readFileSync(output), composites = [];
for (let model = 0; model < rows.length; model++) {
  for (let cell = 0; cell < 4; cell++) {
    const src = model * 4 + [0, 2, 1, 3][cell], dest = model * 4 + cell;
    const input = await sharp(image).extract({ left: src % 2 * 480, top: Math.floor(src / 2) * 380, width: 480, height: 380 }).png().toBuffer();
    composites.push({ input, left: dest % 2 * 480, top: Math.floor(dest / 2) * 380 });
  }
}
const png = await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(composites).png().toBuffer();
writeFileSync(output, png);
console.log(`Final original/refined pairs: ${output}`);
