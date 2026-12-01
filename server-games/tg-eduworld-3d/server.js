'use strict';
// EduWorld 3D (server game). A navigator and a runner/builder take turns in a shared 3D town; the
// teacher builds lessons (maps) and runs them for the class. Ported from the app repository's
// experiments/eduworld-3d-prototype/server.cjs (its "proxy" mode, the one that ran behind the app).
//
// What changed from the original (GAME-V11):
//   - who is calling comes from the gateway (kit/context): no accounts, passwords, invite codes,
//     class codes or student codes, and no HMAC check (server/platform.cjs is gone);
//   - one kit room per class: a Classroom with its own in-memory store. Other classes' lessons and
//     runs are not in that store at all;
//   - the store is saved by the gateway (kit/state), not to state.json;
//   - models are not served here. Screens fetch them from the asset pack by content hash through the
//     launch page (window.ThinkgrowGame.assets); this server keeps the whole catalog to check maps;
//   - the live stream sends a full state once and then only changes (server/stream.cjs).
//
// Data in a room, and which side of "reopen the room" (run_id changes) it lives on:
//   class data (copied to the next run in create(ctx, previous)):  lessons (drafts, published revisions,
//     and for a lesson taken from the sharing, sharedFrom: the share id and the sharer's name)
//   one run (starts empty again):  runs (progress, positions, roles, results), the roster of students
//     who came in, tab connections, help flags
const http = require('node:http');
const path = require('node:path');
const { requireContext } = require('./kit/context');
const { createRooms } = require('./kit/rooms');
const state = require('./kit/state');
const { serveStatic } = require('./kit/static');
const { MemoryStore, checkData, empty } = require('./server/store.cjs');
const { Classroom, Fault } = require('./server/classroom.cjs');
const stream = require('./server/stream.cjs');
const Lessons = require('./public/src/lessons.js');
const MapGen = require('./public/src/map.js');
const Spaces = require('./public/src/spaces.js');
const Assets = require('./public/src/assets.js');
const PACK = require('./data/asset-pack.json');

const VERSION = '1.0.0';
const PORT = Number(process.env.PORT) || 8080;
// 30 students, the teacher's screens and a few reconnects that overlap. Each stream is one concurrent request for
// Cloud Run (game.json max_concurrency 160: two classes in a lesson at once with room to spare).
const MAX_STREAMS_PER_CLASS = 40;
// A shared lesson is checked like a saved one (Lessons.validateDraft: 64,000 bytes at most); the import request
// carries it with where it came from, so its body may be a little larger than the other requests' 64KB.
const IMPORT_BODY_LIMIT = 80 * 1024;
const serve = serveStatic(path.join(__dirname, 'public'));

// ---------------------------------------------------------------- rooms (one per class)

function classRow(classId) {
  return { id: classId, ownerId: null, title: '우리 반', code: null, students: [], currentRun: null };
}

function createRoom(ctx, previous) {
  const data = empty();
  // class data: the lessons of this class (drafts and published revisions) move to the next run
  if (previous && previous.store) data.lessons = JSON.parse(JSON.stringify(previous.store.data.lessons));
  data.classes[ctx.class_id] = classRow(ctx.class_id);
  return roomFor(ctx, data);
}

function roomFor(ctx, data) {
  const store = new MemoryStore(data);
  const model = new Classroom(store, { classId: ctx.class_id, packVersion: PACK.version });
  return {
    class_id: ctx.class_id,
    run_id: ctx.run_id,
    store,
    model,
    clients: new Set(), // live streams (not saved)
    dispose() {
      for (const client of this.clients) { try { client.res.end(); } catch { /* closed */ } }
      this.clients.clear();
    },
  };
}

const rooms = createRooms({ create: createRoom });

state.persist({
  rooms,
  // What the gateway saves is the class data as of its last real save (store.lastGood). A move only marks the
  // data dirty, so while students just walk the saved copy does not change and the gateway's pull is a 304;
  // positions reach the saved copy at the next real change or within POSITION_SAVE_MS (flushed below).
  exportState: (room) => JSON.parse(room.store.lastGood),
  importState: (ctx, saved) => {
    const data = checkData(saved);
    // A saved class may only hold itself: refuse a copy that names other classes (same rule as the
    // original CHECKPOINT_SCOPE_MISMATCH).
    if (Object.keys(data.classes).some((id) => id !== ctx.class_id) || Object.values(data.runs).some((run) => run.classId !== ctx.class_id)) {
      throw Error('STATE_SCOPE_MISMATCH');
    }
    if (!data.classes[ctx.class_id]) data.classes[ctx.class_id] = classRow(ctx.class_id);
    return roomFor(ctx, data);
  },
});

