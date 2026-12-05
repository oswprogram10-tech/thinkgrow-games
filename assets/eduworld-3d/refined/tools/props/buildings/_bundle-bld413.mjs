import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const SOFT = { seg: 1, res: 6 };
const LABELS = [
  ['눈꽃 산촌집', '12-5'], ['바람막이집', '12-6'], ['햇살 온실집', '12-7'], ['초록 다락집', '12-8'],
];
let signTexture;

async function signs() {
  if (signTexture) return signTexture;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f5e7c9"/>';
  for (let i = 0; i < 4; i++) {
    const y = i * 64;
    svg += `<rect x="4" y="${y + 4}" width="504" height="56" rx="7" fill="${['#315d49','#355762','#426247','#5a6241'][i]}" stroke="#d8bd78" stroke-width="3"/>`;
    svg += `<text x="256" y="${y + 41}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" font-weight="bold" fill="#fff0c5">${LABELS[i][0]}</text>`;
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<rect x="${x + 4}" y="260" width="120" height="0" fill="#fff"/>`;
  }
  // The lower quarter holds four separate house number plaques.
  svg = svg.replace('</svg>', '');
  svg += '<rect x="0" y="192" width="512" height="64" fill="#f5e7c9"/>';
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<rect x="${x + 8}" y="198" width="112" height="50" rx="5" fill="#e7d8b7" stroke="#786647" stroke-width="3"/><text x="${x + 64}" y="232" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" fill="#294f41">${LABELS[i][1]}</text>`;
  }
  signTexture = await drawing(svg + '</svg>', 512, 256);
  return signTexture;
}

const linear = (c, k = 1) => [...c.map(v => (v / 255) * k), 1];

function face(mat, pts) {
  const a = pts[1].map((v, i) => v - pts[0][i]), b = pts[2].map((v, i) => v - pts[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material: mat, positions: pts.flat(), normals: pts.flatMap(() => n),
    uvs: pts.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0,1,2].map(k => Math.min(...pts.map(p => p[k]))), max: [0,1,2].map(k => Math.max(...pts.map(p => p[k]))) } });
}

function doubleFace(mat, pts) { face(mat, pts); face(mat, [...pts].reverse()); }

function local(x, y, z, angle, make) {
  const at = allParts().length; make();
  for (const p of allParts().slice(at)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u/512,(v+rh)/256,(u+rw)/512,(v+rh)/256,(u+rw)/512,v/256,u/512,v/256];
  return p;
}

function mats(kind) {
  const materials = [], M = {};
  const add = (key, name, color) => M[key] = materials.push({ name: `bld413 ${name}`, color }) - 1;
  const walls = [[.96,.87,.70,1],[.77,.78,.59,1],[.93,.86,.68,1],[.88,.84,.66,1]];
  add('wall','warm exterior',walls[kind]); add('wall2','sunlit side wall',kind===1?[.88,.80,.62,1]:[.98,.91,.76,1]);
  add('base','warm stone footing',[.50,.42,.31,1]); add('stone','entry stone',[.77,.68,.51,1]);
  add('trim','cream joinery',[.96,.89,.73,1]); add('roof','deep slate roof',[.12,.16,.18,1]);
  add('edge','slate roof fascia',[.075,.105,.12,1]); add('glass','flat jade glass',[.28,.56,.50,1]);
  add('curtain','linen and interior detail',[.82,.71,.52,1]); add('door','saturated painted door',kind===1?[.10,.24,.17,1]:[.10,.20,.29,1]);
  add('door2','door inset',[.16,.32,.26,1]); add('wood','warm timber',[.43,.27,.14,1]);
  add('dark','charcoal fittings',[.12,.15,.15,1]); add('metal','painted metal',[.38,.46,.43,1]);
  add('pipe','deep green drainpipe',[.23,.33,.28,1]); add('green','roof vegetation',[.22,.43,.18,1]);
  add('leaf','garden leaves',[.22,.43,.19,1]); add('leaf2','fresh leaves',[.40,.59,.25,1]);
  add('pot','terracotta planters',[.60,.27,.16,1]); add('lamp','warm lantern',[1,.70,.28,1]);
  add('board','house sign backing',[.14,.29,.22,1]); add('sign','Korean signs',[1,1,1,1]);
  add('snow','pale trim details',[.89,.86,.75,1]);
  return { materials, M };
}

