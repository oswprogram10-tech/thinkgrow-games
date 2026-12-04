// Four air-cargo service cutaways. Dimensions and equipment placements were measured
// from the original GLBs. In particular, the elliptical roof is only a BACK strip.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const THEMES = {
  403: { accent: P.navy, roof: mix(P.navy, P.teal, .26), trim: P.butter, title: '항공기 지상전원 장비고', sub: '지상전원 · 장비 점검', icon: 0 },
  404: { accent: P.teal, roof: mix(P.navy, P.teal, .68), trim: P.mint, title: '항공화물 동물검역동', sub: '동물 검역 · 건강 확인', icon: 1 },
  405: { accent: mix(P.navy, P.sky, .20), roof: mix(P.navy, P.teal, .12), trim: P.sky, title: '항공화물 의약품 처리동', sub: '의약품 · 저온 보관', icon: 2 },
  406: { accent: P.clay, roof: mix(P.navy, P.teal, .38), trim: P.butter, title: '항공화물 위험물 검사동', sub: '위험물 · 안전 검사', icon: 3 },
};

// The same three textures, byte-for-byte, are used by every member of this bundle.
// The 512 px atlas is a large Korean signboard drawing; the other maps are 128 px.
let commonTextures;
async function textures() {
  return commonTextures ??= Promise.all([
    drawing(atlas(), 512, 512),
    woodTexture('oak', { size: 128, marks: false }),
    tileTexture(P.sand, { size: 128, count: 8, grout: P.cream }),
  ]);
}

