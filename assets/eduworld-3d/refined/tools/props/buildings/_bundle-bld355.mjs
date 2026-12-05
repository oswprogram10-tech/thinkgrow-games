import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { bundleTextures } from './_bundle-bld355-art.mjs';

const slate = [.122, .178, .202, 1];
const creamTrim = [.947, .871, .708, 1];
const glassTint = [.347, .624, .558, 1];
const soften = { seg: 1, res: 5 };

function addFace(material, vertices, repeat = 1.5) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const raw = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const length = Math.hypot(...raw) || 1, normal = raw.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const positions = vertices.flat(), part = {
    material,
    positions,
    normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[1] + p[2]) / repeat]),
    indices,
    box: {
      min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))),
    },
  };
  allParts().push(part);
  return part;
}

function hipRoof(material, cx, cz, width, depth, eave, peak, ridgeFraction = .25) {
  const x = width / 2, z = depth / 2, rx = width * ridgeFraction;
  const fl = [cx - x, eave, cz + z], fr = [cx + x, eave, cz + z];
  const bl = [cx - x, eave, cz - z], br = [cx + x, eave, cz - z];
  const rl = [cx - rx, peak, cz], rr = [cx + rx, peak, cz];
  addFace(material, [fl, fr, rr, rl]);
  addFace(material, [br, bl, rl, rr]);
  addFace(material, [fl, rl, bl]);
  addFace(material, [fr, br, rr]);
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', atlasW = 512, atlasH = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / atlasW, (v + rh) / atlasH, (u + rw) / atlasW, (v + rh) / atlasH,
    (u + rw) / atlasW, v / atlasH, u / atlasW, v / atlasH];
  return part;
}

function label(M, index, x, y, z, w, h, facing = '+z') {
  const col = index % 4, row = Math.floor(index / 4), r = [col * 64, row * 64, 64, 64];
  return atlas(M.labels, r, x, y, z, w, h, facing, 256, 256);
}

function buildFrontWall(M, f) {
  const cuts = [-f.bw / 2, ...f.openings.flatMap(o => [o.x - o.w / 2, o.x + o.w / 2]), f.bw / 2]
    .map(v => Math.max(-f.bw / 2, Math.min(f.bw / 2, v))).sort((a, b) => a - b);
  const xs = cuts.filter((v, i) => i === 0 || Math.abs(v - cuts[i - 1]) > 1e-5);
  for (let i = 0; i < xs.length - 1; i++) {
    const left = xs[i], right = xs[i + 1], mid = (left + right) / 2;
    const opening = f.openings.find(o => mid > o.x - o.w / 2 + 1e-4 && mid < o.x + o.w / 2 - 1e-4);
    const ranges = opening
      ? [[.18, opening.bottom], [opening.top, f.wallTop]]
      : [[.18, f.wallTop]];
    for (const [lo, hi] of ranges) if (hi - lo > .025) {
      box(M.wall, (left + right) / 2, (lo + hi) / 2, f.front - .08, right - left, hi - lo, .16);
    }
  }
  // Side returns and the uninterrupted rear preserve the original closed, solid massing.
  for (const s of [-1, 1]) box(M.wall, s * (f.bw / 2 - .08), (f.wallTop + .18) / 2, f.cz, .16, f.wallTop - .18, f.bd);
  box(M.wall, 0, (f.wallTop + .18) / 2, f.back + .08, f.bw, f.wallTop - .18, .16);
  box(M.floor, 0, .15, f.cz, f.bw - .2, .06, f.bd - .22);
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
}