function roofGable(M, w, d, eave, peak, cz = 0, ridgeMat = M.roof, gableMat = M.roof) {
  const x0=-w/2,x1=w/2,z0=cz-d/2,z1=cz+d/2;
  doubleFace(ridgeMat,[[x0,eave,z1],[x1,eave,z1],[x1,peak,cz],[x0,peak,cz]]);
  doubleFace(ridgeMat,[[x1,eave,z0],[x0,eave,z0],[x0,peak,cz],[x1,peak,cz]]);
  face(gableMat,[[x0,eave,z0+.01],[x0,eave,z1-.01],[x0,peak,cz]]);
  face(gableMat,[[x1,eave,z1-.01],[x1,eave,z0+.01],[x1,peak,cz]]);
  box(M.edge,0,eave-.045,z1-.0225,w,.09,.045); box(M.edge,0,eave-.045,z0+.0225,w,.09,.045);
}

function roofHip(M, w, d, eave, peak, cz, ridgeHalf = null) {
  const x0=-w/2,x1=w/2,z0=cz-d/2,z1=cz+d/2, hh=ridgeHalf??w*.24;
  const a=[-hh,peak,cz],b=[hh,peak,cz];
  doubleFace(M.roof,[[x0,eave,z1],[x1,eave,z1],b,a]);
  doubleFace(M.roof,[[x1,eave,z0],[x0,eave,z0],a,b]);
  doubleFace(M.roof,[[x0,eave,z0],[x0,eave,z1],a]);
  doubleFace(M.roof,[[x1,eave,z1],[x1,eave,z0],b]);
  box(M.edge,0,eave-.04,z1-.0225,w,.08,.045); box(M.edge,0,eave-.04,z0+.0225,w,.08,.045);
}

function roofProfile(M, row) {
  const x0=-row.w/2,x1=row.w/2,z0=-row.d/2,z1=row.d/2;
  const p=[[-row.w/2,2.16],[0,row.h],[row.w/2,2.16]];
  for(let i=0;i<p.length-1;i++) {
    const [xa,ya]=p[i],[xb,yb]=p[i+1];
    doubleFace(M.green,[[xa,ya,z0],[xb,yb,z0],[xb,yb,z1],[xa,ya,z1]]);
  }
  doubleFace(M.green, p.map(([x,y])=>[x,y,z1-.015]));
  doubleFace(M.green, [...p].reverse().map(([x,y])=>[x,y,z0+.015]));
  // Crisp timber edging follows the original bent roof profile.
  for (const z of [z0+.03,z1-.03]) for (let i=0;i<p.length-1;i++) {
    const [xa,ya]=p[i],[xb,yb]=p[i+1],dx=xb-xa,dy=yb-ya,len=Math.hypot(dx,dy),midX=(xa+xb)/2,midY=(ya+yb)/2-.028;
    const r=box(M.wood,midX,midY,z,Math.max(.1,len-.10),.055,.035); transform(r,{rotZ:-Math.atan2(dy,dx)*180/Math.PI,about:[midX,midY,z]});
  }
}

function window(M,x,y,z,w=.76,h=.82,angle=0,detail=0) {
  const side=Math.abs(angle)===90,frameZ=side?.02:.043,frameDepth=side?.035:.07;
  local(x,y,z,angle,()=>{
    // Pale curtains and a sill plant sit just proud of the flat glass so they read at street scale.
    box(M.glass,0,0,.048,w-.12,h-.12,.018);
    for(const s of [-1,1]) box(M.trim,s*(w/2-.035),0,frameZ,.07,h,frameDepth);
    for(const s of [-1,1]) box(M.trim,0,s*(h/2-.035),frameZ,w-.12,.07,frameDepth);
    box(M.trim,0,0,.058,.035,h-.14,.02);
    box(M.trim,0,-.05,.06,w-.14,.035,.02);
    box(M.snow,0,-h/2-.045,side?.015:.03,w+.12,.065,side?.03:.13);
    for(const s of [-1,1]) box(M.curtain,s*(w/2-.11),0,angle===0?.074:.038,.075,h-.18,angle===0?.012:.006);
    if(detail%2===0){box(M.wood,0,-.22,.078,w*.52,.045,.018);box(M.leaf,w*.20,-.10,.084,.11,.15,.04);box(M.pot,w*.20,-.26,.083,.16,.12,.035);}
    else {box(M.curtain,0,-.20,angle===0?.078:.018,w*.45,.08,angle===0?.025:.01);if(angle===0) box(M.snow,-w*.20,.13,.082,.10,.20,.02);}
  });
}

