// Faithful science cutaways: original shell, roof, structural sections and equipment,
// with a shared set of neighbourhood fittings and scientific instrument details.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, tileTexture, woodTexture, brickTexture } from '../../style.mjs';
import { ORIGINALS, loadGlb, sourceComponents } from './_bundle-bld021-source.mjs';

const TITLES = ['원자분수 시계 연구동', '광격자 시계 연구동', '중성부력 우주훈련 수조동', '인체 원심가속 훈련동'];
const SUBTITLES = ['ATOMIC FOUNTAIN · TIME LAB', 'OPTICAL LATTICE · TIME LAB', 'NEUTRAL BUOYANCY · SPACE TRAINING', 'HUMAN CENTRIFUGE · TRAINING'];
// Palette entries are sRGB, while the game treats GLB material factors as linear.
const rgb = c => [...c.map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}),1];
const B = (m,x,y,z,w,h,d) => box(m,x,y,z,w,h,d);
const C = (m,x,y,z,r,h,axis='y',seg=12) => cylinder(m,x,y,z,r,h,{axis,seg,res:10});
const R = (m,x,y,z,w,h,d,r=.02) => roundedBox(m,x,y,z,w,h,d,r,{seg:1,res:20});
const XML = 'xmlns="http://www.w3.org/2000/svg"';
let cachedTextures;

async function sharedTextures() {
  if (!cachedTextures) cachedTextures = Promise.all([
    drawing(`<svg ${XML} width="256" height="256">${TITLES.map((name,i)=>`<g transform="translate(0 ${i*64})"><rect width="256" height="64" fill="#5c708c"/><rect x="3" y="3" width="250" height="58" rx="4" stroke="#b2decd" stroke-width="2" fill="none"/><text x="128" y="29" fill="#f8f4e8" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i===2?16:19}">${name}</text><text x="128" y="47" fill="#f0dea0" text-anchor="middle" font-family="sans-serif" font-size="8">${SUBTITLES[i]}</text><circle cx="14" cy="50" r="2" fill="#f8f4e8"/><circle cx="242" cy="50" r="2" fill="#f8f4e8"/></g>`).join('')}</svg>`,256,256),
    drawing(`<svg ${XML} width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/>
      ${Array.from({length:16},(_,i)=>{const x=(i%4)*64,y=Math.floor(i/4)*64;return `<rect x="${x+2}" y="${y+2}" width="60" height="60" rx="4" fill="${i<4?'#5c708c':i===4?'#567e7c':'#f8f4e8'}" stroke="#b2decd" stroke-width="2"/>`;}).join('')}
      ${['541','542','543','544'].map((n,i)=>`<text x="${i*64+32}" y="30" font-family="sans-serif" font-size="21" text-anchor="middle" fill="#f8f4e8">${n}</text><text x="${i*64+32}" y="49" font-family="WenQuanYi Zen Hei" font-size="10" text-anchor="middle" fill="#f0dea0">과학마을</text>`).join('')}
      <path d="M5 100H13L17 91 23 106 29 81 34 106 40 95H59" stroke="#b2decd" stroke-width="2" fill="none"/><text x="31" y="119" text-anchor="middle" font-size="8" fill="#f0dea0">09:41:08</text>
      <text x="96" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5c708c">안전 제일</text><path d="M80 99H112M80 106H108M80 113H110" stroke="#78b2b0" stroke-width="3"/>
      <text x="160" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#5c708c">연구 중</text><text x="160" y="108" text-anchor="middle" font-size="15" fill="#ce9678">●</text>
      <text x="224" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">우주훈련</text><circle cx="224" cy="109" r="10" fill="#b0d0e0"/><path d="M214 111L231 102M220 118L229 99" stroke="#f8f4e8" stroke-width="3"/>
      <text x="32" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">초정밀 시간</text><path d="M10 178H54M13 180V158" stroke="#5c708c"/><path d="M15 175L22 171 30 173 37 164 44 168 52 155" fill="none" stroke="#78b2b0" stroke-width="2"/>
      <text x="96" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">광격자</text>${[0,1,2,3].map(i=>`<path d="M${78+i*12} 160V184M74 ${160+i*8}H118" stroke="#78b2b0" stroke-width="1"/>`).join('')}<circle cx="96" cy="172" r="3" fill="#ce9678"/>
      <text x="160" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">수심 안내</text><path d="M139 162H179M139 171H179M139 180H179" stroke="#78b2b0" stroke-width="2"/><text x="160" y="183" text-anchor="middle" font-size="12" fill="#5c708c">1.2 m</text>
      <text x="224" y="150" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">중력 훈련</text><circle cx="224" cy="172" r="13" stroke="#78b2b0" stroke-width="2" fill="none"/><path d="M224 172L236 164M224 172L217 179" stroke="#ce9678" stroke-width="3"/>
      <text x="32" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">영업중</text><text x="32" y="240" text-anchor="middle" font-size="9" fill="#78b2b0">09:00 — 18:00</text>
      <text x="96" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">분리수거</text><path d="M85 231L96 224 107 231 102 241H90Z" fill="#baccA8"/>
      <text x="160" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">응급 구호</text><path d="M160 227V243M152 235H168" stroke="#ce9678" stroke-width="5"/>
      <text x="224" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="#5c708c">관측 기록</text><path d="M207 228H241M207 234H237M207 240H240" stroke="#78b2b0" stroke-width="2"/></svg>`,256,256),
    tileTexture(PALETTE.cream,{size:128,count:4,grout:PALETTE.sand,seed:21021}),
    woodTexture('oak',{size:128,marks:false,seed:21021}),
    brickTexture(PALETTE.sand,{size:128,rows:6,mortar:PALETTE.cream,seed:21021}),
  ]);
  return cachedTextures;
}

