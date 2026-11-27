(() => {
 'use strict';const T=window.THREE,M=window.EduMap,X=window.EduTerrain;
 // the colours of the kinds of road (map.js ROAD_KINDS) other than the avenue: an alley's asphalt, a sidewalk's pale
 // paving, packed earth, wooden decking, stone paving
 const ROAD_COLORS={alley:0x8b958b,sidewalk:0xd8d0bc,dirt:0xb79c74,deck:0xa98463,stone:0xaaa597};
 // the patterns on them, drawn once in a canvas (no image files): how many metres one tile covers along the road
 // and across it, and how the round patches where roads meet take it ('flat': the plain middle of the tile,
 // for the centre lines; else laid on the ground as it is)
 const ROAD_PATTERNS={avenue:{along:3,across:20,caps:'flat'},alley:{along:3,across:20,caps:'flat'},sidewalk:{along:1,across:1},dirt:{along:2.5,across:3},deck:{along:1.2,across:2.4},stone:{along:1.2,across:1.2}};
 let roadTextures=null;
 function roadTexture(kind){
  if(!roadTextures)roadTextures=new Map();if(roadTextures.has(kind))return roadTextures.get(kind);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const g=canvas.getContext('2d'),base=new T.Color(kind==='avenue'?0x7d897e:ROAD_COLORS[kind]);
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; // (the same pattern every time)
  const tone=(f,a=1)=>{const c=base.clone().multiplyScalar(f);return 'rgba('+Math.round(Math.min(1,c.r)*255)+','+Math.round(Math.min(1,c.g)*255)+','+Math.round(Math.min(1,c.b)*255)+','+a+')';};
  g.fillStyle=tone(1);g.fillRect(0,0,128,128);
  // (x runs along the road, y across it)
  if(kind==='deck'){for(let i=0;i<4;i++){g.fillStyle=tone(.92+rnd()*.16);g.fillRect(i*32,0,32,128);g.fillStyle=tone(.62);g.fillRect(i*32+30,0,2,128);for(let k=0;k<6;k++){g.fillStyle=tone(.85+rnd()*.1,.5);g.fillRect(i*32+2+rnd()*26,rnd()*128,1,10+rnd()*20);}g.fillStyle=tone(.55);for(const y of [20,108])g.fillRect(i*32+14,y,3,3);}}
  else if(kind==='stone'){for(let row=0;row<2;row++)for(let k=-1;k<3;k++){const x=k*64+(row?32:0);g.fillStyle=tone(.9+rnd()*.18);g.fillRect(x+2,row*64+2,60,60);}g.fillStyle=tone(.7);for(let row=0;row<2;row++){g.fillRect(0,row*64,128,3);for(let k=0;k<3;k++)g.fillRect(k*64+(row?32:0)-1,row*64,3,64);}}
  else if(kind==='sidewalk'){g.fillStyle=tone(.82);for(const v of [0,64]){g.fillRect(v,0,2,128);g.fillRect(0,v,128,2);}for(let i=0;i<4;i++){g.fillStyle=tone(.96+rnd()*.06,.6);g.fillRect((i%2)*64+3,Math.floor(i/2)*64+3,59,59);}}
  else if(kind==='dirt'){g.fillStyle=tone(.86,.5);for(const y of [30,98]){g.fillRect(0,y-7,128,14);}for(let i=0;i<420;i++){g.fillStyle=rnd()<.5?tone(.75,.7):tone(1.15,.7);g.fillRect(rnd()*128,rnd()*128,1+rnd()*2,1+rnd()*2);}}
  else{ // asphalt (an avenue, an alley): fine grain, and a dashed centre line (at the tile's edge row: the road's middle)
   for(let i=0;i<500;i++){g.fillStyle=rnd()<.5?tone(.9,.5):tone(1.08,.5);g.fillRect(rnd()*128,rnd()*128,1,1);}
   g.fillStyle=kind==='alley'?'rgba(236,224,180,.85)':'rgba(240,236,222,.95)';g.fillRect(0,0,64,1);g.fillRect(0,127,64,1);
   if(kind==='alley'){g.fillStyle=tone(.9,.8);g.fillRect(84,40,22,16);g.fillRect(20,80,14,12);}}
  const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.encoding=T.sRGBEncoding;texture.anisotropy=4;roadTextures.set(kind,texture);return texture;
 }
 class WorldView{
  constructor(canvas,{editor=false,onAssetError=()=>{},onContextChange=()=>{},onSlow=()=>{},onInteriorError=()=>{}}={}){this.onSlow=onSlow;this.onInteriorError=onInteriorError;
   this.canvas=canvas;this.editor=editor;this.onAssetError=onAssetError;this.models=new Map();this.pendingModels=new Map();this.assetErrors=new Map();this.modelTimings=new Map();this.sharedMaterials=new Set();this.modelUseClock=0;this.disposed=false;this.low=false;this.overview=false;this.hash=null;this.layerKey='';this.processKey='none';this.positions=new Map();this.targets=[];this.frames=[];this.started=performance.now();this.firstFrame=null;this.raf=null;this.zoom=1;this.yaw=0;this.tilt=.72;this.drag=null;this.labels=[];this.followTeacher=false;this.editorWalk=false;this.editorWalkPos=null;
   this.box=new T.BoxGeometry(1,1,1);this.sphere=new T.SphereGeometry(1,10,8);this.tree=new T.IcosahedronGeometry(1,0);this.cone=new T.ConeGeometry(1,1,9);this.pyr=new T.ConeGeometry(1,1,4);this.geo=new Set([this.box,this.sphere,this.tree,this.cone,this.pyr]);
   this.renderer=new T.WebGLRenderer({canvas,antialias:true});
   // A low-end device may drop the GPU context: say so, and draw everything again once it comes back.
   this.contextLost=event=>{event.preventDefault();onContextChange(false);};this.contextRestored=()=>{this.hash=null;if(this.state)this.update(this.state);onContextChange(true);};
   canvas.addEventListener('webglcontextlost',this.contextLost);canvas.addEventListener('webglcontextrestored',this.contextRestored);this.renderer.outputEncoding=T.sRGBEncoding;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.95;
   this.camera=new T.OrthographicCamera(-30,30,30,-30,.1,1800);
   // the map editor's preview sees the map in perspective (the class screens keep the orthographic camera)
   if(editor){this.perspectiveCamera=new T.PerspectiveCamera(45,1,.5,2000);this.camera=this.perspectiveCamera;}this.dummy=new T.Object3D();this.look=editor?null:(window.EduPersonCamera?.create('shoulder')||null);this.previous=null;this.frame=this.frame.bind(this);this.resize=this.resize.bind(this);window.addEventListener('resize',this.resize);
   this.wheel=event=>{if(this.freeMode)return;event.preventDefault();if(this.personActive&&this.look){window.EduPersonCamera.wheel(this.look,event.deltaY);return;}this.zoom=Math.max(.22,Math.min(4,this.zoom*Math.exp(event.deltaY*.001)));};
   this.down=event=>{if(this.freeMode||this.placementMode&&event.button===0&&!event.altKey)return;this.drag={id:event.pointerId,x:event.clientX,y:event.clientY,pan:event.button===1||event.button===2||event.shiftKey};canvas.setPointerCapture(event.pointerId);};
   this.move=event=>{if(this.freeMode||this.drag?.id!==event.pointerId)return;const dx=event.clientX-this.drag.x,dy=event.clientY-this.drag.y;if(this.drag.pan){const k=(this.camera.isPerspectiveCamera?2*(this.viewSize||21)*this.width/this.height:this.camera.right-this.camera.left)/this.width;this.panX=(this.panX||0)+(-dx*Math.cos(this.yaw)-dy*Math.sin(this.yaw))*k;this.panZ=(this.panZ||0)+(dx*Math.sin(this.yaw)-dy*Math.cos(this.yaw))*k;}else if(this.personActive&&this.look){window.EduPersonCamera.drag(this.look,dx,dy);}else{this.yaw-=dx*.007;this.tilt=Math.max(.35,Math.min(1.4,this.tilt+dy*.005));}this.drag.x=event.clientX;this.drag.y=event.clientY;};
   this.up=()=>{this.drag=null;};
   canvas.addEventListener('wheel',this.wheel,{passive:false});canvas.addEventListener('pointerdown',this.down);canvas.addEventListener('pointermove',this.move);for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,this.up);canvas.style.touchAction='none';
   this.observer=typeof ResizeObserver==='function'?new ResizeObserver(this.resize):null;this.observer?.observe(canvas);this.resize();this.raf=requestAnimationFrame(this.frame);
  }
  // Road surfaces: the pale edges (sidewalks) are drawn first and keep no depth, the asphalt after them,
  // so the asphalt always lies over an edge where the two overlap. On a slope the two are only 0.035
  // apart and an edge poked through the asphalt of the crossing road.
  roadLayer(mesh,asphalt){mesh.renderOrder=asphalt?2:1;if(!asphalt)mesh.material.depthWrite=false;return mesh;}
  // a road surface with its kind's pattern (`make(uvs, tile)` gives the points and fills the tile coordinates)
  patterned(kind,make,bridge=false){const uvs=[],tile=ROAD_PATTERNS[kind],positions=make(uvs,tile);if(!positions.length)return null;const material=new T.MeshStandardMaterial({map:roadTexture(kind),roughness:1});material.userData.road=kind;if(bridge)material.userData.bridge=true;const mesh=this.mesh(positions,null,material);mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));return mesh;}
  mat(color){return new T.MeshStandardMaterial({color:new T.Color(color).convertSRGBToLinear(),roughness:1});}
  // Pixels drawn: at most 1.5x the screen's CSS pixels and at most 2.5 million in all (a 4K classroom TV at 1x would
  // otherwise draw 8.3 million with antialiasing every frame); the light mode draws at most 1x and 1.2 million.
  resize(){const bounds=this.canvas.getBoundingClientRect();this.width=Math.max(1,bounds.width);this.height=Math.max(1,bounds.height);const budget=Math.sqrt((this.low?1.2e6:2.5e6)/(this.width*this.height));this.renderer.setPixelRatio(Math.max(.5,Math.min(devicePixelRatio||1,this.low?1:1.5,budget)));this.renderer.setSize(this.width,this.height,false);}
  disposeScene(){this.hidePlacement();this.dropAvatars();if(!this.scene)return;const mats=new Set(),geos=new Set();this.scene.traverse(item=>{if(item.material)mats.add(item.material);if(item.geometry&&!this.geo.has(item.geometry))geos.add(item.geometry);if(item.isInstancedMesh&&typeof item.dispose==='function')item.dispose();});mats.forEach(item=>{if(this.sharedMaterials.has(item))return;item.map?.dispose();item.dispose();});geos.forEach(item=>item.dispose());this.labels=[];}
  mesh(positions,colors,material){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));if(colors)geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();const mesh=new T.Mesh(geometry,material);this.scene.add(mesh);return mesh;}
  terrain(world){
   const terrain=world.terrain,{minX,minZ}=world.bounds,w=terrain.width,h=terrain.depth,preset=world.map.terrain,vertices=[],colors=[],walls=[];const color=new T.Color();
   const point=(i,j)=>[minX+i*M.CELL,terrain.heights[j*(w+1)+i],minZ+j*M.CELL];
   const append=(a,b,c,sand)=>{vertices.push(...a,...b,...c);for(const p of [a,b,c]){const style=sand?null:M.groundStyle(preset,p[1]);
    if(sand)color.setHSL(.125,.42,.68+Math.min(p[1]/32,1)*.05);
    else if(style)color.setHSL(style.hue/360,style.sat/100,Math.min(style.light,96)/100);
    else color.setHSL(.255-Math.min(p[1]/32,.8)*.055,.19,.63+p[1]/32*.12);
    color.convertSRGBToLinear();colors.push(color.r,color.g,color.b);}};
   const active=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&terrain.cells[j*w+i];
   const wall=(a,b)=>{const floor=-.8;walls.push(...a,a[0],floor,a[2],...b,...b,a[0],floor,a[2],b[0],floor,b[2]);};
   for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(active(i,j)){const a=point(i,j),b=point(i+1,j),c=point(i,j+1),d=point(i+1,j+1),sandy=!active(i,j-1)||!active(i,j+1)||!active(i-1,j)||!active(i+1,j);append(a,c,b,sandy);append(b,c,d,sandy);if(!active(i,j-1))wall(b,a);if(!active(i,j+1))wall(c,d);if(!active(i-1,j))wall(a,c);if(!active(i+1,j))wall(d,b);}
   this.groundMesh=this.mesh(vertices,colors,new T.MeshStandardMaterial({vertexColors:true,roughness:1}));this.mesh(walls,null,this.mat(0x9c9879));
   const waterMat=this.mat(0x94bcc0);waterMat.transparent=true;waterMat.opacity=.72;const water=new T.Mesh(new T.PlaneGeometry((w+5)*M.CELL,(h+5)*M.CELL),waterMat);water.rotation.x=-Math.PI/2;water.position.set((world.bounds.minX+world.bounds.maxX)/2,-.65,(world.bounds.minZ+world.bounds.maxZ)/2);this.scene.add(water);
   if(world.seafloor)this.buildSeafloor(world);
   this.buildCaveInterior(world);
   // `pick`: which roads (by kind: avenues are the ones with none)
   // `uvs` (a pattern: ROAD_PATTERNS): the tile coordinates of each point, along the road and across it in tiles
   // (each road stops where a crossing's surface starts: M.junctions)
   const J=M.junctions(world),atJunction=new Set(J.list.map(j=>j.id));
   const ribbon=(width,offset,pick=e=>!e.kind,uvs=null,tile=null)=>{const positions=[];for(const edge of world.segments){if(edge.type==='bridge'||edge.type==='ramp'||!pick(edge))continue;const pts=(edge.points&&edge.points.length>=2)?edge.points:[edge.a,edge.b];const w=edge.width?(width*edge.width/6.4):width;let total=0;for(let s=0;s+1<pts.length;s++)total+=Math.hypot(pts[s+1].x-pts[s].x,pts[s+1].z-pts[s].z);const from=J.trim.get(edge.id+':from')||0,to=total-(J.trim.get(edge.id+':to')||0);const plainFrom=J.plain.get(edge.id+':from')||0,plainTo=total-(J.plain.get(edge.id+':to')||0);let run=0;for(let s=0;s+1<pts.length;s++){const pA=pts[s],pB=pts[s+1],length=Math.hypot(pB.x-pA.x,pB.z-pA.z);if(length<1e-6)continue;const lo=Math.max(0,from-run),hi=Math.min(length,to-run);if(hi-lo<1e-6){run+=length;continue;}const dx=(pB.x-pA.x)/length,dz=(pB.z-pA.z)/length;const p=(along,across)=>{const x=pA.x+dx*along-dz*across,z=pA.z+dz*along+dx*across;return [x,M.heightAt(world,x,z)+offset,z];};
     // (cut where the centre line stops, before a zebra crossing: there the tile is taken half a tile across, clear of
     // the line on its edge row)
     const cuts=[lo,...[plainFrom-run,plainTo-run].filter(c=>c>lo+1e-6&&c<hi-1e-6),hi].sort((x,y)=>x-y);
     for(let k=0;k+1<cuts.length;k++){const p0=cuts[k],p1=cuts[k+1],mid=run+(p0+p1)/2,shift=mid<plainFrom||mid>plainTo?.5:0,n=Math.ceil((p1-p0)/1.5);const uv=(along,across)=>[(run+along)/tile.along,shift+across/tile.across];
      for(let i=0;i<n;i++)for(const [left,right]of [[-w/2,0],[0,w/2]]){const a0=p0+(p1-p0)*i/n,a1=p0+(p1-p0)*(i+1)/n,a=p(a0,left),b=p(a1,left),c=p(a0,right),d=p(a1,right);positions.push(...a,...c,...b,...b,...c,...d);if(uvs)uvs.push(...uv(a0,left),...uv(a0,right),...uv(a1,left),...uv(a1,left),...uv(a0,right),...uv(a1,right));}}
     run+=length;}}return positions;};
   // A round patch where roads on the ground meet (or end): each road's strips stop square at the point,
   // which left the outer corner of a bend open and the inner one squared off.
   const caps=(width,offset,pick=e=>!e.kind,uvs=null,tile=null)=>{const positions=[],steps=20;
    for(const node of world.nodes||[]){
     // (a kind rounds a point where two of its roads meet, or where it is the only road; one road of a kind that
     // meets other kinds ends square there, as it would not bulge into the crossing)
     if(atJunction.has(node.id))continue;
     const all=(world.adjacency?.get(node.id)||[]).filter(e=>e.type!=='bridge'&&e.type!=='ramp'),ground=all.filter(pick);if(!ground.length||ground.length<2&&ground.length<all.length)continue;
     const base=M.heightAt(world,node.x,node.z);if(node.y!==undefined&&node.y>base+.25)continue; // (a raised point: a bridge's)
     const r=width/2*Math.max(...ground.map(e=>(e.width||6.4)/6.4)),c=[node.x,base+offset,node.z];
     const at=k=>{const a=k/steps*Math.PI*2,x=node.x+Math.cos(a)*r,z=node.z+Math.sin(a)*r;return [x,M.heightAt(world,x,z)+offset,z];};
     for(let k=0;k<steps;k++){const tri=[c,at(k+1),at(k)];positions.push(...tri.flat());if(uvs)for(const v of tri)uvs.push(...(tile.caps==='flat'?[.25,.5]:[v[0]/tile.along,v[2]/tile.across]));}
    }
    return positions;};
   // A crossing's surface (M.junctions): its outline (`inner`: an avenue crossing's asphalt, inside the pale kerbs)
   // in rings from the middle, so it follows the ground as the roads' strips do.
   const crossing=(kind,offset,shape,uvs=null,tile=null)=>{const positions=[],y=(x,z)=>M.heightAt(world,x,z)+offset;
    const tri=(a,b,c)=>{if((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])>0)[b,c]=[c,b];positions.push(...a,...b,...c);if(uvs)for(const v of [a,b,c])uvs.push(...(tile.caps==='flat'?[.25,.5]:[v[0]/tile.along,v[2]/tile.across]));};
    for(const j of J.list){if(j.kind!==kind)continue;const pts=shape(j),c=[j.x,y(j.x,j.z),j.z],ring=p=>{const x=(j.x+p.x)/2,z=(j.z+p.z)/2;return [x,y(x,z),z];},edge=p=>[p.x,y(p.x,p.z),p.z];
     for(let k=0;k<pts.length;k++){const p=pts[k],q=pts[(k+1)%pts.length],mp=ring(p),mq=ring(q),P=edge(p),Q=edge(q);tri(c,mq,mp);tri(mp,mq,Q);tri(mp,Q,P);}}
    return positions;};
   this.roadLayer(this.mesh([...ribbon(6.4,.08),...caps(6.4,.08),...crossing('avenue',.08,j=>j.outline)],null,this.mat(0xd9d2bd)),false);
   // (a map without avenues has no asphalt to draw: patterned gives none)
   const asphalt=this.patterned('avenue',(uvs,tile)=>[...ribbon(4.6,.115,undefined,uvs,tile),...caps(4.6,.115,undefined,uvs,tile),...crossing('avenue',.115,j=>j.inner,uvs,tile)]);if(asphalt)this.roadLayer(asphalt,true);
   // the other kinds of road: one surface each, as wide as the road, under an avenue's asphalt where they meet
   for(const [kind,color] of Object.entries(ROAD_COLORS)){const pick=e=>e.kind===kind;if(!world.segments.some(pick))continue;
    const layer=this.patterned(kind,(uvs,tile)=>[...ribbon(6.4,.1,pick,uvs,tile),...caps(6.4,.1,pick,uvs,tile),...crossing(kind,.1,j=>j.outline,uvs,tile)]);if(layer)this.roadLayer(layer,false);void color;}
   // zebra crossings and stop lines on the avenues into a crossing, over the asphalt
   const zebra=[];for(const j of J.list)for(const bar of [...j.crossings,...j.stops]){const v=bar.map(p=>[p.x,M.heightAt(world,p.x,p.z)+.13,p.z]);for(const [a,b,c] of [[v[0],v[1],v[2]],[v[0],v[2],v[3]]]){const flip=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])>0;zebra.push(...a,...(flip?c:b),...(flip?b:c));}}
   if(zebra.length){const material=this.mat(0xf1efe6);material.polygonOffset=true;material.polygonOffsetFactor=-2;material.polygonOffsetUnits=-2;material.depthWrite=false;material.userData.zebra=true;this.mesh(zebra,null,material).renderOrder=3;}
  }
  buildBridgeStructures(world){
   if(!world.segments||!world.segments.length)return;
   const deckPositions=[],railingPositions=[],pillarPositions=[];
   const addBox=(positions,cx,cy,cz,sx,sy,sz,rotY=0)=>{
     const hx=sx/2,hy=sy/2,hz=sz/2,c=Math.cos(rotY),s=Math.sin(rotY);
     const rot=(lx,lz)=>[cx+lx*c+lz*s,cz-lx*s+lz*c];
     const p000=[...rot(-hx,-hz),cy-hy],p100=[...rot(hx,-hz),cy-hy],p010=[...rot(-hx,-hz),cy+hy],p110=[...rot(hx,-hz),cy+hy];
     const p001=[...rot(-hx,hz),cy-hy],p101=[...rot(hx,hz),cy-hy],p011=[...rot(-hx,hz),cy+hy],p111=[...rot(hx,hz),cy+hy];
     const v=(p,y)=>[p[0],y,p[1]];
     const quad=(pA,pB,pC,pD)=>{positions.push(...pA,...pB,...pC,...pA,...pC,...pD);};
     quad(v(p010,cy+hy),v(p110,cy+hy),v(p111,cy+hy),v(p011,cy+hy));
     quad(v(p000,cy-hy),v(p001,cy-hy),v(p101,cy-hy),v(p100,cy-hy));
     quad(v(p001,cy-hy),v(p011,cy+hy),v(p111,cy+hy),v(p101,cy-hy));
     quad(v(p000,cy-hy),v(p100,cy-hy),v(p110,cy+hy),v(p010,cy+hy));
     quad(v(p000,cy-hy),v(p010,cy+hy),v(p011,cy+hy),v(p001,cy-hy));
     quad(v(p100,cy-hy),v(p101,cy-hy),v(p111,cy+hy),v(p110,cy+hy));
   };
   // `clip`: edge -> lengths kept off its two ends, per side (the pale edges where two bridges part);
   // `inner`: the strip starts that far from the middle (the pale edge only from under the asphalt's edge
   // out, so that lying on uneven ground it does not rise over the asphalt)
   // `pick`, `uvs`, `tile`: as on the ground (ribbon in build): which bridges by kind, and their pattern's tile coordinates
   const elevatedRibbon=(width,offset,clip,inner=0,pick=e=>!e.kind,uvs=null,tile=null)=>{
     const positions=[];
     for(const edge of world.segments){
       if(edge.type!=='bridge'&&edge.type!=='ramp'||!pick(edge))continue;
       const pts=(edge.points&&edge.points.length>=2)?edge.points:[edge.a,edge.b];
       const w=edge.width?(width*edge.width/6.4):width,mid=edge.width?(inner*edge.width/6.4):inner;
       let total=0;for(let s=0;s+1<pts.length;s++)total+=Math.hypot(pts[s+1].x-pts[s].x,pts[s+1].z-pts[s].z);
       const cuts=clip?.get(edge)||{neg:[0,0],pos:[0,0]};
       let along=0;
       for(let s=0;s+1<pts.length;s++){
         const pA=pts[s],pB=pts[s+1],length=Math.hypot(pB.x-pA.x,pB.z-pA.z);
         if(length<1e-6)continue;
         const pieceAlong=along;along+=length;
         const dx=(pB.x-pA.x)/length,dz=(pB.z-pA.z)/length,n=Math.ceil(length/1.5);
         const yA=pA.y!==undefined?pA.y:M.heightAt(world,pA.x,pA.z);
         const yB=pB.y!==undefined?pB.y:M.heightAt(world,pB.x,pB.z);
         // the surface never goes under the ground (a straight bridge leaving a slope had its edges
         // buried): there it lies on the ground as a road on the ground does (over water the ground is
         // far below, and near the shore the two meet smoothly)
         const p=(along,across)=>{
           const x=pA.x+dx*along-dz*across,z=pA.z+dz*along+dx*across;
           const t=along/length,line=yA+(yB-yA)*t;
           return [x,Math.max(line,M.heightAt(world,x,z))+offset,z];
         };
         for(const [left,right,key]of [[-w/2,-mid,'neg'],[mid,w/2,'pos']]){
          const from=Math.max(0,cuts[key][0]-pieceAlong),to=Math.min(length,total-cuts[key][1]-pieceAlong);
          if(to-from<0.05)continue;
          const at=k=>from+(to-from)*k/n;
          for(let i=0;i<n;i++){
           const a=p(at(i),left),b=p(at(i+1),left),c=p(at(i),right),d=p(at(i+1),right);
           positions.push(...a,...c,...b,...b,...c,...d);
           if(uvs){const uv=(k,across)=>[(pieceAlong+at(k))/tile.along,across/tile.across];uvs.push(...uv(i,left),...uv(i,right),...uv(i+1,left),...uv(i+1,left),...uv(i,right),...uv(i+1,right));}
          }
         }
       }
     }
     return positions;
   };
   // A box along a piece of the deck, sloped with it (from `t0` to `t1` along the piece, `across` off its
   // middle, `hw` half wide, from `low` to `high` over the deck line). The boxes were level at the piece's
   // middle height before: on a long sloped piece (an island bridge is one piece) the deck stood up out
   // of the road at the low end and sank under it at the high end.
   const slab=(positions,pA,dirX,dirZ,len,yA,yB,t0,t1,across,hw,low,high)=>{
     const at=(lx,lz,dy)=>[pA.x+dirX*lz+dirZ*(across+lx),yA+(yB-yA)*lz/len+dy,pA.z+dirZ*lz-dirX*(across+lx)];
     const p000=at(-hw,t0,low),p100=at(hw,t0,low),p010=at(-hw,t0,high),p110=at(hw,t0,high);
     const p001=at(-hw,t1,low),p101=at(hw,t1,low),p011=at(-hw,t1,high),p111=at(hw,t1,high);
     const quad=(pA,pB,pC,pD)=>{positions.push(...pA,...pB,...pC,...pA,...pC,...pD);};
     quad(p010,p110,p111,p011);quad(p000,p001,p101,p100);quad(p001,p011,p111,p101);
     quad(p000,p100,p110,p010);quad(p000,p010,p011,p001);quad(p100,p101,p111,p110);
   };
   // where a bridge or ramp meets a road on the ground, its deck and railings stop short of the junction
   // (they ran to the junction's middle and, cut square to a slanting bridge, stuck out over the road)
   // (and where two of them leave one point at an angle, each stops where their railings would cross)
   const piecesOf=edge=>(edge.points&&edge.points.length>=2)?edge.points:[edge.a,edge.b];
   const leaving=(edge,id)=>{const p=piecesOf(edge),[o,q]=id===edge.from?[p[0],p[1]]:[p[p.length-1],p[p.length-2]],l=Math.hypot(q.x-o.x,q.z-o.z)||1;return {x:(q.x-o.x)/l,z:(q.z-o.z)/l};};
   // {ground, neg, pos}: the deck stops only for a ground road (a deck bending at a point stays whole); the
   // railing and pale edge of a side stop also where another bridge leaves on that side (neg / pos: the
   // side to the left / right of the edge's direction, as the surface ribbon counts `across`)
   const groundAt=(edge,id)=>{
     let half=0;const cut={neg:0,pos:0},mine=leaving(edge,id),w=edge.width||6.4;
     const forward=id===edge.from?mine:{x:-mine.x,z:-mine.z}; // (the edge's own direction at that end)
     for(const other of world.adjacency?.get(id)||[]){
       if(other===edge)continue;
       if(other.type!=='bridge'&&other.type!=='ramp'){half=Math.max(half,(other.width||6.4)/2);continue;}
       const theirs=leaving(other,id),angle=Math.acos(Math.max(-1,Math.min(1,mine.x*theirs.x+mine.z*theirs.z)));
       if(angle>=Math.PI-0.05)continue;
       const length=(Math.max(w,other.width||6.4)/2+0.3)/Math.tan(Math.max(angle,0.2)/2),side=theirs.x*-forward.z+theirs.z*forward.x;
       if(side>=-1e-6)cut.pos=Math.max(cut.pos,length);
       if(side<=1e-6)cut.neg=Math.max(cut.neg,length);
     }
     const ground=half?half+0.4:0;
     // (at a junction on the ground the deck also stops where two bridges part, or a corner of it shows
     // between them; out over the water it goes on, joining the next piece)
     return {ground:ground?Math.max(ground,cut.neg,cut.pos):0,neg:Math.max(ground,cut.neg),pos:Math.max(ground,cut.pos),edgeNeg:cut.neg,edgePos:cut.pos};
   };
   const edgeClip=new Map();
   for(const edge of world.segments){
     if(edge.type!=='bridge'&&edge.type!=='ramp')continue;
     const pts=(edge.points&&edge.points.length>=2)?edge.points:[edge.a,edge.b];
     const w=edge.width||6.4;
     let total=0;for(let s=0;s+1<pts.length;s++)total+=Math.hypot(pts[s+1].x-pts[s].x,pts[s+1].z-pts[s].z);
     const cap=t=>Math.min(t,total*.45),start=groundAt(edge,edge.from),end=groundAt(edge,edge.to);
     const deckStart=cap(start.ground),deckEnd=cap(end.ground);
     edgeClip.set(edge,{neg:[cap(start.edgeNeg),cap(end.edgeNeg)],pos:[cap(start.edgePos),cap(end.edgePos)]});
     let along=0;
     for(let s=0;s+1<pts.length;s++){
       const pA=pts[s],pB=pts[s+1],dx=pB.x-pA.x,dz=pB.z-pA.z,len=Math.hypot(dx,dz);
       if(len<1e-6)continue;
       const yA=pA.y!==undefined?pA.y:M.heightAt(world,pA.x,pA.z);
       const yB=pB.y!==undefined?pB.y:M.heightAt(world,pB.x,pB.z);
       const span=(start,end)=>[Math.max(0,start-along),Math.min(len,total-end-along)];
       const [d0,d1]=span(deckStart,deckEnd);
       const dirX=dx/len,dirZ=dz/len;
       if(d1-d0>=0.05)slab(deckPositions,pA,dirX,dirZ,len,yA,yB,d0,d1,0,(w+0.3)/2,-0.4,0);
       // (a slab's +across is the ribbon's neg side)
       for(const [side,key] of [[1,'neg'],[-1,'pos']]){const [r0,r1]=span(cap(start[key]),cap(end[key]));if(r1-r0>=0.05)slab(railingPositions,pA,dirX,dirZ,len,yA,yB,r0,r1,side*(w/2+0.05),0.09,0.005,0.555);}
       along+=len;
     }
     if(edge.type==='bridge'){
       const pts=(edge.points&&edge.points.length>=2)?edge.points:[edge.a,edge.b];
       const pillarStep=12;
       for(let s=0;s+1<pts.length;s++){
         const pA=pts[s],pB=pts[s+1],len=Math.hypot(pB.x-pA.x,pB.z-pA.z);
         const yA=pA.y!==undefined?pA.y:M.heightAt(world,pA.x,pA.z);
         const yB=pB.y!==undefined?pB.y:M.heightAt(world,pB.x,pB.z);
         const count=Math.max(1,Math.round(len/pillarStep));
         for(let k=0;k<=count;k++){
           const t=k/count,px=pA.x+(pB.x-pA.x)*t,pz=pA.z+(pB.z-pA.z)*t;
           const topY=(yA+(yB-yA)*t)-0.4,bottomY=M.heightAt(world,px,pz);
           const pillarHeight=topY-bottomY;
           if(pillarHeight>0.6){
             addBox(pillarPositions,px,bottomY+pillarHeight/2,pz,1.1,pillarHeight,1.1,0);
           }
         }
       }
     }
   }
   if(deckPositions.length)this.mesh(deckPositions,null,this.mat(0xb5a995));
   // (the same heights over the surface as the roads on the ground: 0.02 / 0.04 put the ground road's
   // pale edge over the bridge's asphalt where the two meet)
   // the road on a bridge, patterned as on the ground: an avenue's pale edges and patterned asphalt; another kind
   // one patterned surface as wide as the road
   const borderPos=elevatedRibbon(6.4,0.08,edgeClip,4.6/2-0.15);
   if(borderPos.length)this.roadLayer(this.mesh(borderPos,null,this.mat(0xd9d2bd)),false);
   const asphalt=this.patterned('avenue',(uvs,tile)=>elevatedRibbon(4.6,0.115,null,0,undefined,uvs,tile),true);if(asphalt)this.roadLayer(asphalt,true);
   for(const kind of Object.keys(ROAD_COLORS)){const layer=this.patterned(kind,(uvs,tile)=>elevatedRibbon(6.4,0.1,null,0,e=>e.kind===kind,uvs,tile),true);if(layer)this.roadLayer(layer,false);}
   if(railingPositions.length)this.mesh(railingPositions,null,this.mat(0x5a6358));
   if(pillarPositions.length)this.mesh(pillarPositions,null,this.mat(0x9a8f7c));
  }
  buildSeafloor(world){
   // Depth field over water cells only; contour lines via marching squares on the
   // same depth function the 2D editor uses, so both views share one criterion.
   const terrain=world.terrain,{minX,minZ}=world.bounds,w=terrain.width,h=terrain.depth;
   const depthAt=(x,z)=>M.seafloorDepthAt(world,x,z);
   const vertices=[],colors=[],color=new T.Color();
   const dCorner=(i,j)=>depthAt(minX+i*M.CELL,minZ+j*M.CELL);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const c00=dCorner(i,j),c10=dCorner(i+1,j),c01=dCorner(i,j+1),c11=dCorner(i+1,j+1);
    if(c00===null||c10===null||c01===null||c11===null)continue;
    const x0=minX+i*M.CELL,z0=minZ+j*M.CELL,x1=x0+M.CELL,z1=z0+M.CELL;
    const a=[x0,-c00,z0],b=[x1,-c10,z0],c=[x0,-c01,z1],d=[x1,-c11,z1];
    for(const p of [a,b,c,d]){const shade=Math.min(p[1]/world.seafloor.maxDepth,1);color.setHSL(.55,.55,.62-shade*.4);color.convertSRGBToLinear();colors.push(color.r,color.g,color.b);}
    vertices.push(...a,...c,...b,...b,...c,...d);
   }
   if(vertices.length)this.mesh(vertices,colors,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}));
   // Contour lines: sample the depth field on a fine grid, connect marching-squares
   // crossings for each interval multiple.
   const interval=world.seafloor.contourInterval,step=M.CELL/4,segments=[];
   const sample=[];
   const cols=Math.ceil(w*M.CELL/step)+1,rows=Math.ceil(h*M.CELL/step)+1;
   for(let r=0;r<rows;r++){sample[r]=[];for(let c=0;c<cols;c++){const x=minX+c*step,z=minZ+r*step;const d=depthAt(x,z);sample[r][c]=d===null?null:d;}}
   const maxDepth=world.seafloor.maxDepth;
   for(let level=interval;level<=maxDepth;level+=interval){
    for(let r=0;r+1<rows;r++)for(let c=0;c+1<cols;c++){
     const v=[[sample[r][c],c*step,r*step],[sample[r][c+1],(c+1)*step,r*step],[sample[r+1][c+1],(c+1)*step,(r+1)*step],[sample[r+1][c],c*step,(r+1)*step]];
     if(v.some(p=>p[0]===null))continue;
     const crossings=[];
     for(let k=0;k<4;k++){const p0=v[k],p1=v[(k+1)%4];
      if((p0[0]-level)*(p1[0]-level)<0){const t=(level-p0[0])/(p1[0]-p0[0]);crossings.push([p0[1]+(p1[1]-p0[1])*t,p0[2]+(p1[2]-p0[2])*t]);}}
     if(crossings.length>=2){segments.push(crossings[0][0],-level,crossings[0][1],crossings[1][0],-level,crossings[1][1]);}
    }
   }
   if(segments.length){const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(segments,3));const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xbfe3ef}));this.scene.add(lines);this.seafloorLines=lines;}
  }
  buildCaveTubes(world){
   // Interior geometry derived from the existing cave-line features: rings along
   // the centerline, radius from the line width. No new stored data.
   const tubes=[];
   for(const f of world.features||[]){
    if(f.type!=='line'||f.kind!=='cave'||!f.points||f.points.length<2)continue;
    const rings=[];
    for(let s=0;s<f.points.length;s++){
     const p=f.points[s],surface=M.heightAt(world,p.x,p.z),radius=(f.width||6)/2,height=radius*1.6;
     rings.push({x:p.x,y:surface-height*.5,z:p.z,radius,height});
    }
    tubes.push({id:f.id,rings});
   }
   return tubes;
  }
  buildCaveInterior(world){
   const tubes=this.buildCaveTubes(world);
   if(!tubes.length)return;
   const positions=[],colors=[],color=new T.Color();
   for(const tube of tubes){
    for(let s=0;s+1<tube.rings.length;s++){
     const a=tube.rings[s],b=tube.rings[s+1],sides=10;
     // each ring stands across the passage: half its width to either side (horizontal, at right angles to the
     // way the passage runs there) and half its height up and down. (The rings used to lie in one tilted plane
     // whatever the direction, so a passage running east-west came out flat and open at the sides.)
     const side=(i)=>{const r=tube.rings,p=r[Math.max(0,i-1)],q=r[Math.min(r.length-1,i+1)],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;return{x:-dz/l,z:dx/l};};
     const sa=side(s),sb=side(s+1);
     const around=(r,n,ang)=>[r.x+n.x*Math.cos(ang)*r.radius,r.y+Math.sin(ang)*r.height*.5,r.z+n.z*Math.cos(ang)*r.radius];
     for(let k=0;k<sides;k++){
      const a0=k/sides*Math.PI*2,a1=(k+1)/sides*Math.PI*2;
      const pa0=around(a,sa,a0),pa1=around(a,sa,a1),pb0=around(b,sb,a0),pb1=around(b,sb,a1);
      const shade=.32+.1*((s%2)===0);
      color.setHSL(.08,.28,shade);color.convertSRGBToLinear();
      for(const p of [pa0,pb0,pa1,pa1,pb0,pb1]){positions.push(...p);colors.push(color.r,color.g,color.b);}
     }
    }
   }
   // close both ends of every passage (a fan from the centre, both windings: the material shows back faces)
   for(const tube of tubes){
    const r=tube.rings;if(r.length<2)continue;
    for(const i of [0,r.length-1]){
     const ring=r[i],p=r[Math.max(0,i-1)],q=r[Math.min(r.length-1,i+1)],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1,n={x:-dz/l,z:dx/l},sides=10;
     color.setHSL(.08,.28,.26);color.convertSRGBToLinear();
     for(let k=0;k<sides;k++){
      const a0=k/sides*Math.PI*2,a1=(k+1)/sides*Math.PI*2,c=[ring.x,ring.y,ring.z];
      const p0=[ring.x+n.x*Math.cos(a0)*ring.radius,ring.y+Math.sin(a0)*ring.height*.5,ring.z+n.z*Math.cos(a0)*ring.radius];
      const p1=[ring.x+n.x*Math.cos(a1)*ring.radius,ring.y+Math.sin(a1)*ring.height*.5,ring.z+n.z*Math.cos(a1)*ring.radius];
      for(const v of [c,p0,p1,c,p1,p0]){positions.push(...v);colors.push(color.r,color.g,color.b);}
     }
    }
   }
   if(!positions.length)return;
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
   geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   geometry.computeVertexNormals();
   this.caveInterior=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.BackSide}));
   this.caveInterior.visible=this.caveViewMode==='cave';
   this.scene.add(this.caveInterior);
   this.caveStations=[];
   for(const tube of tubes)for(let s=0;s<tube.rings.length;s++)this.caveStations.push({tube,ring:tube.rings[s],next:tube.rings[Math.min(s+1,tube.rings.length-1)]});
   if(this.caveStation==null||this.caveStation>=this.caveStations.length)this.caveStation=0;
  }
  caveCamera(){
   // Predictable interior camera: pinned to the passage centerline, never inside
   // a wall, never falling — position and target are both derived from samples.
   const station=this.caveStations[this.caveStation];
   if(!station)return false;
   const {ring,next}=station;
   this.camera.position.set(ring.x,ring.y+ring.height*.18,ring.z);
   this.camera.lookAt(next.x,next.y+next.height*.18,next.z);
   Object.assign(this.camera,{left:-9*this.zoom,right:9*this.zoom,top:9*this.zoom,bottom:-9*this.zoom});
   // (the full-screen editor's perspective camera: see the passage up close, not clipped by the near plane)
   if(this.camera.isPerspectiveCamera){
    Object.assign(this.camera,{aspect:this.width/this.height,near:.05,far:90});
    // underground: a dark background and close dark fog, so the walls around show and the surface world
    // (seen from below through the passage) fades away; the surface colours come back in placeFreeCamera
    if(!this.caveSaved)this.caveSaved={background:this.scene.background};
    for(const label of this.labels)label.visible=false; // (place names are drawn over everything: not from below)
    const dark=new T.Color(0x241a13);this.scene.background=dark;
    if(!this.scene.fog)this.scene.fog=new T.Fog(dark.clone(),6,38);else{this.scene.fog.color.copy(dark);this.scene.fog.near=6;this.scene.fog.far=38;}
   }
   this.camera.updateProjectionMatrix();
   return true;
  }
  // back from the underground look: the surface background and the place labels (and, with the
  // orthographic camera, no fog: the free camera sets its own each frame)
  leaveCaveLook(){
   if(!this.caveSaved)return;
   if(this.caveSaved.background)this.scene.background=this.caveSaved.background;
   this.caveSaved=null;for(const label of this.labels)label.visible=true;
   if(!this.freeMode&&this.scene)this.scene.fog=null;
  }
  setCaveStation(index){
   if(!this.caveStations||!this.caveStations.length)return;
   const count=this.caveStations.length;
   this.caveStation=((index%count)+count)%count;
   if(this.state)this.frame(performance.now());
  }
  caveStationCount(){return this.caveStations?this.caveStations.length:0;}
  tellAssetError(spec,error=null){const lesson=this.state?.run?.id||'editor';if(this.assetErrorToldFor!==lesson){this.assetErrorToldFor=lesson;this.onAssetError(spec.name,error);}}
  requestModel(spec,quiet=false){
   // While a model loads, or after it failed, the scene shows a plain box of its collision size in its place.
   // A failure that a retry cannot fix (missing file, wrong hash, too large, textures, a broken file) is not tried
   // again; a passing one (timeout, network, server busy) is tried again after 15, 30 and 60 s, then given up.
   // Models that arrive close together are drawn with one rebuild (scheduleRebuild below), and a failure is told once
   // per lesson.
   // quiet: the town's own buildings (a pack without them keeps the boxes, and says nothing).
   const failed=this.assetErrors.get(spec.id);
   if(failed?.quiet&&!quiet){failed.quiet=false;this.tellAssetError(spec);}
   if(this.models.has(spec.id)||this.pendingModels.has(spec.id)||(failed&&(failed.final||performance.now()<failed.retryAt)))return;
   const started=performance.now();
   const pending=window.EduAssets.loadModel(spec).then(model=>{
    this.pendingModels.delete(spec.id);this.assetErrors.delete(spec.id);
    this.modelTimings.set(spec.id,{loadMs:performance.now()-started,byteLength:model.byteLength||0,failed:false});
    if(this.disposed){for(const mesh of model.meshes){mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}return;}
    model.lastUsed=++this.modelUseClock;this.models.set(spec.id,model);
    for(const mesh of model.meshes){this.geo.add(mesh.geometry);this.sharedMaterials.add(mesh.material);}
    // (while others are still on their way, wait up to 1.5 s to draw them in one rebuild: a town's two dozen models
    // arrive over a few seconds, and each rebuild is the whole scene)
    this.scheduleRebuild(this.pendingModels.size?1500:150);
   }).catch(error=>{
    this.pendingModels.delete(spec.id);
    const text=String(error&&(error.code||error.message)||''),final=/http-4|hash|too-large|bad-kind|not-approved|TEXTURE_UNSUPPORTED|GLB_|ASSET_/.test(text)&&!/http-40[8]|http-429/.test(text);
    const tries=((failed&&failed.tries)||0)+1,delay=[15000,30000,60000][tries-1];
    this.assetErrors.set(spec.id,{tries,final:final||!delay,retryAt:performance.now()+(delay||0),quiet});
    this.modelTimings.set(spec.id,{loadMs:performance.now()-started,byteLength:0,failed:true});
    console.warn('EduWorld GLB load failed:',spec.id,text);
    if(this.disposed)return;
    if(!quiet)this.tellAssetError(spec,error);
    if(!final&&delay)this.scheduleRebuild(delay+500);
   });
   this.pendingModels.set(spec.id,pending);
  }
  // One rebuild of the scene for whatever arrived (or is due to be tried again) in the meantime.
  scheduleRebuild(ms){
   if(this.rebuildTimer&&this.rebuildAt<=performance.now()+ms)return;
   clearTimeout(this.rebuildTimer);this.rebuildAt=performance.now()+ms;
   this.rebuildTimer=setTimeout(()=>{this.rebuildTimer=null;if(this.disposed||!this.state?.run)return;this.modelRebuilds=(this.modelRebuilds||0)+1;const state=this.state;this.hash=null;this.update(state);
    // (a model to try again later: a rebuild for that time, as an earlier one may have taken the place of its timer)
    const now=performance.now(),next=[...this.assetErrors.values()].filter(e=>!e.final&&e.retryAt>now).map(e=>e.retryAt);if(next.length)this.scheduleRebuild(Math.min(...next)-now+500);},ms);
  }
  build(lesson,hash){
   this.disposeScene();this.hash=hash;this.lesson=lesson;this.walkRoofBatches=[];this.walkRoofFocus=null;this.caveInterior=null;this.caveStations=null;const baseWorld=window.EduLessons.worldFor(lesson);let world=baseWorld,derived=null;
   if(this.state?.run?.process&&window.EduProcess?.deriveScene){
    derived=window.EduProcess.deriveScene(baseWorld,this.state.run.process);
    if(derived){
     if(derived.heightEdits?.length){
      const newHeights=new Float32Array(baseWorld.terrain.heights),w=baseWorld.terrain.width;
      for(const edit of derived.heightEdits)newHeights[edit.j*(w+1)+edit.i]=edit.height;
      world={...world,terrain:{...world.terrain,heights:newHeights}};
     }
     if(derived.water){
      world={...world,water:{rivers:[...(derived.water.rivers||[]),...(baseWorld.water?.rivers||[])],lakes:[...(derived.water.lakes||[]),...(baseWorld.water?.lakes||[])]}};
     }
    }
   }
   this.derived=derived;this.world=world;this.scene=new T.Scene();this.scene.background=new T.Color(0xdce5d4);this.scene.add(new T.HemisphereLight(0xfff5e0,0x8ca178,1.1));const sun=new T.DirectionalLight(0xffefd2,1.0);sun.position.set(-80,130,60);this.scene.add(sun);
   const batches=new Map(),glbBatches=new Map(),add=(shape,color,x,y,z,sx,sy,sz,rotation=0)=>{const key=shape+':'+color;if(!batches.has(key))batches.set(key,{shape,color,rows:[]});batches.get(key).rows.push({x,y,z,sx,sy,sz,rotation});};
   const ground=(x,z)=>M.heightAt(world,x,z);if(world.terrain){this.terrain(world);this.buildBridgeStructures(world);}else{add('box',0xb8ca9e,0,-.2,0,84,.2,84);for(const line of world.roads){add('box',0xd9d2bd,line,-.08,0,6.4,.1,84);add('box',0xd9d2bd,0,-.08,line,84,.1,6.4);add('box',0x7d897e,line,0,0,4.6,.08,84);add('box',0x7d897e,0,0,line,84,.08,4.6);}}
   const foundation=(x,z,width,depth,base,rotation=0)=>{if(!world.terrain)return;const bottom=Math.min(...[-1,1].flatMap(dx=>[-1,1].map(dz=>ground(x+dx*width/2*Math.cos(rotation)+dz*depth/2*Math.sin(rotation),z-dx*width/2*Math.sin(rotation)+dz*depth/2*Math.cos(rotation)))));if(base-bottom>.03)add('box',0xb7af98,x,(base+bottom)/2,z,width,base-bottom+.08,depth,rotation);};
   // The town's buildings (map.js townLots): the library's model turned to its road, or a box of its size until the
   // model loads (its sign on the side to the road).
   for(const b of this.townShown(lesson,world)){const base=b.baseY||0,r=b.rotation||0,spec=b.model&&window.EduAssets?.get(b.model);
    if(spec?.glb){const model=this.models.get(spec.id);if(model){foundation(b.x,b.z,b.width,b.depth,base+.02);model.lastUsed=++this.modelUseClock;const sc=spec.glb.modelScale||spec.modelScale||1,placement=new T.Matrix4().compose(new T.Vector3(b.x,base+.02,b.z),new T.Quaternion().setFromEuler(new T.Euler(0,r,0)),new T.Vector3(sc,sc,sc));for(const mesh of model.meshes){if(!glbBatches.has(mesh))glbBatches.set(mesh,[]);glbBatches.get(mesh).push(placement.clone().multiply(mesh.matrixWorld));}continue;}this.requestModel(spec,true);}
    const front=Math.abs(Math.cos(r))*b.width+Math.abs(Math.sin(r))*b.depth;
    foundation(b.x,b.z,b.width,b.depth,base);add('box',b.color,b.x,base+b.height/2,b.z,b.width,b.height,b.depth);add('box',0xe4ddca,b.x,base+b.height+.1,b.z,b.width+.2,.2,b.depth+.2);add('box',0x7f9c94,b.x+Math.sin(r)*b.width/2,base+1.7,b.z+Math.cos(r)*b.depth/2,.6*front,.7,.1,r);}
   const cleared=new Set(lesson.clearedTrees||[]);const activeTrees=(world.trees||[]).filter(t=>!cleared.has(t.id));
    for(const item of [...activeTrees,...lesson.assets.filter(a=>a.type==='tree').map(a=>({...a,baseY:ground(a.x,a.z),scale:.8*(a.scale||1),color:0x799969}))]){const base=item.baseY||0;add('box',0x9e805c,item.x,base+.5,item.z,.25,1,.25);add('tree',item.color,item.x,base+1.8*item.scale,item.z,1.3*item.scale,1.6*item.scale,1.3*item.scale);}
   for(const asset of lesson.assets){
    const scale=asset.scale||1,rotation=(asset.rotation||0)*Math.PI/180,groundY=ground(asset.x,asset.z),spec=window.EduAssets?.get(asset.assetId||'builtin:'+asset.type);
    if(spec?.glb){
     const model=this.models.get(spec.id);
     if(!model){this.requestModel(spec);const ph=spec.collision||spec.dimensions;if(ph){const s=asset.scale||1;add('box',0xb9b2a3,asset.x,groundY+ph.height*s/2,asset.z,ph.width*s,ph.height*s,ph.depth*s,rotation);}continue;}
     const width=spec.collision.width*scale,depth=spec.collision.depth*scale,c=Math.cos(rotation),s=Math.sin(rotation);
     const base=Math.max(...[-1,1].flatMap(dx=>[-1,1].map(dz=>ground(asset.x+dx*width/2*c+dz*depth/2*s,asset.z-dx*width/2*s+dz*depth/2*c))))+.02;
     foundation(asset.x,asset.z,width,depth,base,rotation);
     model.lastUsed=++this.modelUseClock;const modelScale=scale*(spec.glb.modelScale||spec.modelScale||1),placement=new T.Matrix4().compose(new T.Vector3(asset.x,base,asset.z),new T.Quaternion().setFromEuler(new T.Euler(0,rotation,0)),new T.Vector3(modelScale,modelScale,modelScale));
     for(const mesh of model.meshes){if(!glbBatches.has(mesh))glbBatches.set(mesh,[]);const matrix=placement.clone().multiply(mesh.matrixWorld);if(spec.walkSurface?.roofNode===mesh.parent?.name)matrix.walkInstanceId=asset.id;glbBatches.get(mesh).push(matrix);}
     continue;
    }
    if(asset.assetId==='blockout:community_center'){
     const base=Math.max(...[-1,1].flatMap(dx=>[-1,1].map(dz=>ground(asset.x+3.0*scale*(dx*Math.cos(rotation)-dz*Math.sin(rotation)),asset.z+3.0*scale*(dx*Math.sin(rotation)+dz*Math.cos(rotation))))))+.02;foundation(asset.x,asset.z,6.0*scale,6.0*scale,base,rotation);add('box',0x8d9e96,asset.x,base+1.8*scale,asset.z,5.8*scale,3.6*scale,5.8*scale,rotation);add('pyr',0xb86b53,asset.x,base+4.3*scale,asset.z,5.0*scale,1.8*scale,5.0*scale,rotation);const c=Math.cos(rotation),s=Math.sin(rotation),px=asset.x-s*2.8*scale,pz=asset.z+c*2.8*scale;add('box',0xe4decb,px,base+1.6*scale,pz,2.6*scale,0.25*scale,1.2*scale,rotation);add('box',0x5a6760,px-c*1.0*scale,base+0.8*scale,pz-s*1.0*scale,0.3*scale,1.6*scale,0.3*scale,rotation);add('box',0x5a6760,px+c*1.0*scale,base+0.8*scale,pz+s*1.0*scale,0.3*scale,1.6*scale,0.3*scale,rotation);add('box',0x4a3b32,asset.x-s*2.75*scale,base+0.9*scale,asset.z+c*2.75*scale,1.6*scale,1.8*scale,0.15*scale,rotation);
    }else if(asset.assetId==='blockout:clock_tower'){
     const base=ground(asset.x,asset.z);foundation(asset.x,asset.z,2.4*scale,2.4*scale,base,rotation);add('box',0x7a6d5d,asset.x,base+0.6*scale,asset.z,2.4*scale,1.2*scale,2.4*scale,rotation);add('box',0xa08e7a,asset.x,base+3.2*scale,asset.z,1.8*scale,4.0*scale,1.8*scale,rotation);add('box',0xd9ceb8,asset.x,base+5.6*scale,asset.z,2.1*scale,1.2*scale,2.1*scale,rotation);add('box',0x2b3842,asset.x,base+5.6*scale,asset.z,0.9*scale,0.9*scale,2.18*scale,rotation);add('box',0x2b3842,asset.x,base+5.6*scale,asset.z,2.18*scale,0.9*scale,0.9*scale,rotation);add('pyr',0x537482,asset.x,base+6.7*scale,asset.z,1.8*scale,1.5*scale,1.8*scale,rotation);
    }else if(asset.type==='building'){
     const width=spec?.collision?.width||4.5,depth=spec?.collision?.depth||4.5,c=Math.cos(rotation),s=Math.sin(rotation),w=width*scale,d=depth*scale,base=Math.max(...[-1,1].flatMap(dx=>[-1,1].map(dz=>ground(asset.x+dx*w/2*c-dz*d/2*s,asset.z+dx*w/2*s+dz*d/2*c))))+.02;foundation(asset.x,asset.z,w,d,base,rotation);add('box',0x93a7a2,asset.x,base+2*scale,asset.z,w,4*scale,d,rotation);
    }else if(asset.type==='sign'){
     add('box',0xa48e67,asset.x,groundY+1.2*scale,asset.z,.18*scale,2.4*scale,.18*scale,rotation);add('box',0xe3d6b1,asset.x,groundY+2.2*scale,asset.z,1.6*scale,.7*scale,.12*scale,rotation);
    }
   }
   for(const edge of lesson.closures){const x=(edge.a.x+edge.b.x)/2,z=(edge.a.z+edge.b.z)/2,rotation=Math.atan2(edge.b.x-edge.a.x,edge.b.z-edge.a.z);add('box',0xb17b5d,x,ground(x,z)+.7,z,6.3,1.4,.5,rotation);}
   // Terrain features: all rivers and lakes merge into two shared water meshes; dunes and
   // waterfalls reuse the instanced batches so feature counts stay bounded on 30-student maps.
   const waters=world.water||{rivers:[],lakes:[]};
   if(waters.rivers.length){const surface=[],stripe=[];
    for(const river of waters.rivers)for(let s=0;s+1<river.points.length;s++){
     const a=river.points[s],b=river.points[s+1],length=Math.hypot(b.x-a.x,b.z-a.z);if(length<1e-6)continue;
     const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,steps=Math.ceil(length/1.5),corner=(t,across)=>{const x=a.x+dx*length*t-dz*across,z=a.z+dz*length*t+dx*across;return [x,M.heightAt(world,x,z)+.13,z];};
     for(let n=0;n<steps;n++)for(const [left,right] of [[-river.width/2,0],[0,river.width/2]]){
      const p=corner(n/steps,left),q=corner((n+1)/steps,left),r=corner(n/steps,right),u=corner((n+1)/steps,right);
      surface.push(...p,...r,...q,...q,...r,...u);
      const sp=corner(n/steps,left*.4),sq=corner((n+1)/steps,left*.4),sr=corner(n/steps,right*.4),su=corner((n+1)/steps,right*.4);
      stripe.push(...sp,...sr,...sq,...sq,...sr,...su);}}
    this.mesh(surface,null,this.mat(0x5d9dc4));this.mesh(stripe,null,this.mat(0x9ed2e4));}
   if(world.wadis?.length){const dry=[];
    for(const wadi of world.wadis)for(let s=0;s+1<wadi.points.length;s++){
     const a=wadi.points[s],b=wadi.points[s+1],length=Math.hypot(b.x-a.x,b.z-a.z);if(length<1e-6)continue;
     const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,steps=Math.ceil(length/1.5),corner=(t,across)=>{const x=a.x+dx*length*t-dz*across,z=a.z+dz*length*t+dx*across;return [x,M.heightAt(world,x,z)+.1,z];};
     for(let n=0;n<steps;n++){const p=corner(n/steps,-wadi.width/2),q=corner((n+1)/steps,-wadi.width/2),r=corner(n/steps,wadi.width/2),u=corner((n+1)/steps,wadi.width/2);dry.push(...p,...r,...q,...q,...r,...u);}}
    this.mesh(dry,null,this.mat(0xd9bb8d));}
   if(waters.lakes.length){const lake=[];
    for(const item of waters.lakes){
     let level=Infinity;for(let n=0;n<12;n++){const a=n/12*Math.PI*2;level=Math.min(level,M.heightAt(world,item.x+Math.cos(a)*item.radius,item.z+Math.sin(a)*item.radius));}
     level+=.14;const center=[item.x,level,item.z];
     if(item.shape==='oxbow'){const turn=(item.rotation||0)*Math.PI/180,span=Math.PI*10/9,rIn=item.radius*.52,at=(angle,r)=>[item.x+Math.cos(angle)*r,level,item.z+Math.sin(angle)*r];
      for(let n=0;n<18;n++){const a0=turn-span/2+span*n/18,a1=turn-span/2+span*(n+1)/18,p=at(a0,rIn),q=at(a1,rIn),r=at(a0,item.radius),u=at(a1,item.radius);lake.push(...p,...r,...q,...q,...r,...u);}}
     else for(let n=0;n<16;n++){const a0=n/16*Math.PI*2,a1=(n+1)/16*Math.PI*2,p=[item.x+Math.cos(a0)*item.radius,level,item.z+Math.sin(a0)*item.radius],q=[item.x+Math.cos(a1)*item.radius,level,item.z+Math.sin(a1)*item.radius];lake.push(...center,...q,...p);}
    }
    this.mesh(lake,null,this.mat(0x6fa7bf));}
   // Generic terrain features: non-water lines and surfaces merge into shared meshes per
   // surface color; point kinds reuse the instanced batches. Classroom runs show both
   // shared layers by default; the editor passes explicit checkbox values to preview them.
   const layers={sea:this.state?.run?.layers?.sea??true,cave:this.state?.run?.layers?.cave??true};
   const colorOf=hex=>parseInt((hex||'#8a8a7a').slice(1),16);
   const lineStrips=new Map(),discs=new Map();
   const ribbonInto=(map,points,width,offset,color)=>{if(points.length<2)return;if(!map.has(color))map.set(color,[]);const target=map.get(color);
    for(let s=0;s+1<points.length;s++){const a=points[s],b=points[s+1],length=Math.hypot(b.x-a.x,b.z-a.z);if(length<1e-6)continue;
     const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,steps=Math.ceil(length/1.5),corner=(t,across)=>{const x=a.x+dx*length*t-dz*across,z=a.z+dz*length*t+dx*across;return [x,M.heightAt(world,x,z)+offset,z];};
     for(let n=0;n<steps;n++){const p=corner(n/steps,-width/2),q=corner((n+1)/steps,-width/2),r=corner(n/steps,width/2),u=corner((n+1)/steps,width/2);target.push(...p,...r,...q,...q,...r,...u);}}};
   const discInto=(map,x,z,radius,offset,color)=>{if(!map.has(color))map.set(color,[]);const target=map.get(color),center=[x,M.heightAt(world,x,z)+offset,z];
    for(let n=0;n<16;n++){const a0=n/16*Math.PI*2,a1=(n+1)/16*Math.PI*2,x0=x+Math.cos(a0)*radius,z0=z+Math.sin(a0)*radius,x1=x+Math.cos(a1)*radius,z1=z+Math.sin(a1)*radius;
     target.push(...center,x1,M.heightAt(world,x1,z1)+offset,z1,x0,M.heightAt(world,x0,z0)+offset,z0);}};
   for(const f of (this.derived?.features?[...this.derived.features,...(lesson.features||[])]:(lesson.features||[]))){
    const kind=f.type==='river'?'river':f.type==='lake'?(f.shape==='oxbow'?'oxbow':'lake'):f.type==='waterfall'?'waterfall':f.type==='dune'?'dune':f.type==='tidalflat'?'tidalflat':f.type==='braided'?'braided':f.kind;
    const spec=f.type==='line'?X.LINES[kind]:f.type==='braided'?X.BRAIDED[kind]:['area','lake','dune','tidalflat'].includes(f.type)?X.AREAS[kind]:X.POINTS[kind];
    if(!spec)continue;
    if(f.layer==='sea'&&!layers.sea)continue;if(f.layer==='cave'&&!layers.cave)continue;
     if(spec.assetId){
      const modelSpec=window.EduAssets?.get(spec.assetId);
      if(modelSpec?.glb){
       const model=this.models.get(modelSpec.id);
       if(!model){this.requestModel(modelSpec);continue;}
       const modelScale=spec.modelScale||6.5,scale=(f.size||modelScale)/modelScale,rotation=(f.rotation||0)*Math.PI/180;
       const placement=new T.Matrix4().compose(new T.Vector3(f.x,ground(f.x,f.z),f.z),new T.Quaternion().setFromEuler(new T.Euler(0,rotation,0)),new T.Vector3(scale,scale,scale));
       for(const mesh of model.meshes){if(!glbBatches.has(mesh))glbBatches.set(mesh,[]);glbBatches.get(mesh).push(placement.clone().multiply(mesh.matrixWorld));}
       continue;
      }
     }
    if(f.type==='braided'){for(const branch of M.braidedRivers(f,lesson.seed))ribbonInto(lineStrips,branch.points,branch.width,.13,X.SURFACE_2D.water);continue;}
    if(f.points){if(f.type==='river'||spec.surface==='water')continue;ribbonInto(lineStrips,f.points,f.width,spec.layer==='cave'?.3:.12,X.SURFACE_2D[spec.surface]);}
    else if(['area','lake','dune','tidalflat'].includes(f.type)){
     if(f.type==='lake'||spec.blocks)continue;
     discInto(discs,f.x,f.z,f.radius,.09,X.SURFACE_2D[spec.surface]);
     if(spec.relief){const height=Math.min(3,Math.max(1.2,f.radius*.5));add('sphere',colorOf(X.SURFACE_2D[spec.surface]),f.x,ground(f.x,f.z)+height*.2,f.z,f.radius,height,f.radius);}
    }else{
     const s=f.size||3,color=colorOf(X.POINT_2D[kind]),y0=ground(f.x,f.z),rot=(f.rotation||0)*Math.PI/180;
     if(kind==='waterfall'){
      let best=null;for(const river of waters.rivers)for(let s=0;s+1<river.points.length;s++){const a=river.points[s],b=river.points[s+1],length=Math.hypot(b.x-a.x,b.z-a.z);if(length<1e-6)continue;
       for(let t=0;t<=8;t++){const x=a.x+(b.x-a.x)*t/8,z=a.z+(b.z-a.z)*t/8,d=Math.hypot(x-f.x,z-f.z);if(!best||d<best.d)best={d,ox:(b.x-a.x)/length,oz:(b.z-a.z)/length};}}
      if(best){const angle=Math.atan2(best.ox,best.oz);
       for(let step=0;step<3;step++){const x=f.x+best.ox*1.15*(step+1),z=f.z+best.oz*1.15*(step+1);add('box',0x9ed2e4,x,ground(x,z)+.5-.15*step,z,1.5,.85-.15*step,1.35,angle);}
       const bx=f.x+best.ox*4.2,bz=f.z+best.oz*4.2;add('box',0xf2f7f4,bx,ground(bx,bz)+.09,bz,2,.16,1.5,angle);}}
     else if(kind==='pothole'){add('box',0x2e4a5f,f.x,y0+.07,f.z,s*1.2,.12,s*1.2);add('box',color,f.x,y0+.12,f.z,s*.7,.1,s*.7);}
     else if(spec.form==='pool')add('box',color,f.x,y0+.08,f.z,s*2,.14,s*2,rot);
     else if(spec.form==='cone')add('cone',color,f.x,y0+s*.5,f.z,s*.8,s,s*.8);
     else if(spec.form==='pyramid')add('pyr',color,f.x,y0+s*.5,f.z,s*.7,s,s*.7,rot);
     else if(spec.form==='pillar')add('box',color,f.x,y0+s*.8,f.z,s*.35,s*1.6,s*.35);
     else if(spec.form==='ice')add('sphere',color,f.x,y0+s*.3,f.z,s*.8,s*.6,s*.8);
     else if(spec.form==='mushroom'){add('box',color,f.x,y0+s*.5,f.z,s*.22,s,s*.22);add('box',color,f.x,y0+s*1.02,f.z,s,s*.3,s);}
     else if(spec.form==='holes'){for(const [dx,dz] of [[-.8,.5],[.9,.2],[.1,-.9]])add('box',0x6b5b4a,f.x+dx,y0+.06,f.z+dz,1.1,.1,1.1);}
     else if(spec.form==='cluster'){for(const [dx,dz,sc] of [[-.8,.3,.7],[.7,.5,.8],[.1,-.7,.6]])add('sphere',color,f.x+dx*s*.4,y0+sc*s*.45,f.z+dz*s*.4,sc*s*.5,sc*s*.45,sc*s*.5);}
     else if(spec.form==='columns'){for(let n=0;n<5;n++){const a=n/5*Math.PI*2;add('box',color,f.x+Math.cos(a)*s*.5,y0+s*.7,f.z+Math.sin(a)*s*.5,s*.16,s*1.4,s*.16);}}
     else if(spec.form==='arch'){add('box',color,f.x-s*.4,y0+s*.7,f.z,s*.25,s*1.4,s*.25,rot);add('box',color,f.x+s*.4,y0+s*.7,f.z,s*.25,s*1.4,s*.25,rot);add('box',color,f.x,y0+s*1.45,f.z,s*1.15,s*.25,s*.3,rot);}
     else if(spec.form==='seamount')add('cone',color,f.x,-1.4+s*.55,f.z,s*.9,s*1.1,s*.9);
     else if(kind==='bluehole')add('box',0x1d3d52,f.x,-.55,f.z,s*1.6,.1,s*1.6);
     else if(spec.form==='icepeak')add('pyr',color,f.x,y0+s*.7,f.z,s*.5,s*1.4,s*.5,rot);
     else if(spec.form==='boulders'){for(const [dx,dz,sc] of [[-.7,.4,.8],[.8,.1,.6],[.1,-.8,.7],[.5,.7,.5]])add('sphere',color,f.x+dx*s*.4,y0+sc*s*.3,f.z+dz*s*.4,sc*s*.5,sc*s*.35,sc*s*.5);}
     else if(spec.form==='weathered'){for(const [dx,dz,sc] of [[-.6,.2,.9],[.7,-.3,.7]])add('sphere',color,f.x+dx*s*.4,y0+sc*s*.35,f.z+dz*s*.4,sc*s*.55,sc*s*.4,sc*s*.55);}
     else if(spec.form==='cape')add('cone',color,f.x,y0+s*.16,f.z,s*1.2,s*.32,s*1.2,rot);
     else if(spec.form==='stalagmite')add('cone',color,f.x,y0+s*.4,f.z,s*.4,s*.8,s*.4);
     else if(spec.form==='stalactite')add('cone',color,f.x,y0+s*1.4,f.z,s*.4,s*.8,s*.4);
     else if(spec.form==='columnpillar')add('cone',color,f.x,y0+s*.5,f.z,s*.45,s,s*.45);
     else add('sphere',color,f.x,y0+s*.3,f.z,s*.5,s*.4,s*.5);
    }}
   for(const [color,positions] of lineStrips)this.mesh(positions,null,this.mat(color));
   for(const [color,positions] of discs)this.mesh(positions,null,this.mat(color));
   for(const binding of window.EduSpaces?.bindingList(lesson)||[]){for(let i=1;i<binding.approach.length;i++){const a=binding.approach[i-1],b=binding.approach[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);add('box',0xd4c5a6,(a.x+b.x)/2,ground((a.x+b.x)/2,(a.z+b.z)/2)+.055,(a.z+b.z)/2,1.8,.06,length,Math.atan2(dx,dz));}}
   for(const b of window.EduSpaces?.bindingList(lesson)||[]){const r=window.EduSpaces.resolve(lesson,b.instanceId);if(r)add('box',0xc9ad69,r.outside.x,ground(r.outside.x,r.outside.z)+.09,r.outside.z,.7,.09,.7);}
   for(const batch of batches.values()){const item=new T.InstancedMesh(this[batch.shape],this.mat(batch.color),batch.rows.length);item.frustumCulled=false;batch.rows.forEach((row,index)=>{this.dummy.position.set(row.x,row.y,row.z);this.dummy.rotation.set(0,row.rotation,0);this.dummy.scale.set(row.sx,row.sy,row.sz);this.dummy.updateMatrix();item.setMatrixAt(index,this.dummy.matrix);});this.scene.add(item);}
    for(const [mesh,matrices] of glbBatches){const item=new T.InstancedMesh(mesh.geometry,mesh.material,matrices.length);item.frustumCulled=false;matrices.forEach((matrix,index)=>item.setMatrixAt(index,matrix));item.instanceMatrix.needsUpdate=true;this.scene.add(item);if(matrices.some(m=>m.walkInstanceId))this.walkRoofBatches.push({item,matrices});}
   this.trimModels(lesson);
   for(const b of window.EduSpaces?.bindingList(lesson)||[]){const r=window.EduSpaces.resolve(lesson,b.instanceId);if(r)this.label('출입 · '+r.spec.name,r.outside.x,ground(r.outside.x,r.outside.z)+3.1,r.outside.z);}
   for(const point of lesson.landmarks){if(point.space)continue;this.label(point.name,point.x,ground(point.x,point.z)+3.5,point.z);} // (a place inside a building shows in its room)
   this.bodies=new T.InstancedMesh(this.sphere,this.mat(0x4c805f),30);this.heads=new T.InstancedMesh(this.sphere,this.mat(0xd4ab7d),30);this.bodies.frustumCulled=this.heads.frustumCulled=false;this.scene.add(this.bodies,this.heads);this.avatars=new Map();this.loadAvatars();
    this.teacherGroup=new T.Group();
    const tBody=new T.Mesh(this.sphere,this.mat(0x845ec2));tBody.position.set(0,1.2,0);tBody.scale.set(.48,.7,.38);
    const tHead=new T.Mesh(this.sphere,this.mat(0xd4ab7d));tHead.position.set(0,2.1,0);tHead.scale.set(.35,.35,.35);
    this.teacherGroup.add(tBody,tHead);
    this.teacherGroup.visible=false;this.scene.add(this.teacherGroup);
    this.teacherLabelSprite=this.createTeacherSprite();
    this.teacherGroup.add(this.teacherLabelSprite);
   this.voxels=new T.InstancedMesh(this.box,this.mat(0xc8a16a),27);this.voxels.frustumCulled=false;this.scene.add(this.voxels);this.workBase=Math.max(...[-2,2].flatMap(x=>[4,8].map(z=>ground(x,z))))+.15;
   this.marker=new T.Mesh(new T.TorusGeometry(.8,.06,6,30),new T.MeshBasicMaterial({color:0xb28a31}));this.marker.rotation.x=Math.PI/2;this.scene.add(this.marker);this.me=new T.Mesh(new T.TorusGeometry(.6,.055,6,24),new T.MeshBasicMaterial({color:0x447f79}));this.me.rotation.x=Math.PI/2;this.scene.add(this.me);
  }
  createTeacherSprite(){
   const canvas=document.createElement('canvas');canvas.width=256;canvas.height=64;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fffdf0';ctx.fillRect(0,0,256,64);ctx.fillStyle='#65459a';ctx.font='700 28px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(this.editor?'걸어보기':'선생님',128,32);
   const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;
   const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));sprite.position.set(0,3,0);sprite.scale.set(3.2,.8,1);return sprite;
  }
  trimModels(lesson){
   const active=new Set((lesson.assets||[]).map(a=>window.EduAssets?.get(a.assetId)?.id).filter(Boolean));
   for(const [kind,spec] of Object.entries(X.POINTS))if(spec.assetId&&lesson.features?.some(feature=>feature.kind===kind)){const model=window.EduAssets?.get(spec.assetId);if(model)active.add(model.id);}
   // (and the town's own buildings: every outdoor build draws them)
   for(const id of new Set((this.world?.buildings||[]).map(b=>b.model).filter(Boolean))){const spec=window.EduAssets?.get(id);if(spec)active.add(spec.id);}
   const ceiling=Math.max(80,active.size);
   while(this.models.size>ceiling){const entry=[...this.models.entries()].filter(([id])=>!active.has(id)).sort((a,b)=>(a[1].lastUsed||0)-(b[1].lastUsed||0))[0];if(!entry)break;this.models.delete(entry[0]);for(const mesh of entry[1].meshes){this.geo.delete(mesh.geometry);this.sharedMaterials.delete(mesh.material);mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();}}
  }
  label(text,x,y,z){
   // The label is as wide as its text (up to 3x the base 256px); a longer name ends with '…' instead of being cut at both ends.
   const font='700 26px sans-serif',measure=document.createElement('canvas').getContext('2d');measure.font=font;let shown=String(text);
   while(measure.measureText(shown).width>736&&shown.length>2)shown=shown.slice(0,-2)+'…';
   const width=Math.max(256,Math.min(768,Math.ceil(measure.measureText(shown).width)+32)),canvas=document.createElement('canvas');canvas.width=width;canvas.height=64;
   const ctx=canvas.getContext('2d');ctx.fillStyle='#fffdf0';ctx.fillRect(0,0,width,64);ctx.fillStyle='#6d805d';ctx.font=font;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(shown,width/2,32);
   const map=new T.CanvasTexture(canvas);map.encoding=T.sRGBEncoding;const sprite=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}));sprite.userData.aspect=width/256;sprite.position.set(x,y,z);sprite.scale.set(5.8*sprite.userData.aspect,1.45,1);this.labels.push(sprite);this.scene.add(sprite);}
  // "안에 2명" over the door of a building students are in (explore runs; outdoors only)
  updateOccupancy(state){
   if(this.occupancyScene!==this.scene){this.occupancy=new Map();this.occupancyScene=this.scene;}
   const counts=new Map(),S=window.EduSpaces;
   if(state.run.mode==='explore'&&S)for(const p of state.run.players||[])if(p.spaceId&&p.spaceId!=='outdoor'){const id=p.spaceId.slice(9);counts.set(id,(counts.get(id)||0)+1);}
   for(const [id,badge]of this.occupancy)if(counts.get(id)!==badge.count){this.scene.remove(badge.sprite);badge.sprite.material.map.dispose();badge.sprite.material.dispose();this.occupancy.delete(id);}
   for(const [id,count]of counts){if(this.occupancy.has(id))continue;const r=S.resolve(state.run.lesson,id);if(!r)continue;
    const before=this.labels.length,y=M.heightAt(this.world,r.outside.x,r.outside.z)+4.6;this.label('안에 '+count+'명',r.outside.x,y,r.outside.z);const sprite=this.labels.splice(before,1)[0];
    sprite.visible=this.displaySpace==='outdoor';this.occupancy.set(id,{count,sprite});}
   for(const badge of this.occupancy.values())badge.sprite.visible=this.displaySpace==='outdoor';
  }
  update(state){this.state=state;if(!state.run)return;const layerKey=(state.run.layers?.sea?'S':'')+(state.run.layers?.cave?'C':'')+'V'+(state.run.viewMode||'surface')+'K'+(state.run.caveStation??'');const processKey=state.run.process?(state.run.process.processId+':'+state.run.process.stepIndex):'none';if(this.hash!==state.run.hash||this.layerKey!==layerKey||this.processKey!==processKey){this.layerKey=layerKey;this.processKey=processKey;this.build(state.run.lesson,state.run.hash);}this.displaySpace=state.actor.role==='teacher'?(this.observedSpace||'outdoor'):(state.run.players.find(p=>p.id===state.actor.id)?.spaceId||'outdoor');this.displayFloor=state.actor.role==='teacher'?(this.observedFloor||'floor-01'):(state.run.players.find(p=>p.id===state.actor.id)?.floorId||'floor-01');if(this.lastDisplaySpace!==this.displaySpace+'|'+this.displayFloor){this.positions.clear();this.lastDisplaySpace=this.displaySpace+'|'+this.displayFloor;}this.targets=state.run.players.filter(p=>(p.spaceId||'outdoor')===this.displaySpace);this.selfId=state.actor.id;const pair=state.run.pair;this.goal=pair?.role==='navigator'?(pair.task?.target||null):(pair?.phase==='checkpoint'?pair.checkpoint:null);this.work=pair?.kind==='voxels'?pair.work:[];this.overview=state.actor.role==='teacher'||state.run.mode!=='explore'&&pair?.role==='navigator';if(state.run.mode==='explore')this.goal=null;
   // a process step done in front of an object: the student's goal is the object (its door from outside)
   const at=state.actor.role==='student'&&state.run.process?.step?.at,object=at&&window.EduSpaces?.objectIn(state.run.lesson,at.space,at.objectId);if(object)this.goal={space:at.space,x:object.x,z:object.z+object.depth/2+.6};
   // a goal inside a building: its door from outside, the place itself in its room
   this.interiorGoal=null;if(this.goal?.space){if(this.displaySpace===this.goal.space){this.interiorGoal=this.goal;this.goal=null;}else this.goal=window.EduSpaces?.placePoint(state.run.lesson,this.goal)||null;}this.caveViewMode=state.run.viewMode==='cave'&&state.run.layers?.cave!==false;if(this.caveInterior)this.caveInterior.visible=this.caveViewMode;this.updateOccupancy(state);}
  prepareInterior(profileId){if(!this.interiorView)this.interiorView=this.newInteriorView();return this.interiorView.prepare(profileId);}
  // (a failed interior is told at once, so the way out can be offered before anything else changes in the class)
  newInteriorView(){const view=new window.EduInteriorView();view.onError=(profileId,message)=>this.onInteriorError(profileId,message);return view;}
  faceInterior(id,point){return this.interiorView?.face(id,point)||false;}
  interiorError(profileId){return this.interiorView?.errors.get(profileId)||null;}
  // The camera's way of seeing (person-camera.js): 'top' (the view from above, the teacher's), 'shoulder' or 'first'
  setViewMode(mode){if(!this.look||!window.EduPersonCamera.MODES.includes(mode))return;if(this.look.mode!==mode)this.look.ready=false;this.look.mode=mode;}
  viewMode(){return this.look?.mode||'top';}
  // whose character the camera is with: the student's own (a guide in a pair run: the walker's); the teacher's walking
  // demo, or the student the teacher chose (followId); none: the view from above
  personSubject(){const st=this.state,look=this.look;if(!look||look.mode==='top'||this.editor||!st?.run)return null;
   if(st.actor.role==='teacher'){const d=st.run.teacherDemo;if(d?.active&&this.displaySpace==='outdoor')return {id:'teacher_demo',heading:d.heading};const t=this.followId&&this.targets.find(p=>p.id===this.followId);return t?{id:t.id,heading:t.heading}:null;}
   const pair=st.run.pair,id=st.run.mode!=='explore'&&pair?.role==='navigator'&&pair.partner?pair.partner:this.selfId,t=this.targets.find(p=>p.id===id);return t?{id,heading:t.heading}:null;}
  // a key's direction as sent to the server: the way the camera looks, when it is with the student's own character
  moveVector(ix,iz){return this.personActive&&(this.personSubjectId===this.selfId||this.personSubjectId==='teacher_demo')?window.EduPersonCamera.vector(this.look,ix,iz):[ix,iz];}
  // The town's buildings that are drawn: not where the lesson stands a model of its own (one that blocks the way, or a
  // building), nor on the way into a building one can enter.
  townShown(lesson,world){if(!world?.buildings?.length)return [];if(this.townWorld===world&&this.townAssets===lesson?.assets&&this.townInteriors===lesson?.interiors)return this.townList;
   const ways=(window.EduSpaces?.bindingList?.(lesson||{})||[]).map(b=>b.approach).filter(a=>a?.length>1);
   const list=world.buildings.filter(b=>!(lesson?.assets||[]).some(a=>{const spec=window.EduAssets?.get(a.assetId||'builtin:'+a.type),c=spec?.collision;if(a.type!=='building'&&(!c||c.blocking===false))return false;const r=Math.max(c?.width||4.5,c?.depth||4.5)*(a.scale||1);return Math.abs(a.x-b.x)<(r+b.width)/2&&Math.abs(a.z-b.z)<(r+b.depth)/2;})&&!ways.some(way=>M.polylineDistance(b.x,b.z,way)<Math.max(b.width,b.depth)/2+.8));
   // (kept while the lesson's models' rows are all known: one still unknown is looked at again on the next build)
   if((lesson?.assets||[]).every(a=>window.EduAssets?.get(a.assetId||'builtin:'+a.type))){this.townWorld=world;this.townAssets=lesson?.assets;this.townInteriors=lesson?.interiors;this.townList=list;}return list;}
  // what the shoulder camera comes in front of outdoors: the town's buildings and the lesson's models (their collision boxes)
  outdoorBlock(){const lesson=this.state?.run?.lesson;const town=this.townShown(lesson,this.world);if(this.blockWorld===this.world&&this.blockAssets===lesson?.assets&&this.blockTown===town)return this.blockFn;const boxes=[];
   for(const b of town){const base=Number.isFinite(b.baseY)?b.baseY:M.heightAt(this.world,b.x,b.z);boxes.push({x:b.x,z:b.z,w:b.width,d:b.depth,angle:0,bottom:base-1,top:base+(b.height||6)});}
   for(const item of lesson?.assets||[]){const spec=window.EduAssets?.get(item.assetId),c=spec?.collision;if(!c||c.blocking===false)continue;const sc=item.scale||1,base=M.heightAt(this.world,item.x,item.z);boxes.push({x:item.x,z:item.z,w:c.width*sc,d:c.depth*sc,angle:(item.rotation||0)*Math.PI/180,bottom:base-1,top:base+(c.height||spec.dimensions?.height||4)*sc});}
   this.blockWorld=this.world;this.blockAssets=lesson?.assets;this.blockTown=town;this.blockFn=window.EduPersonCamera.blocker(boxes);return this.blockFn;}
  setLow(value){this.low=value;this.resize();window.EduGLBLoader?.setTextureSize?.(value?256:512);}
  // Players' characters (avatars.js): loaded once the scene is built (in the light mode too: the slow classroom
  // computers it is for are where most students are; their textures are 256px there); until then, or without them in
  // the asset pack, the simple shapes are drawn. Each player's character, with a name over the others'.
  loadAvatars(){if(!window.EduAvatars)return;window.EduAvatars.load().then(n=>{if(n)this.avatarsOn=true;}).catch(()=>{});}
  dropAvatars(){for(const a of this.avatars?.values()||[]){a.avatar.dispose();if(a.tag){a.tag.material.map?.dispose();a.tag.material.dispose();}}this.avatars=new Map();this.avatarsOn=false;}
  avatarOf(target){let a=this.avatars.get(target.id);
   if(!a){const avatar=window.EduAvatars.create(target.id);if(!avatar)return null;a={avatar,turn:target.heading||0};this.scene.add(avatar.object);this.avatars.set(target.id,a);}
   // (a name that comes later is put up then)
   if(!a.tag&&target.id!==this.selfId&&target.name){a.tag=window.EduAvatars.nameTag(String(target.name));a.tag.position.y=2.8;a.avatar.object.add(a.tag);}
   return a;}
  // Frames are summed over about 5 s (a gap over 5 s, a hidden tab coming back, is left out): under 20 frames a second
  // on average is told once through onSlow, and the room turns the light mode on.
  watchSpeed(ms){if(this.low||this.slowTold||!(ms>0)||ms>5000)return;const w=this.speedWindow||(this.speedWindow={sum:0,n:0});w.sum+=ms;w.n++;if(w.sum<5000)return;const slow=w.sum/w.n>50;this.speedWindow=null;if(slow){this.slowTold=true;this.onSlow();}}
  resetCamera(){this.zoom=1;this.yaw=0;this.tilt=.72;this.panX=0;this.panZ=0;if(this.look){this.look.ready=false;this.look.dist=4.6;}}
  // ---- free camera (the full-screen map editor): a perspective camera looking at a point on the ground,
  // from `distance` away, turned by `yaw` and raised by `tilt`. The orthographic camera stays for every other use.
  setFreeCamera(on){
   if(on===Boolean(this.freeMode))return;
   if(this.caveLens){this.camera=this.caveLens.ortho;this.caveLens=null;this.leaveCaveLook();} // (the preview's cave lens first goes back to its own camera)
   if(on){
    if(!this.perspectiveCamera)this.perspectiveCamera=new T.PerspectiveCamera(45,this.width/this.height,.5,2000);
    this.orthoCamera=this.camera;this.camera=this.perspectiveCamera;this.freeMode=true;this.drag=null;
    if(!this.free)this.freeReset();
   }else{
    this.camera=this.orthoCamera||this.camera;this.freeMode=false;if(this.scene)this.scene.fog=null;
   }
  }
  freeExtent(){const b=this.world?.bounds;return b?{b,size:Math.max(b.maxX-b.minX,b.maxZ-b.minZ)}:{b:{minX:-42,maxX:42,minZ:-42,maxZ:42},size:84};}
  freeReset(){const {b,size}=this.freeExtent();this.free={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2,y:this.world?M.heightAt(this.world,0,0):0,distance:size*.62,yaw:Math.PI/4,tilt:.88};this.freeClamp();}
  freeClamp(){
   const f=this.free,{b,size}=this.freeExtent();if(!f)return;
   f.x=Math.max(b.minX,Math.min(b.maxX,f.x));f.z=Math.max(b.minZ,Math.min(b.maxZ,f.z));
   f.distance=Math.max(10,Math.min(size*1.5,f.distance));f.tilt=Math.max(25*Math.PI/180,Math.min(85*Math.PI/180,f.tilt));
   f.yaw=((f.yaw%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
  }
  // move by world units to the camera's right and forward (along the ground)
  freePan(right,forward){const f=this.free;if(!f)return;const c=Math.cos(f.yaw),s=Math.sin(f.yaw);f.x+=right*c-forward*s;f.z+=-right*s-forward*c;this.freeClamp();}
  freeRotate(dyaw,dtilt){const f=this.free;if(!f)return;f.yaw+=dyaw;f.tilt+=dtilt;this.freeClamp();}
  freeLookAt(x,z){if(!this.free)return;this.free.x=x;this.free.z=z;this.freeClamp();}
  // zoom by `factor` (<1 closer) toward the ground point under (clientX, clientY), which stays under the pointer
  freeZoom(factor,clientX,clientY){
   const f=this.free;if(!f)return;const before=f.distance;f.distance*=factor;this.freeClamp();
   const p=clientX==null?null:this.groundAtScreen(clientX,clientY);
   if(p){const k=1-f.distance/before;f.x+=(p.x-f.x)*k;f.z+=(p.z-f.z)*k;this.freeClamp();}
  }
  // the ground under a screen point: the terrain if the ray meets it, else the level of the camera's focus;
  // a ray that never comes down (above the horizon) gives the point far ahead instead
  groundAtScreen(clientX,clientY,{far=true}={}){
   const hit=this.pickGround(clientX,clientY);if(hit)return hit;
   if(!this.camera)return null;
   const r=this.canvas.getBoundingClientRect(),ray=new T.Raycaster();this.camera.updateMatrixWorld(true);
   ray.setFromCamera(new T.Vector2((clientX-r.left)/r.width*2-1,-(clientY-r.top)/r.height*2+1),this.camera);
   const level=this.free?.y??0,dir=ray.ray.direction,origin=ray.ray.origin;
   if(dir.y<-1e-4){const t=(level-origin.y)/dir.y;return{x:origin.x+dir.x*t,y:level,z:origin.z+dir.z*t};}
   if(!far||!this.free)return null;
   const reach=this.free.distance*4,len=Math.hypot(dir.x,dir.z)||1;return{x:origin.x+dir.x/len*reach,y:level,z:origin.z+dir.z/len*reach};
  }
  // the four corners of the view on the ground (for the minimap)
  freeFootprint(){const r=this.canvas.getBoundingClientRect();return [[r.left,r.top],[r.right,r.top],[r.right,r.bottom],[r.left,r.bottom]].map(([x,y])=>this.groundAtScreen(x,y)).filter(Boolean);}
  placeFreeCamera(delta){
   const pulse=this.placePulse;if(pulse){const k=Math.min(1,(performance.now()-pulse.t0)/180),e=1-Math.pow(1-k,3),sc=.92+.08*e;if(pulse.group.parent){const a=pulse.group.userData.anchor||{x:0,y:0,z:0};pulse.group.scale.set(sc,sc,sc);pulse.group.position.set(a.x*(1-sc),a.y*(1-sc),a.z*(1-sc));}if(k>=1)this.placePulse=null;}
   const f=this.free,cam=this.camera;if(!f||!cam)return;
   const groundY=this.world?M.heightAt(this.world,f.x,f.z):0;f.y=Number.isFinite(f.y)?f.y+(groundY-f.y)*(1-Math.exp(-6*delta)):groundY; // follow hills softly
   const d=f.distance;cam.position.set(f.x+Math.sin(f.yaw)*Math.cos(f.tilt)*d,f.y+Math.sin(f.tilt)*d,f.z+Math.cos(f.yaw)*Math.cos(f.tilt)*d);cam.lookAt(f.x,f.y,f.z);
   cam.aspect=this.width/this.height;cam.near=Math.max(.3,d*.01);cam.far=d*6+300;cam.updateProjectionMatrix();
   this.leaveCaveLook();
   const background=this.scene.background||new T.Color(0xdce5d4);
   if(!this.scene.fog)this.scene.fog=new T.Fog(background.clone(),d*1.8,d*5);else{this.scene.fog.color.copy(background);this.scene.fog.near=d*1.8;this.scene.fog.far=d*5;}
   const labelScale=Math.max(1,Math.min(3,d/55));for(const label of this.labels)label.scale.set(5.8*(label.userData.aspect||1)*labelScale,1.45*labelScale,1);
  }
  pickGround(clientX,clientY){
   if(!this.groundMesh||!this.camera)return null;
   const r=this.canvas.getBoundingClientRect(),ray=new T.Raycaster();
   this.scene.updateMatrixWorld(true);this.camera.updateMatrixWorld(true);
   ray.setFromCamera(new T.Vector2((clientX-r.left)/r.width*2-1,-(clientY-r.top)/r.height*2+1),this.camera);
   const hit=ray.intersectObject(this.groundMesh,false)[0];return hit?{x:hit.point.x,y:hit.point.y,z:hit.point.z}:null;
  }
  showPlacement(point,{width=2,depth=2,rotation=0,points=[],spec=null,scale=1,blocked=false,height=0}={}){
   this.hidePlacement();if(!point||!this.scene)return;
   const tint=blocked?0xff6f5e:0x68e7d0,group=new T.Group(),material=new T.MeshBasicMaterial({color:tint,transparent:true,opacity:height?.4:.35,depthWrite:false,side:T.DoubleSide});
   const h=height||.25,box=new T.Mesh(new T.BoxGeometry(width,h,depth),material);box.position.set(point.x,point.y+h/2+.05,point.z);box.rotation.y=rotation;group.add(box);
   // (a solid ghost gets a bright outline drawn over everything, so it stays visible on a pale ground)
   if(height){const edges=new T.LineSegments(new T.EdgesGeometry(box.geometry),new T.LineBasicMaterial({color:blocked?0xff4a36:0x2fe3bd,transparent:true,opacity:.95,depthTest:false}));edges.position.copy(box.position);edges.rotation.copy(box.rotation);edges.renderOrder=3;group.add(edges);}
   if(points.length>1){const positions=points.map(p=>new T.Vector3(p.x,p.y??M.heightAt(this.world,p.x,p.z)+.35,p.z));group.add(new T.Line(new T.BufferGeometry().setFromPoints(positions),new T.LineBasicMaterial({color:blocked?0xff8a7a:0x68ffe0,depthTest:false})));const ribbon=[];for(let i=1;i<positions.length;i++){const a=positions[i-1],b=positions[i],length=Math.hypot(b.x-a.x,b.z-a.z);if(length<.01)continue;const dx=-(b.z-a.z)/length*width/2,dz=(b.x-a.x)/length*width/2;const p=[a.x-dx,a.y,a.z-dz],q=[a.x+dx,a.y,a.z+dz],r=[b.x-dx,b.y,b.z-dz],s=[b.x+dx,b.y,b.z+dz];ribbon.push(...p,...q,...r,...q,...s,...r);}const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(ribbon,3));group.add(new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x53d8b9,transparent:true,opacity:.5,side:T.DoubleSide,depthWrite:false})));}
   if(spec?.glb){this.requestModel(spec);const model=this.models.get(spec.id);if(model){const placement=new T.Matrix4().compose(new T.Vector3(point.x,point.y+.05,point.z),new T.Quaternion().setFromEuler(new T.Euler(0,rotation,0)),new T.Vector3(scale*(spec.glb.modelScale||spec.modelScale||1),scale*(spec.glb.modelScale||spec.modelScale||1),scale*(spec.glb.modelScale||spec.modelScale||1)));for(const source of model.meshes){const mesh=new T.Mesh(source.geometry,source.material.clone());mesh.material.transparent=true;mesh.material.opacity=.65;mesh.material.depthWrite=false;mesh.matrix.copy(placement).multiply(source.matrixWorld);mesh.matrixAutoUpdate=false;mesh.userData.sharedGeometry=true;group.add(mesh);}}}
   group.userData.anchor={x:point.x,y:point.y,z:point.z};this.placementPreview=group;this.scene.add(group);
  }
  // Road guide for the map editor's road tools: translucent ribbons along the guide lines (on the ground, or
  // raised by the road height), a ring where a click would snap to a road, and small rings where junctions
  // would be made. Shares the ghost's slot, so hidePlacement() removes it.
  showRoadGuide({lines=[],width=6.4,snap=null,cursor=null,crossings=[],elevation=0}={}){
   this.hidePlacement();if(!this.scene||!this.world)return;
   const group=new T.Group(),up=elevation+.3,yAt=(p)=>M.heightAt(this.world,p.x,p.z)+up;
   const ribbonMat=new T.MeshBasicMaterial({color:0x68e7d0,transparent:true,opacity:.42,depthWrite:false,side:T.DoubleSide});
   for(const line of lines){
    if(!line||line.length<2)continue;const pos=[];
    for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],len=Math.hypot(b.x-a.x,b.z-a.z);if(len<.01)continue;const dx=-(b.z-a.z)/len*width/2,dz=(b.x-a.x)/len*width/2,ya=yAt(a),yb=yAt(b);pos.push(a.x-dx,ya,a.z-dz,a.x+dx,ya,a.z+dz,b.x-dx,yb,b.z-dz,a.x+dx,ya,a.z+dz,b.x+dx,yb,b.z+dz,b.x-dx,yb,b.z-dz);}
    if(pos.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));group.add(new T.Mesh(g,ribbonMat));}
    const centre=new T.Line(new T.BufferGeometry().setFromPoints(line.map(p=>new T.Vector3(p.x,yAt(p)+.05,p.z))),new T.LineBasicMaterial({color:0x2fe3bd,depthTest:false}));centre.renderOrder=3;group.add(centre);
   }
   const ring=(p,r,color)=>{const m=new T.Mesh(new T.RingGeometry(r*.72,r,32),new T.MeshBasicMaterial({color,transparent:true,opacity:.95,depthTest:false,side:T.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p.x,yAt(p)+.08,p.z);m.renderOrder=4;group.add(m);};
   if(cursor&&!snap)ring(cursor,1.1,0xffffff);
   if(snap)ring(snap,2.2,0x2fe3bd);
   for(const c of crossings)ring(c,1.6,0xffb347);
   if(!group.children.length)return;
   group.userData.anchor={x:0,y:0,z:0};this.placementPreview=group;this.scene.add(group);
  }
  // Terrain brush reach: a ring laid on the ground (it follows the hills) and a dot at the brush's centre.
  showBrushRing({x,z,reach=6,tool='raise'}={}){
   this.hidePlacement();if(!this.scene||!this.world)return;
   const color={raise:0x2fe3bd,lower:0xffb347,smooth:0xffffff,land:0x8fd16a,water:0x6cb8ff}[tool]||0xffffff,group=new T.Group(),pts=[];
   for(let k=0;k<=64;k++){const a=k/64*Math.PI*2,px=x+Math.cos(a)*reach,pz=z+Math.sin(a)*reach;pts.push(new T.Vector3(px,M.heightAt(this.world,px,pz)+.35,pz));}
   const ring=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color,transparent:true,opacity:.95,depthTest:false}));ring.renderOrder=4;group.add(ring);
   const fill=new T.Mesh(new T.CircleGeometry(reach,48),new T.MeshBasicMaterial({color,transparent:true,opacity:.16,depthWrite:false,depthTest:false,side:T.DoubleSide}));fill.rotation.x=-Math.PI/2;fill.position.set(x,M.heightAt(this.world,x,z)+.3,z);fill.renderOrder=3;group.add(fill);
   // (a band along the edge: a one-pixel line alone was hard to see from far away)
   const band=new T.Mesh(new T.RingGeometry(reach*.93,reach,64),new T.MeshBasicMaterial({color,transparent:true,opacity:.6,depthWrite:false,depthTest:false,side:T.DoubleSide}));band.rotation.x=-Math.PI/2;band.position.copy(fill.position);band.renderOrder=4;group.add(band);
   const dot=new T.Mesh(new T.CircleGeometry(.9,20),new T.MeshBasicMaterial({color,depthTest:false,side:T.DoubleSide}));dot.rotation.x=-Math.PI/2;dot.position.set(x,M.heightAt(this.world,x,z)+.45,z);dot.renderOrder=5;group.add(dot);
   group.userData.anchor={x:0,y:0,z:0};this.placementPreview=group;this.scene.add(group);
  }
  // The chosen object (select & move): a white outline box with a soft glow, drawn over everything.
  showSelection(box){
   const key=box?[box.x,box.y,box.z,box.width,box.depth,box.height,box.rotation].map(v=>Math.round(v*100)).join(','):'';
   if(key===this.selectionKey&&this.selectionMark?.parent===this.scene)return;
   this.hideSelection();if(!box||!this.scene)return;this.selectionKey=key;
   const group=new T.Group(),geo=new T.BoxGeometry(box.width+.4,box.height+.2,box.depth+.4);
   const edges=new T.LineSegments(new T.EdgesGeometry(geo),new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthTest:false}));edges.renderOrder=6;group.add(edges);
   const glow=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.1,depthWrite:false,depthTest:false}));glow.renderOrder=5;group.add(glow);
   group.position.set(box.x,box.y+box.height/2,box.z);group.rotation.y=box.rotation||0;
   this.selectionMark=group;this.scene.add(group);
  }
  hideSelection(){const m=this.selectionMark;if(!m)return;m.traverse(item=>{item.geometry?.dispose();item.material?.dispose();});m.parent?.remove(m);this.selectionMark=null;this.selectionKey='';}
  // a short settle (0.92 -> 1) of the ghost where something was just placed
  pulsePlacement(){if(this.placementPreview)this.placePulse={group:this.placementPreview,t0:performance.now()};}
  hidePlacement(){if(!this.placementPreview)return;this.placementPreview.traverse(item=>{if(!item.userData.sharedGeometry)item.geometry?.dispose();item.material?.dispose();});this.placementPreview.parent?.remove(this.placementPreview);this.placementPreview=null;}
  frame(time){
   this.raf=requestAnimationFrame(this.frame);const rawDelta=this.previous===null?0:(time-this.previous)/1000,delta=Math.min(rawDelta,.1);this.previous=time;if(!this.scene||this.width<2||this.height<2)return;
   if(this.suspended)return;
   // (each frame starts as not seen from a character: the paths that are set it again; the others, such as the underground
   // view, find the characters shown and the drag turning the view from above)
   if(this.personActive){this.personActive=false;this.personSubjectId=null;for(const a of this.avatars?.values()||[]){a.avatar.object.visible=true;if(a.tag)window.EduAvatars.tagSize(a.tag,1);}}
   if(this.minimap&&time-(this.minimapAt||0)>100){this.minimapAt=time;try{this.minimap.draw(this);}catch(error){console.warn('EduWorld minimap:',error&&error.message);}}
   if(this.displaySpace&&this.displaySpace!=='outdoor'){if(!this.interiorView)this.interiorView=this.newInteriorView();if(this.interiorView.frame(this,this.displaySpace,delta))return;}
   const ground=(x,z)=>M.heightAt(this.world,x,z),avatars=this.avatarsOn&&this.avatars,seen=avatars?new Set():null;this.targets.slice(0,30).forEach((target,index)=>{const y=Number.isFinite(target.y)?target.y:ground(target.x,target.z);let current=this.positions.get(target.id);if(!current){current=new T.Vector3(target.x,y,target.z);this.positions.set(target.id,current);}const bx=current.x,bz=current.z;current.lerp(new T.Vector3(target.x,y,target.z),1-Math.exp(-18*delta));
    if(avatars){const a=this.avatarOf(target);if(a){seen.add(target.id);const speed=delta>0?Math.hypot(current.x-bx,current.z-bz)/delta:0;let d=(target.heading||0)-a.turn;d=Math.atan2(Math.sin(d),Math.cos(d));a.turn+=d*(1-Math.exp(-12*delta));a.avatar.object.position.copy(current);a.avatar.object.rotation.y=a.turn;a.avatar.update(delta,speed);}}
    this.dummy.rotation.set(0,target.heading||0,0);this.dummy.position.set(current.x,current.y+1.2,current.z);this.dummy.scale.set(.45,.65,.35);this.dummy.updateMatrix();this.bodies.setMatrixAt(index,this.dummy.matrix);this.dummy.position.y=current.y+2.05;this.dummy.scale.set(.33,.33,.33);this.dummy.updateMatrix();this.heads.setMatrixAt(index,this.dummy.matrix);});
   const focusId=this.state?.actor.role==='student'?window.EduSpaces?.walkFocus(this.lesson,this.world,this.targets.find(t=>t.id===this.selfId)):null;
   if(focusId!==this.walkRoofFocus){this.walkRoofFocus=focusId;for(const batch of this.walkRoofBatches||[]){const visible=batch.matrices.filter(m=>m.walkInstanceId!==focusId);batch.item.count=visible.length;visible.forEach((matrix,i)=>batch.item.setMatrixAt(i,matrix));batch.item.instanceMatrix.needsUpdate=true;}}
   this.bodies.count=this.heads.count=Math.min(this.targets.length,30);this.bodies.instanceMatrix.needsUpdate=this.heads.instanceMatrix.needsUpdate=true;
   // (with the characters drawn, the shapes are not; a player who left takes theirs away)
   if(avatars){this.bodies.count=this.heads.count=0;for(const [id,a] of avatars)if(!seen.has(id)){a.avatar.dispose();if(a.tag){a.tag.material.map?.dispose();a.tag.material.dispose();}avatars.delete(id);}}
    const teacherDemo=this.state?.run?.teacherDemo;
    if(this.teacherGroup){
      if(teacherDemo&&teacherDemo.active){
        this.teacherGroup.visible=true;
        const ty=Number.isFinite(teacherDemo.y)?teacherDemo.y:ground(teacherDemo.x,teacherDemo.z);
        let curT=this.positions.get('teacher_demo');
        if(!curT){curT=new T.Vector3(teacherDemo.x,ty,teacherDemo.z);this.positions.set('teacher_demo',curT);}
        curT.lerp(new T.Vector3(teacherDemo.x,ty,teacherDemo.z),1-Math.exp(-18*delta));
        this.teacherGroup.position.set(curT.x,curT.y,curT.z);
        this.teacherGroup.rotation.set(0,teacherDemo.heading||0,0);
      }else if(this.editorWalk&&this.editorWalkPos){
        this.teacherGroup.visible=true;
        this.teacherGroup.position.set(this.editorWalkPos.x,this.editorWalkPos.y,this.editorWalkPos.z);
        this.teacherGroup.rotation.set(0,this.editorWalkPos.heading||0,0);
      }else{
        this.teacherGroup.visible=false;
      }
    }
   const self=this.positions.get(this.selfId)||new T.Vector3(0,ground(0,0),0);this.me.visible=!this.editor;this.me.position.set(self.x,self.y+.2,self.z);this.marker.visible=Boolean(this.goal);if(this.goal)this.marker.position.set(this.goal.x,ground(this.goal.x,this.goal.z)+.22,this.goal.z);
   const cells=this.work||[];this.voxels.count=cells.length;cells.forEach((cell,index)=>{const [x,y,z]=cell.split(',').map(Number);this.dummy.position.set((x-1)*1.15,this.workBase+.6+y*1.15,6+(z-1)*1.15);this.dummy.rotation.set(0,0,0);this.dummy.scale.set(1,1,1);this.dummy.updateMatrix();this.voxels.setMatrixAt(index,this.dummy.matrix);});this.voxels.instanceMatrix.needsUpdate=true;
   if(this.editor&&!this.freeMode){
    const want=Boolean(this.caveViewMode&&this.caveStations?.length);
    if(want&&!this.caveLens){if(!this.perspectiveCamera)this.perspectiveCamera=new T.PerspectiveCamera(45,this.width/this.height,.05,90);this.caveLens={ortho:this.camera};this.camera=this.perspectiveCamera;}
    else if(!want&&this.caveLens){this.camera=this.caveLens.ortho;this.caveLens=null;this.leaveCaveLook();}
   }
   if(this.caveViewMode&&this.caveCamera()){for(const label of this.labels)label.scale.set(5.8*(label.userData.aspect||1),1.45,1);this.renderer.render(this.scene,this.camera);if(this.firstFrame===null){this.firstFrame=performance.now()-this.started;this.pageFirstFrame=performance.now();}if(rawDelta>0)this.frames.push(rawDelta*1000);if(this.frames.length>1800)this.frames.shift();this.watchSpeed(rawDelta*1000);return;}
   if(this.freeMode&&this.free){if(this.editorWalk&&this.editorWalkPos){this.free.x=this.editorWalkPos.x;this.free.z=this.editorWalkPos.z;}this.onFreeFrame?.(delta);this.placeFreeCamera(delta);this.renderer.render(this.scene,this.camera);if(this.firstFrame===null){this.firstFrame=performance.now()-this.started;this.pageFirstFrame=performance.now();}if(rawDelta>0)this.frames.push(rawDelta*1000);if(this.frames.length>1800)this.frames.shift();this.watchSpeed(rawDelta*1000);return;}
   const bounds=this.world.bounds,extent=bounds?Math.max(bounds.maxX-bounds.minX,bounds.maxZ-bounds.minZ):84;
   const procFocus=this.state?.run?.process?.focus;
   // over a character's shoulder or through its eyes (person-camera.js); the view from above otherwise (and for a
   // process step the teacher shows)
   const subject=procFocus?null:this.personSubject(),at=subject&&this.positions.get(subject.id);
   if(at){const P=window.EduPersonCamera,look=this.look;this.personActive=true;this.personSubjectId=subject.id;
    if(!look.ready||look.subject!==subject.id){look.yaw=Number.isFinite(subject.heading)?subject.heading:Math.PI;look.pitch=-.18;look.ready=true;look.subject=subject.id;}
    const pose=P.pose(look,at,this.outdoorBlock()),floor=ground(pose.position.x,pose.position.z)+.35;if(pose.position.y<floor)pose.position.y=floor;
    const cam=this.personCamera||(this.personCamera=new T.PerspectiveCamera(60,1,.08,330));cam.fov=pose.fov;cam.aspect=this.width/this.height;cam.near=.08;cam.far=330;cam.position.copy(pose.position);cam.lookAt(pose.target);cam.updateProjectionMatrix();
    // (through its eyes: not the character itself, nor the ring at its feet)
    const first=look.mode==='first';for(const [id,a] of this.avatars||[]){a.avatar.object.visible=!(first&&id===subject.id);if(a.tag)window.EduAvatars.tagSize(a.tag,.5);}if(first&&subject.id===this.selfId)this.me.visible=false;if(first&&subject.id==='teacher_demo'&&this.teacherGroup)this.teacherGroup.visible=false;
    const bg=this.scene.background||new T.Color(0xdce5d4);if(!this.scene.fog){this.scene.fog=new T.Fog(bg.clone(),70,240);this.personFog=true;}
    for(const label of this.labels)label.scale.set(5.8*(label.userData.aspect||1)*.8,1.45*.8,1);
    this.renderer.render(this.scene,cam);if(this.firstFrame===null){this.firstFrame=performance.now()-this.started;this.pageFirstFrame=performance.now();}if(rawDelta>0)this.frames.push(rawDelta*1000);if(this.frames.length>1800)this.frames.shift();this.watchSpeed(rawDelta*1000);return;}
   this.personActive=false;this.personSubjectId=null;if(this.personFog){this.scene.fog=null;this.personFog=false;}for(const a of this.avatars?.values()||[]){a.avatar.object.visible=true;if(a.tag)window.EduAvatars.tagSize(a.tag,1);}
   let focus;
   const isFollowing=Boolean((this.editorWalk&&this.editorWalkPos)||(this.followTeacher&&teacherDemo&&teacherDemo.active));
   if(this.editorWalk&&this.editorWalkPos){
     focus=new T.Vector3(this.editorWalkPos.x,this.editorWalkPos.y,this.editorWalkPos.z);
   }else if(this.followTeacher&&teacherDemo&&teacherDemo.active){
     const curT=this.positions.get('teacher_demo');
     const ty=Number.isFinite(teacherDemo.y)?teacherDemo.y:ground(teacherDemo.x,teacherDemo.z);
     focus=curT?new T.Vector3(curT.x,curT.y,curT.z):new T.Vector3(teacherDemo.x,ty,teacherDemo.z);
   }else if(procFocus){
     focus=new T.Vector3(procFocus.x,ground(procFocus.x,procFocus.z),procFocus.z);
   }else if(this.overview){
     focus=new T.Vector3(bounds?(bounds.minX+bounds.maxX)/2:0,ground(0,0),bounds?(bounds.minZ+bounds.maxZ)/2:0);
   }else{
     focus=new T.Vector3(self.x,self.y,self.z-2);
   }
   if(!isFollowing){focus.x+=this.panX||0;focus.z+=this.panZ||0;}
   const size=(procFocus?34:(this.overview&&!isFollowing?extent*.50:21))*this.zoom,aspect=this.width/this.height,distance=procFocus?68:(this.overview&&!isFollowing?extent*1.4:62);
   this.viewSize=size;
   if(this.camera.isPerspectiveCamera){
    // as far away as it takes to show the same height of map as the orthographic view would (`size` above and below the focus)
    const d=size/Math.tan(this.camera.fov*Math.PI/360);
    this.camera.position.set(focus.x+Math.sin(this.yaw)*Math.cos(this.tilt)*d,focus.y+Math.sin(this.tilt)*d,focus.z+Math.cos(this.yaw)*Math.cos(this.tilt)*d);this.camera.lookAt(focus);
    Object.assign(this.camera,{aspect,near:Math.max(.3,d*.01),far:d*6+300});this.camera.updateProjectionMatrix();
   }else{
    this.camera.position.set(focus.x+Math.sin(this.yaw)*Math.cos(this.tilt)*distance,focus.y+Math.sin(this.tilt)*distance,focus.z+Math.cos(this.yaw)*Math.cos(this.tilt)*distance);this.camera.lookAt(focus);Object.assign(this.camera,{left:-size*aspect,right:size*aspect,top:size,bottom:-size});this.camera.updateProjectionMatrix();
   }
   const labelScale=Math.max(1,Math.min(2.5,size/35));for(const label of this.labels)label.scale.set(5.8*(label.userData.aspect||1)*labelScale,1.45*labelScale,1);this.renderer.render(this.scene,this.camera);
   if(this.firstFrame===null){this.firstFrame=performance.now()-this.started;this.pageFirstFrame=performance.now();}if(rawDelta>0)this.frames.push(rawDelta*1000);if(this.frames.length>1800)this.frames.shift();this.watchSpeed(rawDelta*1000);
  }
  metrics(){const sorted=[...this.frames].sort((a,b)=>a-b),mean=sorted.reduce((a,b)=>a+b,0)/(sorted.length||1),glbLoads=[...this.modelTimings.values()].filter(item=>!item.failed).map(item=>item.loadMs).sort((a,b)=>a-b);return {interior:this.interiorView?.describe?.()||null,camera:{mode:this.viewMode(),person:Boolean(this.personActive),subject:this.personSubjectId||null,yaw:this.look?.yaw??null},characters:this.avatarsOn?{drawn:this.avatars.size,tags:[...this.avatars.values()].filter(c=>c.tag).length,walking:[...this.avatars.values()].filter(c=>c.avatar.playing()==='walk').length,variants:Object.fromEntries([...this.avatars].map(([id,c])=>[id,c.avatar.variant]))}:null,occupancy:Object.fromEntries([...(this.occupancy||new Map())].map(([id,b])=>[id,b.count])),sampleFrames:sorted.length,rendererFirstFrameMs:this.firstFrame,pageFirstFrameMs:this.pageFirstFrame,fps:mean?1000/mean:0,modelRebuilds:this.modelRebuilds||0,frameP95Ms:sorted[Math.floor(sorted.length*.95)]||null,drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,heapBytes:performance.memory?.usedJSHeapSize??null,loadedGlbModels:this.models.size,pendingGlbModels:this.pendingModels.size,failedGlbModels:this.assetErrors.size,glbLoadedBytes:[...this.modelTimings.values()].reduce((sum,item)=>sum+item.byteLength,0),glbLoadP95Ms:glbLoads.length?glbLoads[Math.floor(glbLoads.length*.95)]:null,physicalDeviceVerified:false,schoolNetworkVerified:false};}
  dispose(){clearTimeout(this.rebuildTimer);this.canvas.removeEventListener('webglcontextlost',this.contextLost);this.canvas.removeEventListener('webglcontextrestored',this.contextRestored);this.interiorView?.dispose();this.disposed=true;cancelAnimationFrame(this.raf);window.removeEventListener('resize',this.resize);this.observer?.disconnect();this.canvas.removeEventListener('wheel',this.wheel);this.canvas.removeEventListener('pointerdown',this.down);this.canvas.removeEventListener('pointermove',this.move);for(const name of ['pointerup','pointercancel','lostpointercapture'])this.canvas.removeEventListener(name,this.up);this.disposeScene();this.geo.forEach(g=>g.dispose());for(const material of this.sharedMaterials){material.map?.dispose();material.dispose();}this.renderer.dispose();}
 }
 window.EduWorldView=WorldView;
})();
