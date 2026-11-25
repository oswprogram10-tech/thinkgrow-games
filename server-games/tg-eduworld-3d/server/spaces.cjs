'use strict';
const crypto=require('node:crypto'),S=require('../public/src/spaces.js'),L=require('../public/src/lessons.js'),C=require('../public/src/core.js');
const need=(v,c)=>{if(!v){const e=Error(c);e.status=409;throw e;}};
function reset(model,run,a,point={x:0,z:0}){a.spaceId='outdoor';a.floorId='ground';a.spaceEpoch=(a.spaceEpoch||0)+1;a.x=point.x;a.z=point.z;a.y=L.heightAt(run.lesson,a.x,a.z);delete a.pendingEntry;model.moves.delete(run.id+':'+a.id);}
function recover(model,run,a){if(!a.spaceId||a.spaceId==='outdoor')return;const entry=S.bySpace(run.lesson,a.spaceId);if(!entry){reset(model,run,a);model.dirty=true;return;}
 // (a floor taken away from the building: back to the way in)
 if(!entry.levels.includes(S.levelOf(a.floorId))){Object.assign(a,S.spawn(entry.profile));a.floorId='floor-01';a.spaceEpoch=(a.spaceEpoch||0)+1;delete a.pendingEntry;model.moves.delete(run.id+':'+a.id);model.dirty=true;}}
