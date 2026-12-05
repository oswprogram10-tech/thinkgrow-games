import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = `${scratch}/refine`, run = `${scratch}/oc/runs/bld442`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const { chromium } = createRequire(`${viewer}/ev.cjs`)('playwright');
const files = new Map(), list = [];
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => line.split('\t'));
for (const [, short, , name] of rows) for (const [view, angle] of [['앞', .55], ['뒤', Math.PI + .7]]) {
  for (const [label, file] of [['원본', `${viewer}/orig-bld/${short}.glb`], ['개선', `${refined}ew3d-${short}.glb`]]) {
    const body = readFileSync(file), hash = createHash('sha256').update(body).digest('hex');
    files.set(hash, body);
    list.push({ label: `${name} ${label}`, name: hash, dist: 14.6, ly: 2.82, views: [[view, angle]] });
  }
}
// Reuse ev.html and the game's loader/light verbatim; order each original and
// refinement beside one another for both views, rather than in separate rows.
const staticFiles = new Map(['ev.html', 'three.min.js', 'src/glb-loader.js'].map(file => [file, readFileSync(`${viewer}/${file}`)]));
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const body = url.startsWith('/f/') ? files.get(url.slice(3)) : staticFiles.get(url.slice(1));
  res.writeHead(body ? 200 : 404, { 'Content-Type': url.endsWith('.html') ? 'text/html' : url.startsWith('/f/') ? 'model/gltf-binary' : 'text/javascript' });
  res.end(body);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * 6 } });
  page.on('pageerror', e => { throw e; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(items => window.draw(items), list);
  await page.screenshot({ path: `${run}/cmp.png`, fullPage: true });
  console.log(`${run}/cmp.png: all three final models, front and back, original left / refined right`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
