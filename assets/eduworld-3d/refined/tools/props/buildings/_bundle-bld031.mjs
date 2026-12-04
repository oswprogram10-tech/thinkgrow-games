// Four open industrial dioramas. Coordinates retain the originals' equipment,
// partial roofs, wall cuts, and door portals; the apron fixes the catalog bounds.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, concreteTexture, woodTexture, labelTexture, drawing } from '../../style.mjs';

const M = {
  wall: 0, inner: 1, roof: 2, trim: 3, frame: 4, glass: 5, floor: 6,
  steel: 7, dark: 8, mint: 9, peach: 10, wood: 11, carton: 12, tape: 13,
  soil: 14, leaf: 15, light: 16, atlas: 17, sign: 18, blue: 19, red: 20,
  navy: 21, white: 22, lilac: 23,
};
const tint = (c, k = 1) => [...c.map(v => v * k / 255), 1];
// Palette RGB values are sRGB. Use linear factors for the original's stronger
// blue-green metalwork and amber cartons, rather than whitening those colours.
const linear = c => c.map(v => { const s=v/255; return s<=.04045?s/12.92:((s+.055)/1.055)**2.4; });
const linearTint = (c,k=1) => [...linear(c).map(v=>v*k),1];
const roofColour = [...linear(P.teal).map((v,i)=>(v*.8+linear(P.navy)[i]*.2)*.86),1];
const soft = { seg: 1, res: 20 };
const TILES = {
  hazard: [0, 0, 128, 32], parcel: [128, 0, 128, 64], screen: [0, 32, 128, 64],
  safety: [128, 64, 128, 64], number49: [0, 128, 64, 48], number50: [64, 128, 64, 48],
  number51: [128, 128, 64, 48], number52: [192, 128, 64, 48],
  quality: [0, 176, 128, 40], open: [128, 176, 128, 40],
  storage: [0, 216, 128, 40], controls: [128, 216, 128, 40],
};

const CONFIG = {
  49: { cx: .2571, cz: -.77315, w: 8.6, d: 4.2, top: 2.72, wy: 1.795,
    windows: [-1.7209, .2571, 2.2351], doorZ: 1.46185, sign: [2.73, 2.52, -.84, 2.70, .43] },
  50: { cx: -.015, cz: -.4236, w: 10.4, d: 4.8, top: 2.52, wy: 1.685,
    windows: [-2.407, -.015, 2.377], doorZ: 2.1114, sign: [.55, 2.30, -.4836, 3.15, .42] },
  51: { cx: .018375, cz: -.145, w: 9, d: 5.8, top: 3.92, wy: 2.455,
    windows: [-2.051625, .018375, 2.088375], doorZ: 2.89, sign: [.60, 3.69, -.235, 3.45, .44] },
  52: { cx: 0, cz: -.145, w: 10, d: 4.7, top: 3.12, wy: 2.015,
    windows: [-2.3, 0, 2.3], doorZ: 2.34, sign: [.5, 3.42, -.207, 3.35, .46] },
};

function sticker(tile, x, y, z, w, h, face = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, face);
  const [a, b, tw, th] = TILES[tile];
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? b : a) + v * (i % 2 ? th : tw)) / 256);
  return p;
}

function rod(mat, a, b, radius = .024, seg = 8) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  const p = cylinder(mat, 0, 0, 0, radius, length, { seg, res: 20 });
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

