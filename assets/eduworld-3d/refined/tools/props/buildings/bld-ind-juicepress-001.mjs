// Preserve the original cream gabled workshop, green side shelter, barrel and
// bucket, and oversize roof-mounted grape / screw-press silhouette.
import { box, roundedBox, cylinder as kitCylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture,
  glassTexture, concreteTexture, drawing } from '../../style.mjs';

const shade = (c, k) => c.map(v => v * k);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const C = {
  grape: shade(mix(P.lilac, P.navy, 0.42), 0.78),
  grapeLight: shade(mix(P.lilac, P.blush, 0.2), 0.85),
  green: shade(mix(P.sage, P.teal, 0.35), 0.78),
  soil: shade(WOODS.walnut.base, 0.52),
  ink: shade(P.navy, 0.68),
};
const rgb = c => `rgb(${c.map(Math.round).join(',')})`;
const linear = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const M = { wall: 0, roof: 1, wood: 2, glass: 3, print: 4, stone: 5,
  cream: 6, green: 7, grape: 8, grapeLight: 9, brass: 10, metal: 11,
  dark: 12, clay: 13, leaf: 14, soil: 15, mint: 16, peach: 17 };
const REG = {
  main: [0, 0, 512, 144], side: [0, 148, 320, 64],
  open: [324, 148, 94, 46], number: [420, 148, 92, 46],
  menu: [0, 216, 172, 198], recycle: [176, 216, 80, 80],
  bottle: [264, 216, 80, 64], hours: [348, 216, 160, 82],
  fan: [176, 304, 160, 144], crate: [344, 304, 164, 60],
};

// Rotating a Y cylinder preserves outward winding; the kit's Z-axis coordinate
// swap otherwise reverses the barrel caps. Keep the repair local to this model.
function cylinder(m,x,y,z,r,h,options={}) {
  if(options.axis!=='z') return kitCylinder(m,x,y,z,r,h,options);
  const p=kitCylinder(m,x,y,z,r,h,{...options,axis:'y'});
  return transform(p,{rotX:90,about:[x,y,z]});
}

