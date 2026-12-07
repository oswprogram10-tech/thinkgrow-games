// T08 automobile glazing workshops: retain the measured open three-bay shell,
// A's transverse low gable and B's elliptical barrel roof and right office.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { LABELS, bundleTextures } from './_bundle-bld215-textures.mjs';

const soft={seg:1,res:20};
const linear=c=>[...c.map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4}),1];
function label(m,key,x,y,z,w,h,facing='+z') {
  const p=decal(m,x,y,z,w,h,facing),[u,v,uw,vh]=LABELS[key];
  p.uvs=p.uvs.map((q,i)=>(i%2?v+q*vh:u+q*uw)/256);return p;
}
function local(x,z,rotY,fn) {
  const start=allParts().length;fn();
  for(const p of allParts().slice(start))transform(p,{rotY,move:[x,0,z]});
}
function face(material,points) {
  if(points.length>3&&points[0].every((v,k)=>v===points.at(-1)[k]))points=points.slice(0,-1);
  const a=points[1].map((v,k)=>v-points[0][k]),b=points[2].map((v,k)=>v-points[0][k]);
  const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=Math.hypot(...cross);
  const p={material,positions:points.flat(),normals:points.flatMap(()=>cross.map(v=>v/len)),
    uvs:points.flatMap(q=>[q[0],q[2]+q[1]]),indices:points.length===3?[0,1,2]:[0,1,2,0,2,3],
    box:{min:[0,1,2].map(k=>Math.min(...points.map(q=>q[k]))),max:[0,1,2].map(k=>Math.max(...points.map(q=>q[k])))}};
  allParts().push(p);return p;
}
function segment(m,a,b,width=.035,depth=width) {
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz);
  const p=box(m,0,0,0,width,len,depth);
  const rotX=Math.atan2(dz,Math.hypot(dx,dy))*180/Math.PI,rotZ=-Math.atan2(dx,dy)*180/Math.PI;
  transform(p,{rotX,rotZ,move:a.map((v,k)=>(v+b[k])/2)});return p;
}

function gable(m,g) {
  const x=g.W/2,z0=-3.746,z1=3.654,zc=-.046,y=3.33,peak=4.13,t=.1;
  face(m.roof,[[-x,y,z1],[x,y,z1],[x,peak,zc],[-x,peak,zc]]);
  face(m.roof,[[x,y,z0],[-x,y,z0],[-x,peak,zc],[x,peak,zc]]);
  face(m.roof,[[-x,y-t,z0],[x,y-t,z0],[x,peak-t,zc],[-x,peak-t,zc]]);
  face(m.roof,[[x,y-t,z1],[-x,y-t,z1],[-x,peak-t,zc],[x,peak-t,zc]]);
  for(const [xx,reverse] of [[-x,false],[x,true]]) {
    const ps=[[xx,y-t,z0],[xx,y-t,z1],[xx,peak,zc]];
    face(m.roof,reverse?ps.reverse():ps);
  }
  for(const z of [z0,z1])box(m.roofEdge,0,3.28,z,g.W,.12,.09);
  cylinder(m.roofEdge,0,g.H-.05,zc,.05,g.W,{axis:'x',seg:8,res:20});
  // Standing seams follow the two existing slopes, rather than replacing the roof.
  for(const xx of [-2.65,-1.32,0,1.32,2.65]) {
    segment(m.seam,[xx,3.341,z1],[xx,4.141,zc],.014,.014);
    segment(m.seam,[xx,3.341,z0],[xx,4.141,zc],.014,.014);
  }
}
function barrel(m,g) {
  const half=3.808,n=16,y0=3.83,z0=-3.6085,z1=3.5185;
  const arch=Array.from({length:n+1},(_,i)=>{const a=Math.PI*i/n;return [g.cx-half*Math.cos(a),y0+.9*Math.sin(a)]});
  for(let i=0;i<n;i++) {
    const [x0,y0]=arch[i],[x1,y1]=arch[i+1];
    face(m.roof,[[x0,y0,z1],[x1,y1,z1],[x1,y1,z0],[x0,y0,z0]]);
    // Cream arched end walls remain full-height original landmarks.
    face(m.trim,[[x0,3.83,z1],[x1,3.83,z1],[x1,y1,z1],[x0,y0,z1]].filter((p,j,arr)=>j===0||p.some((v,k)=>v!==arr[j-1][k])));
    face(m.trim,[[x1,3.83,z0],[x0,3.83,z0],[x0,y0,z0],[x1,y1,z0]].filter((p,j,arr)=>j===0||p.some((v,k)=>v!==arr[j-1][k])));
  }
  // Thin batten lines lie along the barrel, well below its original crown.
  for(const i of [2,4,6,10,12,14]) {
    const [x,y]=arch[i];box(m.seam,x,y-.012,(z0+z1)/2,.014,.024,z1-z0-.03);
  }
  for(const s of [-1,1])box(m.roofEdge,g.cx+s*(half-.0275),3.827,-.045,.055,.07,7.127);
}