// ---------------------------------------------------------------- helpers

const limits = new Map();
function rate(key, maximum, window = 60000) {
  const now = Date.now();
  const value = limits.get(key);
  if (!value || value.reset <= now) limits.set(key, { count: 1, reset: now + window });
  else { value.count += 1; if (value.count > maximum) throw new Fault('RATE_LIMIT', 429); }
  if (limits.size > 2000) for (const [k, v] of limits) if (v.reset <= now) limits.delete(k);
}

function send(res, status, value) {
  if (res.headersSent) return;
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}

async function body(req, limit = 65536) {
  if (String(req.headers['content-type'] || '').split(';')[0] !== 'application/json') throw new Fault('JSON_REQUIRED', 415);
  if (Number(req.headers['content-length']) > limit) { req.resume(); throw new Fault('BODY_TOO_LARGE', 413); }
  return new Promise((resolve, reject) => {
    const parts = [];
    let size = 0, failed = false;
    req.on('data', (part) => { if (failed) return; size += part.length; if (size > limit) { failed = true; reject(new Fault('BODY_TOO_LARGE', 413)); } else parts.push(part); });
    req.on('error', reject);
    req.on('end', () => { if (failed) return; try { resolve(JSON.parse(Buffer.concat(parts).toString('utf8'))); } catch { reject(new Fault('JSON_INVALID')); } });
  });
}

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** A lesson record for the teacher screen, with the catalog rows of the models it places. */
function withRows(record) {
  const lessons = [record.draft, ...(record.revisions || []).map((r) => r.lesson)];
  // (the town's buildings, map.js; the furniture of rooms made for buildings, spaces.js, once the lesson has one: the
  // answer to the save that makes the first brings them)
  const made = lessons.some((l) => l && l.interiorsVersion === 2 && l.interiors?.bindings?.length);
  const ids = [...MapGen.TOWN_MODELS.map((m) => m.id), ...(made ? Spaces.DRESS_IDS : [])];
  const walk = (v) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'assetId' && typeof x === 'string') ids.push(x); else walk(x); } };
  lessons.forEach(walk);
  return { ...record, assetRows: Assets.rowsFor(ids) };
}

// The worksheet is a file the teacher downloads and opens on its own (no link back, its own style).
const WORKSHEET_CSS = 'body{font-family:sans-serif;padding:30px;max-width:800px;margin:auto;color:#222;background:#fff}svg{width:100%;max-height:380px;border:1px solid #ccc;fill:#608669}svg text{font:12px sans-serif;fill:#333}p{margin:18px 0;font-size:12pt}h2{margin-top:30px}button{font:inherit;padding:8px 16px}@media print{.no-print{display:none}body{padding:0;max-width:none}}';

function worksheetMap(lesson) {
  const world = Lessons.worldFor(lesson), bounds = world.bounds || { minX: -42, minZ: -42, maxX: 42, maxZ: 42 }, span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ), scale = 380 / span, px = (x) => 20 + (x - bounds.minX) * scale, pz = (z) => 20 + (z - bounds.minZ) * scale;
  let shapes = '';
  if (world.terrain) {
    const t = world.terrain;
    for (let j = 0; j < t.depth; j++) for (let i = 0; i < t.width; i++) if (t.cells[j * t.width + i]) shapes += '<rect x="' + px(bounds.minX + i * 12) + '" y="' + pz(bounds.minZ + j * 12) + '" width="' + (12 * scale + 0.2) + '" height="' + (12 * scale + 0.2) + '" fill="#dfe7d5"/>';
    for (const edge of world.segments) shapes += '<line x1="' + px(edge.a.x) + '" y1="' + pz(edge.a.z) + '" x2="' + px(edge.b.x) + '" y2="' + pz(edge.b.z) + '" stroke="#fffdf2" stroke-width="' + (6.4 * scale) + '"/>';
  } else for (const line of world.roads) shapes += '<path d="M ' + px(line) + ' 20 V 400 M 20 ' + pz(line) + ' H 400" stroke="#ddd" stroke-width="' + (6.4 * scale) + '"/>';
  for (const edge of lesson.closures) shapes += '<line x1="' + px(edge.a.x) + '" y1="' + pz(edge.a.z) + '" x2="' + px(edge.b.x) + '" y2="' + pz(edge.b.z) + '" stroke="#b77b61" stroke-width="3"/>';
  for (const p of lesson.landmarks) { const x = px(p.x), z = pz(p.z), right = x > 290; shapes += '<g><circle cx="' + x + '" cy="' + z + '" r="4"/><text x="' + (x + (right ? -6 : 6)) + '" y="' + (z - 5) + '" text-anchor="' + (right ? 'end' : 'start') + '">' + escapeHtml(p.name) + '</text></g>'; }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420">' + shapes + '</svg>';
}