function windowAssembly(M, f, x, index, kind, variant) {
  const w = f.windowW, h = f.windowH, y = f.windowY, z = f.front;
  // Preserve the flat opaque teal pane. Shallow sill displays sit within the proud window frame.
  box(M.glass, x, y, z + .031, w - .12, h - .12, .018);
  const frameZ = z + .055;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 - .032), y, frameZ, .064, h, .09);
  for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 - .032), frameZ, w - .08, .064, .09);
  box(M.trim, x, y, z + .105, .037, h - .12, .025);
  box(M.trim, x, y - .08, z + .105, w - .12, .037, .025);
  box(M.trim, x, y - h / 2 - .005, z + .07, w + .13, .075, .20);
  const shelfZ = z + .072;
  box(M.wood, x, .60, shelfZ, w - .25, .045, .055);
  const bookColors = index === 0
    ? [M.bookGreen, M.bookBlue, M.bookGold, M.bookRose, M.bookGreen]
    : [M.bookRose, M.bookGold, M.bookBlue, M.bookGreen, M.bookRose];
  for (let i = 0; i < 5; i++) {
    const bx = x - w * .34 + i * w * .105;
    const bh = .29 + (i % 3) * .065;
    box(bookColors[i], bx, .625 + bh / 2, shelfZ, .14, bh, .042);
    box(M.paper, bx, .625 + bh * .73, shelfZ + .025, .10, .023, .006);
  }
  for (let i = 0; i < 3; i++) box(bookColors[i + 1], x + w * .26, .65 + i * .048, shelfZ, .30, .048, .044);
  label(M, index ? (kind ? 5 : 6) : (variant ? 9 : 8), x + w * .28, 1.85, z + .051, .35, .32);
  if (kind) {
    // Paper storybook covers on the inside edge of the display, clear of the flat glazing field.
    const colors = [M.bookGold, M.bookRose, M.bookBlue];
    for (let i = 0; i < 3; i++) {
      const bx = x - w * .30 + i * .21;
      box(colors[i], bx, 1.91 + (i % 2) * .06, z + .052, .15, .21, .012);
      box(M.paper, bx, 1.90 + (i % 2) * .06, z + .062, .07, .08, .006);
    }
  }
}

function rearService(M, f, variant) {
  const x = f.bw * .28, z = f.back;
  // A complete service entrance, with a leaf inside its frame and a step on the original footprint.
  for (const s of [-1, 1]) box(M.trim, x + s * .455, 1.08, z - .045, .07, 1.84, .09);
  box(M.trim, x, 2.00, z - .045, .98, .07, .09);
  box(M.door, x, 1.08, z - .04, .84, 1.77, .06);
  box(M.doorPanel, x, .86, z - .078, .65, 1.05, .016);
  box(M.doorGlass, x, 1.64, z - .08, .52, .25, .015);
  box(M.brass, x - .27, 1.06, z - .095, .025, .18, .025);
  box(M.stone, x, .075, z - .115, 1.10, .15, .22);
  label(M, 13, x, 1.89, z - .083, .36, .13, '-z');
  box(M.lampCase, x, 2.25, z - .06, .25, .16, .12);
  box(M.lamp, x, 2.25, z - .126, .18, .095, .014);
  const wx = -f.bw * .22, wy = variant ? 1.94 : 2.03, ww = 1.55, wh = .78;
  box(M.glass, wx, wy, z - .023, ww, wh, .018);
  for (const s of [-1, 1]) {
    box(M.trim, wx + s * (ww / 2 + .025), wy, z - .045, .055, wh + .12, .09);
    box(M.trim, wx, wy + s * (wh / 2 + .025), z - .045, ww + .10, .055, .09);
  }
  box(M.trim, wx, wy, z - .075, .04, wh, .035);
  box(M.stone, wx, wy - wh / 2 - .065, z - .06, ww + .20, .08, .14);
}

function noticeboard(M, f, kind, variant) {
  const x = f.bw / 2, y = 1.54, z = f.front - .61;
  box(M.signEdge, x + .035, y, z, .07, 1.12, .88);
  atlas(M.poster, [variant * 128, kind * 128, 128, 128], x + .075, y, z, .78, 1.00, '+x', 256, 256);
  box(M.wood, x + .09, y - .585, z, .18, .055, 1.00);
}