// Split a native wall around actual holes, so glass and objects behind it are
// separate surfaces. The front workshop wall is deliberately never built.
function wall(mat,axis,fixed,lo,hi,bottom,top,holes=[],thickness=.16) {
  const ys=[...new Set([bottom,top,...holes.flatMap(h=>[h.y0,h.y1])])].sort((a,b)=>a-b);
  for(let i=1;i<ys.length;i++) {
    const y0=ys[i-1],y1=ys[i];if(y0<bottom||y1>top||y1-y0<1e-6)continue;
    const openings=holes.filter(h=>h.y0<y1&&h.y1>y0).sort((a,b)=>a.lo-b.lo);let start=lo;
    for(const h of [...openings,{lo:hi,hi}]) {
      if(h.lo>start) {
        const span=h.lo-start,mid=(h.lo+start)/2;
        if(axis==='x')box(mat,fixed,(y0+y1)/2,mid,thickness,y1-y0,span);
        else box(mat,mid,(y0+y1)/2,fixed,span,y1-y0,thickness);
      }
      start=Math.max(start,h.hi);
    }
  }
}
function window(m,{x,z,y,w,h,angle=0,clear=false,awning=false}) {
  local(x,z,angle,()=>{
    box(m.inside,0,y,-.15,w+.04,h+.04,.025);
    box(m.wood,0,y-h*.32,-.07,w*.88,.045,.13);
    for(const s of [-1,1])box(m.curtain,s*(w*.43),y,-.085,w*.1,h,.035);
    box(m.pot,-w*.22,y-h*.23,-.025,.11,.14,.1);
    box(m.leaf,-w*.22,y-h*.08,-.025,.15,.16,.11);
    decal(clear?m.clearGlass:m.glass,0,y,.035,w,h,'+z');
    for(const s of [-1,1]) {
      box(m.trim,s*(w+.065)/2,y,.018,.065,h+.13,.075);
      box(m.trim,0,y+s*(h+.065)/2,.018,w,.065,.075);
    }
    box(m.trim,0,y,.061,.028,h,.02);
    box(m.trim,0,y-.0475,.061,w,.035,.02);
    box(m.trim,0,y-h/2-.075,.05,w+.16,.065,.17);
    if(awning) {
      const p=box(m.accent,0,y+h/2+.12,.04,w+.18,.045,.21);
      transform(p,{rotX:7,about:[0,y+h/2+.12,.04]});
      for(const s of [-1,1])box(m.metal,s*w*.4,y+h/2+.08,.045,.025,.09,.1);
    }
  });
}
function door(m,g) {
  const {x,z}=g.entrance,w=g.B?.5:.65,b=.18,h=g.B?1.4:1.6;
  for(const s of [-1,1])box(m.trim,x+s*(w+.08)/2,b+h/2,z-.075,.08,h+.12,.15);
  box(m.trim,x,b+h+.04,z-.075,w+.16,.08,.15);
  const p=box(m.door,x,b+h/2,z-.03,w,h,.06);p.role='entrance';
  for(const s of [-1,0,1])box(m.brass,x+s*w*.3,b+h/2,z+.008,.018,h-.2,.012);
  box(m.brass,x+w*.29,b+h*.52,z+.027,.034,.14,.036);
  label(m.atlas,'open',x,b+h*.78,z+.015,w*.62,.13);
  const front=Math.min(g.D/2,z+.29),stepD=g.B?.4:.29;
  box(m.stone,x,.04,front-stepD/2,w+.4,.08,stepD);
  box(m.trim,x,.125,Math.min(g.D/2,z+.085)-.1,w+.28,.11,.2);
  box(m.dark,x,.184,z-.035,w*.8,.008,.13);
  const side=x+(g.B?.5:-.43),wallZ=g.B?2.515125:3.554;
  box(m.metal,side,1.89,wallZ+.035,.14,.22,.08);
  box(m.light,side,1.89,wallZ+.081,.09,.15,.016);
  box(m.door,x,1.94,wallZ+.012,.51,.25,.024);
  label(m.atlas,'number',x,1.94,wallZ+.026,.47,.22);
  const hoursY=g.B?1.735:2.5,hoursH=g.B?.12:.21,hoursW=g.B?.64:.81;
  box(m.trim,x,hoursY,wallZ+.012,hoursW+.035,hoursH+.025,.024);
  label(m.atlas,'hours',x,hoursY,wallZ+.026,hoursW,hoursH);
  if(!g.B) {
    box(m.trim,x,2.14,z-.105,1.09,.065,.24);
    box(m.accent,x,2.18,z-.1,1.1,.045,.25);
    for(const s of [-1,1])box(m.metal,x+s*.4,2.06,z-.125,.025,.12,.13);
  } else {
    box(m.accent,x,2.21,wallZ+.012,.6,.25,.024);
    label(m.atlas,'office',x,2.21,wallZ+.026,.56,.22);
  }
}

