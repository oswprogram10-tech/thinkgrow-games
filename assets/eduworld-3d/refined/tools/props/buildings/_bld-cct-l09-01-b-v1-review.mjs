// Local budget, dimensions, mounting and whole-building review for this model.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import make from './bld-cct-l09-01-b-v1.mjs';
import { buildingRow } from '../../build.mjs';
import { reset, allParts, sizeCheck } from '../../kit.mjs';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = path.join(root, 'refine');
const output = path.join(root, 'oc/runs/bld-cct-l09-01-b-v1/cmp.png');
const refined = new URL('../../../ew3d-bld-cct-l09-01-b-v1.glb', import.meta.url);
const original = path.join(viewer, 'orig-bld/bld-cct-l09-01-b-v1.glb');
const row = buildingRow('model:ew3d-bld-cct-l09-01-b-v1');

if (process.argv.includes('--view')) {
  const require = createRequire(path.join(viewer, 'view-b.cjs'));
  const { chromium } = require('playwright');
  const files = new Map(), list = [];
  for (const [label, file] of [['orig · 15 m', original], ['new · 15 m', refined]]) {
    const data = fs.readFileSync(file), name = createHash('sha256').update(data).digest('hex');
    files.set(name, data); list.push({ label, name, dist: 15 });
  }
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]);
    if (u.startsWith('/f/')) { const data = files.get(u.slice(3)); res.writeHead(data ? 200 : 404); return res.end(data); }
    const f = path.join(viewer, u.replace(/^\/+/, ''));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'text/javascript' });
    fs.createReadStream(f).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: 800 } });
    page.on('pageerror', error => { throw error; });
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(items => window.draw(items), list);
    await page.screenshot({ path: output, fullPage: true });
    console.log('Whole building at 15 m:', output);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
} else {
  const bytes = fs.readFileSync(refined), length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const primitives = gltf.meshes.flatMap(mesh => mesh.primitives);
  const points = primitives.reduce((sum, p) => sum + gltf.accessors[p.attributes.POSITION].count, 0);
  const dimensions = [];
  for (const image of gltf.images) {
    const view = gltf.bufferViews[image.bufferView], start = 28 + length + (view.byteOffset || 0);
    const metadata = await sharp(bytes.subarray(start, start + view.byteLength)).metadata();
    dimensions.push([metadata.width, metadata.height]);
  }
  reset();
  const result = await make(row), parts = allParts().filter(part => !part.decal);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const connected = new Set(parts.flatMap((p, i) => p.box.min[1] <= .005 ? [i] : []));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < parts.length; i++) if (!connected.has(i)) {
      if ([...connected].some(j => [0, 1, 2].every(k => parts[i].box.min[k] <= parts[j].box.max[k] + .015 && parts[i].box.max[k] >= parts[j].box.min[k] - .015))) {
        connected.add(i); changed = true;
      }
    }
  }
  const unmounted = parts.flatMap((p, i) => connected.has(i) ? [] : [{ material: result.materials[p.material].name, bounds: p.box }]);
  const size = sizeCheck(row);
  console.log(JSON.stringify({
    KB: +(bytes.length / 1024).toFixed(2), bytes: bytes.length, points,
    textures: gltf.textures.length, textureDimensions: dimensions, min, max,
    size: size.line, entrance: row.entrance, disconnectedParts: unmounted,
    opaqueMaterials: gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE'),
  }, null, 2));
  if (points > 10000 || bytes.length > 450 * 1024 || dimensions.length > 6) throw Error('Town budget exceeded');
  if (dimensions.some(([w, h], i) => w > (i === 4 ? 512 : 256) || h > 256)) throw Error('Texture dimensions exceeded');
  if (!size.ok || min.some((v, k) => Math.abs(v - [-row.w / 2, 0, -row.d / 2][k]) > .001)
    || max.some((v, k) => Math.abs(v - [row.w / 2, row.h, row.d / 2][k]) > .001)) throw Error('Exact footprint mismatch');
  if (unmounted.length) throw Error('Review disconnected parts');
}
