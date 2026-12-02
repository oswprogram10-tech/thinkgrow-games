// Runs the supplied local renderer sequentially, writing only the requested
// comparison image. VIEWS can select a front-only or back-only comparison.
import { spawnSync } from 'node:child_process';
import { rows, ROOT, RUN, REFINED } from './_bundle-prp226-source.mjs';

const args = [`${ROOT}/refine/ev.cjs`, `${RUN}/cmp.png`];
for (const row of rows()) {
  const title = row.name.replace(' · 기본 역할·휴대형', ' · 001').replace(' · 활동·안내형', ' · 002');
  args.push(`${title} 원본@3.4@0.8=orig-bld/${row.short}.glb`, `${title} 개선@3.4@0.8=${REFINED}/${row.path.split('/').pop()}`);
}
const run = spawnSync(process.execPath, args, { cwd: `${ROOT}/refine`, stdio: 'inherit', env: process.env });
if (run.error) throw run.error;
process.exitCode = run.status || 0;
