import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { SCRATCH, RUN, REFINED } from './_bundle-prp148-source.mjs';

const args = [];
for (const line of readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n')) {
  const [, short, path, name] = line.split('\t');
  args.push(`${name} 원본@7@0.77=orig-bld/${short}.glb`, `${name} 개선@7@0.77=${REFINED}/${basename(path)}`);
}
const out = process.argv[2] || `${RUN}/cmp.png`;
const run = spawnSync(process.execPath, ['ev.cjs', out, ...args], { cwd: `${SCRATCH}/refine`, stdio: 'inherit' });
if (run.status !== 0) process.exit(run.status || 1);
console.log(out);