// ---------------------------------------------------------------- live streams

function openStream(req, res, room, current, url) {
  const { model } = room;
  const classId = url.searchParams.get('classId'), tabId = url.searchParams.get('tabId');
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write(': connected\n\n');
  try {
    // (told as an event like the other refusals: an EventSource cannot read a status and would retry forever)
    if (room.clients.size >= MAX_STREAMS_PER_CLASS) throw new Fault('STREAM_CAPACITY', 429);
    model.classFor(current, classId);
    // A student's tab registers again by itself on every (re)connect: after a server restart the
    // in-memory tab list is empty, and another open tab still wins over this one (TAB_REPLACED).
    if (current.role === 'student') model.connect(current, tabId, { recover: true });
  } catch (error) {
    // Told as an event: an EventSource cannot read an error status, and the screen must stop retrying.
    res.end(`event: blocked\ndata: ${JSON.stringify({ error: error.code || 'SESSION_ENDED' })}\n\n`);
    return;
  }
  const read = (lessonless) => {
    if (current.role === 'student') model.tab(current, tabId);
    return model.snapshot(current, classId, { lessonless });
  };
  const client = { res, connection: null };
  client.connection = stream.createConnection(res, read, { onBlocked: () => room.clients.delete(client) });
  room.clients.add(client);
  client.connection.tick(); // the whole current state, at once (also after a reconnect)
  req.on('close', () => { client.connection.close(); room.clients.delete(client); });
}

let streamBytes = 0;
// Positions and the teacher's demo avatar change without a save (model.dirty): keep them at most this old in
// the saved copy. A server that stops loses at most that much walking, never progress.
const POSITION_SAVE_MS = 30000;
const flusher = setInterval(() => {
  for (const { room } of rooms.all()) { try { room.model.flush(); } catch { /* STATE_WRITE_FAILED: the last good copy stays */ } }
}, POSITION_SAVE_MS);
flusher.unref();

const ticker = setInterval(() => {
  const now = Date.now();
  for (const { room } of rooms.all()) for (const client of [...room.clients]) streamBytes += client.connection.tick(now);
}, stream.TICK_MS);
ticker.unref();

// ---------------------------------------------------------------- api

