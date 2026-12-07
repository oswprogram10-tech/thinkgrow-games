import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld454-art.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const unit = v => { const length = Math.hypot(...v); return v.map(n => n / length); };

// Measured independently on every original. The stagger is 90 cm; the third
// model has a two-storey hip, a one-storey hip, and the original projecting link.
function form(row, kind) {
  const z = kind === 1 ? -.2625 : kind === 2 ? -.476 : -.26;
  return {
    blocks: [
      { x: -1.55, z, w: 3.06, d: 3.4, floors: 2, side: '-x' },
      { x: 1.55, z: kind === 2 ? z + .9 : z, w: 3.06, d: 3.4, floors: kind === 3 ? 1 : 2, side: '+x' },
    ],
    hip: kind === 3,
    ridgeTop: row.h,
  };
}

function face(material, vertices, outward) {
  const normalOf = ps => {
    const a = ps[1].map((n, k) => n - ps[0][k]), b = ps[2].map((n, k) => n - ps[0][k]);
    return unit([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  };
  let v = vertices;
  if (normalOf(v).reduce((sum, n, k) => sum + n * outward[k], 0) < 0) v = [...v].reverse();
  const n = normalOf(v), indices = [];
  for (let i = 1; i < v.length - 1; i++) indices.push(0, i, i + 1);
  const axes = Math.abs(n[0]) > .8 ? [2, 1] : [0, Math.abs(n[1]) > .5 ? 2 : 1];
  const part = { material, positions: v.flat(), normals: v.flatMap(() => n), indices,
    uvs: v.flatMap(p => axes.map(k => p[k])),
    box: { min: [0, 1, 2].map(k => Math.min(...v.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...v.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function onWall(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function label(M, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
}

function ridgeCap(M, b, top) {
  // Existing hexagonal ridge trim, not an added rooftop fitting.
  const y = top - .0433, ring = [[0, .05], [-.0433, .025], [-.0433, -.025], [0, -.05], [.0433, -.025], [.0433, .025]];
  const half = (b.w + .3) / 2;
  for (let i = 0; i < 6; i++) {
    const a = ring[i], c = ring[(i + 1) % 6];
    face(M.roof, [[b.x - half, y + a[0], b.z + a[1]], [b.x + half, y + a[0], b.z + a[1]],
      [b.x + half, y + c[0], b.z + c[1]], [b.x - half, y + c[0], b.z + c[1]]], [0, a[0] + c[0], a[1] + c[1]]);
  }
  for (const side of [-1, 1]) face(M.roof, ring.map(([dy, dz]) => [b.x + side * half, y + dy, b.z + dz]), [side, 0, 0]);
}

function roof(M, b, f) {
  const e = .16 + b.floors * 1.65, peak = e + .8, w = b.w + .3, d = b.d + .3;
  const xl = b.x - w / 2, xr = b.x + w / 2, back = b.z - d / 2, front = b.z + d / 2;
  if (f.hip) {
    const rl = [b.x - w / 4, peak, b.z], rr = [b.x + w / 4, peak, b.z];
    face(M.roof, [[xl, e, front], [xr, e, front], rr, rl], [0, 1, 1]);
    face(M.roof, [[xr, e, back], [xl, e, back], rl, rr], [0, 1, -1]);
    face(M.roof, [[xl, e, back], [xl, e, front], rl], [-1, 1, 0]);
    face(M.roof, [[xr, e, front], [xr, e, back], rr], [1, 1, 0]);
    for (const z of [back, front]) box(M.roof, b.x, e, z, w, .12, .1);
    for (const x of [xl, xr]) box(M.roof, x, e, b.z, .1, .12, d);
  } else {
    face(M.roof, [[xl, e, front], [xr, e, front], [xr, peak, b.z], [xl, peak, b.z]], [0, 1, 1]);
    face(M.roof, [[xr, e, back], [xl, e, back], [xl, peak, b.z], [xr, peak, b.z]], [0, 1, -1]);
    for (const [x, side] of [[xl, -1], [xr, 1]]) face(M.roof,
      [[x, e - .1, back], [x, e - .1, front], [x, e, front], [x, peak, b.z], [x, e, back]], [side, 0, 0]);
    for (const z of [back, front]) box(M.roof, b.x, e - .05, z, w, .12, .09);
    ridgeCap(M, b, f.ridgeTop);
  }
}

function pane(M, x, y, z, w, h, facing, index = 0) {
  onWall(x, y, z, facing, () => {
    // Flat opaque green glazing, as on the originals. Curtain edges and small
    // sill objects occupy the window recess, ahead of the clean glass colour.
    box(M.glass, 0, 0, .072, w - .13, h - .13, .036);
    for (const side of [-1, 1]) {
      box(M.trim, side * (w / 2 - .0325), 0, .025, .065, h, .075);
      box(M.trim, 0, side * (h / 2 - .0325), .025, w - .13, .065, .075);
      decal(index % 3 ? M.curtain : M.cloth, side * (w / 2 - .105), .005, .096, .065, h - .16, '+z');
    }
    box(M.trim, 0, 0, .098, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .098, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
    if (index % 5 === 0) {
      for (let i = 0; i < 3; i++) box([M.cloth, M.wood, M.sage][i], -.16 + i * .09, -h / 2 + .15 + i % 2 * .025, .105, .065, .17 + i % 2 * .05, .018);
    } else if (index % 5 === 2) {
      box(M.pot, .18, -h / 2 + .13, .107, .13, .13, .024);
      leaf(M, .18, -h / 2 + .26, .111, .08, .1, .018);
    }
  });
}

function houseBlock(M, b, f, index) {
  const h = b.floors * 1.65, front = b.z + b.d / 2;
  box(M.plinth, b.x, .08, b.z, b.w + .08, .16, b.d + .08);
  box(index ? M.wall2 : M.wall, b.x, .16 + h / 2, b.z, b.w, h, b.d);
  if (b.floors === 2) box(M.trim, b.x, 1.8125, b.z, b.w + .09, .075, b.d + .09);
  // Each home remains an independent solid volume; there are no open walls.
  for (let floor = 0; floor < b.floors; floor++) {
    const y = 1.04 + floor * 1.65;
    for (const side of [-1, 1]) for (const dx of [-.51, .51]) {
      pane(M, b.x + dx, y, b.z + side * b.d / 2, .79, .9, side > 0 ? '+z' : '-z', index * 6 + floor * 3 + (dx > 0 ? 1 : 0));
    }
    for (const dz of [-b.d / 6, b.d / 6]) pane(M, b.x + (index ? 1 : -1) * b.w / 2,
      y, b.z + dz, .73, .9, b.side, floor * 2 + (dz > 0 ? 1 : 0));
  }
  // The tall inner wall of the central-link type is exposed above the low wing.
  if (f.hip && !index) for (const dz of [-b.d / 6, b.d / 6]) pane(M,
    b.x + b.w / 2, 2.69, b.z + dz, .73, .9, '+x', 3);
  roof(M, b, f);
  return front;
}

function centreLink(M) {
  box(M.plinth, 0, .08, .39, 1.08, .16, 2.78);
  box(M.trim, 0, .985, .39, 1, 1.65, 2.7);
  box(M.roof, 0, 1.875, .39, 1.3, .13, 3);
  box(M.canopy, 0, 1.94, .39, 1.25, .16, 2.95);
  for (const x of [-.65, .65]) box(M.wall, x, 1.95, .39, .1, .28, 3);
  for (const z of [-1.11, 1.89]) box(M.wall, 0, 1.95, z, 1.3, .28, .1);
  for (const x of [-.35, .35]) pane(M, x, .955, 1.755, .81, 1.15, '+z', 3);
}

function entry(M, row, b, primary, kind) {
  const x = primary ? row.entrance.x : b.x, wall = b.z + b.d / 2;
  const z = primary ? row.entrance.z : wall + .155, y0 = .16, dh = 1.3, w = primary ? .98 : .86;
  if (primary) {
    // Open porch as in the original: the door stays in the wall under the canopy.
    box(M.canopy, x, 1.69, wall + .36, 1.42, .1, .72);
    for (const s of [-1, 1]) box(M.trim, x + s * .53, .82, wall + .59, .065, 1.64, .065);
    // A narrow valance hangs under the existing slab; its blue face and cream
    // stitches add an awning detail without changing the original canopy plan.
    box(M.canopy, x, 1.615, wall + .7, 1.42, .05, .032);
    for (let i = 0; i < 6; i++) box(M.trim, x - .55 + i * .22, 1.615, wall + .718,
      .035, .04, .004);
  }
  const dz = primary ? wall + .07 : z;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 - .035), .87, dz - .04, .07, 1.42, .06);
  box(M.trim, x, 1.545, dz - .04, w, .07, .06);
  // The front surface of this real door leaf is exactly at the marker plane.
  box(primary ? M.door : M.door2, x, y0 + dh / 2, dz - .03, w - .16, dh, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .23, .81, dz + .009, .018, 1.1, .012);
  box(M.brass, x + .25, .825, dz + (primary ? .058 : .07), .027, .19, .044);
  for (const y of [.765, .885]) box(M.brass, x + .25, y, dz + .034, .027, .018, .07);
  const end = Math.min(row.d / 2 - .012, z + .105);
  box(M.plinth, x, .04, (wall + end) / 2, primary ? 1.34 : 1.1, .08, end - wall);
  box(M.trim, x, .105, z - .025, primary ? .98 : .86, .05, .2);
  box(M.mat, x, .134, z + .012, .56, .008, .12);
  box(M.door, x, 1.545, dz + .009, .3, .105, .018);
  label(M, x, 1.545, dz + .022, .27, .09, [primary ? 0 : 85, 184, 85, 40]);
  const lx = x - w / 2 + .035;
  box(M.dark, lx, 1.3, dz + .008, .1, .17, .034);
  box(M.lamp, lx, 1.3, dz + .033, .064, .11, .018);
  box(M.dark, lx, 1.395, dz + .016, .13, .024, .064);
  box(M.brass, x + w / 2 - .035, 1.05, dz + .017, .05, .09, .034);
  if (primary) {
    const sy = 2.015, sz = wall + .021;
    box(M.wood, x, sy, sz, 1.61, .3, .042);
    label(M, x, sy, sz + .025, 1.53, .255, [0, (kind - 1) * 48, 256, 48]);
    const mx = x - .84;
    box(M.door, mx, 1.12, wall + .062, .25, .32, .124);
    box(M.brass, mx, 1.185, wall + .131, .17, .025, .012);
    label(M, mx, 1.04, wall + .132, .21, .085, [170, 184, 86, 40]);
    box(M.door, x + .83, 1.64, wall + .02, .36, .16, .04);
    label(M, x + .83, 1.64, wall + .044, .32, .13, [(kind - 1) * 85, 144, 85, 40]);
  }
}

function leaf(M, x, y, z, rx, ry, rz, material = M.leaf) {
  const ring = Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3) * rx, y, z + Math.sin(i * Math.PI / 3) * rz]);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6, a = (i + .5) * Math.PI / 3;
    face(material, [[x, y + ry, z], ring[i], ring[j]], [Math.cos(a), 1, Math.sin(a)]);
    face(material, [[x, y - ry, z], ring[j], ring[i]], [Math.cos(a), -1, Math.sin(a)]);
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .135 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, floor + .235 * scale, z, .143 * scale, .035 * scale, { seg: 8, res: 10 });
  box(M.wood, x, floor + .36 * scale, z, .025 * scale, .26 * scale, .025 * scale);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    leaf(M, x + Math.cos(a) * .055 * scale, floor + (.35 + i * .075) * scale,
      z + Math.sin(a) * .05 * scale, .13 * scale, .11 * scale, .1 * scale, i % 2 ? M.sage : M.leaf);
  }
}

function bench(M, x, z, w = .92, depthScale = 1) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, .19, z, .045, .38, .25 * depthScale);
    box(M.dark, x + s * w * .34, .51, z - .105 * depthScale, .035, .47, .035 * depthScale);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .395, z + (-.085 + i * .085) * depthScale, w, .045, .068 * depthScale);
  for (let i = 0; i < 2; i++) box(M.wood, x, .56 + i * .1, z - .11 * depthScale, w, .07, .035 * depthScale);
}

