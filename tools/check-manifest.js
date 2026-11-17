#!/usr/bin/env node
// Check manifest.json files:  node tools/check-manifest.js [games/<id>/manifest.json ...]
// With no arguments it checks every games/*/manifest.json (examples included).
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkManifest } from './lib/manifest.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let targets = process.argv.slice(2).map((p) => resolve(p));
if (!targets.length) {
  const games = join(ROOT, 'games');
  targets = readdirSync(games, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => join(games, e.name, 'manifest.json'))
    .filter((p) => existsSync(p));
}
let failed = 0;
for (const file of targets) {
  let manifest;
  try {
    manifest = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    console.error(`✗ ${file}: JSON 파싱 실패: ${err.message}`);
    failed += 1;
    continue;
  }
  const { errors, warnings } = checkManifest(manifest);
  warnings.forEach((w) => console.warn(`  ! ${w}`));
  if (errors.length) {
    failed += 1;
    console.error(`✗ ${file}`);
    errors.forEach((e) => console.error(`  - ${e}`));
  } else {
    console.log(`✓ ${file} (${manifest.id}@${manifest.version}, 권한: ${manifest.permissions.join(', ') || '없음'})`);
  }
}
if (!targets.length) console.log('검사할 manifest.json이 없습니다.');
process.exit(failed ? 1 : 0);
