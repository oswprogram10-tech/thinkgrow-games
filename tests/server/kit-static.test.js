import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { request } from 'node:http';
import { http } from './helpers.js';

const require = createRequire(import.meta.url);
const { serveStatic } = require('../../server-kit/static.js');

let base;
let server;
let url;
let linkWorks = false;

before(async () => {
  base = mkdtempSync(join(tmpdir(), 'tg-static-'));
  const root = join(base, 'public');
  mkdirSync(join(root, 'sub'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<h1>home</h1>');
  writeFileSync(join(root, 'app.js'), 'console.log(1)');
  writeFileSync(join(root, 'sub', 'index.html'), '<h1>sub</h1>');
  writeFileSync(join(root, 'data.bin2'), 'x');
  writeFileSync(join(root, '.secret'), 'hidden');
  writeFileSync(join(base, 'outside.txt'), 'outside the folder');
  try { symlinkSync(join(base, 'outside.txt'), join(root, 'link.txt')); linkWorks = true; } catch { linkWorks = false; }
  const serve = serveStatic(root);
  server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (!serve(req, res, pathname)) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('game handles it'); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${server.address().port}`;
});
after(() => { server.closeAllConnections(); server.close(); rmSync(base, { recursive: true, force: true }); });

/** Send the path as is (fetch would normalise "..", and we want to see what the server does). */
function raw(path, method = 'GET') {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = request({ host: u.hostname, port: u.port, path, method, agent: false }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text: Buffer.concat(chunks).toString() }));
    });
    req.on('error', reject);
    req.end();
  });
}

test('static: serves files with a type from the extension and nosniff', async () => {
  const js = await http(`${url}/app.js`);
  assert.equal(js.status, 200);
  assert.equal(js.headers['content-type'], 'text/javascript; charset=utf-8');
  assert.equal(js.headers['x-content-type-options'], 'nosniff');
  assert.equal((await http(`${url}/`)).text, '<h1>home</h1>');
  assert.equal((await http(`${url}/sub/`)).text, '<h1>sub</h1>');
  assert.equal((await http(`${url}/sub`)).text, '<h1>sub</h1>');
  assert.equal((await http(`${url}/data.bin2`)).headers['content-type'], 'application/octet-stream');
  const head = await http(`${url}/app.js`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.text, '');
});

test('static: the kit client script is served at /tg-client.js by default', async () => {
  const r = await http(`${url}/tg-client.js`);
  assert.equal(r.status, 200);
  assert.match(r.text, /TgClient/);
});

test('static: paths that leave the folder are refused', async () => {
  for (const path of ['/../outside.txt', '/sub/../../outside.txt', '/%2e%2e/outside.txt', '/%2e%2e%2foutside.txt', '/..%5coutside.txt', '/sub/%2e%2e/%2e%2e/outside.txt', '/%00.html', '/C:/Windows/win.ini', '//etc/passwd']) {
    const r = await raw(path);
    assert.notEqual(r.status, 200, path);
    assert.ok(!r.text.includes('outside the folder'), path);
  }
});

test('static: hidden files, bad escapes and missing files are refused', async () => {
  assert.equal((await raw('/.secret')).status, 403);
  assert.equal((await raw('/sub/.git/config')).status, 403);
  assert.equal((await raw('/%zz')).status, 400);
  assert.equal((await raw('/nope.html')).status, 404);
});

test('static: symlinks are refused', { skip: () => !linkWorks && 'cannot create symlinks here' }, async () => {
  const r = await raw('/link.txt');
  assert.notEqual(r.status, 200);
  assert.ok(!r.text.includes('outside the folder'));
});

test('static: only GET and HEAD are handled, the rest goes back to the game', async () => {
  const r = await http(`${url}/app.js`, { method: 'POST', body: '{}' });
  assert.equal(r.text, 'game handles it');
});

test('static: a null mount lets the game folder file win over the default client file', async () => {
  const root = mkdtempSync(join(tmpdir(), 'tg-static2-'));
  writeFileSync(join(root, 'tg-client.js'), 'own');
  const serve = serveStatic(root, { mounts: { '/tg-client.js': null } });
  const own = createServer((req, res) => { if (!serve(req, res, new URL(req.url, 'http://x').pathname)) res.end('?'); });
  await new Promise((r) => own.listen(0, '127.0.0.1', r));
  try {
    assert.equal((await http(`http://127.0.0.1:${own.address().port}/tg-client.js`)).text, 'own');
  } finally { own.closeAllConnections(); own.close(); rmSync(root, { recursive: true, force: true }); }
});
