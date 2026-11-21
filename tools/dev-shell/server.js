#!/usr/bin/env node
// Local fake shell for game development, no app needed.
//
//   node tools/dev-shell/server.js games/<id>            serve the folder (rebuilt on every reload)
//   node tools/dev-shell/server.js dist/<id>-<ver>.zip   serve a built package
//   options: --port 4710 (shell; the game origin uses port+1) --host 127.0.0.1
//            --content set.json  a fake teacher content set (tools/dev-shell/shell-core.js: options.content)
//
// Two origins, like production: the shell page on one port, the game on another,
// with the production sandbox and CSP headers on every game response.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildPackage, collectFiles, inspectZip, SDK_SOURCE } from '../lib/build.js';
import { packageManifest } from '../lib/manifest.js';
import { SDK_FILE_NAME } from '../lib/rules.js';
import { gameHeaders, IFRAME_SANDBOX } from './csp.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.woff': 'font/woff',
  '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json',
  '.md': 'text/markdown; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
};
const typeOf = (p) => TYPES[extname(p).toLowerCase()] || 'application/octet-stream';

export const DEFAULT_START_INFO = Object.freeze({
  runId: 'devrun-0001',
  alias: '연습생 7',
  lang: 'ko',
  mode: 'practice',
  config: {},
});

/** Read the game: a built zip, or a folder packaged on the fly. */
export function loadGame(source) {
  if (statSync(source).isFile()) {
    const r = inspectZip(readFileSync(source));
    return { manifest: r.manifest, contents: r.contents ?? new Map(), errors: r.errors, warnings: r.warnings, mode: 'zip' };
  }
  const built = buildPackage(source);
  if (built.ok) {
    const r = inspectZip(built.zip);
    return { manifest: r.manifest, contents: r.contents, errors: r.errors, warnings: built.warnings, mode: 'folder' };
  }
  // Still serve a broken folder so the developer can see what happens; the shell shows the errors.
  const { files } = collectFiles(source);
  const contents = new Map();
  for (const [rel, full] of files) if (rel !== 'manifest.json') contents.set(rel, readFileSync(full));
  contents.set(SDK_FILE_NAME, readFileSync(SDK_SOURCE));
  let manifest = null;
  try {
    manifest = packageManifest(JSON.parse(readFileSync(join(source, 'manifest.json'), 'utf8')));
    contents.set('manifest.json', Buffer.from(JSON.stringify(manifest)));
  } catch { /* reported below */ }
  return { manifest, contents, errors: built.errors, warnings: built.warnings, mode: 'folder' };
}

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Length': Buffer.byteLength(body), ...headers });
  res.end(body);
}

function listen(server, port, host) {
  return new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolveListen(server.address().port));
  });
}

/**
 * Start both servers. Port 0 picks free ports (tests).
 * @returns {Promise<{shellUrl: string, shellOrigin: string, gameOrigin: string, close: () => Promise<void>}>}
 */
export async function startDevShell({ source, port = 4710, gamePort, host = '127.0.0.1', startInfo = DEFAULT_START_INFO, content = null, quiet = false }) {
  const abs = resolve(source);
  if (!existsSync(abs)) throw new Error(`없는 경로입니다: ${source}`);
  let game = loadGame(abs);
  let shellOrigin = '';
  let gameOrigin = '';

  const gameServer = createServer((req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'method not allowed');
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '');
    const data = game.contents.get(path);
    if (!data) return send(res, 404, 'not found', { 'Content-Type': 'text/plain; charset=utf-8', ...gameHeaders(shellOrigin) });
    res.writeHead(200, { 'Content-Type': typeOf(path), 'Content-Length': data.length, ...gameHeaders(shellOrigin) });
    res.end(req.method === 'HEAD' ? undefined : data);
  });

  const shellServer = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const shellHeaders = {
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'self'; frame-src ${gameOrigin}; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'`,
    };
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const html = readFileSync(join(ROOT, 'tools/dev-shell/shell.html'));
      res.writeHead(200, { 'Content-Type': TYPES['.html'], ...shellHeaders });
      return res.end(html);
    }
    if (url.pathname === '/api/info') {
      if (game.mode === 'folder') game = loadGame(abs); // pick up edits on every shell reload
      const body = JSON.stringify({
        source: game.mode, manifest: game.manifest, errors: game.errors, warnings: game.warnings,
        gameOrigin, gameUrl: game.manifest ? `${gameOrigin}/${game.manifest.entry}` : null,
        sandbox: IFRAME_SANDBOX, startInfo, content,
      });
      return send(res, 200, body, { 'Content-Type': TYPES['.json'], ...shellHeaders });
    }
    // Only sdk/ and tools/dev-shell/ are served from the repo.
    const rel = normalize(decodeURIComponent(url.pathname).replace(/^\/+/, ''));
    const allowed = rel.startsWith(`sdk${sep}`) || rel.startsWith(`tools${sep}dev-shell${sep}`);
    const file = join(ROOT, rel);
    if (!allowed || rel.includes('..') || !existsSync(file) || !statSync(file).isFile()) {
      return send(res, 404, 'not found', shellHeaders);
    }
    const data = readFileSync(file);
    res.writeHead(200, { 'Content-Type': typeOf(file), 'Content-Length': data.length, ...shellHeaders });
    res.end(data);
  });

  const shellPort = await listen(shellServer, port, host);
  const gp = await listen(gameServer, gamePort ?? (port === 0 ? 0 : port + 1), host);
  shellOrigin = `http://${host}:${shellPort}`;
  gameOrigin = `http://${host}:${gp}`;
  if (!quiet) {
    console.log(`dev shell: ${shellOrigin}/  (게임 출처 ${gameOrigin}, ${game.mode})`);
    game.errors.forEach((e) => console.error(`  - ${e}`));
    game.warnings.forEach((w) => console.warn(`  ! ${w}`));
  }
  const close = () => Promise.all([shellServer, gameServer].map((s) => new Promise((r) => {
    s.closeAllConnections?.();
    s.close(() => r());
  }))).then(() => undefined);
  return { shellUrl: `${shellOrigin}/`, shellOrigin, gameOrigin, close };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const argv = process.argv.slice(2);
  const opts = { source: null, port: 4710, host: '127.0.0.1' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--port') opts.port = Number(argv[++i]);
    else if (argv[i] === '--host') opts.host = argv[++i];
    else if (argv[i] === '--content') opts.content = JSON.parse(readFileSync(argv[++i], 'utf8'));
    else opts.source = argv[i];
  }
  if (!opts.source) {
    console.log('사용법: node tools/dev-shell/server.js <games/<id> | dist/<file>.zip> [--port 4710]');
    process.exit(2);
  }
  startDevShell(opts).catch((err) => { console.error(err.message); process.exit(1); });
}
