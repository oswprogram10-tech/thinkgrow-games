import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture, roofTexture } from '../../style.mjs';

const lin = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const rgb = (c, k = 1) => [...c.map(v => lin(Math.min(255, v * k) / 255)), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const GLASS = [0.3467040658, 0.6239603758, 0.5583403707, 1];

function quad(material, vertices, uvScale = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v,i) => v-a[i]), v = c.map((x,i) => x-a[i]);
  const n = [u[1]*v[2]-u[2]*v[1], u[2]*v[0]-u[0]*v[2], u[0]*v[1]-u[1]*v[0]];
  const len = Math.hypot(...n); const normal = n.map(x => x/len);
  const positions = vertices.flat();
  const part = {material, positions, normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0]/uvScale, p[2]/uvScale]),
    indices: vertices.length === 3 ? [0,1,2] : [0,1,2,0,2,3],
    box: {min:[0,1,2].map(k=>Math.min(...vertices.map(p=>p[k]))), max:[0,1,2].map(k=>Math.max(...vertices.map(p=>p[k])))}};
  allParts().push(part); return part;
}

// The original has four hipped slopes, a half-width ridge, and stout perimeter fascias.
function hipRoof(roof, edge, w, d, cz, h) {
  const x = w/2-.05, z = d/2, eave = 2.63, ridge = h;
  const fl=[-x,eave,cz+z], fr=[x,eave,cz+z], bl=[-x,eave,cz-z], br=[x,eave,cz-z];
  const rl=[-x/2,ridge,cz], rr=[x/2,ridge,cz];
  quad(roof,[fl,fr,rr,rl],1.8); quad(roof,[br,bl,rl,rr],1.8);
  quad(roof,[bl,fl,rl],1.8); quad(roof,[fr,br,rr],1.8);
  for (const s of [-1,1]) {
    box(edge,0,2.63,cz+s*z,w-.1,.12,.1);
    box(edge,s*(w/2-.05),2.63,cz,.1,.12,d);
  }
}

function wallWithOpenings(mat, center, width, bottom, top, thickness, openings, axis='z') {
  const x0 = center[0]-width/2, x1=center[0]+width/2;
  const xs=[...new Set([x0,x1,...openings.flatMap(o=>[Math.max(x0,o.x-o.w/2),Math.min(x1,o.x+o.w/2)])])].sort((a,b)=>a-b);
  const ys=[...new Set([bottom,top,...openings.flatMap(o=>[Math.max(bottom,o.y-o.h/2),Math.min(top,o.y+o.h/2)])])].sort((a,b)=>a-b);
  for(let ix=0;ix<xs.length-1;ix++)for(let iy=0;iy<ys.length-1;iy++) {
    const x=(xs[ix]+xs[ix+1])/2,y=(ys[iy]+ys[iy+1])/2;
    if(openings.some(o=>Math.abs(x-o.x)<o.w/2-1e-5&&Math.abs(y-o.y)<o.h/2-1e-5))continue;
    const w=xs[ix+1]-xs[ix],h=ys[iy+1]-ys[iy];
    if(w<.001||h<.001)continue;
    if(axis==='z')box(mat,x,y,center[1],w,h,thickness);
    else box(mat,center[1],y,x,thickness,h,w);
  }
}

