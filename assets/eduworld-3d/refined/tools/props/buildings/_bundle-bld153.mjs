// Airport service buildings: original footprints, open bays, roof profiles and entrance positions.
// The four models share this sign atlas and the same two small material textures.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, concreteTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const A = { sign08a: [0, 0, 512, 72], sign08b: [0, 72, 512, 72], sign09a: [0, 144, 512, 72], sign09b: [0, 216, 512, 72],
  bay1: [0, 288, 128, 64], bay2: [128, 288, 128, 64], warning: [256, 288, 256, 64],
  numberA: [0, 352, 128, 32], numberB: [128, 352, 128, 32], number09A: [0, 384, 128, 32], number09B: [128, 384, 128, 32],
  notice: [256, 352, 128, 128], control: [384, 352, 128, 128],
  tools: [0, 416, 256, 96], fuel: [256, 480, 256, 32] };

async function sharedTextures() {
  const font = 'WenQuanYi Zen Hei, sans-serif';
  const sign = (y, bg, title, small) => `<rect x="0" y="${y}" width="512" height="72" fill="${bg}"/><rect x="5" y="${y+5}" width="502" height="62" rx="4" fill="none" stroke="#f2ead6" stroke-width="2"/>`+
    (y<144?`<path d="M24 ${y+35}h32m-18-15v32m-12-10 24-14m-24 0 24 14" stroke="#f2ead6" stroke-width="3"/>`:
      `<path d="M24 ${y+53}v-33h21v33m-25 0h30m-20-25h10m5 7h7v13q0 6 6 6t6-6V${y+28}l-7-8" fill="none" stroke="#f2ead6" stroke-width="3"/>`)+
    `<text x="292" y="${y+35}" fill="#f8f4e8" font-size="30" text-anchor="middle">${title}</text><text x="292" y="${y+57}" fill="#f0dea0" font-size="13" letter-spacing="2" text-anchor="middle">${small}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="${font}">
    <rect width="512" height="512" fill="#f2ead6"/>
    ${sign(0, '#376b60', '공항 제빙차 차고동', 'DEICING SERVICE · 08 A')}
    ${sign(72, '#496078', '공항 제빙차 차고동', 'DEICING SERVICE · 08 B')}
    ${sign(144, '#376b60', '공항 연료공급 관리동', 'FUEL OPERATIONS · 09 A')}
    ${sign(216, '#496078', '공항 연료공급 관리동', 'FUEL OPERATIONS · 09 B')}
    <rect x="0" y="288" width="256" height="64" fill="#efd990"/><g fill="#375b58" text-anchor="middle"><text x="64" y="329" font-size="35">01</text><text x="192" y="329" font-size="35">02</text></g>
    <rect x="256" y="288" width="256" height="64" fill="#efd990"/><path d="m273 335 17-31 17 31Z" fill="none" stroke="#80573e" stroke-width="3"/><text x="290" y="331" text-anchor="middle" fill="#80573e" font-size="22">!</text><text x="410" y="315" text-anchor="middle" font-size="21" fill="#725444">안전 점검</text><text x="410" y="337" text-anchor="middle" font-size="15" fill="#725444">출입구를 비워 주세요</text>
    <rect x="0" y="352" width="256" height="64" fill="#d4e9df"/><g fill="#375b58" text-anchor="middle" font-size="27"><text x="64" y="377">08-1</text><text x="192" y="377">08-2</text><text x="64" y="409">09-1</text><text x="192" y="409">09-2</text></g>
    <rect x="256" y="352" width="128" height="128" fill="#f7f0d8"/><text x="320" y="376" text-anchor="middle" font-size="16" fill="#496078">운행 안내</text><g stroke="#79969a" stroke-width="3"><path d="M270 390h99M270 406h99M270 422h99M270 438h99M270 454h99"/></g><g stroke="#cfaa65" stroke-width="9"><path d="M273 389h26M273 421h43M273 453h19"/></g>
    <rect x="384" y="352" width="128" height="128" fill="#425b63"/><rect x="393" y="361" width="110" height="68" rx="3" fill="#90c7b8"/><path d="M402 411h13v-21h18v12h20v-27h18v17h22" fill="none" stroke="#f8e9af" stroke-width="4"/><g fill="#e6bf70"><circle cx="408" cy="448" r="6"/><circle cx="432" cy="448" r="6"/><circle cx="456" cy="448" r="6"/></g><rect x="477" y="441" width="18" height="14" fill="#ce9678"/>
    <rect x="0" y="416" width="256" height="96" fill="#b99b74"/><g stroke="#546c70" stroke-width="6" fill="none"><path d="M28 435v51m-10-55 10 10 10-10M73 433v53m-13-45h26M119 434v52m-9-52h18M163 435v50m-9-50h18M206 434v52m-13-52 13 10 13-10"/></g>
    <rect x="256" y="480" width="256" height="32" fill="#efd990"/><text x="384" y="502" text-anchor="middle" font-size="19" fill="#725444">연료공급 · 화기엄금</text>
  </g></svg>`;
  return [await drawing(svg, 512, 512), await woodTexture('oak', { size: 128, marks: false }),
    await concreteTexture(P.sand, { size: 128, joint: 0 })];
}

