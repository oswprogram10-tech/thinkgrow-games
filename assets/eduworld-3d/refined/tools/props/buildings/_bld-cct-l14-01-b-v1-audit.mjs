import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';

const BASE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const ORIGINAL = `${BASE}/refine/orig-bld/bld-cct-l14-01-b-v1.glb`;
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-l14-01-b-v1.glb';

function inspect(file) {
  const bytes = fs.readFileSync(file);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const primitives = json.meshes.flatMap((m) => m.primitives.map((p) => {
    const a = json.accessors[p.attributes.POSITION];
    return { material: json.materials?.[p.material]?.name, points: a.count, min: a.min, max: a.max };
  }));
  return { file, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points: primitives.reduce((s, p) => s + p.points, 0), textures: json.textures?.length || 0, nodes: json.nodes, primitives };
}

function originalParts() {
  const b = fs.readFileSync(ORIGINAL), jlen = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jlen));
  const base = 28 + jlen;
  const result = [];
  for (const p of j.meshes[0].primitives) {
    const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
    const pos = Array.from({ length: a.count }, (_, i) => Array.from({ length: 3 }, (_, k) => b.readFloatLE(base + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4)));
    const roots = pos.map((_, i) => i), seen = new Map();
    const root = (i) => roots[i] === i ? i : (roots[i] = root(roots[i]));
    const union = (i, k) => { roots[root(i)] = root(k); };
    pos.forEach((point, i) => { const key = point.map((x) => x.toFixed(5)).join(','); if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i); });
    const ia = j.accessors[p.indices], iv = j.bufferViews[ia.bufferView], ibase = base + (iv.byteOffset || 0) + (ia.byteOffset || 0), ibytes = ia.componentType === 5125 ? 4 : 2;
    const index = (i) => ibytes === 4 ? b.readUInt32LE(ibase + i * ibytes) : b.readUInt16LE(ibase + i * ibytes);
    for (let i = 0; i < ia.count; i += 3) { union(index(i), index(i + 1)); union(index(i), index(i + 2)); }
    const groups = new Map(); pos.forEach((point, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(point); });
    for (const points of groups.values()) {
      const min = [0, 1, 2].map((k) => Math.min(...points.map((point) => point[k]))), max = [0, 1, 2].map((k) => Math.max(...points.map((point) => point[k])));
      const dims = max.map((x, k) => +(x - min[k]).toFixed(3));
      if (dims.filter((d) => d > 0.6).length >= 2) result.push({ material: j.materials[p.material].name, min: min.map((x) => +x.toFixed(4)), max: max.map((x) => +x.toFixed(4)), dims, ...(dims[2] > 8 && min[1] > 3 ? { profile: [...new Set(points.map((v) => `${v[1].toFixed(3)},${v[2].toFixed(3)}`))] } : {}) });
    }
  }
  return result;
}

async function checkFinal() {
  const bytes = fs.readFileSync(REFINED), jsonLength = bytes.readUInt32LE(12);
  const j = JSON.parse(bytes.subarray(20, 20 + jsonLength)), base = jsonLength + 28;
  const fail = (message) => { throw new Error(message); };
  const primitives = j.meshes.flatMap((mesh) => mesh.primitives);
  const points = primitives.reduce((sum, primitive) => sum + j.accessors[primitive.attributes.POSITION].count, 0);
  const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  let doorFound = false, triangles = 0;
  for (const p of primitives) {
    const a = j.accessors[p.attributes.POSITION], view = j.bufferViews[a.bufferView];
    for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) if (j.accessors[p.attributes[attribute]]?.count !== a.count) fail(`Mismatched ${attribute}`);
    const vertices = [];
    for (let i = 0; i < a.count; i++) {
      const point = [0, 1, 2].map((k) => bytes.readFloatLE(base + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4));
      point.forEach((x, k) => { if (!Number.isFinite(x)) fail('Invalid position'); bounds.min[k] = Math.min(bounds.min[k], x); bounds.max[k] = Math.max(bounds.max[k], x); });
      vertices.push(point);
    }
    if (j.materials[p.material].name === 'Opaque reflected glass') {
      const door = vertices.filter(([x, y, z]) => Math.abs(z - 4.5506) < 1e-5 && Math.abs(x + 1.79658) <= 0.456 && y < 2.13);
      if (door.length === 4) doorFound = true;
    }
    const ia = j.accessors[p.indices], iv = j.bufferViews[ia.bufferView], size = ia.componentType === 5125 ? 4 : 2;
    if (ia.count % 3) fail('Incomplete triangle');
    triangles += ia.count / 3;
    for (let i = 0; i < ia.count; i++) {
      const at = base + (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * size;
      if ((size === 4 ? bytes.readUInt32LE(at) : bytes.readUInt16LE(at)) >= a.count) fail('Out-of-range triangle index');
    }
  }
  const { default: sharp } = await import('sharp');
  const textures = [];
  for (let i = 0; i < j.images.length; i++) {
    const v = j.bufferViews[j.images[i].bufferView];
    const metadata = await sharp(bytes.subarray(base + v.byteOffset, base + v.byteOffset + v.byteLength)).metadata();
    textures.push({ width: metadata.width, height: metadata.height });
    if (metadata.width > 256 && !(i === 5 && metadata.width === 512 && metadata.height <= 256)) fail('Oversize non-sign texture');
    if (metadata.height > 256) fail('Oversize texture');
  }
  const dimensions = bounds.max.map((v, k) => +(v - bounds.min[k]).toFixed(5));
  if (points > 10000 || bytes.length > 450 * 1024 || j.textures.length > 6) fail('Budget exceeded');
  if (!doorFound) fail('Door is not at the supplied entrance');
  if (j.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) fail('Non-opaque material');
  if (Math.abs(bounds.min[1]) > 1e-6 || dimensions.some((v, k) => Math.abs(v - [11.1236, 4.8983, 10.0012][k]) > 0.0001)) fail('Dimension mismatch');
  console.log(JSON.stringify({ status: 'PASS', bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, triangles, textures, dimensions: { w: dimensions[0], d: dimensions[2], h: dimensions[1] }, floorY: bounds.min[1], entrance: { x: -1.79658, z: 4.5506, facing: '+z', verifiedInGLB: doorFound }, bakedVertexColors: true, allMaterialsOpaque: true }, null, 2));
}

