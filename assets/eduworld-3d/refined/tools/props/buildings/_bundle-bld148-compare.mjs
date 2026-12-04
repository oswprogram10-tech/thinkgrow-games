import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(ROOT, 'oc/runs/bld148'), VIEW = join(ROOT, 'refine');
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n');
const street = process.argv.includes('--street');
const args = [];
for (const line of rows) {
  const [, short, path, name] = line.split('\t');
  args.push(`${name} 원본@14.3@${street ? 1.7 : 2.07}=orig-bld/${short}.glb`);
  args.push(`${name} 개선@14.3@${street ? 1.7 : 2.07}=${join(REFINED, basename(path))}`);
}
const result = spawnSync(process.execPath, ['ev.cjs', join(RUN, 'cmp.png'), ...args], {
  cwd: VIEW, stdio: 'inherit', env: { ...process.env, VIEWS: street ? '[["낮",0.2]]' : '' },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
