// Use the supplied game viewer and lights, arranging each original/refinement
// pair beside one another. A slightly wider B view includes its entire gable.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { SHORTS, readGlb } from './_bundle-bld093-source.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = join(scratch, 'refine');
const requireViewer = createRequire(join(viewer, 'ev.cjs'));
const { chromium } = requireViewer('playwright');
const files = new Map(), list = [];
for (const short of SHORTS) {
  const title = (short.includes('-08-') ? '유제품 전문점' : '두부 전문점') + (short.includes('-b-v1') ? ' B' : ' A');
  const dist = short.includes('-b-v1') ? 12 : 10;
  const models = [['원본', join(viewer, 'orig-bld', short + '.glb')],
    ['개선', fileURLToPath(new URL('../../../ew3d-' + short + '.glb', import.meta.url))]];
  const loaded = models.map(([version, file]) => {
    const body = readFileSync(file), name = createHash('sha256').update(body).digest('hex');
    const { json, accessor } = readGlb(file);
    const points = json.meshes.flatMap(m => m.primitives.flatMap(p => accessor(p.attributes.POSITION)));
    files.set(name, body); return { version, name, points };
  });
  const points = [...new Map(loaded.flatMap(m => m.points).map(p => [p.map(v => v.toFixed(4)).join(','), p])).values()];
  for (const [view, angle] of [['앞', .55], ['뒤', Math.PI + .7]]) {
    for (const { version, name } of loaded) {
      list.push({ label: title + ' · ' + version, name, dist, ly: 2.29, views: [[view, angle]],
        points, cameraKey: short + view });
    }
  }
}
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const body = files.get(url.slice(3)); res.writeHead(body ? 200 : 404); return res.end(body);
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  res.end(readFileSync(file));
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1520 } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  const framed = await page.evaluate(items => {
    // Fit actual vertices: an overall box overstates the height of the empty
    // air beside a small rooftop gable. Each pair shares the union of its two
    // outlines, and therefore uses exactly the same camera.
    const cache = new Map();
    return items.map(item => {
      if (cache.has(item.cameraKey)) return { ...item, ...cache.get(item.cameraKey) };
      const T = THREE, angle = item.views[0][1], h = Math.max(...item.points.map(p => p[1]));
      const points = item.points.map(p => new T.Vector3(...p));
      let fit;
      for (let distance = item.dist; distance <= 15 && !fit; distance += .25) {
        let best = { score: Infinity };
        for (let ly = h * .25; ly <= h * .75; ly += .05) {
          const cam = new T.PerspectiveCamera(32, 4 / 3, .05, 50);
          cam.position.set(Math.sin(angle) * distance, distance * .62, Math.cos(angle) * distance);
          cam.lookAt(0, ly, 0); cam.updateMatrixWorld();
          const score = Math.max(...points.map(point => {
            const p = point.clone().project(cam); return Math.max(Math.abs(p.x) / .90, Math.abs(p.y) / .88);
          }));
          if (score < best.score) best = { score, dist: distance, ly };
        }
        if (best.score <= 1) fit = best;
      }
      if (!fit) throw Error('Cannot frame building within 15 m: ' + item.label);
      cache.set(item.cameraKey, { dist: fit.dist, ly: fit.ly });
      return { ...item, dist: fit.dist, ly: fit.ly };
    });
  }, list);
  await page.evaluate(items => window.draw(items), framed);
  if (errors.length) throw Error(errors.join('\n'));
  await page.screenshot({ path: join(scratch, 'oc/runs/bld093/cmp.png'), fullPage: true });
  console.log('Final comparison: 4 models × original/refined × front/back, ' + basename('cmp.png'));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