async function render() {
  const require = createRequire(`${BASE}/refine/view-b.cjs`);
  const { chromium } = require('playwright');
  const files = new Map([['a'.repeat(64), fs.readFileSync(ORIGINAL)], ['b'.repeat(64), fs.readFileSync(process.argv[2] === 'render-original' ? ORIGINAL : REFINED)]]);
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    if (url.startsWith('/f/')) { res.writeHead(200); res.end(files.get(url.slice(3))); return; }
    const file = path.join(`${BASE}/refine`, url.replace(/^\/+/, ''));
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
    page.on('pageerror', (error) => console.error(error.message));
    await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
    await page.evaluate(async () => {
      const g = document.getElementById('g'); g.replaceChildren();
      const css = document.createElement('style');
      css.textContent = '.c{width:720px;font:18px sans-serif;line-height:32px}.c img{width:720px;height:500px}';
      document.head.append(css);
      for (const [label, hash, angle] of [['Original · front', 'orig', 0.50], ['Refined · front', 'new', 0.50], ['Original · rear', 'orig', Math.PI + 0.65], ['Refined · rear', 'new', Math.PI + 0.65]]) {
        const T = THREE, canvas = document.createElement('canvas'); canvas.width = 1440; canvas.height = 1000;
        const r = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); r.outputEncoding = T.sRGBEncoding;
        const scene = new T.Scene(); scene.background = new T.Color(0xe6e5d9);
        scene.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, 0.8));
        const sun = new T.DirectionalLight(0xffffff, 0.45); sun.position.set(-4, 9, 5); scene.add(sun);
        const floor = new T.Mesh(new T.BoxGeometry(16, 0.02, 16), new T.MeshStandardMaterial({ color: 0xd7c5a2 })); floor.position.y = -0.01; scene.add(floor);
        const model = await EduGLBLoader.loadHash((hash === 'orig' ? 'a' : 'b').repeat(64));
        for (const part of model.meshes) { const mesh = new T.Mesh(part.geometry, part.material); mesh.matrix.copy(part.matrixWorld); mesh.matrixAutoUpdate = false; scene.add(mesh); }
        const camera = new T.PerspectiveCamera(49, 1.44, 0.05, 100);
        camera.position.set(Math.sin(angle) * 15, 8.4, Math.cos(angle) * 15); camera.lookAt(0, 1.9, 0); r.render(scene, camera);
        const cell = document.createElement('div'); cell.className = 'c'; const image = new Image(); image.src = canvas.toDataURL(); cell.append(image, document.createTextNode(label)); g.append(cell); r.dispose(); r.forceContextLoss?.();
      }
      await Promise.all([...document.images].map((image) => image.decode()));
    });
    const output = `${BASE}/oc/runs/bld-cct-l14-01-b-v1/cmp.png`;
    await page.screenshot({ path: output, fullPage: true });
    console.log(JSON.stringify({ comparison: output, framing: 'Full original dimensions, same game loader and lighting' }));
  } finally { await browser.close(); await new Promise((resolve) => server.close(resolve)); }
}

if (process.argv[2] === 'check') await checkFinal();
else if (process.argv[2] === 'parts') console.log(JSON.stringify(originalParts(), null, 2));
else if (process.argv[2]?.startsWith('render')) await render();
else for (const file of process.argv[2] === 'original' ? [ORIGINAL] : [ORIGINAL, REFINED]) console.log(JSON.stringify(inspect(file), null, 2));
