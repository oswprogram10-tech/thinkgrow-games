import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, REGIONS } from './_bundle-bld221-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Derived from the row, following the reviewed bld202 plan. C04 A is 2 cm
// shallower than that example. The offset is part of the original canopy plan.
function form(row, B) {
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.325;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.15);
  return { cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 4.13 : 2.63,
    wx: [cx - .31 * bw, cx + .30 * bw], ww: .24 * bw + .13,
    sideZ: [cz - .27 * bd, cz + .22 * bd],
    room: [cx - .25 * bw, cz - .2 * bd, .36 * bw, .55 * bd] };
}

function face(material, vertices, uv = 1.7) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const n = cross.map(q => q / Math.hypot(...cross));
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(p); return p;
}

function label(M, key, x, y, z, w, h, facing = '+z') {
  const sign = key.startsWith('sign'), [u, v, rw, rh] = REGIONS[key];
  const p = decal(sign ? M.sign : M.labels, x, y, z, w, h, facing), tw = sign ? 512 : 256;
  p.uvs = [u / tw, (v + rh) / 256, (u + rw) / tw, (v + rh) / 256,
    (u + rw) / tw, v / 256, u / tw, v / 256];
  return p;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

// Four walls with genuine window/door recesses, flat colours and no hidden wall
// across a pane. The original C04 restaurants are enclosed, not cut-away rooms.
function wall(mat, center, width, bottom, top, openings, side = false) {
  const lo = center[0] - width / 2, hi = center[0] + width / 2;
  const cuts = [...new Set([bottom, top, ...openings.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2])])].sort((a, b) => a - b);
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1];
    if (a < bottom - 1e-6 || b > top + 1e-6) continue;
    const mid = (a + b) / 2;
    const holes = openings.filter(o => Math.abs(mid - o.y) < o.h / 2)
      .map(o => [Math.max(lo, o.x - o.w / 2), Math.min(hi, o.x + o.w / 2)]).sort((a, b) => a[0] - b[0]);
    let cursor = lo;
    for (const [left, right] of [...holes, [hi, hi]]) {
      if (left > cursor + 1e-6) {
        if (side) box(mat, center[1], mid, (left + cursor) / 2, .15, b - a, left - cursor);
        else box(mat, (left + cursor) / 2, mid, center[1], left - cursor, b - a, .15);
      }
      cursor = Math.max(cursor, right);
    }
  }
}

function hipRoof(M, f, row) {
  const hw = row.w / 2 - .05, hd = (f.bd + .4) / 2, eave = 2.63, ridge = 3.33;
  const fl = [-hw, eave, f.cz + hd], fr = [hw, eave, f.cz + hd];
  const bl = [-hw, eave, f.cz - hd], br = [hw, eave, f.cz - hd];
  const rl = [-hw / 2, ridge, f.cz], rr = [hw / 2, ridge, f.cz];
  for (const v of [[fl, fr, rr, rl], [br, bl, rl, rr], [bl, fl, rl], [fr, br, rr]]) face(M.roof, v);
  for (const s of [-1, 1]) {
    box(M.slate, 0, eave, f.cz + s * hd, hw * 2, .12, .10);
    box(M.slate, s * hw, eave, f.cz, .10, .12, hd * 2);
  }
  roundedBox(M.slate, 0, 3.32, f.cz, hw, .02, .07, .008, soft);
  // The original terracotta flue and cream cap determine A's full 3.53 m height.
  const x = f.cx - .30 * f.bw, z = f.cz - .20 * f.bd;
  box(M.flue, x, 3.075, z, .25, .75, .30);
  box(M.trim, x, row.h - .04, z, .36, .08, .40);
}

