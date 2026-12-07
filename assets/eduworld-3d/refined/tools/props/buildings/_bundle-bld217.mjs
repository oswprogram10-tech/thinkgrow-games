import { allParts, box, cylinder, decal, prism, roundedBox, transform } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { bundleTextures, SIGN, LABEL, DISPLAY } from './_bundle-bld217-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const rgba = (c, k = 1) => [...c.map(v => linear(v * k / 255)), 1];
const SOFT = { seg: 1, res: 10 };

function atlas(mat, rect, size, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / size[1] : (u + value * rw) / size[0]);
  return p;
}

function local(x, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, 0, z] });
}

// Window and doorway openings remain actual holes; no hidden solid building box.
function wall(mat, center, width, bottom, top, openings, side = false) {
  const lo = center[0] - width / 2, hi = center[0] + width / 2;
  const ys = [...new Set([bottom, top, ...openings.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2])])]
    .filter(y => y >= bottom - 1e-6 && y <= top + 1e-6).sort((a, b) => a - b);
  const strip = (a, b, y0, y1) => {
    if (b - a < 1e-6 || y1 - y0 < 1e-6) return;
    if (side) box(mat, center[1], (y0 + y1) / 2, (a + b) / 2, .15, y1 - y0, b - a);
    else box(mat, (a + b) / 2, (y0 + y1) / 2, center[1], b - a, y1 - y0, .15);
  };
  for (let i = 1; i < ys.length; i++) {
    const y0 = ys[i - 1], y1 = ys[i], mid = (y0 + y1) / 2;
    const holes = openings.filter(o => Math.abs(mid - o.y) < o.h / 2)
      .map(o => [Math.max(lo, o.x - o.w / 2), Math.min(hi, o.x + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = lo;
    for (const [a, b] of holes) { strip(cursor, a, y0, y1); cursor = Math.max(cursor, b); }
    strip(cursor, hi, y0, y1);
  }
}

function roofFace(mat, points) {
  const a = points[1].map((v, i) => v - points[0][i]), b = points[2].map((v, i) => v - points[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), flip = n[1] < 0;
  n = n.map(v => v / length * (flip ? -1 : 1));
  const indices = points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  allParts().push({ material: mat, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0] / 1.7, p[2] / 1.7]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } });
}

function hipRoof(g, m) {
  // A's real ridge is 3.33, not the catalog height of the chimney cap (3.53).
  const x = 2.35, front = 1.825, back = -2.475, zc = -.325, ridge = 3.33;
  const fl = [-x, 2.63, front], fr = [x, 2.63, front], bl = [-x, 2.63, back], br = [x, 2.63, back];
  const rl = [-1.175, ridge, zc], rr = [1.175, ridge, zc];
  for (const points of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) roofFace(m.roof, points);
  for (const z of [back, front]) box(m.slate, 0, 2.63, z, 4.7, .12, .10);
  for (const xx of [-x, x]) box(m.slate, xx, 2.63, zc, .10, .12, 4.3);
  // The original narrow masonry chimney retains its position, radius and cap.
  box(m.clay, -1.29, 3.075, -1.105, .25, .75, .30);
  box(m.trim, -1.29, 3.49, -1.105, .36, .08, .40);
  for (const y of [3.18, 3.31, 3.43]) box(m.stone, -1.29, y, -.951, .25, .012, .008);
  // A little kitchen vent emerges from the rear slope, below the original ridge.
  cylinder(m.steel, .72, 2.94, -1.94, .075, .32, { seg: 8, res: 5 });
  cylinder(m.metal, .72, 3.12, -1.94, .115, .04, { seg: 8, res: 5 });
}