function shell(m,g) {
  const {bw,bd,cx,cz,top,front,back,left,right,B}=g;
  box(m.floor,cx,.09,cz,bw,.18,bd);
  wall(m.wall,'z',back+.06,left,right,.18,top,[],.15);
  const holes=[-1.65,1.15].map(z=>({lo:z-.58,hi:z+.58,y0:1.55,y1:2.37}));
  wall(m.wall,'x',left+.08,back+.075,front,.18,top,B?holes:[]);
  wall(m.wall,'x',right-.08,back+.075,front,.18,top,B?[]:holes);
  for(const z of [-1.65,1.15])window(m,{x:B?left:right,z,y:1.96,w:1.16,h:.82,angle:B?-90:90,clear:true,awning:!B});
  box(m.inside,cx,1.65,back+.143,bw-.32,2.88,.012);
  // Original 14 cm front columns and their nine separate shutter rails.
  for(let i=0;i<=3;i++)box(m.trim,left+bw*i/3,(top+.18)/2,front-.07,.14,top-.18,.14);
  box(m.trim,cx,top-.105,front-.05,bw,.45,.15);
  for(let i=0;i<3;i++) {
    const x=left+bw*(i+.5)/3;
    for(let j=0;j<3;j++)box(m.roofEdge,x,top-.155-j*.12,front+.03,bw/3-.25,.07,.07);
    box(m.yellow,x,.2,cz-.02,.06,.02,bd-.35);
    const numberX=left+bw*i/3;
    box(m.accent,numberX,top-.72,front+.011,.24,.19,.026);
    label(m.atlas,`bay${i+1}`,numberX,top-.72,front+.026,.22,.16);
    // Fixtures are on the underside of the lintel, with actual short brackets.
    box(m.metal,x,top-.46,front-.34,.7,.065,.18);
    box(m.light,x,top-.495,front-.34,.57,.012,.115);
  }
  // Discrete wall-foot plinths remain inside the original floor footprint.
  for(const x of [left+.1,right-.1])box(m.stone,x,.31,cz,.035,.25,bd-.2);
  box(m.stone,cx,.31,back+.15,bw-.2,.25,.035);
  if(B)barrel(m,g);else gable(m,g);
  if(!B) {
    // Retain the original tall narrow entrance wall within the left open bay.
    box(m.wall,-2.9,1.53,3.464,1.06,2.7,.18);
    box(m.trim,-2.9,1.04,3.604,.81,1.72,.08);
  }
  const sy=top+.025,sz=B?3.5515:3.634;
  box(m.accent,cx,sy,sz,2.85,.75,.09);
  label(m.atlas,B?'b':'a',cx,sy,sz+.047,2.78,.695);
  // Cap and brackets touch the sign. B's cap fixes the exact front envelope.
  box(m.trim,cx,sy+.39,B?3.5635:3.65,2.95,.03,.09);
  for(const s of [-1,1])box(m.metal,cx+s*.75,sy-.15,front+.075,.035,.42,.16);
  label(m.atlas,'service',cx,2.38,back+.155,3.25,.4);
}

