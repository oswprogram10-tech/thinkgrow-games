function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
let ws = null;
let students = {};
let currentQuizData = [];
let defaultQuizzes = [];
let quizSets = [];
let serverSettings = { shuffle: true, onWrong: 'restart' }; // the server's default until server_info comes
const MAX_QUIZZES = 20;
let sessionStats = null;
let sessionEnded = false;
let statsDismissedAfterEnd = false;
let waitingStats = false;

// 화면 안 확인 창 (confirm 대신). 확인하면 true, 취소하면 false로 풀린다.
function askConfirm(message) {
  return new Promise(resolve => {
    const modal = document.getElementById('confirm-modal');
    document.getElementById('confirm-text').textContent = message;
    const done = (value) => {
      modal.classList.remove('active');
      document.getElementById('confirm-yes').onclick = null;
      document.getElementById('confirm-no').onclick = null;
      resolve(value);
    };
    document.getElementById('confirm-yes').onclick = () => done(true);
    document.getElementById('confirm-no').onclick = () => done(false);
    modal.classList.add('active');
  });
}

function notify(text) {
  const el = document.getElementById('notice');
  if (el) el.textContent = text;
}

// The editor covers the notice line, so its own errors are shown inside it.
function editorError(text) {
  document.getElementById('quiz-edit-error').textContent = text || '';
}

function stageText(stage) {
  return stage === 0 ? '연습 골목' : `${stage}번 골목`; // the students' screen calls stage 0 "연습 골목" too
}

function studentBadge(s) {
  if (s.status === 'finished') {
    if (s.replayStage == null) return '탈출 성공';
    return `탈출 성공 · 다시 하는 중(${stageText(s.replayStage)})`;
  }
  if (s.status === 'wrong') return '오답 해설 보는 중';
  return '진행 중';
}

function formatElapsed(sec) {
  if (typeof sec !== 'number') return '-';
  return `${Math.floor(sec / 60)}분 ${sec % 60}초`;
}

function applyEndedState(ended) {
  sessionEnded = !!ended;
  const banner = document.getElementById('ended-banner');
  const btn = document.getElementById('btn-end-session');
  banner.hidden = !sessionEnded;
  btn.disabled = sessionEnded;
  btn.textContent = sessionEnded ? '마감됨' : '🏁 세션 마감';
  if (!sessionEnded) statsDismissedAfterEnd = false;
}

function applySettingsToUi() {
  document.getElementById('set-shuffle').checked = !!serverSettings.shuffle;
  document.querySelectorAll('input[name="set-onwrong"]').forEach(r => { r.checked = r.value === serverSettings.onWrong; });
}

function acceptSettings(s) {
  if (!s || typeof s !== 'object') return;
  serverSettings = { shuffle: !!s.shuffle, onWrong: s.onWrong === 'retry' ? 'retry' : 'restart' };
  applySettingsToUi();
}

function sendSettings() {
  const checked = document.querySelector('input[name="set-onwrong"]:checked');
  const settings = {
    shuffle: document.getElementById('set-shuffle').checked,
    onWrong: checked ? checked.value : serverSettings.onWrong,
  };
  if (!sendToServer({ type: 'update_settings', settings })) {
    notify('서버와 연결이 끊겨 있어요. 연결되면 다시 눌러 주세요.');
    applySettingsToUi();
  }
}

function buildQuizSetSelect() {
  const sel = document.getElementById('quiz-set-select');
  sel.innerHTML = '';
  const add = (value, name) => {
    const o = document.createElement('option');
    o.value = value;
    o.textContent = name;
    sel.appendChild(o);
  };
  add('default', '기본 문제');
  quizSets.forEach(set => add(set.id, set.name));
}

function sendToServer(obj) {
  return ws ? ws.send(JSON.stringify(obj)) : false;
}

