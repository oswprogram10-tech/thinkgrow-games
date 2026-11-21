// Content checks that keep a game working under the game-origin CSP:
//   default-src 'self' data: blob:; script-src 'self'; style-src 'self' 'unsafe-inline';
//   connect-src 'none'; object-src 'none'; base-uri 'none'
// Errors stop packaging. Warnings point at code that will fail at run time.
import { posix } from 'node:path';
import { SDK_FILE_NAME } from './rules.js';

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const isExternal = (url) => SCHEME.test(url) || url.startsWith('//');

/** SDK functions that need a permission in manifest.json. */
export const PERMISSION_CALLS = {
  reportProgress: 'progress',
  submitResult: 'result',
  saveState: 'save',
  loadState: 'save',
  loadContent: 'content',
  checkAnswer: 'content',
};

function attrs(source) {
  const out = {};
  const re = /([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(source))) out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  return out;
}

function stripHtmlComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, '');
}

function localTarget(fromFile, url) {
  const clean = url.split(/[?#]/)[0];
  if (!clean) return null;
  if (clean.startsWith('/')) return clean.slice(1);
  return posix.normalize(posix.join(posix.dirname(fromFile), clean));
}

/**
 * @param {string} file package path of the HTML file
 * @param {string} text
 * @param {Set<string>} packagePaths every path that will be in the package
 */
export function checkHtml(file, text, packagePaths) {
  const errors = [];
  const warnings = [];
  const html = stripHtmlComments(text);

  const scriptOpen = (html.match(/<script\b/gi) || []).length;
  const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
  let matched = 0;
  let m;
  while ((m = scriptRe.exec(html))) {
    matched += 1;
    const a = attrs(m[1]);
    if (!('src' in a)) {
      errors.push(`${file}: 인라인 <script> 블록은 쓸 수 없습니다(CSP script-src 'self'). 코드를 .js 파일로 빼세요.`);
      continue;
    }
    if (m[2].trim()) errors.push(`${file}: src가 있는 <script> 안에 코드가 있습니다.`);
    if (isExternal(a.src)) {
      errors.push(`${file}: 외부 스크립트 주소는 쓸 수 없습니다: ${a.src}`);
      continue;
    }
    const target = localTarget(file, a.src);
    if (target && !packagePaths.has(target)) errors.push(`${file}: 스크립트 파일이 패키지에 없습니다: ${a.src}`);
  }
  if (matched !== scriptOpen) errors.push(`${file}: 닫히지 않은 <script> 태그가 있습니다.`);

  const linkRe = /<link\b([^>]*)>/gi;
  while ((m = linkRe.exec(html))) {
    const a = attrs(m[1]);
    if (!a.href) continue;
    const rel = (a.rel || '').toLowerCase();
    if (isExternal(a.href)) {
      if (rel.includes('icon') && a.href.startsWith('data:')) continue;
      errors.push(`${file}: 외부 주소를 가리키는 <link>는 쓸 수 없습니다: ${a.href}`);
      continue;
    }
    if (/(^|\s)(stylesheet|modulepreload|preload|icon)(\s|$)/.test(rel)) {
      const target = localTarget(file, a.href);
      if (target && !packagePaths.has(target)) errors.push(`${file}: <link> 대상 파일이 패키지에 없습니다: ${a.href}`);
    }
  }

  const mediaRe = /<(img|audio|video|source|track|iframe|embed|input)\b([^>]*)>/gi;
  while ((m = mediaRe.exec(html))) {
    const a = attrs(m[2]);
    for (const key of ['src', 'poster']) {
      const url = a[key];
      if (url && isExternal(url) && !url.startsWith('data:') && !url.startsWith('blob:')) {
        errors.push(`${file}: 외부 주소(<${m[1].toLowerCase()} ${key}>)는 CSP가 막습니다: ${url}`);
      }
    }
  }

  if (/<base\b/i.test(html)) errors.push(`${file}: <base> 태그는 쓸 수 없습니다(CSP base-uri 'none').`);
  if (/<(object|embed)\b/i.test(html)) errors.push(`${file}: <object>/<embed>는 쓸 수 없습니다(CSP object-src 'none').`);
  if (/<[a-z][^>]*?\son[a-z]+\s*=/i.test(html)) {
    errors.push(`${file}: onclick= 같은 인라인 이벤트 속성은 CSP가 막습니다. addEventListener를 쓰세요.`);
  }
  if (/\b(?:href|src|action|formaction)\s*=\s*["']?\s*javascript:/i.test(html)) {
    errors.push(`${file}: javascript: 주소는 쓸 수 없습니다.`);
  }
  if (/<meta\b[^>]*http-equiv\s*=\s*["']?refresh/i.test(html)) {
    errors.push(`${file}: meta refresh는 쓸 수 없습니다.`);
  }
  return { errors, warnings };
}

function stripJsComments(text) {
  // Good enough for scanning: drop block comments and line comments that start a line or follow whitespace.
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[\s;{}])\/\/.*$/gm, '$1');
}

/**
 * @returns {{errors: string[], warnings: string[], used: Set<string>}} used = permissions the code calls
 */
export function checkJs(file, text, packagePaths) {
  const errors = [];
  const warnings = [];
  const used = new Set();
  const code = stripJsComments(text);

  const specifiers = [];
  const staticRe = /\b(?:import|export)\s*(?:[\w$*{}\s,]+?\s*from\s*)?['"]([^'"\n]+)['"]/g;
  const dynamicRe = /\bimport\s*\(\s*['"`]([^'"`\n]+)['"`]\s*\)/g;
  let m;
  while ((m = staticRe.exec(code))) specifiers.push(m[1]);
  while ((m = dynamicRe.exec(code))) specifiers.push(m[1]);
  for (const spec of specifiers) {
    if (isExternal(spec)) {
      errors.push(`${file}: 외부 주소 import는 쓸 수 없습니다: ${spec}`);
    } else if (!spec.startsWith('./') && !spec.startsWith('../') && !spec.startsWith('/')) {
      errors.push(`${file}: 번들되지 않은 패키지 import입니다(브라우저가 찾을 수 없음): ${spec}`);
    } else {
      const target = localTarget(file, spec);
      if (target && !packagePaths.has(target)) errors.push(`${file}: import 대상 파일이 패키지에 없습니다: ${spec}`);
      if (/\.json$/i.test(spec)) errors.push(`${file}: JSON 모듈 import는 CSP connect-src 'none'에 막힙니다. 데이터를 .js 모듈로 두세요: ${spec}`);
    }
  }

  for (const [fn, permission] of Object.entries(PERMISSION_CALLS)) {
    if (new RegExp(`\\b${fn}\\s*\\(`).test(code)) used.add(permission);
  }

  const runtimeWarnings = [
    [/\b(fetch|XMLHttpRequest|WebSocket|EventSource)\b|\bsendBeacon\s*\(/, '네트워크 호출은 CSP connect-src \'none\'에 막힙니다'],
    [/\b(localStorage|sessionStorage|indexedDB)\b|document\.cookie/, '샌드박스 안에서는 저장소·쿠키가 오류를 냅니다. saveState/loadState를 쓰세요'],
    [/\beval\s*\(|\bnew\s+Function\s*\(/, 'eval/new Function은 CSP가 막습니다'],
    [/\b(alert|confirm|prompt)\s*\(|window\.open\s*\(/, '대화상자·새 창은 샌드박스에서 동작하지 않습니다'],
  ];
  for (const [re, message] of runtimeWarnings) if (re.test(code)) warnings.push(`${file}: ${message}.`);
  return { errors, warnings, used };
}

export function checkCss(file, text) {
  const errors = [];
  const css = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /url\(\s*['"]?\s*([^'")\s]+)|@import\s+['"]([^'"]+)['"]/gi;
  let m;
  while ((m = re.exec(css))) {
    const url = m[1] ?? m[2];
    if (isExternal(url) && !url.startsWith('data:')) errors.push(`${file}: CSS의 외부 주소는 CSP가 막습니다: ${url}`);
  }
  return { errors, warnings: [] };
}

export { SDK_FILE_NAME };
