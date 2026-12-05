import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld376-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Source-measured plan: B has a gable and a left-side return, A a shallow hip.
// Both monorail variants use this same construction, driven by their catalog row.
function form(row, B) {
  const bw = row.w - (B ? 1.15 : 1), bd = row.d - (B ? 2.55 : 2.35);
  const cx = B ? .075 : 0, cz = B ? -.775 : -.875;
  return { B, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, edge: row.d / 2,
    top: B ? 3.13 : 2.78, ridge: B ? 4.03 : 3.23,
    rw: bw + .5, rd: bd + .5,
    wx: [-.37, -.185, .185, .37].map(v => cx + v * bw), ww: .115 * bw + .13 };
}

function face(material, vertices) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross), n = cross.map(v => v / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function materialsFor(kind) {
  const materials = [], M = {}, index = kind === 'lightB' ? 0 : kind === 'monoA' ? 1 : 2;
  const add = (name, color, more = {}) => M[name] = materials.push({ name: `bld376-${name}`, color, ...more }) - 1;
  const accent = [[.105, .285, .245, 1], [.08, .30, .29, 1], [.085, .16, .265, 1]][index];
  add('wall', index === 1 ? [.94, .86, .68, 1] : [.96, .885, .70, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('canopy', [[.2831, .3663, .1812, 1], [.30, .39, .19, 1], [.265, .36, .17, 1]][index]);
  add('post', [.6172, .402, .1651, 1]); add('gold', [.6584, .4397, .147, 1]);
  add('door', accent); add('accent', accent);
  add('metal', rgb(P.charcoal, .52)); add('dark', rgb(P.charcoal, .36));
  add('steel', rgb(P.steel, .51)); add('pipe', rgb(P.teal, .54));
  add('paper', rgb(P.cream)); add('curtain', rgb(index === 2 ? P.peach : P.ivory));
  add('screen', rgb(P.sky, .75)); add('clay', rgb(P.clay, .72));
  add('lamp', rgb(P.butter)); add('pot', rgb(index === 1 ? P.teal : P.clay, .70));
  add('leaf', rgb(P.sage, .44)); add('leafLight', rgb(P.mint, .55));
  add('wood', [.72, .57, .35, 1], { texture: 2 });
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M, index };
}

function openingWall(M, f, rear, openings) {
  const bottom = .18, t = .20, z = rear ? f.back + t / 2 : f.front - t / 2;
  let start = f.left + t;
  for (const hole of [...openings].sort((a, b) => a.x - b.x)) {
    const left = hole.x - hole.w / 2, right = hole.x + hole.w / 2;
    if (left > start) box(M.wall, (left + start) / 2, (bottom + f.top) / 2, z, left - start, f.top - bottom, t);
    if (hole.low > bottom) box(M.wall, hole.x, (bottom + hole.low) / 2, z, hole.w, hole.low - bottom, t);
    if (hole.high < f.top) box(M.wall, hole.x, (hole.high + f.top) / 2, z, hole.w, f.top - hole.high, t);
    start = right;
  }
  if (start < f.right - t) box(M.wall, (start + f.right - t) / 2, (bottom + f.top) / 2,
    z, f.right - t - start, f.top - bottom, t);
}

function shell(M, f) {
  // Only the original narrow foundation band: there is no surrounding base plate.
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.trim, f.cx, .185, f.cz, f.bw - .4, .03, f.bd - .4);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - .10), (.18 + f.top) / 2, f.cz, .20, f.top - .18, f.bd);
  openingWall(M, f, false, [...f.wx.map(x => ({ x, w: f.ww, low: .73, high: 2.21 })),
    { x: f.cx, w: 1.11, low: .18, high: 2.21 }]);
  openingWall(M, f, true, [{ x: f.cx - .29 * f.bw, w: .86, low: .18, high: 1.96 }]);
  // A clear cream plinth course and corner stones keep the long solid walls legible.
  for (const s of [-1, 1]) {
    box(M.trim, f.cx + s * (f.bw / 2 + .009), .32, f.cz, .018, .11, f.bd);
    for (const z of [f.back + .075, f.front - .075]) box(M.trim,
      f.cx + s * (f.bw / 2 + .009), (f.top + .3) / 2, z, .018, f.top - .3, .15);
  }
  box(M.trim, f.cx, .32, f.back - .009, f.bw, .11, .018);
}

