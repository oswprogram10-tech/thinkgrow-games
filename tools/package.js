#!/usr/bin/env node
// Build game packages:  node tools/package.js games/<id> [games/<id2> ...] [--out dist]
//                       node tools/package.js --all            (every games/<id>, not _examples)
// Exit code 1 if any game fails. The zip is what you upload to the app.
import { mkdirSync, readdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPackage, inspectZip } from './lib/build.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function parseArgs(argv) {
  const out = { dirs: [], outDir: join(ROOT, 'dist'), all: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out') out.outDir = resolve(argv[++i]);
    else if (argv[i] === '--all') out.all = true;
    else if (argv[i] === '--help' || argv[i] === '-h') out.help = true;
    else out.dirs.push(resolve(argv[i]));
  }
  if (out.all) {
    const games = join(ROOT, 'games');
    for (const e of readdirSync(games, { withFileTypes: true })) {
      if (e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('.')) out.dirs.push(join(games, e.name));
    }
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
if (args.help || (!args.dirs.length && !args.all)) {
  console.log('사용법: node tools/package.js games/<id> [...] [--out dist] | --all');
  process.exit(args.help ? 0 : 2);
}
let failed = 0;
for (const dir of args.dirs) {
  if (!existsSync(dir)) { console.error(`✗ ${dir}: 폴더가 없습니다`); failed += 1; continue; }
  const r = buildPackage(dir);
  for (const w of r.warnings) console.warn(`  ! ${w}`);
  if (!r.ok) {
    console.error(`✗ ${dir}`);
    for (const e of r.errors) console.error(`  - ${e}`);
    failed += 1;
    continue;
  }
  const check = inspectZip(r.zip);
  if (!check.ok) {
    console.error(`✗ ${dir}: 만든 zip이 다시 읽기 검사에서 실패했습니다`);
    for (const e of check.errors) console.error(`  - ${e}`);
    failed += 1;
    continue;
  }
  mkdirSync(args.outDir, { recursive: true });
  const target = join(args.outDir, r.fileName);
  writeFileSync(target, r.zip);
  console.log(`✓ ${r.manifest.id}@${r.manifest.version} → ${target}`);
  console.log(`  파일 ${r.files.length}개, ${r.zip.length} bytes, sha256 ${r.sha256}`);
  console.log(`  권한: ${r.manifest.permissions.join(', ') || '(없음)'} · SDK ${r.manifest.sdkVersion}`);
}
process.exit(failed ? 1 : 0);