function office(m,g) {
  const cx=3.558,zf=2.515125,zb=-2.605125,x0=2.858,x1=4.258;
  box(m.floor,cx,.1,-.045,1.55,.16,5.27025);
  const zs=[-1.4274675,1.3374675],holes=zs.map(z=>({lo:z-.3,hi:z+.3,y0:.795,y1:1.495}));
  wall(m.wall,'x',x0+.06,zb,zf,.18,2.38,holes,.12);
  wall(m.wall,'x',x1-.06,zb,zf,.18,2.38,holes,.12);
  wall(m.wall,'z',zf-.06,x0,x1,.18,2.38,[{lo:cx-.29,hi:cx+.29,y0:.18,y1:1.7}],.12);
  const rearHoles=[3.208,3.908].map(x=>({lo:x-.133,hi:x+.133,y0:.895,y1:1.545}));
  wall(m.wall,'z',zb+.06,x0,x1,.18,2.38,rearHoles,.12);
  for(const z of zs)for(const side of [-1,1])window(m,{x:side>0?4.3:2.816,z,y:1.145,w:.6,h:.7,angle:side*90,awning:side>0});
  for(const x of [3.208,3.908])window(m,{x,z:zb-.06,y:1.22,w:.266,h:.65,angle:180});
  box(m.roof,cx,2.445,-.045,1.8,.13,5.52025);
  for(const x of [2.658,4.458])box(m.trim,x,2.52,-.045,.1,.28,5.52025);
  for(const z of [-2.805125,2.715125])box(m.trim,cx,2.52,z,1.8,.28,.1);
  // Low roof accessories sit on the office slab, safely below the barrel crown.
  cylinder(m.tank,3.55,2.81,-1.7,.25,.6,{seg:10,res:20});
  cylinder(m.metal,3.55,3.12,-1.7,.27,.045,{seg:10,res:20});
  for(const y of [2.66,2.92])cylinder(m.metal,3.55,y,-1.7,.257,.028,{seg:10,res:20,caps:false});
  box(m.metal,3.55,2.555,.55,.58,.09,.62);
  box(m.roofEdge,3.55,2.69,.55,.42,.18,.46);
  box(m.metal,3.55,2.8,.55,.55,.04,.58);
  // Windows have objects and curtains behind their original opaque green panes.
  box(m.wood,3.7,1.04,1.32,.65,.05,.35);
  box(m.dark,3.7,1.25,1.3,.31,.31,.055);
  box(m.clearGlass,3.7,1.25,1.334,.25,.24,.01);
}

