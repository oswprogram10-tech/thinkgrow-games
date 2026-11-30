// Optional street-distance review using the same local game loader and lights
// as view-b.cjs. Only this building and its own scratch image are involved.
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const { chromium } = createRequire(join(viewer, 'view-b.cjs'))('playwright');
const glb = readFileSync(new URL('../../../ew3d-bld-com-magicshop-001-v1.glb', import.meta.url));
const hash = createHash('sha256').update(glb).digest('hex');
const out = join(scratch, 'oc/runs/bld-com-magicshop-001/detail.png');

const server = createServer((req, res) => {
  const path = decodeURIComponent(req.url.split('?')[0]);
  if (path === '/f/' + hash) { res.writeHead(200); res.end(glb); return; }
  const file = join(viewer, path.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 1040 } });
  page.on('pageerror', (e) => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async (hash) => {
    const T = window.THREE, model = await window.EduGLBLoader.loadHash(hash);
    document.body.innerHTML = '';
    Object.assign(document.body.style, { display: 'grid', gridTemplateColumns: '600px 600px', background: '#e6e5d9' });
    const views = [
      { label: 'Front and complete roof · 12 m', d: 12, angle: 0.50, target: [0, 2.65, 0] },
      { label: 'Back and complete roof · 12 m', d: 12, angle: Math.PI + 0.70, target: [0, 2.65, 0] },
      { label: 'Shopfront, entrance and goods · 8 m', d: 8, angle: 0.18, target: [0, 1.60, 1.3], close: true },
      { label: 'Street silhouette · 15 m', d: 15, angle: 0.55, target: [0, 2.65, 0] },
    ];
    for (const view of views) {
      const canvas = document.createElement('canvas'); canvas.width = 1200; canvas.height = 960;
      canvas.style.width = '600px'; canvas.style.height = '480px';
      const r = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
      r.outputEncoding = T.sRGBEncoding;
      const s = new T.Scene(); s.background = new T.Color(0xe6e5d9);
      s.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, 0.8));
      const sun = new T.DirectionalLight(0xffffff, 0.45); sun.position.set(-4, 9, 5); s.add(sun);
      const ground = new T.Mesh(new T.BoxGeometry(14, 0.02, 14), new T.MeshStandardMaterial({ color: 0xd7c5a2 }));
      ground.position.y = -0.01; s.add(ground);
      for (const part of model.meshes) {
        const m = new T.Mesh(part.geometry, part.material);
        m.matrix.copy(part.matrixWorld); m.matrixAutoUpdate = false; s.add(m);
      }
      const camera = new T.PerspectiveCamera(32, 1.25, 0.05, 60);
      camera.position.set(Math.sin(view.angle) * view.d, view.close ? 3.5 : view.d * 0.62, Math.cos(view.angle) * view.d);
      camera.lookAt(...view.target); r.render(s, camera);
      const cell = document.createElement('div'), image = new Image(); image.src = canvas.toDataURL();
      image.style.width = '600px'; image.style.height = '480px';
      cell.style.textAlign = 'center'; cell.append(image, document.createTextNode(view.label)); document.body.append(cell);
      r.dispose(); r.forceContextLoss?.();
    }
    await Promise.all([...document.images].map((i) => i.decode()));
  }, hash);
  await page.screenshot({ path: out, fullPage: true });
  console.log(out);
} finally {
  await browser?.close();
  await new Promise((resolve) => server.close(resolve));
}