function atlas(m,x,y,z,w,h,cell,columns=4,rows=4,facing='+z') {
  const p = decal(m,x,y,z,w,h,facing), cx=cell%columns, cy=Math.floor(cell/columns);
  p.uvs = p.uvs.map((v,i)=> i%2 ? (cy+.025+v*.95)/rows : (cx+.025+v*.95)/columns);
  return p;
}

function bar(m,a,b,t=.025) {
  const delta=b.map((v,i)=>v-a[i]), length=Math.hypot(...delta), middle=a.map((v,i)=>(v+b[i])/2);
  const part=B(m,0,0,0,t,length,t);
  const angleZ = -Math.atan2(delta[0],Math.hypot(delta[1],delta[2]))*180/Math.PI;
  const angleX = Math.atan2(delta[2],delta[1])*180/Math.PI;
  transform(part,{rotX:angleX,rotZ:angleZ,move:middle});
  return part;
}

function ring(m,x,y,z,r,t=.025,seg=16) {
  return C(m,x,y,z,r,t,'y',seg);
}

function buildMaterials(index) {
  const materials=[], M={};
  const add=(name,color,texture)=>{M[name]=materials.length;materials.push({name:`bld021 ${name}`, ...(color?{color:rgb(color)}:{}), ...(texture===undefined?{}:{texture})});};
  add('wall',PALETTE.cream);add('ivory',PALETTE.ivory);add('trim',PALETTE.white);add('sand',PALETTE.sand);
  add('roof',index===1?PALETTE.navy:index===3?PALETTE.navy:PALETTE.teal);
  add('teal',PALETTE.teal);add('navy',PALETTE.navy);add('mint',PALETTE.mint);add('sky',PALETTE.sky);
  add('gold',PALETTE.brass);add('clay',PALETTE.clay);add('peach',PALETTE.peach);add('sage',PALETTE.sage);add('butter',PALETTE.butter);
  add('steel',PALETTE.steel);add('dark',PALETTE.charcoal);
  M.glass=materials.length;materials.push({name:'Original clean green glazing',color:[.3467,.624,.5583,1]});
  M.water=materials.length;materials.push({name:'Original clean turquoise pool water',color:[.1912,.5333,.5029,1]});
  add('sign',null,0);add('labels',null,1);add('tile',null,2);add('wood',null,3);add('brick',null,4);
  return {materials,M};
}

