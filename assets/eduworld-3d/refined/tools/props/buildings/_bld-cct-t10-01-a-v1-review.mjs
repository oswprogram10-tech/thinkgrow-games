// Offline QA for this building only. The required view-b comparison remains cmp.png;
// street.png adds a less elevated, fully framed 15 m inspection of the same files.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const dir = `${scratch}/refine`;
const out = `${scratch}/oc/runs/bld-cct-t10-01-a-v1/street.png`;
const files = [
  `${dir}/orig-bld/bld-cct-t10-01-a-v1.glb`,
  '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t10-01-a-v1.glb',
];

for (const file of files) {
  const b = fs.readFileSync(file);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const positions = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const stats = {
    file: path.basename(file), bytes: b.length, KB: +(b.length / 1024).toFixed(2),
    points: positions.reduce((n, a) => n + a.count, 0),
    textures: j.textures?.length ?? 0, min, max,
  };
  console.log(JSON.stringify(stats));
  if (file === files[1] && (stats.points > 10000 || stats.bytes > 450 * 1024 || stats.textures > 6)) {
    throw new Error('Building exceeds the town budget.');
  }
  if (file === files[1]) {
    const sharp = createRequire(import.meta.url)('sharp');
    const binaryStart = 28 + b.readUInt32LE(12);
    const sizes = [];
    for (const [i, image] of j.images.entries()) {
      const view = j.bufferViews[image.bufferView];
      const start = binaryStart + (view.byteOffset ?? 0);
      const { width, height } = await sharp(b.subarray(start, start + view.byteLength)).metadata();
      const limit = i === 5 ? 512 : 256;
      if (width > limit || height > limit) throw new Error(`Texture ${i} exceeds its size limit.`);
      sizes.push(`${width}x${height}`);
    }
    if (j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error('Expected opaque materials.');
    const wantedMin = [-6.01, 0, -4.31], wantedMax = [6.01, 3.6, 4.31];
    if (min.some((v, i) => Math.abs(v - wantedMin[i]) > .00001) || max.some((v, i) => Math.abs(v - wantedMax[i]) > .00001)) {
      throw new Error('Final geometry must have the exact centered catalog bounds.');
    }
    console.log(JSON.stringify({ textureSizes: sizes, allMaterialsOpaque: true, centeredBounds: true }));
  }
}

if (process.argv.includes('--render')) {
  const require = createRequire(`${dir}/view-b.cjs`);
  const { chromium } = require('playwright');
  const names = ['0'.repeat(64), '1'.repeat(64)];
  const payloads = new Map(files.map((file, i) => [names[i], fs.readFileSync(file)]));
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u.startsWith('/f/')) {
      const data = payloads.get(u.slice(3));
      res.writeHead(data ? 200 : 404); res.end(data); return;
    }
    const f = path.join(dir, u.replace(/^\/+/, ''));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404); res.end(); return;
    }
    res.setHeader('Content-Type', f.endsWith('.html') ? 'text/html' : 'text/javascript');
    if (f.endsWith('view-b.html')) {
      res.end(fs.readFileSync(f, 'utf8')
        .replace('PerspectiveCamera(32', 'PerspectiveCamera(43')
        .replace('d*.62', 'd*.34').replace('lookAt(0,2,0)', 'lookAt(0,1.6,0)'));
    } else fs.createReadStream(f).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(list => window.draw(list), names.map((name, i) => ({ name, label: i ? 'new' : 'orig', dist: 15 })));
    await page.screenshot({ path: out, fullPage: true });
    console.log(`Street comparison: ${out}`);
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
}
