(() => {
 'use strict';
 // Requests to this game server. Behind the ThinkGrow gateway: addresses come from TgClient.url (the
 // gateway's long path prefix), no cookies, no custom headers (the gateway passes only a few standard
 // ones), the caller is known from the gateway. The tab id travels in the body or the query instead.
 const TG=window.TgClient,tabId=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const messages={SESSION_EXPIRED:'입장 시간이 끝났어요. 다시 입장해 주세요.',CLASS_FORBIDDEN:'이 학급에 접근할 수 없습니다.',LESSON_FORBIDDEN:'이 수업 자료에 접근할 수 없습니다.',EDIT_CONFLICT:'다른 창에서 먼저 저장했습니다. 현재 편집 내용은 보존했으니 내보내기 후 최신 판본을 불러오세요.',CURRICULUM_REVIEW_REQUIRED:'학년·성취기준·자료 출처를 검수한 뒤 판본을 저장해 주세요.',PUBLISHED_REVISION_REQUIRED:'검수한 판본을 선택해 주세요.',TAB_REPLACED:'다른 창에서 다시 입장했어요. 이 창에서는 새로고침 후 이어갈 수 있습니다.',RUN_STALE:'종료되었거나 다른 회차의 요청입니다.',CLASS_FROZEN:'선생님이 잠시 멈췄어요.',NEED_TWO_STUDENTS:'학생이 두 명 이상 입장해야 시작할 수 있습니다.',UNSAFE_ROUTE:'통행이 막힌 구간을 지나는 프로그램입니다.',PAIR_NOT_ACTIVE:'짝을 기다리거나 두 역할을 모두 마친 상태입니다.',NAVIGATOR_REQUIRED:'안내자만 보낼 수 있는 요청입니다.',RUNNER_REQUIRED:'이동자·제작자만 할 수 있는 요청입니다.',ROUND_STALE:'역할이 바뀌었습니다. 현재 역할로 다시 진행해 주세요.',PAIR_BUSY:'진행 중인 짝은 두 역할을 마친 뒤 변경할 수 있습니다.',PAIR_SELECTION_INVALID:'서로 다른 두 학생을 골라 주세요.',TEACHER_REQUIRED:'교사만 사용할 수 있는 기능입니다.',RUN_ALREADY_ACTIVE:'이 학급은 수업이 진행 중입니다. 기존 회차를 종료한 뒤 다시 시작해 주세요.',RATE_LIMIT:'요청이 잠시 많아졌어요. 잠시 후 다시 시도해 주세요.',STATE_WRITE_FAILED:'자료를 저장하지 못했습니다. 저장한 수업이나 지난 회차가 너무 많습니다.',CLASS_FULL:'이 학급에는 학생이 30명까지 들어올 수 있어요.',ASSET_UNKNOWN:'지금 자료 묶음에 없는 모델이 들어 있습니다.',LESSON_FORMAT_INVALID:'에듀월드 수업 나눔 형식이 아닙니다.',SOURCE_INVALID:'나눔 자료 번호가 올바르지 않습니다.',BODY_TOO_LARGE:'수업 자료가 너무 큽니다.',LESSON_LIMIT:'저장한 수업이 너무 많습니다. 쓰지 않는 수업을 정리해 주세요.'};
 async function request(route,{method='GET',data}={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);let response;
  try{
   response=await TG.fetch('api/'+route,{signal:controller.signal,method,headers:data!==undefined?{'Content-Type':'application/json'}:{},...(data!==undefined?{body:JSON.stringify(data)}:{})});
   let value;try{value=await response.json();}catch{value={};}
   if(!response.ok){const error=Error((typeof value.message==='string'&&value.message)||messages[value.error]||value.error||'요청을 처리하지 못했어요.');error.code=value.error;error.status=response.status;if(Array.isArray(value.assetIds))error.assetIds=value.assetIds;throw error;}
   return value;
  }catch(error){if(error.name==='AbortError')throw Error('응답이 늦어지고 있어요. 연결 상태를 확인한 뒤 다시 시도해 주세요.');if(error instanceof TypeError)throw Error('게임 서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');throw error;}
  finally{clearTimeout(timeout);}
 }
 // The live stream: a full state on every (re)connect, then `delta` events with only what changed
 // (server/stream.cjs). TgClient.sse reconnects by itself; `blocked` stops it for good.
 const DELETE={};
 function setPath(obj,path,value){
  if(!path.length)return value;
  const head=path[0],rest=path.slice(1),copy=Array.isArray(obj)?obj.slice():{...(obj||{})};
  if(!rest.length){if(value===DELETE){if(Array.isArray(copy))copy.splice(head,1);else delete copy[head];}else copy[head]=value;}
  else copy[head]=setPath(obj?obj[head]:undefined,rest,value);
  return copy;
 }
 function applyDelta(state,change){
  let next=state;
  for(const op of change.o||[])next=setPath(next,op[0],op.length>1?op[1]:DELETE);
  if(change.p&&change.p.length&&next?.run?.players){const players=next.run.players.slice();for(const [i,x,y,z,heading] of change.p)if(players[i])players[i]={...players[i],x,y,z,heading};next=setPath(next,['run','players'],players);}
  return next;
 }
 function events(classId,{onState,onBlocked,onOpen,onDrop}){
  const query=new URLSearchParams({classId,tabId});let state=null,stopped=false;
  const handle=TG.sse('api/events?'+query,{
   onopen:()=>{state=null;onOpen?.();},
   onmessage:event=>{try{state=JSON.parse(event.data);onState(state);}catch(error){console.warn('EduWorld state',error);}},
   on:{
    delta:event=>{if(!state)return;try{state=applyDelta(state,JSON.parse(event.data));onState(state);}catch(error){console.warn('EduWorld delta',error);}},
    blocked:event=>{stopped=true;handle.close();let value={error:'SESSION_ENDED'};try{value=JSON.parse(event.data);}catch{}onBlocked?.(value);}
   },
   onerror:()=>{state=null;if(!stopped)onDrop?.();}
  });
  return {close(){stopped=true;handle.close();}};
 }
 function download(filename,value,type='application/json'){const url=URL.createObjectURL(new Blob([typeof value==='string'?value:JSON.stringify(value,null,2)],{type}));const link=document.createElement('a');link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 Object.assign(messages,{INTERIORS_INVALID:'건물 출입 설정을 확인해 주세요.',INTERIORS_VERSION_INVALID:'지원하지 않는 건물 출입 버전입니다.',INTERIOR_ASSET_MISMATCH:'선택한 건물에 맞는 실내가 없습니다.',INTERIOR_ACCESS_INVALID:'접근 통로의 시작은 길 위, 마지막은 문 앞이어야 합니다.',INTERIOR_ACCESS_BLOCKED:'문까지의 통로가 물·경사·건물에 막혀 있습니다.',INTERIOR_NOT_READY:'출입 가능한 건물을 먼저 연결해 주세요.',SPACE_STALE:'위치가 바뀌었어요. 다시 시도해 주세요.',ENTRANCE_TOO_FAR:'문 앞으로 이동해 주세요.',ENTRY_EXPIRED:'진입 준비 시간이 지났어요. 다시 시도해 주세요.',EXIT_TOO_FAR:'출구 가까이로 이동해 주세요.',PROCESS_ACTIVE:'관찰 과정을 마친 뒤 이동해 주세요.',RUN_MODE_INVALID:'수업 진행 방식을 확인해 주세요.'});
 window.EduApi={request,events,download,applyDelta,tabId,messages};
})();
