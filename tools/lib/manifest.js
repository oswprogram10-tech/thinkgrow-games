// Manifest checks: the source form in games/<id>/manifest.json and the package
// form that tools/package.js writes into the zip.
import { readFileSync } from 'node:fs';
import { validate } from '../../sdk/schema/validate.js';
import { SDK_MAJOR, SDK_VERSION, supportedMajors } from '../../sdk/thinkgrow-game-sdk.js';
import { RESERVED_IDS, APP_BUILTIN_IDS, pathProblem } from './rules.js';

export const MANIFEST_SCHEMA = JSON.parse(readFileSync(new URL('../manifest.schema.json', import.meta.url), 'utf8'));

/**
 * Check a source manifest object.
 * @returns {{errors: string[], warnings: string[]}}
 */
export function checkManifest(manifest) {
  const errors = validate(MANIFEST_SCHEMA, manifest, 'manifest').map((e) => `manifest.json 규격 위반: ${e}`);
  const warnings = [];
  if (errors.length) return { errors, warnings };
  if (RESERVED_IDS.has(manifest.id)) errors.push(`manifest.json: id "${manifest.id}"는 앱 예약어입니다.`);
  if (APP_BUILTIN_IDS.has(manifest.id)) {
    warnings.push(`manifest.json: id "${manifest.id}"는 지금 앱의 내장 게임 id라서 앱이 업로드를 막습니다(단계 T에서 앱 쪽 정리 필요).`);
  }
  const entryProblem = pathProblem(manifest.entry);
  if (entryProblem) errors.push(`manifest.json: entry ${entryProblem}`);
  if (manifest.contentScoring && !manifest.permissions.includes('content')) {
    errors.push('manifest.json: contentScoring은 permissions에 "content"가 있을 때만 쓸 수 있습니다.');
  }
  const major = Number(manifest.sdk);
  if (!supportedMajors().includes(major)) {
    errors.push(`manifest.json: sdk "${manifest.sdk}"는 지원하지 않는 주 버전입니다(지원: ${supportedMajors().join(', ')}).`);
  }
  return { errors, warnings };
}

/**
 * The manifest.json that goes into the zip: the source fields plus what the
 * app's upload path reads (schema_version, runtime, endpoints, transports, storage).
 * `permissions` stays the SDK permission list from plan §5-3; the app's
 * local-install compatibility check (local_compat, informational only) expects an
 * object there and will mark these packages "설치판 비호환", which is correct:
 * SDK games need the online shell.
 */
export function packageManifest(manifest) {
  const out = {
    schema_version: '1.0',
    id: manifest.id,
    name: manifest.name,
    version: manifest.version,
    author: manifest.author,
    description: manifest.description ?? '',
    category: manifest.category ?? '학습 게임',
    entry: manifest.entry,
    sdk: String(SDK_MAJOR),
    sdkVersion: SDK_VERSION,
    permissions: [...manifest.permissions],
    ...(manifest.contentScoring ? { contentScoring: { ...manifest.contentScoring } } : {}),
    runtime: { type: 'static', entry_file: manifest.entry, bundled_dependencies: true },
    endpoints: { student: `/${manifest.entry}`, teacher: null, studio: null, health: null },
    transports: ['http'],
    storage: { persists_data: false, data_dir: 'data/', backup_supported: false },
  };
  return out;
}

/** Check a manifest read back from a built zip (what the dev shell and tests load). */
export function checkPackageManifest(raw) {
  const errors = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { errors: ['manifest.json이 객체가 아닙니다.'], warnings: [] };
  const source = {};
  for (const key of Object.keys(MANIFEST_SCHEMA.properties)) if (key in raw) source[key] = raw[key];
  const result = checkManifest(source);
  errors.push(...result.errors);
  if (raw.schema_version !== '1.0') errors.push('manifest.json: schema_version은 "1.0"이어야 합니다.');
  if (!raw.runtime || raw.runtime.type !== 'static') errors.push('manifest.json: runtime.type은 "static"이어야 합니다.');
  if (!raw.runtime || raw.runtime.entry_file !== raw.entry) errors.push('manifest.json: runtime.entry_file이 entry와 다릅니다.');
  return { errors, warnings: result.warnings };
}
