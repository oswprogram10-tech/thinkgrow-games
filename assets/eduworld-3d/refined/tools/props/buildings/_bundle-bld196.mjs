// C09 storage / wallpaper shops. Dimensions reconstruct the original masonry,
// hipped A roof, and B terrace with its full-size gabled rooftop room.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld196-art.mjs';

const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const rgba = (c, scale = 1) => [...c.map(v => linear(v * scale / 255)), 1];

function roofFace(material, points) {
  const u = points[1].map((v, k) => v - points[0][k]);
  const v = points[2].map((v, k) => v - points[0][k]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const flip = n[1] < 0, length = Math.hypot(...n);
  n = n.map(value => value / length * (flip ? -1 : 1));
  const indices = points.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  allParts().push({
    material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0] / 1.8, p[2] / 1.8]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) },
  });
}

function hipRoof(g, M) {
  const x = g.W / 2 - .05, halfD = (g.bd + .4) / 2;
  const fl = [-x, 2.63, g.cz + halfD], fr = [x, 2.63, g.cz + halfD];
  const bl = [-x, 2.63, g.cz - halfD], br = [x, 2.63, g.cz - halfD];
  const rl = [-x / 2, g.H, g.cz], rr = [x / 2, g.H, g.cz];
  for (const face of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) roofFace(M.roof, face);
  for (const s of [-1, 1]) {
    box(M.slate, 0, 2.63, g.cz + s * halfD, g.W - .1, .12, .1);
    box(M.slate, s * x, 2.63, g.cz, .1, .12, g.bd + .4);
  }
  // A low rear roof vent follows the roof surface and stays below the ridge.
  const vz = g.cz - halfD + .65, surface = 2.63 + (g.H - 2.63) * .65 / halfD;
  box(M.metal, -.55, surface + .05, vz, .26, .18, .24);
  box(M.slate, -.55, surface + .16, vz, .33, .04, .30);
}

