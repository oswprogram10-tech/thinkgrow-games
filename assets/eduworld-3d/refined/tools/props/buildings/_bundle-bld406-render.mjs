import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const names = ['두꺼운 흙벽 주택', '그늘 중정 주택', '쌍 바람탑 주택', '연속 볼트 주택'];
const args = [`${scratch}/refine/ev.cjs`, `${scratch}/oc/runs/bld406/cmp.png`];
for (let i = 1; i <= 4; i++) {
  const short = `bld-res-rural-dry-00${i}-v1`;
  args.push(`${names[i - 1]} 원본@10.7@1.77=orig-bld/${short}.glb`, `${names[i - 1]} 개선@10.7@1.77=${refined}/ew3d-${short}.glb`);
}
const result = spawnSync(process.execPath, args, { cwd: `${scratch}/refine`, stdio: 'inherit' });
if (result.error) throw result.error;
process.exit(result.status ?? 1);