function ticketWindow(M, f, x, index) {
  const w = f.ww, h = 1.48, y = 1.47, z = f.front;
  // Preserve the original clean flat jade pane, 65 mm outer frame and 35 mm bars.
  box(M.glass, x, y, z + .077, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 - .0325), y, z + .03, .065, h, .075);
    box(M.trim, x, y + s * (h / 2 - .0325), z + .03, w - .13, .065, .075);
  }
  box(M.trim, x, y, z + .14, .035, h - .13, .024);
  box(M.trim, x, y - .0475, z + .14, w - .13, .035, .024);
  box(M.trim, x, .725, z + .09, w + .09, .07, .19);
  for (const s of [-1, 1]) box(M.curtain, x + s * (w / 2 - .115), y + .02, z + .105, .05, h - .21, .012);
  // Small office vignettes inside the projecting mullions read through opaque game glazing.
  box(M.wood, x, 1.025, z + .113, w - .23, .04, .055);
  if (index % 2 === 0) {
    box(M.metal, x + .16, 1.22, z + .111, .30, .25, .018);
    box(M.screen, x + .16, 1.23, z + .126, .24, .17, .008);
    box(M.metal, x + .16, 1.065, z + .112, .04, .07, .022);
    box(M.paper, x - .23, 1.15, z + .111, .12, .21, .022);
  } else {
    for (let i = 0; i < 3; i++) {
      box([M.accent, M.clay, M.gold][i], x - .21 + i * .20, 1.17, z + .111, .13, .25, .022);
      box(M.paper, x - .21 + i * .20, 1.20, z + .128, .09, .032, .008);
    }
  }
}

function wallLamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.metal, 0, 0, .05, .13, .20, .10);
    box(M.lamp, 0, 0, .109, .085, .13, .018);
    box(M.metal, 0, .115, .07, .18, .03, .15);
  });
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - f.edge - .15) > .0001) throw Error('Unexpected entrance approach');
  const x = row.entrance.x, front = f.edge - .052, back = f.front - .02;
  // The marker includes 15 cm of road approach, as in the other reviewed stations.
  // Dark door-coloured returned jambs bring the threshold to the canopy edge.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .5225, 1.11, (front + back) / 2, .065, 1.86, front - back);
    box(M.trim, x + s * .5225, 1.11, front - .015, .065, 1.86, .08);
  }
  box(M.door, x, 2.0075, (front + back) / 2, 1.11, .065, front - back + .08);
  box(M.door, x, 1.065, front - .035, .95, 1.77, .07);
  for (const dx of [-.285, 0, .285]) box(M.gold, x + dx, 1.065, front + .012, .018, 1.55, .016);
  for (const s of [-1, 1]) box(M.glass, x + s * .18, 1.49, front + .009, .22, .48, .018);
  box(M.gold, x + .29, 1.01, front + .038, .026, .23, .026);
  for (const y of [.91, 1.11]) box(M.gold, x + .29, y, front + .019, .026, .025, .05);
  box(M.stone, x, .04, f.edge - .20, 1.16, .08, .40);
  box(M.trim, x, .12, f.edge - .27, 1.06, .08, .38);
  box(M.dark, x, .166, f.edge - .19, .76, .012, .22);
  box(M.trim, x + .584, 1.79, front - .035, .13, .23, .09);
  wallLamp(M, x + .65, 1.79, front - .11);
  box(M.glass, f.cx, 2.105, f.front + .077, .98, .08, .036);
  for (const s of [-1, 1]) box(M.trim, f.cx, 2.105 + s * .0725, f.front + .03, 1.11, .065, .075);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw;
  local(x, 0, f.back, 180, () => {
    box(M.door, 0, 1.02, .065, .72, 1.68, .06);
    for (const s of [-1, 1]) box(M.trim, s * .395, 1.07, .035, .07, 1.78, .09);
    box(M.trim, 0, 1.925, .035, .86, .07, .09);
    for (let i = 0; i < 4; i++) box(M.steel, 0, 1.42 + i * .07, .105, .43, .022, .016);
    box(M.gold, .23, 1, .132, .026, .20, .026);
    box(M.stone, 0, .045, .12, .96, .09, .24);
    box(M.trim, 0, .135, .095, .86, .09, .19);
    atlas(M.labels, [0, 32, 256, 32], 0, 2.17, .008, .95, .13);
  });
  wallLamp(M, x + .62, 1.83, f.back, 180);
}

