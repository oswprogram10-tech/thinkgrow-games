import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld300-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// The reviewed bld202 plan rule, remeasured for the L05 gallery originals.
// Both types have the same single-storey body; B adds a full hipped rooftop room.
function form(row) {
  const B = row.h > 4.5, bw = row.w - .5, bd = row.d - 1.2, cx = 0, cz = -.35;
  return { B, bw, bd, cx, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, wallTop: B ? 3.08 : 3.28,
    wx: [-.3 * bw, .3 * bw], ww: .25 * bw + .13,
    room: { x: -.2 * bw, z: cz - .15 * bd, w: .55 * bw, d: .6 * bd } };
}

function face(material, vertices, repeat = 1.7) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(x => x / length)),
    uvs: vertices.flatMap(p => [p[0] / repeat, (p[2] + p[1]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((value, i) => i % 2 ? (v + value * rh) / th : (u + value * rw) / tw);
  return part;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const normal = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...normal);
      normals.push(...normal.map(v => v / len)); uvs.push(j / seg, ring / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < seg; j++) {
    indices.push(0, j + 1, j + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + j; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hip(M, x, z, w, d, eave, ridge) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw / 2, ridge, z], rr = [x + hw / 2, ridge, z];
  const start = allParts().length;
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  // The original hip is one connected part. Combining its slopes also prevents
  // their bounding boxes from falsely baking shade across neighbouring slopes.
  const slopes = allParts().splice(start, 4), joined = {
    material: M.roof, positions: [], normals: [], uvs: [], indices: [],
    box: { min: [x - hw, eave, z - hd], max: [x + hw, ridge, z + hd] },
  };
  for (const slope of slopes) {
    const base = joined.positions.length / 3;
    joined.positions.push(...slope.positions); joined.normals.push(...slope.normals);
    joined.uvs.push(...slope.uvs); joined.indices.push(...slope.indices.map(i => i + base));
  }
  allParts().push(joined);
  // The original 12 cm fascia and 10 cm edge rails establish the exact catalog bounds.
  for (const s of [-1, 1]) {
    box(M.slate, x, eave, z + s * hd, w, .12, .1);
    box(M.slate, x + s * hw, eave, z, .1, .12, d);
  }
  box(M.slate, x, ridge - .014, z, w / 2, .028, .045);
}

function roof(M, f, row) {
  if (!f.B) {
    hip(M, 0, f.cz, f.bw + .4, f.bd + .4, 3.28, row.h);
    const x = f.bw * .24, z = f.cz - .72;
    const surface = 3.28 + (row.h - 3.28) * (1 - .72 / ((f.bd + .4) / 2));
    cylinder(M.steel, x, surface + .08, z, .075, .25, { seg: 8, res: 8 });
    cylinder(M.slate, x, surface + .215, z, .13, .04, { seg: 8, res: 8 });
    return;
  }
  box(M.slate, 0, 3.145, f.cz, f.bw + .4, .13, f.bd + .4);
  // Thin original cream parapet; the terrace remains dark slate.
  for (const s of [-1, 1]) {
    box(M.upper, s * (f.bw / 2 + .2), 3.22, f.cz, .1, .28, f.bd + .4);
    box(M.upper, 0, 3.22, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .1);
  }
  const r = f.room;
  box(M.stone, r.x, 3.14, r.z, r.w + .15, .16, r.d + .15);
  box(M.upper, r.x, 3.845, r.z, r.w, 1.25, r.d, { res: .55 });
  hip(M, r.x, r.z, r.w + .4, r.d + .4, 4.47, row.h);
  local(r.x + r.w * .15, 0, r.z + r.d / 2, 0, () => {
    box(M.accent, 0, 3.79, .018, .52, .6, .036);
    for (const s of [-1, 1]) box(M.trim, s * .28, 3.79, .035, .04, .65, .07);
    box(M.trim, 0, 4.105, .035, .6, .04, .07);
    for (let i = 0; i < 5; i++) box(M.steel, 0, 3.58 + i * .095, .046, .43, .024, .02);
  });
  const tx = f.right - .65, tz = f.cz - .7;
  for (const s of [-1, 1]) box(M.dark, tx + s * .16, 3.265, tz, .045, .11, .4);
  cylinder(M.steel, tx, 3.59, tz, .26, .54, { seg: 10, res: 8 });
  for (const yy of [3.36, 3.81]) cylinder(M.pipe, tx, yy, tz, .272, .025, { seg: 10, res: 8 });
  cylinder(M.steel, tx, 3.885, tz, .28, .06, { seg: 10, res: 8 });
  box(M.pipe, tx + .29, 3.44, tz, .1, .035, .035);
  box(M.pipe, tx + .33, 3.32, tz, .035, .25, .035);
}

function picture(M, index, x, y, z, width, height, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.wood, 0, 0, .014, width + .055, height + .055, .028);
    label(M.art, [index % 2 * 128, Math.floor(index / 2) * 128, 128, 128], 0, 0, .033, width, height);
  });
}

