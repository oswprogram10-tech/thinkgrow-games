import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { SCRATCH } from './_bundle-prp160-source.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${SCRATCH}/oc/runs/prp160/list.tsv`, 'utf8').trim().split('\n').map((l) => l.split('\t'));
const args = [`${SCRATCH}/refine/ev.cjs`, `${SCRATCH}/oc/runs/prp160/cmp.png`];
for (const [, short, library, name] of rows) {
  args.push(`${name} 원본@4.2@0.84=orig-bld/${short}.glb`, `${name} 개선@4.2@0.84=${root}${basename(library)}`);
}
const mode = process.argv[2] || 'front';
const env = { ...process.env };
if (mode === 'front') env.VIEWS = JSON.stringify([['앞', 0.55]]);
else if (mode === 'back') env.VIEWS = JSON.stringify([['뒤', Math.PI + 0.7]]);
else delete env.VIEWS;
const result = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, env, stdio: 'inherit' });
if (result.status !== 0) throw new Error(`Comparison render failed: ${result.status}`);
console.log(`Comparison (${mode}): ${SCRATCH}/oc/runs/prp160/cmp.png`);