function airConditioner(M, b, index) {
  onWall(b.x + (index ? 1 : -1) * b.w / 2, b.floors === 2 ? 1.99 : 1.58, b.z, b.side, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .22, -.19, .075, .045, .035, .15);
      box(M.dark, s * .22, -.14, .018, .045, .12, .035);
    }
    roundedBox(M.trim, 0, 0, .077, .6, .32, .15, .018, { seg: 1, res: 10 });
    cylinder(M.dark, -.11, 0, .157, .118, .012, { axis: 'z', seg: 10, res: 10 });
    cylinder(M.steel, -.11, 0, .167, .043, .012, { axis: 'z', seg: 8, res: 10 });
    for (let i = 0; i < 4; i++) box(M.steel, .19, -.085 + i * .055, .161, .13, .018, .014);
    box(M.pipe, .27, -.22, .035, .035, .25, .035);
  });
}

function drainpipes(M, b, index) {
  const x = b.x + (index ? 1 : -1) * (b.w / 2 - .12), top = .16 + b.floors * 1.65;
  const back = b.z - b.d / 2, z = back - .083;
  cylinder(M.pipe, x, (top + .12) / 2, z, .028, top - .12, { seg: 6, res: 10 });
  for (const y of [.38, 1.55, top - .2]) box(M.dark, x, y, back - .04, .075, .035, .08);
  // A short wall-side connection meets the existing eave, below the roof plane.
  box(M.pipe, x, top - .08, back - .115, .056, .056, .12);
  box(M.pipe, x, .12, z - .018, .056, .056, .09);
}

