(() => {
 'use strict';const $=s=>document.querySelector(s),api=window.EduApi,Lessons=window.EduLessons,Core=window.EduWorldCore;
 // The teacher of this class comes from the gateway: no login, no class codes. The class is the
 // gateway's class; its lessons stay when the room is reopened, the runs start again.
 let record=null,draft=Lessons.defaultLesson(),classes=[],library=[],runState=null,noticeTimer,classId=null,stream=null,streamLive=false,renderTimer=null;
 let dirty=false,discardArmed=null; // (unsaved edits, see markDirty below)
 const editor=new window.EduMapEditor($('#map-editor'),{lesson:draft,onNotice:notice,onChange:(value,info={})=>{draft=value;markDirty(true);$('#lesson-seed').value=draft.seed;if(info.fork){record=null;$('#lesson-title').value=draft.title;$('#reviewed').checked=false;$('#lesson-version').textContent='아직 저장하지 않은 새 지형 수업';$('#worksheet').hidden=true;}}});
 window.EduEditorMenu?.attach($('#map-editor'),editor);window.EduEditor3D?.attach($('#map-editor'),editor);
 function notice(value,error=false){clearTimeout(noticeTimer);$('#notice').textContent=value;$('#notice').classList.toggle('error',error);$('#notice').hidden=false;noticeTimer=setTimeout(()=>$('#notice').hidden=true,error?10000:4500);}
 const safe=fn=>async event=>{try{await fn(event);}catch(error){notice(window.EduMessages.explain(error,{role:'teacher'}),true);}};
 function options(select,rows,current,placeholder){select.replaceChildren();if(placeholder){const option=document.createElement('option');option.value='';option.textContent=placeholder;select.append(option);}for(const row of rows){const option=document.createElement('option');option.value=row.id;option.textContent=row.title;select.append(option);}if(rows.some(r=>r.id===current))select.value=current;}
 // A lesson record from the server carries the catalog rows of the models it places.
 function useRecord(value){if(value?.assetRows)window.EduAssets.registerRows(value.assetRows);return value;}
 function readDraft(){
  draft.title=$('#lesson-title').value;draft.subject=$('#subject').value;draft.seed=Core.parseSeed($('#lesson-seed').value.trim());
  draft.curriculum={grades:$('#grades').value.split(',').map(Number),standardCode:$('#standard-code').value.trim(),source:$('#source-url').value.trim(),reviewed:$('#reviewed').checked,notes:$('#review-notes').value};
  return Lessons.validateDraft(draft);
 }
 function fill({keepHistory=false}={}){
  $('#lesson-title').value=draft.title;$('#subject').value=draft.subject;$('#lesson-seed').value=draft.seed;
  $('#grades').value=draft.curriculum.grades[0]<5?'3,4':'5,6';$('#standard-code').value=draft.curriculum.standardCode;$('#source-url').value=draft.curriculum.source;$('#reviewed').checked=draft.curriculum.reviewed;$('#review-notes').value=draft.curriculum.notes;
  $('#lesson-version').textContent=record?'저장 버전 '+record.version+' · 판본 '+record.revisions.length+'개':'아직 저장하지 않은 수업';candidates();
  // a lesson taken from the sharing names who shared it (text only: another teacher wrote the name)
  const origin=record?.sharedFrom;$('#lesson-origin').hidden=!origin;$('#lesson-origin').textContent=origin?origin.authorName+' 선생님의 나눔에서 가져옴':'';
  $('#worksheet').hidden=!record;editor.setLesson(draft,{keepHistory});
 }
 function candidates(){const target=$('#map-candidates');target.replaceChildren();const base=draft.seed;for(const offset of [0,17,101]){const seed=(base+offset)>>>0,button=document.createElement('button');button.type='button';button.textContent='지도 '+seed;button.addEventListener('click',safe(async()=>editor.changeSeed(seed)));target.append(button);}}
 async function refresh(){
  [classes,library]=await Promise.all([api.request('classes'),api.request('lessons')]);
  library=library.map(row=>({...row,title:row.draft.title+(row.sharedFrom?' · 나눔에서 가져옴':'')}));const runLesson=$('#run-lesson').value||record?.id,selected=$('#library').value;
  options($('#run-class'),classes,classId);options($('#run-lesson'),library,runLesson);options($('#library'),library,record?.id||selected,'저장한 수업 선택');revisions();
 }
 // A run starts from a reviewed revision only (the server refuses a draft). The newest revision is chosen unless the
 // teacher picked another; without one the start button is off and the hint says what to do first.
 function revisions(latest=false){
  const selected=library.find(l=>l.id===$('#run-lesson').value),list=(selected?.revisions||[]).map(r=>({id:r.id,title:'판본 '+r.number})).reverse(),current=latest?'':$('#run-revision').value;
  options($('#run-revision'),list,current);if(list.length&&!list.some(r=>r.id===current))$('#run-revision').value=list[0].id;exploreOption();
  $('#run-revision').disabled=!list.length;$('#start-run').disabled=!(selected&&list.length);
  $('#run-hint').textContent=!library.length?'먼저 "수업 만들기"에서 수업을 저장하고 검수 판본을 만들어 주세요.':!selected?'시작할 수업을 골라 주세요.':!list.length?'이 수업에는 검수 판본이 없습니다. "수업 만들기" 화면 아래 "교육과정 검수와 판본"에서 검수 표시를 하고 "검수 판본 저장"을 눌러 주세요.':'가장 최근 판본('+list[0].title+')으로 시작합니다. 다른 판본을 고를 수도 있습니다.';
 }
 // Free exploration needs a building to enter or a walkable surface in the chosen revision (the server says which).
 // the two pair choices never name the same student
 function pairChoices(){const first=$('#pair-first'),second=$('#pair-second');if(first.value&&second.value===first.value){const other=[...second.options].find(o=>o.value&&o.value!==first.value);if(other)second.value=other.value;}}
 function exploreOption(){
  const selected=library.find(l=>l.id===$('#run-lesson').value),revision=selected?.revisions.find(r=>r.id===$('#run-revision').value),ready=Boolean(revision?.exploreReady),option=$('#run-mode').querySelector('option[value="explore"]');
  option.disabled=!ready;option.textContent=ready?'자유 탐험 · 건물 출입':'자유 탐험 · 건물 출입 (출입할 건물을 먼저 연결해 주세요)';if(!ready&&$('#run-mode').value==='explore')$('#run-mode').value='lesson';
 }
 // Saving over an edit made elsewhere (another window, a co-teacher): the first press says so, a second press within
 // 5 s saves these edits over the newest version.
 let conflictArmed=null;
 async function update(input){
  try{return await api.request('lessons/'+record.id+'/update',{method:'POST',data:{expectedVersion:record.version,lesson:input}});}
  catch(error){
   if(error.code!=='EDIT_CONFLICT')throw error;
   if(conflictArmed?.id===record.id&&Date.now()<conflictArmed.until){conflictArmed=null;const latest=await api.request('lessons/'+record.id);return api.request('lessons/'+record.id+'/update',{method:'POST',data:{expectedVersion:latest.version,lesson:input}});}
   conflictArmed={id:record.id,until:Date.now()+5000};
   throw Error('다른 창이나 다른 선생님이 이 수업을 먼저 저장했습니다. 내 편집으로 덮어쓰려면 5초 안에 "초안 저장"을 한 번 더 누르세요. 최신 저장본을 보려면 "불러오기"를 누르세요.');
  }
 }
 async function save(){const input=readDraft();record=useRecord(record?await update(input):await api.request('lessons',{method:'POST',data:input}));draft=Lessons.clone(record.draft);fill({keepHistory:true});markDirty(false);await refresh();notice('초안을 저장했습니다.');}
 function render(){
  const run=runState?.run;const roster=classes.find(c=>c.id===classId)?.students||[];
  // Pair assignment offers only students who can be paired (waiting for a partner first, then those who finished both
  // roles; the server refuses a pair in progress). The two choices start on two different students, and the button is
  // off with the reason when fewer than two can be paired.
  const pairOf=id=>run?.pairs.find(p=>p.members.includes(id)),waits=id=>{const p=pairOf(id);return !p||(p.status!=='complete'&&p.members.length<2);};
  const free=run?run.players.filter(p=>{const pair=pairOf(p.id);return !pair||pair.status==='complete'||pair.members.length<2;}).sort((a,b)=>Number(waits(b.id))-Number(waits(a.id))||a.name.localeCompare(b.name,'ko')):[];
  const pairRows=free.map(p=>({id:p.id,title:p.name+(waits(p.id)?' · 짝 기다림':' · 두 역할 마침')}));
  options($('#pair-first'),pairRows,$('#pair-first').value);options($('#pair-second'),pairRows,$('#pair-second').value);pairChoices();
  $('#assign-pair').disabled=pairRows.length<2;
  $('#pair-hint').textContent=pairRows.length<2?'짝을 기다리는 학생이나 두 역할을 마친 학생이 2명 이상이면 새 짝을 지어 줄 수 있어요.':'진행 중인 짝은 두 역할을 마친 뒤 바꿀 수 있어요. 홀수로 남은 학생도 여기서 짝을 지어 주세요.';
  $('#open-monitor').hidden=!run;if(run)$('#open-monitor').href='room.html';const target=$('#live-students');target.replaceChildren();
  if(!run){$('#live-summary').textContent='아직 시작한 수업이 없습니다. 학생 '+roster.length+'명이 들어와 있어요.'+(runState?.class?.turnedAway?' 정원 30명이 차서 들어오지 못한 학생이 '+runState.class.turnedAway+'명 있어요.':'');return;}
  // The class at a glance: who is connected, who asked for help (named), who waits for a partner, rounds done.
  // Students who asked for help come first, then those not connected. (The summary is a live region: it is only
  // written when it changes.)
  const players=run.players,names=Object.fromEntries(players.map(p=>[p.id,p.name])),helping=players.filter(p=>p.help);
  const waiting=run.mode==='explore'?[]:run.pairs.filter(p=>p.members.length<2&&p.status!=='complete').flatMap(p=>p.members);
  const summary=run.lesson.title+' · '+(run.status==='ended'?'종료':run.frozen?'일시 정지':'진행 중')+' · 접속 '+players.filter(p=>p.online).length+'/'+players.length+'명'+(helping.length?' · 도움 요청 '+helping.length+'명('+helping.map(p=>p.name).join(', ')+')':'')+(waiting.length?' · 짝 기다리는 학생 '+waiting.length+'명':'')+(run.mode==='explore'?'':' · 완료 '+run.completedRounds+'/'+run.totalRounds+'회')+(runState.class?.turnedAway?' · 정원 30명이 차서 들어오지 못한 학생 '+runState.class.turnedAway+'명':'');
  if($('#live-summary').textContent!==summary)$('#live-summary').textContent=summary;
  const ordered=[...players].sort((a,b)=>Number(Boolean(b.help))-Number(Boolean(a.help))||Number(Boolean(a.online))-Number(Boolean(b.online))||a.name.localeCompare(b.name,'ko'));
  for(const player of ordered){const tile=document.createElement('div');tile.className='student-tile'+(player.help?' needs-help':'');const title=document.createElement('strong');title.textContent=player.name;tile.append(title);
   if(player.help){const flag=document.createElement('span');flag.className='help-flag';flag.textContent='도움 요청';tile.append(flag);}
   const line=document.createElement('span'),pair=run.pairs.find(p=>p.members.includes(player.id)),partner=pair?.members.find(id=>id!==player.id);
   const role=pair?.status==='complete'?'완료':!pair||pair.members.length<2?'짝 기다리는 중':pair.members[pair.round%2]===player.id?'안내자':'이동자·제작자';
   line.textContent=(run.mode==='explore'?'자유 탐험 · '+player.locationName:role+(partner?' · 짝 '+(names[partner]||''):'')+(pair?.attempts?' · 다시 시도 '+pair.attempts+'번':''))+' · '+(player.online?'접속 중':'재접속 대기');tile.append(line);
   if(run.status==='running'){const gather=document.createElement('button');gather.textContent='이 학생 광장 이동';gather.addEventListener('click',safe(async()=>{await api.request('control',{method:'POST',data:{classId,runId:run.id,action:'teleport',studentId:player.id,x:0,z:0}});}));tile.append(gather);if(player.help){const help=document.createElement('button');help.textContent='도움 확인';help.addEventListener('click',safe(async()=>{await api.request('control',{method:'POST',data:{classId,runId:run.id,action:'ack-help',studentId:player.id}});}));tile.append(help);}}
   target.append(tile);
  }
 }
 // The run panel follows the live stream. While it is open nothing is polled; a change arrives as a
 // small delta. Positions change often but the panel shows none, so redrawing is limited to 2 per second.
 function schedule(){if(renderTimer)return;renderTimer=setTimeout(()=>{renderTimer=null;render();},500);}
 function receive(value){const before=runState;runState=value;if(!before||before.run?.id!==value.run?.id||before.run?.status!==value.run?.status)render();else schedule();}
 function subscribe(){stream?.close();stream=api.events(classId,{onState:value=>{streamLive=true;receive(value);},onOpen:()=>{streamLive=true;},onDrop:()=>{streamLive=false;$('#live-summary').textContent='연결이 끊겨 다시 연결하는 중입니다…';},onBlocked:value=>{streamLive=false;notice(api.messages[value.error]||value.error,true);}});}
 // One fresh read when asked (button) or after an action, and the roster for pair selection.
 async function live(){classes=await api.request('classes');runState=await api.request('state?'+new URLSearchParams({classId}));render();}
 async function enter(){
  const result=await api.request('me');if(result.actor.role!=='teacher')throw Error('교사로 입장해 주세요.');classId=result.actor.classId;
  $('#teacher-name').textContent=result.actor.name;await refresh();fill();subscribe();
 }
 document.querySelectorAll('[data-panel]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.studio-panel').forEach(panel=>panel.hidden=panel.id!==button.dataset.panel);document.querySelectorAll('[data-panel]').forEach(other=>other.classList.toggle('selected',other===button));if(button.dataset.panel==='run-panel')live().catch(e=>notice(e.message,true));}));
 $('#load-lesson').addEventListener('click',safe(async()=>{if(!$('#library').value||!mayDiscard('load'))return;record=useRecord(await api.request('lessons/'+$('#library').value));draft=Lessons.clone(record.draft);fill();markDirty(false);notice('최신 저장본을 불러왔습니다.');}));
 // Deleting a saved lesson takes two presses (dialogs are blocked in the sandbox): the first arms the button for 5 s.
 let deleteArmed=null;
 $('#delete-lesson').addEventListener('click',safe(async()=>{
  const id=$('#library').value,row=library.find(l=>l.id===id),button=$('#delete-lesson');if(!row)throw Error('삭제할 수업을 먼저 골라 주세요.');
  if(deleteArmed?.id!==id){clearTimeout(deleteArmed?.timer);deleteArmed={id,timer:setTimeout(()=>{deleteArmed=null;button.textContent='삭제';},5000)};button.textContent='한 번 더 누르면 삭제';notice('"'+row.draft.title+'" 수업과 판본을 모두 지웁니다. 지우려면 5초 안에 한 번 더 누르세요.');return;}
  clearTimeout(deleteArmed.timer);deleteArmed=null;button.textContent='삭제';
  await api.request('lessons/'+id+'/delete',{method:'POST',data:{expectedVersion:row.version}});
  const open=record?.id===id;if(open){record=null;fill({keepHistory:true});markDirty(true);}await refresh();
  notice(open?'수업을 삭제했습니다. 편집기의 내용은 저장하지 않은 초안으로 남아 있습니다.':'수업을 삭제했습니다.');
 }));
 $('#new-lesson').addEventListener('click',safe(async()=>{if(!mayDiscard('new'))return;draft=Lessons.defaultLesson($('#subject').value,Core.parseSeed($('#lesson-seed').value.trim()));record=null;fill();markDirty(false);notice('새 수업 초안을 만들었습니다.');}));
 $('#lesson-seed').addEventListener('change',safe(async()=>{editor.changeSeed(Core.parseSeed($('#lesson-seed').value.trim()));}));
 $('#save-lesson').addEventListener('click',safe(save));
 $('#publish-lesson').addEventListener('click',safe(async()=>{await save();record=useRecord(await api.request('lessons/'+record.id+'/publish',{method:'POST',data:{expectedVersion:record.version}}));draft=Lessons.clone(record.draft);fill({keepHistory:true});markDirty(false);await refresh();$('#run-lesson').value=record.id;revisions(true);notice('변하지 않는 수업 판본을 저장했습니다. "수업 운영"에서 이 판본으로 시작할 수 있습니다.');}));
 // The worksheet is downloaded as a file (opening it here would replace this screen and lose unsaved edits): the newest
 // revision when there is one, else the saved draft.
 $('#worksheet').addEventListener('click',safe(async()=>{if(!record)return;const revision=record.revisions.at(-1),query=new URLSearchParams({lessonId:record.id,...(revision?{revisionId:revision.id}:{})});const response=await TgClient.fetch('api/worksheet?'+query);if(!response.ok)throw Error('학습지를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.');// (an ASCII name: the sandboxed frame turns a download name with Korean letters into "download")
api.download('eduworld-worksheet-'+(revision?'r'+revision.number:'draft')+'.html',await response.text(),'text/html');notice((revision?'판본 '+revision.number:'저장한 초안')+' 학습지를 내려받았습니다. 파일을 열어 인쇄하세요.');}));
 // compact JSON: what was exported can always be imported again (the server checks the size)
 $('#export-lesson').addEventListener('click',safe(async()=>api.download('eduworld-lesson.json',JSON.stringify(readDraft()))));
 $('#import-lesson').addEventListener('change',safe(async event=>{const file=event.target.files[0];if(!file)return;event.target.value='';if(!mayDiscard('import'))return;if(file.size>1024*1024)throw Error('수업 파일이 너무 큽니다. 에듀월드에서 내보낸 JSON 파일인지 확인해 주세요.');let value;try{value=JSON.parse(await file.text());}catch{throw Error('수업 파일을 읽지 못했습니다. JSON 파일인지 확인해 주세요.');}const checked=useRecord(await api.request('lessons/check',{method:'POST',data:value}));draft=Lessons.validateDraft(checked.draft);record=null;fill();markDirty(true);notice('수업 파일을 불러왔습니다. 내용을 검토하고 검수 표시를 다시 한 뒤 초안 저장으로 보관하세요.');}));
 $('#run-lesson').addEventListener('change',()=>revisions(true));$('#run-revision').addEventListener('change',exploreOption);$('#pair-first').addEventListener('change',pairChoices);
 $('#start-run').addEventListener('click',safe(async()=>{await api.request('start',{method:'POST',data:{classId,lessonId:$('#run-lesson').value,revisionId:$('#run-revision').value||null,mode:$('#run-mode')?.value||'lesson'}});await live();notice('수업을 시작했습니다. 학생 화면이 바로 바뀝니다.');}));
 document.querySelectorAll('[data-control]').forEach(button=>button.addEventListener('click',safe(async()=>{if(!runState?.run)throw Error('진행 중인 수업을 선택해 주세요.');await api.request('control',{method:'POST',data:{classId,runId:runState.run.id,action:button.dataset.control}});})));
 $('#assign-pair').addEventListener('click',safe(async()=>{if(!runState?.run)throw Error('진행 중인 수업을 선택해 주세요.');await api.request('control',{method:'POST',data:{classId,runId:runState.run.id,action:'assign-pair',studentId:$('#pair-first').value,partnerId:$('#pair-second').value}});notice('대기·완료 학생으로 새 짝을 배정했습니다.');}));
 $('#refresh-run').addEventListener('click',safe(live));
 // The results file: rounds done, who played with whom (names), attempts, and the written answers of observation steps.
 $('#export-results').addEventListener('click',()=>{const run=runState?.run;if(!run)return;const names=Object.fromEntries(run.players.map(p=>[p.id,p.name]));api.download('eduworld-results.json',JSON.stringify({class:runState.class,title:run.lesson.title,runId:run.id,status:run.status,students:run.players.map(p=>({id:p.id,name:p.name})),pairs:run.pairs.map(p=>({members:p.members.map(id=>({id,name:names[id]||''})),round:p.round,status:p.status,attempts:p.attempts})),results:run.results,processResponses:run.processResponses||[],objectResponses:run.objectResponses||[],talkResponses:run.talkResponses||[]}));});
 // Polling only while the stream is down (the original polled every 1.5 s all the time).
 setInterval(()=>{if(!streamLive&&classId&&!$('#run-panel').hidden&&!document.hidden)live().catch(()=>{});},5000);
 // (src/share.js, the lesson sharing, uses the lesson list and opens a lesson in the editor)
 // Unsaved edits: a mark next to the version, and actions that would replace the editor's lesson (new, load, import,
 // open from the sharing, the 3D room) take a second press within 5 s while there are unsaved edits (no dialogs here).
 function markDirty(value){dirty=value;$('#lesson-dirty').hidden=!value;}
 function mayDiscard(key){if(!dirty)return true;if(discardArmed?.key===key&&Date.now()<discardArmed.until){discardArmed=null;return true;}discardArmed={key,until:Date.now()+5000};notice('저장하지 않은 변경이 있습니다. 버리고 계속하려면 5초 안에 한 번 더 누르세요. 남기려면 먼저 "초안 저장"을 누르세요.');return false;}
 for(const id of ['#lesson-title','#subject','#grades','#standard-code','#source-url','#review-notes','#reviewed'])$(id).addEventListener('input',()=>markDirty(true));
 $('#open-monitor').addEventListener('click',event=>{if(!mayDiscard('monitor'))event.preventDefault();});
 async function open(id){if(!mayDiscard('open:'+id))return;record=useRecord(await api.request('lessons/'+id));draft=Lessons.clone(record.draft);fill();markDirty(false);await refresh();document.querySelector('[data-panel="lesson-panel"]').click();}
 window.EduWorldTeacher=Object.freeze({mapEditor:()=>editor,state:()=>runState,live:()=>streamLive,lessons:()=>library.map(row=>Lessons.clone(row)),record:()=>record?Lessons.clone(record):null,refresh,open,notice});
 enter().catch(error=>notice(window.EduMessages.explain(error,{role:'teacher'}),true));
})();
