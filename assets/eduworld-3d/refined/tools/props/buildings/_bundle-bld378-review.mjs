import { spawnSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld378';
const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const output = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const models = [['04-a', '여행자 지원 A'], ['04-b', '여행자 지원 B'], ['05-a', '충전보관 A'], ['05-b', '충전보관 B']];
const args = models.flatMap(([s, name]) => {
  const camera = s.endsWith('b') ? '12.5@2.7' : '10.1@1.7';
  return [`${name} 원본@${camera}=orig-bld/bld-cct-t09-${s}-v1.glb`, `${name} 개선@${camera}=${output}/ew3d-bld-cct-t09-${s}-v1.glb`];
});
const result = spawnSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], { cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', .55], ['뒤', Math.PI + .7]]) } });
if (result.status !== 0) throw Error(`Render failed: ${result.status}`);
// Reorder the renderer's cells: each original is directly beside its own refinement.
const source = await readFile(`${run}/cmp.png`), layers = [];
for (let model = 0; model < 4; model++) for (let view = 0; view < 2; view++) for (let variant = 0; variant < 2; variant++) {
  const cell = model * 4 + variant * 2 + view;
  layers.push({ input: await sharp(source).extract({ left: cell % 2 * 480, top: Math.floor(cell / 2) * 378, width: 480, height: 378 }).toBuffer(), left: variant * 480, top: (model * 2 + view) * 380 });
}
await writeFile(`${run}/cmp.png`, await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toBuffer());
console.log(`Final comparison: ${run}/cmp.png`);
