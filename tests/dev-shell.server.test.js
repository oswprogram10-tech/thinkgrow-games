import { test, after, before } from 'node:test';
import assert from 'node:assert/strict';
import { startDevShell } from '../tools/dev-shell/server.js';
import { gameCsp } from '../tools/dev-shell/csp.js';
import { EXAMPLE_DIR } from './helpers.js';

let shell;
before(async () => { shell = await startDevShell({ source: EXAMPLE_DIR, port: 0, quiet: true }); });
after(async () => { await shell?.close(); });

test('shell and game run on different origins', () => {
  assert.notEqual(shell.shellOrigin, shell.gameOrigin);
});

test('game files carry the production sandbox CSP and CORS header', async () => {
  const res = await fetch(`${shell.gameOrigin}/index.html`);
  assert.equal(res.status, 200);
  const csp = res.headers.get('content-security-policy');
  assert.equal(csp, gameCsp(shell.shellOrigin));
  assert.match(csp, /^sandbox allow-scripts allow-forms;/);
  assert.ok(!csp.includes('allow-same-origin'));
  assert.match(csp, /connect-src 'none'/);
  assert.match(csp, /script-src 'self'(;|$)/);
  assert.match(csp, new RegExp(`frame-ancestors ${shell.shellOrigin}(;|$)`));
  assert.equal(res.headers.get('access-control-allow-origin'), '*');
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const sdk = await fetch(`${shell.gameOrigin}/thinkgrow-game-sdk.js`);
  assert.equal(sdk.status, 200, 'the SDK is served from the package root');
  assert.match(sdk.headers.get('content-type'), /text\/javascript/);
  const missing = await fetch(`${shell.gameOrigin}/nope.js`);
  assert.equal(missing.status, 404);
  assert.ok(missing.headers.get('content-security-policy'), '404s are sandboxed too');
  assert.equal((await fetch(`${shell.gameOrigin}/index.html`, { method: 'POST' })).status, 405);
});

test('the shell origin serves only the shell, sdk/ and tools/dev-shell/', async () => {
  const info = await (await fetch(`${shell.shellOrigin}/api/info`)).json();
  assert.equal(info.manifest.id, 'example-sums');
  assert.equal(info.sandbox, 'allow-scripts allow-forms');
  assert.equal(info.gameUrl, `${shell.gameOrigin}/index.html`);
  assert.deepEqual(info.errors, []);
  for (const path of ['/', '/tools/dev-shell/shell.js', '/sdk/schema/v1/index.json', '/sdk/thinkgrow-game-sdk.js']) {
    assert.equal((await fetch(`${shell.shellOrigin}${path}`)).status, 200, path);
  }
  for (const path of ['/package.json', '/tools/lib/build.js', '/sdk/../package.json', '/%2e%2e/package.json', '/games/_example/main.js']) {
    assert.equal((await fetch(`${shell.shellOrigin}${path}`)).status, 404, path);
  }
});
