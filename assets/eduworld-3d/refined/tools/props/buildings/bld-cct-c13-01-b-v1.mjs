// 보송 세탁소: retain the original two-storey block, wraparound canopy,
// three front upper windows, flat terrace and off-centre gabled rooftop room.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = name => [...PALETTE[name].map(c => c / 255), 1];
const ink = name => `rgb(${PALETTE[name].join(',')})`;
const MAT = { wall: 0, brick: 1, roof: 2, glass: 3, art: 4, wood: 5,
  ivory: 6, teal: 7, clay: 8, peach: 9, metal: 10, dark: 11,
  mint: 12, sage: 13, butter: 14, brass: 15, concrete: 16, navy: 17 };

function atlasFace(x, y, z, w, h, region, facing = '+z') {
  const p = decal(MAT.art, x, y, z, w, h, facing);
  const [u, v, rw, rh] = region;
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 512);
  return p;
}

function beam(mat, a, b, width = 0.035) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]);
  const length = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, width, length, width);
  transform(p, { rotZ: -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI,
    rotX: Math.atan2(dz, dy) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function frontWindow(x, y, z, w, h, region = null, facing = '+z') {
  const side = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const panel = (mat, u, v, outward, pw, ph, pd) => side
    ? box(mat, x + sign * outward, y + v, z - sign * u, pd, ph, pw)
    : box(mat, x + sign * u, y + v, z + sign * outward, pw, ph, pd);
  panel(MAT.teal, 0, 0, 0.018, w + 0.13, h + 0.13, 0.055);
  if (region) atlasFace(x + (side ? sign * 0.052 : 0), y,
    z + (side ? 0 : sign * 0.052), w, h, region, facing);
  else decal(MAT.glass, x + (side ? sign * 0.052 : 0), y,
    z + (side ? 0 : sign * 0.052), w, h, facing);
  for (const s of [-1, 1]) {
    panel(MAT.ivory, s * (w / 2 + 0.025), 0, 0.066, 0.055, h + 0.13, 0.06);
    panel(MAT.ivory, 0, s * (h / 2 + 0.025), 0.066, w + 0.13, 0.055, 0.06);
  }
  panel(MAT.ivory, 0, 0, 0.072, 0.038, h, 0.045);
  if (!region) panel(MAT.ivory, 0, -0.06, 0.073, w, 0.033, 0.045);
  panel(MAT.ivory, 0, -h / 2 - 0.085, 0.087, w + 0.27, 0.08, 0.20);
}

function pot(x, z, size = 0.32, base = 0) {
  cylinder(MAT.clay, x, base + size * 0.43, z, size * 0.42, size * 0.86, { seg: 8, res: 10 });
  cylinder(MAT.peach, x, base + size * 0.84, z, size * 0.47, size * 0.12, { seg: 8, res: 10 });
  cylinder(MAT.dark, x, base + size * 0.90, z, size * 0.36, 0.015, { seg: 8, res: 10 });
  for (let n = 0; n < 5; n++) {
    const a = n * 2.4, px = x + Math.cos(a) * size * 0.24, pz = z + Math.sin(a) * size * 0.24;
    beam(MAT.sage, [x, base + size * 0.88, z], [px, base + size * (1.75 - n * 0.07), pz], 0.025);
    transform(box(n % 2 ? MAT.sage : MAT.mint, px, base + size * (1.55 - n * 0.07), pz,
      size * 0.26, size * 0.46, size * 0.13), { rotZ: n % 2 ? 27 : -28, about: [px, base + size * (1.55 - n * 0.07), pz] });
  }
}

async function laundryAtlas() {
  const c = ink;
  const shirt = (x, y, color) => `<path d="M${x-12} ${y}l-19 9-12 25 17 9 7-13v54h47v-54l7 13 17-9-12-25-20-9q-15 19-32 0z" fill="${c(color)}" stroke="${c('ivory')}" stroke-width="2"/>`;
  const washer = (x, y) => `<rect x="${x}" y="${y}" width="94" height="107" rx="7" fill="${c('ivory')}" stroke="${c('steel')}" stroke-width="4"/><rect x="${x+6}" y="${y+7}" width="82" height="18" rx="3" fill="${c('mint')}"/><circle cx="${x+76}" cy="${y+16}" r="5" fill="${c('teal')}"/><circle cx="${x+47}" cy="${y+64}" r="32" fill="${c('steel')}"/><circle cx="${x+47}" cy="${y+64}" r="25" fill="${c('navy')}"/><path d="M${x+26} ${y+69}q14-21 42-4v15q-25 15-42-1z" fill="${c('sky')}"/><path d="M${x+32} ${y+47}l20-8" stroke="${c('white')}" stroke-width="5" stroke-linecap="round"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c('cream')}"/>
    <rect x="2" y="2" width="508" height="108" rx="10" fill="${c('teal')}"/>
    <rect x="9" y="9" width="494" height="94" rx="6" fill="none" stroke="${c('ivory')}" stroke-width="3"/>
    <path d="M35 55q0-13 12-13t8 18l-26 16h61L61 58" fill="none" stroke="${c('ivory')}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="296" y="70" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="57" font-weight="bold" fill="${c('ivory')}">보송 세탁소</text>
    <text x="298" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${c('cream')}">드라이클리닝 · 수선 · 이불</text>
    <rect x="0" y="128" width="256" height="224" fill="${c('navy')}"/>
    <rect x="8" y="137" width="240" height="31" fill="${c('butter')}"/>
    <rect x="17" y="178" width="222" height="5" fill="${c('brass')}"/>
    <path d="M43 193l17-9 18 9m43 0 17-9 18 9m35 0 17-9 18 9" fill="none" stroke="${c('steel')}" stroke-width="3"/>
    ${shirt(46, 194, 'peach')}${shirt(124, 194, 'mint')}${shirt(194, 194, 'lilac')}
    <rect x="13" y="301" width="230" height="10" fill="${c('sand')}"/>
    <rect x="13" y="337" width="230" height="10" fill="${c('sand')}"/>
    <path d="M27 291h55m-55-9h55m12 9h55m-55-9h55m15 9h55m-55-9h55M30 326h59m15 0h55m15 0h49" stroke="${c('cream')}" stroke-width="8"/>
    <path d="M4 278L151 131h38L4 315M171 350l80-80v19l-60 61" fill="${c('white')}" opacity=".12"/>
    <rect x="256" y="128" width="256" height="224" fill="${c('navy')}"/>
    <rect x="265" y="138" width="238" height="29" fill="${c('butter')}"/>
    <rect x="269" y="183" width="230" height="8" fill="${c('sand')}"/>
    <path d="M281 176h57m13 0h60m15 0h56" stroke="${c('mint')}" stroke-width="12"/>
    ${washer(275, 222)}${washer(391, 222)}
    <path d="M259 273l141-141h37L259 310M446 351l65-65v19l-45 46" fill="${c('white')}" opacity=".13"/>
    <rect x="1" y="369" width="158" height="62" rx="5" fill="${c('butter')}"/>
    <text x="80" y="411" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" font-weight="bold" fill="${c('navy')}">영업중</text>
    <rect x="162" y="369" width="92" height="62" rx="5" fill="${c('navy')}"/>
    <text x="208" y="410" text-anchor="middle" font-family="sans-serif" font-size="34" fill="${c('ivory')}">13-2</text>
    <rect x="258" y="369" width="252" height="62" rx="5" fill="${c('ivory')}"/>
    <text x="384" y="410" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="${c('teal')}">세탁 · 수선</text>
    <rect x="1" y="449" width="254" height="62" fill="${c('teal')}"/>
    <text x="128" y="491" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="${c('ivory')}">보송 세탁</text>
    <rect x="258" y="449" width="252" height="62" fill="${c('cream')}"/>
    <text x="384" y="490" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="${c('navy')}">운동화 · 이불</text>
  </svg>`;
  return drawing(svg, 512, 512);
}

export default async function make(row) {
  const { h: H } = row;
  const cx = -0.1375, front = 1.17835, back = -2.25335;
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  const simpleRound = { seg: 1, res: 10 };

  // Original envelope and parapet: the asymmetrical side canopy sets the right bound.
  box(MAT.concrete, cx, 0.09, -0.5375, 6.31, 0.18, 3.5817);
  box(MAT.wall, cx, 2.155, -0.5375, 6.16, 3.95, 3.4317, { uv: 2.6, res: 0.85 });
  box(MAT.brick, cx, 0.34, -0.534, 6.19, 0.32, 3.47, { uv: 2.2 });
  box(MAT.ivory, cx, 0.53, -0.534, 6.23, 0.065, 3.50);
  box(MAT.navy, cx, 4.15, -0.5375, 6.61, 0.10, 3.8317);
  // Flat waterproof terrace; pitched tiles belong only on the rooftop room.
  for (const z of [-1.68, -0.38, 0.91]) box(MAT.metal, cx, 4.201, z, 6.45, 0.002, 0.012);
  for (const x of [-3.4175, 3.1425]) {
    box(MAT.wall, x, 4.27, -0.5375, 0.10, 0.28, 3.8317);
    box(MAT.ivory, x, 4.405, -0.5375, 0.10, 0.03, 3.8317);
  }
  for (const z of [-2.45335, 1.37835]) {
    box(MAT.wall, cx, 4.27, z, 6.56, 0.28, 0.10);
    box(MAT.ivory, cx, 4.405, z, 6.56, 0.03, 0.10);
  }
  for (const x of [-3.17, 2.895]) box(MAT.ivory, x, 2.11, front + 0.025, 0.095, 3.83, 0.065);

  // Gabled rooftop room, kept at the original back-left position and height.
  box(MAT.ivory, -1.6775, 4.23, -1.22385, 2.3676, 0.16, 2.0375);
  box(MAT.wall, -1.6775, 4.60, -1.22385, 2.2176, 0.70, 1.8875, { uv: 2 });
  prism(MAT.roof, MAT.wall, -1.6775, 4.95, -1.22385, 2.6176, 2.2875,
    H - 4.975, { ridge: 'x', slab: 0.05, uv: 1.55, res: 10 });
  roundedBox(MAT.navy, -1.6775, H - 0.028, -1.22385, 2.67, 0.056, 0.10, 0.025, simpleRound);
  frontWindow(-1.68, 4.60, -0.2801, 0.70, 0.38);

  // Front and right return awnings retain the original broad, low porch.
  const slope = 4 * Math.PI / 180;
  const canopyDepth = 2 * (row.d / 2 - 1.82835 - 0.0325 * Math.sin(slope)) / Math.cos(slope);
  const canopy = box(MAT.clay, cx, 2.235, 1.82835, 6.61, 0.065, canopyDepth);
  transform(canopy, { rotX: 4, about: [cx, 2.235, 1.82835] });
  for (let i = 0; i < 17; i++) {
    const x = -3.30 + i * 0.39;
    const stripe = box(MAT.ivory, x, 2.270, 1.82835, 0.12, 0.005, 1.32);
    transform(stripe, { rotX: 4, about: [cx, 2.235, 1.82835] });
  }
  box(MAT.clay, cx, 2.145, 2.46335, 6.61, 0.15, 0.08);
  box(MAT.peach, cx, 2.067, 2.46185, 6.61, 0.022, 0.083);
  box(MAT.clay, 3.1425, 2.23, 0.0375, 0.65, 0.10, 4.8317);
  box(MAT.peach, 3.4375, 2.17, 0.0375, 0.06, 0.10, 4.8317);
  for (const [x, z] of [[-3.3425, 2.40335], [3.0675, 2.40335], [3.36, -2.23]]) {
    box(MAT.teal, x, 1.09, z, 0.085, 2.18, 0.085);
    box(MAT.ivory, x, 0.10, z, 0.13, 0.20, 0.13);
    box(MAT.ivory, x, 2.10, z, 0.14, 0.12, 0.14);
  }
  beam(MAT.teal, [-3.3425, 1.78, 2.40335], [-2.99, 2.14, 2.40335], 0.045);
  beam(MAT.teal, [3.0675, 1.78, 2.40335], [2.72, 2.14, 2.40335], 0.045);

  // The new shallow entry bay places the real front door at the catalog entrance.
  box(MAT.wall, doorX, 1.155, (front + doorZ - 0.04) / 2, 1.06, 1.95, doorZ - front - 0.04);
  box(MAT.teal, doorX, 1.13, doorZ - 0.030, 0.94, 1.96, 0.06);
  decal(MAT.glass, doorX, 1.21, doorZ + 0.001, 0.76, 1.54, '+z');
  for (const x of [doorX - 0.43, doorX + 0.43]) box(MAT.ivory, x, 1.135, doorZ + 0.015, 0.075, 1.97, 0.055);
  box(MAT.ivory, doorX, 2.09, doorZ + 0.015, 0.94, 0.07, 0.055);
  box(MAT.teal, doorX, 0.33, doorZ + 0.023, 0.77, 0.30, 0.045);
  box(MAT.brass, doorX + 0.255, 1.05, doorZ + 0.065, 0.035, 0.33, 0.055);
  box(MAT.brass, doorX, 0.92, doorZ + 0.065, 0.64, 0.035, 0.045);
  atlasFace(doorX, 1.61, doorZ + 0.008, 0.48, 0.19, [0, 368, 160, 64]);
  box(MAT.concrete, doorX, 0.045, 2.24, 1.23, 0.09, 0.46);
  box(MAT.ivory, doorX, 0.115, 2.16, 1.03, 0.07, 0.30);
  box(MAT.navy, doorX, 0.154, 2.16, 0.71, 0.008, 0.25);
  box(MAT.teal, doorX + 0.61, 1.93, 1.78, 0.14, 0.10, 0.57);
  roundedBox(MAT.butter, doorX + 0.61, 1.835, 2.035, 0.17, 0.19, 0.15, 0.025, simpleRound);

  // Opaque window illustrations combine clothes, warm interior light and reflections.
  frontWindow(-2.0471, 1.22, front, 1.47, 1.28, [0, 128, 256, 224]);
  frontWindow(1.7105, 1.22, front, 1.47, 1.28, [256, 128, 256, 224]);
  for (const x of [-2.0471, cx, 1.7105]) frontWindow(x, 3.555, front, 1.23, 0.62);
  for (const z of [-1.4641, 0.2175]) {
    frontWindow(2.9425, 1.20, z, 0.68, 0.88, [0, 128, 256, 224], '+x');
    frontWindow(2.9425, 3.52, z, 0.78, 0.76, null, '+x');
  }
  for (const x of [-1.93, 0.38, 2.02]) frontWindow(x, 3.52, back, 0.92, 0.75, null, '-z');
  frontWindow(-3.2175, 3.51, -0.60, 1.08, 0.76, null, '-x');

  // Shop signage, plaques and a small return sign readable down the side street.
  roundedBox(MAT.ivory, cx, 2.735, 1.26, 3.87, 0.75, 0.14, 0.045, simpleRound);
  atlasFace(cx, 2.735, 1.333, 3.73, 0.66, [0, 0, 512, 112]);
  box(MAT.teal, 3.055, 2.73, 0.57, 0.22, 0.52, 1.31);
  atlasFace(3.169, 2.73, 0.57, 1.21, 0.41, [0, 448, 256, 64], '+x');
  atlasFace(-0.91, 1.91, front + 0.066, 0.33, 0.22, [160, 368, 96, 64]);
  atlasFace(doorX, 2.17, doorZ + 0.008, 0.235, 0.095, [160, 368, 96, 64]);

  // Original paired street-side washers become two framed, legible machine doors.
  roundedBox(MAT.ivory, -2.10, 0.49, 1.89, 1.24, 0.90, 0.61, 0.035, simpleRound);
  for (const x of [-2.60, -1.60]) for (const z of [1.66, 2.12])
    box(MAT.dark, x, 0.035, z, 0.09, 0.07, 0.09);
  box(MAT.teal, -2.10, 0.855, 2.201, 1.15, 0.13, 0.023);
  for (const x of [-2.40, -1.80]) {
    cylinder(MAT.metal, x, 0.48, 2.209, 0.222, 0.055, { axis: 'z', seg: 12, res: 10 });
    cylinder(MAT.navy, x, 0.48, 2.241, 0.167, 0.025, { axis: 'z', seg: 12, res: 10 });
    cylinder(MAT.mint, x, 0.47, 2.257, 0.112, 0.012, { axis: 'z', seg: 10, res: 10 });
    box(MAT.ivory, x - 0.05, 0.55, 2.268, 0.12, 0.025, 0.012);
    box(MAT.butter, x + 0.15, 0.855, 2.22, 0.055, 0.052, 0.018);
  }
  box(MAT.wood, -2.10, 0.963, 1.89, 1.33, 0.045, 0.67, { uv: 1.2 });
  for (let i = 0; i < 3; i++) box(i % 2 ? MAT.mint : MAT.peach, -2.35, 1.005 + i * 0.043, 1.92, 0.36, 0.04, 0.30);

  // Small A-frame occupies the gap beside the washers, leaving the steps clear.
  for (const x of [-1.34, -0.92]) {
    for (const z of [1.94, 2.32]) {
      beam(MAT.wood, [x, 0.015, z], [x, 1.08, 2.13], 0.045);
      box(MAT.dark, x, 0.018, z, 0.065, 0.036, 0.075);
    }
  }
  box(MAT.brass, -1.13, 1.077, 2.13, 0.51, 0.035, 0.05);
  const board = box(MAT.wood, -1.13, 0.765, 2.19, 0.50, 0.56, 0.045, { uv: 1 });
  transform(board, { rotX: -10, about: [-1.13, 0.765, 2.19] });
  const service = atlasFace(-1.13, 0.87, 2.216, 0.44, 0.15, [256, 368, 256, 64]);
  const bedding = atlasFace(-1.13, 0.66, 2.216, 0.44, 0.14, [256, 448, 256, 64]);
  for (const p of [service, bedding]) transform(p, { rotX: -10, about: [-1.13, 0.765, 2.19] });

  // Waiting bench and a pair of potted plants under the covered shopfront.
  for (const x of [1.38, 2.31]) for (const z of [1.64, 1.94]) box(MAT.teal, x, 0.23, z, 0.055, 0.46, 0.055);
  for (const z of [1.64, 1.80, 1.96]) box(MAT.wood, 1.845, 0.47, z, 1.22, 0.065, 0.13, { uv: 1 });
  for (const y of [0.72, 0.89]) box(MAT.wood, 1.845, y, 1.60, 1.22, 0.12, 0.05, { uv: 1 });
  for (const x of [1.38, 2.31]) box(MAT.teal, x, 0.68, 1.60, 0.045, 0.48, 0.045);
  pot(0.76, 1.83, 0.34);
  pot(2.75, 1.86, 0.29);

  // Rear service door with a canopy, lamp, recycling bin and wall-mounted condenser.
  box(MAT.ivory, -1.9239, 1.12, -2.285, 0.93, 1.89, 0.10);
  box(MAT.teal, -1.9239, 1.12, -2.343, 0.78, 1.75, 0.035);
  box(MAT.brass, -2.19, 1.07, -2.371, 0.035, 0.23, 0.03);
  box(MAT.concrete, -1.9239, 0.07, -2.365, 1.04, 0.14, 0.26);
  box(MAT.clay, -1.9239, 2.14, -2.338, 1.15, 0.07, 0.28);
  box(MAT.butter, -1.27, 1.91, -2.298, 0.14, 0.23, 0.11);
  roundedBox(MAT.mint, 1.99, 0.39, -2.22, 0.53, 0.70, 0.44, 0.025, simpleRound);
  box(MAT.teal, 1.99, 0.77, -2.22, 0.58, 0.07, 0.47);
  box(MAT.ivory, 1.99, 0.49, -2.447, 0.25, 0.12, 0.012);
  box(MAT.ivory, 0.13, 1.52, -2.348, 1.06, 0.65, 0.22);
  cylinder(MAT.teal, -0.08, 1.52, -2.468, 0.22, 0.018, { axis: 'z', seg: 12, res: 10 });
  for (const a of [-45, 0, 45, 90]) {
    const p = box(MAT.metal, -0.08, 1.52, -2.482, 0.40, 0.016, 0.012);
    transform(p, { rotZ: a, about: [-0.08, 1.52, -2.482] });
  }
  for (let i = 0; i < 5; i++) box(MAT.metal, 0.43, 1.35 + i * 0.073, -2.468, 0.23, 0.022, 0.015);
  for (const x of [-0.30, 0.54]) {
    box(MAT.metal, x, 1.15, -2.36, 0.055, 0.12, 0.26);
    box(MAT.metal, x, 1.03, -2.29, 0.055, 0.26, 0.07);
  }

  // Continuous downpipes with wall clips and foot bends, all inside the footprint.
  for (const x of [-3.08, 2.81]) {
    cylinder(MAT.teal, x, 2.14, -2.316, 0.043, 3.94, { seg: 8, res: 10 });
    cylinder(MAT.teal, x, 0.19, -2.37, 0.043, 0.15, { axis: 'z', seg: 8, res: 10 });
    for (const y of [0.55, 2.00, 3.55]) box(MAT.metal, x, y, -2.31, 0.13, 0.04, 0.09);
    box(MAT.teal, x, 4.10, -2.31, 0.16, 0.13, 0.14);
  }
  // Water tank on a plinth, its feed pipe and two ventilators on the roof terrace.
  box(MAT.concrete, 1.83, 4.27, -1.35, 1.03, 0.17, 0.99);
  cylinder(MAT.metal, 1.83, 4.72, -1.35, 0.40, 0.77, { seg: 12, res: 10 });
  for (const y of [4.41, 4.76, 5.04]) cylinder(MAT.ivory, 1.83, y, -1.35, 0.413, 0.034, { seg: 12, res: 10 });
  cylinder(MAT.navy, 1.83, 5.14, -1.35, 0.23, 0.07, { seg: 12, res: 10 });
  cylinder(MAT.teal, 2.24, 4.57, -1.35, 0.034, 0.70, { seg: 8, res: 10 });
  cylinder(MAT.teal, 2.16, 4.91, -1.35, 0.034, 0.22, { axis: 'x', seg: 8, res: 10 });
  for (const x of [0.05, 0.58]) {
    cylinder(MAT.metal, x, 4.40, -0.52, 0.105, 0.43, { seg: 8, res: 10 });
    cylinder(MAT.navy, x, 4.62, -0.52, 0.155, 0.065, { seg: 8, res: 10 });
  }
  // A grounded drying rail belongs to the laundry, clear of the roof-room and tank.
  for (const x of [0.46, 2.56]) {
    box(MAT.ivory, x, 4.245, 0.70, 0.18, 0.09, 0.20);
    box(MAT.metal, x, 4.635, 0.70, 0.045, 0.87, 0.045);
  }
  box(MAT.metal, 1.51, 5.055, 0.70, 2.17, 0.035, 0.035);
  for (const [x, material] of [[0.91, MAT.peach], [1.65, MAT.mint]]) {
    box(material, x, 4.795, 0.70, 0.31, 0.42, 0.026);
    for (const s of [-1, 1]) {
      const sleeve = box(material, x + s * 0.202, 4.93, 0.70, 0.15, 0.17, 0.026);
      transform(sleeve, { rotZ: s * 24, about: [x + s * 0.202, 4.93, 0.70] });
      box(MAT.brass, x + s * 0.10, 5.025, 0.70, 0.035, 0.065, 0.05);
    }
  }
  box(MAT.ivory, 2.22, 4.79, 0.70, 0.30, 0.51, 0.026);
  box(MAT.navy, 2.22, 4.61, 0.717, 0.30, 0.045, 0.008);
  for (const x of [2.12, 2.32]) box(MAT.brass, x, 5.025, 0.70, 0.035, 0.065, 0.05);

  return {
    materials: [
      { name: 'Cream lime render', texture: 0 }, { name: 'Warm brick base', texture: 1 },
      { name: 'Slate roof', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean laundry signs and interiors', texture: 4 }, { name: 'Oak bench and folding counter', texture: 5 },
      ...['ivory', 'teal', 'clay', 'peach', 'steel', 'charcoal', 'mint', 'sage', 'butter', 'brass', 'warmGrey', 'navy']
        .map(name => ({ name, color: rgb(name) })),
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { size: 256, seed: 1301 }),
      await brickTexture(PALETTE.clay, { size: 256, rows: 10, mortar: PALETTE.cream, seed: 1302 }),
      await roofTexture(PALETTE.navy, { size: 256, rows: 8, seed: 1303 }),
      await glassTexture({ tint: PALETTE.sky, size: 128 }),
      await laundryAtlas(),
      await woodTexture('oak', { size: 256, seed: 1306 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.46 },
  };
}