let sharedTextures;
async function texturesFor(kind) {
  if(!sharedTextures) {
    const text=(x,y,s,t,fill='#fff4cf',anchor='middle')=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${fill}">${t}</text>`;
    const cup='<path d="M22 47h37l-4 29H27z M59 50h9v17h-11" fill="#fff2c5"/><path d="M31 38v-9m13 9V25" stroke="#fff2c5" stroke-width="4" stroke-linecap="round"/>';
    const sign=(oil)=>drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" rx="5" fill="${oil?'#68512f':'#356950'}"/><rect x="5" y="5" width="246" height="118" rx="3" stroke="#e8c681" stroke-width="2" fill="none"/>${cup}${text(158,49,oil?27:34,oil?'식용유':'김치')}${text(158,82,oil?25:25,oil?'참기름가게':'전문점')}${text(129,110,12,oil?'매일 고소하게 · 정성 한 병':'국산 재료 · 정성으로 담가요')}</svg>`,256,128);
    const atlas = drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f7e7bd"/><rect x="2" y="2" width="124" height="60" rx="5" fill="#356950"/>${text(64,40,25,'영업중')}${text(160,22,17,'08-1','#356950')}${text(224,22,17,'08-2','#356950')}${text(160,54,17,'09-1','#68512f')}${text(224,54,17,'09-2','#68512f')}<rect x="5" y="71" width="118" height="50" rx="4" fill="#f7e7bd" stroke="#b99759" stroke-width="2"/>${text(64,92,16,'정성 가득','#68512f')}${text(64,113,14,'우리 동네','#68512f')}<rect x="131" y="67" width="122" height="58" rx="4" fill="#eac386"/>${text(192,91,16,'국산 재료','#68512f')}${text(192,112,12,'매일 새롭게','#68512f')}<rect x="3" y="131" width="122" height="122" fill="#356950"/>${text(64,155,18,'오늘의 김치')}${text(64,181,15,'배추김치')}${text(64,204,15,'깍두기')}${text(64,227,15,'열무김치')}${text(64,246,10,'정성으로 담가요')}<rect x="131" y="131" width="122" height="122" fill="#68512f"/>${text(192,155,18,'고소한 하루')}${text(192,181,15,'참기름')}${text(192,204,15,'들기름')}${text(192,227,15,'식용유')}${text(192,246,10,'당일 착유 · 국산 참깨')}</svg>`,256,256);
    sharedTextures = Promise.all([sign(false),sign(true),atlas,woodTexture('oak',{size:128,marks:false}),roofTexture([98,117,124],{size:128,rows:6,seed:183})]);
  }
  const [kimchi,oil,atlas,wood,roof]=await sharedTextures;
  return [kind==='oil'?oil:kimchi,atlas,wood,roof];
}

