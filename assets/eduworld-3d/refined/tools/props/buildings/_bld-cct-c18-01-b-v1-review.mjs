// Scoped budget audit and fully framed inspection, without changing the shared viewer.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = path.join(scratch, 'refine');
const original = path.join(viewer, 'orig-bld/bld-cct-c18-01-b-v1.glb');
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-c18-01-b-v1.glb';
const comparison = path.join(scratch, 'oc/runs/bld-cct-c18-01-b-v1/cmp.png');

if (process.argv[2] === 'audit') {
  const bytes = fs.readFileSync(refined);
  const j = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  const positions = j.meshes.flatMap((m) => m.primitives.map((p) => j.accessors[p.attributes.POSITION]));
  const min = [0, 1, 2].map((k) => Math.min(...positions.map((a) => a.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positions.map((a) => a.max[k])));
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const textures = j.textures?.length ?? 0;
  const dims = [];
  const sharp = createRequire(new URL('../../kit.mjs', import.meta.url))('sharp');
  const bin = 28 + bytes.readUInt32LE(12);
  for (const image of j.images ?? []) {
    const v = j.bufferViews[image.bufferView];
    const m = await sharp(bytes.subarray(bin + (v.byteOffset ?? 0), bin + (v.byteOffset ?? 0) + v.byteLength)).metadata();
    dims.push([m.width, m.height]);
  }
  const report = { bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures, textureSizes: dims, min, max,
    size: { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] },
    budgetOK: points <= 10000 && bytes.length <= 450 * 1024 && textures <= 6 };
  console.log(JSON.stringify(report, null, 2));
  if (!report.budgetOK) process.exitCode = 1;
} else if (process.argv[2] === 'overview') {
  const require = createRequire(path.join(viewer, 'view-b.cjs'));
  const { chromium } = require('playwright');
  const files = new Map(), list = [];
  for (const [label, file] of [['orig', original], ['new', refined]]) {
    const data = fs.readFileSync(file), hash = createHash('sha256').update(data).digest('hex');
    files.set(hash, data); list.push({ label, name: hash });
  }
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/f/')) { const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); return res.end(data); }
    const file = path.join(viewer, url.replace(/^\/+/, ''));
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    if (file.endsWith('view-b.html')) return res.end(fs.readFileSync(file, 'utf8').replace('p.dist||12', 'p.dist||20').replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,3.2,0)'));
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
    page.on('pageerror', (e) => console.error(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate((models) => window.draw(models), list);
    await page.screenshot({ path: comparison, fullPage: true });
    console.log(comparison);
  } finally { await browser.close(); await new Promise((resolve) => server.close(resolve)); }
} else throw new Error('Use audit or overview.');
