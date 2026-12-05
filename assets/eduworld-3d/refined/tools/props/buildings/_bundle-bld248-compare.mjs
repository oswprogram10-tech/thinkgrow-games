import { readFileSync } from 'node:fs';
import sharp from 'sharp';

// Reorder ev.cjs's front/back pairs into original/refined pairs without changing any rendered pixels.
const path = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld248/cmp.png';
const input = readFileSync(path), meta = await sharp(input).metadata();
if (meta.width !== 960 || meta.height !== 3040) throw new Error(`Unexpected comparison size: ${meta.width}x${meta.height}`);
const tiles = [];
for (let model = 0; model < 4; model++) for (let slot = 0; slot < 4; slot++) {
  const source = model * 4 + [0, 2, 1, 3][slot], dest = model * 4 + slot;
  tiles.push({ input: await sharp(input).extract({ left: source % 2 * 480, top: Math.floor(source / 2) * 380, width: 480, height: 380 }).png().toBuffer(),
    left: dest % 2 * 480, top: Math.floor(dest / 2) * 380 });
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(path);
console.log(`Final original/refined comparison: ${path} (960 x 3040; front and back for all four models)`);
