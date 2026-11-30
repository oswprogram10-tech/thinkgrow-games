// Same supplied game-loader viewer and lighting, with enough room for the pantograph.
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { join, resolve, extname } from 'node:path';

const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const require = createRequire(join(viewer, 'view-b.cjs'));
const { chromium } = require('playwright');
const [out, ...inputs] = process.argv.slice(2);
const files = new Map();
const list = inputs.map(input => {
  const eq = input.indexOf('='), label = input.slice(0, eq), file = resolve(input.slice(eq + 1));
  const bytes = readFileSync(file), name = createHash('sha256').update(bytes).digest('hex');
  files.set(name, bytes);
  return { label, name, dist: 14 };
});
const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3));
    res.writeHead(bytes ? 200 : 404);
    res.end(bytes);
    return;
  }
  const file = join(viewer, url.replace(/^\/+/, ''));
  if (!existsSync(file) || statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': extname(file) === '.html' ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 400 * list.length } });
  await page.goto(`http://127.0.0.1:${server.address().port}/view-b.html`);
  await page.evaluate(items => window.draw(items), list);
  await page.screenshot({ path: out, fullPage: true });
  console.log('Rendered final original/refined comparison at 14 m, front and back.');
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
