'use strict';
// A small WebSocket server (RFC 6455) on top of the `upgrade` event, with no
// dependencies. Text and binary messages, fragmentation, ping/pong, close.
// It exists because the game container may not install modules (npm ci runs
// with --ignore-scripts and a private mirror, and most games need nothing else).
const crypto = require('node:crypto');
const { EventEmitter } = require('node:events');
const { rejectUpgrade } = require('./http');

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const DEFAULT_MAX_MESSAGE = 1024 * 1024;

class Connection extends EventEmitter {
  constructor(socket, { maxMessageBytes = DEFAULT_MAX_MESSAGE, pingMs = 25000 } = {}) {
    super();
    this.socket = socket;
    this.maxMessageBytes = maxMessageBytes;
    this.open = true;
    this.buffer = Buffer.alloc(0);
    this.fragments = [];
    this.fragmentType = 0;
    this.fragmentBytes = 0;
    socket.setNoDelay(true);
    socket.on('data', (chunk) => this.onData(chunk));
    socket.on('close', () => this.finish());
    socket.on('error', () => this.finish());
    // A client that vanishes (tab killed, network gone) may only send FIN. The http server keeps
    // such a socket half open, so 'close' would never come: end our side as well.
    socket.on('end', () => { if (!socket.destroyed) socket.end(); });
    this.timer = pingMs > 0 ? setInterval(() => this.ping(), pingMs) : null;
    if (this.timer && this.timer.unref) this.timer.unref();
  }

  get readyState() { return this.open ? 1 : 3; }

  finish() {
    if (!this.open) return;
    this.open = false;
    if (this.timer) clearInterval(this.timer);
    this.emit('close');
  }

  onData(chunk) {
    this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
    try {
      while (this.open && this.parseFrame()) { /* keep parsing */ }
    } catch (err) {
      this.close(err.code || 1002);
    }
  }

  /** Parse one frame from the buffer. Returns false when more bytes are needed. */
  parseFrame() {
    const b = this.buffer;
    if (b.length < 2) return false;
    const fin = (b[0] & 0x80) !== 0;
    if ((b[0] & 0x70) !== 0) throw Object.assign(new Error('reserved bits'), { code: 1002 });
    const opcode = b[0] & 0x0f;
    const masked = (b[1] & 0x80) !== 0;
    if (!masked) throw Object.assign(new Error('client frames must be masked'), { code: 1002 });
    let length = b[1] & 0x7f;
    let offset = 2;
    if (length === 126) {
      if (b.length < 4) return false;
      length = b.readUInt16BE(2);
      offset = 4;
    } else if (length === 127) {
      if (b.length < 10) return false;
      const high = b.readUInt32BE(2);
      const low = b.readUInt32BE(6);
      if (high !== 0 || low > this.maxMessageBytes) throw Object.assign(new Error('too big'), { code: 1009 });
      length = low;
      offset = 10;
    }
    if (length > this.maxMessageBytes) throw Object.assign(new Error('too big'), { code: 1009 });
    if (b.length < offset + 4 + length) return false;
    const mask = b.subarray(offset, offset + 4);
    const payload = Buffer.from(b.subarray(offset + 4, offset + 4 + length));
    for (let i = 0; i < payload.length; i += 1) payload[i] ^= mask[i & 3];
    this.buffer = b.subarray(offset + 4 + length);
    this.onFrame(fin, opcode, payload);
    return true;
  }

  onFrame(fin, opcode, payload) {
    if (opcode >= 0x8) { // control frames: never fragmented, at most 125 bytes
      if (!fin || payload.length > 125) throw Object.assign(new Error('bad control frame'), { code: 1002 });
      if (opcode === 0x8) { this.close(payload.length >= 2 ? payload.readUInt16BE(0) : 1000); return; }
      if (opcode === 0x9) { this.writeFrame(0xa, payload); return; }
      if (opcode === 0xa) return;
      throw Object.assign(new Error('unknown opcode'), { code: 1002 });
    }
    if (opcode === 0x1 || opcode === 0x2) {
      if (this.fragments.length) throw Object.assign(new Error('unexpected new message'), { code: 1002 });
      this.fragmentType = opcode;
    } else if (opcode === 0x0) {
      if (!this.fragments.length) throw Object.assign(new Error('unexpected continuation'), { code: 1002 });
    } else {
      throw Object.assign(new Error('unknown opcode'), { code: 1002 });
    }
    this.fragments.push(payload);
    this.fragmentBytes += payload.length;
    if (this.fragmentBytes > this.maxMessageBytes) throw Object.assign(new Error('too big'), { code: 1009 });
    if (!fin) return;
    const data = Buffer.concat(this.fragments);
    const type = this.fragmentType;
    this.fragments = [];
    this.fragmentBytes = 0;
    this.emit('message', type === 0x1 ? data.toString('utf8') : data, type === 0x2);
  }

  writeFrame(opcode, payload) {
    if (!this.open || this.socket.destroyed) return false;
    let header;
    if (payload.length < 126) {
      header = Buffer.from([0x80 | opcode, payload.length]);
    } else if (payload.length < 65536) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | opcode;
      header[1] = 126;
      header.writeUInt16BE(payload.length, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | opcode;
      header[1] = 127;
      header.writeUInt32BE(0, 2);
      header.writeUInt32BE(payload.length, 6);
    }
    this.socket.write(Buffer.concat([header, payload]));
    return true;
  }

  /** Send a string (text frame) or Buffer (binary frame). */
  send(data) {
    return typeof data === 'string' ? this.writeFrame(0x1, Buffer.from(data, 'utf8')) : this.writeFrame(0x2, Buffer.from(data));
  }

  ping() { return this.writeFrame(0x9, Buffer.alloc(0)); }

  close(code = 1000) {
    if (!this.open) return;
    const payload = Buffer.alloc(2);
    payload.writeUInt16BE(code, 0);
    this.writeFrame(0x8, payload);
    this.socket.end();
    this.finish();
  }
}

/**
 * Accept a WebSocket upgrade. Call it from server.on('upgrade').
 * @returns {Connection|null} null when the request is not a valid WebSocket
 *          handshake (a 400 has been written and the socket closed).
 */
function accept(req, socket, options = {}) {
  const key = req.headers['sec-websocket-key'];
  const upgrade = String(req.headers.upgrade || '').toLowerCase();
  if (req.method !== 'GET' || upgrade !== 'websocket' || typeof key !== 'string'
    || req.headers['sec-websocket-version'] !== '13' || Buffer.from(key, 'base64').length !== 16) {
    rejectUpgrade(socket, 400, {}, 'Bad Request');
    return null;
  }
  const accepted = crypto.createHash('sha1').update(key + GUID).digest('base64');
  socket.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${accepted}`, '', ''].join('\r\n'));
  return new Connection(socket, options);
}

module.exports = { accept, Connection, rejectUpgrade };
