// Reorder ev.cjs's original-front/back, refined-front/back pairs so each
// original is immediately beside its refined version, preserving every view.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

const file = process.argv[2];
if (!file) throw Error('usage: node _bundle-bld108-compare.mjs <cmp.png>');
const source = await readFile(file);
const { width, height } = await sharp(source).metadata();
if (width !== 960 || height !== 2280) throw Error(`unexpected comparison size: ${width} x ${height}`);
const order = [0, 2, 1, 3, 4, 6, 5, 7, 8, 10, 9, 11], cells = [];
for (let i = 0; i < order.length; i++) {
  const j = order[i];
  cells.push({ input: await sharp(source).extract({ left: j % 2 * 480, top: Math.floor(j / 2) * 380, width: 480, height: 380 }).toBuffer(),
    left: i % 2 * 480, top: Math.floor(i / 2) * 380 });
}
await sharp({ create: { width, height, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toFile(file);
console.log('Comparison arranged: original left, refined right; front and rear for all three museums.');
