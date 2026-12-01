import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';
import { ROOT } from './_bundle-prp133-materials.mjs';

const rows = readFileSync(`${ROOT}/oc/runs/prp133/list.tsv`, 'utf8').trim().split('\n').map(s => s.split('\t'));
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const args = [`${ROOT}/refine/ev.cjs`, `${ROOT}/oc/runs/prp133/cmp.png`];
for (const [, short, path, name] of rows) {
  args.push(`${name} 원본@4.2@0.36=orig-bld/${short}.glb`);
  args.push(`${name} 개선@4.2@0.36=${refined}/${basename(path)}`);
}
execFileSync(process.execPath, args, { cwd: `${ROOT}/refine`, stdio: 'inherit',
  env: { ...process.env, VIEWS: process.argv.includes('--back') ? '[["뒤",3.841592653589793]]' : '[["앞",0.55]]' } });
console.log(`${ROOT}/oc/runs/prp133/cmp.png`);
