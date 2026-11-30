// Review this building only, using the game's loader and lighting at street distances.
// The supplied comparison camera clips a 10 m roof; this adds whole-building views at 15 m
// and a front entrance view at 11 m, without changing the supplied viewer.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const REFINE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld-cct-t16-01-a-v1';
const require = createRequire(path.join(REFINE, 'view-b.cjs'));
const { chromium } = require('playwright');
const files = new Map();
const models = [
  ['orig', path.join(REFINE, 'orig-bld/bld-cct-t16-01-a-v1.glb')],
  ['new', '/home/user/thinkgrow-games/assets/eduworld-3d/refined/ew3d-bld-cct-t16-01-a-v1.glb'],
].map(([label, file]) => {
  const data = fs.readFileSync(file), hash = createHash('sha256').update(data).digest('hex');
  files.set(hash, data); return { label, name: hash };
});
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/f/')) {
    const data = files.get(u.slice(3)); res.writeHead(data ? 200 : 404); res.end(data); return;
  }
  const file = path.join(REFINE, u.replace(/^\/+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1160 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.log('pageerror', e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async list => {
    const T = window.THREE, g = document.getElementById('g');
    g.innerHTML = '';
    document.head.insertAdjacentHTML('beforeend', '<style>.c{width:720px}.c img{width:720px;height:360px}.c{height:386px}body{font:15px sans-serif}</style>');
    const views = [
      { label: '앞 · 15 m', angle: 0.52, distance: 15, elevation: 6.3, look: 1.55, fov: 43 },
      { label: '뒤 · 15 m', angle: Math.PI + 0.7, distance: 15, elevation: 6.3, look: 1.55, fov: 43 },
      { label: '출입구 · 11 m', angle: 0.12, distance: 11, elevation: 3.8, look: 1.3, fov: 52 },
    ];
    for (const v of views) for (const p of list) {
      const canvas = document.createElement('canvas'); canvas.width = 1440; canvas.height = 720;
      const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      renderer.outputEncoding = T.sRGBEncoding;
      const scene = new T.Scene(); scene.background = new T.Color(0xe6e5d9);
      scene.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, 0.8));
      const sun = new T.DirectionalLight(0xffffff, 0.45); sun.position.set(-4, 9, 5); scene.add(sun);
      const floor = new T.Mesh(new T.BoxGeometry(25, 0.02, 25), new T.MeshStandardMaterial({ color: 0xd7c5a2 }));
      floor.position.y = -0.01; scene.add(floor);
      const model = await window.EduGLBLoader.loadHash(p.name);
      for (const part of model.meshes) {
        const mesh = new T.Mesh(part.geometry, part.material); mesh.matrix.copy(part.matrixWorld); mesh.matrixAutoUpdate = false; scene.add(mesh);
      }
      const camera = new T.PerspectiveCamera(v.fov, 2, 0.05, 80);
      camera.position.set(Math.sin(v.angle) * v.distance, v.elevation, Math.cos(v.angle) * v.distance);
      camera.lookAt(0, v.look, 0); renderer.render(scene, camera);
      const cell = document.createElement('div'); cell.className = 'c';
      const image = new Image(); image.src = canvas.toDataURL();
      cell.append(image, document.createTextNode(`${p.label} · ${v.label}`)); g.append(cell);
      renderer.dispose(); renderer.forceContextLoss?.();
    }
    await Promise.all([...document.images].map(i => i.decode()));
  }, models);
  await page.screenshot({ path: path.join(RUN, 'cmp.png'), fullPage: true });
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
