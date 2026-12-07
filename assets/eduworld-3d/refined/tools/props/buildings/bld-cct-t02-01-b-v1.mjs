// B variant: keep the original three open bays, shallow barrel roof, and
// recessed, flat-roof dispatch-office extension on the right.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE, WOODS, plasterTexture, metalTexture, brickTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, roof: 1, brick: 2, concrete: 3, glass: 4, print: 5,
  ivory: 6, teal: 7, mint: 8, dark: 9, steel: 10, butter: 11,
  clay: 12, sage: 13, wood: 14, navy: 15, sky: 16, peach: 17,
};
const soft = { seg: 1, res: 20 };
const rgb = c => `rgb(${c.join(',')})`;
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgb(v)]));
const solid = (name, c) => ({ name, color: [...c.map(v => v / 255), 1] });
const tiles = {
  name: [0, 0, 256, 64], office: [0, 64, 128, 32], safe: [128, 64, 128, 32],
  bay1: [0, 96, 64, 32], bay2: [64, 96, 64, 32], bay3: [128, 96, 64, 32],
  number: [192, 96, 64, 32], route: [0, 128, 128, 32], wing: [128, 128, 64, 32],
  open: [192, 128, 64, 32], room: [0, 160, 128, 96], schedule: [128, 160, 128, 96],
};

