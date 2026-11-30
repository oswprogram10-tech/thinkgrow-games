import { box, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, brickTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

// Expanded single-screen neighborhood cinema: broad slate gable, attached low lobby,
// ticket counter and a deep, lamp-lined marquee at the original front entrance.
const P = PALETTE;
const rgba = c => [...c.map(v => v / 255), 1];
const hex = c => `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
const M = { wall: 0, roof: 1, glass: 2, print: 3, brick: 4, stone: 5, ivory: 6, navy: 7, teal: 8,
  sage: 9, clay: 10, peach: 11, wood: 12, steel: 13, butter: 14, dark: 15, leaf: 16, cream: 17, mint: 18 };

function makeAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${c.cream}"/>
    <rect x="4" y="4" width="504" height="108" rx="12" fill="${c.clay}" stroke="${c.cream}" stroke-width="7"/>
    <circle cx="54" cy="56" r="34" fill="${c.butter}"/><circle cx="54" cy="56" r="22" fill="${c.clay}"/>
    <circle cx="44" cy="47" r="5" fill="${c.butter}"/><circle cx="64" cy="65" r="5" fill="${c.butter}"/>
    <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <text x="292" y="57" font-size="48" font-weight="700" fill="${c.cream}">단관극장</text>
      <text x="292" y="91" font-size="19" fill="${c.butter}">우리 동네 영화관 · 오늘도 좋은 영화</text>
    </g>
    <g>
      <rect x="2" y="120" width="116" height="160" rx="5" fill="${c.sky}"/><circle cx="60" cy="177" r="35" fill="${c.butter}"/><circle cx="69" cy="169" r="8" fill="${c.sky}"/>
      <path d="M8 240Q31 213 52 232T112 226v45H8z" fill="${c.navy}"/><text x="60" y="265" font-size="15" text-anchor="middle" fill="${c.cream}">별빛 여행</text>
      <rect x="126" y="120" width="116" height="160" rx="5" fill="${c.lilac}"/><circle cx="185" cy="181" r="30" fill="${c.peach}"/>
      <path d="M147 224q38-48 76 0v34h-76z" fill="${c.teal}"/><text x="184" y="265" font-size="15" text-anchor="middle" fill="${c.cream}">여름의 약속</text>
      <rect x="250" y="120" width="116" height="160" rx="5" fill="${c.sage}"/><path d="M264 239l42-77 44 77z" fill="${c.wood || c.sand}"/>
      <path d="M274 231l31-50 32 50z" fill="${c.leaf}"/><text x="308" y="265" font-size="15" text-anchor="middle" fill="${c.navy}">숲속 친구</text>
      <rect x="374" y="120" width="116" height="160" rx="5" fill="${c.butter}"/><path d="M431 146l9 28 29 1-23 18 9 28-24-16-23 17 8-29-23-18 29 1z" fill="${c.clay}"/>
      <text x="432" y="265" font-size="15" text-anchor="middle" fill="${c.navy}">달빛 극장</text>
    </g>
    <g font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <rect x="4" y="294" width="124" height="64" rx="8" fill="${c.teal}"/><text x="66" y="336" font-size="28" font-weight="700" fill="${c.cream}">매표소</text>
      <rect x="136" y="294" width="124" height="64" rx="8" fill="${c.sage}"/><text x="198" y="336" font-size="26" font-weight="700" fill="${c.navy}">영업중</text>
      <rect x="268" y="294" width="124" height="64" rx="8" fill="${c.navy}"/><text x="330" y="336" font-size="24" fill="${c.cream}">상영시간표</text>
      <rect x="400" y="294" width="108" height="64" rx="8" fill="${c.peach}"/><text x="454" y="336" font-size="24" fill="${c.navy}">12-3</text>
      <rect x="4" y="374" width="208" height="126" rx="8" fill="${c.cream}" stroke="${c.clay}" stroke-width="6"/>
      <path d="M34 437q0-38 27-38t27 38v23H34z" fill="${c.butter}"/><path d="M40 423q21-25 42 0" fill="none" stroke="${c.clay}" stroke-width="5"/>
      <text x="148" y="420" font-size="28" font-weight="700" fill="${c.clay}">팝콘</text><text x="148" y="457" font-size="20" fill="${c.navy}">3,000원</text>
      <rect x="224" y="374" width="284" height="126" rx="8" fill="${c.navy}"/><text x="366" y="410" font-size="22" fill="${c.butter}">오늘의 상영</text>
      <text x="366" y="444" font-size="19" fill="${c.cream}">10:30 · 13:00 · 15:30</text><text x="366" y="474" font-size="19" fill="${c.cream}">가족과 함께 만나요</text>
    </g>
  </svg>`;
  return drawing(svg, 512, 512);
}

