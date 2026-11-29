'use strict';
const crypto=require('node:crypto');
const Assets=require('../public/src/assets.js'),Core=require('../public/src/core.js'),Lessons=require('../public/src/lessons.js'),Tasks=require('./tasks.cjs'),MapModule=require('../public/src/map.js');
const SpacesRuntime=require('./spaces.cjs'),Spaces=require('../public/src/spaces.js');
const id=()=>crypto.randomUUID();
// Every assetId named anywhere in a lesson -> the catalog rows the screens need to draw them, and the town's own
// buildings' models (map.js TOWN_MODELS: every map's blocks are built of them).
const TOWN_IDS=MapModule.TOWN_MODELS.map(m=>m.id);
// (and, for a lesson with rooms made for its buildings, the furniture they are furnished with: spaces.js DRESS_MODELS)
function lessonAssetRows(lesson){const ids=[...TOWN_IDS,...(lesson?.interiorsVersion===2&&lesson.interiors?.bindings?.length?Spaces.DRESS_IDS:[])];const walk=v=>{if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object')for(const [k,x]of Object.entries(v)){if(k==='assetId'&&typeof x==='string')ids.push(x);else walk(x);}};walk(lesson);return Assets.rowsFor(ids);}
// extra: more fields for the error answer ({message, assetIds}); only lesson import uses it.
class Fault extends Error{constructor(code,status=400,extra=null){super(code);this.code=code;this.status=status;this.extra=extra;}}
const LESSON_FORMAT='tg-eduworld-lesson/v1',MAX_LESSONS=100,SHARE_ID=/^[0-9a-f]{64}$/;
// Ended runs kept per class (compacted: results, written answers and the roster, without the lesson copy).
const KEEP_ENDED_RUNS=20;
// Students one room (one run_id) takes in; the 31st is refused with CLASS_FULL and counted for the teacher.
const CLASS_LIMIT=30;
// The share a lesson was imported from, as the app named it: {id (64 hex), authorName (40 characters)} or null.
function cleanSource(source){
 if(source===undefined||source===null)return null;
 need(typeof source==='object'&&!Array.isArray(source)&&typeof source.id==='string'&&SHARE_ID.test(source.id),'SOURCE_INVALID');
 const name=typeof source.author_name==='string'?Array.from(source.author_name).filter(ch=>{const c=ch.codePointAt(0);return c>=32&&!(c>=127&&c<=159)&&c!==0x2028&&c!==0x2029;}).join('').trim():'',short=Array.from(name).slice(0,40).join('').trim();
 return {id:source.id,authorName:short||'선생님'};
}
// The model ids of a lesson's placements that this server's catalog does not know (the same id rule as
// Lessons.validateDraft: assetId, or builtin:<type> for an old placement). At most 20, each cut to 80 characters.
function unknownAssetIds(lesson){
 if(!lesson||lesson.schema!==2||!Array.isArray(lesson.assets))return [];
 const out=[];
 for(const item of lesson.assets){
  if(!item||typeof item!=='object')continue;
  const assetId=item.assetId??(typeof item.type==='string'?'builtin:'+item.type:null);
  if(typeof assetId!=='string')continue;
  const known=assetId.length<=120&&Assets.has(assetId);
  if(!known){const shown=assetId.slice(0,80);if(!out.includes(shown))out.push(shown);if(out.length>=20)break;}
 }
 return out;
}
const need=(condition,code,status=400)=>{if(!condition)throw new Fault(code,status);};
const text=(value,max=80)=>{need(typeof value==='string'&&value.trim().length>0&&value.length<=max,'TEXT_INVALID');return value.trim();};
const clone=Lessons.clone;
// a building's entry commands, and whether a run's students have spaces (explore runs, and lesson runs of maps with buildings to enter)
// the words of the objects in rooms are for the student who inspects one, near it: a student's copy of the lesson has their titles only
function hideObjectWords(lesson){for(const b of lesson.interiors?.bindings||[])for(const a of b.layout?.added||[]){if(a.info)a.info={title:a.info.title};if(a.talk)a.talk={name:a.talk.name};}}
const SPACE_ACTIONS=['enter_prepare','enter_commit','enter_cancel','exit','return_to_entry','space_rescue','inspect','talk','floor_change'];
const spacesIn=run=>Object.values(run.actors).some(a=>a.spaceId!==undefined);
// The first phase of a round for this lesson's subject.
const firstPhase=lesson=>lesson.subject==='english'?'checkpoint':lesson.subject==='social'?'guide':'work';
class Classroom{
 constructor(store,{classId,now=()=>Date.now(),randomInt=crypto.randomInt,packVersion=null}={}){this.classId=classId;this.packVersion=packVersion;this.randomInt=randomInt;this.store=store;this.now=now;this.connections=new Map();this.moves=new Map();this.dirty=false;}
 get data(){return this.store.data;}
 save(){this.store.save();this.dirty=false;}
 flush(){if(this.dirty)this.save();}
 teacher(actor){need(actor?.role==='teacher','TEACHER_REQUIRED',403);}
 // Any teacher of this class (the gateway checked who teaches it). Other classes' data is not in this store.
 owner(actor,classId){this.teacher(actor);need(classId===this.classId,'CLASS_FORBIDDEN',403);const row=this.data.classes[classId];need(row,'CLASS_FORBIDDEN',403);return row;}
 lessonOwner(actor,lessonId){this.teacher(actor);need(typeof lessonId==='string'&&Object.prototype.hasOwnProperty.call(this.data.lessons,lessonId),'LESSON_FORBIDDEN',403);return this.data.lessons[lessonId];}
 // The caller comes from the gateway (kit/context): ctx.role, ctx.actor_id, ctx.display_name, ctx.class_id.
 // A Classroom holds one class (one kit room), so every lookup below can only reach this class's data.
 contextActor(ctx){
  const classId=this.classId;need(ctx&&ctx.class_id===classId,'CLASS_SCOPE',403);
  const actor={id:ctx.actor_id,role:ctx.role,name:String(ctx.display_name||ctx.role).slice(0,40),classId};
  const row=this.data.classes[classId];
  if(actor.role==='student'){
   const known=row.students.find(s=>s.id===actor.id);
   if(!known){if(row.students.length>=CLASS_LIMIT){this.turnedAway(row,actor);need(false,'CLASS_FULL',409);}row.students.push({id:actor.id,name:actor.name,code:null});this.save();}
   else if(known.name!==actor.name){known.name=actor.name;for(const run of Object.values(this.data.runs))if(run.actors[actor.id])run.actors[actor.id].name=actor.name;this.save();}
   this.joinRunning(row,actor);
  }else if(!row.ownerId){row.ownerId=actor.id;this.save();}
  return actor;
 }
 // Students refused because the class was full: the teacher's screen says how many (ids only, at most 20 kept).
 turnedAway(row,actor){row.turnedAway=row.turnedAway||[];if(row.turnedAway.includes(actor.id)||row.turnedAway.length>=20)return;row.turnedAway.push(actor.id);try{this.save();}catch{/* the refusal stands either way */}}
 newPair(lesson,members,message){const first=this.randomInt(16),second=this.randomInt(8)*2+(1-first%2); // (round 2 gets the other half of a two-way task: the new runner did not just guide it)
  return {id:id(),members,round:0,variants:[first,second],status:'active',phase:firstPhase(lesson),message,work:[],attempts:0};}
 // A student who comes in after the start (late, a slow tablet, another device) joins the running run as a
 // waiting player at the start point: with the student left alone in an odd class whose first round has not
 // begun, otherwise in a new pair of one that the next late student or the teacher's pair assignment completes.
 joinRunning(row,actor){
  const run=this.data.runs[row.currentRun];
  if(!run||run.status!=='running'||run.actors[actor.id])return;
  run.actors[actor.id]={id:actor.id,name:actor.name,x:0,y:Lessons.heightAt(run.lesson,0,0),z:0,heading:Math.PI,lastSeq:0,help:false,...(run.mode==='explore'?{spaceId:'outdoor',floorId:'ground',spaceEpoch:0}:{})};
  const open=run.pairs.find(p=>p.members.length===1&&p.status==='active'&&p.round===0&&!run.results[p.id+':0']);
  if(open)open.members.push(actor.id);else run.pairs.push(this.newPair(run.lesson,[actor.id],''));
  this.save();
 }
 classFor(actor,classId){if(actor.role==='teacher')return this.owner(actor,classId);need(actor.classId===classId&&classId===this.classId,'CLASS_FORBIDDEN',403);const row=this.data.classes[classId];need(row&&row.students.some(s=>s.id===actor.id),'CLASS_FORBIDDEN',403);return row;}
 connect(actor,tabId,{recover=false}={}){
  need(/^[A-Za-z0-9_-]{8,80}$/.test(tabId),'TAB_INVALID');
  need(typeof recover==='boolean','CONNECT_RECOVERY_INVALID');
  const current=this.connections.get(actor.id);
  if(recover&&current&&current.tabId!==tabId)need(false,'TAB_REPLACED',409);
  this.connections.set(actor.id,{tabId,seen:this.now()});
  return {tabId,recovered:recover};
 }
 tab(actor,tabId){if(actor.role==='teacher')return;const connection=this.connections.get(actor.id);need(connection,'CONNECT_REQUIRED',409);need(connection.tabId===tabId,'TAB_REPLACED',409);connection.seen=this.now();}
 createLesson(actor,input){this.teacher(actor);need(Object.keys(this.data.lessons).length<100,'LESSON_LIMIT',409);let lesson;try{lesson=Lessons.validateDraft(input);}catch(e){throw new Fault(e.message);}
  if(this.packVersion)lesson.packVersion=this.packVersion;
  const row={id:id(),ownerId:actor.id,version:1,draft:lesson,revisions:[]};this.data.lessons[row.id]=row;this.save();return clone(row);
 }
 // GAME-S4 lesson sharing between teachers (GET /api/lessons/<id>/export, POST /api/lessons/import).
 // Export: the saved draft (the published revision when there is no draft) as {format, packVersion, ...the
 // lesson}. Only lesson content: no lesson id, version, revisions, owner, class, students, runs or times, and the
 // curriculum "reviewed" mark is cleared (the teacher who takes it reviews it again). It is checked like a save
 // first, so what goes out can come back in with the same asset pack.
 exportLesson(actor,lessonId){
  const row=this.lessonOwner(actor,lessonId),source=row.draft||row.revisions.at(-1)?.lesson;need(source,'LESSON_FORBIDDEN',403);
  const {packVersion,...lesson}=clone(source);lesson.curriculum={...lesson.curriculum,reviewed:false};
  try{Lessons.validateDraft(lesson);}catch(e){throw new Fault(e.message);}
  return {format:LESSON_FORMAT,packVersion:packVersion||this.packVersion||null,...lesson};
 }
 // Import: a shared lesson becomes a new, independent draft of this class (no revisions, owner = this teacher)
 // after the same checks as saving one (Lessons.validateDraft keeps only the known fields, with their limits).
 // Whatever the sharer wrote about ids, owners, versions, revisions or origin is dropped; `source` is the share
 // the app handed over: {id: 64 hex, author_name}. A model id that is not in this server's catalog is refused
 // with ASSET_UNKNOWN and the ids; a lesson from another pack version is taken when all its ids are here.
 importLesson(actor,data,source){
  this.teacher(actor);
  need(data&&typeof data==='object'&&!Array.isArray(data)&&data.format===LESSON_FORMAT,'LESSON_FORMAT_INVALID');
  const sharedFrom=cleanSource(source);
  const {format,packVersion,...lesson}=data;
  if(lesson.curriculum&&typeof lesson.curriculum==='object'&&!Array.isArray(lesson.curriculum))lesson.curriculum={...lesson.curriculum,reviewed:false};
  const unknown=unknownAssetIds(lesson);
  if(unknown.length){
   const otherPack=typeof packVersion==='string'&&/^[A-Za-z0-9._-]{1,32}$/.test(packVersion)&&packVersion!==this.packVersion;
   throw new Fault('ASSET_UNKNOWN',400,{message:'지금 자료 묶음에 없는 모델이 들어 있습니다: '+unknown.join(', ')+'.'+(otherPack?' 이 수업은 더 새로운 자료 묶음으로 만들어졌습니다.':''),assetIds:unknown});
  }
  const before=Object.keys(this.data.lessons).length;need(before<MAX_LESSONS,'LESSON_LIMIT',409);
  let checked;try{checked=Lessons.validateDraft(lesson);}catch(e){throw new Fault(e.message);}
  if(this.packVersion)checked.packVersion=this.packVersion;
  const row={id:id(),ownerId:actor.id,version:1,draft:checked,revisions:[],sharedFrom};this.data.lessons[row.id]=row;this.save();return clone(row);
 }
 saveLesson(actor,lessonId,input,expectedVersion){const row=this.lessonOwner(actor,lessonId);need(row.version===expectedVersion,'EDIT_CONFLICT',409);let lesson;try{lesson=Lessons.validateDraft(input);}catch(e){throw new Fault(e.message);}
  if(this.packVersion)lesson.packVersion=this.packVersion;
  row.draft=lesson;row.version++;this.save();return clone(row);
 }
 publish(actor,lessonId,expectedVersion){const row=this.lessonOwner(actor,lessonId);need(row.version===expectedVersion,'EDIT_CONFLICT',409);try{Lessons.validate(row.draft,{overlap:false});}catch(e){throw new Fault(e.message,400);}need(row.draft.curriculum.reviewed&&row.draft.curriculum.standardCode.trim(),'CURRICULUM_REVIEW_REQUIRED',409);need(row.revisions.length<50,'REVISION_LIMIT',409);
  const revision={id:id(),number:row.revisions.length+1,lesson:clone(row.draft),createdAt:this.now()};row.revisions.push(revision);row.version++;this.save();return clone(row);
 }
 // A teacher of this class deletes a saved lesson (with its revisions). A run already started keeps its own copy.
 deleteLesson(actor,lessonId,expectedVersion){const row=this.lessonOwner(actor,lessonId);need(row.version===expectedVersion,'EDIT_CONFLICT',409);delete this.data.lessons[lessonId];this.save();return {ok:true,id:lessonId};}
 // Ended runs that are not the class's current run keep only what may be looked back at (who played with whom,
 // results, written answers); the lesson copy, positions and request receipts go. At most KEEP_ENDED_RUNS stay.
 compactRuns(currentId){
  for(const r of Object.values(this.data.runs)){
   if(r.id===currentId||r.status!=='ended'||r.compact)continue;
   this.data.runs[r.id]={id:r.id,classId:r.classId,ownerId:r.ownerId,lessonId:r.lessonId,revisionId:r.revisionId,status:'ended',compact:true,title:r.lesson?.title||'',subject:r.lesson?.subject||'',mode:r.mode||'lesson',createdAt:r.createdAt,endedAt:r.endedAt||null,
    pairs:(r.pairs||[]).map(p=>({id:p.id,members:[...p.members],round:p.round,status:p.status,attempts:p.attempts})),actors:Object.fromEntries(Object.values(r.actors||{}).map(a=>[a.id,{id:a.id,name:a.name}])),results:r.results||{},processResponses:r.processResponses||{},objectResponses:r.objectResponses||{},talkResponses:r.talkResponses||{}};
  }
  const kept=Object.values(this.data.runs).filter(r=>r.compact).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0));
  for(const r of kept.slice(0,Math.max(0,kept.length-KEEP_ENDED_RUNS)))delete this.data.runs[r.id];
 }
 // (each revision says whether it can run as free exploration: a building to enter or a walkable surface; not saved)
 library(actor){this.teacher(actor);return Object.values(this.data.lessons).map(row=>{const copy=clone(row);for(const r of copy.revisions)r.exploreReady=Boolean(Spaces.bindingList(r.lesson).length||Spaces.hasWalkSurfaces(r.lesson));return copy;});}
 classes(actor){this.teacher(actor);return Object.values(this.data.classes).map(clone);}
 start(actor,{classId,lessonId,revisionId=null,mode='lesson'}){
  const row=this.owner(actor,classId),record=this.lessonOwner(actor,lessonId);const old=this.data.runs[row.currentRun];need(!old||old.status==='ended','RUN_ALREADY_ACTIVE',409);
  need(row.students.length>=2,'NEED_TWO_STUDENTS',409);this.compactRuns(row.currentRun);need(Object.keys(this.data.runs).length<200,'RUN_ARCHIVE_LIMIT',409);
  const revision=revisionId?record.revisions.find(r=>r.id===revisionId):null;need(!revisionId||revision,'REVISION_NOT_FOUND',404);
  need(revision,'PUBLISHED_REVISION_REQUIRED',409); // a run starts from a reviewed revision only
  const lesson=clone(revision?revision.lesson:record.draft);try{Lessons.validate(lesson,{overlap:false});}catch(e){throw new Fault(e.message,400);}need(lesson.curriculum.reviewed,'CURRICULUM_REVIEW_REQUIRED',409);
  need(['lesson','explore'].includes(mode),'RUN_MODE_INVALID');need(mode!=='explore'||Spaces.bindingList(lesson).length||Spaces.hasWalkSurfaces(lesson),'INTERIOR_NOT_READY');
  const run={id:id(),classId,ownerId:actor.id,lessonId,revisionId:revision?.id||null,practice:false,lesson,status:'running',frozen:false,process:null,processResponses:{},createdAt:this.now(),pairs:[],actors:{},receipts:{},results:{}};
  row.students.forEach(s=>{run.actors[s.id]={id:s.id,name:s.name,x:0,y:Lessons.heightAt(lesson,0,0),z:0,heading:Math.PI,lastSeq:0,help:false};});
  for(let i=0;i<row.students.length;i+=2)run.pairs.push(this.newPair(lesson,row.students.slice(i,i+2).map(s=>s.id),''));
  if(mode==='explore'){run.mode='explore';for(const a of Object.values(run.actors))Object.assign(a,{spaceId:'outdoor',floorId:'ground',spaceEpoch:0});}
  // (a lesson with buildings to enter: its students can go in too, the one who walks a task to a place inside)
  else if(Spaces.bindingList(lesson).length)for(const a of Object.values(run.actors))Object.assign(a,{spaceId:'outdoor',floorId:'ground',spaceEpoch:0});
  run.worldHash=Lessons.worldFor(lesson).fingerprint;this.data.runs[run.id]=run;row.currentRun=run.id;this.compactRuns(run.id);this.save();return this.snapshot(actor,classId);
 }
 runFor(actor,classId,runId){this.classFor(actor,classId);const row=this.data.classes[classId],run=this.data.runs[row.currentRun];need(run&&run.id===runId&&run.status==='running','RUN_STALE',409);return run;}
 pairFor(run,actorId){const pair=run.pairs.find(p=>p.members.includes(actorId));need(pair,'PAIR_NOT_FOUND',409);return pair;}
 role(pair,actorId){if(pair.status==='complete')return 'complete';if(pair.members.length<2)return 'waiting';return pair.members[pair.round%2]===actorId?'navigator':'runner';}
 task(run,pair){return Tasks.taskFor(run.lesson,pair.variants?.[pair.round]??pair.round);}
 // One move of a walker (a student, or the teacher's demo avatar) in a lesson run: dt seconds at SPEED in 25 ms steps,
 // x then z, over walkable ground, roads and bridges (with their height) and walk surfaces (decks, stairs).
 // (Free exploration walks with Spaces.moveActor in server/spaces.cjs instead.)
 // A task's checkpoint or place is reached in its own space: a place inside a building only in that room.
 arrive(run,pair,task,a){
  const at=p=>p&&(a.spaceId||'outdoor')===(p.space||'outdoor')&&(!p.space||Spaces.levelOf(a.floorId)===Spaces.levelOfPlace(p))&&Math.hypot(a.x-p.x,a.z-p.z)<1.25; // (inside: on the place's floor too)
  if(task.kind==='route'&&pair.phase==='checkpoint'&&at(task.checkpoint)){pair.phase='guide';this.save();}
  if(['route','facility'].includes(task.kind)&&pair.phase==='travel'&&at(task.target))this.finish(run,pair);
 }
 // A lesson-mode run's entry commands and steps in a room: the runner only, through the explore runtime.
 spaceCommand(run,pair,actor,input,receiptKey){
  need(input.round===pair.round,'ROUND_STALE',409);need(pair.members.length===2&&pair.status==='active','PAIR_NOT_ACTIVE',409);
  const a=run.actors[actor.id],task=this.task(run,pair);need(this.role(pair,actor.id)==='runner'&&a.spaceId!==undefined&&task.kind!=='program','RUNNER_REQUIRED',403);
  let result;try{result=SpacesRuntime.command(this,run,actor,input);}catch(error){if(error.status===409)throw new Fault(error.message,409);throw error;}
  if(input.action==='move'){this.arrive(run,pair,task,a);this.dirty=true;}
  else{run.receipts[receiptKey]=clone(result);if(Object.keys(run.receipts).length>5000)delete run.receipts[Object.keys(run.receipts)[0]];this.save();}
  return result;
 }
 walk(run,mover,dx,dz,dt){
  const lesson=run.lesson,world=Lessons.worldFor(lesson),length=Math.max(1,Math.hypot(dx,dz));
  const advance=to=>{
   if(lesson.schema===2&&Spaces.nearWalkSurface(lesson,world,mover,to))Spaces.moveActor(lesson,world,mover,to);
   else if(!Lessons.canStep(lesson,mover,to)){if(lesson.schema===2&&Spaces.bindingList(lesson).length&&Spaces.canMove(lesson,world,{...mover,spaceId:'outdoor'},to))Spaces.moveActor(lesson,world,mover,to);} // (a building's access path)
   else{
    mover.x=to.x;mover.z=to.z;
    const surf=MapModule.roadSurfaceAt(world,to.x,to.z,mover.y,lesson.closures);
    mover.y=surf?surf.height:Lessons.heightAt(lesson,to.x,to.z);
    mover.surfaceId=surf?surf.surfaceId:'ground';
   }
  };
  for(let remaining=dt;remaining>0;){const step=Math.min(.025,remaining),x=mover.x+dx/length*Core.SPEED*step,z=mover.z+dz/length*Core.SPEED*step;advance({x,z:mover.z});advance({x:mover.x,z});remaining-=step;}
  const surf=MapModule.roadSurfaceAt(world,mover.x,mover.z,mover.y,lesson.closures);
  if(surf){mover.y=surf.height;mover.surfaceId=surf.surfaceId;}
  else if(lesson.schema===2&&Spaces.nearWalkSurface(lesson,world,mover,mover))mover.y=Spaces.surfaceHeight(lesson,world,mover);
  else{mover.y=Lessons.heightAt(lesson,mover.x,mover.z);mover.surfaceId='ground';}
  if(dx||dz)mover.heading=Math.atan2(dx,dz);
 }
 finish(run,pair){
  const key=pair.id+':'+pair.round;if(run.results[key])return;
  run.results[key]={pairId:pair.id,round:pair.round,navigator:pair.members[pair.round%2],runner:pair.members[(pair.round+1)%2],subject:run.lesson.subject,completedAt:this.now(),attempts:pair.attempts};
  if(pair.round===0){pair.round=1;pair.phase=firstPhase(run.lesson);pair.message='역할을 바꾸었어요.';pair.work=[];pair.attempts=0;for(const member of pair.members){const a=run.actors[member];a.x=0;a.y=Lessons.heightAt(run.lesson,0,0);a.z=0;a.heading=Math.PI;if(run.mode==='explore'||a.spaceId!==undefined)SpacesRuntime.reset(this,run,a);this.moves.delete(run.id+':'+member);}}
  else pair.status='complete';
  this.save();
 }
 command(actor,input,tabId){
  this.locMemo=null;need(actor.role==='student','STUDENT_REQUIRED',403);this.tab(actor,tabId);const run=this.runFor(actor,input.classId,input.runId);
  need(typeof input.requestId==='string'&&/^[A-Za-z0-9_-]{8,100}$/.test(input.requestId),'REQUEST_ID');
  const receiptKey=actor.id+':'+input.requestId;if(run.receipts[receiptKey])return clone(run.receipts[receiptKey]);
   if(input.action==='process_answer'){
    need(!run.frozen,'CLASS_FROZEN',409);
    need(run.process,'PROCESS_NOT_ACTIVE',409);
    need(typeof input.processId==='string'&&input.processId===run.process.processId,'PROCESS_MISMATCH',409);
    need(typeof input.stepId==='string'&&input.stepId===run.process.step.id,'STEP_MISMATCH',409);
    // a step done in front of an object: a student who walks (explore, or the pair's runner) answers there
    const at=run.process.step.at,me=run.actors[actor.id];
    const walks=me?.spaceId!==undefined&&(run.mode==='explore'||this.role(this.pairFor(run,actor.id),actor.id)==='runner'); // (the pair's guide does not walk: answers anywhere)
    if(at&&walks){const o=Spaces.objectIn(run.lesson,at.space,at.objectId);need(o&&me.spaceId===at.space&&me.floorId===o.floor&&Spaces.objectDistance(o,me)<=Spaces.REACH,'OBJECT_TOO_FAR',409);}
    const answer=text(input.answer,500);
    const key=actor.id+':'+run.process.processId+':'+run.process.step.id;
    const responseItem={studentId:actor.id,studentName:actor.name,processId:run.process.processId,stepId:run.process.step.id,stepIndex:run.process.stepIndex,answer,submittedAt:this.now()};
    if(!run.processResponses)run.processResponses={};
    run.processResponses[key]=responseItem;
    const result={ok:true,submitted:true,response:clone(responseItem)};
    run.receipts[receiptKey]=clone(result);
    if(Object.keys(run.receipts).length>5000)delete run.receipts[Object.keys(run.receipts)[0]];
    this.save();
    return result;
   }
  if(run.mode==='explore'){let result;try{result=SpacesRuntime.command(this,run,actor,input);}catch(error){if(error.status===409)throw new Fault(error.message,409);throw error;}if(input.action!=='move'){run.receipts[receiptKey]=clone(result);if(Object.keys(run.receipts).length>5000)delete run.receipts[Object.keys(run.receipts)[0]];this.save();}return result;}
  const pair=this.pairFor(run,actor.id);
  if(SPACE_ACTIONS.includes(input.action)||(input.action==='move'&&(run.actors[actor.id]?.spaceId||'outdoor')!=='outdoor'))return this.spaceCommand(run,pair,actor,input,receiptKey);
  // a help request is always taken: a student waiting for a partner, or done, may need the teacher most
  if(input.action!=='help'){need(input.round===pair.round,'ROUND_STALE',409);need(pair.members.length===2&&pair.status==='active','PAIR_NOT_ACTIVE',409);}
  need(input.action==='help'||!run.frozen,'CLASS_FROZEN',409);const role=this.role(pair,actor.id),task=this.task(run,pair),a=run.actors[actor.id];let result={ok:true};
  if(input.action==='help'){a.help=true;this.save();}
  else if(input.action==='guide'){
   need(role==='navigator','NAVIGATOR_REQUIRED',403);
   if(task.kind==='route'||task.kind==='facility'){
    need(pair.phase==='guide'||pair.phase==='travel','GUIDE_NOT_READY',409);
    if(input.choice===task.choice){pair.phase='travel';pair.message=task.kind==='route'?task.prompt+' '+task.target.name+'(으)로 가요.':task.target.name+'(으)로 가요.';}
    else{pair.attempts++;result={ok:false,feedback:'표현이나 시설을 다시 확인해 보세요.'};}
   }else{
    const choice=text(input.choice,60);
    const allowed=task.kind==='voxels'?/^cell:[0-2],[0-2],[0-2]$/.test(choice):task.kind==='foodweb'?task.nodes.some(x=>task.nodes.some(y=>x!==y&&choice===x+'>'+y)):['north','south','east','west','left','right','forward'].includes(choice);
    need(allowed,'PHRASE_INVALID');pair.message=choice;
   }
   this.save();
  }else if(input.action==='move'){
   need(role==='runner'&&task.kind!=='program','RUNNER_REQUIRED',403);need(Number.isInteger(input.seq)&&input.seq>0,'SEQUENCE_INVALID');
   if(input.seq>a.lastSeq){
    const now=this.now(),key=run.id+':'+actor.id,last=this.moves.get(key)??now-100,dt=Math.min(Math.max((now-last)/1000,0),.25);this.moves.set(key,now);
    const dx=Number(input.x),dz=Number(input.z);need(Number.isFinite(dx)&&Number.isFinite(dz)&&Math.abs(dx)<=1&&Math.abs(dz)<=1,'MOVEMENT_INVALID');
    this.walk(run,a,dx,dz,dt);a.lastSeq=input.seq;this.dirty=true;
    if(a.pendingEntry&&Spaces.nearest(run.lesson,a)?.asset.id!==a.pendingEntry.instanceId)delete a.pendingEntry;
    this.arrive(run,pair,task,a);
   }
   result={ok:true,x:a.x,y:a.y,z:a.z,seq:a.lastSeq};
  }else if(input.action==='work'){
   need(role==='runner','RUNNER_REQUIRED',403);need(['voxels','foodweb'].includes(task.kind),'WORK_NOT_SUPPORTED');
   need(Array.isArray(input.work)&&input.work.length<=27&&new Set(input.work).size===input.work.length,'WORK_INVALID');
   const valid=task.kind==='voxels'?input.work.every(v=>typeof v==='string'&&/^[0-2],[0-2],[0-2]$/.test(v)):input.work.every(v=>task.nodes.some(x=>task.nodes.some(y=>x!==y&&v===x+'>'+y)));
   need(valid,'WORK_INVALID');pair.work=[...input.work];this.save();
  }else if(input.action==='submit'){
   need(role==='runner','RUNNER_REQUIRED',403);
   if(task.kind==='voxels'||task.kind==='foodweb'){
    const expected=task.kind==='voxels'?task.targetVoxels:task.edges;
    if(JSON.stringify([...pair.work].sort())===JSON.stringify([...expected].sort()))this.finish(run,pair);else{pair.attempts++;result={ok:false,feedback:'구성한 모양이나 연결을 다시 확인해 보세요.'};this.save();}
   }else if(task.kind==='program'){
    let executed;try{executed=Lessons.program(run.lesson,input.commands);}catch(e){throw new Fault(e.message);}
    if(Math.hypot(executed.x-task.target.x,executed.z-task.target.z)<.5){a.x=executed.x;a.y=executed.y;a.z=executed.z;this.finish(run,pair);}else{pair.attempts++;this.save();result={ok:false,feedback:'프로그램의 마지막 위치가 목표와 달라요.',trail:executed.trail};}
   }else throw new Fault('SUBMIT_NOT_SUPPORTED');
  }else throw new Fault('ACTION_INVALID');
  if(input.action!=='move'){run.receipts[receiptKey]=clone(result);if(Object.keys(run.receipts).length>5000)delete run.receipts[Object.keys(run.receipts)[0]];this.save();}
  return result;
 }
 control(actor,{classId,runId,action,studentId,partnerId,x,z,processId,stepIndex,dx,dz,seq}){
  this.locMemo=null;
  this.owner(actor,classId);const run=this.runFor(actor,classId,runId);
  if(action==='freeze'){run.frozen=true;if(run.mode==='explore')for(const a of Object.values(run.actors)){delete a.pendingEntry;a.spaceEpoch=(a.spaceEpoch||0)+1;this.moves.delete(run.id+':'+a.id);}}else if(action==='resume')run.frozen=false;else if(action==='end'){run.status='ended';run.endedAt=this.now();run.receipts={};if(run.mode==='explore')for(const a of Object.values(run.actors))SpacesRuntime.reset(this,run,a);}
  else if(action==='gather'){for(const a of Object.values(run.actors)){if(run.mode==='explore')SpacesRuntime.reset(this,run,a);else{a.x=0;a.y=Lessons.heightAt(run.lesson,0,0);a.z=0;}}}
  else if(action==='teleport'){need(run.actors[studentId]&&Number.isFinite(x)&&Number.isFinite(z)&&Lessons.walkable(run.lesson,x,z),'TELEPORT_INVALID');run.actors[studentId].x=x;run.actors[studentId].y=Lessons.heightAt(run.lesson,x,z);run.actors[studentId].z=z;if(run.mode==='explore')SpacesRuntime.reset(this,run,run.actors[studentId],{x,z});}
  else if(action==='assign-pair'){
   need(studentId!==partnerId&&run.actors[studentId]&&run.actors[partnerId],'PAIR_SELECTION_INVALID');
   for(const member of [studentId,partnerId]){const old=this.pairFor(run,member);need(old.status==='complete'||old.members.length<2,'PAIR_BUSY',409);}
   for(const p of run.pairs)p.members=p.members.filter(member=>![studentId,partnerId].includes(member));run.pairs=run.pairs.filter(p=>p.members.length);
   run.pairs.push(this.newPair(run.lesson,[studentId,partnerId],'선생님이 새 짝을 배정했어요.'));
   for(const member of [studentId,partnerId]){run.actors[member].x=0;run.actors[member].y=Lessons.heightAt(run.lesson,0,0);run.actors[member].z=0;if(run.mode==='explore')SpacesRuntime.reset(this,run,run.actors[member]);this.moves.delete(run.id+':'+member);}
  }
  else if(action==='ack-help'){need(run.actors[studentId],'STUDENT_NOT_FOUND');run.actors[studentId].help=false;}
  else if(action==='process_start'){
   need(typeof processId==='string'&&processId.length<=64,'PROCESS_ID_REQUIRED');
   const target=(run.lesson.processLessons||[]).find(p=>p.id===processId);
   need(target,'PROCESS_NOT_FOUND',404);
   run.process={processId:target.id,kind:target.kind,title:target.title,focus:clone(target.focus),stepIndex:0,stepCount:target.steps.length,step:clone(target.steps[0])};
  }
  else if(action==='process_step'){
   need(run.process,'PROCESS_NOT_ACTIVE',409);
   const target=(run.lesson.processLessons||[]).find(p=>p.id===run.process.processId);
   need(target,'PROCESS_NOT_FOUND',404);
   const idx=Number(stepIndex);
   need(Number.isInteger(idx)&&idx>=0&&idx<target.steps.length,'STEP_INDEX_INVALID');
   run.process.stepIndex=idx;
   run.process.step=clone(target.steps[idx]);
  }
  else if(action==='process_end'){
   run.process=null;
  }
  else if(action==='demo_start'){
   const world=Lessons.worldFor(run.lesson);
   const x0=Number.isFinite(Number(x))?Number(x):0, z0=Number.isFinite(Number(z))?Number(z):0;
   const surf0=MapModule.roadSurfaceAt(world,x0,z0,null,run.lesson.closures);
   const y0=surf0?surf0.height:Lessons.heightAt(run.lesson,x0,z0);
   run.teacherDemo={active:true,x:x0,y:y0,z:z0,surfaceId:surf0?surf0.surfaceId:'ground',heading:Math.PI,lastSeq:0,lastSeen:this.now()};
   this.moves.set(run.id+':teacher_demo',this.now()-100);
  }
  else if(action==='demo_move'){
   need(run.teacherDemo&&run.teacherDemo.active,'DEMO_NOT_ACTIVE',409);
   need(Number.isInteger(seq)&&seq>0,'SEQUENCE_INVALID');
   if(seq>run.teacherDemo.lastSeq){
    const now=this.now(),key=run.id+':teacher_demo',last=this.moves.get(key)??now-100,dt=Math.min(Math.max((now-last)/1000,.016),.25);
    this.moves.set(key,now);
    const mdx=Number(dx),mdz=Number(dz);
    need(Number.isFinite(mdx)&&Number.isFinite(mdz)&&Math.abs(mdx)<=1&&Math.abs(mdz)<=1,'MOVEMENT_INVALID');
    this.walk(run,run.teacherDemo,mdx,mdz,dt);
    run.teacherDemo.lastSeq=seq;
    run.teacherDemo.lastSeen=this.now();
    this.dirty=true;
   }
  }
  else if(action==='demo_ping'||action==='demo_keepalive'){
   need(run.teacherDemo&&run.teacherDemo.active,'DEMO_NOT_ACTIVE',409);
   run.teacherDemo.lastSeen=this.now();
   this.dirty=true;
  }
  else if(action==='demo_reset'){
   need(run.teacherDemo&&run.teacherDemo.active,'DEMO_NOT_ACTIVE',409);
   const world=Lessons.worldFor(run.lesson);
   const surf=MapModule.roadSurfaceAt(world,0,0,null,run.lesson.closures);
   run.teacherDemo.x=0;run.teacherDemo.z=0;run.teacherDemo.y=surf?surf.height:Lessons.heightAt(run.lesson,0,0);
   run.teacherDemo.surfaceId=surf?surf.surfaceId:'ground';
   run.teacherDemo.heading=Math.PI;run.teacherDemo.lastSeen=this.now();
   this.dirty=true;
  }
  else if(action==='demo_stop'){
   if(run.teacherDemo)run.teacherDemo.active=false;
   this.dirty=true;
  }
  else throw new Fault('CONTROL_INVALID');
  // the demo avatar walks like a student: marked dirty, saved with the next real change or the periodic flush
  if(!['demo_move','demo_ping','demo_keepalive'].includes(action))this.save();return {ok:true};
 }
 // The catalog rows of the models this run's lesson uses (students never load the catalog).
 assetRows(run){if(!this.rowsCache)this.rowsCache=new Map();if(!this.rowsCache.has(run.id)){this.rowsCache.set(run.id,lessonAssetRows(run.lesson));if(this.rowsCache.size>20)this.rowsCache.delete(this.rowsCache.keys().next().value);}return this.rowsCache.get(run.id);}
 // Where every explorer is (outdoors, a raised platform, inside a building). The stream reads a snapshot per connection
 // every 100ms; this is the same for all of them, so it is worked out once (the world once) and kept until the next
 // command or control, or 50ms.
 locations(run){
  const now=this.now();if(this.locMemo&&this.locMemo.run===run&&now-this.locMemo.at<50)return this.locMemo.map;
  const world=Lessons.worldFor(run.lesson),map=new Map(Object.values(run.actors).map(a=>[a.id,SpacesRuntime.location(run,a,world)]));
  this.locMemo={run,at:now,map};return map;
 }
 // lessonless: the stream sends the lesson once (full message) and leaves it out of later updates.
 snapshot(actor,classId,{lessonless=false}={}){
  const row=this.classFor(actor,classId),run=this.data.runs[row.currentRun];
  if(run&&(run.mode==='explore'||spacesIn(run)))for(const a of Object.values(run.actors))SpacesRuntime.recover(this,run,a);
  // (a student who came only after the run ended was never in it: nothing to show, not an error)
  if(!run||(actor.role==='student'&&!run.actors[actor.id]))return {actor:{id:actor.id,name:actor.name,role:actor.role},class:{id:row.id,title:row.title,...(actor.role==='teacher'?{turnedAway:(row.turnedAway||[]).length}:{})},run:null};
  const common={actor:{id:actor.id,name:actor.name,role:actor.role},class:{id:row.id,title:row.title},run:{id:run.id,status:run.status,frozen:run.frozen,practice:run.practice,...(lessonless?{}:{lesson:clone(run.lesson),assetRows:this.assetRows(run)}),layers:{sea:true,cave:true},hash:run.worldHash||Lessons.worldFor(run.lesson).fingerprint,players:Object.values(run.actors).map(a=>({id:a.id,name:a.name,x:a.x,y:a.y??Lessons.heightAt(run.lesson,a.x,a.z),z:a.z,heading:a.heading,help:a.help,online:(this.connections.get(a.id)?.seen||0)>this.now()-15000})),completedRounds:Object.keys(run.results).length,totalRounds:Object.keys(run.results).length+run.pairs.filter(p=>p.members.length===2&&p.status==='active').reduce((sum,p)=>sum+2-p.round,0),process:run.process?clone(run.process):null,...(lessonless?{}:{processLessons:clone(run.lesson.processLessons||[])}),teacherDemo:(run.teacherDemo&&run.teacherDemo.active&&((run.teacherDemo.lastSeen||0)>this.now()-15000))?clone(run.teacherDemo):null}};
   if(run.teacherDemo&&run.teacherDemo.active&&((run.teacherDemo.lastSeen||0)<=this.now()-15000)){run.teacherDemo.active=false;this.dirty=true;}
  if(run.mode==='explore'){common.run.mode='explore';common.run.totalRounds=0;common.run.completedRounds=0;const where=this.locations(run);common.run.players=common.run.players.map(p=>({...p,...where.get(p.id)}));if(actor.role==='student')common.run.selfSequence=run.actors[actor.id].lastSeq;}
  else if(spacesIn(run)){common.run.spaces=true;const where=this.locations(run);common.run.players=common.run.players.map(p=>({...p,...where.get(p.id)}));}
  if(actor.role==='teacher'){common.class.turnedAway=(row.turnedAway||[]).length;common.run.pairs=run.pairs.map(p=>({...clone(p),task:this.task(run,p)}));common.run.results=Object.values(run.results).map(clone);common.run.processResponses=Object.values(run.processResponses||{}).map(clone);common.run.objectResponses=Object.values(run.objectResponses||{}).map(clone);common.run.talkResponses=Object.values(run.talkResponses||{}).sort((a,b)=>a.submittedAt-b.submittedAt).map(clone);return common;}
  // (a student sees whether others are connected, not who asked the teacher for help; the demo avatar is a position)
  common.run.players=common.run.players.map(p=>p.id===actor.id?p:{...p,help:false});
  if(common.run.teacherDemo){const d=common.run.teacherDemo;common.run.teacherDemo={active:true,x:d.x,y:d.y,z:d.z,heading:d.heading};}
  if(!lessonless){common.run.lesson.curriculum.notes='';hideObjectWords(common.run.lesson);}common.run.myProcessResponse=(run.process&&run.processResponses)?(clone(run.processResponses[actor.id+':'+run.process.processId+':'+run.process.step.id]||null)):null;const pair=this.pairFor(run,actor.id),role=this.role(pair,actor.id),task=this.task(run,pair);
  const mine={id:pair.id,round:pair.round,status:pair.status,role,phase:pair.phase,message:pair.message,partner:pair.members.find(x=>x!==actor.id),work:clone(pair.work),seq:run.actors[actor.id].lastSeq,kind:task.kind};
  // Private task data is constructed per recipient, never serialized with shared class state.
  if(role==='navigator')mine.task=clone(task);
  else if(task.kind==='route')mine.checkpoint=clone(task.checkpoint);
  else if(task.kind==='foodweb')mine.nodes=[...task.nodes];
  common.run.pair=mine;return common;
 }
}
module.exports={Classroom,Fault,lessonAssetRows};