function exhibition(M, width, design, B, right) {
  // Shallow displays read through the original opaque, flat jade glazing.
  // They sit clear of the pane and the original mullions, with no reflective/noise overlay.
  const index = (design ? 2 : 0) + (B ? 1 : 0), px = right ? width * .23 : -width * .23;
  picture(M, index, px, .32, .118, width * .3, .48);
  box(M.stone, -px, -.6, .13, width * .28, .075, .04);
  box(M.trim, -px, -.43, .129, width * .2, .28, .028);
  if (design) {
    if (B) {
      box(M.clay, -px, -.2, .143, .27, .14, .025);
      box(M.trim, -px - .035, -.085, .143, .18, .09, .025);
      box(M.slate, -px - .035, -.031, .144, .23, .018, .026);
    } else {
      for (const s of [-1, 1]) box(M.accent, -px + s * .075, -.26, .146, .018, .12, .028);
      box(M.clay, -px, -.19, .144, .2, .035, .025);
      box(M.clay, -px, -.08, .144, .2, .19, .025);
    }
  } else {
    const p = box(B ? M.lilac : M.clay, -px, -.14, .147, .2, .23, .027);
    transform(p, { rotZ: B ? -22 : 25, about: [-px, -.14, .147] });
    cylinder(M.brass, -px, .025, .149, .065, .018, { axis: 'z', seg: 10, res: 8 });
  }
  box(M.wood, px, -.6, .13, width * .35, .035, .035);
  for (let i = 0; i < 4; i++) {
    box([M.clay, M.lilac, M.sky, M.accent][i], px + (i - 1.5) * .064, -.49, .15, .05, .18 + i % 2 * .035, .025);
  }
}

function window(M, x, y, z, w, h, angle, display) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .097, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
      // Thin mounting returns connect the original-width frame to the wall.
      box(M.trim, s * (w / 2 - .0325), 0, 0, .065, h, .026);
      box(M.trim, 0, s * (h / 2 - .0325), 0, w - .13, .065, .026);
    }
    if (display) display(w - .18);
    box(M.trim, 0, 0, .124, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .124, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .11, w + .09, .07, .19);
  });
}

function canopy(M, f, design) {
  const w = .55 * f.bw, depth = 1, y = 2.215, z = f.front + .45;
  // Preserve the full original solid olive slab, its depth, and its wall contact.
  box(M.canopy, 0, y, z, w, .13, depth);
  for (const s of [-1, 1]) {
    box(M.accent, s * (w / 2 - .18), 2.08, f.front + .22, .045, .14, .44);
    const p = box(M.accent, s * (w / 2 - .18), 2.04, f.front + .16, .045, .045, .38);
    transform(p, { rotX: -24, about: [s * (w / 2 - .18), 2.04, f.front + .16] });
  }
  // Slim canvas valance beneath the solid original slab.
  box(M.canopy, 0, 2.115, f.front + .93, w, .07, .025);
  for (let i = 0; i < Math.floor(w / .28); i += 2) {
    box(M.trim, -w / 2 + .14 + i * .28, 2.115, f.front + .946, .115, .055, .008);
  }
  const rect = [f.B ? 256 : 0, design ? 128 : 0, 256, 128];
  for (const s of [-1, 1]) box(M.accent, s * .65, 2.795, f.front + .045, .06, .08, .09);
  roundedBox(M.accent, 0, 2.795, f.front + .13, 1.8, .75, .09, .018, soft);
  label(M.sign, rect, 0, 2.795, f.front + .181, 1.73, .68, '+z', 512, 256);
}

