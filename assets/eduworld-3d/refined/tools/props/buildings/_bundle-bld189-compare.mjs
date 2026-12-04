// ev.cjs makes front/back rows. Pair each original view with its refined view.
// Operates only on the comparison PNG explicitly named in the bundle task.
import sharp from 'sharp';

const file = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld189/cmp.png';
const source = await sharp(file).toBuffer(), metadata = await sharp(source).metadata();
if (metadata.width !== 960 || metadata.height !== 3040) throw Error('Unexpected bundle comparison dimensions');
const composite = [];
for (let model = 0; model < 4; model++) {
  for (let view = 0; view < 2; view++) for (let kind = 0; kind < 2; kind++) {
    const input = await sharp(source).extract({ left: view * 480, top: (model * 2 + kind) * 380, width: 480, height: 380 }).toBuffer();
    composite.push({ input, left: kind * 480, top: (model * 2 + view) * 380 });
  }
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(composite).png().toFile(file);
console.log('Paired original/refined front and back views: ' + file);
