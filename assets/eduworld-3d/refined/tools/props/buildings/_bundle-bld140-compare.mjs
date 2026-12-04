import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/bld140`, R = fileURLToPath(new URL('../../../', import.meta.url));
const out = `${run}/cmp.png`;
if (process.argv.includes('--inspect-dome')) {
  const raw = readFileSync(out);
  const detail = await sharp(raw).extract({ left: 480, top: 6 * 380, width: 480, height: 360 })
    .resize(1440, 1080).png().toBuffer();
  await sharp(detail).toFile(out);
  process.exit(0);
}
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => line.split('\t'));
const args = rows.flatMap(([, short, file, name]) => [
  `${name} 원본@15.2@2.14=orig-bld/${short}.glb`,
  `${name} 개선@15.2@2.14=${R}/${basename(file)}`,
]);
const result = spawnSync('node', ['ev.cjs', out, ...args], { cwd: `${scratch}/refine`, stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
// Put original/refined views beside each other: each pair has a front row and
// rear row, retaining all sixteen full-size cells produced by ev.cjs.
const raw = readFileSync(out), cells = [];
for (let i = 0; i < rows.length; i++) {
  for (let view = 0; view < 2; view++) for (let refined = 0; refined < 2; refined++) {
    cells.push({ input: await sharp(raw).extract({ left: view * 480, top: (i * 2 + refined) * 380,
      width: 480, height: 380 }).toBuffer(), left: refined * 480, top: (i * 2 + view) * 380 });
  }
}
await sharp({ create: { width: 960, height: rows.length * 760, channels: 3,
  background: '#e6e5d9' } }).composite(cells).png().toFile(out);
console.log(out);
