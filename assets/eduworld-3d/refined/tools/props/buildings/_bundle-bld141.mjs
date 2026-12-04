// Four L20 cultural halls. Structural dimensions were measured from the originals:
// A: shallow hipped roof and a deep four-column cream portico;
// heritage B: terrace pavilion and the long, steep slate entrance canopy;
// arts B: full-height round vestibule with an elliptical slate dome.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, roofTexture } from '../../style.mjs';

const linear = c => [...c.map(v => { const s=v/255; return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4; }),1];
const mix = (a,b,t) => a.map((v,i)=>Math.round(v*(1-t)+b[i]*t));
const css = c => `rgb(${c.join(',')})`;
const font='WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif';
let sharedTextures;
async function textures() {
  if(sharedTextures) return sharedTextures;
  const entries=[
    {name:'문화유산 해설관',sub:'마을의 역사와 문화 이야기',bg:[47,112,105],number:'21-01'},
    {name:'문화유산 해설관',sub:'기록을 잇는 작은 전시관',bg:[160,100,67],number:'21-02'},
    {name:'전통예술 전수관',sub:'풍물 · 탈춤 · 사물놀이',bg:[134,71,71],number:'21-03'},
    {name:'전통예술 전수관',sub:'우리 가락을 배우는 곳',bg:[47,112,105],number:'21-04'},
  ];
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f4ead5"/>';
  entries.forEach((e,i)=>{
    svg+=`<g transform="translate(0 ${i*96})"><rect x="3" y="3" width="506" height="90" rx="7" fill="${css(e.bg)}" stroke="#d6b779" stroke-width="5"/><path d="M20 61 L40 31 L60 61 M25 52 L55 52 M31 60 L31 73 L50 73 L50 60" fill="none" stroke="#f4ead5" stroke-width="5"/><text x="293" y="47" font-family="${font}" font-size="32" font-weight="700" text-anchor="middle" fill="#fff6dc">${e.name}</text><text x="293" y="74" font-family="${font}" font-size="16" text-anchor="middle" fill="#f5d99a">${e.sub}</text></g>`;
    svg+=`<g transform="translate(${i*128} 384)"><rect x="3" y="4" width="122" height="56" rx="6" fill="${css(e.bg)}" stroke="#d6b779" stroke-width="3"/><text x="64" y="41" font-family="${font}" font-size="28" text-anchor="middle" fill="#fff6dc">${e.number}</text></g>`;
    svg+=`<g transform="translate(${i*128} 448)"><rect x="3" y="4" width="122" height="56" rx="6" fill="#f7efd9" stroke="${css(e.bg)}" stroke-width="3"/><text x="64" y="28" font-family="${font}" font-size="17" font-weight="700" text-anchor="middle" fill="${css(e.bg)}">${i<2?'관람 안내':'수업 안내'}</text><text x="64" y="48" font-family="${font}" font-size="14" text-anchor="middle" fill="${css(e.bg)}">어서오세요</text></g>`;
  });
  svg+='</svg>';
  sharedTextures=[await drawing(svg,512,512),await woodTexture('walnut',{size:128,marks:false}),await roofTexture([113,137,143],{size:128,rows:9})];
  return sharedTextures;
}

function palette(arts,expanded) {
  const wall=arts?(expanded?mix(P.mint,P.teal,.14):P.peach):(expanded?mix(P.sage,P.mint,.22):mix(P.butter,P.cream,.32));
  const roof=arts?(expanded?[78,109,125]:P.navy):(expanded?[77,111,115]:[96,123,130]);
  const door=arts&&!expanded?[128,51,63]:expanded?[39,99,86]:[43,112,97];
  const materials=[],M={};
  const add=(key,color)=>{M[key]=materials.push({name:key,color:linear(color)})-1;};
  add('wall',wall);add('cream',P.cream);add('trim',P.ivory);add('stone',mix(P.sand,P.warmGrey,.22));
  add('roof',roof);add('edge',mix(roof,P.charcoal,.22));add('door',door);add('doorInset',mix(door,P.charcoal,.18));
  add('accent',arts?mix(P.clay,P.blush,.25):P.clay);add('wood',P.sand);add('brass',P.brass);
  add('metal',[104,116,116]);add('glass',[159,207,197]);add('curtain',arts?P.blush:P.butter);
  add('lamp',P.butter);add('pot',P.clay);add('leaf',mix(P.sage,P.teal,.24));add('leafLight',P.mint);add('soil',[96,82,64]);
  M.sign=materials.push({name:'Shared Korean hall signs',texture:0})-1;
  materials[M.wood]={name:'Walnut benches and exhibit frames',texture:1};
  // The shared slate texture is tinted only slightly; the large walls remain flat.
  const reference=linear([102,123,129]);
  M.slate=materials.push({name:'Slate roofing',texture:2,color:[...linear(roof).slice(0,3).map((v,i)=>Math.min(1,v/reference[i])),1]})-1;
  return {materials,M};
}

