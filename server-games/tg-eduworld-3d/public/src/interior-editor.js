// The teacher's room editor (docs/plans/eduworld-3d-enterable-buildings-2026-11-22.md, step 4): a made room
// (version 2) on its own screen. Pick a piece and drag it, turn it, take it out; put a made-room piece or a
// catalog prop on the floor; put a lesson place in the room or back outside; drag the door along its wall;
// furnish the room again (another arrangement) or go back to the automatic one. Every change is an edit of
// the lesson (editor.commit), checked as any other: one that does not fit is refused with its reason, and
// the editor's undo takes it back. While a piece is dragged the room shows where it would go, red if it
// would not fit.
(() => {
 'use strict';
 const S=window.EduSpaces,L=window.EduLessons,T=window.THREE;
 const LABELS={table:'탁자',stool:'의자',shelf:'선반',bench:'긴 의자',counter:'카운터',board:'게시판',bed:'침대',sofa:'소파',display:'전시대',planter:'화분',crate:'상자',rug:'깔개',model:'소품',desk:'책상·카운터',furniture:'가구',decor:'장식'};
 const WHY={door:'문 앞 노란 바닥은 드나드는 길이라 비워 둬야 합니다.',overlap:'다른 물건과 겹칩니다.',wall:'벽 밖으로 나갑니다.',reach:'문에서 갈 수 없는 바닥이 생깁니다.'};
 const SNAP=.25,snap=v=>Math.round(v/SNAP)*SNAP,explain=e=>window.EduMessages?.explain?.(e,{role:'teacher'})||String(e?.message||e);
 const HINT='물건을 눌러 고르고 끌어서 옮깁니다. 노란 문 손잡이를 끌면 문이 벽을 따라 움직입니다.';
 // (an added piece's id starts with 'my-': made pieces' names never do, in any arrangement)
 const nextId=(layout,stem)=>{const used=new Set((layout.added||[]).map(a=>a.id));let i=1;while(used.has('my-'+stem+'-'+i))i++;return 'my-'+stem+'-'+i;};
 class InteriorEditor{
  constructor(editor,instanceId){
   this.editor=editor;this.id=instanceId;this.yaw=0;this.closed=false;this.selected=null;this.armed=null;this.drag=null;
   const entry=S.resolve(editor.lesson,instanceId);if(!entry?.profile.generated)throw Error('INTERIOR_NOT_READY');
   const dialog=document.createElement('dialog');this.dialog=dialog;dialog.className='interior-editor-dialog';
   dialog.innerHTML='<header class="row spread"><strong data-ie="title">실내 편집</strong><button type="button" data-ie="close">닫기</button></header><div class="interior-editor-body"><div class="interior-editor-stage"><canvas data-ie="scene" tabindex="0" aria-label="실내 편집 화면 · 물건을 눌러 고르고 끌어서 옮깁니다"></canvas><div class="row wrap interior-editor-view"><button type="button" data-ie="turn-view">보는 방향 돌리기</button><span class="fineprint" data-ie="hint">물건을 눌러 고르고 끌어서 옮깁니다. 노란 문 손잡이를 끌면 문이 벽을 따라 움직입니다.</span></div></div><aside class="interior-editor-side"><section><h4>고른 물건</h4><p class="fineprint" data-ie="picked">물건을 눌러 고르세요.</p><div class="row wrap"><button type="button" data-ie="turn">90° 돌리기</button><button type="button" data-ie="remove">빼기</button></div><div class="row wrap interior-editor-nudge"><button type="button" data-ie="nudge" data-dx="-1" data-dz="0" aria-label="왼쪽으로 옮기기">←</button><button type="button" data-ie="nudge" data-dx="0" data-dz="-1" aria-label="안쪽으로 옮기기">↑</button><button type="button" data-ie="nudge" data-dx="0" data-dz="1" aria-label="문 쪽으로 옮기기">↓</button><button type="button" data-ie="nudge" data-dx="1" data-dz="0" aria-label="오른쪽으로 옮기기">→</button></div></section><section><h4>놓기</h4><label>가구 <select data-ie="piece"></select></label><button type="button" data-ie="add-piece">가구 놓기</button><label>카탈로그 소품 <input type="search" data-ie="prop-search" placeholder="이름으로 찾기"></label><select data-ie="prop" aria-label="카탈로그 소품"></select><button type="button" data-ie="add-prop">소품 놓기</button><p class="fineprint">놓기를 누른 뒤 바닥을 누르면 그 자리에 놓입니다.</p></section><section data-ie="object-box"><h4>살펴볼 물건</h4><p class="fineprint" data-ie="object-hint">물건을 고르면, 학생이 다가가 살펴볼 내용을 적을 수 있습니다.</p><label>제목 (40자) <input data-ie="obj-title" maxlength="40"></label><label>글 (300자) <textarea data-ie="obj-text" maxlength="300" rows="3"></textarea></label><label>질문 (선택, 300자) <textarea data-ie="obj-question" maxlength="300" rows="2"></textarea></label><div class="row wrap"><button type="button" data-ie="obj-save">내용 저장</button><button type="button" data-ie="obj-clear">살펴보기 빼기</button></div></section><section><h4>수업 장소</h4><select data-ie="place" aria-label="수업 장소"></select><div class="row wrap"><button type="button" data-ie="place-in">이 방에 두기</button><button type="button" data-ie="place-out">밖으로 빼기</button></div></section><section><h4>배치</h4><div class="row wrap"><button type="button" data-ie="variant">다시 생성</button><button type="button" data-ie="reset">자동 배치로 되돌리기</button><button type="button" data-ie="undo">되돌리기</button></div></section><p class="fineprint" data-ie="status" role="status" aria-live="polite"></p></aside></div>';
   this.$=id=>dialog.querySelector('[data-ie="'+id+'"]');
   document.body.append(dialog);dialog.showModal();if(editor.view)editor.view.suspended=true;
   const canvas=this.$('scene');this.canvas=canvas;
   this.renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));this.renderer.outputEncoding=T.sRGBEncoding;
   this.camera=new T.PerspectiveCamera(40,1,.1,200);this.rooms=new window.EduInteriorView();this.raycaster=new T.Raycaster();
   const material=(color,opacity=.45)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
   this.ghost=new T.Mesh(new T.BoxGeometry(1,1,1),material(0x3a9a6a));this.ghost.visible=false;this.ghost.renderOrder=5;
   this.mark=new T.Mesh(new T.BoxGeometry(1,1,1),material(0xe0a43c,.35));this.mark.visible=false;
   this.clear=new T.Mesh(new T.PlaneGeometry(1,1),material(0xe8c45a,.28));this.clear.rotation.x=-Math.PI/2;
   this.handle=new T.Mesh(new T.BoxGeometry(.9,.12,.45),new T.MeshBasicMaterial({color:0xe0b23c}));this.handle.name='door-handle';
   // the lists: pieces a made room has, the catalog's props (found by name), the lesson's places
   this.$('piece').replaceChildren(...S.ADD_PIECES.map(k=>{const o=document.createElement('option');o.value=k;o.textContent=LABELS[k]||k;return o;}));
   this.props=(window.EduAssets?.list?.()||[]).filter(s=>s.category==='prop'&&s.collision&&s.collision.blocking!==false&&!s.walkSurface).sort((a,b)=>String(a.name).localeCompare(String(b.name),'ko'));
   this.fillProps();this.fillPlaces();
   const safe=fn=>(...args)=>{try{fn(...args);}catch(e){this.say(explain(e),true);}};
   this.$('close').onclick=()=>this.dispose();dialog.addEventListener('cancel',e=>{e.preventDefault();if(this.armed||this.drag){this.disarm();return;}this.dispose();});
   this.$('turn-view').onclick=()=>{this.yaw=(this.yaw+Math.PI/2)%(Math.PI*2);this.fitKey=null;this.draw();};
   this.$('prop-search').oninput=()=>this.fillProps();
   this.$('add-piece').onclick=()=>this.arm({kind:'piece',piece:this.$('piece').value});
   this.$('add-prop').onclick=()=>{const assetId=this.$('prop').value;if(assetId)this.arm({kind:'model',assetId});};
   this.$('place-in').onclick=()=>{const id=this.$('place').value;if(id)this.arm({kind:'place',id});};
   this.$('place-out').onclick=safe(()=>this.placeOutside());
   this.$('turn').onclick=safe(()=>this.selected&&this.change(this.selected,{turn:90},'물건을 돌렸습니다.'));
   this.$('remove').onclick=safe(()=>this.selected&&this.removePiece(this.selected));
   for(const b of dialog.querySelectorAll('[data-ie="nudge"]'))b.onclick=safe(()=>{if(!this.selected)return;const [dx,dz]=this.screenStep(Number(b.dataset.dx),Number(b.dataset.dz)),p=this.piece(this.selected);if(p)this.change(this.selected,{x:p.x+dx*SNAP*2,z:p.z+dz*SNAP*2},'물건을 옮겼습니다.');});
   this.$('variant').onclick=safe(()=>this.edit(layout=>{const kept=layout.added?{added:layout.added}:{};return{...kept,variant:((layout.variant||0)+1)%100};},'가구를 다시 배치했습니다. 직접 놓은 물건은 그대로 둡니다.'));
   this.$('obj-save').onclick=safe(()=>{const id=this.selected,title=this.$('obj-title').value.trim();if(!id)return;if(!title)throw Error('살펴볼 물건의 제목을 적어 주세요.');
    const info={title,text:this.$('obj-text').value.trim(),question:this.$('obj-question').value.trim()};
    const p=this.piece(id);
    // an automatic piece becomes one the teacher put there (same shape, same place), so it stays when the room is furnished again
    if(p?.source==='generated'){const mine=nextId(this.binding()?.layout||{},p.recipe.piece);
     this.edit(layout=>S.adopt(layout,p,mine,{info}),'‘'+title+'’을(를) 살펴볼 물건으로 저장했습니다. 자동 가구가 직접 놓은 가구로 바뀌어, 다시 생성하거나 문을 옮겨도 그 자리에 남습니다.');this.pick(mine);return;}
    this.edit(layout=>({...layout,added:(layout.added||[]).map(a=>a.id===id?{...a,info}:a)}),'‘'+title+'’을(를) 살펴볼 물건으로 저장했습니다. 학생이 다가가면 "살펴보기"가 보입니다.');});
   this.$('obj-clear').onclick=safe(()=>{const id=this.selected;if(!id)return;this.edit(layout=>({...layout,added:(layout.added||[]).map(a=>{if(a.id!==id)return a;const {info,...rest}=a;return rest;})}),'살펴보기를 뺐습니다. 물건은 그대로 둡니다.');});
   this.$('reset').onclick=safe(()=>this.edit(()=>null,'자동 배치로 되돌렸습니다.'));
   this.$('undo').onclick=safe(()=>{this.editor.undo();this.selected=null;this.refresh();});
   canvas.addEventListener('pointerdown',safe(e=>this.down(e)));canvas.addEventListener('pointermove',e=>this.move(e));
   canvas.addEventListener('pointerup',safe(e=>this.up(e)));canvas.addEventListener('pointercancel',()=>{const door=this.drag?.door;this.disarm();if(door)this.refresh();});
   canvas.addEventListener('keydown',safe(e=>{if((e.key==='Delete'||e.key==='Backspace')&&this.selected){e.preventDefault();this.removePiece(this.selected);}if(e.key==='r'&&this.selected)this.change(this.selected,{turn:90},'물건을 돌렸습니다.');}));
   this.resize=()=>{this.fitKey=null;this.draw();};window.addEventListener('resize',this.resize);
   // catalog props arrive after the room is drawn: draw again while any is on its way
   this.timer=setInterval(()=>{if(this.model&&Object.values(this.model.props||{}).some(v=>v==='loading')){this.loading=true;}else if(this.loading){this.loading=false;this.draw();}if(this.loading)this.draw();},400);
   this.refresh();canvas.focus();
  }
  // ---- what is on screen
  entry(lesson=this.editor.lesson){return S.resolve(lesson,this.id);}
  binding(lesson=this.editor.lesson){return S.bindingList(lesson).find(b=>b.instanceId===this.id);}
  piece(id,room=this.room){return room?.pieces.find(p=>p.id===id);}
  say(text,error=false){const node=this.$('status');node.textContent=text||'';node.classList.toggle('error',Boolean(error));}
  fillProps(){const q=this.$('prop-search').value.trim().toLowerCase(),list=this.props.filter(s=>!q||String(s.name).toLowerCase().includes(q)||s.id.toLowerCase().includes(q)).slice(0,60);
   this.$('prop').replaceChildren(...list.map(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.name+' ('+s.collision.width.toFixed(1)+'×'+s.collision.depth.toFixed(1)+')';return o;}));this.$('add-prop').disabled=!list.length;}
  fillPlaces(){const spaceId='interior:'+this.id,keep=this.$('place').value;this.$('place').replaceChildren(...(this.editor.lesson.landmarks||[]).map(p=>{const o=document.createElement('option');o.value=p.id;o.textContent=p.name+(p.space===spaceId?' · 이 방':p.space?' · 다른 건물':'');return o;}));if(keep)this.$('place').value=keep;
   const place=(this.editor.lesson.landmarks||[]).find(p=>p.id===this.$('place').value);this.$('place-out').disabled=!place||place.space!==spaceId;}
  refresh(){
   if(this.closed)return;const entry=this.entry();if(!entry?.profile.generated){this.say('이 건물의 출입 연결이 없어졌습니다. 실내 편집을 닫습니다.',true);this.dispose();return;}
   this.room=entry.profile;this.$('title').textContent='실내 편집 · '+(entry.spec?.name||this.id)+' ('+this.room.name+', '+this.room.width+'×'+this.room.depth+')';
   if(this.selected&&!this.piece(this.selected))this.selected=null;
   if(this.modelId!==this.room.id){if(this.model){this.scene?.remove(this.model.scene);this.rooms.release(this.model);}this.model=this.rooms.boxModel(this.room);this.modelId=this.room.id;
    this.scene=new T.Scene();this.scene.background=new T.Color(0xe6e5d9);this.scene.add(new T.HemisphereLight(0xfff8e9,0x9eaa9a,.8));const sun=new T.DirectionalLight(0xffffff,.45);sun.position.set(-4,9,5);this.scene.add(sun);
    this.scene.add(this.model.scene,this.ghost,this.mark,this.handle,this.clear);this.rooms.scene=this.scene;this.rooms.placeKey=null;this.fitKey=null;}
   this.rooms.places(this.editor.lesson,'interior:'+this.id,null);
   this.handle.position.set(this.room.exit.x,.07,this.room.depth/2-.3);
   const dw=this.room.doorway;if(dw){this.clear.position.set(dw.x,.02,dw.z);this.clear.scale.set(dw.width,dw.depth,1);}
   this.fillPlaces();this.pick(this.selected);this.draw();
  }
  pick(id){
   this.selected=id;const p=id&&this.piece(id);
   this.$('picked').textContent=p?(LABELS[p.kind]||p.kind)+' · '+p.id+(p.source==='added'?' (직접 놓음)':'')+' · X '+p.x+', Z '+p.z+(p.rotation?' · '+p.rotation+'°':''):'물건을 눌러 고르세요.';
   for(const k of ['turn','remove'])this.$(k).disabled=!p;
   // the object's words: only for a piece the teacher put there
   const added=p?.source==='added'&&this.binding()?.layout?.added?.find(a=>a.id===p.id),info=added?.info;
   const adoptable=p?.source==='generated'&&Boolean(p.recipe);
   for(const k of ['obj-title','obj-text','obj-question','obj-save'])this.$(k).disabled=!added&&!adoptable;this.$('obj-clear').disabled=!info;
   if(this.objectFor!==(p?.id||null)+':'+this.room.id){this.objectFor=(p?.id||null)+':'+this.room.id;this.$('obj-title').value=info?.title||'';this.$('obj-text').value=info?.text||'';this.$('obj-question').value=info?.question||'';}
   this.$('object-hint').textContent=!p?'물건을 고르면, 학생이 다가가 살펴볼 내용을 적을 수 있습니다.':adoptable?'자동으로 놓인 물건입니다. 내용을 저장하면 같은 모양의 직접 놓은 물건으로 바뀌어, 다시 생성하거나 문을 옮겨도 그 자리에 남습니다.':!added?'이 물건은 살펴볼 물건으로 만들 수 없습니다.':info?'살펴볼 물건입니다. 학생이 1.5칸 안으로 다가가면 살펴볼 수 있습니다.':'제목과 글을 적고 저장하면 살펴볼 물건이 됩니다.';for(const b of this.dialog.querySelectorAll('[data-ie="nudge"]'))b.disabled=!p;
   this.mark.visible=Boolean(p);if(p){this.mark.position.set(p.x,.6,p.z);this.mark.scale.set(p.width+.12,1.2,p.depth+.12);}
   this.draw();
  }
  draw(){
   if(this.closed||!this.scene)return;const canvas=this.canvas,width=canvas.clientWidth||640,height=canvas.clientHeight||420,p=this.room;
   if(canvas.width!==Math.round(width*this.renderer.getPixelRatio())||canvas.height!==Math.round(height*this.renderer.getPixelRatio()))this.renderer.setSize(width,height,false);
   const key=[p.width,p.depth,this.yaw,width,height].join();
   if(this.fitKey!==key){this.fitKey=key;this.camera.aspect=width/height;this.camera.updateProjectionMatrix();const tilt=1.05;
    const fits=d=>{this.rooms.camera=this.camera;this.rooms.place(p,this.yaw,tilt,d);for(const x of [-p.width/2,p.width/2])for(const y of [0,p.height])for(const z of [-p.depth/2,p.depth/2]){const v=new T.Vector3(x,y,z).project(this.camera);if(Math.abs(v.x)>.92||Math.abs(v.y)>.92||v.z>1)return false;}return true;};
    let near=2,far=120;for(let i=0;i<14;i++){const mid=(near+far)/2;if(fits(mid))far=mid;else near=mid;}this.rooms.place(p,this.yaw,tilt,far);}
   const c=Math.cos(this.yaw),s=Math.sin(this.yaw);
   for(const part of this.model.meshes){const name=part.parent?.name||'';part.visible=!((name.startsWith('wall-south')||name==='door-lintel')&&c>.25)&&!(name.startsWith('wall-north')&&c<-.25)&&!(name.startsWith('wall-east')&&s>.25)&&!(name.startsWith('wall-west')&&s<-.25);}
   this.renderer.render(this.scene,this.camera);
  }
  // a step on screen (right, toward the viewer) as a step in the room
  screenStep(dx,dz){const c=Math.round(Math.cos(this.yaw)),s=Math.round(Math.sin(this.yaw));return[dx*c+dz*s,-dx*s+dz*c];}
  // ---- pointing
  ray(e){const r=this.canvas.getBoundingClientRect();this.raycaster.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);return this.raycaster;}
  floorAt(e){const hit=new T.Vector3();if(!this.ray(e).ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),hit))return null;return{x:snap(hit.x),z:snap(hit.z)};}
  pieceAt(e){
   const ray=this.ray(e);if(ray.intersectObject(this.handle).length)return'door';
   for(const hit of ray.intersectObjects(this.model.scene.children,true)){if(!hit.object.visible)continue;let o=hit.object;while(o&&o.parent!==this.model.scene)o=o.parent;const name=(o?.name||'').replace(/^(model|prop)-/,'');
    const p=this.room.pieces.find(x=>name===x.id||name.startsWith(x.id+'-')||name==='added-'+x.id||name.startsWith('added-'+x.id+'-'));if(p)return p.id;}
   return null;
  }
  arm(what){this.disarm();this.armed=what;this.say(what.kind==='place'?'방 안의 바닥을 누르면 그 자리에 수업 장소를 둡니다. (Esc: 그만두기)':'바닥을 누르면 그 자리에 놓습니다. (Esc: 그만두기)');this.canvas.focus();}
  disarm(){this.$('hint').textContent=HINT;this.armed=null;this.drag=null;this.ghost.visible=false;this.say('');this.draw();}
  down(e){
   if(e.button!==0)return;this.canvas.focus();const at=this.floorAt(e);
   if(this.armed){if(!at)return;const a=this.armed;this.armed=null;this.ghost.visible=false;
    if(a.kind==='place')return this.placeInside(a.id,at);
    try{return this.edit(layout=>{const id=nextId(layout,a.kind==='model'?'prop':a.piece);return{...layout,added:[...(layout.added||[]),{id,piece:a.kind==='model'?'model':a.piece,x:at.x,z:at.z,...(a.kind==='model'?{assetId:a.assetId}:{})}]};},a.kind==='model'?'소품을 놓았습니다.':'가구를 놓았습니다.');}catch(e){this.armed=a;throw e;}}
   const id=this.pieceAt(e);
   if(id==='door'){this.drag={door:true,x:this.room.exit.x};this.canvas.setPointerCapture(e.pointerId);return;}
   this.pick(id);if(id&&at){const p=this.piece(id);this.drag={id,dx:p.x-at.x,dz:p.z-at.z,x:p.x,z:p.z,moved:false};this.canvas.setPointerCapture(e.pointerId);}
  }
  move(e){
   const at=this.floorAt(e);if(!at)return;
   if(this.drag?.door){const x=Math.max(-(this.room.width/2-1.1),Math.min(this.room.width/2-1.1,at.x));this.drag.x=x;this.handle.position.x=x;this.draw();return;}
   if(this.drag){const x=snap(at.x+this.drag.dx),z=snap(at.z+this.drag.dz);if(x===this.drag.x&&z===this.drag.z)return;this.drag.x=x;this.drag.z=z;this.drag.moved=true;this.preview(this.withMove(this.drag.id,{x,z}),this.drag.id);return;}
   if(this.armed&&this.armed.kind!=='place'){const a=this.armed;if(a.at&&a.at.x===at.x&&a.at.z===at.z)return;a.at=at;
    this.preview(layout=>({...layout,added:[...(layout.added||[]),{id:'ghost-piece',piece:a.kind==='model'?'model':a.piece,x:at.x,z:at.z,...(a.kind==='model'?{assetId:a.assetId}:{})}]}),'ghost-piece');}
  }
  up(e){
   if(!this.drag)return;const d=this.drag;this.drag=null;this.ghost.visible=false;
   if(d.door){if(Math.abs(d.x-this.room.exit.x)<.05){this.refresh();return;}const next=L.clone(this.editor.lesson),entrance=S.doorEntrance(next,this.id,d.x),b=S.bindingList(next).find(x=>x.instanceId===this.id);
    if(b?.layout){const keep={...(b.layout.variant?{variant:b.layout.variant}:{}),...(b.layout.added?{added:b.layout.added}:{})};if(Object.keys(keep).length)b.layout=keep;else delete b.layout;}
    try{next.interiors=S.connect(next,L.worldFor(next),this.id,null,entrance);this.editor.commit(next,'문을 옮기고 접근 통로를 다시 이었습니다. 자동으로 놓인 가구는 새 문에 맞춰 다시 놓입니다.');}
    catch(e){const why=e.message==='INTERIOR_LAYOUT_BLOCKED'&&WHY[S.generatedProfile?.(next,next.assets.find(a=>a.id===this.id),window.EduAssets.get(next.assets.find(a=>a.id===this.id).assetId),{...S.bindingList(next).find(b=>b.instanceId===this.id),entrance})?.blockedBy?.why];throw why?Error('문을 그 자리로 옮기면 직접 놓은 물건이 맞지 않습니다. '+why):e;}finally{this.refresh();}return;}
   if(d.moved)this.change(d.id,{x:d.x,z:d.z},'물건을 옮겼습니다.');else this.draw();
  }
  // where a change would put a piece, drawn as a box: green if it fits, red if it does not
  preview(make,id){
   let room=null,fits=false;try{const lesson=this.draft(make);room=this.entry(lesson)?.profile;fits=Boolean(room)&&!room.blocked;if(fits)S.checkPlaces(lesson);}catch{fits=false;}
   const p=room&&this.piece(id,room);if(!p){this.ghost.visible=false;this.draw();return;}
   this.ghost.visible=true;this.ghost.position.set(p.x,.55,p.z);this.ghost.scale.set(p.width,1.1,p.depth);this.ghost.material.color.set(fits?0x3a9a6a:0xd04a3a);
   this.$('hint').textContent=fits?'여기에 놓을 수 있습니다.':'여기에는 놓을 수 없습니다. '+(WHY[room?.blockedBy?.why]||'수업 장소와 겹치지 않는지 확인해 주세요.');this.draw();
  }
  // ---- changes: a layout made from the current one (null: no layout), as a lesson
  draft(make){const next=L.clone(this.editor.lesson),b=S.bindingList(next).find(x=>x.instanceId===this.id);if(!b)throw Error('INTERIOR_NOT_READY');const layout=make(L.clone(b.layout||{}));
   const clean=layout&&Object.fromEntries(Object.entries(layout).filter(([,v])=>v!==undefined&&!(Array.isArray(v)&&!v.length)&&v!==0));if(clean&&Object.keys(clean).length)b.layout=clean;else delete b.layout;return next;}
  edit(make,text){const next=this.draft(make);try{this.editor.commit(next,text);this.say(text);}catch(e){const why=WHY[this.entry(next)?.profile.blockedBy?.why];if(why&&e.message==='INTERIOR_LAYOUT_BLOCKED')throw Error('실내 배치가 막혀 있습니다. '+why);throw e;}finally{this.refresh();}}
  withMove(id,{x,z,turn=0}){return layout=>{
   const added=(layout.added||[]).find(a=>a.id===id);
   if(added){const rotation=((added.rotation||0)+turn)%360;return{...layout,added:layout.added.map(a=>a.id===id?{...a,...(x!==undefined?{x,z}:{}),rotation}:a)};}
   const p=this.piece(id),before=(layout.moved||[]).find(m=>m.id===id),rotation=(((before?.rotation)||0)+turn)%360;
   return{...layout,moved:[...(layout.moved||[]).filter(m=>m.id!==id),{id,x:x??p.x,z:z??p.z,rotation}]};};}
  change(id,{x,z,turn},text){this.edit(this.withMove(id,{x,z,turn}),text);}
  removePiece(id){const p=this.piece(id);if(!p)return;this.edit(layout=>p.source==='added'?{...layout,added:layout.added.filter(a=>a.id!==id)}:{...layout,moved:(layout.moved||[]).filter(m=>m.id!==id),removed:[...(layout.removed||[]),id]},'물건을 뺐습니다.');this.pick(null);}
  placeInside(placeId,at){const next=L.clone(this.editor.lesson),place=next.landmarks.find(p=>p.id===placeId);if(!place)return;Object.assign(place,{x:at.x,z:at.z,space:'interior:'+this.id});
   try{this.editor.commit(next,place.name+'을(를) 이 방 안에 두었습니다.');this.say(place.name+'을(를) 이 방 안에 두었습니다.');}finally{this.refresh();}}
  placeOutside(){const next=L.clone(this.editor.lesson),place=next.landmarks.find(p=>p.id===this.$('place').value),entry=this.entry();if(!place||!entry)return;delete place.space;place.x=entry.outside.x;place.z=entry.outside.z;
   try{this.editor.commit(next,place.name+'을(를) 건물 밖 문 앞으로 옮겼습니다.');this.say(place.name+'을(를) 건물 밖 문 앞으로 옮겼습니다.');}finally{this.refresh();}}
  dispose(){if(this.closed)return;this.closed=true;clearInterval(this.timer);window.removeEventListener('resize',this.resize);if(this.model)this.rooms.release(this.model);
   for(const m of [this.ghost,this.mark,this.handle,this.clear]){m.geometry.dispose();m.material.dispose();}this.rooms.placeGroup?.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
   this.renderer.dispose();this.dialog.close();this.dialog.remove();if(this.editor.view){this.editor.view.suspended=false;this.editor.render?.();}if(this.editor.interiorEditor===this)this.editor.interiorEditor=null;}
 }
 window.EduInteriorEditor=InteriorEditor;
})();