// A thin six-face roof slab with exact endpoints, extruded downwards. Unlike
// rotating a box, this keeps the original eaves within the exact footprint.
function slope(mat, x0, y0, x1, y1, z0, z1, thickness = .055) {
  const v = [[x0,y0,z0],[x1,y1,z0],[x1,y1,z1],[x0,y0,z1],
    [x0,y0-thickness,z0],[x1,y1-thickness,z0],[x1,y1-thickness,z1],[x0,y0-thickness,z1]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]]) {
    const a = v[f[0]], b = v[f[1]], c = v[f[2]], u = b.map((n,k)=>n-a[k]), q = c.map((n,k)=>n-a[k]);
    const n = [u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],u[0]*q[1]-u[1]*q[0]], l = Math.hypot(...n);
    const start = positions.length / 3;
    for (const k of f) { positions.push(...v[k]); normals.push(...n.map(v=>v/l)); }
    uvs.push(0,0,0,1,1,1,1,0); indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const part = { material: mat, positions, normals, uvs, indices,
    box: { min: [Math.min(x0,x1),Math.min(y0,y1)-thickness,z0], max: [Math.max(x0,x1),Math.max(y0,y1),z1] } };
  allParts().push(part); return part;
}

async function atlas() {
  const numbers = [49,50,51,52].map((n,i)=>`<rect x="${i*64+2}" y="130" width="60" height="44" rx="5" fill="#617889"/><text x="${i*64+32}" y="161" text-anchor="middle" font-size="28" fill="#fff5da">${n}</text>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><pattern id="h" width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="28" height="28" fill="#f0dea0"/><rect width="13" height="28" fill="#56585c"/></pattern></defs>
    <g font-family="WenQuanYi Zen Hei"><rect width="256" height="256" fill="#f8f4e8"/>
    <rect x="1" y="1" width="126" height="30" fill="url(#h)"/>
    <rect x="130" y="2" width="124" height="60" rx="3" fill="#fffaf0" stroke="#b0aaa2"/>
    <text x="138" y="21" font-size="13" fill="#5c708c">부품 · LOT 031</text><path d="M140 29v23m4-23v23m7-23v23m3-23v23m8-23v23m4-23v23m3-23v23m9-23v23m6-23v23m3-23v23m8-23v23m5-23v23m8-23v23m3-23v23m5-23v23" stroke="#56585c" stroke-width="2"/>
    <rect x="2" y="34" width="124" height="60" rx="4" fill="#405566"/><text x="11" y="50" font-size="10" fill="#b2decd">LINE 01 / READY</text>
    <path d="M10 81h105M10 58v23M12 75l16-8 13 6 13-14 17 8 17-8 25 3" fill="none" stroke="#b2decd" stroke-width="3"/>
    <rect x="130" y="66" width="124" height="60" rx="4" fill="#f2ead6" stroke="#ce9678" stroke-width="3"/><circle cx="149" cy="90" r="10" fill="#78b2b0"/><path d="M143 91l5 4 7-10" fill="none" stroke="#f8f4e8" stroke-width="3"/>
    <text x="201" y="90" text-anchor="middle" font-size="17" fill="#5c708c">안전제일</text><text x="192" y="113" text-anchor="middle" font-size="13" fill="#56585c">보호구 착용</text>
    ${numbers}
    <rect x="2" y="178" width="124" height="36" rx="3" fill="#b2decd"/><text x="64" y="202" text-anchor="middle" font-size="17" fill="#405566">품질검사 PASS</text>
    <rect x="130" y="178" width="124" height="36" rx="3" fill="#f0dea0"/><text x="192" y="202" text-anchor="middle" font-size="19" fill="#405566">작업 중 · 출입문</text>
    <rect x="2" y="218" width="124" height="36" rx="3" fill="#f2ead6"/><text x="64" y="242" text-anchor="middle" font-size="17" fill="#5c708c">제품 보관 ↑↑</text>
    <rect x="130" y="218" width="124" height="36" fill="#5c708c"/><circle cx="145" cy="236" r="7" fill="#b2decd"/><circle cx="169" cy="236" r="7" fill="#f0dea0"/><circle cx="193" cy="236" r="7" fill="#ce9678"/><text x="224" y="240" text-anchor="middle" font-size="10" fill="#f8f4e8">전원</text>
    </g></svg>`, 256, 256);
}

