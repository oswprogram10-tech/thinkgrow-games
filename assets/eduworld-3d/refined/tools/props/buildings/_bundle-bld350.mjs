import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld350-art.mjs';

const rgba = (color, scale = 1) => [...color.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 8 };

// Adapted from bld202's form(row, B), using the measured C14 bank shell.
// The centre of the original masonry and roof is 0.375 m behind the catalog centre.
function form(row, B) {
  const bw = row.w - .5, bd = row.d - 1.25, cz = -.375;
  return { bw, bd, cz, left: -bw / 2, right: bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 4.48 : 2.98,
    floors: B ? 3 : 2, step: B ? 4.3 / 3 : 1.4,
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd],
    unit: { x: .3 * bw, z: cz - .2 * bd, w: .9, d: .585 } };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(x => x / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function leaf(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= seg; j++) {
      const b = j / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
      const q = [n[0] / rx, n[1] / ry, n[2] / rz], len = Math.hypot(...q);
      normals.push(...q.map(v => v / len)); uvs.push(j / seg, ring / 4);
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

function roof(M, f, row, B) {
  const rw = f.bw + .4, rd = f.bd + .4;
  if (B) {
    box(M.slate, 0, 4.545, f.cz, rw, .13, rd);
    // The original thin 100 mm parapet, with disjoint corners.
    for (const s of [-1, 1]) {
      box(M.parapet, s * rw / 2, 4.62, f.cz, .1, .28, rd + .1);
      box(M.parapet, 0, 4.62, f.cz + s * rd / 2, rw - .1, .28, .1);
    }
    const u = f.unit;
    for (const s of [-1, 1]) box(M.metal, u.x + s * .3, 4.655, u.z, .065, .09, .45);
    roundedBox(M.trim, u.x, 4.95, u.z, u.w, .5, u.d, .015, soft);
    box(M.slate, u.x, 4.96, u.z + u.d / 2 + .008, .72, .36, .016);
    for (let i = 0; i < 5; i++) box(M.steel, u.x, 4.81 + i * .073, u.z + u.d / 2 + .022, .72, .025, .018);
    box(M.pipe, u.x - .38, 4.67, u.z, .045, .12, .045);
    box(M.pipe, u.x - .21, 4.625, u.z, .36, .03, .03);
    const vx = -f.bw * .29, vz = f.cz - .5;
    cylinder(M.steel, vx, 4.7, vz, .075, .18, { seg: 8, res: 8 });
    cylinder(M.slate, vx, 4.808, vz, .12, .036, { seg: 8, res: 8 });
  } else {
    const hw = rw / 2, hd = rd / 2, e = f.top;
    const fl = [-hw, e, f.cz + hd], fr = [hw, e, f.cz + hd];
    const bl = [-hw, e, f.cz - hd], br = [hw, e, f.cz - hd];
    const rl = [-hw / 2, row.h, f.cz], rr = [hw / 2, row.h, f.cz];
    face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
    face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.slate, s * hw, e, f.cz, .1, .12, rd);
      box(M.slate, 0, e, f.cz + s * hd, rw, .12, .1);
    }
    // A small vent meets the existing slope and remains below the hip ridge.
    const vz = f.cz - .67, y = e + .7 * (1 - .67 / hd), vx = f.bw * .15;
    cylinder(M.steel, vx, y + .06, vz, .06, .22, { seg: 8, res: 8 });
    cylinder(M.slate, vx, y + .185, vz, .10, .03, { seg: 8, res: 8 });
  }
}

function window(M, x, y, z, w, h, angle, scene = -1) {
  local(x, y, z, angle, () => {
    // Original 65 mm border, 35 mm bars and flat, opaque jade pane.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .0525, .065, h, .105);
      box(M.trim, 0, s * (h / 2 - .0325), .0525, w - .13, .065, .105);
    }
    box(M.trim, 0, 0, .109, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .109, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
    if (scene >= 0) {
      atlas(M.rooms, 0, 0, .099, w - .13, h - .13, '+z', [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128]);
    } else {
      // Curtain edges are inside the frame, without covering the clean jade centre.
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .095), .01, .101, .04, h - .16, .008);
    }
  });
}

