import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld471-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured from both originals. The garage porch and the three courtyard roof
// rectangles retain their own extents; all decoration fits inside those bounds.
function form(row) {
  const courtyard = row.short.includes('-003-'), bw = row.w - .4;
  const eave = row.h - (courtyard ? .28 : .7);
  if (!courtyard) return { courtyard, eave, bw, bd: row.d - .92, cz: -.26 };
  const fullD = row.d - .4, wingW = 1.55, backD = 1.55;
  return { courtyard, eave, bw, fullD, wingW, backD,
    backZ: -fullD / 2 + backD / 2, wingZ: backD / 2,
    wingX: (bw - wingW) / 2, wingD: fullD - backD };
}

function face(material, vertices) {
  const a = vertices[0], u = vertices[1].map((v, k) => v - a[k]), v = vertices[2].map((n, k) => n - a[k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), normal = cross.map(n => n / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlas(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function placed(x, y, z, facing, build) {
  const start = allParts().length;
  build();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

// Opaque green glass matches the originals. Small flat curtain and room silhouettes
// sit inside the border, separated from the pane by a few millimetres.
function windowPane(M, x, y, z, w, facing, detail = 0) {
  placed(x, y, z, facing, () => {
    const h = .9, iw = w - .13, ih = h - .13;
    box(M.trim, 0, 0, .025, w, h, .075);
    decal(M.glass, 0, 0, .074, iw, ih, '+z');
    box(M.trim, 0, 0, .098, .035, ih, .024);
    box(M.trim, 0, -.0475, .098, iw, .035, .024);
    box(M.trim, 0, -.455, .085, w + .09, .07, .19);
    if (detail % 4 < 2) {
      for (const s of [-1, 1]) decal(detail % 2 ? M.curtainPeach : M.curtain,
        s * (iw / 2 - .037), .01, .078, .065, ih - .02, '+z');
    } else if (detail % 4 === 2) {
      decal(M.pot, iw * .26, -.315, .079, .105, .12, '+z');
      face(M.leaf, [[iw * .26 - .073, -.25, .081], [iw * .26 + .068, -.25, .081],
        [iw * .26 + .045, -.1, .081], [iw * .26, -.06, .081], [iw * .26 - .05, -.13, .081]]);
    } else {
      for (let i = 0; i < 3; i++) decal([M.bookTeal, M.bookClay, M.bookSand][i],
        iw * .22 + (i - 1) * .053, -.28 + i % 2 * .015, .079 + i * .001, .042, .16 - i % 2 * .03, '+z');
    }
  });
}

function bodyBlock(M, x, z, w, d, eave) {
  box(M.plinth, x, .08, z, w + .08, .16, d + .08);
  box(M.wall, x, (.16 + eave) / 2, z, w, eave - .16, d, { res: 1.2 });
  box(M.trim, x, 1.8125, z, w + .09, .075, d + .09);
}

function hipRoof(M, f, row) {
  const hw = (f.bw + .3) / 2, hd = (f.bd + .3) / 2, z = f.cz, e = f.eave;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd];
  const bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, row.h, z], rr = [hw / 2, row.h, z];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, e, z + s * hd, hw * 2, .12, .1);
    box(M.roof, s * hw, e, z, .1, .12, hd * 2);
  }
}

function flatRoof(M, x, z, w, d, f) {
  box(M.roof, x, f.eave + .065, z, w + .3, .13, d + .3);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (w / 2 + .15), f.eave + .14, z, .1, .28, d + .3);
    box(M.wall, x, f.eave + .14, z + s * (d / 2 + .15), w + .3, .28, .1);
  }
}

function foliage(M, x, y, z, rx, ry, rz) {
  const points = [[x, y + ry, z], [x, y - ry, z]];
  for (let j = 0; j < 6; j++) {
    const a = j * Math.PI / 3;
    points.push([x + Math.cos(a) * rx, y, z + Math.sin(a) * rz]);
  }
  for (let j = 0; j < 6; j++) {
    const a = 2 + j, b = 2 + (j + 1) % 6;
    face(j % 2 ? M.leaf : M.leafLight, [points[0], points[b], points[a]]);
    face(j % 2 ? M.leafLight : M.leaf, [points[1], points[a], points[b]]);
  }
}

function plant(M, x, z, scale = 1, floor = 0, topiary = false) {
  const radius = (topiary ? .18 : .135) * scale, height = .23 * scale;
  cylinder(M.pot, x, floor + height / 2, z, radius, height, { seg: 8, res: 5 });
  cylinder(M.potRim, x, floor + height - .015 * scale, z, radius + .015, .04 * scale, { seg: 8, res: 5 });
  cylinder(M.soil, x, floor + height + .007, z, radius * .86, .012, { seg: 8, res: 5 });
  box(M.wood, x, floor + height + .12 * scale, z, .025, .24 * scale, .025);
  if (topiary) foliage(M, x, floor + height + .2 * scale, z, .28 * scale, .2 * scale, .28 * scale);
  else {
    for (let i = 0; i < 3; i++) {
      const a = i * 2.4;
      foliage(M, x + Math.cos(a) * .065 * scale, floor + height + (.12 + i * .055) * scale,
        z + Math.sin(a) * .065 * scale, .11 * scale, .14 * scale, .09 * scale);
    }
  }
}

