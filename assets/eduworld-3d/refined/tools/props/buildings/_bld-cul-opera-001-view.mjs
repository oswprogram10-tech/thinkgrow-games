// Use the supplied game's viewer, with enough headroom for the rooftop ballerina.
// No shared viewer files are changed; the HTML framing adjustment is in memory.
import http from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...items] = process.argv.slice(2), files = new Map(), list = [];
for (const item of items) {
  const at = item.indexOf('='), label = item.slice(0, at), file = item.slice(at + 1);
  const body = readFileSync(resolve(file)), hash = createHash('sha256').update(body).digest('hex');
  files.set(hash, body); list.push({ label, name: hash, dist: 14 });
}
if (!existsSync(dirname(out))) throw new Error('Comparison output directory does not exist');
const html = readFileSync(join(root, 'view-b.html'), 'utf8')
  .replace('cam.lookAt(0,2,0)', 'cam.lookAt(0,2.8,0)')
  .replaceAll('width:480px', 'width:640px')
  .replace('height:360px', 'height:480px')
  .replace('c.width=960;c.height=720', 'c.width=1280;c.height=960');
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url === '/view-b.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); return; }
  if (url.startsWith('/f/')) {
    const body = files.get(url.slice(3)); res.writeHead(body ? 200 : 404); res.end(body); return;
  }
  const file = join(root, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 500 * list.length } });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => window.draw(items), list);
  await page.screenshot({ path: out, fullPage: true });
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`Full-height front/back comparison rendered at 14 m: ${out}`);
} finally {
  await browser?.close(); await new Promise(resolve => server.close(resolve));
}
