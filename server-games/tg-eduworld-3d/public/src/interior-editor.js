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
 const nextId=(used,stem)=>{let i=1;while(used.has('my-'+stem+'-'+i))i++;return 'my-'+stem+'-'+i;};
 // conversations to start from (the teacher changes the words): asking the way, buying something, a clinic's desk
 const TALKS={
  way:{name:'안내원',start:'n1',nodes:[{id:'n1',text:'Hello! Can I help you?',choices:[{text:'Where is the library?',next:'n2',mark:'good'},{text:'Library where?',next:'n3',mark:'retry'}]},
   {id:'n2',text:'Go straight and turn left. It is next to the bank.',write:{prompt:'Say thank you.',next:'n4'}},{id:'n3',text:'Sorry? Can you ask me in a full sentence?',choices:[{text:'Where is the library?',next:'n2',mark:'good'}]},{id:'n4',text:'You are welcome. Have a nice day!',choices:[{text:'Bye!'}]}]},
  shop:{name:'가게 주인',start:'n1',nodes:[{id:'n1',text:'어서 오세요. 무엇을 찾으세요?',choices:[{text:'공책 두 권 주세요.',next:'n2'},{text:'그냥 둘러볼게요.',next:'n4'}]},
   {id:'n2',text:'한 권에 800원이에요. 모두 얼마일까요?',write:{prompt:'값을 적어 보세요.',next:'n3'}},{id:'n3',text:'고맙습니다. 또 오세요!',choices:[{text:'안녕히 계세요.'}]},{id:'n4',text:'천천히 보세요.',choices:[{text:'고맙습니다.'}]}]},
  clinic:{name:'접수 직원',start:'n1',nodes:[{id:'n1',text:'안녕하세요. 어디가 불편해서 오셨어요?',choices:[{text:'배가 아파요.',next:'n2'},{text:'열이 나요.',next:'n2'}]},
   {id:'n2',text:'언제부터 그랬는지 말해 줄래요?',write:{prompt:'언제부터 아팠는지 적어요.',next:'n3'}},{id:'n3',text:'접수했어요. 진료실 앞에서 기다려 주세요.',choices:[{text:'네, 고맙습니다.'}]}]}
 };
 const el=(tag,props={},...children)=>{const node=document.createElement(tag);for(const [k,v] of Object.entries(props)){if(k==='text')node.textContent=v;else if(k in node)node[k]=v;else node.setAttribute(k,v);}node.append(...children);return node;};
 // the conversation editor: each node's words, then either up to 3 answers (each going to a node or ending) or a
 // line to write. read() gives the conversation as the lesson keeps it (checked when it is saved)
 class TalkForm{
  constructor(host){this.host=host;this.talk=null;}
  show(talk){this.talk=JSON.parse(JSON.stringify(talk));this.render();}
  nextOptions(value){const select=el('select',{'aria-label':'다음 말'});select.append(el('option',{value:'',text:'대화 끝'}),...this.talk.nodes.map(n=>el('option',{value:n.id,text:'→ '+n.id})));select.value=value||'';return select;}
  render(){
   const t=this.talk,rows=t.nodes.map((n,i)=>{
    const box=el('div',{className:'talk-node'}),head=el('div',{className:'row spread'},el('strong',{text:'말 '+n.id+(n.id===t.start?' (시작)':'')}));
    const del=el('button',{type:'button',text:'삭제',className:'small quiet'});del.disabled=t.nodes.length<=1||n.id===t.start;del.onclick=()=>{this.read();t.nodes.splice(i,1);for(const m of t.nodes){for(const c of m.choices||[])if(c.next===n.id)delete c.next;if(m.write?.next===n.id)delete m.write.next;}this.render();};head.append(del);
    const text=el('textarea',{rows:2,maxLength:160,value:n.text,'aria-label':'말 '+n.id+'의 내용','data-talk':'text'});
    const kind=el('select',{'aria-label':'답하는 방법','data-talk':'kind'},el('option',{value:'choices',text:'고르기'}),el('option',{value:'write',text:'적어 보내기'}));kind.value=n.write?'write':'choices';
    kind.onchange=()=>{this.read();if(kind.value==='write'){delete n.choices;n.write={prompt:'',...(n.write||{})};}else{delete n.write;n.choices=[{text:''}];}this.render();};
    box.append(head,text,el('label',{},'답하는 방법 ',kind));
    if(n.write)box.append(el('label',{},'적을 것 (60자) ',el('input',{maxLength:60,value:n.write.prompt||'','data-talk':'prompt'})),el('label',{},'보낸 뒤 ',(()=>{const next=this.nextOptions(n.write.next);next.dataset.talk='write-next';return next;})()));
    else{for(const [k,c] of n.choices.entries()){const mark=el('select',{'aria-label':'표시','data-talk':'mark'},el('option',{value:'',text:'표시 없음'}),el('option',{value:'good',text:'좋은 답'}),el('option',{value:'retry',text:'다시'}));mark.value=c.mark||'';
      const next=this.nextOptions(c.next);next.dataset.talk='next';const drop=el('button',{type:'button',text:'×',className:'small quiet','aria-label':'고를 것 빼기'});drop.disabled=n.choices.length<=1;drop.onclick=()=>{this.read();n.choices.splice(k,1);this.render();};
      box.append(el('div',{className:'talk-choice','data-choice':String(k)},el('input',{maxLength:60,value:c.text,placeholder:'학생이 고르는 말','data-talk':'choice'}),next,mark,drop));}
     const more=el('button',{type:'button',text:'+ 고를 것',className:'small'});more.disabled=n.choices.length>=3;more.onclick=()=>{this.read();n.choices.push({text:''});this.render();};box.append(more);}
    box.dataset.node=n.id;return box;});
   const add=el('button',{type:'button',text:'+ 말 추가',className:'small'});add.disabled=t.nodes.length>=S.MAX_NODES;
   add.onclick=()=>{this.read();let k=1;while(t.nodes.some(n=>n.id==='n'+k))k++;t.nodes.push({id:'n'+k,text:'',choices:[{text:''}]});this.render();};
   this.host.replaceChildren(...rows,add);
  }
  read(){
   const t=this.talk;for(const box of this.host.querySelectorAll('.talk-node')){const n=t.nodes.find(x=>x.id===box.dataset.node);if(!n)continue;const get=k=>box.querySelector('[data-talk="'+k+'"]');
    n.text=get('text').value;if(n.write){n.write.prompt=get('prompt').value;const next=get('write-next').value;if(next)n.write.next=next;else delete n.write.next;}
    else n.choices=[...box.querySelectorAll('.talk-choice')].map(row=>{const q=k=>row.querySelector('[data-talk="'+k+'"]').value;return{text:q('choice'),...(q('next')?{next:q('next')}:{}),...(q('mark')?{mark:q('mark')}:{})};});}
   return t;
  }
 }
 class InteriorEditor{
  constructor(editor,instanceId){
   this.editor=editor;this.id=instanceId;this.yaw=0;this.closed=false;this.selected=null;this.armed=null;this.drag=null;
   const entry=S.resolve(editor.lesson,instanceId);if(!entry?.profile.generated)throw Error('INTERIOR_NOT_READY');
   const dialog=document.createElement('dialog');this.dialog=dialog;dialog.className='interior-editor-dialog';
   dialog.innerHTML='<header class="row spread"><strong data-ie="title">실내 편집</strong><button type="button" data-ie="close">닫기</button></header><div class="interior-editor-body"><div class="interior-editor-stage"><canvas data-ie="scene" tabindex="0" aria-label="실내 편집 화면 · 물건을 눌러 고르고 끌어서 옮깁니다"></canvas><div class="row wrap interior-editor-view"><button type="button" data-ie="turn-view">보는 방향 돌리기</button><span class="fineprint" data-ie="hint">물건을 눌러 고르고 끌어서 옮깁니다. 노란 문 손잡이를 끌면 문이 벽을 따라 움직입니다.</span></div></div><aside class="interior-editor-side"><section data-ie="floors-box"><h4>층</h4><div class="row wrap interior-editor-floors" data-ie="floor-tabs" role="group" aria-label="편집할 층"></div><div class="row wrap"><label>지상 <select data-ie="floors-up"><option value="1">1층</option><option value="2">2층</option><option value="3">3층</option></select></label><label>지하 <select data-ie="floors-down"><option value="0">없음</option><option value="1">1층</option><option value="2">2층</option></select></label><button type="button" data-ie="floors-save">층 저장</button></div><p class="fineprint">지상과 지하를 합해 4개 층까지입니다. 층은 앞쪽 방 옆의 계단으로 오갑니다.</p></section><section data-ie="rooms-box"><h4>방</h4><label class="check"><input type="checkbox" data-ie="split"> 방 나누기</label><p class="fineprint" data-ie="split-hint"></p><div data-ie="room-fields"><select data-ie="room" aria-label="방"></select><label>이름 (20자) <input data-ie="room-name" maxlength="20"></label><label>용도 <select data-ie="room-use"></select></label><div class="row wrap"><button type="button" data-ie="room-save">방 저장</button><button type="button" data-ie="split-variant">방 나누기 다시 생성</button></div></div></section><section><h4>고른 물건</h4><p class="fineprint" data-ie="picked">물건을 눌러 고르세요.</p><div class="row wrap"><button type="button" data-ie="turn">90° 돌리기</button><button type="button" data-ie="remove">빼기</button></div><div class="row wrap interior-editor-nudge"><button type="button" data-ie="nudge" data-dx="-1" data-dz="0" aria-label="왼쪽으로 옮기기">←</button><button type="button" data-ie="nudge" data-dx="0" data-dz="-1" aria-label="안쪽으로 옮기기">↑</button><button type="button" data-ie="nudge" data-dx="0" data-dz="1" aria-label="문 쪽으로 옮기기">↓</button><button type="button" data-ie="nudge" data-dx="1" data-dz="0" aria-label="오른쪽으로 옮기기">→</button></div></section><section><h4>놓기</h4><label>가구 <select data-ie="piece"></select></label><button type="button" data-ie="add-piece">가구 놓기</button><label>카탈로그 소품 <input type="search" data-ie="prop-search" placeholder="이름으로 찾기"></label><select data-ie="prop" aria-label="카탈로그 소품"></select><button type="button" data-ie="add-prop">소품 놓기</button><label>인물 <select data-ie="person"></select></label><button type="button" data-ie="add-person">인물 놓기</button><p class="fineprint">놓기를 누른 뒤 바닥을 누르면 그 자리에 놓입니다.</p></section><section data-ie="object-box"><h4>살펴볼 물건</h4><p class="fineprint" data-ie="object-hint">물건을 고르면, 학생이 다가가 살펴볼 내용을 적을 수 있습니다.</p><label>제목 (40자) <input data-ie="obj-title" maxlength="40"></label><label>글 (300자) <textarea data-ie="obj-text" maxlength="300" rows="3"></textarea></label><label>질문 (선택, 300자) <textarea data-ie="obj-question" maxlength="300" rows="2"></textarea></label><div class="row wrap"><button type="button" data-ie="obj-save">내용 저장</button><button type="button" data-ie="obj-clear">살펴보기 빼기</button></div></section><section data-ie="talk-box" hidden><h4>인물 대화</h4><p class="fineprint">학생이 1.5칸 안으로 다가가 "말 걸기"를 누르면 시작 말부터 대화합니다. 고른 답과 적은 말은 교사 화면에 남습니다.</p><label>이름 (20자) <input data-ie="talk-name" maxlength="20"></label><div class="row wrap"><select data-ie="talk-template" aria-label="대화 틀"><option value="way">길 묻기 (영어)</option><option value="shop">물건 사기</option><option value="clinic">진료 접수</option></select><button type="button" data-ie="talk-apply">틀로 바꾸기</button></div><div data-ie="talk-nodes"></div><div class="row wrap"><button type="button" class="primary" data-ie="talk-save">대화 저장</button><button type="button" data-ie="talk-try">미리 해 보기</button></div><div data-ie="talk-preview" class="talk-preview" hidden></div></section><section><h4>수업 장소</h4><select data-ie="place" aria-label="수업 장소"></select><div class="row wrap"><button type="button" data-ie="place-in">이 방에 두기</button><button type="button" data-ie="place-out">밖으로 빼기</button></div></section><section><h4>배치</h4><div class="row wrap"><button type="button" data-ie="variant">다시 생성</button><button type="button" data-ie="reset">자동 배치로 되돌리기</button><button type="button" data-ie="undo">되돌리기</button></div></section><p class="fineprint" data-ie="status" role="status" aria-live="polite"></p></aside></div>';
   this.$=id=>dialog.querySelector('[data-ie="'+id+'"]');
   document.body.append(dialog);dialog.showModal();if(editor.view)editor.view.suspended=true;
   const canvas=this.$('scene');this.canvas=canvas;
   this.renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));this.renderer.outputEncoding=T.sRGBEncoding;
   this.camera=new T.PerspectiveCamera(40,1,.1,200);this.rooms=new window.EduInteriorView();this.raycaster=new T.Raycaster();
   const material=(color,opacity=.45)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
   this.ghost=new T.Mesh(new T.BoxGeometry(1,1,1),material(0x3a9a6a));this.ghost.visible=false;this.ghost.renderOrder=5;
   this.mark=new T.Mesh(new T.BoxGeometry(1,1,1),material(0xe0a43c,.35));this.mark.visible=false;
   this.clear=new T.Mesh(new T.PlaneGeometry(1,1),material(0xe8c45a,.28));this.clear.rotation.x=-Math.PI/2;
   this.innerHandles=[];this.roomMark=new T.Mesh(new T.PlaneGeometry(1,1),material(0x7fb08f,.18));this.roomMark.rotation.x=-Math.PI/2;this.roomMark.visible=false;
   this.handle=new T.Mesh(new T.BoxGeometry(.9,.12,.45),new T.MeshBasicMaterial({color:0xe0b23c}));this.handle.name='door-handle';
   // the lists: pieces a made room has, the catalog's props (found by name), the lesson's places
   this.$('piece').replaceChildren(...S.ADD_PIECES.map(k=>{const o=document.createElement('option');o.value=k;o.textContent=LABELS[k]||k;return o;}));
   this.props=(window.EduAssets?.list?.()||[]).filter(s=>s.category==='prop'&&s.collision&&s.collision.blocking!==false&&!s.walkSurface).sort((a,b)=>String(a.name).localeCompare(String(b.name),'ko'));
   // (a library person whose role has a person made to move (assets.js npc:*, `replaces`) gives way to it in the list;
   // lessons that have one still draw it)
   const everyone=(window.EduAssets?.list?.()||[]).filter(s=>S.isPerson(s)&&s.glb),moved=new Set(everyone.flatMap(s=>s.replaces||[]));
   this.people=everyone.filter(s=>s.replaces||!moved.has(String(s.name).split(' · ')[0])).sort((a,b)=>String(a.subcategory).localeCompare(String(b.subcategory),'ko')||String(a.name).localeCompare(String(b.name),'ko'));
   const groups=new Map();for(const s of this.people){if(!groups.has(s.subcategory))groups.set(s.subcategory,el('optgroup',{label:s.subcategory||'인물'}));groups.get(s.subcategory).append(el('option',{value:s.id,text:s.name}));}
   this.$('person').replaceChildren(...groups.values());this.$('add-person').disabled=!this.people.length;this.talkForm=new TalkForm(this.$('talk-nodes'));
   this.fillProps();this.fillPlaces();
   const safe=fn=>(...args)=>{try{fn(...args);}catch(e){this.say(explain(e),true);}};
   this.$('close').onclick=()=>this.dispose();dialog.addEventListener('cancel',e=>{e.preventDefault();if(this.armed||this.drag){this.disarm();return;}this.dispose();});
   this.$('turn-view').onclick=()=>{this.yaw=(this.yaw+Math.PI/2)%(Math.PI*2);this.fitKey=null;this.draw();};
   this.$('prop-search').oninput=()=>this.fillProps();
   this.$('add-piece').onclick=()=>this.arm({kind:'piece',piece:this.$('piece').value});
   this.$('add-person').onclick=()=>{const assetId=this.$('person').value;if(assetId)this.arm({kind:'model',assetId,person:true});};
   this.$('talk-apply').onclick=()=>{const t=JSON.parse(JSON.stringify(TALKS[this.$('talk-template').value]));this.$('talk-name').value=t.name;this.talkForm.show(t);this.say('대화 틀을 불러왔습니다. 고친 뒤 "대화 저장"을 눌러 주세요.');};
   this.$('talk-save').onclick=safe(()=>{const id=this.selected;if(!id)return;const talk={...this.talkForm.read(),name:this.$('talk-name').value};
    this.edit(layout=>({...layout,added:(layout.added||[]).map(a=>a.id===id?{...a,talk}:a)}),'‘'+talk.name.trim()+'’의 대화를 저장했습니다.');});
   this.$('talk-try').onclick=()=>this.tryTalk(this.talkForm.read(),this.talkForm.talk.start);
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
    if(p?.source==='generated'){const mine=nextId(this.usedIds(),p.recipe.piece);
     this.edit(layout=>S.adopt(layout,p,mine,{info}),'‘'+title+'’을(를) 살펴볼 물건으로 저장했습니다. 자동 가구가 직접 놓은 가구로 바뀌어, 다시 생성하거나 문을 옮겨도 그 자리에 남습니다.');this.pick(mine);return;}
    this.edit(layout=>({...layout,added:(layout.added||[]).map(a=>a.id===id?{...a,info}:a)}),'‘'+title+'’을(를) 살펴볼 물건으로 저장했습니다. 학생이 다가가면 "살펴보기"가 보입니다.');});
   this.$('obj-clear').onclick=safe(()=>{const id=this.selected;if(!id)return;this.edit(layout=>({...layout,added:(layout.added||[]).map(a=>{if(a.id!==id)return a;const {info,...rest}=a;return rest;})}),'살펴보기를 뺐습니다. 물건은 그대로 둡니다.');});
   // rooms (step 7): the split on or off, another split, a room's name and use; a change of the split furnishes the
   // floor again (what the teacher put there stays)
   this.$('room-use').replaceChildren(...S.ROOM_USES.map(u=>el('option',{value:u,text:S.ROOM_NAMES[u]})));
   // (the other floors keep what the teacher put there; their rooms' names, uses and doors go with the old split)
   this.$('split').onchange=safe(()=>{const on=this.$('split').checked,plan=this.binding()?.plan,levels=Object.fromEntries(Object.entries(plan?.levels||{}).filter(([,l])=>l.layout).map(([k,l])=>[k,{layout:l.layout}])),floors=plan?{...(plan.floors?{floors:plan.floors}:{}),...(plan.basements?{basements:plan.basements}:{}),...(Object.keys(levels).length?{levels}:{})}:{};this.editPlan(()=>on?{version:1,rooms:'auto',...floors}:Object.keys(floors).length?{version:1,rooms:'single',...floors}:null,on?'방을 나눴습니다. 가구는 방마다 다시 놓입니다.':'방 나누기를 껐습니다. 한 방으로 돌아갑니다.',false,true);});
   this.$('room').onchange=()=>this.showRoom();
   this.level='1';
   this.$('floors-save').onclick=safe(()=>this.setFloors(Number(this.$('floors-up').value),Number(this.$('floors-down').value)));
   this.$('room-save').onclick=safe(()=>{const id=this.$('room').value,name=this.$('room-name').value.trim(),use=this.$('room-use').value,room=this.room.rooms.find(r=>r.id===id);if(!room)return;
    const usesChanged=room.use!==use;this.editPlan(plan=>({...plan,names:{...(plan.names||{}),[id]:name||undefined},...(usesChanged?{uses:{...(plan.uses||{}),[id]:use}}:{})}),usesChanged?'방 용도를 바꾸고 가구를 다시 놓았습니다.':'방 이름을 바꿨습니다.',!usesChanged);});
   this.$('split-variant').onclick=safe(()=>this.editPlan(plan=>({...plan,variant:((plan.variant||0)+1)%100}),'방을 다시 나눴습니다. 직접 놓은 물건은 그대로 둡니다.'));
   this.$('reset').onclick=safe(()=>this.edit(()=>null,'자동 배치로 되돌렸습니다.'));
   this.$('undo').onclick=safe(()=>{this.editor.undo();this.selected=null;this.refresh();});
   canvas.addEventListener('pointerdown',safe(e=>this.down(e)));canvas.addEventListener('pointermove',e=>this.move(e));
   canvas.addEventListener('pointerup',safe(e=>this.up(e)));canvas.addEventListener('pointercancel',()=>{const door=this.drag?.door||this.drag?.inner;this.disarm();if(door)this.refresh();});
   canvas.addEventListener('keydown',safe(e=>{if((e.key==='Delete'||e.key==='Backspace')&&this.selected){e.preventDefault();this.removePiece(this.selected);}if(e.key==='r'&&this.selected)this.change(this.selected,{turn:90},'물건을 돌렸습니다.');}));
   this.resize=()=>{this.fitKey=null;this.draw();};window.addEventListener('resize',this.resize);
   // catalog props arrive after the room is drawn: draw again while any is on its way
   this.timer=setInterval(()=>{if(this.model&&Object.values(this.model.props||{}).some(v=>v==='loading')){this.loading=true;}else if(this.loading){this.loading=false;this.draw();}if(this.loading)this.draw();if(this.model?.people?.size)this.moving();},400);
   this.refresh();canvas.focus();
  }
  // while a person made to move is in the room: drawn every frame (not while the tab is hidden), so they breathe and talk
  moving(){if(this.movingOn)return;this.movingOn=true;const step=()=>{if(this.closed||!this.model?.people?.size){this.movingOn=false;return;}if(!document.hidden)this.draw();requestAnimationFrame(step);};requestAnimationFrame(step);}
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
   if(!entry.levels.includes(this.level))this.level='1';
   this.room=entry.floor(this.level);this.$('title').textContent='실내 편집 · '+(entry.spec?.name||this.id)+' · '+S.levelName(this.level)+' ('+this.room.name+', '+this.room.width+'×'+this.room.depth+')';
   if(this.selected&&!this.piece(this.selected))this.selected=null;
   if(this.modelId!==this.room.id){if(this.model){this.scene?.remove(this.model.scene);this.rooms.release(this.model);}this.model=this.rooms.boxModel(this.room);this.modelId=this.room.id;
    this.scene=new T.Scene();this.scene.background=new T.Color(0xe6e5d9);this.scene.add(new T.HemisphereLight(0xfff8e9,0x9eaa9a,.8));const sun=new T.DirectionalLight(0xffffff,.45);sun.position.set(-4,9,5);this.scene.add(sun);
    this.scene.add(this.model.scene,this.ghost,this.mark,this.handle,this.clear,this.roomMark);for(const h of this.innerHandles){h.geometry.dispose();h.material.dispose();}this.innerHandles=[];this.rooms.scene=this.scene;this.rooms.placeKey=null;this.fitKey=null;}
   this.rooms.places(this.editor.lesson,'interior:'+this.id,null,this.level);
   // (the way out, and its handle, are on the ground floor only)
   this.handle.visible=Boolean(this.room.exit);this.clear.visible=Boolean(this.room.exit);if(this.room.exit)this.handle.position.set(this.room.exit.x,.07,this.room.depth/2-.3);
   const dw=this.room.doorway;if(dw){this.clear.position.set(dw.x,.02,dw.z);this.clear.scale.set(dw.width,dw.depth,1);}
   // the doors between rooms: a handle each (dragged along its wall), and the floor kept clear on both sides
   for(const h of this.innerHandles){this.scene.remove(h);h.geometry.dispose();h.material.dispose();}this.innerHandles=[];
   for(const door of this.room.innerDoors||[]){const h=new T.Mesh(new T.BoxGeometry(.9,.12,.45),new T.MeshBasicMaterial({color:0xe0b23c}));h.position.set(door.x,.07,door.z);h.userData.door=door;this.scene.add(h);this.innerHandles.push(h);
    const zone=this.room.clear.find(c=>Math.abs(c.x-door.x)<.01),plane=new T.Mesh(new T.PlaneGeometry(zone.width,zone.depth),new T.MeshBasicMaterial({color:0xe8c45a,transparent:true,opacity:.22,depthWrite:false}));plane.rotation.x=-Math.PI/2;plane.position.set(zone.x,.021,zone.z);this.scene.add(plane);this.innerHandles.push(plane);}
   this.fillRooms();
   this.fillPlaces();this.pick(this.selected);this.draw();
  }
  pick(id){
   this.selected=id;const p=id&&this.piece(id);
   this.$('picked').textContent=p?(LABELS[p.kind]||p.kind)+' · '+p.id+(p.source==='added'?' (직접 놓음)':'')+' · X '+p.x+', Z '+p.z+(p.rotation?' · '+p.rotation+'°':''):'물건을 눌러 고르세요.';
   for(const k of ['turn','remove'])this.$(k).disabled=!p;
   // the object's words: only for a piece the teacher put there
   const added=p?.source==='added'&&this.layoutNow()?.added?.find(a=>a.id===p.id),info=added?.info;
   const adoptable=p?.source==='generated'&&Boolean(p.recipe),talk=added?.talk;
   for(const k of ['obj-title','obj-text','obj-question','obj-save'])this.$(k).disabled=(!added&&!adoptable)||Boolean(talk);
   this.$('talk-box').hidden=!talk;if(talk&&this.talkFor!==p.id+':'+JSON.stringify(talk)){this.talkFor=p.id+':'+JSON.stringify(talk);this.$('talk-name').value=talk.name;this.talkForm.show(talk);this.$('talk-preview').hidden=true;}this.$('obj-clear').disabled=!info;
   if(this.objectFor!==(p?.id||null)+':'+this.room.id){this.objectFor=(p?.id||null)+':'+this.room.id;this.$('obj-title').value=info?.title||'';this.$('obj-text').value=info?.text||'';this.$('obj-question').value=info?.question||'';}
   this.$('object-hint').textContent=talk?'대화하는 인물입니다. 아래 "인물 대화"에서 고쳐 주세요.':!p?'물건을 고르면, 학생이 다가가 살펴볼 내용을 적을 수 있습니다.':adoptable?'자동으로 놓인 물건입니다. 내용을 저장하면 같은 모양의 직접 놓은 물건으로 바뀌어, 다시 생성하거나 문을 옮겨도 그 자리에 남습니다.':!added?'이 물건은 살펴볼 물건으로 만들 수 없습니다.':info?'살펴볼 물건입니다. 학생이 1.5칸 안으로 다가가면 살펴볼 수 있습니다.':'제목과 글을 적고 저장하면 살펴볼 물건이 됩니다.';for(const b of this.dialog.querySelectorAll('[data-ie="nudge"]'))b.disabled=!p;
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
   if(this.model.undressed?.length){const waiting=this.model.undressed;this.model.undressed=[];for(const piece of waiting)this.rooms.dress(this.room,piece,this.model);} // (furniture whose catalog row came later)
   // (people made to move: their pose on, by the time since the last drawing)
   const now=performance.now();this.rooms.animate(this.model,this.drawnAt?(now-this.drawnAt)/1000:0);this.drawnAt=now;
   for(const part of this.model.meshes){const name=part.parent?.name||'';part.visible=!((name.startsWith('wall-south')||name==='door-lintel')&&c>.25)&&!(name.startsWith('wall-north')&&c<-.25)&&!(name.startsWith('wall-east')&&s>.25)&&!(name.startsWith('wall-west')&&s<-.25);}
   this.renderer.render(this.scene,this.camera);
  }
  // a step on screen (right, toward the viewer) as a step in the room
  screenStep(dx,dz){const c=Math.round(Math.cos(this.yaw)),s=Math.round(Math.sin(this.yaw));return[dx*c+dz*s,-dx*s+dz*c];}
  tryTalk(talk,nodeId){
   const box=this.$('talk-preview'),node=talk.nodes.find(n=>n.id===nodeId);box.hidden=false;
   if(!node){box.replaceChildren(el('p',{text:'대화가 끝났어요.'}),Object.assign(el('button',{type:'button',text:'처음부터'}),{onclick:()=>this.tryTalk(talk,talk.start)}));return;}
   const said=el('p',{className:'talk-said',text:(this.$('talk-name').value||'인물')+': '+node.text});
   if(node.write){const input=el('input',{placeholder:node.write.prompt});box.replaceChildren(said,input,Object.assign(el('button',{type:'button',text:'보내기'}),{onclick:()=>this.tryTalk(talk,node.write.next)}));return;}
   box.replaceChildren(said,...(node.choices||[]).map(c=>Object.assign(el('button',{type:'button',text:c.text||'(빈 답)'}),{onclick:()=>this.tryTalk(talk,c.next)})));
  }
  // ---- pointing
  ray(e){const r=this.canvas.getBoundingClientRect();this.raycaster.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);return this.raycaster;}
  floorAt(e){const hit=new T.Vector3();if(!this.ray(e).ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),hit))return null;return{x:snap(hit.x),z:snap(hit.z)};}
  pieceAt(e){
   const ray=this.ray(e);if(this.handle.visible&&ray.intersectObject(this.handle).length)return'door';
   for(const h of this.innerHandles)if(h.userData.door&&ray.intersectObject(h).length)return'inner:'+h.userData.door.id;
   for(const hit of ray.intersectObjects(this.model.scene.children,true)){if(!hit.object.visible)continue;let o=hit.object;while(o&&o.parent!==this.model.scene)o=o.parent;const name=(o?.name||'').replace(/^(model|prop)-/,'');
    const p=this.room.pieces.find(x=>name===x.id||name.startsWith(x.id+'-')||name==='added-'+x.id||name.startsWith('added-'+x.id+'-'));if(p)return p.id;}
   return null;
  }
  arm(what){this.disarm();this.armed=what;this.say(what.kind==='place'?'방 안의 바닥을 누르면 그 자리에 수업 장소를 둡니다. (Esc: 그만두기)':'바닥을 누르면 그 자리에 놓습니다. (Esc: 그만두기)');this.canvas.focus();}
  disarm(){this.$('hint').textContent=HINT;this.armed=null;this.drag=null;this.ghost.visible=false;this.say('');this.draw();}
  down(e){
   if(e.button!==0)return;this.canvas.focus();const at=this.floorAt(e);
   if(this.armed){if(!at)return;const a=this.armed;this.armed=null;this.ghost.visible=false;this.$('hint').textContent=HINT;
    if(a.kind==='place')return this.placeInside(a.id,at);
    try{const used=this.usedIds();return this.edit(layout=>{const id=nextId(used,a.person?'person':a.kind==='model'?'prop':a.piece);return{...layout,added:[...(layout.added||[]),{id,piece:a.kind==='model'?'model':a.piece,x:at.x,z:at.z,...(a.kind==='model'?{assetId:a.assetId}:{}),...(a.person?{talk:{name:'인물',start:'n1',nodes:[{id:'n1',text:'안녕하세요!',choices:[{text:'안녕하세요.'}]}]}}:{})}]};},a.person?'인물을 놓았습니다. 인물을 눌러 대화를 고쳐 보세요.':a.kind==='model'?'소품을 놓았습니다.':'가구를 놓았습니다.');}catch(e){this.armed=a;throw e;}}
   const id=this.pieceAt(e);
   if(id==='door'){this.drag={door:true,x:this.room.exit.x};this.canvas.setPointerCapture(e.pointerId);return;}
   if(id?.startsWith('inner:')){const h=this.innerHandles.find(x=>x.userData.door?.id===id.slice(6));this.drag={inner:h.userData.door,handle:h,x:h.userData.door.x};this.canvas.setPointerCapture(e.pointerId);return;}
   this.pick(id);if(id&&at){const p=this.piece(id);this.drag={id,dx:p.x-at.x,dz:p.z-at.z,x:p.x,z:p.z,moved:false};this.canvas.setPointerCapture(e.pointerId);}
  }
  move(e){
   const at=this.floorAt(e);if(!at)return;
   if(this.drag?.inner){const d=this.drag.inner,x=Math.max(d.min,Math.min(d.max,at.x));this.drag.x=x;this.drag.handle.position.x=x;this.draw();return;}
   if(this.drag?.door){const x=Math.max(-(this.room.width/2-1.1),Math.min(this.room.width/2-1.1,at.x));this.drag.x=x;this.handle.position.x=x;this.draw();return;}
   if(this.drag){const x=snap(at.x+this.drag.dx),z=snap(at.z+this.drag.dz);if(x===this.drag.x&&z===this.drag.z)return;this.drag.x=x;this.drag.z=z;this.drag.moved=true;this.preview(this.withMove(this.drag.id,{x,z}),this.drag.id);return;}
   if(this.armed&&this.armed.kind!=='place'){const a=this.armed;if(a.at&&a.at.x===at.x&&a.at.z===at.z)return;a.at=at;
    this.preview(layout=>({...layout,added:[...(layout.added||[]),{id:'ghost-piece',piece:a.kind==='model'?'model':a.piece,x:at.x,z:at.z,...(a.kind==='model'?{assetId:a.assetId}:{})}]}),'ghost-piece');}
  }
  up(e){
   if(!this.drag)return;const d=this.drag;this.drag=null;this.ghost.visible=false;
   if(d.inner){if(Math.abs(d.x-d.inner.x)<.05||d.inner.max<=d.inner.min){this.refresh();return;}const t=Math.round((d.x-d.inner.min)/(d.inner.max-d.inner.min)*100)/100;
    this.editPlan(plan=>({...plan,doors:{...(plan.doors||{}),[d.inner.id]:t}}),'방 사이 문을 옮겼습니다. 가구는 방마다 다시 놓입니다.');return;}
   if(d.door){if(Math.abs(d.x-this.room.exit.x)<.05){this.refresh();return;}const next=L.clone(this.editor.lesson),entrance=S.doorEntrance(next,this.id,d.x),b=S.bindingList(next).find(x=>x.instanceId===this.id);
    if(b)this.resetLayouts(b,true); // (every floor follows the door: the stairs are across from it)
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
  // the layout of the floor being edited (the ground floor's is the binding's; another's is in plan.levels)
  layoutNow(){return S.layoutOf(this.binding(),this.level);}
  usedIds(){const b=this.binding();return new Set([...(b?.layout?.added||[]),...Object.values(b?.plan?.levels||{}).flatMap(l=>l.layout?.added||[])].map(a=>a.id));}
  setLayout(b,layout){if(this.level==='1'){if(layout)b.layout=layout;else delete b.layout;return;}
   b.plan=b.plan||{version:1,rooms:'single'};b.plan.levels=b.plan.levels||{};const lv=b.plan.levels[this.level]||{};if(layout)lv.layout=layout;else delete lv.layout;
   if(Object.keys(lv).length)b.plan.levels[this.level]=lv;else delete b.plan.levels[this.level];if(!Object.keys(b.plan.levels).length)delete b.plan.levels;}
  // the made pieces' records (taken out, moved) of one floor or of all, when they are furnished again: what the teacher put there stays
  static keepAdded(layout){const keep=layout&&{...(layout.variant?{variant:layout.variant}:{}),...(layout.added?{added:layout.added}:{})};return keep&&Object.keys(keep).length?keep:undefined;}
  resetLayouts(b,all){if(all||this.level==='1'){const k=InteriorEditor.keepAdded(b.layout);if(k)b.layout=k;else delete b.layout;}
   for(const [level,lv] of Object.entries(b.plan?.levels||{}))if(all||level===this.level){const k=InteriorEditor.keepAdded(lv.layout);if(k)lv.layout=k;else delete lv.layout;}}
  draft(make){const next=L.clone(this.editor.lesson),b=S.bindingList(next).find(x=>x.instanceId===this.id);if(!b)throw Error('INTERIOR_NOT_READY');const layout=make(L.clone(S.layoutOf(b,this.level)||{}));
   const clean=layout&&Object.fromEntries(Object.entries(layout).filter(([,v])=>v!==undefined&&!(Array.isArray(v)&&!v.length)&&v!==0));this.setLayout(b,clean&&Object.keys(clean).length?clean:null);return next;}
  // a change of the plan (null: no plan, one room as before). Unless only names change, the made pieces' records
  // (taken out, moved) go, as the floor is furnished again; what the teacher put there stays
  // `building`: a change of the whole building (the split, the floors), else of the floor being edited (its rooms)
  editPlan(make,text,keepLayout=false,building=false){
   const next=L.clone(this.editor.lesson),b=S.bindingList(next).find(x=>x.instanceId===this.id);if(!b)throw Error('INTERIOR_NOT_READY');
   const clean=o=>{for(const k of ['names','uses','doors'])if(o[k]){for(const key of Object.keys(o[k]))if(o[k][key]===undefined)delete o[k][key];if(!Object.keys(o[k]).length)delete o[k];}return o;};
   if(building||this.level==='1'){const plan=make(L.clone(b.plan||{version:1,rooms:'auto'}));if(plan)b.plan=clean(plan);else delete b.plan;}
   else{b.plan=b.plan||{version:1,rooms:'single'};b.plan.levels=b.plan.levels||{};const {layout,...rest}=b.plan.levels[this.level]||{};const settings=clean(make(L.clone(rest)));delete settings.version;delete settings.rooms;b.plan.levels[this.level]={...settings,...(layout?{layout}:{})};}
   if(!keepLayout)this.resetLayouts(b,building);
   try{this.editor.commit(next,text);this.say(text);}finally{this.selected=null;this.refresh();}
  }
  // floors (step 8): how many above and below. A floor that goes may hold nothing the teacher put there, no place
  // and no process step: those are named, and nothing changes
  setFloors(up,down){
   if(up+down>4)throw Error('지상과 지하를 합해 4개 층까지입니다.');
   const entry=this.entry(),b=this.binding(),plan=b?.plan,keep=S.levelsOf({plan:{floors:up,basements:down}}),gone=entry.levels.filter(l=>!keep.includes(l)),lesson=this.editor.lesson;
   for(const level of gone){const what=[];if(S.layoutOf(b,level)?.added?.length)what.push('직접 놓은 물건');if((lesson.landmarks||[]).some(p=>p.space==='interior:'+this.id&&S.levelOfPlace(p)===level))what.push('수업 장소');
    if((lesson.processLessons||[]).some(pr=>pr.steps.some(st=>st.at&&st.at.space==='interior:'+this.id&&S.objectIn(lesson,st.at.space,st.at.objectId)?.level===level)))what.push('과정 단계');
    if(what.length)throw Error(S.levelName(level)+'에 '+what.join(', ')+'이(가) 있어 층을 줄일 수 없습니다. 먼저 옮기거나 빼 주세요.');}
   const asset=lesson.assets.find(a=>a.id===this.id),spec=asset&&window.EduAssets.get(asset.assetId),can=spec&&S.splitsByDefault(spec,asset,b?.entrance);
   this.editPlan(p=>{const out={...(plan?p:{version:1,rooms:'single'}),floors:up,basements:down};if(out.levels){for(const l of gone)delete out.levels[l];if(!Object.keys(out.levels).length)delete out.levels;}if(up===1)delete out.floors;if(!down)delete out.basements;return out;},
    '층을 지상 '+up+'개, 지하 '+down+'개로 바꿨습니다. 계단 자리에 있던 가구만 빠집니다.',true,true);
   if(!keep.includes(this.level)){this.level='1';this.refresh();}
  }
  fillFloors(){const entry=this.entry(),plan=this.binding()?.plan;this.$('floors-up').value=String(plan?.floors||1);this.$('floors-down').value=String(plan?.basements||0);
   this.$('floor-tabs').replaceChildren(...entry.levels.map(level=>{const b=el('button',{type:'button',text:S.levelName(level),'aria-pressed':String(level===this.level)});b.onclick=()=>{this.level=level;this.selected=null;this.armed=null;this.refresh();};return b;}));
   this.$('floor-tabs').hidden=entry.levels.length<2;}
  fillRooms(){this.fillFloors();
   const asset=this.editor.lesson.assets.find(a=>a.id===this.id),spec=asset&&window.EduAssets.get(asset.assetId),plan=this.binding()?.plan,can=spec&&S.splitsByDefault(spec,asset,this.binding()?.entrance);
   this.$('split').checked=Boolean(plan&&plan.rooms!=='single');this.$('split').disabled=!can&&!plan;
   this.$('split-hint').textContent=!can&&!plan?'이 건물은 좁아서 방 하나입니다.':this.room.rooms.length>1?'방 '+this.room.rooms.length+'개 · 방 사이 벽의 노란 손잡이를 끌면 그 문이 벽을 따라 움직입니다.':can?'넓은 건물은 앞쪽 방과 뒤쪽 방들로 나눌 수 있습니다.':'이 건물은 좁아서 방 하나입니다.';
   const keep=this.$('room').value;this.$('room').replaceChildren(...this.room.rooms.map(r=>el('option',{value:r.id,text:S.roomName(this.entry(),r.id,this.level)+' ('+r.width+'×'+r.depth+')'})));
   if(this.room.rooms.some(r=>r.id===keep))this.$('room').value=keep;this.$('room-fields').hidden=!plan||plan.rooms==='single'&&this.room.rooms.length<2;this.$('split-variant').disabled=this.room.rooms.length<2;this.showRoom();
  }
  showRoom(){const r=this.room.rooms.find(x=>x.id===this.$('room').value);if(!r)return;this.$('room-name').value=S.roomName(this.entry(),r.id,this.level);this.$('room-use').value=r.use;
   this.roomMark.visible=this.room.rooms.length>1;this.roomMark.position.set(r.x,.015,r.z);this.roomMark.scale.set(r.width,r.depth,1);this.draw();}
  edit(make,text){const next=this.draft(make);try{this.editor.commit(next,text);this.say(text);}catch(e){const why=WHY[this.entry(next)?.profile.blockedBy?.why];if(why&&e.message==='INTERIOR_LAYOUT_BLOCKED')throw Error('실내 배치가 막혀 있습니다. '+why);throw e;}finally{this.refresh();}}
  withMove(id,{x,z,turn=0}){return layout=>{
   const added=(layout.added||[]).find(a=>a.id===id);
   if(added){const rotation=((added.rotation||0)+turn)%360;return{...layout,added:layout.added.map(a=>a.id===id?{...a,...(x!==undefined?{x,z}:{}),rotation}:a)};}
   const p=this.piece(id),before=(layout.moved||[]).find(m=>m.id===id),rotation=(((before?.rotation)||0)+turn)%360;
   return{...layout,moved:[...(layout.moved||[]).filter(m=>m.id!==id),{id,x:x??p.x,z:z??p.z,rotation}]};};}
  change(id,{x,z,turn},text){this.edit(this.withMove(id,{x,z,turn}),text);}
  removePiece(id){const p=this.piece(id);if(!p)return;this.edit(layout=>p.source==='added'?{...layout,added:layout.added.filter(a=>a.id!==id)}:{...layout,moved:(layout.moved||[]).filter(m=>m.id!==id),removed:[...(layout.removed||[]),id]},'물건을 뺐습니다.');this.pick(null);}
  placeInside(placeId,at){const next=L.clone(this.editor.lesson),place=next.landmarks.find(p=>p.id===placeId);if(!place)return;Object.assign(place,{x:at.x,z:at.z,space:'interior:'+this.id});if(this.level==='1')delete place.floor;else place.floor=this.level[0]==='b'?-Number(this.level.slice(1)):Number(this.level);
   try{this.editor.commit(next,place.name+'을(를) 이 방 안에 두었습니다.');this.say(place.name+'을(를) 이 방 안에 두었습니다.');}finally{this.refresh();}}
  placeOutside(){const next=L.clone(this.editor.lesson),place=next.landmarks.find(p=>p.id===this.$('place').value),entry=this.entry();if(!place||!entry)return;delete place.space;delete place.floor;place.x=entry.outside.x;place.z=entry.outside.z;
   try{this.editor.commit(next,place.name+'을(를) 건물 밖 문 앞으로 옮겼습니다.');this.say(place.name+'을(를) 건물 밖 문 앞으로 옮겼습니다.');}finally{this.refresh();}}
  dispose(){if(this.closed)return;this.closed=true;clearInterval(this.timer);window.removeEventListener('resize',this.resize);if(this.model)this.rooms.release(this.model);
   for(const m of [this.ghost,this.mark,this.handle,this.clear,this.roomMark,...this.innerHandles]){m.geometry.dispose();m.material.dispose();}this.rooms.placeGroup?.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});
   this.renderer.dispose();this.dialog.close();this.dialog.remove();if(this.editor.view){this.editor.view.suspended=false;this.editor.render?.();}if(this.editor.interiorEditor===this)this.editor.interiorEditor=null;}
 }
 window.EduInteriorEditor=InteriorEditor;
})();