function materials(expanded) {
  return [
    { name: 'Warm cream render', color: rgb(expanded ? mix(P.butter, P.cream, .28) : mix(P.butter, P.cream, .48)) },
    { name: 'Cream cut edges and frames', color: rgb(P.cream) },
    { name: expanded ? 'Slate blue roof' : 'Teal slate roof', color: rgb(expanded ? P.navy : P.teal, expanded ? .42 : .32) },
    { name: expanded ? 'Peach service trim' : 'Mint service trim', color: rgb(expanded ? P.peach : P.mint, .84) },
    { name: expanded ? 'Deep blue doors' : 'Deep green doors', color: rgb(expanded ? P.navy : P.teal, .34) },
    { name: 'Warm stone plinth', color: rgb(P.sand, .72) },
    { name: 'Brass safety markings', color: rgb(P.brass, .9) },
    { name: 'Original clean green glazing', color: [.347, .624, .558, 1] },
    { name: 'Soft dark metal', color: rgb(P.charcoal, .55) },
    { name: 'Equipment enamel', color: rgb(P.ivory) },
    { name: 'Shared Korean signs', texture: 0 },
    { name: 'Oak benches and shelves', texture: 1 },
    { name: 'Interior concrete', texture: 2 },
    { name: 'Terracotta pots and equipment', color: rgb(P.clay, .83) },
    { name: 'Sage planting', color: rgb(P.sage, .6) },
    { name: 'Warm door lights', color: rgb(P.butter) },
    { name: 'Control room clean glass', color: [.347, .624, .558, .70], alpha: 'blend' },
  ];
}
const M = { wall: 0, cream: 1, roof: 2, trim: 3, door: 4, stone: 5, brass: 6, glass: 7, dark: 8, ivory: 9, atlas: 10, wood: 11, floor: 12, clay: 13, leaf: 14, light: 15, clear: 16 };
const soft = (m, x, y, z, w, h, d, r = .025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function atlas(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, tw, th] = A[key];
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * th) / 512 : (u + n * tw) / 512);
  return p;
}
function plaque(key, x, y, z, w, h) {
  soft(M.door, x, y, z - .045, w + .08, h + .08, .09, .018);
  atlas(key, x, y, z + .005, w, h);
}
function beam(m, a, b, width = .045) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dx, dy, dz);
  const p = box(m, 0, 0, 0, width, len, width);
  // Rotate the vertical beam into its x/y plane, then yaw into the requested direction.
  transform(p, { rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI,
    about: [0, 0, 0] });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}
