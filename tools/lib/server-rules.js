// Server-game package rules. They copy what the ThinkGrow app checks for uploaded
// server-type games, so a zip that passes here is accepted there. Sources in the
// app repo:
//   cloud/server_game_package.py  inspect_server_package, validate_server_manifest,
//                                 normalize_server_manifest and the constants below
//   cloud/server_game_build.py    _validate_node_lockfiles (lockfile `resolved` must be
//                                 https://registry.npmjs.org/...)
// Differences on purpose:
//   - Limits the app is raising in GAME-V1 (not merged when this was written):
//       resources.timeout_seconds  300 -> 3600 when transports has websocket/wss
//                                  (any game with sse stays at 300, since 2026-12-01)
//       resources.max_concurrency  100 -> 250
//     The app's current code still says 300 and 100. After the app's V1 merge they match;
//     tests/server-rules-parity.test.js leaves exactly these two out of the comparison.
//   - New manifest fields the app learns in V1/V3/V5: permissions.identity, ui,
//     storage.persists_data, asset_packs. The app's current code ignores them.
//   - Stricter than the app: empty path parts ("a//b"), the entry file must exist.
// If the app changes, change this file and tests/server-rules-parity.test.js together.
import { validate } from '../../sdk/schema/validate.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readZip } from './zip.js';

export const SERVER_MANIFEST_SCHEMA = JSON.parse(readFileSync(new URL('../server-manifest.schema.json', import.meta.url), 'utf8'));

export const MAX_ZIP_BYTES = 16 * 1024 * 1024;
export const MAX_UNPACKED_BYTES = 100 * 1024 * 1024;
export const MAX_FILE_COUNT = 500;
export const MAX_ZIP_BOMB_RATIO = 10;
export const ZIP_BOMB_MIN_UNPACKED = 10 * 1024 * 1024;
export const MAX_ENTRYPOINT_TOKENS = 10;

// GAME-V1 values (see the header).
export const MAX_TIMEOUT_REALTIME_SECONDS = 3600;
export const MAX_TIMEOUT_PLAIN_SECONDS = 300;
// A game with SSE stays at 300: Cloud Run keeps an SSE request open after the page is gone until
// this timeout, which kept the instance running for an hour (app rehearsal 2026-11-30).
export const MAX_TIMEOUT_SSE_SECONDS = 300;
export const MAX_CONCURRENCY = 250;
export const REALTIME_TRANSPORTS = new Set(['websocket', 'wss', 'sse']);

export const ALLOWED_ENGINES = new Set(['node:20', 'node:22', 'python:3.11', 'python:3.12']);
export const ALLOWED_TRANSPORTS = new Set(['http', 'https', 'websocket', 'wss', 'sse']);
export const ALLOWED_ROLES = new Set(['teacher', 'student']);
export const SUPPORTED_RUNTIMES = new Set(['server', 'container', 'node_server', 'python_server']);

export const PROHIBITED_EXTENSIONS = new Set([
  '.exe', '.dll', '.so', '.dylib', '.bin', '.msi', '.scr', '.pif',
  '.bat', '.cmd', '.ps1', '.vbs', '.sh', '.bash', '.csh', '.zsh',
  '.jar', '.class', '.pyc', '.pyo', '.pyd', '.elf',
]);

export const WINDOWS_DEVICE_NAMES = new Set([
  'con', 'prn', 'aux', 'nul',
  'com1', 'com2', 'com3', 'com4', 'com5', 'com6', 'com7', 'com8', 'com9',
  'lpt1', 'lpt2', 'lpt3', 'lpt4', 'lpt5', 'lpt6', 'lpt7', 'lpt8', 'lpt9',
]);

export const RESERVED_MODULE_IDS = new Set([
  'admin', 'api', 'system', 'vote', 'static', 'games', 'play',
  'login', 'logout', 'classroom', 'data', 'module', 'modules',
  'internal', 'health', 'metrics', 'engine', 'engines', 'quarantine',
]);