function connect() {
  ws = TgClient.socket('ws/teacher', {
    onopen: () => {
      document.getElementById('dot-status').classList.add('online');
      document.getElementById('server-status-text').textContent = '서버 연결됨';
      ws.send(JSON.stringify({ type: 'teacher_init' }));
    },
    onmessage: (e) => {
      let msg;
      try { msg = JSON.parse(e.data); } catch { return; }
      switch(msg.type) {
        case 'server_info':
          if (Array.isArray(msg.defaultQuizzes)) defaultQuizzes = msg.defaultQuizzes;
          if (Array.isArray(msg.quizSets)) { quizSets = msg.quizSets; buildQuizSetSelect(); }
          acceptSettings(msg.settings);
          currentQuizData = msg.quizData && msg.quizData.length ? msg.quizData : defaultQuizzes.map(q => ({ ...q }));
          buildRail();
          renderQuizListView();
          applyEndedState(msg.sessionEnded);
          break;
        case 'settings_saved':
          acceptSettings(msg.settings);
          notify('수업 설정을 저장했어요.');
          break;
        case 'settings_error':
          notify(msg.reason || '수업 설정을 저장하지 못했어요.');
          applySettingsToUi();
          break;
        case 'student_list':
          students = {};
          msg.students.forEach(s => students[s.id] = s);
          renderAll();
          break;
        case 'student_joined':
        case 'student_update':
          students[msg.id] = msg;
          renderAll();
          break;
        case 'student_left':
          if (students[msg.id]) students[msg.id].connected = false;
          renderAll();
          break;
        case 'quiz_saved':
          if (msg.quizData) currentQuizData = msg.quizData;
          document.getElementById('quiz-edit-modal').classList.remove('active');
          editorError('');
          renderQuizListView();
          notify(sessionEnded ? '퀴즈를 저장했어요. 다음 판부터 쓰여요.' : '퀴즈를 저장하고 학생들에게 배포했어요.');
          break;
        case 'quiz_error':
          notify(msg.reason || '퀴즈를 저장하지 못했어요.');
          editorError(msg.reason || '퀴즈를 저장하지 못했어요.');
          break;
        case 'final_stats':
          sessionStats = msg.stats;
          applyEndedState(true);
          if (!statsDismissedAfterEnd) showStats(msg.stats);
          break;
        case 'all_finished':
          sessionStats = msg.stats;
          notify('모든 학생이 탈출했어요. "결과 보기"로 결과를 볼 수 있어요.');
          break;
        case 'stats':
          sessionStats = msg.stats;
          if (waitingStats) { waitingStats = false; showStats(msg.stats); }
          break;
      }
    },
    onclose: () => {
      document.getElementById('dot-status').classList.remove('online');
      document.getElementById('server-status-text').textContent = '연결 끊김 (재연결 중...)';
    },
  });
}

function buildRail() {
  const rail = document.getElementById('stage-rail');
  rail.innerHTML = '';
  for(let i=0; i<=9; i++) {
    const node = document.createElement('div');
    node.className = `stage-node ${i===9 ? 'exit' : ''}`;
    node.innerHTML = `
      <div class="stage-circle">${i===9 ? '탈출' : (i===0 ? '연습' : i)}</div>
      <div id="avatars-${i}" class="student-avatars"></div>
    `;
    rail.appendChild(node);
  }
}

function renderRailAvatars() {
  for(let i=0; i<=9; i++) {
    const box = document.getElementById(`avatars-${i}`);
    if(box) box.innerHTML = '';
  }
  Object.values(students).forEach(s => {
    const stage = s.status === 'finished' ? 9 : (s.stage || 0);
    const box = document.getElementById(`avatars-${stage}`);
    if(box) {
      const tag = document.createElement('div');
      tag.className = 'student-tag';
      tag.textContent = s.name;
      box.appendChild(tag);
    }
  });
}

function renderStudentList() {
  const list = document.getElementById('student-list');
  list.innerHTML = '';
  Object.values(students).forEach(s => {
    const item = document.createElement('div');
    item.className = 'student-item';
    const init = s.name.charAt(0);
    item.innerHTML = `
      <div class="student-avatar">${escapeHtml(init)}</div>
      <div class="student-info">
        <div class="student-name">${escapeHtml(s.name)}</div>
        <div class="student-meta"><span>현재 ${escapeHtml(stageText(s.stage))}</span> | <span>틀린 횟수: ${escapeHtml(s.attempts)}회</span></div>
      </div>
      <div class="student-status-badge ${escapeHtml(s.status)}">${escapeHtml(studentBadge(s))}</div>${s.connected === false ? '<span class="conn-tag">접속 끊김</span>' : ''}
    `;
    list.appendChild(item);
  });
}

function renderCounters() {
  const total = Object.keys(students).length;
  const finished = Object.values(students).filter(s => s.status === 'finished').length;
  document.getElementById('cnt-total').textContent = total;
  document.getElementById('cnt-finished').textContent = finished;
  document.getElementById('cnt-playing').textContent = total - finished;
}

function renderAll() {
  renderRailAvatars();
  renderStudentList();
  renderCounters();
}

function renderQuizListView() {
  const listView = document.getElementById('quiz-list-view');
  listView.innerHTML = '';
  currentQuizData.forEach((q, idx) => {
    const item = document.createElement('div');
    item.className = 'quiz-item';
    item.innerHTML = `
      <div class="quiz-item-header">
        <span class="quiz-subject">Q${idx+1}. ${escapeHtml(q.subject)}</span>
        <span class="quiz-answer">정답: ${escapeHtml(q.answer)}</span>
      </div>
      <div class="quiz-question">${escapeHtml(q.question)}</div>
      <div class="quiz-explanation">${escapeHtml(q.explanation)}</div>
    `;
    listView.appendChild(item);
  });
}