function command(model,run,actor,input){
 const a=run.actors[actor.id];need(a,'STUDENT_NOT_FOUND');recover(model,run,a);
 need(input.action==='help'||!run.frozen,'CLASS_FROZEN');need(input.action==='help'||!run.process||Boolean(run.process.step?.at),'PROCESS_ACTIVE'); // (a step done in front of an object: students walk there)
 const world=L.worldFor(run.lesson),epoch=a.spaceEpoch||0;
 if(input.action==='help'){a.help=true;return{ok:true};}
 need(Number.isInteger(input.spaceEpoch)&&input.spaceEpoch===epoch,'SPACE_STALE');
 if(input.action==='enter_prepare'){
  need((a.spaceId||'outdoor')==='outdoor','ALREADY_INSIDE');
  const entry=S.resolve(run.lesson,input.instanceId);need(entry,'INTERIOR_NOT_READY');
  need(S.nearest(run.lesson,a)?.asset.id===entry.asset.id&&S.outdoorWalkable(run.lesson,world,a.x,a.z),'ENTRANCE_TOO_FAR');
  const token=crypto.randomBytes(18).toString('base64url');a.pendingEntry={token,instanceId:entry.asset.id,epoch,expires:model.now()+12000};
  return {ok:true,token,profileId:entry.profile.id,expires:a.pendingEntry.expires};
 }
 if(input.action==='enter_cancel'){if(!input.token||a.pendingEntry?.token===input.token)delete a.pendingEntry;return{ok:true};}
 if(input.action==='enter_commit'){
  const p=a.pendingEntry;need(p&&p.token===input.token&&p.epoch===epoch&&p.expires>model.now(),'ENTRY_EXPIRED');
  const entry=S.resolve(run.lesson,p.instanceId);need(entry&&S.nearest(run.lesson,a)?.asset.id===entry.asset.id,'ENTRANCE_TOO_FAR');
  const peers=Object.values(run.actors).filter(other=>other.id!==a.id&&other.spaceId===entry.spaceId&&S.levelOf(other.floorId)==='1').length;
  const point=S.spawn(entry.profile,peers);a.spaceId=entry.spaceId;a.floorId='floor-01';a.spaceEpoch=epoch+1;Object.assign(a,point);a.heading=Math.PI;delete a.pendingEntry;model.moves.delete(run.id+':'+a.id);
  return {ok:true,spaceId:a.spaceId,spaceEpoch:a.spaceEpoch};
 }
 if(['exit','return_to_entry','space_rescue'].includes(input.action)){
  const entry=S.bySpace(run.lesson,a.spaceId);need(entry,'NOT_INSIDE');
  if(input.action==='return_to_entry'){Object.assign(a,S.spawn(entry.profile));a.floorId='floor-01';a.spaceEpoch++;delete a.pendingEntry;model.moves.delete(run.id+':'+a.id);}
  else {need(input.action==='space_rescue'||S.levelOf(a.floorId)==='1'&&Math.hypot(a.x-entry.profile.exit.x,a.z-entry.profile.exit.z)<=entry.profile.exitRadius,'EXIT_TOO_FAR');const point=S.safeOutside(run.lesson,world,entry);reset(model,run,a,point);}
  return{ok:true,spaceId:a.spaceId,spaceEpoch:a.spaceEpoch};
 }
 // looking at an object (step 5): only near it, in its room; its words go to this student only. With `answer`,
 // the student's answer to its question is kept for the teacher (the last one counts)
 if(input.action==='inspect'){
  need((a.spaceId||'outdoor')!=='outdoor','NOT_INSIDE');
  const o=S.objectIn(run.lesson,a.spaceId,input.objectId);need(o&&!o.talk&&o.floor===S.floorIdOf(S.levelOf(a.floorId)),'OBJECT_NOT_FOUND');need(S.objectDistance(o,a)<=S.REACH,'OBJECT_TOO_FAR');
  const key=a.id+':'+a.spaceId+':'+o.id;
  if(input.answer!==undefined){
   need(typeof input.answer==='string'&&o.question,'ANSWER_INVALID');const answer=input.answer.trim().slice(0,500);need(answer,'ANSWER_INVALID');
   if(!run.objectResponses)run.objectResponses={};
   run.objectResponses[key]={studentId:a.id,studentName:a.name,space:a.spaceId,objectId:o.id,title:o.title,question:o.question,answer,submittedAt:model.now()};
  }
  return{ok:true,object:{id:o.id,space:o.space,title:o.title,text:o.text||'',question:o.question||''},answer:run.objectResponses?.[key]?.answer??null};
 }
 // talking with a person (step 6): near them, in their room. The server keeps where each student is in the
 // conversation and sends only the node they are at; a choice or a written line is taken only for that node,
 // and kept for the teacher. With no node: the conversation starts again
 if(input.action==='talk'){
  need((a.spaceId||'outdoor')!=='outdoor','NOT_INSIDE');
  const o=S.objectIn(run.lesson,a.spaceId,input.objectId);need(o?.talk&&o.floor===S.floorIdOf(S.levelOf(a.floorId)),'OBJECT_NOT_FOUND');need(S.objectDistance(o,a)<=S.REACH,'OBJECT_TOO_FAR');
  if(!run.talks)run.talks={};const key=a.id+':'+a.spaceId+':'+o.id,talk=o.talk;
  // (starting a conversation: the student turns to the person and waves; `waves` counts them, and every screen that
  // sees it go up plays the wave once, avatars.js)
  if(input.node===undefined){run.talks[key]={node:talk.start};a.heading=Math.atan2(o.x-a.x,o.z-a.z);a.waves=(a.waves||0)+1;}
  else{
   const at=run.talks[key];need(at&&at.node&&input.node===at.node,'TALK_STALE');const node=talk.nodes.find(n=>n.id===at.node);need(node,'TALK_STALE');
   // (the last answer of each student to each node: as many as students x nodes, whatever one student repeats)
   const record=extra=>{if(!run.talkResponses||Array.isArray(run.talkResponses))run.talkResponses={};run.talkResponses[a.id+':'+a.spaceId+':'+o.id+':'+node.id]={studentId:a.id,studentName:a.name,space:a.spaceId,objectId:o.id,name:talk.name,node:node.id,said:node.text,...extra,submittedAt:model.now()};};
   if(node.choices){need(Number.isInteger(input.choice)&&input.choice>=0&&input.choice<node.choices.length,'TALK_CHOICE_INVALID');const c=node.choices[input.choice];record({choice:c.text,...(c.mark?{mark:c.mark}:{})});at.node=c.next||null;}
   else{need(typeof input.answer==='string'&&input.answer.trim(),'ANSWER_INVALID');record({prompt:node.write.prompt,answer:input.answer.trim().slice(0,200)});at.node=node.write.next||null;}
  }
  const now=talk.nodes.find(n=>n.id===run.talks[key].node);
  return{ok:true,person:{id:o.id,space:o.space,name:talk.name},node:now?{id:now.id,text:now.text,...(now.choices?{choices:now.choices.map(c=>c.text)}:{write:{prompt:now.write.prompt}})}:null};
 }
 // the stairs (step 8): from the stairs of a floor to the floor above or below; the student comes out by the stairs
 if(input.action==='floor_change'){
  const entry=S.bySpace(run.lesson,a.spaceId);need(entry,'NOT_INSIDE');const p=S.floorProfile(entry,a.floorId),s=p.stairs;
  need(s&&Math.abs(a.x-s.x)<=s.width/2+.3&&Math.abs(a.z-s.z)<=s.depth/2+.3,'STAIRS_TOO_FAR');need(input.to&&(input.to===s.up||input.to===s.down),'FLOOR_INVALID');
  const next=entry.floor(input.to);a.floorId=S.floorIdOf(input.to);Object.assign(a,{x:next.spawn.x,z:next.spawn.z,y:0});a.spaceEpoch++;delete a.pendingEntry;model.moves.delete(run.id+':'+a.id);
  return{ok:true,floorId:a.floorId,spaceEpoch:a.spaceEpoch};
 }
 if(input.action==='move'){
  need(Number.isInteger(input.seq)&&input.seq>0,'SEQUENCE_INVALID');
  const dx=Number(input.x),dz=Number(input.z);need(Number.isFinite(dx)&&Number.isFinite(dz)&&Math.abs(dx)<=1&&Math.abs(dz)<=1,'MOVEMENT_INVALID');
  if(input.seq>a.lastSeq){
   const now=model.now(),key=run.id+':'+a.id,last=model.moves.get(key)??now-100,dt=Math.min(Math.max((now-last)/1000,0),.25),norm=Math.max(1,Math.hypot(dx,dz));model.moves.set(key,now);
   let remaining=dt;
   while(remaining>0){const t=Math.min(.025,remaining),x=a.x+dx/norm*C.SPEED*t,z=a.z+dz/norm*C.SPEED*t;
    S.moveActor(run.lesson,world,a,{x,z:a.z});
    S.moveActor(run.lesson,world,a,{x:a.x,z});
    remaining-=t;
   }
   a.y=(a.spaceId||'outdoor')==='outdoor'?S.surfaceHeight(run.lesson,world,a):0;if(dx||dz)a.heading=Math.atan2(dx,dz);a.lastSeq=input.seq;if(a.pendingEntry&&S.nearest(run.lesson,a)?.asset.id!==a.pendingEntry.instanceId)delete a.pendingEntry;model.dirty=true; // (walking away from the door drops an entry; walking into it, which is how one walks in, does not)
  }
  return{ok:true,x:a.x,y:a.y,z:a.z,seq:a.lastSeq,spaceId:a.spaceId||'outdoor',spaceEpoch:a.spaceEpoch||0};
 }
 need(false,'ACTION_INVALID');
}
function location(run,a,world=L.worldFor(run.lesson)){const entry=S.bySpace(run.lesson,a.spaceId),raised=!entry&&S.walkLocation(run.lesson,world,a);return{spaceId:a.spaceId||'outdoor',floorId:raised?'raised-platform':a.floorId||'ground',spaceEpoch:a.spaceEpoch||0,...(a.waves?{waves:a.waves}:{}),locationName:entry?S.insideName(entry,a):raised||'마을 밖'};}
module.exports={reset,recover,command,location};
