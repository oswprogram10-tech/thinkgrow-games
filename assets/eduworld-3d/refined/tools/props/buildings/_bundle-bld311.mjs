import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld311-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Measured from every T16 original. The canopy determines the front depth bound;
// A's eaves and B's parapet determine the other bounds, without a paved base.
function form(row) {
  const B = row.h > 4, bw = row.w - .5, bd = row.d - 1.25, cz = -.375;
  return { B, bw, bd, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: -bw / 2, right: bw / 2, top: B ? 4.48 : 2.98, floors: B ? 3 : 2,
    wx: [-.28 * bw, .28 * bw], sideZ: [cz - .27 * bd, cz + .27 * bd] };
}

function face(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((n, k) => n - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 256);
  return p;
}

function foliage(material, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [], seg = 6;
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
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + j;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + j; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function hipRoof(M, f, row) {
  const hw = (f.bw + .4) / 2, hd = (f.bd + .4) / 2, e = f.top, z = f.cz;
  const fl = [-hw, e, z + hd], fr = [hw, e, z + hd];
  const bl = [-hw, e, z - hd], br = [hw, e, z - hd];
  const rl = [-hw / 2, row.h, z], rr = [hw / 2, row.h, z];
  face(M.slate, [fl, fr, rr, rl]); face(M.slate, [br, bl, rl, rr]);
  face(M.slate, [bl, fl, rl]); face(M.slate, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.slate, 0, e, z + s * hd, hw * 2, .12, .1);
    box(M.slate, s * hw, e, z, .1, .12, hd * 2);
  }
  box(M.slate, 0, row.h - .012, z, hw, .024, .045);
  // A low, capped vent meets the rear slope and stays below the existing ridge.
  const vz = z - .8, vy = e + (row.h - e) * (1 - .8 / hd);
  cylinder(M.steel, f.bw * .22, vy + .055, vz, .065, .21, { seg: 8, res: 8 });
  cylinder(M.slate, f.bw * .22, vy + .17, vz, .115, .04, { seg: 8, res: 8 });
}

function terrace(M, f, row) {
  box(M.slate, 0, f.top + .065, f.cz, f.bw + .4, .13, f.bd + .4);
  // Thin cream parapet with disjoint corner joints, preserving the original outline.
  for (const s of [-1, 1]) {
    box(M.wall, s * (f.bw / 2 + .2), 4.62, f.cz, .1, .28, f.bd + .5);
    box(M.wall, 0, 4.62, f.cz + s * (f.bd / 2 + .2), f.bw + .3, .28, .1);
  }
  const x = f.bw * .3, z = f.cz - .2 * f.bd, depth = .585;
  for (const s of [-1, 1]) box(M.metal, x + s * .3, 4.655, z, .055, .09, .41);
  box(M.trim, x, 4.94, z, .9, .48, depth);
  box(M.trim, x, row.h - .01, z, .9, .02, depth);
  for (let i = 0; i < 4; i++) box(M.slate, x, 4.8 + i * .106667, z + depth / 2 + .014, .72, .04, .028);
  for (const s of [-1, 1]) box(M.steel, x + s * .39, 4.96, z + depth / 2 + .006, .025, .39, .012);
}

function window(M, x, y, z, w, h, angle, scene = -1, alternate = false) {
  local(x, y, z, angle, () => {
    // The original opaque jade pane remains full and flat. All bars have their
    // original cross-sections and stand clear of the glass by several millimetres.
    box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .03, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .03, w - .13, .065, .075);
    }
    if (scene >= 0) label(M.rooms, [scene % 2 * 128, Math.floor(scene / 2) * 128, 128, 128],
      0, 0, .100, w - .13, h - .13);
    else {
      box(M.curtain, alternate ? w / 2 - .105 : -w / 2 + .105, .015, .102, .065, h - .17, .008);
      if (alternate) {
        box(M.pot, -.15, -h / 2 + .125, .102, .1, .1, .008);
        foliage(M.leaf, -.15, -h / 2 + .23, .105, .07, .09, .006);
      }
    }
    box(M.trim, 0, 0, .109, .035, h - .13, .024);
    const halfBar = (w - .13 - .035) / 2;
    for (const s of [-1, 1]) box(M.trim, s * (.0175 + halfBar / 2), -.0475, .109, halfBar, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  });
}

