// Preserve the original little dojang: offset timber hall, two pyramid roofs,
// rooftop taegeuk medallion, and the right-hand outdoor practice mat.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, plasterTexture, roofTexture, woodTexture, glassTexture, brickTexture, drawing } from '../../style.mjs';

const M = {
  render: 0, roof: 1, wood: 2, glass: 3, art: 4, brick: 5,
  ivory: 6, navy: 7, teal: 8, brass: 9, steel: 10, stone: 11,
  clay: 12, sky: 13, blush: 14, sage: 15, dark: 16, butter: 17,
};
const rgb = (c) => [...c.map((n) => n / 255), 1];
const hex = (c) => '#' + c.map((n) => n.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const soft = { seg: 1, res: 8 };
const A = {
  sign: [0, 0, 512, 100], room: [0, 104, 248, 148],
  taegeuk: [256, 104, 96, 96], number: [356, 104, 72, 62],
  open: [356, 172, 72, 76], notice: [436, 104, 72, 148], uniforms: [256, 204, 96, 48],
};

function patch(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / 512, (v + rh) / 256, (u + rw) / 512, (v + rh) / 256,
    (u + rw) / 512, v / 256, u / 512, v / 256];
  return p;
}

function mesh(material, positions, normals, uvs, indices, flat = false) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const p = { material, positions, normals, uvs, indices, box: { min, max }, ...(flat ? { decal: true } : {}) };
  allParts().push(p);
  return p;
}

function rod(material, a, b, radius = 0.024) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], length = Math.hypot(dx, dy, dz);
  const p = cylinder(material, 0, 0, 0, radius, length, { seg: 8, res: 8 });
  transform(p, { rotZ: -Math.acos(dy / length) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

// Four true triangular roof planes, with tiled UVs and narrow softened hip caps.
function pyramid(cx, eave, cz, w, d, rise) {
  const corners = [[cx-w/2,eave,cz+d/2], [cx+w/2,eave,cz+d/2],
    [cx+w/2,eave,cz-d/2], [cx-w/2,eave,cz-d/2]];
  const top = [cx, eave + rise, cz];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i + 1) % 4];
    const ab = b.map((n, k) => n - a[k]), at = top.map((n, k) => n - a[k]);
    const n = [ab[1]*at[2]-ab[2]*at[1], ab[2]*at[0]-ab[0]*at[2], ab[0]*at[1]-ab[1]*at[0]];
    const length = Math.hypot(...n), normal = n.map((v) => v / length);
    const along = i % 2 === 0 ? w : d, run = i % 2 === 0 ? d / 2 : w / 2;
    mesh(M.roof, [...a, ...b, ...top], [...normal, ...normal, ...normal],
      [0,0, along/1.6,0, along/3.2,Math.hypot(run,rise)/1.6], [0,1,2]);
    rod(M.navy, a.map((v,k) => v + (k === 1 ? 0.012 : 0)),
      top.map((v,k) => v + (k === 1 ? 0.008 : 0)), 0.019);
  }
  box(M.wood, cx, eave - 0.065, cz, w - 0.10, 0.11, d - 0.10, { uv: 1.4 });
  for (const s of [-1, 1]) {
    box(M.teal, cx, eave - 0.006, cz + s * (d / 2 - 0.02), w, 0.055, 0.045);
    box(M.teal, cx + s * (w / 2 - 0.02), eave - 0.006, cz, 0.045, 0.055, d);
  }
}

function roundGraphic(cx, cy, cz, radius, facing) {
  const s = facing === '+z' ? 1 : -1, rect = A.taegeuk, P = [cx,cy,cz], N = [0,0,s];
  const U = [(rect[0]+rect[2]/2)/512, (rect[1]+rect[3]/2)/256], I = [];
  for (let i = 0; i <= 24; i++) {
    const a = i / 24 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
    P.push(cx+s*x*radius,cy+y*radius,cz); N.push(0,0,s);
    U.push((rect[0]+(x+1)*rect[2]/2)/512, (rect[1]+(1-y)*rect[3]/2)/256);
    if (i < 24) I.push(0, i+1, i+2);
  }
  mesh(M.art, P, N, U, I, true);
}