// A single opaque atlas contains all lettering and an illustrated office
// interior. No transparency is required by the game's GLB loader.
async function signage() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect width="256" height="64" rx="7" fill="${C.teal}"/>
    <rect x="3" y="3" width="250" height="58" rx="5" fill="none" stroke="${C.cream}" stroke-width="2"/>
    <rect x="11" y="13" width="39" height="34" rx="6" fill="${C.ivory}"/>
    <rect x="16" y="18" width="29" height="16" rx="2" fill="${C.navy}"/>
    <path d="M30 18v16M17 40h7m13 0h7" stroke="${C.teal}" stroke-width="3"/>
    <circle cx="20" cy="48" r="4" fill="${C.charcoal}"/><circle cx="41" cy="48" r="4" fill="${C.charcoal}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="151" y="43" font-size="32" font-weight="bold" fill="${C.ivory}">버스 차고동</text>
      <rect y="64" width="128" height="32" fill="${C.navy}"/>
      <text x="64" y="88" font-size="23" fill="${C.ivory}">운행관리실</text>
      <rect x="128" y="64" width="128" height="32" fill="${C.butter}"/>
      <text x="192" y="88" font-size="23" fill="${C.charcoal}">안전 운행</text>
      ${[1, 2, 3].map((n, i) => `<rect x="${i * 64}" y="96" width="64" height="32" fill="${C.teal}"/><text x="${i * 64 + 32}" y="121" font-size="27" font-weight="bold" fill="${C.ivory}">0${n}</text>`).join('')}
      <rect x="192" y="96" width="64" height="32" fill="${C.navy}"/>
      <text x="224" y="119" font-size="21" fill="${C.ivory}">12-3</text>
      <rect y="128" width="128" height="32" fill="${C.navy}"/>
      <text x="64" y="152" font-size="23" fill="${C.butter}">동네순환 02</text>
      <rect x="128" y="128" width="64" height="32" fill="${C.teal}"/>
      <text x="160" y="152" font-size="23" fill="${C.ivory}">B동</text>
      <rect x="192" y="128" width="64" height="32" fill="${C.cream}"/>
      <text x="224" y="151" font-size="18" fill="${C.navy}">출입구</text>
    </g>
    <rect y="160" width="128" height="96" fill="${C.sky}"/>
    <rect x="5" y="165" width="118" height="86" fill="${C.cream}"/>
    <path d="M10 165v86m108-86v86" stroke="${C.ivory}" stroke-width="9"/>
    <rect x="18" y="175" width="36" height="26" fill="${C.sand}"/>
    <path d="M23 181h26m-26 6h20m-20 6h23" stroke="${C.ivory}" stroke-width="3"/>
    <circle cx="96" cy="182" r="10" fill="${C.ivory}" stroke="${C.navy}" stroke-width="2"/>
    <path d="M96 176v7l5 3" stroke="${C.navy}" stroke-width="2" fill="none"/>
    <rect x="17" y="224" width="94" height="7" rx="2" fill="${rgb(WOODS.oak.base)}"/>
    <path d="M23 231v18m80-18v18" stroke="${C.navy}" stroke-width="4"/>
    <rect x="48" y="205" width="28" height="18" rx="2" fill="${C.navy}"/>
    <rect x="51" y="208" width="22" height="12" fill="${C.teal}"/>
    <path d="M62 224v4" stroke="${C.navy}" stroke-width="4"/>
    <rect x="86" y="207" width="6" height="17" fill="${C.clay}"/>
    <rect x="93" y="205" width="6" height="19" fill="${C.sage}"/>
    <rect x="100" y="210" width="6" height="14" fill="${C.butter}"/>
    <path d="M7 164l74 88m-40-88l66 83" stroke="${C.white}" opacity=".23" stroke-width="5"/>
    <rect x="128" y="160" width="128" height="96" fill="${C.ivory}"/>
    <rect x="133" y="165" width="118" height="25" fill="${C.teal}"/>
    <text x="192" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${C.ivory}">운행 안내</text>
    <g stroke="${C.warmGrey}" stroke-width="2"><path d="M140 205h104m-104 14h104m-104 14h104M174 197v47m35-47v47"/></g>
    <g fill="${C.navy}"><rect x="141" y="197" width="24" height="3"/><rect x="182" y="209" width="18" height="3"/><rect x="216" y="223" width="23" height="3"/></g>
  </svg>`, 256, 256);
}

function label(tile, x, y, z, w, h, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face);
  const [u, v, tw, th] = tile.map(n => n / 256);
  p.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v];
  return p;
}

// The kit has no barrel-roof primitive. This small local extrusion supplies
// the original shallow arc, with separate cream gables and metal roof skin.
function surface(material, quads) {
  const P = [], N = [], U = [], I = [];
  for (const q of quads) {
    const a = q[1].map((v, k) => v - q[0][k]);
    const b = q[2].map((v, k) => v - q[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const len = Math.hypot(...n), base = P.length / 3;
    for (let i = 0; i < 4; i++) { P.push(...q[i]); N.push(...n.map(v => v / len)); U.push(i === 1 || i === 2 ? 1 : 0, i > 1 ? 1 : 0); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

function barrel(row) {
  const x0 = -row.w / 2, x1 = 3.2872, z0 = -row.d / 2, z1 = 3.53105;
  const cx = (x0 + x1) / 2, r = (x1 - x0) / 2;
  const roofY = x => row.h - .02 - .88 * ((x - cx) / r) ** 2;
  const top = [], underside = [], ends = [], front = [], rear = [];
  for (let i = 0; i < 24; i++) {
    const a = x0 + (x1 - x0) * i / 24, b = x0 + (x1 - x0) * (i + 1) / 24;
    const ya = roofY(a), yb = roofY(b);
    top.push([[a, ya, z0], [a, ya, z1], [b, yb, z1], [b, yb, z0]]);
    underside.push([[a, ya - .09, z0], [b, yb - .09, z0], [b, yb - .09, z1], [a, ya - .09, z1]]);
    ends.push([[a, ya - .09, z1], [b, yb - .09, z1], [b, yb, z1], [a, ya, z1]]);
    ends.push([[b, yb - .09, z0], [a, ya - .09, z0], [a, ya, z0], [b, yb, z0]]);
    front.push([[a, 3.65, z1 - .022], [b, 3.65, z1 - .022], [b, yb - .09, z1 - .022], [a, ya - .09, z1 - .022]]);
    rear.push([[b, 3.65, z0 + .026], [a, 3.65, z0 + .026], [a, ya - .09, z0 + .026], [b, yb - .09, z0 + .026]]);
  }
  surface(M.roof, top); surface(M.ivory, underside); surface(M.ivory, ends);
  surface(M.wall, front); surface(M.wall, rear);
  for (const x of [x0, x1]) box(M.roof, x + (x === x0 ? .045 : -.045), 3.78, -.065, .09, .12, z1 - z0);
  // Raised seams run along the barrel. The central seam reaches exactly H.
  for (let i = 1; i < 18; i++) {
    const x = x0 + (x1 - x0) * i / 18;
    box(M.roof, x, roofY(x) + .01, -.065, .025, .02, z1 - z0 - .02);
  }
}

function windowAt(face, x, y, z, w, h, room = false) {
  const side = face.endsWith('x'), sign = face.startsWith('-') ? -1 : 1;
  const at = (u, v, d) => side ? [x + sign * d, y + v, z - sign * u] : [x + sign * u, y + v, z + sign * d];
  const part = (mat, u, v, d, a, b, t) => box(mat, ...at(u, v, d), side ? t : a, b, side ? a : t);
  part(M.navy, 0, 0, .002, w + .13, h + .13, .05);
  decal(M.glass, ...at(0, 0, .031), w, h, face);
  if (room) label(tiles.room, ...at(0, 0, .033), w * .92, h * .92, face);
  for (const u of [-w / 2, w / 2]) part(M.ivory, u, 0, .05, .06, h + .10, .055);
  for (const v of [-h / 2, h / 2]) part(M.ivory, 0, v, .05, w + .10, .06, .055);
  part(M.ivory, 0, 0, .058, .042, h, .04);
  part(M.ivory, 0, -h / 2 - .07, .045, w + .22, .08, .115);
}

function pot(x, z, base = .14, scale = 1) {
  cylinder(M.clay, x, base + .14 * scale, z, .17 * scale, .28 * scale, { seg: 8, res: 10 });
  cylinder(M.ivory, x, base + .27 * scale, z, .185 * scale, .045 * scale, { seg: 8, res: 10 });
  cylinder(M.dark, x, base + .292 * scale, z, .15 * scale, .014, { seg: 8, res: 10 });
  box(M.wood, x, base + .42 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    roundedBox(i % 2 ? M.mint : M.sage, x + Math.cos(a) * .055 * scale,
      base + (.48 + (i % 2) * .10) * scale, z + Math.sin(a) * .055 * scale,
      .21 * scale, .23 * scale, .18 * scale, .06 * scale, soft);
  }
}

function bus() {
  const x = -3.225, z = .43;
  for (const side of [-1, 1]) for (const axle of [-1.18, 1.13]) {
    cylinder(M.dark, x + side * .77, .44, z + axle, .30, .15, { axis: 'x', seg: 10, res: 10 });
    cylinder(M.steel, x + side * .851, .44, z + axle, .15, .018, { axis: 'x', seg: 10, res: 10 });
  }
  roundedBox(M.mint, x, 1.38, z, 1.69, 1.92, 3.80, .10, soft);
  roundedBox(M.ivory, x, 2.39, z, 1.73, .15, 3.83, .06, soft);
  box(M.teal, x, .84, z + 1.905, 1.63, .56, .035);
  box(M.butter, x, 1.16, z + 1.927, 1.64, .075, .025);
  decal(M.glass, x, 1.91, z + 1.908, 1.44, .72, '+z');
  box(M.ivory, x, 1.91, z + 1.929, .04, .75, .03);
  box(M.navy, x, 2.30, z + 1.925, 1.36, .21, .04);
  label(tiles.route, x, 2.30, z + 1.948, 1.28, .18);
  for (const s of [-1, 1]) {
    box(M.butter, x + s * .59, .94, z + 1.937, .26, .14, .04);
    box(M.steel, x + s * .90, 1.99, z + 1.64, .15, .035, .05);
    box(M.navy, x + s * .97, 1.95, z + 1.66, .10, .23, .11);
    for (const pz of [-1.15, -.17, .81]) {
      decal(M.glass, x + s * .849, 1.93, z + pz, .84, .68, s > 0 ? '+x' : '-x');
      box(M.ivory, x + s * .856, 1.93, z + pz + .45, .025, .75, .04);
    }
    const p = box(M.navy, x + s * .31, 1.68, z + 1.939, .027, .31, .02);
    transform(p, { rotZ: -s * 28, about: [x + s * .31, 1.68, z + 1.939] });
  }
  box(M.navy, x, .61, z + 1.94, 1.63, .12, .10);
  for (let i = 0; i < 3; i++) box(M.dark, x, .88 + .058 * i, z + 1.958, .48, .022, .018);
  box(M.butter, x, .66, z + 1.999, .35, .12, .02);
}

export default async function make(row) {
  const W = row.w, D = row.d, ex = row.entrance.x, ez = row.entrance.z;
  // The low paving slab fixes the exact catalog footprint and ground level.
  box(M.concrete, 0, .07, 0, W, .14, D, { uv: 2.5, res: 1.8 });
  box(M.concrete, -.70, .16, -.05, 7.70, .04, 6.97, { uv: 2.5 });
  // Tall garage shell and its three slender front structural bays.
  for (const x of [-4.49, 3.10]) {
    box(M.wall, x, 1.98, -.09, .17, 3.64, 6.80, { uv: 2.5, res: 1.1 });
    box(M.brick, x, .42, -.09, .19, .48, 6.80, { uv: 1.8 });
  }
  box(M.wall, -.695, 1.98, -3.41, 7.59, 3.64, .17, { uv: 2.5, res: 1.1 });
  box(M.brick, -.695, .42, -3.503, 7.59, .48, .025, { uv: 1.8 });
  for (const x of [-4.49, -1.96, .57, 3.10]) {
    box(M.ivory, x, 1.94, 3.31, .16, 3.52, .22);
    box(M.brick, x, .39, 3.32, .21, .42, .25, { uv: 1.8 });
    box(M.ivory, x, 3.64, 3.32, .24, .16, .26);
  }
  box(M.wall, -.695, 3.70, 3.32, 7.75, .22, .26, { uv: 2.5, res: 1.1 });
  barrel(row);

  const bays = [-3.225, -.695, 1.835];
  bays.forEach((x, i) => {
    roundedBox(M.teal, x, 3.43, 3.37, 2.31, .25, .22, .035, soft);
    for (let j = 0; j < 3; j++) box(M.steel, x, 3.29 + .065 * j, 3.492, 2.20, .025, .025);
    box(M.ivory, x - .78, 3.12, 3.40, .44, .30, .08);
    label(tiles[`bay${i + 1}`], x - .78, 3.12, 3.446, .37, .23);
    for (const dx of [-.94, .94]) box(M.butter, x + dx, .186, -.05, .055, .012, 6.53);
    box(M.butter, x, .186, 3.11, 1.85, .012, .065);
    box(M.navy, x, 3.59, 1.18, 1.12, .065, .24);
    box(M.ivory, x, 3.55, 1.18, 1.02, .025, .18);
    for (const dx of [-.43, .43]) {
      const px = x + dx, radius = (3.2872 + W / 2) / 2;
      const ceiling = row.h - .02 - .88 * ((px + .70) / radius) ** 2 - .09;
      box(M.steel, px, (3.60 + ceiling) / 2, 1.18, .025, ceiling - 3.60 + .012, .025);
    }
    box(M.navy, x, .23, -2.63, 1.55, .10, .16);
    for (const dx of [-.51, .51]) box(M.butter, x + dx, .287, -2.63, .24, .016, .17);
  });
  // A bus remains behind the opening, with a usable empty maintenance bay.
  bus();
  for (const x of [-1.42, .02]) box(M.navy, x, 1.05, -3.03, .06, 1.74, .06);
  for (const y of [.56, 1.16, 1.73]) box(M.wood, -.70, y, -3.03, 1.62, .065, .46);
  for (let i = 0; i < 4; i++) box(i % 2 ? M.mint : M.butter, -1.24 + i * .35, 1.36, -3.03, .23, .33, .29);
  box(M.clay, .08, .67, 1.50, .48, .80, .48);
  box(M.navy, .08, 1.10, 1.50, .53, .06, .53);
  for (const y of [.48, .70, .92]) box(M.ivory, .08, y, 1.749, .20, .026, .023);
  for (const dx of [-.16, .16]) for (const dz of [-.16, .16]) cylinder(M.dark, .08 + dx, .23, 1.5 + dz, .06, .055, { axis: 'x', seg: 8, res: 10 });
  label(tiles.safe, -.70, 2.42, -3.309, 1.52, .38);

  // Narrow oak staff bench against the inside of the third bay's side wall;
  // it leaves the office approach and the middle maintenance aisle clear.
  for (const x of [2.44, 2.83]) for (const z of [.57, 1.57]) box(M.navy, x, .37, z, .065, .38, .095);
  for (const x of [2.43, 2.59, 2.75]) box(M.wood, x, .585, 1.07, .13, .06, 1.30);
  for (const z of [.57, 1.57]) box(M.navy, 2.84, .755, z, .05, .79, .05);
  for (const y of [.86, 1.07]) box(M.wood, 2.80, y, 1.07, .06, .13, 1.30);
  // Small high-contrast protection stripes at the two central bay piers.
  for (const x of [-1.96, .57]) for (const y of [.48, .70, .92]) box(M.butter, x, y, 3.43, .13, .10, .025);

  // The original office extension, lower and set back from the garage front.
  box(M.wall, ex, 1.38, -.10, 1.43, 2.48, 5.37, { uv: 2.5, res: 1.0 });
  box(M.brick, ex, .37, -.10, 1.46, .46, 5.39, { uv: 1.8 });
  box(M.ivory, ex, 2.62, -.10, 1.72, .13, 5.55);
  box(M.roof, ex, 2.705, -.10, 1.65, .045, 5.49, { uv: 2.0 });
  for (const x of [3.00, 4.475]) box(M.ivory, x, 1.38, ez - .10, .075, 2.48, .14);
  // The door's outer face is at exactly the catalog entrance, facing +z.
  box(M.navy, ex, 1.21, ez - .050, .94, 2.17, .07);
  box(M.teal, ex, 1.20, ez - .024, .80, 2.04, .048);
  decal(M.glass, ex, 1.59, ez + .001, .65, 1.04, '+z');
  for (const x of [ex - .36, ex + .36]) box(M.ivory, x, 1.59, ez + .01, .045, 1.14, .025);
  box(M.ivory, ex, 1.055, ez + .012, .74, .045, .026);
  for (const dx of [-.22, 0, .22]) box(M.mint, ex + dx, .63, ez + .014, .026, .63, .025);
  box(M.brick, ex + .26, 1.15, ez + .04, .045, .24, .045);
  label(tiles.open, ex, 1.79, ez + .007, .35, .17);
  box(M.concrete, ex, .16, ez + .20, 1.05, .04, .47, { uv: 1.5 });
  box(M.concrete, ex, .15, ez + .49, 1.13, .02, .22, { uv: 1.5 });
  box(M.navy, ex, 2.38, ez + .01, 1.47, .33, .20);
  label(tiles.office, ex, 2.38, ez + .116, 1.38, .27);
  const canopy = box(M.teal, ex, 2.21, ez + .24, 1.45, .06, .54);
  transform(canopy, { rotX: 8, about: [ex, 2.21, ez + .24] });
  for (const dx of [-.60, -.20, .20, .60]) {
    const p = box(M.ivory, ex + dx, 2.244, ez + .24, .17, .012, .54);
    transform(p, { rotX: 8, about: [ex, 2.21, ez + .24] });
  }
  for (const dx of [-.51, .51]) box(M.navy, ex + dx, 2.17, ez + .06, .04, .07, .32);
  box(M.navy, ex + .58, 1.96, ez - .04, .14, .20, .22);
  box(M.butter, ex + .58, 1.96, ez + .08, .10, .12, .05);
  box(M.navy, ex + .58, 1.64, ez - .06, .29, .19, .16);
  label(tiles.number, ex + .58, 1.64, ez + .025, .25, .15);
  for (const z of [.98, -1.18]) windowAt('+x', 4.467, 1.35, z, 1.15, .86, true);
  box(M.navy, 4.475, 1.50, -.10, .05, .78, .57);
  label(tiles.schedule, 4.502, 1.50, -.10, .50, .70, '+x');
  box(M.ivory, 4.475, 2.22, 2.06, .06, .26, .40);
  label(tiles.wing, 4.508, 2.22, 2.06, .36, .22, '+x');
  pot(4.29, 3.28, .14, .93);

  // Office service court: two covered bins stand on the continuous paving.
  for (const [x, mat] of [[3.44, M.mint], [4.03, M.sky]]) {
    roundedBox(mat, x, .44, -3.17, .36, .60, .37, .035, soft);
    box(M.navy, x, .775, -3.17, .40, .07, .41);
    decal(M.ivory, x, .51, -3.357, .15, .13, '-z');
  }

  // Main sign: cream surround, readable Hangul, original bus pictogram.
  roundedBox(M.ivory, -.70, 4.025, 3.56, 3.34, .69, .12, .04, soft);
  label(tiles.name, -.70, 4.025, 3.625, 3.22, .60);

  // Back and side windows keep the large shell from becoming blank walls.
  for (const z of [-2.20, -.10, 1.95]) windowAt('-x', -4.58, 2.52, z, 1.28, .72);
  for (const x of [-3.15, -.70, 1.75]) windowAt('-z', x, 2.42, -3.502, 1.36, .84);
  for (const x of [-4.59, 3.20]) {
    cylinder(M.teal, x, 1.94, -3.35, .038, 3.52, { seg: 8, res: 10 });
    box(M.teal, x, 3.72, -3.35, .08, .10, .20);
    for (const y of [.63, 2.38]) box(M.steel, x, y, -3.35, .12, .045, .12);
  }
  // A compact Korean rooftop water tank stands on the office roof.
  for (const dx of [-.23, .23]) for (const dz of [-.23, .23]) box(M.navy, ex + dx, 2.82, -1.75 + dz, .055, .19, .055);
  cylinder(M.steel, ex, 3.20, -1.75, .35, .61, { seg: 12, res: 10 });
  for (const y of [2.92, 3.17, 3.46]) cylinder(M.ivory, ex, y, -1.75, .365, .035, { seg: 12, res: 10 });
  cylinder(M.navy, ex, 3.535, -1.75, .13, .055, { seg: 10, res: 10 });
  box(M.teal, ex + .35, 2.95, -1.75, .14, .045, .045);
  cylinder(M.teal, ex + .41, 2.87, -1.75, .023, .18, { seg: 8, res: 10 });

  // Outdoor AC condenser, visibly supported on the flat office roof.
  for (const dx of [-.27, .27]) box(M.navy, ex + dx, 2.775, .24, .07, .10, .37);
  box(M.ivory, ex, 3.045, .24, .83, .46, .39);
  cylinder(M.navy, ex - .13, 3.045, .444, .165, .018, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.steel, ex - .13, 3.045, .457, .062, .016, { axis: 'z', seg: 10, res: 10 });
  for (const a of [0, 60, 120]) {
    const blade = box(M.steel, ex - .13, 3.045, .467, .026, .28, .014);
    transform(blade, { rotZ: a, about: [ex - .13, 3.045, .467] });
  }
  for (let i = 0; i < 4; i++) box(M.steel, ex + .26, 2.94 + i * .067, .444, .16, .022, .018);
  box(M.teal, ex + .45, 2.85, .24, .10, .045, .045);

  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 },
      { name: 'Muted teal barrel-roof metal', texture: 1 },
      { name: 'Clay brick splash course', texture: 2 },
      { name: 'Speckled concrete paving', texture: 3 },
      { name: 'Opaque sky-reflecting glass', texture: 4 },
      { name: 'Korean signs and dispatch-office interior', texture: 5 },
      solid('Ivory trim', PALETTE.ivory), solid('Teal enamel', PALETTE.teal),
      solid('Mint bus paint', PALETTE.mint), solid('Rubber and dark fittings', PALETTE.charcoal),
      solid('Galvanized steel', PALETTE.steel), solid('Soft safety yellow', PALETTE.butter),
      solid('Terracotta and tool chest', PALETTE.clay), solid('Sage foliage', PALETTE.sage),
      solid('Oak shelves and seating', WOODS.oak.base), solid('Navy fittings', PALETTE.navy),
      solid('Sky enamel', PALETTE.sky), solid('Peach accents', PALETTE.peach),
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { size: 256 }),
      await metalTexture(PALETTE.teal, { size: 128 }),
      await brickTexture(PALETTE.clay, { size: 256, rows: 8 }),
      await concreteTexture(PALETTE.warmGrey, { size: 128 }),
      await glassTexture({ tint: PALETTE.sky, size: 128 }),
      await signage(),
    ],
    bake: { rays: 48, far: 1.1, strength: .40 },
  };
}