function importOriginal(row,index,M) {
  const source=loadGlb(`${ORIGINALS}/${row.short}.glb`), components=sourceComponents(source), out=[];
  for (const component of components) {
    const color=component.color,near=(v)=>Math.abs(color[0]-v)<.003;
    component.material=near(.5776)?M.sand:near(.8632)?M.wall:near(.1441)?M.roof:near(.3467)?M.glass:near(.9473)?M.ivory:near(.1384)?M.teal:near(.1912)?M.water:M.gold;
    // The three touching cutaway walls must be separate occluders, not a closed box.
    if(component.positions.length===324) {
      for(let j=0;j<3;j++) {
        const p={material:component.material,positions:component.positions.slice(j*108,j*108+108),normals:component.normals.slice(j*108,j*108+108),uvs:component.uvs.slice(j*72,j*72+72),indices:Array.from({length:36},(_,k)=>k)};
        p.box=bounds(p.positions);out.push(p);
      }
    } else {delete component.color;out.push(component);}
  }
  const min=[0,1,2].map(k=>Math.min(...out.map(p=>p.box.min[k]))),max=[0,1,2].map(k=>Math.max(...out.map(p=>p.box.max[k])));
  const scale=[row.w/(max[0]-min[0]),row.h/(max[1]-min[1]),row.d/(max[2]-min[2])];
  for(const p of out) {
    for(let i=0;i<p.positions.length;i+=3) for(let k=0;k<3;k++) p.positions[i+k]=(p.positions[i+k]-(k===1?min[k]:(min[k]+max[k])/2))*scale[k];
    p.box=bounds(p.positions);
  }
  allParts().push(...out);
  return out;
}

function bounds(P) {return {min:[0,1,2].map(k=>Math.min(...P.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...P.filter((_,i)=>i%3===k)))};}

function sign(M,index,x,y,z,w,h) {
  R(M.gold,x,y,z-.03,w+.10,h+.08,.06,.025);
  atlas(M.sign,x,y,z+.004,w,h,index,1,4);
}

function plant(M,x,z,r=.17,y=0) {
  C(M.clay,x,y+.18,z,r,.34,'y',10);
  C(M.sand,x,y+.35,z,r*1.08,.06,'y',10);
  C(M.dark,x,y+.383,z,r*.84,.007,'y',10);
  for(const [dx,dz,dy] of [[-.08,0,.57],[.08,.04,.62],[0,-.07,.72]]) {
    bar(M.gold,[x,y+.38,z],[x+dx,y+dy,z+dz],.018);
    const leaf=R(M.sage,x+dx,y+dy,z+dz,.17,.13,.12,.045);
    transform(leaf,{rotZ:dx<0?25:-30,about:[x+dx,y+dy,z+dz]});
  }
}

function bench(M,x,z,y=.12,rot=0) {
  const begin=allParts().length;
  for(const dz of [-.15,0,.15]) R(M.wood,x,y+.39,z+dz,1.10,.06,.13,.012);
  for(const dx of [-.4,.4]) {
    B(M.navy,x+dx,y+.19,z,.055,.38,.38);
    B(M.navy,x+dx,y+.57,z-.19,.045,.58,.045);
  }
  for(const dy of [.56,.73]) R(M.wood,x,y+dy,z-.18,1.1,.12,.045,.012);
  for(const p of allParts().slice(begin)) transform(p,{rotY:rot,about:[x,0,z]});
}

function bin(M,x,z,y=.12) {
  R(M.sage,x,y+.28,z,.32,.56,.30,.03);R(M.navy,x,y+.58,z,.35,.06,.33,.02);
  atlas(M.labels,x,y+.34,z+.154,.24,.24,13);
}

function cabinet(M,x,y,z,w=.75) {
  R(M.ivory,x,y+.33,z,w,.66,.35,.018);
  B(M.gold,x,y+.64,z+.186,w-.10,.025,.02);
  B(M.teal,x,y+.30,z+.184,.018,.5,.015);
  for(const dx of [-w*.25,w*.25]) B(M.gold,x+dx,y+.48,z+.20,.10,.018,.025);
}

function roomPoster(M,index,x,y,z,w=.68,h=.56) {
  R(M.gold,x,y,z-.022,w+.08,h+.08,.04,.012);
  atlas(M.labels,x,y,z+.004,w,h,8+index);
}

function lamp(M,x,y,z,facing='+z') {
  B(M.navy,x,y,z-.055,.17,.22,.11);
  R(M.butter,x,y,z+.012,.13,.14,.035,.02);
  B(M.ivory,x,y+.11,z+.005,.20,.035,.16);
}