function renderEditor(list) {
  const editorList = document.getElementById('quiz-editor-list');
  editorList.innerHTML = '';
  list.forEach((q, idx) => {
    const editCard = document.createElement('div');
    editCard.className = 'quiz-edit-card';
    editCard.innerHTML = `
      <div class="quiz-edit-head">
        <span class="quiz-edit-title">${idx + 1}번 문제</span>
        <button type="button" class="btn-del-quiz" data-idx="${idx}" ${list.length <= 1 ? 'disabled' : ''}>삭제</button>
      </div>
      <div class="quiz-edit-row">
        <div><label>과목</label><input type="text" id="edit-subj-${idx}" maxlength="12" value="${escapeHtml(q.subject)}"></div>
        <div><label>정답 (O 또는 X)</label>
          <select id="edit-ans-${idx}">
            <option value="O" ${q.answer==='O'?'selected':''}>O</option>
            <option value="X" ${q.answer==='X'?'selected':''}>X</option>
          </select>
        </div>
      </div>
      <label>질문</label><textarea id="edit-q-${idx}" maxlength="120">${escapeHtml(q.question)}</textarea>
      <span class="char-count" id="edit-q-count-${idx}">${(q.question || '').length}/120</span>
      <label>해설</label><textarea id="edit-exp-${idx}" maxlength="300">${escapeHtml(q.explanation)}</textarea>
    `;
    editorList.appendChild(editCard);
  });
  document.getElementById('btn-add-quiz').disabled = list.length >= MAX_QUIZZES;
}

document.getElementById('quiz-editor-list').addEventListener('input', (e) => {
  const m = /^edit-q-(\d+)$/.exec(e.target.id || '');
  if (!m) return;
  const c = document.getElementById(`edit-q-count-${m[1]}`);
  if (c) c.textContent = `${e.target.value.length}/120`;
});

document.getElementById('quiz-editor-list').addEventListener('click', (e) => {
  const btn = e.target.closest && e.target.closest('.btn-del-quiz');
  if (!btn || btn.disabled) return;
  const list = collectQuizEdits();
  if (list.length <= 1) return;
  list.splice(Number(btn.dataset.idx), 1);
  editorError('');
  renderEditor(list);
});

document.getElementById('btn-add-quiz').addEventListener('click', () => {
  const list = collectQuizEdits();
  if (list.length >= MAX_QUIZZES) return;
  list.push({ id: list.length + 1, subject: '', question: '', answer: 'O', explanation: '' });
  editorError('');
  renderEditor(list);
});

document.getElementById('btn-load-quiz-set').addEventListener('click', async () => {
  const sel = document.getElementById('quiz-set-select');
  const set = quizSets.find(x => x.id === sel.value);
  const source = set ? set.quizzes : defaultQuizzes;
  const name = set ? set.name : '기본 문제';
  if (await askConfirm(`편집 칸을 「${name}」 문제로 바꿀까요? 저장해야 학생들에게 반영돼요.`)) {
    editorError('');
    renderEditor((source || []).map(q => ({ ...q })));
  }
});

document.getElementById('set-shuffle').addEventListener('change', sendSettings);
document.querySelectorAll('input[name="set-onwrong"]').forEach(r => r.addEventListener('change', sendSettings));

function collectQuizEdits() {
  const newQuiz = [];
  const count = document.querySelectorAll('#quiz-editor-list .quiz-edit-card').length;
  for (let idx = 0; idx < count; idx++) {
    newQuiz.push({
      id: idx + 1,
      subject: document.getElementById(`edit-subj-${idx}`).value,
      question: document.getElementById(`edit-q-${idx}`).value,
      answer: document.getElementById(`edit-ans-${idx}`).value,
      explanation: document.getElementById(`edit-exp-${idx}`).value
    });
  }
  return newQuiz;
}

