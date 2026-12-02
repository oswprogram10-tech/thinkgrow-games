// Run the supplied viewer, then arrange original/refined pairs in adjacent columns.
// Only the bundle's requested cmp.png is written.
import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const output = scratch + 'oc/runs/prp287/cmp.png';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const items = [];
for (let i = 1; i <= 3; i++) {
  const short = 'prop-edu-moonphases-' + String(i).padStart(3, '0');
  items.push(`달의 위상 회전 모형 ${String(i).padStart(3, '0')} 원본@2.4@0.54=orig-bld/${short}.glb`);
  items.push(`달의 위상 회전 모형 ${String(i).padStart(3, '0')} 개선@2.4@0.54=${refined}ew3d-${short}-v1.glb`);
}
const env = { ...process.env };
delete env.VIEWS;
const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: scratch + 'refine', env, stdio: 'inherit' });
if (result.status !== 0) throw new Error(`Viewer failed: ${result.status}`);
const input = await readFile(output), composites = [];
for (let model = 0; model < 3; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const tile = await sharp(input).extract({ left: view * 480, top: (model * 2 + version) * 380, width: 480, height: 380 }).toBuffer();
  composites.push({ input: tile, left: version * 480, top: (model * 2 + view) * 380 });
}
await writeFile(output, await sharp({ create: { width: 960, height: 2280, channels: 3, background: '#e6e5d9' } }).composite(composites).png().toBuffer());
console.log(output);