function face(x,z,facing='+z') {
  const angle=typeof facing==='number'?facing:{'+z':0,'-z':180,'+x':90,'-x':-90}[facing];
  const put=p=>transform(p,{rotY:angle,move:[x,0,z]});
  return {
    box:(m,u,y,n,w,h,d)=>put(box(m,u,y,n,w,h,d)),
    cylinder:(m,u,y,n,r,h,axis='y',seg=8)=>put(cylinder(m,u,y,n,r,h,{axis,seg,res:8})),
    decal:(m,u,y,n,w,h)=>put(decal(m,u,y,n,w,h,'+z')),
  };
}
function quad(material,points) {
  const a=points[1].map((v,k)=>v-points[0][k]),b=points[2].map((v,k)=>v-points[0][k]);
  let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  if(n[1]<0) {points=[...points].reverse();n=n.map(v=>-v);}
  const len=Math.hypot(...n)||1;n=n.map(v=>v/len);
  allParts().push({material,positions:points.flat(),normals:points.flatMap(()=>n),uvs:points.flatMap(p=>[p[0]/1.5,(p[2]+p[1]*.5)/1.5]),indices:points.length===3?[0,1,2]:[0,1,2,0,2,3],box:{min:[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...points.map(p=>p[k])))}});
}
function hipRoof(M,cx,cz,w,d,eave,top) {
  // Original six-vertex hip: a horizontal ridge, never a raised flat plateau.
  const a=[cx-w/2,eave,cz+d/2],b=[cx+w/2,eave,cz+d/2],c=[cx+w/2,eave,cz-d/2],e=[cx-w/2,eave,cz-d/2];
  const l=[cx-w/4,top,cz],r=[cx+w/4,top,cz];
  quad(M.slate,[a,b,r,l]);quad(M.slate,[c,e,l,r]);quad(M.slate,[b,c,r]);quad(M.slate,[e,a,l]);
  for(const s of [-1,1]) {
    box(M.edge,cx,eave,cz+s*d/2,w,.12,.10);
    box(M.edge,cx+s*w/2,eave,cz,.10,.12,d);
  }
}
function atlas(p,slot,type='number') {
  const x=type==='sign'?0:slot*128,y=type==='sign'?slot*96:type==='number'?384:448;
  const w=type==='sign'?512:128,h=type==='sign'?96:64;
  p.uvs=[x/512,(y+h)/512,(x+w)/512,(y+h)/512,(x+w)/512,y/512,x/512,y/512];
}
function plaque(M,F,u,y,w,h,slot,type='number',n=.10) {
  F.box(M.edge,u,y,n/2,w+.06,h+.05,n);
  atlas(F.decal(M.sign,u,y,n+.008,w,h),slot,type);
}
function signboard(M,x,y,z,w,h,slot) {
  box(M.wood,x,y,z-.065,w+.10,h+.10,.10);
  for(const s of [-1,1]) {
    box(M.brass,x+s*(w+.05)/2,y,z-.025,.05,h+.10,.05);
    box(M.brass,x,y+s*(h+.05)/2,z-.025,w,.05,.05);
  }
  atlas(decal(M.sign,x,y,z-.004,w,h,'+z'),slot,'sign');
}
function windowOn(M,x,y,z,w=1.0,h=1.20,facing='-z',flowers=false,display=false) {
  const F=face(x,z,facing),t=.065;
  F.box(M.glass,0,y,.018,w-2*t,h-2*t,.018);
  for(const s of [-1,1]) {
    F.box(M.trim,s*(w-t)/2,y,.052,t,h,.06);
    F.box(M.trim,0,y+s*(h-t)/2,.052,w,t,.06);
    F.box(M.curtain,s*w*.34,y,.030,.075,h-.18,.004);
  }
  F.box(M.cream,0,y,.055,.035,h-2*t,.035);
  F.box(M.cream,0,y-.04,.055,w-2*t,.035,.035);
  F.box(M.stone,0,y-h/2-.045,.075,w+.14,.07,.19);
  if(display) for(let i=0;i<4;i++) F.box(i%2?M.accent:M.brass,(i-1.5)*.12,y-h*.27,.032,.08,.16+(i%2)*.08,.008);
  if(flowers) {
    F.box(M.pot,0,y-h/2-.09,.12,w*.67,.16,.13);
    for(let i=-1;i<=1;i++) F.box(i?M.leaf:M.leafLight,i*w*.21,y-h/2+.04,.12,.12,.20,.08);
  }
}
function doorOn(M,x,z,height=1.86,width=.92,facing='+z',threshold=.18) {
  const F=face(x,z,facing),cy=threshold+height/2;
  // Frame surrounds the leaf; no pale full-face panel can obscure the dark door.
  for(const s of [-1,1]) F.box(M.trim,s*(width+.075)/2,cy,.025,.075,height+.12,.21);
  F.box(M.trim,0,threshold+height+.035,.025,width,.07,.21);
  F.box(M.door,0,cy,.10,width,height,.055);
  F.box(M.doorInset,0,threshold+.38,.133,width-.16,.47,.012);
  for(const s of [-1,0,1]) F.box(M.brass,s*width*.27,threshold+height*.57,.134,.016,height*.68,.016);
  for(const s of [-1,1]) {
    F.box(M.brass,-width*.48,cy+s*height*.28,.132,.045,.11,.028);
    F.box(M.brass,width*.31,threshold+height*.52+s*.095,.145,.055,.04,.045);
  }
  F.box(M.brass,0,threshold+.10,.133,width-.16,.05,.014);
  F.box(M.brass,width*.31,threshold+height*.52,.17,.032,.24,.04);
  F.box(M.brass,width*.31+.035,threshold+height*.58,.17,.10,.025,.04);
  F.box(M.stone,0,.09,.13,width+.24,.18,.20);
  return F;
}
function light(M,F,u,y) {
  F.box(M.edge,u,y,.047,.15,.25,.095);
  F.box(M.brass,u,y+.115,.09,.20,.055,.17);
  F.box(M.lamp,u,y,.108,.10,.14,.05);
}
function pot(M,x,z,scale=1) {
  const r=.16*scale,h=.30*scale;
  cylinder(M.pot,x,h/2,z,r,h,{seg:8,res:8});
  cylinder(M.brass,x,h-.025,z,r+.018,.05,{seg:8,res:8});
  cylinder(M.soil,x,h+.002,z,r*.8,.014,{seg:8,res:8});
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2;
    box(i%2?M.leaf:M.leafLight,x+Math.cos(a)*r*.5,h+.16*scale,z+Math.sin(a)*r*.5,.09*scale,.30*scale,.09*scale);
  }
}
function bench(M,x,z) {
  for(const s of [-1,1]) {
    box(M.edge,x+s*.43,.22,z,.06,.44,.30);
    box(M.edge,x+s*.43,.61,z-.13,.045,.35,.045);
  }
  for(const n of [-1,0,1]) box(M.wood,x,.46,z+n*.09,1.08,.065,.08);
  for(const y of [.63,.76]) box(M.wood,x,y,z-.13,1.08,.085,.045);
}
function bin(M,x,z) {
  roundedBox(M.edge,x,.32,z,.36,.64,.34,.035,{seg:1,res:8});
  box(M.cream,x,.66,z,.40,.055,.38);
  box(M.brass,x,.42,z+.178,.18,.11,.014);
}
function drums(M,x,z) {
  box(M.wood,x,.10,z,.75,.20,.31);
  for(const s of [-1,1]) {
    const px=x+s*.19;
    cylinder(M.wood,px,.40,z,.13,.40,{seg:10,res:8});
    for(const y of [.22,.58]) cylinder(M.brass,px,y,z,.145,.035,{seg:10,res:8});
    cylinder(M.cream,px,.607,z,.122,.02,{seg:10,res:8});
    for(const t of [-1,1]) box(M.trim,px+t*.075,.40,z+.11,.016,.31,.016);
  }
}
function exhibit(M,F,u) {
  F.box(M.wood,u,1.60,.045,.65,.84,.09);
  F.box(M.cream,u,1.60,.095,.54,.72,.018);
  F.box(M.edge,u,1.78,.110,.33,.035,.014);
  F.box(M.accent,u,1.63,.112,.27,.22,.015);
  for(let i=0;i<3;i++) F.box(M.brass,u,1.43-i*.065,.114,.35-i*.04,.016,.012);
}
function information(M,x,z,slot) {
  for(const s of [-1,1]) box(M.wood,x+s*.23,.43,z,.045,.86,.05);
  box(M.wood,x,.65,z,.61,.63,.07);
  atlas(decal(M.sign,x,.65,z+.039,.53,.53,'+z'),slot,'notice');
}
function service(M,x,z,facing='-z',y=2.50) {
  const F=face(x,z,facing);
  F.box(M.cream,0,y,.105,.77,.45,.21);
  F.cylinder(M.edge,-.16,y,.22,.15,.016,'z',10);
  for(let i=-2;i<=2;i++) F.box(M.metal,-.16+i*.045,y,.236,.012,.265,.014);
  for(let i=-1;i<=1;i++) F.box(M.metal,.21,y+i*.08,.218,.20,.026,.018);
  for(const s of [-1,1]) F.box(M.metal,s*.27,y-.28,.085,.04,.12,.17);
}
function pipe(M,x,z,h) {
  const F=face(x,z,'+x');
  F.cylinder(M.edge,0,h/2+.08,.042,.026,h);
  for(const y of [.40,h*.52,h-.13]) F.box(M.metal,0,y,.035,.075,.035,.07);
  F.box(M.edge,0,h+.12,.13,.055,.10,.22);
}
function roofVent(M,x,z,y,sloped=false) {
  if(sloped) box(M.edge,x,y-.01,z,.22,.10,.22);
  cylinder(M.metal,x,y+.10,z,.075,.20,{seg:8,res:8});
  box(M.edge,x,y+.22,z,.23,.04,.23);
}
function roofTank(M,x,z,deck) {
  for(const s of [-1,1]) box(M.metal,x+s*.22,deck+.11,z,.055,.22,.43);
  cylinder(M.cream,x,deck+.43,z,.34,.57,{seg:12,res:8});
  for(const y of [deck+.19,deck+.66]) cylinder(M.metal,x,y,z,.35,.035,{seg:12,res:8});
  box(M.edge,x,deck+.74,z,.42,.06,.42);
}
function portico(M,wallW,front,halfD) {
  const width=wallW*.78;
  roundedBox(M.cream,0,3.05,front+.35,width,.20,1.05,.018,{seg:1,res:10});
  box(M.trim,0,3.155,front+.35,width+.035,.035,1.05);
  for(const x of [-wallW*.3,-wallW*.1,wallW*.1,wallW*.3]) {
    // Original column section is 0.15 x 0.16; capitals and shoes stay distinct.
    box(M.cream,x,1.55,front+.55,.15,2.80,.16);
    box(M.stone,x,.075,front+.55,.23,.15,.24);
    box(M.trim,x,2.92,front+.55,.21,.06,.22);
  }
  // Only the portico's original front edge reaches the A catalog's +z bound.
  if(Math.abs(front+.875-halfD)<.001) box(M.cream,0,3.05,halfD-.02,width,.20,.04);
}
function envelope(M,row,expanded,arts) {
  const halfD=row.d/2;
  const back=-halfD+.25,front=expanded?(arts?1.39112:.8508):halfD-.875;
  const wallW=row.w-.5,wallTop=expanded?3.68:3.38,cz=(front+back)/2,depth=front-back;
  box(M.stone,0,.10,cz,wallW+.15,.16,depth+.15);
  box(M.wall,0,(.18+wallTop)/2,cz,wallW,wallTop-.18,depth);
  // Tiny ground-contact plinth follows the building, not an added plaza.
  box(M.stone,0,.012,cz,wallW+.15,.024,depth+.15);
  if(!expanded) hipRoof(M,0,cz,row.w-.10,depth+.40,wallTop,row.h);
  else {
    const roofBack=-halfD+.05,roofFront=front+.20,roofD=roofFront-roofBack,roofZ=(roofFront+roofBack)/2;
    box(M.roof,0,3.745,roofZ,row.w-.10,.13,roofD);
    for(const s of [-1,1]) {
      box(M.wall,s*(row.w/2-.05),3.82,roofZ,.10,.28,roofD);
      box(M.cream,s*(row.w/2-.05),3.975,roofZ,.10,.03,roofD);
    }
    for(const z of [roofBack,roofFront]) {
      box(M.wall,0,3.82,z,row.w-.10,.28,.10);
      box(M.cream,0,3.975,z,row.w-.10,.03,.10);
    }
    const rx=-2.00376,rz=arts?-1.694:-2.395765,rw=3.65904,rd=arts?3.08512:3.24657;
    box(M.stone,rx,3.73,rz,rw+.15,.16,rd+.15);
    box(M.wall,rx,4.23,rz,rw,.84,rd);
    hipRoof(M,rx,rz,rw+.40,rd+.40,4.65,row.h);
    for(const x of [rx-.92,rx+.92]) windowOn(M,x,4.23,rz+rd/2,.72,.55,'+z');
    roofTank(M,2.85,roofZ-.30,3.81);
    roofVent(M,1.75,roofZ-.35,3.81);
  }
  return {front,back,wallW,wallTop,cz,depth};
}
function longCanopy(M,row) {
  // Same narrow, steeply pitched slate projection as the original B, centered
  // over the door. Its side slopes are essential to the recognizable silhouette.
  const z0=-2.334,z1=row.d/2,lo=3.10,hi=3.75,w=1.10;
  quad(M.roof,[[-w/2,lo,z0],[-w/2,lo,z1],[0,hi,z1],[0,hi,z0]]);
  quad(M.roof,[[0,hi,z0],[0,hi,z1],[w/2,lo,z1],[w/2,lo,z0]]);
  for(const s of [-1,1]) box(M.edge,s*.55,lo,(z0+z1)/2,.09,.12,z1-z0);
  // Small covered rafters meet both slopes and do not add unsupported posts.
  for(const z of [1.75,2.75,3.75,4.48]) box(M.wood,0,3.075,z,1.06,.05,.065);
}
function dome(M,zc,radius,base,height) {
  const segments=24,rings=6,positions=[],normals=[],uvs=[],indices=[];
  for(let j=0;j<=rings;j++) {
    const a=j/rings*Math.PI/2,r=radius*Math.cos(a),y=base+height*Math.sin(a);
    for(let i=0;i<=segments;i++) {
      const t=i/segments*Math.PI*2,c=Math.cos(t),s=Math.sin(t);
      positions.push(r*c,y,zc+r*s);
      const n=[Math.cos(a)*c/radius,Math.sin(a)/height,Math.cos(a)*s/radius],l=Math.hypot(...n);
      normals.push(...n.map(v=>v/l));uvs.push(i/segments,j/rings);
    }
  }
  for(let j=0;j<rings;j++) for(let i=0;i<segments;i++) {
    const a=j*(segments+1)+i,b=a+segments+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  allParts().push({material:M.roof,positions,normals,uvs,indices,box:{min:[-radius,base,zc-radius],max:[radius,base+height,zc+radius]}});
  cylinder(M.edge,0,base-.025,zc,radius,.05,{seg:24,res:8});
}
function roundEntry(M,row) {
  const zc=1.59112,radius=2.00376,front=zc+radius;
  cylinder(M.wall,0,1.485,zc,radius,2.65,{seg:24,res:8});
  cylinder(M.stone,0,.08,zc,radius+.025,.16,{seg:24,res:8});
  dome(M,zc,radius+.12,2.81,.75);
  const F=doorOn(M,0,front+.005,1.60,.90);
  // The sign's face sets the original front extent; brackets attach it to the arc.
  const signFront=row.d/2;
  for(const x of [-.53,.53]) {
    const wallZ=zc+Math.sqrt(radius**2-x**2)-.012,signBack=signFront-.115;
    box(M.wood,x,2.33,(wallZ+signBack)/2,.055,.38,signBack-wallZ+.012);
  }
  signboard(M,0,2.33,signFront,1.91,.55,3);
  const lampAngle=Math.asin(-.72/radius),plateAngle=Math.asin(.73/radius);
  light(M,face((radius-.008)*Math.sin(lampAngle),zc+(radius-.008)*Math.cos(lampAngle),lampAngle*180/Math.PI),0,1.88);
  plaque(M,face((radius-.010)*Math.sin(plateAngle),zc+(radius-.010)*Math.cos(plateAngle),plateAngle*180/Math.PI),0,1.44,.28,.19,3,'number',.12);
  return F;
}
function details(M,row,arts,expanded,E,slot) {
  const {front,back,wallW,wallTop,cz}=E,F=face(0,front);
  const rounded=arts&&expanded;
  if(!rounded) {
    portico(M,wallW,front,row.d/2);
    doorOn(M,0,front+.035);
    for(const x of [-.64,.64]) box(M.brass,x,2.94,front+.73,.035,.15,.035);
    signboard(M,0,2.64,front+.80,2.35,.50,slot);
    light(M,F,-.73,1.99);
    plaque(M,F,.77,1.89,.31,.21,slot);
    exhibit(M,F,-1.48);
    bench(M,-1.62,front+.48);
    pot(M,-3.43,front+.43,.92);
    pot(M,3.43,front+.43,.92);
    bin(M,2.85,front+.52);
    information(M,-3.12,front+.57,slot);
    if(arts) drums(M,1.63,front+.41);
  } else {
    roundEntry(M,row);
    bench(M,3.18,front+.46);
    pot(M,3.92,front+.43,.92);
    pot(M,-3.92,front+.43,.92);
    bin(M,-3.27,front+.56);
    drums(M,-2.63,front+.55);
    information(M,2.89,front+.85,slot);
  }
  for(const x of [-wallW*.34,wallW*.34]) windowOn(M,x,1.34,back,1.00,1.28,'-z',true);
  for(const x of [-wallW*.41,wallW*.41]) windowOn(M,x,1.55,front,.88,1.13,'+z',false,true);
  windowOn(M,-wallW/2,1.72,cz-.35,1.08,1.20,'-x',false,true);
  windowOn(M,wallW/2,1.72,cz+.42,1.08,1.20,'+x',true,true);
  const rear=doorOn(M,.10,back-.005,1.83,.78,'-z');
  light(M,rear,-.63,2.12);
  plaque(M,rear,0,1.60,.43,.22,slot,'notice',.145);
  service(M,-wallW*.34,back,'-z',2.49);
  pipe(M,wallW/2,back+.38,wallTop-.15);
  // Louvered high-level ventilation stays below the eaves.
  const vent=face(wallW/2,cz-.95,'+x');
  vent.box(M.cream,0,2.80,.04,.59,.33,.08);
  for(let i=-2;i<=2;i++) vent.box(M.metal,0,2.80+i*.046,.087,.49,.018,.02);
  if(!expanded) roofVent(M,3.26,cz-.55,3.70,true);
}

async function make(row,arts) {
  const expanded=/-b-v1$/.test(row.short||'')||/·\s*B\s*·/.test(row.name||'');
  const slot=arts?(expanded?3:2):(expanded?1:0),{materials,M}=palette(arts,expanded);
  const E=envelope(M,row,expanded,arts);
  details(M,row,arts,expanded,E,slot);
  if(expanded&&!arts) longCanopy(M,row);
  return {materials,textures:await textures(),bake:{strength:.15}};
}
export async function makeHeritage(row) { return make(row,false); }
export async function makeArts(row) { return make(row,true); }