function entrance(M, f, row, design) {
  const { x, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('L05 gallery entrance must face +z');
  // Catalog interaction markers are 20 cm outside the mesh. The door follows
  // their x/normal at the footprint edge, retaining the exact required bounds.
  const edge = Math.min(row.entrance.z, row.d / 2), leaf = edge - .075;
  const bottom = .18, top = 1.95, yc = (bottom + top) / 2;
  const returnDepth = edge - .11 - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .495, yc, f.front + returnDepth / 2, .07, top - bottom, returnDepth);
    box(M.trim, x + s * .495, yc, edge - .08, .07, top - bottom, .12);
  }
  box(M.trim, x, top - .04, f.front + (edge - f.front) / 2, 1.06, .08, edge - f.front);
  box(M.door, x, .995, leaf - .03, .9, 1.63, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .27, 1.005, leaf + .012, .018, 1.45, .012);
  for (const s of [-1, 1]) box(M.glass, x + s * .135, 1.48, leaf + .018, .19, .41, .024);
  box(M.brass, x + .27, 1.025, leaf + .046, .027, .23, .028);
  for (const yy of [.925, 1.125]) box(M.brass, x + .27, yy, leaf + .026, .027, .024, .052);
  box(M.stone, x, .04, edge - .19, 1.08, .08, .38);
  box(M.trim, x, .115, edge - .21, .98, .07, .3);
  box(M.dark, x, .155, edge - .2, .74, .01, .21);
  box(M.trim, x, .17, edge - .095, .9, .02, .08);
  label(M.labels, [0, 56, 256, 30], x - .04, .64, leaf + .008, .59, .09);
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .495, 1.66, edge - .088, .12, .19, .12);
    box(M.lamp, x + s * .495, 1.66, edge - .02, .075, .12, .016);
  }
  const ix = x - .77;
  box(M.accent, ix, 1.91, f.front + .04, .33, .14, .08);
  label(M.labels, [f.B ? 128 : 0, design ? 28 : 0, 128, 28], ix, 1.91, f.front + .086, .30, .115);
}

function goldSculpture(M, f) {
  const x = -.35 * f.bw, z = f.front + .64;
  // Same pentagonal, tapered gold landmark; its square pedestal now meets y=0.
  roundedBox(M.stone, x, .215, z, .6, .43, .6, .018, soft);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2, b = (i + 1) / 5 * Math.PI * 2;
    const baseA = [x + Math.cos(a) * .2, .43, z + Math.sin(a) * .2];
    const baseB = [x + Math.cos(b) * .2, .43, z + Math.sin(b) * .2];
    const topA = [x + Math.cos(a) * .05, 1.08, z + Math.sin(a) * .05];
    const topB = [x + Math.cos(b) * .05, 1.08, z + Math.sin(b) * .05];
    face(M.brass, [baseA, topA, topB, baseB]);
  }
  face(M.brass, Array.from({ length: 5 }, (_, i) => [x + Math.cos(-i / 5 * Math.PI * 2) * .05, 1.08, z + Math.sin(-i / 5 * Math.PI * 2) * .05]));
  label(M.labels, [0, 230, 256, 26], x, .27, z + .307, .44, .07);
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, .13 * size, z, .14 * size, .26 * size, { seg: 8, res: 8 });
  cylinder(M.trim, x, .255 * size, z, .153 * size, .035 * size, { seg: 8, res: 8 });
  box(M.wood, x, .42 * size, z, .025, .34 * size, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * size,
      (.43 + i % 2 * .12) * size, z + Math.sin(a) * .07 * size, .14 * size, .12 * size, .09 * size);
  }
}

function bench(M, x, z, width = 1.2) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .2, z, .055, .4, .31);
    box(M.dark, x + s * width * .35, .57, z - .12, .035, .4, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .11 + i * .11, width, .05, .09);
  for (let i = 0; i < 2; i++) box(M.wood, x, .625 + i * .105, z - .12, width, .075, .035);
}

function notices(M, f, design) {
  const x = 1.04, z = f.front + .62;
  const y = .42 * Math.cos(Math.PI / 18) + .0175 * Math.sin(Math.PI / 18);
  for (const s of [-1, 1]) {
    const p = box(M.wood, x, y, z + s * .08, .44, .84, .035);
    transform(p, { rotX: -s * 10, about: [x, y, z + s * .08] });
  }
  box(M.brass, x, .14, z, .36, .025, .31);
  cylinder(M.brass, x, .845, z, .018, .45, { axis: 'x', seg: 8, res: 8 });
  const p = label(M.labels, [design ? 128 : 0, 140, 128, 64], x, .49, z + .102, .38, .3);
  transform(p, { rotX: -10, about: [x, y, z + .08] });
  // Supported exhibition poster on the right wall, under the eaves.
  const pz = f.cz + f.bd * .19;
  box(M.accent, f.right + .026, 1.75, pz, .052, 1.22, .91);
  picture(M, (design ? 2 : 0) + (f.B ? 1 : 0), f.right + .052, 1.88, pz, .75, .75, 90);
  label(M.labels, [design ? 128 : 0, 140, 128, 64], f.right + .059, 1.33, pz, .76, .21, '+x');
}

