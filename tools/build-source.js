#!/usr/bin/env node
// Build a game from its source:  node tools/build-source.js <name>
// Runs `npm ci` and `npm run build` in sources/<name>/, then replaces the built files in
// games/<name>/ (everything except manifest.json) with sources/<name>/dist/.
// TG_SKIP_INSTALL=1 skips npm ci (node_modules already installed).
// The built files are committed so the same package can be made again without a build.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const name = process.argv[2];
if (!name || name.startsWith('-') || !/^[a-z0-9][a-z0-9_-]*$/.test(name)) {
  console.log('사용법: node tools/build-source.js <이름>   (sources/<이름>/ 을 빌드해 games/<이름>/ 에 넣습니다)');
  process.exit(2);
}
const sourceDir = join(ROOT, 'sources', name);
const gameDir = join(ROOT, 'games', name);
if (!existsSync(join(sourceDir, 'package.json'))) {
  console.error(`✗ sources/${name}/package.json이 없습니다`);
  process.exit(1);
}

function run(args) {
  console.log(`> npm ${args.join(' ')}   (sources/${name})`);
  const r = spawnSync('npm', args, { cwd: sourceDir, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) {
    console.error(`✗ npm ${args.join(' ')} 실패`);
    process.exit(r.status || 1);
  }
}
if (process.env.TG_SKIP_INSTALL === '1') console.log('(TG_SKIP_INSTALL=1: npm ci skipped)');
else run(['ci']);
run(['run', 'build']);

const dist = join(sourceDir, 'dist');
if (!existsSync(join(dist, 'index.html'))) {
  console.error('✗ dist/index.html이 없습니다. 빌드 결과를 확인하세요.');
  process.exit(1);
}
mkdirSync(gameDir, { recursive: true });
for (const entry of readdirSync(gameDir)) {
  if (entry !== 'manifest.json') rmSync(join(gameDir, entry), { recursive: true, force: true });
}
cpSync(dist, gameDir, { recursive: true });
console.log(`✓ games/${name}/ 갱신 (manifest.json은 그대로)`);