async function handleApi(req, res, route, url, ctx) {
  const room = rooms.for(ctx);
  const { model } = room;
  const current = model.contextActor(ctx);
  // Walking (a student's move, the teacher's demo avatar) has its own per-second limits below and does not count
  // here, so a minute of walking never blocks a help request or the teacher's controls.
  const walking = req.method === 'POST' && (route === '/api/command' || route === '/api/control');
  if (!walking) rate('actor:' + current.id, 600);
  if (!['GET', 'HEAD', 'POST', 'PUT'].includes(req.method)) throw new Fault('METHOD_NOT_ALLOWED', 405);

  if (route === '/api/bootstrap' && req.method === 'GET') return send(res, 200, { needsSetup: false, proxy: true, recovered: false, classId: current.classId, packVersion: PACK.version });
  if (route === '/api/me' && req.method === 'GET') return send(res, 200, { actor: current });
  if (route === '/api/catalog' && req.method === 'GET') { model.teacher(current); return send(res, 200, Object.keys(Lessons.SUBJECTS).map((subject) => Lessons.defaultLesson(subject))); }
  if (route === '/api/classes' && req.method === 'GET') return send(res, 200, model.classes(current));
  if (route === '/api/lessons') {
    if (req.method === 'GET') return send(res, 200, model.library(current));
    if (req.method === 'POST') return send(res, 200, withRows(model.createLesson(current, await body(req))));
  }
  // A lesson file the teacher imports is checked here, where the whole catalog is: the screen knows
  // only the kinds it has loaded. Nothing is saved; the answer brings the rows of the file's models.
  if (route === '/api/lessons/check' && req.method === 'POST') {
    model.teacher(current);
    const input = await body(req);
    let draft;
    try { draft = Lessons.validateDraft(input); } catch (e) { throw new Fault(e.message); }
    // a file from elsewhere is reviewed again by this teacher (as a lesson taken from the sharing is)
    draft.curriculum = { ...draft.curriculum, reviewed: false };
    return send(res, 200, withRows({ draft }));
  }
  // Lesson sharing between teachers (GAME-S4). The teacher screen hands a share it took from the app's sharing
  // (ThinkgrowGame.library) to import; export gives what it puts there. Both teacher only, this class only.
  if (route === '/api/lessons/import' && req.method === 'POST') {
    model.teacher(current);
    rate('import:' + current.id, 30);
    const input = await body(req, IMPORT_BODY_LIMIT);
    if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Fault('LESSON_FORMAT_INVALID');
    return send(res, 200, withRows(model.importLesson(current, input.data, input.source)));
  }
  const lessonMatch = route.match(/^\/api\/lessons\/([A-Za-z0-9_-]+)(\/(?:publish|update|export|delete))?$/);
  if (lessonMatch) {
    if (lessonMatch[2] === '/delete' && req.method === 'POST') { const data = await body(req); return send(res, 200, model.deleteLesson(current, lessonMatch[1], data.expectedVersion)); }
    if (lessonMatch[2] === '/export' && req.method === 'GET') return send(res, 200, model.exportLesson(current, lessonMatch[1]));
    if (lessonMatch[2] === '/publish' && req.method === 'POST') { const data = await body(req); return send(res, 200, withRows(model.publish(current, lessonMatch[1], data.expectedVersion))); }
    if (!lessonMatch[2] && req.method === 'GET') return send(res, 200, withRows(model.lessonOwner(current, lessonMatch[1])));
    if ((!lessonMatch[2] && req.method === 'PUT') || (lessonMatch[2] === '/update' && req.method === 'POST')) { const data = await body(req); return send(res, 200, withRows(model.saveLesson(current, lessonMatch[1], data.lesson, data.expectedVersion))); }
  }
  if (route === '/api/connect' && req.method === 'POST') { const data = await body(req); return send(res, 200, model.connect(current, data.tabId, { recover: data.recover === undefined ? false : data.recover })); }
  if (route === '/api/start' && req.method === 'POST') return send(res, 200, model.start(current, await body(req)));
  if (route === '/api/control' && req.method === 'POST') {
    const data = await body(req);
    if (data && ['demo_move', 'demo_ping', 'demo_keepalive'].includes(data.action)) rate('demo:' + current.id, 20, 1000);
    else rate('actor:' + current.id, 600);
    return send(res, 200, model.control(current, data));
  }
  if (route === '/api/command' && req.method === 'POST') {
    rate('command:' + current.id, 40, 1000);
    const data = await body(req);
    if (!data || data.action !== 'move') rate('actor:' + current.id, 600);
    return send(res, 200, model.command(current, data, data && data.tabId));
  }
  if (route === '/api/state' && req.method === 'GET') {
    if (current.role === 'student') model.tab(current, url.searchParams.get('tabId'));
    return send(res, 200, model.snapshot(current, url.searchParams.get('classId')));
  }
  if (route === '/api/events' && req.method === 'GET') return openStream(req, res, room, current, url);
  if (route === '/api/worksheet' && req.method === 'GET') {
    const record = model.lessonOwner(current, url.searchParams.get('lessonId')), revisionId = url.searchParams.get('revisionId');
    const revision = revisionId ? record.revisions.find((r) => r.id === revisionId) : null;
    if (revisionId && !revision) throw new Fault('REVISION_NOT_FOUND', 404);
    const lesson = revision ? revision.lesson : record.draft;
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Disposition': 'inline', 'Cache-Control': 'no-store' });
    res.end('<!doctype html><html lang="ko"><meta charset="utf-8"><title>' + escapeHtml(lesson.title) + ' 학습지</title><style>' + WORKSHEET_CSS + '</style><body class="worksheet"><p class="no-print"><button type="button" onclick="print()">인쇄하기</button></p><h1>' + escapeHtml(lesson.title) + '</h1><p>이름 __________ 짝 __________ 날짜 __________</p><p>지도 번호 ' + lesson.seed + ' · ' + (revision ? '판본 ' + revision.number : '초안') + ' · ' + (lesson.curriculum.reviewed ? '교사 검수 표시' : '검수 전 연습') + '</p>' + worksheetMap(lesson) + '<h2>안내자 기록</h2><p>상대에게 설명할 내용: __________________________________________</p><h2>이동자·제작자 기록</h2><p>따라 한 순서와 결과: __________________________________________</p><p>역할을 바꾼 뒤 알게 된 점: ____________________________________</p><p>성취기준: ' + escapeHtml(lesson.curriculum.standardCode || '검수 전') + '</p><p>자료 출처: ' + escapeHtml(lesson.curriculum.source) + '</p><p class="no-print">위 "인쇄하기" 버튼이나 브라우저의 인쇄 메뉴로 출력하거나 PDF로 저장하세요.</p></body></html>');
    return undefined;
  }
  throw new Fault('API_NOT_FOUND', 404);
}