async function finish(row, type) {
  return {
    bake: { strength: .15 },
    materials: [
      { name: 'Butter render, flat', color: tint(P.butter,.94) },
      { name: 'Ivory room lining', color: tint(P.ivory,.95) },
      { name: 'Teal standing-seam roof', color: roofColour },
      { name: 'Warm enamel trim', color: tint(P.cream) },
      { name: 'Teal steel frames', color: linearTint(P.teal,.90) },
      { name: 'Original clean mint glazing', color: [.347,.624,.558,1] },
      { name: 'Warm concrete apron', texture: 0 },
      { name: 'Matte steel', color: tint(P.steel,.65) },
      { name: 'Rubber and dark instruments', color: tint(P.charcoal,.66) },
      { name: 'Mint powder coat', color: tint(P.mint,.91) },
      { name: 'Peach powder coat', color: tint(P.peach,.93) },
      { name: 'Shared oak timber', texture: 1 },
      { name: 'Kraft cartons', color: linearTint(P.brass,.96) },
      { name: 'Packing tape and safety yellow', color: tint(P.butter) },
      { name: 'Potting earth', color: tint(WOODS.walnut.base,.38) },
      { name: 'Neighbourhood planting', color: linearTint(P.sage,.90) },
      { name: 'Warm lamp diffuser', color: tint(P.ivory) },
      { name: 'Shared factory labels atlas', texture: 2 },
      { name: row.name + ' Korean sign', texture: 3 },
      { name: 'Sky equipment enamel', color: tint(P.sky,.86) },
      { name: 'Terracotta and stop buttons', color: tint(P.clay) },
      { name: 'Blue machine housings', color: tint(P.navy,.79) },
      { name: 'White industrial finish', color: tint(P.white,.95) },
      { name: 'Lilac sample finish', color: tint(P.lilac,.9) },
    ],
    textures: [
      await concreteTexture(P.sand, { size: 128, joint: 1, seed: 310 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 311 }),
      await atlas(),
      await labelTexture([{ text: row.name, size: 40, color: '#405566' },
        { text: `성장산업 · ${type}  |  안전하고 깨끗한 일터`, size: 18, color: '#617889' }],
        { width: 720, height: 128, out: [512,96], paper: '#f8f4e8', border: '#78b2b0', radius: 6 }),
    ],
  };
}

function windowUnit(row, c, x) {
  const z = -row.d/2 + .09, y = c.wy, rear = c.cz-c.d/2;
  // Pane and frame surfaces differ by centimetres; the real wall has an opening.
  box(M.glass,x,y,z+.018,.70,.60,.036);
  for (const s of [-1,1]) {
    box(M.trim,x+s*.388,y,(z+rear+.18)/2,.055,.73,rear+.18-z+.036);
    box(M.trim,x,y+s*.338,z+.015,.83,.055,.09);
  }
  box(M.trim,x,y,z-.024,.035,.60,.024);
  box(M.trim,x,y-.048,z-.026,.70,.035,.024);
  box(M.trim,x,y-.37,-row.d/2+.095,.92,.07,.19);
  box(M.wood,x,y-.39,rear+.25,.83,.05,.25);
  for (let i=0;i<3;i++) box([M.mint,M.blue,M.peach][i],x-.20+i*.13,y-.27,rear+.26,.09,.20,.12);
}

function roofUnderside(c,x) {
  if(c.type===49) return 2.72;
  if(c.type===50) return 2.50+(((x+5.215)%2.6+2.6)%2.6)*.75/2.6-.055;
  if(c.type===51) return 3.92;
  return 3+.75*Math.sqrt(Math.max(0,1-(x/5)**2))-.065;
}

