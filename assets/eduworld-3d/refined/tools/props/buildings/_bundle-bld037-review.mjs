import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const out = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld037/cmp.png';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
const items = [];
for (const n of [73, 74, 75, 76]) {
  const short = `fac-mf-0${n}-v1`, row = buildingRow(`model:ew3d-${short}`);
  items.push(`${row.name} 원본@20.4@1.96=orig-bld/${short}.glb`, `${row.name} 개선@20.4@1.96=${refined}${row.path.split('/').pop()}`);
}
if (!process.argv.includes('--layout-only')) {
  const env = { ...process.env }; delete env.VIEWS;
  execFileSync('node', ['ev.cjs', out, ...items], { cwd: refine, env, stdio: 'inherit', timeout: 120000 });
}
// Match each original to its refinement in the same row, for both camera views.
const input = readFileSync(out), composite = [];
for (let model = 0; model < 4; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const buffer = await sharp(input).extract({ left: view * 480, top: (model * 2 + version) * 380, width: 480, height: 380 }).png().toBuffer();
  composite.push({ input: buffer, left: version * 480, top: (model * 2 + view) * 380 });
}
writeFileSync(out, await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(composite).png().toBuffer());
console.log(out);