export default async function make(row) {
  const kind=row.short.includes('-09-')?'oil':'kimchi',oil=kind==='oil',big=row.short.includes('-b-');
  const materials=[], textures=await texturesFor(kind);
  const material=(name,color,texture,alpha)=>{materials.push({name,color,...(texture!==undefined?{texture}:{}),...(alpha?{alpha}:{})});return materials.length-1;};
  const cream=material('Clear warm cream masonry',rgb(big?mix(PALETTE.cream,oil?PALETTE.butter:PALETTE.peach,.19):PALETTE.cream));
  const trim=material('Warm cream window frames',rgb(mix(PALETTE.ivory,PALETTE.butter,.25)));
  const stone=material('Honey stone thresholds',rgb(PALETTE.sand));
  const dark=material('Dark saturated door enamel',rgb(oil?mix(PALETTE.charcoal,PALETTE.brass,.25):mix(PALETTE.teal,PALETTE.charcoal,.58),big?.81:.9));
  const canopy=material(big?'Solid terracotta wraparound canopy':'Solid sage full-width canopy',big?[.48515,.15896,.08866,1]:[.28315,.36625,.18116,1]);
  const roof=material('Slate roof tiles',[1,1,1,1],3);
  const slate=material('Dark slate fascias and flat roof',[.1221388,.1778884,.2015563,1]);
  const timber=material('Oiled oak shop fittings',[1,1,1,1],2);
  const metal=material('Graphite fixtures',rgb(PALETTE.charcoal,.83));
  const brass=material('Warm brass handles',rgb(PALETTE.brass));
  const green=material('Leafy sage',rgb(PALETTE.sage,.72));
  const greenLight=material('Fresh mint leaves',rgb(PALETTE.mint,.85));
  const terracotta=material('Clay pots and kimchi jars',rgb(PALETTE.clay,.86));
  const red=material('Kimchi red ceramic',rgb(mix(PALETTE.clay,PALETTE.blush,.2),.68));
  const gold=material('Golden sesame oil',rgb(PALETTE.brass,.88));
  const sage=material('Green glass oil bottles',rgb(PALETTE.teal,.63));
  const glass=material('Original mint clean glass',GLASS);
  const displayGlass=material('Mint display glass, clean translucent pane',[...GLASS.slice(0,3),.55],undefined,'blend');
  const inside=material('Shop display recess',rgb(oil?PALETTE.butter:PALETTE.peach,.92));
  const light=material('Warm lamp diffusers',rgb(PALETTE.ivory));
  const sign=material('Korean shop sign with original cup emblem',[1,1,1,1],0);
  const atlas=material('Shared neighbourhood labels',[1,1,1,1],1);
  const curtain=material('Cream linen curtains',rgb(PALETTE.cream));
  const detail = (key,x,y,z,w,h,facing='+z') => {
    const rects={open:[0,0,128,64],label:[0,64,128,64],local:[128,64,128,64],kimchi:[0,128,128,128],oil:[128,128,128,128],
      number:[big?192:128,oil?32:0,64,32]};
    const r=rects[key],p=decal(atlas,x,y,z,w,h,facing);
    p.uvs=[r[0]/256,(r[1]+r[3])/256,(r[0]+r[2])/256,(r[1]+r[3])/256,(r[0]+r[2])/256,r[1]/256,r[0]/256,r[1]/256];
  };
  const cx=big?-.1375:0,cz=big?-.5375:-.315;
  const bw=row.w-(big?.775:.5),bd=row.d-(big?1.575:1.13);
  const front=cz+bd/2,back=cz-bd/2,left=cx-bw/2,right=cx+bw/2;
  const top=big?4.13:2.63,canopyY=big?2.15:1.95;
  const ex=row.entrance.x,ez=row.entrance.z;
  const rearX=cx-bw*.29;
  box(stone,cx,.10,cz,bw+.15,.16,bd+.15);
  box(inside,cx,.20,cz,bw-.20,.08,bd-.20);

  const frontWindows=[{x:cx-bw*.31,y:1.155,w:bw*.24,h:1.08},{x:cx+bw*.30,y:1.155,w:bw*.24,h:1.08}];
  const upper=big?[-.31,0,.30].map(t=>({x:cx+bw*t,y:3.555,w:bw*.20,h:.62})):[];
  wallWithOpenings(cream,[cx,front-.09],bw,.18,top,.18,[...frontWindows,...upper,{x:ex,y:.95,w:.76,h:1.55}]);
  wallWithOpenings(cream,[cx,back+.09],bw,.18,top,.18,[{x:rearX,y:.965,w:.67,h:1.57}]);
  const sideWindows=[{x:cz-bd*.27,y:1.14,w:.65,h:.85},{x:cz+bd*.22,y:1.14,w:.65,h:.85}];
  wallWithOpenings(cream,[cz,right-.09],bd-.18,.18,top,.18,sideWindows,'x');
  box(cream,left+.09,(top+.18)/2,cz,.18,top-.18,bd-.18);
  box(cream,cx,top-.06,cz,bw-.36,.12,bd-.36);

  function jar(x,y,z,s=.1) {
    cylinder(oil?sage:red,x,y+s*.94,z,s,s*1.88,{seg:8,res:2});
    cylinder(oil?brass:metal,x,y+s*1.99,z,s*1.06,s*.22,{seg:8,res:2});
    box(trim,x,y+s*.95,z+s*.96,s*1.12,s*.68,.014);
    if(oil)box(gold,x,y+s*1.28,z+s*.975,s*.72,s*.18,.018);
  }
  function bottle(x,y,z,s=.085) {
    box(sage,x,y+.16,z,s*1.5,.32,s*1.4);
    box(gold,x,y+.14,z+s*.71,s*1.15,.15,.012);
    box(sage,x,y+.355,z,s*.65,.07,s*.65);
    box(brass,x,y+.40,z,s*.78,.035,s*.78);
  }
  function window(w,face,display=false) {
    const isFront=face==='+z',center=isFront?w.x:w.x,plane=isFront?front:right;
    const b=(mat,a,y,depth,ww,hh,dd)=>isFront?box(mat,a,y,depth,ww,hh,dd):box(mat,depth,y,a,dd,hh,ww);
    const paneFront=plane+.11;
    b(inside,center,w.y,plane-.28,w.w+.02,w.h+.02,.04);
    // Full panes remain flat. Display goods are inside a shallow, real recess.
    b(display?displayGlass:glass,center,w.y,paneFront-.008,w.w,w.h,.016);
    for(const s of [-1,1]) {
      b(trim,center+s*(w.w/2+.0325),w.y,plane+.045,.065,w.h+.13,.075);
      b(trim,center,w.y+s*(w.h/2+.0325),plane+.045,w.w,.065,.075);
    }
    b(trim,center,w.y,paneFront+.021,.035,w.h,.024);
    b(trim,center,w.y-.04,paneFront+.021,w.w,.035,.024);
    b(trim,center,w.y-w.h/2-.075,plane+.10,w.w+.22,.07,.19);
    if(display&&isFront) {
      for(const level of [0,1]) {
        const base=w.y-w.h/2+.08+level*.43;
        box(timber,center,base-.025,plane-.07,w.w-.07,.05,.30);
        for(let j=0;j<4;j++) {
          const xx=center+(j-1.5)*(w.w-.16)/4;
          if(oil)bottle(xx,base,plane-.04,.075);
          else jar(xx,base,plane-.04,.085);
        }
      }
    } else {
      for(const s of [-1,1]) b(curtain,center+s*(w.w/2-.055),w.y,plane+.077,.07,w.h-.04,.018);
    }
  }
  frontWindows.forEach(w=>window(w,'+z',true));
  sideWindows.forEach(w=>window(w,'+x'));
  upper.forEach(w=>window(w,'+z'));

  // Keep the catalogue entrance, beneath the original canopy, as the door's outer face.
  const vestibuleDepth=ez-front;
  for(const s of [-1,1])box(cream,ex+s*.405,.94,front+vestibuleDepth/2,.07,1.52,vestibuleDepth);
  box(trim,ex,1.68,front+vestibuleDepth/2,.88,.08,vestibuleDepth);
  box(dark,ex,.88,ez-.03,.72,1.40,.06);
  for(const s of [-1,1])box(trim,ex+s*.40,.94,ez-.015,.08,1.52,.08);
  box(trim,ex,1.66,ez-.015,.88,.08,.08);
  box(brass,ex,.30,ez+.006,.61,.09,.014);
  for(const x of [-.216,0,.216])box(brass,ex+x,.92,ez+.013,.018,1.16,.016);
  box(brass,ex+.23,.89,ez+.055,.028,.27,.065);
  for(const y of [.80,.98])box(brass,ex+.23,y,ez+.020,.045,.035,.05);
  box(stone,ex,.04,ez+.10,.96,.08,.26);
  box(stone,ex,.105,ez-.035,.90,.07,.24);
  detail('open',ex,1.32,ez+.026,.38,.19);
  box(metal,ex,1.85,ez-.10,.20,.12,.20);
  box(light,ex,1.801,ez-.04,.155,.025,.18);
  box(dark,ex+.62,1.47,front+.04,.34,.19,.075);
  detail('number',ex+.62,1.47,front+.082,.31,.155);

  // Genuine framed service door, handle, threshold and wall light at the back.
  box(dark,rearX,.905,back-.105,.65,1.45,.06);
  for(const s of [-1,1])box(trim,rearX+s*.365,.965,back-.045,.08,1.57,.08);
  box(trim,rearX,1.71,back-.045,.81,.08,.08);
  for(const t of [-.195,0,.195])box(brass,rearX+t,.90,back-.146,.018,1.21,.014);
  box(brass,rearX-.21,.92,back-.165,.028,.20,.06);
  box(stone,rearX,.06,back-.12,.85,.12,.24);
  box(metal,rearX+.52,1.78,back-.08,.18,.18,.14);
  box(light,rearX+.52,1.78,back-.158,.12,.12,.02);

  // Canopies retain their full original widths, solid depths and original colour family.
  box(canopy,cx,canopyY+.065,front+(big?.65:.43),bw+(big?.45:.20),.13,big?1.35:.90);
  if(big) {
    box(canopy,right+.20,2.215,cz,.65,.13,bd+.25);
    for(const x of [left-.125,right+.125])box(timber,x,1.075,front+1.225,.10,2.15,.10);
    box(slate,cx,4.195,cz,bw+.40,.13,bd+.40);
    for(const s of [-1,1]) {
      box(cream,cx+s*(bw/2+.20),4.27,cz,.10,.28,bd+.40);
      box(cream,cx,4.27,cz+s*(bd/2+.20),bw+.40,.28,.10);
    }
    const hw=bw*.36,hd=bd*.55,hx=cx-bw*.25,hz=cz-bd*.20;
    box(stone,hx,4.22,hz,hw+.15,.16,hd+.15);
    box(cream,hx,4.625,hz,hw,.65,hd);
    prism(roof,slate,hx,4.95,hz,hw+.4,hd+.4,.70,{ridge:'x',slab:.08,uv:1.4,res:0});
    for(const s of [-1,1])box(slate,hx,4.90,hz+s*(hd/2+.20),hw+.40,.12,.09);
    roundedBox(slate,hx,row.h-.04,hz,hw+.4,.08,.10,.015,{seg:1,res:20});
    // A small access door and louvre stay below the original rooftop ridge.
    box(dark,hx+.23,4.60,hz+hd/2+.018,.40,.53,.035);
    box(brass,hx+.35,4.60,hz+hd/2+.045,.018,.08,.025);
    for(let i=0;i<4;i++)box(metal,hx-.43,4.48+i*.075,hz+hd/2+.022,.29,.026,.04);
    const tx=cx+bw*.27,tz=cz-bd*.15;
    box(metal,tx,4.31,tz,.56,.10,.52);
    cylinder(stone,tx,4.54,tz,.24,.36,{seg:10,res:2});
    cylinder(metal,tx,4.74,tz,.265,.07,{seg:10,res:2});
    box(metal,tx+.25,4.43,tz,.045,.32,.05);
  } else hipRoof(roof,slate,row.w,bd+.40,cz,row.h);

  const sy=big?2.705:2.545,sz=front+.395;
  box(dark,cx,sy,sz,1.65,.75,.09);
  decal(sign,cx,sy,sz+.051,1.62,.72,'+z');
  // Two sturdy brackets visibly connect the sign to the canopy rather than leaving it suspended.
  for(const x of [-.57,.57])box(metal,cx+x,(canopyY+.13+sy-.375)/2,sz-.022,.045,sy-.375-canopyY-.13,.055);

  // Original shop-side counter, now stocked with role-specific goods.
  const counterX=cx-bw*.32,counterZ=front+.58;
  roundedBox(timber,counterX,.375,counterZ,1.05,.55,.45,.025,{seg:1,res:5});
  for(const sx of [-1,1])for(const sz of [-1,1])box(timber,counterX+sx*.42,.055,counterZ+sz*.145,.075,.11,.075);
  box(brass,counterX,.67,counterZ,1.10,.04,.49);
  detail('label',counterX,.38,counterZ+.232,.71,.30);
  for(let i=0;i<4;i++) {
    const x=counterX+(i-1.5)*.24;
    if(oil)bottle(x,.69,counterZ,.08);else jar(x,.69,counterZ,.085);
  }

  // A wall-mounted menu and the neighbourhood's small amenities sit within the original footprint.
  const menuX=cx+bw*.31,menuZ=front+(big?.20:.24);
  box(timber,menuX,.41,menuZ,.48,.70,.075);
  detail(kind,menuX,.43,menuZ+.044,.43,.62);
  for(const s of [-1,1])box(timber,menuX+s*.17,.11,menuZ-.06,.05,.22,.20);

  function plant(x,z,size=.16) {
    cylinder(terracotta,x,.13,z,size,.26,{seg:8,res:2});
    cylinder(stone,x,.265,z,size*1.06,.035,{seg:8,res:2});
    box(green,x,.40,z,.045,.27,.045);
    for(const [dx,dy,dz,angle] of [[-.10,.40,0,-28],[.09,.44,.02,30],[.02,.53,-.03,-12]]) {
      transform(box(dy>.5?greenLight:green,x+dx,dy,z+dz,.20,.10,.13),{rotZ:angle,about:[x+dx,dy,z+dz]});
    }
  }
  plant(right-.12,front+.59,.14);
  if(big)plant(left+.30,front+.80,.16);

  // A compact herb box distinguishes the larger upper floor from the one-storey shop.
  if(big) {
    const px=upper[2].x;
    box(terracotta,px,3.04,front+.15,.66,.13,.30);
    box(stone,px,3.105,front+.15,.60,.012,.26);
    for(let i=0;i<3;i++)box(i===1?greenLight:green,px+(i-1)*.20,3.17,front+.25,.17,.18,.11);
    detail('local',px,3.04,front+.306,.40,.08);
  }else{
    const pz=sideWindows[1].x;
    box(terracotta,right+.105,.44,pz,.20,.12,.60);
    box(stone,right+.105,.50,pz,.17,.012,.54);
    for(let i=0;i<3;i++)box(i===1?greenLight:green,right+.19,.55,pz+(i-1)*.18,.11,.14,.15);
  }

  // Compact bench at the blind side: slatted seat, back and two supported legs.
  const benchX=left-.11,benchZ=cz+.30;
  for(const x of [-.055,.055])box(timber,benchX+x,.34,benchZ,.075,.055,1.0);
  box(timber,benchX-.095,.60,benchZ,.055,.22,1.0);
  for(const s of [-1,1])box(metal,benchX,.17,benchZ+s*.36,.16,.31,.065);
  for(const s of [-1,1])box(metal,benchX-.09,.43,benchZ+s*.36,.035,.40,.045);

  // An outdoor unit on steel brackets, wall conduit, rainwater pipes and low roof vents.
  const acX=right+.10,acZ=cz-bd*.05,acY=big?2.98:2.12;
  box(stone,acX,acY,acZ,.22,.40,.66);
  cylinder(metal,acX+.121,acY,acZ,.135,.025,{axis:'x',seg:10,res:2});
  cylinder(stone,acX+.139,acY,acZ,.045,.015,{axis:'x',seg:8,res:2});
  for(const s of [-1,1])box(metal,right+.08,acY-.225,acZ+s*.24,.22,.055,.055);
  for(let i=0;i<3;i++)box(trim,acX+.12,acY-.13+i*.12,acZ+.245,.015,.022,.13);
  box(trim,right+.018,acY-.42,acZ-.26,.034,.56,.035);
  for(const [x,z] of [[left+.05,back-.03],[right-.10,back-.03]]) {
    box(metal,x,(top+.12)/2,z,.055,top-.12,.055);
    box(metal,x,.22,z-.045,.055,.09,.14);
    for(const y of [.6,1.7,...(big?[3.1]:[])])box(stone,x,y,z-.005,.085,.045,.085);
  }
  const ventY=4.35;
  if(big){
    box(metal,cx+bw*.22,ventY,cz+bd*.10,.70,.18,.45);
    for(let i=0;i<4;i++)box(stone,cx+bw*.22,ventY+.099,cz+bd*.10+(i-1.5)*.085,.60,.018,.022);
  }else{
    const vx=cx+bw*.25,vz=back+.24,run=(bd+.40)/2;
    for(const s of [-1,1]) {
      const z=vz+s*.11,roofY=2.63+.70*(z-(cz-run))/run;
      box(slate,vx,(2.88+roofY)/2-.003,z,.30,2.88-roofY+.006,.04);
    }
    box(slate,vx,2.95,vz,.38,.14,.30);
    box(metal,vx,3.04,vz,.43,.04,.35);
  }
  // Service bins and a meter keep the otherwise blank back useful.
  for(let i=0;i<2;i++) {
    const x=cx+bw*(.20+i*.11);
    box(i?sage:metal,x,.24,back-.12,.31,.43,.23);
    box(i?green:metal,x,.47,back-.12,.34,.045,.25);
  }
  box(stone,cx+bw*.20,1.18,back-.045,.27,.34,.08);
  cylinder(metal,cx+bw*.20,1.18,back-.09,.07,.02,{axis:'z',seg:8,res:2});
  return {materials,textures,bake:{strength:.15}};
}