function door(M,x,y0,z,w=.82,h=1.84) {
  const yc=y0+h/2;
  box(M.trim,x,yc,z+.025,w+.15,h+.10,.08);
  box(M.door,x,yc,z+.075,w,h,.055);
  for(const s of [-1,1]) box(M.door2,x+s*w*.22,yc,z+.109,w*.30,h*.69,.018);
  box(M.metal,x+w*.31,yc,z+.124,.026,.18,.02);
  box(M.metal,x+w*.31,yc-.27,z+.12,.025,.035,.025);
  box(M.snow,x,y0+.04,z+.02,w+.20,.08,.14);
}

function frontSign(M,kind,x,y,z,w=1.35) {
  box(M.board,x,y,z,w,.36,.075);
  atlas(M,x,y,z+.041,w-.08,.29,[0,kind*64,512,64]);
  const px=x+w*.43;
  box(M.trim,px,y-.48,z+.02,.34,.22,.055);
  atlas(M,px,y-.48,z+.052,.30,.17,[kind*128,192,128,64]);
}

function entry(M,row,kind,wallZ,opts={}) {
  const x=row.entrance.x,z=opts.z??Math.min(row.entrance.z,row.d/2-.035), y=opts.y0??.12;
  const w=opts.w??.82,h=opts.h??1.82;
  if(z-wallZ>.12) {
    const depth=z-wallZ, mid=(z+wallZ)/2;
    for(const s of [-1,1]) box(M.door,x+s*(w/2+.035),y+h/2,mid,.07,h,depth+.04);
    box(M.trim,x,y+h+.025,mid,w+.14,.07,depth+.08);
  }
  door(M,x,y,z,w,h);
  if(opts.steps!==false) {
    const stepEdge=Math.min(row.d/2-.16,z);
    for(let i=0;i<3;i++) box(M.stone,x,y*.42+i*.075,stepEdge-.36+i*.12,1.0-i*.12,.09,.20);
  }
  const side=x<0?1:-1, sx=Math.max(-row.w/2+.78,Math.min(row.w/2-.78,x+side*.88));
  frontSign(M,kind,sx,opts.signY??2.42,wallZ+.025,Math.min(1.42,row.w*.36));
  const lx=Math.max(-row.w/2+.28,Math.min(row.w/2-.28,x+side*.62));
  box(M.dark,lx,1.94,wallZ+.08,.13,.19,.10); roundedBox(M.lamp,lx,1.94,wallZ+.14,.072,.12,.05,.012,SOFT);
}

function garden(M,x,z,k=1) {
  cylinder(M.pot,x,.13*k,z,.13*k,.26*k,{seg:8,res:8});
  cylinder(M.trim,x,.27*k,z,.145*k,.035*k,{seg:8,res:8});
  box(M.wood,x,.38*k,z,.025,.25*k,.025);
  for(let i=0;i<3;i++) roundedBox(i%2?M.leaf2:M.leaf,x+Math.cos(i*2.1)*.06*k,.49*k+i%2*.045*k,z+Math.sin(i*2.1)*.04*k,.16*k,.17*k,.12*k,.025*k,SOFT);
}

function bench(M,x,z,w=.9) {
  for(const s of [-1,1]) { box(M.dark,x+s*w*.34,.20,z,.045,.38,.22); box(M.dark,x+s*w*.34,.49,z-.08,.035,.34,.035); }
  for(let i=0;i<3;i++) box(M.wood,x,.40,z-.07+i*.075,w,.05,.065);
  box(M.wood,x,.58,z-.08,w,.055,.04); box(M.wood,x,.68,z-.08,w,.055,.04);
}

