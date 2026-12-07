import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/prp082'), viewer = join(scratch, 'refine');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@3.2@0.77=orig-bld/${short}.glb`,
  `${name} 개선@3.2@0.77=${join(refined, basename(path))}`,
]);
const back = process.argv.includes('--back');
const both = process.argv.includes('--both');
const views = both ? [['앞', .55], ['뒤', Math.PI + .7]] : [[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]];
const result = spawnSync(process.execPath, ['ev.cjs', join(run, 'cmp.png'), ...args], {
  cwd: viewer, env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit',
});
process.exit(result.status ?? 1);
