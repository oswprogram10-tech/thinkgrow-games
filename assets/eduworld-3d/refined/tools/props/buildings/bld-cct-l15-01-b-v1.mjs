// Stadium main building B. Keep the source's long rear accommodation, five
// grandstand tiers, projecting left office and broad, elevated shallow gable.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, brickTexture, glassTexture,
  paintTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgba = (key) => [...P[key].map((n) => n / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, `rgb(${value})`]));
const M = {
  WALL: 0, BRICK: 1, GLASS: 2, ROOF: 3, PRINT: 4, WOOD: 5,
  IVORY: 6, TEAL: 7, NAVY: 8, STEEL: 9, DARK: 10, MINT: 11,
  SKY: 12, CLAY: 13, SAGE: 14, BUTTER: 15, SAND: 16, PEACH: 17,
};
const F = { '+z': [0, 0, 1], '-z': [180, 0, -1], '+x': [90, 1, 0], '-x': [-90, -1, 0] };

function print(x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 512);
  return p;
}

function faceBox(mat, x, y, z, w, h, d, face) {
  return transform(box(mat, 0, 0, 0, w, h, d), { rotY: F[face][0], move: [x, y, z] });
}

// Seat bottoms are buried in their supporting rails, so omit that hidden face.
function seatBox(mat, x, y, z, w, h, d) {
  const p = box(mat, x, y, z, w, h, d);
  p.positions.splice(12, 12); p.normals.splice(12, 12); p.uvs.splice(8, 8);
  p.indices = p.indices.filter((_, i) => i < 6 || i >= 12).map((n) => n >= 8 ? n - 4 : n);
  return p;
}

function windowAt(x, y, z, w, h, face = '+z', room = true) {
  const [, nx, nz] = F[face];
  const point = (u, v, depth) => [x + nz * u + nx * depth, y + v, z - nx * u + nz * depth];
  const panel = (mat, u, v, depth, ww, hh, dd) => faceBox(mat, ...point(u, v, depth), ww, hh, dd, face);
  panel(M.NAVY, 0, 0, 0, w + .10, h + .10, .06);
  decal(M.GLASS, ...point(0, 0, .032), w, h, face);
  if (room) print(...point(0, -.08 * h, .035), w * .91, h * .77, [0, 168, 300, 88], face);
  for (const side of [-1, 1]) {
    panel(M.IVORY, side * (w / 2 + .012), 0, .05, .045, h + .08, .05);
    panel(M.IVORY, 0, side * (h / 2 + .012), .05, w + .08, .045, .05);
  }
  panel(M.IVORY, 0, 0, .055, .035, h, .04);
  panel(M.SAND, 0, -h / 2 - .065, .07, w + .20, .085, .20);
}

function pot(x, z, mat = M.CLAY) {
  cylinder(mat, x, .15, z, .18, .30, { seg: 8, res: 1 });
  cylinder(M.SAND, x, .29, z, .195, .065, { seg: 8, res: 1 });
  cylinder(M.DARK, x, .325, z, .16, .015, { seg: 8, res: 1 });
  for (const [dx, dz, r, h, colour] of [[-.075, 0, .13, .30, M.SAGE], [.07, .035, .14, .38, M.MINT], [0, -.06, .10, .48, M.SAGE]]) {
    cylinder(colour, x + dx, .33 + h / 2, z + dz, r, h, { seg: 6, res: 1 });
  }
}