function roof(M, f) {
  const { cx: x, cz: z, top: e, ridge: r } = f, hw = f.rw / 2, hd = f.rd / 2;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - hw * (f.B ? 1 : .5), r, z], rr = [x + hw * (f.B ? 1 : .5), r, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  // Each original roof form keeps its own end planes, ridge, eaves and flat slate colour.
  if (f.B) {
    for (const s of [-1, 1]) {
      const sx = x + s * f.bw / 2, zz = f.bd / 2, rise = (r - e) * (1 - zz / hd);
      const verts = [[sx, e, z - zz], [sx, e, z + zz], [sx, r, z]];
      verts[0][1] += rise; verts[1][1] += rise;
      if (s > 0) verts.reverse();
      face(M.wall, verts);
      box(M.wall, sx - s * .05, e + rise / 2, z, .10, rise, f.bd);
      const slope = Math.atan2(r - e, hd) * 180 / Math.PI, len = Math.hypot(hd, r - e);
      for (const end of [-1, 1]) {
        const p = box(M.slate, sx + s * .25, 0, 0, .07, .10, len);
        transform(p, { rotX: end * slope, about: [sx + s * .25, 0, 0], move: [0, (r + e) / 2, z + end * hd / 2] });
      }
    }
    cylinder(M.slate, x, 4.0483, z, .05, f.rw, { axis: 'x', seg: 8, res: 20 });
  } else {
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    box(M.slate, x, r - .018, z, f.rw / 2, .036, .065);
    for (const s of [-1, 1]) box(M.slate, x + s * hw, e, z, .10, .12, f.rd);
  }
  for (const s of [-1, 1]) box(M.slate, x, e - (f.B ? .055 : 0), z + s * hd, f.rw, f.B ? .11 : .12, f.B ? .09 : .10);
}

