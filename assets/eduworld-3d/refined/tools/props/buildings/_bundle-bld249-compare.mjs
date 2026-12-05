import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refine = `${scratch}/refine`, output = `${scratch}/oc/runs/bld249/cmp.png`;
const root = fileURLToPath(new URL('../../../', import.meta.url));
const names = ['항만 위험물 긴급 격리장', '항만 방사선 검색 포털', '항만 잠수 지원동', '선원 복지 회관'];
const items = names.flatMap((name, i) => {
  const short = `fac-mf-${157 + i}-v1`;
  return [`${name} 원본@16@1.74=orig-bld/${short}.glb`, `${name} 개선@16@1.74=${root}ew3d-${short}.glb`];
});
const env = { ...process.env };
delete env.VIEWS;
const render = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd: refine, env, stdio: 'inherit' });
if (render.error) throw render.error;
if (render.status !== 0) throw new Error(`bld249 comparison renderer exited ${render.status}`);

// Keep the requested renderer's pixels and labels; pair original/refined views in adjacent columns.
const bytes = readFileSync(output), cells = [];
for (let model = 0; model < 4; model++) for (const [target, source] of [0, 2, 1, 3].entries()) {
  const from = model * 4 + source, to = model * 4 + target;
  const input = await sharp(bytes).extract({ left: from % 2 * 480, top: Math.floor(from / 2) * 380, width: 480, height: 380 }).toBuffer();
  cells.push({ input, left: to % 2 * 480, top: Math.floor(to / 2) * 380 });
}
const comparison = await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer();
writeFileSync(output, comparison);
console.log(output);
