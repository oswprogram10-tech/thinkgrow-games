// Build a game package (zip) from games/<id>/ and check it against the app's rules.
import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { basename, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ALLOWED_EXTENSIONS, MAX_ENTRY_COUNT, MAX_MANIFEST_BYTES, MAX_UNPACKED_BYTES, MAX_ZIP_BYTES,
  PROHIBITED_EXTENSIONS, SDK_FILE_NAME, extensionOf, pathProblem,
} from './rules.js';
import { checkManifest, checkPackageManifest, packageManifest } from './manifest.js';
import { checkCss, checkHtml, checkJs } from './content-rules.js';
import { readZip, writeZip } from './zip.js';
import { SDK_MAJOR } from '../../sdk/thinkgrow-game-sdk.js';

export const SDK_SOURCE = fileURLToPath(new URL('../../sdk/thinkgrow-game-sdk.js', import.meta.url));

/** games/<name>/ may hold id <name>, or tg-<name> (underscores as dashes) for games moved over from the app. */
export function folderMatchesId(folder, id) {
  return folder === id || `tg-${folder.replace(/_/g, '-')}` === id;
}

/** Files and folders never packaged: dotfiles, node_modules, and notes for developers. */
function skipped(name) {
  return name.startsWith('.') || name === 'node_modules';
}

/** Walk a game folder. Returns package paths -> absolute file paths, plus problems found on the way. */
export function collectFiles(gameDir) {
  const files = new Map();
  const errors = [];
  function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (skipped(entry.name)) continue;
      const full = join(dir, entry.name);
      const rel = relative(gameDir, full).split(sep).join('/');
      const st = lstatSync(full);
      if (st.isSymbolicLink()) { errors.push(`심볼릭 링크는 넣을 수 없습니다: ${rel}`); continue; }
      if (st.isDirectory()) walk(full);
      else if (st.isFile()) files.set(rel, full);
      else errors.push(`일반 파일이 아닙니다: ${rel}`);
    }
  }
  walk(gameDir);
  return { files, errors };
}

/**
 * Check a set of package files (path -> Buffer). Used for a folder before
 * zipping and for a zip read back. `manifestChecker` differs for the two.
 */
export function checkPackageFiles(contents, { manifest, manifestErrors = [], manifestWarnings = [] }) {
  const errors = [...manifestErrors];
  const warnings = [...manifestWarnings];
  const paths = new Set(contents.keys());

  if (contents.size > MAX_ENTRY_COUNT) errors.push(`파일 개수(${contents.size})가 상한 ${MAX_ENTRY_COUNT}개를 넘습니다.`);
  let unpacked = 0;
  const used = new Set();
  for (const [path, data] of contents) {
    unpacked += data.length;
    const problem = pathProblem(path);
    if (problem) { errors.push(problem); continue; }
    const ext = extensionOf(path);
    if (PROHIBITED_EXTENSIONS.has(ext)) errors.push(`금지된 실행 파일 확장자입니다: ${path}`);
    else if (!ALLOWED_EXTENSIONS.has(ext)) errors.push(`허용되지 않은 파일 형식입니다(${ext || '확장자 없음'}): ${path}`);
    if (path === SDK_FILE_NAME) continue; // the bundled SDK itself is checked by hash, not by content rules
    const text = ['.html', '.js', '.mjs', '.css'].includes(ext) ? data.toString('utf8') : null;
    let r = null;
    if (ext === '.html') r = checkHtml(path, text, paths);
    else if (ext === '.js' || ext === '.mjs') { r = checkJs(path, text, paths); r.used.forEach((p) => used.add(p)); }
    else if (ext === '.css') r = checkCss(path, text);
    if (r) { errors.push(...r.errors); warnings.push(...r.warnings); }
  }
  if (unpacked > MAX_UNPACKED_BYTES) errors.push(`풀었을 때 크기가 200MB를 넘습니다(${unpacked} bytes).`);

  if (manifest) {
    if (!paths.has(manifest.entry)) errors.push(`시작 파일(entry)이 패키지에 없습니다: ${manifest.entry}`);
    if (Array.isArray(manifest.permissions)) {
      for (const p of used) {
        if (!manifest.permissions.includes(p)) {
          errors.push(`선언하지 않은 권한을 씁니다: "${p}" — manifest.json permissions에 넣으세요.`);
        }
      }
      for (const p of manifest.permissions) {
        if (!used.has(p)) warnings.push(`선언했지만 코드에서 쓰지 않는 권한: "${p}"`);
      }
    }
  }
  return { errors, warnings, unpacked };
}

/**
 * Build the zip for one game folder.
 * @returns {{ok: boolean, errors: string[], warnings: string[], manifest?: object, zip?: Buffer, sha256?: string, fileName?: string, files?: string[]}}
 */
