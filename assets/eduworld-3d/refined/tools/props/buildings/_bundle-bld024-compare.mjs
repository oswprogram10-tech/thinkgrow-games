// Use the provided game-light renderer sequentially, then place its unchanged
// front and rear views in four columns: original, refined, original, refined.
// Only the requested cmp.png is written; intermediate PNGs remain in memory.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const root = scratch + 'refine', output = scratch + 'oc/runs/bld024/cmp.png';
const names = ['알루미늄 제련소', '구리 정련 공장', '알루미늄 압출 공장', '동선 인발 공장'];
const items = names.flatMap((name, i) => {
  const short = `fac-mf-0${11 + i}-v1`;
  return [`${name} 원본@20.4@1.74=orig-bld/${short}.glb`, `${name} 개선@20.4@1.74=${fileURLToPath(new URL(`../../../ew3d-${short}.glb`, import.meta.url))}`];
});
function render(view) {
  const run = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: root, env: { ...process.env, VIEWS: JSON.stringify([view]) }, stdio: 'inherit' });
  if (run.status !== 0) throw new Error(`Comparison renderer exited ${run.status}`);
  return readFileSync(output);
}
const front = render(['앞', .55]), back = render(['뒤', Math.PI + .7]);
const { width, height } = await sharp(front).metadata();
const combined = await sharp({ create: { width: width * 2, height, channels: 3, background: '#e6e5d9' } })
  .composite([{ input: front, left: 0, top: 0 }, { input: back, left: width, top: 0 }]).png().toBuffer();
await sharp(combined).toFile(output);
console.log(`Final comparison: ${output} (${width * 2} x ${height})`);