function room(row, c) {
  const rear = c.cz-c.d/2, front = c.cz+c.d/2, left = c.cx-c.w/2, right = c.cx+c.w/2;
  box(M.floor,0,.06,0,row.w,.12,row.d);
  box(M.inner,c.cx,.126,c.cz,c.w-.36,.012,c.d-.18);
  // Back wall is divided around the three original windows.
  const lo=c.wy-.30, hi=c.wy+.30, wallZ=rear+.09;
  box(M.wall,c.cx,(.12+lo)/2,wallZ,c.w,lo-.12,.18);
  box(M.wall,c.cx,(hi+c.top)/2,wallZ,c.w,c.top-hi,.18);
  let at=left;
  for (const x of c.windows) { const end=x-.35; box(M.wall,(at+end)/2,c.wy,wallZ,end-at,.60,.18); at=x+.35; }
  box(M.wall,(at+right)/2,c.wy,wallZ,right-at,.60,.18);
  for (const x of [left+.09,right-.09]) {
    box(M.wall,x,(.12+c.top)/2,c.cz,.18,c.top-.12,c.d);
    box(M.inner,x+(x<c.cx?.096:-.096),(c.top+.2)/2,c.cz,.012,c.top-.2,c.d-.20);
    box(M.frame,x,.29,front-.005,.18,.32,.03);
  }
  box(M.frame,c.cx,.28,rear-.008,c.w,.30,.016);
  box(M.inner,c.cx,.18,rear+.188,c.w-.36,.10,.016);
  for (const x of c.windows) windowUnit(row,c,x);
  // Exterior service pipes and wall-mounted AC stay inside the original apron.
  for (const x of [left+.28,right-.28]) {
    cylinder(M.trim,x,c.top/2,rear-.060,.034,c.top-.28,{seg:8,res:20});
    box(M.steel,x,.35,rear-.035,.09,.04,.10);
    box(M.steel,x,c.top-.35,rear-.035,.09,.04,.10);
  }
  const ax=left+.9, az=rear-.09;
  roundedBox(M.trim,ax,.93,az,.79,.48,.18,.025,soft);
  cylinder(M.steel,ax-.15,.93,rear-.193,.15,.022,{axis:'z',seg:12,res:20});
  for (let i=0;i<4;i++) box(M.frame,ax-.15,.82+i*.073,rear-.208,.25,.018,.015);
  for (let i=0;i<4;i++) box(M.steel,ax+.23,.80+i*.075,rear-.188,.20,.018,.012);
  for (const x of [ax-.27,ax+.27]) box(M.steel,x,.66,rear-.085,.045,.05,.22);
  rod(M.trim,[ax+.34,.70,rear-.045],[ax+.34,.20,rear-.045],.022);
  // Low roof vents and suspended lights do not raise the catalog height.
  for (const x of [left+1,right-1]) {
    box(M.steel,x,c.top-.25,rear-.055,.48,.20,.08);
    for(let i=0;i<3;i++) box(M.frame,x,c.top-.31+i*.055,rear-.102,.40,.016,.018);
  }
  for (const x of [c.cx-1,c.cx+1.25]) {
    const ceiling=roofUnderside(c,x)-(c.type===50?.13:0);
    if(c.type===50) rod(M.steel,[x,ceiling-.005,rear+.75],[x,ceiling+.14,rear+.75],.012,6);
    box(M.steel,x,ceiling-.0275,rear+.75,.62,.055,.22);
    box(M.light,x,ceiling-.0675,rear+.75,.54,.025,.17);
  }
  box(M.frame,c.cx,c.top-.24,rear-.03,3.08,.36,.07);
  decal(M.sign,c.cx,c.top-.24,rear-.069,3,.31,'-z');
}

