// Use the prescribed viewer unchanged, then put matching original/refined views side by side.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const cwd = `${scratch}/refine`, out = `${scratch}/oc/runs/bld030/cmp.png`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const names = ['전자부품 실장 공장', '광학 렌즈 제조동', '광섬유 인발 공장', '배터리 셀 제조 공장'];
const items = names.flatMap((name, i) => {
  const short = `fac-mf-0${45 + i}-v1`;
  return [`${name} 원본@17.7@2.48=orig-bld/${short}.glb`, `${name} 개선@17.7@2.48=${refined}ew3d-${short}.glb`];
});
const env = { ...process.env }; delete env.VIEWS;
execFileSync(process.execPath, ['ev.cjs', out, ...items], { cwd, env, stdio: 'inherit' });
const image = readFileSync(out), layers = [];
for (let building = 0; building < 4; building++) for (let view = 0; view < 2; view++) {
  for (let version = 0; version < 2; version++) {
    const input = await sharp(image).extract({ left: view * 480, top: (building * 2 + version) * 380, width: 480, height: 380 }).png().toBuffer();
    layers.push({ input, left: version * 480, top: (building * 2 + view) * 380 });
  }
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toFile(out);
console.log(`Final original/refined front-and-back comparison: ${out}`);
