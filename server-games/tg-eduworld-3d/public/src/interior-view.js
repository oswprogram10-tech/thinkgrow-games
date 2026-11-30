(() => {
 'use strict';
 const T=window.THREE,S=window.EduSpaces;
 // Floors and walls of a room made for a building (docs/plans/eduworld-3d-interior-textures-2026-11-29.md): CC0
 // textures in the game's own files (interior-textures.js, made from assets/eduworld-3d/interior; SOURCES.md there
 // lists where each came from), laid by each room's use, one tile `size` game units across (about 1.65 to a metre); a
 // basement's rooms are concrete. The page is a sandboxed frame with no same origin, so an image file from its server
 // would be cross-origin to WebGL: the textures are data: URLs in a script, loaded the first time a room is drawn.
 // Each loads once and is shared by every room; until it has loaded (or if it does not) the room keeps its flat colour.
 const TEXTURES={oak:{file:'floor-oak',size:3.3},herringbone:{file:'floor-herringbone',size:3.3},woodWarm:{file:'floor-wood-warm',size:3.3},
  woodLight:{file:'floor-wood-light',size:3.1},carpet:{file:'floor-carpet',size:2.8},tileGrey:{file:'floor-tile-grey',size:1.8},
  tileCream:{file:'floor-tile-cream',size:1.8},tileCheck:{file:'floor-tile-check',size:1.8},terrazzo:{file:'floor-terrazzo',size:1.65},
  concrete:{file:'floor-concrete',size:3.3},brick:{file:'wall-brick-white',size:3}};
 const FLOOR_OF={home:'oak',bedroom:'oak',hall:'oak',library:'herringbone',stacks:'herringbone',culture:'herringbone',learning:'woodWarm',
  office:'woodLight',meeting:'carpet',clinic:'tileGrey',exam:'tileGrey',lab:'tileGrey',shop:'tileCream',waiting:'tileCream',cafe:'tileCheck',
  lobby:'terrazzo',transport:'terrazzo',workshop:'concrete',machine:'concrete',storage:'concrete',vault:'concrete'}; // (a courtyard keeps its ground)
 // a wall of brick behind a café's tables (the back wall of a room that has one)
 const ACCENT_WALL={cafe:'brick'};
 const loaded=new Map(); // kind -> {texture, ready, failed, waiting: materials to give it to}
 function textured(kind,material){
  let e=loaded.get(kind);
  if(!e){e={texture:null,ready:false,failed:false,waiting:new Set()};loaded.set(kind,e);fetchTexture(kind,e,0);}
  if(e.ready)give(material,e.texture);else if(!e.failed)e.waiting.add(material);
  return material;
 }
 // (a failure, the script's or the image's, is tried again after 5, 10 and 20 s: the rooms waiting for it keep waiting)
 function fetchTexture(kind,e,tries){
  const again=()=>{if(tries<3)setTimeout(()=>fetchTexture(kind,e,tries+1),5000*2**tries);else{e.failed=true;e.waiting.clear();}};
  script().then(()=>{const url=root().EduInteriorTextures?.[TEXTURES[kind].file];if(!url){e.failed=true;e.waiting.clear();return;}
   new T.TextureLoader().load(url,texture=>{texture.encoding=T.sRGBEncoding;texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4;texture.userData={shared:true,kind}; // (three r128's Texture has no userData of its own)
    e.texture=texture;e.ready=true;for(const m of e.waiting)give(m,texture);e.waiting.clear();},undefined,again);},again);
 }
 const root=()=>window;
 let scriptLoad=null;
 function script(){
  if(root().EduInteriorTextures)return Promise.resolve();
  if(!scriptLoad){const load=new Promise((ok,no)=>{const tag=document.createElement('script');tag.src='src/interior-textures.js';tag.onload=ok;tag.onerror=()=>{tag.remove();no(Error('INTERIOR_TEXTURES'));};document.head.appendChild(tag);});
   scriptLoad=load;load.catch(()=>{if(scriptLoad===load)scriptLoad=null;});} // (a failed load is asked for again next time)
  return scriptLoad;
 }
 function give(material,texture){material.map=texture;material.color.set(0xffffff);material.needsUpdate=true;}
 // a box's texture coordinates in tiles (the top face: x across, z down; the front: x across, y up)
 function tiles(geometry,u,v){const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);return geometry;}
 const darker=(color,k)=>new T.Color(color).multiplyScalar(k).convertSRGBToLinear();
 // The furniture of a made room (spaces.js dressOf; docs/plans/eduworld-3d-interior-furniture-2026-11-29.md): each
 // library model loads once and is shared by every room and piece (its meshes are not disposed with a room).
 const furniture=new Map(); // spec id -> Promise of the loaded model
 const sharedModel=spec=>{if(!furniture.has(spec.id))furniture.set(spec.id,window.EduAssets.loadModel(spec).catch(error=>{furniture.delete(spec.id);throw error;}));return furniture.get(spec.id);};
 const FACE={'+z':0,'+x':Math.PI/2,'-z':Math.PI,'-x':-Math.PI/2};
 // the roles that stand in a row along a long piece (a shelf, seats, a counter, a board); the others are one model,
 // as large as fits; a board hangs on the wall, its depth is not the piece's
 const ROWS=new Set(['bookcase','gondola','rack','vitrine','waiting-seat','gallery-bench','bar-counter','kitchen','cashier','info-desk','chalkboard','whiteboard','pinboard']),BOARDS=new Set(['chalkboard','whiteboard','pinboard']);
 // which way a piece's model looks (its front is its +z side; three.js turns +z toward +x by a quarter turn, as
 // spaces.js turns a piece): a shelf as made; a bed, sofa or bench as made (their backs toward -z), turned with the
 // piece; a board or counter away from the wall it stands by; a chair toward the table it is at; a long table across
 function facing(piece,p,b){
  const recipe=piece.recipe.piece,turn=(piece.rotation||0)*Math.PI/180;
  if(recipe==='shelf'&&FACE[piece.recipe.args?.[1]]!==undefined)return FACE[piece.recipe.args[1]]+turn;
  if(recipe==='bed'||recipe==='sofa'||recipe==='bench')return turn;
  // (a board or counter backs onto an outer wall within 0.9 that runs along its long side: turned to a side wall, a
  // long counter would have to fit its length into its depth and keep its boxes)
  if(recipe==='board'||recipe==='counter'){const w=p.width/2,d=p.depth/2,long=b.x1-b.x0>=b.z1-b.z0,near=(long?[[b.z0+d,0],[d-b.z1,Math.PI]]:[[b.x0+w,Math.PI/2],[w-b.x1,-Math.PI/2]]).sort((a,c)=>a[0]-c[0])[0];return near[0]<=.9?near[1]:long?0:Math.PI/2;}
  if(recipe==='stool'){const at=(p.pieces||[]).filter(o=>o!==piece&&/^(table|counter)$/.test(o.recipe?.piece||'')).map(o=>[Math.hypot(o.x-piece.x,o.z-piece.z),o]).filter(([dist])=>dist<1.6).sort((a,c)=>a[0]-c[0])[0];
   if(at){const a=Math.atan2(at[1].x-piece.x,at[1].z-piece.z);return Math.round(a/(Math.PI/2))*(Math.PI/2);}return 0;}
  if(recipe==='table')return b.z1-b.z0>(b.x1-b.x0)*1.2?Math.PI/2:0;
  return 0;
 }
 // A person made to move (assets.js npc:*, its own loaded copy): stands with `idle`; as a student starts talking with
 // them, waves once and then talks (`talk`) until the talk ends. Each starts its idle at its own point, so a room of
 // them does not breathe in step. `box`: where it stands, for hiding it with the furniture in front of a room.
 function moving(source,scale,yaw,box){
  const body=source.scene;body.scale.setScalar(scale);body.rotation.y=yaw;
  const mixer=new T.AnimationMixer(body),actions={},meshes=[];
  for(const name of ['idle','talk','wave']){const clip=source.animations.find(c=>c.name===name);if(clip)actions[name]=mixer.clipAction(clip);}
  if(!actions.idle)return null;
  // (held on its last pose as it ends, so it fades into what comes next: let go, it would weigh nothing at once and the
  // body would blend toward its rest pose, arms out, while the next clip fades in)
  if(actions.wave){actions.wave.setLoop(T.LoopOnce,1);actions.wave.clampWhenFinished=true;}
  // (a bent body is drawn where its bones are: its points at rest say nothing of where it is, so it is never culled)
  body.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.userData.box=box;meshes.push(o);}});
  let current=actions.idle,talking=false,waving=false;
  current.play();current.time=Math.random()*current.getClip().duration;
  const fade=next=>{if(!next||next===current)return;next.reset().play();current.crossFadeTo(next,.3,false);current=next;};
  mixer.addEventListener('finished',event=>{if(event.action===actions.wave&&waving){waving=false;fade(talking?actions.talk||actions.idle:actions.idle);}});
  return{body,meshes,
   talk(on){on=Boolean(on);if(on===talking)return;talking=on;if(on&&actions.wave){waving=true;fade(actions.wave);}else{waving=false;fade(on?actions.talk||actions.idle:actions.idle);}},
   update(delta){mixer.update(Math.min(delta||0,.1));},
   playing(){return Object.keys(actions).find(name=>actions[name]===current)||null;},
   // (how much of the body the clips hold: under 1, the rest is its rest pose)
   weight(){return Object.values(actions).reduce((sum,a)=>sum+(a.isScheduled()?a.getEffectiveWeight():0),0);},
   dispose(){mixer.stopAllAction();mixer.uncacheRoot(body);body.traverse(o=>o.skeleton?.dispose());}};
 }
 class InteriorView{
  constructor(){this.cache=new Map();this.pending=new Map();this.controllers=new Map();this.errors=new Map();this.scene=null;this.camera=new T.PerspectiveCamera(40,1,.1,200);this.players=new Map();this.lastSpace=null;this.used=0;this.disposed=false;}
  // `source`: a room (a built-in profile, or one made for a building: generated) or a built-in profile's id
  prepare(source){
   const p=source&&typeof source==='object'?source:S.PROFILES[source];if(!p)return Promise.reject(Error('INTERIOR_NOT_READY'));const profileId=p.id;
   if(p.generated&&!this.cache.has(profileId)){const model=this.boxModel(p);model.used=++this.used;this.cache.set(profileId,model);this.errors.delete(profileId);this.trim(profileId);return Promise.resolve(model);}
   if(this.cache.has(profileId)){this.cache.get(profileId).used=++this.used;return Promise.resolve(this.cache.get(profileId));}
   if(this.pending.has(profileId))return this.pending.get(profileId);
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8000);this.controllers.set(profileId,controller);
   const task=window.EduAssets.loadModel(p.glb,{signal:controller.signal}).then(model=>{
    if(this.disposed){this.release(model);throw Error('INTERIOR_VIEW_DISPOSED');}
    if(model.extras.profileId!==profileId||model.extras.profileVersion!==1){this.release(model);throw Error('INTERIOR_MODEL_MISMATCH');}
    model.used=++this.used;this.cache.set(profileId,model);this.errors.delete(profileId);
    this.trim(profileId);return model;
   }).catch(error=>{const message=error.name==='AbortError'?'실내 불러오기 시간이 지났습니다. 다시 시도해 주세요.':'실내를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.';if(!this.disposed){this.errors.set(profileId,message);this.onError?.(profileId,message);}throw Error(message);}).finally(()=>{clearTimeout(timer);this.pending.delete(profileId);this.controllers.delete(profileId);});
   this.pending.set(profileId,task);return task;
  }
  // a room made for a building is boxes (as the built-in rooms' models are): one group per box, named as
  // the box, so the walls between the camera and the room hide the same way
  boxModel(p){
   const scene=new T.Group(),meshes=[],materials=new Map();
   const material=color=>{if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:1}));return materials.get(color);};
   for(const b of p.boxes){const group=new T.Group();group.name=b.name;const mesh=new T.Mesh(new T.BoxGeometry(b.width,b.height,b.depth),material(b.color));mesh.position.set(b.x,(b.y||0)+b.height/2,b.z);group.add(mesh);scene.add(group);meshes.push(mesh);
    // a skirting board along the foot of each wall (in the wall's group: it hides with it)
    if(/^(wall-(north|east|west|south)|inner-[vh]-)/.test(b.name)&&!b.name.includes('window')&&b.height>=2.5){const along=b.width>=b.depth,skirt=new T.Mesh(new T.BoxGeometry(along?b.width:b.width+.05,.14,along?b.depth+.05:b.depth),new T.MeshStandardMaterial({color:darker(b.color,.8),roughness:1}));skirt.position.set(b.x,(b.y||0)+.07,b.z);group.add(skirt);meshes.push(skirt);}}
   // each room's floor, by its use, just over the floor box; a café's back wall in brick
   const floorColor=p.boxes.find(b=>b.name==='floor')?.color||'#D7C5A2';
   for(const r of p.rooms||[]){const kind=p.basement?'concrete':FLOOR_OF[r.use];
    if(kind){const t=TEXTURES[kind],group=new T.Group();group.name='floor-'+r.id;
     const mesh=new T.Mesh(tiles(new T.BoxGeometry(r.width,.004,r.depth),r.width/t.size,r.depth/t.size),textured(kind,new T.MeshStandardMaterial({color:new T.Color(floorColor).convertSRGBToLinear(),roughness:1,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})));
     mesh.position.set(r.x,.002,r.z);group.add(mesh);scene.add(group);meshes.push(mesh);}
    const accent=!p.basement&&ACCENT_WALL[r.use];
    if(accent&&p.depth&&Math.abs(r.z-r.depth/2+p.depth/2)<.3){const t=TEXTURES[accent],group=scene.getObjectByName('wall-north'); // (in the wall's group: it hides with it)
     const wall=p.boxes.find(b=>b.name==='wall-north'),mesh=new T.Mesh(tiles(new T.BoxGeometry(r.width-.16,2.86,.008),(r.width-.16)/t.size,2.86/t.size),textured(accent,material(wall?.color||'#EEE4CF').clone()));
     mesh.position.set(r.x,.14+1.43,-p.depth/2+.079);mesh.userData.accent=true;(group||scene).add(mesh);meshes.push(mesh);}}
   const model={scene,meshes,extras:{profileId:p.id,profileVersion:p.version},props:{}};
   // the pieces the room is furnished with, as library models: in each piece's place, a row of them along a long one
   for(const piece of p.pieces||[])this.dress(p,piece,model);
   // objects to look at (step 5): a gold marker floating over each
   for(const o of p.objects||[]){const group=new T.Group();group.name='info-'+o.id;const top=Math.max(1,...p.boxes.filter(b=>b.name==='model-'+o.id||b.name.startsWith('added-'+o.id+'-')||b.name==='added-'+o.id).map(b=>(b.y||0)+b.height));
    const talk=o.kind==='talk',mesh=new T.Mesh(talk?new T.SphereGeometry(.18,12,8):new T.OctahedronGeometry(.22),new T.MeshStandardMaterial({color:new T.Color(talk?0x4f9a8f:0xe0a43c).convertSRGBToLinear(),emissive:new T.Color(talk?0x173f39:0x6b4a10),roughness:.6}));mesh.position.set(o.x,top+.45,o.z);group.add(mesh);scene.add(group);meshes.push(mesh);}
   // catalog props a teacher put in the room: their collision box stands in (a plain box) until the model comes,
   // then the model takes its place; one that does not come leaves the box
   for(const m of p.models||[]){const spec=window.EduAssets?.get(m.assetId);if(!spec?.glb)continue;model.props[m.id]='loading';
    window.EduAssets.loadModel(spec).then(source=>{
     if(model.released){for(const part of source.meshes){part.geometry.dispose();part.material.map?.dispose();part.material.dispose();}return;}
     // (the group stands where the prop is, so a person can turn where they stand: see face)
     const s=m.scale*(spec.glb.modelScale||spec.modelScale||1),placement=new T.Matrix4().compose(new T.Vector3(0,0,0),new T.Quaternion().setFromEuler(new T.Euler(0,m.rotation*Math.PI/180,0)),new T.Vector3(s,s,s));
     const group=new T.Group();group.name='prop-'+m.id;group.position.set(m.x,0,m.z);group.userData.rotation=m.rotation*Math.PI/180;
     // (a person made to move: its own bones and clips, played each frame; see moving)
     const person=spec.animated&&source.animations?.length?moving(source,s,m.rotation*Math.PI/180,{x:m.x,z:m.z,width:spec.collision.width*m.scale,depth:spec.collision.depth*m.scale,height:spec.collision.height*m.scale}):null;
     if(spec.animated&&!person){for(const part of source.meshes){part.geometry.dispose();part.material.map?.dispose();part.material.dispose();}model.props[m.id]='failed';return;} // (no clips: drawn still it would stand arms out; the box stays)
     if(person){group.add(person.body);meshes.push(...person.meshes);(model.people||(model.people=new Map())).set(m.id,person);}
     else for(const part of source.meshes){const mesh=new T.Mesh(part.geometry,part.material);mesh.matrix.copy(placement).multiply(part.matrixWorld);mesh.matrixAutoUpdate=false;group.add(mesh);meshes.push(mesh);}
     const stand=scene.getObjectByName('model-'+m.id);if(stand)stand.visible=false;scene.add(group);model.props[m.id]='ready';
     if(person)this.sync(model); // (a talk started before they came: they turn and talk now)
    }).catch(()=>{model.props[m.id]='failed';});}
   // the stairs (step 8): which floors they go to, over them
   if(p.stairs&&typeof document!=='undefined'){const text=[p.stairs.up&&'↑ '+S.levelName(p.stairs.up),p.stairs.down&&'↓ '+S.levelName(p.stairs.down)].filter(Boolean).join('  '),canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
    canvas.width=256;canvas.height=64;ctx.fillStyle='#fffdf0';ctx.fillRect(0,0,256,64);ctx.fillStyle='#6d5a2d';ctx.font='700 26px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('계단 '+text,128,32);
    const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));sprite.position.set(p.stairs.x,2.3,p.stairs.z);sprite.scale.set(2.4,.6,1);
    const group=new T.Group();group.name='stairs-label';group.add(sprite);scene.add(group);meshes.push(sprite);}
   return model;
  }
  // a person in the room on screen turns to look at a point (the student talking with them); null: back as placed
  // (a person made to move also waves and talks: see moving)
  // (the talk is remembered (one card at a time): a person who comes after it starts, and the people of a room drawn
  // again after the card closed elsewhere, are put right by sync)
  face(id,point){this.talkingTo=point?{id,point:{x:point.x,z:point.z}}:null;const model=this.activeProfile&&this.cache.get(this.activeProfile),group=model?.scene.getObjectByName('prop-'+id);if(!group)return false;
   model.people?.get(id)?.talk(Boolean(point));
   group.rotation.y=point?Math.atan2(point.x-group.position.x,point.z-group.position.z)-group.userData.rotation:0;return true;}
  // the people of a room on screen as the talk now is: the one talked with turned and talking, the others as placed
  sync(model){if(!model?.people||this.cache.get(this.activeProfile)!==model)return;const to=this.talkingTo;
   for(const [id,person]of model.people){const group=model.scene.getObjectByName('prop-'+id);if(!group)continue;const on=Boolean(to&&to.id===id);person.talk(on);
    group.rotation.y=on?Math.atan2(to.point.x-group.position.x,to.point.z-group.position.z)-group.userData.rotation:0;}}
  dress(p,piece,model){
   // (a piece the teacher added from the room's own pieces has no recipe: its kind is the piece, its boxes 'added-<id>')
   if(!piece.recipe&&piece.source==='added'&&!piece.assetId&&S.ADD_PIECES?.includes(piece.kind))piece={...piece,recipe:{piece:piece.kind,args:[]}};
   const room=S.roomAt?.(p,piece.x,piece.z),d=S.dressOf?.(piece,room?.use);if(!d)return;
   const spec=window.EduAssets?.get?.(d.assetId);
   if(!spec){(model.undressed||(model.undressed=[])).push(piece);return;} // (its catalog row is not here yet: tried again as the room is drawn)
   if(!spec.glb)return;
   const name=piece.source==='added'?'added-'+piece.id:piece.id,own=n=>n===name||n.startsWith(name+'-'),parts=p.boxes.filter(b=>own(b.name));if(!parts.length)return;
   const b={x0:Math.min(...parts.map(q=>q.x-q.width/2)),x1:Math.max(...parts.map(q=>q.x+q.width/2)),z0:Math.min(...parts.map(q=>q.z-q.depth/2)),z1:Math.max(...parts.map(q=>q.z+q.depth/2)),y0:Math.min(...parts.map(q=>q.y||0)),y1:Math.max(...parts.map(q=>(q.y||0)+q.height))};
   const yaw=facing(piece,p,b),crosswise=Math.abs(Math.sin(yaw))>.5,along=crosswise?b.z1-b.z0:b.x1-b.x0,across=crosswise?b.x1-b.x0:b.z1-b.z0;
   const W=spec.collision?.width||spec.dimensions?.width||1,D=spec.collision?.depth||spec.dimensions?.depth||1;
   // (as large as fits, at most 1.2 times its own size; one that would have to shrink below half keeps the boxes)
   const n=ROWS.has(d.role)?Math.max(1,Math.round(along/W)):1,fit=Math.min(1.2,along/(n*W),BOARDS.has(d.role)?Infinity:across/D*(n>1?1.6:1));if(fit<.5)return;
   const s=fit*(spec.glb.modelScale||spec.modelScale||1);
   const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,turn=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,0));
   model.props[piece.id]='loading';
   sharedModel(spec).then(source=>{
    if(model.released)return;
    const group=new T.Group();group.name='prop-'+piece.id; // (the editor finds the piece by this name)
    for(let i=0;i<n;i++){const t=-along/2+along*(i+.5)/n,placement=new T.Matrix4().compose(new T.Vector3(cx+(crosswise?0:t),b.y0,cz+(crosswise?t:0)),turn,new T.Vector3(s,s,s));
     for(const part of source.meshes){const mesh=new T.Mesh(part.geometry,part.material);mesh.matrix.copy(placement).multiply(part.matrixWorld);mesh.matrixAutoUpdate=false;
      mesh.userData.shared=true;mesh.userData.box={x:cx,z:cz,width:b.x1-b.x0,depth:b.z1-b.z0,height:b.y1-b.y0}; // (as the piece's boxes, for what hides in front of a room)
      group.add(mesh);model.meshes.push(mesh);}}
    for(const g of model.scene.children)if(own(g.name))g.visible=false;
    model.scene.add(group);model.props[piece.id]='ready';
   }).catch(()=>{if(!model.released)model.props[piece.id]='failed';});
  }
  // the people made to move in a room on screen, one frame on
  animate(model,delta){if(model?.people)for(const person of model.people.values())person.update(delta);}
  release(model){model.released=true;if(model.people){for(const person of model.people.values())person.dispose();model.people.clear();}const g=new Set(),m=new Set();for(const part of model.meshes||[]){if(part.userData.shared)continue;g.add(part.geometry);m.add(part.material);}g.forEach(x=>x.dispose());m.forEach(x=>{if(!x.map?.userData?.shared)x.map?.dispose();for(const e of loaded.values())e.waiting.delete(x);x.dispose();});} // (the room textures are shared: they stay)
  trim(keep){while(this.cache.size>2){const victim=[...this.cache.entries()].filter(([id])=>id!==keep&&id!==this.activeProfile).sort((a,b)=>a[1].used-b[1].used)[0];if(!victim)break;this.release(victim[1]);this.cache.delete(victim[0]);}}
  clearScene(){if(!this.scene)return;for(const player of this.players.values())this.dropPlayer(player);this.players.clear();for(const model of this.cache.values())if(model.scene.parent===this.scene)this.scene.remove(model.scene);this.scene=null;}
  mount(entry,host,p=entry.profile){
   const model=this.cache.get(p.id);if(!model)return false;
   // (a basement: no daylight, a little darker, still bright enough to see things by)
   this.clearScene();this.scene=new T.Scene();this.scene.background=new T.Color(p.basement?0xc9c6bc:0xe6e5d9);
   this.scene.add(new T.HemisphereLight(0xfff8e9,0x9eaa9a,p.basement?.68:.8));const sun=new T.DirectionalLight(p.basement?0xfff1d6:0xffffff,p.basement?.32:.45);sun.position.set(-4,9,5);this.scene.add(sun);
   this.scene.add(model.scene);this.lastSpace=entry.spaceId;this.activeProfile=p.id;this.sync(model);this.zoomBase=host?.zoom||1;this.trim(p.id);return true;
  }
  place(p,yaw,tilt,distance,center={x:0,z:0}){const centerY=p.height/3;this.camera.position.set(center.x+Math.sin(yaw)*Math.cos(tilt)*distance,centerY+Math.sin(tilt)*distance,center.z+Math.cos(yaw)*Math.cos(tilt)*distance);this.camera.lookAt(center.x,centerY,center.z);this.camera.updateMatrixWorld(true);}
  // the lesson's places in this room: a ring on the floor and the name above it; the task's goal ringed brighter
  places(lesson,spaceId,goal,level='1'){
   const list=(lesson.landmarks||[]).filter(p=>p.space===spaceId&&S.levelOfPlace(p)===level),key=JSON.stringify([spaceId,level,list,goal?.space===spaceId?[goal.x,goal.z]:null]);
   if(this.placeKey===key&&this.placeGroup?.parent===this.scene)return;this.placeKey=key;
   if(this.placeGroup){this.placeGroup.parent?.remove(this.placeGroup);this.placeGroup.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose();});}
   const group=new T.Group();group.name='places';this.placeGroup=group;this.scene.add(group);
   for(const p of list){const isGoal=goal&&goal.space===spaceId&&S.levelOfPlace(goal)===level&&Math.hypot(goal.x-p.x,goal.z-p.z)<.01;
    const ring=new T.Mesh(new T.RingGeometry(isGoal?.55:.45,isGoal?.8:.62,32),new T.MeshBasicMaterial({color:new T.Color(isGoal?0xe0a43c:0xb28b44).convertSRGBToLinear(),side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(p.x,.03,p.z);group.add(ring);
    const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),font='700 26px sans-serif';ctx.font=font;const width=Math.max(160,Math.min(512,Math.ceil(ctx.measureText(p.name).width)+32));canvas.width=width;canvas.height=56;
    ctx.fillStyle='#fffdf0';ctx.fillRect(0,0,width,56);ctx.fillStyle='#6d805d';ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p.name,width/2,28);
    const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));sprite.position.set(p.x,2.4,p.z);sprite.scale.set(2.2*width/256,.48,1);group.add(sprite);}
  }
  // a player's character (avatars.js), with a name over the others'; the simple shapes without them
  avatar(id,host,target){
   const character=window.EduAvatars?.ready()?window.EduAvatars.create(id):null;
   if(character){const group=character.object;group.userData.character=character;
    if(id!==host.state?.actor?.id&&target?.name){const tag=window.EduAvatars.nameTag(String(target.name));tag.position.y=1.75;group.add(tag);group.userData.tag=tag;}
    this.players.set(id,group);this.scene.add(group);return group;}
   const material=color=>new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:1});
   const group=new T.Group(),body=new T.Mesh(new T.BoxGeometry(.27,.39,.21),material(0x4c805f));body.position.y=.72;group.add(body);
   const head=new T.Mesh(new T.SphereGeometry(.2,10,8),material(0xd4ab7d));head.position.y=1.24;group.add(head);
   for(const x of [-.07,.07]){const leg=new T.Mesh(new T.BoxGeometry(.1,.39,.11),material(0x657d7f));leg.position.set(x,.33,0);group.add(leg);}
   this.players.set(id,group);this.scene.add(group);return group;
  }
  // (a character's geometry and materials are its loaded model's, shared: only its own name is disposed)
  dropPlayer(player){const c=player.userData.character;if(c){const tag=player.userData.tag;if(tag){tag.material.map?.dispose();tag.material.dispose();}c.dispose();return;}player.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});player.parent?.remove(player);}
  frame(host,spaceId,delta){
   const state=host.state,entry=S.bySpace(state.run.lesson,spaceId);if(!entry)return false;
   // the floor in view (step 8): the student's own; the teacher's chosen one
   const level=S.levelOf(host.displayFloor),p=S.floorProfile(entry,host.displayFloor);
   if(!this.cache.has(p.id)){
    if(!this.pending.has(p.id)&&!this.errors.has(p.id))this.prepare(p).catch(()=>{});
    if(this.lastSpace!==spaceId){this.clearScene();this.scene=new T.Scene();this.scene.background=new T.Color(0xe6e5d9);this.lastSpace=spaceId;}
    host.renderer.render(this.scene,this.camera);return true;
   }
   if(this.activeProfile!==p.id||!this.scene||this.lastSpace!==spaceId||this.scene.children.length===0)this.mount(entry,host,p);
   // A loading scene has no loaded model yet; mount it when loading completes.
   if(!this.scene.children.some(child=>child===this.cache.get(p.id).scene))this.mount(entry,host,p);
   this.animate(this.cache.get(p.id),delta);
   const targets=state.run.players.filter(a=>(a.spaceId||'outdoor')===spaceId&&S.levelOf(a.floorId)===level),visible=new Set(targets.map(x=>x.id));
   // (a player who left the floor is taken away; one drawn as shapes before the characters loaded is drawn again)
   for(const [id,mesh]of this.players)if(!visible.has(id)||(!mesh.userData.character&&window.EduAvatars?.ready())){this.dropPlayer(mesh);this.players.delete(id);}
   for(const target of targets){const mesh=this.players.get(target.id)||this.avatar(target.id,host,target),epoch=target.spaceEpoch||0;
    if(mesh.userData.epoch!==epoch){mesh.position.set(target.x,target.y||0,target.z);mesh.userData.epoch=epoch;}
    const bx=mesh.position.x,bz=mesh.position.z; // (after a jump: no speed from it)
    mesh.position.lerp(new T.Vector3(target.x,target.y||0,target.z),1-Math.exp(-18*delta));mesh.rotation.y=target.heading||0;mesh.visible=true;
    // (a conversation started: the server counts it in `waves`; a count that goes up waves once, one seen first does not)
    const waves=target.waves||0;if(mesh.userData.waves===undefined)mesh.userData.waves=waves;else if(waves>mesh.userData.waves){mesh.userData.waves=waves;mesh.userData.character?.wave();}
    mesh.userData.character?.update(delta,delta>0?Math.hypot(mesh.position.x-bx,mesh.position.z-bz)/delta:0);
   }
   // over a character's shoulder or through its eyes (person-camera.js): every wall stands, and the camera keeps inside
   // the room the character is in, under the ceiling, in front of a wall or tall furniture in the way
   const subject=host.personSubject?.(),held=subject&&this.players.get(subject.id);
   if(held){const P=window.EduPersonCamera,look=host.look;host.personActive=true;host.personSubjectId=subject.id;this.fitKey=null;
    if(!look.ready||look.subject!==subject.id){look.yaw=Number.isFinite(subject.heading)?subject.heading:Math.PI;look.pitch=-.18;look.ready=true;look.subject=subject.id;}
    const pose=P.pose(look,held.position,this.blockFor(p),{maxDist:1.9,lift:.5}),at=held.position,room=(p.rooms?.length&&S.roomAt(p,at.x,at.z))||{x:0,z:0,width:p.width,depth:p.depth};
    const keep=(v,c,h)=>Math.max(c-h+.3,Math.min(c+h-.3,v));pose.position.x=keep(pose.position.x,room.x,room.width/2);pose.position.z=keep(pose.position.z,room.z,room.depth/2);const ceiling=(p.height||3)-.25,behind=Math.hypot(pose.position.x-at.x,pose.position.z-at.z);const over=look.mode==='shoulder'&&behind<1;pose.position.y=over?ceiling:Math.min(pose.position.y,ceiling); // (no room behind, by a wall: from over the head,
    if(over)pose.target.set(at.x+Math.sin(look.yaw)*.25,at.y+.6,at.z+Math.cos(look.yaw)*.25); // looking down at the character, kept mid-picture)
    this.camera.fov=pose.fov;this.camera.aspect=host.width/host.height;this.camera.near=.08;this.camera.far=200;this.camera.position.copy(pose.position);this.camera.lookAt(pose.target);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
    for(const part of this.cache.get(p.id).meshes)part.visible=true;
    for(const player of this.players.values())if(player.userData.tag)window.EduAvatars.tagSize(player.userData.tag,.3); // (names, up close: smaller)
    if(look.mode==='first')held.visible=false; // (through its eyes: not the character itself)
    this.places(state.run.lesson,spaceId,host.interiorGoal,level);
    host.renderer.render(this.scene,this.camera);return true;}
   if(host.look){host.personActive=false;host.personSubjectId=null;for(const player of this.players.values())if(player.userData.tag)window.EduAvatars.tagSize(player.userData.tag,1);if(this.camera.fov!==40){this.camera.fov=40;this.camera.near=.1;this.fitKey=null;}}
   // a perspective camera, as outdoors: as near as the whole room still fits (the zoom moves it nearer)
   const aspect=host.width/host.height,yaw=host.yaw,tilt=Math.max(.7,Math.min(1.3,host.tilt)),zoom=Math.max(.7,Math.min(1.8,host.zoom/(this.zoomBase||1)));
   // a floor of several rooms (step 7): the camera keeps to the room the student is in (moving there smoothly);
   // the teacher, or a floor of one room, sees the whole floor
   const self=state.actor.role==='student'&&targets.find(t=>t.id===state.actor.id),room=(p.rooms?.length>1&&self&&S.roomAt(p,self.x,self.z))||(p.rooms?.length>1&&this.focusRoom?.profileId===p.id?this.focusRoom:null);
   if(room)this.focusRoom={...room,profileId:p.id};const focus=room||{id:'all',x:0,z:0,width:p.width,depth:p.depth};
   const fitKey=[p.id,focus.id,p.width,p.depth,yaw.toFixed(3),tilt.toFixed(3),aspect.toFixed(3)].join();
   if(this.fitKey!==fitKey){this.fitKey=fitKey;this.camera.aspect=aspect;this.camera.updateProjectionMatrix();
    const fits=distance=>{this.place(p,yaw,tilt,distance,focus);for(const x of [focus.x-focus.width/2,focus.x+focus.width/2])for(const y of [0,p.height])for(const z of [focus.z-focus.depth/2,focus.z+focus.depth/2]){const v=new T.Vector3(x,y,z).project(this.camera);if(Math.abs(v.x)>.9||Math.abs(v.y)>.9||v.z>1)return false;}return true;};
    let near=2,far=120;for(let i=0;i<14;i++){const mid=(near+far)/2;if(fits(mid))far=mid;else near=mid;}if(this.fitDistance&&this.focusId&&this.focusId!==focus.id&&this.lastProfile===p.id)this.fitFrom=this.fitDistance;this.fitDistance=far;this.focusId=focus.id;this.lastProfile=p.id;}
   if(!this.center||this.centerProfile!==p.id){this.center={x:focus.x,z:focus.z};this.centerProfile=p.id;this.fitFrom=null;}
   const k=1-Math.exp(-6*(delta||0));this.center.x+=(focus.x-this.center.x)*k;this.center.z+=(focus.z-this.center.z)*k;
   if(this.fitFrom){this.fitFrom+=(this.fitDistance-this.fitFrom)*k;if(Math.abs(this.fitFrom-this.fitDistance)<.01)this.fitFrom=null;}
   this.place(p,yaw,tilt,(this.fitFrom||this.fitDistance)/zoom,this.center);
   const dx=Math.sin(yaw),dz=Math.cos(yaw),reach=Math.abs(dx)*focus.width/2+Math.abs(dz)*focus.depth/2;
   const shown=this.cache.get(p.id);if(shown.undressed?.length&&p.pieces){const waiting=shown.undressed;shown.undressed=[];for(const piece of waiting)this.dress(p,piece,shown);}
   for(const part of this.cache.get(p.id).meshes){const name=part.parent?.name||'';
    if(p.rooms?.length>1){ // (every wall, outer or between rooms, on the camera's side of the room in view is cut away)
     // (and tall furniture of the rooms in front of it: it would hide the room)
     // (a wall hides only when all of it is on that side: a long side wall stays)
     const wall=/^(wall-|door-lintel|inner-)/.test(name),ref=wall&&part.parent.children[0]?.isMesh?part.parent.children[0]:part,c=ref.userData.box||ref.position,g=ref.userData.box||ref.geometry.parameters||{}, // (a wall's skirting and brick go as the wall goes)
      ahead=((c.x-focus.x)*dx+(c.z-focus.z)*dz)-reach,near=ahead-Math.abs(dx)*(g.width||0)/2-Math.abs(dz)*(g.depth||0)/2;
     part.visible=wall?near<-.3:!(ahead>.3&&(g.height||0)>1.2);continue;}
    part.visible=!((name.startsWith('wall-south')||name==='door-lintel')&&Math.cos(yaw)>.25)&&!(name.startsWith('wall-north')&&Math.cos(yaw)<-.25)&&!(name.startsWith('wall-east')&&Math.sin(yaw)>.25)&&!(name.startsWith('wall-west')&&Math.sin(yaw)<-.25);}
   this.places(state.run.lesson,spaceId,host.interiorGoal,level);
   host.renderer.render(this.scene,this.camera);return true;
  }
  // what a shoulder camera comes in front of in a room: its walls and tall solid furniture (person-camera.js boxes)
  blockFor(p){if(this.blockProfile===p.id)return this.blockFn;const boxes=(p.boxes||[]).filter(b=>b.solid&&(b.height||0)>1.2).map(b=>({x:b.x,z:b.z,w:b.width,d:b.depth,angle:0,bottom:b.y||0,top:(b.y||0)+b.height}));
   this.blockProfile=p.id;this.blockFn=window.EduPersonCamera.blocker(boxes);return this.blockFn;}
  // what the room on screen is (for the screen's metrics): its id, how many boxes, which walls show
  describe(){const model=this.activeProfile&&this.cache.get(this.activeProfile);if(!model||!this.scene)return null;
   return {profileId:this.activeProfile,version:model.extras.profileVersion,camera:this.camera.isPerspectiveCamera?'perspective':'orthographic',places:(this.placeGroup?.parent===this.scene?this.placeGroup.children:[]).filter(o=>o.isSprite).length,meshes:model.meshes.length,objects:model.meshes.filter(m=>/^info-/.test(m.parent?.name||'')).length,props:{...(model.props||{})},walls:model.meshes.filter(m=>m.visible&&/^(wall-|door-lintel)/.test(m.parent?.name||'')&&m.parent.children[0]===m).map(m=>m.parent.name).sort(),textures:[...new Set(model.meshes.filter(m=>m.material?.map?.userData?.shared).map(m=>m.material.map.userData.kind))].sort(),room:this.focusRoom&&this.focusRoom.profileId===this.activeProfile?this.focusRoom.id:null,characters:[...this.players.values()].filter(p=>p.visible&&p.userData.character).length,waving:[...this.players.values()].filter(p=>p.userData.character?.playing()==='wave').length,people:Object.fromEntries([...(model.people||new Map())].map(([id,person])=>[id,person.playing()]))};}
  dispose(){this.disposed=true;for(const controller of this.controllers.values())controller.abort();this.controllers.clear();this.clearScene();for(const model of this.cache.values())this.release(model);this.cache.clear();this.errors.clear();}
 }
 // (the rules, for tests: which rooms get a floor, which a wall)
 InteriorView.FLOOR_OF=FLOOR_OF;InteriorView.ACCENT_WALL=ACCENT_WALL;
 window.EduInteriorView=InteriorView;
})();
