import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld390-art.mjs';

const soft = { seg: 1, res: 20 };
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// Measured L13 halls: A's elliptical barrel is along z; B's three separate
// shallow-gable sections have one x ridge. Both retain the cream upper gable.
export function form(row) {
  const B = /-b-/.test(row.short) || row.name.includes('B ·');
  const board = /-05-/.test(row.short) || row.name.includes('스노보드');
  const right = row.w/2-.195, bw = (right-row.entrance.x)/(B ? .66 : .5);
  const cx = right-bw/2, cz = B ? -.7525 : -.6375, bd = row.d-(B ? 1.895 : 1.575);
  const pw = bw*(B ? .60 : .45), pd = B ? 1.50 : .95, px = row.entrance.x;
  const pf = row.entrance.z-.20, pz = pf-pd/2;
  const rw = bd+.30, rx = -row.w/2+.045+rw/2;
  return { B, board, cx, cz, bw, bd, right, left:cx-bw/2, front:cz+bd/2, back:cz-bd/2,
    px, pz, pw, pd, pf, pl:px-pw/2, pr:px+pw/2, eave:B?3.98:3.53,
    upperX:rx, upperW:rw, upperD:bw*.40, upperBack:cz-bw*.20, upperFront:cz+bw*.20,
    sign:(board?2:0)+(B?1:0) };
}

