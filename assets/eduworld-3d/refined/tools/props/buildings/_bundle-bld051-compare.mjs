// Render once, then arrange original/refined front and original/refined rear.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const cwd = scratch + 'refine';
const output = scratch + 'oc/runs/bld051/cmp.png';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const names = ['삭도 케이블 정비동', '삭도 캐빈 보관고', '모노레일 분기기 점검소', '산악철도 제동시험 지원동'];
const items = names.flatMap((name, i) => {
  const short = `fac-mf-${427 + i}-v1`;
  return [`${name} 원본@13.6@1.54=orig-bld/${short}.glb`, `${name} 개선@13.6@1.54=${root}ew3d-${short}.glb`];
});
const rendered = spawnSync(process.execPath, ['ev.cjs', output, ...items], { cwd, encoding: 'utf8', timeout: 120000 });
if (rendered.status !== 0) throw new Error(rendered.error?.message || rendered.stderr || rendered.stdout || `Render exited ${rendered.status}`);
if (rendered.stdout) process.stdout.write(rendered.stdout);
const image = await sharp(output).toBuffer();
const tiles = [];
for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
  const refined = col % 2, rear = Math.floor(col / 2);
  const input = await sharp(image).extract({ left: rear * 480, top: (row * 2 + refined) * 380, width: 480, height: 380 }).toBuffer();
  tiles.push({ input, left: col * 480, top: row * 380 });
}
await sharp({ create: { width: 1920, height: 1520, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(output);
console.log(output);