function windscreen(m,x,z,scale=1) {
  local(x,z,0,()=>{
    const y=.18;
    // A pair of padded crossed trestles support a tilted replacement pane.
    for(const s of [-1,1]) {
      segment(m.metal,[s*.39*scale,y,-.3],[s*.39*scale,y+.68,.19],.045,.045);
      segment(m.metal,[s*.39*scale,y,.3],[s*.39*scale,y+.68,-.19],.045,.045);
      box(m.dark,s*.39*scale,y+.69,0,.13,.065,.64);
    }
    const first=allParts().length,w=1.36*scale,h=.72;
    // Single flat glass pane; its dark gasket is millimetres in front of it.
    decal(m.repairGlass,0,y+.93,0,w,h,'+z');
    for(const s of [-1,1]) {
      box(m.dark,s*(w+.035)/2,y+.93,.008,.035,h+.07,.028);
      box(m.dark,0,y+.93+s*(h+.035)/2,.008,w,.035,.028);
    }
    for(const p of allParts().slice(first))transform(p,{rotX:-38,about:[0,y+.7,0]});
  });
}
function glassRack(m,x,z) {
  local(x,z,0,()=>{
    box(m.accent,0,.27,0,1.55,.18,.65);
    for(const xx of [-.65,.65]) {
      box(m.metal,xx,.72,-.17,.055,1.0,.055);
      segment(m.metal,[xx,.3,.26],[xx,1.3,-.16],.045);
      box(m.dark,xx,.19,.2,.18,.04,.17);
    }
    for(let i=0;i<3;i++) {
      const zz=-.13+i*.15;
      const pane=decal(m.repairGlass,0,.94,zz,1.28,.92,'+z');
      transform(pane,{rotX:-7,about:[0,.48,zz]});
      for(const side of [-1,1])box(m.dark,side*.66,.47,zz,.035,.12,.04);
    }
    label(m.atlas,'caution',0,.28,.332,1.08,.15);
  });
}
function workbench(m,x,z,w=1.7) {
  box(m.accent,x,.69,z,w,.88,.53);
  box(m.wood,x,1.16,z,w+.1,.065,.61,{uv:1});
  for(const yy of [.42,.69,.96]) {
    box(m.trim,x,yy,z+.275,w-.12,.025,.025);
    box(m.brass,x+.2,yy+.09,z+.295,.27,.025,.025);
  }
  box(m.metal,x,1.66,z-.24,w,.76,.045);
  for(let i=0;i<5;i++) {
    const xx=x-w*.35+i*w*.175;
    box(i%2?m.brass:m.dark,xx,1.66,z-.202,.045,.28,.035);
    cylinder(m.dark,xx,1.81,z-.18,.052,.025,{axis:'z',seg:6,res:20});
  }
  box(m.ivory,x-.43,1.29,z,.16,.2,.13);
  box(m.clay,x-.2,1.265,z,.1,.15,.13);
  box(m.dark,x+.4,1.24,z,.37,.1,.2);
}
function trolley(m,x,z) {
  for(const s of [-1,1])for(const t of [-1,1])cylinder(m.dark,x+s*.25,.25,z+t*.17,.07,.04,{axis:'x',seg:6,res:20});
  box(m.accent,x,.57,z,.64,.53,.46);
  box(m.metal,x,.86,z,.71,.055,.52);
  for(const y of [.45,.63])box(m.brass,x,y,z+.25,.24,.025,.025);
  box(m.ivory,x-.15,.97,z,.13,.17,.12);
  box(m.teal,x+.08,.94,z,.13,.11,.13);
  box(m.brass,x+.22,1.0,z,.02,.22,.025);
}
function interior(m,g) {
  workbench(m,g.cx,g.back+.54,g.B?2.35:1.95);
  glassRack(m,g.B?g.left+.98:-1.94,g.B?.6:1.48);
  windscreen(m,g.cx+.25,1.0,g.B?1.1:.94);
  trolley(m,g.right-.7,1.38);
  // Deep wall shelf: sealants, cloth boxes and windscreen washer bottles.
  box(m.trim,g.right-.62,1.6,g.back+.4,1.0,.055,.45);
  for(let i=0;i<4;i++) {
    box(i%2?m.teal:m.ivory,g.right-1+i*.25,1.78,g.back+.4,.15,.3,.17);
    box(m.dark,g.right-1+i*.25,1.955,g.back+.4,.08,.05,.08);
  }
  for(const s of [-1,1])box(m.metal,g.right-.62+s*.37,1.48,g.back+.27,.035,.23,.2);
  // A small extinguisher and its visible bracket sit against a cut wall edge.
  cylinder(m.clay,g.right-.2,.55,2.4,.085,.62,{seg:8,res:20});
  box(m.dark,g.right-.2,.9,2.4,.15,.07,.07);
  box(m.metal,g.right-.08,.58,2.4,.05,.35,.17);
}
function bench(m,x,z) {
  for(const s of [-1,1]) {
    box(m.metal,x+s*.4,.39,z,.05,.42,.25);
    box(m.metal,x+s*.4,.7,z-.1,.045,.4,.045);
  }
  for(const zz of [-.08,.02,.12])box(m.wood,x,.62,z+zz,1.12,.055,.085);
  for(const y of [.78,.9])box(m.wood,x,y,z-.1,1.12,.09,.04);
}
function planter(m,x,z,base=.18) {
  cylinder(m.pot,x,base+.14,z,.15,.28,{seg:8,res:20});
  cylinder(m.pot,x,base+.28,z,.17,.05,{seg:8,res:20,caps:false});
  cylinder(m.soil,x,base+.298,z,.14,.012,{seg:8,res:20});
  box(m.wood,x,base+.45,z,.02,.31,.02);
  for(let i=0;i<3;i++)roundedBox(m.leaf,x+Math.sin(i*2)*.065,base+.48+i*.08,z+Math.cos(i*2)*.04,.21,.17,.18,.045,soft);
}
function ac(m,x,z,angle) {
  local(x,z,angle,()=>{
    for(const s of [-1,1])box(m.metal,s*.25,1.5,.055,.035,.07,.15);
    box(m.trim,0,1.77,.07,.76,.47,.13);
    cylinder(m.metal,-.16,1.77,.145,.16,.02,{axis:'z',seg:10,res:20});
    cylinder(m.roofEdge,-.16,1.77,.16,.11,.015,{axis:'z',seg:8,res:20});
    for(const y of [1.64,1.72,1.8,1.88])box(m.metal,.21,y,.145,.22,.016,.015);
    box(m.metal,.31,1.45,.02,.025,.24,.025);
  });
}
function services(m,g) {
  // Gutters and downpipes stay inside the measured overhang envelope.
  const rear=g.B?g.back-.04:-3.704;
  for(const x of [g.left+.14,g.right-.14]) {
    cylinder(m.roofEdge,x,1.73,rear,.037,3.05,{seg:8,res:20});
    for(const y of [.55,1.7,2.9])box(m.metal,x,y,rear+.03,.1,.025,.08);
    box(m.roofEdge,x,g.B?3.54:3.19,(rear+g.back+.08)/2,.075,.11,Math.abs(rear-g.back)+.18);
  }
  ac(m,g.cx+.55,g.back+.04,180);
  // A proper framed rear service door, step and lamp, rather than a painted panel.
  local(g.left+.7,g.back-.025,180,()=>{
    box(m.door,0,1.04,.018,.7,1.72,.055);
    for(const s of [-1,1])box(m.trim,s*.395,1.04,.03,.07,1.86,.08);
    box(m.trim,0,1.94,.03,.86,.08,.08);
    box(m.brass,-.22,1.04,.066,.035,.13,.035);
    box(m.stone,0,.08,.015,.96,.16,g.B?.18:.25);
    box(m.light,0,2.15,.05,.22,.12,.075);
  });
  if(g.B)ac(m,4.258,-.04,90);
  else {
    const yy=3.33+.8*(1-(2.6-.046)/3.7);
    box(m.metal,2.35,yy+.05,-2.6,.47,.1,.45);
    box(m.roofEdge,2.35,yy+.2,-2.6,.35,.2,.33);
    box(m.metal,2.35,yy+.32,-2.6,.48,.04,.46);
  }
  const bx=g.B?2.1:1.85,bz=g.front-.4;
  // Street furniture is on the existing workshop slab, never on a new plaza.
  bench(m,g.left+.91,g.B?2.8:2.45);
  planter(m,g.B?4.23:-1.55,g.B?2.96:3.19,g.B?0:.18);
  box(m.teal,bx,.49,bz,.34,.6,.3);
  box(m.roofEdge,bx,.81,bz,.38,.045,.34);
  label(m.atlas,'recycle',bx,.53,bz+.157,.28,.15);
  if(!g.B) {
    // Low tank sits on the back slope with a base meeting that slope.
    const z=-2.3,y=3.33+.8*(1-Math.abs(z+.046)/3.7);
    box(m.metal,-2.3,y-.01,z,.6,.16,.6);
    cylinder(m.tank,-2.3,y+.2,z,.24,.3,{seg:10,res:20});
    cylinder(m.metal,-2.3,y+.37,z,.26,.04,{seg:10,res:20});
  }
}

