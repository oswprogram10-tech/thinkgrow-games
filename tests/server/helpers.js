// Helpers for the server-game tests: plain http requests (so headers like Origin can be set),
// a gateway started on free ports with a temp data folder, and the launcher -> run page flow.
import { request as httpRequest } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startDevGateway } from '../../tools/dev-gateway/server.js';

export { ROOT } from '../helpers.js';

/** One HTTP request. Returns {status, headers, text, json()}. */
export function http(url, { method = 'GET', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const data = body === undefined ? null : Buffer.from(typeof body === 'string' ? body : JSON.stringify(body));
    const req = httpRequest({
      host: u.hostname, port: u.port, path: u.pathname + u.search, method, agent: false, timeout: 20000,
      headers: { ...(data ? { 'Content-Length': data.length } : {}), ...headers },
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        resolve({ status: res.statusCode, headers: res.headers, text, json: () => JSON.parse(text) });
      });
    });
    req.on('error', reject);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    if (data) req.write(data);
    req.end();
  });
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function waitUntil(fn, { timeout = 10000, every = 50, message = 'condition' } = {}) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    try { last = await fn(); if (last) return last; } catch (err) { last = err; }
    await sleep(every);
  }
  throw new Error(`timed out waiting for ${message}${last instanceof Error ? `: ${last.message}` : ''}`);
}

/** Start the gateway on free ports with a temp .data folder. close() removes everything. */
export async function startTestGateway(options = {}) {
  const dataDir = mkdtempSync(join(tmpdir(), 'tg-gw-data-'));
  const gateway = await startDevGateway({ port: 0, quiet: true, dataDir, ...options });
  const close = async () => { await gateway.close(); rmSync(dataDir, { recursive: true, force: true }); };
  return { ...gateway, dataDir, close };
}

/**
 * Walk the real flow: launcher page -> POST ticket to the gateway -> run page.
 * @returns {{src, sandbox, allow, page, prefix, base, headers}} src is the game's address on the gateway origin
 */
export async function enter(gw, { game = '_example', klass = 'c1', role = 'student', student = 1, query = '' } = {}) {
  const launcher = await http(`${gw.appOrigin}/?game=${game}&class=${klass}&students=${Math.max(student, 1)}${query}`);
  if (launcher.status !== 200) throw new Error(`launcher ${launcher.status}`);
  const forms = [...launcher.text.matchAll(/<form method="post" action="[^"]*\/server-game-launch"[^>]*>\s*<input type="hidden" name="ticket" value="([^"]+)"><button[^>]*data-role="(\w+)"(?: data-student="(\d+)")?/g)];
  const wanted = forms.find((m) => m[2] === role && (role === 'teacher' || Number(m[3]) === student));
  if (!wanted) throw new Error(`no entrance for ${role} ${student}`);
  const page = await http(`${gw.gatewayOrigin}/server-game-launch`, {
    method: 'POST', headers: { Origin: gw.appOrigin, 'Content-Type': 'application/x-www-form-urlencoded' }, body: `ticket=${encodeURIComponent(wanted[1])}`,
  });
  const iframe = /<iframe[^>]*>/.exec(page.text);
  const attr = (name) => (iframe && new RegExp(`\\s${name}="([^"]*)"`).exec(iframe[0])?.[1]) ?? null;
  const srcPath = attr('src');
  return {
    status: page.status, headers: page.headers, page: page.text, sandbox: attr('sandbox'), allow: attr('allow'),
    src: srcPath ? `${gw.gatewayOrigin}${srcPath}` : null, prefix: srcPath ? srcPath.replace(/\/$/, '') : null, base: srcPath ? `${gw.gatewayOrigin}${srcPath.replace(/\/$/, '')}` : null,
  };
}

/** Requests a sandboxed game page would make: Origin "null", no cookies. */
export const asGame = (session, path, options = {}) => http(`${session.base}${path}`, { ...options, headers: { Origin: 'null', ...(options.headers ?? {}) } });

export async function control(gw, action, fields) {
  const r = await http(`${gw.appOrigin}/control/${action}`, { method: 'POST', headers: { Origin: gw.appOrigin, 'Content-Type': 'application/json' }, body: fields });
  return r;
}

/** A streaming GET (SSE). events() resolves the next parsed "event:/data:" block. */
export function openStream(url, headers = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = httpRequest({ host: u.hostname, port: u.port, path: u.pathname + u.search, method: 'GET', agent: false, headers }, (res) => {
      let buffer = '';
      const waiters = [];
      const queue = [];
      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        buffer += chunk;
        let at;
        while ((at = buffer.indexOf('\n\n')) >= 0) {
          const block = buffer.slice(0, at);
          buffer = buffer.slice(at + 2);
          const ev = { event: 'message', data: '' };
          for (const line of block.split('\n')) {
            if (line.startsWith('event: ')) ev.event = line.slice(7);
            else if (line.startsWith('data: ')) ev.data += line.slice(6);
          }
          if (block.startsWith(':')) continue;
          if (waiters.length) waiters.shift()(ev); else queue.push(ev);
        }
      });
      const ended = new Promise((r) => { res.on('close', r); });
      resolve({
        status: res.statusCode, headers: res.headers, ended,
        next: (timeout = 5000) => new Promise((ok, fail) => {
          if (queue.length) { ok(queue.shift()); return; }
          const t = setTimeout(() => fail(new Error('no event')), timeout);
          waiters.push((ev) => { clearTimeout(t); ok(ev); });
        }),
        close: () => req.destroy(),
      });
    });
    req.on('error', reject);
    req.end();
  });
}

