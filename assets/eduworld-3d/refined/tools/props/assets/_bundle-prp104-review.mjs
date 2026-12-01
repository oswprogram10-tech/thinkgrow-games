import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import { SCRATCH } from './_bundle-prp104-source.mjs';

const rows = readFileSync(`${SCRATCH}/oc/runs/prp104/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name] = line.split('\t'); return { id, short, path, name };
});
const mode = process.argv[2] || 'front';
const selected = rows.filter(row => mode.startsWith('badge') ? row.short.includes('badge') : mode.startsWith('terrain') ? row.short.includes('backdrop') : true);
const args = [`${SCRATCH}/refine/ev.cjs`, `${SCRATCH}/oc/runs/prp104/cmp.png`];
for (const row of selected) {
  const badge = row.short.includes('badge'), distance = badge ? '.95' : '26.6', target = badge ? '.24' : '1.83';
  args.push(`${row.name} 원본@${distance}@${target}=${SCRATCH}/refine/orig-bld/${row.short}.glb`);
  args.push(`${row.name} 개선@${distance}@${target}=/home/user/thinkgrow-games/assets/eduworld-3d/refined/${basename(row.path)}`);
}
const back = mode.endsWith('back');
const env = { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]]) };
const child = spawnSync(process.execPath, args, { cwd: `${SCRATCH}/refine`, env, stdio: 'inherit' });
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
