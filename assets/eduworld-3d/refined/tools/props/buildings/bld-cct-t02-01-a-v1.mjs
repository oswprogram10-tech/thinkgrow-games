// The original low, three-bay Korean bus garage: broad transverse gable,
// cream piers, rolled shutters and the staff entrance at the far-left front.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE, WOODS, plasterTexture, metalTexture, brickTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, roof: 1, brick: 2, concrete: 3, glass: 4, print: 5,
  ivory: 6, teal: 7, mint: 8, dark: 9, steel: 10, butter: 11,
  clay: 12, sage: 13, wood: 14, navy: 15, sky: 16, peach: 17,
};
const rgb = color => `rgb(${color.join(',')})`;
const solid = (name, color) => ({ name, color: [...color.map(v => v / 255), 1] });
const soft = { seg: 1, res: 20 };
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgb(v)]));

// All small notices and the opaque dispatch-room illustration share one atlas.
async function signs() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect x="0" y="0" width="256" height="64" rx="7" fill="${C.teal}"/>
    <rect x="3" y="3" width="250" height="58" rx="5" fill="none" stroke="${C.cream}" stroke-width="2"/>
    <rect x="12" y="14" width="39" height="32" rx="6" fill="${C.ivory}"/>
    <rect x="17" y="19" width="29" height="14" rx="2" fill="${C.navy}"/>
    <path d="M31 19v14M18 39h7M38 39h7" stroke="${C.teal}" stroke-width="3"/>
    <circle cx="21" cy="48" r="4" fill="${C.charcoal}"/><circle cx="43" cy="48" r="4" fill="${C.charcoal}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="151" y="42" font-size="31" font-weight="bold" fill="${C.ivory}">버스 차고동</text>
      <rect x="0" y="64" width="128" height="32" fill="${C.navy}"/>
      <text x="64" y="88" font-size="23" fill="${C.ivory}">출입구</text>
      <rect x="128" y="64" width="128" height="32" fill="${C.butter}"/>
      <text x="192" y="88" font-size="22" fill="${C.charcoal}">안전 제일</text>
      <rect x="0" y="96" width="64" height="32" fill="${C.teal}"/>
      <text x="32" y="121" font-size="26" font-weight="bold" fill="${C.ivory}">01</text>
      <rect x="64" y="96" width="64" height="32" fill="${C.teal}"/>
      <text x="96" y="121" font-size="26" font-weight="bold" fill="${C.ivory}">02</text>
      <rect x="128" y="96" width="64" height="32" fill="${C.navy}"/>
      <text x="160" y="119" font-size="21" fill="${C.ivory}">12-3</text>
      <rect x="192" y="96" width="64" height="32" fill="${C.cream}"/>
      <text x="224" y="121" font-size="25" font-weight="bold" fill="${C.teal}">A동</text>
      <rect x="0" y="128" width="128" height="32" fill="${C.navy}"/>
      <text x="64" y="152" font-size="23" fill="${C.butter}">마을버스</text>
      <rect x="128" y="128" width="128" height="32" fill="${C.mint}"/>
      <text x="192" y="152" font-size="23" fill="${C.navy}">배차실</text>
    </g>
    <rect x="0" y="160" width="128" height="96" fill="${C.sky}"/>
    <rect x="6" y="168" width="116" height="80" fill="${C.cream}"/>
    <rect x="12" y="176" width="37" height="26" rx="2" fill="${C.sand}"/>
    <path d="M17 182h26m-26 6h19m-19 6h24" stroke="${C.ivory}" stroke-width="3"/>
    <rect x="77" y="177" width="28" height="33" fill="${C.navy}"/>
    <path d="M81 186h20m-20 7h20m-20 7h15" stroke="${C.ivory}" stroke-width="2"/>
    <rect x="22" y="221" width="88" height="8" rx="2" fill="${rgb(WOODS.oak.base)}"/>
    <path d="M28 229v17m75-17v17" stroke="${C.charcoal}" stroke-width="4"/>
    <rect x="52" y="203" width="25" height="17" rx="2" fill="${C.charcoal}"/>
    <rect x="55" y="206" width="19" height="11" fill="${C.teal}"/>
    <path d="M64 220v4" stroke="${C.charcoal}" stroke-width="4"/>
    <rect x="92" y="211" width="8" height="11" fill="${C.clay}"/>
    <path d="M96 212v-12m0 8l-6-7m6 4l6-8" stroke="${C.sage}" stroke-width="4"/>
    <path d="M4 164l72 89m-39-89l64 81" stroke="${C.white}" opacity=".22" stroke-width="5"/>
    <rect x="128" y="160" width="128" height="96" fill="${C.ivory}"/>
    <rect x="133" y="165" width="118" height="25" fill="${C.teal}"/>
    <text x="192" y="184" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${C.ivory}">운행 안내</text>
    <g stroke="${C.warmGrey}" stroke-width="2"><path d="M141 204h103M141 219h103M141 234h103M174 196v47M209 196v47"/></g>
    <g fill="${C.navy}"><rect x="142" y="197" width="23" height="3"/><rect x="181" y="208" width="19" height="3"/><rect x="216" y="223" width="24" height="3"/></g>
  </svg>`, 256, 256);
}

function label(tile, x, y, z, w, h, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face);
  const [a, b, tw, th] = tile.map(v => v / 256);
  p.uvs = [a, b + th, a + tw, b + th, a + tw, b, a, b];
  return p;
}

function windowAt(face, x, y, z, w, h, room = false) {
  const side = face.endsWith('x');
  const sign = face.startsWith('-') ? -1 : 1;
  const at = (u, v, offset) => side
    ? [x + sign * offset, y + v, z - sign * u]
    : [x + sign * u, y + v, z + sign * offset];
  const part = (mat, u, v, offset, a, b, thick) => {
    const p = at(u, v, offset);
    return box(mat, ...p, side ? thick : a, b, side ? a : thick);
  };
  part(M.navy, 0, 0, 0, w + .14, h + .14, .07);
  const g = at(0, 0, .039);
  if (room) label([0, 160, 128, 96], ...g, w, h, face);
  else decal(M.glass, ...g, w, h, face);
  for (const u of [-w / 2, w / 2]) part(M.ivory, u, 0, .058, .065, h + .10, .065);
  for (const v of [-h / 2, h / 2]) part(M.ivory, 0, v, .058, w + .12, .065, .065);
  part(M.ivory, 0, 0, .066, .048, h, .04);
  part(M.ivory, 0, -h / 2 - .075, .075, w + .23, .085, .18);
}

function pot(x, z, scale = 1) {
  const base = .26 * scale;
  cylinder(M.clay, x, base / 2, z, .17 * scale, base, { seg: 8, res: 10 });
  cylinder(M.ivory, x, base - .018, z, .182 * scale, .045 * scale, { seg: 8, res: 10 });
  cylinder(M.dark, x, base + .008, z, .144 * scale, .016, { seg: 8, res: 10 });
  box(M.wood, x, base + .14 * scale, z, .027, .28 * scale, .027);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const p = roundedBox(i % 2 ? M.sage : M.mint, x + Math.cos(a) * .07 * scale,
      base + (.23 + (i % 2) * .08) * scale, z + Math.sin(a) * .07 * scale,
      .19 * scale, .21 * scale, .16 * scale, .055 * scale, soft);
    transform(p, { rotY: i * 55, about: [x, base + .25 * scale, z] });
  }
}

function bus() {
  const x = 2.34, z = .89;
  // The small town bus is well behind the garage opening, on four tyres.
  for (const side of [-1, 1]) for (const axle of [-.95, 1.12]) {
    cylinder(M.dark, x + side * .744, .46, z + axle, .28, .16, { axis: 'x', seg: 10, res: 10 });
    cylinder(M.steel, x + side * .831, .46, z + axle, .145, .018, { axis: 'x', seg: 10, res: 10 });
  }
  roundedBox(M.mint, x, 1.41, z, 1.62, 1.86, 3.50, .10, soft);
  roundedBox(M.ivory, x, 2.37, z, 1.66, .16, 3.51, .07, soft);
  box(M.teal, x, .86, z + 1.756, 1.57, .53, .028);
  box(M.butter, x, 1.15, z + 1.772, 1.56, .08, .025);
  decal(M.glass, x, 1.89, z + 1.758, 1.38, .70, '+z');
  box(M.ivory, x, 1.89, z + 1.776, .045, .72, .032);
  box(M.navy, x, 2.29, z + 1.77, 1.22, .21, .04);
  label([0, 128, 128, 32], x, 2.29, z + 1.794, 1.12, .18);
  for (const s of [-1, 1]) {
    box(M.butter, x + s * .58, .94, z + 1.789, .24, .15, .04);
    box(M.steel, x + s * .86, 1.97, z + 1.53, .14, .035, .045);
    box(M.navy, x + s * .94, 1.94, z + 1.55, .12, .24, .10);
    for (const wz of [-.82, .20, 1.12]) {
      decal(M.glass, x + s * .817, 1.91, z + wz, .77, .65, s > 0 ? '+x' : '-x');
      box(M.ivory, x + s * .827, 1.91, z + wz + .41, .03, .74, .045);
    }
  }
  box(M.navy, x, .61, z + 1.79, 1.58, .13, .10);
  for (let i = 0; i < 3; i++) box(M.dark, x, .90 + i * .055, z + 1.806, .46, .022, .015);
  box(M.butter, x, .69, z + 1.848, .34, .12, .015);
  for (const s of [-1, 1]) {
    const p = box(M.navy, x + s * .29, 1.67, z + 1.789, .037, .30, .024);
    transform(p, { rotZ: s * -25, about: [x + s * .29, 1.67, z + 1.789] });
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  // Foundation, cream shell and brick splash courses; front piers stay in
  // the original three-module rhythm rather than becoming a new facade.
  box(M.concrete, 0, .09, -.04, 7.12, .18, 7.172, { uv: 2.4, res: 1.8 });
  for (const sx of [-1, 1]) {
    box(M.wall, sx * 3.40, 1.76, -.02, .14, 3.16, 6.93, { uv: 2.4, res: 1.0 });
    box(M.brick, sx * 3.412, .44, -.02, .155, .52, 6.94, { uv: 1.8 });
  }
  box(M.wall, 0, 1.76, -3.40, 6.80, 3.16, .16, { uv: 2.4, res: 1.0 });
  box(M.brick, 0, .44, -3.493, 6.80, .52, .045, { uv: 1.8 });
  for (const x of [-3.50, -1.17, 1.17, 3.50]) {
    box(M.ivory, x, 1.72, 3.48, .15, 3.08, .20);
    box(M.brick, x, .39, 3.491, .19, .42, .24, { uv: 1.8 });
    box(M.ivory, x, 3.13, 3.48, .22, .17, .24);
  }
  box(M.wall, 0, 3.20, 3.47, 7.10, .28, .24, { uv: 2.4, res: 1 });
  box(M.ivory, 0, 3.32, 3.495, 7.14, .11, .25);

  // Broad low gable, ridge running in x as in the source. Gutters determine
  // the exact catalog depth; the rounded ridge determines the exact height.
  prism(M.roof, M.wall, 0, 3.34, 0, W - .004, 7.45, .785, { ridge: 'x', slab: .10, uv: 2.2, res: 1.8 });
  roundedBox(M.roof, 0, H - .055, 0, W, .11, .17, .035, soft);
  const angle = Math.atan2(.785, 3.725) * 180 / Math.PI;
  for (const s of [-1, 1]) {
    box(M.ivory, 0, 3.325, s * 3.713, W, .125, .095);
    box(M.teal, 0, 3.33, s * (D / 2 - .058), W, .105, .116);
    for (let x = -3.36; x <= 3.4; x += .56) {
      const seam = box(M.roof, 0, 0, 0, .024, .025, Math.hypot(3.725, .785));
      transform(seam, { rotX: s * angle, move: [x, 3.34 + .785 / 2 + .054, s * 3.725 / 2] });
    }
  }
  for (const x of [-3.59, 3.59]) {
    cylinder(M.teal, x, 1.72, -3.50, .042, 3.08, { seg: 8, res: 10 });
    box(M.teal, x, 3.28, -3.64, .085, .085, .32);
    for (const y of [.51, 2.20]) box(M.steel, x, y, -3.49, .14, .04, .12);
    box(M.concrete, x, .11, -3.50, .18, .22, .24);
  }
  for (const x of [-1.35, 1.35]) {
    cylinder(M.steel, x, 3.865, -1.75, .13, .31, { seg: 10, res: 10 });
    cylinder(M.navy, x, 4.025, -1.75, .19, .055, { seg: 10, res: 10 });
    cylinder(M.steel, x, 3.77, -1.75, .21, .055, { seg: 10, res: 10 });
  }

  // Dispatch office in the left structural module. The entrance face is
  // exactly (row.entrance.x, row.entrance.z), facing the required +z.
  box(M.wall, -1.93, 1.57, 3.45, 1.22, 2.78, .17, { uv: 2.4 });
  box(M.wall, -3.48, 1.57, 3.45, .12, 2.78, .17);
  box(M.wall, -2.36, 2.76, 3.45, 2.19, .55, .17);
  const ex = row.entrance.x, ez = row.entrance.z;
  for (const x of [ex - .44, ex + .44]) box(M.ivory, x, 1.28, ez - .10, .08, 2.20, .22);
  box(M.ivory, ex, 2.32, ez - .10, .96, .12, .22);
  box(M.teal, ex, 1.22, ez - .030, .80, 2.08, .060);
  decal(M.glass, ex, 1.61, ez + .001, .64, 1.04, '+z');
  for (const x of [ex - .35, ex + .35]) box(M.ivory, x, 1.61, ez + .009, .044, 1.14, .025);
  box(M.ivory, ex, 1.07, ez + .010, .73, .055, .028);
  for (const x of [ex - .20, ex, ex + .20]) box(M.mint, x, .62, ez + .008, .026, .64, .023);
  box(M.butter, ex + .25, 1.14, ez + .025, .045, .22, .032);
  box(M.concrete, ex, .04, 3.689, 1.10, .08, .27);
  box(M.concrete, ex, .13, 3.585, 1.02, .10, .31);
  label([0, 64, 128, 32], ex, 2.13, ez + .027, .64, .16);
  windowAt('+z', -1.94, 1.66, 3.55, .92, 1.14, true);
  label([128, 128, 128, 32], -1.94, 2.44, 3.57, .83, .20);
  box(M.navy, ex, 2.93, 3.56, .48, .20, .035);
  label([128, 96, 64, 32], ex, 2.93, 3.582, .42, .16);
  box(M.navy, ex - .31, 2.50, 3.59, .16, .24, .12);
  box(M.butter, ex - .31, 2.50, 3.66, .12, .15, .06);
  const awning = box(M.teal, -2.37, 2.69, 3.64, 2.23, .06, .34);
  transform(awning, { rotX: 12, about: [-2.37, 2.69, 3.64] });
  for (let i = 0; i < 5; i++) {
    const stripe = box(M.ivory, -3.34 + i * .43, 2.727, 3.64, .19, .012, .34);
    transform(stripe, { rotX: 12, about: [-3.34 + i * .43, 2.69, 3.64] });
  }

  // Raised shutters, bay numbers, guide stripes and ceiling-hung task lights.
  for (const [index, x] of [0, 2.34].entries()) {
    roundedBox(M.teal, x, 2.97, 3.55, 2.15, .23, .23, .035, soft);
    for (let i = 0; i < 3; i++) box(M.steel, x, 2.83 + i * .075, 3.682, 2.08, .024, .025);
    box(M.ivory, x - .78, 2.72, 3.66, .36, .33, .08);
    label([index * 64, 96, 64, 32], x - .78, 2.67, 3.706, .29, .18);
    for (const dx of [-.84, .84]) box(M.butter, x + dx, .185, .10, .055, .01, 6.34);
    box(M.butter, x, .186, 3.20, 1.72, .012, .065);
    for (const z of [-1.75, 1.20]) {
      box(M.navy, x, 3.15, z, 1.14, .065, .24);
      box(M.ivory, x, 3.11, z, 1.04, .025, .17);
      const roofUnder = 3.34 + .785 * (1 - Math.abs(z) / 3.725) - .04;
      for (const dx of [-.45, .45]) {
        box(M.steel, x + dx, (3.17 + roofUnder) / 2, z, .025, roofUnder - 3.17, .025);
      }
    }
  }
  for (const x of [-.92, .92, 1.42, 3.27]) {
    box(M.butter, x, .57, 3.58, .075, .63, .04);
    for (let i = 0; i < 3; i++) box(M.navy, x, .35 + i * .20, 3.606, .077, .075, .015);
  }
  for (const x of [-.82, .82]) box(M.navy, x, .91, -3.10, .065, 1.46, .065);
  for (const y of [.53, 1.16, 1.63]) box(M.wood, 0, y, -3.10, 1.81, .07, .47);
  for (let i = 0; i < 5; i++) box(i % 2 ? M.mint : M.butter, -.60 + i * .29, 1.33, -3.11, .19, .26, .28);
  box(M.clay, .65, .68, 1.84, .46, .77, .44);
  box(M.navy, .65, 1.09, 1.84, .50, .055, .47);
  for (const y of [.53, .72, .91]) box(M.ivory, .65, y, 2.069, .19, .025, .022);
  for (const x of [.48, .82]) for (const z of [1.69, 1.99]) cylinder(M.dark, x, .24, z, .06, .065, { axis: 'x', seg: 8, res: 10 });
  box(M.navy, .65, .205, 1.84, .37, .05, .30);
  cylinder(M.clay, 1.015, .56, 3.25, .09, .54, { seg: 8, res: 10 });
  box(M.dark, 1.015, .86, 3.25, .16, .06, .05);
  label([128, 64, 128, 32], .0, 2.34, -3.30, 1.36, .34);
  bus();

  // Main Korean garage sign, backed by two mounts attached to the lintel.
  for (const x of [-.80, .80]) box(M.navy, x, 3.40, 3.57, .055, .51, .15);
  roundedBox(M.ivory, 0, 3.51, 3.676, 3.04, .64, .12, .045, soft);
  label([0, 0, 256, 64], 0, 3.51, 3.741, 2.92, .57);

  // Side glazing, rear service door, an AC on brackets, downpipes and a
  // sheltered staff bench. Every prop remains within the original footprint.
  for (const face of ['+x', '-x']) for (const z of [-1.97, .12, 2.02]) {
    windowAt(face, face === '+x' ? 3.49 : -3.49, 2.32, z, 1.28, .74);
  }
  for (const x of [-1.94, -.14]) windowAt('-z', x, 2.05, -3.51, 1.30, 1.04);
  box(M.ivory, 1.48, 1.22, -3.515, .96, 2.08, .08);
  box(M.teal, 1.48, 1.20, -3.564, .80, 2.00, .036);
  decal(M.glass, 1.48, 1.70, -3.586, .59, .68, '-z');
  box(M.butter, 1.75, 1.11, -3.604, .04, .20, .028);
  box(M.concrete, 1.48, .09, -3.61, 1.06, .18, .39);
  box(M.teal, 1.48, 2.39, -3.61, 1.24, .08, .34);
  label([192, 96, 64, 32], 1.48, 2.58, -3.523, .40, .20, '-z');
  box(M.ivory, 3.59, 1.14, -1.34, .20, .63, .93);
  cylinder(M.navy, 3.696, 1.14, -1.47, .23, .012, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.steel, 3.704, 1.14, -1.47, .105, .008, { axis: 'x', seg: 10, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, 3.701, 1.00 + i * .064, -1.03, .015, .022, .20);
  for (const z of [-1.66, -1.00]) box(M.navy, 3.57, .80, z, .25, .06, .07);
  box(M.ivory, 3.56, 1.50, -2.80, .13, .49, .34);
  box(M.navy, 3.631, 1.61, -2.80, .02, .15, .21);
  cylinder(M.teal, 3.50, .79, -2.80, .023, .95, { seg: 8, res: 10 });
  for (const x of [-1.68, -.45]) {
    box(M.navy, x, .25, -3.61, .075, .50, .26);
    box(M.navy, x, .66, -3.52, .055, .72, .055);
  }
  for (const z of [-3.52, -3.63, -3.74]) box(M.wood, -1.06, .51, z, 1.65, .065, .08);
  for (const y of [.76, .94]) box(M.wood, -1.06, y, -3.54, 1.65, .12, .06);
  pot(-2.93, -3.57, .92);
  for (const [x, mat] of [[2.64, M.mint], [3.16, M.sky]]) {
    roundedBox(mat, x, .35, -3.57, .41, .70, .40, .045, soft);
    box(M.navy, x, .72, -3.57, .45, .08, .44);
    box(M.ivory, x, .48, -3.795, .17, .15, .013);
  }
  box(M.navy, -2.79, 1.41, -3.524, .55, .76, .05);
  label([128, 160, 128, 96], -2.79, 1.41, -3.553, .49, .69, '-z');

  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 },
      { name: 'Muted teal standing-seam roof', texture: 1 },
      { name: 'Clay brick splash courses', texture: 2 },
      { name: 'Speckled concrete', texture: 3 },
      { name: 'Opaque reflected glazing', texture: 4 },
      { name: 'Korean signs and dispatch-room illustration', texture: 5 },
      solid('Ivory trim', PALETTE.ivory), solid('Teal enamel', PALETTE.teal),
      solid('Mint bus and bin', PALETTE.mint), solid('Rubber and shadow', PALETTE.charcoal),
      solid('Galvanized fittings', PALETTE.steel), solid('Safety butter yellow', PALETTE.butter),
      solid('Terracotta and tool chest', PALETTE.clay), solid('Sage foliage', PALETTE.sage),
      solid('Oak bench and shelves', WOODS.oak.base), solid('Navy metal', PALETTE.navy),
      solid('Sky blue recycling bin', PALETTE.sky), solid('Peach accent', PALETTE.peach),
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { size: 256 }),
      await metalTexture(PALETTE.teal, { size: 128 }),
      await brickTexture(PALETTE.clay, { rows: 8, size: 256 }),
      await concreteTexture(PALETTE.warmGrey, { size: 128 }),
      await glassTexture({ tint: PALETTE.sky, size: 128 }),
      await signs(),
    ],
    bake: { rays: 48, far: 1.0, strength: .42 },
  };
}
