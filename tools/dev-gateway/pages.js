// HTML for the two pages: the run page (the gateway's, a sandboxed iframe around the game) and the
// launcher (stands in for the app: entrances for one teacher and N students per class, and controls).
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Same markup as the app's run page (back link + iframe); `who` is a dev-only label. `script` is the asset broker (games with asset packs only). */
export function runPageHtml({ src, sandbox, allow, backHref, label, who, script = '' }) {
  return '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>게임 활동</title>'
    + `<a href="${esc(backHref)}" rel="noreferrer" style="display:inline-block;margin:12px;padding:10px 14px;border-radius:10px;background:#172033;color:#fff;font:600 14px system-ui,sans-serif;text-decoration:none">${esc(label)}</a>`
    + `<span id="dev-who" style="font:13px system-ui,sans-serif;color:#556">${esc(who)}</span>`
    + script
    + `<iframe title="게임 활동" referrerpolicy="no-referrer" sandbox="${esc(sandbox)}"${allow ? ` allow="${esc(allow)}"` : ''} style="display:block;width:100%;height:92vh;border:0" src="${esc(src)}"></iframe>`;
}

const STYLE = `body{font:14px system-ui,"Malgun Gothic",sans-serif;margin:16px;background:#f5f6f8;color:#1c2330}
section{background:#fff;border-radius:10px;padding:10px 14px;margin:10px 0}
button{font:inherit;padding:5px 10px;margin:2px;border-radius:6px;border:1px solid #9ab;background:#eef3f8;cursor:pointer}
code{background:#eef;padding:1px 4px;border-radius:4px}.warn{color:#a50}.err{color:#b00}`;

function post(action, fields, back, text, attrs = '') {
  const hidden = Object.entries({ ...fields, redirect: back }).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`).join('');
  return `<form method="post" action="/control/${action}" style="display:inline">${hidden}<button type="submit"${attrs}>${esc(text)}</button></form>`;
}

export function launcherHtml({ appOrigin, gatewayOrigin, games, game, classes = [], back = '/', problem = null }) {
  const head = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>서버형 게임 로컬 시험 관문</title><style>${STYLE}</style>`;
  let body = '<h1>서버형 게임 로컬 시험 관문</h1>';
  if (problem) body += `<p class="err" id="problem">${esc(problem)}</p>`;
  if (!game) {
    body += '<section id="games"><h2>게임 고르기</h2><ul>'
      + games.map((g) => `<li><a href="/?game=${encodeURIComponent(g)}&class=c1&students=3">${esc(g)}</a></li>`).join('')
      + '</ul><p>주소 규칙: <code>/?game=&lt;id&gt;&amp;class=c1&amp;students=3</code> (학급을 더하려면 <code>&amp;class=c2&amp;students=2</code>)</p></section>';
    return `${head}${body}`;
  }
  if (game.errors) {
    body += `<section id="build-errors"><h2>${esc(game.id)}: 패키지를 만들 수 없습니다</h2><ul>${game.errors.map((e) => `<li class="err">${esc(e)}</li>`).join('')}</ul></section>`;
    return `${head}${body}`;
  }
  const m = game.manifest;
  body += `<section id="game" data-game="${esc(game.id)}" data-status="${esc(game.status)}" data-identity="${esc(game.identity)}">`
    + `<h2>${esc(m.name)} <small>${esc(m.id)}@${esc(m.version)}</small></h2>`
    + `<p>게임 서버: <b id="server-status">${esc(game.status)}</b> (처음 입장하면 켜집니다) `
    + `${post('kill', { game: game.id }, back, '게임 서버 죽이기', ' id="kill"')}${post('revive', { game: game.id }, back, '게임 서버 살리기', ' id="revive"')}</p>`
    + `<p>화면에 보이는 이름: <b>${esc(game.identity === 'display_name' ? '실명' : '별명')}</b> ${post('identity', {}, back, '실명/별명 전환', ' id="identity"')}</p>`
    + `<p>통신 ${esc(m.transports.join(', '))} · 상태 보관 ${m.storage.persists_data ? '예' : '아니오'} · 게임 출처 <code>${esc(gatewayOrigin)}</code></p>`
    + game.warnings.map((w) => `<p class="warn">${esc(w)}</p>`).join('')
    + '</section>';
  for (const c of classes) {
    body += `<section class="class" data-class="${esc(c.id)}" data-run-id="${esc(c.run_id)}"><h3>학급 ${esc(c.id)} <small>방 ${esc(c.run_id)} (${c.number}번째 열림)</small> `
      + `${post('reopen', { class: c.id }, back, '방 다시 열기', ' class="reopen"')}</h3><p>`
      + c.entrances.map((e) => `<form method="post" action="${esc(gatewayOrigin)}/server-game-launch" target="_blank" style="display:inline">`
        + `<input type="hidden" name="ticket" value="${esc(e.ticket)}"><button type="submit" data-role="${e.role}"${e.role === 'student' ? ` data-student="${e.index}"` : ''}>${esc(e.label)}</button></form>`).join('')
      + '</p></section>';
  }
  return `${head}${body}`;
}
