import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import sharp from 'sharp';
import { rows, RUN, ORIGINALS, REFINED } from './_bundle-bld175-audit.mjs';

const refine = ORIGINALS.replace(/\/orig-bld$/, ''), output = `${RUN}/cmp.png`;
const args = rows().flatMap(row => [
  `${row.name} 원본@16.4@2.77=${ORIGINALS}/${row.short}.glb`,
  `${row.name} 개선@16.4@2.77=${REFINED}/${basename(row.path)}`,
]);
const result = spawnSync(process.execPath, ['ev.cjs', output, ...args], { cwd: refine, stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status || 1);
// Put each original beside its refined counterpart for both front and rear views.
const image = await sharp(output).png().toBuffer(), tiles = [];
for (let model = 0; model < 4; model++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
  tiles.push({ input: await sharp(image).extract({ left: view * 480, top: (model * 2 + version) * 380, width: 480, height: 380 }).png().toBuffer(),
    left: version * 480, top: (model * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(output);
console.log(output);