async function artwork() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect width="512" height="100" rx="9" fill="${C.teal}"/>
    <rect x="5" y="5" width="502" height="90" rx="7" fill="none" stroke="${C.ivory}" stroke-width="2"/>
    <circle cx="48" cy="49" r="31" fill="${C.ivory}"/>
    <rect x="25" y="30" width="46" height="37" rx="17" fill="none" stroke="${C.clay}" stroke-width="3"/>
    <rect x="32" y="36" width="32" height="25" rx="11" fill="none" stroke="${C.teal}" stroke-width="2"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="292" y="51" font-size="42" fill="${C.ivory}">종합경기장 본관</text>
      <text x="292" y="79" font-size="17" fill="${C.ivory}">B동 · 안내 · 매표 · 생활체육</text>
      <rect x="0" y="100" width="156" height="68" fill="${C.navy}"/>
      <text x="78" y="141" font-size="28" fill="${C.ivory}">안내 · 매표</text>
      <rect x="156" y="100" width="86" height="68" fill="${C.teal}"/>
      <text x="199" y="142" font-size="26" fill="${C.ivory}">15-1</text>
      <rect x="242" y="100" width="110" height="68" fill="${C.butter}"/>
      <text x="297" y="142" font-size="25" fill="${C.navy}">출입구 B</text>
      <rect x="352" y="100" width="160" height="156" fill="${C.ivory}"/>
      <rect x="358" y="106" width="148" height="144" rx="5" fill="none" stroke="${C.teal}" stroke-width="3"/>
      <text x="432" y="131" font-size="20" fill="${C.navy}">우리동네 체육</text>
      <circle cx="432" cy="170" r="24" fill="${C.peach}"/>
      <path d="M408 170h48M432 146v48M416 151q29 19 31 39M416 190q29-19 31-39" fill="none" stroke="${C.clay}" stroke-width="2"/>
      <text x="432" y="214" font-size="21" fill="${C.navy}">함께 뛰어요!</text>
      <text x="432" y="237" font-size="13" fill="${C.navy}">이용안내 09:00–18:00</text>
      <rect x="300" y="168" width="52" height="88" fill="${C.sky}"/>
      <text x="326" y="200" font-size="14" fill="${C.navy}">분리</text>
      <text x="326" y="220" font-size="14" fill="${C.navy}">수거</text>
      <path d="M317 236l9-10 9 10z" fill="${C.ivory}"/>
    </g>
    <g transform="translate(0 168)">
      <rect width="300" height="88" fill="${C.navy}"/>
      <rect x="6" y="6" width="288" height="76" fill="${C.sky}"/>
      <rect x="14" y="10" width="272" height="64" fill="${C.cream}"/>
      <path d="M16 11h25l-5 63H16zM260 11h25v63h-20z" fill="${C.ivory}"/>
      <rect x="194" y="28" width="66" height="7" fill="${C.sand}"/>
      <rect x="194" y="54" width="66" height="6" fill="${C.sand}"/>
      <path d="M203 13h15v8l-5 7h-5l-5-7zM210 28v4M204 32h13" fill="${C.brass}"/>
      <circle cx="243" cy="46" r="8" fill="${C.peach}"/>
      <path d="M235 46h16M243 38v16" stroke="${C.clay}"/>
      <rect x="56" y="42" width="110" height="29" rx="2" fill="${C.sand}"/>
      <rect x="52" y="38" width="118" height="7" fill="${C.ivory}"/>
      <rect x="87" y="18" width="37" height="22" rx="2" fill="${C.navy}"/>
      <rect x="92" y="22" width="27" height="13" fill="${C.teal}"/>
      <path d="M55 8h19L43 79H24zM160 8h9l-30 71h-10z" fill="${C.ivory}" opacity=".22"/>
    </g>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, ex = row.entrance.x, ez = row.entrance.z;
  const rear = -D / 2, roofZ = .038, roofD = 5.171, eave = 4.40, rise = .80;

  // One-storey rear block and flat parapet roof, at the original dimensions.
  box(M.SAND, 0, .09, -1.514, 11.131, .18, 1.96);
  box(M.WALL, 0, 1.58, -1.514, 10.981, 2.80, 1.81, { res: 1, uv: 1.7 });
  box(M.BRICK, 0, .40, -1.514, 11.02, .44, 1.85, { uv: 1.5 });
  box(M.ROOF, 0, 3.045, -1.514, 11.381, .13, 2.21);
  for (const x of [-5.6904, 5.6904]) box(M.WALL, x, 3.12, -1.514, .10, .28, 2.21);
  box(M.IVORY, 0, 3.12, rear + .05, 11.3808, .28, .10);
  box(M.IVORY, 0, 3.12, -.409, 11.3808, .28, .10);

  // Solid stepped tiers replace the source's unsupported thin seating slabs.
  for (let r = 0; r < 5; r++) {
    const z = -.996 + r * .42, top = .45 + r * .38;
    box(M.WALL, .98, top / 2, z, 8.92, top, .46, { uv: 1.7 });
    box(M.IVORY, .98, top - .025, z + .215, 8.92, .05, .035);
    for (let i = 0; i < 10; i++) {
      const x = -3.05 + i * .83;
      if (i === 4) continue;
      const mat = (i + r) % 4 === 0 ? M.MINT : M.TEAL;
      seatBox(mat, x, top + .105, z, .49, .075, .28);
      seatBox(mat, x, top + .29, z + .11, .49, .48, .065);
    }
    for (const [x, width] of [[-1.805, 2.98], [2.76, 3.81]]) box(M.NAVY, x, top + .035, z, width, .07, .13);
    box(M.SAND, .27, top - .09, z - .10, .50, .18, .20);
  }

  // A shallow gable above the source's horizontal lower canopy.
  box(M.IVORY, 0, 4.415, -.221, 11.4808, .13, 4.137);
  const pitchedRoof = prism(M.ROOF, M.ROOF, 0, eave, roofZ, W, roofD, rise, { ridge: 'x', slab: .06, res: 0, uv: 2 });
  for (const p of pitchedRoof.slice(2)) transform(p, { move: [-Math.sign(p.box.min[0]) * .004, 0, 0] });
  roundedBox(M.TEAL, 0, H - .04335, roofZ, W, .0867, .12, .022, { seg: 1, res: 20 });
  for (const z of [roofZ - roofD / 2, D / 2 - .045]) {
    box(M.TEAL, 0, 4.45, z, W, .12, .09);
    box(M.IVORY, 0, 4.373, z, W - .05, .035, .09);
  }
  // Modest standing seams give the wide metal roof a readable material scale.
  const run = roofD / 2, slope = Math.hypot(run, rise), angle = Math.atan2(rise, run) * 180 / Math.PI;
  for (let i = 0; i < 13; i++) for (const side of [-1, 1]) {
    const p = box(M.SAGE, 0, 0, 0, .018, .016, slope - .035);
    transform(p, { rotX: side * angle, move: [-5.28 + i * .88, eave + rise / 2 + .038, roofZ + side * run / 2] });
  }
  // Original slim front columns, now with bases and visible load-bearing caps.
  for (const x of [-5.64, 5.64]) {
    box(M.SAND, x, .09, 1.748, .26, .18, .26);
    box(M.WOOD, x, 2.24, 1.748, .12, 4.30, .12, { uv: .7 });
    box(M.TEAL, x, 4.36, 1.748, .20, .16, .42);
    box(M.TEAL, x, 3.70, 1.748, .15, .08, .15);
    const bx = x - Math.sign(x) * .25;
    transform(box(M.WOOD, bx, 4.10, 1.748, .07, .72, .07, { uv: .7 }), { rotZ: Math.sign(x) * 45, about: [bx, 4.10, 1.748] });
  }
  for (const x of [-5.32, 5.32]) box(M.WOOD, x, 3.74, -1.90, .12, 1.40, .12, { uv: .7 });
  for (const x of [-4.80, -2.40, 0, 2.40, 4.80]) box(M.SAND, x, 4.30, -.22, .07, .14, 4.10);
  box(M.WOOD, 0, 5.11, roofZ, 11.40, .13, .12, { uv: .8 });
  for (const x of [-4.80, 0, 4.80]) box(M.WOOD, x, 4.80, roofZ, .09, .70, .09, { uv: .8 });

  // The left entrance/ticket wing stays low, narrow and flat-roofed.
  box(M.SAND, ex, .09, .038, 1.45, .18, 3.77);
  box(M.WALL, ex, 1.33, .038, 1.30, 2.30, 3.62, { res: .9, uv: 1.5 });
  box(M.BRICK, ex, .43, .038, 1.34, .50, 3.66, { uv: 1.5 });
  box(M.ROOF, ex, 2.545, .038, 1.70, .13, 4.02);
  for (const x of [ex - .85, ex + .85]) box(M.IVORY, x, 2.62, .038, .10, .28, 4.02);
  for (const z of [-1.972, ez]) box(M.IVORY, ex, 2.62, z, 1.70, .28, .10);

  // Long front fascia, familiar little green corbels and circular sports emblem.
  roundedBox(M.WALL, 1.05, 2.25, 1.14, 8.98, .28, .40, .035, { seg: 1, res: 5 });
  box(M.IVORY, 1.05, 2.42, 1.14, 9.02, .06, .45);
  for (let i = 0; i < 10; i++) box(M.SAGE, -3.10 + i * .91, 2.49, 1.14, .26, .09, .30);
  for (const x of [-3.28, 5.35]) box(M.SAND, x, 1.08, 1.14, .13, 2.16, .13);
  roundedBox(M.TEAL, 0, 2.82, 1.16, 3.85, .75, .105, .032, { seg: 1, res: 5 });
  print(0, 2.82, 1.217, 3.75, .732, [0, 0, 512, 100]);

  // Door glass is centred on the exact catalog anchor and faces +z.
  for (const x of [ex - .49, ex + .49]) box(M.WALL, x, 1.21, ez - .13, .14, 2.08, .30);
  box(M.WALL, ex, 2.24, ez - .13, 1.11, .15, .30);
  box(M.NAVY, ex, 1.21, ez - .044, .86, 2.06, .085);
  box(M.TEAL, ex, 1.21, ez - .015, .76, 1.98, .045);
  decal(M.GLASS, ex, 1.32, ez, .66, 1.66, '+z');
  for (const x of [ex - .403, ex + .403]) box(M.IVORY, x, 1.21, ez + .018, .05, 2.06, .045);
  for (const y of [.20, 2.22]) box(M.IVORY, ex, y, ez + .018, .86, .055, .045);
  box(M.IVORY, ex, 1.21, ez + .024, .033, 1.99, .035);
  box(M.STEEL, ex, .36, ez + .015, .73, .20, .02);
  box(M.STEEL, ex, 1.05, ez + .061, .61, .033, .055);
  print(ex, 1.69, ez + .025, .43, .265, [242, 100, 110, 68]);
  roundedBox(M.TEAL, ex, 2.39, ez + .03, 1.25, .19, .38, .025, { seg: 1, res: 2 });
  print(ex, 2.39, ez + .225, 1.16, .17, [0, 100, 156, 68]);
  box(M.TEAL, ex - .54, 1.99, ez + .01, .23, .20, .06);
  print(ex - .54, 1.99, ez + .043, .22, .174, [156, 100, 86, 68]);
  box(M.NAVY, ex + .55, 2.10, ez + .04, .15, .20, .12);
  box(M.BUTTER, ex + .55, 2.10, ez + .107, .105, .14, .025);
  box(M.IVORY, ex + .55, 2.22, ez + .06, .20, .04, .16);
  const firstZ = (ez + .18 + D / 2) / 2;
  box(M.SAND, ex, .045, firstZ, 1.07, .09, D / 2 - ez - .18);
  box(M.SAND, ex, .09, ez + .11, .94, .18, .25);
  box(M.BUTTER, ex, .184, ez + .13, .70, .008, .08);
  // Short handrail follows the two entrance risers without obstructing the door.
  for (const [z, height] of [[ez + .15, .98], [ez + .51, .82]]) box(M.TEAL, ex - .575, height / 2, z, .035, height, .035);
  const railZ = ez + .33;
  transform(box(M.TEAL, ex - .575, .91, railZ, .038, .038, Math.hypot(.36, .16)), {
    rotX: Math.atan2(.16, .36) * 180 / Math.PI, about: [ex - .575, .91, railZ],
  });
  windowAt(ex + .663, 1.42, .83, 1.22, .88, '+x');
  windowAt(ex - .663, 1.42, .45, 1.16, .88, '-x');
  faceBox(M.TEAL, ex + .679, 2.22, .83, 1.25, .25, .08, '+x');
  print(ex + .722, 2.22, .83, 1.17, .22, [0, 100, 156, 68], '+x');
  // Six cream/teal canvas stripes shelter the ticket counter on the office side.
  for (let i = 0; i < 6; i++) {
    const p = faceBox(i % 2 ? M.IVORY : M.TEAL, ex + .88, 2.035, .83 + (i - 2.5) * .23, .23, .035, .46, '+x');
    transform(p, { rotZ: -8, about: [ex + .66, 2.035, .83] });
  }
  faceBox(M.TEAL, ex + 1.095, 1.935, .83, 1.38, .115, .035, '+x');
  for (const z of [.30, 1.36]) faceBox(M.NAVY, ex + .77, 1.965, z, .035, .035, .28, '+x');

  // Back-of-house office windows show desks and a small trophy/ball shelf.
  for (const x of [-4.25, -2.12, 0, 2.12, 4.25]) windowAt(x, 1.65, -2.435, 1.31, .95, '-z');
  box(M.TEAL, 0, 2.64, -2.43, 3.08, .60, .035);
  print(0, 2.64, -2.452, 3.03, .59, [0, 0, 512, 100], '-z');
  windowAt(5.505, 2.19, -1.35, .94, .65, '+x', false);

  // A small front undercroft door retains the source's secondary entrance.
  box(M.BRICK, .98, .33, .93, 8.92, .42, .04, { uv: 1.5 });
  for (const x of [-1.55, 3.80]) {
    roundedBox(M.TEAL, x, 1.20, .93, .56, .56, .035, .025, { seg: 1, res: 2 });
    print(x, 1.20, .9485, .51, .51, [12, 13, 72, 72]);
  }
  box(M.NAVY, 0, .93, .926, .90, 1.62, .05);
  box(M.TEAL, 0, .93, .959, .76, 1.50, .025);
  decal(M.GLASS, 0, 1.06, .975, .63, 1.17, '+z');
  for (const x of [-.375, 0, .375]) box(M.IVORY, x, .93, .985, .035, 1.50, .035);
  box(M.IVORY, 0, 1.69, .985, .79, .045, .035);
  box(M.STEEL, 0, .95, 1.008, .60, .028, .035);
  box(M.SAND, 0, .06, 1.10, 1.02, .12, .32);

  // Roof drainage, brackets and capped vents on the rear flat roof.
  for (const x of [-4.95, 4.95]) {
    cylinder(M.TEAL, x, 2.28, -2.55, .035, 4.36, { seg: 8, res: 6 });
    for (const y of [.40, 1.65, 2.84, 4.34]) box(M.STEEL, x, y, -2.47, .10, .04, .18);
    box(M.TEAL, x, .11, -2.57, .075, .13, .15);
  }
  for (const x of [-3.10, 3.10]) {
    box(M.STEEL, x, 3.25, -1.92, .40, .29, .34);
    box(M.NAVY, x, 3.33, -2.096, .30, .08, .015);
    box(M.STEEL, x, 3.42, -1.92, .51, .06, .43);
  }
  // Outdoor condenser on two real wall brackets, with a fan and pipe casing.
  for (const z of [-1.85, -1.35]) box(M.NAVY, 5.59, .56, z, .28, .07, .065);
  roundedBox(M.STEEL, 5.61, .88, -1.60, .27, .55, .76, .03, { seg: 1, res: 2 });
  cylinder(M.NAVY, 5.751, .89, -1.64, .19, .012, { axis: 'x', seg: 12, res: 2 });
  cylinder(M.STEEL, 5.763, .89, -1.64, .045, .015, { axis: 'x', seg: 8, res: 2 });
  for (const y of [.77, .89, 1.01]) box(M.STEEL, 5.765, y, -1.64, .016, .014, .36);
  box(M.IVORY, 5.51, 1.26, -1.20, .05, .75, .055);

  // A slatted oak waiting bench, two sorting bins and a supported notice board.
  for (const x of [2.06, 3.39]) {
    for (const z of [1.77, 2.10]) box(M.NAVY, x, .21, z, .07, .42, .07);
    box(M.NAVY, x, .40, 1.94, .075, .05, .49);
    box(M.NAVY, x, .61, 1.76, .065, .72, .065);
  }
  for (const z of [1.80, 1.94, 2.08]) box(M.WOOD, 2.725, .45, z, 1.83, .08, .11, { uv: .8 });
  for (const y of [.67, .84]) box(M.WOOD, 2.725, y, 1.75, 1.83, .12, .07, { uv: .8 });
  for (const [x, mat] of [[4.55, M.TEAL], [5.04, M.SKY]]) {
    roundedBox(mat, x, .30, 1.97, .37, .60, .36, .035, { seg: 1, res: 2 });
    box(M.NAVY, x, .63, 1.97, .40, .065, .39);
    box(M.DARK, x, .52, 2.158, .20, .07, .014);
    print(x, .29, 2.158, .15, .25, [300, 168, 52, 88]);
  }
  for (const x of [-2.94, -2.26]) box(M.TEAL, x, .57, 1.65, .045, 1.14, .045);
  roundedBox(M.TEAL, -2.60, 1.32, 1.65, .94, 1.32, .08, .025, { seg: 1, res: 2 });
  print(-2.60, 1.32, 1.695, .85, 1.23, [352, 100, 160, 156]);
  pot(-3.36, 2.16);
  pot(1.37, 1.99, M.SAND);

  return {
    materials: [
      { name: 'Cream mineral plaster', texture: 0 },
      { name: 'Warm neighbourhood brick', texture: 1 },
      { name: 'Opaque reflected glass', texture: 2 },
      { name: 'Matte teal metal canopy', texture: 3 },
      { name: 'Korean stadium signs and office interiors', texture: 4 },
      { name: 'Oak posts and waiting bench', texture: 5 },
      ...['ivory', 'teal', 'navy', 'steel', 'charcoal', 'mint', 'sky', 'clay', 'sage', 'butter', 'sand', 'peach'].map((key) => ({ name: key, color: rgba(key) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 1511 }),
      await brickTexture(P.peach, { size: 256, rows: 9, mortar: P.ivory, seed: 1512 }),
      await glassTexture({ size: 128, tint: P.sky, seed: 1513 }),
      await paintTexture(P.teal, { size: 128, chips: .998, under: P.teal, seed: 1514 }),
      await artwork(),
      await woodTexture('oak', { size: 128, seed: 1515 }),
    ],
    bake: { rays: 48, far: .85, strength: .30 },
  };
}