function terraceRoof(M, f, row) {
  box(M.slate, f.cx, 4.195, f.cz, f.bw + .4, .13, f.bd + .4);
  // Original 10 cm parapet; the middle remains an exposed, dark slate deck.
  for (const s of [-1, 1]) {
    box(M.wall, f.cx + s * (f.bw / 2 + .2), 4.27, f.cz, .10, .28, f.bd + .4);
    box(M.wall, f.cx, 4.27, f.cz + s * (f.bd / 2 + .2), f.bw + .4, .28, .10);
  }
  const [x, z, w, d] = f.room, rw = w + .4, rd = d + .4;
  box(M.stone, x, 4.22, z, w + .15, .16, d + .15);
  box(M.wall, x, 4.625, z, w, .65, d);
  const l = x - rw / 2, r = x + rw / 2, back = z - rd / 2, front = z + rd / 2;
  face(M.roof, [[l, 4.95, front], [r, 4.95, front], [r, 5.65, z], [l, 5.65, z]]);
  face(M.roof, [[r, 4.95, back], [l, 4.95, back], [l, 5.65, z], [r, 5.65, z]]);
  face(M.slate, [[l, 4.95, back], [l, 4.85, back], [l, 4.85, front], [l, 4.95, front], [l, 5.65, z]]);
  face(M.slate, [[r, 4.95, front], [r, 4.85, front], [r, 4.85, back], [r, 4.95, back], [r, 5.65, z]]);
  for (const s of [-1, 1]) box(M.slate, x, 4.90, z + s * rd / 2, rw, .12, .09);
  roundedBox(M.slate, x, row.h - .0433, z, rw, .0866, .10, .015, soft);
  // Visible access leaf and a kitchen louvre on the full rooftop room.
  box(M.door, x + .24, 4.60, z + d / 2 + .015, .40, .54, .03);
  for (const s of [-1, 1]) box(M.trim, x + .24 + s * .22, 4.60, z + d / 2 + .022, .04, .59, .044);
  box(M.brass, x + .37, 4.61, z + d / 2 + .046, .02, .07, .026);
  box(M.dark, x - .45, 4.60, z + d / 2 + .015, .40, .27, .03);
  for (let i = 0; i < 4; i++) box(M.steel, x - .45, 4.50 + i * .065, z + d / 2 + .04, .34, .018, .02);
}

function seafoodDisplay(M, w, h, upper, side, B) {
  // Shallow interior vignettes lie within the cream frame and behind its glazing
  // bars. The background stays the original, clean, opaque mint glass colour.
  for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .12), .02, .074, .085, h - .18, .012);
  if (upper) {
    box(M.wood, 0, -.19, .08, w * .62, .035, .06);
    box(M.pot, w * .20, -.10, .081, .11, .13, .025);
    for (const dx of [-.045, .03]) box(M.leaf, w * .20 + dx, -.005, .081, .065, .10, .025);
    box(M.trim, -w * .19, -.11, .082, .15, .025, .04);
    return;
  }
  box(M.wood, 0, -h * .30, .079, w - .20, .04, .07);
  for (let i = 0; i < (side ? 2 : 3); i++) {
    const x = (i - (side ? .5 : 1)) * w * .25;
    // Plates, bowls and sea-blue napkins read as a set restaurant table.
    box(M.trim, x, -h * .30 + .04, .08, side ? .13 : .19, .035, .04);
    box(i === 1 ? M.sky : M.butter, x, -h * .30 + .075, .082, side ? .09 : .13, .03, .025);
  }
  const x = -w * .21;
  box(B ? M.sky : M.mint, x, .10, .079, .075, .20, .025);
  box(M.brass, x, .22, .079, .04, .04, .025);
  box(M.trim, w * .18, .10, .081, .16, .21, .018);
  const cx = w * .18;
  face(M.door, [[cx - .045, .10, .099], [cx - .01, .075, .099], [cx + .045, .10, .099], [cx - .01, .125, .099]]);
  face(M.door, [[cx - .04, .10, .100], [cx - .072, .124, .100], [cx - .072, .076, .100]]);
}

function window(M, x, y, z, w, h, angle = 0, upper = false, side = false, B = false) {
  local(x, y, z, angle, () => {
    const t = .065;
    box(M.glass, 0, 0, .05, w - .13, h - .13, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - t / 2), 0, .045, t, h, .075);
      box(M.trim, 0, s * (h / 2 - t / 2), .045, w - .13, t, .075);
    }
    seafoodDisplay(M, w - .08, h - .08, upper, side, B);
    box(M.trim, 0, 0, .111, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .111, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .105, w + .09, .07, .19);
  });
}

