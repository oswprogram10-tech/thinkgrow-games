// Render with the supplied game viewer, then place each original directly
// beside its refinement for both the front and rear views.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = scratch + '/oc/runs/bld138', refine = scratch + '/refine';
const output = run + '/cmp.png';
const rows = readFileSync(run + '/list.tsv', 'utf8').trim().split('\n').map((line) => line.split('\t'));
const items = rows.flatMap((r) => [`${r[3]} 원본@15.3@2.19=orig-bld/${r[1]}.glb`,
  `${r[3]} 개선@15.3@2.19=/home/user/thinkgrow-games/assets/eduworld-3d/refined/${r[2].split('/').at(-1)}`]);
const result = spawnSync(process.execPath, ['ev.cjs', output, ...items], {
  cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55], ['뒤', Math.PI + 0.7]]) },
});
if (result.status !== 0) throw Error(`bld138 comparison renderer failed: ${result.status}`);
const bytes = readFileSync(output), tiles = [];
for (let model = 0; model < rows.length; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const input = await sharp(bytes).extract({ left: view * 480, top: (model * 2 + version) * 380, width: 480, height: 380 }).toBuffer();
  tiles.push({ input, left: version * 480, top: (model * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: rows.length * 760, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(output);
console.log(output);