export const MODULE_ID_REGEX = /^[a-z0-9][a-z0-9_-]{1,31}$/;
export const SEMVER_REGEX = /^\d+\.\d+\.\d+(-[a-zA-Z0-9.]+)?$/;
export const NODE_ENTRY_PATTERNS = [/^node\s+[a-zA-Z0-9_./-]+\.js$/, /^npm\s+start$/];
export const SHELL_METACHARACTERS = new Set('&|;><$`\\\r\n\0(){}[]');

export const SECRET_SCAN_PATTERNS = [
  ['OPENAI_API_KEY', /sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{20,}/],
  ['PRIVATE_KEY', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['AWS_ACCESS_KEY', /AKIA[0-9A-Z]{16}/],
  ['GOOGLE_SERVICE_ACCOUNT', /"type"\s*:\s*"service_account"|"private_key"\s*:\s*"-----BEGIN/],
];

export const SENSITIVE_FILENAMES = new Set([
  '.env', '.env.local', '.env.production', '.env.development',
  'id_rsa', 'id_dsa', 'id_ecdsa', 'id_ed25519', '.npmrc', '.netrc', '.pypirc', '.git-credentials',
  'credentials.json', 'serviceaccountkey.json', 'service-account.json',
]);

export const UI_KEYS = ['modals', 'pointer_lock', 'fullscreen', 'downloads'];
export const IDENTITIES = new Set(['alias', 'display_name']);
// GAME-S2 (app): kinds of content a game may share between teachers (permissions.content_sharing).
export const MAX_CONTENT_SHARING_KINDS = 4;
export const CONTENT_SHARING_KIND = /^[a-z][a-z0-9_]{1,30}$/;

/** Problems with permissions.content_sharing (app: content_sharing_reasons). undefined/null means "not used". */
export function contentSharingReasons(value) {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value)) return ["자료 나눔 권한('permissions.content_sharing')은 자료 종류 문자열의 배열이어야 합니다."];
  if (value.length > MAX_CONTENT_SHARING_KINDS) return [`자료 나눔 권한('permissions.content_sharing')은 최대 ${MAX_CONTENT_SHARING_KINDS}종류까지 적을 수 있습니다.`];
  const reasons = [];
  const seen = new Set();
  value.forEach((kind, index) => {
    if (typeof kind !== 'string' || !CONTENT_SHARING_KIND.test(kind)) reasons.push(`'permissions.content_sharing[${index}]'은 영문 소문자로 시작하고 영문 소문자·숫자·밑줄로 된 2~31자여야 합니다.`);
    else if (seen.has(kind)) reasons.push(`자료 종류 '${kind}'가 두 번 적혀 있습니다.`);
    else seen.add(kind);
  });
  return reasons;
}
export const ASSET_PACK_ID_REGEX = /^[a-z0-9][a-z0-9_-]{1,63}$/;
export const NODE_LOCKFILES = ['package-lock.json', 'npm-shrinkwrap.json'];

/** Fixed by the packager (plan 3-2 / GAME-V6). */
export const FIXED_RUNTIME = Object.freeze({
  type: 'node_server', engine: 'node:22', entrypoint: 'node server.js', port: 8080, health_path: '/api/health',
});

export function timeoutCap(transports) {
  const list = Array.isArray(transports) ? transports.map((t) => String(t).toLowerCase()) : [];
  if (list.includes('sse')) return MAX_TIMEOUT_SSE_SECONDS;
  return list.some((t) => REALTIME_TRANSPORTS.has(t)) ? MAX_TIMEOUT_REALTIME_SECONDS : MAX_TIMEOUT_PLAIN_SECONDS;
}

/** Python `_safe_int_bound`: returns an error text or null. */
function intProblem(value, min, max, label) {
  if (value === undefined || value === null) return null;
  if (typeof value === 'boolean' || (typeof value === 'number' && !Number.isInteger(value))) return `${label} 값은 정수여야 합니다.`;
  let n = value;
  if (typeof value === 'string') {
    if (!/^\s*[+-]?\d+\s*$/.test(value)) return `${label} 값은 유효한 정수여야 합니다: '${value}'`;
    n = Number(value);
  } else if (typeof value !== 'number') {
    return `${label} 값은 유효한 정수여야 합니다: '${String(value)}'`;
  }
  if (n < min) return `${label} 값(${n})은 최소 ${min} 이상이어야 합니다.`;
  if (n > max) return `${label} 값(${n})은 최대 ${max}을 초과할 수 없습니다.`;
  return null;
}