function canopy(M, f, row, B) {
  const y = B ? 2.215 : 2.015, depth = B ? 1.35 : .9;
  const w = f.bw + (B ? .45 : .2), z0 = f.front - (B ? .025 : .02);
  if (B) {
    // Partition the L at the corner: no coplanar overlapping top faces.
    box(M.canopy, f.cx, y, z0 + .15 + .6, w, .13, 1.20);
    box(M.canopy, f.cx - .175, y, z0 + .075, f.bw + .10, .13, .15);
    box(M.canopy, f.right + .20, y, f.cz, .65, .13, f.bd + .25);
    for (const s of [-1, 1]) box(M.post, f.cx + s * (w / 2 - .1), 1.075, row.d / 2 - .1, .10, 2.15, .10);
  } else box(M.canopy, f.cx, y, z0 + depth / 2, w, .13, depth);
  const front = z0 + depth;
  // A tiny cloth valance adds rhythm without replacing the solid canopy slab.
  box(M.canopy, f.cx, y - .088, front - .018, w, .046, .028);
  const n = Math.round(w / .36);
  for (let i = 0; i < n; i += 2) box(M.trim, f.cx - w / 2 + (i + .5) * w / n, y - .088, front - .006, w / n * .53, .046, .008);
  const sy = B ? 2.705 : 2.545, sz = f.front + .395, bottom = sy - .375, top = y + .065;
  for (const s of [-1, 1]) box(M.dark, f.cx + s * .57, (bottom + top) / 2, sz, .04, bottom - top, .045);
  roundedBox(M.signEdge, f.cx, sy, sz, 1.65, .75, .09, .02, soft);
  label(M, B ? 'signB' : 'signA', f.cx, sy, sz + .051, 1.57, .65);
  // Short back braces tie the standing board to the wall.
  for (const s of [-1, 1]) box(M.dark, f.cx + s * .57, sy - .24, (f.front + sz) / 2, .04, .045, sz - f.front);
  for (const x of f.wx) {
    box(M.dark, x, y - .078, f.front + .25, .23, .026, .16);
    box(M.lamp, x, y - .097, f.front + .25, .17, .012, .115);
  }
}

function entrance(M, f, row, B) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('C04 restaurant entrance must face +z');
  const bottom = .14, top = B ? 2.08 : 1.86, height = top - bottom, reveal = z - f.front;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .415, (top + bottom) / 2, f.front + reveal / 2, .07, height, reveal);
    box(M.trim, x + s * .415, (top + bottom) / 2, z - .02, .07, height, .09);
  }
  box(M.trim, x, top - .035, f.front + reveal / 2, .90, .07, reveal);
  box(M.door, x, bottom + (height - .09) / 2, z - .03, .76, height - .09, .06);
  for (const s of [-1, 1]) box(M.brass, x + s * .23, .95, z + .009, .018, 1.35, .018);
  box(M.brass, x + .25, .94, z + .045, .028, .20, .055);
  box(M.brass, x, .28, z + .012, .65, .055, .018);
  label(M, 'open', x, B ? 1.60 : 1.48, z + .015, .37, .13);
  box(M.stone, x, .04, z + .025, .98, .08, .32);
  box(M.trim, x, .105, z - .075, .90, .05, .24);
  box(M.dark, x, .134, z - .07, .63, .008, .16);
  // The lamp mounts to the lintel under the existing canopy.
  box(M.dark, x, top + .027, z - .07, .23, .07, .15);
  box(M.lamp, x, top + .027, z + .012, .16, .04, .014);
  box(M.signEdge, x + .62, 1.64, f.front + .035, .28, .17, .07);
  label(M, B ? 'numberB' : 'numberA', x + .62, 1.64, f.front + .077, .25, .13);
}

