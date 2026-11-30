// Local budget audit and a full-height comparison using the supplied game's
// viewer and loader. The supplied view.cjs uses a camera that crops tall backs.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = path.join(scratch, 'refine');
const original = path.join(viewer, 'orig-bld/interior-200-bar-stool-001-v1.glb');
const refined = new URL('../../../ew3d-interior-200-bar-stool-001-v1.glb', import.meta.url);
const output = path.join(scratch, 'oc/runs/interior-200-bar-stool-001-v1/cmp.png');

async function audit() {
  const b = fs.readFileSync(refined);
  const gltf = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const positionIds = gltf.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION));
  const points = positionIds.reduce((sum, id) => sum + gltf.accessors[id].count, 0);
  const min = [0, 1, 2].map((k) => Math.min(...positionIds.map((id) => gltf.accessors[id].min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...positionIds.map((id) => gltf.accessors[id].max[k])));
  const binStart = 28 + b.readUInt32LE(12);
  const sharp = createRequire(import.meta.url)('sharp');
  const images = [];
  for (const img of gltf.images || []) {
    const v = gltf.bufferViews[img.bufferView];
    const m = await sharp(b.subarray(binStart + (v.byteOffset || 0), binStart + (v.byteOffset || 0) + v.byteLength)).metadata();
    images.push({ width: m.width, height: m.height });
  }
  const result = { bytes: b.length, KB: +(b.length / 1024).toFixed(2), points, textures: images.length, images, min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] };
  console.log(JSON.stringify(result, null, 2));
  if (points > 6000 || b.length > 300000 || images.length > 6 || images.some((i) => i.width > 256 || i.height > 256)) throw new Error('Asset exceeds the requested budget.');
  if (Math.abs(min[1]) > 0.000001 || Math.abs(max[1] - 1.0615) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error('Floor, height, or centering changed.');
}

async function render() {
  const { chromium } = createRequire(path.join(viewer, 'view.cjs'))('playwright');
  const files = new Map(), list = [];
  for (const [label, file] of [['orig', original], ['new', refined]]) {
    const b = fs.readFileSync(file), hash = createHash('sha256').update(b).digest('hex');
    files.set(hash, b);
    list.push({ label, name: hash, dist: 2.65 });
  }
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/f/')) {
      const b = files.get(url.slice(3));
      res.writeHead(b ? 200 : 404);
      res.end(b);
      return;
    }
    const file = path.join(viewer, url.replace(/^\/+/, ''));
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view.html`);
    await page.evaluate((models) => window.draw(models), list);
    if (errors.length) throw new Error(errors.join('\n'));
    await page.screenshot({ path: output, fullPage: true });
    console.log(`Full-height original/refined comparison: ${output}`);
  } finally {
    if (browser) await browser.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

await audit();
if (process.argv.includes('--render')) await render();