function canopy(M, f, row, B, kind) {
  const w = .6 * f.bw, z = f.front + .5;
  // The full-depth solid slab is retained; 3 mm edge inlays never project beyond the footprint.
  box(M.olive, 0, 2.165, z - .0015, w, .13, .997);
  const stripes = Math.max(6, Math.floor(w / .3));
  for (let i = 0; i < stripes; i++) box(M.trim, -w / 2 + (i + .5) * w / stripes,
    2.12, f.front + .9985, .045, .04, .003);
  for (const x of [-w * .37, w * .37]) {
    box(M.metal, x, 2.005, f.front + .025, .035, .19, .05);
    const bracket = box(M.metal, x, 2.025, f.front + .21, .035, .035, .44);
    transform(bracket, { rotX: -20, about: [x, 2.025, f.front + .21] });
    box(M.lamp, x * .65, 2.085, f.front + .47, .16, .03, .12);
  }
  // Original standing board location; its lower half remains behind the solid canopy.
  roundedBox(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09, .012, soft);
  atlas(M.sign, 0, 2.225, f.front + .151, 1.74, .69, '+z', [kind * 256, B ? 128 : 0, 256, 128], 512, 256);
  for (const s of [-1, 1]) box(M.metal, s * .7, 2.45, f.front + .0275, .035, .18, .055);
}

function entry(M, f, row, B, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C14 branch entrance must face +z');
  // The door leaf's front face is exactly at the catalog interaction plane.
  for (const s of [-1, 1]) box(M.trim, x + s * .4, 1.01, f.front + .075, .08, 1.66, .15);
  box(M.trim, x, 1.8, f.front + .075, .72, .08, .15);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  box(M.glass, x, 1.71, z - .027, .72, .1, .018);
  box(M.trim, x, 1.625, z - .015, .72, .035, .03);
  for (const s of [-1, 0, 1]) box(M.wood, x + s * .225, .88, z + .009, .018, 1.2, .018);
  box(M.brass, x + .235, .94, z + .039, .027, .18, .024);
  for (const y of [.87, 1.01]) box(M.brass, x + .235, y, z + .018, .027, .025, .06);
  box(M.stone, x, .04, z + .10, .9, .08, .4);
  box(M.stone, x, .105, z + .025, .84, .05, .25);
  box(M.trim, x, .155, z - .015, .78, .05, .17);
  box(M.dark, x, .184, z + .01, .57, .008, .12);
  atlas(M.labels, x, 1.37, z + .022, .46, .07, '+z', [0, 73, 256, 30]);
  const px = x + .59;
  box(M.door, px, 1.72, f.front + .045, .15, .22, .09);
  box(M.lamp, px, 1.72, f.front + .099, .1, .15, .018);
  box(M.metal, px, 1.84, f.front + .068, .19, .025, .14);
  box(M.door, x - .6, 1.75, f.front + .024, .33, .14, .048);
  atlas(M.labels, x - .6, 1.75, f.front + .052, .31, .11, '+z', [(B ? 1 : 0) * 128, kind * 36, 128, 36]);
}

function atm(M, f, B, kind) {
  const x = -.74, z = f.front + .145;
  roundedBox(M.door, x, .73, z, .4, 1.46, .29, .018, soft);
  atlas(M.labels, x, .8, z + .151, .34, 1.18, '+z', [0, 140, 82, 116]);
  box(M.steel, x, .56, z + .19, .34, .04, .12);
  box(M.dark, x, .35, z + .155, .24, .035, .018);
  // Top hood touches both the machine and the facade.
  box(M.olive, x, 1.475, f.front + .16, .45, .03, .32);
  // This notice occupies the clear pier beside the door, away from the window frames.
  box(M.door, .63, 1.28, f.front + .02, .28, .32, .04);
  atlas(M.labels, .63, 1.28, f.front + .045, .25, .28, '+z', [88, 140, 168, 68]);
}