function terrace(g, m) {
  const { cx, cz, bw, bd } = g;
  box(m.slate, cx, 4.195, cz, bw + .4, .13, bd + .4);
  // Original 10 cm parapets also establish the left and rear catalog limits.
  for (const s of [-1, 1]) {
    box(m.wall, cx + s * (bw / 2 + .2), 4.27, cz, .10, .28, bd + .4);
    box(m.wall, cx, 4.27, cz + s * (bd / 2 + .2), bw + .4, .28, .10);
  }
  const rw = bw * .36, rd = bd * .55, rx = cx - bw * .25, rz = cz - bd * .2;
  // Full original rooftop box: bottom 4.30, eave 4.95, gable ridge 5.65.
  box(m.stone, rx, 4.28, rz, rw + .15, .04, rd + .15);
  box(m.wall, rx, 4.625, rz, rw, .65, rd);
  prism(m.roof, m.slate, rx, 4.95, rz, rw + .4, rd + .4, .70, { ridge: 'x', slab: .08, uv: 1.7, res: 0 });
  for (const s of [-1, 1]) box(m.slate, rx, 4.90, rz + s * (rd / 2 + .2), rw + .4, .12, .09);
  const radius = .05, halfHeight = Math.sqrt(3) * radius / 2;
  const cap = cylinder(m.slate, rx, g.H - halfHeight, rz, radius, rw + .4, { axis: 'x', seg: 6, res: 10 });
  transform(cap, { rotX: 30, about: [rx, g.H - halfHeight, rz] });
  box(m.door, rx + .27, 4.59, rz + rd / 2 + .018, .43, .56, .036);
  for (const s of [-1, 1]) box(m.trim, rx + .27 + s * .235, 4.59, rz + rd / 2 + .024, .04, .60, .048);
  box(m.trim, rx + .27, 4.89, rz + rd / 2 + .024, .51, .04, .048);
  box(m.brass, rx + .41, 4.58, rz + rd / 2 + .052, .022, .10, .032);
  for (let i = 0; i < 4; i++) box(m.metal, rx - .42, 4.48 + i * .075, rz + rd / 2 + .025, .32, .025, .05);
  // A compact kitchen exhaust and water tank sit on the deck, below the gable.
  const tx = g.right - .58, tz = g.back + .75;
  box(m.metal, tx, 4.30, tz, .54, .08, .50);
  cylinder(m.steel, tx, 4.55, tz, .23, .42, { seg: 10, res: 5 });
  for (const y of [4.39, 4.71]) cylinder(m.brass, tx, y, tz, .235, .024, { seg: 10, res: 5, caps: false });
  cylinder(m.metal, tx, 4.79, tz, .25, .06, { seg: 10, res: 5 });
  box(m.steel, tx - .27, 4.45, tz, .06, .20, .06);
  box(m.steel, cx + .65, 4.36, cz + .65, .60, .20, .45);
  box(m.metal, cx + .65, 4.48, cz + .65, .66, .04, .51);
}

function window(g, m, o, side = false) {
  const plane = side ? g.right : g.front;
  local(side ? plane : o.x, side ? o.x : plane, side ? 90 : 0, () => {
    box(m.inner, 0, o.y, -.105, o.w, o.h, .025);
    box(m.glass, 0, o.y, .085, o.w, o.h, .020);
    atlas(m.display, DISPLAY[g.key], [256, 256], 0, o.y, .101, o.w, o.h);
    // Original 6.5 cm jambs and 3.5 cm glazing bars remain slender.
    for (const s of [-1, 1]) {
      box(m.trim, s * (o.w / 2 + .0325), o.y, .045, .065, o.h + .13, .075);
      box(m.trim, 0, o.y + s * (o.h / 2 + .0325), .045, o.w, .065, .075);
    }
    box(m.trim, 0, o.y, .120, .035, o.h, .024);
    for (const s of [-1, 1]) box(m.trim, s * (o.w + .035) / 4, o.y - .0475, .120, (o.w - .035) / 2, .035, .024);
    box(m.trim, 0, o.y - o.h / 2 - .07, .105, o.w + .22, .07, .19);
  });
}

function canopy(g, m) {
  const bottom = g.B ? 2.15 : 1.95, y = bottom + .065;
  let front, width;
  if (g.B) {
    width = g.bw + .45; front = g.D / 2;
    // Split the L at the junction, so the two solid slabs never share a top face.
    box(m.canopy, g.cx, y, g.front + .725, width, .13, 1.20);
    box(m.canopy, g.cx - .175, y, g.front + .05, g.bw + .10, .13, .15);
    box(m.canopy, g.right + .20, y, g.cz, .65, .13, g.bd + .25);
    for (const s of [-1, 1]) box(m.wood, g.cx + s * (width / 2 - .10), 1.075, front - .10, .10, 2.15, .10);
  } else {
    width = 4.5; front = 2.505;
    box(m.canopy, 0, y, 2.055, width, .13, .90);
  }
  // Narrow striped edging adds detail while the original top stays a solid slab.
  box(m.canopy, g.cx, bottom - .04, front - .025, width, .08, .035);
  const count = 18, stripeWidth = width / count;
  for (let i = 0; i < count; i += 2) decal(m.trim, g.cx - width / 2 + (i + .5) * stripeWidth,
    bottom - .04, front - .002, stripeWidth, .07, '+z');
  const sy = g.B ? 2.705 : 2.545, sz = g.front + .395;
  roundedBox(m.signBase, g.cx, sy, sz, 1.65, .75, .09, .012, SOFT);
  atlas(m.sign, SIGN[g.key], [512, 256], g.cx, sy, sz + .052, 1.60, .70);
  for (const s of [-1, 1]) {
    box(m.metal, g.cx + s * .56, (sy - .375 + bottom + .13) / 2, sz - .015, .04,
      sy - .375 - bottom - .13, .05);
  }
}

