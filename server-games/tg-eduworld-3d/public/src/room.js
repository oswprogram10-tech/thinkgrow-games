(() => {
  'use strict';
  const $ = s => document.querySelector(s), api = window.EduApi;
  // The class comes from the gateway (window.ThinkgrowGame / api/me), not from the address.
  let classId = null, live = false;
  let viewFailed = false;
  let state, stream, view, lastState = 0, signature = '', seq = 0, busy = false, noticeTimer, localProgram = [], blocked = false;
  const actorRole = () => state?.actor?.role || 'student';
  api.role = 'student';
  let disposed = false;
  const keys = new Set(), pointers = new Map(), vectors = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };

  // a short dark fade over the scene when the student goes in or out of a building
  function fadeScene(){const host=$('#room-scene')?.parentElement;if(!host)return;let veil=host.querySelector('.space-fade');
   if(!veil){veil=document.createElement('div');veil.className='space-fade';veil.dataset.count='0';veil.setAttribute('aria-hidden','true');host.append(veil);}
   veil.classList.remove('on');void veil.offsetWidth;veil.classList.add('on');veil.dataset.count=String(Number(veil.dataset.count)+1);}
  let entryControls=null;
  if(window.EduEntryControls){const panel=document.createElement('section');panel.id='building-entry';(document.querySelector('.room-stack')||document.body).append(panel);entryControls=new window.EduEntryControls(panel,{getState:()=>state,getView:()=>view,send:(action,data)=>command(action,data),refresh:()=>refresh(),onTransition:()=>clear(),onError:text=>notice(text)});}

  // The same text again within a few seconds is not shown again (a held key would repeat it every 100ms).
  let lastNotice = { text: '', at: 0 };
  function notice(text) {
    if (text === lastNotice.text && Date.now() - lastNotice.at < 4000 && !$('#room-notice').hidden) return;
    lastNotice = { text, at: Date.now() };
    clearTimeout(noticeTimer);
    $('#room-notice').textContent = text;
    $('#room-notice').hidden = false;
    noticeTimer = setTimeout(() => $('#room-notice').hidden = true, 4500);
  }

  function clear() { keys.clear(); pointers.clear(); }

  // Text that did not change is not written again (a screen reader would read the same words once more).
  function setText(element, text) { if (element.textContent !== text) element.textContent = text; }
  function setConnection(text, isOffline) {
    const element = $('#connection');
    setText(element, text);
    element.classList.toggle('offline', Boolean(isOffline));
  }

  // The pause / blocked banner: the one place that shows or hides it. While it shows, the rest of the screen
  // cannot be reached (inert) and the focus is inside it; when it goes, the focus goes back to the scene.
  const BEHIND_BANNER = 'header.app-header,#task-panel,aside.room-message,nav.room-controls,footer.room-footer,#room-scene,#building-entry';
  let bannerShown = false;
  function setBanner(show) {
    const banner = $('#pause-banner');
    if (show) {
      banner.hidden = false;
      document.querySelectorAll(BEHIND_BANNER).forEach(item => { item.inert = true; });
      const active = document.activeElement;
      if (!banner.contains(active) || active.offsetParent === null) {
        const first = [...banner.querySelectorAll('button')].find(item => !item.hidden && !item.disabled);
        (first || banner).focus?.();
      }
      bannerShown = true;
    } else if (bannerShown) {
      banner.hidden = true;
      document.querySelectorAll(BEHIND_BANNER).forEach(item => { item.inert = false; });
      bannerShown = false;
      $('#room-scene').focus?.({ preventScroll: true });
    } else banner.hidden = true;
  }

  // Phone portrait: the task panel can be folded to its title. The state lives here, not in the panel's contents.
  let taskCollapsed = false;
  function applyTaskCollapse() {
    $('#task-panel').classList.toggle('collapsed', taskCollapsed);
    const toggle = $('#task-toggle');
    toggle.setAttribute('aria-expanded', String(!taskCollapsed));
    toggle.textContent = taskCollapsed ? '과제 펼치기' : '과제 접기';
  }

  function button(label, fn) {
    const element = document.createElement('button');
    element.type = 'button';
    element.textContent = label;
    element.addEventListener('click', async () => {
      element.disabled = true;
      try { await fn(); }
      catch (error) { notice(window.EduMessages.explain(error,{role:actorRole()})); }
      finally { element.disabled = false; }
    });
    return element;
  }

  function node(tag, text, className) {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  // where a process step is done (step.at): the building and the object, as the student reads it
  function stepPlace(run, at) {
    const S = window.EduSpaces, o = S?.objectIn(run.lesson, at.space, at.objectId);
    return (S?.bySpace(run.lesson, at.space)?.spec.name || '건물') + ' 안 ‘' + (o?.title || '물건') + '’';
  }
  async function command(action, data = {}) {
    if (!state?.run) throw Error('진행 중인 수업이 없습니다.');
    const round = state.run.pair?.round ?? 0;
    const result = await api.request('command', {
      method: 'POST',
      data: { classId, runId: state.run.id, round, requestId: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2, 12)), tabId: api.tabId, action, ...data }
    });
    if (result.feedback) notice(result.feedback);
    return result;
  }

  function cells(parent, selected, editable) {
    const layers = node('div', '', 'voxel-layers');
    for (let y = 0; y < 3; y++) {
      const layer = node('div', '', 'voxel-layer' + (editable ? '' : ' readonly'));
      layer.append(node('caption', (y + 1) + '층 · 위에서 본 모습'));
      for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) {
        const key = [x, y, z].join(',');
        const item = button((x + 1) + ',' + (z + 1), async () => {
          if (editable) {
            const next = state.run.pair.work.includes(key) ? state.run.pair.work.filter(v => v !== key) : [...state.run.pair.work, key];
            await command('work', { work: next });
            await refresh();
          } else await command('guide', { choice: 'cell:' + key });
        });
        item.classList.toggle('on', selected.includes(key));
        item.setAttribute('aria-label', (y + 1) + '층 ' + (x + 1) + '열 ' + (z + 1) + '행' + (selected.includes(key) ? ' 블록 있음' : ' 빈칸'));
        layer.append(item);
      }
      layers.append(layer);
    }
    parent.append(layers);
  }

  function renderTask() {
    const target = $('#task-body');
    applyTaskCollapse();
    target.replaceChildren();
    if (!state.run) {
      target.append(node('p', '선생님이 수업을 시작할 때까지 기다려 주세요.'));
      return;
    }
    const run = state.run, pair = run.pair;
    target.append(node('p', window.EduLessons.SUBJECTS[run.lesson.subject] || run.lesson.subject, 'eyebrow'), node('h1', run.lesson.title));
    if (run.status === 'ended') {
      target.append(node('p', '이번 회차가 종료되었습니다. 다음 수업은 자동으로 여기에 표시됩니다.'));
      return;
    }

    if(run.mode==='explore'){
      target.append(node('p','자유 탐험'+' · 준비된 건물 문 앞에서 E 또는 들어가기를 누르세요.'));
      if(state.actor.role==='teacher'){
        const actions=node('div','','row wrap');for(const [label,action]of [['잠시 멈추기','freeze'],['다시 시작','resume'],['모두 광장으로','gather'],['이번 탐험 종료','end']])actions.append(button(label,()=>classroomControl(action)));target.append(actions);
        for(const player of run.players){const tile=node('div','','student-tile');tile.append(node('strong',player.name),node('span',player.locationName+' · '+(player.online?'온라인':'재접속 대기'),'fineprint'),button('이 학생 광장 이동',()=>classroomControl('teleport',{studentId:player.id,x:0,z:0})),button('이 학생 시점',()=>{if(!view)return;view.followId=player.id;view.observedSpace=player.spaceId||'outdoor';view.observedFloor=player.floorId||'floor-01';const pick=document.querySelector('[data-entry="observe"]'),choice=view.observedSpace==='outdoor'?'outdoor':view.observedSpace+'|'+view.observedFloor;if(pick&&[...pick.options].some(o=>o.value===choice))pick.value=choice;view.update(state);entryControls?.update();if(view.viewMode()==='top')view.setViewMode('shoulder');if(view.look)view.look.ready=false;updateViewButtons();}));target.append(tile);}
      }else target.append(node('p','방향키·WASD 또는 화면 이동 버튼을 사용합니다. 출구 가까이에서 나가기를 누르면 같은 건물 밖으로 돌아옵니다.','fineprint'));
      return;
    }
    if (state.actor.role === 'teacher') {
      const onlineCount = run.players.filter(player => player.online).length;
      const helpCount = run.players.filter(player => player.help).length;
      target.append(node('p', '완료 ' + run.completedRounds + ' / ' + run.totalRounds + '회 · 학생 ' + run.players.length + '명 · 온라인 ' + onlineCount + '명 · 도움 요청 ' + helpCount + '명'));
      const topRow = node('div', '', 'row wrap');
      topRow.append(button(run.frozen ? '다시 움직이기' : '모두 정지', async () => {
        await classroomControl(run.frozen ? 'resume' : 'freeze');
      }));
      topRow.append(button('모두 모으기', async () => classroomControl('gather')));
      target.append(topRow);

      const operations = node('section', '', 'class-operations');
      operations.append(node('h2', '학급 운영'));
      const playersById = new Map(run.players.map(player => [player.id, player]));
      const pairByMember = new Map();
      run.pairs.forEach(pairItem => pairItem.members.forEach(memberId => pairByMember.set(memberId, pairItem)));

      const pairBox = node('div', '', 'pair-assignment');
      pairBox.append(node('h3', '짝 재배정'));
      const eligible = run.players.filter(player => {
        const pairItem = pairByMember.get(player.id);
        return pairItem && (pairItem.status === 'complete' || pairItem.members.length < 2);
      });
      if (eligible.length >= 2) {
        const pairRow = node('div', '', 'pair-select-row');
        const first = document.createElement('select');
        first.setAttribute('aria-label', '짝을 재배정할 첫 학생');
        const second = document.createElement('select');
        second.setAttribute('aria-label', '짝을 재배정할 두 번째 학생');
        function addOptions(select, students, placeholder) {
          select.replaceChildren();
          const empty = document.createElement('option');
          empty.value = '';
          empty.textContent = placeholder;
          select.append(empty);
          students.forEach(student => {
            const option = document.createElement('option');
            option.value = student.id;
            option.textContent = student.name;
            select.append(option);
          });
        }
        addOptions(first, eligible, '첫 학생');
        function updatePartners() {
          addOptions(second, eligible.filter(player => player.id !== first.value), '둘째 학생');
          second.disabled = !first.value || eligible.length < 2;
        }
        first.addEventListener('change', updatePartners);
        updatePartners();
        const assign = button('새 짝 배정', async () => {
          await classroomControl('assign-pair', { studentId: first.value, partnerId: second.value });
        });
        const updateAssign = () => { assign.disabled = !first.value || !second.value; };
        first.addEventListener('change', updateAssign);
        second.addEventListener('change', updateAssign);
        updateAssign();
        pairRow.append(first, second, assign);
        pairBox.append(pairRow, node('p', '진행 중인 두 명 짝은 현재 역할을 마친 뒤 재배정할 수 있어요.', 'fineprint'));
      } else {
        pairBox.append(node('p', '혼자 기다리는 학생이나 두 역할을 마친 학생이 생기면 짝을 재배정할 수 있어요.', 'fineprint'));
      }
      operations.append(pairBox);

      const roster = node('div', '', 'student-grid class-roster');
      run.players.forEach(player => {
        const pairItem = pairByMember.get(player.id);
        const partnerId = pairItem?.members.find(memberId => memberId !== player.id);
        const partner = partnerId ? playersById.get(partnerId) : null;
        const pairing = pairItem?.status === 'complete' ? '두 역할 완료' : !pairItem || pairItem.members.length < 2 ? '짝 대기' : (partner?.name || '짝') + ' · 역할 ' + (pairItem.round + 1) + ' / 2';
        const tile = node('article', '', 'student-tile class-student');
        tile.append(node('strong', player.name));
        tile.append(node('p', (player.online ? '온라인' : '연결 끊김') + ' · ' + pairing, 'fineprint'));
        if (player.help) tile.append(button('도움 요청 확인', async () => classroomControl('ack-help', { studentId: player.id })));
        roster.append(tile);
      });
      const rosterHeading = node('h3', '학생 상태 (' + run.players.length + '명)');
      operations.append(rosterHeading, roster);
      target.append(operations);

      // Teacher demo control panel
      const demoBox = node('div', '', 'process-card demo-card');
      demoBox.append(node('span', '교사 월드 시연 (공유 아바타)', 'eyebrow'));
      const demo = run.teacherDemo;
      if (!demo || !demo.active) {
        demoBox.append(node('p', '교사가 월드를 직접 걸으며 학생들에게 도로, 교량, 지형을 실시간으로 시연할 수 있습니다. (학생 자리 및 과제 불침범)'));
        demoBox.append(button('교사 시연 시작', async () => {
          await classroomControl('demo_start');
          notice('교사 시연을 시작했습니다. 방향키나 WASD, 화면 버튼으로 이동하세요.');
        }));
      } else {
        demoBox.append(node('p', '선생님 아바타(보라색)가 월드에 표시 중입니다. 방향키나 WASD, 아래 화면 버튼으로 이동할 수 있습니다.'));
        const dRow = node('div', '', 'row wrap');
        dRow.append(button('시작점으로 복귀', async () => {
          await classroomControl('demo_reset');
          notice('시연 아바타를 시작점으로 복귀시켰습니다.');
        }));
        const stopBtn = button('시연 종료', async () => {
          await classroomControl('demo_stop');
          notice('교사 시연을 종료했습니다.');
        });
        stopBtn.classList.add('danger');
        dRow.append(stopBtn);
        demoBox.append(dRow);

        // On-screen D-pad buttons
        const dpad = node('div', '', 'demo-dpad');
        const sendStep = (dx, dz) => {
          teacherDemoSeq++;
          api.request('control', { method: 'POST', data: { classId, runId: state.run.id, action: 'demo_move', dx, dz, seq: teacherDemoSeq } })
            .then(refresh)
            .catch(err => notice(window.EduMessages.explain(err,{role:actorRole()}), true));
        };
        dpad.append(button('▲ 북쪽', () => sendStep(0, -1)));
        const lrRow = node('div', '', 'row wrap');
        lrRow.append(button('◀ 서쪽', () => sendStep(-1, 0)));
        lrRow.append(button('▶ 동쪽', () => sendStep(1, 0)));
        dpad.append(lrRow);
        dpad.append(button('▼ 남쪽', () => sendStep(0, 1)));
        demoBox.append(dpad);
      }
      target.append(demoBox);

      // Teacher terrain process control panel
      const procBox = node('div', '', 'process-card');
      procBox.append(node('span', '지형 발달 과정 수업', 'eyebrow'));
      if (!run.process) {
        const procs = run.processLessons || run.lesson.processLessons || [];
        if (procs.length) {
          procBox.append(node('h2', '지형 과정 관찰 선택'));
          const selRow = node('div', '', 'row wrap');
          const select = document.createElement('select');
          procs.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.id;
            opt.textContent = p.title;
            select.append(opt);
          });
          selRow.append(select);
          selRow.append(button('과정 수업 시작', async () => {
            await api.request('control', { method: 'POST', data: { classId, runId: run.id, action: 'process_start', processId: select.value } });
            await refresh();
          }));
          procBox.append(selRow);
        } else {
          procBox.append(node('p', '수업에 등록된 지형 과정이 없습니다.'));
        }
      } else {
        const p = run.process;
        procBox.append(node('h2', p.title));
        const stepIdx = p.stepIndex || 0;
        const stepCount = p.stepCount || 3;
        procBox.append(node('span', '진행: ' + (stepIdx + 1) + ' / ' + stepCount + '단계 · ' + (p.step?.title || ''), 'tag'));
        if (p.step?.guide) procBox.append(node('p', p.step.guide, 'guide'));
        if (p.step?.at) procBox.append(node('p', stepPlace(run, p.step.at) + ' 앞에서 답하는 단계입니다. 학생들이 그곳까지 걸어갈 수 있습니다.', 'fineprint'));
        if (p.step?.question) procBox.append(node('p', '질문: ' + p.step.question, 'question'));

        const stepBtns = node('div', '', 'row wrap');
        const prevBtn = button('← 이전 단계', async () => {
          await api.request('control', { method: 'POST', data: { classId, runId: run.id, action: 'process_step', stepIndex: stepIdx - 1 } });
          await refresh();
        });
        prevBtn.disabled = stepIdx <= 0;
        const nextBtn = button('다음 단계 →', async () => {
          await api.request('control', { method: 'POST', data: { classId, runId: run.id, action: 'process_step', stepIndex: stepIdx + 1 } });
          await refresh();
        });
        nextBtn.disabled = stepIdx >= stepCount - 1;
        const endBtn = button('과정 종료', async () => {
          await api.request('control', { method: 'POST', data: { classId, runId: run.id, action: 'process_end' } });
          await refresh();
        });
        endBtn.classList.add('danger');
        stepBtns.append(prevBtn, nextBtn, endBtn);
        procBox.append(stepBtns);

        const responses = (run.processResponses || []).filter(r => r.processId === p.processId && r.stepId === p.step?.id);
        procBox.append(node('h3', '학생 제출 현황 (' + responses.length + ' / ' + run.players.length + '명)'));
        if (responses.length) {
          const list = node('div', '', 'process-responses');
          responses.forEach(r => {
            const item = node('div', '', 'process-response-item');
            item.append(node('strong', r.studentName + ': '));
            item.append(document.createTextNode(r.answer));
            list.append(item);
          });
          procBox.append(list);
        }
      }
      target.append(procBox);
      // answers to the questions of objects in rooms (step 5), newest first
      const objectAnswers = [...(run.objectResponses || [])].sort((a, b) => b.submittedAt - a.submittedAt);
      if (objectAnswers.length) {
        const box = node('div', '', 'process-card object-answers');
        box.append(node('span', '실내 물건 질문', 'eyebrow'), node('h2', '학생 답 ' + objectAnswers.length + '개'));
        const list = node('div', '', 'process-responses');
        for (const r of objectAnswers) {
          const item = node('div', '', 'process-response-item');
          item.append(node('strong', r.studentName + ' · ' + (window.EduSpaces?.bySpace(run.lesson, r.space)?.spec.name || '건물') + ' · ' + r.title + ': '), document.createTextNode(r.answer));
          list.append(item);
        }
        box.append(list);
        target.append(box);
      }
      // conversations with people in rooms (step 6): what each student chose or wrote, newest first
      const talkAnswers = [...(run.talkResponses || [])].reverse().slice(0, 60);
      if (talkAnswers.length) {
        const box = node('div', '', 'process-card talk-answers');
        box.append(node('span', '인물 대화', 'eyebrow'), node('h2', '학생 대화 ' + (run.talkResponses || []).length + '개'));
        const list = node('div', '', 'process-responses');
        for (const r of talkAnswers) {
          const item = node('div', '', 'process-response-item' + (r.mark ? ' mark-' + r.mark : ''));
          item.append(node('strong', r.studentName + ' → ' + r.name + ': '), document.createTextNode('“' + r.said + '” — ' + (r.choice !== undefined ? r.choice : '(적음) ' + r.answer) + (r.mark === 'good' ? ' ✓' : r.mark === 'retry' ? ' ↺' : '')));
          list.append(item);
        }
        box.append(list);
        target.append(box);
      }
      return;
    }

    // Student view when terrain process is active
    if (run.process) {
      const p = run.process;
      const card = node('div', '', 'process-card');
      card.append(node('span', '지형 과정 관찰 수업', 'eyebrow'));
      card.append(node('h2', p.title + ' · ' + (p.step?.title || '')));
      if (p.step?.guide) card.append(node('p', p.step.guide, 'guide'));
      if (p.step?.at) card.append(node('p', stepPlace(run, p.step.at) + ' 앞에 가서 살펴보고 답해요.', 'tag'));
      if (p.step?.question) card.append(node('p', p.step.question, 'question'));

      const myResp = run.myProcessResponse;
      const textarea = document.createElement('textarea');
      textarea.placeholder = '화면의 3D 지형 변화를 관찰하고 질문에 대한 답변이나 관찰 내용을 작성하세요.';
      textarea.maxLength = 500;
      if (myResp?.answer) textarea.value = myResp.answer;
      card.append(textarea);

      const submitBtn = button(myResp ? '답변 다시 제출' : '답변 제출', async () => {
        const textVal = textarea.value.trim();
        if (!textVal) throw Error('답변을 입력해 주세요.');
        await command('process_answer', { processId: p.processId, stepId: p.step.id, answer: textVal });
        notice('답변이 선생님에게 제출되었습니다.');
        await refresh();
      });
      submitBtn.classList.add('primary');
      card.append(submitBtn);

      if (myResp) {
        card.append(node('p', '✓ 답변 제출 완료', 'tag'));
      }
      target.append(card);
      return;
    }

    // Normal student pair flow
    if (pair.role === 'waiting') {
      target.append(node('p', '짝을 기다리고 있어요. 선생님에게 짝 배정을 확인해 달라고 요청하세요.'));
      return;
    }
    if (pair.status === 'complete') {
      target.append(node('h2', '두 역할 모두 마쳤어요!'), node('p', '친구와 서로 어떻게 설명했는지 이야기해 보세요.'));
      return;
    }
    target.append(node('span', pair.role === 'navigator' ? '안내 담당 · 친구에게 설명하기' : '움직이기·만들기 담당 · 설명을 따라 하기', 'tag'));
    if (pair.role === 'navigator') {
      const privateBox = node('div', '', 'private-task');
      privateBox.append(node('h3', '내게만 보이는 안내 자료'), node('p', pair.task.prompt));
      if (pair.task.target) privateBox.append(node('p', pair.kind === 'program' ? '목표: ' + (pair.task.target.x < 0 ? '서쪽' : '동쪽') + ' 한 블록' : '목적지: ' + pair.task.target.name));
      target.append(privateBox);
      const choices = node('div', '', 'choice-grid');
      if (pair.kind === 'route') {
        if (pair.phase === 'checkpoint') target.append(node('p', '친구가 먼저 공원에 도착하도록 알려 주세요. 공원에 도착하면 방향을 선택할 수 있어요.'));
        else for (const [choice, label] of [['left', 'Turn left at the park.'], ['right', 'Turn right at the park.'], ['straight', 'Go straight ahead.'], ['back', 'Go back.']]) choices.append(button(label, () => command('guide', { choice })));
      } else if (pair.kind === 'facility') {
        for (const place of run.lesson.landmarks) choices.append(button(place.name, () => command('guide', { choice: place.id })));
      } else if (pair.kind === 'voxels') {
        target.append(node('p', '색칠된 칸이 목표 모양입니다. 각 층의 행·열을 설명하거나 칸을 눌러 친구에게 힌트를 보내세요.'));
        cells(target, pair.task.targetVoxels, false);
      } else if (pair.kind === 'foodweb') {
        target.append(node('p', '먹이가 되는 생물 → 먹는 생물 순서로 설명해요.'));
        for (const edge of pair.task.edges) choices.append(button(edge.replace('>', ' → '), () => command('guide', { choice: edge })));
      } else if (pair.kind === 'program') {
        for (const [choice, label] of [['left', '왼쪽으로 회전'], ['right', '오른쪽으로 회전'], ['forward', '한 블록 앞으로'], ['west', '서쪽 모이는 곳'], ['east', '동쪽 모이는 곳']]) choices.append(button(label, () => command('guide', { choice })));
      }
      target.append(choices);
    } else {
      if (pair.kind === 'route' || pair.kind === 'facility') {
        target.append(node('p', pair.phase === 'checkpoint' ? '먼저 북쪽 공원 표시까지 이동해요.' : pair.phase === 'guide' ? '짝이 보내는 안내를 기다려요.' : '짝의 안내를 읽고 목적지 입구로 이동해요.'), node('p', '방향키 · WASD 또는 화면 방향 버튼을 사용합니다.'));
      } else if (pair.kind === 'voxels') {
        target.append(node('p', '친구의 설명을 듣고 각 층의 칸을 눌러 쌓기나무를 만들어요.'));
        cells(target, pair.work, true);
        target.append(button('모양 확인하기', () => command('submit')));
      } else if (pair.kind === 'foodweb') {
        target.append(node('p', '먹이가 되는 생물에서 먹는 생물로 화살표를 이어 주세요.'));
        const choices = node('div', '', 'edge-list');
        for (const from of pair.nodes) for (const to of pair.nodes) if (from !== to) {
          const edge = from + '>' + to, item = button(from + ' → ' + to, async () => {
            const work = state.run.pair.work.includes(edge) ? state.run.pair.work.filter(v => v !== edge) : [...state.run.pair.work, edge];
            await command('work', { work });
            await refresh();
          });
          item.classList.toggle('selected', pair.work.includes(edge));
          choices.append(item);
        }
        target.append(choices, button('먹이 관계 확인하기', () => command('submit')));
      } else if (pair.kind === 'program') {
        target.append(node('p', '처음에는 북쪽을 봅니다. 회전과 이동 블록을 이어 프로그램을 만들어요. 지나갈 수 없는 길은 피해서 가요.'));
        const strip = node('div', localProgram.map(v => ({ left: '↶', right: '↷', forward: '↑' }[v])).join('  ') || '명령을 추가하세요.', 'program-strip');
        target.append(strip);
        const choices = node('div', '', 'row wrap');
        for (const [choice, label] of [['left', '↶ 왼쪽'], ['right', '↷ 오른쪽'], ['forward', '↑ 한 블록']]) choices.append(button(label, () => {
          if (localProgram.length < 24) localProgram.push(choice);
          renderTask();
        }));
        choices.append(button('하나 지우기', () => { localProgram.pop(); renderTask(); }));
        target.append(choices, button('프로그램 실행', () => command('submit', { commands: localProgram })));
      }
    }
  }

  function translate(message) {
    if (message.startsWith('cell:')) {
      const [x, y, z] = message.slice(5).split(',').map(Number);
      return (y + 1) + '층 ' + (x + 1) + '열 ' + (z + 1) + '행을 확인해 주세요.';
    }
    return ({ west: '서쪽 모이는 곳으로 가요.', east: '동쪽 모이는 곳으로 가요.', left: '왼쪽으로 돌아요.', right: '오른쪽으로 돌아요.', forward: '한 블록 앞으로 가요.', north: '북쪽으로 가요.', south: '남쪽으로 가요.' }[message]) || message.replace('>', ' → ');
  }

    let caveViewMode = 'surface';
    let caveStation = 0;
    let caveLayerOn = false;
    function attachViewMode() {
      // View-only state: the server snapshot is never modified, and surface
      // movement/mission judgment stay on the server regardless of the camera.
      if (!state.run) return;
      state.run.viewMode = caveViewMode;
      state.run.caveStation = caveStation;
      state.run.layers = { sea: true, cave: caveLayerOn };
    }
    function updateCaveControls() {
      const lesson = state.run?.lesson;
      const hasCave = lesson?.schema === 2 && (lesson.features || []).some(f => f.type === 'line' && f.kind === 'cave');
      $('#cave-view').hidden = !hasCave;
      $('#cave-exit').hidden = !hasCave || caveViewMode !== 'cave';
      $('#cave-prev').hidden = !hasCave || caveViewMode !== 'cave';
      $('#cave-next').hidden = !hasCave || caveViewMode !== 'cave';
      $('#cave-hint').hidden = !hasCave || caveViewMode !== 'cave';
      if (hasCave && caveViewMode === 'cave') {
        const count = view ? view.caveStationCount() : 0;
        $('#cave-hint').textContent = `땅속 장소 ${count ? (caveStation % count) + 1 : 0} / ${count} · 땅속 길을 따라 보는 화면이에요. '땅 위로'를 누르면 이동 수업을 계속해요.`;
      }
    }

  function updateFollowTeacherButton() {
    const btn = $('#follow-teacher');
    if (!btn) return;
    const demoActive = Boolean(state?.run?.teacherDemo?.active && state?.actor.role === 'student');
    btn.hidden = !demoActive;
    if (demoActive) {
      btn.textContent = view?.followTeacher ? '선생님 따라보기 해제' : '선생님 따라보기';
      btn.classList.toggle('primary', Boolean(view?.followTeacher));
    }
  }


  let teacherDemoKeys = { KeyW: false, KeyA: false, KeyS: false, KeyD: false, ArrowUp: false, ArrowDown: false, ArrowLeft: false, ArrowRight: false };
  let teacherDemoSeq = 0, teacherDemoBusy = false, walkPausedUntil = 0;
  let teacherDemoInterval = null;
  let teacherDemoPingInterval = null;

  function syncTeacherDemoLoop() {
    const isTeacher = state?.actor?.role === 'teacher';
    const active = Boolean(isTeacher && state?.run?.teacherDemo?.active);
    if (active && !teacherDemoInterval) {
      teacherDemoInterval = setInterval(() => {
        if (!state?.run?.teacherDemo?.active) return;
        let dz = (teacherDemoKeys.KeyS || teacherDemoKeys.ArrowDown ? 1 : 0) - (teacherDemoKeys.KeyW || teacherDemoKeys.ArrowUp ? 1 : 0);
        let dx = (teacherDemoKeys.KeyD || teacherDemoKeys.ArrowRight ? 1 : 0) - (teacherDemoKeys.KeyA || teacherDemoKeys.ArrowLeft ? 1 : 0);
        if ((dx || dz) && view?.moveVector) { const [mx, mz] = view.moveVector(dx, dz), n = Math.hypot(mx, mz) || 1; dx = Math.abs(mx / n) > .38 ? Math.sign(mx) : 0; dz = Math.abs(mz / n) > .38 ? Math.sign(mz) : 0; }
        // one demo step in flight at a time (like a student's moves); a refused step pauses briefly
        if ((dx !== 0 || dz !== 0) && !teacherDemoBusy && Date.now() >= walkPausedUntil) {
          teacherDemoSeq++;
          teacherDemoBusy = true;
          api.request('control', { method: 'POST', data: { classId, runId: state.run.id, action: 'demo_move', dx, dz, seq: teacherDemoSeq } })
            .catch(error => { if (error.code === 'RATE_LIMIT') { walkPausedUntil = Date.now() + 1500; notice(window.EduMessages.explain(error, { role: 'teacher' })); } })
            .finally(() => { teacherDemoBusy = false; });
        }
      }, 90);
      teacherDemoPingInterval = setInterval(() => {
        if (!state?.run?.teacherDemo?.active) return;
        api.request('control', { method: 'POST', data: { classId, runId: state.run.id, action: 'demo_ping' } })
          .catch(() => {});
      }, 4000);
    } else if (!active && teacherDemoInterval) {
      clearInterval(teacherDemoInterval);
      teacherDemoInterval = null;
      clearInterval(teacherDemoPingInterval);
      teacherDemoPingInterval = null;
      Object.keys(teacherDemoKeys).forEach(k => { teacherDemoKeys[k] = false; });
    }
  }

  window.addEventListener('keydown', event => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return;
    if (event.code in teacherDemoKeys && state?.actor?.role === 'teacher' && state?.run?.teacherDemo?.active) {
      teacherDemoKeys[event.code] = true;
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', event => {
    if (event.code in teacherDemoKeys) {
      teacherDemoKeys[event.code] = false;
    }
  });
  window.addEventListener('blur', () => {
    Object.keys(teacherDemoKeys).forEach(k => { teacherDemoKeys[k] = false; });
  });
  function receive(value) {
    syncTeacherDemoLoop();
    blocked = false;
    const old = state;
    state = value;
    if (value?.actor?.role) api.role = value.actor.role;
    lastState = Date.now();
    // The rows of the models this lesson places come with the lesson (no catalog download).
    if (state.run?.assetRows && state.run.assetRows !== old?.run?.assetRows) {
      try { window.EduAssets.registerRows(state.run.assetRows); } catch (error) { console.warn('EduWorld asset rows', error); }
    }
    setConnection('연결됨', false);
    // The 3D town. A device that cannot draw it (no WebGL, a GPU the browser blocks) or a lesson the scene cannot
    // build must not stop the lesson: the task panel and the partner's messages still work, so say so and go on.
    if (!viewFailed) {
      try {
        if (!view) view = new window.EduWorldView($('#room-scene'), {
          onAssetError: () => notice('일부 모형을 불러오지 못해 상자로 보여 줘요. 수업은 그대로 할 수 있어요.'),
          onContextChange: ok => notice(ok ? '화면을 다시 그렸어요.' : '화면을 다시 그리는 중이에요. 잠시 기다려 주세요.'),
          onInteriorError: (profileId, message) => { entryControls?.update(); notice(message + ' "밖으로 복귀"를 누르면 마을로 돌아가요.'); },
          onSlow: () => { view?.setLow(true); $('#low-quality').setAttribute('aria-pressed', 'true'); notice('화면이 느려서 가벼운 화면으로 바꿨어요. 아래 "가벼운 화면"으로 되돌릴 수 있어요.'); },
        });
        if (view && !view.modeSet) {
          view.modeSet = true;
          view.setViewMode(state.actor.role === 'teacher' ? 'top' : 'shoulder');
          if (window.EduMinimap) { view.minimap = new window.EduMinimap($('#minimap')); $('#minimap').hidden = false; document.querySelector('.room')?.classList.add('has-minimap'); }
          updateViewButtons();
        }
        attachViewMode();
        view.update(state);
      } catch (error) {
        console.warn('EduWorld 3D view', error);
        viewFailed = true;
        try { view?.dispose(); } catch { /* already broken */ }
        view = null;
        $('#room-scene').hidden = true;
        const note = node('p', '이 기기에서는 3D 화면을 보여 줄 수 없어요. 과제 안내와 짝의 메시지로 함께 할 수 있어요. 선생님께 알려 주세요.', 'no-3d');
        note.setAttribute('role', 'status');
        $('#room-scene').after(note);
      }
    }
    updateCaveControls();
    updateFollowTeacherButton();
    $('#room-name').textContent = state.actor.name;
    const pair = state.run?.pair;
    $('#role-badge').textContent = state.actor.role === 'teacher' ? '교사 관찰실' : state.run?.mode==='explore'?'자유 탐험':pair?.role === 'navigator' ? '안내 담당' : pair?.role === 'runner' ? '움직이기·만들기 담당' : pair?.role === 'complete' ? '완료' : '짝 기다리는 중';
    $('#teacher-link').hidden = state.actor.role !== 'teacher';
    $('#help').hidden = state.actor.role === 'teacher';
    setText($('#pair-message'), state.run?.mode==='explore'?'준비된 건물의 문 앞에서 출입할 수 있어요.':pair?.message ? translate(pair.message) : '짝이 보낸 안내가 여기에 표시됩니다.');
    setText($('#round-label'), state.run?.mode==='explore'?'건물 출입 체험 · 1층':pair ? (state.actor.role === 'teacher' ? '역할 교대 ' + Math.min(pair.round + 1, 2) + ' / 2 · ' + (state.run.practice ? '검수 전 연습 수업' : '검수 판본') : '두 번 중 ' + Math.min(pair.round + 1, 2) + '번째 차례') : '');
    const next = JSON.stringify([
      state.run?.id,
      state.run?.status,
      state.run?.frozen,
      // (pair.seq rises with every accepted move and the demo position with every demo step: neither changes the
      // panel, so they stay out, or the panel would be rebuilt up to 10 times a second while someone walks)
      pair ? { ...pair, seq: undefined } : pair,
      state.actor.role,
      state.run?.completedRounds,
      state.run?.mode==='explore'?state.run.players.map(p=>[p.id,p.spaceId,p.spaceEpoch,p.online,p.help]):null,
      state.run?.process,
      state.run?.myProcessResponse,
      state.run?.processResponses?.length,
      state.actor.role === 'teacher' ? state.run?.players?.map(player => [player.id, player.online, player.help]) : null,
      state.actor.role === 'teacher' ? state.run?.pairs?.map(pairItem => [pairItem.id, pairItem.members, pairItem.round, pairItem.status, pairItem.phase]) : null,
      Boolean(state.run?.teacherDemo?.active)
    ]);
    if (next !== signature) {
      if (old?.run?.id !== state.run?.id || old?.run?.pair?.round !== pair?.round) localProgram = [];
      if (old?.run?.pair?.role !== pair?.role) clear();
      signature = next;
      renderTask();
    }
    if (pair) seq = Math.max(seq, pair.seq);
    if(state.run?.mode==='explore'||state.run?.spaces){if(state.run.mode==='explore')seq=Math.max(seq,state.run.selfSequence||0);const mine=state.run.players.find(p=>p.id===state.actor.id),before=old?.run?.players?.find(p=>p.id===state.actor.id);if(mine?.spaceEpoch!==before?.spaceEpoch)clear();if(before&&mine&&(mine.spaceId||'outdoor')!==(before.spaceId||'outdoor'))fadeScene();}
    entryControls?.update();
    const frozen = state.run?.frozen && state.actor.role === 'student';
    setBanner(frozen || blocked);
    if (frozen) clear();
  }

  async function refresh() { receive(await api.request('state?' + new URLSearchParams({ classId, tabId: api.tabId }))); }

  async function classroomControl(action, data = {}) {
    if (!state?.run) throw Error('진행 중인 수업이 없습니다.');
    await api.request('control', { method: 'POST', data: { classId, runId: state.run.id, action, ...data } });
    await refresh();
  }

  // The live stream retries by itself (1, 2, 4, 8 s). A refusal that comes as an HTTP error (the gateway's session ended,
  // the server is gone) never says why, so after a minute without a connection the screen offers to enter again.
  let offlineSince = 0, offlineTimer = null;
  function offline() {
    live = false;
    clear();
    setConnection('재연결 중', true);
    if (!offlineSince) offlineSince = Date.now();
    clearTimeout(offlineTimer);
    offlineTimer = setTimeout(() => {
      if (live || blocked) return;
      $('#pause-title').textContent = '연결이 잘 안 돼요';
      $('#pause-copy').textContent = '계속 다시 연결하고 있어요. 오래 걸리면 "다시 입장"을 누르거나 선생님께 알려 주세요.';
      $('#reconnect').hidden = false;
      setBanner(true);
    }, Math.max(0, 60000 - (Date.now() - offlineSince)));
  }

  function block(value) {
    clear();
    if (value.error === 'CONNECT_REQUIRED') {
      api.request('connect', { method: 'POST', data: { tabId: api.tabId, recover: true } }).then(subscribe).catch(error => block({ error: error.code || 'SESSION_ENDED' }));
      return;
    }
    live = false;
    stream?.close();
    blocked = true;
    $('#pause-title').textContent = value.error === 'TAB_REPLACED' ? '다른 창에서 들어왔어요' : value.error === 'RUN_REPLACED' ? '선생님이 방을 다시 열었어요' : ['SESSION_ENDED', 'SESSION_EXPIRED', 'CLASS_FORBIDDEN'].includes(value.error) ? '수업에서 나왔어요' : '다시 들어와 주세요';
    $('#pause-copy').textContent = window.EduMessages.explain(value.error, { role: 'student' });
    $('#reconnect').hidden = false;
    $('#pause-help').hidden = true;
    setBanner(true);
  }

  // One stream for this screen. While it is open there is no polling: the server pushes changes.
  function online() {
    live = true;
    offlineSince = 0;
    clearTimeout(offlineTimer);
    if (!blocked && $('#pause-title').textContent === '연결이 잘 안 돼요') {
      $('#pause-title').textContent = '선생님이 잠시 멈췄어요.';
      $('#pause-copy').textContent = '다음 안내를 기다려 주세요.';
      $('#reconnect').hidden = true;
      setBanner(state?.run?.frozen && state.actor.role === 'student');
    }
  }
  function subscribe() {
    stream?.close();
    stream = api.events(classId, { onState: value => { online(); receive(value); }, onBlocked: block, onOpen: online, onDrop: offline });
  }

  document.querySelectorAll('[data-vector]').forEach(element => {
    const vector = element.dataset.vector.split(',').map(Number), keyId = 'key:' + element.dataset.vector;
    let fromPointer = false, clickSeq = 0;
    element.addEventListener('pointerdown', event => {
      event.preventDefault();
      fromPointer = true;
      element.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, vector);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) element.addEventListener(type, event => {
      pointers.delete(event.pointerId);
      if (type === 'pointercancel') fromPointer = false;
    });
    // Keyboard: Enter or Space held on the focused button keeps moving, like a held arrow key.
    element.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      pointers.set(keyId, vector);
    });
    element.addEventListener('keyup', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      pointers.delete(keyId);
    });
    element.addEventListener('blur', () => pointers.delete(keyId));
    // A click with no pointer press before it (a switch device, assistive technology): move for 0.3 seconds.
    element.addEventListener('click', () => {
      if (fromPointer) { fromPointer = false; return; }
      const id = 'click:' + element.dataset.vector + ':' + (++clickSeq);
      pointers.set(id, vector);
      setTimeout(() => pointers.delete(id), 300);
    });
  });

  window.addEventListener('keydown', event => {
    // Arrow keys and WASD move even when a button has the focus; typing places keep them for themselves.
    const typing = event.target?.closest?.('input,textarea,select,[contenteditable="true"],[contenteditable=""],[role="textbox"]');
    if (vectors[event.code] && !typing && !event.altKey && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
      keys.add(event.code);
    }
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', clear);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear();
    else if (!live && stream) subscribe();
  });

  setInterval(async () => {
    const pair = state?.run?.pair;
    if (state?.actor?.role !== 'student' || busy || blocked || document.hidden || !live || Date.now() < walkPausedUntil || state?.run?.status !== 'running' || state.run.frozen || (state.run?.process && !state.run.process.step?.at) || entryControls?.busy || (state.run.mode!=='explore'&&(pair?.role !== 'runner' || pair.kind === 'program'))) return;
    let x = 0, z = 0;
    keys.forEach(key => { x += vectors[key][0]; z += vectors[key][1]; });
    pointers.forEach(v => { x += v[0]; z += v[1]; });
    if ((x || z) && view?.moveVector) [x, z] = view.moveVector(x, z); // (seen from a character: ↑ is the way it looks)
    entryControls?.walk(x, z); // (walking into a door goes in)
    if (!x && !z) return;
    const norm = Math.max(1, Math.hypot(x, z));
    busy = true;
    try {
      await command('move', { x: x / norm, z: z / norm, seq: ++seq,...(state.run.mode==='explore'||state.run.spaces?{spaceEpoch:state.run.players.find(p=>p.id===state.actor.id)?.spaceEpoch||0}:{}) });
    } catch (error) {
      if (['TAB_REPLACED', 'SESSION_EXPIRED', 'RUN_REPLACED'].includes(error.code)) block({ error: error.code });
      else if (error.code === 'RATE_LIMIT') { walkPausedUntil = Date.now() + 1500; notice(window.EduMessages.explain(error,{role:actorRole()})); }
      // (SPACE_STALE: a step sent just as the student went in, out, or up or down the stairs: the next one has the new epoch)
      else if (!['ROUND_STALE', 'CLASS_FROZEN', 'SPACE_STALE'].includes(error.code)) notice(window.EduMessages.explain(error,{role:actorRole()}));
    } finally {
      busy = false;
    }
  }, 100);

  $('#task-toggle').addEventListener('click', () => { taskCollapsed = !taskCollapsed; applyTaskCollapse(); });

  // Dragging the picture turns the camera, but the arrows still follow the map's north: say so once.
  let rotateHinted = false;
  {
    const canvas = $('#room-scene'), drags = new Map();
    canvas.addEventListener('pointerdown', event => drags.set(event.pointerId, [event.clientX, event.clientY]));
    canvas.addEventListener('pointermove', event => {
      const start = drags.get(event.pointerId);
      if (!start || rotateHinted || state?.actor?.role === 'teacher' || view?.viewMode?.() !== 'top') return;
      if (Math.hypot(event.clientX - start[0], event.clientY - start[1]) < 24) return;
      rotateHinted = true;
      notice("화면을 돌려도 ↑는 지도의 북쪽이에요. '처음 화면으로'를 누르면 돌아와요.");
    });
    for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, event => drags.delete(event.pointerId));
  }

  for (const name of ['#help', '#pause-help']) $(name).addEventListener('click', () => command('help').then(() => notice('선생님에게 도움 요청을 보냈어요.')).catch(error => notice(window.EduMessages.explain(error,{role:actorRole()}))));
  $('#cave-view').addEventListener('click', () => { caveViewMode = 'cave'; caveStation = 0; caveLayerOn = true; attachViewMode(); view?.update(state); updateCaveControls(); });
  $('#cave-exit').addEventListener('click', () => { caveViewMode = 'surface'; caveLayerOn = false; attachViewMode(); view?.update(state); updateCaveControls(); });
  $('#cave-prev').addEventListener('click', () => { caveStation -= 1; attachViewMode(); view?.update(state); updateCaveControls(); });
  $('#cave-next').addEventListener('click', () => { caveStation += 1; attachViewMode(); view?.update(state); updateCaveControls(); });
  $('#follow-teacher')?.addEventListener('click', () => {
    if (view) {
      view.followTeacher = !view.followTeacher;
      updateFollowTeacherButton();
      renderTask();
    }
  });
  $('#reset-camera').addEventListener('click', () => view?.resetCamera());
  // The camera's way of seeing (person-camera.js): over the shoulder or through the eyes; the teacher also from above.
  // Seen from a character, the arrows go the way the camera looks.
  function updateViewButtons() {
    const mode = view?.viewMode?.() || 'top', teacher = state?.actor?.role === 'teacher', person = mode !== 'top';
    document.querySelectorAll('[data-view]').forEach(b => { b.hidden = b.dataset.view === 'top' && !teacher; b.setAttribute('aria-pressed', String(b.dataset.view === mode)); });
    const labels = person ? ['앞으로 이동', '왼쪽으로 이동', '뒤로 이동', '오른쪽으로 이동'] : ['북쪽으로 이동', '서쪽으로 이동', '남쪽으로 이동', '동쪽으로 이동'];
    document.querySelectorAll('.room-controls [data-vector]').forEach((b, i) => b.setAttribute('aria-label', labels[i]));
    $('#reset-camera').title = person ? '캐릭터 뒤에서 보는 처음 시점으로 돌아가요. 이동은 보는 방향 기준이에요.' : '이동 방향은 지도 북쪽 기준입니다.';
  }
  document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
    if (!view) return;
    view.setViewMode(b.dataset.view);
    updateViewButtons();
    if (state?.actor?.role === 'teacher' && b.dataset.view !== 'top' && !view.personSubject()) notice("학생 칸의 '이 학생 시점'을 누르거나 시범 걷기를 켜면 그 시점으로 보여요.");
  }));
  $('#minimap').addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); $('#minimap').click(); } });
  $('#low-quality').addEventListener('click', () => {
    if (!view) return;
    const low = $('#low-quality').getAttribute('aria-pressed') !== 'true';
    view.setLow(low);
    $('#low-quality').setAttribute('aria-pressed', String(low));
    notice(low ? '가벼운 화면으로 바꿨어요.' : '기본 화질로 바꿨어요.');
  });
  $('#reconnect').addEventListener('click', () => location.reload());
  window.addEventListener('pagehide', () => { disposed = true; stream?.close(); entryControls?.dispose();view?.dispose(); });

  window.EduWorldRoom = Object.freeze({ metrics: () => (view ? view.metrics() : null), state: () => state, live: () => live });

  (async () => {
    const me = await api.request('me');
    classId = me.actor.classId;
    await api.request('connect', { method: 'POST', data: { tabId: api.tabId } });
    subscribe();
  })().catch(error => {
    notice(window.EduMessages.explain(error, { role: 'student' }));
    setConnection('입장 확인 필요', true);
    $('#task-body').replaceChildren(node('h1', '다시 입장해 주세요.'), node('p', window.EduMessages.explain(error, { role: 'student' })), Object.assign(document.createElement('button'), { type: 'button', textContent: '다시 불러오기', onclick: () => location.reload() }));
  });
})();
