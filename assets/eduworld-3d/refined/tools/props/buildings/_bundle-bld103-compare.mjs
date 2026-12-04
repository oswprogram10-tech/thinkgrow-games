// Run the supplied viewer once, then pair originals/refinements in adjacent cells.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const output = `${scratch}/oc/runs/bld103/cmp.png`;
const rows = readFileSync(`${scratch}/oc/runs/bld103/list.tsv`, 'utf8').trim().split('\n').map((s) => s.split('\t'));
const args = [output];
for (const [, short, path, name, , , height] of rows) {
  // The 12 m hipped roofs are cropped by the example's fixed camera distance.
  const view = +height > 10 ? '@25.8@5.5' : '@20.4@4.8';
  args.push(`${name} 원본${view}=orig-bld/${short}.glb`);
  args.push(`${name} 개선${view}=${root}/${path.split('/').at(-1)}`);
}
const result = spawnSync(process.execPath, ['ev.cjs', ...args], { cwd: `${scratch}/refine`, stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
const input = readFileSync(output), cells = [];
for (let model = 0; model < 4; model++) for (let view = 0; view < 2; view++) {
  for (let improved = 0; improved < 2; improved++) {
    const tile = await sharp(input).extract({ left: view * 480, top: (model * 2 + improved) * 380, width: 480, height: 380 }).png().toBuffer();
    cells.push({ input: tile, left: improved * 480, top: (model * 2 + view) * 380 });
  }
}
const png = await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer();
writeFileSync(output, png);
console.log(output);