function entrance(g, m, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C04 restaurants require their catalog +z entrance');
  const top = g.B ? 1.99 : 1.86, bottom = .18, height = top - bottom, reveal = z - g.front;
  for (const s of [-1, 1]) {
    box(m.wall, x + s * .415, (top + bottom) / 2, (z + g.front) / 2, .07, height, reveal);
    box(m.trim, x + s * .415, (top + bottom) / 2, z - .020, .07, height, .09);
  }
  box(m.trim, x, top - .04, (z + g.front) / 2, .90, .08, reveal + .05);
  // The leaf's front surface is exactly at row.entrance.z.
  box(m.door, x, bottom + (height - .08) / 2, z - .030, .76, height - .08, .06);
  for (const dx of [-.23, 0, .23]) box(m.brass, x + dx, (bottom + top - .08) / 2, z + .009, .018, height - .27, .018);
  box(m.brass, x, .29, z + .011, .65, .065, .018);
  for (const y of [.86, 1.06]) box(m.brass, x + .24, y, z + .031, .035, .03, .06);
  box(m.brass, x + .24, .96, z + .064, .026, .23, .03);
  atlas(m.labels, LABEL.open, [256, 256], x - .03, 1.43, z + .025, .34, .17);
  box(m.stone, x, .04, z + .075, .98, .08, .29);
  box(m.trim, x, .115, z - .055, .92, .07, .29);
  box(m.stone, x, .165, (z + g.front) / 2, .82, .03, reveal);
  box(m.metal, x, .153, z - .04, .60, .012, .22);
  // Wall light, hours, and address plate remain physically attached to the jambs.
  box(m.metal, x + .45, 1.67, z - .020, .12, .18, .10);
  box(m.light, x + .45, 1.67, z + .038, .08, .12, .016);
  box(m.signBase, x + .64, 1.69, g.front + .025, .28, .19, .05);
  atlas(m.labels, LABEL[g.key], [256, 256], x + .64, 1.69, g.front + .056, .26, .17);
  atlas(m.labels, LABEL.hours, [256, 256], x - .62, 1.80, g.front + .012, .29, .145);
}

function rearDoor(g, m) {
  const x = g.cx - g.bw * .29;
  local(x, g.back, 180, () => {
    box(m.door, 0, .905, .105, .65, 1.45, .06);
    for (const s of [-1, 1]) box(m.trim, s * .365, .965, .045, .08, 1.57, .08);
    box(m.trim, 0, 1.71, .045, .81, .08, .08);
    for (const dx of [-.195, 0, .195]) box(m.brass, dx, .905, .145, .018, 1.22, .014);
    box(m.brass, .22, .94, .17, .025, .18, .06);
    box(m.stone, 0, .06, .115, .87, .12, .23);
    box(m.metal, 0, 1.83, .055, .25, .12, .11);
    box(m.light, 0, 1.83, .118, .17, .065, .016);
    atlas(m.labels, LABEL.service, [256, 256], .61, 1.25, .012, .29, .24);
  });
}