function bench(M, x, z, width = .9, facing = '+z', floor = 0) {
  placed(x, floor, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .34, .17, 0, .055, .34, .26);
      box(M.metal, s * width * .34, .46, -.11, .035, .4, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .355, -.095 + i * .09, width, .045, .075, { uv: .7 });
    for (let i = 0; i < 2; i++) box(M.wood, 0, .49 + i * .105, -.12, width, .075, .03, { uv: .7 });
  });
}

function flowerBox(M, x, y, z, width) {
  const cy = y - .58;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .34, cy - .025, z + .055, .025, .15, .11);
  }
  roundedBox(M.accent, x, cy, z + .08, width, .12, .15, .012, { seg: 1, res: 5 });
  box(M.soil, x, cy + .064, z + .08, width - .045, .008, .11);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * width * .28, yy = cy + .12 + i % 2 * .045;
    foliage(M, xx, yy, z + .095, .09, .075, .07);
    face(i % 2 ? M.flowerPeach : M.flowerPink, [[xx - .032, yy + .035, z + .169],
      [xx, yy + .002, z + .169], [xx + .032, yy + .035, z + .169], [xx, yy + .068, z + .169]]);
  }
}

function doorbell(M, x, y, z) {
  box(M.metal, x, y, z + .024, .085, .18, .048);
  box(M.steel, x, y + .035, z + .052, .061, .063, .012);
  cylinder(M.brass, x, y - .04, z + .055, .017, .014, { axis: 'z', seg: 8, res: 5 });
}

function wallLight(M, x, y, z, facing = '+z') {
  placed(x, y, z, facing, () => {
    box(M.metal, 0, 0, .035, .12, .19, .07);
    box(M.metal, 0, .03, .09, .035, .055, .12);
    box(M.lamp, 0, -.035, .145, .105, .14, .065);
    box(M.metal, 0, .0525, .145, .16, .035, .11);
    box(M.metal, 0, -.1175, .145, .14, .025, .095);
  });
}

function houseDoor(M, x, z, floor = .16) {
  box(M.trim, x, floor + .71, z + .06, .98, 1.42, .08);
  box(M.door, x, floor + .65, z + .125, .82, 1.3, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .245, floor + .65, z + .164, .02, 1.1, .012);
  box(M.doorPanel, x, floor + .37, z + .158, .39, .34, .012);
  box(M.doorPanel, x, floor + .98, z + .158, .39, .31, .012);
  box(M.brass, x + .24, floor + .67, z + .19, .025, .035, .08);
  cylinder(M.brass, x + .24, floor + .67, z + .23, .027, .035, { seg: 8, res: 5 });
  box(M.brass, x, floor + 1.17, z + .174, .12, .022, .012);
}

function mailbox(M, x, y, z, courtyard) {
  roundedBox(M.accent, x, y, z + .075, .25, .31, .15, .015, { seg: 1, res: 5 });
  box(M.brass, x, y + .075, z + .156, .18, .015, .012);
  box(M.trim, x, y - .04, z + .156, .2, .07, .012);
  atlas(M, x, y - .04, z + .164, .18, .05, [0, 176, 128, 32]);
  box(M.brass, x + .075, y - .115, z + .162, .018, .018, .012);
  atlas(M, x, y + .3, z + .008, .29, .109, [courtyard ? 128 : 0, 128, 128, 48]);
}

function awning(M, x, y, z, w, d) {
  box(M.accent, x, y, z + d / 2 - .006, w, .055, d + .012);
  box(M.accent, x, y - .055, z + d - .017, w, .085, .035);
  for (let i = -1; i <= 1; i++) box(M.trim, x + i * w * .29, y - .052, z + d + .002, .045, .073, .008);
  for (const s of [-1, 1]) box(M.metal, x + s * w * .36, y - .09, z + .022, .025, .18, .044);
}

function sign(M, x, y, z, w, courtyard) {
  roundedBox(M.accent, x, y, z + .03, w, .28, .06, .014, { seg: 1, res: 5 });
  atlas(M, x, y, z + .064, w - .035, .248, [0, courtyard ? 64 : 0, 256, 64]);
}

