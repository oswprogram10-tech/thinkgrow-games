import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld301`, refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const args = [];
for (const line of readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n')) {
  const [, short, path, name] = line.split('\t');
  args.push(`${name} 원본@14.7@2.07=orig-bld/${short}.glb`);
  args.push(`${name} 개선@14.7@2.07=${refined}/${basename(path)}`);
}
const result = spawnSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args],
  { cwd: `${scratch}/refine`, stdio: 'inherit' });
process.exit(result.status ?? 1);
