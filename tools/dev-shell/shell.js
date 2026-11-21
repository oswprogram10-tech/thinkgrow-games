// Browser side of the dev shell: frames the game and runs shell-core on its messages.
import { createShellCore, loadSchemaSet } from './shell-core.js';
import { SDK_MAJOR, supportedMajors } from '../../sdk/thinkgrow-game-sdk.js';

const $ = (id) => document.getElementById(id);
const log = [];
let info = null;
let core = null;
let frame = null;
let schemas = {};

// Read by the browser test (tests/dev-shell.browser.test.js).
window.__devShell = { log, get state() { return core?.state; }, get startInfo() { return core?.startInfo; }, loaded: false };

async function readJson(path) {
  const res = await fetch(`/sdk/schema/${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  return res.json();
}

function addLog(entry) {
  log.push(entry);
  const li = document.createElement('li');
  li.className = entry.accepted ? 'ok' : 'bad';
  const arrow = entry.dir === 'out' ? '→ 게임' : '← 게임';
  li.textContent = `${arrow} ${entry.type ?? '?'} ${entry.accepted ? '✓' : `✗ ${entry.code}`}` +
    (entry.payload ? ` ${JSON.stringify(entry.payload).slice(0, 160)}` : '');
  $('log').prepend(li);
  renderSummary();
}

function renderSummary() {
  const s = core?.state;
  const rows = {
    '권한': info?.manifest?.permissions?.join(', ') || '(없음)',
    'SDK': `게임 ${info?.manifest?.sdk ?? '?'} · 셸 ${SDK_MAJOR} (받는 주 버전 ${supportedMajors().join(', ')})`,
    '진행도': s?.progress ? `${Math.round(s.progress.value * 100)}% ${s.progress.stage ?? ''}` : '-',
    '결과': s?.result ? JSON.stringify(s.result) : '-',
    '저장 상태': s?.hasSaved ? `${JSON.stringify(s.saved).length} bytes` : '-',
    '오류 보고': s ? String(s.errors.length) : '-',
  };
  $('summary').replaceChildren(...Object.entries(rows).flatMap(([k, v]) => {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    return [dt, dd];
  }));
  $('status').textContent = !s ? '대기' : s.exited ? `게임 종료(${s.exitReason})` : s.ended ? '실행 끝' : s.paused ? '일시정지' : s.ready ? '실행 중' : '시작 대기';
}

function onMessage(event) {
  // Only the frame we created. Its origin is "null" (sandbox without allow-same-origin).
  if (!frame || event.source !== frame.contentWindow) return;
  const result = core.receive(event.data);
  if (result.ignored) return;
  addLog({ dir: 'in', type: result.type, id: event.data?.id, accepted: result.accepted, code: result.code,
    payload: event.data?.payload, origin: event.origin, detail: result.detail });
  if (result.reply) frame.contentWindow.postMessage(result.reply, '*');
}

function sendEvent(type, payload) {
  if (!core || !frame) return;
  const message = core.event(type, payload);
  frame.contentWindow.postMessage(message, '*');
  addLog({ dir: 'out', type, id: message.id, accepted: true, payload });
}

function start() {
  let startInfo;
  try {
    startInfo = JSON.parse($('start-info').value);
  } catch (err) {
    $('problems').hidden = false;
    $('problems').textContent = `시작 정보 JSON 오류: ${err.message}`;
    return;
  }
  log.length = 0;
  $('log').replaceChildren();
  core = createShellCore({ manifest: info.manifest, startInfo, schemas, content: info.content });
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', info.sandbox);
  frame.setAttribute('title', info.manifest.name || info.manifest.id);
  frame.src = info.gameUrl;
  $('frame-holder').replaceChildren(frame);
  renderSummary();
}

async function main() {
  const res = await fetch('/api/info', { cache: 'no-store' });
  info = await res.json();
  for (const major of supportedMajors()) {
    try { schemas[major] = await loadSchemaSet(readJson, major); } catch { /* only majors that have schema files */ }
  }
  $('game-name').textContent = info.manifest ? `${info.manifest.name} (${info.manifest.id}@${info.manifest.version}, ${info.source})` : '(manifest 없음)';
  const problems = [...info.errors.map((e) => `오류: ${e}`), ...info.warnings.map((w) => `주의: ${w}`)];
  if (problems.length) {
    $('problems').hidden = false;
    $('problems').textContent = problems.join('\n');
  }
  $('start-info').value = JSON.stringify(info.startInfo, null, 2);
  window.addEventListener('message', onMessage);
  $('restart').addEventListener('click', start);
  $('pause').addEventListener('click', () => sendEvent('pause', {}));
  $('resume').addEventListener('click', () => sendEvent('resume', {}));
  $('end').addEventListener('click', () => sendEvent('end', { reason: 'teacher' }));
  window.__devShell.info = info;
  window.__devShell.sendEvent = sendEvent;
  if (info.manifest) start();
  window.__devShell.loaded = true;
}

main().catch((err) => {
  $('problems').hidden = false;
  $('problems').textContent = `가짜 실행 화면 오류: ${err.message}`;
});