// An opaque reflected upper pane and a small illustrated room below the glass.
function windowAt(x, y, z, w, h, facing, room = false) {
  const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  box(M.navy, x,y,z, side ? 0.085 : w+0.11, h+0.10, side ? w+0.11 : 0.085);
  const point = (out, yy = y) => [x+(side?s*out:0), yy, z+(side?0:s*out)];
  decal(M.glass, ...point(0.046), w,h, facing);
  if (room) patch(...point(0.049,y-h*0.12),w-0.035,h*0.72,A[room] || A.room,facing);
  box(M.ivory, ...point(0.061), side ? 0.035 : 0.038,h, side ? 0.038 : 0.035);
  box(M.ivory, ...point(0.055,y+h/2+0.027), side ? 0.10 : w+0.13,0.045,side ? w+0.13 : 0.10);
  box(M.stone, ...point(0.083,y-h/2-0.048), side ? 0.18 : w+0.20,0.075,side ? w+0.20 : 0.18);
}

function plant(x, z, tall = false) {
  roundedBox(M.clay,x,0.50,z,0.32,0.32,0.32,0.035,soft);
  box(M.ivory,x,0.65,z,0.35,0.055,0.35);
  box(M.dark,x,0.681,z,0.27,0.012,0.27);
  const h = tall ? 0.45 : 0.28;
  rod(M.wood,[x,0.67,z],[x,0.70+h,z],0.018);
  for (const [dx,dz,dy] of [[-0.075,0,0],[0.075,0.04,0.07],[0,-0.05,0.19]]) {
    const p = roundedBox(M.sage,x+dx,0.69+h/2+dy,z+dz,0.18,0.26,0.15,0.065,soft);
    transform(p,{rotZ:dx<0?25:-25,about:[x+dx,0.69+h/2+dy,z+dz]});
  }
}

