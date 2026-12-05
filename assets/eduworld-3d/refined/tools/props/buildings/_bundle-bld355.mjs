import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { bundleTextures } from './_bundle-bld355-art.mjs';

const slate = [.122, .178, .202, 1];
const creamTrim = [.947, .871, .708, 1];
const glassTint = [.347, .624, .558, 1];
const soften = { seg: 1, res: .16 };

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

function hipRoof(material, cx, cz, width, depth, eave, peak, ridgeFraction = .22) {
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
      ? [[0, opening.bottom], [opening.top, f.wallTop]]
      : [[0, f.wallTop]];
    for (const [lo, hi] of ranges) if (hi - lo > .025) {
      box(M.wall, (left + right) / 2, (lo + hi) / 2, f.front - .08, right - left, hi - lo, .16);
    }
  }
  // Side returns and the uninterrupted rear preserve the original closed, solid massing.
  for (const s of [-1, 1]) box(M.wall, s * (f.bw / 2 - .08), f.wallTop / 2, f.cz, .16, f.wallTop, f.bd);
  box(M.wall, 0, f.wallTop / 2, f.back + .08, f.bw, f.wallTop, .16);
  box(M.floor, 0, .075, f.cz, f.bw - .2, .15, f.bd - .22);
  box(M.stone, 0, .105, f.cz + .06, f.bw + .12, .21, f.bd + .12);
}

function windowAssembly(M, f, x, index) {
  const w = f.windowW, h = f.windowH, y = f.windowY, z = f.front;
  // The original is opaque teal glazing; the shelf and bright book spines sit just inside its opening.
  box(M.glass, x, y, z + .031, w - .12, h - .12, .018);
  const frameZ = z + .055;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 - .032), y, frameZ, .064, h, .09);
  for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 - .032), frameZ, w - .08, .064, .09);
  box(M.trim, x, y, z + .105, .037, h - .12, .025);
  box(M.trim, x, y - .08, z + .105, w - .12, .037, .025);
  box(M.stone, x, y - h / 2 - .035, z + .07, w + .13, .075, .20);
  const shelfZ = z - .12;
  box(M.wood, x, y - .22, shelfZ, w - .25, .045, .16);
  box(M.wood, x, y + .24, shelfZ, w - .25, .045, .16);
  const bookColors = index === 0
    ? [M.bookGreen, M.bookBlue, M.bookGold, M.bookRose, M.bookGreen]
    : [M.bookRose, M.bookGold, M.bookBlue, M.bookGreen, M.bookRose];
  for (let i = 0; i < 5; i++) {
    const bx = x - (w - .42) / 2 + i * (w - .42) / 4;
    const bh = .25 + (i % 2) * .07;
    box(bookColors[i], bx, y - .055 + bh / 2, shelfZ + .003, .105, bh, .095);
    box(M.paper, bx, y - .055 + bh * .68, shelfZ + .052, .069, .018, .008);
    box(bookColors[(i + 2) % bookColors.length], bx, y + .075, shelfZ + .004, .14, .22, .09);
  }
}

function frontDoor(M, f, row) {
  const x = row.entrance.x, z = f.front;
  const w = .94, bottom = .12, top = 2.06, h = top - bottom, y = (top + bottom) / 2;
  // Recessed dark leaf in a real jamb, with a clear glass vision light and a brass pull.
  box(M.trim, x - w / 2 - .035, y, z + .055, .07, h + .04, .10);
  box(M.trim, x + w / 2 + .035, y, z + .055, .07, h + .04, .10);
  box(M.trim, x, top + .025, z + .055, w + .14, .07, .10);
  box(M.door, x, y, z + .045, w, h, .065);
  box(M.doorPanel, x - .19, .72, z + .084, .37, .68, .014);
  box(M.doorPanel, x - .19, 1.53, z + .084, .37, .36, .014);
  box(M.doorGlass, x + .19, 1.39, z + .086, .22, .72, .018);
  box(M.brass, x + .34, 1.03, z + .094, .028, .26, .022);
  cylinder(M.brass, x + .35, 1.17, z + .111, .045, .025, { axis: 'z', seg: 8, res: 5 });

  // Two shallow steps reach the door without extending beyond the original roof footprint.
  box(M.stone, x, .065, z + .15, 1.12, .13, .20);
  box(M.trim, x, .16, z + .345, 1.02, .12, .19);
  box(M.stone, x, .025, z + .345, 1.12, .05, .20);
  label(M.labels, 0, x + .66, 1.94, z + .01, .38, .14);
  box(M.lampCase, x + .66, 2.26, z + .055, .18, .30, .12);
  box(M.lamp, x + .66, 2.25, z + .125, .12, .19, .015);
  label(M.labels, 3, x - .69, 1.94, z + .015, .40, .14);
}

