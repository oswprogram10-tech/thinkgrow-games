// Build the zip for one server game: server-games/<id>/ + server-kit/ -> dist/server/<id>-<version>.zip
//
// Zip root: manifest.json, package.json, package-lock.json, server.js, public/**,
// any other game files, and kit/** (a copy of server-kit/**).
// game.json (what the game decides) becomes manifest.json (what the app reads); the
// runtime values are fixed here so no game can ask for anything else.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, lstatSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeZip } from './zip.js';
import { folderMatchesId } from './build.js';
import {
  FIXED_RUNTIME, IDENTITIES, contentSharingReasons, MAX_ZIP_BYTES, UI_KEYS, checkManifestSchema,
  inspectServerZip, timeoutCap, ALLOWED_TRANSPORTS,
} from './server-rules.js';

export const SERVER_KIT_DIR = fileURLToPath(new URL('../../server-kit', import.meta.url));

const SKIP_NAMES = new Set(['node_modules', '.git', '.DS_Store', 'Thumbs.db']);
const GAME_KEYS = ['id', 'name', 'version', 'category', 'description', 'author', 'transports', 'permissions', 'ui', 'storage', 'asset_packs', 'resources'];

/** Walk a folder. Returns package path -> absolute path, and problems (symlinks, odd files). */
function walkFolder(root, { skipRoot = new Set() } = {}) {
  const files = new Map();
  const errors = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (SKIP_NAMES.has(entry.name)) continue;
      const full = join(dir, entry.name);
      const rel = relative(root, full).split(sep).join('/');
      if (skipRoot.has(rel)) continue;
      const st = lstatSync(full);
      if (st.isSymbolicLink()) { errors.push(`심볼릭 링크는 넣을 수 없습니다: ${rel}`); continue; }
      if (st.isDirectory()) walk(full);
      else if (st.isFile()) files.set(rel, full);
      else errors.push(`일반 파일이 아닙니다: ${rel}`);
    }
  }
  walk(root);
  return { files, errors };
}

const isObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

/** Check game.json and fill the defaults. Returns {errors, game}. */
export function normalizeGameJson(source) {
  const errors = [];
  if (!isObject(source)) return { errors: ['game.json이 객체가 아닙니다.'], game: null };
  for (const key of Object.keys(source)) {
    if (!GAME_KEYS.includes(key)) errors.push(`game.json: 알 수 없는 항목 "${key}" (허용: ${GAME_KEYS.join(', ')}). runtime·lockfile·endpoints는 도구가 정합니다.`);
  }
  const sub = (name, allowed) => {
    const value = source[name];
    if (value === undefined) return {};
    if (!isObject(value)) { errors.push(`game.json: ${name}는 객체여야 합니다.`); return {}; }
    for (const key of Object.keys(value)) if (!allowed.includes(key)) errors.push(`game.json: ${name}에 알 수 없는 항목 "${key}" (허용: ${allowed.join(', ')})`);
    return value;
  };
  const permissions = sub('permissions', ['identity', 'content_sharing']);
  const ui = sub('ui', UI_KEYS);
  const storage = sub('storage', ['persists_data']);
  const resources = sub('resources', ['memory', 'timeout_seconds', 'max_concurrency']);
  for (const key of UI_KEYS) if (key in ui && typeof ui[key] !== 'boolean') errors.push(`game.json: ui.${key}는 true 또는 false여야 합니다.`);
  if (permissions.identity !== undefined && !IDENTITIES.has(permissions.identity)) errors.push('game.json: permissions.identity는 "alias" 또는 "display_name"이어야 합니다.');
  errors.push(...contentSharingReasons(permissions.content_sharing).map((r) => `game.json: ${r}`));
  if (storage.persists_data !== undefined && typeof storage.persists_data !== 'boolean') errors.push('game.json: storage.persists_data는 true 또는 false여야 합니다.');
  for (const key of ['id', 'name', 'version', 'author']) {
    if (typeof source[key] !== 'string' || !source[key]) errors.push(`game.json: ${key}가 필요합니다(문자열).`);
  }
  const transports = source.transports === undefined ? ['http'] : source.transports;
  if (!Array.isArray(transports) || !transports.length || transports.some((t) => !ALLOWED_TRANSPORTS.has(t))) {
    errors.push(`game.json: transports는 ${[...ALLOWED_TRANSPORTS].join(', ')} 중에서 고른 목록이어야 합니다.`);
  }
  if (source.asset_packs !== undefined && !Array.isArray(source.asset_packs)) errors.push('game.json: asset_packs는 배열이어야 합니다.');
  if (errors.length) return { errors, game: null };

  const cap = timeoutCap(transports);
  const game = {
    id: source.id,
    name: source.name,
    version: source.version,
    author: source.author,
    category: source.category ?? '학습 게임',
    description: source.description ?? '',
    transports: [...transports],
    identity: permissions.identity ?? 'alias',
    content_sharing: Array.isArray(permissions.content_sharing) ? [...permissions.content_sharing] : [],
    ui: Object.fromEntries(UI_KEYS.map((k) => [k, ui[k] === true])),
    persists_data: storage.persists_data === true,
    asset_packs: (source.asset_packs ?? []).map((p) => (isObject(p) ? { id: p.id, version: p.version } : p)),
    memory: resources.memory ?? '512Mi',
    timeout_seconds: resources.timeout_seconds ?? cap,
    max_concurrency: resources.max_concurrency ?? 80,
  };
  return { errors, game };
}

