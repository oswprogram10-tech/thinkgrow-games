import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ws = require('../../server-kit/ws.js');

let server;
let port;
const connections = [];

before(async () => {
  server = createServer((req, res) => { res.writeHead(404); res.end(); });
  server.on('upgrade', (req, socket) => {
    if (req.url === '/limited') {
      const conn = ws.accept(req, socket, { maxMessageBytes: 1000, pingMs: 0 });
      if (conn) { connections.push(conn); conn.on('message', (m) => conn.send(`got ${m.length}`)); }
      return;
    }
    const conn = ws.accept(req, socket, { pingMs: 0 });
    if (!conn) return;
    connections.push(conn);
    conn.on('message', (data, binary) => {
      if (typeof data === 'string' && data === 'close-me') { conn.close(4000); return; }
      conn.send(binary ? Buffer.from(data) : `echo:${data}`);
    });
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  port = server.address().port;
});
after(() => { for (const c of connections) c.socket.destroy(); server.closeAllConnections(); server.close(); });

const open = (path = '/') => new Promise((resolve, reject) => {
  const client = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  client.binaryType = 'arraybuffer';
  client.onopen = () => resolve(client);
  client.onerror = () => reject(new Error('ws error'));
});
const next = (client) => new Promise((resolve) => { client.onmessage = (e) => resolve(e.data); });
const closed = (client) => new Promise((resolve) => { client.onclose = (e) => resolve(e.code); });

test('ws: text and binary messages round trip', async () => {
  const client = await open();
  const reply = next(client);
  client.send('안녕 hello');
  assert.equal(await reply, 'echo:안녕 hello');
  const binary = next(client);
  client.send(new Uint8Array([1, 2, 3, 250]));
  assert.deepEqual([...new Uint8Array(await binary)], [1, 2, 3, 250]);
  client.close();
});

test('ws: messages of 125, 126 and 70000 bytes use the three length forms', async () => {
  const client = await open();
  for (const size of [125, 126, 65535, 65536, 70000]) {
    const reply = next(client);
    client.send('x'.repeat(size));
    assert.equal(await reply, `echo:${'x'.repeat(size)}`, `size ${size}`);
  }
  client.close();
});

test('ws: the server can close with a code', async () => {
  const client = await open();
  const code = closed(client);
  client.send('close-me');
  assert.equal(await code, 4000);
});

test('ws: an invalid handshake gets 400', async () => {
  const status = await new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port, path: '/', headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13' } });
    req.on('response', (res) => { resolve(res.statusCode); res.resume(); });
    req.on('upgrade', () => reject(new Error('should not upgrade')));
    req.on('error', reject);
    req.end();
  });
  assert.equal(status, 400);
});

/** A raw client: handshake, then the test writes frames by hand. */
function rawClient(path = '/') {
  return new Promise((resolve) => {
    const socket = connect(port, '127.0.0.1', () => {
      socket.write(`GET ${path} HTTP/1.1\r\nHost: x\r\nConnection: Upgrade\r\nUpgrade: websocket\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ${randomBytes(16).toString('base64')}\r\n\r\n`);
    });
    let buffer = Buffer.alloc(0);
    let upgraded = false;
    const waiters = [];
    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!upgraded) {
        const end = buffer.indexOf('\r\n\r\n');
        if (end < 0) return;
        upgraded = true;
        buffer = buffer.subarray(end + 4);
        resolve(api);
      }
      for (const w of [...waiters]) w();
    });
    const frameFrom = () => {
      if (buffer.length < 2) return null;
      let len = buffer[1] & 0x7f; let off = 2;
      if (len === 126) { if (buffer.length < 4) return null; len = buffer.readUInt16BE(2); off = 4; }
      if (buffer.length < off + len) return null;
      const frame = { opcode: buffer[0] & 0xf, payload: buffer.subarray(off, off + len) };
      buffer = buffer.subarray(off + len);
      return frame;
    };
    const api = {
      socket,
      write: (frame) => socket.write(frame),
      frame: () => new Promise((res) => { const check = () => { const f = frameFrom(); if (f) { waiters.splice(waiters.indexOf(check), 1); res(f); } }; waiters.push(check); check(); }),
      closed: () => new Promise((res) => { if (socket.destroyed) res(); socket.on('close', res); }),
    };
  });
}

const maskedFrame = (opcode, payload, { fin = true, mask = true } = {}) => {
  const body = Buffer.from(payload);
  const key = randomBytes(4);
  const header = body.length < 126 ? Buffer.from([(fin ? 0x80 : 0) | opcode, (mask ? 0x80 : 0) | body.length]) : Buffer.from([(fin ? 0x80 : 0) | opcode, (mask ? 0x80 : 0) | 126, body.length >> 8, body.length & 255]);
  const data = Buffer.from(body);
  if (mask) for (let i = 0; i < data.length; i += 1) data[i] ^= key[i & 3];
  return Buffer.concat([header, mask ? key : Buffer.alloc(0), data]);
};

test('ws: fragmented messages are joined, ping gets pong', async () => {
  const c = await rawClient();
  c.write(maskedFrame(0x1, 'hel', { fin: false }));
  c.write(maskedFrame(0x9, 'p'));
  c.write(maskedFrame(0x0, 'lo'));
  const first = await c.frame();
  assert.equal(first.opcode, 0xa, 'pong comes first (control frame between fragments)');
  assert.equal(first.payload.toString(), 'p');
  const second = await c.frame();
  assert.equal(second.opcode, 0x1);
  assert.equal(second.payload.toString(), 'echo:hello');
  c.socket.destroy();
});

test('ws: an unmasked client frame closes with 1002', async () => {
  const c = await rawClient();
  c.write(maskedFrame(0x1, 'hi', { mask: false }));
  const f = await c.frame();
  assert.equal(f.opcode, 0x8);
  assert.equal(f.payload.readUInt16BE(0), 1002);
  await c.closed();
});

test('ws: a message over the limit closes with 1009', async () => {
  const c = await rawClient('/limited');
  c.write(maskedFrame(0x1, 'x'.repeat(500)));
  assert.equal((await c.frame()).payload.toString(), 'got 500');
  c.write(maskedFrame(0x1, 'x'.repeat(1001)));
  const f = await c.frame();
  assert.equal(f.opcode, 0x8);
  assert.equal(f.payload.readUInt16BE(0), 1009);
  await c.closed();
});

test('ws: an unexpected continuation frame closes with 1002', async () => {
  const c = await rawClient();
  c.write(maskedFrame(0x0, 'lost'));
  const f = await c.frame();
  assert.equal(f.payload.readUInt16BE(0), 1002);
  await c.closed();
});

test('ws: a client that only sends FIN (vanished tab) still gives the server a close event', async () => {
  const before = connections.length;
  const c = await rawClient();
  c.write(maskedFrame(0x1, 'hi'));
  await c.frame();
  const conn = connections[connections.length - 1];
  assert.equal(connections.length, before + 1);
  const gone = new Promise((resolve) => conn.on('close', resolve));
  c.socket.end(); // half close: FIN only, the client never reads again
  await Promise.race([gone, new Promise((_, reject) => setTimeout(() => reject(new Error('no close event after FIN')), 3000))]);
  assert.equal(conn.readyState, 3);
  c.socket.destroy();
});
