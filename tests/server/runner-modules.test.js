// The local gateway runs a game from a temp folder that has no node_modules. A game with dependencies
// gets its own folder's node_modules through NODE_PATH (local only); without them installed the
// gateway says what to do instead of starting a game that cannot require its modules.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { GameRunner } from '../../tools/dev-gateway/runner.js';
import { ROOT } from './helpers.js';

const temp = mkdtempSync(join(tmpdir(), 'tg-runner-modules-'));
const runners = [];
after(async () => { for (const r of runners) await r.dispose(); rmSync(temp, { recursive: true, force: true }); });

/** A copy of _example whose server.js requires a dependency named `tg-fake-dep`. */
function gameWithDependency(name) {
  const dir = join(temp, name);
  cpSync(join(ROOT, 'server-games', '_example'), dir, { recursive: true });
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  pkg.dependencies = { 'tg-fake-dep': '1.0.0' };
  writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
  writeFileSync(join(dir, 'server.js'), `'use strict';\nconst dep = require('tg-fake-dep');\nrequire('http').createServer((req, res) => { res.writeHead(200); res.end(dep.hello); }).listen(Number(process.env.PORT), '127.0.0.1');\n`);
  return dir;
}
const track = (runner) => { runners.push(runner); return runner; };

test('runner: dependencies declared but node_modules missing -> a clear error, the game is not started', async () => {
  const dir = gameWithDependency('_missing');
  const runner = track(new GameRunner({ gameId: '_missing', dir }));
  await assert.rejects(runner.start(), /npm ci --ignore-scripts/);
  assert.equal(runner.status, 'error');
  assert.equal(runner.child, null);
});

test('runner: node_modules next to the game is put on NODE_PATH for the child (local only)', async () => {
  const dir = gameWithDependency('_present');
  mkdirSync(join(dir, 'node_modules', 'tg-fake-dep'), { recursive: true });
  writeFileSync(join(dir, 'node_modules', 'tg-fake-dep', 'index.js'), "module.exports = { hello: 'from the game folder' };\n");
  const runner = track(new GameRunner({ gameId: '_present', dir }));
  // the zip is built without node_modules; the child still finds the module
  assert.ok(!(await import('../../tools/lib/zip.js')).readZip(runner.describe().zip).some((e) => e.path.includes('node_modules')));
  await runner.start().catch(() => {}); // the fake server has no /api/health: only that the process started and required the module matters
  assert.ok(runner.log.every((l) => !/Cannot find module/.test(l)), runner.log.join('\n'));
  assert.ok(existsSync(runner.workDir) && !existsSync(join(runner.workDir, 'node_modules')), 'the temp folder has no node_modules of its own');
});

test('runner: a game without dependencies needs no node_modules and gets no NODE_PATH (the _example)', async () => {
  const runner = track(new GameRunner({ gameId: 'plain', dir: join(ROOT, 'server-games', '_example') }));
  await runner.start();
  assert.equal(runner.status, 'running');
});