function bookReturn(M, f) {
  const x = .86, y = .91, z = f.front + .055;
  box(M.stone, x, .82, z, .48, .62, .13);
  box(M.boxTeal, x, .86, z + .076, .39, .49, .035);
  box(M.dark, x, 1.045, z + .098, .25, .025, .012);
  box(M.trim, x, 1.20, z + .10, .42, .035, .035);
  label(M.labels, 2, x, 1.13, z + .122, .34, .12);
}

function canopyAndSign(M, f, kind, variant) {
  const width = f.bw * .54, depth = f.d / 2 - f.front - .055;
  const front = f.d / 2 - .028, back = f.front + .015, cz = (front + back) / 2;
  const y = 2.20;
  // Retain the low, centered solid olive awning and its original canopy position.
  box(M.canopy, 0, y, cz, width, .14, depth);
  box(M.canopyValance, 0, y - .12, front - .018, width, .10, .038);
  const n = Math.max(5, Math.floor(width / .34));
  for (let i = 0; i < n; i += 2) {
    const x = -width / 2 + (i + .5) * width / n;
    box(M.valanceStripe, x, y - .12, front + .004, width / n * .5, .085, .008);
  }
  // Small proud fascia carries a readable Korean branch name, above rather than flush to the awning.
  const panelW = kind ? 1.82 : 1.68, panelH = .56, panelY = 2.77, panelZ = f.front + .075;
  roundedBox(M.signEdge, 0, panelY, panelZ, panelW, panelH, .09, .025, soften);
  atlas(M.sign, [variant * 256, kind ? 128 : 0, 256, 128],
    0, panelY, panelZ + .047, panelW - .10, panelH - .07);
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
    label(M.labels, i ? 12 : 12, xx, .43, z + .197, .22, .08);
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
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 + .035), y = (f.wallTop - .18) / 2, h = f.wallTop - .18;
    cylinder(M.pipe, x, y, f.back + .28, .032, h, { seg: 8, res: 7 });
    for (const yy of [.42, 1.55, f.wallTop - .34]) box(M.metal, x, yy, f.back + .28, .085, .035, .08);
    cylinder(M.pipe, x, .14, f.back + .14, .032, .20, { axis: 'z', seg: 8, res: 5 });
  }
}

function roofA(M, row, f) {
  const eave = 3.28;
  hipRoof(M.roof, 0, 0, row.w, row.d, eave, row.h, .22);
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, eave - .045, s * (row.d / 2 - .045), row.w, .09, .09);
    box(M.roofEdge, s * (row.w / 2 - .045), eave - .045, 0, .09, .09, row.d - .09);
  }
  const ventZ = -row.d / 2 + .62;
  const ventY = eave + (row.h - eave) * (1 - Math.abs(ventZ) / (row.d / 2));
  box(M.vent, 0, ventY + .105, ventZ, .32, .21, .27);
  box(M.roofEdge, 0, ventY + .22, ventZ, .37, .035, .32);
  for (let i = 0; i < 3; i++) box(M.metal, 0, ventY + .055 + i * .045, ventZ + .14, .24, .018, .018);
}