// The pack's file list (built-in models that are not in the catalog: buildings, interiors, the
// hanok). A few KB from this server, read by src/assets.js before anything is drawn.
const assetFilesScript = 'window.EduAssetFiles=' + JSON.stringify({ id: PACK.id, version: PACK.version, files: PACK.files }).replace(/</g, '\\u003c') + ';\n';

function failure(res, error) {
  if (!(error instanceof Fault) && error && error.code !== 'STATE_WRITE_FAILED') console.error(error);
  const status = error instanceof Fault ? error.status : error && error.code === 'STATE_WRITE_FAILED' ? 503 : 400;
  const code = error instanceof Fault ? error.code : error && error.code === 'STATE_WRITE_FAILED' ? 'STATE_WRITE_FAILED' : 'REQUEST_FAILED';
  if (res.headersSent) { try { res.end(); } catch { /* closed */ } return; }
  // (a refused lesson import names the unknown model ids: {error, message, assetIds})
  const extra = error instanceof Fault && error.extra ? { message: String(error.extra.message || ''), assetIds: error.extra.assetIds || [] } : {};
  send(res, status, { error: code, ...extra });
}

const server = http.createServer((req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  let url;
  try { url = new URL(req.url, 'http://local'); } catch { return send(res, 400, { error: 'REQUEST_FAILED' }); }
  const route = url.pathname;
  if (route === '/api/health') { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ ok: true, gameId: 'tg-eduworld-3d', version: VERSION })); }
  if (state.handle(req, res, route)) return undefined; // /__thinkgrow/state, gateway only
  const ctx = requireContext(req, res);
  if (!ctx) return undefined;
  if (!state.guard(req, res, ctx)) return undefined; // 503 until the saved state is back
  // A tab from before the room was reopened: 409 RUN_REPLACED (the live stream is told with a blocked event, which an
  // EventSource can read, so the screen stops retrying and says why).
  if (route === '/api/events' && rooms.isReplaced(ctx)) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    return res.end('event: blocked\ndata: {"error":"RUN_REPLACED"}\n\n');
  }
  if (!rooms.guard(req, res, ctx)) return undefined;
  if (route.startsWith('/api/')) {
    handleApi(req, res, route, url, ctx).catch((error) => failure(res, error));
    return undefined;
  }
  if (!['GET', 'HEAD'].includes(req.method)) return send(res, 405, { error: 'METHOD_NOT_ALLOWED' });
  if (route === '/src/asset-files.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-cache' });
    return res.end(req.method === 'HEAD' ? undefined : assetFilesScript);
  }
  // The screen is chosen by role; a student cannot load the teacher screen.
  let file = route;
  if (file === '/' || file === '/index.html') file = ctx.role === 'teacher' ? '/teacher.html' : '/room.html';
  else if (file === '/teacher.html' && ctx.role !== 'teacher') return send(res, 403, { error: 'TEACHER_REQUIRED' });
  if (serve(req, res, file)) return undefined;
  return send(res, 404, { error: 'FILE_NOT_FOUND' });
});

server.listen(PORT, '0.0.0.0', () => console.log(`tg-eduworld-3d ${VERSION} listening on ${PORT}`));

module.exports = { server, rooms, streamStats: () => ({ bytes: streamBytes }) };
