// Use the provided game's viewer at 14 m so both complete rooftop ornaments fit in the comparison.
// This helper only reads source assets and writes the requested comparison PNG.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const [output, ...entries] = process.argv.slice(2);
if (!output || entries.length !== 2) throw new Error('Expected output.png orig=file.glb new=file.glb');
const viewerDirectory = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(viewerDirectory, 'view-b.cjs'));
const { chromium } = require('playwright');
const files = new Map(), list = [];
for (const entry of entries) {
  const separator = entry.indexOf('='), label = entry.slice(0, separator);
  const file = entry.slice(separator + 1), body = fs.readFileSync(file);
  const hash = createHash('sha256').update(body).digest('hex');
  files.set('/f/' + hash, body);
  list.push({ label, name: hash, dist: 14 });
  if (label !== 'new') continue;
  const jsonLength = body.readUInt32LE(12);
  const json = JSON.parse(body.toString('utf8', 20, 20 + jsonLength));
  const positionAccessors = json.meshes.flatMap(mesh => mesh.primitives)
    .map(primitive => json.accessors[primitive.attributes.POSITION]);
  const points = positionAccessors.reduce((sum, accessor) => sum + accessor.count, 0);
  const min = [0, 1, 2].map(axis => Math.min(...positionAccessors.map(accessor => accessor.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...positionAccessors.map(accessor => accessor.max[axis])));
  const binaryStart = 20 + jsonLength + 8;
  const imageSizes = await Promise.all(json.images.map(async image => {
    const view = json.bufferViews[image.bufferView], start = binaryStart + (view.byteOffset || 0);
    const metadata = await sharp(body.subarray(start, start + view.byteLength)).metadata();
    return [metadata.width, metadata.height];
  }));
  if (points > 10000 || body.length > 450 * 1024 || json.textures.length > 6) {
    throw new Error('Refined model exceeds its town budget');
  }
  for (const [width, height] of imageSizes) {
    if (Math.max(width, height) > 512) throw new Error('Texture exceeds 512 px');
  }
  const expected = [5.2, 5.82, 4.8];
  if (max.some((value, axis) => Math.abs(value - min[axis] - expected[axis]) > .00001)
    || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001
    || Math.abs(min[2] + max[2]) > .00001) throw new Error('Incorrect footprint, height, floor, or centering');
  if (json.materials.some(material => material.alphaMode === 'BLEND')) throw new Error('Unexpected transparent glass');
  console.log(JSON.stringify({ KB: +(body.length / 1024).toFixed(1), bytes: body.length,
    points, textures: json.textures.length, imageSizes, min, max }));
}

const staticFiles = new Map([
  ['/view-b.html', 'text/html'], ['/three.min.js', 'text/javascript'], ['/src/glb-loader.js', 'text/javascript'],
]);
const server = http.createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1').pathname;
  if (files.has(url)) { response.writeHead(200); response.end(files.get(url)); return; }
  if (!staticFiles.has(url)) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { 'Content-Type': staticFiles.get(url) });
  fs.createReadStream(path.join(viewerDirectory, url.slice(1))).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(models => window.draw(models), list);
  if (errors.length) throw new Error(errors.join('\n'));
  await page.screenshot({ path: output, fullPage: true });
  console.log(`Final comparison: ${output} (original and refined, front/back, 14 m)`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
