import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = resolve(ROOT, 'oc/runs/bld435'), REFINE = resolve(ROOT, 'refine');
const REFINED = fileURLToPath(new URL('../../../', import.meta.url)), output = resolve(RUN, 'cmp.png');
const labels = ['ㄱ자 연결동', 'V자 연결동', 'Y자 연결동', '다중 날개형'];
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = rows.flatMap((row, i) => {
  const distance = [26, 26, 28, 30][i], targetY = [6.12, 6.12, 6.8, 7.5][i];
  return [`${labels[i]} 원본@${distance}@${targetY}=orig-bld/${row[1]}.glb`,
    `${labels[i]} 개선@${distance}@${targetY}=${resolve(REFINED, basename(row[2]))}`];
});
const images = [];
// Render one view at a time through the supplied game-loader viewer. Read each
// result into memory, then put original/refined fronts and backs on one row per
// apartment. Only the requested cmp.png is written, and tall roofs stay in view.
for (const view of [['앞', .55], ['뒤', Math.PI + .70]]) {
  const result = spawnSync(process.execPath, ['ev.cjs', output, ...args], {
    cwd: REFINE, env: { ...process.env, VIEWS: JSON.stringify([view]) }, stdio: 'inherit',
  });
  if (result.status !== 0) throw Error(`bld435 comparison render failed: ${result.status}`);
  images.push(readFileSync(output));
}
const meta = await sharp(images[0]).metadata();
await sharp({ create: { width: meta.width * 2, height: meta.height, channels: 3, background: '#e6e5d9' } })
  .composite(images.map((input, i) => ({ input, left: i * meta.width, top: 0 }))).png().toFile(output);
console.log(`Final originals/refined, front/back comparison: ${output}`);