function face(material, vertices) {
  const a=vertices[1].map((v,k)=>v-vertices[0][k]), b=vertices[2].map((v,k)=>v-vertices[0][k]);
  const raw=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=Math.hypot(...raw)||1;
  const indices=[];for(let i=1;i<vertices.length-1;i++)indices.push(0,i,i+1);
  const p={material,positions:vertices.flat(),normals:vertices.flatMap(()=>raw.map(v=>v/len)),
    uvs:vertices.flatMap(v=>[v[0]+v[2],v[1]]),indices,
    box:{min:[0,1,2].map(k=>Math.min(...vertices.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...vertices.map(v=>v[k])))}};
  allParts().push(p);return p;
}
function local(x,y,z,angle,fn) {
  const start=allParts().length;fn();
  for(const p of allParts().slice(start))transform(p,{rotY:angle,move:[x,y,z]});
}
function label(mat,rect,x,y,z,w,h,facing='+z',tw=256,th=256) {
  const p=decal(mat,x,y,z,w,h,facing),[u,v,rw,rh]=rect;
  p.uvs=[u/tw,(v+rh)/th,(u+rw)/tw,(v+rh)/th,(u+rw)/tw,v/th,u/tw,v/th];return p;
}
function ridge(M,mat,x,y,z,length,axis='z') {
  const r=.05,cy=y-r*Math.sqrt(3)/2;
  // Same 10 cm six-sided ridge cap as the originals, including catalog height.
  cylinder(mat,x,cy,z,r,length,{axis,seg:6,res:20});
}
function barrel(M,f) {
  const width=f.bw+.30,depth=f.bd+.30,back=f.cz-depth/2,front=f.cz+depth/2;
  const arc=Array.from({length:17},(_,i)=>{const t=Math.PI*i/16;return [f.cx-width/2*Math.cos(t),3.53+1.15*Math.sin(t)];});
  for(let i=0;i<16;i++) {
    const a=arc[i],b=arc[i+1];
    face(M.slate,[[...a,back],[...a,front],[...b,front],[...b,back]]);
  }
  for(const s of [-1,1]) {
    const z=f.cz+s*depth/2;
    for(let i=0;i<16;i++) {
      const a=arc[i],b=arc[i+1],v=[[f.cx,3.53,z],[...a,z],[...b,z]];
      face(M.trim,s>0?v.reverse():v);
    }
  }
}
function gable(M,roof,end,cx,cz,w,d,eave,rise,{axis='z',cap=true,fascia=true}={}) {
  const left=cx-w/2,right=cx+w/2,back=cz-d/2,front=cz+d/2,peak=eave+rise;
  if(axis==='z') {
    face(roof,[[left,eave,back],[left,eave,front],[cx,peak,front],[cx,peak,back]]);
    face(roof,[[right,eave,front],[right,eave,back],[cx,peak,back],[cx,peak,front]]);
    for(const s of [-1,1]) {
      const z=cz+s*d/2,v=[[left,eave-.10,z],[right,eave-.10,z],[right,eave,z],[cx,peak,z],[left,eave,z]];
      face(end,s>0?v:v.reverse());
    }
    if(fascia)for(const x of [left,right])box(roof,x,eave-.05,cz,.09,.12,d);
    if(cap)ridge(M,roof,cx,peak+.0683,cz,d);
  } else {
    face(roof,[[left,eave,front],[right,eave,front],[right,peak,cz],[left,peak,cz]]);
    face(roof,[[right,eave,back],[left,eave,back],[left,peak,cz],[right,peak,cz]]);
    for(const s of [-1,1]) {
      const x=cx+s*w/2,v=[[x,eave-.10,back],[x,eave-.10,front],[x,eave,front],[x,peak,cz],[x,eave,back]];
      face(end,s>0?v.reverse():v);
    }
    if(fascia)for(const z of [back,front])box(roof,cx,eave-.05,z,w,.12,.09);
    if(cap)ridge(M,roof,cx,peak+.0683,cz,w,'x');
  }
}
function shell(M,f,row) {
  box(M.stone,f.cx,.09,f.cz,f.bw+.15,.18,f.bd+.15);
  box(M.wall,f.cx,(f.eave+.18)/2,f.cz,f.bw,f.eave-.18,f.bd);
  if(f.B)for(let i=0;i<3;i++) {
    const width=f.bw/3+.10,x=f.left+f.bw*(i+.5)/3;
    gable(M,M.slate,M.slate,x,f.cz,width,f.bd+.30,3.98,.85,{axis:'x'});
  } else barrel(M,f);
  gable(M,M.upper,M.upper,f.upperX,f.cz,f.upperW,f.upperD,4.80,2.00);
  // Roof-mounted cream enclosure keeps its offset and cantilever. Two small
  // bearing curbs bridge the source's 2 cm gap to the lower roof.
  for(const z of [f.upperBack+.10,f.upperFront-.10]) {
    const x=f.cx-.10,roofY=f.B?3.98+.85*(1-Math.abs(z-f.cz)/((f.bd+.30)/2)):
      3.53+1.15*Math.sqrt(1-((x-f.cx)/((f.bw+.30)/2))**2);
    box(M.upper,x,(roofY+4.72)/2,z,.13,4.72-roofY,.15);
  }
  box(M.stone,f.px,.09,f.pz,f.pw+.15,.18,f.pd+.15);
  box(M.trim,f.px,1.23,f.pz,f.pw,2.10,f.pd);
  box(M.slate,f.px,2.345,f.pz,f.pw+.40,.13,f.pd+.40);
  for(const s of [-1,1]) {
    box(M.wall,f.px+s*(f.pw/2+.20),2.42,f.pz,.10,.28,f.pd+.40);
    box(M.wall,f.px,2.42,f.pz+s*(f.pd/2+.20),f.pw+.40,.28,.10);
  }
  // Original olive slab: full width, 70 cm deep, at its measured height.
  box(M.canopy,f.px,2.115,f.pf+.30,f.pw+.25,.13,.70);
  roundedBox(M.accent,f.px,2.695,f.pf+.08,1.80,.75,.09,.018,soft);
  label(M.sign,[(f.sign%2)*256,Math.floor(f.sign/2)*128,256,128],f.px,2.695,f.pf+.132,1.72,.67,'+z',512,256);
  for(const dx of [-.57,.57])box(M.dark,f.px+dx,2.42,f.pf+.08,.035,.28,.035);
}
function lamp(M,x,y,z,angle=0) {
  local(x,y,z,angle,()=>{
    box(M.dark,0,0,.045,.14,.23,.09);
    box(M.lamp,0,0,.099,.095,.15,.018);
    box(M.dark,0,.13,.055,.18,.03,.11);
  });
}
function entrance(M,f,row) {
  const {x,z,nx,nz}=row.entrance;
  if(nx!==0||nz!==1)throw Error('Unexpected L13 entrance normal');
  for(const s of [-1,1]) {
    box(M.door,x+s*.405,.94,f.pf+.10,.07,1.52,.20);
    box(M.trim,x+s*.405,.94,z-.025,.07,1.52,.08);
  }
  box(M.trim,x,1.665,f.pf+.10,.88,.07,.24);
  box(M.door,x,.88,z-.03,.72,1.40,.06);
  for(const dx of [-.216,0,.216])box(M.brass,x+dx,.88,z+.010,.018,1.20,.020);
  box(M.brass,x+.25,.91,z+.05,.026,.23,.025);
  for(const yy of [.81,1.01])box(M.brass,x+.25,yy,z+.027,.026,.023,.05);
  box(M.stone,x,.04,z+.015,.98,.08,.30);
  box(M.trim,x,.115,z-.005,.88,.07,.23);
  box(M.dark,x,.155,z-.005,.67,.01,.14);
  label(M.labels,[0,64,128,32],x-.035,1.34,z+.022,.46,.10);
  lamp(M,x+.56,1.75,f.pf);
  box(M.accent,x-.60,1.83,f.pf+.025,.43,.16,.05);
  label(M.labels,[(f.sign%2)*128,Math.floor(f.sign/2)*32,128,32],x-.60,1.83,f.pf+.056,.40,.13);
  label(M.labels,[0,96,256,32],x,1.945,f.pf+.008,1.68,.12);
  for(const dx of [-.31,.31]) {
    box(M.dark,f.px+dx*f.pw,2.026,f.pf+.20,.32,.045,.13);
    box(M.lamp,f.px+dx*f.pw,1.995,f.pf+.20,.27,.018,.09);
  }
}
function window(M,x,y,z,w,h,angle,scene=-1) {
  local(x,y,z,angle,()=>{
    // Clean original jade pane. The display sits within its projecting frame;
    // opaque source glass stays opaque and is never replaced by an empty frame.
    box(M.glass,0,0,.087,w-.13,h-.13,.036);
    for(const s of [-1,1]) {
      box(M.trim,s*(w/2-.0325),0,.04,.065,h,.075);
      box(M.trim,0,s*(h/2-.0325),.04,w-.13,.065,.075);
    }
    if(scene===0||scene===1) {
      box(M.wood,0,-h/2+.17,.117,w-.20,.04,.035,{uv:.60});
      for(let i=0;i<3;i++) {
        const xx=(i-1)*Math.min(.24,w*.20);
        if(scene===0) {
          box(i%2?M.accent:M.sport,xx,-.02,.119,.07,.69,.024);
          box(M.trim,xx,.22,.135,.073,.035,.010);
          box(M.dark,xx,-.06,.138,.09,.09,.018);
        } else {
          roundedBox(i%2?M.sport:M.accent,xx,-.02,.119,.14,.69,.024,.04,soft);
          for(const yy of [-.17,.10])box(M.dark,xx,yy,.141,.09,.055,.016);
        }
      }
    } else {
      for(const s of [-1,1])box(M.curtain,s*(w/2-.12),.02,.116,.07,h-.20,.012);
      box(M.wood,.22*w,-h/2+.15,.118,.27,.035,.025,{uv:.6});
      box(M.accent,.22*w,-h/2+.24,.12,.12,.16,.025);
      box(M.leaf,.22*w,-h/2+.36,.124,.18,.16,.022);
    }
    box(M.trim,0,0,.155,.035,h-.13,.024);
    box(M.trim,0,-.0475,.155,w-.13,.035,.024);
    box(M.trim,0,-h/2-.005,.10,w+.09,.07,.19);
  });
}
function bench(M,x,z,w=1.38) {
  for(const s of [-1,1]) {
    box(M.dark,x+s*w*.35,.20,z,.05,.40,.34);
    box(M.dark,x+s*w*.35,.59,z-.14,.04,.47,.04);
  }
  for(let i=0;i<3;i++)box(M.wood,x,.425,z-.11+i*.11,w,.05,.09,{uv:.70});
  for(let i=0;i<2;i++)box(M.wood,x,.64+i*.12,z-.14,w,.085,.035,{uv:.70});
}
function plant(M,x,z,scale=1) {
  cylinder(M.pot,x,.15*scale,z,.16*scale,.30*scale,{seg:8,res:20});
  cylinder(M.trim,x,.29*scale,z,.17*scale,.045*scale,{seg:8,res:20});
  cylinder(M.soil,x,.314*scale,z,.135*scale,.012*scale,{seg:8,res:20});
  for(let i=0;i<4;i++) {
    const a=i*2.4,xx=x+Math.cos(a)*.07*scale,zz=z+Math.sin(a)*.07*scale;
    box(M.leaf,xx,.45*scale,zz,.025,.28*scale,.025);
    const p=roundedBox(i%2?M.leaf:M.leafLight,xx,(.56+i%2*.10)*scale,zz,.22*scale,.30*scale,.17*scale,.065*scale,soft);
    transform(p,{rotZ:(i-1.5)*13,about:[xx,.48*scale,zz]});
  }
}
function street(M,f) {
  const x=f.pr+(f.right-f.pr)*.50;
  bench(M,x,f.front+.44,f.B?1.6:1.38);
  plant(M,f.right-.36,f.front+.76,1.0);
  plant(M,f.B?f.pr+.29:f.pl-.34,f.pf+.15,.80);
  const sx=f.B?f.right-.88:f.pl-.81;
  box(M.accent,sx,1.48,f.front+.04,.91,1.04,.08);
  label(M.labels,[f.board?128:0,160,128,96],sx,1.48,f.front+.087,.81,.87);
  for(let i=0;i<2;i++) {
    const xx=f.B?f.pl+.38+i*.43:f.pl-.84-i*.42,zz=f.B?f.pf+.33:f.front+.30;
    roundedBox(i?M.canopy:M.accent,xx,.26,zz,.31,.52,.32,.016,soft);
    box(M.dark,xx,.54,zz,.35,.04,.35);
    box(M.brass,xx,.45,zz+.17,.11,.025,.020);
    label(M.labels,[i*128,128,128,32],xx,.31,zz+.168,.26,.08);
  }
}
// Comparison pass 2: make the two winter-sport uses readable at street level.
// Equipment stands on a narrow rental rack beside reception, within the source
// footprint. Boots/bindings and poles are separate, correctly supported parts.
function rentalRack(M,f) {
  const x=f.pr+.42,z=f.front+.27,width=f.B?.68:.52;
  local(x,0,z,0,()=>{
    for(const s of [-1,1]) {
      box(M.dark,s*(width/2-.04),.09,0,.045,.18,.32);
      box(M.dark,s*(width/2-.04),.65,-.095,.035,1.12,.035);
    }
    for(const y of [.20,1.12])box(M.wood,0,y,-.075,width,.065,.085,{uv:.60});
    box(M.wood,0,.17,.04,width,.045,.26,{uv:.60});
    if(f.board) {
      const count=f.B?3:2;
      for(let i=0;i<count;i++) {
        const xx=(i-(count-1)/2)*.205;
        roundedBox(i%2?M.sport:M.accent,xx,.89,-.010,.17,1.40,.05,.065,soft);
        for(const y of [.61,1.07]) {
          box(M.dark,xx,y,.032,.115,.085,.05);
          box(M.trim,xx,y+.015,.062,.085,.022,.014);
        }
      }
    } else {
      const count=f.B?3:2;
      for(let i=0;i<count;i++) {
        const xx=(i-(count-1)/2)*.19;
        for(const s of [-1,1]) {
          roundedBox(i%2?M.sport:M.accent,xx+s*.038,.91,-.005,.053,1.44,.035,.022,soft);
          box(M.dark,xx+s*.038,.73,.022,.058,.13,.024);
          box(M.trim,xx+s*.038,1.49,.020,.053,.045,.012);
        }
      }
      for(const s of [-1,1]) {
        cylinder(M.brass,s*(width/2-.015),.82,.13,.009,1.28,{seg:6,res:20});
        box(M.dark,s*(width/2-.015),1.43,.13,.025,.10,.025);
      }
    }
  });
}
function sportBadge(M,f) {
  const x=f.right-1.10,y=f.B?2.90:2.76;
  cylinder(M.accent,x,y,f.front+.024,.40,.048,{axis:'z',seg:20,res:20});
  local(x,y,f.front+.052,0,()=>{
    if(f.board) {
      const p=roundedBox(M.sport,0,0,.025,.20,.60,.035,.065,soft);
      transform(p,{rotZ:-24,about:[0,0,.025]});
      for(const s of [-1,1]) {
        const yy=s*.13,xx=-yy*Math.sin(-24*Math.PI/180);
        const binding=box(M.trim,xx,yy*Math.cos(-24*Math.PI/180),.052,.14,.055,.022);
        transform(binding,{rotZ:-24,about:[xx,yy*Math.cos(-24*Math.PI/180),.052]});
      }
    } else {
      for(const s of [-1,1]) {
        const p=roundedBox(M.lamp,s*.09,0,.025,.065,.62,.035,.022,soft);
        transform(p,{rotZ:s*21,about:[s*.09,0,.025]});
        box(M.sport,s*.10,-.025,.052,.075,.10,.023);
      }
    }
  });
}
function rearDoor(M,f) {
  const x=f.cx-.24*f.bw;
  local(x,0,f.back,180,()=>{
    box(M.door,0,1.055,.055,.80,1.75,.05);
    for(const s of [-1,1])box(M.trim,s*.445,1.09,.04,.07,1.82,.08);
    box(M.trim,0,1.965,.04,.96,.07,.08);
    box(M.glass,0,1.49,.09,.50,.40,.018);
    box(M.trim,0,1.49,.111,.025,.40,.018);
    box(M.brass,.15,1.03,.111,.26,.025,.028);
    for(let i=0;i<3;i++)box(M.pipe,0,.45+i*.065,.088,.48,.025,.016);
    box(M.stone,0,.045,.065,1.02,.09,.13);
    box(M.trim,0,.135,.05,.90,.09,.10);
    label(M.labels,[128,64,128,32],0,2.16,.009,.60,.15);
  });
  lamp(M,x+.65,1.86,f.back,180);
}
function utilities(M,f) {
  const ax=f.cx+.12*f.bw,ay=f.B?2.52:2.34,z=f.back;
  for(const s of [-1,1]) {
    box(M.dark,ax+s*.30,ay-.27,z-.06,.04,.04,.12);
    box(M.dark,ax+s*.30,ay-.17,z-.02,.04,.18,.04);
  }
  roundedBox(M.trim,ax,ay,z-.06,.87,.49,.12,.020,soft);
  cylinder(M.dark,ax-.17,ay,z-.127,.16,.014,{axis:'z',seg:12,res:20});
  cylinder(M.steel,ax-.17,ay,z-.141,.05,.010,{axis:'z',seg:8,res:20});
  for(let i=-2;i<=2;i++)box(M.steel,ax-.17,ay+i*.053,z-.141,.27,.013,.009);
  for(let i=0;i<5;i++)box(M.pipe,ax+.23,ay-.14+i*.067,z-.127,.19,.017,.012);
  box(M.trim,ax+.48,ay-.32,z-.023,.045,.63,.046);
  for(const s of [-1,1]) {
    const x=f.cx+s*(f.bw/2-.13);
    cylinder(M.pipe,x,(f.eave+.10)/2,z-.065,.032,f.eave-.10,{seg:8,res:20});
    for(let y=.45;y<f.eave;y+=1.1)box(M.dark,x,y,z-.032,.08,.035,.064);
    box(M.pipe,x,.10,z-.09,.065,.07,.12);
  }
  if(f.B) {
    box(M.pipe,f.cx,f.eave-.055,f.back-.145,f.bw+.05,.055,.06);
    for(const s of [-1,1])box(M.pipe,f.cx+s*(f.bw/2-.13),f.eave-.055,f.back-.10,.055,.055,.15);
  } else for(const s of [-1,1]) {
    box(M.pipe,f.cx+s*(f.bw/2+.125),3.51,f.cz,.05,.05,f.bd+.24);
    box(M.pipe,f.cx+s*(f.bw/2-.01),3.51,f.back-.065,.30,.05,.05);
  }
  local(f.cx+.32*f.bw,1.10,f.back,180,()=>{
    box(M.trim,0,0,.035,1.35,.66,.07);
    box(M.dark,0,0,.078,1.22,.53,.016);
    for(let i=0;i<6;i++)box(M.pipe,0,-.215+i*.086,.095,1.18,.037,.026);
    for(const s of [-1,1])box(M.steel,s*.63,0,.078,.026,.55,.025);
  });
  if(f.B) {
    // The source's low cream unit remains on the back-left slope, not a tower.
    const x=f.cx-.32*f.bw,zz=f.cz-.22*f.bd;
    box(M.trim,x,4.25,zz,.90,.50,.585);
    for(let i=0;i<4;i++)box(M.slate,x,4.10+i*.1067,zz+.306,.72,.04,.03);
  } else {
    const x=f.cx+.30*f.bw,zz=f.cz-.25*f.bd;
    const roofY=3.53+1.15*Math.sqrt(1-((x-f.cx)/((f.bw+.30)/2))**2);
    cylinder(M.steel,x,roofY+.065,zz,.085,.24,{seg:8,res:20});
    cylinder(M.slate,x,roofY+.195,zz,.14,.045,{seg:8,res:20});
  }
}
function exactBounds(row) {
  const ps=allParts().filter(p=>!p.decal),lo=[-row.w/2,0,-row.d/2],hi=[row.w/2,row.h,row.d/2];
  for(let k=0;k<3;k++) {
    const a=Math.min(...ps.map(p=>p.box.min[k])),b=Math.max(...ps.map(p=>p.box.max[k]));
    if(Math.abs(a-lo[k])>.00001||Math.abs(b-hi[k])>.00001)throw Error(`L13 bounds ${k}: ${a} .. ${b}; expected ${lo[k]} .. ${hi[k]}`);
  }
}
export default async function make(row) {
  const f=form(row),materials=[],M={};
  const add=(name,color,extra={})=>M[name]=materials.push({name,color,...extra})-1;
  add('wall',f.B?[.96,.885,.70,1]:[.94,.86,.68,1]);
  add('trim',[.94731,.87137,.70838,1]);add('upper',[.94731,.87137,.70838,1]);
  add('stone',[.57758,.521,.41254,1]);add('slate',[.12214,.17789,.20156,1]);
  add('glass',[.3467,.62396,.55834,1]);add('canopy',[.28315,.36625,.18116,1]);
  add('door',f.B?(f.board?[.19,.105,.255,1]:[.095,.19,.30,1]):[.13843,.26225,.22697,1]);
  add('accent',f.B?(f.board?[.25,.14,.33,1]:[.095,.23,.34,1]):[.11,.31,.25,1]);
  add('sport',rgb(f.board?(f.B?P.lilac:P.clay):f.B?P.sky:P.peach,.80));
  add('brass',[.65837,.43966,.14703,1]);add('dark',rgb(P.charcoal,.33));
  add('steel',rgb(P.steel,.47));add('pipe',rgb(P.teal,.48));
  add('curtain',rgb(f.B?P.lilac:P.peach));add('lamp',rgb(P.butter));
  add('pot',rgb(f.B?P.teal:P.clay,.72));add('soil',rgb(P.charcoal,.24));
  add('leaf',rgb(P.sage,.35));add('leafLight',rgb(P.mint,.49));
  add('wood',[1,1,1,1],{texture:2});add('sign',[1,1,1,1],{texture:0});add('labels',[1,1,1,1],{texture:1});
  shell(M,f,row);entrance(M,f,row);
  for(let i=0;i<2;i++)window(M,f.px+(i?.30:-.30)*f.pw,1.165,f.pf,.23*f.pw+.13,1.23,0,f.board?1:0);
  for(const z of [-.3,0,.3].map(t=>f.cz+t*f.bd))window(M,f.right,2.39,z,.17*f.bd+.13,.78,90);
  street(M,f);rentalRack(M,f);sportBadge(M,f);rearDoor(M,f);utilities(M,f);exactBounds(row);
  // Comparison pass 1: the .55 default shades nested roofs and reception too
  // strongly. Preserve their flat source hues with the requested lighter bake.
  return {materials,textures:await bundleTextures(),bake:{strength:.15}};
}
