'use strict';
// Student and teacher screens in one page; the role decides what shows.
(function () {
  const $ = (id) => document.getElementById(id);
  const me = TgClient.me;
  const isTeacher = me && me.role === 'teacher';
  $('role').textContent = isTeacher ? '교사 화면' : '학생 화면';
  $('me-name').textContent = me ? me.display_name : '(알 수 없음)';
  $('reset').hidden = !isTeacher;

  // Nothing may be kept in cookies or storage. Report what the sandbox says.
  try { window.localStorage.getItem('x'); $('storage-check').textContent = 'localStorage 열림'; } catch { $('storage-check').textContent = 'localStorage 막힘'; }

  function showParticipants(list) {
    const ul = $('participants');
    ul.textContent = '';
    for (const p of list) {
      const li = document.createElement('li');
      li.textContent = `${p.display_name} (${p.role === 'teacher' ? '교사' : '학생'})`;
      ul.appendChild(li);
    }
  }

  TgClient.fetch('api/state').then((r) => r.json()).then((s) => {
    $('post-result').textContent = String(s.counter);
    $('run-id').textContent = s.run_id;
    showParticipants(s.participants);
  });

  TgClient.sse('api/stream', {
    onopen: () => { $('sse-status').textContent = '연결됨'; },
    onerror: () => { $('sse-status').textContent = '끊김, 다시 연결 중'; },
    on: {
      state: (event) => {
        const s = JSON.parse(event.data);
        $('sse-counter').textContent = String(s.counter);
        showParticipants(s.participants);
      },
    },
  });

  const socket = TgClient.socket('ws', {
    onopen: () => { $('ws-status').textContent = '연결됨'; },
    onclose: () => { $('ws-status').textContent = '끊김, 다시 연결 중'; },
    onmessage: (event) => {
      const m = JSON.parse(event.data);
      if (m.type === 'echo') {
        const li = document.createElement('li');
        li.textContent = `${m.from}: ${m.text}`;
        $('echo-log').appendChild(li);
      } else if (m.type === 'state' || m.type === 'hello') {
        $('ws-counter').textContent = String(m.counter);
      }
    },
  });

  $('click').addEventListener('click', async () => {
    const r = await TgClient.fetch('api/click', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"by":1}' });
    if (r.ok) $('post-result').textContent = String((await r.json()).counter);
  });
  $('reset').addEventListener('click', async () => {
    const r = await TgClient.fetch('api/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    if (r.ok) $('post-result').textContent = String((await r.json()).counter);
  });
  $('echo-form').addEventListener('submit', (event) => {
    event.preventDefault();
    const text = $('echo-input').value.trim();
    if (text) { socket.send(JSON.stringify({ type: 'echo', text })); $('echo-input').value = ''; }
  });
})();