function frontDoor(M, f, row) {
  const x = row.entrance.x, z = f.front;
  const w = .90, bottom = .18, top = 1.90, h = top - bottom, y = (top + bottom) / 2;
  // Recessed dark leaf in a real jamb, with a clear glass vision light and a brass pull.
  box(M.trim, x - w / 2 - .035, y, z + .055, .07, h + .04, .10);
  box(M.trim, x + w / 2 + .035, y, z + .055, .07, h + .04, .10);
  box(M.trim, x, top + .025, z + .055, w + .14, .07, .10);
  box(M.door, x, y, z + .045, w, h, .065);
  for (const xx of [-.27, 0, .27]) box(M.brass, x + xx, 1.04, z + .084, .018, 1.45, .012);
  box(M.doorPanel, x, .46, z + .086, .45, .32, .014);
  box(M.doorGlass, x - .135, 1.42, z + .086, .19, .40, .018);
  box(M.brass, x + .30, 1.03, z + .11, .028, .24, .025);
  for (const yy of [.92, 1.14]) box(M.brass, x + .30, yy, z + .089, .03, .03, .045);

  // Two shallow steps reach the door without extending beyond the original roof footprint.
  box(M.stone, x, .04, z + .34, 1.02, .08, .30);
  box(M.trim, x, .11, z + .18, .96, .14, .25);
  label(M, 0, x + .66, 1.92, z + .014, .38, .14);
  box(M.lampCase, x + .66, 2.40, z + .07, .18, .24, .14);
  box(M.lamp, x + .66, 2.39, z + .148, .12, .15, .016);
  label(M, 3, x - .69, 1.94, z + .015, .40, .14);
  box(M.signEdge, x - .71, 1.63, z + .016, .42, .24, .032);
  label(M, 4, x - .71, 1.63, z + .036, .39, .21);
}

function bookReturn(M, f) {
  const x = f.bw * .33, z = f.front + .185;
  for (const yy of [.62, 1.15]) box(M.metal, x, yy, f.front + .035, .52, .05, .09);
  box(M.boxTeal, x, .875, z, .65, .75, .25);
  box(M.dark, x, 1.10, z + .132, .43, .04, .014);
  box(M.trim, x, 1.15, z + .125, .47, .045, .08);
  label(M, 2, x, .94, z + .135, .42, .15);
  box(M.metal, x, .675, z + .135, .45, .25, .016);
}

function canopyAndSign(M, f, kind, variant) {
  const width = f.bw * .55, depth = 1.0;
  const front = f.d / 2, back = front - depth, cz = (front + back) / 2;
  const y = 2.215;
  // Retain the low, centered solid olive awning and its original canopy position.
  box(M.canopy, 0, y, cz, width, .13, depth);
  box(M.canopyValance, 0, y - .085, front - .024, width, .04, .048);
  const n = Math.max(5, Math.floor(width / .34));
  for (let i = 0; i < n; i += 2) {
    const x = -width / 2 + (i + .5) * width / n;
    box(M.valanceStripe, x, y - .085, front - .004, width / n * .5, .035, .008);
  }
  // Small proud fascia carries a readable Korean branch name, above rather than flush to the awning.
  const panelW = 1.80, panelH = .75, panelY = 2.795, panelZ = f.front + .13;
  for (const x of [-.65, .65]) box(M.metal, x, panelY, f.front + .055, .08, .40, .14);
  roundedBox(M.signEdge, 0, panelY, panelZ, panelW, panelH, .09, .025, soften);
  atlas(M.sign, [variant * 256, kind ? 128 : 0, 256, 128],
     0, panelY, panelZ + .052, panelW - .07, panelH - .07);
}

function pottedPlant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .16 * scale, .30 * scale, { seg: 9, res: 5 });
  cylinder(M.trim, x, .295 * scale, z, .17 * scale, .04 * scale, { seg: 9, res: 5 });
  cylinder(M.soil, x, .319 * scale, z, .135 * scale, .012, { seg: 8, res: 5 });
  box(M.wood, x, .43 * scale, z, .03, .24 * scale, .03);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .10 * scale, yy = (.48 + (i % 2) * .10) * scale;
    roundedBox(i % 2 ? M.leaf : M.leafLight, xx, yy, z + Math.sin(a) * .06 * scale,
      .20 * scale, .16 * scale, .13 * scale, .028 * scale, soften);
  }
}