export function buildPackage(gameDir, { sdkSource = SDK_SOURCE } = {}) {
  const errors = [];
  const warnings = [];
  const { files, errors: walkErrors } = collectFiles(gameDir);
  errors.push(...walkErrors);

  if (!files.has('manifest.json')) {
    return { ok: false, errors: [...errors, 'manifest.json이 게임 폴더 맨 위에 없습니다.'], warnings };
  }
  let source;
  try {
    const raw = readFileSync(files.get('manifest.json'));
    if (raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf) throw new Error('UTF-8 BOM이 있습니다');
    source = JSON.parse(raw.toString('utf8'));
  } catch (err) {
    return { ok: false, errors: [...errors, `manifest.json 파싱 실패: ${err.message}`], warnings };
  }
  const m = checkManifest(source);
  errors.push(...m.errors);
  warnings.push(...m.warnings);
  if (m.errors.length) return { ok: false, errors, warnings };

  const folder = basename(gameDir);
  if (!folder.startsWith('_') && !folderMatchesId(folder, source.id)) {
    errors.push(`폴더 이름(${folder})과 manifest id(${source.id})가 다릅니다.`);
  }
  if (Number(source.sdk) !== SDK_MAJOR) {
    errors.push(`이 저장소의 SDK는 주 버전 ${SDK_MAJOR}입니다. manifest의 sdk를 "${SDK_MAJOR}"로 맞춘 뒤 패키징하세요.`);
  }
  if (files.has(SDK_FILE_NAME)) {
    errors.push(`${SDK_FILE_NAME}은 패키저가 sdk/에서 넣습니다. 게임 폴더에서 지우세요.`);
  }

  const contents = new Map();
  for (const [rel, full] of files) {
    if (rel === 'manifest.json' || rel === SDK_FILE_NAME) continue;
    contents.set(rel, readFileSync(full));
  }
  const manifest = packageManifest(source);
  const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  if (manifestBytes.length > MAX_MANIFEST_BYTES) errors.push('manifest.json이 256KB를 넘습니다.');
  contents.set('manifest.json', manifestBytes);
  contents.set(SDK_FILE_NAME, readFileSync(sdkSource));

  const checked = checkPackageFiles(contents, { manifest });
  errors.push(...checked.errors);
  warnings.push(...checked.warnings);
  if (errors.length) return { ok: false, errors, warnings, manifest };

  const zip = writeZip([...contents].map(([path, data]) => ({ path, data })));
  if (zip.length > MAX_ZIP_BYTES) errors.push(`zip이 50MB를 넘습니다(${zip.length} bytes).`);
  if (errors.length) return { ok: false, errors, warnings, manifest };
  return {
    ok: true, errors, warnings, manifest, zip,
    sha256: createHash('sha256').update(zip).digest('hex'),
    fileName: `${manifest.id}-${manifest.version}.zip`,
    files: [...contents.keys()].sort(),
  };
}

/**
 * Inspect a built zip the way the app does (plus this repo's content rules).
 * A zip that passes here passes the app's inspect_package and upload checks.
 */
export function inspectZip(buffer, { sdkSource = SDK_SOURCE } = {}) {
  const errors = [];
  if (buffer.length > MAX_ZIP_BYTES) return { ok: false, errors: ['zip이 50MB를 넘습니다.'], warnings: [] };
  let entries;
  try {
    entries = readZip(buffer);
  } catch (err) {
    return { ok: false, errors: [`zip을 읽을 수 없습니다: ${err.message}`], warnings: [] };
  }
  if (entries.length > MAX_ENTRY_COUNT) errors.push(`zip 항목 개수(${entries.length})가 상한 ${MAX_ENTRY_COUNT}개를 넘습니다.`);
  const contents = new Map();
  for (const entry of entries) {
    const path = entry.path.replace(/\/+$/, '');
    if (entry.isDir) { const p = pathProblem(path); if (p) errors.push(p); continue; }
    if (((entry.externalAttr >>> 16) & 0o170000) === 0o120000) errors.push(`심볼릭 링크는 넣을 수 없습니다: ${path}`);
    if (contents.has(path)) errors.push(`중복된 경로: ${path}`);
    contents.set(path, entry.data);
  }
  let manifest = null;
  const manifestErrors = [];
  let manifestWarnings = [];
  if (!contents.has('manifest.json')) manifestErrors.push('패키지 루트에 manifest.json이 없습니다.');
  else if (contents.get('manifest.json').length > MAX_MANIFEST_BYTES) manifestErrors.push('manifest.json이 256KB를 넘습니다.');
  else {
    try {
      manifest = JSON.parse(contents.get('manifest.json').toString('utf8'));
      const r = checkPackageManifest(manifest);
      manifestErrors.push(...r.errors);
      manifestWarnings = r.warnings;
    } catch (err) {
      manifestErrors.push('manifest.json 파일 형식이 올바르지 않습니다.');
    }
  }
  if (!contents.has(SDK_FILE_NAME)) errors.push(`${SDK_FILE_NAME}이 패키지에 없습니다.`);
  else if (!contents.get(SDK_FILE_NAME).equals(readFileSync(sdkSource))) {
    errors.push(`${SDK_FILE_NAME}이 이 저장소의 sdk/와 다릅니다.`);
  }
  const checked = checkPackageFiles(contents, { manifest: manifestErrors.length ? null : manifest, manifestErrors, manifestWarnings });
  errors.push(...checked.errors);
  return { ok: errors.length === 0, errors, warnings: checked.warnings, manifest, files: [...contents.keys()].sort(), contents };
}
