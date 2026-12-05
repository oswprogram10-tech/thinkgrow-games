// The supplied viewer and game lighting, with original/refined columns for each front/back pair.
import { readFileSync, existsSync, statSync, createReadStream } from 'node:fs';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { resolve, basename, join } from 'node:path';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/';
const viewer = scratch + 'refine', run = scratch + 'oc/runs/bld214';
const refined = new URL('../../../', import.meta.url);
const { chromium } = createRequire(join(viewer, 'ev.cjs'))('playwright');
const files = new Map(), items = [];
for (const line of readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n')) {
  const [, short, path, name] = line.split('\t');
  for (const [view, angle] of [['앞', .55], ['뒤', Math.PI + .7]]) {
    for (const [version, file] of [
      ['원본', join(viewer, 'orig-bld', short + '.glb')],
      ['개선', new URL(basename(path), refined)],
    ]) {
      const bytes = readFileSync(file), hash = createHash('sha256').update(bytes).digest('hex');
      files.set(hash, bytes);
      items.push({ label: `${name} · ${version}`, name: hash, dist: 15.4, ly: 1.74, views: [[view, angle]] });
    }
  }
}

const server = createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/f/')) {
    const bytes = files.get(url.slice(3)); res.writeHead(bytes ? 200 : 404); res.end(bytes); return;
  }
  const file = resolve(viewer, '.' + url);
  if (!file.startsWith(viewer + '/') || !existsSync(file) || statSync(file).isDirectory()) {
    res.writeHead(404); res.end(); return;
  }
  res.writeHead(200, { 'Content-Type': file.endsWith('.html') ? 'text/html' : 'text/javascript' });
  createReadStream(file).pipe(res);
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 960, height: 380 * Math.ceil(items.length / 2) } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/ev.html`);
  await page.evaluate(list => window.draw(list), items);
  if (errors.length) throw Error(errors.join('\n'));
  const out = join(run, 'cmp.png');
  await page.screenshot({ path: out, fullPage: true });
  console.log('Final original/refined comparison: ' + out);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
