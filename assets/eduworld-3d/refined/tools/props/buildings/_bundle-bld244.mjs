import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { stationTextures } from './_bundle-bld244-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const norm = v => { const l = Math.hypot(...v); return v.map(n => n / l); };

// Measured from all four source GLBs; the larger type keeps its left return
// canopy, actual triangular gables, and the clock tower at the original location.
function form(row, B) {
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  return { bw, bd, cx, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2,
    top: B ? 3.13 : 2.78, outer: row.d / 2, ww: bw * .115 + .13,
    wx: [-.37, -.185, .185, .37].map(t => cx + bw * t) };
}

function face(material, vertices) {
  const [a, b, c] = vertices, u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const n = norm([u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0,1,2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0,1,2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function beam(mat, a, b, thickness = .025, depth = thickness) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  const p = box(mat, 0, 0, 0, thickness, len, depth);
  const angle = Math.atan2(d[2], d[1]) * 180 / Math.PI;
  transform(p, { rotX: angle, rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function atlas(mat, x, y, z, w, h, rect, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u/tw,(v+rh)/th,(u+rw)/tw,(v+rh)/th,(u+rw)/tw,v/th,u/tw,v/th];
  return p;
}

function hip(M, x, z, w, d, eave, ridge, seams = false) {
  const xl=x-w/2, xr=x+w/2, back=z-d/2, front=z+d/2;
  const fl=[xl,eave,front], fr=[xr,eave,front], bl=[xl,eave,back], br=[xr,eave,back];
  const rl=[x-w/4,ridge,z], rr=[x+w/4,ridge,z];
  face(M.roof,[fl,fr,rr,rl]); face(M.roof,[br,bl,rl,rr]);
  face(M.roof,[bl,fl,rl]); face(M.roof,[fr,br,rr]);
  for (const s of [-1,1]) {
    box(M.edge,x,eave,z+s*d/2,w,.12,.1);
    box(M.edge,x+s*w/2,eave,z,.1,.12,d);
  }
  box(M.edge,x,ridge-.015,z,w/2,.03,.075);
  if (seams) for (let i = -3; i <= 3; i++) {
    const xx = x + i * w / 15;
    for (const s of [-1,1]) beam(M.seam,[xx,eave+.006,z+s*(d/2-.035)],[xx,ridge+.006,z+s*.03],.012);
  }
}

function mainRoof(M, f, B) {
  const w=f.bw+.5, d=f.bd+.5, x=f.cx, z=f.cz;
  if (!B) {
    hip(M,x,z,w,d,2.78,3.23,true);
    // Retain the vent's original 0.90 x 0.585 head, now supported down to the roof.
    box(M.trim,0,3.48,-1.275,.74,.64,.48);
    box(M.trim,0,3.75,-1.275,.9,.5,.585);
    box(M.dark,0,3.75,-.975,.73,.35,.014);
    for (let i=0;i<4;i++) box(M.edge,0,3.60+i*.09,-.958,.72,.035,.028);
    box(M.trim,0,3.97,-1.275,.9,.06,.585);
    return;
  }
  const e=3.13, r=4.03, xl=x-w/2, xr=x+w/2;
  face(M.roof,[[xl,e,z+d/2],[xr,e,z+d/2],[xr,r,z],[xl,r,z]]);
  face(M.roof,[[xr,e,z-d/2],[xl,e,z-d/2],[xl,r,z],[xr,r,z]]);
  face(M.roof,[[xl,e,z-d/2],[xl,e,z+d/2],[xl,r,z]]);
  face(M.roof,[[xr,e,z+d/2],[xr,e,z-d/2],[xr,r,z]]);
  for (const s of [-1,1]) box(M.edge,x,e-.05,z+s*d/2,w,.12,.09);
  cylinder(M.edge,x,4.055,z,.05,w,{axis:'x',seg:6,res:20});
  for (let i=-5;i<=5;i++) for (const s of [-1,1]) {
    const xx=x+i*w/12;
    beam(M.seam,[xx,e+.007,z+s*(d/2-.02)],[xx,r+.007,z+s*.025],.012);
  }
  // Original clock tower, including its separate hipped cap and plinth.
  const tx=f.cx-.3*f.bw, tz=f.cz+.2;
  box(M.plinth,tx,3.82,tz,1.3,.16,1.3);
  box(M.wall,tx,4.575,tz,1.15,1.35,1.15);
  for (const s of [-1,1]) for (const t of [-1,1]) box(M.trim,tx+s*.543,4.575,tz+t*.543,.064,1.35,.064);
  box(M.trim,tx,5.18,tz,1.24,.14,1.24);
  hip(M,tx,tz,1.55,1.55,5.25,5.95);
  cylinder(M.brass,tx,4.6,tz+.603,.386,.035,{axis:'z',seg:24,res:20});
  cylinder(M.trim,tx,4.6,tz+.625,.35,.018,{axis:'z',seg:24,res:20});
  for (let i=0;i<12;i++) {
    const a=i*Math.PI/6;
    const p=box(M.dark,0,.291,0,i%3===0?.026:.016,i%3===0?.075:.038,.012);
    transform(p,{rotZ:-i*30,move:[tx,4.6,tz+.641]});
  }
  beam(M.dark,[tx,4.6,tz+.654],[tx-.105,4.76,tz+.654],.026);
  beam(M.dark,[tx,4.6,tz+.657],[tx+.208,4.65,tz+.657],.019);
  cylinder(M.brass,tx,4.6,tz+.668,.033,.018,{axis:'z',seg:8,res:20});
  box(M.dark,tx,4.58,tz-.582,.58,.61,.022);
  for (let i=0;i<5;i++) box(M.trim,tx,4.35+i*.105,tz-.602,.55,.034,.026);
}

function windowPane(M, x,y,z,w,h, facing='+z', display=0) {
  const start=allParts().length;
  box(M.glass,0,0,.071,w-.13,h-.13,.025);
  for (const s of [-1,1]) {
    box(M.trim,s*(w/2-.0325),0,.046,.065,h,.075);
    box(M.trim,0,s*(h/2-.0325),.046,w-.13,.065,.075);
  }
  box(M.trim,0,0,.105,.035,h-.13,.024);
  box(M.trim,0,-.0475,.105,w-.13,.035,.024);
  box(M.trim,0,-h/2-.005,.095,w+.09,.07,.19);
  // Shallow interior silhouettes remain inside the surrounding frame recess.
  if (display===1) {
    box(M.wood,0,-.32,.092,w-.22,.045,.015);
    box(M.dark,-w*.19,-.17,.09,.22,.22,.012);
    box(M.paper,w*.23,.15,.09,.19,.32,.012);
    box(M.accent,w*.23,.25,.103,.16,.035,.008);
  } else if (display===2) {
    for (const s of [-1,1]) {
      box(M.accent,s*w*.22,-.27,.091,.22,.22,.014);
      box(M.brass,s*w*.22,-.42,.094,.23,.035,.016);
    }
    box(M.curtain,w*.38,.17,.09,.07,h-.24,.014);
  } else {
    box(M.curtain,-w*.37,.02,.089,.09,h-.23,.012);
    box(M.pot,w*.23,-h/2+.13,.091,.14,.14,.012);
    box(M.leaf,w*.23,-h/2+.27,.092,.21,.16,.014);
  }
  const rotY=facing==='+x'?90:facing==='-x'?-90:facing==='-z'?180:0;
  for (const p of allParts().slice(start)) transform(p,{rotY,move:[x,y,z]});
}

function canopy(M,f,row,B) {
  const cw=B?row.w-.15:row.w, cx=B?.075:0, front=row.d/2;
  // Solid 13 cm green slab, retaining the original two metre projection.
  box(M.canopy,cx,2.445,front-1,cw,.13,2);
  box(M.canopy,cx,2.445,f.front+.025,cw-.5,.13,.06);
  for (const s of [-1,1]) {
    const xx=cx+s*(cw/2-.1);
    box(M.post,xx,1.19,front-.1,.1,2.38,.1);
    box(M.brass,xx,.055,front-.1,.14,.11,.14);
    beam(M.post,[xx,1.99,front-.1],[xx,2.38,front-.48],.065);
  }
  box(M.post,cx,2.345,front-.1,cw-.1,.07,.075);
  if (B) {
    const x=-row.w/2+.55;
    box(M.canopy,x,2.445,f.cz,1.1,.13,f.bd+1);
    for (const s of [-1,1]) box(M.post,x+s*.5,1.19,f.cz+f.bd/2+.4,.1,2.38,.1);
    box(M.post,x,2.345,f.cz+f.bd/2+.4,1.1,.07,.075);
  }
  for (const dx of [-f.bw*.27,f.bw*.27]) {
    box(M.dark,f.cx+dx,2.355,front-1.12,.55,.06,.17);
    box(M.lamp,f.cx+dx,2.317,front-1.12,.48,.016,.12);
  }
  for (let i=0;i<2;i++) {
    const xx=f.cx+(i?1:-1)*f.bw*.375, zz=front-.63;
    for (const s of [-1,1]) box(M.brass,xx+s*.09,2.30,zz,.018,.17,.018);
    box(M.accent,xx,2.10,zz,.31,.33,.045);
    atlas(M.labels,xx,2.10,zz+.03,.25,.29,[80+i*24,64,24,32]);
    atlas(M.labels,xx,2.10,zz-.03,.25,.29,[80+i*24,64,24,32],'-z');
  }
  // Standing board carried by two short feet, just above the canopy fascia.
  for (const s of [-1,1]) box(M.brass,f.cx+s*1.18,2.59,front-.12,.045,.17,.045);
  box(M.accent,f.cx,2.88,front-.095,3.65,.55,.075);
  atlas(M.sign,f.cx,2.88,front-.052,3.54,.48,[0,row.short.includes('-11-')?0:128,512,128],'+z',512,256);
  atlas(M.sign,f.cx,2.88,front-.138,3.54,.48,[0,row.short.includes('-11-')?0:128,512,128],'-z',512,256);
}

function entrance(M,f,row) {
  const x=row.entrance.x, z=Math.min(row.entrance.z-.15,f.outer)-.075, rear=f.front+.11;
  // The interaction marker is 15 cm outside the catalog bounding box. A narrow
  // glazed vestibule brings the original central doorway to that approach.
  const dd=z-rear, cy=1.08, top=2.02;
  for (const s of [-1,1]) {
    box(M.glass,x+s*.485,1.09,rear+dd/2,.025,1.66,dd);
    box(M.trim,x+s*.5,1.075,z,.065,1.89,.08);
    for (const yy of [.23,1.93]) box(M.trim,x+s*.5,yy,rear+dd/2,.065,.06,dd+.04);
    box(M.trim,x+s*.5,1.075,rear,.065,1.89,.075);
    box(M.door,x+s*.225,1.065,z+.004,.435,1.77,.056);
    box(M.glass,x+s*.225,1.30,z+.039,.33,.94,.012);
    box(M.brass,x+s*.09,.99,z+.054,.022,.29,.027);
    box(M.brass,x+s*.225,.57,z+.039,.34,.034,.016);
  }
  box(M.trim,x,top,z,1.13,.1,.11);
  box(M.plinth,x,.045,z-.04,1.25,.09,.23);
  box(M.trim,x,.118,z-.07,1.12,.056,.22);
  box(M.dark,x,.151,z-.03,.77,.012,.14);
  for(let i=-3;i<=3;i++) box(M.brass,x+i*.085,.160,z-.03,.035,.006,.035);
  atlas(M.labels,x,1.80,z+.039,.38,.095,[128,64,128,32]);
  box(M.dark,x,2.35,z-.35,.028,.08,.028);
  cylinder(M.accent,x,2.28,z-.35,.13,.06,{seg:10,res:20});
  box(M.lamp,x,2.23,z-.35,.15,.05,.15);
  // Existing wall opening and original door behind the vestibule remain visible.
  box(M.door,x,1.065,f.front+.091,.95,1.77,.06);
  for (const s of [-1,1]) box(M.trim,x+s*.535,1.065,f.front+.08,.065,1.77,.08);
  box(M.trim,x,1.98,f.front+.08,1.13,.065,.08);
  box(M.dark,x+.69,1.91,f.front+.092,.16,.23,.18);
  box(M.lamp,x+.69,1.91,f.front+.191,.11,.15,.025);
  const numberColumn=(row.short.includes('-11-')?0:2)+(row.h>4?1:0);
  atlas(M.labels,x-.74,1.94,f.front+.013,.29,.13,[numberColumn*64,0,64,32]);
}

function board(M,x,y,z,which=0,facing='+z') {
  const start=allParts().length;
  box(M.accent,0,0,.034,.65,.88,.068);
  atlas(M.labels,0,0,.074,.57,.78,[which?128:0,96,128,96]);
  const rotY=facing==='-z'?180:facing==='+x'?90:facing==='-x'?-90:0;
  for(const p of allParts().slice(start)) transform(p,{rotY,move:[x,y,z]});
}

function bench(M,x,z,w=1.2) {
  for(const s of [-1,1]) {
    box(M.dark,x+s*w*.35,.2,z,.065,.4,.34);
    box(M.dark,x+s*w*.35,.55,z-.15,.045,.42,.045);
  }
  for(let i=0;i<3;i++) box(M.wood,x,.425,z-.12+i*.12,w,.055,.095);
  for(let i=0;i<2;i++) box(M.wood,x,.63+i*.11,z-.17,w,.08,.045);
}

function foliage(mat,x,y,z,rx,ry,rz) {
  const vertices=[[x,y+ry,z],[x,y-ry,z]];
  for(let i=0;i<8;i++) {const a=i*Math.PI/4;vertices.push([x+Math.cos(a)*rx,y,z+Math.sin(a)*rz]);}
  for(let i=0;i<8;i++) {
    face(mat,[vertices[0],vertices[2+(i+1)%8],vertices[2+i]]);
    face(mat,[vertices[1],vertices[2+i],vertices[2+(i+1)%8]]);
  }
}

function plant(M,x,z,s=1) {
  cylinder(M.pot,x,.16*s,z,.18*s,.32*s,{seg:8,res:20});
  cylinder(M.trim,x,.31*s,z,.19*s,.045*s,{seg:8,res:20});
  box(M.post,x,.46*s,z,.025,.3*s,.025);
  foliage(M.leaf,x,.66*s,z,.24*s,.25*s,.2*s);
  foliage(M.leafLight,x+.10*s,.56*s,z+.05*s,.17*s,.17*s,.17*s);
}

function rearDetails(M,f,row,B) {
  const z=f.back,x=f.cx-.22*f.bw;
  // A true framed service door, step and handle, never a painted rectangle.
  for(const s of [-1,1]) box(M.trim,x+s*.41,1.045,z-.041,.065,1.83,.082);
  box(M.trim,x,1.99,z-.041,.885,.065,.082);
  box(M.door,x,1.035,z-.091,.75,1.75,.065);
  box(M.glass,x,1.49,z-.129,.55,.45,.012);
  box(M.brass,x-.26,.96,z-.15,.035,.2,.035);
  box(M.plinth,x,.065,z-.12,.99,.13,.25);
  box(M.trim,x,.16,z-.09,.87,.06,.19);
  atlas(M.labels,x,2.18,z-.012,.72,.16,[0,192,128,32],'-z');
  box(M.dark,x+.63,1.83,z-.065,.16,.24,.13);
  box(M.lamp,x+.63,1.83,z-.141,.11,.16,.025);
  const acx=f.cx+f.bw*.31, acy=B?2.25:2.04;
  for(const s of [-1,1]) box(M.dark,acx+s*.27,acy-.265,z-.12,.045,.04,.24);
  roundedBox(M.trim,acx,acy,z-.135,.78,.49,.22,.025,{seg:1,res:20});
  cylinder(M.dark,acx-.13,acy,z-.252,.17,.014,{axis:'z',seg:12,res:20});
  cylinder(M.steel,acx-.13,acy,z-.264,.058,.012,{axis:'z',seg:8,res:20});
  for(let i=0;i<5;i++) box(M.steel,acx+.23,acy-.15+i*.075,z-.251,.15,.025,.012);
  box(M.trim,acx+.42,acy-.22,z-.025,.045,.68,.045);
  for(const sx of [-1,1]) {
    const xx=f.cx+sx*(f.bw/2-.11);
    cylinder(M.pipe,xx,(f.top+.14)/2,z-.055,.035,f.top-.14,{seg:8,res:20});
    for(const yy of [.43,1.55,2.55]) if(yy<f.top) box(M.brass,xx,yy,z-.025,.085,.035,.065);
    cylinder(M.pipe,xx,.14,z-.10,.035,.16,{axis:'z',seg:8,res:20});
  }
  windowPane(M,f.cx+f.bw*.075,1.45,z,1.07,1.13,'-z',0);
  windowPane(M,f.right,1.5,f.cz+.4,1.21,1.24,'+x',2);
  for(let i=0;i<2;i++) {
    const xx=f.cx+f.bw*.04+i*.38;
    box(i?M.canopy:M.accent,xx,.27,z-.12,.3,.5,.2);
    box(M.dark,xx,.535,z-.12,.33,.04,.22);
    atlas(M.labels,xx,.33,z-.226,.24,.09,[0,224,85,32],'-z');
  }
  board(M,f.cx-f.bw*.39,1.42,z,1,'-z');
}

function street(M,f,row,B,kind) {
  const z=f.outer-.57;
  bench(M,f.cx+f.bw*.285,z,1.4);
  plant(M,f.cx-f.bw*.40,f.outer-.44,.88);
  plant(M,f.cx+f.bw*.43,f.outer-.48,.76);
  board(M,f.cx-f.bw*.27,1.55,f.front+.014,kind==='border'?0:1);
  const x=f.cx-f.bw*.16;
  if(kind==='border') {
    // Grounded baggage trolley with a pair of clearly separate suitcases.
    box(M.steel,x,.1875,z,.65,.055,.42);
    for(const s of [-1,1]) cylinder(M.dark,x+s*.25,.08,z,.08,.055,{axis:'x',seg:8,res:20});
    for(const s of [-1,1]) box(M.steel,x+s*.28,.52,z-.2,.025,.65,.025);
    box(M.steel,x,.85,z-.2,.58,.025,.025);
    for(let i=0;i<2;i++) {
      box(i?M.accent:M.post,x-.16+i*.31,.44+i*.04,z,.25,.45+i*.08,.3);
      box(M.brass,x-.16+i*.31,.68+i*.08,z,.12,.035,.04);
    }
    atlas(M.labels,x,.35,z+.16,.44,.10,[85,224,85,32]);
  } else {
    // Compact drinks kiosk underneath the original platform canopy.
    roundedBox(M.accent,x,.75,z-.02,.60,1.5,.42,.035,{seg:1,res:20});
    box(M.glass,x,.94,z+.198,.44,.73,.018);
    for(let j=0;j<2;j++) for(let i=0;i<3;i++) {
      box([M.paper,M.post,M.canopy][i],x+(i-1)*.125,.77+j*.30,z+.213,.075,.18,.018);
    }
    box(M.dark,x,.28,z+.206,.38,.17,.025);
    atlas(M.labels,x,1.36,z+.205,.43,.16,[170,224,86,32]);
    // A small striped cafe awning sits on the side wall below the main eave.
    const start=allParts().length;
    const awning=box(M.accent,0,0,.17,1.39,.065,.35);
    transform(awning,{rotX:12});
    for(let i=0;i<5;i++) {
      const stripe=box(M.trim,-.55+i*.275,.035,.17,.105,.012,.35);
      transform(stripe,{rotX:12});
    }
    for(const p of allParts().slice(start)) transform(p,{rotY:90,move:[f.right,2.23,f.cz+.4]});
    atlas(M.labels,f.right+.016,2.55,f.cz+.4,.76,.17,[128,192,128,32],'+x');
  }
  if(B) {
    const bx=f.left-.27,bz=f.cz+.2;
    // Small rack within the existing return canopy, no surrounding paving.
    for(const t of [-1,1]) {
      box(M.steel,bx,.30,bz+t*.28,.035,.6,.035);
      box(M.steel,bx,.60,bz+t*.28,.40,.035,.035);
      box(M.steel,bx+.18,.30,bz+t*.28,.035,.6,.035);
    }
    atlas(M.labels,f.cx+f.bw*.27,2.70,f.front+.013,1.08,.22,[0,kind==='border'?32:192,128,32]);
  }
}

export async function makeStation(row,kind) {
  const B=row.h>4, f=form(row,B), materials=[],M={};
  const add=(name,color,extra={})=>M[name]=materials.push({name,color,...extra})-1;
  add('wall', B?[.87,.727,.49,1]:[.863,.776,.604,1]);
  add('trim',[.947,.871,.708,1]); add('plinth',[.578,.521,.413,1]);
  add('roof',[.122,.178,.202,1]); add('edge',[.122,.178,.202,1]);
  add('seam',[.145,.203,.221,1]); add('glass',[.347,.624,.558,1]);
  add('canopy',B?[.34,.398,.178,1]:[.283,.366,.181,1]);
  add('post',[.617,.402,.165,1]); add('door',B?[.18,.265,.21,1]:[.138,.262,.227,1]);
  add('accent',kind==='border'?(B?[.10,.25,.26,1]:[.09,.24,.19,1]):(B?[.36,.12,.09,1]:[.28,.16,.11,1]));
  add('brass',rgb(P.brass,.68)); add('steel',rgb(P.steel,.48));
  add('dark',rgb(P.charcoal,.37)); add('pipe',rgb(P.teal,.50));
  add('pot',rgb(P.clay,.83)); add('leaf',rgb(P.sage,.40)); add('leafLight',rgb(P.mint,.54));
  add('paper',rgb(P.cream)); add('curtain',rgb(B?P.butter:P.peach,.9)); add('lamp',rgb(P.butter));
  add('wood',[1,1,1,1],{texture:2}); add('brick',[1,1,1,1],{texture:3});
  add('sign',[1,1,1,1],{texture:0}); add('labels',[1,1,1,1],{texture:1});
  box(M.plinth,f.cx,.10,f.cz,f.bw+.15,.16,f.bd+.15);
  box(M.wall,f.cx,(f.top+.18)/2,f.cz,f.bw,f.top-.18,f.bd);
  box(M.brick,f.cx,.31,f.cz,f.bw+.014,.26,f.bd+.014,{uv:1.7});
  for(const s of [-1,1]) {
    box(M.trim,f.cx+s*(f.bw/2-.045),(f.top+.18)/2,f.front+.012,.09,f.top-.18,.035);
    box(M.trim,f.cx+s*(f.bw/2-.045),(f.top+.18)/2,f.back-.012,.09,f.top-.18,.035);
  }
  box(M.trim,f.cx,f.top-.12,f.front+.016,f.bw,.12,.05);
  mainRoof(M,f,B);
  for(let i=0;i<f.wx.length;i++) windowPane(M,f.wx[i],1.47,f.front,f.ww,1.48,'+z',i<2?1:2);
  canopy(M,f,row,B);
  entrance(M,f,row);
  rearDetails(M,f,row,B);
  street(M,f,row,B,kind);
  return {materials,textures:await stationTextures(),bake:{strength:.15}};
}
