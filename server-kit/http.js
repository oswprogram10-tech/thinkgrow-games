'use strict';
// Small HTTP helpers shared by the kit modules. No dependencies.

/** Write a JSON response. Always no-store: game state must never be cached. */
function sendJson(res, status, body, headers = {}) {
  const data = Buffer.from(JSON.stringify(body));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': data.length,
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(data);
}

/**
 * Read a request body up to `limit` bytes.
 * Rejects with an error that has `.status` (413 when too large). A body that is too large is
 * read to its end without keeping it (up to `limit` + 16MB), so the client can finish sending
 * and sees a clean 413 instead of a reset connection.
 */
function readBody(req, limit) {
  const DRAIN_EXTRA = 16 * 1024 * 1024;
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let exceeded = false;
    let done = false;
    const fail = (err) => { if (!done) { done = true; reject(err); } };
    const tooLarge = () => Object.assign(new Error('body too large'), { status: 413 });
    const declared = Number(req.headers['content-length']);
    if (Number.isFinite(declared) && declared > limit + DRAIN_EXTRA) { fail(tooLarge()); req.resume(); return; }
    req.on('data', (chunk) => {
      if (done) return;
      size += chunk.length;
      if (size > limit + DRAIN_EXTRA) { fail(tooLarge()); return; }
      if (size > limit) { exceeded = true; chunks.length = 0; return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (done) return;
      if (exceeded) { fail(tooLarge()); return; }
      done = true;
      resolve(Buffer.concat(chunks));
    });
    req.on('error', fail);
  });
}

/** Read and parse a JSON body. Rejects with `.status` 400 (bad JSON) or 413. */
async function readJson(req, limit = 1024 * 1024) {
  const raw = await readBody(req, limit);
  try {
    return JSON.parse(raw.toString('utf8'));
  } catch {
    const err = new Error('invalid JSON');
    err.status = 400;
    throw err;
  }
}

/** Reject a WebSocket upgrade (or any raw socket request) with a plain HTTP response. */
function rejectUpgrade(socket, status, headers = {}, text = '') {
  const lines = [`HTTP/1.1 ${status} ${text || (status === 403 ? 'Forbidden' : status === 503 ? 'Service Unavailable' : 'Error')}`];
  for (const [k, v] of Object.entries({ Connection: 'close', 'Content-Length': 0, ...headers })) lines.push(`${k}: ${v}`);
  socket.end(lines.join('\r\n') + '\r\n\r\n');
}

module.exports = { sendJson, readBody, readJson, rejectUpgrade };