function canopy(M, f, kind) {
  // Original 1 m deep olive slab, exactly 60 percent of the facade width.
  box(M.canopy, 0, 2.165, f.front + .5, f.bw * .6, .13, 1);
  // The narrow valance sits just behind the original footprint edge. Its cream
  // stripes are separate decals 4 mm forward of its face, below the solid slab.
  box(M.canopy, 0, 2.0675, f.front + .984, f.bw * .6, .065, .02);
  const stripeCount = f.B ? 9 : 8, cw = f.bw * .6;
  for (let i = 0; i < stripeCount; i++) decal(M.trim,
    -cw / 2 + (i + .5) * cw / stripeCount, 2.0675, f.front + .998, .055, .055, '+z');
  for (const s of [-1, 1]) {
    box(M.metal, s * f.bw * .24, 2.015, f.front + .12, .035, .17, .24);
    const brace = box(M.metal, s * f.bw * .24, 2.035, f.front + .29, .035, .035, .43);
    transform(brace, { rotX: -22, about: [s * f.bw * .24, 2.035, f.front + .29] });
    box(M.metal, s * .62, 2.43, f.front + .04, .07, .2, .11);
    box(M.metal, s * .65, 2.0875, f.front + .41, .26, .025, .15);
    box(M.lamp, s * .65, 2.072, f.front + .41, .2, .012, .11);
  }
  roundedBox(M.door, 0, 2.225, f.front + .1, 1.8, .75, .09, .015, soft);
  // Lettering lives on the exposed upper sign, in its original position above the slab.
  label(M.sign, [0, (kind * 2 + Number(f.B)) * 64, 256, 64],
    0, 2.415, f.front + .151, 1.72, .33);
}

function entrance(M, f, row, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - f.front - .14) > 1e-7) throw Error('T16 entrance differs from the measured facade');
  const bottom = .18, top = 1.7, h = top - bottom;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .4075, bottom + h / 2, (f.front + z) / 2, .065, h, z - f.front + .02);
  }
  box(M.trim, x, top - .0325, (f.front + z) / 2, .75, .065, z - f.front + .02);
  box(M.door, x, .88, z - .03, .72, 1.4, .06);
  box(M.door, x, 1.625, z - .035, .75, .09, .07);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .009, .018, 1.2, .012);
  box(M.brass, x + .255, .92, z + .04, .025, .18, .025);
  for (const y of [.85, .99]) box(M.brass, x + .255, y, z + .022, .025, .025, .044);
  box(M.stone, x, .04, f.front + .18, .9, .08, .28);
  box(M.stone, x, .1, f.front + .3, .9, .08, .28);
  box(M.dark, x, .145, f.front + .235, .61, .01, .15);
  label(M.labels, [0, 64, 256, 32], x - .02, 1.36, z + .018, .47, .06);
  const lx = x + .58;
  box(M.metal, lx, 1.7, f.front + .055, .14, .2, .11);
  box(M.lamp, lx, 1.7, f.front + .119, .09, .125, .018);
  box(M.metal, lx, 1.815, f.front + .075, .18, .03, .16);
  box(M.door, x - .58, 1.7, f.front + .02, .3, .13, .04);
  label(M.labels, [Number(f.B) * 128, kind * 32, 128, 32], x - .58, 1.7, f.front + .046, .28, .10);
  if (kind === 0) {
    box(M.door, x + .59, 1.36, f.front + .024, .16, .18, .048);
    label(M.labels, [0, 224, 32, 32], x + .59, 1.36, f.front + .054, .14, .15);
    box(M.metal, x + .59, 1.12, f.front + .026, .13, .15, .052);
    cylinder(M.brass, x + .59, 1.12, f.front + .062, .028, .02, { axis: 'z', seg: 8, res: 8 });
  }
  // A small tactile strip sits on the retained upper step, with raised dots.
  box(M.tactile, x, .146, f.front + .383, .61, .012, .085);
  for (let i = 0; i < 7; i++) for (const dz of [-.021, .021]) {
    box(M.brass, x - .24 + i * .08, .155, f.front + .383 + dz, .024, .006, .024);
  }
}

function rearDoor(M, f) {
  local(0, 0, f.back, 180, () => {
    box(M.door, 0, .88, .055, .66, 1.4, .11);
    for (const s of [-1, 1]) box(M.trim, s * .3725, .93, .05, .065, 1.5, .1);
    box(M.trim, 0, 1.6475, .05, .68, .065, .1);
    box(M.brass, .23, .91, .145, .025, .16, .07);
    box(M.stone, 0, .045, .11, .87, .09, .22);
    box(M.trim, 0, .13, .075, .76, .08, .15);
    label(M.labels, [0, 96, 256, 32], 0, 1.85, .009, .6, .12);
    box(M.metal, -.53, 1.67, .05, .14, .19, .1);
    box(M.lamp, -.53, 1.67, .109, .09, .12, .018);
  });
}