function wallClock(M,x,y,z) {
  // Mounted on the existing left wall, facing into the cutaway room (+x).
  C(M.gold,x,y,z,.245,.040,'x',20);
  C(M.ivory,x+.028,y,z,.212,.018,'x',20);
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/6,s=Math.sin(a),c=Math.cos(a);
    bar(M.navy,[x+.044,y+c*.17,z+s*.17],[x+.044,y+c*.19,z+s*.19],.012);
  }
  bar(M.navy,[x+.052,y,z],[x+.052,y+.11,z-.04],.018);
  bar(M.teal,[x+.056,y,z],[x+.056,y-.035,z+.15],.012);
  C(M.gold,x+.063,y,z,.021,.014,'x',8);
}

function rescueRing(M,x,y,z) {
  // An actual open annulus, including inner and outer walls, rather than a disk.
  const P=[],N=[],U=[],I=[],segments=20,outer=.28,inner=.17,depth=.055;
  const quad=(points,normal)=>{
    const start=P.length/3;
    points.forEach((p,i)=>{P.push(...p);N.push(...normal);U.push(i===1||i===2?1:0,i>=2?1:0);});
    I.push(start,start+1,start+2,start,start+2,start+3);
  };
  for(let i=0;i<segments;i++) {
    const a=i*Math.PI*2/segments,b=(i+1)*Math.PI*2/segments;
    const at=(r,t,d)=>[x+r*Math.cos(t),y+r*Math.sin(t),z+d];
    quad([at(inner,a,depth/2),at(outer,a,depth/2),at(outer,b,depth/2),at(inner,b,depth/2)],[0,0,1]);
    quad([at(outer,a,-depth/2),at(inner,a,-depth/2),at(inner,b,-depth/2),at(outer,b,-depth/2)],[0,0,-1]);
    quad([at(outer,a,depth/2),at(outer,a,-depth/2),at(outer,b,-depth/2),at(outer,b,depth/2)],[Math.cos((a+b)/2),Math.sin((a+b)/2),0]);
    quad([at(inner,a,-depth/2),at(inner,a,depth/2),at(inner,b,depth/2),at(inner,b,-depth/2)],[-Math.cos((a+b)/2),-Math.sin((a+b)/2),0]);
  }
  allParts().push({material:M.clay,positions:P,normals:N,uvs:U,indices:I,box:bounds(P)});
  // A wall hook reaches through the open centre and supports the upper inner rim.
  B(M.gold,x,y+.16,z-.016,.028,.08,.105);
}

function doorway(row,index,M,source) {
  const x=row.entrance.x, pool=index===2, oldFace=pool?1.86262:index===0?2.29:index===1?2.49:2.04;
  const front=Math.min(row.entrance.z,row.d/2-.092),shift=front-oldFace;
  const originalFloorFront=pool?1.72762:index===0?2.155:index===1?2.355:1.905;
  // Match the catalogue x and front normal. Three entrance markers are 75 mm
  // beyond the catalogue bounds, so their door leaf is recessed behind the edge.
  for(const p of source) {
    const b=p.box,cx=(b.min[0]+b.max[0])/2;
    if(Math.abs(cx-x)<.6 && b.min[2]>=originalFloorFront-.006 && b.max[1]<=1.63 && b.max[1]>.10) transform(p,{move:[0,0,shift]});
    if(pool && Math.abs(cx-x)<.01 && ((b.max[1]<.05)||(b.min[1]>=1.69&&b.max[1]<=1.81))) transform(p,{move:[0,0,shift]});
  }
  const jambZ=front-.095;
  for(const dx of [-.49,.49]) B(M.ivory,x+dx,.83,(originalFloorFront+jambZ)/2,.035,1.66,Math.max(.05,jambZ-originalFloorFront));
  B(M.ivory,x,1.66,jambZ,1.01,.08,.08);
  B(M.ivory,x,1.655,originalFloorFront+.025,1.01,.09,.13);
  // Small striped valance remains attached to the original canopy.
  const canopyFront=pool?2.16762+shift:index===0?2.595:index===1?2.795:2.345;
  for(let i=0;i<9;i++) B(i%2?M.ivory:M.roof,x-.60+i*.15,1.66,canopyFront-.023,.15,.08,.04);
  const plateX=x+.61, plateZ=jambZ;
  B(M.ivory,plateX,1.27,plateZ,.30,.42,.12);
  atlas(M.labels,plateX,1.27,plateZ+.064,.27,.36,index);
  B(M.navy,plateX,1.12,plateZ+.075,.16,.025,.03);
  lamp(M,x-.55,1.43,jambZ+.02);
  // A low landing joins the original slab to the relocated doorway.
  const edge=pool?Math.min(row.d/2,front+.38):row.d/2;
  B(M.sand,x,.035,(originalFloorFront+edge)/2,1.5,.07,edge-originalFloorFront);
  B(M.ivory,x,.074,edge-.09,1.36,.008,.14);
  atlas(M.labels,x-.13,1.05,front+.008,.26,.23,12);
}