function portal(row,c,type) {
  const x=row.entrance.x,z=c.doorZ;
  box(M.trim,x,.93,z-.035,1.01,1.62,.08);
  // Original portal keeps its own solid backing; the rest of the cutaway stays open.
  box(M.frame,x,.93,z+.010,.85,1.50,.035);
  box(M.glass,x,1.06,z+.034,.68,1.05,.018);
  for (const sx of [-1,1]) box(M.trim,x+sx*.40,.93,z+.049,.035,1.50,.025);
  box(M.trim,x,.93,z+.049,.027,1.50,.025);
  box(M.frame,x,.58,z+.050,.79,.045,.025);
  box(M.steel,x+.22,.90,z+.093,.035,.28,.035);
  box(M.steel,x+.17,.90,z+.110,.14,.032,.025);
  for(const y of [.78,1.02]) box(M.steel,x+.22,y,z+.061,.032,.032,.044);
  // The navigation entrance is 7.5 cm beyond the original bottom step.
  const stepEnd=Math.min(row.d/2,row.entrance.z-.075);
  box(M.floor,x,.1425,(z-.17+stepEnd)/2,1.50,.045,stepEnd-z+.17);
  box(M.trim,x,.21,z-.05,1.23,.09,.25);
  sticker('hazard',x,.257,z+.03,1.12,.055,'up');
  roundedBox(M.roof,x,1.93,z+.055,1.35,.10,.50,.018,soft);
  for(let i=0;i<5;i++) box(i%2?M.trim:M.mint,x-.54+i*.27,1.871,z+.285,.245,.045,.027);
  for(const sx of [-1,1]) rod(M.steel,[x+sx*.50,1.68,z-.025],[x+sx*.50,1.88,z+.27],.018,6);
  box(M.steel,x-.63,1.63,z-.02,.12,.12,.12);
  box(M.steel,x-.56,1.60,z-.025,.20,.035,.075);
  box(M.light,x-.63,1.62,z+.052,.09,.075,.035);
  sticker('open',x,1.34,z+.069,.55,.17);
  box(M.frame,x+.65,1.46,z-.04,.30,.23,.06);
  sticker('number'+type,x+.65,1.46,z-.007,.27,.20);
}

function nameSign(c,row) {
  const [x,y,z,w,h]=c.sign;
  roundedBox(M.frame,x,y,z-.032,w+.10,h+.08,.075,.025,soft);
  decal(M.sign,x,y,z+.009,w,h,'+z');
  // Two stems connect the hanging fascia to the original roof edge.
  const bottom=y+h/2-.015;
  for(const s of [-1,1]) {
    const px=x+s*(w/2-.17), top=Math.min(row.h,Math.max(bottom+.025,roofUnderside(c,px)+.04));
    box(M.steel,px,(bottom+top)/2,z-.045,.035,top-bottom,.05);
  }
}

function carton(x,y,z,w=.5425,h=.527,d=.651) {
  box(M.carton,x,y,z,w,h,d);
  box(M.tape,x,y+h/2+.003,z,.055,.006,d-.012);
  box(M.tape,x,y,z+d/2+.003,.055,h-.012,.006);
  sticker('parcel',x+w*.16,y+.02,z+d/2+.007,w*.48,h*.38);
}

function rack(x,z,width=2.17,height=2.5575,kind='boxes') {
  for(const s of [-1,1]) {
    box(M.frame,x+s*width/2,height/2+.14,z,.1085,height,.93);
    box(M.steel,x+s*width/2,.16,z,.17,.05,.90);
  }
  for(let j=0;j<3;j++) {
    const sy=.28675+j*.93;
    box(M.trim,x,sy,z,width,.1085,.93);
    box(M.frame,x,sy-.045,z+.440,width,.065,.030);
    if(kind==='boxes') for(let i=0;i<3;i++) carton(x+(i-1)*width*.28,.6045+j*.93,z);
    else for(let i=0;i<3;i++) for(let k=0;k<3;k++) {
      const px=x+(i-1)*.651, py=.62+j*.93, pz=z+(k-1)*.217;
      // Original modules are flat mint panes, with white frames and bus bars.
      box(M.glass,px,py,pz,.5115,.558,.0543);
      for(const s of [-1,1]) {
        decal(M.trim,px+s*.245,py,pz+.031,.021,.558,'+z');
        decal(M.trim,px,py+s*.269,pz+.031,.469,.020,'+z');
      }
      decal(M.trim,px,py,pz+.034,.012,.52,'+z');
    }
  }
  box(M.frame,x,1.152,z+.444,.91,.23,.020);
  sticker(kind==='boxes'?'storage':'quality',x,1.152,z+.459,.87,.20);
}

