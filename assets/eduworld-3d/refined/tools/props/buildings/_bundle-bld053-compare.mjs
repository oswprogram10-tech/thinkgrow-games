import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const output = `${scratch}/oc/runs/bld053/cmp.png`;
const names = ['예방접종 전용센터', '보건소 건강증진동', '보건지소', '공중보건 검사소'];
const args = names.flatMap((name, i) => {
  const short = `fac-mf-${205 + i}-v1`;
  return [`${name} 원본@11.1@1.49=orig-bld/${short}.glb`, `${name} 개선@11.1@1.49=${refined}ew3d-${short}.glb`];
});
const result = spawnSync(process.execPath, ['ev.cjs', output, ...args], {
  cwd: `${scratch}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55], ['뒤', Math.PI + 0.7]]) },
});
if (result.status) process.exit(result.status);
// Keep the required original/refined render, arranging matching views side by side.
const source = await sharp(output).raw().toBuffer({ resolveWithObject: true });
const cells = [];
for (let building = 0; building < 4; building++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const index = building * 4 + version * 2 + view;
  const input = await sharp(source.data, { raw: source.info }).extract({ left: index % 2 * 480, top: Math.floor(index / 2) * 380, width: 480, height: 380 }).png().toBuffer();
  cells.push({ input, left: version * 480, top: (building * 2 + view) * 380 });
}
const image = await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer();
await sharp(image).toFile(output);
console.log(output);