function backDetails(row,index,M,source) {
  const walls=source.filter(p=>p.material===M.wall),back=Math.min(...walls.map(p=>p.box.min[2]));
  const wallTop=Math.max(...walls.map(p=>p.box.max[1])),half=Math.max(...walls.map(p=>p.box.max[0]));
  // A brick plinth adds material only at ground level; large walls stay flat.
  B(M.brick,0,.29,back-.009,half*2-.08,.34,.018);
  for(const side of [-1,1]) {
    const x=side*(half-.14),z=back-.049;
    C(M.teal,x,wallTop/2,z,.028,wallTop-.10,'y',8);
    for(const y of [.35,wallTop*.48,wallTop-.30]) B(M.steel,x,y,z+.012,.09,.04,.085);
    B(M.teal,x,.16,back-.09,.06,.05,.13);
  }
  B(M.roof,0,wallTop-.025,back-.035,half*2-.12,.10,.07);
  // Condenser and brackets are mounted against the rear wall, within its sill margin.
  const acX=half-.78,acY=Math.min(1.13,wallTop-.59),acZ=back-.085;
  R(M.ivory,acX,acY,acZ,.79,.43,.16,.018);
  for(const dx of [-.29,.29]) B(M.navy,acX+dx,acY-.245,back-.06,.045,.07,.17);
  C(M.navy,acX-.12,acY,back-.173,.145,.016,'z',16);
  C(M.steel,acX-.12,acY,back-.184,.113,.012,'z',12);
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2;
    bar(M.navy,[acX-.12,acY,back-.194],[acX-.12+Math.cos(a)*.11,acY+Math.sin(a)*.11,back-.194],.018);
  }
  for(let i=0;i<4;i++) B(M.navy,acX+.235,acY-.11+i*.07,back-.171,.19,.014,.014);
  bar(M.ivory,[acX+.40,acY-.10,back-.09],[acX+.48,.35,back-.09],.035);
  // Objects inside the rear windows: books, plant pots and small laboratory files.
  const glass=source.filter(p=>p.material===M.glass&&p.box.min[2]<back);
  for(const p of glass) {
    const x=(p.box.min[0]+p.box.max[0])/2,y=p.box.min[1];
    B(M.wood,x,y-.02,back+.16,.63,.035,.22);
    for(let k=0;k<3;k++) B([M.mint,M.peach,M.sky][k],x-.20+k*.09,y+.10,back+.20,.065,.21,.10);
    C(M.clay,x+.23,y+.065,back+.19,.065,.12,'y',8);
    B(M.sage,x+.23,y+.19,back+.19,.13,.15,.06);
  }
  // Interior task lights and an information panel touch the original rear wall.
  const lightY=Math.min(wallTop-.27,2.50);
  for(const x of [-half*.45,half*.45]) {B(M.navy,x,lightY,back+.13,.72,.035,.16);B(M.ivory,x,lightY-.025,back+.15,.64,.018,.11);}
  roomPoster(M,index,-half+.72,Math.min(wallTop-.58,1.88),back+.185,.68,.55);
  if(index!==1) {
    const lowerRoof=index===2?2.18:4.27,z=back+.54,x=index===0?-half+.49:half-.51;
    C(M.steel,x,lowerRoof+.21,z,.25,.40,'y',12);
    for(const dy of [.035,.19,.35]) C(M.ivory,x,lowerRoof+dy,z,.256,.025,'y',12);
    C(M.navy,x,lowerRoof+.42,z,.14,.04,'y',12);
  }
}

