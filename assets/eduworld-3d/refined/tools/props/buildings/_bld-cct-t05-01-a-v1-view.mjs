// A supplementary full-framing and street-height check. Uses the same game
// loader and lighting as view-b, and only writes the building's own cmp.png.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const file = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t05-01-a-v1.glb';
const output = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld-cct-t05-01-a-v1/cmp.png';
const data = fs.readFileSync(file);
const hash = createHash('sha256').update(data).digest('hex');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/f/' + hash) {
    res.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
    res.end(data);
    return;
  }
  const p = path.join(root, url.replace(/^\/+/, ''));
  if (!p.startsWith(root + '/') || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': p.endsWith('.html') ? 'text/html' : 'text/javascript' });
  fs.createReadStream(p).pipe(res);
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1080 } });
  page.on('pageerror', (e) => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async (hash) => {
    const T = THREE, g = document.getElementById('g');
    const asset = await EduGLBLoader.loadHash(hash);
    for (const [label, camera] of [
      ['Full front, 15 m', [8.0, 7.5, 12.8]],
      ['Full back, 15 m', [-9.0, 7.5, -12.0]],
      ['Front entrance and working bays, 12 m', [0.4, 3.5, 12.0]],
      ['Entrance side, 12 m', [-8.0, 4.2, 9.0]],
    ]) {
      const canvas = document.createElement('canvas'); canvas.width = 1440; canvas.height = 1080;
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.outputEncoding = T.sRGBEncoding;
      const scene = new T.Scene(); scene.background = new T.Color(0xe6e5d9);
      scene.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, .8));
      const sun = new T.DirectionalLight(0xffffff, .45); sun.position.set(-4, 9, 5); scene.add(sun);
      const floor = new T.Mesh(new T.BoxGeometry(14, .02, 14), new T.MeshStandardMaterial({ color: 0xd7c5a2 }));
      floor.position.y = -.01; scene.add(floor);
      for (const part of asset.meshes) {
        const mesh = new T.Mesh(part.geometry, part.material); mesh.matrix.copy(part.matrixWorld); mesh.matrixAutoUpdate = false; scene.add(mesh);
      }
      const cam = new T.PerspectiveCamera(39, 4 / 3, .05, 60); cam.position.set(...camera); cam.lookAt(0, 1.9, 0);
      renderer.render(scene, cam);
      const cell = document.createElement('div'); cell.className = 'c'; cell.style.width = '720px';
      const img = new Image(); img.src = canvas.toDataURL(); img.style.width = '720px'; img.style.height = '540px';
      cell.append(img, document.createTextNode(label)); g.append(cell);
      renderer.dispose(); renderer.forceContextLoss?.();
    }
    await Promise.all([...document.images].map((img) => img.decode()));
  }, hash);
  await page.screenshot({ path: output, fullPage: true });
  console.log('Rendered full-building and street-height entrance checks to ' + output);
} finally {
  await browser?.close();
  server.close();
}
