// Optional audit and uncropped comparison, using the supplied game's viewer unchanged.
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = `${scratch}/refine`;
const output = `${scratch}/oc/runs/bld-res-treehouse-001/cmp.png`;
const refined = fileURLToPath(new URL('../../../ew3d-bld-res-treehouse-001-v1.glb', import.meta.url));
const sources = [
  ['orig', `${viewer}/orig-bld/bld-res-treehouse-001.glb`],
  ['new', refined],
];
const bytes = await readFile(refined);
const jsonLength = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
const primitives = gltf.meshes.flatMap(m => m.primitives);
const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
const positions = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
const binaryStart = 28 + jsonLength;
const images = await Promise.all((gltf.images || []).map(async image => {
  const v = gltf.bufferViews[image.bufferView];
  const start = binaryStart + (v.byteOffset || 0);
  const { width, height } = await sharp(bytes.subarray(start, start + v.byteLength)).metadata();
  return { width, height };
}));
if (points > 10000 || bytes.length > 450000 || gltf.textures.length > 6 || images.some(i => i.width > 256 || i.height > 256)) {
  throw new Error('Town-building budget exceeded.');
}
const expected = [4.96, 5.92, 4.56];
if (min.some((v, k) => Math.abs(v - [-2.48, 0, -2.28][k]) > 1e-5) || max.some((v, k) => Math.abs(v - min[k] - expected[k]) > 1e-5)) {
  throw new Error('Footprint, height, centering, or ground alignment changed.');
}
for (const p of primitives) {
  const count = gltf.accessors[p.attributes.POSITION].count;
  for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
    if (gltf.accessors[p.attributes[attribute]].count !== count) throw new Error(`Invalid ${attribute} count.`);
  }
  if (gltf.materials[p.material].alphaMode) throw new Error('Treehouse materials must be opaque.');
}
console.log(JSON.stringify({ bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures: gltf.textures.length, images, min, max }, null, 2));

if (process.argv.includes('--render')) {
  const require = createRequire(`${viewer}/view-b.cjs`);
  const { chromium } = require('playwright');
  const files = new Map(), list = [];
  for (const [label, file] of sources) {
    const body = await readFile(file), name = createHash('sha256').update(body).digest('hex');
    files.set(name, body); list.push({ label, name, dist: 14.5 });
  }
  const server = createServer(async (req, res) => {
    try {
      const url = decodeURIComponent(req.url.split('?')[0]);
      if (url.startsWith('/f/')) {
        const b = files.get(url.slice(3));
        res.writeHead(b ? 200 : 404); res.end(b); return;
      }
      const file = resolve(viewer, url.replace(/^\/+/, ''));
      if (!file.startsWith(viewer + '/') || !(await stat(file)).isFile()) throw new Error('Not found');
      res.writeHead(200, { 'Content-Type': extname(file) === '.html' ? 'text/html' : 'text/javascript' });
      res.end(await readFile(file));
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(list => window.draw(list), list);
    if (errors.length) throw new Error(errors.join('\n'));
    await page.screenshot({ path: output, fullPage: true });
    console.log(`Final comparison at 14.5 m: ${output}`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