function table(g, m) {
  const x = g.cx - g.bw * .32, z = g.front + .58;
  // Keep the original barrel's 32 cm radius and 70 cm top, with both stools.
  cylinder(m.wood, x, .37, z, .315, .60, { seg: 12, res: 5 });
  cylinder(m.metal, x, .035, z, .28, .07, { seg: 12, res: 5 });
  cylinder(m.wood, x, .68, z, .32, .04, { seg: 12, res: 5 });
  for (const y of [.17, .56]) cylinder(m.brass, x, y, z, .32, .025, { seg: 12, caps: false, res: 5 });
  for (const dx of [-.53, .53]) {
    roundedBox(m.trim, x + dx, .39, z, .25, .06, .28, .018, SOFT);
    for (const dz of [-.09, .09]) box(m.wood, x + dx, .18, z + dz, .17, .36, .045);
    box(m.brass, x + dx, .13, z, .19, .025, .20);
  }
  box(m.cream, x - .05, .707, z + .025, .20, .012, .21);
  cylinder(m.trim, x - .05, .722, z + .025, .10, .018, { seg: 12, res: 5 });
  cylinder(m.brass, x + .16, .75, z - .08, .035, .10, { seg: 8, res: 5 });
  if (g.indian) {
    // Curry in a small brass bowl, with naan and a tall lassi cup.
    cylinder(m.brass, x - .05, .751, z + .025, .075, .04, { seg: 10, res: 5 });
    cylinder(m.food, x - .05, .773, z + .025, .064, .009, { seg: 10, res: 5 });
    cylinder(m.cream, x + .13, .825, z - .08, .033, .11, { seg: 8, res: 5 });
    transform(roundedBox(m.food, x - .15, .723, z - .13, .16, .024, .085, .015, SOFT),
      { rotY: -24, about: [x - .15, .723, z - .13] });
    box(m.leaf, x - .045, .783, z + .025, .025, .009, .032);
  } else {
    // A baguette on the plate and a real espresso cup with a connected handle.
    local(x - .05, z + .025, 28, () => {
      roundedBox(m.food, 0, .754, 0, .16, .045, .065, .018, SOFT);
      for (let i = -1; i <= 1; i++) box(m.cream, i * .041, .778, 0, .012, .007, .032);
    });
    cylinder(m.cream, x + .16, .797, z - .08, .038, .065, { seg: 8, res: 5 });
    cylinder(m.soil, x + .16, .832, z - .08, .030, .006, { seg: 8, res: 5 });
    box(m.cream, x + .21, .805, z - .08, .04, .014, .014);
    box(m.cream, x + .225, .785, z - .08, .012, .04, .014);
    box(m.cream, x + .21, .767, z - .08, .04, .012, .014);
  }
}

function plant(g, m, x, z, size = 1) {
  const r = .13 * size, top = .26 * size;
  cylinder(m.clay, x, top / 2, z, r, top, { seg: 8, res: 5 });
  cylinder(m.stone, x, top, z, r + .012, .035 * size, { seg: 8, res: 5, caps: false });
  cylinder(m.soil, x, top + .006, z, r - .02, .014, { seg: 8, res: 5 });
  box(m.leaf, x, top + .11 * size, z, .018, .22 * size, .018);
  for (let i = 0; i < 3; i++) {
    const dx = (i - 1) * .075 * size, y = top + (.10 + i * .055) * size;
    transform(box(i === 2 ? m.leafLight : m.leaf, x + dx, y, z, .17 * size, .075 * size, .11 * size),
      { rotZ: (i - 1) * 28, about: [x + dx, y, z] });
  }
}

function bench(g, m) {
  const x = g.left - .115, z = g.cz + .24;
  for (const dx of [-.055, .055]) box(m.wood, x + dx, .36, z, .095, .06, 1.02);
  for (const y of [.53, .66]) box(m.wood, g.left - .027, y, z, .05, .08, 1.02);
  for (const s of [-1, 1]) {
    box(m.metal, x, .165, z + s * .37, .16, .33, .055);
    box(m.metal, g.left - .027, .48, z + s * .37, .035, .39, .045);
  }
}

