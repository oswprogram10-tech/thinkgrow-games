'use strict';
// The smallest server game: a class counter and a list of who joined.
// Shows the whole contract: health, identity (403 without a caller), rooms per
// class that start over when the run id changes, SSE, WebSocket, POST, state keeping.
const http = require('node:http');
const path = require('node:path');
const { requireContext, readContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const ws = require('./kit/ws');
const { sendJson, readJson, rejectUpgrade } = require('./kit/http');

const PORT = Number(process.env.PORT) || 8080;
const serve = serveStatic(path.join(__dirname, 'public'));

function createRoom() {
  return {
    counter: 0,
    participants: {}, // actor_id -> {display_name, role}
    streams: new Set(), // SSE responses
    sockets: new Set(), // WebSocket connections
    dispose() {
      for (const res of this.streams) res.end();
      for (const socket of this.sockets) socket.close(1001);
      this.streams.clear();
      this.sockets.clear();
    },
  };
}

const rooms = createRooms({ create: createRoom });

// What is kept between restarts: plain JSON, no sockets.
state.persist({
  rooms,
  exportState: (room) => ({ counter: room.counter, participants: room.participants }),
  importState: (ctx, data) => {
    const room = createRoom();
    room.counter = Number(data.counter) || 0;
    room.participants = data.participants && typeof data.participants === 'object' ? data.participants : {};
    return room;
  },
});

const view = (room) => ({
  counter: room.counter,
  participants: Object.entries(room.participants).map(([actor_id, p]) => ({ actor_id, ...p })),
});

function broadcast(room) {
  const snapshot = view(room);
  for (const res of room.streams) res.write(`event: state\ndata: ${JSON.stringify(snapshot)}\n\n`);
  for (const socket of room.sockets) socket.send(JSON.stringify({ type: 'state', ...snapshot }));
}

function join(room, ctx) {
  const known = room.participants[ctx.actor_id];
  if (known && known.display_name === ctx.display_name) return;
  room.participants[ctx.actor_id] = { display_name: ctx.display_name, role: ctx.role };
  broadcast(room);
}

async function handleApi(req, res, pathname, ctx) {
  const room = rooms.for(ctx);
  if (pathname === '/api/state' && req.method === 'GET') {
    join(room, ctx);
    return sendJson(res, 200, { ...view(room), me: { role: ctx.role, display_name: ctx.display_name }, run_id: ctx.run_id });
  }
  if (pathname === '/api/click' && req.method === 'POST') {
    let body;
    try { body = await readJson(req, 4096); } catch (err) { return sendJson(res, err.status || 400, { error: 'bad_body' }); }
    const by = Number.isInteger(body && body.by) && body.by > 0 && body.by <= 100 ? body.by : 1;
    join(room, ctx);
    room.counter += by;
    broadcast(room);
    return sendJson(res, 200, { counter: room.counter });
  }
  if (pathname === '/api/reset' && req.method === 'POST') {
    if (ctx.role !== 'teacher') return sendJson(res, 403, { error: 'teacher_only' });
    room.counter = 0;
    broadcast(room);
    return sendJson(res, 200, { counter: 0 });
  }
  if (pathname === '/api/stream' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    join(room, ctx);
    room.streams.add(res);
    res.write(`event: state\ndata: ${JSON.stringify(view(room))}\n\n`);
    const beat = setInterval(() => res.write(': beat\n\n'), 15000);
    res.on('close', () => { clearInterval(beat); room.streams.delete(res); });
    return undefined;
  }
  return sendJson(res, 404, { error: 'not_found' });
}

const server = http.createServer((req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); res.end('ok'); return; }
  if (state.handle(req, res, pathname)) return; // /__thinkgrow/state, gateway only
  const ctx = requireContext(req, res);
  if (!ctx) return;
  if (!state.guard(req, res, ctx)) return; // 503 until the saved state is back
  if (!rooms.guard(req, res, ctx)) return; // 409 RUN_REPLACED: a tab from before the room was reopened
  if (pathname.startsWith('/api/')) {
    handleApi(req, res, pathname, ctx).catch((err) => {
      console.error(err);
      if (!res.headersSent) sendJson(res, 500, { error: 'internal' }); else res.destroy();
    });
    return;
  }
  if (serve(req, res, pathname)) return;
  sendJson(res, 404, { error: 'not_found' });
});

server.on('upgrade', (req, socket) => {
  const { pathname } = new URL(req.url, 'http://x');
  const ctx = readContext(req);
  if (!ctx) return rejectUpgrade(socket, 403, {}, 'Forbidden');
  if (!state.isRestored(ctx.class_id)) {
    return rejectUpgrade(socket, 503, { 'x-thinkgrow-state': 'required', 'Retry-After': '1' }, 'Service Unavailable');
  }
  if (rooms.isReplaced(ctx)) return rejectUpgrade(socket, 409, {}, 'Conflict'); // a tab from before the room was reopened
  if (pathname !== '/ws') return rejectUpgrade(socket, 404, {}, 'Not Found');
  const conn = ws.accept(req, socket);
  if (!conn) return undefined;
  const room = rooms.for(ctx);
  join(room, ctx);
  room.sockets.add(conn);
  conn.send(JSON.stringify({ type: 'hello', ...view(room) }));
  conn.on('message', (text) => {
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (msg && msg.type === 'echo' && typeof msg.text === 'string') {
      const out = JSON.stringify({ type: 'echo', text: msg.text.slice(0, 200), from: ctx.display_name });
      for (const peer of room.sockets) peer.send(out);
    }
  });
  conn.on('close', () => room.sockets.delete(conn));
  return undefined;
});

server.listen(PORT, '0.0.0.0', () => console.log(`tg-server-example listening on ${PORT}`));
