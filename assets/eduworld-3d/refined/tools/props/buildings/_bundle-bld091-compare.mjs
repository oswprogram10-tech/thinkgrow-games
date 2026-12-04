// Reproduce the required game-loader render, then pair original/refined fronts
// and original/refined backs horizontally for easier visual review.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { SHORTS } from './_bundle-bld091-source.mjs';

const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const out = SCRATCH + '/oc/runs/bld091/cmp.png';
const names = ['생선가게 A', '생선가게 B', '해산물 전문점 A', '해산물 전문점 B'];
if (!process.argv.includes('--layout-only')) {
  const items = SHORTS.flatMap((short, i) => [
    `${names[i]} 원본@11.6@2.29=orig-bld/${short}.glb`,
    `${names[i]} 개선@11.6@2.29=${fileURLToPath(new URL('../../../ew3d-' + short + '.glb', import.meta.url))}`,
  ]);
  const result = spawnSync(process.execPath, ['ev.cjs', out, ...items], {
    cwd: SCRATCH + '/refine', stdio: 'inherit', env: { ...process.env, VIEWS: '' },
  });
  if (result.status !== 0) throw Error('Comparison render failed');
}
// --layout-only accepts a fresh, unarranged ev.cjs render.
sharp.concurrency(1);
const input = readFileSync(out), cells = [];
const meta = await sharp(input).metadata();
if (meta.width !== 960 || meta.height !== 3040) throw Error('Unexpected comparison dimensions');
// Measured in the viewer's Chromium: 360 px image + 18 px Korean label line.
// Its 380 px row allowance leaves 16 unused pixels at the image's end.
const cellHeight = 378, buildingHeight = cellHeight * 2;
for (let i = 0; i < 4; i++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const buffer = await sharp(input).extract({ left: view * 480, top: i * buildingHeight + version * cellHeight,
    width: 480, height: cellHeight }).toBuffer();
  cells.push({ input: buffer, left: version * 480, top: i * buildingHeight + view * cellHeight });
}
await sharp({ create: { width: 960, height: buildingHeight * 4, channels: 3, background: '#e6e5d9' } })
  .composite(cells).png().toFile(out);
console.log(out);
