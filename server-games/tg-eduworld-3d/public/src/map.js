(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./core.js'):root.EduWorldCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.EduMap=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Core){
 'use strict';
 const VERSION='0.4.0',CELL=12,HALF_ROAD=3.05,MAX_GRADE=.55;
 const SHAPES={rectangle:'직사각형',island:'섬',peninsula:'반도',bay:'만이 있는 해안'};
 const RELIEFS={flat:'평지',hills:'완만한 언덕',ridge:'산등성이',terraces:'층이 있는 지형'};
 const LAYOUTS={town:'마을 길',branches:'갈래 길',loops:'순환 길'};
 const TERRAINS={standard:'기본 지형',river:'강 계곡형',coast:'해안형',arid:'건조형',glacial:'빙하형',karst:'카르스트형',volcanic:'화산형',structural:'구조형',icesheet:'빙상형',archipelago:'군도형',rias:'리아스 해안형',plains:'초원형'};
 const round=n=>Math.round(n*1000)/1000,key=(x,z)=>x+','+z;
 const fail=code=>{throw Error(code);},clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // Hand-drawn road network size. The lesson's size (64KB, of which the editor lets edits use 60KB:
 // EduLessons.EDIT_BYTES) is what really bounds it: 400 nodes + 600 segments drawn in the editor would be
 // about 70KB, but the roads taken from a generated map are compact (the biggest, 361 nodes + 492
 // segments, are about 43KB), so the counts leave room for them and the editor checks the bytes.
 const ROAD_LIMITS=Object.freeze({nodes:400,segments:600});
 function sampleCurve(a,b,controlPoints=[],samples=12){
  if(!Array.isArray(controlPoints)||controlPoints.length===0){
   const pts=[];for(let i=0;i<=samples;i++){const t=i/samples;pts.push({x:round(a.x+(b.x-a.x)*t),z:round(a.z+(b.z-a.z)*t)});}
   return pts;
  }
  const pts=[];
  if(controlPoints.length===1){
   const c=controlPoints[0];
   for(let i=0;i<=samples;i++){const t=i/samples,it=1-t;pts.push({x:round(it*it*a.x+2*it*t*c.x+t*t*b.x),z:round(it*it*a.z+2*it*t*c.z+t*t*b.z)});}
  }else{
   const c1=controlPoints[0],c2=controlPoints[1];
   for(let i=0;i<=samples;i++){const t=i/samples,it=1-t;pts.push({x:round(it*it*it*a.x+3*it*it*t*c1.x+3*it*t*t*c2.x+t*t*t*b.x),z:round(it*it*it*a.z+3*it*it*t*c1.z+3*it*t*t*c2.z+t*t*t*b.z)});}
  }
  return pts;
 }
 // `generation` 2: the generator changes that would alter the maps of lessons made before them (more relief by
 // default, the loops/branches/islands road rules, a random stream per cell for buildings and trees) apply only
 // to maps that say so. New lessons get it; a map without it is drawn exactly as before.
 function defaults(){return {version:VERSION,generation:2,width:20,depth:20,cellSize:CELL,shape:'island',terrain:'standard',relief:'hills',elevation:12,layout:'town',roadMode:'auto',buildMode:'town',cellEdits:[],heightEdits:[]};}
 // kinds of road (what they are made of) and the width each starts at; 'avenue' (asphalt with pale sidewalks) is
 // what every road was before kinds, and is not written down (a lesson without kinds is unchanged)
 const ROAD_KINDS=Object.freeze({avenue:{name:'큰길',width:6.4},alley:{name:'골목',width:4},sidewalk:{name:'인도',width:3},dirt:{name:'흙길',width:3},deck:{name:'나무 데크길',width:2.4},stone:{name:'돌길',width:4.5}});
 const ROAD_WIDTH={min:2,max:12},AUTO_WIDTH={min:3,max:7.2}; // (an automatic road wider than 7.2 would reach the buildings set along it)
 // a segment's kind as kept: none for an avenue, else its name; a kind that is not one is refused
 function roadKind(value){if(value===undefined||value==='avenue')return undefined;if(!Object.hasOwn(ROAD_KINDS,value))fail('ROAD_GRAPH_INVALID');return value;}
 // the automatic roads as main and side: a main road is on the way (fewest roads) from the start to a place, or out to the edge
 function styleRoads(segments,nodes,spawn,anchors,roads){
  const adj=new Map(nodes.map(n=>[n.id,[]]));for(const s of segments){adj.get(s.from)?.push(s);adj.get(s.to)?.push(s);}
  const prev=new Map([[spawn.id,null]]),queue=[spawn.id];
  for(let i=0;i<queue.length;i++)for(const s of adj.get(queue[i])||[]){const o=s.from===queue[i]?s.to:s.from;if(!prev.has(o)){prev.set(o,s);queue.push(o);}}
  // (and the ways out to the network's four edges: the town's main streets)
  const reached=nodes.filter(n=>prev.has(n.id)),edge=(f)=>reached.reduce((b,n)=>!b||f(n)>f(b)?n:b,null),ends=[edge(n=>n.x),edge(n=>-n.x),edge(n=>n.z),edge(n=>-n.z)].filter(Boolean).map(n=>({x:n.x,z:n.z}));
  const main=new Set();
  for(const p of [...anchors,...ends]){let best=null;for(const n of nodes){if(!prev.has(n.id))continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(!best||d<best.d)best={n,d};}
   for(let id=best?.n.id,s=prev.get(id);s;id=s.from===id?s.to:s.from,s=prev.get(id))main.add(s.id);}
  return segments.map(s=>{const style=main.has(s.id)?roads.main:roads.side,kind=s.type==='bridge'?'avenue':style.kind;return{...s,width:s.type==='bridge'?s.width:style.width,...(kind!=='avenue'?{kind}:{})};});
 }
 function normalizeRoadGraph(graph, options={}){
  if(!graph||typeof graph!=='object')fail('ROAD_GRAPH_INVALID');
  if(graph.version!==1)fail('ROAD_GRAPH_INVALID');
  const minNodes = options.allowEmpty ? 0 : 1;
  if(!Array.isArray(graph.nodes)||graph.nodes.length<minNodes||graph.nodes.length>ROAD_LIMITS.nodes)fail('ROAD_GRAPH_INVALID');
  if(!Array.isArray(graph.segments)||graph.segments.length>ROAD_LIMITS.segments)fail('ROAD_GRAPH_INVALID');
  const nodes=[],nodeIds=new Set();
  for(const n of graph.nodes){
   if(!n||typeof n.id!=='string'||!/^[A-Za-z0-9_-]{1,32}$/.test(n.id)||nodeIds.has(n.id))fail('ROAD_GRAPH_INVALID');
   if(!Number.isFinite(n.x)||!Number.isFinite(n.z))fail('ROAD_GRAPH_INVALID');
   nodeIds.add(n.id);nodes.push({id:n.id,x:round(n.x),z:round(n.z)});
  }
  nodes.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const segments=[],segIds=new Set(),edgePairs=new Set();
  for(const s of graph.segments){
   if(!s||typeof s.id!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(s.id)||segIds.has(s.id))fail('ROAD_GRAPH_INVALID');
   if(!nodeIds.has(s.from)||!nodeIds.has(s.to)||s.from===s.to)fail('ROAD_GRAPH_INVALID');
   const pair=[s.from,s.to].sort().join('|');
   if(edgePairs.has(pair))fail('ROAD_GRAPH_INVALID');
   edgePairs.add(pair);segIds.add(s.id);
   const width=s.width!==undefined?Number(s.width):6.4;
   if(!Number.isFinite(width)||width<ROAD_WIDTH.min||width>ROAD_WIDTH.max)fail('ROAD_GRAPH_INVALID');
   const fn=nodes.find(n=>n.id===s.from),tn=nodes.find(n=>n.id===s.to);
   if(fn&&tn&&fn.y!==undefined&&tn.y!==undefined){
    const len=Math.hypot(tn.x-fn.x,tn.z-fn.z);
    if(len>1e-4&&Math.abs(tn.y-fn.y)/len>MAX_GRADE+.002)fail('ROAD_TOO_STEEP');
   }
   const seg={id:s.id,from:s.from,to:s.to,width:round(width)};const kind=roadKind(s.kind);if(kind)seg.kind=kind;
   if(Array.isArray(s.controlPoints)&&s.controlPoints.length>0){
    if(s.controlPoints.length>2)fail('ROAD_GRAPH_INVALID');
    const cps=[];
    for(const cp of s.controlPoints){
     if(!cp||!Number.isFinite(cp.x)||!Number.isFinite(cp.z))fail('ROAD_GRAPH_INVALID');
     cps.push({x:round(cp.x),z:round(cp.z)});
    }
    seg.controlPoints=cps;
   }
   segments.push(seg);
  }
  segments.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return {version:1,nodes,segments};
 }
 function normalizeRoadGraphV2(graph, options={}){
  if(!graph||typeof graph!=='object')fail('ROAD_GRAPH_INVALID');
  if(graph.version!==2)fail('ROAD_GRAPH_INVALID');
  const minNodes = options.allowEmpty ? 0 : 0; // v2 can have 0 nodes in empty road network
  if(!Array.isArray(graph.nodes)||graph.nodes.length<minNodes||graph.nodes.length>ROAD_LIMITS.nodes)fail('ROAD_GRAPH_INVALID');
  if(!Array.isArray(graph.segments)||graph.segments.length>ROAD_LIMITS.segments)fail('ROAD_GRAPH_INVALID');
  const nodes=[],nodeIds=new Set();
  for(const n of graph.nodes){
   if(!n||typeof n.id!=='string'||!/^[A-Za-z0-9_-]{1,32}$/.test(n.id)||nodeIds.has(n.id))fail('ROAD_GRAPH_INVALID');
   if(!Number.isFinite(n.x)||!Number.isFinite(n.z))fail('ROAD_GRAPH_INVALID');
   nodeIds.add(n.id);
   const nodeItem={id:n.id,x:round(n.x),z:round(n.z)};
   if(Number.isFinite(n.y))nodeItem.y=round(n.y);
   nodes.push(nodeItem);
  }
  nodes.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const segments=[],segIds=new Set(),edgePairs=new Set();
  for(const s of graph.segments){
   if(!s||typeof s.id!=='string'||!/^[A-Za-z0-9_-]{1,40}$/.test(s.id)||segIds.has(s.id))fail('ROAD_GRAPH_INVALID');
   if(!nodeIds.has(s.from)||!nodeIds.has(s.to)||s.from===s.to)fail('ROAD_GRAPH_INVALID');
   const pair=[s.from,s.to].sort().join('|');
   if(edgePairs.has(pair))fail('ROAD_GRAPH_INVALID');
   edgePairs.add(pair);segIds.add(s.id);
   const width=s.width!==undefined?Number(s.width):6.4;
   if(!Number.isFinite(width)||width<ROAD_WIDTH.min||width>ROAD_WIDTH.max)fail('ROAD_GRAPH_INVALID');
   const fn=nodes.find(n=>n.id===s.from),tn=nodes.find(n=>n.id===s.to);
   if(fn&&tn&&fn.y!==undefined&&tn.y!==undefined){
    const len=Math.hypot(tn.x-fn.x,tn.z-fn.z);
    if(len>1e-4&&Math.abs(tn.y-fn.y)/len>MAX_GRADE+.002)fail('ROAD_TOO_STEEP');
   }
   const seg={id:s.id,from:s.from,to:s.to,width:round(width)};const kind=roadKind(s.kind);if(kind)seg.kind=kind;
   seg.type=['ground','bridge','ramp'].includes(s.type)?s.type:'ground';
   if(s.heightProfile&&Number.isFinite(s.heightProfile.fromY)&&Number.isFinite(s.heightProfile.toY)){
    seg.heightProfile={fromY:round(s.heightProfile.fromY),toY:round(s.heightProfile.toY)};
   }
   if(Array.isArray(s.controlPoints)&&s.controlPoints.length>0){
    if(s.controlPoints.length>2)fail('ROAD_GRAPH_INVALID');
    const cps=[];
    for(const cp of s.controlPoints){
     if(!cp||!Number.isFinite(cp.x)||!Number.isFinite(cp.z))fail('ROAD_GRAPH_INVALID');
     cps.push({x:round(cp.x),z:round(cp.z)});
    }
    seg.controlPoints=cps;
   }
   segments.push(seg);
  }
  segments.sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  return {version:2,nodes,segments};
 }
 function normalize(input){
  if(!input||input.version!==VERSION||input.cellSize!==CELL)fail('MAP_VERSION');
  if(!Number.isInteger(input.width)||!Number.isInteger(input.depth)||input.width<6||input.depth<6||input.width>20||input.depth>20)fail('MAP_SIZE');
  const preset=input.terrain??'standard';
  if(!Object.hasOwn(SHAPES,input.shape)||!Object.hasOwn(RELIEFS,input.relief)||!Object.hasOwn(LAYOUTS,input.layout)||!Object.hasOwn(TERRAINS,preset)||!Number.isFinite(input.elevation)||input.elevation<0||input.elevation>24)fail('MAP_SETTINGS');
  const buildMode=input.buildMode==='nature'?'nature':'town';
  let roadMode=input.roadMode==='manual'?'manual':'auto';
  if(buildMode==='nature'&&!input.roadMode)roadMode='manual';
  if(input.generation!==undefined&&input.generation!==1&&input.generation!==2)fail('MAP_SETTINGS');
  const map={version:VERSION,...(input.generation===2?{generation:2}:{}),width:input.width,depth:input.depth,cellSize:CELL,shape:input.shape,terrain:preset,relief:input.relief,elevation:round(input.elevation),layout:input.layout,roadMode,buildMode,cellEdits:[],heightEdits:[]};
  // the automatic roads (step: kinds of road): main roads (from the start to the places) and the others, each a kind and
  // a width; none: every road an avenue of 6.4, as before
  if(input.roads!==undefined){const r=input.roads,part=v=>v&&typeof v==='object'&&Object.hasOwn(ROAD_KINDS,v.kind)&&Number.isFinite(v.width)&&v.width>=AUTO_WIDTH.min&&v.width<=AUTO_WIDTH.max;
   if(!r||typeof r!=='object'||!part(r.main)||!part(r.side))fail('MAP_SETTINGS');
   if(!(r.main.kind==='avenue'&&r.side.kind==='avenue'&&r.main.width===6.4&&r.side.width===6.4))map.roads={main:{kind:r.main.kind,width:round(r.main.width)},side:{kind:r.side.kind,width:round(r.side.width)}};}
  if(roadMode==='manual'){
   const rawGraph=input.roadGraph||(buildMode==='nature'?{version:2,nodes:[],segments:[]}:null);
   if(rawGraph){
    map.roadGraph=rawGraph.version===2?normalizeRoadGraphV2(rawGraph):normalizeRoadGraph(rawGraph);
    const minX=-Math.floor(map.width/2)*CELL,minZ=-Math.floor(map.depth/2)*CELL,maxX=minX+map.width*CELL,maxZ=minZ+map.depth*CELL;
    const inBounds=p=>p.x>=minX&&p.x<=maxX&&p.z>=minZ&&p.z<=maxZ;
    if(map.roadGraph.nodes.some(n=>!inBounds(n)))fail('ROAD_NODE_OUT_OF_BOUNDS');
    for(const segment of map.roadGraph.segments)if(segment.controlPoints?.some(p=>!inBounds(p)))fail('ROAD_CONTROL_OUT_OF_BOUNDS');
   }
  }
  if(!Array.isArray(input.cellEdits)||input.cellEdits.length>400||!Array.isArray(input.heightEdits)||input.heightEdits.length>441)fail('MAP_EDITS');
  for(const [field,vertices]of [['cellEdits',false],['heightEdits',true]]){
   const seen=new Set();for(const item of input[field]){if(!item||!Number.isInteger(item.i)||!Number.isInteger(item.j)||item.i<0||item.j<0||item.i>=map.width+(vertices?1:0)||item.j>=map.depth+(vertices?1:0)||seen.has(key(item.i,item.j)))fail('MAP_EDIT_POSITION');seen.add(key(item.i,item.j));if(vertices){if(!Number.isFinite(item.height)||item.height<.6||item.height>32)fail('MAP_HEIGHT');map[field].push({i:item.i,j:item.j,height:round(item.height)});}else{if(typeof item.land!=='boolean')fail('MAP_LAND');map[field].push({i:item.i,j:item.j,land:item.land});}}
   map[field].sort((a,b)=>a.j-b.j||a.i-b.i);
  }return map;
 }
 function noise(seed,x,z){const ix=Math.floor(x),iz=Math.floor(z),sx=x-ix,sz=z-iz,ease=v=>v*v*(3-2*v);const value=(a,b)=>{let n=(seed^Math.imul(a,374761393)^Math.imul(b,668265263))>>>0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};const a=ease(sx),b=ease(sz);return (value(ix,iz)*(1-a)+value(ix+1,iz)*a)*(1-b)+(value(ix,iz+1)*(1-a)+value(ix+1,iz+1)*a)*b;}
 function pointDistance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?clamp(((x-a.x)*dx+(z-a.z)*dz)/l,0,1):0;return {distance:Math.hypot(x-a.x-t*dx,z-a.z-t*dz),x:a.x+t*dx,z:a.z+t*dz,t};}
 function edgeKey(a,b){return [key(a.x,a.z),key(b.x,b.z)].sort().join('|');}
 function heightAt(world,x,z){
  const {terrain}=world;if(!terrain)return 0;const gx=(x-world.bounds.minX)/CELL,gz=(z-world.bounds.minZ)/CELL,i=clamp(Math.floor(gx),0,terrain.width-1),j=clamp(Math.floor(gz),0,terrain.depth-1),tx=clamp(gx-i,0,1),tz=clamp(gz-j,0,1),stride=terrain.width+1,a=terrain.heights[j*stride+i],b=terrain.heights[j*stride+i+1],c=terrain.heights[(j+1)*stride+i],d=terrain.heights[(j+1)*stride+i+1];return tx+tz<=1?a+(b-a)*tx+(c-a)*tz:d+(c-d)*(1-tx)+(b-d)*(1-tz);
 }
 function onLand(world,x,z){if(!world.terrain)return Math.abs(x)<=39.2&&Math.abs(z)<=39.2;const i=Math.floor((x-world.bounds.minX)/CELL),j=Math.floor((z-world.bounds.minZ)/CELL);return i>=0&&j>=0&&i<world.terrain.width&&j<world.terrain.depth&&world.terrain.cells[j*world.terrain.width+i];}
 function polylineDistance(x,z,points){let best=Infinity;for(let n=0;n+1<points.length;n++){const d=pointDistance(x,z,points[n],points[n+1]).distance;if(d<best)best=d;}return best;}
 function signedPolylineDistance(x,z,points){let best=Infinity,sign=1;for(let n=0;n+1<points.length;n++){const a=points[n],b=points[n+1],dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?clamp(((x-a.x)*dx+(z-a.z)*dz)/l,0,1):0,d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);if(d<best){best=d;sign=(x-a.x)*dz-(z-a.z)*dx>=0?1:-1;}}return sign*best;}
 function presetPolyline(seed,random,w,h,minX,minZ,minLateral){
  const vertical=random()<.5,options=[];
  for(let k=0;k<=(vertical?w:h);k++){const c=vertical?minX+k*CELL:minZ+k*CELL;if(Math.abs(c)>=minLateral)options.push(c);}
  const lateral=options.length?options[Math.floor(random()*options.length)]:(vertical?minX+w*CELL/2:minZ+h*CELL/2),sign=lateral>=0?1:-1,amplitude=5+random()*5,points=[];
  for(let s=0;s<=(vertical?h:w)+2;s++){const t=(vertical?minZ:minX)+(s-1)*CELL,wobble=(noise(seed+647,t*.05,3.7)-.5)*2*amplitude,off=sign*Math.max(minLateral,Math.abs(lateral+wobble));points.push(vertical?{x:round(off),z:round(t)}:{x:round(t),z:round(off)});}
  return points;
 }
 function groundStyle(preset,height){
  if(preset==='arid')return {hue:38-Math.min(height*.8,12),sat:34,light:60+height*.8};
  if(preset==='glacial')return height>=10?{hue:205,sat:8,light:91}:{hue:165-height*1.2,sat:10,light:60+height*.9};
  if(preset==='karst')return {hue:95-height,sat:11,light:68+height*.55};
  if(preset==='volcanic')return {hue:16,sat:16,light:26+Math.min(height,18)*1.5};
  if(preset==='structural')return {hue:55-height*.8,sat:20,light:54+height*.9};
  if(preset==='icesheet')return height>=7?{hue:205,sat:8,light:93}:{hue:195,sat:12,light:74+Math.min(height,8)*1.2};
  if(preset==='archipelago')return {hue:100-height,sat:26,light:64+height*.8};
  if(preset==='plains')return {hue:70-height*.6,sat:28,light:64+height*.7};
  return null;
 }
 function waterAt(areas,x,z){
  if(!areas)return false;
  for(const river of areas.rivers||[])if(polylineDistance(x,z,river.points)<=river.width/2)return true;
  for(const lake of areas.lakes||[]){
   const dx=x-lake.x,dz=z-lake.z,d=Math.hypot(dx,dz);
   if(lake.shape==='oxbow'){if(d>=lake.radius*.5&&d<=lake.radius){const center=(lake.rotation||0)*Math.PI/180;let delta=Math.abs(Math.atan2(dz,dx)-center);delta=Math.min(delta,Math.PI*2-delta);if(delta<=Math.PI*5/9)return true;}}
   else if(d<=lake.radius)return true;
  }
  return false;
 }
 function inWater(world,x,z){return world.water?waterAt(world.water,x,z):false;}
 function distanceToWater(world,x,z){if(!world.terrain)return Infinity;const {width:w,depth:h}=world.terrain;let best=Infinity;for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(world.terrain.cells[j*w+i])continue;const d=Math.hypot(world.bounds.minX+(i+.5)*CELL-x,world.bounds.minZ+(j+.5)*CELL-z);if(d<best)best=d;}return best;}
 function attachSeafloor(world,config){
  if(!config||config.version!==1){world.seafloor=null;return world;}
  const spots=Array.isArray(config.spots)?config.spots:[];
  world.seafloor={maxDepth:config.maxDepth,contourInterval:config.contourInterval,spots};
  return world;
}
function seafloorDepthAt(world,x,z){
  // Deterministic depth field over water only: deeper away from land, shaped by
  // teacher-placed spots. Surface walking never reads this.
  if(!world||!world.seafloor||!world.terrain)return null;
  if(onLand(world,x,z))return null;
  const cfg=world.seafloor,maxDepth=cfg.maxDepth;
  let depth=Math.min(maxDepth,2+distanceToWater(world,x,z)*.3);
  for(const spot of cfg.spots){
    const d=Math.hypot(spot.x-x,spot.z-z);
    if(d>=spot.radius)continue;
    const t=1-d/spot.radius,smooth=t*t*(3-2*t);
    depth=Math.max(depth,depth+(spot.depth-depth)*smooth);
  }
  return Math.round(depth*100)/100;
}
function attachWater(world,areas){
  const rivers=areas?.rivers||(world.generatedRiver?[{generated:true,points:world.generatedRiver.points,width:world.generatedRiver.width}]:[]),lakes=areas?.lakes||[];
  const water={rivers,lakes};world.water=water;
  const blocked=new Set();
  if(rivers.length||lakes.length)for(const edge of world.segments){
   const pts=edge.points||[edge.a,edge.b];
   if(pts.length>2){for(const pt of pts){if(waterAt(water,pt.x,pt.z)){blocked.add(edge.id);break;}}}
   else for(let n=0;n<=12;n++){if(waterAt(water,edge.a.x+(edge.b.x-edge.a.x)*n/12,edge.a.z+(edge.b.z-edge.a.z)*n/12)){blocked.add(edge.id);break;}}
  }
  world.waterSegments=blocked;
  // Generated buildings and trees are placed before the river, the teacher's lakes and curved
  // manual roads are known: drop the ones that would stand in water or on a road.
  // (New arrays: generate() caches the world these lists came from.)
  const wet=(x,z)=>waterAt(water,x,z);
  if(world.buildings?.length)world.buildings=world.buildings.filter(b=>{const hx=b.width/2-.2,hz=b.depth/2-.2;return ![[0,0],[-hx,-hz],[hx,-hz],[-hx,hz],[hx,hz]].some(([dx,dz])=>wet(b.x+dx,b.z+dz)||Boolean(roadSurfaceAt(world,b.x+dx,b.z+dz)));});
  if(world.trees?.length&&(rivers.length||lakes.length))world.trees=world.trees.filter(t=>!wet(t.x,t.z));
  return world;
 }
 function braidedRivers(feature,seed){
  const [a,b]=feature.points,random=Core.randomFor((seed^0x3ad2b)^Math.imul(Math.abs(a.x)*31+1,Math.abs(a.z)*17+1)),length=Math.hypot(b.x-a.x,b.z-a.z);
  if(length<1e-6)return [];
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length,branches=feature.branches||3,width=feature.width||8,center=[];
  for(let n=0;n<=12;n++){const t=n/12,wobble=(noise(seed+471,a.x+dx*length*t,a.z+dz*length*t)-.5)*8;center.push({x:round(a.x+dx*length*t-dz*wobble),z:round(a.z+dz*length*t+dx*wobble)});}
  const spread=Math.min(34,Math.max(14,length*.16)),rivers=[];
  for(let k=0;k<branches;k++){
   const lane=branches>1?(k/(branches-1)-.5)*2:0,laneOffset=lane*(width/2+spread*(k%2?1:.6)),points=[];
   for(let n=0;n<=12;n++){
    const t=n/12,taper=Math.sin(t*Math.PI),off=laneOffset*taper*(.5+.5*Math.sin(t*Math.PI*2+k*1.7)),cx=a.x+dx*length*t,cz=a.z+dz*length*t;
    points.push({x:round(cx-dz*off),z:round(cz+dx*off)});
   }
   rivers.push({points,width:round(width*(1-Math.abs(lane)*.4))});
  }
  return rivers;
 }
 function edgeDistance(x,z,edge){return edge.points&&edge.points.length>2?polylineDistance(x,z,edge.points):pointDistance(x,z,edge.a,edge.b).distance;}
 function edgeHalfRoad(edge){return edge.width?edge.width/2-.15:HALF_ROAD;}
 function nearby(world,x,z){const bins=world.roadIndex;if(!bins)return world.segments;return bins.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[];}
 function closed(segment,closures){return closures.some(edge=>edgeKey(edge.a,edge.b)===segment.id||edgeKey(edge.a,edge.b)===edgeKey(segment.a,segment.b));}
 function closureCollision(x,z,closures){return closures.some(edge=>{const a=edge.a,b=edge.b,mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},length=Math.hypot(b.x-a.x,b.z-a.z),along=length?((x-mid.x)*(b.x-a.x)+(z-mid.z)*(b.z-a.z))/length:0,across=length?Math.abs((x-mid.x)*(b.z-a.z)-(z-mid.z)*(b.x-a.x))/length:0;return Math.abs(along)<3.8&&across<3.15;});}

 function edgeElevation(world,edge,x,z){
  if(edge.type==='bridge'||edge.type==='ramp'){
   const pts=edge.points||[edge.a,edge.b];
   if(pts.length>=2){
    let bestDist=Infinity,bestY=pts[0].y??heightAt(world,pts[0].x,pts[0].z);
    for(let i=0;i+1<pts.length;i++){
     const a=pts[i],b=pts[i+1],pd=pointDistance(x,z,a,b);
     if(pd.distance<bestDist){
      bestDist=pd.distance;
      const ay=a.y!==undefined?a.y:(edge.heightProfile?edge.heightProfile.fromY+(edge.heightProfile.toY-edge.heightProfile.fromY)*(i/(pts.length-1)):heightAt(world,a.x,a.z));
      const by=b.y!==undefined?b.y:(edge.heightProfile?edge.heightProfile.fromY+(edge.heightProfile.toY-edge.heightProfile.fromY)*((i+1)/(pts.length-1)):heightAt(world,b.x,b.z));
      bestY=round(ay+(by-ay)*pd.t);
     }
    }
    return bestY;
   }
   const fn=world.nodeById?.get(edge.from),tn=world.nodeById?.get(edge.to);
   const fromY=edge.heightProfile?.fromY??fn?.y??heightAt(world,edge.a.x,edge.a.z);
   const toY=edge.heightProfile?.toY??tn?.y??heightAt(world,edge.b.x,edge.b.z);
   const pd=pointDistance(x,z,edge.a,edge.b);
   return round(fromY+(toY-fromY)*pd.t);
  }
  return heightAt(world,x,z);
 }

 function roadSurfaceAt(world,x,z,currentY=null,closures=[]){
  if(!Number.isFinite(x)||!Number.isFinite(z))return null;
  const edges=nearby(world,x,z);
  const candidates=[];
  for(const edge of edges){
   if(closed(edge,closures))continue;
   if(edgeDistance(x,z,edge)>edgeHalfRoad(edge))continue;
   const isBridge=edge.type==='bridge'||edge.type==='ramp';
   if(!isBridge){
    if(!onLand(world,x,z)||inWater(world,x,z)||closureCollision(x,z,closures))continue;
   }else{
    if(x<world.bounds.minX||x>world.bounds.maxX||z<world.bounds.minZ||z>world.bounds.maxZ)continue;
   }
   const elev=edgeElevation(world,edge,x,z);
   candidates.push({edge,height:elev,type:edge.type||'ground',surfaceId:edge.id});
  }
  if(!candidates.length)return null;
  if(currentY!==null&&Number.isFinite(currentY)){
   candidates.sort((a,b)=>Math.abs(a.height-currentY)-Math.abs(b.height-currentY));
   if(Math.abs(candidates[0].height-currentY)<=3.5)return candidates[0];
  }
  return candidates.sort((a,b)=>a.height-b.height)[0];
 }

 // Junctions (as in a city builder): where three or more roads on the ground meet, or two that differ in kind
 // or width, each road stops short of the point and one surface fills the crossing, its kerbs curving from one
 // road's edge to the next. Two roads running on almost straight that differ only in width taper into each
 // other over 3 m. (Drawn by view.js. A dead end and a bend of one kind and width
 // keep their round patch.)
 const JUNCTION_RANK=['avenue','stone','alley','sidewalk','deck','dirt'],AVENUE_INNER=4.6/6.4,junctionCache=new WeakMap();
 // the point at a distance along a line of points, and the way it runs there
 function frame(pts,d){let run=0;for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);if(l<1e-9)continue;if(run+l>=d||i+2===pts.length){const t=Math.min(1,Math.max(0,(d-run)/l));return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,tx:(b.x-a.x)/l,tz:(b.z-a.z)/l};}run+=l;}const p=pts[pts.length-1];return {x:p.x,z:p.z,tx:1,tz:0};}
 function along(pts,d){let run=0;for(let i=0;i+1<pts.length;i++){const a=pts[i],b=pts[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);if(run+l>=d&&l>1e-9){const t=(d-run)/l;return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};}run+=l;}return pts[pts.length-1];}
 function junctions(world){
  if(junctionCache.has(world))return junctionCache.get(world);
  const list=[],trim=new Map(),index=new Map();
  for(const node of world.nodes||[]){
   const ground=(world.adjacency?.get(node.id)||[]).filter(e=>e.type!=='bridge'&&e.type!=='ramp'&&e.from!==e.to);if(ground.length<2)continue;
   if(node.y!==undefined&&node.y>heightAt(world,node.x,node.z)+.25)continue; // (a raised point: a bridge's)
   const arms=[];
   for(const edge of ground){
    let pts=edge.points&&edge.points.length>=2?edge.points:[edge.a,edge.b];const end=edge.from===node.id?'from':'to';if(end==='to')pts=[...pts].reverse();
    let total=0;for(let i=0;i+1<pts.length;i++)total+=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].z-pts[i].z);if(total<.5)continue;
    const p=along(pts,Math.min(2,total*.5)),l=Math.hypot(p.x-node.x,p.z-node.z);if(l<1e-6)continue;
    const width=edge.width||6.4;arms.push({edge,end,pts,total,dir:{x:(p.x-node.x)/l,z:(p.z-node.z)/l},hw:width/2,width,kind:edge.kind||'avenue'});
   }
   if(arms.length<2||arms.length===2&&arms[0].kind===arms[1].kind&&Math.abs(arms[0].width-arms[1].width)<.01)continue;
   arms.sort((a,b)=>Math.atan2(a.dir.z,a.dir.x)-Math.atan2(b.dir.z,b.dir.x));
   const straight=arms.length===2&&arms[0].dir.x*arms[1].dir.x+arms[0].dir.z*arms[1].dir.z<-Math.cos(Math.PI/6),maxHw=Math.max(...arms.map(a=>a.hw));
   let s=maxHw+1;
   if(!straight)for(let i=0;i<arms.length;i++){const a=arms[i],b=arms[(i+1)%arms.length];let gap=Math.atan2(b.dir.z,b.dir.x)-Math.atan2(a.dir.z,a.dir.x);if(gap<=0)gap+=Math.PI*2;if(gap<Math.PI*5/6){const c=Math.cos(gap),n=Math.sin(gap);s=Math.max(s,Math.max((b.hw+a.hw*c)/n,(a.hw+b.hw*c)/n)+.6);}}
   s=Math.min(s,14);
   // (where each road stops: measured along it, as view.js cuts its strip, and the way it runs there, for a curved road)
   for(const arm of arms){arm.s=round(Math.min(straight?1.5:s,arm.total*.45));arm.cut=frame(arm.pts,arm.s);trim.set(arm.edge.id+':'+arm.end,arm.s);}
   const kind=JUNCTION_RANK.find(k=>arms.some(a=>a.kind===k))||'avenue';
   // the outline: each road's two corners where it stops, joined to the next road's by a curve that bends
   // toward the point where their edges would cross (a straight line where they would not, as across a T)
   const outline=half=>{const out=[];
    const corner=(arm,side)=>{const h=half(arm),c=arm.cut;return {x:c.x-c.tz*h*side,z:c.z+c.tx*h*side};};
    for(let i=0;i<arms.length;i++){const a=arms[i],b=arms[(i+1)%arms.length],L=corner(a,1),R=corner(b,-1);out.push(corner(a,-1),L);
     const da={x:a.cut.tx,z:a.cut.tz},db={x:b.cut.tx,z:b.cut.tz},det=da.x*db.z-da.z*db.x;let control=null;
     if(Math.abs(det)>.05){const dx=R.x-L.x,dz=R.z-L.z,t=(dx*db.z-dz*db.x)/det,u=(dx*da.z-dz*da.x)/det;if(t<=0&&u<=0&&-t<s*4&&-u<s*4)control={x:L.x+da.x*t,z:L.z+da.z*t};}
     if(control)for(let k=1;k<6;k++){const t=k/6,m=1-t;out.push({x:m*m*L.x+2*m*t*control.x+t*t*R.x,z:m*m*L.z+2*m*t*control.z+t*t*R.z});}
    }
    return out.map(p=>({x:round(p.x),z:round(p.z)}));};
   const junction={id:node.id,x:node.x,z:node.z,kind,arms:arms.map(a=>({edge:a.edge.id,end:a.end,s:a.s,dir:a.dir,width:a.width,kind:a.kind})),outline:outline(a=>a.hw),crossings:[],stops:[]};
   if(kind==='avenue')junction.inner=outline(a=>a.kind==='avenue'?a.hw*AVENUE_INNER:a.hw);
   junction.zebras=arms.length>=3?arms.filter(a=>a.kind==='avenue').map(a=>({arm:a,node})):[];
   list.push(junction);
   let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(const p of junction.outline){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}
   junction.box={minX,maxX,minZ,maxZ};
   for(let bz=Math.floor(minZ/CELL);bz<=Math.floor(maxZ/CELL);bz++)for(let bx=Math.floor(minX/CELL);bx<=Math.floor(maxX/CELL);bx++){const id=key(bx,bz);if(!index.has(id))index.set(id,[]);index.get(id).push(junction);}
  }
  // zebra crossings over each avenue into a crossing of three or more roads: bars along the road, 0.45 m wide
  // every 0.9 m across its asphalt, just past where the road meets the crossing; up to 2.4 m long, in the road
  // left between the two crossings at its ends (shared, when both ends have one), none under 1.1 m
  // (`plain`: how far from that end the road has no centre line: up to the far side of its crossing, as a road's
  // markings stop at one)
  const wants=new Set(list.flatMap(j=>j.zebras.map(z=>z.arm.edge.id+':'+z.arm.end))),plain=new Map();
  for(const j of list){for(const {arm,node} of j.zebras){const other=arm.edge.id+':'+(arm.end==='from'?'to':'from'),free=arm.total-arm.s-(trim.get(other)||0),share=free/(wants.has(other)?2:1),length=Math.min(2.4,share-.4);if(length<1.1)continue;
    const h=arm.hw*AVENUE_INNER-.3,n=Math.floor((h*2+.45)/.9),at=(a,x)=>{const f=frame(arm.pts,a);return {x:round(f.x-f.tz*x),z:round(f.z+f.tx*x)};};
    for(let k=0;k<n;k++){const c=-(n-1)*.45+k*.9;j.crossings.push([at(arm.s+.2,c-.225),at(arm.s+.2,c+.225),at(arm.s+.2+length,c+.225),at(arm.s+.2+length,c-.225)]);}
    // a stop line 0.6 m before it, 0.35 m deep, over the lanes coming in (traffic keeps to the right: the side of
    // the road on the left of one leaving the crossing); where the road has room for it
    const stop=arm.s+.2+length+.6,room=stop+.35+.3<=arm.s+share;
    if(n&&room)j.stops.push([at(stop,-h-.15),at(stop,-.1),at(stop+.35,-.1),at(stop+.35,-h-.15)]);
    // (the centre line runs up to the stop line, or the crossing where there is none)
    if(n)plain.set(arm.edge.id+':'+arm.end,round(room?stop+.35:arm.s+.2+length+.2));}
   delete j.zebras;}
  const result={list,trim,index,plain};junctionCache.set(world,result);return result;
 }
 function inside(points,x,z){let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)hit=!hit;}return hit;}
 // the crossing at a point, if it lies on one
 function junctionAt(world,x,z){for(const j of junctions(world).index.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||[]){if(x<j.box.minX||x>j.box.maxX||z<j.box.minZ||z>j.box.maxZ)continue;if(inside(j.outline,x,z))return j;}return null;}


 // The town's buildings (docs/plans/eduworld-3d-town-blocks-2026-11-26.md): the library's shops, houses, shop-houses and
 // apartments (their front, the +z side, to the road), in rows along each side of a cell a road runs by, as a street
 // would have them. Sizes are the catalog's (game units); view.js draws the model, or a box of that size until it loads.
 const TOWN_MODELS=Object.freeze([
  {id:'model:ew3d-bld-cct-c02-01-a-v1',w:5.28,d:4.47,h:3.33,kind:'shop'},{id:'model:ew3d-bld-cct-c12-01-a-v1',w:5.04,d:4.89,h:3.33,kind:'shop'},
  {id:'model:ew3d-bld-cct-c15-10-a-v1',w:5.36,d:5.44,h:3.33,kind:'shop'},{id:'model:ew3d-bld-cct-c05-06-a-v1',w:4.88,d:4.63,h:3.53,kind:'shop'},
  {id:'model:ew3d-bld-cct-c08-01-a-v1',w:5.2,d:4.68,h:3.33,kind:'shop'},{id:'model:ew3d-bld-cct-c12-01-b-v1',w:5.86,d:5.07,h:5.72,kind:'shop'},
  {id:'model:ew3d-bld-cct-c06-03-b-v1',w:6.04,d:5.33,h:5.72,kind:'shop'},{id:'model:ew3d-bld-cct-c11-01-b-v1',w:6.22,d:4.62,h:5.72,kind:'shop'},
  {id:'model:ew3d-bld-res-urban-detached-001-v1',w:4.36,d:4.32,h:2.88,kind:'house'},{id:'model:ew3d-bld-res-urban-detached-003-v1',w:4.66,d:4.42,h:4.03,kind:'house'},
  {id:'model:ew3d-bld-res-urban-detached-004-v1',w:5.23,d:4.32,h:4.26,kind:'house'},{id:'model:ew3d-bld-res-urban-bungalow-003-v1',w:5,d:4.42,h:2.46,kind:'house'},
  {id:'model:ew3d-bld-res-urban-mews-001-v1',w:5.06,d:3.42,h:4.23,kind:'house'},{id:'model:ew3d-bld-res-urban-houseplex-001-v1',w:5.5,d:5.32,h:4.16,kind:'house'},
  {id:'model:ew3d-bld-res-urban-duplex-002-v1',w:4.86,d:6.51,h:4.23,kind:'house'},{id:'model:ew3d-bld-res-urban-live-work-001-v1',w:4.78,d:5.01,h:4.23,kind:'house'},
  {id:'model:ew3d-bld-res-urban-shophouse-001-v1',w:3.4,d:5.18,h:5.39,kind:'shophouse'},{id:'model:ew3d-bld-res-urban-shophouse-002-v1',w:6.38,d:5.03,h:5.39,kind:'shophouse'},
  {id:'model:ew3d-bld-res-urban-shophouse-004-v1',w:5.08,d:5.53,h:5.39,kind:'shophouse'},{id:'model:ew3d-bld-res-urban-walkup-001-v1',w:6,d:4.97,h:5.39,kind:'apartment'},
  {id:'model:ew3d-bld-res-urban-walkup-004-v1',w:6.1,d:4.97,h:7.04,kind:'apartment'},{id:'model:ew3d-bld-res-urban-gallery-001-v1',w:7.75,d:4.62,h:7.04,kind:'apartment'},
  {id:'model:ew3d-bld-res-urban-slab-003-v1',w:7.9,d:4.72,h:13.64,kind:'apartment'}]);
 // how often each kind stands on a big road (an avenue) and on the others
 const TOWN_MIX={avenue:{shop:.34,shophouse:.2,house:.28,apartment:.18},side:{shop:.18,shophouse:.1,house:.66,apartment:.06}};
 function townLots(world,cx,cz,random,anchors,palette){
  const H=CELL/2,out=[];
  const roadAt=(px,pz)=>{let best=null;for(const e of nearby(world,px,pz)){if(e.type==='bridge'||e.type==='ramp')continue;const d=edgeDistance(px,pz,e),hw=(e.width||6.4)/2;if(d<hw+.6&&(!best||d<best.d))best={d,hw,kind:e.kind||'avenue'};}return best;};
  const onRoad=(px,pz)=>nearby(world,px,pz).some(e=>edgeDistance(px,pz,e)<(e.width||6.4)/2+.25);
  const sides=[[1,0],[-1,0],[0,1],[0,-1]].map(([nx,nz])=>({nx,nz,road:roadAt(cx+nx*H,cz+nz*H)})).filter(side=>side.road);
  for(let i=sides.length-1;i>0;i--){const k=Math.floor(random()*(i+1));[sides[i],sides[k]]=[sides[k],sides[i]];}
  const taken=[],clash=(r)=>taken.some(t=>r.x0<t.x1+.3&&r.x1>t.x0-.3&&r.z0<t.z1+.3&&r.z1>t.z0-.3)||anchors.some(p=>p.x>r.x0-3&&p.x<r.x1+3&&p.z>r.z0-3&&p.z<r.z1+3);
  for(const side of sides){
   const {nx,nz}=side,tx=-nz,tz=nx,front=H-(side.road.hw+.7);
   const opposite=roadAt(cx-nx*H,cz-nz*H),back=opposite?(sides.some(o=>o.nx===-nx&&o.nz===-nz)?.3:-(H-(opposite.hw+.7))):-(H-.5),room=front-back;
   const clear=e=>{const r=roadAt(cx+tx*e*H,cz+tz*e*H);return r?r.hw+.7:.5;};
   let at=-H+clear(-1);const end=H-clear(1),mix=TOWN_MIX[side.road.kind==='avenue'?'avenue':'side'];
   for(let n=0;n<3&&at<end-3;n++){
    let model=null;
    for(let tries=0;tries<8&&!model;tries++){let r=random(),kind='house';for(const [k,v] of Object.entries(mix)){if(r<v){kind=k;break;}r-=v;}const pool=TOWN_MODELS.filter(m=>m.kind===kind&&m.w<=end-at&&m.d<=room);if(pool.length)model=pool[Math.floor(random()*pool.length)];}
    if(!model)break;
    const along=at+model.w/2,x=round(cx+nx*(front-model.d/2)+tx*along),z=round(cz+nz*(front-model.d/2)+tz*along);
    const width=nx?model.d:model.w,depth=nx?model.w:model.d,rect={x0:x-width/2,x1:x+width/2,z0:z-depth/2,z1:z+depth/2};
    const corners=[[rect.x0,rect.z0],[rect.x1,rect.z0],[rect.x0,rect.z1],[rect.x1,rect.z1]];
    if(!clash(rect)&&!corners.some(([px,pz])=>onRoad(px,pz)||!onLand(world,px,pz))&&!onRoad(x,z)){
     taken.push(rect);
     const baseY=Math.max(...corners.map(([px,pz])=>heightAt(world,px,pz)));
     out.push({x,z,width,depth,height:model.h,color:palette[Math.floor(random()*palette.length)],baseY,model:model.id,rotation:round(Math.atan2(nx,nz))});
    }
    at+=model.w+.35+random()*.9;
   }
  }
  return out;
 }
 function walkable(world,x,z,closures=[],currentY=null){
  if(!Number.isFinite(x)||!Number.isFinite(z))return false;
  const surface=roadSurfaceAt(world,x,z,currentY,closures);
  if(surface)return true;
  // (a crossing's curved kerbs (junctions) are drawn but not walked on: they round off the corner of the block,
  // where saved lessons may already have a building whose footprint lessons.js checks is off the road)
  return onLand(world,x,z)&&!inWater(world,x,z)&&!closureCollision(x,z,closures)&&nearby(world,x,z).some(edge=>edgeDistance(x,z,edge)<=edgeHalfRoad(edge));
 }

 function canStep(world,from,to,closures=[]){
  const fromSurface=roadSurfaceAt(world,from.x,from.z,from.y??null,closures);
  const toSurface=roadSurfaceAt(world,to.x,to.z,fromSurface?.height??from.y??null,closures);
  const fromY=fromSurface?.height??from.y??heightAt(world,from.x,from.z);
  const toY=toSurface?.height??heightAt(world,to.x,to.z);
  if(!walkable(world,to.x,to.z,closures,fromY))return false;
  const distance=Math.hypot(to.x-from.x,to.z-from.z);
  return distance<1e-8||Math.abs(toY-fromY)<=distance*MAX_GRADE+.002;
 }

 function path(world,from,to,closures=[]){
  if(!walkable(world,from.x,from.z,closures,from.y??null)||!walkable(world,to.x,to.z,closures,to.y??null))return null;
  const blocked=edge=>{
   if(closed(edge,closures))return true;
   if(edge.type==='bridge'||edge.type==='ramp')return false;
   return world.waterSegments?.has(edge.id)===true;
  };
  const connectors=point=>nearby(world,point.x,point.z).filter(edge=>{
   if(blocked(edge))return false;
   if(edgeDistance(point.x,point.z,edge)>edgeHalfRoad(edge))return false;
   if(Number.isFinite(point.y)){
    const elev=edgeElevation(world,edge,point.x,point.z);
    if(Math.abs(elev-point.y)>1.5)return false;
   }
   return true;
  });
  const starts=connectors(from),ends=connectors(to);if(!starts.length||!ends.length)return null;
  const endIds=new Set(ends.flatMap(e=>[e.from,e.to])),queue=[],parent=new Map();for(const e of starts)for(const id of [e.from,e.to])if(!parent.has(id)){queue.push(id);parent.set(id,null);}
  for(let n=0;n<queue.length;n++){
   const id=queue[n];
   if(endIds.has(id)){
    const route=[];let cursor=id;
    while(cursor!==null){
     const prev=parent.get(cursor);
     const node=world.nodeById.get(cursor);
     if(!prev){route.unshift({x:node.x,y:node.y!==undefined?node.y:heightAt(world,node.x,node.z),z:node.z});break;}
     const edge=prev.edge;
     if(edge&&edge.points&&edge.points.length>2){
      const pts=edge.points;
      if(prev.from===edge.from){for(let k=pts.length-1;k>=1;k--)route.unshift({x:pts[k].x,y:pts[k].y!==undefined?pts[k].y:heightAt(world,pts[k].x,pts[k].z),z:pts[k].z});}
      else{for(let k=0;k<pts.length-1;k++)route.unshift({x:pts[k].x,y:pts[k].y!==undefined?pts[k].y:heightAt(world,pts[k].x,pts[k].z),z:pts[k].z});}
     }else{route.unshift({x:node.x,y:node.y!==undefined?node.y:heightAt(world,node.x,node.z),z:node.z});}
     cursor=prev.from;
    }
    return [from,...route,to].map(p=>({x:p.x,y:p.y!==undefined?p.y:heightAt(world,p.x,p.z),z:p.z}));
   }
   for(const edge of world.adjacency.get(id)||[]){if(blocked(edge))continue;const next=edge.from===id?edge.to:edge.from;if(!parent.has(next)){parent.set(next,{from:id,edge});queue.push(next);}}
  }
  return null;
 }
 // a small random stream of a cell's own: things placed per cell can vary without touching the shared stream
 function cellRandom(seed,i,j){return Core.randomFor(((seed^Math.imul(i+1,73856093)^Math.imul(j+1,19349663))>>>0));}
 function coastProfile(seed,w,h){
  const side=Math.floor(noise(seed+557,.13,.7)*4)%4,alongExtent=(side<2?w:h)*CELL/2,room=Math.max(0,alongExtent-52);
  return {side,base:Math.min(40+(room?noise(seed+559,.3,.3)*room:0),Math.max(40,alongExtent-12))};
 }
 const cache=new Map();
 // options.anchors: the lesson's places ({x,z}). The automatic town keeps a road to each of them.
 // what the automatic town must keep a road under: the lesson's places and closed road pieces
 // (a place inside a building is in its room: no road is drawn to it)
 function anchorsFor(lesson){return [...(lesson?.landmarks||[]).filter(p=>!p.space).map(p=>({x:p.x,z:p.z})),...(lesson?.closures||[]).filter(c=>c?.a&&c?.b).map(c=>({x:(c.a.x+c.b.x)/2,z:(c.a.z+c.b.z)/2}))];}
 function generate(seedValue,input,options={}){
  let gen2=false;
  const anchors=(Array.isArray(options.anchors)?options.anchors:[]).filter(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)).map(p=>({x:p.x,z:p.z}));
  const seed=Core.parseSeed(seedValue),map=normalize(input);gen2=map.generation===2;const cacheKey=seed+':'+JSON.stringify(map)+(anchors.length?':'+JSON.stringify(anchors):''); // (places shape the town's roads and keep buildings away)if(cache.has(cacheKey))return cache.get(cacheKey);
  const {width:w,depth:h}=map,minX=-Math.floor(w/2)*CELL,minZ=-Math.floor(h/2)*CELL,random=Core.randomFor(seed),cells=[],heights=[],phase=random()*Math.PI*2;
  const coast=map.terrain==='coast'?coastProfile(seed,w,h):null,rias=map.terrain==='rias',archipelago=map.terrain==='archipelago'?3+Math.floor(Core.randomFor(seed^0x51ed270b)()*3):0;
  const islands=[];
  if(archipelago){
   islands.push({x:0,z:0,r:34});
   const scattered=Core.randomFor(seed^0x2b992dd5);
   for(let n=1;n<archipelago;n++){
    const angle=scattered()*Math.PI*2,distance=52+scattered()*(Math.min(w,h)*CELL/2-52);
    islands.push({x:Math.round(Math.cos(angle)*distance),z:Math.round(Math.sin(angle)*distance),r:22+scattered()*16});
   }
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const cx=minX+(i+.5)*CELL,cz=minZ+(j+.5)*CELL,nx=(i+.5-w/2)/(w/2),nz=(j+.5-h/2)/(h/2),jitter=(noise(seed+919,i*.32,j*.32)-.5)*.14;let land=true;
   if(map.shape==='island')land=nx*nx+nz*nz<.92+jitter;
   if(map.shape==='peninsula')land=nx*nx/(.4+.55*(nz+1)/2)+nz*nz<1.04+jitter;
   if(map.shape==='bay')land=nx*nx+nz*nz<1.18+jitter&&!(nx>.24&&Math.hypot(nx-.78,nz-.28)<.49+jitter);
   if(archipelago)land=islands.some(island=>Math.hypot(cx-island.x,cz-island.z)<island.r+(noise(seed+733,cx*.06,cz*.06)-.5)*10);
   if(coast){const along=coast.side<2?cx:cz,across=coast.side<2?j:i,threshold=coast.base+(noise(seed+561,across*.37,coast.side*1.3)-.5)*16,keepLow=coast.side===0||coast.side===2;land=land&&(keepLow?along<threshold:along>-threshold);}
   if(rias){const threshold=80+(noise(seed+563,j*.21,.5)*2-1)*44;land=land&&cx<threshold;}
   if(Math.abs(cx)<=30&&Math.abs(cz)<=30)land=true;cells.push(land);
  }
  for(const edit of map.cellEdits)cells[edit.j*w+edit.i]=edit.land;
  const land=(i,j)=>i>=0&&j>=0&&i<w&&j<h&&cells[j*w+i];
  for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
   const nx=i/w,nz=j/h;let value=0;
   if(map.relief==='hills')value=.15+.6*noise(seed+173,nx*3.4,nz*3.4)+.2*noise(seed+903,nx*7,nz*7);
   if(map.relief==='ridge')value=.18+.65*Math.max(0,1-Math.abs(nx-.5-Math.sin(nz*5+phase)*.13)*2)+.12*noise(seed+71,nx*4,nz*4);
   if(map.relief==='terraces')value=Math.floor((.2+.7*noise(seed+37,nx*3,nz*3))*4)/4;
   heights.push(round(.8+map.elevation*value));
  }
  const relax=()=>{for(let pass=0;pass<3;pass++)for(const reverse of [false,true])for(let n=0;n<heights.length;n++){const index=reverse?heights.length-1-n:n,i=index%(w+1),j=Math.floor(index/(w+1));for(const other of [i>0?index-1:-1,i<w?index+1:-1,j>0?index-w-1:-1,j<h?index+w+1:-1])if(other>=0&&heights[index]>heights[other]+5.4)heights[index]=round(heights[other]+5.4);}};
  relax();
  let generatedRiver=null,wadis=null;
  if(map.terrain==='river'){
   const points=presetPolyline(seed,random,w,h,minX,minZ,36);
   generatedRiver={points,width:7};
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const d=polylineDistance(minX+i*CELL,minZ+j*CELL,points);if(d<28){const index=j*(w+1)+i;heights[index]=round(Math.max(.15,heights[index]-4.6*Math.pow(1-d/28,1.5)));}}
   relax();
  }
  if(map.terrain==='arid'){
   const points=presetPolyline(seed,random,w,h,minX,minZ,36);
   wadis=[{points,width:14}];
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const d=polylineDistance(minX+i*CELL,minZ+j*CELL,points);if(d<14){const index=j*(w+1)+i;heights[index]=round(Math.max(.15,heights[index]-2*Math.pow(1-d/14,1.2)));}}
   for(let n=0;n<heights.length;n++){const i=n%(w+1),j=Math.floor(n/(w+1));heights[n]=round(heights[n]+1.3*(noise(seed+811,i*.6,j*.6)-.5)*2);}
   relax();
  }
  if(map.terrain==='glacial'){
   const points=presetPolyline(seed,random,w,h,minX,minZ,42);
   generatedRiver={points,width:3};
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const d=polylineDistance(minX+i*CELL,minZ+j*CELL,points);let delta=0;
    if(d<30)delta-=5*Math.pow(1-d/30,1.5);
    if(d>=14&&d<=30)delta+=1.6*(1-Math.pow((d-22)/8,2));
    if(delta){const index=j*(w+1)+i;heights[index]=round(Math.max(.15,heights[index]+delta));}}
   relax();
  }
  if(map.terrain==='karst'){
   const count=4+Math.floor(random()*3);
   for(let n=0;n<count;n++){
    const angle=random()*Math.PI*2,distance=42+random()*36,r=10+random()*7,x=clamp(Math.round(Math.cos(angle)*distance),minX+12,minX+w*CELL-12),z=clamp(Math.round(Math.sin(angle)*distance),minZ+12,minZ+h*CELL-12);
    for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const d=Math.hypot(minX+i*CELL-x,minZ+j*CELL-z);if(d<r){const index=j*(w+1)+i;heights[index]=round(Math.max(.15,heights[index]-2.2*(1-Math.pow(d/r,2))));}}
   }
   relax();
  }
  if(map.terrain==='volcanic'){
   const spots=[];
   for(let cx=-96;cx<=96;cx+=12)for(let cz=-96;cz<=96;cz+=12)if(Math.hypot(cx,cz)>=66&&cx>=minX+18&&cx<=minX+w*CELL-18&&cz>=minZ+18&&cz<=minZ+h*CELL-18)spots.push({x:cx,z:cz});
   const spot=spots.length?spots[Math.floor(random()*spots.length)]:{x:minX+w*CELL-18,z:minZ+h*CELL-18},radius=44+random()*12,peak=round(radius*.27),crater=radius*.32;
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const d=Math.hypot(minX+i*CELL-spot.x,minZ+j*CELL-spot.z);let rise=d<radius?peak*Math.pow(1-d/radius,1.5):0;
    if(d<crater)rise=peak*Math.pow(1-crater/radius,1.5)-2.6*(1-d/crater);
    if(rise){const index=j*(w+1)+i;heights[index]=round(heights[index]+rise);}}
   relax();
  }
  if(map.terrain==='structural'){
   const points=presetPolyline(seed,random,w,h,minX,minZ,36),band=12;
   for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){const sd=signedPolylineDistance(minX+i*CELL,minZ+j*CELL,points);
    if(sd>-band&&sd<band){const t=(sd+band)/(band*2);heights[j*(w+1)+i]=round(heights[j*(w+1)+i]+6.5*t*t*(3-2*t));}}
   relax();
  }
  if(map.terrain==='icesheet'||map.terrain==='plains'){
   let mean=0;for(const value of heights)mean+=value;mean/=heights.length;
   const factor=map.terrain==='icesheet'?.4:.3;
   for(let n=0;n<heights.length;n++)heights[n]=round(mean+(heights[n]-mean)*factor);
   if(map.terrain==='icesheet')for(let n=0;n<heights.length;n++){const i=n%(w+1),j=Math.floor(n/(w+1));heights[n]=round(heights[n]+.8*(noise(seed+821,i*.5,j*.5)-.5)*2);}
   relax();
  }
  for(const edit of map.heightEdits)heights[edit.j*(w+1)+edit.i]=edit.height;
  let nodes,nodeById,segments=[],adjacency=new Map(),roadIndex=new Map();
  if(map.roadMode==='manual'&&map.roadGraph){
   // a node without y sits on the ground: the same interpolated height its ground segments use
   // (the nearest vertex was up to ~1 unit off, a step students could not walk up onto a ramp/bridge)
   const groundWorld={bounds:{minX,minZ,maxX:minX+w*CELL,maxZ:minZ+h*CELL},terrain:{width:w,depth:h,cellSize:CELL,cells,heights}};
   nodes=map.roadGraph.nodes.map(n=>({id:n.id,x:n.x,z:n.z,y:n.y!==undefined?n.y:round(heightAt(groundWorld,n.x,n.z))}));
   nodeById=new Map(nodes.map(n=>[n.id,n]));
   for(const s of map.roadGraph.segments){
    const fn=nodeById.get(s.from),tn=nodeById.get(s.to);
    if(!fn||!tn)fail('ROAD_SEGMENT_INVALID');
    const a={x:fn.x,z:fn.z,y:fn.y},b={x:tn.x,z:tn.z,y:tn.y};
    const controlPath=[a,...(s.controlPoints||[]),b];let estimate=0;for(let i=0;i+1<controlPath.length;i++)estimate+=Math.hypot(controlPath[i+1].x-controlPath[i].x,controlPath[i+1].z-controlPath[i].z);
    const count=Math.max(12,Math.min(240,Math.ceil(estimate/3)));
    const pts=sampleCurve(a,b,s.controlPoints,count);
    const fromY=s.heightProfile?.fromY??fn.y??0,toY=s.heightProfile?.toY??tn.y??0;
    for(let i=0;i<pts.length;i++){
     const t=i/(pts.length-1);
     pts[i].y=s.type==='bridge'||s.type==='ramp'?round(fromY+(toY-fromY)*t):round(heightAt({bounds:{minX,minZ,maxX:minX+w*CELL,maxZ:minZ+h*CELL},terrain:{width:w,depth:h,cellSize:CELL,cells,heights}},pts[i].x,pts[i].z));
    }
    segments.push({id:s.id,from:s.from,to:s.to,a,b,width:s.width||6.4,points:pts,controlPoints:s.controlPoints||[],type:s.type||'ground',heightProfile:s.heightProfile||null,...(s.kind?{kind:s.kind}:{})});
   }
   for(const n of nodes)adjacency.set(n.id,[]);
   for(const segment of segments){
    adjacency.get(segment.from).push(segment);
    adjacency.get(segment.to).push(segment);
    const minBx=Math.min(...segment.points.map(p=>p.x))-(segment.width||6.4)/2;
    const maxBx=Math.max(...segment.points.map(p=>p.x))+(segment.width||6.4)/2;
    const minBz=Math.min(...segment.points.map(p=>p.z))-(segment.width||6.4)/2;
    const maxBz=Math.max(...segment.points.map(p=>p.z))+(segment.width||6.4)/2;
    for(let bz=Math.floor(minBz/CELL);bz<=Math.floor(maxBz/CELL);bz++)for(let bx=Math.floor(minBx/CELL);bx<=Math.floor(maxBx/CELL);bx++){
     const id=key(bx,bz);if(!roadIndex.has(id))roadIndex.set(id,[]);roadIndex.get(id).push(segment);
    }
   }
  }else{
   const eligible=new Map();for(let j=1;j<h;j++)for(let i=1;i<w;i++)if(land(i-1,j-1)&&land(i,j-1)&&land(i-1,j)&&land(i,j)){const x=minX+i*CELL,z=minZ+j*CELL;eligible.set(key(x,z),{id:key(x,z),x,z,y:heights[j*(w+1)+i]});}
   const spawn=eligible.get('0,0');if(!spawn)fail('MAP_SPAWN_REMOVED');
   nodes=[];const seen=new Set([spawn.id]),queue=[spawn],pieceOf=new Map();
   const spread=(start,piece)=>{const q=[start];for(let n=0;n<q.length;n++){const node=q[n];nodes.push(node);pieceOf.set(node.id,piece);for(const [dx,dz]of [[CELL,0],[0,CELL],[-CELL,0],[0,-CELL]]){const next=eligible.get(key(node.x+dx,node.z+dz));if(next&&!seen.has(next.id)){seen.add(next.id);q.push(next);}}}};
   spread(spawn,0);
   // generation 2: land pieces not joined to the start by land (islands) get roads too, and a bridge (below)
   if(gen2){let piece=1;for(const node of eligible.values())if(!seen.has(node.id)){seen.add(node.id);spread(node,piece++);}}
   nodeById=new Map(nodes.map(n=>[n.id,n]));const candidates=[];const riverClear=point=>!generatedRiver||polylineDistance(point.x,point.z,generatedRiver.points)>generatedRiver.width/2+1.5;
   for(const node of nodes)for(const [dx,dz]of [[CELL,0],[0,CELL]]){const other=nodeById.get(key(node.x+dx,node.z+dz));if(other&&[0,1/6,2/6,3/6,4/6,5/6,1].every(t=>riverClear({x:node.x+(other.x-node.x)*t,z:node.z+(other.z-node.z)*t})))candidates.push({id:edgeKey(node,other),from:node.id,to:other.id,a:{x:node.x,z:node.z},b:{x:other.x,z:other.z},width:6.4});}
   // generation 2: each island's roads join the start's network by one bridge, from its nearest road point,
   // if the bridge is not too long and not too steep
   const bridgeIslands=()=>{
    if(!gen2)return;
    const used=new Set();for(const edge of selected.values()){used.add(edge.from);used.add(edge.to);}
    const main=[...used].filter(id=>pieceOf.get(id)===0).map(id=>nodeById.get(id));
    const pieces=new Map();for(const id of used){const piece=pieceOf.get(id);if(piece>0){if(!pieces.has(piece))pieces.set(piece,[]);pieces.get(piece).push(nodeById.get(id));}}
    // (the deck runs straight between its two ends: it must not go into the ground on the way, as a road
    // drawn by hand may not either, so the nearest pair that clears the ground is taken)
    const ground={bounds:{minX,minZ,maxX:minX+w*CELL,maxZ:minZ+h*CELL},terrain:{width:w,depth:h,cellSize:CELL,cells,heights}};
    const clears=(a,b,d)=>{const steps=Math.ceil(d/2);for(let k=1;k<steps;k++){const t=k/steps;if(a.y+(b.y-a.y)*t<heightAt(ground,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t)-.05)return false;}return true;};
    for(const island of pieces.values()){
     const pairs=[];for(const a of main)for(const b of island){const d=Math.hypot(a.x-b.x,a.z-b.z);if(d<=120&&Math.abs(a.y-b.y)/d<=MAX_GRADE)pairs.push({a,b,d});}
     pairs.sort((p,q)=>p.d-q.d||(p.a.id+p.b.id<q.a.id+q.b.id?-1:1));
     const best=pairs.find(p=>clears(p.a,p.b,p.d));
     if(!best)continue;
     const bridge={id:'bridge:'+edgeKey(best.a,best.b),from:best.a.id,to:best.b.id,a:{x:best.a.x,z:best.a.z},b:{x:best.b.x,z:best.b.z},width:6.4,type:'bridge'};
     add(bridge);
    }
   };
   const selected=new Map(),union=new Map(nodes.map(n=>[n.id,n.id])),find=id=>{let current=id;while(union.get(current)!==current)current=union.get(current);while(union.get(id)!==id){const next=union.get(id);union.set(id,current);id=next;}return current;},add=edge=>{selected.set(edge.id,edge);const a=find(edge.from),b=find(edge.to);if(a!==b)union.set(a,b);};
   for(const edge of candidates)if([edge.a,edge.b].every(p=>Math.abs(p.x)<=24&&Math.abs(p.z)<=24))add(edge);
   if(map.layout==='town'){
    // Big blocks: streets on every third grid line (36 units) both ways, plus the plaza above and
    // the road under each lesson place and closure. The lines are the ones the earlier, denser town
    // always had, so places, closures and models made on it stay valid. Every street piece the coast
    // or a river cuts off is joined back by the shortest way, or dropped when it cannot be reached.
    const onLine=v=>Math.abs(Math.round(v/CELL))%3===0;
    for(const edge of candidates){const horizontal=edge.a.z===edge.b.z;if(horizontal?onLine(edge.a.z):onLine(edge.a.x))add(edge);}
    for(const p of anchors){let best=null;for(const edge of candidates){const d=pointDistance(p.x,p.z,edge.a,edge.b).distance;if(d<=CELL/2+.01&&(!best||d<best.d))best={edge,d};}if(best)add(best.edge);}
    bridgeIslands();
    const links=new Map(nodes.map(n=>[n.id,[]]));for(const edge of candidates){links.get(edge.from).push(edge);links.get(edge.to).push(edge);}
    const used=()=>{const ids=new Set();for(const edge of selected.values()){ids.add(edge.from);ids.add(edge.to);}return ids;};
    for(let guard=0;guard<64;guard++){
     const main=find(spawn.id),loose=[...used()].filter(id=>find(id)!==main);if(!loose.length)break;
     // shortest candidate path from the spawn's network to the nearest loose piece
     const parent=new Map(),queue=[];for(const id of used())if(find(id)===main){parent.set(id,null);queue.push(id);}
     let hit=null;for(let n=0;n<queue.length&&!hit;n++){for(const edge of links.get(queue[n])){const other=edge.from===queue[n]?edge.to:edge.from;if(parent.has(other))continue;parent.set(other,{from:queue[n],edge});if(loose.includes(other)){hit=other;break;}queue.push(other);}}
     if(!hit)break;
     for(let id=hit;parent.get(id);id=parent.get(id).from)add(parent.get(id).edge);
    }
    const main=find(spawn.id);for(const [id,edge]of selected)if(find(edge.from)!==main)selected.delete(id);
    const kept=used();nodes=nodes.filter(n=>kept.has(n.id));nodeById=new Map(nodes.map(n=>[n.id,n]));
   }else{
    const ranked=candidates.map(edge=>({edge,rank:random()})).sort((a,b)=>a.rank-b.rank);for(const {edge}of ranked)if(find(edge.from)!==find(edge.to))add(edge);
    // (generation 2 loops: the earlier "ring" took 70% of every piece outside the middle square, which is
    // most of the map and made the densest maze of the three. Now: 8% extra pieces, plus whole square
    // rings on the lattice lines at about .28 and .44 of the way from the middle to the edge, so the loops
    // are big and few.)
    const ringAt=r=>Math.max(CELL,Math.round(Math.min(w,h)*CELL*r/CELL)*CELL),rings=gen2?[ringAt(.14),ringAt(.22)]:[],onRing=p=>rings.includes(Math.max(Math.abs(p.x),Math.abs(p.z)));
    for(const edge of candidates){const ring=Math.max(Math.abs(edge.a.x),Math.abs(edge.a.z));const chance=map.layout==='branches'?.055:gen2?.08:.20;if(gen2&&map.layout==='loops'){if(random()<chance||(onRing(edge.a)&&onRing(edge.b)&&Math.max(Math.abs(edge.a.x),Math.abs(edge.a.z))===Math.max(Math.abs(edge.b.x),Math.abs(edge.b.z))))add(edge);continue;}if(random()<chance||(map.layout==='loops'&&ring>=Math.min(w,h)*CELL*.28&&random()<.7))add(edge);}
    if(gen2){
     // generation 2: a dead end goes on by one more piece to a road already there, which makes a loop:
     // every dead end on loops, about half of them on branches (which should still branch off)
     const degree=new Map();for(const edge of selected.values()){degree.set(edge.from,(degree.get(edge.from)||0)+1);degree.set(edge.to,(degree.get(edge.to)||0)+1);}
     const touches=new Map(nodes.map(n=>[n.id,[]]));for(const edge of candidates){touches.get(edge.from).push(edge);touches.get(edge.to).push(edge);}
     for(const id of [...degree.keys()].sort()){if(degree.get(id)!==1||(map.layout==='branches'&&random()<.5))continue;const on=touches.get(id).find(edge=>!selected.has(edge.id)&&(degree.get(edge.from===id?edge.to:edge.from)||0)>0);if(on){add(on);degree.set(on.from,(degree.get(on.from)||0)+1);degree.set(on.to,(degree.get(on.to)||0)+1);}}
    }
    bridgeIslands();
    if(gen2){
     // an island no bridge could reach keeps no roads: nobody could walk to them
     const main=find(spawn.id);for(const [id,edge]of selected)if(find(edge.from)!==main)selected.delete(id);
     const kept=new Set();for(const edge of selected.values()){kept.add(edge.from);kept.add(edge.to);}kept.add(spawn.id);
     nodes=nodes.filter(n=>pieceOf.get(n.id)===0||kept.has(n.id));nodeById=new Map(nodes.map(n=>[n.id,n]));
    }
   }
   segments=[...selected.values()].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
   if(map.roads)segments=styleRoads(segments,nodes,spawn,anchors,map.roads);
   adjacency=new Map(nodes.map(n=>[n.id,[]]));
   for(const segment of segments){const m=Math.max(3.2,(segment.width||6.4)/2);adjacency.get(segment.from).push(segment);adjacency.get(segment.to).push(segment);for(let bz=Math.floor((Math.min(segment.a.z,segment.b.z)-m)/CELL);bz<=Math.floor((Math.max(segment.a.z,segment.b.z)+m)/CELL);bz++)for(let bx=Math.floor((Math.min(segment.a.x,segment.b.x)-m)/CELL);bx<=Math.floor((Math.max(segment.a.x,segment.b.x)+m)/CELL);bx++){const id=key(bx,bz);if(!roadIndex.has(id))roadIndex.set(id,[]);roadIndex.get(id).push(segment);}}
  }
  const world={seed,generatorVersion:VERSION,map,bounds:{minX,minZ,maxX:minX+w*CELL,maxZ:minZ+h*CELL},terrain:{width:w,depth:h,cellSize:CELL,cells,heights},nodes,segments,nodeById,adjacency,roadIndex,spawn:{x:0,z:0},buildings:[],trees:[]};
  if(wadis)world.wadis=wadis;
  if(generatedRiver){world.generatedRiver=generatedRiver;world.water={rivers:[{generated:true,points:generatedRiver.points,width:generatedRiver.width}],lakes:[]};}
  if(map.roadMode==='manual'&&map.roadGraph){
   for(const node of nodes){
    if(node.y===undefined||node.y<=heightAt(world,node.x,node.z)+.25){
     if(!onLand(world,node.x,node.z))fail('ROAD_NODE_OFF_LAND');
     if(inWater(world,node.x,node.z))fail('ROAD_NODE_IN_WATER');
    }
   }
   for(const edge of segments){
    const isBridge=edge.type==='bridge'||edge.type==='ramp';
    const pts=edge.points;
    for(let n=0;n<pts.length;n++){
     const p=pts[n];
     if(!isBridge){
      if(!onLand(world,p.x,p.z))fail('ROAD_SEGMENT_OFF_LAND');
      if(inWater(world,p.x,p.z))fail('ROAD_SEGMENT_IN_WATER');
     }else{
      if(p.x<minX||p.x>minX+w*CELL||p.z<minZ||p.z>minZ+h*CELL)fail('ROAD_SEGMENT_OFF_LAND');
      const groundH=heightAt(world,p.x,p.z);
      if(p.y<groundH-.08)fail('ROAD_TOO_STEEP');
     }
     if(n>0){
      const prev=pts[n-1],step=Math.hypot(p.x-prev.x,p.z-prev.z);
      const dy=Math.abs((p.y!==undefined?p.y:heightAt(world,p.x,p.z))-(prev.y!==undefined?prev.y:heightAt(world,prev.x,prev.z)));
      if(step>1e-4&&dy/step>MAX_GRADE+.002)fail('MAP_ROAD_TOO_STEEP');
     }
    }
   }
  }else{
   for(const edge of segments){if(edge.type==='bridge'){const fn=nodeById.get(edge.from),tn=nodeById.get(edge.to);if(Math.abs(tn.y-fn.y)/Math.hypot(tn.x-fn.x,tn.z-fn.z)>MAX_GRADE+.001)fail('MAP_ROAD_TOO_STEEP');continue;}const samples=12;for(let n=0;n<samples;n++){const a={x:edge.a.x+(edge.b.x-edge.a.x)*n/samples,z:edge.a.z+(edge.b.z-edge.a.z)*n/samples},b={x:edge.a.x+(edge.b.x-edge.a.x)*(n+1)/samples,z:edge.a.z+(edge.b.z-edge.a.z)*(n+1)/samples};if(Math.abs(heightAt(world,b.x,b.z)-heightAt(world,a.x,a.z))>MAX_GRADE+.001)fail('MAP_ROAD_TOO_STEEP');}}
  }
  const palette=[0xc69780,0xc5b17c,0x91ada0,0xb0a2bd,0xd3a27a,0x95a9b9,0xb4b69a],treeCells=[],sharedRandom=random;
  const isNature = map.buildMode === 'nature';
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(cells[j*w+i]){
   // generation 2: each cell draws from its own stream, so a road changed elsewhere moves no building or tree
   const random=gen2?cellRandom(seed^0x5bd1e995,i,j):sharedRandom;
   const x=minX+(i+.5)*CELL,z=minZ+(j+.5)*CELL;if(!gen2&&((x===6&&z===-18)||(x===-18&&z===-18)||(x===-6&&z===6)))continue;
   const adjacent=nearby(world,x,z).some(edge=>pointDistance(x,z,edge.a,edge.b).distance<7),density=map.layout==='branches'?.5:.9;
   // (the draws the one building of a cell used to take, so the cell's tree stays as it was in saved lessons)
   if(adjacent&&random()<(map.layout==='branches'?.36:.68)){random();random();random();random();}
   // a row of the library's buildings along each side of the cell a road runs by (townLots), from a stream of its own
   const lots=cellRandom(seed^0x2c1b3c6d,i,j);
   if(adjacent&&!isNature&&lots()<density)for(const b of townLots(world,x,z,lots,anchors,palette))world.buildings.push(b);
   if(random()<.40){
     // (the id keeps the old fixed spot, so trees a teacher removed stay removed; the tree itself moves, below)
     const treeId='tree_'+Math.round((x+2.4)*10)+'_'+Math.round((z-2.4)*10);
     const treeScale=.65+random()*.25;
     treeCells.push({i,j,x,z,id:treeId,scale:treeScale});
   }
  }
  // Trees: a spot of their own in the cell (from the cell's own hash, not the shared random stream, so nothing
  // else moves), clear of the roads and of the buildings; a cell with no clear spot has no tree.
  for(const cell of treeCells){
   const spot=cellRandom(seed,cell.i,cell.j);
   for(let k=0;k<6;k++){
    const tx=round(cell.x+(spot()-.5)*9),tz=round(cell.z+(spot()-.5)*9);
    if(!onLand(world,tx,tz)||nearby(world,tx,tz).some(edge=>edgeDistance(tx,tz,edge)<edgeHalfRoad(edge)+1.3))continue;
    if(world.buildings.some(b=>Math.abs(tx-b.x)<b.width/2+1&&Math.abs(tz-b.z)<b.depth/2+1))continue;
    world.trees.push({id:cell.id,x:tx,z:tz,baseY:heightAt(world,tx,tz),scale:cell.scale,color:0x789968});break;
   }
  }
  if(isNature){
   world.buildings=[];
   if(map.roadMode!=='manual'){
     world.segments=[];
     world.nodes=[];
     world.adjacency=new Map();
     world.roadIndex=new Map();
   }
  }
  const hashMap={...map};
  if(map.terrain==='standard')delete hashMap.terrain;
  if(map.roadMode==='auto')delete hashMap.roadMode;if(map.buildMode==='town'||!map.buildMode)delete hashMap.buildMode;
  world.terrainHash=Core.fingerprint({seed,map:hashMap,cells,heights,roads:segments});world.fingerprint=world.terrainHash;if(cache.size>=20)cache.delete(cache.keys().next().value);cache.set(cacheKey,world);return world;
 }
 return Object.freeze({VERSION,ROAD_LIMITS,ROAD_KINDS,ROAD_WIDTH,AUTO_WIDTH,anchorsFor,CELL,HALF_ROAD,MAX_GRADE,SHAPES,RELIEFS,LAYOUTS,TERRAINS,defaults,normalize,normalizeRoadGraph,normalizeRoadGraphV2,sampleCurve,edgeDistance,edgeHalfRoad,generate,heightAt,onLand,walkable,canStep,path,pointDistance,polylineDistance,signedPolylineDistance,distanceToWater,attachWater,attachSeafloor,seafloorDepthAt,inWater,braidedRivers,groundStyle,edgeKey,closureCollision,roadSurfaceAt,edgeElevation,junctions,junctionAt,TOWN_MODELS});
});