function rearDoor(M, f) {
  const x = f.cx - .29 * f.bw;
  local(x, 0, f.back, 180, () => {
    for (const s of [-1, 1]) box(M.trim, s * .37, .965, .04, .07, 1.57, .08);
    box(M.trim, 0, 1.715, .04, .81, .07, .08);
    box(M.door, 0, .905, .105, .65, 1.45, .06);
    for (const dx of [-.20, 0, .20]) box(M.brass, dx, .905, .145, .016, 1.23, .014);
    box(M.brass, .23, .93, .177, .025, .16, .04);
    box(M.stone, 0, .04, .095, .88, .08, .20);
    box(M.trim, 0, .115, .05, .76, .07, .15);
    box(M.dark, .60, 1.68, .06, .16, .20, .12);
    box(M.lamp, .60, 1.68, .126, .105, .12, .012);
    label(M, 'delivery', .66, 1.41, .009, .51, .16);
  });
}

function barrelTable(M, f, B) {
  const x = f.cx - .32 * f.bw, z = f.front + .58;
  cylinder(M.dark, x, .06, z, .20, .12, { seg: 10, res: 8 });
  cylinder(M.post, x, .41, z, .313, .58, { seg: 12, res: 8 });
  for (const y of [.22, .60]) cylinder(M.brass, x, y, z, .32, .025, { seg: 12, res: 8 });
  cylinder(M.wood, x, .705, z, .32, .035, { seg: 12, res: 8 });
  cylinder(M.trim, x - .10, .735, z, .10, .025, { seg: 10, res: 8 });
  cylinder(M.sky, x - .10, .752, z, .075, .012, { seg: 10, res: 8 });
  cylinder(B ? M.sky : M.mint, x + .14, .775, z - .06, .038, .10, { seg: 8, res: 8 });
  for (const dx of [.04, .067]) box(M.brass, x + dx, .73, z + .12, .012, .012, .20);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * .53, .10, z, .17, .20, .20);
    roundedBox(M.trim, x + s * .53, .27, z, .25, .30, .28, .015, soft);
    box(B ? M.sky : M.butter, x + s * .53, .431, z, .24, .025, .27);
  }
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .12 * scale, z, .13 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, floor + .245 * scale, z, .14 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .266 * scale, z, .11 * scale, .01, { seg: 8, res: 8 });
  box(M.leaf, x, floor + .39 * scale, z, .025, .27 * scale, .025);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, y = floor + (.40 + i % 2 * .085) * scale;
    const p = roundedBox(i % 2 ? M.mintLeaf : M.leaf, x + Math.cos(a) * .065 * scale, y, z + Math.sin(a) * .055 * scale,
      .19 * scale, .11 * scale, .14 * scale, .035 * scale, soft);
    transform(p, { rotY: -a * 180 / Math.PI, about: [x, y, z] });
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .38, .185, z, .055, .37, .28);
    box(M.dark, x + s * .38, .54, z - .105, .035, .38, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .40, z - .095 + i * .095, 1.04, .055, .08);
  for (const y of [.57, .68]) box(M.wood, x, y, z - .12, 1.04, .075, .035);
}

