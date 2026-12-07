// Bundle-only visual QA using ev.html's unchanged game loader, lights, and draw function.
// Present each original directly beside its refinement, for both front and back views.
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const output = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld395/cmp.png';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const require = createRequire(join(root, 'ev.cjs'));
const { chromium } = require('playwright');
const files = new Map(), list = [];
const names = ['숭례문', '기자의 대피라미드', '치첸이트사 엘 카스티요', '사그라다 파밀리아'];
for (let i = 0; i < 4; i++) {
  const short = `landmark-her-${10 + i}-v1`;
  for (const view of [['앞', 0.55], ['뒤', Math.PI + 0.7]]) for (const [kind, file] of [
    ['원본', join(root, 'orig-bld', `${short}.glb`)],
    ['개선', join(refined, `ew3d-${short}.glb`)],
  ]) {
    const data = readFileSync(file), hash = createHash('sha256').update(data).digest('hex');
    files.set(hash, data);
    list.push({ label: `${names[i]} ${kind}`, name: hash, dist: 34, ly: 8, views: [view] });
  }
}
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const data = files.get(url.slice(3)); res.writeHead(data ? 200 : 404); return res.end(data);
  }
  const file = join(root, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 3040 } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(async models => {
    const Camera = THREE.PerspectiveCamera;
    let cameraIndex = 0;
    // The tall landmark needs a wider vertical field, rather than clipping its crown or doorway.
    // All geometry, viewing distances, angles, materials, and lighting remain the ev.cjs setup.
    THREE.PerspectiveCamera = function (fov, aspect, near, far) {
      const tall = cameraIndex++ >= 12;
      return new Camera(tall ? 42 : fov, aspect, near, tall ? 80 : far);
    };
    THREE.PerspectiveCamera.prototype = Camera.prototype;
    await window.draw(models);
  }, list);
  await page.screenshot({ path: output, fullPage: true });
  console.log(`Rendered ${list.length} original/refined views to ${basename(output)}`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
