import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { buildingRow } from '../../build.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const out = join(scratch, 'oc/runs/bld308/cmp.png');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const shorts = ['bld-cct-t10-08-a-v1', 'bld-cct-t10-08-b-v1', 'bld-cct-t10-09-a-v1', 'bld-cct-t10-09-b-v1'];
const args = [join(viewer, 'ev.cjs'), out];
for (const short of shorts) {
  const row = buildingRow('model:ew3d-' + short);
  args.push(`${row.name} 원본@21.6@1.64=orig-bld/${short}.glb`,
    `${row.name} 개선@21.6@1.64=${join(refined, basename(row.path))}`);
}
// Exactly one viewer process. Keep its original lighting, cameras and labels.
const env = { ...process.env };
delete env.VIEWS;
execFileSync(process.execPath, args, { cwd: viewer, env, stdio: 'inherit', timeout: 60000 });

// Pair each view with its replacement: original left, refined right; front then back.
const png = readFileSync(out), cells = [];
for (let i = 0; i < shorts.length; i++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  const input = await sharp(png).extract({ left: view * 480, top: (i * 2 + version) * 380, width: 480, height: 380 }).toBuffer();
  cells.push({ input, left: version * 480, top: (i * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: shorts.length * 760, channels: 3, background: '#e6e5d9' } })
  .composite(cells).png().toFile(out);
console.log(`Comparison: ${out}`);
