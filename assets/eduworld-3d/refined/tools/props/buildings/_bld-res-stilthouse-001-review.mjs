// Building-local checks and an uncropped comparison using the supplied game viewer.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const output = join(scratch, 'oc/runs/bld-res-stilthouse-001/cmp.png');
const refined = fileURLToPath(new URL('../../../ew3d-bld-res-stilthouse-001-v1.glb', import.meta.url));
const original = join(viewer, 'orig-bld/bld-res-stilthouse-001.glb');
const data = readFileSync(refined), jsonLength = data.readUInt32LE(12);
const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
const binary = data.subarray(28 + jsonLength);
const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
const points = positions.reduce((total, accessor) => total + accessor.count, 0);
const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
const require = createRequire(import.meta.url), sharp = require('sharp');
const images = await Promise.all(gltf.images.map(async image => {
  const view = gltf.bufferViews[image.bufferView];
  const meta = await sharp(binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
  return [meta.width, meta.height];
}));
const extents = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
const expected = [4.96, 4.56, 5.84];
const valid = points <= 10000 && data.length <= 450 * 1024 && gltf.textures.length <= 6
  && extents.every((v, i) => Math.abs(v - expected[i]) < 1e-6)
  && Math.abs(min[1]) < 1e-6 && Math.abs(min[0] + max[0]) < 1e-6
  && Math.abs(min[2] + max[2]) < 1e-6
  && images.every(([w, h], i) => w <= (i === 4 ? 512 : 256) && h <= 256)
  && gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE')
  && data.readUInt32LE(8) === data.length;
console.log(JSON.stringify({ bytes: data.length, KB: +(data.length / 1024).toFixed(2), points,
  textures: gltf.textures.length, images, min, max, dimensions: extents, valid }, null, 2));
if (!valid) throw new Error('Building dimensions, material or performance check failed.');

if (process.argv.includes('--render')) {
  // Same loader, light, angle and canvas as view-b.cjs, at 13.5 m to include the finial.
  const viewerRequire = createRequire(join(viewer, 'view-b.cjs'));
  const { chromium } = viewerRequire('playwright');
  const files = new Map();
  const list = [['orig', readFileSync(original)], ['new', data]].map(([label, bytes]) => {
    const name = createHash('sha256').update(bytes).digest('hex');
    files.set(name, bytes); return { label, name, dist: 13.5 };
  });
  const server = createServer((req, res) => {
    try {
      const path = decodeURIComponent(req.url.split('?')[0]);
      if (path.startsWith('/f/')) {
        const model = files.get(path.slice(3));
        res.writeHead(model ? 200 : 404); res.end(model); return;
      }
      const file = resolve(viewer, path.replace(/^\/+/, ''));
      if (!file.startsWith(resolve(viewer) + sep)) { res.writeHead(403); res.end(); return; }
      const bytes = readFileSync(file);
      res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
      res.end(bytes);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
    page.on('pageerror', error => { throw error; });
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(async models => window.draw(models), list);
    await page.screenshot({ path: output, fullPage: true });
    console.log(`Comparison: ${output}`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
