(() => {
  'use strict';
  // Lesson sharing between teachers (GAME-S4). Only when the gateway gave this teacher screen
  // window.ThinkgrowGame.library with the kind "lesson"; otherwise the screen stays as it was.
  // The game never talks to the sharing store itself: list, get, publish, withdraw, mine and report go
  // through ThinkgrowGame.library; this server only exports a saved lesson and imports a shared one.
  //
  // Everything that comes from the sharing (titles, descriptions, tags, names, the lesson's texts) was
  // written by another teacher. It is put on the screen with textContent only, never as markup.
  const KIND = 'lesson';
  const game = window.ThinkgrowGame;
  const lib = game && game.library;
  if (!lib || !Array.isArray(lib.kinds) || !lib.kinds.includes(KIND)) return;
  const teacher = window.EduWorldTeacher, api = window.EduApi, Lessons = window.EduLessons;
  if (!teacher || !api || !Lessons) return;

  // The app's elementary lists (cloud/game_content_shares.py SUBJECTS, GRADE_BANDS). Only these go out.
  const GRADE_BANDS = ['초등 1~2학년', '초등 3~4학년', '초등 5~6학년'];
  const SUBJECTS = ['국어', '수학', '사회', '과학', '영어', '도덕', '실과', '체육', '음악', '미술', '바른 생활', '슬기로운 생활', '즐거운 생활'];
  // The game's subject -> the app's subject. Not in the app's list: empty ("선택 안 함").
  const SUBJECT_OF = { english: '영어', social: '사회', math: '수학', science: '과학', safety: '' };
  // The game's grades (3..6) -> the app's grade band, when they all fall in one band.
  function gradeBandOf(grades) {
    if (!Array.isArray(grades) || !grades.length) return '';
    if (grades.every((g) => g === 1 || g === 2)) return GRADE_BANDS[0];
    if (grades.every((g) => g === 3 || g === 4)) return GRADE_BANDS[1];
    if (grades.every((g) => g === 5 || g === 6)) return GRADE_BANDS[2];
    return '';
  }
  const STATUS = { published: '나눔 중', withdrawn: '철회함', hidden: '운영자가 숨김' };
  const REASONS = ['학생 이름 등 개인정보가 들어 있어요', '다른 사람의 저작물을 허락 없이 옮긴 것 같아요', '초등학생에게 알맞지 않은 내용이에요', '내용이 틀리거나 수업으로 쓸 수 없어요', '기타'];
  const MAX_SHARE_BYTES = 1024 * 1024; // the app's limit for one shared body

  // ---------------------------------------------------------------- small helpers (text only)
  function el(tag, options, children) {
    const node = document.createElement(tag);
    const o = options || {};
    if (o.className) node.className = o.className;
    if (o.text !== undefined && o.text !== null) node.textContent = String(o.text);
    if (o.attrs) for (const [name, value] of Object.entries(o.attrs)) node.setAttribute(name, String(value));
    if (o.on) for (const [name, fn] of Object.entries(o.on)) node.addEventListener(name, fn);
    for (const child of children || []) if (child) node.append(child);
    return node;
  }
  const button = (text, onClick, className, attrs) => el('button', { text, className, attrs: { type: 'button', ...(attrs || {}) }, on: { click: onClick } });
  const str = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
  const when = (iso) => (typeof iso === 'string' ? iso.slice(0, 10) : '');
  const notice = (text, error = false) => teacher.notice(text, error);

  function shareError(error) {
    switch (error && error.code) {
      case 'SHARE_REVIEW_REQUIRED': return '권리와 개인정보, 두 가지를 모두 확인해야 올릴 수 있습니다.';
      case 'GAME_CONTENT_TOO_LARGE': return '수업이 너무 커서 올릴 수 없습니다(1MB까지). 놓인 자료나 지형 요소를 줄여 주세요.';
      case 'GAME_CONTENT_SHARE_LIMIT': return '나눔 중인 자료가 한도에 닿았습니다. 철회한 뒤 다시 올려 주세요.';
      case 'GAME_CONTENT_DAILY_PUBLISH_LIMIT': return '오늘 올릴 수 있는 횟수를 모두 썼습니다. 내일 다시 올려 주세요.';
      case 'GAME_CONTENT_DAILY_READ_LIMIT': return '오늘 열어 볼 수 있는 횟수를 모두 썼습니다. 내일 다시 이용해 주세요.';
      case 'GAME_NOT_INSTALLED': return '이 게임을 설치한 선생님만 나눔을 쓸 수 있습니다. 공동 담당 선생님은 설치한 선생님께 부탁해 주세요.';
      case 'GAME_CONTENT_RATE_LIMITED': return '요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.';
      case 'network': return '나눔에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.';
      case 'timeout': return '나눔 응답이 늦습니다. 잠시 후 다시 시도해 주세요.';
      default: return window.EduMessages.explain(error, { role: 'teacher' });
    }
  }

  /**
   * A shared lesson read as plain values for the summary (nothing is drawn from it in 3D here). Every text is
   * cut short and every list is cut; it is shown as text only.
   */
  function previewOf(data) {
    const d = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    const list = (value, max) => (Array.isArray(value) ? value.slice(0, max) : []);
    const map = d.map && typeof d.map === 'object' ? d.map : null;
    const curriculum = d.curriculum && typeof d.curriculum === 'object' ? d.curriculum : {};
    const count = (value) => (Array.isArray(value) ? value.length : 0);
    return {
      title: str(d.title, 200),
      subject: Object.prototype.hasOwnProperty.call(Lessons.SUBJECTS, d.subject) ? Lessons.SUBJECTS[d.subject] : '',
      grades: list(curriculum.grades, 4).filter((g) => Number.isInteger(g) && g >= 1 && g <= 6),
      standardCode: str(curriculum.standardCode, 100),
      mapSize: map && Number.isInteger(map.width) && Number.isInteger(map.depth) ? map.width + '×' + map.depth + '칸' : '이전 평면 지도',
      assets: count(d.assets),
      features: count(d.features),
      interiors: d.interiors && typeof d.interiors === 'object' ? count(d.interiors.bindings) : 0,
      landmarks: list(d.landmarks, 12).map((p) => str(p && p.name, 32)).filter(Boolean),
      processes: list(d.processLessons, 4).map((p) => ({
        title: str(p && p.title, 60),
        steps: list(p && p.steps, 4).map((s) => ({ title: str(s && s.title, 60), guide: str(s && s.guide, 300), question: str(s && s.question, 300) })),
      })),
    };
  }

  // ---------------------------------------------------------------- the panels and the nav
  const sharePanel = document.getElementById('share-panel');
  const minePanel = document.getElementById('mine-panel');
  for (const name of ['share-panel', 'mine-panel']) {
    const nav = document.querySelector('[data-panel="' + name + '"]');
    nav.hidden = false;
    nav.addEventListener('click', () => (name === 'share-panel' ? showHub() : showMine()));
  }
  const shareLesson = document.getElementById('share-lesson');
  shareLesson.hidden = false;
  shareLesson.addEventListener('click', () => {
    const record = teacher.record();
    if (!record) { notice('먼저 초안을 저장해 주세요. 저장한 내용이 나눔에 올라갑니다.', true); return; }
    openPublish(record);
  });

  // The share ids this class already imported (for "이미 가져옴").
  const importedIds = () => new Set(teacher.lessons().map((l) => l.sharedFrom && l.sharedFrom.id).filter(Boolean));

  // ---------------------------------------------------------------- the sharing list
  const hub = { q: '', grade: '', subject: '', rows: [], cursor: null, seq: 0, timer: null, built: false, open: null };

  function showHub() {
    hub.open = null;
    if (!hub.built) buildHub();
    else { sharePanel.replaceChildren(hub.root); renderRows(); }
    load(null);
  }

  function select(label, items, current, onChange) {
    const node = el('select', { attrs: { 'aria-label': label } }, [el('option', { text: '모두', attrs: { value: '' } }), ...items.map((x) => el('option', { text: x, attrs: { value: x } }))]);
    node.value = current;
    node.addEventListener('change', () => onChange(node.value));
    return node;
  }

  function buildHub() {
    hub.built = true;
    const search = el('input', { attrs: { type: 'search', maxlength: '100', placeholder: '제목, 설명, 태그로 찾기', 'aria-label': '검색어' } });
    search.addEventListener('input', () => { hub.q = search.value; clearTimeout(hub.timer); hub.timer = setTimeout(() => load(null), 250); });
    hub.list = el('div', { className: 'share-grid', attrs: { id: 'share-list' } });
    hub.status = el('p', { className: 'fineprint', attrs: { role: 'status' } });
    hub.more = button('더 보기', () => load(hub.cursor), '', { id: 'share-more' });
    hub.more.hidden = true;
    hub.root = el('div', {}, [
      el('div', { className: 'section-head' }, [el('div', {}, [el('p', { className: 'eyebrow', text: 'SHARED LESSONS' }), el('h1', { text: '선생님들의 수업 나눔' })])]),
      el('p', { className: 'fineprint', text: '이 게임을 쓰는 다른 선생님이 올린 수업을 찾아 내 학급으로 가져옵니다. 가져온 수업은 내 학급의 독립된 초안입니다. 고쳐도 원본은 바뀌지 않고, 원본이 철회돼도 남습니다.' }),
      el('div', { className: 'card share-filters' }, [
        el('label', { text: '검색어' }, [search]),
        el('label', { text: '학년군' }, [select('학년군', GRADE_BANDS, hub.grade, (v) => { hub.grade = v; load(null); })]),
        el('label', { text: '교과' }, [select('교과', SUBJECTS, hub.subject, (v) => { hub.subject = v; load(null); })]),
      ]),
      hub.status, hub.list, el('div', { className: 'row' }, [hub.more]),
    ]);
    sharePanel.replaceChildren(hub.root);
  }

  function load(cursor) {
    const mine = ++hub.seq;
    hub.status.textContent = '나눔 수업을 찾는 중…';
    hub.more.hidden = true;
    const query = { kind: KIND };
    if (hub.q.trim()) query.q = hub.q.trim().slice(0, 100);
    if (hub.grade) query.grade_band = hub.grade;
    if (hub.subject) query.subject = hub.subject;
    if (cursor) query.cursor = cursor;
    lib.list(query).then((answer) => {
      if (mine !== hub.seq) return;
      const items = Array.isArray(answer.items) ? answer.items.filter((r) => r && r.kind === KIND) : [];
      hub.rows = cursor ? hub.rows.concat(items) : items;
      hub.cursor = typeof answer.next_cursor === 'string' ? answer.next_cursor : null;
      renderRows();
    }).catch((error) => {
      if (mine !== hub.seq) return;
      hub.status.textContent = shareError(error);
    });
  }

  function chips(row, extra) {
    const out = el('div', { className: 'share-chips' });
    if (row.grade_band) out.append(el('span', { className: 'tag', text: row.grade_band }));
    if (row.subject) out.append(el('span', { className: 'tag', text: row.subject }));
    for (const x of extra || []) out.append(x);
    return out;
  }
  const tagLine = (row) => (Array.isArray(row.tags) && row.tags.length ? el('p', { className: 'share-tags' }, row.tags.slice(0, 10).map((t) => el('span', { text: '#' + str(t, 20) }))) : null);

  function renderRows() {
    if (hub.open) return;
    const imported = importedIds();
    hub.list.replaceChildren(...hub.rows.map((row) => {
      const card = el('article', { className: 'card share-card', attrs: { 'data-share-id': str(row.id, 64) } }, [
        chips(row, [row.is_owner ? el('span', { className: 'tag', text: '내가 올림' }) : null, imported.has(row.id) ? el('span', { className: 'tag', text: '이미 가져옴' }) : null]),
        el('h3', { text: str(row.title, 80) }),
        el('p', { className: 'share-description', text: str(row.description, 500) || '설명이 없습니다.' }),
        tagLine(row),
        el('p', { className: 'fineprint', text: str(row.author_name, 40) + ' 선생님 · 가져간 횟수 ' + (Number.isInteger(row.import_count) ? row.import_count : 0) }),
        button('자세히 보기', () => openDetail(row)),
      ]);
      return card;
    }));
    hub.status.textContent = hub.rows.length ? '' : '조건에 맞는 나눔 수업이 없습니다.';
    hub.more.hidden = !hub.cursor;
  }

  // ---------------------------------------------------------------- one share: summary, import, report
  function openDetail(row) {
    hub.open = row;
    hub.seq += 1; // a list answer still on its way does not draw over the detail
    const already = () => importedIds().has(row.id);
    const summary = el('div', { className: 'card', attrs: { 'aria-label': '수업 요약' } }, [el('p', { className: 'fineprint', text: '수업 내용을 불러오는 중…' })]);
    const importButton = button('가져오기', () => doImport(), 'primary', { id: 'share-import' });
    importButton.disabled = true;
    const alreadyNote = el('p', { className: 'fineprint', attrs: { id: 'already-imported' }, text: '이미 가져옴 · 다시 가져오면 사본이 하나 더 생깁니다.' });
    const openButton = button('수업 만들기에서 열기', () => {}, '', { id: 'share-open' });
    openButton.hidden = true;
    const refreshImported = () => { const yes = already(); alreadyNote.hidden = !yes; importButton.textContent = yes ? '다시 가져오기' : '가져오기'; };
    const back = button('← 목록으로', () => showHub());
    const actions = el('div', { className: 'row wrap' }, [
      row.is_owner ? el('span', { className: 'fineprint', text: '내가 올린 수업입니다.' }) : importButton,
      openButton,
      row.is_owner ? null : button('신고', () => openReport(row), 'danger', { id: 'share-report' }),
    ]);
    sharePanel.replaceChildren(el('div', {}, [
      back,
      el('div', { className: 'card share-detail', attrs: { id: 'share-detail' } }, [
        chips(row),
        el('h2', { text: str(row.title, 80) }),
        el('p', { className: 'fineprint', text: str(row.author_name, 40) + ' 선생님 · ' + when(row.published_at) + ' · 가져간 횟수 ' + (Number.isInteger(row.import_count) ? row.import_count : 0) }),
        el('p', { className: 'share-description', text: str(row.description, 500) || '설명이 없습니다.' }),
        tagLine(row),
        actions, alreadyNote,
        el('p', { className: 'fineprint', text: '가져온 수업은 내 학급의 초안이 됩니다. 수업 만들기에서 열어 검수한 뒤 판본을 저장하면 학생과 함께 쓸 수 있습니다. 3D 미리보기는 가져온 뒤 편집기에서 봅니다.' }),
      ]),
      summary,
    ]));
    refreshImported();

    lib.get(row.id).then((detail) => {
      if (hub.open !== row) return;
      summary.replaceChildren(...summaryOf(previewOf(detail && detail.data)));
      importButton.disabled = false;
    }).catch((error) => {
      if (hub.open !== row) return;
      summary.replaceChildren(el('p', { className: 'share-error', attrs: { role: 'alert' }, text: shareError(error) }));
    });

    async function doImport() {
      importButton.disabled = true;
      try {
        // Counted as an import by the app; this game server checks the lesson again like a save.
        const got = await lib.get(row.id, { purpose: 'import' });
        const record = await api.request('lessons/import', { method: 'POST', data: { data: got.data, source: { id: row.id, author_name: row.author_name } } });
        await teacher.refresh();
        refreshImported();
        openButton.hidden = false;
        openButton.onclick = () => teacher.open(record.id).catch((error) => notice(window.EduMessages.explain(error, { role: 'teacher' }), true));
        notice('내 수업 목록에 초안으로 가져왔습니다. 수업 만들기에서 열어 검수한 뒤 판본을 저장하세요.');
      } catch (error) {
        notice(shareError(error), true); // (the sharing's codes, or this server's message)
      }
      importButton.disabled = false;
    }
  }

  function summaryOf(p) {
    const grades = p.grades.length ? p.grades.join('·') + '학년' : '정하지 않음';
    const facts = el('ul', { className: 'share-facts' }, [
      el('li', { text: '교과·주제: ' + (p.subject || '알 수 없음') }),
      el('li', { text: '대상 학년: ' + grades }),
      el('li', { text: '성취기준: ' + (p.standardCode || '적지 않음') }),
      el('li', { text: '맵 크기: ' + p.mapSize }),
      el('li', { text: '놓인 자료 ' + p.assets + '개 · 지형 요소 ' + p.features + '개 · 건물 출입 ' + p.interiors + '곳' }),
      el('li', { text: '목적지 ' + p.landmarks.length + '곳' + (p.landmarks.length ? ': ' + p.landmarks.join(', ') : '') }),
      el('li', { text: '관찰 과정 ' + p.processes.length + '개 · 과정 단계 ' + p.processes.reduce((n, x) => n + x.steps.length, 0) + '개' }),
    ]);
    const processes = el('ol', { className: 'share-processes', attrs: { 'aria-label': '관찰 과정과 질문' } }, p.processes.map((proc) => el('li', {}, [
      el('strong', { text: proc.title }),
      el('ol', {}, proc.steps.map((s) => el('li', {}, [
        el('span', { className: 'share-step-title', text: s.title }),
        s.guide ? el('p', { text: s.guide }) : null,
        s.question ? el('p', { className: 'share-question', text: '질문: ' + s.question }) : null,
      ]))),
    ])));
    return [el('h3', { text: '수업 요약' }), facts, p.processes.length ? el('h3', { text: '관찰 과정의 안내와 질문' }) : null, p.processes.length ? processes : null].filter(Boolean);
  }

  // ---------------------------------------------------------------- windows inside the screen
  let layer = null, opener = null, inerted = [];
  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function openWindow(label, children) {
    // A window opened over another one keeps the first opener, so closing returns to the button the person pressed.
    const returnTo = layer ? opener : document.activeElement;
    closeWindow(false);
    opener = returnTo;
    const box = el('div', { className: 'share-window', attrs: { role: 'dialog', 'aria-label': label, 'aria-modal': 'true' } }, children);
    layer = el('div', { className: 'share-layer' }, [box]);
    layer.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { closeWindow(); return; }
      if (event.key !== 'Tab') return;
      // Tab stays inside the window.
      const items = [...box.querySelectorAll(FOCUSABLE)].filter((item) => !item.hidden && item.offsetParent !== null);
      if (!items.length) { event.preventDefault(); box.focus(); return; }
      const first = items[0], last = items[items.length - 1], active = document.activeElement;
      if (event.shiftKey && (active === first || !box.contains(active))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (active === last || !box.contains(active))) { event.preventDefault(); first.focus(); }
    });
    box.tabIndex = -1;
    // The page behind the window cannot be reached while it is open.
    inerted = [...document.body.children].filter((item) => !item.inert && item.tagName !== 'SCRIPT');
    for (const item of inerted) item.inert = true;
    document.body.append(layer);
    const first = box.querySelector('input, textarea, select, button');
    (first || box).focus();
    return box;
  }
  function closeWindow(restoreFocus = true) {
    if (!layer) return;
    layer.remove();
    layer = null;
    for (const item of inerted) item.inert = false;
    inerted = [];
    const target = opener;
    opener = null;
    if (restoreFocus && target && target.isConnected && typeof target.focus === 'function') target.focus();
  }

  function openReport(row) {
    const name = 'share-report-reason';
    const radios = REASONS.map((reason, i) => {
      const input = el('input', { attrs: { type: 'radio', name, value: reason } });
      if (i === 0) input.checked = true;
      return el('label', { className: 'check' }, [input, document.createTextNode(reason)]);
    });
    const more = el('textarea', { attrs: { rows: '2', maxlength: '400', placeholder: '더 알려 주실 내용(선택)', 'aria-label': '더 알려 주실 내용' } });
    const send = button('신고하기', async () => {
      const picked = radios.map((r) => r.querySelector('input')).find((x) => x.checked);
      const reason = picked ? picked.value : REASONS[0];
      const text = more.value.trim() ? reason + ': ' + more.value.trim() : reason;
      send.disabled = true;
      try {
        const answer = await lib.report(row.id, text.slice(0, 500));
        notice(answer && answer.already_reported ? '이미 신고하셨습니다. 운영자가 살펴봅니다.' : '신고했습니다. 운영자가 살펴봅니다.');
        closeWindow();
      } catch (error) { notice(shareError(error), true); send.disabled = false; }
    }, 'danger');
    openWindow('신고', [
      el('h2', { text: '이 수업 신고하기' }),
      el('p', { className: 'fineprint', text: '「' + str(row.title, 80) + '」에 문제가 있으면 알려 주세요. 운영자가 확인합니다.' }),
      ...radios, more,
      el('div', { className: 'row' }, [button('취소', closeWindow), send]),
    ]);
  }

  function openPublish(record) {
    const draft = record.draft || {};
    const lessonInfo = previewOf(draft);
    const title = el('input', { attrs: { maxlength: '80', 'aria-label': '제목' } });
    title.value = str(draft.title, 80);
    const description = el('textarea', { attrs: { rows: '3', maxlength: '500', 'aria-label': '설명' } });
    const tags = el('input', { attrs: { 'aria-label': '태그', placeholder: '예: 길 안내, 우리 동네' } });
    const pick = (label, items, value) => {
      const node = el('select', { attrs: { 'aria-label': label } }, [el('option', { text: '선택 안 함', attrs: { value: '' } }), ...items.map((x) => el('option', { text: x, attrs: { value: x } }))]);
      node.value = items.includes(value) ? value : '';
      return node;
    };
    const grade = pick('학년군', GRADE_BANDS, gradeBandOf(draft.curriculum && draft.curriculum.grades));
    const subject = pick('교과', SUBJECTS, SUBJECT_OF[draft.subject] || '');
    const rights = el('input', { attrs: { type: 'checkbox' } });
    const privacy = el('input', { attrs: { type: 'checkbox' } });
    const problem = el('p', { className: 'share-error', attrs: { role: 'alert' } });
    const submit = button('나눔에 올리기', () => send(), 'primary', { id: 'publish-submit' });
    const tagList = () => tags.value.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean);
    function check() {
      const list = tagList();
      const text = !title.value.trim() ? '제목을 입력해 주세요.' : list.length > 10 ? '태그는 10개까지입니다.' : list.some((t) => Array.from(t).length > 20) ? '태그는 20자까지입니다.' : '';
      problem.textContent = text;
      submit.disabled = !rights.checked || !privacy.checked || !!text;
    }
    for (const node of [title, tags]) node.addEventListener('input', check);
    for (const node of [rights, privacy]) node.addEventListener('change', check);
    async function send() {
      submit.disabled = true;
      try {
        // the saved lesson, without anything that names a person, a class or a run
        const data = await api.request('lessons/' + encodeURIComponent(record.id) + '/export');
        if (new TextEncoder().encode(JSON.stringify(data)).byteLength > MAX_SHARE_BYTES) throw Object.assign(Error('수업이 너무 커서 올릴 수 없습니다(1MB까지).'), { code: 'GAME_CONTENT_TOO_LARGE' });
        const answer = await lib.publish({
          kind: KIND, title: title.value.trim(), description: description.value.trim(), subject: subject.value, grade_band: grade.value, tags: tagList(), data,
          rights_confirmed: rights.checked, privacy_reviewed: privacy.checked,
        });
        notice(answer && answer.revived ? '다시 나눔을 시작했습니다.' : answer && answer.already_published ? '같은 내용이 이미 나눔 중입니다.' : '나눔에 올렸습니다.');
        closeWindow();
        if (!minePanel.hidden) showMine();
      } catch (error) {
        notice(shareError(error), true);
        check();
      }
    }
    openWindow('나눔에 올리기', [
      el('h2', { text: '나눔에 올리기' }),
      el('p', { className: 'fineprint', text: '이 게임을 쓰는 다른 선생님들이 찾아서 가져갈 수 있습니다. 아래 정보와 저장한 수업(맵, 놓인 자료, 목적지, 관찰 과정)이 올라갑니다. 학급, 학생, 수업 기록, 내 계정에 관한 정보는 올라가지 않습니다.' }),
      el('label', { text: '제목 (80자까지)' }, [title]),
      el('div', { className: 'two-fields' }, [el('label', { text: '학년군' }, [grade]), el('label', { text: '교과' }, [subject])]),
      el('label', { text: '설명 (500자까지)' }, [description]),
      el('label', { text: '태그 (쉼표로 구분, 10개까지)' }, [tags]),
      el('p', { className: 'fineprint', text: '놓인 자료 ' + lessonInfo.assets + '개, 목적지 ' + lessonInfo.landmarks.length + '곳, 관찰 과정 ' + lessonInfo.processes.length + '개가 함께 올라갑니다. 저장한 내용이 올라가니, 고친 것이 있으면 먼저 저장해 주세요. 검수 표시는 올라가지 않습니다(가져간 선생님이 다시 검수합니다).' }),
      el('div', { className: 'share-confirm' }, [
        el('label', { className: 'check' }, [rights, document.createTextNode('내가 만들었거나 나눌 권리가 있는 수업입니다.')]),
        el('label', { className: 'check' }, [privacy, document.createTextNode('학생 이름·사진 등 개인정보가 들어 있지 않습니다.')]),
      ]),
      el('p', { className: 'share-warning', text: '올린 것은 고칠 수 없습니다. 고치려면 철회하고 다시 올리세요.' }),
      problem,
      el('div', { className: 'row' }, [button('취소', closeWindow), submit]),
    ]);
    check();
  }

  // ---------------------------------------------------------------- my lessons and my shares
  let confirming = null;
  function showMine() {
    const lessons = el('div', { className: 'share-lessons', attrs: { id: 'share-my-lessons' } }, teacher.lessons().map((row) => el('div', { className: 'card share-row', attrs: { 'data-lesson-id': row.id } }, [
      el('div', {}, [
        el('strong', { text: str(row.draft && row.draft.title, 80) }),
        el('p', { className: 'fineprint', text: (row.revisions && row.revisions.length ? '판본 ' + row.revisions.length + '개' : '초안') + (row.sharedFrom ? ' · ' + str(row.sharedFrom.authorName, 40) + ' 선생님의 나눔에서 가져옴' : '') }),
      ]),
      button('나눔에 올리기', () => openPublish(row)),
    ])));
    const shares = el('div', { className: 'share-lessons', attrs: { id: 'share-mine' } }, [el('p', { className: 'fineprint', text: '불러오는 중…' })]);
    minePanel.replaceChildren(
      el('div', { className: 'section-head' }, [el('div', {}, [el('p', { className: 'eyebrow', text: 'MY SHARES' }), el('h1', { text: '내 나눔' })])]),
      el('h2', { text: '내 수업 올리기' }),
      el('p', { className: 'fineprint', text: '저장한 수업을 다른 선생님과 나눕니다. 올라가는 것은 저장한 초안입니다.' }),
      lessons.childElementCount ? lessons : el('p', { className: 'fineprint', text: '아직 저장한 수업이 없습니다. 수업 만들기에서 초안을 저장해 보세요.' }),
      el('h2', { text: '내가 올린 수업' }),
      el('p', { className: 'fineprint', text: '올린 것은 고칠 수 없고 철회할 수 있습니다. 철회해도 이미 가져간 선생님의 사본은 남습니다.' }),
      shares,
    );
    lib.mine().then((answer) => {
      const rows = (Array.isArray(answer.items) ? answer.items : []).filter((r) => r && r.kind === KIND);
      if (!rows.length) { shares.replaceChildren(el('p', { className: 'fineprint', text: '아직 올린 수업이 없습니다.' })); return; }
      shares.replaceChildren(...rows.map(shareRow));
    }).catch((error) => shares.replaceChildren(el('p', { className: 'share-error', attrs: { role: 'alert' }, text: shareError(error) })));
  }

  function shareRow(row) {
    const status = Object.prototype.hasOwnProperty.call(STATUS, row.status) ? row.status : 'published';
    const tools = el('div', { className: 'row' });
    const item = el('div', { className: 'card share-row', attrs: { 'data-share-id': str(row.id, 64), 'data-status': status } }, [
      el('div', {}, [
        el('strong', { text: str(row.title, 80) }),
        el('p', { className: 'fineprint', text: when(row.published_at) + ' · 가져간 횟수 ' + (Number.isInteger(row.import_count) ? row.import_count : 0) }),
        status === 'hidden' ? el('p', { className: 'share-warning', text: '운영자가 이 자료를 숨겼습니다. 다른 선생님에게 보이지 않고, 같은 내용은 다시 올릴 수 없습니다.' }) : null,
      ]),
      el('div', { className: 'row' }, [el('span', { className: 'tag share-status', text: STATUS[status] }), tools]),
    ]);
    const draw = () => {
      if (status !== 'published') { tools.replaceChildren(); return; }
      if (confirming !== row.id) { tools.replaceChildren(button('철회', () => { confirming = row.id; draw(); })); return; }
      tools.replaceChildren(el('span', { className: 'share-confirm-inline', attrs: { role: 'alertdialog', 'aria-label': '철회 확인' } }, [
        document.createTextNode('나눔을 철회할까요?'),
        button('철회', async () => {
          confirming = null;
          try { await lib.withdraw(row.id); notice('나눔을 철회했습니다. 이미 가져간 선생님의 수업은 그대로 남습니다.'); showMine(); } catch (error) { notice(shareError(error), true); draw(); }
        }, 'danger'),
        button('취소', () => { confirming = null; draw(); }),
      ]));
    };
    draw();
    return item;
  }

  window.EduWorldShare = Object.freeze({ previewOf, gradeBandOf, subjectOf: (s) => SUBJECT_OF[s] || '' });
})();