function utility(M,row,side=1,y=1.65) {
  const x=side*(row.w/2-.035), z=-.28;
  local(side*(row.w/2-.182),y,z,side*90,()=>{
    roundedBox(M.trim,0,0,.065,.64,.42,.14,.018,SOFT);
    box(M.dark,0,0,.145,.42,.30,.025);
    cylinder(M.metal,0,0,.163,.115,.018,{axis:'z',seg:10,res:8});
    for(let i=-2;i<=2;i++) box(M.trim,0,i*.045,.176,.22,.012,.012);
    for(const s of [-1,1]) box(M.dark,s*.25,-.25,.035,.035,.035,.13);
  });
  cylinder(M.pipe,x,(y+.12)/2,row.d/2-.09,.026,y-.12,{seg:8,res:8});
  for(const yy of [.35,y-.2]) box(M.dark,x,yy,row.d/2-.11,.06,.025,.05);
  for(let i=0;i<2;i++) box(i?M.green:M.door,row.w*.27-i*.34,.22,-row.d/2+.17,.27,.44,.18);
}

function commonOutside(M,row,kind,frontZ,windowY=1.62) {
  for(const x of [-row.w/2+.08,row.w/2-.08]) {
    cylinder(M.pipe,x,1.34,-row.d/2+.06,.028,2.55,{seg:8,res:8});
    for(const y of [.36,1.25,2.25]) box(M.dark,x,y,-row.d/2+.10,.065,.026,.065);
  }
  garden(M,-row.w/2+.30,row.d/2-.32,.78); garden(M,row.w/2-.30,row.d/2-.34,.72);
  bench(M,-row.w*.29,row.d/2-.32,.86);
  utility(M,row,-1,1.58);
}

function backWindows(M,row,wallZ,y=1.55) {
  const center=wallZ+.04;
  window(M,-row.w*.23,y,center,.70,.80,180,1);
  window(M,row.w*.23,y,center,.70,.80,180,3);
}

function house005(M,row) {
  const cz=-.39, bodyD=row.d-1.10, front=cz+bodyD/2, eave=3.70;
  box(M.base,0,.18,cz,row.w-.20,.36,bodyD-.10);
  box(M.wall,0,(.36+eave)/2,cz,row.w-.34,eave-.36,bodyD-.28);
  roofHip(M,row.w,row.d,eave,row.h,0,row.w*.23);
  // The original raised entry remains a short timber porch above its three stone risers.
  const frontFace=front-.14,porchFront=row.d/2-.05,deckZ=(frontFace+porchFront)/2,deckD=porchFront-frontFace+.10;
  box(M.wood,0,.57,deckZ,row.w*.52,.16,deckD);
  for(const x of [-row.w*.24,row.w*.24]) for(const z of [front+.11,porchFront-.08]) box(M.wood,x,1.60,z,.10,2.06,.10);
  box(M.wood,0,2.56,deckZ,row.w*.58,.13,deckD-.02);
  const canopyBack=frontFace-.02,canopyFront=porchFront+.015,canopyW=row.w*.48;
  const canopyPts=[[-canopyW/2,3.08,canopyBack],[canopyW/2,3.08,canopyBack],[canopyW/2,2.64,canopyFront],[-canopyW/2,2.64,canopyFront]];
  doubleFace(M.roof,canopyPts);
  doubleFace(M.edge,[[canopyW/2,3.08,canopyBack],[canopyW/2,2.64,canopyFront],[canopyW/2,2.54,canopyFront],[canopyW/2,2.98,canopyBack]]);
  doubleFace(M.edge,[[-canopyW/2,2.64,canopyFront],[-canopyW/2,3.08,canopyBack],[-canopyW/2,2.98,canopyBack],[-canopyW/2,2.54,canopyFront]]);
  for(let i=0;i<3;i++) box(M.stone,0,.12+i*.16,row.d/2-.48+i*.14,1.14-i*.14,.14,.24);
  for(const x of [-1,1]) { window(M,x*.82,1.55,frontFace-.04,.72,.84,0,x<0?0:1); }
  entry(M,row,0,frontFace,{z:row.d/2-.14,y0:.59,w:.82,h:1.76,signY:2.84,steps:false});
  commonOutside(M,row,0,front,1.56);
  const backFace=cz-(bodyD-.28)/2;
  backWindows(M,row,backFace,1.62);
  window(M,row.w/2-.21,1.55,-.42,.72,.82,90,3);
  const ventZ=cz-.62,roofY=eave+(row.h-eave)*(1-Math.abs(ventZ)/(row.d/2));
  box(M.wood,.78,roofY-.025,ventZ,.24,.10,.20);
  box(M.edge,.78,roofY+.045,ventZ,.36,.06,.30);
  box(M.snow,.78,roofY+.115,ventZ,.32,.08,.26);
}

