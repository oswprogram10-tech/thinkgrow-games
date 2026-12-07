// Stadium main building A: the original broad canopy, five-tier grandstand,
// long rear accommodation and projecting left-hand ticket/entrance office.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, plasterTexture, concreteTexture, glassTexture,
  paintTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgba = (name) => [...P[name].map((n) => n / 255), 1];
const hex = (name) => '#' + P[name].map((n) => n.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.keys(P).map((name) => [name, hex(name)]));
const M = {
  WALL: 0, STONE: 1, GLASS: 2, ROOF: 3, PRINT: 4, WOOD: 5,
  IVORY: 6, TEAL: 7, NAVY: 8, STEEL: 9, DARK: 10, MINT: 11,
  SKY: 12, CLAY: 13, SAGE: 14, BUTTER: 15, SAND: 16, PEACH: 17,
};
const FACES = { '+z': [0, 0, 1], '-z': [180, 0, -1], '+x': [90, 1, 0], '-x': [-90, -1, 0] };

function atlas(x, y, z, w, h, rect, facing = '+z') {
  const part = decal(M.PRINT, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((value, i) => i % 2 ? (v + value * rh) / 256 : (u + value * rw) / 512);
  return part;
}

function faceBox(mat, x, y, z, w, h, depth, facing) {
  return transform(box(mat, 0, 0, 0, w, h, depth), { rotY: FACES[facing][0], move: [x, y, z] });
}

function windowAt(x, y, z, w, h, facing = '+z', interior = false) {
  const [, nx, nz] = FACES[facing];
  const right = [nz, -nx];
  const point = (a, b, c) => [x + right[0] * a + nx * c, y + b, z + right[1] * a + nz * c];
  const panel = (mat, a, b, c, ww, hh, dd) => faceBox(mat, ...point(a, b, c), ww, hh, dd, facing);
  panel(M.NAVY, 0, 0, 0, w + 0.12, h + 0.12, 0.06);
  decal(M.GLASS, ...point(0, 0, 0.035), w, h, facing);
  if (interior) atlas(...point(0, -h * 0.23, 0.038), w * 0.91, h * 0.48, [0, 166, 328, 90], facing);
  for (const s of [-1, 1]) {
    panel(M.IVORY, s * (w / 2 + 0.017), 0, 0.047, 0.045, h + 0.11, 0.045);
    panel(M.IVORY, 0, s * (h / 2 + 0.017), 0.047, w + 0.08, 0.045, 0.045);
  }
  panel(M.IVORY, 0, 0, 0.052, 0.035, h, 0.04);
  panel(M.STONE, 0, -h / 2 - 0.065, 0.064, w + 0.22, 0.08, 0.20);
}

function planter(x, z, colour = M.CLAY) {
  const ground = .11;
  cylinder(colour, x, ground + .15, z, 0.18, 0.30, { seg: 8, res: 1 });
  cylinder(M.SAND, x, ground + .295, z, 0.194, 0.06, { seg: 8, res: 1 });
  cylinder(M.DARK, x, ground + .328, z, 0.156, 0.009, { seg: 8, res: 1 });
  for (const [dx, dz, ht, rad, mat] of [[-.07, 0, .30, .14, M.SAGE], [.07, .035, .38, .13, M.MINT], [0, -.07, .44, .11, M.SAGE]]) {
    cylinder(mat, x + dx, ground + .33 + ht / 2, z + dz, rad, ht, { seg: 5, res: 1 });
  }
}

async function signAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect width="512" height="104" rx="8" fill="${C.teal}"/>
    <rect x="5" y="5" width="502" height="94" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/>
    <g transform="translate(18 20)">
      <rect x="0" y="0" width="65" height="63" rx="21" fill="${C.ivory}"/>
      <rect x="8" y="8" width="49" height="47" rx="17" fill="none" stroke="${C.clay}" stroke-width="3"/>
      <rect x="14" y="14" width="37" height="35" rx="12" fill="none" stroke="${C.teal}" stroke-width="3"/>
      <path d="M33 20v23M23 31h20" stroke="${C.teal}" stroke-width="2"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="291" y="51" font-size="38" fill="${C.ivory}">종합경기장 본관</text>
      <text x="291" y="79" font-size="17" fill="${C.ivory}">안내 · 매표 · 대관</text>
      <rect x="0" y="104" width="160" height="62" fill="${C.navy}"/>
      <text x="80" y="143" font-size="26" fill="${C.ivory}">안내 · 매표</text>
      <rect x="160" y="104" width="68" height="62" fill="${C.teal}"/>
      <text x="194" y="143" font-size="24" fill="${C.ivory}">15-1</text>
      <rect x="228" y="104" width="100" height="62" fill="${C.butter}"/>
      <text x="278" y="143" font-size="25" fill="${C.navy}">출입구</text>
      <rect x="328" y="104" width="184" height="152" fill="${C.ivory}"/>
      <rect x="335" y="111" width="170" height="137" rx="4" fill="none" stroke="${C.teal}" stroke-width="3"/>
      <text x="420" y="137" font-size="19" fill="${C.navy}">우리동네 체육</text>
      <circle cx="418" cy="177" r="24" fill="${C.peach}"/>
      <path d="M394 176h48M418 153v48M400 160q30 15 33 34M399 194q28-15 35-34" fill="none" stroke="${C.clay}" stroke-width="2"/>
      <text x="420" y="222" font-size="17" fill="${C.navy}">함께 뛰어요!</text>
      <text x="420" y="241" font-size="12" fill="${C.navy}">이용 안내 09:00–18:00</text>
    </g>
    <g transform="translate(0 166)">
      <rect width="328" height="90" fill="${C.navy}"/>
      <rect x="9" y="8" width="310" height="70" fill="${C.sky}"/>
      <rect x="23" y="12" width="282" height="57" fill="${C.cream}"/>
      <path d="M25 13h24l-4 56H25zM282 13h23v56h-19z" fill="${C.ivory}"/>
      <rect x="207" y="29" width="68" height="7" fill="${C.sand}"/>
      <rect x="207" y="54" width="68" height="6" fill="${C.sand}"/>
      <path d="M216 15h15v7l-5 6h-5l-5-6zM223 27v5M218 32h10" fill="${C.brass}"/>
      <circle cx="254" cy="46" r="8" fill="${C.peach}"/>
      <path d="M246 46h16M254 38v16" stroke="${C.clay}" stroke-width="1"/>
      <rect x="69" y="37" width="110" height="33" rx="2" fill="${C.sand}"/>
      <rect x="65" y="34" width="118" height="7" fill="${C.ivory}"/>
      <rect x="98" y="15" width="34" height="21" rx="2" fill="${C.navy}"/>
      <rect x="103" y="19" width="25" height="13" fill="${C.teal}"/>
      <path d="M49 10h24L41 77H20zM158 10h10l-33 67h-10z" fill="${C.ivory}" opacity=".20"/>
    </g>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const ex = row.entrance.x, ez = row.entrance.z, back = -D / 2;

  // Original rear block and its low stone plinth; no site-sized ground plane.
  box(M.STONE, 0, .09, back + .85, 10.74, .18, 1.70);
  box(M.WALL, 0, 1.60, -1.65, 10.10, 2.84, 1.36, { res: 1, uv: 1.8 });
  box(M.STONE, 0, .31, -1.70, 10.18, .25, 1.56);
  box(M.NAVY, 0, 3.07, -1.70, 10.60, .13, 1.69);
  for (const x of [-5.30, 5.30]) box(M.WALL, x, 3.15, -1.70, .14, .25, 1.70);
  box(M.IVORY, 0, 3.15, back + .07, 10.74, .25, .14);
  box(M.IVORY, 0, 3.15, -.88, 10.60, .25, .12);

  // Five rows remain stepped in the same direction as the source grandstand.
  for (let r = 0; r < 5; r++) {
    const z = -.72 + r * .40, top = .36 + r * .32;
    box(M.WALL, .94, top / 2, z, 8.25, top, .43, { res: r === 4 ? 1 : 0, uv: 1.8 });
    box(M.IVORY, .94, top - .025, z + .205, 8.25, .05, .035);
    for (const [i, x] of [-2.82, -2.18, -1.54, -.90, .68, 1.32, 1.96, 2.60, 3.24, 3.88, 4.52].entries()) {
      const mat = (i + r) % 4 === 0 ? M.MINT : M.TEAL;
      box(mat, x, top + .15, z, .47, .075, .28);
      box(mat, x, top + .215, z + .125, .47, .43, .07);
    }
    // The middle aisle has intermediate half-height risers.
    box(M.STONE, -.12, top - .08, z - .10, .50, .16, .20);
  }
  for (const r of [0, 2, 4]) {
    const top = .36 + r * .32;
    box(M.IVORY, .18, top + .45, -.72 + r * .40, .035, .90, .035);
  }
  transform(box(M.IVORY, .18, 1.90, .08, .035, .035, Math.hypot(1.28, 1.60)), {
    rotX: -Math.atan2(1.28, 1.60) * 180 / Math.PI, about: [.18, 1.90, .08],
  });

  // Broad sage roof, slender supports and underside rafters, all at source height.
  roundedBox(M.ROOF, 0, H - .115, -.027, W, .17, 4.328, .038, { seg: 1, res: 5, uv: 2.4 });
  for (let x = -4.90; x < 5.1; x += .70) box(M.SAGE, x, H - .015, -.027, .018, .030, 4.25);
  for (const z of [-2.16, 2.10]) box(M.SAGE, 0, H - .015, z, 10.78, .030, .04);
  box(M.TEAL, 0, H - .175, 2.105, 10.70, .09, .065);
  box(M.IVORY, 0, H - .23, 2.075, 10.62, .045, .12);
  for (const x of [-5.20, 5.20]) {
    box(M.STONE, x, .13, 2.00, .30, .26, .30);
    box(M.TEAL, x, 1.89, 2.00, .115, 3.50, .115);
    box(M.SAGE, x, 3.51, 1.85, .13, .14, .50);
    const bx = Math.sign(x) * 4.98;
    transform(box(M.TEAL, bx, 3.30, 2.00, .07, .78, .07), {
      rotZ: Math.sign(x) * 36, about: [bx, 3.30, 2.00],
    });
  }
  for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) box(M.SAND, x, 3.51, -.08, .075, .17, 4.10);

  // Left office is a lower flat-roofed wing, with the entrance at the catalog anchor.
  box(M.STONE, ex, .09, .17, 1.70, .18, 4.33);
  box(M.WALL, ex, 1.36, .17, 1.60, 2.36, 4.272, { uv: 1.5, res: .9 });
  box(M.STONE, ex, .32, .17, 1.66, .28, 4.29);
  box(M.NAVY, ex, 2.58, .19, 1.74, .13, 4.39);
  for (const x of [ex - .88, ex + .88]) box(M.IVORY, x, 2.66, .19, .10, .22, 4.40);
  box(M.IVORY, ex, 2.66, -1.98, 1.78, .22, .10);
  box(M.IVORY, ex, 2.66, 2.39, 1.78, .22, .10);

  // Familiar long fascia with evenly spaced green corbels and a proper nameboard.
  roundedBox(M.WALL, .99, 2.53, 1.46, 8.70, .25, .43, .035, { seg: 1, res: 4 });
  box(M.IVORY, .99, 2.68, 1.46, 8.74, .06, .47);
  box(M.TEAL, 5.20, 2.60, 1.82, .13, .13, .46);
  for (const x of [-2.90, -1.90, -.90, .10, 1.10, 2.10, 3.10, 4.10, 5.10]) {
    box(M.SAGE, x, 2.73, 1.46, .24, .10, .30);
  }
  for (const x of [-1.2, 1.2]) box(M.TEAL, x, 3.35, 1.46, .045, .46, .045);
  roundedBox(M.TEAL, 0, 2.99, 1.48, 3.74, .76, .10, .04, { seg: 1, res: 4 });
  atlas(0, 2.99, 1.536, 3.63, .735, [0, 0, 512, 104]);

  // The entrance faces +z; its glass plane sits at precisely row.entrance.z.
  box(M.NAVY, ex, 1.21, ez - .048, .98, 2.06, .085);
  box(M.TEAL, ex, 1.20, ez - .005, .82, 1.99, .028);
  decal(M.GLASS, ex, 1.34, ez, .70, 1.54, '+z');
  for (const x of [ex - .455, ex + .455]) box(M.IVORY, x, 1.21, ez + .012, .055, 2.06, .05);
  box(M.IVORY, ex, 2.21, ez + .012, .96, .065, .05);
  box(M.IVORY, ex, .20, ez + .012, .96, .065, .05);
  box(M.IVORY, ex, 1.20, ez + .021, .035, 1.96, .035);
  box(M.STEEL, ex, 1.04, ez + .055, .62, .035, .045);
  box(M.STEEL, ex, .36, ez + .020, .76, .18, .018);
  atlas(ex, 1.62, ez + .026, .41, .254, [228, 104, 100, 62]);
  box(M.TEAL, ex, 2.39, ez - .0005, 1.13, .25, .080);
  atlas(ex, 2.39, ez + .040, 1.06, .225, [0, 104, 160, 62]);
  box(M.TEAL, ex - .63, 1.92, ez - .03, .29, .26, .09);
  atlas(ex - .63, 1.92, ez + .016, .27, .246, [160, 104, 68, 62]);
  box(M.NAVY, ex + .65, 2.15, ez + .028, .17, .22, .13);
  box(M.BUTTER, ex + .65, 2.15, ez + .088, .12, .145, .035);
  box(M.IVORY, ex + .65, 2.28, ez + .055, .23, .055, .16);
  const front = D / 2;
  box(M.STONE, ex, .045, (ez + front) / 2, 1.14, .09, front - ez);
  box(M.STONE, ex, .09, ez + .052, .99, .18, .105);
  box(M.SAND, ex, .183, ez + .015, .72, .006, .075);
  windowAt(ex + .812, 1.44, 1.12, 1.32, .88, '+x', true);
  faceBox(M.NAVY, ex + .827, 2.09, 1.12, 1.15, .24, .098, '+x');
  atlas(ex + .877, 2.09, 1.12, 1.15, .24, [0, 104, 160, 62], '+x');

  // Rear accommodation: framed panes, sills, office desks and trophy shelves.
  for (const x of [-3.75, -1.90, 0, 1.90, 3.75]) windowAt(x, 1.63, -2.343, 1.22, .90, '-z', true);
  box(M.TEAL, 0, 2.63, -2.33, 2.75, .57, .028);
  atlas(0, 2.63, -2.345, 2.72, .553, [0, 0, 512, 104], '-z');
  windowAt(5.067, 2.20, -1.68, .86, .52, '+x');
  windowAt(-5.067, 1.65, -1.68, .86, .90, '-x', true);

  // Roof drainage and roof-mounted ventilation on the uncovered rear strip.
  box(M.TEAL, 0, 3.05, back + .05, 10.68, .10, .10);
  for (const x of [-4.90, 4.90]) {
    cylinder(M.TEAL, x, 1.54, -2.49, .035, 2.93, { seg: 8, res: 4 });
    for (const y of [.42, 1.55, 2.75]) box(M.STEEL, x, y, -2.482, .11, .045, .09);
    box(M.TEAL, x, .09, -2.50, .075, .11, .13);
  }
  for (const x of [-2.9, 2.9]) {
    box(M.STEEL, x, 3.27, -2.33, .43, .27, .26);
    box(M.NAVY, x, 3.34, -2.468, .31, .08, .014);
    box(M.STEEL, x, 3.43, -2.33, .52, .055, .32);
  }

  // An outdoor AC condenser sits on wall brackets within the existing bounds.
  for (const z of [-1.88, -1.40]) box(M.NAVY, 5.17, .55, z, .28, .06, .06);
  roundedBox(M.STEEL, 5.20, .86, -1.64, .28, .53, .70, .035, { seg: 1, res: 1 });
  cylinder(M.NAVY, 5.350, .87, -1.70, .183, .015, { axis: 'x', seg: 12, res: 1 });
  cylinder(M.STEEL, 5.362, .87, -1.70, .050, .021, { axis: 'x', seg: 8, res: 1 });
  for (const y of [.75, .87, .99]) box(M.STEEL, 5.365, y, -1.70, .018, .015, .35);
  box(M.IVORY, 5.065, 1.27, -1.27, .045, .70, .045);

  // A lived-in front edge: wooden waiting bench, sports notice, plants and bins.
  // Shallow undercroft access retains the original little central service door.
  box(M.STONE, .94, .12, 1.112, 8.25, .24, .06);
  for (const x of [-2.95, -1.20, 1.25, 3.15, 4.93]) {
    box(M.IVORY, x, .95, 1.117, .10, 1.52, .07);
  }
  for (const x of [-1.96, 1.98]) {
    cylinder(M.SAND, x, 1.03, 1.103, .29, .04, { axis: 'z', seg: 12, res: 1 });
    atlas(x, 1.03, 1.126, .48, .466, [18, 20, 65, 63]);
  }
  box(M.NAVY, 0, .88, 1.118, .90, 1.52, .06);
  box(M.TEAL, 0, .88, 1.154, .77, 1.40, .025);
  decal(M.GLASS, 0, 1.02, 1.171, .62, 1.00, '+z');
  for (const x of [-.37, 0, .37]) box(M.IVORY, x, .88, 1.182, .035, 1.40, .025);
  box(M.IVORY, 0, 1.58, 1.182, .80, .045, .025);
  box(M.STEEL, 0, .84, 1.205, .60, .027, .025);
  box(M.STONE, 0, .06, 1.28, 1.05, .12, .28);
  box(M.STONE, 1.05, .055, 1.97, 8.21, .11, .83);
  for (const x of [2.15, 3.45]) {
    for (const z of [1.82, 2.15]) box(M.NAVY, x, .285, z, .07, .35, .07);
    box(M.NAVY, x, .423, 1.99, .075, .05, .48);
    box(M.NAVY, x, .60, 1.80, .06, .74, .06);
  }
  for (const z of [1.85, 1.99, 2.13]) box(M.WOOD, 2.80, .48, z, 1.76, .075, .105, { uv: .8 });
  for (const y of [.68, .84]) box(M.WOOD, 2.80, y, 1.79, 1.76, .115, .065, { uv: .8 });
  for (const [x, mat] of [[4.30, M.TEAL], [4.83, M.SKY]]) {
    roundedBox(mat, x, .41, 1.99, .40, .60, .38, .04, { seg: 1, res: 1 });
    box(M.NAVY, x, .72, 1.99, .43, .07, .41);
    box(M.DARK, x, .62, 2.185, .21, .075, .014);
    box(M.IVORY, x, .41, 2.185, .14, .13, .014);
  }
  box(M.TEAL, -2.52, 1.38, 1.75, .92, 1.28, .075);
  atlas(-2.52, 1.38, 1.795, .84, 1.16, [328, 104, 184, 152]);
  for (const x of [-2.86, -2.18]) box(M.TEAL, x, .43, 1.75, .045, .64, .045);
  box(M.STONE, -3.10, .055, 2.30, .44, .11, .44);
  planter(-3.10, 2.30);
  planter(-1.46, 2.01, M.SAND);

  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 },
      { name: 'Soft concrete and stone', texture: 1 },
      { name: 'Opaque sky-reflecting glass', texture: 2 },
      { name: 'Sage painted canopy', texture: 3 },
      { name: 'Korean stadium signs and ticket office drawing', texture: 4 },
      { name: 'Oak waiting bench', texture: 5 },
      ...['ivory', 'teal', 'navy', 'steel', 'charcoal', 'mint', 'sky', 'clay', 'sage', 'butter', 'sand', 'peach'].map((name) => ({ name, color: rgba(name) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 1501 }),
      await concreteTexture(P.warmGrey, { size: 128, seed: 1502 }),
      await glassTexture({ tint: P.sky, size: 128, seed: 1503 }),
      await paintTexture(P.sage, { size: 128, seed: 1504, chips: .997, under: P.sage }),
      await signAtlas(),
      await woodTexture('oak', { size: 128, seed: 1505 }),
    ],
    bake: { rays: 48, far: .95, strength: .30 },
  };
}
