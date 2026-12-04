// Render through the supplied game viewer, then align original/refined views in columns.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld198`;
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const models = [
  ['일반 서점 A', 'bld-cct-c11-01-a-v1'],
  ['독립서점 A', 'bld-cct-c11-02-a-v1'],
  ['독립서점 B', 'bld-cct-c11-02-b-v1'],
];
const args = models.flatMap(([name, short]) => [
  `${name} 원본@${short.includes('02-b') ? '12.7@2.7' : '10.7@2.29'}=orig-bld/${short}.glb`,
  `${name} 개선@${short.includes('02-b') ? '12.7@2.7' : '10.7@2.29'}=${refined}/ew3d-${short}.glb`,
]);
execFileSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], { cwd: `${scratch}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55], ['뒤', Math.PI + 0.7]]) } });
const image = readFileSync(`${run}/cmp.png`), composites = [];
const cellHeight = 378;
for (let group = 0; group < models.length; group++) {
  for (const [dest, src] of [0, 2, 1, 3].entries()) {
    const tile = group * 4 + src, destination = group * 4 + dest;
    composites.push({
      input: await sharp(image).extract({ left: tile % 2 * 480, top: Math.floor(tile / 2) * cellHeight, width: 480, height: cellHeight }).toBuffer(),
      left: destination % 2 * 480, top: Math.floor(destination / 2) * cellHeight,
    });
  }
}
await sharp({ create: { width: 960, height: cellHeight * 6, channels: 3, background: '#e6e5d9' } }).composite(composites).png().toFile(`${run}/cmp.png`);
console.log(`${run}/cmp.png`);
