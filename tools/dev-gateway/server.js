#!/usr/bin/env node
// Local test gateway for server games. It makes a browser see what it sees in the app:
//
//   node tools/dev-gateway/server.js [--port 4720] [--gateway-port 4721] [--host 127.0.0.1]
//   then open  http://127.0.0.1:4720/?game=_example&class=c1&students=3
//
// Two origins, like production. The "app" origin (this file's launcher page) plays the
// part of the ThinkGrow app: it lists teacher and student entrances for the classes in the
// address and posts a ticket to the gateway origin, which answers with the run page: a
// sandboxed iframe (no allow-same-origin) that loads the game through a long session path.
// Ported from cloud/server_game_gateway.js; read that file for the original.
// Differences from the app are listed in server-games/README.md ("로컬 관문과 앱의 차이").
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { createServer, request } from 'node:http';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { GameRunner } from './runner.js';
import { StateKeeper } from './state-keeper.js';
import { RUN_PAGE_CSP, gameCsp, iframeAllow, iframeSandbox } from './sandbox.js';
import { shimScript } from './shim.js';
import { launcherHtml, runPageHtml } from './pages.js';
import { approvedPacks, launchAssets, packProblem, parsePackOption, startAssetBucket } from './assets.js';
import { LIBRARY_PATH, approvedKinds, readRequest, sendError, sendJson } from './library.js';
import { LibraryError, LibraryStore } from './library-store.js';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const PREFIX = '/api/games/server-sessions/play/';
const MAX_BODY = 16 * 1024 * 1024;
const TICKET_MS = 5 * 60 * 1000;
const ALLOWED_HEADERS = new Set(['accept', 'accept-language', 'content-type', 'content-length', 'range', 'if-none-match', 'if-modified-since']);
const NAMES = ['김하늘', '이서준', '박지우', '최도윤', '정서연', '강민준', '조하윤', '윤시우', '장지아', '임예준',
  '한소율', '오도현', '서아린', '신우진', '권나은', '황지호', '안유나', '송민재', '류하준', '홍세아'];
// One fake teacher per class (sharing between teachers needs more than one). Class c1 keeps the first
// name; c2, c3 ... take the next ones; any other class name is hashed onto the list.
const TEACHER_NAMES = ['김은지', '이도현', '박서윤', '최민호', '정하린', '강태오', '조민서', '윤재이'];
export function teacherNameOf(classId) {
  const numbered = /^c(\d{1,2})$/.exec(classId);
  const index = numbered ? Number(numbered[1]) - 1 : createHash('sha256').update(classId).digest().readUInt16BE(0);
  return `${TEACHER_NAMES[((index % TEACHER_NAMES.length) + TEACHER_NAMES.length) % TEACHER_NAMES.length]} 선생님`;
}
const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;

