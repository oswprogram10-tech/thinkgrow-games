import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld300';
const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const output = resolve(run, 'cmp.png');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(resolve(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, library, name]) => [
  `${name} 원본@13.8@2.07=orig-bld/${short}.glb`,
  `${name} 개선@13.8@2.07=${resolve(refined, basename(library))}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], {
  cwd: refine, env: { ...process.env, VIEWS: JSON.stringify([['앞', .55], ['뒤', Math.PI + .7]]) }, stdio: 'inherit',
});
if (result.status !== 0) throw Error(`Comparison render failed: ${result.status}`);

// Keep ev.cjs's exact camera and lighting; put the matching views side by side.
const original = readFileSync(output), tiles = [];
for (let model = 0; model < rows.length; model++) {
  for (let view = 0; view < 2; view++) for (let variant = 0; variant < 2; variant++) {
    const input = await sharp(original).extract({ left: view * 480, top: model * 760 + variant * 380, width: 480, height: 380 }).png().toBuffer();
    tiles.push({ input, left: variant * 480, top: model * 760 + view * 380 });
  }
}
writeFileSync(output, await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toBuffer());
console.log(output);