/** The manifest.json that goes into the zip. */
export function serverManifest(game) {
  return {
    manifest_version: '1.0',
    id: game.id,
    name: game.name,
    version: game.version,
    author: game.author,
    category: game.category,
    description: game.description,
    runtime: { ...FIXED_RUNTIME },
    lockfile: 'package-lock.json',
    endpoints: { student: '/', teacher: '/', health: FIXED_RUNTIME.health_path },
    transports: game.transports,
    permissions: {
      network_egress: 'none', allowed_roles: ['teacher', 'student'], identity: game.identity,
      // Only when the game shares content: a game without it gets the same manifest (and zip) as before.
      ...(game.content_sharing?.length ? { content_sharing: [...game.content_sharing] } : {}),
    },
    ui: game.ui,
    resources: {
      memory: game.memory, timeout_seconds: game.timeout_seconds, max_concurrency: game.max_concurrency, max_instances: 1,
    },
    storage: { persists_data: game.persists_data },
    asset_packs: game.asset_packs,
  };
}

const LOCK_HELP = '만드는 법: 게임 폴더에서 `npm install --package-lock-only --ignore-scripts`를 한 번 돌리거나, 의존 모듈이 없으면 server-games/_example/package-lock.json을 본떠 손으로 씁니다(도구는 npm을 부르지 않습니다).';

/**
 * @param {string} gameDir  server-games/<id>
 * @param {{kitDir?: string}} [options]
 * @returns {{ok: boolean, errors: string[], warnings: string[], manifest?: object, zip?: Buffer, sha256?: string, fileName?: string, files?: string[]}}
 */
export function buildServerPackage(gameDir, { kitDir = SERVER_KIT_DIR } = {}) {
  const errors = [];
  const warnings = [];
  const gameJsonPath = join(gameDir, 'game.json');
  if (!existsSync(gameJsonPath)) return { ok: false, errors: ['game.json이 게임 폴더 맨 위에 없습니다.'], warnings };
  let source;
  try {
    const raw = readFileSync(gameJsonPath);
    if (raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) throw new Error('UTF-8 BOM이 있습니다');
    source = JSON.parse(raw.toString('utf8'));
  } catch (err) {
    return { ok: false, errors: [`game.json 파싱 실패: ${err.message}`], warnings };
  }
  const normalized = normalizeGameJson(source);
  errors.push(...normalized.errors);
  if (!normalized.game) return { ok: false, errors, warnings };
  const game = normalized.game;

  const folder = basename(gameDir);
  if (!folder.startsWith('_') && !folderMatchesId(folder, game.id)) errors.push(`폴더 이름(${folder})과 game.json id(${game.id})가 다릅니다.`);

  const { files, errors: walkErrors } = walkFolder(gameDir, { skipRoot: new Set(['game.json', 'kit']) });
  errors.push(...walkErrors);
  if (files.has('manifest.json')) errors.push('manifest.json은 도구가 game.json에서 만듭니다. 게임 폴더에서 지우세요.');
  if (!files.has('server.js')) errors.push('server.js가 게임 폴더 맨 위에 없습니다(진입 명령은 node server.js로 고정).');
  if (!files.has('package.json')) errors.push('package.json이 게임 폴더 맨 위에 없습니다.');
  if (!files.has('package-lock.json')) errors.push(`package-lock.json이 게임 폴더 맨 위에 없습니다. 의존 모듈이 없어도 필요합니다(앱의 검사는 루트의 잠금 파일만 인정). ${LOCK_HELP}`);
  if (files.has('package.json')) {
    try {
      const pkg = JSON.parse(readFileSync(files.get('package.json'), 'utf8'));
      if (!isObject(pkg)) throw new Error('객체가 아닙니다');
      if (pkg.type !== undefined && pkg.type !== 'commonjs') errors.push('package.json에 "type": "module"을 쓰지 않습니다(게임 컨테이너 코드는 CommonJS).');
      for (const hook of ['preinstall', 'install', 'postinstall']) {
        if (pkg.scripts && hook in pkg.scripts) warnings.push(`package.json의 ${hook} 스크립트는 실서버 빌드(npm ci --ignore-scripts)에서 돌지 않습니다.`);
      }
    } catch (err) {
      errors.push(`package.json 파싱 실패: ${err.message}`);
    }
  }
  if (!existsSync(kitDir)) errors.push(`server-kit 폴더가 없습니다: ${kitDir}`);
  if (errors.length) return { ok: false, errors, warnings };

  const kit = walkFolder(kitDir);
  errors.push(...kit.errors);
  const contents = new Map();
  for (const [rel, full] of files) contents.set(rel, readFileSync(full));
  for (const [rel, full] of kit.files) contents.set(`kit/${rel}`, readFileSync(full));

  const manifest = serverManifest(game);
  errors.push(...checkManifestSchema(manifest));
  contents.set('manifest.json', Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, 'utf8'));
  if (errors.length) return { ok: false, errors, warnings, manifest };

  const zip = writeZip([...contents].map(([path, data]) => ({ path, data })));
  const inspected = inspectServerZip(zip);
  errors.push(...inspected.reasons);
  warnings.push(...inspected.warnings);
  if (zip.length > MAX_ZIP_BYTES) errors.push('zip이 16MB를 넘습니다.');
  if (errors.length) return { ok: false, errors, warnings, manifest };
  return {
    ok: true, errors, warnings, manifest, zip,
    sha256: createHash('sha256').update(zip).digest('hex'),
    fileName: `${manifest.id}-${manifest.version}.zip`,
    files: [...contents.keys()].sort(),
  };
}

/** Copy server-kit/ to <gameDir>/kit so `node server.js` works straight from the game folder (git ignores it). */
export function syncKit(gameDir, { kitDir = SERVER_KIT_DIR } = {}) {
  const target = join(gameDir, 'kit');
  rmSync(target, { recursive: true, force: true });
  cpSync(kitDir, target, { recursive: true, dereference: false });
  return target;
}