/** Parse the session path like the app does. Returns null when it is not a game path; throws on a bad one. */
export function route(value) {
  if (!value.startsWith(PREFIX)) return null;
  let decoded = value.split('?')[0];
  for (let n = 0; n < 3; n += 1) {
    decoded = decodeURIComponent(decoded);
    if (/[\\\r\n\0]/.test(decoded) || decoded.split('/').some((p) => p === '.' || p === '..')) throw new Error('Invalid game path');
  }
  const match = value.match(/^\/api\/games\/server-sessions\/play\/([a-f0-9]{32})\/([A-Za-z0-9_-]{32,100})(\/[^#]*)$/);
  if (!match) throw new Error('Invalid game route');
  return { id: match[1], session: match[2], prefix: `${PREFIX}${match[1]}/${match[2]}`, path: match[3] };
}

/** True when a game-side path (query ignored) reaches the gateway-only /__thinkgrow/ space, in any encoding. */
export function isInternalPath(path) {
  let decoded = path.split('?')[0];
  for (let n = 0; n < 4; n += 1) {
    decoded = decoded.replace(/\/{2,}/g, '/').toLowerCase();
    if (decoded === '/__thinkgrow' || decoded.startsWith('/__thinkgrow/')) return true;
    let next;
    try { next = decodeURIComponent(decoded); } catch { return true; } // undecodable: refuse
    if (next === decoded) return false;
    decoded = next;
  }
  return true;
}

const aliasOf = (runId, actorId) => `플레이어-${createHash('sha256').update(`${runId}:${actorId}`).digest('hex').slice(0, 4)}`;
const sameSecret = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

function listen(server, port, host) {
  return new Promise((res, rej) => { server.once('error', rej); server.listen(port, host, () => res(server.address().port)); });
}

async function readSmallBody(req, limit = 8192) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Start the app-side and gateway-side servers. Port 0 picks free ports (tests).
 * @returns {Promise<object>} {appOrigin, gatewayOrigin, runners, keeper, classes, close, ...}
 */
export async function startDevGateway({
  serverGamesDir = join(ROOT, 'server-games'), dataDir = join(ROOT, 'tools', 'dev-gateway', '.data'),
  port = 4720, gatewayPort, host = '127.0.0.1', quiet = false, writeDelayMs, intervalMs,
  assetPacks = {}, // {pack id: build folder} served as a local "bucket" (--asset-pack id=folder)
  libraryClock, // tests only: () => milliseconds for the sharing store's daily and per-minute limits
} = {}) {
  const log = (line) => { if (!quiet) console.log(line); };
  const runners = new Map();
  const classes = new Map(); // class_id -> {run_id, number}
  const tickets = new Map();
  const sessions = new Map(); // session id -> {secret, game, class_id, role, actor_id, real_name}
  const longLived = new Map(); // class_id -> Set<{destroy()}>
  const keeper = new StateKeeper({ dataDir, writeDelayMs, intervalMs, log });
  const buckets = new Map(); // pack id -> {base, requests, close}
  const library = new LibraryStore({ clock: libraryClock }); // GAME-S3: stand-in for the app's content sharing
  let identityOverride = null; // null = what the manifest says
  let appOrigin = '';
  let gatewayOrigin = '';

  const gameDir = (id) => join(serverGamesDir, id);
  const gameExists = (id) => ID_RE.test(id) && existsSync(join(gameDir(id), 'game.json'));
  function runnerFor(id) {
    let runner = runners.get(id);
    if (!runner) { runner = new GameRunner({ gameId: id, dir: gameDir(id), host, onLog: log }); runners.set(id, runner); }
    return runner;
  }
  function classFor(id) {
    let c = classes.get(id);
    if (!c) { c = { run_id: `run-1-${randomBytes(3).toString('hex')}`, number: 1 }; classes.set(id, c); }
    return c;
  }
  /** Kinds of content this session may share: a teacher session of a game that asks for content_sharing; nothing else. */
  const kindsFor = (session, runner) => (session.role === 'teacher' ? approvedKinds(runner.manifest?.permissions?.content_sharing) : []);
  const effectiveIdentity = (runner) => identityOverride ?? runner.manifest?.permissions?.identity ?? 'alias';

  function trackLongLived(classId, handle) {
    let set = longLived.get(classId);
    if (!set) { set = new Set(); longLived.set(classId, set); }
    set.add(handle);
    return () => set.delete(handle);
  }
  function dropConnections(classId) {
    for (const handle of [...(longLived.get(classId) ?? [])]) handle.destroy();
  }

  function contextOf(session, runner) {
    const cls = classFor(session.class_id);
    const mode = effectiveIdentity(runner);
    return {
      actor_id: session.actor_id,
      role: session.role,
      game_id: runner.manifest.id,
      class_id: session.class_id,
      room_code: `R${createHash('sha1').update(session.class_id).digest('hex').slice(0, 5).toUpperCase()}`,
      run_id: cls.run_id,
      version: runner.manifest.version,
      display_name: mode === 'display_name' ? session.real_name : aliasOf(cls.run_id, session.actor_id),
    };
  }

  // ---------------------------------------------------------------- gateway (the game origin)
  function error(res, status, message) {
    if (res.headersSent) { res.destroy(); return true; }
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' });
    res.end(JSON.stringify({ error: message }));
    return true;
  }

  async function authorize(req, target) {
    if (req.headers.origin && !['null', gatewayOrigin].includes(req.headers.origin)) throw Object.assign(new Error('허용되지 않은 게임 접속입니다.'), { status: 403 });
    const session = sessions.get(target.id);
    if (!session || !sameSecret(session.secret, target.session)) throw Object.assign(new Error('게임 입장 경로를 확인해 주세요.'), { status: 403 });
    if (!gameExists(session.game)) throw Object.assign(new Error('게임이 없습니다.'), { status: 404 });
    const runner = runnerFor(session.game);
    if (runner.status === 'killed') throw Object.assign(new Error('게임 서버가 꺼져 있습니다.'), { status: 502 });
    if (runner.status !== 'running') {
      try { await runner.start(); } catch (err) { throw Object.assign(new Error(`게임 서버를 켜지 못했습니다: ${err.message}`), { status: 502 }); }
    }
    return { session, runner, context: contextOf(session, runner) };
  }

  function upstreamHeaders(req, auth, ws = false) {
    const result = {};
    for (const [key, value] of Object.entries(req.headers)) if (ALLOWED_HEADERS.has(key)) result[key] = value;
    result.host = `${host}:${auth.runner.port}`;
    result.origin = auth.runner.origin;
    result['x-thinkgrow-context'] = Buffer.from(JSON.stringify(auth.context)).toString('base64url');
    if (ws) for (const key of ['sec-websocket-key', 'sec-websocket-version', 'sec-websocket-protocol']) if (req.headers[key]) result[key] = req.headers[key];
    return result;
  }

  function responseHeaders(response, target, runner) {
    const result = {};
    for (const key of ['content-type', 'etag', 'last-modified', 'content-range', 'accept-ranges']) if (response.headers[key]) result[key] = response.headers[key];
    Object.assign(result, {
      'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': gameCsp(gatewayOrigin, runner.manifest.ui),
      'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Credentials': 'true', Vary: 'Origin',
    });
    if (response.headers.location) {
      const location = new URL(response.headers.location, runner.origin + target.path);
      if (location.origin !== runner.origin) throw new Error('External game redirect refused');
      result.Location = target.prefix + location.pathname + location.search;
    }
    return result;
  }

  async function launch(req, res) {
    try {
      if (req.method !== 'POST') return error(res, 405, '게임 화면에서 입장해 주세요.');
      if (req.headers.origin !== appOrigin) return error(res, 403, '허용되지 않은 접속 주소입니다.');
      const form = new URLSearchParams(await readSmallBody(req, 16384));
      const ticket = tickets.get(form.get('ticket') ?? '');
      if (!ticket || ticket.expires < Date.now()) return error(res, 403, '입장권이 만료되었습니다. 다시 입장해 주세요.');
      const id = randomBytes(16).toString('hex');
      const secret = randomBytes(24).toString('base64url');
      sessions.set(id, { id, secret, game: ticket.game, class_id: ticket.class_id, role: ticket.role, actor_id: ticket.actor_id, real_name: ticket.real_name });
      const runner = runnerFor(ticket.game);
      if (runner.status !== 'killed' && runner.status !== 'running') { try { await runner.start(); } catch (err) { return error(res, 502, `게임 서버를 켜지 못했습니다: ${err.message}`); } }
      if (!runner.manifest) runner.describe();
      // Asset packs the manifest names (plan 4-4): each must be served by a local bucket.
      const wanted = runner.manifest.asset_packs ?? [];
      for (const pack of wanted) {
        const problem = packProblem(pack.id, pack.version, buckets.get(pack.id)?.dir);
        if (problem) { sessions.delete(id); return error(res, 503, problem); }
      }
      const packs = approvedPacks(wanted.map((pack) => ({ id: pack.id, version: pack.version, base: buckets.get(pack.id).base })), true);
      sessions.get(id).packs = packs;
      const assets = packs.length ? launchAssets(packs) : { script: '', csp: '' };
      const prefix = `${PREFIX}${id}/${secret}`;
      route(`${prefix}/`);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer', 'Content-Security-Policy': RUN_PAGE_CSP + assets.csp });
      res.end(runPageHtml({
        script: assets.script,
        src: `${prefix}/`, sandbox: iframeSandbox(runner.manifest.ui), allow: iframeAllow(runner.manifest.ui),
        backHref: `${appOrigin}${ticket.back}`, label: ticket.role === 'teacher' ? '← 게임 관제실' : '← 학생 배움터',
        who: `${ticket.class_id} · ${ticket.role === 'teacher' ? '교사' : '학생'} · ${ticket.real_name}`,
      }));
    } catch (e) { error(res, e.status || 503, e.status ? e.message : '게임 입장을 준비하지 못했습니다. 다시 입장해 주세요.'); }
    return true;
  }

  /** `/__thinkgrow_library`: answered here for a teacher session of a game with content sharing, never sent to the game server. */
  async function handleLibrary(req, res, auth) {
    const kinds = kindsFor(auth.session, auth.runner);
    if (!kinds.length) return error(res, 404, 'not found'); // the same answer as any path that does not exist
    if (req.method !== 'POST') return error(res, 405, '게임 자료 나눔은 POST로만 요청할 수 있습니다.');
    const request = await readRequest(req, res);
    if (!request) return true;
    const teacher = { id: auth.session.actor_id, name: auth.session.real_name };
    const game = { id: auth.runner.manifest.id, version: auth.runner.manifest.version, kinds };
    try {
      return sendJson(res, 200, library.call(teacher, game, request.op, request.args, auth.session.id));
    } catch (e) {
      if (e instanceof LibraryError) return sendError(res, e.status, e.code, e.message);
      console.error(e);
      return sendError(res, 503, 'GAME_CONTENT_SHARE_UNAVAILABLE', '게임 자료 나눔을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.');
    }
  }

  async function handleGame(req, res) {
    try {
      const target = route(req.url);
      if (req.method === 'OPTIONS') {
        if (!['null', gatewayOrigin].includes(req.headers.origin)) return error(res, 403, '허용되지 않은 접속입니다.');
        res.writeHead(204, {
          'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Credentials': 'true',
          'Access-Control-Allow-Methods': 'GET, HEAD, POST, PUT, PATCH, DELETE', 'Access-Control-Allow-Headers': 'Content-Type, Range', Vary: 'Origin',
        });
        res.end();
        return true;
      }
      const wantsShim = target.path.split('?')[0] === '/__thinkgrow_gateway.js';
      if (!wantsShim && isInternalPath(target.path)) return error(res, 404, 'not found');
      const auth = await authorize(req, target);
      if (target.path.split('?')[0] === LIBRARY_PATH) return await handleLibrary(req, res, auth);
      if (!['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return error(res, 405, '지원하지 않는 요청입니다.');
      if (Number(req.headers['content-length'] || 0) > MAX_BODY) return error(res, 413, '요청이 너무 큽니다.');
      const { runner, context } = auth;
      if (wantsShim) {
        res.writeHead(200, { 'Content-Type': 'application/javascript', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': 'null', 'Access-Control-Allow-Credentials': 'true' });
        res.end(shimScript(target.prefix, context, auth.session.packs ?? [], kindsFor(auth.session, runner)));
        return true;
      }
      const isWrite = !['GET', 'HEAD'].includes(req.method);
      const proxy = request({ host, port: runner.port, method: req.method, path: target.path, headers: upstreamHeaders(req, auth), agent: false, timeout: 300000 }, async (r) => {
        try {
          const h = responseHeaders(r, target, runner);
          const type = String(r.headers['content-type'] || '');
          if (r.statusCode === 503 && r.headers['x-thinkgrow-state'] === 'required') {
            r.pause();
            await keeper.restore(runner, runner.gameId, context.class_id);
            r.resume();
          }
          if (r.headers['content-encoding'] && r.headers['content-encoding'] !== 'identity') throw new Error('Unexpected encoding');
          if (type.includes('text/event-stream')) {
            keeper.connectionOpened(runner, runner.gameId, context.class_id);
            const untrack = trackLongLived(context.class_id, { destroy: () => { r.destroy(); res.destroy(); } });
            res.on('close', () => { untrack(); keeper.connectionClosed(runner, runner.gameId, context.class_id); });
          }
          if (/text\/html|text\/css|javascript/.test(type)) {
            const chunks = [];
            let size = 0;
            r.on('data', (chunk) => { size += chunk.length; if (size > 4 * 1024 * 1024) r.destroy(new Error('Runtime page too large')); else chunks.push(chunk); });
            r.on('end', () => {
              let value = Buffer.concat(chunks).toString('utf8');
              if (type.includes('text/html')) {
                value = value.replace(/((?:src|href|action)=["'])\/(?!\/)/gi, `$1${target.prefix}/`);
                value = value.replace(/<script\b([^>]*\bsrc=[^>]*)>/gi, (match, attrs) => (/\bcrossorigin\s*=/i.test(attrs) ? match : `<script crossorigin="anonymous"${attrs}>`));
                const boot = `<script>${shimScript(target.prefix, context, auth.session.packs ?? [], kindsFor(auth.session, runner))}</script>`;
                value = /<head(?:\s[^>]*)?>/i.test(value) ? value.replace(/<head(?:\s[^>]*)?>/i, (m) => m + boot) : boot + value;
              } else if (type.includes('text/css')) {
                value = value.replace(/url\((['"]?)\/(?!\/)/g, `url($1${target.prefix}/`).replace(/(@import\s*['"])\/(?!\/)/g, `$1${target.prefix}/`);
              } else {
                value = value.replace(/((?:from\s*|import\s*)['"])\/(?!\/)/g, `$1${target.prefix}/`).replace(/(\bimport\s*\(\s*['"])\/(?!\/)/g, `$1${target.prefix}/`);
              }
              res.writeHead(r.statusCode, h);
              res.end(value);
            });
          } else {
            let total = 0;
            r.on('data', (chunk) => { total += chunk.length; if (total > 64 * 1024 * 1024) r.destroy(new Error('Runtime response too large')); });
            res.writeHead(r.statusCode, h);
            r.pipe(res);
          }
          r.on('error', () => error(res, 502, '게임 응답을 받지 못했습니다.'));
          res.on('close', () => r.destroy());
        } catch { r.destroy(); error(res, 502, '게임 응답을 확인하지 못했습니다.'); }
      });
      let sent = 0;
      req.on('data', (chunk) => { sent += chunk.length; if (sent > MAX_BODY) { proxy.destroy(); error(res, 413, '요청이 너무 큽니다.'); } });
      proxy.on('timeout', () => proxy.destroy());
      proxy.on('error', () => error(res, 502, '게임 서버에 연결하지 못했습니다.'));
      res.on('close', () => proxy.destroy());
      if (isWrite) res.on('finish', () => keeper.noteWrite(runner, runner.gameId, context.class_id));
      req.pipe(proxy);
    } catch (e) { error(res, e.status || 403, e.status ? e.message : '게임 입장 경로를 확인해 주세요.'); }
    return true;
  }

  async function upgrade(req, socket, head) {
    try {
      const target = route(req.url);
      if (!target || !['null', gatewayOrigin].includes(req.headers.origin)) throw new Error('Forbidden');
      if (isInternalPath(target.path) || target.path.split('?')[0] === LIBRARY_PATH) { socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'); return; }
      const auth = await authorize(req, target);
      const { runner, context } = auth;
      const h = upstreamHeaders(req, auth, true);
      h.connection = 'Upgrade';
      h.upgrade = 'websocket';
      const proxy = request({ host, port: runner.port, path: target.path, headers: h, agent: false, timeout: 10000 });
      proxy.on('upgrade', (response, peer, upstreamHead) => {
        const result = ['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade'];
        for (const key of ['sec-websocket-accept', 'sec-websocket-protocol']) if (response.headers[key]) result.push(`${key}: ${response.headers[key]}`);
        socket.write(`${result.join('\r\n')}\r\n\r\n`);
        if (upstreamHead.length) socket.write(upstreamHead);
        if (head.length) peer.write(head);
        socket.pipe(peer).pipe(socket);
        keeper.connectionOpened(runner, runner.gameId, context.class_id);
        const untrack = trackLongLived(context.class_id, { destroy: () => { socket.destroy(); peer.destroy(); } });
        socket.on('close', () => { untrack(); peer.destroy(); keeper.connectionClosed(runner, runner.gameId, context.class_id); });
        socket.on('error', () => peer.destroy());
        peer.on('error', () => socket.destroy());
        peer.on('close', () => socket.destroy());
      });
      proxy.on('response', async (r) => {
        if (r.statusCode === 503 && r.headers['x-thinkgrow-state'] === 'required') await keeper.restore(runner, runner.gameId, context.class_id);
        r.resume();
        socket.destroy();
      });
      proxy.on('error', () => socket.destroy());
      proxy.on('timeout', () => proxy.destroy());
      proxy.end();
    } catch (e) { socket.end(`HTTP/1.1 ${e.status === 502 ? '502 Bad Gateway' : '403 Forbidden'}\r\nConnection: close\r\n\r\n`); }
  }

  const gatewayServer = createServer((req, res) => {
    if (req.url.split('?')[0] === '/server-game-launch') { launch(req, res); return; }
    if (req.url.startsWith(PREFIX)) { handleGame(req, res); return; }
    error(res, 404, 'not found');
  });
  gatewayServer.on('upgrade', upgrade);

  // ---------------------------------------------------------------- app (the launcher: teacher and student entrances)
  function listGames() {
    if (!existsSync(serverGamesDir)) return [];
    return readdirSync(serverGamesDir, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('.') && existsSync(join(serverGamesDir, e.name, 'game.json')))
      .map((e) => e.name).sort();
  }

  function newTicket(data) {
    const ticket = randomBytes(18).toString('base64url');
    tickets.set(ticket, { ...data, expires: Date.now() + TICKET_MS });
    for (const [key, value] of tickets) if (value.expires < Date.now()) tickets.delete(key);
    return ticket;
  }

  function status() {
    const out = { identity: null, games: {}, classes: {} };
    for (const [id, runner] of runners) {
      out.games[id] = { status: runner.status, pid: runner.pid, port: runner.port, starts: runner.starts, errors: runner.errors };
    }
    for (const [id, c] of classes) out.classes[id] = { run_id: c.run_id, number: c.number };
    const any = [...runners.values()].find((r) => r.manifest);
    out.identity = any ? effectiveIdentity(any) : identityOverride;
    return out;
  }

  function launcherPage(url) {
    const gameId = url.searchParams.get('game');
    const base = { appOrigin, gatewayOrigin, games: listGames() };
    if (!gameId) return { status: 200, html: launcherHtml({ ...base, game: null }) };
    if (!gameExists(gameId)) return { status: 404, html: launcherHtml({ ...base, game: null, problem: `server-games/${gameId}/game.json이 없습니다.` }) };
    const classIds = url.searchParams.getAll('class');
    if (!classIds.length) classIds.push('c1');
    const counts = url.searchParams.getAll('students');
    if (classIds.length > 4 || classIds.some((c) => !ID_RE.test(c)) || new Set(classIds).size !== classIds.length) {
      return { status: 400, html: launcherHtml({ ...base, game: null, problem: 'class는 서로 다른 영문·숫자·-·_ 이름으로 최대 4개까지 쓸 수 있습니다.' }) };
    }
    const runner = runnerFor(gameId);
    const built = runner.describe();
    if (!built.ok) return { status: 200, html: launcherHtml({ ...base, game: { id: gameId, errors: built.errors } }) };
    const back = `${url.pathname}${url.search}`;
    const classList = classIds.map((classId, i) => {
      const n = Math.min(40, Math.max(0, Number.isInteger(Number(counts[i] ?? 2)) ? Number(counts[i] ?? 2) : 2));
      const cls = classFor(classId);
      const entrance = (role, index) => {
        const actor = role === 'teacher'
          ? { actor_id: `teacher-${classId}`, real_name: teacherNameOf(classId) }
          : { actor_id: `student-${classId}-${index}`, real_name: index <= NAMES.length ? NAMES[index - 1] : `${NAMES[(index - 1) % NAMES.length]}${index}` };
        return { role, index, label: role === 'teacher' ? `교사 (${actor.real_name})` : `학생 ${index} (${actor.real_name})`,
          ticket: newTicket({ game: gameId, class_id: classId, role, back, ...actor }) };
      };
      return { id: classId, run_id: cls.run_id, number: cls.number, entrances: [entrance('teacher', 0), ...Array.from({ length: n }, (_, k) => entrance('student', k + 1))] };
    });
    return {
      status: 200,
      html: launcherHtml({
        ...base, back,
        game: { id: gameId, manifest: runner.manifest, status: runner.status, warnings: built.warnings ?? [], identity: effectiveIdentity(runner), identityOverride },
        library: approvedKinds(runner.manifest.permissions?.content_sharing).length
          ? { kinds: approvedKinds(runner.manifest.permissions.content_sharing), shares: library.summaries(runner.manifest.id) } : null,
        classes: classList,
      }),
    };
  }

  async function control(req, res, url) {
    const send = (status, body) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
    if (req.headers.origin !== appOrigin) return send(403, { error: 'forbidden origin' });
    let fields = {};
    try {
      const raw = await readSmallBody(req);
      fields = String(req.headers['content-type'] || '').includes('json') ? JSON.parse(raw || '{}') : Object.fromEntries(new URLSearchParams(raw));
    } catch { return send(400, { error: 'bad body' }); }
    const action = url.pathname.slice('/control/'.length);
    let result = {};
    try {
      if (action === 'reopen') {
        if (!ID_RE.test(String(fields.class ?? ''))) return send(400, { error: 'class required' });
        const c = classFor(fields.class);
        c.number += 1;
        c.run_id = `run-${c.number}-${randomBytes(3).toString('hex')}`;
        dropConnections(fields.class); // clients reconnect and meet the new run id
        result = { class: fields.class, run_id: c.run_id };
      } else if (action === 'kill' || action === 'revive') {
        if (!gameExists(String(fields.game ?? ''))) return send(404, { error: 'unknown game' });
        const runner = runnerFor(fields.game);
        if (action === 'kill') await runner.kill('killed'); else await runner.start();
        result = { game: fields.game, status: runner.status };
      } else if (action === 'library-clear') {
        library.clear();
        result = { cleared: true };
      } else if (action === 'library-hide') { // the operator's review tool, standing in for the app's
        if (!library.hide(String(fields.id ?? ''))) return send(404, { error: 'no such share' });
        result = { id: fields.id, hidden: true };
      } else if (action === 'identity') {
        const any = [...runners.values()].find((r) => r.manifest);
        const current = any ? effectiveIdentity(any) : 'alias';
        identityOverride = fields.mode === 'alias' || fields.mode === 'display_name' ? fields.mode : (current === 'alias' ? 'display_name' : 'alias');
        result = { identity: identityOverride };
      } else return send(404, { error: 'unknown action' });
    } catch (err) { return send(502, { error: err.message }); }
    if (fields.redirect && /^\/[^/\\]/.test(String(fields.redirect))) { res.writeHead(303, { Location: String(fields.redirect), 'Cache-Control': 'no-store' }); res.end(); return undefined; }
    return send(200, { ok: true, ...result });
  }

  const appServer = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    const headers = {
      'Cache-Control': 'no-store',
      'Content-Security-Policy': `default-src 'none'; style-src 'unsafe-inline'; form-action 'self' ${gatewayOrigin}; base-uri 'none'; frame-ancestors 'none'`,
    };
    if (url.pathname === '/' && req.method === 'GET') {
      const page = launcherPage(url);
      res.writeHead(page.status, { 'Content-Type': 'text/html; charset=utf-8', ...headers });
      res.end(page.html);
    } else if (url.pathname === '/control/status' && req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...headers });
      res.end(JSON.stringify(status()));
    } else if (url.pathname.startsWith('/control/') && req.method === 'POST') {
      control(req, res, url).catch(() => { if (!res.headersSent) { res.writeHead(500); } res.end(); });
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', ...headers });
      res.end('not found');
    }
  });

  const appPort = await listen(appServer, port, host);
  const gwPort = await listen(gatewayServer, gatewayPort ?? (port === 0 ? 0 : port + 1), host);
  appOrigin = `http://${host}:${appPort}`;
  gatewayOrigin = `http://${host}:${gwPort}`;
  for (const [packId, dir] of Object.entries(assetPacks)) {
    buckets.set(packId, await startAssetBucket({ id: packId, dir, host, allowOrigin: (o) => o === gatewayOrigin }));
    log(`자료 묶음 ${packId}: ${dir} -> ${buckets.get(packId).base}`);
  }
  log(`dev gateway: ${appOrigin}/?game=_example&class=c1&students=3  (게임 출처 ${gatewayOrigin})`);

  async function close() {
    keeper.close();
    await Promise.all([...buckets.values()].map((b) => b.close()));
    for (const set of longLived.values()) for (const handle of set) handle.destroy();
    await Promise.all([...runners.values()].map((r) => r.dispose()));
    await Promise.all([appServer, gatewayServer].map((s) => new Promise((r) => { s.closeAllConnections?.(); s.close(() => r()); })));
  }
  return { appOrigin, gatewayOrigin, runners, keeper, classes, sessions, buckets, library, status, close };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const argv = process.argv.slice(2);
  const opts = { port: 4720, host: '127.0.0.1' };
  const packs = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--port') opts.port = Number(argv[++i]);
    else if (argv[i] === '--gateway-port') opts.gatewayPort = Number(argv[++i]);
    else if (argv[i] === '--host') opts.host = argv[++i];
    else if (argv[i] === '--data-dir') opts.dataDir = resolve(argv[++i]);
    else if (argv[i] === '--asset-pack') packs.push(argv[++i] ?? '');
    else { console.log('사용법: node tools/dev-gateway/server.js [--port 4720] [--gateway-port 4721] [--host 127.0.0.1] [--data-dir dir] [--asset-pack <묶음 id>=<자료 묶음 빌드 폴더>]...'); process.exit(argv[i] === '--help' ? 0 : 2); }
  }
  try { opts.assetPacks = parsePackOption(packs); } catch (err) { console.error(err.message); process.exit(2); }
  const gateway = await startDevGateway(opts).catch((err) => { console.error(err.message); process.exit(1); });
  const stop = () => gateway.close().then(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}
