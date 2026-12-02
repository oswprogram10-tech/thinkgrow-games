// Uses the supplied viewer's exact loader, lighting and cameras. A completed GPU
// frame is captured before disposing its context; front/back pairs are arranged
// with the original on the left and the refinement on the right.
import { createRequire } from 'node:module';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { resolve, join } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const viewer = scratch + 'refine', run = scratch + 'oc/runs/prp274';
const require = createRequire(viewer + '/ev.cjs'), { chromium } = require('playwright');
const files = new Map(), models = [];
for (const line of readFileSync(run + '/list.tsv', 'utf8').trim().split('\n')) {
  const [, short, path, name] = line.split('\t');
  const hashes = [];
  for (const file of [viewer + '/orig-bld/' + short + '.glb', new URL('../../../' + path.split('/').pop(), import.meta.url)]) {
    const data = readFileSync(file), hash = createHash('sha256').update(data).digest('hex');
    files.set(hash, data); hashes.push(hash);
  }
  models.push({ name, hashes });
}
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) { const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); res.end(data); return; }
  const file = resolve(join(viewer, url.replace(/^\/+/, '')));
  if (!file.startsWith(viewer + '/') || !existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * models.length * 2 } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(async models => {
    const T = THREE, g = document.getElementById('g');
    for (const model of models) for (const [view, angle] of [['앞', 0.55], ['뒤', Math.PI + 0.7]]) {
      for (let kind = 0; kind < 2; kind++) {
        const canvas = document.createElement('canvas'); canvas.width = 960; canvas.height = 720;
        const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
        renderer.outputEncoding = T.sRGBEncoding;
        const scene = new T.Scene(); scene.background = new T.Color(0xe6e5d9);
        scene.add(new T.HemisphereLight(0xfff8e9, 0x9eaa9a, 0.8));
        const sun = new T.DirectionalLight(0xffffff, 0.45); sun.position.set(-4, 9, 5); scene.add(sun);
        const floor = new T.Mesh(new T.BoxGeometry(4, 0.02, 4), new T.MeshStandardMaterial({ color: 0xd7c5a2 }));
        floor.position.y = -0.01; scene.add(floor);
        const glb = await EduGLBLoader.loadHash(model.hashes[kind]);
        for (const part of glb.meshes) {
          const mesh = new T.Mesh(part.geometry, part.material); mesh.matrix.copy(part.matrixWorld); mesh.matrixAutoUpdate = false; scene.add(mesh);
        }
        const camera = new T.PerspectiveCamera(32, 4 / 3, 0.05, 50);
        camera.position.set(Math.sin(angle) * 6.1, 6.1 * 0.62, Math.cos(angle) * 6.1); camera.lookAt(0, 1.22, 0);
        renderer.render(scene, camera); renderer.getContext().finish();
        const image = new Image(); image.src = canvas.toDataURL(); await image.decode();
        const cell = document.createElement('div'); cell.className = 'c'; cell.append(image, document.createTextNode(`${model.name} ${kind ? '개선' : '원본'} · ${view}`)); g.append(cell);
        renderer.dispose(); renderer.forceContextLoss?.();
      }
    }
  }, models);
  await page.screenshot({ path: run + '/cmp.png', fullPage: true });
  console.log('Final front/back comparison: ' + run + '/cmp.png');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
