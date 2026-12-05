import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const dir = `${scratch}/refine`, output = `${scratch}/oc/runs/bld356/cmp.png`;
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const models = [
  ['청소년도서관 A', 'bld-cct-l01-04-a-v1'],
  ['청소년도서관 B', 'bld-cct-l01-04-b-v1'],
  ['그림책도서관 B', 'bld-cct-l01-05-b-v1'],
];
const args = models.flatMap(([name, short]) => [
  `${name} 원본@14.1@2.07=orig-bld/${short}.glb`,
  `${name} 개선@14.1@2.07=${refined}/ew3d-${short}.glb`,
]);
execFileSync(process.execPath, ['ev.cjs', output, ...args], { cwd: dir, stdio: 'inherit' });
// Preserve ev's exact game lighting and cameras, arranging each original next to its refinement.
const image = await sharp(output).png().toBuffer(), cells = [];
for (let model = 0; model < models.length; model++) for (let view = 0; view < 2; view++) for (let variant = 0; variant < 2; variant++) {
  const buffer = await sharp(image).extract({ left: view*480, top: (model*2+variant)*380, width: 480, height: 380 }).png().toBuffer();
  cells.push({ input: buffer, left: variant*480, top: (model*2+view)*380 });
}
writeFileSync(output, await sharp({ create: { width: 960, height: 2280, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer());
console.log(output);