function floorFinish(row,index,M,source) {
  const floor=source.find(p=>p.material===M.sand&&p.box.min[1]===0&&p.box.max[1]>.10);
  if(!floor) return;
  const b=floor.box;
  B(M.tile,0,.124,(b.min[2]+b.max[2])/2,b.max[0]-b.min[0]-.23,.008,b.max[2]-b.min[2]-.16);
  // Warm interior dado on the two original side walls, keeping the whole front open.
  const half=b.max[0],z=(b.min[2]+b.max[2])/2;
  for(const side of [-1,1]) B(index===1?M.sky:index===3?M.peach:M.mint,side*(half-.185),.39,z,.012,.48,b.max[2]-b.min[2]-.22);
}

function fountain(M) {
  // Original tower and blue magnetic chamber remain at their original dimensions.
  for(const y of [.30,1.84,3.21,4.15]) ring(M.gold,0,y,1.097,.625,.035,16);
  for(const y of [2.035,3.08]) ring(M.steel,0,y,1.097,.857,.035,16);
  C(M.steel,0,.142,1.097,.635,.028,'y',16);
  B(M.steel,-.58,.142,1.097,1.18,.028,.18);
  C(M.gold,0,2.53,1.966,.16,.08,'z',12);
  C(M.dark,0,2.53,2.011,.113,.012,'z',12);
  for(const x of [-.43,.43]) B(M.gold,x,2.56,1.84,.025,.58,.025);
  B(M.ivory,-.97,.45,1.19,.25,.36,.25);
  atlas(M.labels,-.97,.45,1.321,.19,.23,4);
  for(let i=0;i<3;i++) B(M.gold,1.25+i*.18,1.2685,.82,.13,.026,.13);
  B(M.navy,1.55,1.268,1.026,.62,.025,.17);
  for(const x of [1.32,1.50,1.68,1.86]) B(M.mint,x,1.288,1.026,.08,.015,.07);
  cabinet(M,2.35,.13,-1.45,.65);
  bench(M,-2.36,-.35,.13,90);bin(M,2.59,1.61);
  plant(M,-2.64,1.52,.14,.13);plant(M,2.56,.86,.16,.13);
  wallClock(M,-2.804,2.52,.20);
  for(const x of [-1.1,1.8]) B(M.gold,x,4.115,-.235,.055,.12,.16);
  sign(M,0,.35,3.99,-.165,3.85,.40);
}

function optical(M) {
  // The gold optical ring and the original five cubes stay exposed on the table.
  for(const x of [-1.24,-.465,.465,1.24]) {
    const z=x<-.9||x>.9?(x<0?.90:1.515):(x<0?1.515:.90);
    B(M.ivory,x,1.7175,z,.26,.025,.25);
    B(M.steel,x,1.2865,z,.18,.062,.18);
    B(M.gold,x,1.49,z+.167,.15,.075,.025);
  }
  for(const x of [-1.62,1.62]) B(M.gold,x,1.282,1.205,.07,.035,.82);
  C(M.steel,0,1.905,1.205,.39,.025,'y',16);
  C(M.gold,0,1.926,1.205,.19,.018,'y',12);
  C(M.steel,0,1.2633,1.205,.39,.0156,'y',16);
  B(M.steel,-.5425,1.2633,1.205,.465,.0156,.465);
  C(M.steel,.465,1.2633,1.205,.31,.0156,'y',16);
  B(M.navy,.90,1.268,1.12,.28,.025,.20);
  for(let i=0;i<3;i++) C([M.mint,M.peach,M.gold][i],.82+i*.075,1.291,1.18,.019,.02,'y',8);
  cabinet(M,-2.73,.13,-1.67,.88);roomPoster(M,1,2.5,1.57,-2.458,.64,.56);
  bench(M,2.83,.56,.13,90);plant(M,3.24,1.78,.17,.13);plant(M,-3.28,1.38,.14,.13);
  bin(M,-3.26,.60);
  wallClock(M,-3.504,1.48,.05);
  for(const x of [-1.32,1.32]) B(M.gold,x,2.46,-.23,.035,.67,.06);
  sign(M,1,0,2.12,-.17,4.15,.36);
}

