import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${scratch}/oc/runs/bld427/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = rows.flatMap(([, short, path, name]) => [
  `${name} 원본@13.3@2.33=orig-bld/${short}.glb`,
  `${name} 개선@13.3@2.33=${refined}/${path.split('/').pop()}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', `${scratch}/oc/runs/bld427/cmp.png`, ...args], {
  cwd: `${scratch}/refine`, stdio: 'inherit', env: process.env,
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