function face(m, points) {
  points = points.filter((p, i) => points.findIndex(q => p.every((v, k) => Math.abs(v-q[k]) < 1e-8)) === i);
  if(points.length < 3) return;
  const a = points[0], b = points[1], c = points[2], u = b.map((v, i) => v-a[i]), v = c.map((n, i) => n-a[i]);
  let n = [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const len = Math.hypot(...n); n = n.map(x => x/len);
  const positions = points.flat(), min = [0,1,2].map(k => Math.min(...points.map(p => p[k]))), max = [0,1,2].map(k => Math.max(...points.map(p => p[k])));
  allParts().push({ material: m, positions, normals: points.flatMap(() => n), uvs: points.flatMap(p => [p[0]/2,p[2]/2]),
    indices: points.length === 3 ? [0,1,2] : [0,1,2,0,2,3], box: { min, max } });
}
function pot(x, z, scale = 1, floor = .18) {
  cyl(M.clay, x, floor+.14*scale, z, .15*scale, .28*scale);
  cyl(M.cream, x, floor+.28*scale, z, .16*scale, .04*scale);
  for (const [dx, dy, dz] of [[0,.46,0],[-.1,.39,.02],[.1,.4,-.04]])
    soft(M.leaf, x+dx*scale, floor+dy*scale, z+dz*scale, .24*scale,.25*scale,.22*scale,.07*scale);
}
function bench(x, z, width = 1.5, floor = .18) {
  for (const dx of [-width*.35,width*.35]) {
    box(M.dark,x+dx,floor+.21,z,.07,.42,.38);
    box(M.dark,x+dx,floor+.56,z-.14,.055,.7,.055);
  }
  for (const dz of [-.13,0,.13]) box(M.wood,x,floor+.43,z+dz,width,.065,.11,{uv:1});
  for (const dy of [.65,.8]) box(M.wood,x,floor+dy,z-.16,width,.12,.055,{uv:1});
}
function bin(x,z,floor=.18) {
  soft(M.trim,x,floor+.29,z,.36,.58,.33,.035);
  box(M.door,x,floor+.59,z,.4,.055,.36);
  box(M.dark,x,floor+.45,z+.172,.17,.08,.015);
}
function lamp(x,y,z) {
  box(M.dark,x,y,z+.055,.22,.13,.13);
  box(M.light,x,y-.014,z+.126,.16,.075,.019);
}
function door(x,z,w,h,base=.18,sign=true) {
  // The door leaf's front is exactly on row.entrance.z; the frame and handle project outwards.
  box(M.cream,x-w/2-.045,base+h/2,z-.08,.07,h+.08,.22);
  box(M.cream,x+w/2+.045,base+h/2,z-.08,.07,h+.08,.22);
  box(M.cream,x,base+h+.025,z-.08,w+.16,.07,.22);
  box(M.door,x,base+h/2,z-.032,w,h,.064);
  for (const dx of [-w*.3,0,w*.3]) box(M.brass,x+dx,base+h*.5,z+.007,.014,h*.8,.014);
  box(M.brass,x+w*.29,base+h*.51,z+.027,.026,.18,.036);
  box(M.stone,x,base/2,z-.08,w+.25,base,.23);
  box(M.trim,x+w*.70,base+h+.07,z-.14,.24,.17,.18);
  lamp(x+w*.70,base+h+.07,z-.115);
  if (sign) plaque('numberA',x-w*.9,base+h*.78,z-.018,.26,.13);
}
function windowFront(x,y,z,w,h,transparent=false) {
  // Separated jambs leave a real pane, never a filled frame coplanar with the glass.
  box(M.cream,x-w/2-.025,y,z,.055,h+.11,.10);
  box(M.cream,x+w/2+.025,y,z,.055,h+.11,.10);
  for(const dy of [-h/2-.025,h/2+.025]) box(M.cream,x,y+dy,z,w+.1,.055,.10);
  box(transparent?M.clear:M.glass,x,y,z+.018,w,h,.012);
  box(M.cream,x,y,z+.045,.035,h,.032);
  box(M.cream,x,y-.035,z+.045,w,.03,.032);
  box(M.stone,x,y-h/2-.09,z+.035,w+.19,.065,.22);
}
function drain(x,z,top) {
  cyl(M.roof,x,top/2,z,.039,top-.18);
  for (const y of [.4,top-.35]) box(M.dark,x,y,z+.045,.11,.045,.14);
  box(M.roof,x,.14,z+.035,.08,.08,.15);
}
function acFront(x,y,z) {
  box(M.dark,x-.34,y-.22,z+.10,.07,.055,.22);
  box(M.dark,x+.34,y-.22,z+.10,.07,.055,.22);
  soft(M.ivory,x,y,z+.10,.88,.5,.19,.025);
  cyl(M.dark,x-.16,y,z+.205,.16,.018,'z',12);
  for(const dx of [-.26,-.16,-.06]) box(M.stone,x+dx,y,z+.218,.015,.29,.012);
  for(const dy of [-.08,0,.08]) box(M.stone,x-.16,y+dy,z+.221,.29,.014,.012);
  for(const dy of [-.12,-.04,.04,.12]) box(M.stone,x+.25,y+dy,z+.205,.18,.018,.018);
  box(M.stone,x+.46,y-.14,z+.09,.055,.20,.08);
}
function backDoor(x,z,h=1.85) {
  const start=allParts().length; door(x,-z,.78,h,.18,false);
  for(const p of allParts().slice(start)) transform(p,{rotY:180,about:[x,0,0]});
}
function shelf(x,z,width=1.5) {
  for(const dx of [-width/2,width/2]) for(const dz of [-.2,.2]) box(M.roof,x+dx,.93,z+dz,.045,1.5,.045);
  for(const y of [.25,.84,1.42]) box(M.wood,x,y,z,width+.08,.06,.48,{uv:1});
  for(const [dx,y,c] of [[-.4,.48,M.trim],[.28,.48,M.clay],[-.34,1.06,M.cream],[.32,1.06,M.brass]]) {
    box(c,x+dx,y,z,.36,.39,.32); box(M.cream,x+dx,y,z+.164,.17,.08,.012);
  }
}
function serviceCart(x,z,expanded=false) {
  // A compact deicing-fluid trolley: tank, pump, hose reel and push handle inside each open bay.
  soft(M.trim,x,.51,z,1.26,.24,1.7,.05);
  for(const dx of [-.53,.53]) for(const dz of [-.59,.59]) cyl(M.dark,x+dx,.34,z+dz,.19,.12,'x',10);
  soft(M.ivory,x,.99,z-.12,.94,.75,1.10,.10);
  for(const dz of [-.48,.24]) box(M.brass,x,.99,z+dz,1,.065,.065);
  cyl(M.roof,x,1.39,z-.12,.12,.10);
  box(M.clay,x+.25,.87,z+.68,.42,.44,.35);
  cyl(M.dark,x-.3,1.0,z+.72,.21,.12,'z',12);
  cyl(M.brass,x-.3,1.0,z+.793,.11,.022,'z');
  for(const dx of [-.5,.5]) box(M.roof,x+dx,1.0,z+.84,.045,.92,.045);
  box(M.roof,x,1.44,z+.84,1.04,.045,.045);
  plaque(expanded?'bay2':'bay1',x,.99,z+.444,.38,.2);
}

function gableRoofA() {
  // The original A roof has a ridge along x, not the barrel profile of B.
  const X=5.13, z0=-.046, edge=4.635, y0=3.33, rise=.8;
  for(const s of [-1,1]) {
    const ze=z0+s*edge;
    if(s>0) face(M.roof,[[-X,y0,ze],[X,y0,ze],[X,y0+rise,z0],[-X,y0+rise,z0]]);
    else face(M.roof,[[-X,y0+rise,z0],[X,y0+rise,z0],[X,y0,ze],[-X,y0,ze]]);
    for(const x of [-X,X]) {
      const q=[[x,3.23,ze],[x,y0,ze],[x,y0+rise,z0],[x,3.23,z0]];
      face(M.roof,(x<0&&s>0)||(x>0&&s<0)?q:q.reverse());
    }
    // Thin standing seams follow the existing slope; no new roof silhouette.
    for(let x=-4.5;x<=4.51;x+=1.5) beam(M.roof,[x,y0+.008,ze],[x,y0+rise+.008,z0],.018);
  }
  for(const z of [-4.681,4.589]) box(M.roof,0,3.28,z,10.26,.12,.09);
  // Six-sided ridge flashing has exactly the source maximum height.
  transform(cyl(M.roof,0,4.155,z0,.05,10.26,'x',6),{rotX:30,about:[0,4.155,z0]});
  // The original extent includes its front door handle.
  box(M.brass,-4.2915,.9975,4.699,.032,.035,.054);
}
function barrelRoofB() {
  const cx=-.7,rx=5.3976,z0=-4.54105,z1=4.45105,eave=3.83,rise=.9;
  for(let i=0;i<16;i++) {
    const a=Math.PI*i/16,b=Math.PI*(i+1)/16;
    const x0=cx+rx*Math.cos(a), x1=cx+rx*Math.cos(b), y0=eave+rise*Math.sin(a), y1=eave+rise*Math.sin(b);
    face(M.roof,[[x1,y1,z0],[x1,y1,z1],[x0,y0,z1],[x0,y0,z0]]);
    face(M.cream,[[x0,y0,z1],[x1,y1,z1],[x1,eave,z1],[x0,eave,z1]]);
    face(M.cream,[[x1,y1,z0],[x0,y0,z0],[x0,eave,z0],[x1,eave,z0]]);
  }
}

export async function makeGarage(row) {
  const expanded=row.short.includes('-b-'), cx=expanded?-.7:0, hw=expanded?5.2476:4.98,
    zc=expanded?-.045:.0-.046, hd=expanded?4.34605:4.485, top=expanded?3.83:3.33,
    back=zc-hd,front=zc+hd;
  // Slab and three thin walls. The entire two-bay front remains open.
  box(M.stone,cx,.09,zc,hw*2,.18,hd*2);
  box(M.wall,cx,(top+.18)/2,back+.06,hw*2-.32,top-.18,.15,{res:1.2});
  for(const sx of [-1,1]) box(M.wall,cx+sx*(hw-.08),(top+.18)/2,zc,.16,top-.18,hd*2,{res:1.2});
  box(M.floor,cx,.183,zc,hw*2-.34,.006,hd*2-.32,{uv:2});
  for(const x of [cx-hw,cx,cx+hw]) box(M.cream,x,(top+.18)/2,front-.064,.14,top-.18,.14);
  box(M.wall,cx,top-.105,front-.05,hw*2-.32,.45,.15);
  // Three exposed roller-door rails are the same 7 cm sections as the original.
  for(const sx of [-1,1]) for(let i=0;i<3;i++) box(M.roof,cx+sx*hw/2,top-.155-i*.12,front+.03,hw-.25,.07,.07);
  for(const x of [cx-hw/2,cx+hw/2]) {
    box(M.brass,x,.2,zc,.06,.02,hd*2-.35);
    box(M.brass,x,.202,front-.48,1.15,.018,.055);
  }
  // The original two small rear service blocks stay as separate pieces.
  for(const [dx,h] of [[-.15,.32],[.09,.355]]) box(M.stone,cx-hw*.66+dx,h/2,back+.12,.16,h,.20);
  if(expanded) {
    barrelRoofB();
    garageOffice(row);
    // A low exhaust cowl sits on the barrel slope, below its unchanged crown.
    box(M.roof,2.50,4.59,-2.65,.60,.18,.46);
    box(M.cream,2.50,4.70,-2.65,.67,.04,.51);
    for(const y of [4.56,4.61,4.66]) box(M.dark,2.50,y,-2.411,.44,.018,.018);
  } else {
    gableRoofA();
    box(M.wall,-4.48,1.53,4.399,1.06,2.70,.18);
    door(row.entrance.x,row.entrance.z,.65,1.6,.18,false);
    box(M.trim,-4.48,2.04,4.49,.86,.09,.18);
    box(M.stone,-4.48,.04,4.55,.92,.08,.28);
    plaque('numberA',-3.86,1.47,4.445,.26,.16);
    acFront(-4.48,2.46,4.489);
    box(M.roof,-2.40,3.78,-2.85,.72,.28,.50);
    box(M.cream,-2.40,3.94,-2.85,.79,.04,.55);
    for(const y of [3.72,3.79,3.86]) box(M.dark,-2.40,y,-2.591,.55,.022,.018);
  }
  const signZ=expanded?4.50105:4.61,sy=expanded?3.855:3.355;
  // Same central sign location; fascia-mounted Korean name and bay numbers.
  plaque(expanded?'sign08b':'sign08a',cx,sy,signZ,3.14,.442);
  if(expanded) {
    // The original sign is the frontmost part of B. This cream rim fixes that exact extent.
    box(M.cream,cx,sy+.28,4.51605,3.24,.045,.05);
  }
  for(const [i,x] of [cx-hw/2,cx+hw/2].entries()) {
    plaque(i?'bay2':'bay1',x,top-.18,front+.074,.40,.20);
    box(M.ivory,x,top-.43,zc+.35,1.35,.07,.19);
    box(M.light,x,top-.473,zc+.35,1.23,.018,.15);
    serviceCart(x+.18,expanded?2.0:2.15,expanded);
  }
  shelf(cx-hw*.65,back+.65,1.70);
  shelf(cx+hw*.65,back+.65,1.55);
  plaque('tools',cx,1.53,back+.158,1.70,.64);
  box(M.wood,cx,.86,back+.43,2.20,.10,.55);
  for(const dx of [-.9,.9]) box(M.roof,cx+dx,.5,back+.43,.055,.65,.40);
  plaque('warning',cx+hw-.85,1.22,back+.16,.9,.225);
  for(const x of [cx-hw+.12,cx+hw-.12]) {
    drain(x,back-.055,top-.02);
    for(const y of [.55,1.55,2.55]) box(M.trim,x,y,back-.096,.24,.075,.055);
  }
  for(const x of [cx-hw*.42,cx+hw*.42]) {
    const start=allParts().length;
    windowFront(0,2.32,0,1.25,.68);
    for(const p of allParts().slice(start)) transform(p,{rotY:180,move:[x,0,back+.004]});
  }
  // Inset side-wall seams and a warm trim band add scale without changing wall colour.
  for(const sx of [-1,1]) for(const z of [back+1.5,back+3.5,back+5.5,back+7.5])
    box(M.trim,cx+sx*(hw+.005),1.65,z,.018,2.40,.055);
  if(!expanded) {
    bench(3.40,front-.42,1.35); pot(4.42,front-.46,.85); bin(.38,front-.44);
  } else {
    bench(2.85,front-.39,1.20); pot(3.83,front-.47,.8); bin(-5.30,front-.43);
  }
  return finish(row,expanded);
}

function garageOffice(row) {
  const x=5.1476,zc=-.045,zback=-3.30454,zfront=3.21454;
  box(M.stone,x,.1,zc,1.55,.16,6.66908);
  box(M.wall,x,1.28,zc,1.4,2.2,6.51908);
  // Existing six opaque green office panes, with original sill and mullion thicknesses.
  for(const side of [-1,1]) for(const z of [-1.80515,1.71515]) {
    const start=allParts().length;
    windowFront(0,1.145,0,.60,.70);
    for(const p of allParts().slice(start)) transform(p,{rotY:side*90,move:[x+side*.744,0,z]});
  }
  for(const dx of [-.35,.35]) {
    const start=allParts().length; windowFront(0,1.22,0,.266,.65);
    for(const p of allParts().slice(start)) transform(p,{rotY:180,move:[x+dx,0,-3.38254]});
  }
  door(row.entrance.x,row.entrance.z,.42,1.4,.18,false);
  for(const [z,y] of [[3.39454,.04],[3.51454,.1]]) box(M.stone,x,y,z,.9,.08,.28);
  // The narrow, flat, cream-parapet roof is retained as its own office roof.
  box(M.roof,x,2.445,zc,1.8,.13,6.91908);
  for(const sx of [-1,1]) box(M.wall,x+sx*.9,2.52,zc,.10,.28,6.91908);
  for(const sz of [-1,1]) box(M.wall,x,2.52,zc+sz*3.45954,1.8,.28,.10);
  plaque('numberB',x,2.12,zfront+.06,.43,.20);
  box(M.trim,x,1.76,zfront+.08,.73,.08,.20);
  pot(x-.45,2.85,.67); bin(x+.40,2.84);
  // AC is mounted on the rear, within the roof's original overhang.
  const start=allParts().length; acFront(0,1.96,0);
  for(const p of allParts().slice(start)) transform(p,{rotY:180,move:[x,0,zback-.009]});
}

function wallWithWindows(xc,back,front,w,top,winxs,doorx) {
  const bottom=.18, sill=1.00, head=1.88, wy=(top+bottom)/2;
  // Side and rear walls, with the front assembled around actual door/window openings.
  box(M.wall,xc,wy,back+.065,w,top-bottom,.13);
  for(const s of [-1,1]) box(M.wall,xc+s*(w/2-.065),wy,(back+front)/2,.13,top-bottom,front-back-.26);
  const holes=winxs.map(x=>({a:x-.55,b:x+.55,low:sill,high:head,window:true}));
  holes.push({a:doorx-.44,b:doorx+.44,low:bottom,high:1.78}); holes.sort((a,b)=>a.a-b.a);
  let x0=xc-w/2;
  for(const hole of holes) {
    if(hole.a>x0) box(M.wall,(x0+hole.a)/2,wy,front-.065,hole.a-x0,top-bottom,.13);
    if(hole.low>bottom) box(M.wall,(hole.a+hole.b)/2,(bottom+hole.low)/2,front-.065,hole.b-hole.a,hole.low-bottom,.13);
    box(M.wall,(hole.a+hole.b)/2,(top+hole.high)/2,front-.065,hole.b-hole.a,top-hole.high,.13);
    x0=hole.b;
  }
  if(x0<xc+w/2) box(M.wall,(x0+xc+w/2)/2,wy,front-.065,xc+w/2-x0,top-bottom,.13);
  box(M.floor,xc,.185,(back+front)/2,w-.3,.01,front-back-.3,{uv:1.5});
  for(const x of winxs) {
    windowFront(x,(sill+head)/2,front+.025,1.10,head-sill,true);
    // Blinds, binders and a lit monitor are physically behind each clean pane.
    for(const dx of [-.42,.42]) box(M.cream,x+dx,1.45,front-.18,.12,.76,.035);
    box(M.wood,x,.99,front-.29,.94,.07,.42);
    box(M.dark,x+.08,1.32,front-.29,.42,.28,.065);
    atlas('control',x+.08,1.32,front-.25,.37,.24);
    for(const [i,c] of [M.clay,M.brass,M.trim].entries()) box(c,x-.32+i*.09,1.14,front-.28,.065,.26,.12);
  }
}

export async function makeFuel(row) {
  const expanded=row.short.includes('-b-'),xc=expanded?-.31248:0,
    w=expanded?6.2496:5.58,back=expanded?-1.583:-1.695,front=expanded?1.393:1.505,top=expanded?3.33:2.83,
    roofw=w+.4,roofback=back-.2,rooffront=front+.2;
  box(M.stone,xc,.10,(back+front)/2,w+.15,.16,front-back+.15);
  wallWithWindows(xc,back,front,w,top,[xc-w*.29,xc+w*.29],xc);
  // Cream corner pilasters and a mint/peach lower service band.
  for(const x of [xc-w/2+.06,xc+w/2-.06]) {
    box(M.trim,x,(top+.18)/2,front+.025,.12,top-.18,.055);
    box(M.trim,x,(top+.18)/2,back-.025,.12,top-.18,.055);
  }
  box(M.trim,xc,.42,front+.012,w-.2,.13,.035);
  box(M.trim,xc,.42,back-.012,w-.2,.13,.035);
  // Original flat roof and four 10 cm parapet sides.
  box(M.roof,xc,top+.065,(roofback+rooffront)/2,roofw,.13,rooffront-roofback);
  for(const s of [-1,1]) box(M.wall,xc+s*(roofw/2),top+.14,(roofback+rooffront)/2,.1,.28,rooffront-roofback);
  for(const z of [roofback,rooffront]) box(M.wall,xc,top+.14,z,roofw,.28,.1);
  const vx=expanded?1.87488:1.674,vz=expanded?-.6902:-.735;
  for(const x of [xc-vx,xc+vx]) {
    box(M.cream,x,top+.32,vz,.9,.5,.585);
    for(let i=0;i<4;i++) box(M.roof,x,top+.17+i*.1066667,vz+.299,.72,.04,.03);
    box(M.stone,x,top+.035,vz,.99,.07,.66);
    for(const dx of [-.451,.451]) for(const dy of [.20,.32,.44])
      box(M.roof,x+dx,top+dy,vz,.012,.018,.43);
  }
  door(row.entrance.x,row.entrance.z,.72,1.4,.18,false);
  // The two original entrance steps set the positive-z catalog extent.
  box(M.stone,xc,.04,row.entrance.z+.04,.9,.08,.28);
  box(M.stone,xc,.1,row.entrance.z+.16,.9,.08,.28);
  plaque(expanded?'sign09b':'sign09a',xc,2.20,front+.14,2.68,.377);
  plaque(expanded?'number09B':'number09A',xc+.68,1.19,front+.035,.28,.16);
  plaque('fuel',xc-w*.29,2.08,front+.044,1.17,.146);
  // Shallow attached door hood, kept well beneath the original flat parapet.
  box(M.trim,xc,1.83,front+.105,1.08,.07,.30);
  for(const dx of [-.43,.43]) beam(M.roof,[xc+dx,1.63,front+.015],[xc+dx,1.795,front+.245],.026);
  pot(xc+w/2-.29,front+.21,.75,0); bin(xc-w/2+.30,front+.21,0);
  bench(xc-w*.27,front+.21,1.28,0);
  // Back-service door, notice board, and an AC bolted to the rear wall.
  backDoor(xc+.15,back-.024,1.9);
  const rear=allParts().length;
  acFront(0,1.83,0); plaque('notice',1.06,1.35,.035,.39,.48);
  for(const p of allParts().slice(rear)) transform(p,{rotY:180,move:[xc-w*.29,0,back]});
  for(const x of [xc-w/2+.10,xc+w/2-.10]) drain(x,back-.085,top+.06);
  // The left service wall gets a framed intake grille and a small safety notice.
  const sideGrille=allParts().length;
  box(M.trim,0,1.72,.035,.87,.60,.07);
  box(M.dark,0,1.72,.077,.72,.43,.018);
  for(const y of [1.56,1.64,1.72,1.80,1.88]) box(M.cream,0,y,.095,.72,.026,.025);
  plaque('warning',.80,1.18,.04,.65,.163);
  for(const p of allParts().slice(sideGrille)) transform(p,{rotY:-90,move:[xc-w/2-.012,0,(back+front)/2]});
  // A fuel-meter cabinet and supply pipe keep the airport role legible from behind.
  box(M.trim,xc+w*.31,.91,back-.055,.72,.93,.13);
  const rearMeter=allParts().length; atlas('control',0,1.07,0,.52,.32);
  for(const p of allParts().slice(rearMeter)) transform(p,{rotY:180,move:[xc+w*.31,0,back-.126]});
  cyl(M.brass,xc+w*.40,.62,back-.13,.035,.80);
  beam(M.brass,[xc+w*.31+.28,.62,back-.13],[xc+w*.40,.62,back-.13],.05);
  if(expanded) fuelAnnex();
  return finish(row,expanded);
}

function fuelAnnex() {
  // The original B utility annex and its short hipped ridge stay at their original position and height.
  box(M.stone,2.18736,.1,-.6902,2.64984,.16,1.638);
  box(M.wall,2.18736,.93,-.6902,2.49984,1.5,1.488);
  const x0=.73744,x1=3.63728,z0=-1.6342,z1=.2538,y=1.68,ry=2.38,rz=-.6902,rx0=1.4624,rx1=2.91232;
  face(M.roof,[[x0,y,z1],[x1,y,z1],[rx1,ry,rz],[rx0,ry,rz]]);
  face(M.roof,[[x1,y,z0],[x0,y,z0],[rx0,ry,rz],[rx1,ry,rz]]);
  face(M.roof,[[x0,y,z0],[x0,y,z1],[rx0,ry,rz]]);
  face(M.roof,[[x1,y,z1],[x1,y,z0],[rx1,ry,rz]]);
  for(const z of [z0,z1]) box(M.roof,2.18736,1.68,z,2.89984,.12,.10);
  for(const x of [x0,x1]) box(M.roof,x,1.68,rz,.10,.12,1.888);
  const side=allParts().length;
  windowFront(0,1.02,0,.72,.56);
  for(const p of allParts().slice(side)) transform(p,{rotY:90,move:[3.45828,0,-.6902]});
}

function finish(row,expanded) {
  // Correct only source rounding (5 decimal places). Decorative parts must stay inside the catalog box.
  const parts=allParts(),min=[0,1,2].map(k=>Math.min(...parts.map(p=>Math.min(...p.positions.filter((_,i)=>i%3===k))))),
    max=[0,1,2].map(k=>Math.max(...parts.map(p=>Math.max(...p.positions.filter((_,i)=>i%3===k)))));
  const target=[row.w,row.h,row.d],actual=max.map((v,k)=>v-min[k]);
  for(let k=0;k<3;k++) if(Math.abs(actual[k]-target[k])>.012)
    throw new Error(`Bundle bld153: decoration escaped catalog axis ${k}: ${actual[k]} vs ${target[k]}`);
  const scale=target.map((v,k)=>v/actual[k]),center=[(min[0]+max[0])/2,min[1],(min[2]+max[2])/2];
  for(const p of parts) {
    for(let i=0;i<p.positions.length;i++) p.positions[i]=(p.positions[i]-center[i%3])*scale[i%3];
    p.box={min:[0,1,2].map(k=>Math.min(...p.positions.filter((_,i)=>i%3===k))),max:[0,1,2].map(k=>Math.max(...p.positions.filter((_,i)=>i%3===k)))};
  }
  // Roof slabs, panes and open interiors have many close parts; a light bake preserves their source brightness.
  return sharedTextures().then(textures=>({materials:materials(expanded),textures,bake:{strength:.15}}));
}
