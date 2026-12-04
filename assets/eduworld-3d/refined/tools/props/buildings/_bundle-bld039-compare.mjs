import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { NAMES } from './_bundle-bld039-art.mjs';
import { SHORTS } from './_bundle-bld039-source.mjs';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const out = root + 'oc/runs/bld039/cmp.png';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const args = SHORTS.flatMap((short, i) => [
  `${NAMES[i]} 원본@14.6@1.79=orig-bld/${short}.glb`,
  `${NAMES[i]} 개선@14.6@1.79=${refined}ew3d-${short}.glb`,
]);
const run = spawnSync(process.execPath, ['ev.cjs', out, ...args], { cwd: root + 'refine', stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55], ['뒤', Math.PI + 0.7]]) } });
if (run.status !== 0) process.exit(run.status || 1);
// The supplied renderer groups front/back by model. Transpose each 2x2 block
// so original/refined occupy the left/right columns for the same camera.
const input = readFileSync(out), tiles = [];
for (let model = 0; model < 4; model++) for (let variant = 0; variant < 2; variant++) for (let view = 0; view < 2; view++) {
  const tile = await sharp(input).extract({ left: view * 480, top: (model * 2 + variant) * 380, width: 480, height: 380 }).toBuffer();
  tiles.push({ input: tile, left: variant * 480, top: (model * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(out);
console.log(out);