function memoryProblem(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (!text) return null;
  const m = /^([1-9][0-9]*)(Mi|Gi|M|G)$/.exec(text);
  if (!m) return `유효하지 않은 메모리 형식입니다: '${text}' (예: 512Mi, 1Gi)`;
  const mib = Number(m[1]) * (m[2] === 'Gi' || m[2] === 'G' ? 1024 : 1);
  if (mib < 512) return `메모리 한도(${text})는 최소 512Mi 이상이어야 합니다.`;
  if (mib > 1024) return `메모리 한도(${text})는 최대 1Gi(1024Mi)를 초과할 수 없습니다.`;
  return null;
}

function cpuProblem(value) {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  if (!text) return null;
  const n = text.endsWith('m') ? Number(text.slice(0, -1)) / 1000 : Number(text);
  if (!Number.isFinite(n)) return `유효하지 않은 CPU 형식입니다: '${text}'`;
  if (n !== 1) return '현재 격리 실행 프로필은 CPU 1.0(1000m)을 사용합니다.';
  return null;
}

/** The app's lockfile check: every `resolved` must be a plain https://registry.npmjs.org/ URL. */
export function lockfileProblems(lock, name) {
  const problems = [];
  if (!lock || typeof lock !== 'object' || Array.isArray(lock)) return [`${name}: Node 의존성 잠금 파일 구조가 올바르지 않습니다.`];
  const walk = (value) => {
    if (Array.isArray(value)) { value.forEach(walk); return; }
    if (!value || typeof value !== 'object') return;
    if ('resolved' in value) {
      const resolved = value.resolved;
      let ok = false;
      if (typeof resolved === 'string') {
        try {
          const u = new URL(resolved);
          ok = u.protocol === 'https:' && u.hostname === 'registry.npmjs.org' && !u.username && !u.password && !u.port && !u.search && !u.hash;
        } catch { ok = false; }
      }
      if (!ok) problems.push(`${name}: 잠금 파일은 https://registry.npmjs.org/ 주소만 쓸 수 있습니다: ${String(resolved).slice(0, 120)}`);
    }
    Object.values(value).forEach(walk);
  };
  walk(lock);
  return problems;
}

/**
 * Port of validate_server_manifest, plus the fields the app learns in V1/V3/V5.
 * @param {object} manifest
 * @param {Set<string>|null} archiveFiles  paths in the zip, or null to check the declared lockfile only
 * @returns {{reasons: string[], warnings: string[]}}
 */
