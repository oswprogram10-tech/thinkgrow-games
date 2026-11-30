// Offline inspection for this hangar only; leaves the prescribed cmp.png viewer intact.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import sharp from 'sharp';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = `${root}/refine`;
const run = `${root}/oc/runs/bld-cct-t11-01-b-v1`;
const files = [
  `${viewer}/orig-bld/bld-cct-t11-01-b-v1.glb`,
  '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t11-01-b-v1.glb',
];
const origOnly = process.argv.includes('--orig-only');
for (const [i, file] of files.entries()) {
  if (i && origOnly) continue;
  const buffer = fs.readFileSync(file);
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)));
  const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const stats = { file: path.basename(file), bytes: buffer.length, KB: +(buffer.length / 1024).toFixed(2),
    points: positions.reduce((n, a) => n + a.count, 0), textures: json.textures?.length ?? 0, min, max };
  console.log(JSON.stringify(stats));
  if (!i && process.argv.includes('--source')) {
    console.log(JSON.stringify({ nodes: json.nodes, materials: json.materials }, null, 1));
    json.meshes.forEach((m, mi) => m.primitives.forEach((p, pi) => {
      const a = json.accessors[p.attributes.POSITION];
      console.log(JSON.stringify({ mesh: mi, primitive: pi, material: p.material, count: a.count, min: a.min, max: a.max }));
      if (process.argv.includes('--parts')) {
        const v = json.bufferViews[a.bufferView];
        const start = 28 + buffer.readUInt32LE(12) + (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
        const coords = new Float32Array(buffer.buffer, buffer.byteOffset + start, a.count * 3);
        for (let at = 0; at < a.count; at += 24) {
          const pp = Array.from(coords.subarray(at * 3, Math.min(at + 24, a.count) * 3));
          const lo = [0, 1, 2].map(k => Math.min(...pp.filter((_, j) => j % 3 === k)));
          const hi = [0, 1, 2].map(k => Math.max(...pp.filter((_, j) => j % 3 === k)));
          console.log(`${pi}:${at} ${lo.map(x => x.toFixed(3)).join(',')} / ${hi.map(x => x.toFixed(3)).join(',')}`);
        }
      }
    }));
  }
  if (!i) continue;
  if (stats.points > 10000 || stats.bytes > 450 * 1024 || stats.textures > 6) throw new Error('Town budget exceeded');
  const binaryStart = 28 + buffer.readUInt32LE(12), textureSizes = [];
  for (const [ti, image] of json.images.entries()) {
    const view = json.bufferViews[image.bufferView], start = binaryStart + (view.byteOffset ?? 0);
    const { width, height } = await sharp(buffer.subarray(start, start + view.byteLength)).metadata();
    const limit = ti === 5 ? 512 : 256;
    if (width > limit || height > limit) throw new Error(`Texture ${ti} too large`);
    textureSizes.push(`${width}x${height}`);
  }
  const wantedMin = [-6.232, 0, -4.28065], wantedMax = [6.232, 4.73, 4.28065];
  if (min.some((v, k) => Math.abs(v - wantedMin[k]) > 0.00001) ||
      max.some((v, k) => Math.abs(v - wantedMax[k]) > 0.00001)) throw new Error('Catalog bounds differ');
  if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error('Opaque glazing required');
  let triangles = 0, reversed = 0;
  const values = accessor => {
    const a = json.accessors[accessor], view = json.bufferViews[a.bufferView];
    const offset = buffer.byteOffset + binaryStart + (view.byteOffset ?? 0) + (a.byteOffset ?? 0);
    const Count = a.count * ({ SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type]);
    const Type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
    return new Type(buffer.buffer, offset, Count);
  };
  for (const primitive of json.meshes.flatMap(m => m.primitives)) {
    const pp = values(primitive.attributes.POSITION), nn = values(primitive.attributes.NORMAL), ii = values(primitive.indices);
    if (![...pp, ...nn].every(Number.isFinite)) throw new Error('Non-finite geometry value');
    for (let at = 0; at < ii.length; at += 3) {
      const ids = [ii[at], ii[at + 1], ii[at + 2]];
      if (ids.some(v => v * 3 >= pp.length)) throw new Error('Index outside vertex range');
      const va = [0, 1, 2].map(k => pp[ids[1] * 3 + k] - pp[ids[0] * 3 + k]);
      const vb = [0, 1, 2].map(k => pp[ids[2] * 3 + k] - pp[ids[0] * 3 + k]);
      const cross = [va[1] * vb[2] - va[2] * vb[1], va[2] * vb[0] - va[0] * vb[2], va[0] * vb[1] - va[1] * vb[0]];
      const normal = [0, 1, 2].map(k => ids.reduce((s, v) => s + nn[v * 3 + k], 0));
      if (cross.reduce((sum, v, k) => sum + v * normal[k], 0) < -1e-8) reversed++;
      triangles++;
    }
  }
  if (reversed) throw new Error(`${reversed} triangles face against their normals`);
  console.log(JSON.stringify({ textureSizes, exactCenteredBounds: true, allMaterialsOpaque: true, triangles, reversed }));
}

if (process.argv.includes('--render')) {
  const require = createRequire(`${viewer}/view-b.cjs`), { chromium } = require('playwright');
  const names = ['0'.repeat(64), '1'.repeat(64)];
  const payloads = new Map(files.slice(0, origOnly ? 1 : 2).map((f, i) => [names[i], fs.readFileSync(f)]));
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/f/')) { const b = payloads.get(url.slice(3)); res.writeHead(b ? 200 : 404); return res.end(b); }
    const file = path.join(viewer, url.replace(/^\/+/, ''));
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
    res.setHeader('Content-Type', file.endsWith('.html') ? 'text/html' : 'text/javascript');
    if (file.endsWith('view-b.html')) res.end(fs.readFileSync(file, 'utf8')
      .replace('PerspectiveCamera(32', 'PerspectiveCamera(48')
      .replace('d*.62', 'd*.34').replace('lookAt(0,2,0)', 'lookAt(0,1.9,0)')
      .replace('BoxGeometry(14,.02,14)', 'BoxGeometry(24,.02,24)'));
    else fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 960, height: origOnly ? 400 : 800 } });
    page.on('pageerror', e => console.error(e.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(list => window.draw(list), names.slice(0, origOnly ? 1 : 2).map((name, i) => ({ name, label: i ? 'new' : 'orig', dist: 15 })));
    const out = `${run}/${origOnly ? 'original-full' : 'street'}.png`;
    await page.screenshot({ path: out, fullPage: true });
    console.log(`Full street view: ${out}`);
  } finally { await browser?.close(); await new Promise(resolve => server.close(resolve)); }
}