function atlas() {
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f8f4e8"/>';
  const text = (s, x, y, size, color = '#394c56') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-weight="bold" text-anchor="middle" font-size="${size}" fill="${color}">${s}</text>`;
  Object.values(THEMES).forEach((t, i) => {
    const y = i * 64;
    svg += `<rect x="0" y="${y}" width="512" height="64" rx="6" fill="${hex(t.accent.map(v => v * .66))}"/><rect x="5" y="${y + 5}" width="502" height="54" rx="4" fill="none" stroke="${hex(t.trim)}" stroke-width="2"/>`;
    svg += text(t.title, 256, y + 43, 32, '#fff8e8');
  });
  for (let i = 0; i < 8; i++) svg += `<rect x="${i * 64 + 2}" y="258" width="60" height="60" rx="7" fill="${i === 3 ? '#fff4d7' : '#dceee6'}"/>`;
  svg += '<path d="M35 263L17 289H31L25 312L49 282H35Z" fill="#dcb05e" stroke="#536f80" stroke-width="2"/>';
  svg += '<ellipse cx="96" cy="298" rx="14" ry="11" fill="#55867d"/><ellipse cx="80" cy="283" rx="6" ry="8" fill="#55867d"/><ellipse cx="94" cy="275" rx="6" ry="8" fill="#55867d"/><ellipse cx="108" cy="282" rx="6" ry="8" fill="#55867d"/>';
  svg += '<g stroke="#658da5" stroke-width="4"><path d="M160 268V310M141 279L179 300M141 300L179 279"/><path d="M153 271L160 279L167 271M153 307L160 299L167 307"/></g>';
  svg += '<path d="M224 262L250 288L224 314L198 288Z" fill="#fff4dc" stroke="#ba7358" stroke-width="4"/>' + text('!', 224, 300, 34, '#986044');
  svg += '<g stroke="#4e7882" stroke-width="3" fill="none"><rect x="267" y="267" width="42" height="34" rx="3"/><path d="M275 310H301M288 301V310M274 291L283 284L292 289L301 278"/></g>';
  svg += '<path d="M348 267H356V282H370V290H356V305H348V290H334V282H348Z" fill="#799c83"/>';
  svg += '<path d="M414 270L398 297H430Z" fill="#edcf85" stroke="#8c7954" stroke-width="2"/>' + text('!', 414, 293, 22);
  svg += text('✓', 480, 301, 46, '#62927e');
  const small = ['출입', 'GPU', '검역', '2~8°C', '검사', '반입', '반출', '안전'];
  const nums = ['403', '404', '405', '406', '02', '220V', 'ON', 'OFF'];
  const labels = ['취급주의', '검역대기', '저온보관', '검사대기', '일반', '재활용', '소화기', '점검표'];
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    svg += `<rect x="${x + 2}" y="322" width="60" height="60" rx="4" fill="#d4e4dd"/>` + text(small[i], x + 32, 358, i === 3 ? 16 : 22);
    svg += `<rect x="${x + 2}" y="386" width="60" height="60" rx="4" fill="#506b7b"/>` + text(nums[i], x + 32, 423, 24, '#fff4d9');
    svg += `<rect x="${x + 3}" y="452" width="58" height="56" fill="#fff9e9" stroke="#9fae9c"/>` + text(labels[i], x + 32, 474, 13);
    for (let k = 0; k < 11; k++) svg += `<rect x="${x + 10 + k * 4}" y="483" width="${k % 3 === 0 ? 3 : 1}" height="15" fill="#6c7169"/>`;
  }
  return svg + '</svg>';
}

function mark(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, a, b] = rect;
  p.uvs = [u / 512, (v + b) / 512, (u + a) / 512, (v + b) / 512, (u + a) / 512, v / 512, u / 512, v / 512];
  return p;
}
const cell = (i, row) => [i * 64, row * 64, 64, 64];

function between(mat, a, b, radius, seg = 8) {
  const d = b.map((v, k) => v - a[k]), l = Math.hypot(...d);
  const p = cylinder(mat, 0, 0, 0, radius, l, { seg, res: 10 });
  // y -> (dx,dy,dz), using the kit's X then Z rotation order.
  transform(p, { rotX: Math.asin(d[2] / l) * 180 / Math.PI, rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  transform(p, { move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function curvedStrip(mat, cx, bz) {
  // Original 12-facet ellipse, 7.2 wide, .75 rise, 2.208 deep. An underside
  // and thin fascia give its original single surface a finished metal edge.
  const positions = [], normals = [], uvs = [], indices = [];
  const quad = (p, n, uv) => {
    const base = positions.length / 3;
    positions.push(...p.flat()); normals.push(...p.flatMap(() => n));
    uvs.push(...uv.flat());
    const a=p[1].map((v,k)=>v-p[0][k]), b=p[2].map((v,k)=>v-p[0][k]);
    const cross=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const front=cross.reduce((s,v,k)=>s+v*n[k],0)>0;
    indices.push(...(front ? [base,base+1,base+2,base,base+2,base+3] : [base,base+2,base+1,base,base+3,base+2]));
  };
  for (let i = 0; i < 12; i++) {
    const a = Math.PI * i / 12, b = Math.PI * (i + 1) / 12;
    const x0 = cx + 3.6 * Math.cos(a), x1 = cx + 3.6 * Math.cos(b);
    const y0 = 3 + .75 * Math.sin(a), y1 = 3 + .75 * Math.sin(b);
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    quad([[x0,y0,bz],[x0,y0,bz+2.208],[x1,y1,bz+2.208],[x1,y1,bz]], [dy/l,-dx/l,0], [[i/12,0],[i/12,1],[(i+1)/12,1],[(i+1)/12,0]]);
    quad([[x1,y1-.045,bz],[x1,y1-.045,bz+2.208],[x0,y0-.045,bz+2.208],[x0,y0-.045,bz]], [-dy/l,dx/l,0], [[0,0],[0,1],[1,1],[1,0]]);
    for (const [z, n, reverse] of [[bz,[0,0,-1],false],[bz+2.208,[0,0,1],true]]) {
      const p = [[x1,y1,z],[x0,y0,z],[x0,y0-.045,z],[x1,y1-.045,z]];
      quad(reverse ? p.reverse() : p, n, [[0,0],[1,0],[1,1],[0,1]]);
    }
  }
  for (const side of [-1, 1]) {
    const x = cx + side * 3.6;
    const p = [[x,3,bz],[x,2.955,bz],[x,2.955,bz+2.208],[x,3,bz+2.208]];
    quad(side < 0 ? p.reverse() : p, [side,0,0], [[0,0],[0,1],[1,1],[1,0]]);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [cx-3.6,2.955,bz], max: [cx+3.6,3.75,bz+2.208] } });
}

function roofSeams(mat, cx, bz) {
  // Raised metal seams follow the existing 12-facet arch. At the apex they
  // taper to zero rise, so the source roof's height and radius remain exact.
  for (const z of [bz+.56,bz+1.66]) {
    const positions=[],normals=[],uvs=[],indices=[];
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      const x0=cx+3.6*Math.cos(a),x1=cx+3.6*Math.cos(b);
      const y0=3+.75*Math.sin(a)+.008*Math.cos(a)**2;
      const y1=3+.75*Math.sin(b)+.008*Math.cos(b)**2;
      const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy),base=positions.length/3;
      positions.push(x0,y0,z-.012,x1,y1,z-.012,x1,y1,z+.012,x0,y0,z+.012);
      for (let k=0;k<4;k++) normals.push(dy/l,-dx/l,0);
      uvs.push(0,0,1,0,1,1,0,1);indices.push(base,base+1,base+2,base,base+2,base+3);
    }
    allParts().push({material:mat,positions,normals,uvs,indices,
      box:{min:[cx-3.6,3.008,z-.012],max:[cx+3.6,3.75,z+.012]}});
  }
}

export default async function make(row, type) {
  const theme = THEMES[type], cx = row.entrance.x + 2.448, bz = row.entrance.z - 5.19;
  const front = bz + 4.6, floor = .128;
  const M = { wall:0, inside:1, frame:2, accent:3, roof:4, trim:5, glass:6, dark:7, steel:8, wood:9, tile:10, atlas:11, carton:12, tape:13, green:14, leaf:15, pot:16, lamp:17, screen:18 };
  const materials = [
    { name: 'Original warm flat plaster', color: [.863,.776,.604,1] },
    { name: 'Light cutaway interior', color: rgb(P.ivory) },
    { name: 'Original warm ivory frames and shelves', color: [.947,.871,.708,1] },
    { name: 'Service enamel', color: type===403||type===405 ? [.144,.287,.342,1] : rgb(theme.accent,.78) },
    { name: 'Original curved blue metal roof', color: [.144,.287,.342,1] },
    { name: 'Colour-coded trim', color: rgb(theme.trim, .94) },
    // All source panes are opaque, nonmetallic, and this exact clean flat colour.
    { name: 'Original clean green glazing', color: [.347,.624,.558,1] },
    { name: 'Rubber and cable', color: rgb(P.charcoal, .52) },
    { name: 'Matte metal', color: rgb(P.steel, .65) },
    { name: 'Oak slats', texture: 1 },
    { name: 'Warm tiled work floor', texture: 2 },
    { name: 'Shared Korean signs and equipment labels', texture: 0 },
    { name: 'Kraft transport cartons', color: [...P.brass.map(v=>(v/255)**2.2),1] },
    { name: 'Packing tape', color: rgb(P.butter) },
    { name: 'Plant sage', color: rgb(P.sage, .68) },
    { name: 'Plant teal', color: rgb(P.teal, .64) },
    { name: 'Terracotta pots', color: rgb(P.clay) },
    { name: 'Warm diffuser', color: rgb(P.butter) },
    { name: 'Control display', color: rgb(P.navy, .45) },
  ];
  const B = (m,x,y,z,w,h,d,o) => box(M[m],x,y,z,w,h,d,o);
  const R = (m,x,y,z,w,h,d,r=.025) => roundedBox(M[m],x,y,z,w,h,d,r,{seg:1,res:10});
  const C = (m,x,y,z,r,h,axis='y',seg=8) => cylinder(M[m],x,y,z,r,h,{axis,seg,res:10});
  const A = (rect,x,y,z,w,h,face='+z') => mark(M.atlas,rect,x,y,z,w,h,face);

  function backPanel(x, y, w, h) {
    B('wall',x,y,bz+.09,w,h,.18);
    B('inside',x,y,bz+.188,w,h,.016);
  }
  // The original floor slab and three walls; there is deliberately NO front wall.
  B('wall',cx,.06,bz+2.3,7.2,.12,4.6);
  B('tile',cx,.124,bz+2.3,7.17,.008,4.57,{uv:3});
  backPanel(cx,(.12+1.65)/2,7.2,1.65-.12);
  backPanel(cx,(2.38+3.12)/2,7.2,3.12-2.38);
  let left = cx-3.6;
  for (const wx of [cx-1.656,cx,cx+1.656]) {
    const edge = wx-.415;
    backPanel((left+edge)/2,2.015,edge-left,.73); left = wx+.415;
  }
  backPanel((left+cx+3.6)/2,2.015,cx+3.6-left,.73);

  // Original equipment projects through the side walls. Make an intentional
  // cut edge around that bay rather than burying the rack/bench in plaster.
  const sideBay = type===403 ? [[2.472,.99,2.84],[2.829,1.92,.84]]
    : type===404 ? [[2.472,1.10,1.30],[2.829,.62,3.12]]
    : type===405 ? [[2.472,1.99,2.02],[2.829,2.23,3.12]]
    : [[2.472,.99,2.84],[2.829,1.12,1.30]];
  for (const [i, side] of [-1,1].entries()) {
    const [at, depth, top] = sideBay[i], x = cx+side*3.51;
    const start = bz+at-depth/2, end = bz+at+depth/2;
    const panel = (z,d,y,h) => {
      if (d <= 0 || h <= 0) return;
      B('wall',x,y,z,.18,h,d);
      B('inside',x-side*.098,y,z,.016,h,d);
    };
    panel((bz+start)/2,start-bz,1.62,3);
    panel((end+front)/2,front-end,1.62,3);
    panel((start+end)/2,end-start,(3.12+top)/2,3.12-top);
    B('frame',x,.17,front-.04,.20,.10,.08);
    B('trim',x,1.62,front+.006,.19,3,.028);
  }
  curvedStrip(M.roof,cx,bz);
  roofSeams(M.accent,cx,bz);

  // Three source windows retain pane colour, 35 mm muntins and original sills.
  for (const wx of [cx-1.656,cx,cx+1.656]) {
    for (const s of [-1,1]) {
      B('frame',wx+s*.3825,2.015,bz+.01,.065,.73,.33);
      B('frame',wx,2.015+s*.3325,bz+.01,.70,.065,.33);
    }
    B('glass',wx,2.015,bz-.117,.70,.60,.036);
    B('frame',wx,2.015,bz-.165,.035,.60,.024);
    B('frame',wx,1.968,bz-.165,.70,.035,.024);
    B('frame',wx,1.645,bz-.13,.92,.07,.19);
    // Interior sill, tiny files and plant are behind the clean original pane.
    B('frame',wx,1.665,bz+.22,.80,.06,.30);
    B('wood',wx-.19,1.775,bz+.19,.15,.16,.16);
    B('trim',wx+.08,1.79,bz+.18,.10,.19,.12);
  }

  // Roof fascia sign, hung from the original curved edge, above the opening.
  for (const s of [-1,1]) B('steel',cx+s*1.8,3.59,bz+2.208,.035,.25,.06);
  R('accent',cx,3.32,bz+2.236,4.38,.46,.065,.028);
  A([0,(type-403)*64,512,64],cx,3.32,bz+2.273,4.28,.37);
  for (const x of [cx-2.10,cx+2.10]) C('steel',x,3.32,bz+2.28,.018,.012,'z');

  // Preserve the source's small entrance bay, but align it with the catalog
  // marker wherever possible. 404/405 have markers 75 mm OUTSIDE their exact
  // depth; those entries end at the footprint and retain a recessed door.
  const dx = row.entrance.x, dz = Math.min(row.entrance.z,row.d/2-.10);
  const canopyZ = Math.min(dz+.085,row.d/2-.255);
  const returnEnd=dz-.052, returnLength=returnEnd-front;
  if (returnLength>0) {
    B('wall',dx,.05,(front+returnEnd)/2,1.01,.10,returnLength);
    for (const s of [-1,1]) B('frame',dx+s*.46,.91,(front+returnEnd)/2,.09,1.62,returnLength);
  }
  B('frame',dx,.91,dz-.052,1.01,1.62,.08);
  R('accent',dx,.90,dz+.003,.85,1.50,.06,.012);
  for (const x of [dx-.255,dx,dx+.255]) B('wood',x,.90,dz+.04,.018,1.30,.012);
  B('glass',dx,1.30,dz+.042,.58,.36,.012);
  B('frame',dx,1.30,dz+.053,.025,.36,.012);
  B('steel',dx+.25,.85,dz+.074,.035,.26,.045);
  const landingFront = Math.min(row.d/2,row.entrance.z-.005);
  B('wall',dx,.0225,(front+landingFront)/2,1.50,.045,landingFront-front);
  B('frame',dx,.072,dz-.015,1.16,.054,.26);
  B('frame',dx,.125,dz-.005,.85,.052,.095);
  R('accent',dx,1.93,canopyZ,1.35,.10,.50,.018);
  for (let i=0;i<6;i++) B('trim',dx-.56+i*.225,1.936,canopyZ,.11,.103,.48);
  B('steel',dx,1.77,dz-.04,.12,.22,.07);
  R('lamp',dx,1.79,dz+.025,.16,.11,.075,.018);
  B('frame',dx+.58,1.36,dz-.052,.28,.44,.08);
  B('accent',dx+.69,1.42,dz-.038,.26,.23,.08);
  A(cell(type-403,6),dx+.69,1.42,dz+.007,.23,.19);
  A(cell(0,5),dx,1.13,dz+.056,.19,.13);
  // Canopy rear brackets touch the local door fragment.
  for (const s of [-1,1]) B('steel',dx+s*.46,1.80,dz-.045,.035,.18,.10);

  function plant(x,z) {
    C('pot',x,.13,z,.14,.26,'y',8);
    C('wall',x,.263,z,.145,.035,'y',8);
    for (let i=0;i<4;i++) {
      const a=i*Math.PI/2;
      between(M.green,[x,.265,z],[x+Math.cos(a)*.13,.525+(i%2)*.05,z+Math.sin(a)*.13],.028,5);
      R(i%2?'leaf':'green',x+Math.cos(a)*.10,.505+(i%2)*.05,z+Math.sin(a)*.10,.13,.18,.10,.04);
    }
  }
  plant(dx-.92,Math.min(front+.22,row.d/2-.18));
  R('trim',dx-.92,.39,front-.45,.28,.52,.32,.025);
  B('accent',dx-.92,.66,front-.45,.31,.04,.35);
  A(cell(5,7),dx-.92,.44,front-.282,.20,.14);

  // Outdoor compressor on the left wall, with connected brackets and drain.
  const ax=cx-3.70, az=bz+.64;
  R('frame',ax,1.02,az,.20,.54,.68,.025);
  C('steel',ax-.107,1.02,az-.10,.185,.016,'x',10);
  C('dark',ax-.119,1.02,az-.10,.142,.018,'x',10);
  for (let i=-2;i<=2;i++) B('steel',ax-.132,1.02+i*.055,az-.10,.018,.012,.29);
  for (const z of [az-.23,az+.23]) B('steel',ax+.025,.72,z,.25,.045,.045);
  B('steel',ax+.02,1.37,az+.23,.04,.18,.04);
  B('frame',cx-3.605,1.37,az+.23,.17,.04,.04);
  for (const s of [-1,1]) {
    B('steel',cx+s*3.57,2.985,bz+1.104,.08,.065,2.208);
  }
  C('accent',cx-3.645,1.55,bz+.16,.035,2.82);
  between(M.accent,[cx-3.645,2.96,bz+.16],[cx-3.57,2.985,bz+.16],.035);
  between(M.accent,[cx-3.645,.14,bz+.16],[cx-3.645,.10,bz+.27],.035);

  if (type!==405) {
    const vx=cx-2.60, vy=3+.75*Math.sqrt(1-(2.60/3.60)**2);
    C('steel',vx,vy+.07,bz+.65,.11,.17);
    C('frame',vx,vy+.16,bz+.65,.16,.025);
  }

  // An interior ceiling light and a modest slatted bench under the back windows.
  B('accent',cx,2.93,bz+.75,1.20,.10,.24);
  B('lamp',cx,2.872,bz+.75,1.04,.025,.19);
  for (const s of [-1,1]) B('steel',cx+s*.38,3.325,bz+.75,.025,.76,.025);
  for (let i=0;i<3;i++) R('wood',cx+.10,.54,bz+.48+(i-1)*.105,1.15,.07,.09,.012);
  for (const x of [cx-.35,cx+.55]) {
    for (const z of [bz+.36,bz+.60]) B('accent',x,(floor+.51)/2,z,.06,.51-floor,.06);
    B('accent',x,.70,bz+.31,.045,.40,.045);
  }
  R('wood',cx+.10,.83,bz+.30,1.15,.15,.055,.012);

  function carton(x,y,z,w=.543,h=.527,d=.651,label=0) {
    R('carton',x,y,z,w,h,d,.012);
    B('tape',x,y+h/2+.004,z,.09,.008,d-.02);
    B('tape',x,y,z+d/2+.005,.09,h,.010);
    A(cell(label,7),x+w*.20,y,z+d/2+.012,w*.34,h*.30);
  }
  function rack() {
    const x=cx-2.678,z=bz+2.472;
    for (const s of [-1,1]) B('accent',x+s*1.1625,(2.79+floor)/2,z,.1085,2.79-floor,.93);
    for (let j=0;j<3;j++) {
      const y=.287+j*.93;
      B('frame',x,y,z,2.325,.1085,.93);
      for (let i=-1;i<=1;i++) carton(x+i*.651,y+.333,z,.543,.527,.651,type===406?3:0);
      A(cell(4,6),x+.99,y+.005,z+.470,.17,.075);
    }
  }
  function sample(x,z,base,scale=1) {
    for (let i=-1;i<=1;i++) {
      C('glass',x+i*.45*scale,base+.186*scale,z,.1395*scale,.372*scale);
      C('frame',x+i*.45*scale,base+.382*scale,z,.143*scale,.035*scale);
      B('frame',x+i*.45*scale,base+.18*scale,z+.140*scale,.14*scale,.11*scale,.008);
    }
  }
  function workbench(x,z,w=2.325,withSamples=true) {
    B('frame',x,1.186,z,w,.1395,1.054);
    for (const s of [-1,1]) B('accent',x+s*w*.4,(floor+1.116)/2,z,.1085,1.116-floor,.837);
    B('accent',x,1.736,z-.3875,1.085,.93,.093);
    if (withSamples) sample(x,z,1.271,w/2.325);
    A(cell(theme.icon,4),x,1.78,z-.335,.40,.40);
    B('trim',x-.34,1.18,z+.536,.48,.10,.026);
  }
  function display(x,y,z,w=.58,h=.33) {
    R('steel',x,y,z,w+.07,h+.07,.075,.015);
    B('screen',x,y,z+.043,w,h,.012);
    A(cell(4,4),x,y,z+.052,w*.88,h*.88);
    B('steel',x,y-h*.72,z-.015,.055,h*.55,.055);
  }

  if (type===403) {
    rack();
    // Low ground-power maintenance table and the two original thick rails.
    const tx=cx+2.4552,tz=bz+2.829;
    B('frame',tx,.635,tz,3.41,.341,1.86);
    for (const s of [-1,1]) B('accent',tx+s*1.395,(floor+.465)/2,tz,.2325,.465-floor,1.395);
    for (const z of [tz-.8525,tz+.8525]) {
      C('accent',tx,1.705,z,.05425,2.79,'x');
      for (const s of [-1,1]) C('accent',tx+s*1.30,1.25,z,.05425,.91);
    }
    carton(tx,.99,tz,.55,.37,.55);
    display(tx+.72,1.15,tz-.45,.44,.23);
    const pz=bz+5.1819;
    R('accent',cx,.93,pz,1.86,1.86,1.24,.045);
    for (const y of [.4185,.806,1.1935,1.5035]) B('frame',cx,y,pz+.651,1.705,.062,.124);
    for (const s of [-1,0,1]) {
      C('frame',cx+s*.62,2.17,pz,.155,.62,'y',10);
      C('steel',cx+s*.62,2.49,pz,.16,.04,'y',10);
    }
    display(cx+.35,1.65,pz+.64,.39,.19);
    A(cell(1,5),cx-.48,1.66,pz+.631,.42,.18);
    for (let i=0;i<4;i++) C(i<3?'trim':'green',cx-.64+i*.12,1.82,pz+.634,.025,.018,'z');
    between(M.dark,[cx+.93,1.085,pz],[cx+1.395,1.085,pz],.093);
    between(M.dark,[cx+1.395,1.085,pz],[cx+1.395,.16,row.d/2-.095],.093);
    B('dark',cx+1.395,.07,row.d/2-.055,.17,.14,.11);
    B('trim',cx+1.395,.08,row.d/2-.003,.12,.07,.006);
  } else if (type===404) {
    workbench(cx-2.678,bz+2.472);
    // Source quarantine arch, full clean mint screen, and its side controller.
    const x=cx+2.4552,z=bz+2.829;
    for (const s of [-1,1]) B('frame',x+s*1.4725,(floor+3.41)/2,z,.279,3.41-floor,.465);
    B('accent',x,3.565,z,3.255,.31,.5425);
    B('glass',x,1.55,z,2.48,2.015,.155);
    for (const s of [-1,1]) B('trim',x+s*1.25,1.55,z+.088,.035,2.05,.025);
    for (const y of [.535,2.565]) B('trim',x,y,z+.088,2.53,.035,.025);
    A(cell(1,4),x,1.70,z+.088,.67,.67);
    A(cell(2,5),x,3.57,z+.279,1.03,.24);
    R('accent',cx+4.16,.3875,z,.465,.775,.465,.028);
    display(cx+4.16,.61,z+.246,.30,.20);
    // A small animal transport carrier beneath the inspection screen.
    const kz=z+.72;
    R('trim',x,.41,kz,.77,.55,.56,.04);
    R('frame',x,.43,kz+.29,.63,.43,.035,.025);
    for (let i=-2;i<=2;i++) B('accent',x+i*.105,.43,kz+.314,.022,.35,.025);
    B('accent',x,.73,kz,.30,.045,.045);
    for (const s of [-1,1]) B('accent',x+s*.14,.69,kz,.035,.08,.035);
  } else if (type===405) {
    // Preserve all three original roof boxes, and both boxes on the cold-room top.
    for (const off of [-1.584,0,1.584]) {
      B('frame',cx+off,3.535,bz+1.748,.9,.45,.85);
      B('trim',cx+off,3.762-.014,bz+1.748,.90,.024,.85);
      for (let i=-2;i<=2;i++) B('steel',cx+off+i*.11,3.54,bz+2.179,.055,.22,.012);
    }
    const lx=cx-2.678,lz=bz+2.472;
    B('accent',lx,.062,lz,2.325,.124,1.86);
    B('glass',lx-1.1625,1.054,lz,.124,1.86,1.86);
    B('wall',lx,1.054,lz-.93,2.325,1.86,.124);
    workbench(lx,lz,1.395,false);
    display(lx,1.62,lz-.25,.93,.465);
    B('frame',lx+.35,1.278,lz+.13,.36,.043,.23);
    for (let i=0;i<5;i++) B('steel',lx+.22+i*.064,1.304,lz+.13,.035,.01,.14);
    const x=cx+2.4552,z=bz+2.829;
    B('frame',x,.062,z,2.79,.124,2.17);
    B('accent',x,2.945,z,2.79,.31,2.17);
    for (const s of [-1,1]) {
      B('glass',x+s*1.3175,1.4425,z,.093,2.635,2.17);
      // Original pane thickness is retained; the new frame projects outward.
      for (const yy of [.17,2.73]) B('frame',x+s*1.3175,yy,z,.104,.045,2.17);
      B('frame',x+s*1.3175,1.4425,z+1.06,.104,2.635,.045);
      B('frame',x+s*1.3175,1.4425,z,.104,2.635,.035);
      B('frame',x+s*.62,3.2395,z,.93,.279,1.0075);
      for (let j=-2;j<=2;j++) B('steel',x+s*.62+j*.115,3.23,z+.514,.06,.17,.015);
    }
    workbench(x,z,1.55);
    B('wall',cx+2.016,.15,front,1.8,.30,.70);
    B('glass',cx+2.592,.97,z+.391,.70,1.70,.15);
    B('frame',cx+2.592,.97,z+.474,.76,1.78,.016);
    B('glass',cx+2.592,.97,z+.488,.64,1.64,.016);
    B('steel',cx+2.81,1.02,z+.51,.035,.25,.04);
    A(cell(3,5),x,2.955,z+1.095,1.12,.23);
    A(cell(2,4),x-1.27,1.65,z+.73,.50,.50,'-x');
  } else {
    rack();
    workbench(cx+2.4552,bz+2.829);
    // Original low inspection table and two 108.5 mm round scanner rails.
    const z=bz+5.1819;
    B('frame',cx,.635,z,3.41,.341,1.86);
    for (const s of [-1,1]) B('accent',cx+s*1.395,(floor+.465)/2,z,.2325,.465-floor,1.395);
    for (const rz of [z-.8525,z+.8525]) {
      C('accent',cx,1.705,rz,.05425,2.79,'x');
      for (const s of [-1,1]) C('accent',cx+s*1.30,1.25,rz,.05425,.91);
    }
    A(cell(3,4),cx,.814,z+.60,.43,.30,'up');
    for (const s of [-1,1]) {
      B('trim',cx+s*1.56,.813,z,.22,.015,1.73);
      for (let j=0;j<6;j++) B('dark',cx+s*1.56,.823,z-.70+j*.27,.22,.012,.10);
    }
    carton(cx+.15,1.07,z,.68,.51,.56,3);
    display(cx-.85,1.06,z-.44,.36,.22);
    A(cell(7,5),cx,1.71,z+.914,.55,.12);
  }

  // A wall-mounted extinguisher and inspection checklist are visible inside.
  const ex=cx+.53,ez=bz+.24;
  B('steel',ex,.63,ez,.20,.55,.14);
  C('pot',ex,.59,ez+.10,.085,.40);
  B('dark',ex,.825,ez+.10,.16,.045,.04);
  between(M.dark,[ex+.06,.82,ez+.10],[ex+.14,.54,ez+.15],.018,6);
  A(cell(6,7),ex,.61,ez+.19,.11,.18);
  B('trim',cx+1.02,1.06,bz+.215,.42,.51,.035);
  A(cell(7,7),cx+1.02,1.06,bz+.238,.37,.45);

  if (type===403) {
    // Cooling slots occupy the power cart's side, clear of its connected cable.
    const pz=bz+5.1819;
    for (let i=0;i<5;i++) B('dark',cx+.936,.36+i*.12,pz-.12,.012,.035,.60);
    B('steel',cx+.938,1.45,pz-.09,.017,.23,.44);
    // Put the label beyond the small mounting plate, not on the cart's plane.
    A(cell(5,6),cx+.950,1.45,pz-.09,.39,.19,'+x');
  } else if (type===404) {
    // Painted approach chevrons remain on the original floor, inside the arch.
    const x=cx+2.4552;
    for (let i=0;i<3;i++) {
      const z=bz+3.35+i*.31;
      for (const s of [-1,1]) {
        const p=B('trim',x+s*.10,.136,z,.24,.012,.045);
        transform(p,{rotY:s*32,about:[x+s*.10,.136,z]});
      }
    }
    B('accent',x-.98,2.22,bz+2.934,.31,.42,.055);
    A(cell(1,7),x-.98,2.22,bz+2.967,.28,.35);
  } else if (type===405) {
    const x=cx+2.4552,z=bz+2.829;
    R('accent',x-1.3175,1.70,z+1.107,.20,.34,.065,.012);
    A(cell(3,5),x-1.3175,1.71,z+1.145,.17,.23);
    for (const y of [1.336,1.496]) {
      B('frame',x-.48,y,z+.34,.24,.16,.20);
      B('trim',x-.48,y+.004,z+.447,.20,.065,.012);
      A(cell(2,7),x-.48,y,z+.457,.17,.13);
    }
  } else {
    const z=bz+5.1819;
    C('steel',cx+1.30,1.80,z+.8525,.035,.10);
    C('trim',cx+1.30,1.93,z+.8525,.065,.16);
    C('frame',cx+1.30,2.016,z+.8525,.068,.023);
    B('accent',cx+.72,1.60,bz+.215,.42,.38,.038);
    A(cell(3,4),cx+.72,1.60,bz+.239,.33,.30);
  }

  // Exact catalog bounds, centred on x/z, floor y=0. The fitted source extremes
  // are its own equipment and window sills, not a new ground/base plate.
  fit(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}

function fit(row) {
  const parts=allParts(), min=[Infinity,Infinity,Infinity], max=[-Infinity,-Infinity,-Infinity];
  for (const p of parts) for (let i=0;i<p.positions.length;i+=3) for (let k=0;k<3;k++) {
    min[k]=Math.min(min[k],p.positions[i+k]); max[k]=Math.max(max[k],p.positions[i+k]);
  }
  const scale=[row.w/(max[0]-min[0]),row.h/(max[1]-min[1]),row.d/(max[2]-min[2])];
  const mid=[(max[0]+min[0])/2,min[1],(max[2]+min[2])/2];
  for (const p of parts) {
    for (let i=0;i<p.positions.length;i+=3) {
      let length=0;
      for (let k=0;k<3;k++) { p.positions[i+k]=(p.positions[i+k]-mid[k])*scale[k]; p.normals[i+k]/=scale[k]; length+=p.normals[i+k]**2; }
      for (let k=0;k<3;k++) p.normals[i+k]/=Math.sqrt(length)||1;
    }
    p.box={min:[0,1,2].map(k=>(p.box.min[k]-mid[k])*scale[k]),max:[0,1,2].map(k=>(p.box.max[k]-mid[k])*scale[k])};
  }
}