export function validateServerManifest(manifest, archiveFiles = null) {
  const reasons = [];
  const warnings = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    return { reasons: ['manifest.json은 JSON 객체여야 합니다.'], warnings };
  }
  const str = (v) => (v === undefined || v === null ? '' : String(v)).trim();

  const schemaVersion = str(manifest.schema_version || manifest.manifest_version);
  if (schemaVersion && schemaVersion !== '1.0') reasons.push(`지원하지 않는 schema_version입니다: ${schemaVersion} (지원 버전: 1.0)`);

  const id = str(manifest.id);
  if (!id || !MODULE_ID_REGEX.test(id)) reasons.push(`모듈 ID 형식이 올바르지 않습니다: '${id}'. (영문 소문자/숫자로 시작, 2~32자 영문소문자·숫자·하이픈·밑줄)`);
  if (RESERVED_MODULE_IDS.has(id)) reasons.push(`'${id}'는 시스템 예약어이므로 모듈 ID로 사용할 수 없습니다.`);

  const name = str(manifest.name);
  if (!name || name.length > 100) reasons.push("모듈 이름('name')은 1~100자의 문자열이어야 합니다.");
  const version = str(manifest.version);
  if (!version || !SEMVER_REGEX.test(version)) reasons.push(`모듈 버전('version')이 유효한 SemVer 형식이 아닙니다: '${version}'`);
  if (str(manifest.author).length > 100) reasons.push("제작자('author')는 100자 이하의 문자열이어야 합니다.");
  if (str(manifest.description).length > 1000) reasons.push("설명('description')은 최대 1000자까지 허용됩니다.");

  const runtime = manifest.runtime;
  let engine = '';
  if (!runtime || typeof runtime !== 'object' || Array.isArray(runtime)) {
    reasons.push("'runtime' 필드는 JSON 객체여야 합니다.");
  } else {
    const type = str(runtime.type);
    if (!SUPPORTED_RUNTIMES.has(type)) reasons.push(`지원하지 않는 서버 런타임 유형입니다: '${type}' (지원 유형: ${[...SUPPORTED_RUNTIMES].join(', ')})`);
    engine = str(runtime.engine);
    if (!engine) reasons.push("서버 런타임 엔진('runtime.engine')이 필요합니다.");
    else if (!ALLOWED_ENGINES.has(engine)) reasons.push(`지원되지 않는 런타임 엔진입니다: '${engine}' (지원 엔진: ${[...ALLOWED_ENGINES].sort().join(', ')})`);

    const entrypoint = str(runtime.entrypoint);
    if (!entrypoint) {
      reasons.push("서버 진입 명령('runtime.entrypoint')이 필요합니다.");
    } else {
      if ([...entrypoint].some((c) => SHELL_METACHARACTERS.has(c))) reasons.push(`실행 명령에 위험한 셸 메타문자(&, |, ;, >, <, $, \`, 개행 등)를 포함할 수 없습니다: '${entrypoint}'`);
      if (entrypoint.split(/\s+/).length > MAX_ENTRYPOINT_TOKENS) reasons.push(`진입점 명령어가 너무 깁니다 (최대 ${MAX_ENTRYPOINT_TOKENS}개 토큰 허용).`);
      if (engine.startsWith('node:') && !NODE_ENTRY_PATTERNS.some((re) => re.test(entrypoint))) {
        reasons.push(`Node 엔진 실행 명령은 'node <파일.js>' 또는 'npm start' 형식이어야 합니다: '${entrypoint}'`);
      } else if (engine.startsWith('python:')) {
        reasons.push('이 저장소의 도구는 Node 서버형 게임만 만듭니다(Python 엔진 거부).');
      }
      const file = /^node\s+([a-zA-Z0-9_./-]+\.js)$/.exec(entrypoint);
      if (file && archiveFiles && !archiveFiles.has(file[1].replace(/^\.\//, ''))) reasons.push(`진입 파일이 패키지에 없습니다: ${file[1]}`);
    }

    const lockDecl = str(manifest.lockfile);
    if (archiveFiles) {
      if (engine.startsWith('node:') && !NODE_LOCKFILES.some((f) => archiveFiles.has(f))) {
        reasons.push("의존성 버전 고정을 위한 'package-lock.json' 또는 'npm-shrinkwrap.json'이 패키지 루트에 있어야 합니다.");
      }
    } else if (!lockDecl) {
      reasons.push("manifest.json에 의존성 락파일('lockfile') 정의가 필요합니다.");
    } else if (!NODE_LOCKFILES.includes(lockDecl)) {
      reasons.push(`Node 엔진에는 ${NODE_LOCKFILES.join(', ')} 중 하나의 lockfile이 지정되어야 합니다.`);
    }

    const portProblem = intProblem(runtime.port === undefined ? 8080 : runtime.port, 1024, 65535, "포트('runtime.port')");
    if (portProblem) reasons.push(portProblem);
    const health = str(runtime.health_path) || '/api/health';
    if (!health.startsWith('/') || health.includes('..') || health.includes(':')) reasons.push("상태 확인 경로('runtime.health_path')는 '/'로 시작하는 안전한 내부 URL이어야 합니다.");
  }

  const endpoints = manifest.endpoints;
  if (endpoints !== undefined && endpoints !== null) {
    if (typeof endpoints !== 'object' || Array.isArray(endpoints)) reasons.push("'endpoints' 필드는 JSON 객체여야 합니다.");
    else {
      for (const [key, value] of Object.entries(endpoints)) {
        if (value === null || value === undefined) continue;
        const s = str(value);
        if (!s.startsWith('/') || s.includes('..') || s.includes(':')) reasons.push(`엔드포인트 '${key}'는 '/'로 시작하는 안전한 상대 URL이어야 합니다.`);
      }
    }
  }

  const transports = manifest.transports === undefined ? ['http'] : manifest.transports;
  if (!Array.isArray(transports) || !transports.length) reasons.push("'transports' 필드는 최소 1개 이상의 통신 방식을 포함해야 합니다.");
  else for (const t of transports) if (!ALLOWED_TRANSPORTS.has(String(t).toLowerCase())) reasons.push(`지원하지 않는 전송 방식입니다: '${t}' (허용: ${[...ALLOWED_TRANSPORTS].join(', ')})`);

  const permissions = manifest.permissions;
  if (permissions !== undefined && permissions !== null) {
    if (typeof permissions !== 'object' || Array.isArray(permissions)) reasons.push("'permissions' 필드는 JSON 객체여야 합니다.");
    else {
      const egress = str(permissions.network_egress || 'none').toLowerCase();
      if (!['none', 'restricted'].includes(egress)) reasons.push(`네트워크 외부 접근 권한('permissions.network_egress')은 'none' 또는 'restricted'만 허용됩니다: '${egress}'`);
      const roles = permissions.allowed_roles === undefined ? ['teacher', 'student'] : permissions.allowed_roles;
      if (!Array.isArray(roles) || !roles.length) reasons.push("'permissions.allowed_roles'는 최소 1개 이상의 역할을 포함해야 합니다.");
      else for (const r of roles) if (!ALLOWED_ROLES.has(String(r))) reasons.push(`지원하지 않는 역할입니다: '${r}' (허용: ${[...ALLOWED_ROLES].join(', ')})`);
      if (permissions.identity !== undefined && !IDENTITIES.has(permissions.identity)) reasons.push(`'permissions.identity'는 alias 또는 display_name이어야 합니다: '${String(permissions.identity)}'`);
      if ('content_sharing' in permissions) reasons.push(...contentSharingReasons(permissions.content_sharing));
    }
  }

  const resources = manifest.resources;
  if (resources !== undefined && resources !== null) {
    if (typeof resources !== 'object' || Array.isArray(resources)) reasons.push("'resources' 필드는 JSON 객체여야 합니다.");
    else {
      const cpu = cpuProblem(resources.cpu);
      if (cpu) reasons.push(cpu);
      const mem = memoryProblem(resources.memory);
      if (mem) reasons.push(mem);
      const cap = timeoutCap(Array.isArray(transports) ? transports : []);
      const timeout = intProblem(resources.timeout_seconds, 1, cap, "타임아웃('resources.timeout_seconds')");
      if (timeout) reasons.push(timeout);
      const conc = intProblem(resources.max_concurrency, 1, MAX_CONCURRENCY, "동시성('resources.max_concurrency')");
      if (conc) reasons.push(conc);
      const inst = intProblem(resources.max_instances, 1, 2, "인스턴스 수('resources.max_instances')");
      if (inst) reasons.push(inst);
      if (resources.max_instances !== undefined && Number(resources.max_instances) !== 1) reasons.push('이 저장소의 게임은 방 상태가 메모리에 있어서 max_instances는 1이어야 합니다.');
    }
  }

  // Fields the app learns in GAME-V1 (ui, identity) / V3 (storage) / V5 (asset_packs).
  if (manifest.ui !== undefined) {
    if (!manifest.ui || typeof manifest.ui !== 'object' || Array.isArray(manifest.ui)) reasons.push("'ui' 필드는 JSON 객체여야 합니다.");
    else {
      for (const [key, value] of Object.entries(manifest.ui)) {
        if (!UI_KEYS.includes(key)) reasons.push(`알 수 없는 ui 항목입니다: '${key}' (허용: ${UI_KEYS.join(', ')})`);
        else if (typeof value !== 'boolean') reasons.push(`ui.${key}는 true 또는 false여야 합니다.`);
      }
    }
  }
  if (manifest.storage !== undefined) {
    const s = manifest.storage;
    if (!s || typeof s !== 'object' || Array.isArray(s)) reasons.push("'storage' 필드는 JSON 객체여야 합니다.");
    else if (s.persists_data !== undefined && typeof s.persists_data !== 'boolean') reasons.push('storage.persists_data는 true 또는 false여야 합니다.');
  }
  if (manifest.asset_packs !== undefined) {
    const packs = manifest.asset_packs;
    if (!Array.isArray(packs)) reasons.push("'asset_packs'는 배열이어야 합니다.");
    else {
      const seen = new Set();
      for (const pack of packs) {
        if (!pack || typeof pack !== 'object' || Array.isArray(pack)
          || !ASSET_PACK_ID_REGEX.test(String(pack.id)) || typeof pack.version !== 'string' || !pack.version
          || Object.keys(pack).some((k) => k !== 'id' && k !== 'version')) {
          reasons.push('asset_packs 항목은 {"id": "...", "version": "..."} 모양이어야 합니다.');
        } else if (seen.has(pack.id)) reasons.push(`asset_packs에 같은 id가 두 번 있습니다: ${pack.id}`);
        else seen.add(pack.id);
      }
    }
  }
  return { reasons: [...new Set(reasons)], warnings };
}

/** The package-form manifest the packager writes must match tools/server-manifest.schema.json. */
export function checkManifestSchema(manifest) {
  return validate(SERVER_MANIFEST_SCHEMA, manifest, 'manifest').map((e) => `manifest.json 규격 위반: ${e}`);
}

/**
 * Inspect a server-game zip the way the app does (inspect_server_package + the
 * build step's lockfile check). Never throws for a bad zip; returns reasons.
 * @returns {{valid: boolean, reasons: string[], warnings: string[], file_count: number,
 *            package_bytes: number, unpacked_bytes: number, package_hash: string,
 *            manifest: object|null, files: string[], contents: Map<string, Buffer>}}
 */
export function inspectServerZip(buffer) {
  const reasons = [];
  const warnings = [];
  const result = (extra = {}) => ({
    valid: reasons.length === 0, reasons, warnings, file_count: 0, package_bytes: buffer.length,
    unpacked_bytes: 0, package_hash: createHash('sha256').update(buffer).digest('hex'), manifest: null, files: [], contents: new Map(), ...extra,
  });
  if (buffer.length > MAX_ZIP_BYTES) {
    reasons.push(`서버형 패키지 용량(${buffer.length} bytes)이 최대 허용치(16MiB)를 초과했습니다.`);
    return result();
  }
  let entries;
  try {
    entries = readZip(buffer, { readData: false });
  } catch (err) {
    reasons.push(`손상되었거나 유효하지 않은 ZIP 아카이브입니다: ${err.message}`);
    return result();
  }
  if (entries.length > MAX_FILE_COUNT) {
    reasons.push(`파일 개수(${entries.length}개)가 서버형 패키지 최대 허용치(${MAX_FILE_COUNT}개)를 초과했습니다.`);
    return result();
  }

  // Pass 1: paths and declared sizes, before anything is inflated.
  const seen = new Set();
  const files = [];
  let unpacked = 0;
  for (const entry of entries) {
    const norm = entry.path.replace(/\\/g, '/').replace(/\/+$/, '');
    if (!norm) continue;
    if ((!entry.isDir && seen.has(norm.toLowerCase())) || norm.includes('\0')) {
      reasons.push('중복되거나 모호한 패키지 파일 경로입니다.');
      return result();
    }
    const parts = norm.split('/');
    if (norm.startsWith('/') || parts.some((p) => p === '' || p === '.' || p === '..' || p.includes(':'))) {
      reasons.push(`경로 순회(Zip-Slip) 문자가 감지되었습니다: ${norm}`);
      return result();
    }
    for (const part of parts) {
      if (WINDOWS_DEVICE_NAMES.has(part.split('.')[0].toLowerCase())) {
        reasons.push(`예약된 장치 파일명입니다: ${part}`);
        return result();
      }
    }
    if (((entry.externalAttr >>> 16) & 0o170000) === 0o120000 || (entry.flags & 1)) {
      reasons.push(`심볼릭 링크 또는 암호화된 파일은 허용되지 않습니다: ${norm}`);
      return result();
    }
    if (entry.isDir) continue;
    seen.add(norm.toLowerCase());
    unpacked += entry.size;
    files.push(norm);
    if (unpacked > MAX_UNPACKED_BYTES) {
      reasons.push(`압축 해제 총 용량이 허용치(${MAX_UNPACKED_BYTES / (1024 * 1024)}MB)를 초과했습니다.`);
      return result();
    }
    const base = parts[parts.length - 1];
    const lower = base.toLowerCase();
    if (SENSITIVE_FILENAMES.has(lower) || lower.startsWith('.env.') || lower.endsWith('.pem') || lower.endsWith('.key')) {
      reasons.push(`민감 파일 또는 비밀 정보 자격 증명 파일이 포함되어 있습니다: ${norm}`);
    }
    const suffix = base.includes('.') ? `.${base.split('.').pop().toLowerCase()}` : '';
    if (PROHIBITED_EXTENSIONS.has(suffix)) reasons.push(`금지된 바이너리/실행 파일 확장자입니다: ${norm}`);
  }
  if (buffer.length > 0 && unpacked / buffer.length > MAX_ZIP_BOMB_RATIO && unpacked > ZIP_BOMB_MIN_UNPACKED) {
    reasons.push(`비정상적인 압축률(압축 해제 비율 ${(unpacked / buffer.length).toFixed(1)}배)이 감지되었습니다 (ZIP 폭탄 방어).`);
    return result({ file_count: files.length, unpacked_bytes: unpacked, files: files.sort() });
  }

  // Pass 2: contents (sizes are enforced while inflating).
  let full;
  try {
    full = readZip(buffer);
  } catch (err) {
    reasons.push(`손상되었거나 유효하지 않은 ZIP 아카이브입니다: ${err.message}`);
    return result({ file_count: files.length, unpacked_bytes: unpacked });
  }
  const contents = new Map();
  for (const entry of full) {
    if (entry.isDir) continue;
    const norm = entry.path.replace(/\\/g, '/').replace(/\/+$/, '');
    contents.set(norm, entry.data);
    const text = entry.data.toString('utf8');
    for (const [label, re] of SECRET_SCAN_PATTERNS) {
      if (re.test(text)) { reasons.push(`잠재적 비밀키/자격증명이 감지되었습니다 (${label}): ${norm}`); break; }
    }
  }

  let manifest = null;
  if (!contents.has('manifest.json')) {
    reasons.push('manifest.json 파일이 누락되었습니다.');
  } else {
    try {
      manifest = JSON.parse(contents.get('manifest.json').toString('utf8'));
    } catch {
      reasons.push('manifest.json 파일이 올바른 JSON 형식이 아닙니다.');
    }
    if (manifest !== null) {
      const checked = validateServerManifest(manifest, new Set(files));
      reasons.push(...checked.reasons);
      warnings.push(...checked.warnings);
    }
  }
  for (const lockName of NODE_LOCKFILES) {
    if (!contents.has(lockName)) continue;
    let lock;
    try {
      lock = JSON.parse(contents.get(lockName).toString('utf8'));
    } catch {
      reasons.push(`${lockName}: Node 의존성 잠금 파일을 읽을 수 없습니다.`);
      continue;
    }
    reasons.push(...lockfileProblems(lock, lockName));
  }
  return result({ file_count: files.length, unpacked_bytes: unpacked, manifest, files: files.sort(), contents });
}
