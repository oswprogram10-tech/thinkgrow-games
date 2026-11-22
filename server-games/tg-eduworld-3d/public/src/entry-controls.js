(() => {
 'use strict';const S=window.EduSpaces;
 const explain={ENTRANCE_TOO_FAR:'문 앞의 접근 통로에서 다시 시도해 주세요.',INTERIOR_NOT_READY:'이 건물의 실내를 아직 준비하고 있어요.',SPACE_STALE:'위치가 바뀌었습니다. 현재 위치에서 다시 시도해 주세요.',ENTRY_EXPIRED:'진입 준비 시간이 지났습니다. 다시 시도해 주세요.',EXIT_TOO_FAR:'출구 가까이에서 나가기를 눌러 주세요.',CLASS_FROZEN:'선생님이 잠시 멈췄어요.',INTERIOR_ACCESS_BLOCKED:'길에서 문까지 안전한 통로를 찾지 못했습니다. 건물 위치나 회전을 조정해 주세요.',INTERIOR_ENTRANCE_INVALID:'입구 좌표가 건물 범위를 벗어났습니다. 건물 중심을 기준으로 좌표와 방향을 확인해 주세요.',INTERIORS_INVALID:'이 지도에 저장할 출입 연결 수와 형식을 확인해 주세요.',INTERIOR_ASSET_MISMATCH:'이 건물에 맞는 체험 실내가 없습니다.'};
 // where buildings are entered: explore runs; and lesson runs of maps with buildings, for the student who walks
 // the task (the teacher sees them all)
 // a process holds the students where they are, except a step done in front of an object in a room (step.at)
 const held=run=>Boolean(run?.process)&&!run.process.step?.at;
 const spaceRun=state=>state?.run?.mode==='explore'||Boolean(state?.run?.spaces)&&(state.actor.role==='teacher'||state.run.pair?.role==='runner');
 class EntryControls{
  constructor(root,{getState,getView,send,refresh=async()=>{},onTransition=()=>{},onError=()=>{}}){
   this.root=root;this.getState=getState;this.getView=getView;this.send=send;this.refresh=refresh;this.onTransition=onTransition;this.onError=onError;this.busy=false;this.closed=false;
   root.classList.add('entry-controls');root.innerHTML='<span data-entry="location" role="status" aria-live="polite"></span><button type="button" data-entry="action" hidden>들어가기</button><button type="button" data-entry="inspect" hidden>살펴보기 · E</button><button type="button" data-entry="stairs-up" hidden>위층으로</button><button type="button" data-entry="stairs-down" hidden>아래층으로</button><button type="button" data-entry="return" hidden>입구로 돌아가기</button><button type="button" data-entry="cancel" hidden>진입 취소</button><button type="button" data-entry="rescue" hidden>밖으로 복귀</button><label data-entry="observe-label" hidden>관찰 공간<select data-entry="observe" aria-label="관찰할 건물"></select></label><span data-entry="hint" class="fineprint" role="status"></span>';
   this.$=name=>root.querySelector('[data-entry="'+name+'"]');
   this.$('action').addEventListener('click',()=>this.activate());
   this.$('inspect').addEventListener('click',()=>{const near=S.nearObject(this.getState()?.run?.lesson,this.actor());if(near)this.look(near);});
   this.$('return').addEventListener('click',()=>this.command('return_to_entry'));
   for(const way of ['up','down'])this.$('stairs-'+way).addEventListener('click',()=>{const s=this.stairs();if(s?.[way])this.command('floor_change',{to:s[way]});});
   this.$('rescue').addEventListener('click',()=>this.command('space_rescue'));
   this.$('cancel').addEventListener('click',()=>{this.cancelled=true;this.rejectLoad?.(Error('ENTRY_CANCELLED'));this.$('hint').textContent='진입을 취소하고 있어요.';});
   this.$('observe').addEventListener('change',()=>{const view=getView();if(view){const [space,floor]=this.$('observe').value.split('|');view.observedSpace=space;view.observedFloor=floor||'floor-01';view.update(getState());}this.update();});
   this.key=event=>{if(event.code==='KeyE'&&!event.repeat&&!root.hidden&&!this.card&&!event.target?.closest?.('input,textarea,select,button,a,[contenteditable="true"]')){event.preventDefault();this.activate();}};
   window.addEventListener('keydown',this.key);this.update();
  }
  // Walking: pushing into a door from in front of it goes in, as E does. Inside, walking out through the exit
  // goes out, but only after the student has walked away from it once (the room's start point is by the
  // exit), and after going out, walking in again waits until the keys are let go of or turned away from the
  // door. `x, z`: the student's own movement keys this moment (0, 0 when none).
  walk(x,z){
   const state=this.getState(),a=this.actor(),length=Math.hypot(x,z);
   if(length<.5){this.entryArmed=true;return;}
   if(!a||this.busy||this.closed||!spaceRun(state)||state.actor.role!=='student'||state.run.frozen||state.run.status!=='running'||held(state.run)||Date.now()<(this.walkPause||0))return;
   const dx=x/length,dz=z/length;
   if((a.spaceId||'outdoor')==='outdoor'){
    const entry=S.nearest(state.run.lesson,a),into=entry?-(dx*entry.outward.x+dz*entry.outward.z):0;
    if(into<.3)this.entryArmed=true;
    else if(into>.7&&this.entryArmed!==false){this.exitArmed=false;this.activate();}
    return;
   }
   const r=S.bySpace(state.run.lesson,a.spaceId);if(!r)return;
   // the stairs (step 8): walking on to the back of them goes to the next floor (up, or down from the top one), once
   // the student has been off them; they come out at the front of the stairs
   const s=this.stairs();if(!s)this.stairsArmed=true;
   else if(this.stairsArmed!==false&&dz<-.7&&a.z<s.z-s.depth*.1){this.stairsArmed=false;this.command('floor_change',{to:s.up||s.down});return;}
   if(S.levelOf(a.floorId)!=='1')return;
   const distance=Math.hypot(a.x-r.profile.exit.x,a.z-r.profile.exit.z);
   if(distance>r.profile.exitRadius+.35)this.exitArmed=true;
   else if(this.exitArmed&&distance<=r.profile.exitRadius&&dz>.7){this.exitArmed=false;this.entryArmed=false;this.command('exit');}
  }
  actor(){const state=this.getState();return state?.run?.players?.find(p=>p.id===state.actor.id);}
  // the stairs the student is on (null: none): their floor's, with where they go
  stairs(){const state=this.getState(),a=this.actor(),r=a&&S.bySpace(state?.run?.lesson,a.spaceId),s=r&&S.floorProfile(r,a.floorId).stairs;return s&&Math.abs(a.x-s.x)<=s.width/2+.3&&Math.abs(a.z-s.z)<=s.depth/2+.3?s:null;}
  async command(action,extra={}){if(this.busy||this.closed)return;this.busy=true;this.onTransition();try{const a=this.actor();await this.send(action,{spaceEpoch:a?.spaceEpoch||0,...extra});await this.refresh();if(action==='exit'||action==='space_rescue')this.entryArmed=false;if(action==='floor_change')this.$('hint').textContent=S.levelOf(this.actor()?.floorId)==='1'?'출구 가까이에서 나가기를 누르면 밖으로 돌아갑니다.':'계단으로 1층에 가면 밖으로 나갈 수 있어요.';}catch(e){this.error(e);}finally{this.busy=false;this.walkPause=Date.now()+1000;this.update();this.onTransition();}}
  error(e){if(e.message==='ENTRY_CANCELLED')return;const text=explain[e.code||e.message]||window.EduMessages.explain(e,{role:(a=>a?a.role:'teacher')(this.getState()?.actor)});this.$('hint').textContent=text;this.onError(text);}
  async activate(){
   const state=this.getState(),a=this.actor();if(this.busy||this.closed||!spaceRun(state)||state.actor.role!=='student'||!a||state.run.frozen||state.run.status!=='running'||held(state.run))return;
   if((a.spaceId||'outdoor')!=='outdoor'){const r=S.bySpace(state.run.lesson,a.spaceId),s=this.stairs();if(s){await this.command('floor_change',{to:s.up||s.down});return;}if(r&&S.levelOf(a.floorId)==='1'&&Math.hypot(a.x-r.profile.exit.x,a.z-r.profile.exit.z)<=r.profile.exitRadius){await this.command('exit');return;}const near=S.nearObject(state.run.lesson,a);if(near)await this.look(near);return;}
   const entry=S.nearest(state.run.lesson,a);if(!entry)return;
   this.busy=true;this.cancelled=false;this.onTransition();this.$('hint').textContent='실내를 준비하고 있어요.';this.update();
   let token=null,timer;
   const epoch=a.spaceEpoch||0,runId=state.run.id;
   try{
    const result=await this.send('enter_prepare',{instanceId:entry.asset.id,spaceEpoch:epoch});token=result.token;
    if(this.cancelled)throw Error('ENTRY_CANCELLED');
    const cancelled=new Promise((_,reject)=>{this.rejectLoad=reject;});
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('실내 불러오기가 늦어지고 있어요. 다시 시도해 주세요.')),10000);});
    await Promise.race([this.getView().prepareInterior(entry.profile.id===result.profileId?entry.profile:result.profileId),cancelled,timeout]);
    const current=this.getState();if(this.cancelled||this.closed||current.run?.id!==runId||current.run.frozen||current.run.status!=='running'||(this.actor()?.spaceEpoch||0)!==epoch)throw Error('ENTRY_CANCELLED');
    await this.send('enter_commit',{token,spaceEpoch:epoch});token=null;await this.refresh();this.$('hint').textContent='출구 가까이에서 나가기를 누르면 밖으로 돌아갑니다.';
   }catch(e){this.error(e);if(token){try{await this.send('enter_cancel',{token,spaceEpoch:epoch});}catch{}}}
   finally{clearTimeout(timer);this.rejectLoad=null;this.busy=false;this.walkPause=Date.now()+1000;this.exitArmed=false;this.onTransition();if(!this.closed)this.update();}
  }
  update(){
   const state=this.getState(),run=state?.run;this.root.hidden=!run||!spaceRun(state);if(this.root.hidden)return;
   const teacher=state.actor.role==='teacher',a=this.actor(),inside=a&&(a.spaceId||'outdoor')!=='outdoor';
   if(this.busy&&(run.frozen||run.status!=='running')){this.cancelled=true;this.rejectLoad?.(Error('ENTRY_CANCELLED'));}
   this.$('observe-label').hidden=!teacher;
   if(teacher){const options=[{id:'outdoor',name:'마을 밖'},...S.bindingList(run.lesson).map(b=>S.resolve(run.lesson,b.instanceId)).filter(Boolean).flatMap(r=>r.levels.length>1?[...r.levels].reverse().map(level=>({id:r.spaceId+'|'+S.floorIdOf(level),name:r.spec.name+' · '+S.levelName(level)})):[{id:r.spaceId,name:r.spec.name}])],signature=JSON.stringify(options);
    if(this.options!==signature){const value=this.$('observe').value;this.$('observe').replaceChildren(...options.map(o=>{const item=document.createElement('option');item.value=o.id;item.textContent=o.name;return item;}));if(options.some(o=>o.id===value))this.$('observe').value=value;else{const view=this.getView();if(view?.observedSpace){view.observedSpace=options[0].id;view.observedFloor='floor-01';}} /* (a building or floor taken away) */this.options=signature;}
    this.$('location').textContent='교사 관찰';this.$('action').hidden=true;this.$('return').hidden=true;return;
   }
   this.$('location').textContent=a?.locationName||(inside?'건물 안 · 1층':'마을 밖');
   const entry=inside?S.bySpace(run.lesson,a.spaceId):S.nearest(run.lesson,a||{}),exitReady=inside&&entry&&S.levelOf(a.floorId)==='1'&&Math.hypot(a.x-entry.profile.exit.x,a.z-entry.profile.exit.z)<=entry.profile.exitRadius;
   this.$('action').hidden=!entry||inside&&!exitReady;this.$('action').textContent=inside?'나가기 · E':'들어가기 · E';
   this.$('action').disabled=this.busy||run.frozen||run.status!=='running'||held(run);
   const near=inside?S.nearObject(run.lesson,a):null;this.$('inspect').hidden=!near;if(near)this.$('inspect').textContent=(near.kind==='talk'?'말 걸기 · ':'살펴보기 · ')+near.title+(exitReady?'':' · E');this.$('inspect').disabled=this.busy||run.frozen||run.status!=='running'||held(run);
   if(this.card&&(!inside||a.spaceId!==this.card.space||!S.objectIn(run.lesson,this.card.space,this.card.id)||S.objectDistance(S.objectIn(run.lesson,this.card.space,this.card.id),a)>S.REACH+.5))this.closeCard();
   const s=inside?this.stairs():null;for(const way of ['up','down']){const b=this.$('stairs-'+way);b.hidden=!s?.[way];if(s?.[way])b.textContent=(way==='up'?'↑ ':'↓ ')+S.levelName(s[way])+'으로'+((way==='up'||!s.up)?' · E':'');b.disabled=this.busy||run.frozen||run.status!=='running'||held(run);}
   this.$('return').hidden=!inside;this.$('return').disabled=this.busy||run.frozen||run.status!=='running';
   this.$('cancel').hidden=!this.busy||inside;
   this.$('rescue').hidden=!(inside&&entry&&this.getView()?.interiorError(entry.profile.id));
   this.$('rescue').disabled=run.frozen||run.status!=='running';
  }
  // the object's card: its words come from the server (near it only); its question takes an answer for the teacher
  look(near){return near.kind==='talk'?this.talk(near.id):this.inspect(near.id);}
  // talking with a person: the server sends the node the student is at; `step` answers it ({node, choice} or {node, answer})
  async talk(objectId,step={}){
   // one step at a time (a double click sends one); an answer whose card was closed meanwhile is not shown
   if(this.closed||this.talking)return;const a=this.actor(),ticket=this.cardTicket||0,answering=step.node!==undefined;
   if(answering&&this.card)for(const b of this.card.node.querySelectorAll('.talk-body button,.talk-body textarea'))b.disabled=true;
   this.talking=true;
   try{const result=await this.send('talk',{objectId,spaceEpoch:a?.spaceEpoch||0,...step});if(this.closed||answering&&(ticket!==(this.cardTicket||0)||!this.card))return;this.showTalk(result);this.update();}
   catch(e){this.error(e);if(this.card)for(const b of this.card.node.querySelectorAll('.talk-body button,.talk-body textarea'))b.disabled=false;}
   finally{this.talking=false;}
  }
  showTalk({person,node}){
   if(!this.card||this.card.id!==person.id||this.card.space!==person.space||this.card.kind!=='talk'){
    this.closeCard();const card=document.createElement('section');card.className='object-card talk-card';card.setAttribute('role','dialog');card.setAttribute('aria-label',person.name+'와(과) 대화');
    const head=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.textContent=person.name;close.type='button';close.textContent='대화 끝내기';close.addEventListener('click',()=>this.closeCard());head.append(title,close);
    const body=document.createElement('div');body.className='talk-body';card.append(head,body);
    this.escape=event=>{if(event.code==='Escape'&&this.card){event.preventDefault();this.closeCard();}};window.addEventListener('keydown',this.escape);
    (this.root.parentElement||document.body).append(card);this.card={id:person.id,space:person.space,node:card,kind:'talk',body};
    const a=this.actor();if(a)this.getView?.()?.faceInterior?.(person.id,a);
   }
   const body=this.card.body,said=document.createElement('p');said.className='talk-said';body.replaceChildren(said);
   if(!node){said.textContent='대화가 끝났어요.';const again=document.createElement('button');again.type='button';again.textContent='처음부터 다시';again.addEventListener('click',()=>this.talk(person.id));body.append(again);again.focus();return;}
   said.textContent=node.text;
   if(node.choices){const list=document.createElement('div');list.className='talk-choices';node.choices.forEach((text,i)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>this.talk(person.id,{node:node.id,choice:i}));list.append(b);});body.append(list);list.querySelector('button')?.focus();return;}
   const q=document.createElement('p');q.className='question';q.textContent=node.write.prompt;const box=document.createElement('textarea');box.maxLength=200;box.setAttribute('aria-label',node.write.prompt);
   const send=document.createElement('button');send.type='button';send.className='primary';send.textContent='보내기';send.addEventListener('click',()=>{const value=box.value.trim();if(!value){status.textContent='말을 적어 주세요.';return;}this.talk(person.id,{node:node.id,answer:value});});
   const status=document.createElement('p');status.className='fineprint';status.setAttribute('role','status');body.append(q,box,send,status);box.focus();
  }
  async inspect(objectId,answer){
   if(this.closed)return;const a=this.actor(),data={objectId,spaceEpoch:a?.spaceEpoch||0,...(answer!==undefined?{answer}:{})};
   try{const result=await this.send('inspect',data);if(this.closed)return;this.showCard(result.object,result.answer,answer!==undefined);this.update();}catch(e){this.error(e);}
  }
  showCard(object,answer,sent){
   if(!this.card||this.card.id!==object.id||this.card.space!==object.space){
    this.closeCard();const card=document.createElement('section');card.className='object-card';card.setAttribute('role','dialog');card.setAttribute('aria-label',object.title);
    const head=document.createElement('header'),title=document.createElement('h2'),close=document.createElement('button');title.textContent=object.title;close.type='button';close.textContent='닫기';close.addEventListener('click',()=>this.closeCard());head.append(title,close);card.append(head);
    if(object.text){const text=document.createElement('p');text.textContent=object.text;card.append(text);}
    if(object.question){const q=document.createElement('p');q.className='question';q.textContent=object.question;const box=document.createElement('textarea');box.maxLength=500;box.placeholder='답을 적어 보세요.';box.setAttribute('aria-label',object.question);
     const submit=document.createElement('button');submit.type='button';submit.className='primary';submit.textContent='답 보내기';submit.addEventListener('click',()=>{const value=box.value.trim();if(!value){this.cardStatus('답을 적어 주세요.');return;}this.inspect(object.id,value);});
     const status=document.createElement('p');status.className='fineprint';status.setAttribute('role','status');card.append(q,box,submit,status);this.cardParts={box,status,submit};}
    this.escape=event=>{if(event.code==='Escape'&&this.card){event.preventDefault();this.closeCard();}};window.addEventListener('keydown',this.escape);
    (this.root.parentElement||document.body).append(card);this.card={id:object.id,space:object.space,node:card};card.querySelector('textarea,button')?.focus();
   }
   if(this.cardParts){if(answer&&!this.cardParts.box.value)this.cardParts.box.value=answer;this.cardParts.submit.textContent=answer?'답 다시 보내기':'답 보내기';if(sent)this.cardStatus('답을 선생님께 보냈어요.');else if(answer)this.cardStatus('보낸 답이 있어요. 고쳐서 다시 보낼 수 있어요.');}
  }
  cardStatus(text){if(this.cardParts)this.cardParts.status.textContent=text;}
  closeCard(){if(!this.card)return;this.cardTicket=(this.cardTicket||0)+1;if(this.card.kind==='talk')this.getView?.()?.faceInterior?.(this.card.id,null);this.card.node.remove();this.card=null;this.cardParts=null;window.removeEventListener('keydown',this.escape);this.getView?.()?.canvas?.focus?.();}
  dispose(){this.closeCard();this.closed=true;this.cancelled=true;this.rejectLoad?.(Error('ENTRY_CANCELLED'));window.removeEventListener('keydown',this.key);}
 }
 window.EduEntryControls=EntryControls;
 window.EduEntryMessages=explain;
})();