function service(M, f) {
  const x = -.22 * f.bw;
  local(x, 0, f.back, 180, () => {
    box(M.door, 0, 1, .037, .72, 1.64, .074);
    for (const s of [-1, 1]) box(M.trim, s * .395, 1.04, .045, .07, 1.72, .09);
    box(M.trim, 0, 1.865, .045, .86, .07, .09);
    box(M.glass, 0, 1.49, .086, .46, .31, .024);
    box(M.brass, .26, .99, .103, .025, .19, .04);
    box(M.stone, 0, .055, .12, .98, .11, .24);
    box(M.trim, 0, .145, .09, .85, .07, .17);
    label(M.labels, [0, 86, 256, 28], 0, 2.06, .008, .68, .14);
    box(M.dark, -.6, 1.85, .06, .16, .23, .12);
    box(M.lamp, -.6, 1.85, .128, .1, .14, .016);
  });
  const acx = f.bw * .16, acy = 2.18;
  for (const s of [-1, 1]) {
    box(M.dark, acx + s * .28, acy - .27, f.back - .1, .035, .045, .2);
    box(M.dark, acx + s * .28, acy - .2, f.back - .025, .035, .16, .05);
  }
  roundedBox(M.trim, acx, acy, f.back - .105, .82, .48, .19, .025, soft);
  cylinder(M.dark, acx - .16, acy, f.back - .21, .16, .018, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, acx - .16, acy, f.back - .224, .058, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, acx - .16, acy + i * .05, f.back - .229, .27, .012, .01);
  for (let i = 0; i < 5; i++) box(M.pipe, acx + .23, acy - .13 + i * .065, f.back - .207, .18, .018, .014);
  box(M.trim, acx + .46, acy - .31, f.back - .03, .035, .58, .06);
  const top = f.wallTop - .04;
  box(M.pipe, 0, top, f.back - .045, f.bw, .065, .09);
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .14);
    cylinder(M.pipe, px, (top + .13) / 2, f.back - .075, .033, top - .13, { seg: 8, res: 8 });
    for (let yy = .45; yy < top; yy += 1.1) box(M.dark, px, yy, f.back - .04, .085, .035, .08);
    box(M.pipe, px, .12, f.back - .115, .066, .06, .15);
  }
  for (let i = 0; i < 2; i++) {
    const bx = f.right - .43 - i * .37, bz = f.back - .12;
    roundedBox(i ? M.canopy : M.accent, bx, .24, bz, .29, .48, .18, .02, soft);
    box(M.dark, bx, .5, bz, .32, .04, .21);
    label(M.labels, [i * 128, 204, 128, 26], bx, .31, bz - .097, .23, .08, '-z');
  }
}

export default async function make(row) {
  const design = row.short.includes('-03-'), f = form(row), B = f.B;
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .7, 1] : [.9473, .8714, .7084, 1]);
  add('upper', [.96, .885, .7, 1]); add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('roof', [.1221, .1779, .2016, 1]); // flat slate like the original, no shingle speckle
  add('glass', [.3467, .624, .5583, 1]);
  add('canopy', [.2831, .3663, .1812, 1]);
  const accents = design ? (B ? [.34, .115, .065, 1] : [.065, .22, .25, 1]) : (B ? [.245, .095, .20, 1] : [.10, .25, .19, 1]);
  add('accent', accents); add('door', design ? (B ? [.20, .075, .042, 1] : [.07, .18, .20, 1]) : (B ? [.12, .065, .13, 1] : [.1384, .2623, .227, 1]));
  add('brass', [.6584, .4397, .147, 1]);
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .46)); add('dark', rgba(P.charcoal, .34));
  add('wood', [1, 1, 1, 1], { texture: 3 });
  add('lamp', rgba(P.butter)); add('pot', rgba(P.clay, .78));
  add('leaf', rgba(P.sage, .39)); add('leafLight', rgba(P.mint, .55));
  for (const c of ['clay', 'lilac', 'sky']) add(c, rgba(P[c], .9));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('art', [1, 1, 1, 1], { texture: 2 });

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.wallTop) / 2, f.cz, f.bw, f.wallTop - .18, f.bd, { res: .65 });
  roof(M, f, row);
  canopy(M, f, design);
  for (let i = 0; i < 2; i++) window(M, f.wx[i], 1.44, f.front + .012, f.ww, 1.78, 0,
    width => exhibition(M, width, design, B, i === 1));
  entrance(M, f, row, design);
  goldSculpture(M, f);
  service(M, f);
  notices(M, f, design);
  bench(M, f.wx[1] + .1, f.front + .55, B ? 1.3 : 1.15);
  plant(M, f.right - .21, f.front + .48, B ? 1.1 : .9);
  plant(M, f.left + .2, f.front + .45, .8);
  return { materials, textures: await bundleTextures(), bake: { strength: .15, far: .45 } };
}