function house006(M,row) {
  const front=.78, back=-row.d/2+.08, mainD=front-back, eave=2.61;
  // Rear crossbar plus a long left return preserves the original L-shaped plan and entry recess.
  box(M.base,0,.13,(front+back)/2,row.w-.16,.26,mainD-.06);
  box(M.wall,0,(.26+eave)/2,(front+back)/2,row.w-.30,eave-.26,mainD-.25);
  const wingX=-.69,wingW=row.w/2+wingX,wingZ=(row.d/2+front)/2,wingD=row.d/2-front;
  box(M.base,( -row.w/2+wingX)/2,.13,wingZ,wingW,.26,wingD);
  box(M.wall,(-row.w/2+wingX)/2+.05,(.26+eave)/2,wingZ,wingW-.10,eave-.26,wingD);
  roofGable(M,row.w,mainD,eave,row.h,(front+back)/2,M.roof,M.roof);
  roofGable(M,wingW,wingD,eave,3.38,wingZ,M.roof,M.roof);
  box(M.edge,0,eave-.06,-row.d/2+.035,row.w,.09,.07);
  // Porch door lands at the catalog interaction point in the inside corner of the L.
  const frontFace=front-.125;
  window(M,-1.42,1.55,frontFace-.04,.78,.83,0,0); window(M,1.53,1.55,frontFace-.04,.74,.83,0,1);
  entry(M,row,1,frontFace,{z:front+.02,signY:2.38});
  // Return windows face the courtyard and the outer side, giving the L wing its original rhythm.
  window(M,-row.w/2+.088,1.54,1.58,.74,.8,-90,3);
  window(M,-row.w/2+.088,1.54,2.00,.68,.78,-90,3);
  commonOutside(M,row,1,front,1.55);
  const backFace=back+.125;
  backWindows(M,row,backFace,1.55);
  window(M,row.w/2-.228,1.58,-.82,.72,.82,90,3);
  // Snow guard and compact chimney on the main roof.
  box(M.wood,-1.55,2.72,front+.34,.11,.12,.72);
  box(M.wood,1.53,3.05,-.74,.28,.52,.28); box(M.edge,1.53,3.32,-.74,.38,.08,.38);
}