function showStats(stats) {
  const modal = document.getElementById('stats-modal');
  const rankView = document.getElementById('stats-ranking');
  const wrongView = document.getElementById('stats-wrong-bars');

  const ranking = stats.ranking || [];
  const finishedCount = ranking.filter((r) => r.status === 'finished').length;
  const totalCount = stats.totalStudents || ranking.length;
  document.getElementById('stats-summary').innerHTML =
    `<div class="sum-big"><span class="sum-num">${escapeHtml(finishedCount)}</span><span class="sum-sep">/</span><span class="sum-num">${escapeHtml(totalCount)}</span></div><div class="sum-label">탈출한 학생 / 전체 학생</div>`;

  rankView.innerHTML = '';
  let place = 0;
  (stats.ranking || []).forEach((r) => {
    const done = r.status === 'finished';
    let medal = '–';
    if (done) {
      place++;
      medal = String(place);
    }
    const statusStr = done ? '탈출' : `진행 중(${stageText(r.stage || 0)})`;
    const item = document.createElement('div');
    item.className = done && place <= 3 ? 'rank-item top' : 'rank-item';
    item.innerHTML = `
      <div class="rank-medal">${escapeHtml(medal)}</div>
      <div class="rank-info">
        <div class="student-name">${escapeHtml(r.name)}</div>
        <div class="rank-meta">걸린 시간: ${escapeHtml(formatElapsed(r.elapsedSec))} | 틀린 횟수: ${escapeHtml(r.attempts)}회 | 상태: ${escapeHtml(statusStr)}</div>
      </div>
    `;
    rankView.appendChild(item);
  });

  wrongView.innerHTML = '';
  const totalSt = stats.totalStudents || 1;
  const wrong = stats.wrongByQuestion || {};
  const rows = [];
  currentQuizData.forEach((q, idx) => {
    const w = wrong[String(idx + 1)];
    if (w && w.students > 0) rows.push({ n: idx + 1, q, w });
  });
  rows.sort((a, b) => b.w.students - a.w.students);
  if (!rows.length) {
    wrongView.innerHTML = '<div class="empty-note">틀린 문제가 없어요.</div>';
  } else {
    const note = document.createElement('div');
    note.className = 'wrong-note';
    note.textContent = '막대: 틀린 학생 비율 · 괄호: 틀린 횟수 합';
    wrongView.appendChild(note);
    rows.forEach(({ n, q, w }) => {
      const pct = Math.min(100, Math.round((w.students / totalSt) * 100));
      const text = String(q.question || '');
      const label = `Q${n}. ${text.slice(0, 24)}${text.length > 24 ? '…' : ''}`;
      const row = document.createElement('div');
      row.className = 'wrong-bar-row';
      row.innerHTML = `
        <div class="wrong-label" title="${escapeHtml(label)}">${escapeHtml(label)}</div>
        <div class="wrong-bar-container"><div class="wrong-bar-fill" style="width:${pct}%"></div></div>
        <div class="wrong-count">${escapeHtml(w.students)}명 (${escapeHtml(w.times)}번)</div>
      `;
      wrongView.appendChild(row);
    });
  }

  modal.classList.add('active');
}

document.getElementById('btn-end-session').addEventListener('click', async () => {
  if (await askConfirm('세션을 마감하면 학생들의 화면이 멈추고 결과를 집계합니다. 마감하시겠습니까?')) {
    statsDismissedAfterEnd = false;
    sendToServer({ type: 'end_session' });
  }
});

document.getElementById('btn-open-quiz-edit').addEventListener('click', () => {
  editorError('');
  renderEditor(currentQuizData);
  document.getElementById('quiz-edit-modal').classList.add('active');
});

document.getElementById('btn-close-quiz-edit').addEventListener('click', () => {
  editorError('');
  document.getElementById('quiz-edit-modal').classList.remove('active');
});

document.getElementById('btn-reset-quizzes').addEventListener('click', async () => {
  if(await askConfirm('모든 퀴즈를 기본값으로 되돌리시겠습니까?')) {
    editorError('');
    renderEditor(defaultQuizzes.map(q => ({ ...q })));
  }
});

document.getElementById('btn-broadcast-quiz').addEventListener('click', async () => {
  // A blank question would leave a stage without a question: say which one before asking anything.
  const edits = collectQuizEdits();
  const blank = edits.findIndex((q) => !q.question.trim());
  if (blank >= 0) { editorError(`${blank + 1}번 문제의 질문이 비어 있어요.`); return; }
  // An old saved quiz may be longer than what can be written now: say which one before the server refuses it.
  const limits = [['subject', 12, '과목'], ['question', 120, '질문'], ['explanation', 300, '해설']];
  for (let i = 0; i < edits.length; i++) {
    for (const [key, max, name] of limits) {
      if (Array.from(String(edits[i][key] || '').trim()).length > max) { editorError(`${i + 1}번 문제의 ${name}은(는) ${max}자까지 쓸 수 있어요.`); return; }
    }
  }
  editorError('');
  if(await askConfirm('퀴즈를 저장하고 학생들에게 즉시 배포하시겠습니까?')) {
    const newData = collectQuizEdits();
    if (!sendToServer({ type: 'update_quiz', quizData: newData })) notify('서버와 연결이 끊겨 있어요. 연결되면 다시 눌러 주세요.');
  }
});

document.getElementById('btn-close-stats').addEventListener('click', () => {
  document.getElementById('stats-modal').classList.remove('active');
  if (sessionEnded) statsDismissedAfterEnd = true;
});

document.getElementById('btn-show-stats').addEventListener('click', () => {
  waitingStats = true;
  if (!sendToServer({ type: 'get_stats' })) {
    waitingStats = false;
    notify('서버와 연결이 끊겨 있어요. 연결되면 다시 눌러 주세요.');
  }
});

connect();