// Wall strips leave real window and door openings, with no solid box behind glass.
function wall(mat, center, width, bottom, top, thick, holes, side = false) {
  const lo = center[0] - width / 2, hi = center[0] + width / 2;
  const ys = [...new Set([bottom, top, ...holes.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2])])].sort((a, b) => a - b);
  const strip = (a, b, y0, y1) => {
    if (b - a < .001 || y1 - y0 < .001) return;
    if (side) box(mat, center[1], (y0 + y1) / 2, (a + b) / 2, thick, y1 - y0, b - a);
    else box(mat, (a + b) / 2, (y0 + y1) / 2, center[1], b - a, y1 - y0, thick);
  };
  for (let i = 1; i < ys.length; i++) {
    const y0 = Math.max(bottom, ys[i - 1]), y1 = Math.min(top, ys[i]), mid = (y0 + y1) / 2;
    if (y1 <= y0) continue;
    const spans = holes.filter(o => Math.abs(mid - o.y) < o.h / 2)
      .map(o => [Math.max(lo, o.x - o.w / 2), Math.min(hi, o.x + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = lo;
    for (const [a, b] of spans) { strip(cursor, a, y0, y1); cursor = Math.max(cursor, b); }
    strip(cursor, hi, y0, y1);
  }
}

function atlas(mat, rect, size, x, y, z, w, h, facing = '+z') {
  const [u, v, uw, vh] = rect, [tw, th] = size;
  const part = decal(mat, x, y, z, w, h, facing);
  part.uvs = [u / tw, (v + vh) / th, (u + uw) / tw, (v + vh) / th,
    (u + uw) / tw, v / th, u / tw, v / th];
  return part;
}

function brace(mat, x, y0, z0, y1, z1, thickness) {
  const center = [x, (y0 + y1) / 2, (z0 + z1) / 2];
  const part = box(mat, ...center, thickness, Math.hypot(y1 - y0, z1 - z0), thickness);
  transform(part, { rotX: Math.atan2(z1 - z0, y1 - y0) * 180 / Math.PI, about: center });
}

function window(g, M, o, { side = false, shop = false } = {}) {
  const fixed = side ? g.right : g.front;
  const b = (mat, u, y, depth, w, h, d) => side
    ? box(mat, fixed + depth, y, o.x - u, d, h, w)
    : box(mat, o.x + u, y, fixed + depth, w, h, d);
  b(M.inner, 0, o.y, -.17, o.w, o.h, .025);
  // Exactly one flat, opaque pane; all frame surfaces are offset from it.
  const rect = shop ? [g.kind === 'storage' ? 0 : 128, 0, 128, 128] : [g.B ? 128 : 0, 128, 128, 128];
  if (side) atlas(M.glass, rect, [256, 256], fixed + .06, o.y, o.x, o.w, o.h, '+x');
  else atlas(M.glass, rect, [256, 256], o.x, o.y, fixed + .06, o.w, o.h);
  for (const s of [-1, 1]) {
    // Short cream returns connect the unchanged slender frames to the opening.
    b(M.trim, s * (o.w / 2 + .0325), o.y, .005, .065, o.h + .13, .05);
    b(M.trim, 0, o.y + s * (o.h / 2 + .0325), .005, o.w, .065, .05);
    b(M.trim, s * (o.w / 2 + .0325), o.y, .065, .065, o.h + .13, .075);
    b(M.trim, 0, o.y + s * (o.h / 2 + .0325), .065, o.w, .065, .075);
  }
  b(M.trim, 0, o.y, .091, .035, o.h, .024);
  // Stop the horizontal bars at the vertical bar; their front faces never overlap.
  for (const s of [-1, 1]) b(M.trim, s * (o.w + .035) / 4, o.y - .0475, .091, (o.w - .035) / 2, .035, .024);
  b(M.trim, 0, o.y - o.h / 2 - .075, .095, o.w + .22, .07, .20);
  if (!side && shop) {
    // A slim roller-shutter housing is attached above each display window.
    b(M.stone, 0, o.y + o.h / 2 + .145, .075, o.w + .14, .08, .15);
    b(M.metal, 0, o.y + o.h / 2 + .103, .12, o.w + .04, .012, .04);
  }
}

function frontDoor(g, M, label) {
  const { x, z } = g.entrance, reveal = z - g.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .405, .94, (z + g.front) / 2, .07, 1.52, reveal);
    box(M.trim, x + s * .40, .94, z - .04, .08, 1.52, .12);
  }
  box(M.trim, x, 1.72, z - .04, .88, .08, .12);
  box(M.trim, x, 1.70, (z + g.front) / 2, .88, .08, reveal);
  // The outward face of the door leaf is exactly the supplied entrance point.
  box(M.door, x, .88, z - .03, .72, 1.40, .06);
  for (const u of [-.21, 0, .21]) box(M.brass, x + u, .88, z + .009, .018, 1.20, .018);
  box(M.brass, x, .30, z + .011, .63, .065, .018);
  for (const y of [.84, 1.02]) box(M.brass, x + .24, y, z + .038, .035, .028, .07);
  box(M.brass, x + .24, .93, z + .078, .025, .24, .025);
  label('open', x - .025, 1.34, z + .025, .34, .17);
  box(M.stone, x, .04, z + .07, .94, .08, .25);
  box(M.tile, x, .115, z - .055, .88, .07, .24);
  box(M.stone, x, .165, (z + g.front) / 2, .78, .03, reveal);
  roundedBox(M.metal, x, 1.83, z - .07, .20, .15, .16, .015, { seg: 1, res: 10 });
  box(M.light, x, 1.83, z + .018, .14, .09, .016);
  box(M.signBase, x + .61, 1.60, g.front + .035, .32, .22, .07);
  label('number', x + .61, 1.60, g.front + .077, .29, .19);
  box(M.door, x + .61, 1.22, g.front + .045, .23, .27, .09);
  box(M.brass, x + .61, 1.35, g.front + .098, .24, .025, .02);
  box(M.metal, x + .61, 1.28, g.front + .097, .15, .018, .014);
}

function rearDoor(g, M, label) {
  const x = g.cx - g.bw * .29, z = g.back;
  box(M.door, x, .905, z - .105, .65, 1.45, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .365, .965, z - .035, .08, 1.57, .17);
  box(M.trim, x, 1.71, z - .035, .81, .08, .17);
  for (const u of [-.195, 0, .195]) box(M.brass, x + u, .90, z - .148, .018, 1.20, .014);
  box(M.brass, x - .21, .92, z - .175, .025, .20, .07);
  label('staff', x, 1.37, z - .142, .29, .14, '-z');
  box(M.stone, x, .04, z - .10, .87, .08, .22);
  box(M.tile, x, .125, z - .025, .78, .09, .18);
  box(M.metal, x + .55, 1.79, z - .065, .16, .18, .13);
  box(M.light, x + .55, 1.79, z - .139, .11, .11, .018);
}

