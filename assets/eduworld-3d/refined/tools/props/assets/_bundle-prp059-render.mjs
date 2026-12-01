import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const rows = readFileSync(`${root}/oc/runs/prp059/list.tsv`, 'utf8').trim().split('\n').map((line) => line.split('\t'));
const args = ['ev.cjs', `${root}/oc/runs/prp059/cmp.png`];
for (const [, short, path, name] of rows) {
  args.push(`${name} 원본@2.5@0.43=orig-bld/${short}.glb`);
  args.push(`${name} 개선@2.5@0.43=/home/user/thinkgrow-games/assets/eduworld-3d/refined/${basename(path)}`);
}
const env = { ...process.env };
if (process.argv.includes('--front')) env.VIEWS = JSON.stringify([['앞', 0.55]]);
if (process.argv.includes('--back')) env.VIEWS = JSON.stringify([['뒤', Math.PI + 0.7]]);
const result = spawnSync(process.execPath, args, { cwd: `${root}/refine`, env, stdio: 'inherit' });
process.exitCode = result.status ?? 1;
