import fs from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const original = `${root}/refine/orig-bld/bld-cct-l03-01-b-v1.glb`;
const refined = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-l03-01-b-v1.glb';

async function inspect(file, verbose = false) {
  const data = fs.readFileSync(file);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const positions = new Set(primitives.map(p => p.attributes.POSITION));
  const points = [...positions].reduce((n, i) => n + json.accessors[i].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...[...positions].map(i => json.accessors[i].min?.[k] ?? Infinity)));
  const max = [0, 1, 2].map(k => Math.max(...[...positions].map(i => json.accessors[i].max?.[k] ?? -Infinity)));
  const binaryStart = 28 + data.readUInt32LE(12);
  const imageSizes = [];
  for (const image of json.images ?? []) {
    const view = json.bufferViews[image.bufferView], offset = binaryStart + (view.byteOffset || 0);
    const {width, height} = await sharp(data.subarray(offset, offset + view.byteLength)).metadata();
    imageSizes.push([width, height]);
  }
  if (verbose) {
    const binary = 28 + data.readUInt32LE(12);
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      const at = binary + (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 12;
      const pts = Array.from({length: a.count}, (_, i) => [0, 1, 2].map(k => data.readFloatLE(at + i * stride + 4 * k)));
      const parent = pts.map((_, i) => i), seen = new Map();
      const find = i => parent[i] === i ? i : parent[i] = find(parent[i]);
      const join = (a, b) => {parent[find(a)] = find(b);};
      pts.forEach((point, i) => {const key = point.map(n => n.toFixed(4)).join(','); if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);});
      const ia = json.accessors[p.indices], iv = json.bufferViews[ia.bufferView], io = binary + (iv.byteOffset || 0) + (ia.byteOffset || 0);
      const width = ia.componentType === 5125 ? 4 : 2;
      const indices = Array.from({length: ia.count}, (_, i) => width === 4 ? data.readUInt32LE(io + i * width) : data.readUInt16LE(io + i * width));
      for (let i = 0; i < indices.length; i += 3) {join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);}
      const groups = new Map();
      pts.forEach((point, i) => {const key = find(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(point);});
      console.log(JSON.stringify({material: json.materials?.[p.material]?.name, components: [...groups.values()].sort((a, b) => b.length - a.length).slice(0, 25).map(points => ({n: points.length, min: [0, 1, 2].map(k => +Math.min(...points.map(v => v[k])).toFixed(4)), max: [0, 1, 2].map(k => +Math.max(...points.map(v => v[k])).toFixed(4))}))}, null, 2));
    }
  }
  console.log(JSON.stringify({ file, bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures: json.textures?.length ?? 0, imageSizes, min, max,
    ...(verbose ? { nodes: json.nodes, meshes: json.meshes.map(mesh => ({name: mesh.name, primitives: mesh.primitives.map(p => ({ material: json.materials?.[p.material]?.name, ...json.accessors[p.attributes.POSITION] }))})) } : {}) }, null, 2));
  if (file === refined && (points > 10000 || data.length > 450 * 1024 || (json.textures?.length ?? 0) > 6)) throw new Error('Town budget exceeded');
}

if (process.argv.includes('--overview')) {
  const require = createRequire(`${root}/refine/view-b.cjs`);
  const { chromium } = require('playwright');
  const http = await import('node:http');
  const path = await import('node:path');
  const files = [original, refined].filter(fs.existsSync);
  const hashes = files.map(file => createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/f/')) {
      const i = hashes.indexOf(url.slice(3));
      if (!files[i]) { res.writeHead(404); res.end(); return; }
      res.writeHead(200); res.end(fs.readFileSync(files[i])); return;
    }
    const filename = path.join(`${root}/refine`, url.replace(/^\/+/, ''));
    if (!fs.existsSync(filename) || fs.statSync(filename).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, {'Content-Type': filename.endsWith('.html') ? 'text/html' : 'text/javascript'});
    fs.createReadStream(filename).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: files.length * 560}});
    page.on('pageerror', error => console.log(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.addStyleTag({content: '.c {width:720px;} .c img {width:720px;height:540px;}'});
    await page.evaluate(async hashes => window.draw(hashes.map((name, i) => ({label: i ? 'refined' : 'original', name, dist: 19}))), hashes);
    const output = `${root}/oc/runs/bld-cct-l03-01-b-v1/cmp-full.png`;
    await page.screenshot({path: output, fullPage: true});
    console.log(output);
  } finally { await browser.close(); await new Promise(resolve => server.close(resolve)); }
} else {
  await inspect(original, process.argv.includes('--original-detail'));
  if (fs.existsSync(refined)) await inspect(refined);
}