function plant(x,z) {
  cylinder(M.red,x,.245,z,.16,.25,{seg:8,res:20});
  cylinder(M.trim,x,.37,z,.175,.045,{seg:8,res:20});
  cylinder(M.soil,x,.395,z,.145,.012,{seg:8,res:20});
  rod(M.leaf,[x,.40,z],[x,.75,z],.025,6);
  for(const s of [-1,1]) {
    const p=box(M.leaf,x+s*.09,.66,z,.19,.075,.23);
    transform(p,{rotZ:s*25,about:[x,.66,z]});
  }
  box(M.leaf,x,.81,z,.14,.10,.14);
}

function bench(x,z) {
  for(const s of [-1,1]) {
    box(M.frame,x+s*.58,.285,z,.065,.33,.38);
    box(M.frame,x+s*.58,.56,z-.19,.055,.65,.055);
  }
  box(M.wood,x,.47,z,1.42,.085,.43);
  box(M.wood,x,.72,z-.19,1.42,.20,.055);
}

function street(row,c,type) {
  const dx=row.entrance.x;
  plant(dx-.92,Math.min(c.doorZ+.04,row.d/2-.25));
  for(let i=0;i<2;i++) {
    const x=dx+.82+i*.37,z=c.doorZ-.16;
    box(i?M.blue:M.mint,x,.33,z,.30,.42,.32);
    box(M.frame,x,.555,z,.32,.035,.34);
    box(M.dark,x,.49,z+.168,.13,.045,.012);
  }
  if(type===49) bench(2.85,1.55);
  if(type===50) bench(3.7,1.55);
  if(type===51) bench(.32,2.30);
  if(type===52) bench(3.65,1.58);
  // Safety board is attached to the cut edge of a side wall.
  const sx=c.cx+c.w/2-.10, sz=c.cz+c.d/2+.014;
  sticker('safety',sx,c.top-.58,sz,.165,.25);
  // A route painted on the slab leaves the entrance approach clear.
  const lineZ=Math.min(row.d/2-.30,c.doorZ+.27);
  box(M.tape,c.cx+.5,.135,lineZ,1.35,.006,.025);
}

function gantry(x,z) {
  for(const sx of [-1,1]) for(const sz of [-1,1]) {
    const px=x+sx*1.1625,pz=z+sz*.93;
    box(M.frame,px,1.6875,pz,.1395,3.135,.1395);
    box(M.steel,px,.157,pz,.23,.05,.23);
    box(M.tape,px,.57,pz+.077,.15,.42,.015);
  }
  box(M.trim,x,3.348,z,2.5575,.186,2.0925);
  for(const sz of [-1,1]) for(const sx of [-1,1])
    rod(M.trim,[x+sx*1.15,.35,z+sz*.93],[x-sx*1.15,2.98,z+sz*.93],.03875,8);
  box(M.navy,x,1.24,z,1.395,.62,.93);
  box(M.steel,x,1.575,z,1.30,.05,.86);
  box(M.steel,x,2.54,z,.34,.95,.34);
  box(M.mint,x,3.03,z,.58,.45,.70);
  box(M.mint,x,2.10,z,.91,.20,.74);
  sticker('hazard',x,2.10,z+.377,.88,.15);
  box(M.blue,x+.88,1.45,z+.86,.36,.47,.13);
  sticker('controls',x+.88,1.47,z+.932,.31,.21);
}