function bench(M, x, z, width = 1.02) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .36, .195, z, .055, .39, .29);
    box(M.metal, x + s * width * .36, .55, z - .12, .035, .43, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .415, z - .105 + i * .1, width, .05, .085);
  for (const y of [.59, .71]) box(M.wood, x, y, z - .12, width, .08, .035);
}

function accessRamp(M, f) {
  // A small lateral ramp joins the original upper step, leaving its two front
  // risers and the exact entrance marker intact.
  const a = .45, b = 1.45, za = f.front + .17, zb = f.front + .53, h = .14;
  face(M.stone, [[a, h, zb], [b, 0, zb], [b, 0, za], [a, h, za]]);
  face(M.stone, [[a, 0, zb], [b, 0, zb], [a, h, zb]]);
  face(M.stone, [[b, 0, za], [a, 0, za], [a, h, za]]);
  face(M.stone, [[a, 0, za], [a, 0, zb], [a, h, zb], [a, h, za]]);
  const angle = -Math.atan2(h, b - a) * 180 / Math.PI;
  for (const z of [za, zb]) {
    const rail = cylinder(M.steel, (a + b) / 2, .585, z, .016, Math.hypot(b - a, h),
      { axis: 'x', seg: 6, res: 8 });
    transform(rail, { rotZ: angle, about: [(a + b) / 2, .585, z] });
    for (const x of [a + .025, b - .025]) {
      const floor = h * (b - x) / (b - a);
      box(M.steel, x, floor + .2575, z, .027, .515, .027);
    }
  }
}

function flowerBox(M, f, kind) {
  const x = f.wx[0], y = 3.51, z = f.front + .125;
  for (const s of [-1, 1]) box(M.metal, x + s * .17, y - .055, f.front + .065, .03, .15, .13);
  box(M.pot, x, y, z, .47, .14, .22);
  decal(M.soil, x, y + .075, z, .42, .17, 'up');
  for (let i = -1; i <= 1; i++) {
    const xx = x + i * .14;
    box(M.leaf, xx, y + .13, z, .017, .13, .017);
    foliage(M.leafLight, xx, y + .12, z, .083, .06, .065);
    cylinder(kind ? M.lilac : M.lamp, xx, y + .215, z, .035, .035, { seg: 6, res: 8 });
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, .24 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .261 * scale, z, .118 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, .37 * scale, z, .025, .24 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .06 * scale,
      (.42 + i * .05) * scale, z + Math.sin(a) * .05 * scale, .12 * scale, .13 * scale, .1 * scale);
  }
}

function notice(M, f, kind) {
  const x = -.71, z = f.front;
  box(M.wood, x, 1.13, z + .025, .39, .47, .05);
  label(M.labels, [kind * 128, 128, 128, 64], x, 1.13, z + .056, .35, .36);
  // A compact, wall-fixed map makes the transport information centre readable from the side.
  if (kind) {
    local(f.right, 1.65, f.cz, 90, () => {
      box(M.door, 0, 0, .025, .61, .79, .05);
      label(M.service, [Number(f.B) * 128, 0, 128, 128], 0, .09, .056, .54, .54);
      label(M.service, [Number(f.B) * 128, 128, 128, 128], 0, -.25, .056, .54, .13);
    });
    const bx = f.right - .38, bz = f.front;
    box(M.door, bx, .95, bz + .025, .31, .62, .05);
    label(M.service, [Number(f.B) * 128, 128, 128, 128], bx, 1.10, bz + .056, .26, .27);
    for (let i = 0; i < 2; i++) {
      box(M.wood, bx, .74 + i * .12, bz + .085, .28, .027, .12);
      box(i ? M.lilac : M.cream, bx, .79 + i * .12, bz + .071, .22, .09, .018);
      box(M.brass, bx, .75 + i * .12, bz + .15, .28, .025, .018);
    }
  }
}

