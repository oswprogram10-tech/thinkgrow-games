// Domestic terminal A: keep the original single hall, shallow hip roof, covered
// forecourt and raised mint roof fin. Navigation anchor is 15 cm beyond the
// +z footprint: the threshold stays at the front edge, facing that anchor.
import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, concreteTexture,
  glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, roof: 1, paving: 2, glass: 3, oak: 4, atlas: 5,
  ivory: 6, mint: 7, teal: 8, navy: 9, steel: 10, sage: 11,
  clay: 12, dark: 13, butter: 14, peach: 15 };
const rgb = name => `rgb(${P[name].join(',')})`;
const solid = name => [...P[name].map(v => v / 255), 1];
const cheapRound = { seg: 1, res: 20 };
const REGIONS = {
  main: [0, 0, 512, 86], room: [0, 96, 256, 240],
  info: [272, 96, 384, 272], enter: [392, 96, 512, 140],
  number: [392, 148, 472, 204], exit: [392, 212, 512, 254],
  roof: [0, 280, 352, 352], flight: [0, 368, 256, 512],
  service: [272, 368, 512, 424], recycle: [272, 440, 392, 504],
  rest: [400, 280, 512, 352],
};

function graphic(region, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing);
  const [x0, y0, x1, y1] = REGIONS[region];
  const u0 = x0 / 512, u1 = x1 / 512, v0 = y0 / 512, v1 = y1 / 512;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

// Four actual roof planes, rather than a box or a different roof silhouette.
function hipRoof() {
  const L = -5.76, R = 5.76, F = 2.51, B = -4.26, E = 2.80;
  const a = [L, E, F], b = [R, E, F], c = [R, E, B], d = [L, E, B];
  const l = [-2.88, 3.23, -.875], r = [2.88, 3.23, -.875];
  for (const face of [[a, b, r, l], [b, c, r], [c, d, l, r], [d, a, l]]) {
    const u = face[1].map((v, i) => v - face[0][i]);
    const v = face[2].map((v, i) => v - face[0][i]);
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n); n = n.map(v => v / len);
    const positions = face.flat();
    const part = { material: M.roof, positions,
      normals: face.flatMap(() => n), uvs: face.flatMap(p => [p[0] / 2.4, p[2] / 2.4]),
      indices: face.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2],
      box: { min: [0, 1, 2].map(i => Math.min(...face.map(p => p[i]))),
        max: [0, 1, 2].map(i => Math.max(...face.map(p => p[i]))) } };
    allParts().push(part);
  }
}

function window(x, z, w, { facing = '+z', y = 1.52, h = 1.35, room = true } = {}) {
  const side = facing.endsWith('x'), sign = facing[0] === '-' ? -1 : 1;
  const coord = (u, v, out) => side ? [x + out * sign, y + v, z - u * sign] : [x + u * sign, y + v, z + out * sign];
  const block = (mat, u, v, out, ww, hh, dd) => {
    const [cx, cy, cz] = coord(u, v, out);
    box(mat, cx, cy, cz, side ? dd : ww, hh, side ? ww : dd);
  };
  block(M.navy, 0, 0, .024, w + .15, h + .15, .085);
  const glassAt = coord(0, 0, .071);
  decal(M.glass, ...glassAt, w, h, facing);
  if (room) {
    const at = coord(0, -.12, .074);
    graphic('room', ...at, w - .08, h * .61, facing);
  }
  for (const u of [-w / 2, 0, w / 2]) block(M.ivory, u, 0, .093, .055, h + .07, .055);
  for (const v of [-h / 2, h / 2]) block(M.ivory, 0, v, .093, w + .10, .055, .055);
  block(M.ivory, 0, .20, .10, w, .04, .045);
  block(M.paving, 0, -h / 2 - .075, .09, w + .24, .09, .23);
}

function bench(x, z, width = 1.90) {
  for (const sx of [-1, 1]) {
    box(M.navy, x + sx * width * .36, .28, z, .075, .42, .40);
    box(M.navy, x + sx * width * .36, .69, z - .18, .055, .50, .055);
  }
  for (const dz of [-.16, 0, .16]) box(M.oak, x, .52, z + dz, width, .07, .13, { uv: 1 });
  for (const yy of [.74, .90]) box(M.oak, x, yy, z - .18, width, .115, .065, { uv: 1 });
}

