(() => {
 'use strict';
 // Requests to this game server. Behind the ThinkGrow gateway: addresses come from TgClient.url (the
 // gateway's long path prefix), no cookies, no custom headers (the gateway passes only a few standard
 // ones), the caller is known from the gateway. The tab id travels in the body or the query instead.
 const TG=window.TgClient,messages=window.EduMessages.messages,tabId=crypto.randomUUID?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 async function request(route,{method='GET',data}={}){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);let response;
  try{
   response=await TG.fetch('api/'+route,{signal:controller.signal,method,headers:data!==undefined?{'Content-Type':'application/json'}:{},...(data!==undefined?{body:JSON.stringify(data)}:{})});
   let value;try{value=await response.json();}catch{value={};}
   if(!response.ok){const error=Error((typeof value.message==='string'&&value.message)||window.EduMessages.explain(value.error,{role:window.TgClient?.me?.role||EduApi.role}));error.code=value.error;error.status=response.status;if(Array.isArray(value.assetIds))error.assetIds=value.assetIds;throw error;}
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
 const EduApi=window.EduApi={request,events,download,applyDelta,tabId,messages,role:undefined};
})();
