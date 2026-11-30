// Optional street-height review using the same loader and light as view-b.cjs.
// Output is the assigned cmp.png; the final comparison is restored with view-b.cjs.
import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createHash } from 'node:crypto';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(root, 'refine');
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const glb = readFileSync(new URL('../../../ew3d-bld-cct-t08-01-a-v1.glb', import.meta.url));
const hash = createHash('sha256').update(glb).digest('hex');
const out = join(root, 'oc/runs/bld-cct-t08-01-a-v1/cmp.png');
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/f/')) {
    res.writeHead(200, { 'Content-Type': 'model/gltf-binary' });
    res.end(glb);
    return;
  }
  const file = join(viewer, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async name => {
    const T = window.THREE;
    const model = await window.EduGLBLoader.loadHash(name);
    document.body.innerHTML = '';
    const views = [
      { angle: 0.10, distance: 12, eye: 2.2, target: 1.30, caption: 'Entrance at 12 m' },
      { angle: 0.50, distance: 8, eye: 3.5, target: 1.25, caption: 'Forecourt at 8 m' },
      { angle: Math.PI + 0.7, distance: 15, eye: 4.3, target: 1.30, caption: 'Service side at 15 m' },
    ];
    for (const view of views) {
      const canvas = document.createElement('canvas'); canvas.width = 1440; canvas.height = 440;
      const r = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      r.outputEncoding = T.sRGBEncoding;
      const scene = new T.Scene(); scene.background = new T.Color(0xe6e5d9);
      scene.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, 0.8));
      const sun = new T.DirectionalLight(0xffffff, 0.45); sun.position.set(-4, 9, 5); scene.add(sun);
      const floor = new T.Mesh(new T.BoxGeometry(16, 0.02, 16), new T.MeshStandardMaterial({ color: 0xd7c5a2 }));
      floor.position.y = -0.01; scene.add(floor);
      for (const part of model.meshes) {
        const mesh = new T.Mesh(part.geometry, part.material); mesh.matrix.copy(part.matrixWorld);
        mesh.matrixAutoUpdate = false; scene.add(mesh);
      }
      const camera = new T.PerspectiveCamera(38, 1440 / 440, 0.05, 50);
      camera.position.set(Math.sin(view.angle) * view.distance, view.eye, Math.cos(view.angle) * view.distance);
      camera.lookAt(0, view.target, 0); r.render(scene, camera);
      const image = new Image(); image.src = canvas.toDataURL();
      image.style.width = '1440px'; image.style.height = '280px'; image.style.objectFit = 'contain';
      const caption = document.createElement('div'); caption.textContent = view.caption;
      caption.style.cssText = 'height:26px;text-align:center;font:17px sans-serif';
      document.body.append(image, caption);
      r.dispose(); r.forceContextLoss?.();
    }
    await Promise.all([...document.images].map(image => image.decode()));
  }, hash);
  await page.screenshot({ path: out, fullPage: true });
  console.log(`Street-height review: ${out}`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
