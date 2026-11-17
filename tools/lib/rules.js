// Package rules. They copy what the ThinkGrow app accepts, so a package built
// here uploads there. Sources in the app repo (school-class-allinone-platform):
//   cloud/game_package.py   inspect_package: 50MB zip, 200MB unpacked, 1000 entries,
//                           no '.'/'..'/':' path parts, Windows device names, prohibited
//                           extensions, root manifest.json as UTF-8 JSON
//   cloud/game_service.py   PROHIBITED_EXTENSIONS, WINDOWS_DEVICE_NAMES, _safe_id,
//                           version regex, runtime.type == 'static', entry_file path,
//                           256KB manifest (SHARED_GAME_MAX_MANIFEST_BYTES), entry file present,
//                           BUILTIN_GAMES ids refused
//   cloud/local_compat.py   ALLOWED_EXTENSIONS, id regex 2..32, reserved ids, SemVer
// Where the app has two rules we take the stricter one. If the app changes,
// change this file and tests/rules-parity.test.js together.

export const MAX_ZIP_BYTES = 50 * 1024 * 1024;
export const MAX_UNPACKED_BYTES = 200 * 1024 * 1024;
export const MAX_ENTRY_COUNT = 1000;
export const MAX_MANIFEST_BYTES = 256 * 1024;

// local_compat.ALLOWED_EXTENSIONS without '.sig': a package.sig makes the app
// verify an Ed25519 signature with the project key, which games here do not have.
export const ALLOWED_EXTENSIONS = new Set([
  '.html', '.css', '.js', '.mjs', '.json', '.png', '.jpg', '.jpeg',
  '.gif', '.svg', '.webp', '.ico', '.mp3', '.wav', '.ogg',
  '.woff', '.woff2', '.ttf', '.glb', '.gltf', '.md', '.txt',
]);

export const PROHIBITED_EXTENSIONS = new Set([
  '.exe', '.dll', '.so', '.dylib', '.bat', '.cmd', '.ps1', '.vbs',
  '.sh', '.bin', '.msi', '.pif', '.scr', '.jar',
]);

export const WINDOWS_DEVICE_NAMES = new Set([
  'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9',
]);

export const RESERVED_IDS = new Set([
  'admin', 'api', 'system', 'vote', 'static', 'games', 'play',
  'login', 'logout', 'classroom', 'data', 'module', 'modules',
]);

// cloud/game_service.py BUILTIN_GAMES. The app refuses these ids today; stage T
// moves some of them here, so the packager only warns.
export const APP_BUILTIN_IDS = new Set([
  'question-quiz', 'drawer-sort', 'shape-clippers', 'edu-road', 'colorful-lab',
  'alley8', 'donut', 'pico', 'edu-runner-3d', 'eduworld-3d', 'fraction_blitz', 'word_match',
]);

export const ID_PATTERN = /^[a-z0-9][a-z0-9_-]{1,31}$/;
export const VERSION_PATTERN = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/;

/** Name the packager gives the bundled SDK at the package root. */
export const SDK_FILE_NAME = 'thinkgrow-game-sdk.js';

export function extensionOf(path) {
  const base = path.split('/').pop();
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot).toLowerCase() : '';
}

/** Return an error string for an unsafe package path, or null. */
export function pathProblem(path) {
  if (!path || path.startsWith('/') || path.includes('\\')) return `안전하지 않은 경로: ${path}`;
  if ([...path].some((ch) => ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127)) return `제어 문자가 든 경로: ${JSON.stringify(path)}`;
  for (const part of path.split('/')) {
    if (!part || part === '.' || part === '..') return `경로 순회 문자: ${path}`;
    if (part.includes(':')) return `콜론이 든 경로: ${path}`;
    if (WINDOWS_DEVICE_NAMES.has(part.split('.')[0].toLowerCase())) return `Windows 예약 파일명: ${part}`;
  }
  return null;
}
