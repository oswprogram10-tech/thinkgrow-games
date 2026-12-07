import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const file = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp316/cmp.png';
const input = readFileSync(file), meta = await sharp(input).metadata();
assert.equal(meta.width, 960);
assert.equal(meta.height, 2280);
// ev.cjs emits [original front/back], then [refined front/back]. Place each
// original immediately beside its refined counterpart, retaining both views.
const order = [0, 2, 1, 3, 4, 6, 5, 7, 8, 10, 9, 11], cells = [];
for (let target = 0; target < order.length; target++) {
  const source = order[target];
  const tile = await sharp(input).extract({ left: (source % 2) * 480, top: Math.floor(source / 2) * 380, width: 480, height: 380 }).png().toBuffer();
  cells.push({ input: tile, left: (target % 2) * 480, top: Math.floor(target / 2) * 380 });
}
await sharp({ create: { width: 960, height: 2280, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toFile(file);
console.log(`Final comparison: ${file} (six adjacent original/refined pairs, front and back).`);