function bench(M, x, z, width = .98) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .20, z, .06, .4, .28);
    box(M.metal, x + s * width * .36, .55, z - .12, .045, .42, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .10 + i * .095, width, .055, .08);
  for (const yy of [.59, .70]) box(M.wood, x, yy, z - .12, width, .07, .035);
}

function streetBins(M, f) {
  const x = f.bw / 2 - .58, z = f.d / 2 - .21;
  for (let i = 0; i < 2; i++) {
    const xx = x - i * .39, body = i ? M.binGreen : M.binBlue;
    roundedBox(body, xx, .30, z, .32, .58, .36, .025, soften);
    box(M.dark, xx, .60, z, .36, .055, .39);
    box(M.trim, xx, .45, z + .185, .21, .055, .012);
    label(M, 12, xx, .43, z + .197, .22, .08);
  }
}

function airConditioner(M, f, isB) {
  const x = f.bw / 2 + .055, y = isB ? 2.78 : 2.05, z = f.cz + .55;
  // Wall-mounted box, touching its brackets; the fan faces the +x side.
  for (const s of [-1, 1]) box(M.metal, f.bw / 2 + .015, y - .23, z + s * .25, .17, .045, .055);
  box(M.ac, x, y, z, .14, .48, .72);
  cylinder(M.dark, x + .073, y, z - .12, .17, .015, { axis: 'x', seg: 12, res: 6 });
  cylinder(M.metal, x + .083, y, z - .12, .055, .012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.metal, x + .078, y - .15 + i * .075, z + .24, .012, .022, .17);
}

function drains(M, f) {
  const gutterY = f.wallTop - .055, gutterZ = f.back - .20;
  box(M.pipe, 0, gutterY, gutterZ, f.bw + .40, .07, .075);
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 + .027), y = (f.wallTop + .18) / 2, h = f.wallTop - .18;
    cylinder(M.pipe, x, y, f.back + .28, .032, h, { seg: 8, res: 7 });
    for (const yy of [.42, 1.55, f.wallTop - .34]) box(M.metal, x, yy, f.back + .28, .085, .035, .08);
    cylinder(M.pipe, x, .18, f.back + .18, .032, .20, { axis: 'z', seg: 8, res: 5 });
    box(M.pipe, x, gutterY, f.back + .04, .064, .064, .48);
  }
}

function roofA(M, row, f) {
  const eave = 3.28;
  const w = row.w - .10, d = row.d - .80;
  hipRoof(M.roof, 0, f.cz, w, d, eave, row.h);
  for (const s of [-1, 1]) {
    box(M.roof, 0, eave, f.cz + s * d / 2, w, .12, .10);
    box(M.roof, s * w / 2, eave, f.cz, .10, .12, d);
  }
  const ventZ = f.cz - d / 2 + .62;
  const ventY = eave + (row.h - eave) * (1 - Math.abs(ventZ - f.cz) / (d / 2));
  box(M.vent, 0, ventY + .105, ventZ, .32, .21, .27);
  box(M.roofEdge, 0, ventY + .22, ventZ, .37, .035, .32);
  for (let i = 0; i < 3; i++) box(M.metal, 0, ventY + .055 + i * .045, ventZ + .14, .24, .018, .018);
}