function bins(M, b) {
  const back = b.z - b.d / 2;
  for (let i = 0; i < 2; i++) {
    const x = b.x - .18 + i * .35, z = back - .085;
    roundedBox(i ? M.door2 : M.sage, x, .21, z, .28, .42, .15, .016, { seg: 1, res: 10 });
    box(M.dark, x, .44, z, .3, .04, .17);
    label(M, x, .28, z - .079, .21, .09, [i * 128, 224, 128, 32], '-z');
  }
}

function streetDetails(M, f, kind) {
  const [left, right] = f.blocks, lf = left.z + left.d / 2, rf = right.z + right.d / 2;
  if (kind === 2) bench(M, -.55, lf + .4, .72);
  else bench(M, -.25, kind === 3 ? 2.04 : lf + .4, kind === 3 ? .78 : .9, kind === 3 ? .72 : 1);
  plant(M, -2.75, lf + .41, .88);
  plant(M, 2.78, rf + .11, .67);
  // A window flower box is shallow enough to stay within the existing sill.
  onWall(right.x + .51, 2.2 - (right.floors === 1 ? 1.65 : 0), rf, '+z', () => {
    box(M.pot, 0, -.07, .1, .53, .12, .15);
    for (const x of [-.23, .23]) box(M.dark, x, -.11, .047, .03, .12, .09);
    for (let i = 0; i < 3; i++) {
      const x = -.17 + i * .17, flowerY = .14 + i % 2 * .035;
      leaf(M, x, .05, .11, .11, .09, .065, i % 2 ? M.sage : M.leaf);
      box(M.leaf, x, .1, .11, .016, .12, .016);
      leaf(M, x, flowerY, .11, .043, .045, .035, M.cloth);
    }
  });
  for (let i = 0; i < 2; i++) {
    if (f.blocks[i].floors === 2) airConditioner(M, f.blocks[i], i);
    drainpipes(M, f.blocks[i], i);
  }
  bins(M, left);
}