function clockTower(M, f, row) {
  const x = f.cx - .30 * f.bw, z = -.575;
  box(M.stone, x, 3.82, z, 1.30, .16, 1.30);
  box(M.wall, x, 4.575, z, 1.15, 1.35, 1.15);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.trim, x + sx * .55, 4.575, z + sz * .55, .05, 1.35, .05);
  box(M.trim, x, 5.19, z, 1.20, .12, 1.20);
  const corners = [[x - .775, 5.25, z + .775], [x + .775, 5.25, z + .775], [x + .775, 5.25, z - .775], [x - .775, 5.25, z - .775]];
  const rl = [x - .3875, row.h, z], rr = [x + .3875, row.h, z];
  face(M.slate, [corners[0], corners[1], rr, rl]); face(M.slate, [corners[2], corners[3], rl, rr]);
  face(M.slate, [corners[3], corners[0], rl]); face(M.slate, [corners[1], corners[2], rr]);
  for (const s of [-1, 1]) {
    box(M.slate, x, 5.25, z + s * .775, 1.55, .12, .10);
    box(M.slate, x + s * .775, 5.25, z, .10, .12, 1.55);
  }
  cylinder(M.accent, x, 4.6, .032, .382, .064, { axis: 'z', seg: 20, res: 8 });
  cylinder(M.trim, x, 4.6, .075, .35, .022, { axis: 'z', seg: 20, res: 8 });
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, tx = x + Math.sin(a) * .285, ty = 4.6 + Math.cos(a) * .285;
    const p = box(M.metal, tx, ty, .095, .018, i % 3 ? .045 : .068, .012);
    transform(p, { rotZ: -i * 30, about: [tx, ty, .095] });
  }
  box(M.metal, x, 4.69, .108, .025, .22, .012);
  box(M.metal, x + .075, 4.6, .109, .17, .026, .012);
  cylinder(M.gold, x, 4.6, .12, .028, .012, { axis: 'z', seg: 8, res: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(M.slate, x + s * .583, 4.48 + i * .12, z, .016, .045, .36);
}

function roofEquipment(M, f) {
  if (!f.B) {
    // Original low wide louvred unit; the concealed curb now reaches the roof.
    const z = -1.275;
    box(M.trim, 0, 3.35, z, .70, .40, .44);
    box(M.trim, 0, 3.735, z, .90, .47, .585);
    box(M.paper, 0, 3.985, z, .90, .03, .585);
    for (let i = 0; i < 4; i++) box(M.slate, 0, 3.60 + i * .10667, z + .305, .72, .04, .025);
  } else {
    const x = f.cx + .27 * f.bw, z = f.cz - .50;
    const y = f.ridge - (f.ridge - f.top) * .50 / (f.rd / 2);
    box(M.steel, x, y + .08, z, .68, .30, .44);
    box(M.slate, x, y + .245, z, .74, .03, .50);
    for (let i = 0; i < 5; i++) box(M.metal, x - .23 + i * .115, y + .08, z - .229, .035, .17, .018);
  }
}

function canopies(M, f, index) {
  const w = f.bw + 1;
  box(M.canopy, f.cx, 2.445, f.front + 1.05, w, .13, 2);
  box(M.canopy, f.cx, 2.445, f.front + .025, f.bw, .13, .05);
  for (const s of [-1, 1]) {
    const x = f.cx + s * (w / 2 - .10), z = f.edge - .10;
    box(M.post, x, 1.19, z, .10, 2.38, .10);
    box(M.gold, x, .055, z, .105, .11, .105);
    box(M.post, x, 2.345, z - .09, .10, .07, .28);
  }
  if (f.B) {
    // Partition the original L return so there are no overlapping coplanar slabs.
    const back = -rowDepth(f) / 2, front = f.front + .05;
    box(M.canopy, f.left - .10, 2.445, (back + front) / 2, 1.10, .13, front - back);
    box(M.canopy, f.left - .575, 2.445, f.front + .275, .15, .13, .45);
    for (const x of [f.left - .55, f.left + .35]) box(M.post, x, 1.19, f.front + .40, .10, 2.38, .10);
  }
  box(M.accent, f.cx, 2.425, f.front + .12, 1.8, .75, .09);
  atlas(M.names, [0, index * 80, 512, 80], f.cx, 2.65, f.front + .171, 1.70, .245, '+z', 512, 256);
  // Name repeated on a shallow hanging fascia below the same canopy.
  for (const s of [-1, 1]) box(M.metal, f.cx + s * 1.2, 2.32, f.edge - .10, .025, .12, .025);
  box(M.accent, f.cx, 2.105, f.edge - .10, 2.95, .31, .075);
  atlas(M.names, [0, index * 80, 512, 80], f.cx, 2.105, f.edge - .056, 2.87, .27, '+z', 512, 256);
  // Comparison pass 2: platform directions remain visible below the deep slab.
  for (const s of [-1, 1]) {
    const x = f.cx + s * .345 * f.bw;
    box(M.metal, x, 2.31, f.edge - .14, .025, .14, .025);
    box(M.accent, x, 2.15, f.edge - .14, .94, .24, .06);
    atlas(M.labels, [s < 0 ? 0 : 128, 0, 128, 32], x, 2.15, f.edge - .104, .87, .18);
  }
  for (const x of [f.cx - .25 * f.bw, f.cx + .25 * f.bw]) {
    box(M.metal, x, 2.36, f.front + 1.18, .39, .04, .11);
    box(M.lamp, x, 2.333, f.front + 1.18, .32, .014, .075);
  }
}

const rowDepth = f => f.edge * 2;

function utilities(M, f) {
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.pipe, x, f.top / 2, f.back - .038, .035, f.top, { seg: 8, res: 8 });
    for (const y of [.35, f.top - .24]) box(M.metal, x, y, f.back - .01, .10, .03, .045);
    box(M.pipe, x, .055, f.back - .11, .06, .08, .18);
    box(M.pipe, x, f.top - .05, f.back - .14, .07, .07, .22);
  }
  const x = f.right - 1.1, y = 1.83, z = f.back;
  for (const s of [-1, 1]) box(M.metal, x + s * .25, y - .27, z - .10, .045, .055, .25);
  roundedBox(M.steel, x, y, z - .115, .78, .48, .23, .025, soft);
  cylinder(M.metal, x - .14, y, z - .243, .155, .026, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .14, y, z - .262, .045, .014, { axis: 'z', seg: 8, res: 8 });
  for (let i = 0; i < 4; i++) box(M.dark, x + .23, y - .12 + i * .08, z - .245, .15, .018, .014);
  cylinder(M.pipe, x + .36, 1.12, z - .06, .02, 1.22, { seg: 6, res: 8 });
  // A small framed notice on the unbroken side wall stays within its original envelope.
  local(f.right, 0, f.cz + .35, 90, () => {
    box(M.accent, 0, 1.70, .045, .74, .91, .09);
    atlas(M.labels, [128, 128, 128, 128], 0, 1.70, .097, .65, .82);
    wallLamp(M, 0, 2.35, 0);
  });
  const tx = f.cx + .27 * f.bw;
  box(M.accent, tx, 1.43, f.back - .04, .88, .94, .08);
  atlas(M.labels, [0, 128, 128, 128], tx, 1.43, f.back - .087, .79, .85, '-z');
}

