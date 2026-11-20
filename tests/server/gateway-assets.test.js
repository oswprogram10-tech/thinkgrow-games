// Asset packs in the local test gateway (plan 4-4), without a browser: the local "bucket" that
// serves a pack build folder, the option parsing and messages, and what the run page and the game
// page carry with and without packs. A small fake pack is built in a temp folder; the browser test
// of tg-eduworld-3d covers the real 6031-model pack and the broker in a page.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { approvedPacks, clientScript, launchAssets, packProblem, parsePackOption, scriptJson, startAssetBucket } from '../../tools/dev-gateway/assets.js';
import { ROOT, asGame, enter, http, startTestGateway, waitUntil } from './helpers.js';

/** The game page once the class state is back (the first answer may be 503 state_required). */
const gamePage = (session) => waitUntil(async () => { const r = await asGame(session, '/'); return r.status === 200 && r; }, { message: 'game page' });

const sha = (data) => createHash('sha256').update(data).digest('hex');
let packDir, games;
const MODEL = Buffer.from('glTF fake model bytes for the test');
const PART = Buffer.from(JSON.stringify({ fields: ['id', 'hash'], assets: [['model:x', 'a'.repeat(64)]] }));

before(() => {
  packDir = mkdtempSync(join(tmpdir(), 'tg-pack-'));
  for (const [data, ext] of [[MODEL, 'glb'], [PART, 'json']]) {
    const h = sha(data);
    mkdirSync(join(packDir, 'blobs', h.slice(0, 2)), { recursive: true });
    writeFileSync(join(packDir, 'blobs', h.slice(0, 2), `${h}.${ext}`), gzipSync(data));
  }
  mkdirSync(join(packDir, 'packs', 'test-pack', '1'), { recursive: true });
  writeFileSync(join(packDir, 'packs', 'test-pack', '1', 'pack.json'), JSON.stringify({ id: 'test-pack', version: '1', files: {} }));

  games = mkdtempSync(join(tmpdir(), 'tg-gw-assets-games-'));
  for (const [name, packs] of [['_example', null], ['packed', [{ id: 'test-pack', version: '1' }]], ['missing', [{ id: 'test-pack', version: '9' }]]]) {
    cpSync(join(ROOT, 'server-games', '_example'), join(games, name), { recursive: true, filter: (s) => !/[\\/]kit$/.test(s) });
    const file = join(games, name, 'game.json');
    const manifest = JSON.parse(readFileSync(file, 'utf8'));
    manifest.id = name === '_example' ? manifest.id : `tg-${name}`;
    if (packs) manifest.asset_packs = packs;
    writeFileSync(file, JSON.stringify(manifest, null, 2));
  }
});
after(() => {
  rmSync(packDir, { recursive: true, force: true });
  rmSync(games, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
});

test('gateway assets: the local bucket serves blobs and pack.json with the bucket headers, nothing else', { timeout: 60000 }, async () => {
  const origin = 'http://127.0.0.1:4999';
  const bucket = await startAssetBucket({ id: 'test-pack', dir: packDir, allowOrigin: (o) => o === origin });
  try {
    const h = sha(MODEL);
    const blob = await http(`${bucket.base}/blobs/${h.slice(0, 2)}/${h}.glb`, { headers: { Origin: origin } });
    assert.equal(blob.status, 200);
    assert.equal(blob.headers['content-encoding'], 'gzip');
    assert.equal(blob.headers['cache-control'], 'public, max-age=31536000, immutable');
    assert.equal(blob.headers['content-type'], 'model/gltf-binary');
    assert.equal(blob.headers['access-control-allow-origin'], origin);
    const { get } = await import('node:http');
    const raw = await new Promise((done, fail) => {
      const req = get(`${bucket.base}/blobs/${h.slice(0, 2)}/${h}.glb`, { timeout: 10000 }, (res) => {
        const c = [];
        res.on('data', (x) => c.push(x));
        res.on('end', () => done(Buffer.concat(c)));
        res.on('error', fail);
      });
      req.on('error', fail);
      req.on('timeout', () => req.destroy(new Error('timeout')));
    });
    assert.deepEqual(gunzipSync(raw), MODEL, 'stored gzip, the hash is of the plain bytes');
    const p = sha(PART);
    assert.equal((await http(`${bucket.base}/blobs/${p.slice(0, 2)}/${p}.json`)).headers['content-type'], 'application/json');

    const pack = await http(`${bucket.base}/packs/test-pack/1/pack.json`, { headers: { Origin: 'http://127.0.0.1:1' } });
    assert.equal(pack.status, 200);
    assert.equal(pack.headers['cache-control'], 'public, max-age=3600');
    assert.equal(pack.headers['content-encoding'], undefined);
    assert.equal(pack.headers['access-control-allow-origin'], undefined, 'CORS only for the gateway origin');
    assert.equal(pack.json().id, 'test-pack');

    for (const path of [
      `/blobs/zz/${h}.glb`, `/blobs/${h.slice(0, 2)}/${h}.txt`, `/blobs/${h.slice(0, 2)}/${'0'.repeat(64)}.glb`, '/packs/other-pack/1/pack.json',
      '/packs/test-pack/../pack.json', '/packs/test-pack/2/pack.json', '/', '/blobs/', `/blobs/${h.slice(0, 2)}/`, '/packs/test-pack/1/',
    ]) {
      const r = await http(`${bucket.base}${path}`);
      assert.equal(r.status, 404, path);
      assert.match(r.text, /NoSuchKey/);
    }
    assert.equal((await http(`${bucket.base}/packs/test-pack/1/pack.json`, { method: 'POST', body: 'x' })).status, 405);
    assert.ok(bucket.requests.some((r) => r.path === '/packs/test-pack/1/pack.json' && r.status === 200));
    assert.ok(bucket.requests.some((r) => r.status === 405 && r.method === 'POST'));
  } finally {
    await bucket.close();
  }
});

test('gateway assets: option parsing, approved packs and the messages for a missing pack', () => {
  assert.deepEqual(parsePackOption(['eduworld-library=some/folder']), { 'eduworld-library': resolve('some/folder') });
  for (const bad of ['eduworld-library', '=x', 'Bad_Id=x', 'a=']) assert.throws(() => parsePackOption([bad]), /--asset-pack/, bad);
  const local = [{ id: 'test-pack', version: '1', base: 'http://127.0.0.1:5000' }];
  assert.deepEqual(approvedPacks(local, true), local);
  // (like the app, a pack that is not allowed is left out, not an error)
  assert.deepEqual(approvedPacks(local, false), [], 'a 127.0.0.1 base only in the local gateway');
  assert.deepEqual(approvedPacks([{ id: 'test-pack', version: '1', base: 'http://evil.example' }], true), []);
  assert.deepEqual(approvedPacks([{ id: 'test-pack', version: '../1', base: 'http://127.0.0.1:5000' }], true), []);
  assert.match(packProblem('test-pack', '1', undefined), /--asset-pack test-pack=/);
  assert.match(packProblem('test-pack', '9', packDir), /버전 9의 pack\.json이 없습니다/);
  assert.equal(packProblem('test-pack', '1', packDir), null);
  // the JSON put into a script cannot close the script
  assert.ok(!/[<>&]/.test(scriptJson({ a: '</script><b>&' })));
  // the game only learns the pack id and version, never where it is served from
  assert.ok(!clientScript(local).includes('127.0.0.1:5000'));
  const pieces = launchAssets(local);
  assert.match(pieces.csp, /^; script-src 'nonce-[A-Za-z0-9_-]{32}'; connect-src http:\/\/127\.0\.0\.1:5000\/$/);
  assert.ok(pieces.script.includes(`nonce="${/nonce-([^']+)/.exec(pieces.csp)[1]}"`));
  assert.notEqual(launchAssets(local).csp, pieces.csp, 'a fresh nonce every time');
});

test('gateway assets: a game without packs gets the same run page as before; a game with packs gets the broker', { timeout: 120000 }, async () => {
  const gw = await startTestGateway({ serverGamesDir: games, assetPacks: { 'test-pack': packDir } });
  try {
    const bucket = gw.buckets.get('test-pack');
    const plain = await enter(gw, { game: '_example' });
    assert.equal(plain.status, 200);
    assert.ok(!/nonce|script-src|connect-src/.test(plain.headers['content-security-policy']), plain.headers['content-security-policy']);
    assert.ok(!plain.page.includes('<script'), 'no script on the run page');
    const plainGame = await gamePage(plain);
    assert.ok(!plainGame.text.includes('gameAssetClient') && !plainGame.text.includes('thinkgrow-asset'), 'no asset client in the game');

    const packed = await enter(gw, { game: 'packed', role: 'teacher' });
    assert.equal(packed.status, 200, packed.page);
    const csp = packed.headers['content-security-policy'];
    assert.match(csp, new RegExp(`script-src 'nonce-[^']+'; connect-src ${bucket.base}/`));
    assert.ok(csp.startsWith(plain.headers['content-security-policy']), 'the same policy plus the asset parts');
    const nonce = /nonce-([^']+)/.exec(csp)[1];
    assert.ok(packed.page.includes(`<script nonce="${nonce}">`));
    assert.ok(packed.page.includes(bucket.base), 'the broker knows the bucket');
    const game = await gamePage(packed);
    assert.ok(game.text.includes('gameAssetClient'), 'the game gets the client');
    assert.ok(!game.text.includes(bucket.base), 'but not the bucket address');
    assert.ok(game.text.includes('"test-pack"'));

    // a version the folder does not have: the run page says what to do instead of starting
    const missing = await enter(gw, { game: 'missing' });
    assert.equal(missing.status, 503);
    assert.match(missing.page, /버전 9의 pack\.json이 없습니다/);
  } finally {
    await gw.close();
  }
  const bare = await startTestGateway({ serverGamesDir: games });
  try {
    const r = await enter(bare, { game: 'packed' });
    assert.equal(r.status, 503);
    assert.match(r.page, /--asset-pack test-pack=/);
    assert.equal((await enter(bare, { game: '_example' })).status, 200);
  } finally {
    await bare.close();
  }
});

// The broker and client are copied from the app: when the app repository is next to this one, the
// copies must be the same code.
const candidates = [process.env.THINKGROW_APP_REPO, resolve(ROOT, '..', 'thinkgrow-school-apply-GSPLIT'), resolve(ROOT, '..', 'thinkgrow-school-apply')].filter(Boolean);
const APP_FILE = candidates.map((p) => join(p, 'cloud', 'server_game_assets.js')).find((p) => existsSync(p));

test('gateway assets: the copied broker and client match the app file', { skip: APP_FILE ? false : 'app cloud/server_game_assets.js not found (set THINKGROW_APP_REPO)' }, () => {
  const pick = (text, name) => {
    const source = text.replace(/\r/g, '');
    const start = source.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} in ${APP_FILE}`);
    const end = source.indexOf('\n}\n', start);
    return source.slice(start, end + 2).replace(/[ \t]+$/gm, '');
  };
  const app = readFileSync(APP_FILE, 'utf8');
  const ours = readFileSync(join(ROOT, 'tools', 'dev-gateway', 'assets.js'), 'utf8');
  for (const name of ['launchAssetBroker', 'gameAssetClient']) assert.equal(pick(ours, name), pick(app, name), `${name} differs from ${APP_FILE}`);
});
