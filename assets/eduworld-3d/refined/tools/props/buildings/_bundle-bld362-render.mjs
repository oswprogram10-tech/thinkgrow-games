import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld362';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = rows.flatMap(([, short, file, name]) => [
  `${name} 원본@14.3@2.07=orig-bld/${short}.glb`,
  `${name} 개선@14.3@2.07=${join(refined, basename(file))}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', join(run, 'cmp.png'), ...args], { cwd: scratch, stdio: 'inherit' });
if (result.status !== 0) throw Error(`Comparison renderer failed: ${result.status}`);
console.log(join(run, 'cmp.png'));
