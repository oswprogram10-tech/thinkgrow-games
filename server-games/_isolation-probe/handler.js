'use strict';
// HTTP side of the isolation probe. Only a teacher may run it or read the last result.
// The request body is never used: the addresses that get tried are fixed in probe.js.
const path = require('node:path');
const { requireContext } = require('./kit/context');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const { sendJson, readBody } = require('./kit/http');
const { runProbe } = require('./probe');

const RATE_MAX = 3;
const RATE_WINDOW_MS = 60 * 1000;

/**
 * @param {{probeDeps?: object, now?: () => number}} [options] tests inject fake connections and a clock
 */
function createHandler(options = {}) {
  const now = options.now || (() => Date.now());
  const serve = serveStatic(path.join(__dirname, 'public'));
  const starts = []; // times of the accepted runs inside the window
  let running = false;
  let last = null;

  async function runApi(req, res, pathname, ctx) {
    if (ctx.role !== 'teacher') return sendJson(res, 403, { error: 'teacher_only' });
    if (pathname === '/api/last' && req.method === 'GET') return sendJson(res, 200, { result: last });
    if (pathname === '/api/probe' && req.method === 'POST') {
      try { await readBody(req, 4096); } catch (err) { return sendJson(res, err.status || 400, { error: 'bad_body' }); } // read and ignored
      const t = now();
      while (starts.length && t - starts[0] >= RATE_WINDOW_MS) starts.shift();
      if (running) return sendJson(res, 429, { error: 'busy', message: '확인이 이미 실행 중입니다.' });
      if (starts.length >= RATE_MAX) {
        const retry = Math.max(1, Math.ceil((RATE_WINDOW_MS - (t - starts[0])) / 1000));
        return sendJson(res, 429, { error: 'rate_limited', message: '1분에 3번까지만 실행할 수 있습니다.', retry_after_seconds: retry }, { 'Retry-After': String(retry) });
      }
      starts.push(t);
      running = true;
      try {
        last = { ...(await runProbe(options.probeDeps)), ran_at: new Date(now()).toISOString() };
      } finally { running = false; }
      return sendJson(res, 200, { result: last });
    }
    return sendJson(res, 404, { error: 'not_found' });
  }

  return (req, res) => {
    const { pathname } = new URL(req.url, 'http://x');
    if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
    if (state.handle(req, res, pathname)) return;
    const ctx = requireContext(req, res);
    if (!ctx) return;
    if (!state.guard(req, res, ctx)) return;
    if (pathname.startsWith('/api/')) {
      runApi(req, res, pathname, ctx).catch((err) => {
        console.error('probe failed:', err && err.code ? err.code : 'error'); // never print the error text (could carry a value)
        if (!res.headersSent) sendJson(res, 500, { error: 'internal' }); else res.destroy();
      });
      return;
    }
    if (serve(req, res, pathname)) return;
    sendJson(res, 404, { error: 'not_found' });
  };
}

module.exports = { createHandler, RATE_MAX, RATE_WINDOW_MS };