function roofB(M, row, f) {
  // Original dark slate terrace roof remains low, with its thin cream perimeter parapet.
  const w = row.w - .10, d = row.d - .80;
  box(M.flatRoof, 0, 3.145, f.cz, w, .13, d);
  for (const s of [-1, 1]) {
    box(M.parapet, 0, 3.22, f.cz + s * d / 2, w, .28, .10);
    box(M.parapet, s * w / 2, 3.22, f.cz, .10, .28, d);
  }

  const roomW = f.bw * .55, roomD = f.bd * .60, roomZ = f.cz - f.bd * .15, roomX = -f.bw * .20;
  box(M.stone, roomX, 3.14, roomZ, roomW + .15, .16, roomD + .15);
  box(M.rooftop, roomX, 3.845, roomZ, roomW, 1.25, roomD);
  const wz = roomZ + roomD / 2;
  box(M.glass, roomX, 3.88, wz + .018, 1.18, .56, .02);
  for (const s of [-1, 1]) {
    box(M.trim, roomX + s * .62, 3.88, wz + .035, .06, .68, .07);
    box(M.trim, roomX, 3.88 + s * .31, wz + .035, 1.18, .06, .07);
  }
  box(M.trim, roomX, 3.88, wz + .065, .035, .56, .025);
  // The larger branch has paired slatted shutters on its full-height rooftop reading room.
  for (const s of [-1, 1]) {
    box(M.boxTeal, roomX + s * .85, 3.88, wz + .03, .31, .68, .06);
    for (let i = 0; i < 4; i++) box(M.doorPanel, roomX + s * .85, 3.65 + i * .15, wz + .068, .25, .055, .018);
  }
  const eave = 4.47, roofW = roomW + .40, roofD = roomD + .40;
  hipRoof(M.roof, roomX, roomZ, roofW, roofD, eave, row.h);
  for (const s of [-1, 1]) {
    box(M.roof, roomX, eave, roomZ + s * roofD / 2, roofW, .12, .10);
    box(M.roof, roomX + s * roofW / 2, eave, roomZ, .10, .12, roofD);
  }
  // A modest rooftop water tank stays on the main terrace, separate from the hipped rooftop room.
  const tz = f.cz - .55, tx = f.bw / 2 - .65;
  box(M.dark, tx, 3.25, tz, .58, .08, .58);
  cylinder(M.tank, tx, 3.51, tz, .25, .44, { seg: 10, res: 7 });
  for (const yy of [3.34, 3.68]) cylinder(M.pipe, tx, yy, tz, .26, .025, { seg: 10, res: 6 });
  cylinder(M.trim, tx, 3.75, tz, .26, .04, { seg: 10, res: 6 });
  box(M.pipe, tx + .27, 3.51, tz, .12, .04, .04);
  box(M.pipe, tx + .32, 3.38, tz, .04, .26, .04);
}

function materialsFor(kind, variant) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  const kids = kind === 1;
  const wall = kids
    ? (variant ? [.965, .89, .74, 1] : [.95, .87, .715, 1])
    : (variant ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('wall', wall);
  add('trim', creamTrim);
  add('stone', kids ? [.60, .48, .34, 1] : [.59, .52, .40, 1]);
  add('floor', kids ? [.80, .67, .50, 1] : [.76, .68, .52, 1]);
  add('roof', slate);
  add('roofEdge', [.095, .145, .166, 1]);
  add('flatRoof', slate);
  add('parapet', variant ? [.96, .885, .70, 1] : creamTrim);
  add('rooftop', variant ? [.95, .86, .69, 1] : wall);
  add('glass', glassTint);
  add('door', kids ? (variant ? [.13, .13, .25, 1] : [.29, .075, .105, 1]) : (variant ? [.075, .18, .25, 1] : [.065, .205, .17, 1]));
  add('doorPanel', kids ? (variant ? [.24, .18, .34, 1] : [.42, .15, .18, 1]) : (variant ? [.12, .23, .33, 1] : [.16, .29, .24, 1]));
  add('doorGlass', glassTint);
  add('brass', [.67, .45, .16, 1]);
  add('canopy', variant ? [.28, .38, .18, 1] : [.31, .42, .20, 1]);
  add('canopyValance', variant ? [.32, .43, .23, 1] : [.42, .52, .28, 1]);
  add('valanceStripe', [.86, .82, .58, 1]);
  add('signEdge', kids ? (variant ? [.25, .19, .32, 1] : [.42, .16, .11, 1]) : (variant ? [.10, .23, .29, 1] : [.10, .29, .23, 1]));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('poster', [1, 1, 1, 1], { texture: 2 });
  add('wood', [.56, .36, .20, 1]);
  add('metal', [.30, .35, .36, 1]);
  add('dark', [.12, .16, .16, 1]);
  add('pipe', [.30, .40, .38, 1]);
  add('vent', [.19, .24, .25, 1]);
  add('tank', [.55, .67, .62, 1]);
  add('ac', [.70, .70, .62, 1]);
  add('lampCase', [.21, .23, .22, 1]);
  add('lamp', [.96, .77, .37, 1]);
  add('boxTeal', [.20, .35, .32, 1]);
  add('binBlue', [.20, .31, .39, 1]);
  add('binGreen', [.27, .40, .30, 1]);
  add('pot', kids ? [.66, .31, .23, 1] : [.66, .40, .24, 1]);
  add('soil', [.25, .18, .12, 1]);
  add('leaf', [.31, .48, .26, 1]);
  add('leafLight', [.48, .62, .31, 1]);
  add('paper', [.96, .86, .64, 1]);
  add('bookGreen', [.24, .45, .30, 1]);
  add('bookBlue', [.24, .38, .53, 1]);
  add('bookGold', [.72, .49, .20, 1]);
  add('bookRose', [.65, .31, .30, 1]);
  return { materials, M };
}

