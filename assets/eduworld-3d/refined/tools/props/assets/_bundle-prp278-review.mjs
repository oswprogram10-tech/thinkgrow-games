// Render once, then arrange the viewer's front/back cells in comparison pairs.
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
import sharp from 'sharp';
import { SCRATCH, ROOT, rows } from './_bundle-prp278-source.mjs';

const out = `${SCRATCH}/oc/runs/prp278/cmp.png`;
const args = [out];
for (const row of rows()) args.push(
  `${row.name} 원본@2.7@0.04=orig-bld/${row.short}.glb`,
  `${row.name} 개선@2.7@0.04=${ROOT}/${basename(row.path)}`,
);
const run = spawnSync(process.execPath, ['ev.cjs', ...args], {
  cwd: `${SCRATCH}/refine`,
  env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55], ['뒤', Math.PI + 0.7]]) },
  encoding: 'utf8', stdio: 'pipe',
});
if (run.status !== 0) throw Error(run.stderr || run.stdout || `Renderer exit ${run.status}`);
if (run.stdout) console.log(run.stdout);
const source = await sharp(out).toBuffer(), width = 480;
const { data, info } = await sharp(source).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const edgeRuns = [];
let previous;
for (let y = 0; y < info.height; y++) {
  const offset = (y * info.width + 4) * info.channels;
  const floor = data[offset] > 240 && data[offset + 1] > 225;
  if (floor !== previous) edgeRuns.push([y, floor]);
  previous = floor;
}
const floorEnds = edgeRuns.filter(([y, floor]) => !floor && y > 100).map(([y]) => y);
const height = floorEnds.length > 1 ? floorEnds[1] - floorEnds[0] : 380;
console.log('Measured comparison cell height:', height);
for (let model = 0; model < 3; model++) {
  const medians = [];
  for (let variant = 0; variant < 2; variant++) {
    const values = [], top = (model * 2 + variant) * height;
    for (let y = top + 70; y < top + 320; y++) for (let x = 30; x < 450; x++) {
      const i = (y * info.width + x) * info.channels, r = data[i], g = data[i + 1], b = data[i + 2];
      if (r > 65 && r < 210 && g > r + 3 && b > r + 3 && Math.max(r, g, b) - Math.min(r, g, b) < 55) values.push((r + g + b) / 3);
    }
    values.sort((a, b) => a - b);
    medians.push(+(values[Math.floor(values.length / 2)] || 0).toFixed(1));
  }
  console.log('Metal median original/refined:', rows()[model].short, medians);
}
const order = [0, 2, 1, 3, 4, 6, 5, 7, 8, 10, 9, 11], tiles = [];
for (const [index, original] of order.entries()) tiles.push({
  input: await sharp(source).extract({ left: original % 2 * width, top: Math.floor(original / 2) * height, width, height }).toBuffer(),
  left: index % 2 * width, top: Math.floor(index / 2) * height,
});
await sharp({ create: { width: width * 2, height: height * 6, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(out);
console.log(out);
