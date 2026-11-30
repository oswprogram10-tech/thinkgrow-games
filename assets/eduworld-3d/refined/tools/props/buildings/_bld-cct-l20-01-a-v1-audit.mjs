import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

function readGlb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw new Error('Invalid GLB');
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length));
  return { data, json, bin: data.subarray(28 + length) };
}

function accessor(glb, index) {
  const a = glb.json.accessors[index];
  const v = glb.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) =>
    glb.bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || n * bytes) + k * bytes)));
}

function inspect(glb) {
  const out = [];
  for (const mesh of glb.json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(glb, primitive.attributes.POSITION);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(glb, primitive.indices).flat();
    const parent = positions.map((_, i) => i);
    const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { parent[root(a)] = root(b); };
    const shared = new Map();
    positions.forEach((p, i) => {
      const key = p.map(v => v.toFixed(4)).join(',');
      if (shared.has(key)) join(i, shared.get(key));
      else shared.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    positions.forEach((p, i) => {
      const key = root(i);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    });
    for (const ps of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
      const rounded = a => a.map(v => +v.toFixed(3));
      out.push({ material: primitive.material, points: ps.length, min: rounded(min), max: rounded(max) });
    }
  }
  return out.sort((a, b) => b.points - a.points);
}

const [mode, path, ...args] = process.argv.slice(2);
if (mode === '--render') {
  const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
  const require = createRequire(viewer + '/view-b.cjs');
  const { chromium } = require('playwright');
  const models = args.map((p, i) => {
    const data = readFileSync(p), hash = createHash('sha256').update(data).digest('hex');
    return { label: i ? 'new' : 'orig', name: hash, dist: 15, data };
  });
  const bodies = new Map(models.map(m => [m.name, m.data]));
  const routes = new Map([
    ['/', viewer + '/view-b.html'], ['/three.min.js', viewer + '/three.min.js'],
    ['/src/glb-loader.js', viewer + '/src/glb-loader.js'],
  ]);
  const server = createServer((req, res) => {
    const url = req.url.split('?')[0];
    if (url.startsWith('/f/')) {
      const data = bodies.get(url.slice(3));
      res.writeHead(data ? 200 : 404); res.end(data); return;
    }
    if (!routes.has(url)) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': url === '/' ? 'text/html' : 'text/javascript' });
    res.end(readFileSync(routes.get(url)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
    const page = await browser.newPage({ viewport: { width: 1440, height: 1120 } });
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.addStyleTag({ content: '.c{width:720px}.c img{width:720px;height:540px}' });
    await page.evaluate(async models => {
      const Camera = THREE.PerspectiveCamera;
      THREE.PerspectiveCamera = class extends Camera { constructor(fov, ...args) { super(38, ...args); } };
      await window.draw(models);
    }, models.map(({ data, ...model }) => model));
    await page.screenshot({ path, fullPage: true });
    console.log(`Saved complete-building comparison: ${path}`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
} else if (mode === '--inspect') {
  console.log(JSON.stringify(inspect(readGlb(path)), null, 2));
} else if (mode === '--check') {
  const glb = readGlb(path), { json, data } = glb;
  const ids = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = ids.reduce((n, id) => n + json.accessors[id].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...ids.map(id => json.accessors[id].min[k])));
  const max = [0, 1, 2].map(k => Math.max(...ids.map(id => json.accessors[id].max[k])));
  const images = await Promise.all(json.images.map(async im => {
    const v = json.bufferViews[im.bufferView];
    const b = glb.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const { width, height } = await sharp(b).metadata();
    return { mime: im.mimeType, w: width, h: height };
  }));
  const materials = json.materials.map(m => ({ name: m.name, alpha: m.alphaMode || 'OPAQUE' }));
  const glass = json.meshes.flatMap(m => m.primitives).find(p => json.materials[p.material].name === 'Opaque conference-room glass');
  const doorPoints = accessor(glb, glass.attributes.POSITION).filter(p => Math.abs(p[2] - 3.975) < 0.0001 && p[0] >= -0.591 && p[0] <= 0.471);
  const entrance = { x: -0.06, z: 3.975, nx: 0, nz: 1, matchingDoorVertices: doorPoints.length };
  const valid = points <= 10000 && data.length <= 450 * 1024 && json.textures.length <= 6 &&
    Math.abs(min[1]) < 0.0001 && Math.abs(max[0] - min[0] - 9.03) < 0.0001 &&
    Math.abs(max[2] - min[2] - 8.85) < 0.0001 && Math.abs(max[1] - 4.7) < 0.0001 &&
    images.every((im, i) => im.w <= (i === 4 ? 512 : 256) && im.h <= (i === 4 ? 512 : 256)) && doorPoints.length === 4;
  console.log(JSON.stringify({ bytes: data.length, KB: +(data.length / 1024).toFixed(2), points, textures: json.textures.length, images, bounds: { min, max }, entrance, materials, valid }, null, 2));
  if (!valid) process.exitCode = 1;
} else {
  throw new Error('Use --inspect or --check and a GLB path.');
}