function pool(M) {
  // Keep the entire turquoise water surface clean, flat and uninterrupted.
  // Tile the coping only; the two training partitions stay at their original size.
  for(const x of [-3.4875,3.4875]) B(M.sky,x,.773,.6236,.185,.025,4.65);
  for(const z of [-1.7014,2.9486]) B(M.sky,0,.773,z,6.975,.025,.185);
  for(const x of [-1.55,1.55]) B(M.mint,x,1.564,.6236,.155,.026,2.325);
  // A ladder hangs over the right pool edge with its feet in the water.
  for(const x of [2.67,3.04]) {
    bar(M.steel,[x,.285,2.74],[x,1.10,2.74],.036);
    bar(M.steel,[x,1.10,2.74],[x,1.10,3.11],.036);
    bar(M.steel,[x,1.10,3.11],[x,.22,3.11],.036);
  }
  for(const y of [.40,.63,.86]) bar(M.steel,[2.67,y,2.74],[3.04,y,2.74],.025);
  // Towels and rescue kit belong on the dry side deck, not on the water.
  cabinet(M,4.30,.13,-1.63,.88);atlas(M.labels,4.30,.49,-1.444,.26,.28,14);
  for(const y of [.86,.91,.96]) R(M.sky,4.31,y,-1.63,.60,.04,.28,.012);
  rescueRing(M,4.35,1.48,-2.861);
  roomPoster(M,2,3.38,1.39,-2.887,.58,.48);
  bench(M,-4.40,-.48,.13,90);bin(M,4.48,1.22);plant(M,-4.42,1.18,.17,.13);
  // Original thin columns and diagonal braces are not thickened.
  for(const x of [-3.72,3.72]) B(M.gold,x,3.985,.6236,.045,.06,5.04);
  for(const x of [-1.8,1.8]) B(M.gold,x,3.985,3.245,.04,.22,.05);
  sign(M,2,0,3.74,3.262,4.86,.40);
}

function centrifuge(M) {
  // Keep the long horizontal arm, central drum and elevated cabin clearly visible.
  for(const y of [.28,1.65]) ring(M.steel,0,y,.962,.78,.045,16);
  C(M.steel,0,.142,.962,.79,.028,'y',16);
  B(M.gold,0,2.214,.962,6.90,.025,.12);
  for(const x of [-2.30,-1.15,1.15,2.30]) B(M.peach,x,2.032,1.239,.075,.19,.016);
  for(const x of [2.85,3.97]) B(M.ivory,x,1.78,1.586,.055,1.30,.025);
  B(M.ivory,3.41,2.46,1.586,1.15,.045,.025);
  B(M.gold,3.41,1.46,1.666,.74,.035,.03);
  // A slender pedestal grounds the original training cabin.
  B(M.navy,3.41,.60,.962,.18,.97,.18);
  B(M.sand,3.41,.15,.962,.65,.06,.62);
  cabinet(M,-2.70,.13,-1.40,1.05);roomPoster(M,3,-2.70,2.34,-2.01,.78,.60);
  bench(M,1.75,-1.26,.13);plant(M,-3.75,1.18,.16,.13);plant(M,3.70,-.60,.14,.13);
  bin(M,-3.72,.38);
  B(M.navy,-1.51,.67,-.75,.65,1.08,.32);
  B(M.mint,-1.51,1.26,-.78,.62,.14,.16);
  atlas(M.labels,-1.51,.95,-.583,.46,.32,4);
  for(const x of [-1.65,1.65]) B(M.gold,x,4.115,-.225,.055,.12,.16);
  sign(M,3,0,3.99,-.155,4.70,.40);
}

export default async function make(row) {
  const index=Number(row.short.match(/54([1-4])/)[1])-1;
  const {materials,M}=buildMaterials(index),textures=await sharedTextures();
  const source=importOriginal(row,index,M);
  floorFinish(row,index,M,source);doorway(row,index,M,source);backDetails(row,index,M,source);
  [fountain,optical,pool,centrifuge][index](M);
  return {materials,textures,bake:{strength:.15}};
}
