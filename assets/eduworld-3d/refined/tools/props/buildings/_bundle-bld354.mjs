import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld354-art.mjs';

const rgba = (c, scale=1) => [...c.map(v=>v/255*scale),1];
const soft = {seg:1,res:8};

// The two measured C14 originals share this plan; B adds a third floor and a flat roof.
function form(row) {
  const B=row.h>4, bw=row.w-.5, bd=row.d-1.25, cz=-.375;
  return {B,bw,bd,cz,left:-bw/2,right:bw/2,front:cz+bd/2,back:cz-bd/2,
    top:B?4.48:2.98, floors:B?3:2, canopyW:bw*.6, roofD:row.d-.75};
}
function local(x,y,z,angle,make) {
  const start=allParts().length;
  make();
  for(const p of allParts().slice(start)) transform(p,{rotY:angle,move:[x,y,z]});
}
function label(material,rect,x,y,z,w,h,facing='+z',tw=256,th=256) {
  const p=decal(material,x,y,z,w,h,facing),[u,v,rw,rh]=rect;
  p.uvs=[u/tw,(v+rh)/th,(u+rw)/tw,(v+rh)/th,(u+rw)/tw,v/th,u/tw,v/th];
  return p;
}
function face(material,vertices) {
  const a=vertices[1].map((v,k)=>v-vertices[0][k]),b=vertices[2].map((v,k)=>v-vertices[0][k]);
  let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const length=Math.hypot(...n); n=n.map(v=>v/length);
  const indices=[];
  for(let i=1;i<vertices.length-1;i++) indices.push(0,i,i+1);
  allParts().push({material,positions:vertices.flat(),normals:vertices.flatMap(()=>n),
    uvs:vertices.flatMap(p=>[p[0],p[2]+p[1]]),indices,
    box:{min:[0,1,2].map(k=>Math.min(...vertices.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...vertices.map(p=>p[k])))}});
}
function hipRoof(M,f,row) {
  const hw=row.w/2,hd=f.roofD/2,e=f.top,z=f.cz;
  const fl=[-hw,e,z+hd],fr=[hw,e,z+hd],bl=[-hw,e,z-hd],br=[hw,e,z-hd];
  const rl=[-hw/2,row.h,z],rr=[hw/2,row.h,z];
  face(M.roof,[fl,fr,rr,rl]);face(M.roof,[br,bl,rl,rr]);
  face(M.roof,[bl,fl,rl]);face(M.roof,[fr,br,rr]);
  for(const s of [-1,1]) {
    box(M.roof,0,e,f.cz+s*(hd-.025),row.w,.12,.05);
    box(M.roof,s*(hw-.025),e,f.cz,.05,.12,f.roofD-.1);
  }
  box(M.roof,0,row.h-.014,f.cz,hw,.028,.055);
  const vz=f.cz-.95,vy=e+(row.h-e)*(1-.95/hd);
  cylinder(M.pipe,.85,vy+.06,vz,.065,.2,{seg:8,res:8});
  cylinder(M.roof,.85,vy+.17,vz,.11,.04,{seg:8,res:8});
}
function terrace(M,f,row) {
  box(M.roof,0,4.545,f.cz,f.bw+.4,.13,f.bd+.4);
  for(const s of [-1,1]) {
    box(M.wall,s*(f.bw/2+.2),4.62,f.cz,.1,.28,f.bd+.4);
    box(M.wall,0,4.62,f.cz+s*(f.bd/2+.2),f.bw+.4,.28,.1);
  }
  // The source's low, wide rooftop AC establishes the exact 5.2 m height.
  const x=.3*f.bw,z=f.cz-.2*f.bd;
  for(const s of [-1,1]) box(M.dark,x+s*.3,4.655,z,.07,.09,.49);
  roundedBox(M.trim,x,4.95,z,.9,.5,.585,.018,soft);
  box(M.dark,x,4.95,z+.299,.75,.37,.018);
  for(let i=0;i<5;i++) box(M.pipe,x,4.797+i*.078,z+.313,.72,.027,.018);
  cylinder(M.dark,x+.459,4.95,z,.164,.018,{axis:'x',seg:12,res:8});
  cylinder(M.pipe,x+.472,4.95,z,.055,.015,{axis:'x',seg:8,res:8});
  for(const dz of [-.1,0,.1]) box(M.trim,x+.48,4.95,z+dz,.014,.28,.018);
}
function pane(M,x,y,z,w,h,angle,display=false,alternate=false) {
  local(x,y,z,angle,()=>{
    // Rails, mullions, and the jade pane retain the source cross sections.
    box(M.glass,0,0,.077,w-.13,h-.13,.036);
    for(const s of [-1,1]) {
      box(M.trim,s*(w/2-.0325),0,.03,.065,h,.075);
      box(M.trim,0,s*(h/2-.0325),.03,w-.13,.065,.075);
    }
    if(display) {
      label(M.art,[alternate?128:0,0,128,176],-.13,-.055,.101,.2,.29);
      label(M.art,[0,176,256,80],.135,-.23,.102,.21,.09);
    } else {
      for(const s of [-1,1]) box(M.curtain,s*(w/2-.115),.005,.101,.055,h-.17,.01);
      box(M.pot,w*.2,-h/2+.14,.103,.115,.12,.015);
      box(M.leaf,w*.2,-h/2+.25,.105,.09,.13,.016);
    }
    box(M.trim,0,0,.119,.035,h-.13,.024);
    box(M.trim,0,-.0475,.119,w-.13,.035,.024);
    box(M.trim,0,-h/2-.005,.09,w+.09,.07,.19);
  });
}
function entrance(M,f,row) {
  const {x,z,nx,nz}=row.entrance;
  if(nx!==0||nz!==1) throw Error('C14 entrance must face +z');
  const depth=z-f.front;
  for(const s of [-1,1]) {
    box(M.wall,x+s*.405,.94,f.front+depth/2,.07,1.52,depth);
    box(M.trim,x+s*.405,.94,z-.04,.07,1.52,.08);
  }
  box(M.trim,x,1.665,z-.04,.88,.07,.08);
  // Front face of the door leaf is the catalog entrance plane.
  box(M.door,x,.88,z-.03,.72,1.4,.06);
  for(const dx of [-.216,0,.216]) box(M.brass,x+dx,.88,z+.009,.018,1.2,.012);
  for(const dx of [-.13,.13]) box(M.glass,x+dx,1.22,z+.008,.16,.29,.016);
  box(M.brass,x+.25,.91,z+.037,.027,.2,.026);
  for(const yy of [.83,.99]) box(M.brass,x+.25,yy,z+.016,.027,.021,.052);
  box(M.stone,x,.04,z+.04,.9,.08,.28);
  box(M.stone,x,.1,z+.16,.9,.08,.28);
  box(M.trim,x,.155,z-.008,.78,.03,.12);
  box(M.dark,x,.143,z+.12,.66,.006,.17);
  label(M.labels,[0,40,256,40],x-.045,.58,z+.016,.47,.075);
  const lx=x+.57;
  box(M.dark,lx,1.62,f.front+.065,.13,.19,.13);
  box(M.lamp,lx,1.62,f.front+.139,.09,.13,.018);
  box(M.dark,lx,1.73,f.front+.08,.18,.03,.17);
  box(M.accent,x-.58,1.65,f.front+.018,.31,.13,.036);
  label(M.labels,[f.B?128:0,0,128,40],x-.58,1.65,f.front+.042,.29,.105);
}
function canopy(M,f) {
  box(M.canopy,0,2.165,f.front+.5,f.canopyW,.13,1);
  // Small cream edge stripes leave the original olive slab fully intact.
  box(M.canopy,0,2.085,f.front+.984,f.canopyW,.04,.02);
  const stripes=Math.floor(f.canopyW/.26);
  for(let i=0;i<stripes;i+=2) box(M.trim,-f.canopyW/2+(i+.5)*f.canopyW/stripes,2.081,f.front+.997,.075,.032,.006);
  // Standing sign keeps its measured place, with lettering above the canopy.
  box(M.door,0,2.225,f.front+.1,1.8,.75,.09);
  label(M.sign,[0,f.B?128:0,512,128],0,2.43,f.front+.151,1.7,.31,'+z',512,256);
  label(M.labels,[0,212,256,44],0,1.985,f.front+.151,1.5,.13);
  for(const s of [-1,1]) {
    // Brackets physically connect the original slab to the wall.
    box(M.dark,s*(f.canopyW/2-.2),2.015,f.front+.14,.045,.17,.28);
    const p=box(M.dark,0,0,0,.04,.04,.45);
    transform(p,{rotX:-27,move:[s*(f.canopyW/2-.2),2.04,f.front+.25]});
  }
}
function plant(M,x,z,size=1) {
  cylinder(M.pot,x,.12*size,z,.13*size,.24*size,{seg:8,res:8});
  cylinder(M.trim,x,.235*size,z,.143*size,.035*size,{seg:8,res:8});
  box(M.wood,x,.36*size,z,.023,.27*size,.023);
  for(let i=0;i<3;i++) {
    const a=i*2.4;
    roundedBox(i%2?M.leaf:M.leafLight,x+Math.cos(a)*.065*size,(.4+i%2*.1)*size,z+Math.sin(a)*.065*size,.2*size,.17*size,.15*size,.04*size,soft);
  }
}
function bench(M,x,z,w) {
  for(const s of [-1,1]) {
    box(M.dark,x+s*w*.35,.18,z,.05,.36,.28);
    box(M.dark,x+s*w*.35,.51,z-.115,.035,.43,.035);
  }
  for(let i=0;i<3;i++) box(M.wood,x,.385,z-.1+i*.095,w,.05,.08);
  for(let i=0;i<2;i++) box(M.wood,x,.57+i*.1,z-.115,w,.075,.035);
}
function street(M,f) {
  plant(M,-.72,f.front+.3,.95);
  plant(M,f.bw*.43,f.front+.28,.85);
  bench(M,f.bw*.3,f.front+.31,.96);
  const x=-f.bw*.31,z=f.front+.53;
  for(const dx of [-.24,.24]) {
    const p=box(M.wood,x+dx,.38,z,.04,.76,.04);
    transform(p,{rotX:-9,about:[x+dx,.38,z]});
    const back=box(M.wood,x+dx,.38,z-.18,.04,.76,.04);
    transform(back,{rotX:9,about:[x+dx,.38,z-.18]});
  }
  box(M.accent,x,.48,z+.045,.51,.56,.05);
  label(M.art,[f.B?128:0,0,128,176],x,.48,z+.076,.45,.5);
  box(M.accent,x,.82,z+.045,.54,.15,.05);
  label(M.labels,[0,80,256,56],x,.82,z+.077,.5,.13);
  // A wheeled sample suitcase connects the travel displays to the pavement.
  const lx=-1.075,lz=f.front+.39;
  roundedBox(M.luggage,lx,.255,lz,.27,.35,.18,.023,soft);
  for(const s of [-1,1]) {
    cylinder(M.dark,lx+s*.095,.04,lz,.04,.028,{axis:'x',seg:6,res:8});
    box(M.trim,lx+s*.062,.465,lz,.018,.07,.023);
    box(M.brass,lx+s*.077,.255,lz+.096,.018,.3,.012);
  }
  box(M.dark,lx,.5,lz,.15,.025,.032);
}
function utilities(M,f) {
  for(const sx of [-1,1]) {
    const x=sx*(f.bw/2-.12),z=f.back-.07;
    cylinder(M.pipe,x,(f.top+.16)/2,z,.029,f.top-.16,{seg:8,res:8});
    for(let y=.45;y<f.top;y+=1.2) box(M.dark,x,y,f.back-.036,.075,.035,.072);
    cylinder(M.pipe,x,.16,z-.025,.029,.1,{axis:'z',seg:8,res:8});
  }
  local(f.right,1.86,f.cz,90,()=>{
    for(const s of [-1,1]) box(M.dark,s*.23,-.225,.1,.045,.035,.2);
    roundedBox(M.trim,0,0,.12,.67,.4,.21,.02,soft);
    cylinder(M.dark,-.12,0,.235,.142,.018,{axis:'z',seg:12,res:8});
    cylinder(M.pipe,-.12,0,.24,.055,.014,{axis:'z',seg:8,res:8});
    for(let i=0;i<5;i++) box(M.pipe,.205,-.13+i*.065,.235,.135,.021,.018);
    box(M.trim,.29,-.3,.035,.04,.4,.07);
  });
  // Compact service door, between the original pair of rear windows.
  const z=f.back;
  box(M.door,0,.93,z-.038,.64,1.5,.076);
  for(const s of [-1,1]) box(M.trim,s*.355,.94,z-.033,.07,1.6,.066);
  box(M.trim,0,1.705,z-.033,.78,.07,.066);
  for(let i=0;i<3;i++) box(M.pipe,0,1.31+i*.07,z-.084,.4,.025,.016);
  box(M.brass,-.23,.93,z-.096,.03,.17,.035);
  box(M.stone,0,.04,z-.12,.84,.08,.24);
  box(M.trim,0,.13,z-.07,.72,.1,.14);
  label(M.labels,[0,136,256,36],0,1.9,z-.008,.64,.12,'-z');
  box(M.dark,.53,1.8,z-.055,.12,.18,.11);
  box(M.lamp,.53,1.8,z-.119,.08,.12,.018);
  box(M.dark,.53,1.905,z-.07,.17,.03,.15);
  for(let i=0;i<2;i++) {
    const x=.65+i*.36;
    box(i?M.accent:M.leaf,x,.22,z-.12,.29,.44,.2);
    box(M.dark,x,.46,z-.12,.315,.04,.22);
    label(M.labels,[i*128,172,128,40],x,.28,z-.226,.23,.08,'-z');
  }
  box(M.accent,-f.bw*.38,.66,z-.058,.27,.3,.116);
  box(M.dark,-f.bw*.38,.7,z-.123,.18,.018,.014);
}
export default async function make(row) {
  const f=form(row),materials=[],M={};
  const add=(name,color,extra={})=>M[name]=materials.push({name,color,...extra})-1;
  add('wall',f.B?[.96,.885,.70,1]:[.94,.86,.68,1]);
  add('trim',[.94731,.87137,.70838,1]);
  add('roof',[.12214,.17789,.20156,1]);
  add('canopy',[.28315,.36625,.18116,1]);
  add('door',[.13843,.26225,.22697,1]);
  add('glass',[.3467,.62396,.55834,1]);
  add('stone',[.57758,.521,.41254,1]);
  add('accent',f.B?[.12,.29,.4,1]:[.16,.35,.24,1]);
  add('curtain',rgba(f.B?P.sky:P.peach));
  add('brass',[.61721,.40198,.16513,1]);
  add('dark',rgba(P.charcoal,.42));add('pipe',rgba(P.teal,.56));
  add('pot',rgba(f.B?P.clay:P.peach,.85));add('leaf',rgba(P.sage,.43));add('leafLight',rgba(P.mint,.61));
  add('luggage',rgba(f.B?P.sky:P.clay,.88));
  add('lamp',rgba(P.butter));
  add('sign',[1,1,1,1],{texture:0});add('labels',[1,1,1,1],{texture:1});
  add('art',[1,1,1,1],{texture:2});add('wood',[1,1,1,1],{texture:3});
  box(M.stone,0,.1,f.cz,f.bw+.15,.16,f.bd+.15);
  box(M.wall,0,(f.top+.18)/2,f.cz,f.bw,f.top-.18,f.bd);
  if(f.B) terrace(M,f,row); else hipRoof(M,f,row);
  const floorH=(f.top-.18)/f.floors;
  for(let floor=0;floor<f.floors;floor++) {
    const frontH=floorH/2+.13,frontY=.795+floorH/4+floor*floorH;
    for(const s of [-1,1]) {
      pane(M,s*f.bw*.28,frontY,f.front,.77,frontH,0,floor===0,s>0);
      for(const side of [-1,1]) pane(M,side*f.bw/2,1.145+floor*floorH,f.cz+s*f.bd*.27,.73,.83,side*90,floor===0&&s>0,side>0);
    }
  }
  for(const s of [-1,1]) pane(M,s*f.bw*.25,1.22,f.back,.73,.78,180);
  entrance(M,f,row);canopy(M,f);street(M,f);utilities(M,f);
  return {materials,textures:await bundleTextures(),bake:{strength:.15}};
}
