// 식물원 온실 · B: preserve the original single-span barrel greenhouse and its centred street door.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, brickTexture, concreteTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const M = { paving: 0, brick: 1, glass: 2, room: 3, wood: 4, sign: 5, ivory: 6, teal: 7, mint: 8, sage: 9, clay: 10, dark: 11, brass: 12, steel: 13, butter: 14, navy: 15, soil: 16 };
const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const soft = { seg: 1, res: 20 };

function face(material, points, reverse = false) {
  if (reverse) points = [...points].reverse();
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...cross) || 1, normal = cross.map(v => v / len), positions = points.flat();
  const uvs = points.length === 4 ? [0, 1, 1, 1, 1, 0, 0, 0] : points.flatMap((_, i) => [i % 2, i / (points.length - 1)]);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions, normals: points.flatMap(() => normal), uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function beam(material, a, b, width = .055, depth = width) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]), length = Math.hypot(dx, dy, dz);
  return transform(box(material, 0, 0, 0, width, length, depth), {
    rotX: Math.asin(dz / length) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}

function atlas(x, y, z, w, h, region, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing), [u, v, rw, rh] = region;
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / 256 : (u + value * rw) / 512);
  return p;
}

function sideWindow(side, z, paneW, y, paneH) {
  const x = side * 3.79, outside = x + side * .045, face = side > 0 ? '+x' : '-x';
  decal(M.room, outside, y, z, paneW, paneH, face);
  box(M.teal, x + side * .078, y + .28, z, .045, .04, paneW);
}

function frontWindow(x, z, width, y = 1.59, height = 1.86) {
  decal(M.room, x, y, z + .014, width, height, '+z');
  for (const xx of [x - width / 2 - .025, x + width / 2 + .025]) box(M.ivory, xx, y, z + .06, .055, height + .12, .09);
  for (const yy of [y - height / 2 - .025, y + height / 2 + .025]) box(M.ivory, x, yy, z + .06, width + .12, .055, .09);
  box(M.teal, x, y + .23, z + .075, width, .04, .035);
  box(M.ivory, x, y - height / 2 - .09, z + .075, width + .20, .11, .20);
}

function planter(x, z, size = 1) {
  const h = .25 * size, r = .16 * size;
  cylinder(M.clay, x, .13 + h / 2, z, r, h, { seg: 8, res: 2 });
  cylinder(M.ivory, x, .13 + h - .018, z, r + .014, .035, { seg: 8, res: 2 });
  cylinder(M.soil, x, .13 + h + .006, z, r * .78, .015, { seg: 8, res: 2 });
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2 + .3, lx = x + Math.cos(angle) * .10 * size, lz = z + Math.sin(angle) * .10 * size;
    const leaf = box(i % 2 ? M.mint : M.sage, lx, .13 + h + .24 * size, lz, .105 * size, .43 * size, .075 * size);
    transform(leaf, { rotZ: (i % 2 ? 1 : -1) * (18 + i * 5), about: [lx, .13 + h + .24 * size, lz] });
  }
}

