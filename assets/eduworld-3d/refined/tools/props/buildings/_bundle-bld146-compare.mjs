// Run the supplied viewer once, then pair the original/refined front and rear views on each row.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const base = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = base + '/oc/runs/bld146', refine = base + '/refine';
const output = run + '/cmp.png';
const rows = readFileSync(run + '/list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
const args = [refine + '/ev.cjs', output];
for (const [, short, path, name] of rows) {
  args.push(`${name} 원본@12.4@2.07=orig-bld/${short}.glb`);
  args.push(`${name} 개선@12.4@2.07=/home/user/thinkgrow-games/assets/eduworld-3d/refined/${path.split('/').pop()}`);
}
const result = spawnSync(process.execPath, args, { cwd: refine, stdio: 'inherit', env: { ...process.env, VIEWS: '[["앞",0.55],["뒤",3.841592653589793]]' } });
if (result.status) process.exit(result.status);
const source = readFileSync(output), pieces = [];
// Four input cells per building: original front/rear then refined front/rear.
for (let i = 0; i < rows.length; i++) for (let view = 0; view < 2; view++) for (let variant = 0; variant < 2; variant++) {
  const image = await sharp(source).extract({ left: view * 480, top: (i * 2 + variant) * 380, width: 480, height: 380 }).png().toBuffer();
  pieces.push({ input: image, left: variant * 480, top: (i * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: 380 * rows.length * 2, channels: 3, background: '#e6e5d9' } }).composite(pieces).png().toFile(output);
console.log(output);
