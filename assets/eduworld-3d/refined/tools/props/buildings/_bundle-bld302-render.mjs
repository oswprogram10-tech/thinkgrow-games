import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld302';
const cwd = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
const items = rows.flatMap(([, short, library, name]) => [
  `${name} 원본@14.7@2.07=orig-bld/${short}.glb`,
  `${name} 개선@14.7@2.07=${refined}${basename(library)}`,
]);
execFileSync(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...items], { cwd, stdio: 'inherit', env: process.env });
console.log(`Rendered all four originals and current refinements: ${run}/cmp.png`);