function rearDoor(M, f) {
  local(0, 0, f.back, 180, () => {
    // Separate jambs, leaf, raised panels, pull handle and two grounded steps.
    for (const s of [-1, 1]) box(M.trim, s * .355, .96, .045, .07, 1.56, .09);
    box(M.trim, 0, 1.715, .045, .64, .05, .09);
    box(M.door, 0, .91, .073, .64, 1.46, .06);
    for (const y of [.62, 1.22]) box(M.olive, 0, y, .109, .48, .4, .012);
    for (const s of [-1, 1]) box(M.brass, s * .26, .91, .113, .015, 1.24, .012);
    box(M.brass, .235, .97, .145, .024, .16, .024);
    for (const y of [.91, 1.03]) box(M.brass, .235, y, .126, .024, .022, .05);
    box(M.stone, 0, .045, .125, .85, .09, .25);
    box(M.trim, 0, .135, .075, .76, .09, .15);
    box(M.door, 0, 1.93, .02, .67, .17, .04);
    atlas(M.labels, 0, 1.93, .044, .62, .13, '+z', [0, 105, 256, 30]);
    box(M.metal, -.53, 1.79, .04, .13, .18, .08);
    box(M.lamp, -.53, 1.79, .088, .085, .12, .016);
  });
}

function flowerBoxes(M, f, kind) {
  const y = 3.47;
  for (const x of f.wx) {
    for (const s of [-1, 1]) box(M.metal, x + s * .19, y - .06, f.front + .075, .03, .17, .15);
    box(M.pot, x, y, f.front + .12, .56, .16, .2);
    box(M.soil, x, y + .084, f.front + .12, .51, .008, .15);
    for (let i = -1; i <= 1; i++) leaf(i % 2 ? M.leaf : M.leafLight, x + i * .16, y + .15,
      f.front + .12, .095, .1, .075);
    for (const s of [-1, 1]) cylinder(kind ? M.flowerLilac : M.flowerButter, x + s * .16, y + .245,
      f.front + .12, .038, .035, { seg: 6, res: 8 });
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .19, z, .05, .38, .28);
    box(M.metal, x + s * width * .36, .55, z - .11, .04, .38, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .095 + i * .095, width, .05, .075, { uv: .8 });
  for (const y of [.55, .68]) box(M.wood, x, y, z - .11, width, .09, .035, { uv: .8 });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .26 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .281 * scale, z, .127 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .38 * scale, z, .025, .22 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale, (.45 + i * .045) * scale,
      z + Math.sin(a) * .05 * scale, .13 * scale, .15 * scale, .1 * scale);
  }
}

function utilities(M, f, row, B, kind) {
  // A real side condenser sits on brackets between the original windows.
  const x = f.right, y = B ? 2.48 : 1.48, z = f.cz;
  for (const s of [-1, 1]) {
    box(M.metal, x + .105, y - .235, z + s * .22, .21, .04, .04);
    box(M.metal, x + .02, y - .16, z + s * .22, .04, .16, .04);
  }
  roundedBox(M.trim, x + .11, y, z, .2, .43, .64, .02, soft);
  cylinder(M.dark, x + .218, y, z + .09, .15, .016, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, x + .23, y, z + .09, .05, .014, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x + .232, y + i * .05, z + .09, .012, .013, .25);
  for (let i = 0; i < 4; i++) box(M.metal, x + .218, y - .12 + i * .075, z - .22, .013, .018, .12);
  box(M.pipe, x + .025, y - .43, z - .26, .05, .43, .035);
  // Rear gutter, drainpipe returns and clips, all within the original eaves.
  box(M.slate, 0, f.top - .04, f.back - .16, f.bw + .3, .07, .08);
  for (const x of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, x, (f.top + .12) / 2, f.back - .07, .032, f.top - .12, { seg: 8, res: 8 });
    box(M.pipe, x, f.top - .055, f.back - .13, .064, .064, .18);
    for (const y of [.38, 1.7, f.top - .16]) box(M.metal, x, y, f.back - .037, .085, .035, .074);
    box(M.pipe, x, .12, f.back - .1, .064, .065, .14);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.right - .38 - i * .36, z = f.back - .12;
    box(i ? M.olive : M.door, x, .23, z, .27, .46, .18);
    box(M.metal, x, .475, z, .29, .03, .2);
    atlas(M.labels, x, .31, z - .099, .21, .07, '-z', [88 + i * 84, 209, 84, 24]);
  }
  // Small flush service cabinet, with a visible latch and feed conduit.
  box(M.steel, f.left + .53, .49, f.back - .025, .32, .48, .05);
  box(M.dark, f.left + .64, .49, f.back - .055, .018, .06, .014);
  box(M.pipe, f.left + .53, .17, f.back - .025, .026, .16, .026);
}