function menuBoard(g, m) {
  const x = g.cx + g.bw * .32, z = g.front + .48;
  box(m.wood, x, .53, z, .47, .72, .065);
  atlas(m.labels, LABEL[g.indian ? 'indianMenu' : 'frenchMenu'], [256, 256], x, .53, z + .039, .42, .65);
  for (const s of [-1, 1]) {
    box(m.wood, x + s * .17, .10, z + .01, .05, .20, .06);
    const leg = box(m.wood, x + s * .17, .39, z - .12, .045, .78, .045);
    transform(leg, { rotX: -16, about: [x + s * .17, .78, z] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
  }
}

function windowHerbs(g, m, low, upper, side) {
  // Attached shutter housings fit immediately above the ground-floor windows.
  for (const o of low) {
    box(m.trim, o.x, 1.835, g.front + .055, o.w + .16, .10, .11);
    box(m.stone, o.x, 1.799, g.front + .115, o.w + .02, .012, .014);
  }
  const trough = (x, y, z, width, angle) => local(x, z, angle, () => {
    box(m.clay, 0, y, .11, width, .15, .22);
    box(m.soil, 0, y + .078, .11, width - .055, .012, .17);
    for (const s of [-1, 1]) {
      box(m.metal, s * width * .34, y - .10, .075, .035, .05, .15);
      box(m.metal, s * width * .34, y - .045, .008, .035, .16, .025);
    }
    for (const dx of [-width * .30, 0, width * .30]) {
      box(m.leaf, dx, y + .135, .11, .018, .11, .018);
      transform(box(dx ? m.leaf : m.leafLight, dx, y + .18, .11, .17, .09, .13),
        { rotZ: dx ? Math.sign(dx) * 18 : -12, about: [dx, y + .18, .11] });
      if (g.indian) box(m.flower, dx, y + .245, .11, .055, .045, .06);
    }
  });
  if (g.B) {
    for (const o of [upper[0], upper[2]]) trough(o.x, 3.055, g.front, .69, 0);
  } else trough(g.right, .51, side[1].x, .58, 90);
}

function utilities(g, m) {
  // Condenser on the original blind side, with connected mounting brackets.
  const x = g.left - .095, z = g.cz - .55, y = g.B ? 2.76 : 1.94;
  roundedBox(m.trim, x, y, z, .19, .46, .70, .025, SOFT);
  cylinder(m.metal, x - .103, y, z + .1, .155, .018, { axis: 'x', seg: 10, res: 5 });
  cylinder(m.steel, x - .117, y, z + .1, .05, .016, { axis: 'x', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(m.steel, x - .13, y + i * .05, z + .1, .012, .012, .27);
  for (let i = 0; i < 4; i++) box(m.metal, x - .103, y - .12 + i * .08, z - .22, .018, .015, .15);
  for (const s of [-1, 1]) box(m.metal, g.left - .085, y - .25, z + s * .25, .17, .04, .05);
  box(m.trim, g.left - .022, y - .46, z - .24, .04, .61, .04);
  for (const xx of [g.left + .1, g.right - .1]) {
    const top = g.B ? 4.20 : 2.60;
    cylinder(m.metal, xx, (top + .13) / 2, g.back - .037, .028, top - .13, { seg: 8, res: 5 });
    box(m.metal, xx, .12, g.back - .065, .056, .08, .12);
    box(m.metal, xx, top - .035, g.back - .08, .056, .07, .17);
    for (const yy of [.40, 1.65, ...(g.B ? [3.15] : [])]) box(m.stone, xx, yy, g.back - .027, .08, .035, .065);
  }
  box(m.metal, g.cx, g.B ? 4.19 : 2.59, g.back - .09, g.bw, .055, .08);
  // Small recycling bins leave the service-door threshold clear.
  for (let i = 0; i < 2; i++) {
    const xx = g.cx + .65 + i * .39, zz = g.back - .09;
    box(i ? m.clay : m.signBase, xx, .245, zz, .30, .49, .18);
    box(m.metal, xx, .51, zz, .33, .04, .20);
    box(m.soil, xx, .44, zz - .097, .15, .035, .012);
    atlas(m.labels, LABEL.recycle, [256, 256], xx, .27, zz - .102, .26, .13, '-z');
  }
}

export default async function make(row) {
  const B = row.h > 4, indian = row.name.includes('인도');
  const key = `${indian ? 'indian' : 'french'}${B ? 'B' : 'A'}`;
  const g = { B, indian, key, W: row.w, D: row.d, H: row.h,
    cx: B ? -.1375 : 0, cz: B ? -.5375 : -.325,
    bw: B ? 4.816 : 4.30, bd: B ? 3.627 : 3.90 };
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2;
  g.left = g.cx - g.bw / 2; g.right = g.cx + g.bw / 2;
  const materials = [], m = {};
  const mat = (key, name, color, texture) => {
    m[key] = materials.length;
    materials.push({ name, color, ...(texture === undefined ? {} : { texture }) });
  };
  const wallColor = indian
    ? mix(PALETTE.butter, PALETTE.cream, B ? .05 : .30)
    : mix(PALETTE.cream, PALETTE.butter, B ? .58 : .35);
  mat('wall', 'Flat warm cream plaster, clear original hue', rgba(wallColor));
  mat('trim', 'Original cream painted frames and chimney cap', [.94731, .87137, .70838, 1]);
  mat('stone', 'Golden sandstone plinth and steps', [.57758, .521, .41254, 1]);
  mat('roof', 'Original dark slate, fine shingle courses', [1, 1, 1, 1], 3);
  mat('slate', 'Original dark slate roof edges and deck', [.12214, .17789, .20156, 1]);
  mat('canopy', B ? 'Original terracotta solid wraparound canopy' : 'Original green full-depth solid canopy',
    B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  mat('door', 'Dark saturated restaurant and service doors', B
    ? (indian ? rgba(mix(PALETTE.clay, WOODS.walnut.base, .50), .68) : rgba(mix(PALETTE.navy, PALETTE.charcoal, .12), .78))
    : [.13843, .26225, .22697, 1]);
  mat('glass', 'Original clean opaque jade glazing', [.34670, .62396, .55834, 1]);
  mat('inner', 'Warm window reveals', rgba(PALETTE.butter));
  mat('wood', 'Fine oak table, stools, posts and bench', [1, 1, 1, 1], 2);
  mat('sign', 'Shared Korean restaurant sign atlas', [1, 1, 1, 1], 0);
  mat('labels', 'Shared Korean menus, opening hours and numbers', [1, 1, 1, 1], 1);
  mat('display', 'Flat jade windows with restaurant scenes behind glass', [1, 1, 1, 1], 4);
  mat('signBase', 'Dark signboard casing and small labels', B && indian
    ? rgba(mix(PALETTE.clay, WOODS.walnut.base, .50), .72)
    : B ? rgba(PALETTE.navy, .80) : [.13843, .26225, .22697, 1]);
  mat('metal', 'Dark matte metal brackets, gutters and bins', rgba(PALETTE.charcoal, .80));
  mat('steel', 'Dull grey condenser and rooftop tank', rgba(PALETTE.steel, .76));
  mat('brass', 'Original warm brass fittings', [.65837, .43966, .14703, 1]);
  mat('clay', 'Terracotta pots and original masonry chimney', rgba(PALETTE.clay, .94));
  mat('soil', 'Potting soil and deep ventilation openings', rgba(WOODS.walnut.base, .34));
  mat('leaf', 'Full green kitchen herbs', rgba(PALETTE.sage, .69));
  mat('leafLight', 'Fresh mint tips', rgba(PALETTE.mint, .85));
  mat('cream', 'Folded cream table linen', rgba(PALETTE.cream));
  mat('food', indian ? 'Golden curry and fresh naan' : 'Golden baked baguette',
    rgba(mix(PALETTE.brass, PALETTE.clay, indian ? .43 : .15)));
  mat('flower', 'Small golden flowers among the kitchen herbs', rgba(PALETTE.brass));
  mat('light', 'Warm door lamp diffuser', rgba(PALETTE.butter));

  const top = B ? 4.13 : 2.63;
  const low = [-.31, .30].map(x => ({ x: g.cx + g.bw * x, y: 1.155, w: g.bw * .24, h: 1.08 }));
  const upper = B ? [-.31, 0, .30].map(x => ({ x: g.cx + g.bw * x, y: 3.555, w: g.bw * .20, h: .62 })) : [];
  const side = [-.27, .22].map(z => ({ x: g.cz + g.bd * z, y: 1.14, w: .65, h: .85 }));
  const backX = g.cx - g.bw * .29;
  box(m.stone, g.cx, .10, g.cz, g.bw + .15, .16, g.bd + .15);
  wall(m.wall, [g.cx, g.front - .075], g.bw, .18, top,
    [...low, ...upper, { x: row.entrance.x, y: 1.04, w: .76, h: 1.72 }]);
  wall(m.wall, [g.cx, g.back + .075], g.bw, .18, top, [{ x: backX, y: .965, w: .65, h: 1.57 }]);
  wall(m.wall, [g.cz, g.right - .075], g.bd - .30, .18, top, side, true);
  box(m.wall, g.left + .075, (top + .18) / 2, g.cz, .15, top - .18, g.bd - .30);
  box(m.inner, g.cx, top - .04, g.cz, g.bw - .30, .08, g.bd - .30);
  if (B) terrace(g, m); else hipRoof(g, m);
  [...low, ...upper].forEach(o => window(g, m, o));
  side.forEach(o => window(g, m, o, true));
  canopy(g, m); entrance(g, m, row); rearDoor(g, m);
  table(g, m); menuBoard(g, m); bench(g, m); utilities(g, m);
  windowHerbs(g, m, low, upper, side);
  plant(g, m, g.right - .16, g.front + .69, 1.10);
  plant(g, m, g.left - .11, g.cz + 1.04, .80);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
