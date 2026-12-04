// One comparison render at a time, using the supplied game-loader viewer.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/bld032'), refine = join(scratch, 'refine');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(l => l.split('\t'));
const args = [join(refine, 'ev.cjs'), join(run, 'cmp.png')];
for (const [, short, path, name] of rows) args.push(
  `${name} 원본@22.9@1.82=orig-bld/${short}.glb`,
  `${name} 개선@22.9@1.82=${join(refined, basename(path))}`,
);
const result = spawnSync(process.execPath, args, { cwd: refine, stdio: 'inherit' });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