function exactBounds(row) {
  const boxes = allParts().filter(part => !part.decal).map(part => part.box);
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const target = [row.w, row.d, row.h];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(got[i] - target[i]) > .0001 || Math.abs(min[i === 0 ? 0 : i === 1 ? 2 : 1] - (i === 2 ? 0 : -target[i] / 2)) > .0001) {
      const outliers = allParts().map((p, j) => ({ j, box: p.box, material: p.material })).filter(p => p.box.min[2] < -row.d / 2 - .0001 || p.box.max[2] > row.d / 2 + .0001);
      throw new Error(`bld355 exact bounds mismatch (${got.join(', ')}; expected ${target.join(', ')}); min=${min.join(',')} max=${max.join(',')} out=${JSON.stringify(outliers)}`);
    }
  }
}

export async function makeLibrary(row, kind = 0) {
  const variant = row.h > 4.8 ? 1 : 0;
  const wallTop = variant ? 3.08 : 3.28;
  // The catalog entrance is the interaction point .20 beyond the canopy edge.
  // Retain the original centered door inside that canopy rather than exceed the footprint.
  const front = row.d / 2 - .95, back = -row.d / 2 + .25;
  const bw = row.w - .50, bd = front - back, cz = (front + back) / 2;
  const windowW = bw * .25 + .13, windowH = 1.78, windowY = 1.44;
  const windows = [-bw * .30, bw * .30].map(x => ({ x, w: windowW, bottom: windowY - windowH / 2, top: windowY + windowH / 2 }));
  const openings = [...windows, { x: row.entrance.x, w: .90, bottom: .18, top: 1.90 }];
  const f = { d: row.d, bw, bd, front, back, cz, wallTop, windowW, windowH, windowY, openings };
  const { materials, M } = materialsFor(kind, variant);

  buildFrontWall(M, f);
  if (variant) roofB(M, row, f); else roofA(M, row, f);
  windows.forEach((opening, i) => windowAssembly(M, f, opening.x, i, kind, variant));
  frontDoor(M, f, row);
  canopyAndSign(M, f, kind, variant);
  bookReturn(M, f);
  airConditioner(M, f, variant);
  drains(M, f);
  rearService(M, f, variant);
  noticeboard(M, f, kind, variant);

  // One bench, two small sorting bins, and paired planters sit within the roof's original footprint.
  const halfFront = row.d / 2;
  bench(M, -bw * .31, halfFront - .24, 1.10);
  streetBins(M, f);
  pottedPlant(M, -bw / 2 + .27, halfFront - .22, .82);
  pottedPlant(M, bw / 2 - .26, halfFront - .22, .70);

  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