function canopy(g, M) {
  if (g.B) {
    // Partition the original L outline at the wrap's back/front junction.
    // This retains the whole 1.35 m deep slab without coplanar overlapping tops.
    box(M.awning, g.cx, 2.215, g.front + .725, g.bw + .45, .13, 1.20);
    box(M.awning, g.cx - .175, 2.215, g.front + .05, g.bw + .10, .13, .15);
    box(M.awning, g.right + .20, 2.215, g.cz, .65, .13, g.bd + .25);
    for (const x of [g.left - .125, g.right + .125]) {
      box(M.wood, x, 1.075, g.front + 1.225, .10, 2.15, .10);
      brace(M.wood, x, 1.82, g.front + 1.225, 2.145, g.front + .85, .055);
    }
    box(M.wood, g.cx, 2.105, g.front + 1.225, g.bw + .35, .09, .10);
  } else {
    box(M.awning, 0, 2.015, g.front + .43, g.bw + .20, .13, .90);
    for (const x of [g.left + .20, g.right - .20]) {
      box(M.metal, x, 1.80, g.front + .018, .045, .29, .036);
      brace(M.metal, x, 1.68, g.front + .035, 1.945, g.front + .59, .032);
    }
  }
  // A small cloth edge adds street detail while the original solid canopy stays intact.
  const edgeZ = g.front + (g.B ? 1.325 : .88), edgeY = g.B ? 2.11 : 1.91;
  const width = g.bw + (g.B ? .45 : .20);
  box(M.awning, g.cx, edgeY, edgeZ - .0205, width, .08, .025);
  const stripes = Math.floor(width / .29);
  for (let i = 0; i < stripes; i += 2) {
    decal(M.trim, g.cx - width / 2 + (i + .5) * width / stripes,
      edgeY, edgeZ - .003, width / stripes * .72, .065, '+z');
  }
  const sy = g.B ? 2.705 : 2.545, sz = g.front + .395;
  roundedBox(M.signBase, g.cx, sy, sz, 1.65, .75, .09, .017, { seg: 1, res: 10 });
  atlas(M.sign, [0, g.kind === 'storage' ? 0 : 224, 512, 224], [512, 448],
    g.cx, sy, sz + .052, 1.61, .71);
  const lower = g.B ? 2.28 : 2.08, upper = sy - .375;
  if (upper > lower) for (const s of [-1, 1]) box(M.metal, g.cx + s * .55,
    (lower + upper) / 2, sz - .02, .035, upper - lower, .04);
  if (g.B) {
    // Short horizontal brackets tie the standing board back to the upper wall.
    for (const s of [-1, 1]) box(M.metal, g.cx + s * .55, sy, g.front + .18, .035, .04, .36);
  }
}