function bin(M, x, z, color, floor = 0) {
  roundedBox(color, x, floor + .19, z, .26, .38, .25, .015, { seg: 1, res: 5 });
  box(M.metal, x, floor + .395, z, .285, .04, .27);
  box(M.trim, x, floor + .23, z + .129, .18, .075, .008);
  atlas(M, x, floor + .23, z + .136, .16, .05, [128, 176, 128, 32]);
}

function drainpipe(M, x, wallZ, top) {
  const z = wallZ - .065;
  cylinder(M.pipe, x, (.16 + top) / 2, z, .028, top - .16, { seg: 8, res: 5 });
  for (const y of [.4, 1.65, 3.15]) {
    box(M.metal, x, y, wallZ - .028, .075, .035, .056);
    cylinder(M.pipe, x, y, z, .033, .04, { seg: 8, res: 5 });
  }
  cylinder(M.pipe, x, .16, z - .035, .028, .075, { axis: 'z', seg: 8, res: 5 });
}

function airConditioner(M, x, z) {
  placed(x, 2.045, z, '+x', () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .19, -.205, .075, .035, .035, .15);
      box(M.metal, s * .19, -.11, .018, .035, .2, .035);
    }
    roundedBox(M.trim, 0, 0, .085, .56, .33, .17, .016, { seg: 1, res: 5 });
    cylinder(M.metal, -.095, 0, .177, .12, .012, { axis: 'z', seg: 12, res: 5 });
    cylinder(M.steel, -.095, 0, .185, .035, .012, { axis: 'z', seg: 8, res: 5 });
    for (let i = 0; i < 5; i++) box(M.steel, .16, -.11 + i * .055, .177, .13, .018, .012);
    box(M.pipe, .245, -.12, .025, .028, .2, .045);
  });
}

function garageHouse(M, f, row) {
  bodyBlock(M, 0, f.cz, f.bw, f.bd, f.eave);
  hipRoof(M, f, row);
  const front = f.cz + f.bd / 2, back = f.cz - f.bd / 2;
  let n = 0;
  for (const y of [1.04, 2.69]) {
    for (const x of [-1.5, -.5, .5, 1.5]) windowPane(M, x, y, back, .79, '-z', n++);
    for (const s of [-1, 1]) for (const z of [f.cz - .55, f.cz + .55])
      windowPane(M, s * f.bw / 2, y, z, .73, s > 0 ? '+x' : '-x', n++);
    for (const x of y < 2 ? [-1.5, 1.5] : [-1.5, -.5, .5, 1.5])
      windowPane(M, x, y, front, .79, '+z', n++);
  }
  houseDoor(M, 0, front);
  box(M.plinth, 0, .04, 1.67, 1.34, .08, .5);
  box(M.trim, 0, .105, 1.55, 1.05, .05, .25);
  box(M.mat, 0, .086, 1.74, .74, .012, .25);
  // This is the original open porch: 65 mm posts, no side walls, door in the house.
  for (const s of [-1, 1]) box(M.trim, s * .53, .82, 1.98, .065, 1.64, .065);
  box(M.canopy, 0, 1.69, 1.75, 1.42, .1, .72);
  box(M.door, -1.45, .745, front + .05, 1.6, 1.25, .08);
  box(M.garage, -1.45, .7, front + .11, 1.45, 1, .04, { uv: 1.45 });
  for (const y of [.4, .65, .9]) box(M.garageJoint, -1.45, y, front + .135, 1.4, .012, .009);
  box(M.trim, -1.45, .64, front + .153, .82, .048, .024);
  for (const s of [-1, 1]) box(M.metal, -1.45 + s * .48, .64, front + .143, .028, .105, .015);
  sign(M, 0, 2.025, front, 1.44, false);
  mailbox(M, .77, 1.05, front, false);
  doorbell(M, .58, 1.08, front);
  wallLight(M, -.63, 1.38, front);
  awning(M, 1.5, 1.61, front, .99, .3);
  for (const x of [-1.5, 1.5]) flowerBox(M, x, 2.69, front, .56);
  bench(M, 1.57, 1.77, .83);
  plant(M, 2.3, 1.79, .72);
  plant(M, .84, 1.91, .58);
  bin(M, -2.33, 1.77, M.bookTeal);
  for (const s of [-1, 1]) drainpipe(M, s * 2.34, back, f.eave - .01);
  airConditioner(M, f.bw / 2, -.55);
}