function artwork() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">
  <defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.navy}"/></linearGradient></defs>
  <rect width="512" height="256" fill="${C.ivory}"/>
  <rect x="3" y="3" width="506" height="94" rx="11" fill="${C.ivory}" stroke="${C.teal}" stroke-width="5"/>
  <path d="M22 84h468" stroke="${C.brass}" stroke-width="3"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
    <text x="256" y="51" font-size="41" font-weight="bold" textLength="465" lengthAdjust="spacingAndGlyphs">태권도·무예 수련관</text>
    <text x="256" y="76" font-size="17">예의 · 자신감 · 함께 자라는 마음</text>
  </g>
  <g transform="translate(0 104)">
    <rect width="248" height="148" fill="url(#room)"/>
    <path d="M0 97h248v51H0z" fill="${C.blush}"/>
    <path d="M0 120h248M42 97l-28 51M99 97l-9 51M150 97l9 51M206 97l28 51" stroke="${C.sky}" stroke-width="6"/>
    <rect x="15" y="20" width="68" height="45" rx="3" fill="${C.ivory}"/>
    <circle cx="49" cy="42" r="12" fill="${C.navy}"/>
    <path d="M37 42a12 12 0 0 1 24 0a6 6 0 0 1-12 0a6 6 0 0 0-12 0" fill="${C.blush}"/>
    <path d="M22 26h9m-9 5h9m37 22h9m-9 5h9" stroke="${C.navy}" stroke-width="2"/>
    <path d="M180 5v21" stroke="${C.charcoal}" stroke-width="3"/>
    <rect x="164" y="24" width="31" height="66" rx="11" fill="${C.clay}"/><rect x="164" y="50" width="31" height="10" fill="${C.ivory}"/>
    <rect x="103" y="24" width="38" height="59" fill="${C.sand}"/>
    <path d="M106 36h32m-32 12h32m-32 12h32m-32 12h32" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M8 7l65 43M212 8l30 23" stroke="${C.white}" stroke-width="8" opacity=".38"/>
    <path d="M4 4v140m240-140v140" stroke="${C.ivory}" stroke-width="7" opacity=".6"/>
  </g>
  <g transform="translate(256 104)">
    <rect width="96" height="96" fill="${C.ivory}"/>
    <circle cx="48" cy="48" r="44" fill="${C.ivory}"/>
    <circle cx="48" cy="48" r="34" fill="${C.navy}"/>
    <path d="M14 48a34 34 0 0 1 68 0a17 17 0 0 1-34 0a17 17 0 0 0-34 0" fill="${C.blush}"/>
  </g>
  <g transform="translate(256 204)">
    <rect width="96" height="48" fill="${C.navy}"/>
    <path d="M0 38h96v10H0" fill="${C.sand}"/>
    <path d="M8 6h80" stroke="${C.brass}" stroke-width="2"/>
    <g fill="${C.ivory}" stroke="${C.ivory}" stroke-linejoin="round">
      <path d="M23 11l-11 9 5 7 7-5-2 17h23l-2-17 7 5 5-7-11-9-10 4z"/>
      <path d="M65 11l-9 9 5 7 5-5-2 17h21l-2-17 5 5 5-7-9-9-10 4z"/>
    </g>
    <path d="M25 12l9 11 9-11M22 29h23m-12 0 6 9M67 12l8 11 8-11M65 29h20m-11 0 5 9" fill="none" stroke="${C.charcoal}" stroke-width="2"/>
    <path d="M6 3l20 16M84 3l10 8" stroke="${C.sky}" stroke-width="3" opacity=".45"/>
  </g>
  <rect x="356" y="104" width="72" height="62" rx="6" fill="${C.navy}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
    <text x="392" y="123" font-size="13">무예길</text><text x="392" y="151" font-size="26">24-3</text>
  </g>
  <rect x="356" y="172" width="72" height="76" rx="4" fill="${C.teal}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
    <text x="392" y="199" font-size="20">수련중</text><text x="392" y="220" font-size="12">신발을 벗고</text><text x="392" y="237" font-size="12">들어오세요</text>
  </g>
  <rect x="436" y="104" width="72" height="148" rx="4" fill="${C.ivory}" stroke="${C.brass}" stroke-width="3"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
    <text x="472" y="125" font-size="17">수련 안내</text><text x="472" y="150" font-size="12">어린이 태권도</text>
    <text x="472" y="170" font-size="14">15:00</text><text x="472" y="195" font-size="12">청소년 무예</text>
    <text x="472" y="215" font-size="14">18:00</text><text x="472" y="239" font-size="11">함께 배워요</text>
  </g>
  </svg>`;
}

export default async function make(row) {
  const cx = -0.70, cz = -0.30;
  // The two original paving steps define the precise centred lot boundary.
  box(M.stone,0,0.08,0,row.w,0.16,row.d);
  box(M.ivory,0,0.25,0,5.04,0.18,4.64);
  box(M.render,cx,1.52,cz,3.20,2.36,2.90,{uv:1.6,res:0.85});
  box(M.brick,cx,0.51,cz,3.24,0.34,2.94,{uv:1.4});
  // The original black belt and five gold rank stripes remain a facade feature.
  box(M.navy,cx,1.73,cz,3.28,0.28,2.98);
  box(M.ivory,cx,1.89,cz,3.25,0.035,2.95);
  for (const x of [0.18,0.30,0.42,0.54,0.66]) box(M.brass,x,1.73,1.205,0.045,0.22,0.025);
  for (const x of [-2.20,-1.44,0.06,0.80]) {
    box(M.wood,x,1.51,1.19,0.11,2.34,0.075,{uv:1.2});
  }
  pyramid(cx,2.82,cz,3.84,3.54,0.60);
  // The drum penetrates the lower roof so no unsupported corners remain.
  box(M.render,cx,3.52,cz,2.10,1.0,1.90,{uv:1.5,res:0.7});
  box(M.blush,cx,3.69,cz,2.16,0.18,1.96);
  box(M.ivory,cx,3.80,cz,2.17,0.035,1.97);
  pyramid(cx,4.10,cz,2.62,2.42,0.58);

  // Same round roof emblem and brass mount, now with a legible pastel taegeuk.
  box(M.brass,cx,4.69,-0.24,0.92,0.10,0.20);
  box(M.navy,cx,4.78,-0.04,0.26,0.21,0.43);
  cylinder(M.brass,cx,5.18,0.05,0.52,0.22,{axis:'z',seg:24,bevel:0.018,res:4});
  roundGraphic(cx,5.18,0.164,0.437,'+z');
  roundGraphic(cx,5.18,-0.064,0.437,'-z');

  // Street-facing frames, raised sills and two levels of small hall windows.
  windowAt(-1.87,1.09,1.17,0.46,0.78,'+z','uniforms');
  windowAt(-1.72,2.28,1.17,0.82,0.59,'+z');
  windowAt(0.48,1.09,1.17,0.40,0.78,'+z',true);
  for (const z of [-0.92,0.38]) {
    windowAt(0.92,1.10,z,0.85,0.81,'+x',z>0?'uniforms':true);
    windowAt(0.92,2.27,z,0.85,0.58,'+x');
  }
  for (const x of [-1.67,-0.29]) windowAt(x,2.22,-1.77,0.85,0.66,'-z',true);
  windowAt(-1.53,1.10,-1.77,0.87,0.69,'-z','uniforms');
  for (const z of [-0.90,0.34]) windowAt(-2.32,1.16,z,0.73,0.86,'-x',z>0?'uniforms':true);
  windowAt(cx,3.36,0.67,1.38,0.36,'+z');
  windowAt(-1.77,3.37,-0.30,1.00,0.35,'-x');
  windowAt(0.37,3.37,-0.30,1.00,0.35,'+x');
  for (const x of [-1.22,-0.70,-0.18]) box(M.navy,x,3.94,-1.273,0.30,0.075,0.035);

  // Main sign is fixed on short brackets in front of the broad lower eave.
  for (const x of [-1.95,0.55]) box(M.navy,x,2.77,1.34,0.07,0.26,0.40);
  roundedBox(M.teal,cx,2.98,1.53,3.40,0.54,0.115,0.035,soft);
  patch(cx,2.98,1.591,3.30,0.48,A.sign);
  // Two little downward-facing sign lights are bolted to the sign's upper rail.
  for (const x of [-1.86,0.46]) {
    rod(M.navy,[x,3.235,1.53],[x,3.32,1.63],0.015);
    box(M.navy,x,3.32,1.655,0.17,0.055,0.12);
    box(M.butter,x,3.289,1.655,0.12,0.008,0.085);
  }
  roundedBox(M.blush,cx,3.69,-1.305,1.96,0.35,0.055,0.018,soft);
  patch(cx,3.69,-1.337,1.90,0.31,A.sign,'-z');

  // A timber gable porch extends the existing entrance to the catalog doorway.
  box(M.render,0,1.36,1.76,1.44,2.04,1.30,{uv:1.3,res:0.75});
  box(M.brick,0,0.49,1.76,1.47,0.30,1.31,{uv:1.4});
  box(M.stone,0,0.39,2.20,1.58,0.10,0.50);
  box(M.brass,0,0.447,2.24,0.91,0.014,0.32);
  box(M.navy,0,1.37,2.404,1.17,1.93,0.07);
  for (const x of [-0.267,0.267]) {
    decal(M.glass,x,1.38,2.441,0.48,1.80,'+z');
    box(M.ivory,x,0.57,2.444,0.48,0.17,0.008);
  }
  for (const x of [-0.57,0,0.57]) box(M.wood,x,1.37,2.441,0.043,1.96,0.016,{uv:1.0});
  for (const x of [-0.105,0.105]) box(M.steel,x,1.18,2.446,0.025,0.31,0.008);
  box(M.wood,0,2.38,2.39,1.55,0.11,0.08,{uv:1.0});
  for (const x of [-0.79,0.79]) {
    box(M.stone,x,0.41,2.17,0.20,0.14,0.20);
    roundedBox(M.wood,x,1.39,2.17,0.12,1.86,0.12,0.012,soft);
    rod(M.wood,[x,2.13,2.17],[x-Math.sign(x)*0.27,2.37,2.17],0.035);
    box(M.wood,x,2.39,2.29,0.10,0.10,0.32,{uv:1.0});
  }
  box(M.wood,0,2.38,2.17,1.72,0.12,0.12,{uv:1.0});
  prism(M.roof,M.render,0,2.42,1.77,1.84,1.34,0.32,{ridge:'z',slab:0.07,uv:1.5,res:8});
  box(M.teal,0,2.755,1.77,0.075,0.065,1.36);
  for (const s of [-1,1]) {
    const p = box(M.wood,s*0.46,2.58,2.421,Math.hypot(0.92,0.32),0.055,0.055,{uv:1.0});
    transform(p,{rotZ:-s*Math.atan2(0.32,0.92)*180/Math.PI,about:[s*0.46,2.58,2.421]});
  }
  // Door light, address, hanging open sign and class timetable.
  box(M.navy,-0.56,2.12,2.414,0.18,0.23,0.068);
  box(M.butter,-0.56,2.11,2.449,0.12,0.14,0.002);
  patch(0.59,1.90,2.446,0.20,0.18,A.number);
  patch(0,1.65,2.447,0.36,0.34,A.open);
  rod(M.brass,[-0.14,1.83,2.442],[0,1.95,2.442],0.007);
  rod(M.brass,[0,1.95,2.442],[0.14,1.83,2.442],0.007);
  box(M.wood,-1.36,1.16,1.235,0.43,0.78,0.055,{uv:1.0});
  patch(-1.36,1.16,1.265,0.37,0.72,A.notice);
  windowAt(0.745,1.41,1.72,0.65,1.15,'+x',true);

  // Original blue-edged red practice mat, broken into softly coloured foam pads.
  roundedBox(M.navy,1.72,0.376,0.10,1.33,0.072,3.30,0.025,soft);
  for (let i=0;i<2;i++) for (let j=0;j<5;j++) {
    box((i+j)%2?M.blush:M.clay,1.425+i*0.59,0.421,-1.16+j*0.63,0.574,0.018,0.612);
  }
  cylinder(M.navy,1.72,0.52,-0.88,0.27,0.18,{seg:12,bevel:0.025,res:4});
  cylinder(M.steel,1.72,0.76,-0.88,0.065,0.38,{seg:8,res:4});
  cylinder(M.clay,1.72,1.43,-0.88,0.22,1.06,{seg:12,bevel:0.045,res:4});
  cylinder(M.ivory,1.72,1.43,-0.88,0.223,0.17,{seg:12,res:4});
  cylinder(M.navy,1.72,1.73,-0.660,0.077,0.018,{axis:'z',seg:12,res:4});
  cylinder(M.ivory,1.72,1.73,-0.649,0.040,0.008,{axis:'z',seg:12,res:4});
  // Painted stance markers make the free space on the mat read as a practice lane.
  for (const [x,z,angle] of [[1.57,0.02,-18],[1.85,0.15,18]]) {
    const p = roundedBox(M.navy,x,0.437,z,0.105,0.012,0.23,0.005,soft);
    transform(p,{rotY:angle,about:[x,0.437,z]});
  }
  // Solid breaking stand with a scored, replaceable practice board.
  box(M.wood,1.72,0.48,0.96,0.68,0.10,0.36,{uv:1.0});
  for (const x of [1.49,1.95]) box(M.wood,x,0.89,0.96,0.08,0.80,0.11,{uv:1.0});
  box(M.wood,1.72,1.10,1.025,0.44,0.29,0.055,{uv:0.6});
  box(M.brass,1.72,1.10,1.056,0.012,0.25,0.007);
  for (const x of [1.53,1.91]) cylinder(M.steel,x,1.10,1.060,0.017,0.012,{axis:'z',seg:8,res:4});

  // Waiting bench with timber slats, beside two grounded planters.
  for (const x of [-2.02,-1.24]) {
    box(M.navy,x,0.51,1.91,0.075,0.34,0.36);
    box(M.navy,x,0.79,1.77,0.055,0.64,0.055);
  }
  for (const z of [1.79,1.91,2.03]) box(M.wood,-1.63,0.70,z,1.11,0.065,0.09,{uv:1.0});
  for (const y of [0.88,1.03]) box(M.wood,-1.63,y,1.77,1.11,0.10,0.055,{uv:1.0});
  plant(-2.28,1.87,true);
  plant(1.04,2.08);

  // Back-lane service details stay inside the original plinth.
  for (const [x,mat] of [[1.41,M.teal],[1.86,M.navy]]) {
    roundedBox(mat,x,0.61,-2.02,0.34,0.54,0.35,0.025,soft);
    box(M.steel,x,0.90,-2.02,0.36,0.055,0.37);
    box(M.dark,x,0.935,-2.02,0.18,0.022,0.13);
  }
  box(M.ivory,-0.28,1.05,-1.98,0.78,0.49,0.33);
  cylinder(M.navy,-0.39,1.05,-2.155,0.17,0.025,{axis:'z',seg:12,res:4});
  for (const y of [0.95,1.05,1.15]) box(M.steel,-0.39,y,-2.174,0.29,0.018,0.02);
  for (const x of [-0.59,0.03]) box(M.navy,x,0.76,-1.97,0.07,0.09,0.41);
  rod(M.ivory,[0.18,0.96,-2.02],[0.18,0.73,-2.02],0.024);
  rod(M.ivory,[0.18,0.73,-2.02],[0.18,0.73,-1.74],0.024);
  box(M.steel,0.52,1.12,-1.81,0.23,0.34,0.10);
  box(M.ivory,0.52,1.13,-1.865,0.17,0.26,0.018);
  cylinder(M.navy,0.52,1.18,-1.88,0.047,0.015,{axis:'z',seg:8,res:4});
  rod(M.ivory,[0.52,1.30,-1.82],[0.52,1.58,-1.82],0.013);
  for (const x of [-2.37,0.97]) {
    cylinder(M.teal,x,1.53,-1.82,0.035,2.38,{seg:8,res:4});
    rod(M.teal,[x,2.72,-1.82],[x,2.78,-2.04],0.035);
    for (const y of [0.69,2.12]) box(M.steel,x,y,-1.82,0.085,0.05,0.09);
    box(M.teal,x,0.38,-1.87,0.08,0.07,0.16);
    box(M.stone,x,0.345,-1.97,0.22,0.01,0.24);
    for (const dx of [-0.06,0,0.06]) box(M.navy,x+dx,0.352,-1.97,0.018,0.006,0.17);
  }
  for (const x of [-1.63,-0.22]) {
    cylinder(M.steel,x,3.08,-1.65,0.09,0.30,{seg:8,res:4});
    cylinder(M.navy,x,3.245,-1.65,0.14,0.055,{seg:8,res:4});
  }

  const materials = [
    {name:'Warm cream trowelled render',texture:0},{name:'Muted blue roof tiles',texture:1},
    {name:'Oak porch and timber details',texture:2},{name:'Opaque reflected glass',texture:3},
    {name:'Korean signboard and dojang drawings',texture:4},{name:'Sand brick foundation',texture:5},
    ...[['ivory','ivory'],['navy','navy'],['teal','teal'],['brass','brass'],['steel','steel'],['stone','warmGrey'],
      ['clay','clay'],['sky','sky'],['blush','blush'],['sage','sage'],['dark','charcoal'],['butter','butter']]
      .map(([name,key])=>({name,color:rgb(PALETTE[key])})),
  ];
  const textures = [
    await plasterTexture(PALETTE.cream,{size:256}),await roofTexture(PALETTE.navy,{size:256,rows:7}),
    await woodTexture('oak',{size:128,marks:false}),await glassTexture({tint:PALETTE.sky,size:128}),
    await drawing(artwork(),512,256),await brickTexture(PALETTE.sand,{size:256,rows:9}),
  ];
  return {materials,textures,bake:{rays:48,far:1.0,strength:0.40}};
}
