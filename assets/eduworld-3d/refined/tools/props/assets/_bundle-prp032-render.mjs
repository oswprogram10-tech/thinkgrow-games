import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp032';
const refine = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const output = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map((l) => l.split('\t'));
const args = rows.flatMap(([, short, path, name]) => [`${name} 원본@3.9@0.52=orig-bld/${short}.glb`, `${name} 개선@3.9@0.52=${join(output, basename(path))}`]);
const result = spawnSync(process.execPath, ['ev.cjs', join(run, 'cmp.png'), ...args], { cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: process.env.VIEWS || '[["앞",0.55]]' } });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