function utilities(M, f, kind) {
  const x = f.bw * .2, y = f.B ? 2.55 : 2.03, z = f.back;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .26, y - .24, z - .08, .035, .035, .16);
    box(M.metal, x + s * .26, y - .15, z - .018, .035, .19, .036);
  }
  roundedBox(M.trim, x, y, z - .09, .73, .44, .18, .022, soft);
  cylinder(M.dark, x - .13, y, z - .19, .145, .02, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.steel, x - .13, y, z - .206, .045, .012, { axis: 'z', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .13, y + i * .052, z - .215, .245, .013, .012);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .21, y - .105 + i * .07, z - .187, .16, .015, .014);
  box(M.trim, x + .4, y - .3, z - .02, .04, .5, .04);
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.pipe, px, (f.top + .12) / 2, z - .067, .03, f.top - .12, { seg: 8, res: 8 });
    box(M.pipe, px, f.top - .055, z - .13, .06, .06, .17);
    for (const yy of [.38, 1.5, f.top - .18]) box(M.metal, px, yy, z - .035, .08, .035, .07);
    box(M.pipe, px, .12, z - .095, .06, .07, .13);
  }
  box(M.slate, 0, f.top - .025, z - .17, f.bw + .18, .065, .075);
  for (let i = 0; i < 2; i++) {
    const bx = f.left + .32 + i * .34, bz = z - .11;
    box(i ? M.leafLight : M.door, bx, .215, bz, .26, .43, .17);
    box(M.metal, bx, .445, bz, .28, .03, .19);
    label(M.labels, [i * 128, 192, 128, 32], bx, .29, bz - .101, .2, .065, '-z');
  }
  // A meter enclosure and conduit are attached to the left wall, within the eaves.
  box(M.steel, f.left - .045, 1.09, f.cz, .09, .3, .23);
  box(M.dark, f.left - .097, 1.14, f.cz, .014, .08, .12);
  box(M.pipe, f.left - .02, .59, f.cz + .06, .04, .7, .04);
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-7 || Math.abs(max[k] - hi[k]) > 1e-7) {
    throw Error(`T16 exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`T16 point budget: ${points}`);
}

export default async function make(row) {
  const kind = row.short.includes('-05-') ? 1 : 0, f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.94731, .87137, .70838, 1]); add('stone', [.57758, .521, .41254, 1]);
  add('skirt', [1, 1, 1, 1], { texture: 4 });
  add('slate', [.12214, .17789, .20156, 1]);
  add('canopy', [.28315, .36625, .18116, 1]);
  add('glass', [.3467, .62396, .55834, 1]);
  add('door', kind ? (f.B ? [.18, .12, .25, 1] : [.09, .21, .27, 1])
    : (f.B ? [.11, .17, .28, 1] : [.13843, .26225, .22697, 1]));
  add('brass', [.65837, .43966, .14703, 1]);
  add('wood', [1, 1, 1, 1], { texture: 3 });
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('labels', [1, 1, 1, 1], { texture: 1 });
  add('rooms', [1, 1, 1, 1], { texture: 2 });
  add('service', [1, 1, 1, 1], { texture: 5 });
  add('metal', rgba(P.charcoal, .43)); add('steel', rgba(P.steel, .5));
  add('pipe', rgba(P.teal, .51)); add('dark', rgba(P.charcoal, .30));
  add('cream', rgba(P.cream)); add('curtain', rgba(f.B ? P.lilac : P.butter));
  add('pot', rgba(f.B ? P.teal : P.clay, .7)); add('soil', rgba(WOODS.walnut.base, .27));
  add('leaf', rgba(P.sage, .4)); add('leafLight', rgba(P.mint, .58));
  add('lamp', rgba(P.butter)); add('lilac', rgba(P.lilac, .8));
  add('tactile', rgba(P.brass, .83));

  box(M.stone, 0, .1, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.wall, 0, (.18 + f.top) / 2, f.cz, f.bw, f.top - .18, f.bd);
  box(M.skirt, 0, .285, f.cz, f.bw + .012, .21, f.bd + .012, { uv: 1.4 });
  if (f.B) terrace(M, f, row); else hipRoof(M, f, row);
  canopy(M, f, kind);
  const floor = (f.top - .18) / f.floors;
  for (let i = 0; i < f.floors; i++) {
    const frontH = f.B ? .8466666667 : .83, frontY = .73 + frontH / 2 + i * floor;
    f.wx.forEach((x, j) => window(M, x, frontY, f.front, .77, frontH, 0,
      i === 0 ? (kind ? (j ? 3 : 2) : j) : -1, j % 2 === 0));
    for (const z of f.sideZ) for (const s of [-1, 1]) {
      window(M, s * f.bw / 2, 1.145 + i * floor, z, .73, .83, s * 90, -1, i % 2 === 1);
    }
  }
  for (const s of [-1, 1]) window(M, s * f.bw * .25, 1.22, f.back, .73, .78, 180, -1, s === 1);
  entrance(M, f, row, kind); rearDoor(M, f); utilities(M, f, kind); notice(M, f, kind);
  bench(M, kind ? f.wx[1] + .08 : f.wx[0] - .08, f.front + .47, f.B ? 1.13 : 1.02);
  if (!kind) accessRamp(M, f);
  if (f.B) flowerBox(M, f, kind);
  plant(M, f.left + .25, f.front + .56, f.B ? 1.02 : .88);
  plant(M, f.right - .25, f.front + .54, .75);
  exactBounds(row);
  // The first rendered comparison showed the default bake greying the cream
  // facade and darkening the smooth slate roof. Keep the original lightness.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