async function printedAtlas() {
  const ivory = rgb(P.ivory), green = rgb(C.green), purple = rgb(C.grape),
    lilac = rgb(P.lilac), gold = rgb(P.brass), ink = rgb(C.ink);
  const text = (x, y, size, str, color = purple) =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="middle">${str}</text>`;
  const panel = (name, color, contents) => {
    const [x, y, w, h] = REG[name];
    return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${color}"/>${contents}</svg>`;
  };
  const grapes = `<path d="M64 38 Q55 14 76 12" fill="none" stroke="${green}" stroke-width="7"/>
    <path d="M69 29 Q96 5 105 34 Q86 47 69 29" fill="${green}"/>
    ${[[45,49],[72,49],[97,50],[56,73],[83,73],[70,98]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="16" fill="${i%2?purple:lilac}"/>`).join('')}`;
  const main = `<rect x="5" y="5" width="502" height="134" rx="15" fill="none" stroke="${gold}" stroke-width="4"/>${grapes}
    ${text(307, 59, 48, '포도 과수원')}${text(307, 112, 41, '&amp; 주스 착즙소')}`;
  const fan = `<circle cx="61" cy="72" r="52" fill="${ink}"/>
    ${[0,72,144,216,288].map(a=>`<path d="M61 72 Q15 61 40 31 Q73 33 61 72" transform="rotate(${a} 61 72)" fill="${rgb(P.warmGrey)}"/>`).join('')}
    <circle cx="61" cy="72" r="47" fill="none" stroke="${rgb(P.steel)}" stroke-width="3"/>
    <circle cx="61" cy="72" r="9" fill="${rgb(P.steel)}"/>
    ${[40,52,64,76,88,100].map(y=>`<path d="M123 ${y} H151" stroke="${rgb(P.warmGrey)}" stroke-width="5"/>`).join('')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
    <rect width="512" height="512" fill="${ivory}"/>
    ${panel('main', ivory, main)}
    ${panel('side', green, text(160, 43, 33, '오늘 짠 포도 주스', ivory))}
    ${panel('open', lilac, text(47, 33, 26, '영업중'))}
    ${panel('number', purple, text(46, 33, 27, '12-8', ivory))}
    ${panel('menu', green, `<rect x="7" y="7" width="158" height="184" rx="6" stroke="${gold}" stroke-width="3" fill="none"/>${text(86, 42, 27, '오늘의 주스',ivory)}${text(86, 82, 23, '포도 100%',ivory)}${text(86, 119, 29, '4,000원',ivory)}${text(86, 157, 19, '매일 신선하게',ivory)}${text(86, 181, 17, '한 잔의 과수원',ivory)}`)}
    ${panel('recycle', rgb(P.sage), `<path d="M36 10 L55 34 H44 L37 25 L25 42 H13Z M61 37 L72 62 H43 V51 H56 L50 40Z M37 70 H9 L23 46 L32 52 L24 60 H41Z" fill="${ivory}"/>`)}
    ${panel('bottle', ivory, `${text(40, 26, 20, '포도')}${text(40, 51, 16, '100%')}`)}
    ${panel('hours', ivory, `${text(80, 28, 23, '착즙 · 시음')}${text(80, 59, 21, '10:00–18:00',ink)}`)}
    ${panel('fan', ivory, fan)}
    ${panel('crate', ivory, text(82, 40, 27, '우리 포도',green))}
  </svg>`, 512, 512);
}

function label(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, a, b] = REG[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * b : u + n * a) / 512);
  return p;
}

// Small low-poly ellipsoids keep bunches and leaves inexpensive.
function fruit(m, x, y, z, rx, ry = rx, rz = rx) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 8, rings = 4;
  for (let j = 0; j <= rings; j++) {
    const a = Math.PI * j / rings;
    for (let i = 0; i <= seg; i++) {
      const b = Math.PI * 2 * i / seg, nx = Math.sin(a) * Math.cos(b),
        ny = Math.cos(a), nz = Math.sin(a) * Math.sin(b);
      positions.push(x + nx * rx, y + ny * ry, z + nz * rz);
      const l = Math.hypot(nx / rx, ny / ry, nz / rz);
      normals.push(nx / rx / l, ny / ry / l, nz / rz / l);
      uvs.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  const part = { material: m, positions, normals, uvs, indices,
    box: { min: [x-rx,y-ry,z-rz], max: [x+rx,y+ry,z+rz] } };
  allParts().push(part);
  return part;
}

function bunch(x, top, z, s) {
  box(M.wood, x, top + s * 0.25, z, s * 0.11, s * 0.65, s * 0.11);
  [[-.44,0,0],[.43,0,0],[0,-.12,.33],[-.25,-.65,.04],[.30,-.65,.05],[.03,-1.24,.07]]
    .forEach(([a,b,c],i)=>fruit(i%2?M.grapeLight:M.grape,x+a*s,top+b*s,z+c*s,s*.46,s*.49,s*.43));
  leaf(x+s*.32,top+s*.38,z,s*1.15,24);
}

function leaf(x,y,z,size,angle=0) {
  const points=[[-.5,0,0],[-.19,0,-.28],[.19,0,-.22],[.50,0,0],[.19,0,.22],[-.19,0,.28],[0,.10,0]];
  const positions=points.flatMap(([a,b,c])=>[x+a*size,y+b*size,z+c*size]);
  const front=[];
  for(let i=0;i<6;i++) front.push(i,6,(i+1)%6);
  const indices=[...front,...front.map((_,i)=>front[Math.floor(i/3)*3+2-i%3]+7)];
  const part={material:M.leaf,positions:[...positions,...positions],
    normals:[...points.flatMap(()=>[0,1,0]),...points.flatMap(()=>[0,-1,0])],
    uvs:[...points,...points].flatMap(([a,,c])=>[a+.5,c+.5]),indices,
    box:{min:[x-size*.5,y,z-size*.28],max:[x+size*.5,y+size*.10,z+size*.28]}};
  allParts().push(part);
  return transform(part,{rotY:angle,about:[x,y,z]});
}

function face(orientation, plane) {
  const isX = orientation.endsWith('x'), sign = orientation.startsWith('-') ? -1 : 1;
  const at = (u,y,o) => isX ? [plane+sign*o,y,-sign*u] : [sign*u,y,plane+sign*o];
  return {
    b(m,u,y,o,w,h,d) { return box(m,...at(u,y,o),...(isX?[d,h,w]:[w,h,d])); },
    d(m,u,y,o,w,h) { return decal(m,...at(u,y,o),w,h,orientation); },
    l(name,u,y,o,w,h) { return label(name,...at(u,y,o),w,h,orientation); },
  };
}

function shopWindow(f,u,y,w,h,goods=true) {
  f.b(M.wood,u,y,.023,w+.12,h+.12,.07);
  f.b(M.cream,u,y,.061,w,h,.045);
  f.d(M.glass,u,y,.086,w-.09,h-.09);
  if (goods) {
    for (const sy of [y-.34,y+.12]) {
      f.b(M.wood,u,sy,.108,w-.13,.045,.045);
      const count=Math.max(1,Math.floor(w/.23));
      for(let i=0;i<count;i++) {
        const xx=u+(i-(count-1)/2)*.205;
        f.b(i%2?M.grapeLight:M.grape,xx,sy+.14,.112,.105,.235,.035);
        f.b(M.brass,xx,sy+.27,.112,.06,.038,.035);
        f.b(M.cream,xx,sy+.135,.134,.076,.075,.008);
      }
    }
  }
  f.b(M.green,u,y,.143,.035,h-.04,.035);
  f.b(M.green,u,y+h*.21,.143,w-.02,.035,.035);
  f.b(M.stone,u,y-h/2-.06,.09,w+.22,.10,.22);
}

function barrel(x,y,z,r,h,axis='y') {
  cylinder(M.wood,x,y,z,r,h,{axis,seg:12,res:10,uv:1.2});
  for(const a of [-.37,0,.37]) {
    const p=[x,y,z];p[axis==='y'?1:2]+=a*h;
    cylinder(M.brass,...p,r+.015,.075,{axis,seg:12,res:10,caps:false});
  }
  // Seams between the staves, on the visible end.
  if(axis==='z') for(const dx of [-.23,0,.23]) {
    box(M.soil,x+dx*r/.4,y,z+h/2+.003,.014,Math.sqrt(r*r-(dx*r/.4)**2)*1.8,.012);
  }
}

function planter(x,z,w=.45) {
  roundedBox(M.clay,x,.40,z,w,.40,w*.77,.035,{seg:1,res:10});
  box(M.soil,x,.606,z,w*.87,.018,w*.64);
  for(const [dx,dy,dz] of [[-.10,.16,0],[.10,.21,.04],[0,.33,-.03]])
    fruit(M.leaf,x+dx,.59+dy,z+dz,.16,.21,.13);
}

export default async function make(row) {
  const {w:W,d:D,h:H}=row;
  // The terrace owns the exact footprint; all street furniture stays on it.
  box(M.stone,0,.07,0,W,.14,D,{uv:1.7});
  box(M.cream,0,.185,0,W-.14,.09,D-.14);
  box(M.wall,-.60,1.635,0,3.30,2.81,4.08,{uv:1.8,res:.85});
  box(M.stone,-.60,.36,0,3.34,.24,4.11,{uv:1.2});
  for(const x of [-2.22,1.02]) for(const z of [-2.015,2.015])
    box(M.wood,x,1.69,z,.085,2.69,.09,{uv:1.1});

  prism(M.roof,M.wall,-.57,3.05,-.02,3.70,4.40,1.07,{ridge:'z',slab:.085,uv:1.45,res:.9});
  box(M.grape,-.57,3.025,-.02,3.73,.095,4.40);
  const angle=Math.atan2(1.07,1.85)*180/Math.PI;
  for(const z of [-2.225,2.185]) for(const s of [-1,1])
    transform(box(M.clay,-.57+s*.925,3.585,z,2.14,.10,.08),{rotZ:-s*angle,about:[-.57+s*.925,3.585,z]});
  cylinder(M.clay,-.57,4.125,-.02,.075,4.40,{axis:'z',seg:8,res:10});
  cylinder(M.wood,-.57,3.36,2.189,.195,.038,{axis:'z',seg:12,res:10});
  cylinder(M.dark,-.57,3.36,2.211,.145,.010,{axis:'z',seg:12,res:10});
  for(const y of [3.28,3.36,3.44]) box(M.cream,-.57,y,2.220,.255,.025,.012);

  // Main Korean name board and the centred front entrance at z = 2.28.
  roundedBox(M.grape,-.59,2.705,2.095,3.16,.66,.13,.055,{seg:1,res:10});
  label('main',-.59,2.705,2.163,3.04,.56);
  const front=face('+z',2.04);
  shopWindow(front,-1.34,1.51,1.08,1.30);
  shopWindow(front,.79,1.55,.36,1.22);
  box(M.wood,0,1.295,2.145,1.00,2.13,.20);
  box(M.grape,0,1.30,2.242,.86,2.00,.07);
  decal(M.glass,0,1.47,2.278,.70,1.40,'+z');
  box(M.wood,0,.44,2.276,.72,.20,.008);
  box(M.cream,0,1.05,2.277,.72,.045,.006);
  box(M.brass,.27,1.20,2.279,.045,.38,.002);
  box(M.brass,0,1.16,2.273,.54,.038,.014);
  label('open',-.06,1.61,2.280,.40,.195);
  box(M.stone,0,.255,2.145,1.12,.05,.27);
  box(M.cream,0,.30,2.10,1.00,.04,.25);
  box(M.dark,.48,2.30,2.13,.15,.09,.17);
  roundedBox(M.brass,.48,2.29,2.21,.18,.14,.10,.025,{seg:1,res:10});
  box(M.cream,.48,2.277,2.268,.12,.075,.018);
  label('number',.81,2.30,2.095,.28,.14);

  // A striped awning shades the bottle display without hiding the shop name.
  for(let i=0;i<7;i++) {
    const x=-2.035+(i+.5)*.215;
    transform(box(i%2?M.cream:M.green,x,2.28,2.09,.215,.055,.34),{rotX:12,about:[x,2.28,2.09]});
    box(i%2?M.cream:M.green,x,2.217,2.263,.215,.12,.025);
  }

  // The original narrow green side porch, now a working sheltered press bay.
  box(M.stone,1.73,.275,.35,1.33,.09,3.18,{uv:1.1});
  roundedBox(M.green,1.74,2.76,.28,1.39,.13,2.96,.045,{seg:1,res:10});
  for(const x of [1.19,2.30]) for(const z of [-1.04,1.60]) {
    box(M.wood,x,1.50,z,.105,2.41,.105,{uv:1.1});
    box(M.stone,x,.375,z,.17,.13,.17);
  }
  box(M.wood,1.75,2.64,1.60,1.21,.12,.10);
  box(M.wood,2.30,2.64,.28,.10,.12,2.72);
  label('side',1.74,2.65,1.662,1.13,.225);
  box(M.green,2.345,2.57,.25,.065,.27,1.84);
  label('side',2.380,2.57,.25,1.75,.225,'+x');
  for(const z of [-.72,.12,.96]) {
    box(M.wood,1.75,2.85,z,1.25,.055,.045);
    for(const x of [1.40,1.77,2.12])
      leaf(x,2.877,z+.06,.43,x*40+z*30);
  }
  box(M.wood,2.26,2.87,.12,.035,.035,2.23);
  bunch(2.22,2.52,.69,.12);
  bunch(2.22,2.53,-.49,.12);
  for(const x of [1.38,2.07]) box(M.wood,x,.57,.61,.13,.50,.79);
  barrel(1.72,1.04,.61,.44,1.04,'z');
  cylinder(M.brass,1.72,.91,1.20,.055,.17,{axis:'z',seg:8,res:10});
  cylinder(M.brass,1.72,.83,1.26,.038,.16,{seg:8,res:10});
  cylinder(M.wood,1.72,.49,1.31,.23,.33,{seg:10,res:10});
  cylinder(M.grape,1.72,.659,1.31,.20,.014,{seg:10,res:10});
  cylinder(M.brass,1.72,.62,1.31,.239,.035,{seg:10,caps:false,res:10});

  // Rooftop display: its upper handle sets the catalog height precisely.
  box(M.wall,-.56,3.90,-.20,1.64,.50,1.12,{uv:1.4});
  roundedBox(M.stone,-.56,4.155,-.20,1.86,.15,1.32,.035,{seg:1,res:10});
  barrel(-.96,4.82,-.20,.43,1.08);
  cylinder(M.grape,-.96,4.265,-.20,.49,.08,{seg:12,res:10});
  cylinder(M.wood,-.96,5.365,-.20,.46,.09,{seg:12,res:10});
  cylinder(M.brass,-.96,5.59,-.20,.055,.44,{seg:8,res:10});
  for(const y of [5.42,5.49,5.56,5.63,5.70])
    cylinder(M.metal,-.96,y,-.20,.072,.023,{seg:8,res:10,caps:false});
  box(M.brass,-.96,H-.09,-.20,1.30,.10,.12);
  for(const x of [-1.60,-.32]) roundedBox(M.grape,x,H-.09,-.20,.14,.18,.18,.03,{seg:1,res:10});
  bunch(.12,5.115,-.20,.47);
  box(M.wood,.12,4.34,-.20,.10,.25,.10);

  // Rear windows, a service hatch, exterior condenser, drainpipes and vent.
  const rear=face('-z',-2.04), left=face('-x',-2.25);
  shopWindow(rear,.94,1.88,1.33,.87);
  shopWindow(left,.30,1.75,1.17,1.04);
  rear.b(M.green,-.43,1.17,.04,.68,1.63,.07);
  rear.b(M.cream,-.43,1.72,.085,.52,.39,.02);
  rear.b(M.brass,-.64,1.20,.086,.045,.19,.025);
  rear.l('hours',-.43,2.28,.014,.76,.39);
  box(M.stone,.43,.28,-2.195,.81,.10,.16);
  box(M.metal,-1.20,.97,-2.16,.85,.62,.22);
  label('fan',-1.20,.97,-2.274,.79,.55,'-z');
  for(const x of [-1.53,-.87]) box(M.dark,x,.63,-2.16,.055,.10,.21);
  for(const x of [-2.14,.93]) {
    cylinder(M.green,x,1.61,-2.15,.037,2.62,{seg:8,res:10});
    cylinder(M.green,x,.33,-2.09,.037,.15,{axis:'z',seg:8,res:10});
    for(const y of [.70,1.75,2.72]) box(M.metal,x,y,-2.15,.11,.035,.085);
  }
  cylinder(M.metal,-1.65,3.63,-1.23,.095,.46,{seg:8,res:10});
  cylinder(M.dark,-1.65,3.87,-1.23,.14,.055,{seg:8,res:10});

  // Street life: produce crate, potted plants, a bench and a sorting bin.
  planter(-2.02,1.71,.38);
  box(M.wood,1.69,.48,-.57,.75,.29,.51);
  box(M.soil,1.69,.635,-.57,.64,.025,.40);
  for(let i=0;i<5;i++) fruit(i%2?M.grapeLight:M.grape,1.44+(i%3)*.20,.70+Math.floor(i/3)*.07,-.62+(i%2)*.17,.12,.11,.11);
  label('crate',1.69,.49,-.306,.58,.20);
  // A freestanding menu marks the tasting counter, clear of the entrance.
  const menuCenter=[1.22,.79,2.085];
  const board=box(M.wood,...menuCenter,.49,.84,.045);
  transform(board,{rotX:-8,about:menuCenter});
  transform(label('menu',1.22,.79,2.110,.43,.76),{rotX:-8,about:menuCenter});
  for(const x of [.995,1.445]) {
    transform(box(M.wood,x,.73,2.070,.045,1.00,.05),{rotX:-8,about:[x,.73,2.070]});
    transform(box(M.wood,x,.73,1.870,.045,1.00,.05),{rotX:12,about:[x,.73,1.870]});
  }
  box(M.brass,1.22,.52,1.97,.48,.025,.19);
  cylinder(M.metal,1.22,1.21,1.96,.026,.53,{axis:'x',seg:8,res:10});
  for(const x of [1.32,2.14]) box(M.green,x,.49,-1.20,.075,.40,.35);
  for(const z of [-1.35,-1.21,-1.07]) box(M.wood,1.73,.71,z,1.04,.065,.105);
  for(const y of [.91,1.07]) box(M.wood,1.73,y,-1.38,1.04,.10,.06);
  for(const x of [1.32,2.14]) box(M.green,x,.90,-1.39,.055,.44,.055);
  roundedBox(M.mint,1.92,.53,-1.98,.42,.59,.42,.035,{seg:1,res:10});
  box(M.green,1.92,.84,-1.98,.45,.065,.45);
  label('recycle',1.92,.58,-1.764,.23,.23);

  return {
    materials: [
      {name:'Warm lime render',texture:0}, {name:'Terracotta roof tiles',texture:1},
      {name:'Oak grain',texture:2}, {name:'Opaque reflective glass',texture:3},
      {name:'Korean signs and printed details',texture:4}, {name:'Paving and stone',texture:5},
      ...[['Ivory trim',P.ivory],['Sage canopy and joinery',C.green],['Concord grape',C.grape],
        ['Grape highlight',C.grapeLight],['Warm brass hoops',P.brass],['Utility metal',P.steel],
        ['Deep hardware',C.ink],['Clay pots and fascia',P.clay],['Vine foliage',P.sage],
        ['Soil and stave gaps',C.soil],['Mint recycling bin',P.mint],['Peach accent',P.peach]]
        .map(([name,c])=>({name,color:linear(c)})),
    ],
    textures: [await plasterTexture(P.cream,{size:128}),await roofTexture(P.clay,{size:256,rows:7}),
      await woodTexture('oak',{size:128}),await glassTexture({tint:P.sky,size:128}),
      await printedAtlas(),await concreteTexture(P.sand,{size:128,joint:.5})],
    bake: {rays:48,far:1.0,strength:.43},
  };
}
