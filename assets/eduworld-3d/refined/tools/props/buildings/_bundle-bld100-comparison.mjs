import sharp from 'sharp';
import { pathToFileURL } from 'node:url';

// ev.cjs emits [original front, original back, refined front, refined back].
// Put matching views alongside one another without changing the rendered pixels.
export async function arrangeComparison(file) {
  const source = await sharp(file).png().toBuffer();
  const meta = await sharp(source).metadata();
  const cellW = 480, cellH = 380, modelCount = 4;
  if (meta.width !== cellW * 2 || meta.height !== cellH * modelCount * 2) {
    throw Error(`Unexpected comparison size: ${meta.width} x ${meta.height}`);
  }
  const layers = [];
  for (let model = 0; model < modelCount; model++) {
    for (const [slot, originalSlot] of [0, 2, 1, 3].entries()) {
      const from = model * 4 + originalSlot, to = model * 4 + slot;
      const input = await sharp(source).extract({
        left: from % 2 * cellW, top: Math.floor(from / 2) * cellH,
        width: cellW, height: cellH,
      }).png().toBuffer();
      layers.push({ input, left: to % 2 * cellW, top: Math.floor(to / 2) * cellH });
    }
  }
  await sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: '#e6e5d9' } })
    .composite(layers).png().toFile(file);
  return { file, width: meta.width, height: meta.height, models: modelCount, views: ['front', 'back'] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('Pass the freshly rendered ev.cjs comparison PNG.');
  console.log(JSON.stringify(await arrangeComparison(process.argv[2])));
}
