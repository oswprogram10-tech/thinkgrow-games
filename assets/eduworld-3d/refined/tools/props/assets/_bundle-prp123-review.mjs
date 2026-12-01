import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(root, 'oc/runs/prp123'), viewer = path.join(root, 'refine');
const output = fileURLToPath(new URL('../../../', import.meta.url));
const mode = process.argv[2] || 'front', views = mode === 'back' ? [['뒤', Math.PI + .7]] : mode === 'both' ? [['앞', .55], ['뒤', Math.PI + .7]] : [['앞', .55]];
const items = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').flatMap(line => {
  const [, short, file, name] = line.split('\t');
  return [`${name} 원본@3.3@0.49=orig-bld/${short}.glb`, `${name} 개선@3.3@0.49=${path.join(output, path.basename(file))}`];
});
const result = spawnSync(process.execPath, ['ev.cjs', path.join(run, 'cmp.png'), ...items], { cwd: viewer, env: { ...process.env, VIEWS: JSON.stringify(views) }, stdio: 'inherit' });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
