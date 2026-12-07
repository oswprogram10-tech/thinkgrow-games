// Supplemental street-height inspection; uses the same game loader and lighting.
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const model = readFileSync(new URL('../../../ew3d-bld-cct-t07-01-b-v1.glb', import.meta.url));
const hash = createHash('sha256').update(model).digest('hex');
const output = join(scratch, 'oc/runs/bld-cct-t07-01-b-v1/street.png');
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { res.writeHead(200); return res.end(model); }
  const path = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(path) || statSync(path).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': path.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(path).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(async hash => {
    const T = window.THREE, canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 800;
    document.body.replaceChildren(canvas);
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    renderer.outputEncoding = T.sRGBEncoding;
    const scene = new T.Scene(); scene.background = new T.Color(0xe6e5d9);
    scene.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, .8));
    const sun = new T.DirectionalLight(0xffffff, .45); sun.position.set(-4, 9, 5); scene.add(sun);
    const floor = new T.Mesh(new T.BoxGeometry(18, .02, 18), new T.MeshStandardMaterial({ color: 0xd7c5a2 }));
    floor.position.y = -.01; scene.add(floor);
    const model = await window.EduGLBLoader.loadHash(hash);
    for (const part of model.meshes) {
      const mesh = new T.Mesh(part.geometry, part.material);
      mesh.matrix.copy(part.matrixWorld); mesh.matrixAutoUpdate = false; scene.add(mesh);
    }
    const camera = new T.PerspectiveCamera(39, 1.5, .05, 60);
    camera.position.set(3.25, 3.50, 12.3); camera.lookAt(0, 1.65, .15);
    renderer.render(scene, camera);
  }, hash);
  await page.screenshot({ path: output });
  console.log(output);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