function battery(c) {
  // Ten separate roof sheets retain the flat roof's exact height and thickness.
  box(M.frame,.2571,2.72,-1.86515,8.78,.020,2.016);
  const pw=(8.78-.008*9)/10;
  for(let i=0;i<10;i++) box(M.roof,.2571-4.39+pw/2+i*(pw+.008),2.80,-1.86515,pw,.16,2.016);
  box(M.trim,.2571,2.705,-.86215,8.78,.035,.035);
  // Original roller conveyor on the left, assembly bench on the right.
  for(const x of [-4.3061,-1.5781]) box(M.frame,x,.56375,-.61565,.1395,.8875,.992);
  box(M.frame,-2.9421,1.1005,-.61565,3.41,.186,.961);
  for(let i=0;i<7;i++) cylinder(M.steel,-4.40835+i*.48875,1.23225,-.61565,.0775,.93,{axis:'z',seg:8,res:20});
  for(let i=0;i<3;i++) {
    const x=-3.85+i*.72;
    box(M.mint,x,1.355,-.61,.47,.17,.55);
    box(M.dark,x,1.45,-.61,.35,.025,.43);
    box(M.tape,x+.16,1.472,-.61,.045,.02,.25);
  }
  sticker('hazard',-2.94,1.10,-.127,2.95,.10);
  for(const x of [2.2597,4.1197]) box(M.frame,x,.618,-.29015,.1085,.996,.837);
  box(M.trim,3.1897,1.18575,-.29015,2.325,.1395,1.054);
  box(M.frame,3.1897,1.736,-.67765,1.085,.93,.093);
  sticker('screen',3.1897,1.77,-.626,1.00,.55);
  for(const x of [2.4922,3.1897,3.8872]) {
    cylinder(M.mint,x,1.4415,-.29015,.1395,.372,{seg:10,res:20});
    box(M.steel,x,1.65,-.29,.15,.045,.09);
  }
  rack(.2571,1.31565);
  box(M.floor,.2571,.17,2.195,2.48,.10,1.8063);
  box(M.frame,.2571,.33625,2.77815,1.705,.2325,.62);
  sticker('quality',.2571,.34,3.09315,.99,.19);
  box(M.dark,3.30,.47,.76,.46,.055,.40);
  box(M.frame,3.30,.287,.76,.075,.31,.075);
  box(M.frame,3.30,.147,.76,.37,.03,.34);
}

function solar(c) {
  for(let i=0;i<4;i++) {
    const x0=-5.215+i*2.6,x1=x0+2.6;
    slope(M.roof,x0,2.50,x1,3.25,-2.8236,-.5196);
    box(M.glass,x1,2.875,-1.6716,.06,.75,2.304);
    box(M.trim,x1-.004,3.23,-1.6716,.068,.035,2.304);
    for(const z of [-2.77,-1.67,-.57]) box(M.trim,x1+.021,2.875,z,.015,.75,.025);
    slope(M.trim,x0,2.50,x1,3.25,-.5196,-.5076,.055);
  }
  gantry(-3.88375,-.2436);
  // Laminator platen and one module sit in the original left gantry.
  box(M.glass,-3.88375,1.6175,-.2436,1.1,.035,.70);
  box(M.trim,-3.88375,1.641,-.2436,.025,.012,.70);
  rack(3.5314,.1284,2.325,2.79);
  rack(-.015,2.5836,2.325,2.79,'modules');
  sticker('hazard',-3.88375,.139,.94,2.25,.16,'up');
}

function press(c) {
  box(M.roof,.018375,3.995,-1.653,9.18,.15,2.784);
  for(const x of [-3.7,-2.75,2.8,3.7]) box(M.frame,x,4.076,-1.653,.014,.012,2.75);
  box(M.glass,.018375,4.295,-1.653,4.05,.45,2.088);
  box(M.trim,.018375,4.58,-1.653,4.50,.12,2.3664);
  for(const x of [-1.65,-.55,.55,1.65]) box(M.trim,x,4.295,-.597,.035,.45,.035);
  box(M.trim,.018375,3.91,-.27,9.18,.04,.03);
  gantry(-3.329625,.0725);
  // A stamped body panel rests on the original press bolster.
  box(M.steel,-3.329625,1.645,.0725,1.10,.09,.66);
  for(const s of [-1,1]) box(M.blue,-3.329625+s*.46,1.73,.0725,.14,.10,.60);
  box(M.steel,-3.329625,1.80,.0725,.68,.055,.39);
  rack(3.087375,-.0205);
  box(M.floor,3.087375,.17,.522,2.48,.10,2.015);
  box(M.frame,3.087375,.33625,1.452,1.705,.2325,.62);
  sticker('quality',3.087375,.34,1.768,.99,.19);
  sticker('hazard',-3.329625,.139,1.62,2.35,.15,'up');
}