function house007(M,row) {
  const front=.96,back=-row.d/2+.18,mainD=front-back,eave=3.0;
  box(M.base,0,.15,(front+back)/2,row.w-.18,.30,mainD-.05);
  box(M.wall,0,(.30+eave)/2,(front+back)/2,row.w-.34,eave-.30,mainD-.22);
  roofGable(M,row.w,row.d-.54,eave,row.h,-.08,M.roof,M.roof);
  // A shallow glazed sunroom projects from the south wall, with a framed door at its marker.
  const sunFront=row.entrance.z+.015,sunBack=front-.10,sunD=sunFront-sunBack,sunZ=(sunFront+sunBack)/2;
  const bayX=-.52,bayW=1.72,doorZ=sunFront+.012;
  box(M.base,bayX,.12,sunZ,bayW,.24,sunD);
  // Solid painted gable-entry room keeps the original projecting sunroom silhouette;
  // its side glazing and warm interior detail provide the greenhouse character.
  box(M.wall2,bayX-.39,1.18,doorZ,bayW-.78,1.80,.08);
  box(M.wall2,bayX+.62,1.18,doorZ,.50,1.80,.08);
  box(M.wall2,bayX+.10,2.06,doorZ,.68,.12,.08);
  for(const s of [-1,1]) local(bayX+s*(bayW/2-.03),1.25,sunZ,s*90,()=>{
    box(M.glass,0,0,.01,sunD-.10,1.72,.02);
    for(const z of [-sunD*.30,0,sunD*.30]) box(M.trim,z,0,.035,.055,1.78,.07);
    for(const y of [-.78,-.60,.78]) box(M.trim,0,y,.035,sunD-.08,.05,.07);
  });
  roofGable(M,bayW+.18,sunD+.08,2.12,2.91,sunZ,M.roof,M.roof);
  box(M.wood,-1.05,.72,sunFront-.22,.44,.05,.16); box(M.pot,.14,.60,sunFront-.22,.18,.3,.16);
  box(M.leaf,.14,.91,sunFront-.22,.30,.34,.15);
  entry(M,row,2,sunFront,{z:Math.min(row.entrance.z,row.d/2-.035),signY:2.12,w:.78,h:1.82});
  const frontFace=front-.11;
  window(M,-1.30,1.54,frontFace-.04,.76,.82,0,0); window(M,1.30,1.54,frontFace-.04,.76,.82,0,1);
  window(M,-row.w/2+.208,1.57,-.55,.72,.80,-90,3); window(M,row.w/2-.208,1.57,-.60,.72,.80,90,3);
  for(const x of [-row.w/2+.08,row.w/2-.08]) cylinder(M.pipe,x,1.32,-row.d/2+.1,.027,2.5,{seg:8,res:8});
  box(M.base,0,.12,row.d/2-.025,row.w-.50,.24,.05);
  box(M.base,0,.12,-row.d/2+.025,row.w-.15,.24,.05);
  garden(M,-row.w/2+.29,row.d/2-.30,.72); garden(M,row.w/2-.29,row.d/2-.30,.72);
  bench(M,-1.38,row.d/2-.34,.82); utility(M,row,-1,1.58);
  backWindows(M,row,back+.11,1.55);
  const roofY=eave+(row.h-eave)*(1-Math.abs(-.78)/((row.d-.54)/2));
  box(M.wood,.84,roofY+.035,-.78,.24,.07,.20); box(M.edge,.84,roofY+.105,-.78,.36,.07,.30);
  box(M.snow,.84,roofY+.17,-.78,.32,.06,.26);
}

function house008(M,row) {
  const front=row.d/2-.27,back=-row.d/2+.22,wallTop=2.16,cz=(front+back)/2;
  box(M.base,0,.12,cz,row.w-.12,.24,front-back-.08);
  box(M.wall,0,(.24+wallTop)/2,cz,row.w-.28,wallTop-.24,front-back-.25);
  roofProfile(M,row);
  // Deep gable windows and a compact recessed porch remain within the kinked turf roof silhouette.
  const frontFace=front-.125;
  for(const x of [-1.20,1.20]) window(M,x,1.38,frontFace-.04,.72,.82,0,x<0?0:1);
  window(M,-row.w/2+.178,1.38,-.50,.66,.76,-90,3); window(M,row.w/2-.178,1.38,-.55,.66,.76,90,3);
  entry(M,row,3,frontFace,{z:Math.min(row.entrance.z-.04,row.d/2-.035),signY:2.26,w:.80,h:1.82});
  // A small timbered loft dormer with its own slate cap marks the attic without changing the roof outline.
  const dx=.66,dz=row.d/2-.126,atticY=3.42;
  box(M.wall2,dx,atticY+.30,dz,.86,.60,.25);
  roofGable(M,.98,.25,atticY+.60,row.h,dz,M.roof,M.wall2);
  window(M,dx,atticY+.31,dz+.03,.49,.43,0,1);
  for(const x of [-row.w/2+.08,row.w/2-.08]) cylinder(M.pipe,x,1.20,back+.12,.027,2.25,{seg:8,res:8});
  garden(M,-row.w/2+.26,row.d/2-.30,.72); garden(M,row.w/2-.27,row.d/2-.30,.70);
  bench(M,-1.24,row.d/2-.30,.82); utility(M,row,-1,1.50);
  backWindows(M,row,back+.125,1.43);
}

async function make(row,kind,build) {
  const { materials, M }=mats(kind);
  build(M,row);
  return { materials, textures:[await signs()], bake:{ strength:.15 } };
}
export const make005 = row => make(row,0,house005);
export const make006 = row => make(row,1,house006);
export const make007 = row => make(row,2,house007);
export const make008 = row => make(row,3,house008);