function roofB(M, row, f) {
  // Original dark slate terrace roof remains low, with its thin cream perimeter parapet.
  box(M.flatRoof, 0, 4.11, 0, row.w - .12, .12, row.d - .12);
  for (const s of [-1, 1]) {
    box(M.parapet, 0, 4.30, s * (row.d / 2 - .05), row.w, .26, .10);
    box(M.parapet, s * (row.w / 2 - .05), 4.30, 0, .10, .26, row.d - .20);
  }

  const roomW = row.w * .50, roomD = row.d * .42, roomZ = -.30;
  box(M.roofEdge, 0, 4.205, roomZ, roomW + .16, .07, roomD + .16);
  box(M.rooftop, 0, 4.425, roomZ, roomW, .51, roomD);
  const eave = 4.68, roofW = roomW + .18, roofD = roomD + .18;
  hipRoof(M.roof, 0, roomZ, roofW, roofD, eave, row.h, .22);
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, eave - .035, roomZ + s * roofD / 2, roofW, .07, .08);
    box(M.roofEdge, s * roofW / 2, eave - .035, roomZ, .08, .07, roofD);
  }
  // A modest rooftop water tank stays on the main terrace, separate from the hipped rooftop room.
  const tz = -row.d * .36;
  box(M.dark, .64, 4.205, tz, .52, .07, .52);
  cylinder(M.tank, .64, 4.42, tz, .24, .40, { seg: 10, res: 7 });
  for (const yy of [4.25, 4.58]) cylinder(M.pipe, .64, yy, tz, .25, .025, { seg: 10, res: 6 });
  cylinder(M.trim, .64, 4.63, tz, .25, .07, { seg: 10, res: 6 });
  box(M.pipe, .91, 4.43, tz, .12, .04, .04);
  box(M.pipe, .96, 4.34, tz, .04, .20, .04);
}

function materialsFor(kind, variant) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  const kids = kind === 1;
  const wall = kids
    ? (variant ? [.975, .866, .733, 1] : [.955, .83, .685, 1])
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
  add('doorPanel', kids ? [.42, .15, .18, 1] : [.16, .29, .24, 1]);
  add('doorGlass', glassTint);
  add('brass', [.67, .45, .16, 1]);
  add('canopy', kids ? (variant ? [.46, .19, .15, 1] : [.61, .29, .17, 1]) : (variant ? [.23, .33, .17, 1] : [.31, .42, .20, 1]));
  add('canopyValance', kids ? (variant ? [.64, .32, .22, 1] : [.76, .43, .23, 1]) : (variant ? [.32, .43, .23, 1] : [.42, .52, .28, 1]));
  add('valanceStripe', kids ? [.92, .70, .43, 1] : [.86, .82, .58, 1]);
  add('signEdge', kids ? (variant ? [.25, .19, .32, 1] : [.42, .16, .11, 1]) : (variant ? [.10, .23, .29, 1] : [.10, .29, .23, 1]));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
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
  const wallTop = variant ? 4.05 : 3.28;
  const front = row.d / 2 - .51;
  const back = variant ? -row.d / 2 : -row.d / 2 + .175;
  const bw = row.w - .35, bd = front - back, cz = (front + back) / 2;
  const windowW = bw * .24, windowH = 1.20, windowY = 1.28;
  const windows = [-bw * .29, bw * .29].map(x => ({ x, w: windowW, bottom: windowY - windowH / 2, top: windowY + windowH / 2 }));
  const openings = [...windows, { x: row.entrance.x, w: .94, bottom: .12, top: 2.06 }];
  const f = { d: row.d, bw, bd, front, back, cz, wallTop, windowW, windowH, windowY, openings };
  const { materials, M } = materialsFor(kind, variant);

  buildFrontWall(M, f);
  if (variant) roofB(M, row, f); else roofA(M, row, f);
  windows.forEach((opening, i) => windowAssembly(M, f, opening.x, i));
  frontDoor(M, f, row);
  canopyAndSign(M, f, kind, variant);
  bookReturn(M, f);
  airConditioner(M, f, variant);
  drains(M, f);

  // One bench, two small sorting bins, and paired planters sit within the roof's original footprint.
  const halfFront = row.d / 2;
  bench(M, -bw / 2 + .58, halfFront - .24, .96);
  streetBins(M, f);
  pottedPlant(M, -bw / 2 + .27, halfFront - .22, .82);
  pottedPlant(M, bw / 2 - .26, halfFront - .22, .70);

  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