function paint(c) {
  for(let i=0;i<12;i++) {
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    const x0=-5*Math.cos(a),x1=-5*Math.cos(b),y0=3+.75*Math.sin(a),y1=3+.75*Math.sin(b);
    slope(M.roof,x0,y0,x1,y1,-2.495,-.239,.065);
    slope(M.trim,x0,y0,x1,y1,-.239,-.226,.065);
  }
  for(const x of [-3,2.2]) {
    cylinder(M.trim,x,3.92,-1.461,.18,1.27,{seg:12,res:20});
    cylinder(M.steel,x,4.59,-1.461,.18,.08,{seg:12,res:20});
    cylinder(M.frame,x,3.65,-1.461,.205,.08,{seg:12,res:20});
  }
  // Retain the original open left booth, work table, and monitor in place.
  box(M.frame,-3.72,.182,.03125,2.325,.124,1.86);
  box(M.glass,-4.8825,1.174,.03125,.124,1.86,1.86);
  box(M.wall,-3.72,1.174,-.89875,2.325,1.86,.124);
  for(const x of [-4.278,-3.162]) box(M.frame,x,.618,.03125,.1085,.996,.837);
  box(M.trim,-3.72,1.18575,.03125,1.395,.1395,1.054);
  box(M.frame,-3.72,1.61975,-.24775,1.1625,.6975,.124);
  box(M.glass,-3.72,1.581,-.15475,.93,.465,.03875);
  sticker('screen',-3.72,1.59,-.130,.84,.36);
  sticker('hazard',-3.72,.245,.971,2.2,.16);
  for(let i=0;i<3;i++) {
    box(M.steel,-3.72,1.69+i*.12,-.825,1.74,.035,.025);
    cylinder([M.mint,M.peach,M.lilac][i],-4.15+i*.43,1.3955,.32,.13,.28,{seg:8,res:20});
  }
  rod(M.steel,[-4.7,1.70,-.75],[-4.7,2.65,-.75],.09,10);
  box(M.trim,-4.7,2.69,-.75,.29,.10,.29);
  // A low drying trolley and colour samples enrich the otherwise empty floor.
  box(M.frame,1.4,.40,.35,1.70,.10,.85);
  for(const x of [.68,2.12]) for(const z of [.03,.67]) {
    cylinder(M.dark,x,.222,z,.09,.08,{axis:'x',seg:8,res:20});
    box(M.steel,x,.33,z,.05,.12,.05);
  }
  for(const s of [-1,1]) box(M.steel,1.4+s*.76,.92,.05,.055,1.0,.055);
  box(M.steel,1.4,1.43,.05,1.62,.05,.06);
  for(let i=0;i<3;i++) {
    box([M.peach,M.blue,M.lilac][i],.93+i*.47,.99,.08,.36,.66,.10);
    box(M.steel,.93+i*.47,1.35,.08,.024,.12,.035);
  }
  sticker('quality',1.4,.405,.782,.99,.20);
  box(M.blue,-2.15,.42,.08,.44,.09,.42);
  box(M.frame,-2.15,.28,.08,.07,.27,.07);
}

export async function makeFactory(row,type) {
  const c={...CONFIG[type],type};
  room(row,c);
  ({49:battery,50:solar,51:press,52:paint})[type](c);
  portal(row,c,type);
  nameSign(c,row);
  street(row,c,type);
  return finish(row,type);
}