export async function makeSemi(row, kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', kind === 2 ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('wall2', kind === 3 ? [.96, .88, .7, 1] : [.95, .875, .7, 1]);
  add('trim', [.98, .925, .80, 1]);
  add('plinth', [.5776, .521, .4125, 1]);
  add('roof', [.1221, .1779, .2016, 1]);
  add('canopy', [.1441, .2874, .3419, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', [.1384, .2623, .227, 1]);
  add('door2', kind === 2 ? [.12, .29, .255, 1] : [.15, .285, .245, 1]);
  add('brass', [.6172, .402, .1651, 1]);
  add('curtain', rgb(P.ivory));
  add('cloth', rgb(kind === 1 ? P.blush : kind === 2 ? P.lilac : P.butter));
  add('pot', rgb(P.clay, .78)); add('sage', rgb(P.sage, .56));
  add('leaf', rgb(P.mint, .38)); add('dark', rgb(P.charcoal, .35));
  add('steel', rgb(P.steel, .52)); add('pipe', rgb(P.teal, .65));
  add('lamp', rgb(P.butter)); add('mat', rgb(P.sand, .65));
  add('wood', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 0 });

  const f = form(row, kind);
  for (let i = 0; i < 2; i++) houseBlock(M, f.blocks[i], f, i);
  if (kind === 3) centreLink(M);
  entry(M, row, f.blocks[0], true, kind);
  entry(M, row, f.blocks[1], false, kind);
  streetDetails(M, f, kind);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
