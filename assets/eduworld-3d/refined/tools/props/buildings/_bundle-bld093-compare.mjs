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
  for (const [view, angle] of [['앞', .55], ['뒤', Math.PI + .7]]) {
    for (const [version, file] of models) {
      const body = readFileSync(file), name = createHash('sha256').update(body).digest('hex');
      const { json } = readGlb(file);
      const accessors = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
      const bounds = { min: [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))),
        max: [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k]))) };
      files.set(name, body);
      list.push({ label: title + ' · ' + version, name, dist, ly: 2.29, views: [[view, angle]], bounds });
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
    // Fit the complete bounds with a little margin. The original/refined pairs
    // have identical bounds, so this chooses identical cameras for each pair.
    return items.map(item => {
      const T = THREE, angle = item.views[0][1], h = item.bounds.max[1], corners = [];
      for (const x of [item.bounds.min[0], item.bounds.max[0]])
        for (const y of [0, h]) for (const z of [item.bounds.min[2], item.bounds.max[2]]) corners.push(new T.Vector3(x, y, z));
      let fit;
      for (let distance = item.dist; distance <= 15 && !fit; distance += .25) {
        let best = { score: Infinity };
        for (let ly = h * .25; ly <= h * .75; ly += .05) {
          const cam = new T.PerspectiveCamera(32, 4 / 3, .05, 50);
          cam.position.set(Math.sin(angle) * distance, distance * .62, Math.cos(angle) * distance);
          cam.lookAt(0, ly, 0); cam.updateMatrixWorld();
          const score = Math.max(...corners.map(corner => {
            const p = corner.clone().project(cam); return Math.max(Math.abs(p.x) / .90, Math.abs(p.y) / .88);
          }));
          if (score < best.score) best = { score, dist: distance, ly };
        }
        if (best.score <= 1) fit = best;
      }
      if (!fit) throw Error('Cannot frame building within 15 m: ' + item.label);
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