function print(x, y, z, w, h, facing, region) {
  const q = decal(M.print, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = region;
  const u0 = sx / 512, u1 = (sx + sw) / 512, v0 = sy / 512, v1 = (sy + sh) / 512;
  q.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return q;
}

function frontWindow(x, y, w, h, z, posterRegion = null) {
  box(M.navy, x, y, z - .012, w + .16, h + .16, .10);
  decal(M.glass, x, y, z + .045, w, h, '+z');
  for (const s of [-1, 1]) box(M.ivory, x + s * (w / 2 + .04), y, z + .09, .075, h + .20, .10);
  for (const s of [-1, 1]) box(M.ivory, x, y + s * (h / 2 + .04), z + .09, w + .16, .075, .10);
  box(M.teal, x, y, z + .105, .045, h, .045);
  box(M.ivory, x, y - .11, z + .105, w, .035, .045);
  box(M.stone, x, y - h / 2 - .14, z + .12, w + .28, .10, .26);
  if (posterRegion) {
    box(M.cream, x, y, z + .14, w * .66, h * .82, .035);
    print(x, y, z + .162, w * .62, h * .78, '+z', posterRegion);
  }
}

function sideWindow(side, z, y = 2.0, w = 1.14, h = .78) {
  const x = side * 4.08, paneX = side * 4.15;
  box(M.navy, x, y, z, .10, h + .14, w + .14);
  decal(M.glass, paneX, y, z, w, h, side > 0 ? '+x' : '-x');
  for (const s of [-1, 1]) box(M.ivory, side * 4.18, y, z + s * (w / 2 + .035), .10, h + .18, .07);
  for (const s of [-1, 1]) box(M.ivory, side * 4.18, y + s * (h / 2 + .035), z, .10, .07, w + .18);
  box(M.teal, side * 4.20, y, z, .06, h, .04);
  box(M.stone, side * 4.20, y - h / 2 - .12, z, .24, .10, w + .27);
}

function drainpipe(x, z, top = 3.08) {
  cylinder(M.steel, x, top / 2 + .12, z, .055, top - .24, { seg: 8, res: 10 });
  for (const y of [.48, 1.62, 2.78]) box(M.navy, x, y, z, .15, .055, .12);
  box(M.steel, x, .19, z + .06, .12, .11, .22);
}

function ac(side, z, y = 1.18) {
  const x = side * 4.13;
  box(M.steel, x, y, z, .36, .66, .92);
  box(M.ivory, side * 4.32, y, z, .05, .53, .78);
  cylinder(M.navy, side * 4.32, y, z, .20, .035, { axis: 'x', seg: 10, res: 2 });
  cylinder(M.steel, side * 4.345, y, z, .15, .025, { axis: 'x', seg: 10, res: 2 });
  for (const a of [0, 60, 120]) {
    const blade = box(M.navy, side * 4.36, y, z, .012, .27, .025);
    transform(blade, { rotX: a, about: [side * 4.36, y, z] });
  }
  box(M.steel, side * 4.15, y - .40, z, .43, .07, 1.02);
}

function planter(x, z, scale = 1) {
  box(M.clay, x, .28 * scale, z, .54 * scale, .50 * scale, .48 * scale);
  box(M.ivory, x, .48 * scale, z, .59 * scale, .075 * scale, .53 * scale);
  box(M.dark, x, .53 * scale, z, .47 * scale, .035, .41 * scale);
  for (const [dx, dz, h, a] of [[-.13, -.03, .52, -22], [.12, .04, .61, 27], [0, .12, .48, -8], [.02, -.14, .56, 17]]) {
    const leaf = box(M.leaf, x + dx * scale, .49 * scale + h * scale / 2, z + dz * scale, .13 * scale, h * scale, .075 * scale);
    transform(leaf, { rotZ: a, about: [x + dx * scale, .49 * scale + h * scale / 2, z + dz * scale] });
  }
}

function bench(x, z) {
  for (const s of [-1, 1]) {
    box(M.navy, x + s * .60, .30, z, .08, .42, .34);
    box(M.navy, x + s * .60, .64, z - .14, .07, .74, .07);
  }
  for (const y of [.48, .61, .75]) box(M.wood, x, y, z, 1.58, .065, .13);
  box(M.wood, x, .87, z - .15, 1.58, .13, .06);
  box(M.wood, x, 1.04, z - .15, 1.58, .13, .06);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const ex = row.entrance?.x ?? -1.3674;
  const ez = row.entrance?.z ?? 3.95595;
  const eave = 3.20, roofRise = 2.18, roofDepth = 8.22, roofWidth = 8.46, roofZ = -.20;

  // Full-footprint paving fixes the catalog envelope and gives the low foyer a clear plinth.
  box(M.stone, 0, .06, 0, W, .12, D, { uv: 1.6 });
  box(M.brick, 0, .29, -.20, 8.26, .38, 7.94, { uv: 1.5 });
  box(M.wall, 0, 1.78, -.20, 8.12, 2.62, 7.86, { uv: 2.0, res: 1.4 });
  box(M.ivory, 0, .56, -.20, 8.30, .12, 8.02);

  // Original low single-storey auditorium with a broad, slate-coloured gable roof.
  prism(M.roof, M.wall, 0, eave, roofZ, roofWidth, roofDepth, roofRise,
    { ridge: 'x', slab: .10, uv: 1.5, res: 1.1 });
  box(M.navy, 0, 5.41, roofZ, 8.38, .14, .17);
  for (const z of [roofZ - roofDepth / 2 + .05, roofZ + roofDepth / 2 - .05]) {
    box(M.steel, 0, 3.16, z, 8.38, .13, .16);
    for (const x of [-3.85, -2.65, -1.45, -.25, .95, 2.15, 3.35]) box(M.wood, x, 3.045, z, .055, .10, .16);
  }
  for (const x of [-4.02, 4.02]) box(M.ivory, x, 3.12, roofZ, .10, .16, 7.80);

  // Expanded front lobby: lower, wider-than-deep, with the door exactly on the catalog entrance.
  box(M.wall, ex, 1.42, 3.14, 5.70, 2.60, 1.56, { uv: 1.6 });
  box(M.brick, ex, .32, 3.14, 5.76, .32, 1.60, { uv: 1.0 });
  box(M.ivory, ex, 2.72, 3.15, 5.86, .14, 1.70);
  box(M.sage, ex, 2.47, 4.10, 5.88, .12, .52);
  box(M.ivory, ex, 2.385, 4.10, 5.94, .05, .55);
  for (const x of [ex - 2.68, ex + 2.68]) {
    const bracket = box(M.steel, x, 2.20, 4.02, .06, .43, .06);
    transform(bracket, { rotX: -37, about: [x, 2.20, 4.02] });
  }

  // Ticket-office and lobby glazing, with framed poster cases at street eye level.
  frontWindow(ex - 1.88, 1.62, .94, 1.18, 3.955, [2, 120, 116, 160]);
  frontWindow(ex + 1.72, 1.62, 1.04, 1.18, 3.955, [126, 120, 116, 160]);
  frontWindow(2.70, 2.12, 1.04, .55, 3.785);
  box(M.cream, 2.70, 2.12, 3.87, 1.16, .68, .10);
  print(2.70, 2.12, 3.93, .98, .48, '+z', [4, 294, 124, 64]);
  box(M.ivory, 2.70, 2.53, 3.91, 1.24, .26, .09);
  print(2.70, 2.53, 3.965, 1.13, .19, '+z', [4, 294, 124, 64]);

  // Recessed teal glass door; leaf centre matches (x,z) in row. Frame, lock, pull and entry light.
  box(M.navy, ex, 1.19, ez - .015, 1.32, 2.26, .13);
  box(M.teal, ex, 1.18, ez, 1.13, 2.10, .07);
  decal(M.glass, ex - .12, 1.48, ez + .041, .60, .88, '+z');
  box(M.ivory, ex, 2.24, ez + .058, 1.16, .06, .05);
  box(M.ivory, ex, .17, ez + .058, 1.16, .07, .05);
  box(M.butter, ex + .39, 1.06, ez + .075, .055, .30, .055);
  box(M.butter, ex + .34, .99, ez + .075, .16, .045, .07);
  box(M.stone, ex, .13, 4.09, 1.46, .16, .38);
  box(M.stone, ex, .075, 4.30, 1.78, .12, .18);
  box(M.navy, ex + .93, 2.28, 4.00, .22, .30, .12);
  box(M.butter, ex + .93, 2.28, 4.07, .14, .18, .05);

  // Large Korean cinema fascia and warm marquee bulbs are legible at street distance.
  box(M.clay, ex, 3.05, 3.99, 4.98, .80, .14);
  box(M.ivory, ex, 3.05, 4.075, 5.08, .72, .035);
  print(ex, 3.05, 4.098, 4.94, .68, '+z', [0, 0, 512, 112]);
  for (let i = 0; i < 13; i++) {
    const x = ex - 2.35 + i * 2.35 / 6;
    cylinder(M.butter, x, 2.62, 4.13, .052, .055, { axis: 'z', seg: 8, res: 3 });
  }
  // Small projecting ticket marquee, its underside remains clear of the entry.
  box(M.navy, ex, 2.38, 4.13, 5.65, .09, .46);
  for (const s of [-1, 1]) box(M.ivory, ex + s * 2.77, 2.55, 4.08, .085, .35, .08);
  print(ex + 1.92, 2.66, 4.055, .76, .34, '+z', [136, 294, 124, 64]);

  // A distinct neighborhood movie-poster case and simple bollards beside the entrance.
  for (const [x, reg] of [[-3.77, [250, 120, 116, 160]], [1.55, [374, 120, 116, 160]]]) {
    box(M.navy, x, 1.51, 3.96, .92, 1.32, .09);
    box(M.ivory, x, 1.51, 4.015, .82, 1.22, .035);
    print(x, 1.51, 4.04, .76, 1.14, '+z', reg);
    box(M.butter, x, 2.22, 4.055, .35, .035, .025);
  }
  for (const x of [ex - 1.00, ex + 1.00]) {
    cylinder(M.steel, x, .34, 4.24, .085, .48, { seg: 8, res: 4 });
    cylinder(M.butter, x, .59, 4.24, .105, .06, { seg: 8, res: 4 });
  }
  print(3.90, 1.46, 3.96, .55, .30, '+z', [400, 294, 108, 64]);
  print(3.86, 2.16, 3.96, .76, .42, '+z', [224, 374, 284, 126]);

  // Side windows and stone sills follow the long auditorium walls.
  for (const side of [-1, 1]) {
    for (const z of [-2.75, -.52, 1.78]) sideWindow(side, z, 2.02, 1.12, .76);
    drainpipe(side * 4.11, -3.56, 3.08);
    ac(side, -.92, 1.14);
    box(M.navy, side * 4.12, 2.66, .36, .24, .34, .12);
    box(M.butter, side * 4.20, 2.66, .36, .12, .18, .04);
  }

  // Staff exit on the rear wall, with a canopy, exit lamp, and high service glazing.
  box(M.navy, 2.48, 1.18, -4.08, 1.26, 2.20, .12);
  box(M.teal, 2.48, 1.18, -4.16, 1.08, 2.04, .06);
  box(M.ivory, 2.48, 2.23, -4.20, 1.17, .07, .07);
  for (const y of [.58, .72, .86]) box(M.ivory, 2.48, y, -4.20, .62, .035, .035);
  box(M.stone, 2.48, .12, -4.16, 1.40, .16, .32);
  box(M.navy, 2.48, 2.40, -4.13, 1.55, .12, .40);
  box(M.sage, 2.48, 2.65, -4.15, .48, .30, .10);
  print(2.48, 2.65, -4.205, .42, .22, '-z', [136, 294, 124, 64]);
  for (const x of [-2.50, -.40]) {
    box(M.navy, x, 2.10, -4.11, 1.16, 1.00, .10);
    decal(M.glass, x, 2.10, -4.17, 1.00, .84, '-z');
    box(M.ivory, x, 1.55, -4.22, 1.24, .10, .24);
  }
  drainpipe(3.95, -4.12, 3.05);
  box(M.wood, -.35, .35, -4.12, 1.15, .48, .46);
  for (const y of [.20, .34, .48]) box(M.navy, -.35, y, -4.36, 1.04, .035, .025);

  // Rooftop exhausts sit on the rear roof slope and meet the roof surface.
  for (const x of [-2.10, 1.65]) {
    const z = -2.55;
    const roofY = eave + roofRise * (1 - Math.abs(z - roofZ) / (roofDepth / 2));
    box(M.stone, x, roofY + .07, z, .50, .18, .48);
    cylinder(M.steel, x, roofY + .32, z, .11, .40, { seg: 8, res: 3 });
    cylinder(M.navy, x, roofY + .54, z, .17, .07, { seg: 8, res: 3 });
  }
  // The rooftop plant and its curb follow the rear roof slope so the equipment sits flush.
  {
    const x = 3.05, z = -2.45;
    const roofY = eave + roofRise * (1 - Math.abs(z - roofZ) / (roofDepth / 2));
    const pitch = Math.atan2(roofRise, roofDepth / 2) * 180 / Math.PI;
    const onSlope = part => transform(part, { rotX: -pitch, about: [x, roofY, z] });
    onSlope(box(M.stone, x, roofY + .05, z, .94, .10, 1.00));
    onSlope(box(M.steel, x, roofY + .43, z, .78, .66, .88));
    onSlope(box(M.navy, x, roofY + .43, z - .46, .64, .46, .045));
    for (let i = 0; i < 5; i++) onSlope(box(M.ivory, x, roofY + .27 + i * .075, z - .49, .56, .025, .025));
  }

  // Street comforts tucked to the right of the entrance, within the catalog footprint.
  bench(3.16, 2.78);
  planter(-4.00, 3.06, .78);
  planter(4.00, 3.10, .78);
  box(M.navy, 3.80, .48, 2.17, .46, .82, .52);
  box(M.sage, 3.80, .50, 2.17, .38, .70, .44);
  box(M.dark, 3.80, .61, 2.405, .25, .12, .02);
  box(M.ivory, 3.80, .28, 2.405, .16, .09, .02);
  print(3.80, .61, 2.42, .23, .10, '+z', [4, 374, 208, 126]);

  return {
    materials: [
      { name: 'Warm plaster', texture: 0 }, { name: 'Blue-grey roof shingles', texture: 1 },
      { name: 'Opaque reflective glass', texture: 2 }, { name: 'Korean cinema signs and film posters', texture: 3 },
      { name: 'Brick foundation', texture: 4 }, { name: 'Pale concrete and steps', texture: 5 },
      { name: 'Ivory trim', color: rgba(P.ivory) }, { name: 'Deep navy metal', color: rgba(P.navy) },
      { name: 'Teal joinery', color: rgba(P.teal) }, { name: 'Sage canopy', color: rgba(P.sage) },
      { name: 'Clay sign enamel', color: rgba(P.clay) }, { name: 'Peach accents', color: rgba(P.peach) },
      { name: 'Warm wood', color: rgba(P.sand) }, { name: 'Galvanized steel', color: rgba(P.steel) },
      { name: 'Marquee bulbs', color: rgba(P.butter) }, { name: 'Deep recesses', color: rgba(P.charcoal) },
      { name: 'Planter foliage', color: rgba(P.sage) }, { name: 'Cream details', color: rgba(P.cream) },
      { name: 'Mint accents', color: rgba(P.mint) },
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 77 }),
      await roofTexture(P.navy, { rows: 7, size: 256, seed: 104 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 119 }),
      await makeAtlas(),
      await brickTexture(P.clay, { rows: 10, mortar: P.sand, size: 256, seed: 83 }),
      await concreteTexture(P.warmGrey, { joint: 0, size: 128, seed: 125 }),
    ],
    bake: { rays: 48, far: 1.2, strength: .48 },
  };
}