function plant(M, x, z) {
  cylinder(M.pot, x, .15, z, .17, .30, { seg: 8, res: 8 });
  cylinder(M.pot, x, .30, z, .19, .045, { seg: 8, res: 8 });
  cylinder(M.dark, x, .325, z, .148, .015, { seg: 8, res: 8 });
  box(M.post, x, .41, z, .025, .17, .025);
  for (let i = 0; i < 3; i++) {
    const y = .47 + i % 2 * .12;
    const p = roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(i * 2.4) * .06, y, z + Math.sin(i * 2.4) * .05, .26, .24, .18, .045, soft);
    transform(p, { rotY: i * 57, about: [x, y, z] });
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .43, .21, z, .055, .42, .30);
    box(M.metal, x + s * .43, .54, z - .13, .05, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .43, z - .11 + i * .11, 1.20, .055, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .13, z - .15, 1.20, .09, .04);
  for (const s of [-1, 1]) box(M.metal, x + s * .47, .55, z + .01, .045, .04, .28);
}

function ticketMachine(M, f, index) {
  const x = f.cx + 1.21, z = f.front + .40;
  box(M.metal, x, .04, z, .43, .08, .36);
  roundedBox(index === 2 ? M.steel : M.accent, x, .59, z, .40, 1.04, .32, .025, soft);
  box(M.trim, x, 1.13, z, .44, .06, .36);
  atlas(M.labels, [0, 96, 128, 32], x, 1.13, z + .187, .38, .047);
  box(M.dark, x, .84, z + .169, .28, .26, .018);
  box(M.screen, x, .85, z + .182, .23, .19, .008);
  for (let i = 0; i < 3; i++) box(M.paper, x - .065 + i * .065, .86, z + .19, .042, .017, .007);
  box(M.gold, x - .075, .64, z + .17, .11, .05, .024);
  box(M.dark, x + .08, .64, z + .173, .09, .025, .02);
  for (let i = 0; i < 3; i++) box(M.paper, x - .09 + i * .09, .54, z + .173, .055, .035, .015);
  box(M.dark, x, .36, z + .174, .25, .085, .022);
  box(M.steel, x, .31, z + .19, .27, .025, .08);
}

function street(M, f, index) {
  bench(M, f.cx - .29 * f.bw, f.edge - .76);
  if (index !== 1) bench(M, f.cx + .29 * f.bw, f.edge - .76);
  for (const s of [-1, 1]) plant(M, f.cx + s * .435 * f.bw, f.edge - .64);
  const bx = f.cx + .41 * f.bw, bz = f.front + .55;
  roundedBox(M.accent, bx, .29, bz, .34, .58, .34, .025, soft);
  box(M.dark, bx, .60, bz, .36, .04, .36);
  box(M.gold, bx, .48, bz + .178, .19, .04, .015);
  atlas(M.labels, [128, 64, 128, 32], bx, .31, bz + .178, .28, .10);
  // Timetable and route panel are wall mounted, with a tiny offset to avoid streaks.
  for (const s of [-1, 1]) {
    const x = f.cx + s * .075 * f.bw;
    box(M.accent, x, 1.52, f.front + .06, .43, .72, .12);
    atlas(M.labels, [s < 0 ? 0 : 128, 128, 128, 128], x, 1.52, f.front + .127, .36, .63);
  }
  box(M.accent, f.right - .30, 2.62, f.front + .035, .46, .25, .07);
  atlas(M.labels, [0, 64, 128, 32], f.right - .30, 2.62, f.front + .077, .40, .18);
  const rx = f.cx + .28 * f.bw, rz = f.edge - .75;
  if (index === 1) {
    box(M.metal, rx, .03, rz, 1.20, .06, .20);
    for (const s of [-1, 1]) {
      // Two closed wheel stands read as a bicycle rack from both views.
      for (const end of [-1, 1]) box(M.metal, rx + s * .43, .30, rz + end * .075, .045, .54, .035);
      box(M.metal, rx + s * .43, .55, rz, .045, .04, .18);
    }
  }
  ticketMachine(M, f, index);
}

export async function makeStation(row, kind) {
  const B = kind !== 'monoA', f = form(row, B), { materials, M, index } = materialsFor(kind);
  shell(M, f);
  f.wx.forEach((x, i) => ticketWindow(M, f, x, i));
  roof(M, f);
  canopies(M, f, index);
  entrance(M, f, row);
  rearDoor(M, f);
  if (B) clockTower(M, f, row);
  roofEquipment(M, f);
  utilities(M, f);
  street(M, f, index);
  // Comparison pass 1: overlapping roof/frame bounds need a gentler bake to
  // preserve the original's clear slate, cream and olive under game lighting.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export const lightRail = row => makeStation(row, 'lightB');
export const monorail = row => makeStation(row, row.short.includes('-08-a-') ? 'monoA' : 'monoB');