function courtyardHouse(M, f) {
  const blocks = [[0, f.backZ, f.bw, f.backD], [-f.wingX, f.wingZ, f.wingW, f.wingD],
    [f.wingX, f.wingZ, f.wingW, f.wingD]];
  // The warm court plate and the narrow cream walk are original, without any extension.
  box(M.court, 0, .03, 0, f.bw, .06, f.fullD);
  box(M.trim, 0, .0825, 0, 1.08, .025, f.fullD - .2);
  for (const z of [-.13, .39, .91, 1.43, 1.95]) box(M.walkJoint, 0, .0965, z, 1.06, .003, .012);
  for (const b of blocks) { bodyBlock(M, ...b, f.eave); flatRoof(M, ...b, f); }
  const back = -f.fullD / 2, courtBack = back + f.backD, front = f.fullD / 2, inner = f.bw / 2 - f.wingW;
  let n = 0;
  for (const y of [1.04, 2.69]) {
    for (const x of [-1.77, -.59, .59, 1.77]) windowPane(M, x, y, back, .79, '-z', n++);
    for (const s of [-1, 1]) {
      const outerFace = s > 0 ? '+x' : '-x', innerFace = s > 0 ? '-x' : '+x';
      for (const z of [f.backZ, f.wingZ - f.wingD / 6, f.wingZ + f.wingD / 6])
        windowPane(M, s * f.bw / 2, y, z, .73, outerFace, n++);
      for (const z of [f.wingZ - f.wingD / 6, f.wingZ + f.wingD / 6])
        windowPane(M, s * inner, y, z, .73, innerFace, n++);
      windowPane(M, s * f.wingX, y, front, .6725, '+z', n++);
    }
    // Only the courtyard's front windows move slightly to flank its main door.
    // All original side and rear window positions are retained.
    for (const s of [-1, 1]) windowPane(M, s * (y < 2 ? .85 : .59), y, courtBack, .79, '+z', n++);
  }
  // Its catalog marker z=2.8 lies beyond the z=2.45 footprint. The open court
  // remains the approach, with the door against its rear wall instead of a gate.
  houseDoor(M, 0, courtBack);
  box(M.plinth, 0, .08, courtBack + .26, 1.05, .16, .4);
  box(M.trim, 0, .13, courtBack + .13, .93, .06, .19);
  box(M.mat, 0, .166, courtBack + .27, .66, .012, .22);
  awning(M, 0, 1.63, courtBack, 1.12, .35);
  for (const s of [-1, 1]) {
    // Stones support the pots just above the walk, avoiding coplanar top faces.
    box(M.court, s * .63, .08, -.4, .39, .04, .39);
    plant(M, s * .63, -.4, 1, .1, true);
    awning(M, s * f.wingX, 1.61, front, .88, .19);
    flowerBox(M, s * f.wingX, 2.69, front, .48);
  }
  sign(M, f.wingX, 2.015, front, 1.32, true);
  mailbox(M, -f.wingX + .52, 1.04, front, true);
  doorbell(M, .6, 1.05, courtBack);
  wallLight(M, .62, 1.58, courtBack);
  bench(M, -1.12, .94, .9, '+x', .06);
  plant(M, -.98, 1.94, .78, .06);
  bin(M, 1.04, 1.96, M.bookTeal, .06);
  bin(M, 1.04, 1.61, M.bookClay, .06);
  for (const s of [-1, 1]) drainpipe(M, s * 2.77, back, f.eave - .01);
  airConditioner(M, f.bw / 2, -.1);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `mews ${name}`, color, ...extra }) - 1;
  add('wall', f.courtyard ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('plinth', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('canopy', [.14413, .28744, .34191, 1]);
  add('accent', f.courtyard ? [.48515, .15896, .08866, 1] : [.13843, .26225, .22697, 1]);
  add('door', f.courtyard ? [.32, .105, .055, 1] : [.13843, .26225, .22697, 1]);
  add('doorPanel', f.courtyard ? [.4, .15, .08, 1] : [.17, .32, .27, 1]);
  add('brass', [.61721, .40198, .16513, 1]);
  add('garage', [.82, .64, .34, 1], { texture: 1 });
  add('garageJoint', [.42, .29, .13, 1]);
  add('wood', rgb(P.cream), { texture: 1 });
  add('curtain', rgb(P.ivory)); add('curtainPeach', rgb(P.peach));
  add('pot', [.48515, .15896, .08866, 1]); add('potRim', rgb(P.clay, .7));
  add('leaf', [.28315, .36625, .18116, 1]); add('leafLight', rgb(P.sage, .64));
  add('soil', [.14, .09, .04, 1]); add('court', [.70838, .57112, .36625, 1]);
  add('walkJoint', rgb(P.sand, .83));
  add('flowerPink', rgb(P.blush, .87)); add('flowerPeach', rgb(P.peach));
  add('metal', rgb(P.charcoal, .35)); add('steel', rgb(P.steel, .42));
  add('pipe', rgb(P.teal, .58)); add('lamp', rgb(P.butter)); add('mat', rgb(P.navy, .48));
  add('bookTeal', rgb(P.teal, .67)); add('bookClay', rgb(P.clay, .76)); add('bookSand', rgb(P.butter, .84));
  add('labels', [1, 1, 1, 1], { texture: 0 });
  if (f.courtyard) courtyardHouse(M, f); else garageHouse(M, f, row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