async function interiorGlass() {
  const base = await glassTexture({ tint: P.mint, curtain: P.ivory, size: 128 });
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.cream}"/></linearGradient></defs>
    <image href="data:${base.mime};base64,${base.data.toString('base64')}" width="256" height="256"/>
    <rect x="8" y="18" width="240" height="238" fill="url(#sky)" opacity=".22"/>
    <path d="M0 194H256V256H0Z" fill="${C.sand}" opacity=".76"/>
    <path d="M17 205H239V214H17ZM27 214V253M229 214V253M38 239H216" fill="${C.brass}" opacity=".86"/>
    <g fill="${C.clay}"><path d="M29 185H72L68 207H35ZM93 181H133L129 207H98ZM164 183H216L210 207H170Z"/></g>
    <g stroke="${C.teal}" stroke-width="5" fill="none"><path d="M50 184V84M111 182V105M188 182V58"/></g>
    <g fill="${C.sage}"><path d="M50 142C15 140 12 112 20 99C42 97 62 119 50 142ZM52 111C49 83 71 65 88 71C91 93 75 111 52 111Z"/>
      <path d="M111 151C82 145 80 121 91 111C109 111 121 132 111 151ZM112 127C112 102 132 90 146 98C146 118 131 131 112 127Z"/>
      <path d="M189 130C151 124 146 95 158 82C181 85 199 107 189 130ZM192 101C190 73 213 56 230 65C231 89 211 104 192 101Z"/></g>
    <g fill="${C.mint}"><ellipse cx="37" cy="161" rx="17" ry="9" transform="rotate(25 37 161)"/><ellipse cx="72" cy="154" rx="18" ry="9" transform="rotate(-31 72 154)"/>
      <ellipse cx="99" cy="158" rx="15" ry="8" transform="rotate(28 99 158)"/><ellipse cx="124" cy="145" rx="16" ry="8" transform="rotate(-25 124 145)"/>
      <ellipse cx="169" cy="154" rx="19" ry="9" transform="rotate(27 169 154)"/><ellipse cx="207" cy="141" rx="19" ry="9" transform="rotate(-29 207 141)"/></g>
    <path d="M10 0L27 0L231 256H214ZM132 0L147 0L256 140V169Z" fill="${C.white}" opacity=".20"/>
  </svg>`, 256, 256);
}

async function signAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="3" y="3" width="506" height="108" rx="14" fill="${C.teal}"/>
    <rect x="9" y="9" width="494" height="96" rx="10" fill="none" stroke="${C.mint}" stroke-width="3"/>
    <g transform="translate(55 56)" fill="${C.ivory}"><ellipse cy="-20" rx="10" ry="16"/><ellipse cy="-20" rx="10" ry="16" transform="rotate(60)"/><ellipse cy="-20" rx="10" ry="16" transform="rotate(120)"/><ellipse cy="-20" rx="10" ry="16" transform="rotate(180)"/><ellipse cy="-20" rx="10" ry="16" transform="rotate(240)"/><ellipse cy="-20" rx="10" ry="16" transform="rotate(300)"/><circle r="10" fill="${C.butter}"/></g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}"><text x="298" y="65" font-size="54">식물원 온실</text><text x="298" y="94" font-size="20">사계절 초록정원 · 관람중</text></g>
    <rect x="3" y="119" width="176" height="132" rx="7" fill="${C.sage}"/><text x="91" y="149" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle" fill="${C.navy}">온실 안내</text>
    <path d="M36 209Q59 160 88 201Q117 156 147 209Z" fill="${C.teal}"/><path d="M89 204V170M59 193L76 184M118 192L102 180" stroke="${C.ivory}" stroke-width="5"/>
    <text x="91" y="239" font-family="WenQuanYi Zen Hei" font-size="16" text-anchor="middle" fill="${C.navy}">열대 · 허브 · 다육식물</text>
    <rect x="188" y="119" width="140" height="60" rx="7" fill="${C.navy}"/><text x="258" y="160" font-family="WenQuanYi Zen Hei" font-size="38" text-anchor="middle" fill="${C.ivory}">18-2</text>
    <rect x="188" y="188" width="140" height="63" rx="7" fill="${C.butter}"/><text x="258" y="228" font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle" fill="${C.navy}">09–18시</text>
    <rect x="339" y="119" width="170" height="60" rx="7" fill="${C.mint}"/><text x="424" y="158" font-family="WenQuanYi Zen Hei" font-size="28" text-anchor="middle" fill="${C.navy}">온실 출입문</text>
    <rect x="339" y="188" width="170" height="63" rx="7" fill="${C.sand}"/><text x="424" y="228" font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle" fill="${C.navy}">조용히 관람</text>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, ex = row.entrance?.x ?? 0, ez = row.entrance?.z ?? D / 2;
  const run = W / 2, crown = H - .15, rise = crown - 2.55, radius = (run * run + rise * rise) / (2 * rise), cy = crown - radius;
  const roofY = x => cy + Math.sqrt(Math.max(.01, radius * radius - x * x));
  const frontWall = ez - .08, backWall = -D / 2 + .08;

  // The low curb, stone sill and uninterrupted single barrel preserve the source's proportions.
  box(M.paving, 0, .065, 0, W, .13, D);
  box(M.brick, 0, .31, 0, W - .12, .36, D - .12, { uv: 1.2 });
  box(M.ivory, 0, .51, 0, W - .10, .055, D - .10);
  for (const side of [-1, 1]) {
    box(M.teal, side * 3.78, 1.58, 0, .10, 2.18, D - .20);
    box(M.ivory, side * 3.78, 2.68, 0, .13, .12, D - .14);
    box(M.ivory, side * 3.78, .57, 0, .15, .11, D - .14);
  }
  for (const z of [frontWall, backWall]) {
    box(M.teal, 0, 1.58, z, W - .25, 2.18, .10);
    box(M.ivory, 0, 2.68, z, W - .14, .12, .13);
    box(M.ivory, 0, .57, z, W - .14, .11, .15);
  }

  // Opaque, illustrated conservatory panes on both long elevations, with real mullions and projecting sills.
  const paneW = .91, paneH = 1.92, paneY = 1.64;
  for (const side of [-1, 1]) for (let i = 0; i < 6; i++) sideWindow(side, -2.78 + i * 1.112, paneW, paneY, paneH);
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 6; i++) box(M.ivory, side * 3.855, 1.63, -3.34 + i * 1.112, .08, 2.10, .065);
    box(M.teal, side * 3.87, 2.69, 0, .09, .05, D - .22);
    box(M.teal, side * 3.87, .60, 0, .09, .05, D - .22);
  }

  // Curved glazed roof: light cyan panels, repeated cream bow ribs, and a modest ridge cap.
  const nx = 18, nz = 8, roofEdge = D / 2 - .035;
  for (let i = 0; i < nx; i++) {
    const x0 = -run + 2 * run * i / nx, x1 = -run + 2 * run * (i + 1) / nx, y0 = roofY(x0), y1 = roofY(x1);
    for (let j = 0; j < nz; j++) {
      const z0 = -roofEdge + 2 * roofEdge * j / nz, z1 = -roofEdge + 2 * roofEdge * (j + 1) / nz;
      face(M.glass, [[x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0]]);
    }
  }
  const ribRun = run - .055;
  for (let j = 0; j <= 6; j++) {
    const z = -3.42 + j * 1.14;
    for (let i = 0; i < 12; i++) {
      const x0 = -ribRun + 2 * ribRun * i / 12, x1 = -ribRun + 2 * ribRun * (i + 1) / 12;
      beam(M.ivory, [x0, roofY(x0) + .035, z], [x1, roofY(x1) + .035, z], .048, .052);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 3.92, y = roofY(x) + .04;
    box(M.teal, x, y, 0, .16, .13, D - .11);
    box(M.mint, x, y + .07, 0, .16, .025, D - .12);
  }
  box(M.teal, 0, H - .025, 0, .19, .05, D - .10);

  // The source's pale arched end cheeks and strongly legible front glazing remain distinct.
  for (const [z, isFront] of [[frontWall + .035, true], [backWall - .02, false]]) {
    for (let i = 0; i < 18; i++) {
      const x0 = -run + 2 * run * i / 18, x1 = -run + 2 * run * (i + 1) / 18;
      const points = [[x0, 2.59, z], [x1, 2.59, z], [x1, roofY(x1) - .03, z], [x0, roofY(x0) - .03, z]];
      face(M.ivory, points, !isFront);
    }
    // Cream arch edge, neatly banded over the ends of the shell.
    for (let i = 0; i < 12; i++) {
      const x0 = -ribRun + 2 * ribRun * i / 12, x1 = -ribRun + 2 * ribRun * (i + 1) / 12, side = isFront ? 1 : -1;
      beam(M.ivory, [x0, roofY(x0) - .045, z], [x1, roofY(x1) - .045, z], .10, .11);
      if (i === 0 || i === 15) box(M.ivory, (x0 + x1) / 2, 2.64, z, .11, .18, .12);
      if (side < 0) continue;
    }
  }

  // Front greenhouse bays and centered glazed entrance exactly at the catalog approach point.
  frontWindow(-2.66, frontWall + .045, 1.62);
  frontWindow(2.66, frontWall + .045, 1.62);
  for (const x of [-3.52, -1.78, 1.78, 3.52]) box(M.ivory, x, 1.58, frontWall + .10, .075, 2.12, .09);
  const doorW = 1.30, doorH = 2.13;
  box(M.ivory, ex, doorH / 2 + .18, ez - .075, doorW + .14, doorH + .13, .14);
  box(M.teal, ex, doorH / 2 + .18, ez - .0375, doorW, doorH, .075);
  decal(M.glass, ex, doorH / 2 + .18, ez + .003, doorW - .18, doorH - .28, '+z');
  for (const x of [ex - .39, ex + .39]) box(M.ivory, x, 1.20, ez + .018, .035, 1.70, .025);
  box(M.ivory, ex, .36, ez + .019, 1.13, .11, .03);
  box(M.teal, ex, 1.98, ez + .020, 1.13, .035, .03);
  box(M.brass, ex + .39, 1.13, ez + .042, .035, .33, .035);
  box(M.steel, ex - .47, 1.93, ez + .030, .045, .12, .03);
  box(M.sand ?? M.paving, ex, .09, ez + .095, 1.62, .18, .19);
  roundedBox(M.ivory, ex, .19, ez + .10, 1.39, .055, .13, .018, soft);
  box(M.teal, ex, .223, ez + .10, .96, .013, .09);

  // Korean nameboard, number plate, warm door lights and a compact striped visitor canopy.
  for (const x of [-1.92, 1.92]) box(M.steel, x, 3.14, frontWall + .12, .055, .52, .07);
  roundedBox(M.teal, 0, 3.19, frontWall + .16, 4.15, .66, .14, .035, soft);
  atlas(0, 3.19, frontWall + .235, 4.02, .58, [0, 0, 512, 112]);
  atlas(1.43, 2.37, frontWall + .13, .66, .25, [188, 119, 140, 60]);
  atlas(-1.37, 2.37, frontWall + .13, .83, .25, [339, 188, 170, 63]);
  for (const x of [ex - .91, ex + .91]) {
    box(M.teal, x, 2.24, ez + .015, .16, .22, .12);
    roundedBox(M.butter, x, 2.23, ez + .085, .105, .14, .045, .012, soft);
    box(M.teal, x, 2.35, ez + .04, .20, .04, .15);
  }
  for (let i = 0; i < 9; i++) box(i % 2 ? M.ivory : M.mint, -.90 + i * .225, 2.79, ez + .07, .22, .055, .16);
  box(M.teal, 0, 2.72, ez + .15, 2.10, .11, .08);
  for (const x of [-.91, .91]) beam(M.teal, [x, 2.69, ez + .12], [x, 2.38, ez + .015], .035, .035);

  // Small visitor bench and two flowering tubs, all grounded inside the original projection.
  for (const x of [2.22, 3.22]) for (const z of [2.59, 2.91]) box(M.teal, x, .24, z, .055, .44, .055);
  for (const z of [2.59, 2.73, 2.87]) roundedBox(M.wood, 2.72, .49, z, 1.16, .065, .10, .012, soft);
  for (const x of [2.22, 3.22]) box(M.teal, x, .70, 2.57, .05, .56, .05);
  for (const y of [.70, .87]) box(M.wood, 2.72, y, 2.57, 1.16, .12, .055);
  planter(-2.98, 3.08, .95);
  planter(1.78, 3.07, .82);
  planter(3.43, 1.90, .72);

  // Side service details: a wall-mounted condenser, real drainpipes and roof ventilators.
  const ax = 3.67, az = -1.92;
  for (const z of [az - .27, az + .27]) box(M.steel, ax + .12, .72, z, .26, .07, .055);
  roundedBox(M.ivory, ax + .12, 1.02, az, .29, .54, .77, .035, soft);
  cylinder(M.steel, ax + .278, 1.02, az, .19, .025, { axis: 'x', seg: 10, res: 3 });
  cylinder(M.dark, ax + .294, 1.02, az, .145, .012, { axis: 'x', seg: 10, res: 3 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax + .303, 1.02, az + i * .047, .016, .27, .014);
  for (let i = 0; i < 4; i++) box(M.steel, ax + .30, .88 + i * .08, az + .29, .014, .018, .18);
  for (const side of [-1, 1]) {
    cylinder(M.teal, side * 3.72, 1.48, -3.18, .045, 2.42, { seg: 8, res: 4 });
    for (const y of [.49, 1.55, 2.49]) box(M.steel, side * 3.72, y, -3.13, .13, .045, .12);
    box(M.teal, side * 3.62, .27, -3.24, .25, .07, .11);
  }
  for (const z of [-1.36, .68]) {
    box(M.teal, 0, H - .16, z, .72, .07, .64);
    box(M.ivory, 0, H - .07, z, .52, .12, .50);
    box(M.teal, 0, H - .0125, z, .64, .025, .62);
    for (let i = -2; i <= 2; i++) box(M.steel, 0, H - .07, z + i * .08, .47, .018, .018);
  }

  // Rear-facing utility door, address marker and a small rainwater collection barrel.
  box(M.teal, -1.73, 1.17, backWall - .035, .91, 1.95, .08);
  decal(M.glass, -1.73, 1.39, backWall - .075, .54, .67, '-z');
  for (const x of [-2.22, -1.24]) box(M.ivory, x, 1.17, backWall - .025, .055, 2.02, .04);
  box(M.ivory, -1.73, 2.19, backWall - .025, 1.06, .07, .04);
  box(M.brass, -1.45, 1.08, backWall - .048, .035, .25, .025);
  const rearPaneZ = backWall - .055;
  for (const [x, w] of [[-3.03, 1.20], [.43, 1.48]]) {
    const y = 1.55, h = 1.52, frameZ = rearPaneZ - .008;
    decal(M.room, x, y, rearPaneZ, w, h, '-z');
    for (const xx of [x - w / 2 - .025, x + w / 2 + .025]) box(M.ivory, xx, y, frameZ, .055, h + .10, .025);
    for (const yy of [y - h / 2 - .025, y + h / 2 + .025]) box(M.ivory, x, yy, frameZ, w + .10, .055, .025);
    box(M.teal, x, y + .22, frameZ - .003, w, .035, .018);
    box(M.ivory, x, y - h / 2 - .085, frameZ, w + .17, .10, .03);
  }
  atlas(-1.73, 2.37, rearPaneZ - .012, .82, .24, [339, 119, 170, 60], '-z');
  const rainZ = backWall + .34;
  cylinder(M.mint, 2.42, .43, rainZ, .22, .58, { seg: 10, res: 3 });
  cylinder(M.teal, 2.42, .74, rainZ, .23, .05, { seg: 10, res: 3 });
  for (const y of [.26, .58]) cylinder(M.ivory, 2.42, y, rainZ, .225, .025, { seg: 10, res: 3, caps: false });

  const materials = [
    { name: 'Warm stone apron', texture: 0 }, { name: 'Sand brick greenhouse plinth', texture: 1 },
    { name: 'Mint opaque conservatory glazing', texture: 2 }, { name: 'Botanical displays behind glass', texture: 3 },
    { name: 'Oak visitor bench', texture: 4 }, { name: 'Korean greenhouse signboard', texture: 5 },
    ...[['Ivory bow frames', P.ivory], ['Teal greenhouse metal', P.teal], ['Soft mint trim', P.mint], ['Sage foliage', P.sage],
      ['Terracotta planters', P.clay], ['Dark glass recesses', P.charcoal], ['Brass handles', P.brass], ['Galvanised fittings', P.steel],
      ['Warm door lamps', P.butter], ['Blue-grey lettering', P.navy], ['Potting soil', [93, 82, 67]]].map(([name, color]) => ({ name, color: rgb(color) })),
  ];
  return {
    materials,
    textures: [
      await concreteTexture(P.sand, { joint: 1.8, size: 128 }),
      await brickTexture(P.sand, { rows: 7, mortar: P.cream, size: 128 }),
      await glassTexture({ tint: P.mint, curtain: P.ivory, size: 128 }),
      await interiorGlass(),
      await woodTexture('oak', { size: 128, marks: false }),
      await signAtlas(),
    ],
    bake: { rays: 48, far: .9, strength: .40 },
  };
}
