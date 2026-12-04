import { spawnSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld038`, refine = `${scratch}/refine`;
const output = `${run}/cmp.png`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const items = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').flatMap((line) => {
  const [, short, library, name] = line.split('\t');
  return [`${name} 원본@20.8@1.42=orig-bld/${short}.glb`,
    `${name} 개선@20.8@1.42=${refined}/${library.split('/').at(-1)}`];
});
if (!existsSync(run)) throw new Error('Missing bld038 output directory');
const render = spawnSync(process.execPath, [`${refine}/ev.cjs`, output, ...items], {
  cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55], ['뒤', Math.PI + 0.7]]) },
});
if (render.status !== 0) process.exit(render.status || 1);
// Put each original immediately beside its refinement, for both views.
const source = readFileSync(output), composites = [];
for (let model = 0; model < 4; model++) {
  const y = model * 760;
  for (const [sx, sy, dx, dy] of [[0, y, 0, y], [0, y + 380, 480, y],
    [480, y, 0, y + 380], [480, y + 380, 480, y + 380]]) {
    composites.push({ input: await sharp(source).extract({ left: sx, top: sy, width: 480, height: 380 }).png().toBuffer(), left: dx, top: dy });
  }
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(composites).png().toFile(output);
console.log(output);
