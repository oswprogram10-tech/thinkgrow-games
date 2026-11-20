'use strict';
// Static files from one folder. Refuses anything that could leave the folder:
// "..", backslashes, NUL, hidden files (dot names), drive letters and symlinks.
const fs = require('node:fs');
const path = require('node:path');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

const CLIENT_FILE = path.join(__dirname, 'client', 'tg-client.js');

function deny(res, status) {
  const body = status === 404 ? 'not found' : status === 400 ? 'bad request' : 'forbidden';
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
  return true;
}

function sendFile(req, res, file, size) {
  const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
  res.writeHead(200, {
    'Content-Type': type,
    'Content-Length': size,
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-cache',
  });
  if (req.method === 'HEAD') { res.end(); return true; }
  const stream = fs.createReadStream(file);
  stream.on('error', () => res.destroy());
  stream.pipe(res);
  return true;
}

/**
 * @param {string} root  folder to serve
 * @param {{mounts?: Object<string, string|null>}} [options]
 *   mounts maps a URL path to one fixed file. By default '/tg-client.js' is the
 *   kit's client script, so pages can use <script src="tg-client.js">.
 * @returns {(req, res, pathname) => boolean}  true when the request was answered.
 */
function serveStatic(root, options = {}) {
  const base = path.resolve(root);
  const mounts = { '/tg-client.js': CLIENT_FILE, ...(options.mounts || {}) };
  return function handle(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return false;
    if (Object.prototype.hasOwnProperty.call(mounts, pathname) && mounts[pathname]) {
      try {
        const st = fs.statSync(mounts[pathname]);
        return sendFile(req, res, mounts[pathname], st.size);
      } catch { return deny(res, 404); }
    }
    let decoded;
    try { decoded = decodeURIComponent(pathname); } catch { return deny(res, 400); }
    if (decoded.includes('\0') || decoded.includes('\\') || !decoded.startsWith('/')) return deny(res, 403);
    const parts = decoded.split('/').filter((p) => p !== '');
    for (const part of parts) {
      if (part === '.' || part === '..' || part.startsWith('.') || part.includes(':')) return deny(res, 403);
    }
    let current = base;
    for (const part of parts) {
      current = path.join(current, part);
      let st;
      try { st = fs.lstatSync(current); } catch { return deny(res, 404); }
      if (st.isSymbolicLink()) return deny(res, 403);
    }
    if (current !== base && !current.startsWith(base + path.sep)) return deny(res, 403);
    let st;
    try { st = fs.lstatSync(current); } catch { return deny(res, 404); }
    if (st.isDirectory()) {
      const index = path.join(current, 'index.html');
      try {
        const ist = fs.lstatSync(index);
        if (!ist.isFile()) return deny(res, 404);
        return sendFile(req, res, index, ist.size);
      } catch { return deny(res, 404); }
    }
    if (!st.isFile()) return deny(res, 404);
    return sendFile(req, res, current, st.size);
  };
}

module.exports = { serveStatic, TYPES };
