// Local inspection only: the supplied game viewer, with a lens that fits this wide hall.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const root = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(path.join(root, 'view-b.cjs'));
const { chromium } = require('playwright');
const [output, ...inputs] = process.argv.slice(2);
if (!output || !inputs.length) throw new Error('Expected output.png and label=model.glb arguments.');
const files = new Map();
const list = inputs.map(arg => {
  const split = arg.indexOf('=');
  const data = fs.readFileSync(arg.slice(split + 1));
  const name = createHash('sha256').update(data).digest('hex');
  files.set(name, data);
  return { label: arg.slice(0, split), name };
});
const html = fs.readFileSync(path.join(root, 'view-b.html'), 'utf8')
  .replaceAll('width:480px', 'width:720px')
  .replace('height:360px', 'height:540px')
  .replace('c.width=960;c.height=720', 'c.width=1440;c.height=1080')
  .replace('p.dist||12', 'p.dist||15')
  .replace('PerspectiveCamera(32,', 'PerspectiveCamera(42,')
  .replace('d*.62', 'd*.43')
  .replace('lookAt(0,2,0)', 'lookAt(0,1.65,0)');
const server = http.createServer((request, response) => {
  const url = decodeURIComponent(request.url.split('?')[0]);
  if (url === '/view-b.html') {
    response.writeHead(200, { 'Content-Type': 'text/html' });
    return response.end(html);
  }
  if (url.startsWith('/f/')) {
    const file = files.get(url.slice(3));
    response.writeHead(file ? 200 : 404);
    return response.end(file);
  }
  const file = path.resolve(root, '.' + url);
  if (!file.startsWith(root + '/') || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    response.writeHead(404);
    return response.end();
  }
  response.writeHead(200, { 'Content-Type': 'text/javascript' });
  fs.createReadStream(file).pipe(response);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 560 * list.length } });
  page.on('pageerror', error => { throw error; });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(models => window.draw(models), list);
  await page.screenshot({ path: output, fullPage: true });
  console.log(`Saved full-building comparison: ${output}`);
} finally {
  await browser?.close();
  server.close();
}