function exactBounds(row) {
  const bounds = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bounds.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bounds.map(b => b.max[k])));
  const expected = [[-row.w / 2, row.w / 2], [0, row.h], [-row.d / 2, row.d / 2]];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - expected[k][0]) > 1e-6 || Math.abs(max[k] - expected[k][1]) > 1e-6) {
    throw Error(`C14 exact bounds axis ${k}: ${min[k]} .. ${max[k]} (expected ${expected[k]})`);
  }
}

export async function makeBranch(row, kind = 0) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', B ? [.96, .885, .70, 1] : [.94731, .87137, .70838, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('parapet', [.94, .86, .68, 1]);
  add('stone', [.57758, .521, .41254, 1]); add('skirt', [1, 1, 1, 1], { texture: 4 });
  add('slate', [.12214, .17789, .20156, 1]);
  add('olive', B ? [.255, .345, .158, 1] : [.28315, .36625, .18116, 1]);
  add('door', kind ? (B ? [.16, .105, .19, 1] : [.085, .19, .27, 1]) : (B ? [.075, .18, .26, 1] : [.13843, .26225, .22697, 1]));
  add('glass', [.346704, .62396, .55834, 1]); add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .42)); add('steel', rgba(P.steel, .5)); add('pipe', rgba(P.teal, .5));
  add('dark', rgba(P.charcoal, .3)); add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 3 }); add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 }); add('rooms', [1, 1, 1, 1], { texture: 2 });
  add('curtain', rgba(kind ? P.lilac : P.cream)); add('pot', rgba(P.clay, .76));
  add('soil', rgba(WOODS.walnut.base, .27)); add('leaf', rgba(P.sage, .42)); add('leafLight', rgba(P.mint, .58));
  add('flowerLilac', rgba(P.lilac)); add('flowerButter', rgba(P.butter));

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (f.top + .18) / 2, f.cz, f.bw, f.top - .18, f.bd, { res: .9 });
  // Texture is confined to two low masonry courses; large walls and roofs are smooth.
  box(M.skirt, 0, .28, f.cz, f.bw + .012, .2, f.bd + .012, { uv: 1.6 });
  roof(M, f, row, B);
  for (let floor = 0; floor < f.floors; floor++) {
    const y = 1.145 + floor * f.step;
    for (const [i, x] of f.wx.entries()) window(M, x, y + (B ? 1 / 120 : 0), f.front, .77, B ? .846666667 : .83, 0,
      floor === 0 ? (i + kind) % 2 : (B && floor === 2 ? 2 + i : -1));
    for (const z of f.sideZ) for (const s of [-1, 1]) window(M, s * f.bw / 2, y, z, .73, .83, s * 90,
      floor === 0 ? (z > f.cz ? 1 : 2) : -1);
  }
  for (const s of [-1, 1]) window(M, s * f.bw * .25, 1.22, f.back, .73, .78, 180, 2 + (s > 0 ? 1 : 0));
  canopy(M, f, row, B, kind); entry(M, f, row, B, kind); atm(M, f, B, kind);
  bench(M, f.wx[1], f.front + .4, B ? .9 : .8);
  plant(M, f.left + .25, f.front + .38, B ? 1.05 : .92);
  plant(M, f.right - .25, f.front + .38, .8);
  utilities(M, f, row, B, kind);
  rearDoor(M, f);
  if (B) flowerBoxes(M, f, kind);
  exactBounds(row);
  // First comparison: the default .55 bake darkened overlapping window trims and hip faces.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeCooperative(row) { return makeBranch(row, 0); }
export async function makeLocalFinance(row) { return makeBranch(row, 1); }