function planter(x, z) {
  roundedBox(M.clay, x, .28, z, .57, .36, .57, .045, cheapRound);
  box(M.dark, x, .462, z, .45, .012, .45);
  cylinder(M.oak, x, .70, z, .035, .48, { seg: 8, res: 1 });
  for (const [dx, yy, dz, rad] of [[0, .96, 0, .27], [-.14, .84, .10, .20], [.14, .85, -.08, .22]]) {
    roundedBox(M.sage, x + dx, yy, z + dz, rad * 2, rad * 1.65, rad * 1.8, rad * .62, cheapRound);
  }
}

async function signage() {
  const n = rgb('navy'), i = rgb('ivory'), t = rgb('teal'), m = rgb('mint');
  const text = (x, y, s, value, fill = n, extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" ${extra}>${value}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${i}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif">
      <rect width="512" height="86" rx="8" fill="${n}"/>
      <path d="M17 43 40 38 54 15 63 15 57 37 79 40 84 31 90 31 88 46 84 60 78 60 76 49 54 48 60 71 51 71 38 49 17 47Z" fill="${m}"/>
      ${text(100, 49, 40, '국내선 여객터미널', i)}
      ${text(103, 73, 13, 'DOMESTIC TERMINAL     ·     A', m, 'letter-spacing="2"')}
      <svg x="0" y="96" width="256" height="144" viewBox="0 0 256 144">
        <rect width="256" height="144" fill="${rgb('sky')}"/>
        <path d="M0 94H256V144H0Z" fill="${rgb('sand')}"/>
        <path d="M0 20H256M0 34H256" stroke="${i}" stroke-width="3"/>
        <rect x="15" y="42" width="78" height="27" rx="2" fill="${n}"/>
        ${text(23, 61, 12, '탑승 안내', i)}
        <rect x="109" y="72" width="125" height="29" rx="3" fill="${rgb('cream')}"/>
        <rect x="119" y="61" width="18" height="16" fill="${n}"/>
        <path d="M34 100V130M79 100V130M143 100V130M188 100V130" stroke="${n}" stroke-width="5"/>
        <path d="M20 112H92M129 112H201" stroke="${n}" stroke-width="6"/>
        <rect x="23" y="88" width="28" height="23" rx="5" fill="${t}"/>
        <rect x="59" y="88" width="28" height="23" rx="5" fill="${t}"/>
        <rect x="131" y="88" width="28" height="23" rx="5" fill="${t}"/>
        <rect x="167" y="88" width="28" height="23" rx="5" fill="${t}"/>
        <rect x="215" y="103" width="20" height="28" rx="4" fill="${rgb('peach')}"/>
        <path d="M220 102V95H230V102" stroke="${n}" stroke-width="3" fill="none"/>
        <path d="M5 0 51 0 117 144H92ZM130 0H141L208 144H198Z" fill="${i}" opacity=".18"/>
      </svg>
      <rect x="272" y="96" width="112" height="176" rx="4" fill="${n}"/>
      ${text(284, 119, 17, '출발 안내', i)}
      ${text(283, 137, 9, 'DEPARTURES', m)}
      <path d="M282 145H374" stroke="${m}"/>
      ${text(284, 168, 13, '서울   09:20', i)}
      ${text(284, 191, 13, '제주   10:10', i)}
      ${text(284, 214, 13, '부산   11:30', i)}
      <rect x="282" y="230" width="92" height="28" fill="${m}"/>
      ${text(289, 249, 13, '탑승구 01 →')}
      <rect x="392" y="96" width="120" height="44" fill="${m}"/>
      ${text(452, 125, 23, '들어가는 곳', n, 'text-anchor="middle"')}
      <rect x="392" y="148" width="80" height="56" rx="5" fill="${n}"/>
      ${text(432, 185, 27, '10-1', i, 'text-anchor="middle"')}
      <rect x="392" y="212" width="120" height="42" fill="${rgb('butter')}"/>
      ${text(452, 239, 22, '나오는 곳', n, 'text-anchor="middle"')}
      <rect x="0" y="280" width="352" height="72" fill="${m}"/>
      ${text(176, 326, 35, '✈  국내선  A', n, 'text-anchor="middle"')}
      <rect x="400" y="280" width="112" height="72" fill="${i}"/>
      ${text(456, 323, 24, '대합실', n, 'text-anchor="middle"')}
      <rect x="0" y="368" width="256" height="144" fill="${rgb('cream')}"/>
      ${text(128, 398, 21, '우리 동네 하늘여행', n, 'text-anchor="middle"')}
      <path d="M20 469Q128 407 236 469" fill="none" stroke="${t}" stroke-width="3" stroke-dasharray="6 5"/>
      <path d="m108 445 23-7 14-19 8 1-7 21 18 3 8-7 5 2-4 13-8 12-5-2 1-9-20-2 4 20-8-1-12-22-18-1Z" fill="${n}"/>
      ${text(128, 498, 14, '서울 · 제주 · 부산', n, 'text-anchor="middle"')}
      <rect x="272" y="368" width="240" height="56" fill="${rgb('cream')}"/>
      ${text(392, 405, 24, '관계자 외 출입금지', n, 'text-anchor="middle"')}
      <rect x="272" y="440" width="120" height="64" fill="${m}"/>
      ${text(332, 465, 18, '분리수거', n, 'text-anchor="middle"')}
      ${text(332, 491, 18, '종이 · 병', n, 'text-anchor="middle"')}
    </g>
  </svg>`;
  return drawing(svg, 512, 512);
}

export default async function make(row) {
  // Original body bounds: x ±5.51, z -4.01..2.26, y .18..2.78.
  box(M.paving, 0, .09, -.875, 11.17, .18, 6.42, { uv: 1.5 });
  box(M.wall, 0, 1.48, -.875, 11.02, 2.60, 6.27, { uv: 2, res: 1.1 });
  box(M.paving, 0, .09, 3.315, row.w, .18, 1.99, { uv: 1.2 });
  for (const x of [-4, -2, 2, 4]) box(M.ivory, x, .183, 3.30, .018, .007, 1.93);
  box(M.sage, 0, .38, 2.29, 11.04, .36, .07);
  for (const x of [-5.47, 5.47]) box(M.ivory, x, 1.49, 2.30, .12, 2.60, .11);
  hipRoof();
  for (const z of [-4.26, 2.51]) box(M.navy, 0, 2.79, z, 11.52, .12, .10);
  for (const x of [-5.76, 5.76]) box(M.navy, x, 2.79, -.875, .10, .12, 6.77);
  box(M.navy, 0, 3.235, -.875, 5.82, .035, .10);

  // Full original forecourt canopy and its timber posts.
  roundedBox(M.sage, 0, 2.455, 3.31, row.w, .15, 2.00, .055, cheapRound);
  box(M.ivory, 0, 2.365, 3.31, 11.86, .035, 1.88);
  for (const x of [-5.89, 5.89]) {
    box(M.oak, x, 1.27, 4.16, .12, 2.18, .12, { uv: 1.2 });
    box(M.paving, x, .265, 4.16, .22, .17, .22);
    box(M.oak, x, 2.28, 3.94, .12, .12, .54);
  }
  // Raised mint roof marker occupies the original vertical roof-fin position.
  roundedBox(M.mint, 3.637, 3.175, -2.129, .18, .85, 3.448, .025, cheapRound);
  box(M.teal, 3.637, 3.585, -2.129, .20, .03, 3.448);
  graphic('roof', 3.734, 3.35, -2.129, 2.98, .43, '+x');
  graphic('roof', 3.540, 3.35, -2.129, 2.98, .43, '-x');

  for (const x of [-4.16, -2.18, 2.18, 4.16]) window(x, 2.26, 1.45);
  for (const z of [-2.85, -.85, 1.10]) {
    window(5.51, z, 1.35, { facing: '+x' });
    window(-5.51, z, 1.35, { facing: '-x' });
  }
  for (const x of [-4.15, -1.95, .25]) window(x, -4.01, 1.60, { facing: '-z', h: 1.15, y: 1.66 });

  // Projecting glazed entrance pavilion: central, front facing and within size.
  const doorX = row.entrance?.x ?? 0;
  box(M.navy, doorX, 1.29, 3.25, 2.08, 2.22, 1.85);
  for (const sx of [-1, 1]) {
    const sideX = doorX + sx * 1.046;
    decal(M.glass, sideX, 1.31, 3.30, 1.64, 1.92, sx > 0 ? '+x' : '-x');
    for (const z of [2.50, 3.30, 4.10]) box(M.ivory, sideX + sx * .013, 1.30, z, .065, 2.08, .055);
    box(M.ivory, sideX + sx * .012, .28, 3.30, .065, .09, 1.69);
    box(M.ivory, sideX + sx * .012, 2.29, 3.30, .065, .09, 1.69);
  }
  box(M.ivory, doorX, 1.26, 4.18, 2.16, 2.16, .10);
  box(M.navy, doorX, 1.28, 4.239, 1.91, 1.98, .025);
  for (const sx of [-1, 1]) {
    decal(M.glass, doorX + sx * .46, 1.30, 4.258, .84, 1.85, '+z');
    box(M.ivory, doorX + sx * .93, 1.29, 4.277, .055, 2.01, .045);
    box(M.steel, doorX + sx * .25, 1.21, 4.294, .32, .055, .032);
  }
  box(M.ivory, doorX, 1.29, 4.277, .06, 2.01, .045);
  for (const y of [.30, 2.275]) box(M.ivory, doorX, y, 4.277, 1.92, .065, .045);
  box(M.paving, doorX, .14, 4.105, 2.25, .28, .23);
  box(M.paving, doorX, .115, 4.20, 2.48, .23, .22);
  for (const dx of [-.30, -.18, -.06, .06, .18, .30]) for (const z of [4.245, 4.285]) {
    box(M.butter, doorX + dx, .234, z, .045, .008, .028);
  }
  graphic('enter', doorX, 2.13, 4.303, 1.20, .30);
  for (const x of [-1.01, 1.01]) {
    box(M.navy, x, 2.12, 4.16, .16, .31, .12);
    box(M.butter, x, 2.12, 4.23, .11, .20, .035);
  }

  roundedBox(M.navy, 0, 2.83, 4.208, 5.86, .66, .15, .045, cheapRound);
  graphic('main', 0, 2.83, 4.287, 5.72, .62);
  graphic('number', -.65, 1.75, 4.264, .34, .24);
  // A sheltered terminal clock, with a visible bracket down to the canopy.
  box(M.navy, -4.47, 2.53, 4.22, .07, .30, .09);
  cylinder(M.navy, -4.47, 2.78, 4.25, .26, .07, { axis: 'z', seg: 16, res: 1 });
  cylinder(M.ivory, -4.47, 2.78, 4.29, .222, .018, { axis: 'z', seg: 16, res: 1 });
  box(M.navy, -4.47, 2.845, 4.304, .025, .15, .010);
  box(M.navy, -4.413, 2.78, 4.304, .14, .025, .010);
  for (const [dx, dy] of [[0, .18], [0, -.18], [-.18, 0], [.18, 0]]) {
    box(M.navy, -4.47 + dx, 2.78 + dy, 4.302, .025, .025, .010);
  }
  // These two canopy lamps are attached, not free-floating luminous geometry.
  for (const x of [-3.50, 3.50]) {
    box(M.navy, x, 2.33, 3.38, .62, .06, .20);
    box(M.butter, x, 2.292, 3.38, .52, .018, .14);
  }

  bench(-3.46, 3.39);
  // A generic carry-on: wheels meet the porch and the handle is telescopic.
  for (const x of [-2.32, -2.02]) {
    cylinder(M.dark, x, .245, 3.45, .065, .07, { axis: 'x', seg: 8, res: 1 });
  }
  roundedBox(M.peach, -2.17, .585, 3.45, .46, .60, .30, .055, cheapRound);
  for (const x of [-2.29, -2.05]) {
    box(M.steel, x, .95, 3.40, .025, .44, .025);
    box(M.ivory, x, .585, 3.606, .023, .48, .018);
  }
  box(M.navy, -2.17, 1.17, 3.40, .28, .055, .05);
  box(M.ivory, -2.17, .72, 3.612, .10, .07, .015);
  planter(-5.15, 3.44); planter(5.15, 3.44);
  // Freestanding departure board on two fixed feet, sheltered by the canopy.
  roundedBox(M.navy, 2.18, 1.41, 3.48, .84, 1.32, .12, .035, cheapRound);
  graphic('info', 2.18, 1.41, 3.546, .77, 1.20);
  for (const x of [1.94, 2.42]) {
    box(M.navy, x, .51, 3.48, .055, .66, .075);
    box(M.navy, x, .21, 3.48, .20, .06, .34);
  }
  for (const [x, mat] of [[3.35, M.teal], [3.85, M.navy]]) {
    roundedBox(mat, x, .53, 3.52, .40, .70, .42, .04, cheapRound);
    box(M.dark, x, .83, 3.738, .26, .075, .012);
    graphic('recycle', x, .58, 3.738, .30, .16);
  }
  box(M.ivory, -4.16, 1.62, 2.36, 1.09, .72, .06);
  graphic('flight', -4.16, 1.62, 2.394, 1.01, .57);

  // Rear service door, outdoor AC, pipework and roof ventilators.
  box(M.navy, 2.15, 1.16, -4.045, 1.03, 1.96, .07);
  box(M.teal, 2.15, 1.14, -4.086, .86, 1.80, .02);
  box(M.steel, 1.87, 1.10, -4.105, .035, .25, .035);
  graphic('service', 2.15, 1.72, -4.105, .78, .18, '-z');
  for (const x of [3.60, 4.72]) {
    for (const dx of [-.33, .33]) box(M.navy, x + dx, .40, -4.15, .06, .10, .30);
    roundedBox(M.ivory, x, .72, -4.13, .90, .55, .34, .045, cheapRound);
    cylinder(M.navy, x - .12, .73, -4.292, .19, .015, { axis: 'z', seg: 12, res: 1 });
    cylinder(M.steel, x - .12, .73, -4.300, .065, .02, { axis: 'z', seg: 8, res: 1 });
    for (const dy of [-.12, -.04, .04, .12]) box(M.steel, x + .27, .73 + dy, -4.300, .18, .025, .016);
  }
  for (const x of [-5.60, 5.60]) {
    cylinder(M.steel, x, 1.47, -4.14, .043, 2.58, { seg: 8, res: 1 });
    for (const y of [.48, 1.52, 2.50]) box(M.navy, x, y, -4.10, .11, .06, .14);
    box(M.steel, x, 2.73, -4.17, .09, .10, .23);
  }
  for (const x of [-3.84, -2.63]) {
    box(M.navy, x, 3.145, -2.45, .65, .25, .58);
    roundedBox(M.steel, x, 3.29, -2.45, .79, .09, .71, .025, cheapRound);
    for (const y of [3.10, 3.17]) box(M.steel, x, y, -2.147, .58, .025, .025);
  }
  return {
    materials: [
      { name: 'Cream mineral render', texture: 0 },
      { name: 'Slate-blue hip roof', texture: 1 },
      { name: 'Pale concrete paving and sills', texture: 2 },
      { name: 'Opaque sky-reflecting glass', texture: 3 },
      { name: 'Natural oak posts and seating', texture: 4 },
      { name: 'Korean signs and waiting-room illustrations', texture: 5 },
      ...['ivory', 'mint', 'teal', 'navy', 'steel', 'sage', 'clay', 'charcoal', 'butter', 'peach'].map(name => ({ name, color: solid(name) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await roofTexture(P.navy, { size: 256, rows: 7 }),
      await concreteTexture(P.sand, { size: 128, joint: .8 }),
      await glassTexture({ tint: P.sky, size: 128 }),
      await woodTexture('oak', { size: 128, marks: false }),
      await signage(),
    ],
    bake: { rays: 48, far: .9, strength: .38 },
  };
}
