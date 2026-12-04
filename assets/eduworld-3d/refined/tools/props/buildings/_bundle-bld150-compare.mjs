// Same game loader, lighting, camera, and viewer as the supplied ev.cjs.
// Arrange each original/refined pair side by side for both front and rear.
import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const viewer = `${scratch}/refine`, run = `${scratch}/oc/runs/bld150`;
const refined = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const { chromium } = createRequire(`${viewer}/ev.cjs`)('playwright');
const files = new Map(), list = [];
for (const line of readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n')) {
  const [, short, library, name] = line.split('\t');
  const pair = [
    ['원본', `${viewer}/orig-bld/${short}.glb`],
    ['개선', `${refined}/${basename(library)}`],
  ].map(([suffix, file]) => {
    const bytes = readFileSync(file), hash = createHash('sha256').update(bytes).digest('hex');
    files.set(hash, bytes);
    return { label: `${name} ${suffix}`, name: hash, dist: 22, ly: 1.89 };
  });
  for (const view of [['앞', 0.55], ['뒤', Math.PI + 0.7]])
    for (const model of pair) list.push({ ...model, views: [view] });
}
const server = http.createServer((request, response) => {
  const url = decodeURIComponent(request.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    response.writeHead(bytes ? 200 : 404); response.end(bytes); return;
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { response.writeHead(404); response.end(); return; }
  response.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(response);
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * list.length / 2 } });
  page.on('pageerror', (error) => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate((models) => window.draw(models), list);
  await page.screenshot({ path: `${run}/cmp.png`, fullPage: true });
  console.log(`${run}/cmp.png: ${rowsLabel()}`);
} finally {
  await browser?.close();
  await new Promise((done) => server.close(done));
}

function rowsLabel() { return 'four original/refined pairs, front and rear, 960 x 3040'; }
