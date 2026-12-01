// Run the supplied viewer sequentially, then put both sets of five side-by-side pairs in cmp.png.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const out = `${root}/oc/runs/prp111/cmp.png`;
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const entries = [
  ['interior-200-bar-stool-003-v1', '바 스툴 · 다단·모듈형'],
  ['interior-200-bar-stool-002-v1', '바 스툴 · 보강·분할형'],
  ['interior-200-sled-chair-001-v1', '썰매 프레임 의자 · 기본 균형형'],
  ['interior-200-sled-chair-003-v1', '썰매 프레임 의자 · 다단·모듈형'],
  ['interior-200-sled-chair-002-v1', '썰매 프레임 의자 · 보강·분할형'],
];
const args = entries.flatMap(([short, name]) => [
  `${name} 원본@2.4@0.5=orig-bld/${short}.glb`,
  `${name} 개선@2.4@0.5=${refined}/ew3d-${short}.glb`,
]);
const images = [];
for (const view of [['앞', 0.55], ['뒤', Math.PI + 0.7]]) {
  const result = spawnSync(process.execPath, ['ev.cjs', out, ...args], {
    cwd: `${root}/refine`, env: { ...process.env, VIEWS: JSON.stringify([view]) }, stdio: 'inherit',
  });
  if (result.status !== 0) throw Error(`Comparison render failed: ${view[0]}`);
  images.push(readFileSync(out));
}
const front = await sharp(images[0]).metadata(), back = await sharp(images[1]).metadata();
await sharp({ create: { width: front.width, height: front.height + back.height, channels: 3, background: '#e6e5d9' } })
  .composite([{ input: images[0], left: 0, top: 0 }, { input: images[1], left: 0, top: front.height }])
  .png().toFile(out);
console.log(`Final comparison: ${out} (${front.width} x ${front.height + back.height}; five original/refined front pairs, then five rear pairs)`);