export default async function make(row) {
  const B=row.short?.includes('-12-b-')||row.name.includes('B ·'),materials=[];
  const add=(name,color)=>{materials.push({name,color});return materials.length-1};
  const m={
    wall:add('Flat warm cream masonry',B?[.88,.73,.49,1]:[.8632,.7758,.6038,1]),
    trim:add('Cream joinery and original columns',B?[.98,.86,.60,1]:[.9473,.8714,.7084,1]),
    inside:add('Warm pale interior render',[.95,.87,.70,1]),
    floor:add('Existing workshop concrete slab',[.5776,.521,.4125,1]),
    stone:add('Sandstone plinth and steps',linear(PALETTE.sand)),
    roof:add('Original dark slate metal roof',[.1221,.1779,.2016,1]),
    roofEdge:add('Dark slate gutters and rails',[.1179,.1717,.1945,1]),
    seam:add('Restrained roof standing seams',[.155,.213,.23,1]),
    accent:add(B?'Terracotta office and signage':'Green enamel signage',B?[.43,.16,.075,1]:[.1384,.2623,.227,1]),
    door:add(B?'Deep petrol blue entrance':'Saturated forest green entrance',B?[.065,.17,.205,1]:[.1384,.2623,.227,1]),
    glass:add('Original clean flat green glass',[.3467,.624,.5583,1]),
    clearGlass:add('Clean green side glazing',[.3467,.624,.5583,.64]),
    repairGlass:add('Replacement windshield glass',[.24,.57,.55,.56]),
    metal:add('Matte aluminium tools',linear(PALETTE.steel)),
    tank:add('Painted rooftop water tank',B?[.22,.39,.4,1]:[.42,.5,.52,1]),
    dark:add('Rubber gaskets and wheel tyres',linear(PALETTE.charcoal)),
    brass:add('Brass handles and tools',linear(PALETTE.brass)),
    yellow:add('Original ochre lane markings',[.6584,.4397,.147,1]),
    light:add('Warm door and work lights',[1,.91,.61,1]),
    pot:add('Terracotta plant pots',linear(PALETTE.clay)),
    soil:add('Potting soil',linear(WOODS.walnut.base.map(v=>v*.42))),
    leaf:add('Healthy green leaves',linear(PALETTE.sage.map((v,i)=>v*[.5,.7,.35][i]))),
    ivory:add('Bottle labels and cloths',linear(PALETTE.ivory)),
    teal:add('Blue green recycling and bottles',linear(PALETTE.teal)),
    clay:add('Safety equipment',linear(PALETTE.clay)),
    curtain:add('Curtain edges',linear(PALETTE.butter)),
  };
  materials[m.clearGlass].alpha='blend';materials[m.repairGlass].alpha='blend';
  m.atlas=materials.push({name:'Shared Korean shop signs',texture:0})-1;
  m.wood=materials.push({name:'Shared oak worktops and bench',texture:1})-1;
  const g={B,W:row.w,D:row.d,H:row.h,entrance:row.entrance,
    bw:B?7.316:6.8,bd:B?6.827:7.1,cx:B?-.7:0,cz:B?-.045:-.046,top:B?3.83:3.33,
    front:B?3.3685:3.504,back:B?-3.4735:-3.611,left:B?-4.358:-3.4,right:B?2.958:3.4};
  shell(m,g);if(B)office(m,g);door(m,g);interior(m,g);services(m,g);
  return {materials,textures:await bundleTextures(),bake:{strength:.15}};
}