/**
 * A minimal WebSocket client with the headers of a sandboxed page (Origin: null).
 * (Node's WebSocket cannot set Origin, which the gateway checks.)
 */
export async function wsConnect(url, headers = {}) {
  const { randomBytes } = await import('node:crypto');
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const req = httpRequest({
      host: u.hostname, port: u.port, path: u.pathname + u.search, agent: false,
      headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': randomBytes(16).toString('base64'), Origin: 'null', ...headers },
    });
    req.on('response', (res) => { res.resume(); resolve({ refused: res.statusCode }); });
    req.on('upgrade', (res, socket, head) => {
      let buffer = Buffer.from(head);
      const messages = [];
      const waiters = [];
      let closeCode = null;
      const parse = () => {
        for (;;) {
          if (buffer.length < 2) return;
          let len = buffer[1] & 0x7f;
          let off = 2;
          if (len === 126) { if (buffer.length < 4) return; len = buffer.readUInt16BE(2); off = 4; }
          if (buffer.length < off + len) return;
          const opcode = buffer[0] & 0xf;
          const payload = buffer.subarray(off, off + len);
          buffer = buffer.subarray(off + len);
          if (opcode === 1) { if (waiters.length) waiters.shift()(payload.toString('utf8')); else messages.push(payload.toString('utf8')); }
          if (opcode === 8) closeCode = payload.length >= 2 ? payload.readUInt16BE(0) : 1005;
        }
      };
      socket.on('data', (chunk) => { buffer = Buffer.concat([buffer, chunk]); parse(); });
      parse();
      const closed = new Promise((r) => socket.on('close', r));
      resolve({
        refused: null, status: res.statusCode, closed, get closeCode() { return closeCode; },
        send(text) {
          const body = Buffer.from(text);
          const key = randomBytes(4);
          const header = body.length < 126 ? Buffer.from([0x81, 0x80 | body.length]) : Buffer.from([0x81, 0x80 | 126, body.length >> 8, body.length & 255]);
          const masked = Buffer.from(body);
          for (let i = 0; i < masked.length; i += 1) masked[i] ^= key[i & 3];
          socket.write(Buffer.concat([header, key, masked]));
        },
        next: (timeout = 5000) => new Promise((ok, fail) => {
          if (messages.length) { ok(messages.shift()); return; }
          const t = setTimeout(() => fail(new Error('no ws message')), timeout);
          waiters.push((m) => { clearTimeout(t); ok(m); });
        }),
        close: () => socket.destroy(),
      });
    });
    req.on('error', (err) => resolve({ refused: err.code || 'error' }));
    req.end();
  });
}
