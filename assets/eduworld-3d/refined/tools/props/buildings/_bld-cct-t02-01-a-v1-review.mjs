// Building-specific, read-only GLB audit and the supplied viewer at 15 metres.
// Only the explicitly requested comparison PNG is written by the render mode.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const view = `${scratch}/refine`;
const original = `${view}/orig-bld/bld-cct-t02-01-a-v1.glb`;
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t02-01-a-v1.glb';
const output = `${scratch}/oc/runs/bld-cct-t02-01-a-v1/cmp.png`;

if (process.argv[2] === 'audit') {
  const bytes = fs.readFileSync(refined);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const primitives = gltf.meshes.flatMap(m => m.primitives);
  const positions = primitives.map(p => gltf.accessors[p.attributes.POSITION]);
  const points = positions.reduce((n, a) => n + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const images = [];
  for (const image of gltf.images) {
    const bufferView = gltf.bufferViews[image.bufferView];
    const start = 28 + jsonLength + (bufferView.byteOffset || 0);
    const meta = await sharp(bytes.subarray(start, start + bufferView.byteLength)).metadata();
    images.push({ width: meta.width, height: meta.height, format: meta.format });
  }
  const fits = points <= 10000 && bytes.length <= 450 * 1024 && gltf.textures.length <= 6
    && images.every(image => image.width <= 256 && image.height <= 256)
    && Math.abs(min[0] + 3.71) < 1e-5 && Math.abs(max[0] - 3.71) < 1e-5
    && Math.abs(min[2] + 3.826) < 1e-5 && Math.abs(max[2] - 3.826) < 1e-5
    && Math.abs(min[1]) < 1e-5 && Math.abs(max[1] - 4.1983) < 1e-5;
  console.log(JSON.stringify({ KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length,
    points, textures: gltf.textures.length, images, bounds: { min, max }, fits }, null, 2));
  if (!fits) process.exitCode = 1;
} else if (process.argv[2] === 'render') {
  const require = createRequire(`${view}/view-b.cjs`);
  const { chromium } = require('playwright');
  const models = new Map();
  const list = [['original', original], ['refined', refined]].map(([label, file]) => {
    const data = fs.readFileSync(file);
    const name = createHash('sha256').update(data).digest('hex');
    models.set(name, data);
    return { label, name, dist: 15 };
  });
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(req.url.split('?')[0]);
    if (pathname.startsWith('/f/')) {
      const data = models.get(pathname.slice(3));
      res.writeHead(data ? 200 : 404);
      res.end(data);
      return;
    }
    const target = path.join(view, pathname.replace(/^\/+/, ''));
    if (!target.startsWith(view + '/') || !fs.existsSync(target) || fs.statSync(target).isDirectory()) {
      res.writeHead(404); res.end(); return;
    }
    res.writeHead(200, { 'Content-Type': target.endsWith('.html') ? 'text/html' : 'text/javascript' });
    fs.createReadStream(target).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 1000 } });
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.addStyleTag({ content: '.c{width:640px;font-size:16px}.c img{width:640px;height:480px}' });
    await page.evaluate(async models => window.draw(models), list);
    if (failures.length) throw new Error(failures.join('\n'));
    await page.screenshot({ path: output, fullPage: true });
    console.log(`Comparison at 15 metres: ${output}`);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
} else {
  throw new Error('Use audit or render.');
}
