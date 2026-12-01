import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(root, 'oc/runs/prp025');
const viewer = path.join(root, 'refine');
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t'));
const args = rows.flatMap(([, short, file, name]) => [
  `${name} 원본@9.5@1.26=orig-bld/${short}.glb`,
  `${name} 개선@9.5@1.26=${path.join(refined, path.basename(file))}`,
]);
const back = process.argv.includes('--back');
const result = spawnSync(process.execPath, ['ev.cjs', path.join(run, 'cmp.png'), ...args], {
  cwd: viewer,
  env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]]) },
  stdio: 'inherit',
});
if (result.status !== 0) throw Error('Comparison render failed: ' + result.status);
console.log(`Rendered all six original/refined pairs, ${back ? 'back' : 'front'}: ${path.join(run, 'cmp.png')}`);
