import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { spawnSync } from 'node:child_process';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const rows = readFileSync(`${scratch}/oc/runs/prp142/list.tsv`, 'utf8').trim().split('\n').map(l => l.split('\t'));
const mode = process.argv[2];
if (mode === 'build') {
  for (const [id] of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', id], { cwd: `${refined}/tools`, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (mode === 'render' || mode === 'back') {
  const image = mode === 'render' ? 'cmp.png' : 'cmp-back.png';
  const items = rows.flatMap(([, short, library, name]) => [`${name} 원본@6.3@0.67=orig-bld/${short}.glb`, `${name} 개선@6.3@0.67=${refined}/${basename(library)}`]);
  const result = spawnSync(process.execPath, ['ev.cjs', `${scratch}/oc/runs/prp142/${image}`, ...items], {
    cwd: `${scratch}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify([[mode === 'render' ? '앞' : '뒤', mode === 'render' ? 0.55 : Math.PI + 0.7]]) },
  });
  process.exit(result.status || 0);
} else {
  throw Error('Use build, render or back');
}
