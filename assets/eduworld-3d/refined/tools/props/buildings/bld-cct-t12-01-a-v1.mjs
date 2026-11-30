// Neighbourhood ferry terminal: keep the original low hall, wide shallow hip
// roof, recessed glass frontage and long covered boarding forecourt.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, roofTexture, concreteTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, roof: 1, concrete: 2, glass: 3, art: 4, woodgrain: 5,
  ivory: 6, mint: 7, teal: 8, navy: 9, charcoal: 10, steel: 11,
  wood: 12, clay: 13, sage: 14, butter: 15, white: 16, dark: 17,
  peach: 18, sky: 19,
};
const rgba = c => [...c.map(v => v / 255), 1];
const rgb = name => `rgb(${P[name].join(',')})`;
const solid = name => rgba(name === 'wood' ? P.sand : name === 'dark' ? P.charcoal : P[name]);

const REGION = {
  sign: [0, 0, 512, 92], leftRoom: [0, 104, 250, 250],
  rightRoom: [262, 104, 512, 250], board: [0, 264, 238, 426],
  plate: [250, 264, 382, 338], open: [394, 264, 512, 338],
  route: [250, 346, 512, 426], safety: [0, 438, 250, 512],
  service: [262, 438, 512, 512],
};

function art(region, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing);
  const [x0, y0, x1, y1] = REGION[region];
  const u0 = x0 / 512, u1 = x1 / 512, v0 = y0 / 512, v1 = y1 / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function hipRoof(W, front, back, eave, crown) {
  const left = -W / 2, right = W / 2, topW = 3.75;
  const halfTop = topW / 2, midZ = (front + back) / 2;
  const a = [left, eave, front], b = [right, eave, front];
  const c = [right, eave, back], d = [left, eave, back];
  const l = [-halfTop, crown, midZ], r = [halfTop, crown, midZ];
  for (const face of [[a, b, r, l], [b, c, r], [c, d, l, r], [d, a, l]]) {
    const u = face[1].map((v, i) => v - face[0][i]);
    const v = face[2].map((n, i) => n - face[0][i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1;
    n = n.map(q => q / length);
    const positions = face.flat();
    const part = {
      material: M.roof, positions,
      normals: face.flatMap(() => n),
      uvs: face.flatMap(p => [p[0] / 2.4, p[2] / 2.4]),
      indices: face.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [0, 1, 2].map(i => Math.min(...face.map(p => p[i]))),
        max: [0, 1, 2].map(i => Math.max(...face.map(p => p[i]))) },
    };
    allParts().push(part);
  }
}

async function signs() {
  const navy = rgb('navy'), ivory = rgb('ivory'), mint = rgb('mint');
  const teal = rgb('teal'), sky = rgb('sky'), sand = rgb('sand');
  const text = (x, y, size, value, fill = navy, more = '') =>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${more}>${value}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${ivory}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">
      <rect x="4" y="4" width="504" height="84" rx="9" fill="${navy}" stroke="${ivory}" stroke-width="4"/>
      <circle cx="48" cy="46" r="30" fill="${mint}"/>
      <path d="M21 50h54l-8 12H34zm16-7 11-16 7 2-5 14m-2-1 13-10 5 3-10 13" fill="none" stroke="${navy}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
      ${text(290, 43, 32, '국내여객선 터미널', ivory, 'text-anchor="middle" font-weight="bold"')}
      ${text(290, 69, 15, 'DOMESTIC FERRY TERMINAL   ·   A', mint, 'text-anchor="middle" letter-spacing="2"')}

      <g transform="translate(0 104)">
        <rect width="250" height="146" rx="5" fill="${sky}"/><rect y="96" width="250" height="50" fill="${sand}"/>
        <path d="M0 97h250M0 111h250" stroke="${ivory}" stroke-width="4"/>
        <path d="M32 86h160l-17 21H55z" fill="${ivory}" stroke="${navy}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M77 82V62h48v24m12-5V53h28v32m-97 24v18m47-18v18m48-18v18" fill="none" stroke="${navy}" stroke-width="4"/>
        <path d="M82 59h42m17-9h25" stroke="${teal}" stroke-width="5"/>
        <path d="M14 11 84 91m-38-80 63 66" stroke="white" stroke-width="7" opacity=".36"/>
        ${text(125, 140, 13, '섬으로 가는 배 · 안전한 승선', navy, 'text-anchor="middle"')}
      </g>
      <g transform="translate(262 104)">
        <rect width="250" height="146" rx="5" fill="${sky}"/><rect y="102" width="250" height="44" fill="${ivory}"/>
        <rect x="18" y="18" width="96" height="70" rx="5" fill="${navy}"/>
        ${text(66, 43, 18, '오늘 출항', ivory, 'text-anchor="middle"')}
        ${text(66, 70, 13, '08:30 · 11:20', mint, 'text-anchor="middle"')}
        <path d="M135 84h98l-11 13h-75zm30-3V56h35v27" fill="${teal}" stroke="${navy}" stroke-width="3"/>
        <rect x="150" y="39" width="20" height="18" fill="${ivory}"/><rect x="179" y="39" width="18" height="18" fill="${ivory}"/>
        <path d="M12 10 80 87m-35-77 63 65" stroke="white" stroke-width="7" opacity=".36"/>
        ${text(125, 138, 13, '대합실 · 매표 안내', navy, 'text-anchor="middle"')}
      </g>

      <rect x="4" y="264" width="234" height="158" rx="7" fill="${navy}"/>
      ${text(121, 291, 20, '운항 시간표', ivory, 'text-anchor="middle" font-weight="bold"')}
      <path d="M19 303h204" stroke="${mint}" stroke-width="2"/>
      ${text(22, 328, 15, '섬마을   09:20', ivory)}
      ${text(22, 354, 15, '등대섬   11:10', ivory)}
      ${text(22, 380, 15, '바다섬   13:40', ivory)}
      ${text(22, 407, 13, '기상 상황에 따라 변경될 수 있습니다', mint)}
      <rect x="250" y="264" width="132" height="74" rx="8" fill="${teal}"/>
      ${text(316, 295, 23, '12-3', ivory, 'text-anchor="middle" font-weight="bold"')}
      ${text(316, 321, 13, '여객선 터미널', ivory, 'text-anchor="middle"')}
      <rect x="394" y="264" width="114" height="74" rx="8" fill="${mint}"/>
      ${text(451, 295, 20, '승선 안내', navy, 'text-anchor="middle"')}
      ${text(451, 320, 14, '탑승구 →', navy, 'text-anchor="middle"')}
      <rect x="250" y="346" width="258" height="76" rx="7" fill="${rgb('butter')}"/>
      ${text(379, 377, 17, '매표소 09:00 – 18:00', navy, 'text-anchor="middle"')}
      ${text(379, 405, 15, '승선권을 미리 준비해 주세요', navy, 'text-anchor="middle"')}
      <rect x="4" y="438" width="246" height="70" rx="7" fill="${teal}"/>
      ${text(127, 466, 19, '안전하게 다녀오세요', ivory, 'text-anchor="middle"')}
      ${text(127, 492, 13, '구명조끼 착용 · 안내 방송 확인', ivory, 'text-anchor="middle"')}
      <rect x="262" y="438" width="246" height="70" rx="7" fill="${navy}"/>
      ${text(385, 466, 19, '영업중  ·  매표 안내', ivory, 'text-anchor="middle"')}
      ${text(385, 492, 13, '문의  000-1200', mint, 'text-anchor="middle"')}
    </g>
  </svg>`;
  return drawing(svg, 512, 512);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const b = (mat, x, y, z, w, h, d, options) => box(M[mat], x, y, z, w, h, d, options);
  const soft = (mat, x, y, z, w, h, d, radius = .025) =>
    roundedBox(M[mat], x, y, z, w, h, d, radius, { seg: 1, res: 12 });
  const tube = (mat, x, y, z, radius, length, axis = 'y', seg = 8) =>
    cylinder(M[mat], x, y, z, radius, length, { axis, seg, res: .2 });
  const front = 2.13, back = -3.82, wallTop = 2.76, eave = 2.79;
  const ez = row.entrance?.z ?? 4.13;

  // The original footprint and low hall are retained beneath the full hip roof.
  b('concrete', 0, .075, 0, W, .15, D, { uv: 1.8 });
  b('wall', 0, .16 + (wallTop - .16) / 2, (front + back) / 2,
    W - .48, wallTop - .16, front - back, { uv: 1.8, res: 1.0 });
  b('teal', 0, .40, (front + back) / 2, W - .44, .22, front - back + .04, { uv: 1.5 });
  b('ivory', 0, .54, (front + back) / 2, W - .38, .045, front - back + .08);
  b('ivory', 0, 2.70, (front + back) / 2, W - .36, .08, front - back + .10);

  // Shallow slate-blue hip roof and the original broad overhanging porch roof.
  hipRoof(W, D / 2, -D / 2, eave, H);
  b('navy', 0, 2.76, D / 2 - .055, W, .12, .11);
  b('navy', 0, 2.76, -D / 2 + .055, W, .12, .11);
  for (const x of [-W / 2 + .055, W / 2 - .055]) b('navy', x, 2.76, 0, .11, .12, D);
  b('sage', 0, 2.55, 3.02, W - .30, .14, 1.92);
  b('ivory', 0, 2.46, 3.03, W - .45, .035, 1.78);
  b('teal', 0, 2.44, 3.98, W - .36, .15, .075);
  for (const x of [-4.76, 4.76]) {
    b('wood', x, 1.38, 3.77, .13, 2.18, .13, { uv: 1 });
    b('concrete', x, .13, 3.77, .24, .16, .24);
    b('wood', x, 2.38, 3.48, .13, .12, .62, { uv: 1 });
  }

  // Front hall glazing. Opaque panes are dressed with illustrated waiting-room views.
  function frontWindow(x, width, region, y = 1.52, height = 1.18) {
    const z = front + .045;
    b('charcoal', x, y, z, width + .16, height + .16, .07);
    decal(M.glass, x, y, z + .044, width, height, '+z');
    art(region, x, y - .015, z + .051, width - .06, height - .06);
    for (const sx of [-1, 1]) b('ivory', x + sx * (width / 2 + .045), y, z + .075, .075, height + .10, .08);
    for (const yy of [y - height / 2 - .04, y + height / 2 + .04])
      b('ivory', x, yy, z + .075, width + .15, .07, .08);
    b('ivory', x, y, z + .086, .045, height, .045);
    b('concrete', x, y - height / 2 - .12, z + .10, width + .22, .09, .20);
  }
  frontWindow(-3.25, 2.10, 'leftRoom');
  frontWindow(3.16, 2.08, 'rightRoom');

  // Inner glass vestibule door and walls lead out to the catalog's central entrance.
  const innerZ = front + .105;
  b('navy', 0, 1.18, innerZ, 1.72, 2.12, .09);
  b('teal', 0, 1.17, innerZ + .06, 1.55, 2.00, .045);
  for (const x of [-.37, .37]) {
    decal(M.glass, x, 1.54, innerZ + .094, .68, 1.20, '+z');
    b('ivory', x, 1.54, innerZ + .11, .045, 1.22, .035);
    b('steel', x + (x < 0 ? .22 : -.22), 1.18, innerZ + .13, .025, .30, .025);
  }
  b('ivory', 0, 2.14, innerZ + .10, 1.62, .06, .055);
  for (const x of [-.93, .93]) {
    b('navy', x, 1.23, (innerZ + ez) / 2, .07, 2.08, ez - innerZ);
    decal(M.glass, x + Math.sign(x) * .043, 1.27, (innerZ + ez) / 2, 1.42, 1.68, x > 0 ? '+x' : '-x');
    b('ivory', x + Math.sign(x) * .062, 1.27, innerZ + .32, .06, 1.86, .07);
    b('ivory', x + Math.sign(x) * .062, 1.27, ez - .32, .06, 1.86, .07);
    b('concrete', x, .25, (innerZ + ez) / 2, .16, .08, ez - innerZ);
  }

  // Signboard, boarding clock, wall-mounted route board and life-safety panel.
  // The sign is mounted on the street-facing canopy fascia so the roof cannot hide it.
  soft('navy', 0, 2.245, 3.96, 4.65, .41, .12, .025);
  art('sign', 0, 2.245, 4.027, 4.50, .37);
  // Alternating enamel awning stripes continue along the two open ends of the fascia.
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
    const x = side * (2.50 + i * .37);
    b(i % 2 ? 'ivory' : 'mint', x, 2.44, 4.025, .27, .12, .022);
  }
  b('navy', -4.15, 1.55, front + .10, 1.00, 1.36, .09);
  art('board', -4.15, 1.55, front + .152, .91, 1.25);
  b('teal', 4.13, 1.60, front + .10, 1.18, .76, .08);
  art('route', 4.13, 1.60, front + .151, 1.10, .68);
  // House-number-style plate beside the public doorway, mounted on the portal pier.
  art('plate', -1.10, 1.92, 4.155, .48, .27);
  art('safety', 3.13, .70, front + .12, .85, .25);
  tube('navy', -4.55, 2.62, front + .22, .24, .08, 'z', 16);
  tube('ivory', -4.55, 2.62, front + .265, .205, .018, 'z', 16);
  b('navy', -4.55, 2.62, front + .28, .018, .27, .015);
  b('navy', -4.55, 2.62, front + .28, .23, .018, .015);
  for (const [x, color] of [[-3.2, 'butter'], [3.2, 'butter']]) {
    b('navy', x, 2.29, 3.08, .52, .06, .20);
    b(color, x, 2.25, 3.08, .42, .018, .14);
  }

  // The outer automatic sliding doors sit on the specified +Z boarding approach.
  const doorZ = ez - .05;
  b('navy', 0, 1.14, doorZ, 1.78, 2.18, .11);
  for (const x of [-.405, .405]) {
    b('teal', x, 1.14, doorZ + .065, .77, 2.04, .05);
    decal(M.glass, x, 1.55, doorZ + .096, .66, 1.18, '+z');
    b('ivory', x + (x < 0 ? .34 : -.34), 1.14, doorZ + .075, .05, 2.02, .04);
    b('steel', x + (x < 0 ? .20 : -.20), 1.17, doorZ + .08, .025, .34, .025);
  }
  b('ivory', 0, 2.20, doorZ + .035, 1.70, .065, .05);
  b('concrete', 0, .08, ez - .08, 2.14, .16, .14);
  b('concrete', 0, .16, ez - .10, 1.88, .16, .10);
  b('dark', 0, .25, ez - .015, 1.28, .018, .025);
  // Raised yellow tactile guidance bars lead across the sheltered apron to the entrance.
  for (let i = 0; i < 7; i++) {
    const z = 2.52 + i * .20;
    b('butter', 0, .158, z, .46, .012, .038);
  }
  // A small rain canopy and warm vestibule lamp over the entrance.
  b('teal', 0, 2.36, ez - .10, 2.05, .10, .20);
  for (const x of [-.78, .78]) b('steel', x, 2.22, ez - .12, .035, .25, .035);
  b('navy', 0, 2.27, ez - .07, .36, .10, .08);
  b('butter', 0, 2.235, ez - .005, .24, .025, .025);
  art('open', 0, 2.01, doorZ + .11, .66, .20);

  // Covered waiting apron: a bench, departure screen, luggage, bins and planters.
  for (const x of [-3.72, -3.12]) {
    b('navy', x, .27, 3.30, .065, .42, .065);
    b('navy', x, .68, 3.13, .055, .48, .055);
    b('wood', x, .50, 3.30, .065, .38, .065);
  }
  for (const z of [3.16, 3.31, 3.46]) b('wood', -3.42, .49, z, .93, .06, .11, { uv: 1 });
  for (const z of [3.11, 3.24]) b('wood', -3.42, .73, z, .93, .10, .055, { uv: 1 });

  // Freestanding boarding information panel with fixed feet and accessible approach.
  soft('navy', 2.82, 1.28, 3.38, .92, 1.28, .13, .025);
  art('board', 2.82, 1.28, 3.455, .82, 1.16);
  for (const x of [2.53, 3.11]) {
    b('steel', x, .51, 3.38, .055, .62, .065);
    b('navy', x, .20, 3.38, .20, .055, .30);
  }
  // Carry-on suitcase parked beside the bench, its wheels touching the paving.
  soft('peach', -2.20, .48, 3.25, .40, .57, .30, .035);
  b('steel', -2.20, .79, 3.25, .25, .025, .025);
  for (const x of [-2.32, -2.08]) tube('dark', x, .17, 3.25, .055, .06, 'x', 8);
  for (const x of [3.73, 4.20]) {
    soft(x < 4 ? 'teal' : 'mint', x, .34, 3.18, .36, .57, .35, .025);
    b('dark', x, .635, 3.18, .38, .055, .37);
    b('white', x, .40, 3.37, .18, .15, .025);
  }
  // Ceramic pots and leafy silhouettes at the two porch corners.
  for (const [x, pot] of [[-4.38, 'clay'], [4.42, 'clay']]) {
    tube(pot, x, .16, 3.34, .16, .30, 'y', 10);
    tube('ivory', x, .315, 3.34, .17, .035, 'y', 10);
    tube('dark', x, .335, 3.34, .12, .02, 'y', 8);
    tube('wood', x, .57, 3.34, .025, .46, 'y', 8);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const lx = x + Math.cos(a) * .11, ly = .64 + (i % 3) * .045, lz = 3.34 + Math.sin(a) * .09;
      const leaf = b(i % 2 ? 'mint' : 'sage', lx, ly, lz, .20, .065, .10);
      // Deliberately low, leaf-like splay: each tip remains within the canopy.
      transform(leaf, { rotY: i * 72, rotZ: i % 2 ? -16 : 16, about: [lx, ly, lz] });
    }
  }

  // Side and rear framed panes make the compact hall read as an occupied terminal.
  function sideWindow(side, z, width = 1.2, y = 1.56, height = .95) {
    const x = side * (W / 2 - .24), face = x + side * .04;
    b('charcoal', x, y, z, .08, height + .14, width + .14);
    decal(M.glass, face, y, z, height, width, side > 0 ? '+x' : '-x');
    for (const dz of [-1, 1]) b('ivory', face + side * .025, y, z + dz * (width / 2 + .035), .07, height + .08, .06);
    for (const yy of [y - height / 2 - .035, y + height / 2 + .035])
      b('ivory', face + side * .025, yy, z, .07, .06, width + .13);
    b('ivory', face + side * .045, y, z, .045, height, .05);
    b('concrete', face + side * .04, y - height / 2 - .10, z, .14, .07, width + .19);
  }
  for (const z of [-2.76, -.72, 1.25]) {
    sideWindow(-1, z);
    sideWindow(1, z);
  }
  for (const x of [-3.2, -.95, 1.35]) {
    b('charcoal', x, 1.55, back - .035, 1.38, 1.02, .07);
    decal(M.glass, x, 1.55, back - .078, 1.24, .88, '-z');
    for (const dx of [-.66, 0, .66]) b('ivory', x + dx, 1.55, back - .105, .045, .98, .055);
    b('concrete', x, .93, back - .09, 1.48, .08, .19);
  }

  // Staff service door on the back, AC condenser, downpipes, roof vents and tank.
  b('navy', 2.70, 1.12, back - .05, 1.02, 2.00, .09);
  b('teal', 2.70, 1.10, back - .105, .86, 1.86, .045);
  decal(M.glass, 2.70, 1.57, back - .132, .54, .70, '-z');
  b('steel', 2.98, 1.08, back - .15, .025, .24, .025);
  art('service', 2.70, 2.20, back - .11, .76, .20, '-z');
  for (const x of [-W / 2 + .24, W / 2 - .24]) {
    tube('steel', x, 1.49, back + .30, .038, 2.53, 'y', 8);
    tube('steel', x, .095, back + .53, .035, .42, 'z', 8);
    for (const y of [.42, 1.40, 2.42]) b('navy', x, y, back + .30, .10, .045, .13);
  }
  // Compact fan condenser mounted on the right rear corner, with readable grille slats.
  b('steel', 4.88, 1.00, -1.36, .16, .62, .82);
  soft('ivory', 4.97, 1.02, -1.36, .16, .53, .72, .025);
  tube('navy', 5.065, 1.02, -1.36, .18, .022, 'x', 10);
  tube('steel', 5.081, 1.02, -1.36, .055, .025, 'x', 8);
  for (const z of [-1.61, -1.48, -1.24, -1.11]) b('steel', 5.08, 1.02, z, .025, .025, .04);
  for (const x of [-2.45, 2.45]) {
    const roofY = eave + (H - eave) * (1 - Math.abs(x) / (W / 2));
    b('steel', x, roofY + .008, -2.12, .40, .025, .36);
    tube('steel', x, roofY + .065, -2.12, .085, .11, 'y', 10);
    tube('navy', x, roofY + .125, -2.12, .13, .025, 'y', 10);
    tube('steel', x, roofY + .15, -2.12, .15, .025, 'y', 10);
  }
  const tankX = -2.7, tankZ = -2.62;
  const tankBase = eave + (H - eave) * (1 - Math.abs(tankZ) / (D / 2)) - .24;
  b('navy', tankX, tankBase + .07, tankZ, .48, .14, .50);
  soft('sky', tankX, tankBase + .22, tankZ, .52, .25, .54, .055);
  b('steel', tankX, tankBase + .355, tankZ, .48, .025, .50);
  tube('steel', tankX + .16, tankBase + .35, tankZ, .025, .07, 'y', 8);

  // No ornamental piece rises above the source's 3.23 m roof crest.
  return {
    materials: [
      { name: 'Warm ivory terminal render', texture: 0 },
      { name: 'Blue slate hip roof', texture: 1 },
      { name: 'Speckled concrete, sills and steps', texture: 2 },
      { name: 'Opaque sky-reflecting glazing', texture: 3 },
      { name: 'Korean ferry signage and waiting-room scenes', texture: 4 },
      { name: 'Oak bench grain', texture: 5 },
      ...['ivory', 'mint', 'teal', 'navy', 'charcoal', 'steel', 'wood', 'clay', 'sage', 'butter', 'white', 'dark', 'peach', 'sky']
        .map(name => ({ name: `${name} enamel`, color: solid(name) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 27 }),
      await roofTexture(P.navy, { size: 256, rows: 5, seed: 37 }),
      await concreteTexture(P.warmGrey, { size: 128, joint: .7, seed: 47 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 57, size: 128 }),
      await signs(),
      await woodTexture('oak', { size: 128, marks: false }),
    ],
    bake: { rays: 48, far: 1.1, strength: .43 },
  };
}
