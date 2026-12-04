// Run the supplied game-light viewer once, then arrange matching original and
// refined views beside one another. This writes only this bundle's cmp.png.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const run = scratch + 'oc/runs/bld118/', refine = scratch + 'refine/';
const R = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const rows = readFileSync(run + 'list.tsv', 'utf8').trim().split('\n').map((line) => line.split('\t'));
const args = rows.flatMap(([, short, path, name, , , height]) => {
  // A slightly wider matched camera keeps the B roof ridge inside the image.
  const camera = Number(height) > 4 ? '11.7@2.6' : '10.1@2.29';
  return [
    `${name} 원본@${camera}=orig-bld/${short}.glb`,
    `${name} 개선@${camera}=${R + basename(path)}`,
  ];
});
const child = spawnSync(process.execPath, ['ev.cjs', run + 'cmp.png', ...args], {
  cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: '[["앞",0.55],["뒤",3.8415926535897933]]' },
});
if (child.status !== 0) throw Error('bld118 viewer failed: ' + child.status);
const input = readFileSync(run + 'cmp.png'), cells = [];
for (let building = 0; building < rows.length; building++) {
  for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
    // ev.html uses a 360 px image and a 16 px caption. Its screenshot viewport
    // has a 380 px row allowance, so use the actual 376 px DOM cell stride.
    const image = await sharp(input).extract({ left: view * 480, top: (building * 2 + version) * 376, width: 480, height: 376 }).toBuffer();
    cells.push({ input: image, left: version * 480, top: (building * 2 + view) * 380 });
  }
}
await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toFile(run + 'cmp.png');
console.log(run + 'cmp.png');