function terrace(g, M) {
  box(M.slate, g.cx, 4.195, g.cz, g.bw + .4, .13, g.bd + .4);
  // The cream parapet stays only 10 cm thick and 28 cm tall, like the original.
  for (const s of [-1, 1]) {
    box(M.wall, g.cx + s * (g.bw / 2 + .2), 4.27, g.cz, .1, .28, g.bd + .4);
    box(M.wall, g.cx, 4.27, g.cz + s * (g.bd / 2 + .2), g.bw + .4, .28, .1);
  }
  const x = g.cx - .25 * g.bw, z = g.cz - .20 * g.bd, w = .36 * g.bw, d = .55 * g.bd;
  box(M.stone, x, 4.28, z, w + .15, .04, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  prism(M.roof, M.slate, x, 4.95, z, w + .4, d + .4, .70, { ridge: 'x', slab: .08, res: 0, uv: 1.8 });
  for (const s of [-1, 1]) box(M.slate, x, 4.90, z + s * (d / 2 + .20), w + .4, .12, .09);
  // Original ridge cap sets the exact 5.7183 m total height.
  cylinder(M.slate, x, 5.65, z, g.H - 5.65, w + .4, { axis: 'x', seg: 8, res: 10 });
  box(M.door, x + .24, 4.59, z + d / 2 + .018, .43, .55, .036);
  box(M.brass, x + .38, 4.59, z + d / 2 + .052, .023, .08, .03);
  for (let i = 0; i < 4; i++) box(M.metal, x - .43, 4.46 + i * .08, z + d / 2 + .025, .30, .024, .05);
  // A modest water tank and low wide vent leave the rooftop room fully visible.
  const tx = g.cx + .27 * g.bw, tz = g.cz - .18 * g.bd;
  box(M.metal, tx, 4.30, tz, .54, .08, .48);
  cylinder(M.steel, tx, 4.51, tz, .23, .34, { seg: 10, res: 10 });
  for (const y of [4.39, 4.62]) cylinder(M.metal, tx, y, tz, .235, .025, { seg: 10, res: 10, caps: false });
  cylinder(M.slate, tx, 4.70, tz, .25, .04, { seg: 10, res: 10 });
  box(M.metal, tx + .25, 4.43, tz, .045, .28, .045);
  box(M.trim, g.cx + .10, 4.36, g.cz + .55, .58, .20, .42);
  for (let i = 0; i < 4; i++) box(M.metal, g.cx - .095 + i * .13, 4.468, g.cz + .55, .055, .016, .34);
}

function displayCounter(g, M, label) {
  const x = g.cx - .32 * g.bw, z = g.front + .58;
  // Keep the original open wooden street counter and raised rear rail.
  for (const s of [-1, 1]) box(M.wood, x + s * .425, .20, z, .065, .40, .38);
  box(M.wood, x, .38, z, .95, .07, .5);
  box(M.wood, x, .63, z - .20, .95, .38, .06);
  for (const s of [-1, 1]) box(M.wood, x + s * .445, .53, z, .06, .23, .5);
  box(M.wood, x, .53, z + .215, .83, .20, .045);
  label('counter', x, .53, z + .246, .60, .15);
  box(M.wood, x, .1325, z, .79, .045, .34);
  if (g.kind === 'storage') {
    for (const s of [-1, 1]) {
      box(s < 0 ? M.sage : M.peach, x + s * .20, .225, z, .32, .14, .29);
      box(M.trim, x + s * .20, .300, z, .33, .01, .30);
      box(M.brass, x + s * .20, .225, z + .151, .11, .027, .012);
    }
    for (let i = 0; i < 3; i++) {
      const xx = x + (i - 1) * .25, mat = [M.peach, M.sage, M.lilac][(i + (g.B ? 1 : 0)) % 3];
      roundedBox(mat, xx, .49, z, .22, .15, .30, .018, { seg: 1, res: 10 });
      box(M.trim, xx, .578, z, .23, .025, .31);
      box(M.brass, xx, .50, z + .158, .075, .027, .018);
    }
    box(M.sage, x + .03, .66, z - .06, .20, .14, .20);
    box(M.trim, x + .03, .742, z - .06, .21, .024, .21);
  } else {
    for (let i = 0; i < 3; i++) {
      box(i === 1 ? M.sage : M.wood, x, .176 + i * .042, z, .68 - i * .045, .04, .27);
    }
    for (let i = 0; i < 4; i++) {
      const xx = x - .30 + i * .20, h = .22 + (i % 2) * .10;
      cylinder([M.peach, M.sage, M.lilac, M.trim][i], xx, .415 + h / 2, z - .02, .077, h, { seg: 8, res: 10 });
      cylinder(M.wood, xx, .418 + h, z - .02, .027, .012, { seg: 6, res: 10 });
    }
    for (let i = 0; i < 3; i++) box([M.peach, M.sage, M.trim][i], x + (i - 1) * .23, .67, z - .155, .18, .23, .027);
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.clay, x, .12 * scale, z, .12 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.stone, x, .247 * scale, z, .126 * scale, .035 * scale, { seg: 8, res: 10, caps: false });
  cylinder(M.soil, x, .251 * scale, z, .105 * scale, .008 * scale, { seg: 8, res: 10 });
  box(M.leaf, x, .37 * scale, z, .018 * scale, .23 * scale, .018 * scale);
  for (const [dx, yy, dz, angle] of [[-.065, .36, 0, -30], [.065, .43, .02, 30], [0, .50, -.02, -10]]) {
    const center = [x + dx * scale, yy * scale, z + dz * scale];
    transform(box(M.leaf, ...center, .18 * scale, .07 * scale, .11 * scale), { rotZ: angle, about: center });
  }
}

function street(g, M, label) {
  plant(M, g.right - .13, g.front + .65);
  if (g.B) plant(M, g.left + .20, g.front + .80, 1.1);
  // A narrow bench occupies the old blind side, inside the eave outline.
  const x = g.left - .125, z = g.cz + .35;
  for (const dx of [-.055, .055]) box(M.wood, x + dx, .36, z, .095, .06, 1.02);
  for (const y of [.52, .64]) box(M.wood, g.left - .025, y, z, .05, .075, 1.02);
  for (const s of [-1, 1]) {
    box(M.metal, x, .165, z + s * .37, .16, .33, .06);
    box(M.metal, g.left - .025, .47, z + s * .37, .04, .40, .045);
  }
  // Small product board and supported A-frame legs stay clear of the doorway.
  const mx = g.cx + .31 * g.bw, mz = g.front + .40;
  box(M.wood, mx, .46, mz, .45, .66, .065);
  label('menu', mx, .47, mz + .04, .40, .47);
  for (const s of [-1, 1]) {
    const leg = box(M.wood, mx + s * .16, .25, mz - .12, .045, .50, .045);
    transform(leg, { rotX: 16, about: [mx + s * .16, .5, mz - .04] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
    box(M.wood, mx + s * .16, .10, mz + .015, .045, .20, .045);
    box(M.metal, mx + s * .16, .46, mz - .075, .055, .045, .15);
  }
  for (let i = 0; i < 2; i++) {
    const xx = g.cx + .70 + i * .38, zz = g.back - .10;
    box(i ? M.sage : M.door, xx, .22, zz, .29, .44, .17);
    box(M.metal, xx, .455, zz, .31, .035, .19);
    box(M.soil, xx, .39, zz - .092, .15, .035, .012);
    label(i ? 'plastic' : 'paper', xx, .26, zz - .099, .19, .095, '-z');
  }
}

function utilities(g, M, label) {
  const top = g.B ? 4.20 : 2.60;
  for (const x of [g.left + .08, g.right - .08]) {
    const z = g.back - .037;
    cylinder(M.metal, x, (top + .15) / 2, z, .026, top - .15, { seg: 8, res: 10 });
    box(M.metal, x, .15, z - .035, .052, .065, .12);
    box(M.metal, x, top - .03, g.back - .10, .052, .07, .25);
    for (const y of [.45, 1.65, ...(g.B ? [3.15] : [])]) box(M.stone, x, y, g.back - .035, .08, .045, .075);
  }
  const x = g.right + .09, y = g.B ? 2.95 : 2.10, z = g.cz - g.bd * .05;
  roundedBox(M.trim, x, y, z, .20, .40, .62, .022, { seg: 1, res: 10 });
  cylinder(M.soil, x + .11, y, z, .132, .018, { axis: 'x', seg: 10, res: 10 });
  cylinder(M.steel, x + .123, y, z, .106, .012, { axis: 'x', seg: 10, res: 10 });
  for (let i = 0; i < 3; i++) {
    const center = [x + .133, y, z];
    transform(box(M.metal, x + .133, y + .06, z, .009, .07, .024), { rotX: i * 120, about: center });
  }
  for (const dz of [-.08, 0, .08]) box(M.trim, x + .134, y, z + dz, .012, .25, .012);
  for (const dy of [-.075, .075]) box(M.trim, x + .143, y + dy, z, .012, .013, .23);
  for (const s of [-1, 1]) box(M.metal, g.right + .09, y - .225, z + s * .23, .24, .055, .055);
  box(M.trim, g.right + .018, y - .42, z - .25, .035, .52, .035);
  // A compact surface-mounted meter cabinet belongs to the service entrance.
  const mx = g.right - .65, mz = g.back - .05;
  roundedBox(M.stone, mx, 1.34, mz, .40, .56, .10, .014, { seg: 1, res: 10 });
  box(M.trim, mx, 1.34, g.back - .106, .34, .49, .018);
  cylinder(M.soil, mx, 1.46, g.back - .124, .087, .022, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, mx, 1.46, g.back - .139, .066, .012, { axis: 'z', seg: 10, res: 10 });
  box(M.soil, mx, 1.46, g.back - .148, .08, .025, .008);
  label('electric', mx, 1.24, g.back - .121, .22, .11, '-z');
  cylinder(M.metal, mx, (1.62 + top) / 2, g.back - .012, .018, top - 1.62, { seg: 8, res: 10 });
  for (const yy of [1.78, top - .16]) box(M.stone, mx, yy, g.back - .019, .06, .035, .045);
}

function windowPlants(g, M, upper, side) {
  if (g.B) {
    for (const index of [0, 2]) {
      const o = upper[index], z = g.front + .21, w = Math.min(.72, o.w * .68);
      box(M.clay, o.x, 3.06, z, w, .13, .30);
      box(M.soil, o.x, 3.128, z, w - .045, .008, .18);
      for (const s of [-1, 1]) {
        box(M.metal, o.x + s * w * .32, 3.00, g.front + .018, .035, .26, .036);
        box(M.metal, o.x + s * w * .32, 2.99, g.front + .13, .035, .035, .26);
      }
      for (let i = -1; i <= 1; i++) {
        const x = o.x + i * w * .30;
        box(M.leaf, x, 3.18, g.front + .28, .13, .10, .12);
        cylinder(index === 0 ? M.peach : M.lilac, x, 3.247, g.front + .28, .043, .035, { seg: 6, res: 10 });
      }
    }
  } else {
    const z = side[1].x;
    box(M.clay, g.right + .12, .49, z, .24, .14, .59);
    box(M.soil, g.right + .13, .565, z, .18, .008, .54);
    for (const dz of [-.18, 0, .18]) box(M.leaf, g.right + .225, .63, z + dz, .045, .13, .15);
    for (const s of [-1, 1]) {
      box(M.metal, g.right + .012, .40, z + s * .20, .024, .19, .035);
      box(M.metal, g.right + .11, .412, z + s * .20, .22, .025, .035);
    }
  }
}

async function storefront(row, kind) {
  const B = /-b-v1$/.test(row.short || row.id || '') || row.h > 4;
  const g = { W: row.w, D: row.d, H: row.h, B, kind,
    cx: B ? -.1375 : 0, cz: B ? -.5375 : -.315,
    bw: row.w - (B ? .775 : .5), bd: row.d - (B ? 1.575 : 1.13), entrance: row.entrance };
  g.front = g.cz + g.bd / 2; g.back = g.cz - g.bd / 2;
  g.left = g.cx - g.bw / 2; g.right = g.cx + g.bw / 2;
  if (!g.entrance || g.entrance.nx !== 0 || g.entrance.nz !== 1) throw Error('C09 shop entrance must face +z');
  const materials = [], M = {};
  const mat = (key, name, color, texture) => {
    M[key] = materials.length;
    materials.push({ name, ...(color ? { color } : {}), ...(texture === undefined ? {} : { texture }) });
  };
  const wallColor = kind === 'storage'
    ? mix(PALETTE.cream, B ? PALETTE.peach : PALETTE.butter, B ? .45 : .40)
    : mix(PALETTE.cream, B ? PALETTE.butter : PALETTE.mint, B ? .45 : .38);
  mat('wall', 'Clear flat pastel render', rgba(wallColor));
  mat('trim', 'Original cream window and doorway joinery', [.94731, .87137, .70838, 1]);
  mat('stone', 'Warm sandstone plinth and thresholds', rgba(PALETTE.sand));
  mat('tile', 'Cream ceramic doorstep tiles', null, 5);
  mat('roof', 'Dark slate roof tiles, original form', null, 3);
  mat('slate', 'Original dark slate flat roof and edges', [.12214, .17789, .20156, 1]);
  mat('awning', B ? 'Original deep terracotta canopy' : 'Original solid sage green canopy',
    B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  mat('door', 'Dark saturated shop and service doors', kind === 'storage'
    ? (B ? rgba(mix(PALETTE.navy, PALETTE.teal, .3), .66) : [.13843, .26225, .22697, 1])
    : (B ? rgba(mix(PALETTE.teal, PALETTE.charcoal, .35), .68) : rgba(mix(PALETTE.teal, PALETTE.navy, .5), .72)));
  mat('signBase', 'Original green standing emblem panel', [.13843, .26225, .22697, 1]);
  mat('sign', 'Shared Korean shop names and original emblem atlas', null, 0);
  mat('labels', 'Shared neighbourhood labels atlas', null, 1);
  mat('wood', 'Oiled oak counter, canopy posts and bench', null, 2);
  mat('glass', 'Flat original opaque mint glazing with goods and curtains behind it', null, 4);
  mat('inner', 'Warm display recesses', rgba(PALETTE.ivory));
  mat('brass', 'Original warm brass fittings', [.65837, .43966, .14703, 1]);
  mat('metal', 'Matte charcoal brackets, grilles and rainwater pipes', rgba(PALETTE.charcoal, .90));
  mat('steel', 'Matte medium grey tank and condenser', [.30, .34, .36, 1]);
  mat('light', 'Warm butter doorway lights', rgba(PALETTE.butter));
  mat('peach', 'Peach storage boxes and wallpaper', rgba(PALETTE.peach));
  mat('sage', 'Sage storage boxes and wallpaper', rgba(PALETTE.sage));
  mat('lilac', 'Lilac storage boxes and wallpaper', rgba(PALETTE.lilac));
  mat('clay', 'Terracotta plant pots', rgba(PALETTE.clay, .94));
  mat('leaf', 'Sage plant leaves', rgba(PALETTE.sage, .66));
  mat('soil', 'Potting soil and deep ventilation openings', rgba(PALETTE.charcoal, .53));
  const rects = { open: [0, 0, 128, 64], number: [kind === 'storage' ? 128 : 192, 0, 64, 64],
    counter: [kind === 'storage' ? 0 : 128, 64, 128, 64], menu: [kind === 'storage' ? 0 : 128, 128, 128, 96],
    paper: [0, 224, 64, 32], plastic: [64, 224, 64, 32], electric: [128, 224, 64, 32], staff: [192, 224, 64, 32] };
  const label = (key, x, y, z, w, h, facing = '+z') => atlas(M.labels, rects[key], [256, 256], x, y, z, w, h, facing);

  const low = [-.31, .30].map(v => ({ x: g.cx + g.bw * v, y: 1.155, w: .24 * g.bw, h: 1.08 }));
  const upper = B ? [-.31, 0, .30].map(v => ({ x: g.cx + g.bw * v, y: 3.555, w: .20 * g.bw, h: .62 })) : [];
  const side = [-.27, .22].map(v => ({ x: g.cz + g.bd * v, y: 1.14, w: .65, h: .85 }));
  const top = B ? 4.13 : 2.63;
  box(M.stone, g.cx, .10, g.cz, g.bw + .15, .16, g.bd + .15);
  box(M.inner, g.cx, .19, g.cz, g.bw - .24, .04, g.bd - .24);
  wall(M.wall, [g.cx, g.front - .08], g.bw, .18, top, .16,
    [...low, ...upper, { x: g.entrance.x, y: .94, w: .74, h: 1.52 }]);
  wall(M.wall, [g.cx, g.back + .08], g.bw, .18, top, .16,
    [{ x: g.cx - .29 * g.bw, y: .965, w: .67, h: 1.57 }]);
  wall(M.wall, [g.cz, g.right - .08], g.bd - .16, .18, top, .16, side, true);
  box(M.wall, g.left + .08, (top + .18) / 2, g.cz, .16, top - .18, g.bd - .16);
  box(M.wall, g.cx, top - .045, g.cz, g.bw - .32, .09, g.bd - .32);
  low.forEach(o => window(g, M, o, { shop: true }));
  upper.forEach(o => window(g, M, o));
  side.forEach(o => window(g, M, o, { side: true, shop: kind === 'flooring' }));
  if (B) terrace(g, M); else hipRoof(g, M);
  canopy(g, M); frontDoor(g, M, label); rearDoor(g, M, label);
  displayCounter(g, M, label); street(g, M, label); utilities(g, M, label);
  windowPlants(g, M, upper, side);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeStorageShop(row) { return storefront(row, 'storage'); }
export async function makeFlooringShop(row) { return storefront(row, 'flooring'); }