function menuBoard(M, x, z, B) {
  const angle = -10, y = .37;
  const p = roundedBox(M.wood, x, y, z, .46, .68, .055, .012, soft);
  transform(p, { rotX: angle, about: [x, y, z] });
  const art = label(M, B ? 'menuB' : 'menuA', x, y, z + .033, .40, .59);
  transform(art, { rotX: angle, about: [x, y, z] });
  for (const s of [-1, 1]) {
    box(M.wood, x + s * .17, .10, z - .045, .045, .20, .045);
    const leg = box(M.wood, x + s * .17, .25, z - .22, .045, .50, .045);
    transform(leg, { rotX: 15, about: [x + s * .17, .25, z - .22] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
  }
}

function utilities(M, f, B) {
  const x = f.cx + .12 * f.bw, y = B ? 2.85 : 1.96;
  local(x, 0, f.back, 180, () => {
    for (const s of [-1, 1]) {
      box(M.dark, s * .27, y - .2525, .105, .045, .045, .21);
      box(M.dark, s * .27, y - .17, .02, .045, .23, .04);
    }
    roundedBox(M.trim, 0, y, .115, .78, .46, .19, .025, soft);
    cylinder(M.dark, -.16, y, .219, .15, .014, { axis: 'z', seg: 12, res: 8 });
    cylinder(M.steel, -.16, y, .23, .045, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.16, y + i * .05, .239, .26, .012, .012);
    for (let i = 0; i < 4; i++) box(M.steel, .21, y - .12 + i * .08, .219, .17, .017, .012);
    box(M.trim, .42, y - .35, .035, .035, .55, .035);
  });
  for (const sx of [-1, 1]) {
    const xx = f.cx + sx * (f.bw / 2 - .12), zz = f.back - .06;
    cylinder(M.pipe, xx, (f.top + .15) / 2, zz, .032, f.top - .15, { seg: 8, res: 8 });
    for (let yy = .45; yy < f.top; yy += 1.2) box(M.brass, xx, yy, f.back - .038, .085, .035, .076);
    cylinder(M.pipe, xx, .15, f.back - .09, .032, .10, { axis: 'z', seg: 8, res: 8 });
    box(M.pipe, xx, f.top - .025, f.back - .12, .064, .05, .24);
  }
  box(M.pipe, f.cx, f.top - .035, f.back - .045, f.bw - .2, .065, .07);
  for (let i = 0; i < 2; i++) {
    const xx = f.cx + f.bw * .29 + i * .38, zz = f.back - .105;
    roundedBox(i ? M.pot : M.door, xx, .24, zz, .30, .48, .19, .02, soft);
    box(M.dark, xx, .497, zz, .32, .034, .21);
    box(M.dark, xx, .44, zz - .102, .14, .035, .012);
    label(M, i ? 'food' : 'recycle', xx, .25, zz - .107, .18, .16, '-z');
  }
  if (B) {
    const xx = f.cx + f.bw * .27, zz = f.cz - .20;
    box(M.dark, xx, 4.30, zz, .58, .08, .53);
    cylinder(M.steel, xx, 4.55, zz, .23, .42, { seg: 10, res: 8 });
    for (const yy of [4.39, 4.70]) cylinder(M.pipe, xx, yy, zz, .237, .025, { seg: 10, res: 8 });
    cylinder(M.slate, xx, 4.78, zz, .25, .05, { seg: 10, res: 8 });
    box(M.pipe, xx + .255, 4.42, zz, .06, .18, .045);
    box(M.steel, f.cx + .25, 4.35, f.cz + .7, .60, .18, .42);
    box(M.slate, f.cx + .25, 4.46, f.cz + .7, .66, .04, .48);
    for (let i = 0; i < 4; i++) box(M.dark, f.cx + .25, 4.30 + i * .032, f.cz + .917, .49, .012, .014);
  }
}

function herbBox(M, f, x) {
  box(M.pot, x, 3.065, f.front + .13, .64, .14, .22);
  box(M.soil, x, 3.14, f.front + .13, .58, .01, .16);
  for (const dx of [-.21, 0, .21]) {
    box(M.leaf, x + dx, 3.20, f.front + .13, .14, .12, .13);
    box(dx ? M.butter : M.peach, x + dx, 3.275, f.front + .13, .065, .045, .065);
  }
  for (const dx of [-.23, .23]) box(M.dark, x + dx, 2.99, f.front + .08, .035, .035, .16);
}

export default async function make(row) {
  const B = row.h > 4, f = form(row, B), materials = [], M = {};
  const mat = (name, c, extra = {}) => M[name] = materials.push({ name, color: c, ...extra }) - 1;
  mat('wall', B ? [.89, .758, .552, 1] : [.86316, .77582, .60383, 1]);
  mat('trim', [.94731, .87137, .70838, 1]);
  mat('stone', [.57758, .521, .41254, 1]);
  mat('roof', [.12214, .17789, .20156, 1], { texture: 2 });
  mat('slate', [.12214, .17789, .20156, 1]);
  mat('canopy', B ? [.48515, .15896, .08866, 1] : [.28315, .36625, .18116, 1]);
  mat('door', B ? [.085, .195, .265, 1] : [.13843, .26225, .22697, 1]);
  mat('signEdge', B ? [.085, .195, .265, 1] : [.13843, .26225, .22697, 1]);
  mat('glass', [.34670, .62396, .55834, 1]);
  mat('post', [.61721, .40198, .16513, 1]);
  mat('brass', [.65837, .43966, .14703, 1]);
  mat('flue', [.50888, .28744, .20156, 1]);
  mat('dark', rgb(P.charcoal, .38)); mat('steel', rgb(P.steel, .43));
  mat('pipe', rgb(P.teal, .48)); mat('wood', [1, 1, 1, 1], { texture: 3 });
  mat('pot', rgb(P.clay, .73)); mat('soil', rgb(WOODS.walnut.base, .27));
  mat('leaf', rgb(P.sage, .40)); mat('mintLeaf', rgb(P.mint, .55));
  mat('curtain', rgb(B ? P.peach : P.butter));
  for (const c of ['sky', 'mint', 'butter', 'peach']) mat(c, rgb(P[c]));
  mat('lamp', rgb(P.butter));
  mat('sign', [1, 1, 1, 1], { texture: 0 }); mat('labels', [1, 1, 1, 1], { texture: 1 });

  const low = f.wx.map(x => ({ x, y: 1.155, w: f.ww - .13, h: 1.08 }));
  const upper = B ? [f.wx[0], f.cx, f.wx[1]].map(x => ({ x, y: 3.555, w: .20 * f.bw, h: .62 })) : [];
  const side = f.sideZ.map(x => ({ x, y: 1.14, w: .65, h: .85 }));
  const doorTop = B ? 2.08 : 1.86;
  box(M.stone, f.cx, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  box(M.trim, f.cx, .20, f.cz, f.bw - .30, .04, f.bd - .30);
  wall(M.wall, [f.cx, f.front - .075], f.bw, .18, f.top,
    [...low, ...upper, { x: row.entrance.x, y: (.18 + doorTop) / 2, w: .76, h: doorTop - .18 }]);
  wall(M.wall, [f.cz, f.right - .075], f.bd - .15, .18, f.top, side, true);
  wall(M.wall, [f.cz, f.left + .075], f.bd - .15, .18, f.top, [], true);
  wall(M.wall, [f.cx, f.back + .075], f.bw, .18, f.top,
    [{ x: f.cx - .29 * f.bw, y: .905, w: .65, h: 1.45 }]);
  box(M.wall, f.cx, f.top - .05, f.cz, f.bw - .30, .10, f.bd - .30);
  if (B) terraceRoof(M, f, row); else hipRoof(M, f, row);
  for (const o of low) window(M, o.x, o.y, f.front + .012, f.ww, 1.21, 0, false, false, B);
  for (const o of side) window(M, f.right + .012, o.y, o.x, .78, .98, 90, false, true, B);
  for (const o of upper) window(M, o.x, o.y, f.front + .012, o.w + .13, .75, 0, true, false, B);
  canopy(M, f, row, B); entrance(M, f, row, B); rearDoor(M, f);
  barrelTable(M, f, B); utilities(M, f, B);
  bench(M, f.wx[1] + .02, f.front + .48);
  menuBoard(M, row.entrance.x + .88, f.front + .51, B);
  plant(M, f.right - .14, f.front + .66, B ? 1.07 : .93);
  if (B) herbBox(M, f, f.wx[1]);
  else {
    box(M.wood, f.right + .09, .44, f.sideZ[1], .18, .04, .30);
    for (const dz of [-.10, .10]) box(M.dark, f.right + .065, .385, f.sideZ[1] + dz, .13, .07, .035);
    plant(M, f.right + .10, f.sideZ[1], .58, .46);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
