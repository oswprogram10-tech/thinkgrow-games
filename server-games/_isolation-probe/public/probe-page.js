'use strict';
// One page for teacher and student: the student sees one line, the teacher runs the check and reads the table.
// Everything shown comes from the server as plain text and is put in with textContent.
(function () {
  const $ = (id) => document.getElementById(id);
  const me = TgClient.me;
  const isTeacher = !!me && me.role === 'teacher';
  const LABEL = { pass: '통과', fail: '실패', info: '참고' };

  if (!isTeacher) { $('student-note').hidden = false; return; }
  $('teacher-area').hidden = false;

  function cell(text, className) {
    const td = document.createElement('td');
    td.textContent = text;
    if (className) td.className = className;
    return td;
  }

  function show(result) {
    if (!result) return;
    $('env-label').textContent = result.environment_label;
    const summary = $('summary');
    summary.textContent = result.summary.text;
    summary.className = `summary ${result.summary.status}`;
    $('note').textContent = result.note || '';
    $('ran-at').textContent = result.ran_at ? `실행 시각 ${result.ran_at}` : '';
    const body = $('result-body');
    body.textContent = '';
    for (const r of result.rows) {
      const tr = document.createElement('tr');
      tr.appendChild(cell(r.id));
      tr.appendChild(cell(r.label));
      tr.appendChild(cell(LABEL[r.status] || r.status, r.status));
      tr.appendChild(cell(r.text));
      tr.appendChild(cell(typeof r.ms === 'number' ? `${r.ms}ms` : ''));
      body.appendChild(tr);
    }
    $('result-table').hidden = false;
  }

  TgClient.fetch('api/last').then((r) => r.json()).then((s) => {
    if (s.result) show(s.result); else $('env-label').textContent = '확인 실행을 누르면 알 수 있습니다';
  }).catch(() => {});

  $('run').addEventListener('click', async () => {
    const button = $('run');
    button.disabled = true;
    $('message').textContent = '확인 중입니다. 몇 초 걸립니다.';
    try {
      const r = await TgClient.fetch('api/probe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const s = await r.json();
      if (r.ok) { $('message').textContent = ''; show(s.result); } else { $('message').textContent = s.message || '실행하지 못했습니다.'; }
    } catch (err) {
      $('message').textContent = '실행하지 못했습니다. 잠시 뒤 다시 눌러 주세요.';
    } finally { button.disabled = false; }
  });
})();
