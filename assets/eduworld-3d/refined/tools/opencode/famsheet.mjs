// node famsheet.mjs <out.png> <slug>...: each family's cmp.png side by side (scaled to 480 wide), slug on top
import { createRequire } from 'node:module';
const sharp = createRequire(new URL('../package.json', import.meta.url))('sharp');
const [out, ...slugs] = process.argv.slice(2), S = (process.env.OC_WORK || '/tmp/oc-work') + '/oc', W = 480, T = 26, cols = Math.min(4, slugs.length), tiles = [];
let H = 0; const imgs = [];
for (const s of slugs) { const b = await sharp(S + '/runs/' + s + '/cmp.png').resize({ width: W }).toBuffer(); const m = await sharp(b).metadata(); imgs.push([s, b, m.height]); H = Math.max(H, m.height); }
for (const [i, [s, b]] of imgs.entries()) { const x = (i % cols) * W, y = Math.floor(i / cols) * (H + T);
  tiles.push({ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + T + '"><rect width="' + W + '" height="' + T + '" fill="#333"/><text x="6" y="19" font-size="16" fill="#fff" font-family="sans-serif">' + s + '</text></svg>'), left: x, top: y }, { input: b, left: x, top: y + T }); }
await sharp({ create: { width: cols * W, height: Math.ceil(imgs.length / cols) * (H + T), channels: 3, background: '#fff' } }).composite(tiles).png().toFile(out);
