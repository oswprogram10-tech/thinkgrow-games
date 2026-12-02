import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine'), output = join(scratch, 'oc/runs/prp310/cmp.png');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const items = ['001', '002', '003'].flatMap(variant => [
  `우주정거장 ${variant} 원본@2.7@0.42=orig-bld/prop-edu-stationmodule-${variant}.glb`,
  `우주정거장 ${variant} 개선@2.7@0.42=${join(refined, `ew3d-prop-edu-stationmodule-${variant}-v1.glb`)}`,
]);
const images = [];
// Each call completes before the next starts. Reuse the authorized cmp.png path;
// hold the first screenshot in memory and combine the two finished views there.
for (const view of [['앞', 0.55], ['뒤', Math.PI + 0.7]]) {
  const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], {
    cwd: viewer, env: { ...process.env, VIEWS: JSON.stringify([view]) }, stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`Comparison render exited ${result.status}`);
  images.push(readFileSync(output));
}
const metadata = await Promise.all(images.map(image => sharp(image).metadata()));
await sharp({ create: { width: metadata[0].width, height: metadata.reduce((sum, m) => sum + m.height, 0), channels: 3, background: '#e6e5d9' } })
  .composite(images.map((input, i) => ({ input, left: 0, top: i === 0 ? 0 : metadata[0].height })))
  .png().toFile(output);
console.log(`Front and back comparison: ${output}`);
