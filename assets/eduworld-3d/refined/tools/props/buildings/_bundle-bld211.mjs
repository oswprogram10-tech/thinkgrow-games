// T08 charging lounges and open three-bay workshops. The A gable, B barrel
// vault, side office, broad solid charging canopies and slim original posts
// retain their measured profiles. All coordinates are metres, front is +z.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld211-art.mjs';

const M = { wall: 0, trim: 1, stone: 2, roof: 3, edge: 4, canopy: 5, door: 6,
  glass: 7, clear: 8, metal: 9, steel: 10, brass: 11, wood: 12, floor: 13,
  inside: 14, lamp: 15, leaf: 16, pot: 17, soil: 18, accent: 19, red: 20,
  rubber: 21, names: 22, labels: 23, car: 24, post: 25 };
const rgba = (c, k = 1) => [...c.map((v) => v * k / 255), 1];
const simpleCylinder = (mat, x, y, z, r, h, extra = {}) =>
  cylinder(mat, x, y, z, r, h, { seg: 8, res: 10, ...extra });

function face(mat, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), normal = n.map((v) => v / length);
  const p = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap((v) => [v[0], v[2]]), indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k]))),
      max: [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k]))) } };
  allParts().push(p); return p;
}

function panel(mat, x, y, z, w, h, facing = '+z', region = [0, 0, 1, 1]) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, uw, vh] = region;
  p.uvs = p.uvs.map((n, i) => i % 2 ? v + n * vh : u + n * uw);
  return p;
}
const label = (index, x, y, z, w, h = w, facing = '+z') =>
  panel(M.labels, x, y, z, w, h, facing, [(index % 4) / 4, Math.floor(index / 4) / 4, 0.25, 0.25]);

function wall(axis, plane, sign, lo, hi, y0, y1, holes = [], mat = M.wall, t = 0.15) {
  const levels = [...new Set([y0, y1, ...holes.flatMap((h) => [Math.max(y0, h.y0), Math.min(y1, h.y1)])])]
    .filter((y) => y >= y0 && y <= y1).sort((a, b) => a - b);
  for (let j = 1; j < levels.length; j++) {
    const a = levels[j - 1], b = levels[j];
    const cuts = holes.filter((h) => h.y0 < b && h.y1 > a).sort((u, v) => u.lo - v.lo);
    let at = lo;
    for (const cut of [...cuts, { lo: hi, hi }]) {
      const end = Math.min(hi, cut.lo);
      if (end > at + 0.0001) {
        const c = (at + end) / 2, cy = (a + b) / 2;
        if (axis === 'z') box(mat, c, cy, plane - sign * t / 2, end - at, b - a, t);
        else box(mat, plane - sign * t / 2, cy, c, t, b - a, end - at);
      }
      at = Math.max(at, cut.hi);
    }
  }
}
const opening = (c, w, y, h) => ({ lo: c - w / 2, hi: c + w / 2, y0: y - h / 2, y1: y + h / 2 });

function windowUnit(axis, plane, normal, c, y, w, h, translucent = false, coffee = false) {
  const side = axis === 'x';
  const part = (mat, u, yy, offset, ww, hh, dd) => side
    ? box(mat, plane + offset, yy, c + u, dd, hh, ww)
    : box(mat, c + u, yy, plane + offset, ww, hh, dd);
  for (const s of [-1, 1]) {
    part(M.trim, s * (w / 2 + 0.0325), y, normal * 0.05, 0.065, h + 0.13, 0.075);
    part(M.trim, 0, y + s * (h / 2 + 0.0325), normal * 0.05, w, 0.065, 0.075);
  }
  // The pane is flat, retains the original mint colour, and sits behind bars.
  const facing = `${normal > 0 ? '+' : '-'}${axis}`;
  if (side) panel(translucent ? M.clear : M.glass, plane + normal * 0.088, y, c, w, h, facing);
  else panel(translucent ? M.clear : M.glass, c, y, plane + normal * 0.088, w, h, facing);
  part(M.trim, 0, y, normal * 0.113, 0.035, h, 0.024);
  part(M.trim, 0, y - 0.0475, normal * 0.113, w, 0.035, 0.024);
  part(M.trim, 0, y - h / 2 - 0.07, normal * 0.105, w + 0.22, 0.07, 0.19);
  // Shelves, bottles, a service display and a warm ceiling strip behind glass.
  part(M.inside, 0, y, -normal * 0.29, w + 0.01, h, 0.025);
  part(M.wood, 0, y - h / 2 + 0.08, -normal * 0.07, w - 0.03, 0.04, 0.28);
  if (coffee) {
    part(M.steel, -w * 0.20, y - h * 0.22, -normal * 0.11, w * 0.28, h * 0.34, 0.12);
    part(M.metal, -w * 0.20, y - h * 0.18, -normal * 0.03, w * 0.18, h * 0.13, 0.025);
    for (let i = 0; i < 2; i++) part(M.pot, w * (0.10 + i * 0.22), y - h * 0.31,
      -normal * 0.04, w * 0.12, h * 0.17, 0.10);
  } else {
    part(M.door, 0, y + 0.08, -normal * 0.09, w * 0.44, h * 0.35, 0.04);
    part(M.accent, 0, y + 0.08, -normal * 0.062, w * 0.34, h * 0.23, 0.014);
    for (let i = 0; i < 3; i++) part([M.red, M.leaf, M.brass][i], (i - 1) * w * 0.23,
      y - h * 0.32, -normal * 0.05, w * 0.12, h * 0.18, 0.10);
  }
  part(M.lamp, 0, y + h / 2 - 0.07, -normal * 0.12, w * 0.50, 0.028, 0.06);
}

function door(x, z, { w = 0.72, h = 1.4, base = 0.18, back = false, edgeZ, smallCanopy = false,
  frontLimit = Infinity } = {}) {
  const n = back ? -1 : 1, facing = back ? '-z' : '+z';
  box(M.door, x, base + h / 2, z - n * 0.03, w, h, 0.06);
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + 0.04), base + h / 2 + 0.025,
    z - n * 0.07, 0.08, h + 0.13, 0.10);
  box(M.trim, x, base + h + 0.075, z - n * 0.07, w + 0.16, 0.09, 0.10);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * w * 0.30, base + h / 2, z + n * 0.012,
    0.018, h - 0.20, 0.014);
  box(M.brass, x + w * 0.29, base + h * 0.53, z + n * 0.029, 0.034, 0.13, 0.036);
  // Frame returns fill the short gap to the old wall, without an extra facade.
  if (edgeZ !== undefined && Math.abs(z - edgeZ) > 0.04) {
    for (const s of [-1, 1]) box(M.wall, x + s * (w / 2 + 0.055), base + h / 2,
      (z + edgeZ) / 2, 0.07, h, Math.abs(z - edgeZ));
  }
  const stepDepth = back ? 0.145 : 0.25;
  const stepCenter = back ? z - 0.005 : Math.min(z + 0.005, frontLimit - stepDepth / 2);
  box(M.stone, x, 0.04, stepCenter, w + 0.22, 0.08, stepDepth);
  box(M.stone, x, 0.11, z - n * 0.065, w + 0.15, 0.06, 0.18);
  box(M.metal, x + w / 2 + 0.13, base + h + 0.055, z - n * 0.09, 0.12, 0.18, 0.13);
  box(M.lamp, x + w / 2 + 0.13, base + h + 0.055, z - n * 0.018, 0.08, 0.11, 0.025);
  if (!back) label(0, x, base + h * 0.70, z + 0.025, w * 0.43, 0.14);
  else label(10, x, base + h * 0.70, z - 0.025, w * 0.48, 0.16, facing);
  if (smallCanopy) {
    box(M.canopy, x, base + h + 0.24, z - n * 0.025, w + 0.26, 0.07, 0.26);
    for (const s of [-1, 1]) box(M.metal, x + s * w * 0.38, base + h + 0.14,
      z - n * 0.08, 0.025, 0.15, 0.17);
  }
}

function plant(x, z, scale = 1, floor = 0) {
  simpleCylinder(M.pot, x, floor + 0.14 * scale, z, 0.13 * scale, 0.28 * scale);
  simpleCylinder(M.trim, x, floor + 0.28 * scale, z, 0.145 * scale, 0.035 * scale, { caps: false });
  simpleCylinder(M.soil, x, floor + 0.295 * scale, z, 0.12 * scale, 0.012);
  box(M.leaf, x, floor + 0.40 * scale, z, 0.025, 0.22 * scale, 0.025);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2, xx = x + Math.cos(angle) * 0.07 * scale, zz = z + Math.sin(angle) * 0.07 * scale;
    const p = box(M.leaf, xx, floor + (0.39 + (i % 2) * 0.10) * scale, zz, 0.15 * scale, 0.07 * scale, 0.08 * scale);
    transform(p, { rotY: -i * 90, rotZ: i % 2 ? 20 : -20, about: [xx, floor + 0.4 * scale, zz] });
  }
  simpleCylinder(M.brass, x, floor + 0.56 * scale, z, 0.045 * scale, 0.045, { seg: 6 });
}

function bench(x, z, floor = 0, w = 0.94) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * 0.37, floor + 0.18, z, 0.045, 0.36, 0.28);
    box(M.metal, x + s * w * 0.37, floor + 0.46, z - 0.12, 0.035, 0.34, 0.035);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, x, floor + 0.38, z + i * 0.09, w, 0.045, 0.072);
  for (const y of [0.51, 0.62]) box(M.wood, x, floor + y, z - 0.12, w, 0.065, 0.035);
}

function bins(x, z, floor = 0) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.25;
    roundedBox(i ? M.leaf : M.door, xx, floor + 0.24, z, 0.22, 0.46, 0.22, 0.016, { res: 2, seg: 1 });
    box(M.metal, xx, floor + 0.485, z, 0.24, 0.04, 0.24);
    label(9, xx, floor + 0.29, z + 0.118, 0.15, 0.12);
  }
}

function condenser(plane, z, y, depth = 0.26) {
  const x = plane + depth / 2 + 0.012;
  for (const s of [-1, 1]) {
    box(M.metal, plane + depth * 0.35, y - 0.215, z + s * 0.21, depth * 0.70, 0.04, 0.055);
    box(M.metal, plane + 0.025, y - 0.13, z + s * 0.21, 0.05, 0.18, 0.055);
  }
  roundedBox(M.steel, x, y, z, depth, 0.40, 0.57, 0.015, { seg: 1, res: 2 });
  simpleCylinder(M.metal, x + depth / 2 + 0.008, y, z + 0.055, 0.145, 0.015, { axis: 'x', seg: 10 });
  simpleCylinder(M.steel, x + depth / 2 + 0.019, y, z + 0.055, 0.095, 0.01, { axis: 'x' });
  for (let i = -2; i <= 2; i++) box(M.metal, x + depth / 2 + 0.025, y + i * 0.045,
    z + 0.055, 0.01, 0.012, 0.25);
  box(M.brass, plane + 0.035, y - 0.42, z - 0.23, 0.023, 0.41, 0.023);
}

function drain(x, back, top) {
  simpleCylinder(M.edge, x, top / 2, back - 0.045, 0.027, top);
  for (const y of [0.30, 1.20, top - 0.18]) box(M.steel, x, y, back - 0.025, 0.07, 0.025, 0.07);
  box(M.edge, x, 0.07, back - 0.062, 0.055, 0.07, 0.10);
}

function lowVent(x, z, y, w = 0.70, d = 0.46) {
  box(M.steel, x, y + 0.08, z, w, 0.16, d);
  box(M.edge, x, y + 0.175, z, w + 0.05, 0.03, d + 0.05);
  for (let i = -2; i <= 2; i++) box(M.metal, x + i * w * 0.15, y + 0.197, z, 0.028, 0.015, d * 0.75);
}

function chargingPost(x, z) {
  box(M.stone, x, 0.055, z, 0.41, 0.11, 0.36);
  roundedBox(M.trim, x, 0.575, z, 0.35, 0.95, 0.30, 0.022, { seg: 1, res: 2 });
  box(M.canopy, x, 0.13, z, 0.36, 0.06, 0.31);
  panel(M.labels, x, 0.77, z + 0.158, 0.25, 0.22, '+z', [0, 0.75, 0.5, 0.25]);
  simpleCylinder(M.brass, x - 0.075, 0.56, z + 0.16, 0.027, 0.015, { axis: 'z', seg: 6 });
  box(M.metal, x + 0.075, 0.54, z + 0.16, 0.035, 0.05, 0.02);
  box(M.metal, x + 0.19, 0.73, z + 0.02, 0.045, 0.15, 0.09);
  box(M.door, x + 0.22, 0.77, z + 0.04, 0.05, 0.13, 0.07);
  const points = [[0.21, 0.70], [0.24, 0.53], [0.25, 0.29], [0.14, 0.22], [0.05, 0.30], [0.07, 0.52]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const xx = x + (a[0] + b[0]) / 2, yy = (a[1] + b[1]) / 2;
    const p = box(M.rubber, xx, yy, z + 0.185, 0.025, Math.hypot(dx, dy), 0.025);
    transform(p, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, about: [xx, yy, z + 0.185] });
  }
}

function lounge(row, B) {
  const { w: W, d: D, h: H } = row;
  const bw = W * 0.75 - 1.125, left = -bw / 2, right = bw / 2;
  const f = D / 2 - 2.50, b = -D / 2 + 0.25, cz = (f + b) / 2, bd = f - b;
  const wins = [-1, 1].map((s) => ({ c: s * bw * 0.2933333333, w: 0.75, y: 1.165, h: 1.0 }));
  const backX = 0.65, backWin = { c: -0.78, w: 0.86, y: 1.47, h: 0.74 };
  const sideWin = { c: cz + 0.50, w: 1.12, y: 1.31, h: 0.94 };
  box(M.stone, 0, 0.10, cz, bw + 0.15, 0.16, bd + 0.15);
  box(M.floor, 0, 0.19, cz, bw - 0.25, 0.02, bd - 0.25);
  wall('z', f, 1, left, right, 0.18, 2.48,
    [opening(0, 0.74, 0.88, 1.4), ...wins.map((v) => opening(v.c, v.w, v.y, v.h))]);
  wall('z', b, -1, left, right, 0.18, 2.48,
    [opening(backX, 0.65, 0.99, 1.62), opening(backWin.c, backWin.w, backWin.y, backWin.h)]);
  wall('x', left, -1, b, f, 0.18, 2.48);
  wall('x', right, 1, b, f, 0.18, 2.48, [opening(sideWin.c, sideWin.w, sideWin.y, sideWin.h)]);
  box(M.roof, 0, 2.545, cz, bw + 0.40, 0.13, bd + 0.40);
  for (const s of [-1, 1]) {
    box(M.wall, s * (bw / 2 + 0.20), 2.62, cz, 0.10, 0.28, bd + 0.40);
    box(M.wall, 0, 2.62, cz + s * (bd / 2 + 0.20), bw + 0.40, 0.28, 0.10);
  }
  for (const v of wins) {
    windowUnit('z', f, 1, v.c, v.y, v.w, v.h, false, B);
    const y = 0.43;
    for (const s of [-1, 1]) box(M.metal, v.c + s * 0.25, y - 0.04, f + 0.12, 0.03, 0.10, 0.16);
    box(M.pot, v.c, y + 0.035, f + 0.18, 0.59, 0.15, 0.21);
    box(M.soil, v.c, y + 0.115, f + 0.18, 0.53, 0.013, 0.15);
    for (let i = -1; i <= 1; i++) {
      box(M.leaf, v.c + i * 0.18, y + 0.17, f + 0.18, 0.11, 0.11, 0.09);
      if (i !== 0) box(M.brass, v.c + i * 0.18, y + 0.23, f + 0.18, 0.045, 0.045, 0.04);
    }
  }
  windowUnit('x', right, 1, sideWin.c, sideWin.y, sideWin.w, sideWin.h, true, true);
  windowUnit('z', b, -1, backWin.c, backWin.y, backWin.w, backWin.h, true);
  // Catalog approach is 15 cm beyond the canopy. Retain the original facade
  // door and an unobstructed center approach instead of inventing a long hall.
  const entranceX = row.entrance?.x ?? 0;
  door(entranceX, f + 0.155);
  door(backX, b - 0.03, { w: 0.65, h: 1.62, back: true });
  box(M.door, 0, 2.04, f + 0.12, 2.44, 0.52, 0.09);
  panel(M.names, 0, 2.04, f + 0.171, 2.34, 0.46, '+z', [0, B ? 0.25 : 0, 1, 0.25]);
  box(M.door, 0.63, 1.54, f + 0.065, 0.29, 0.23, 0.08);
  label(1, 0.63, 1.54, f + 0.111, 0.25, 0.18);
  box(M.metal, -0.62, 1.26, f + 0.06, 0.25, 0.28, 0.10);
  box(M.brass, -0.62, 1.32, f + 0.116, 0.15, 0.025, 0.015);
  // Full inherited 2.7 m canopy depth; two 10 cm timber posts remain separate.
  const cy = H - 0.065, canopyBack = D / 2 - 2.70;
  box(M.canopy, 0, cy, D / 2 - 1.35, W, 0.13, 2.70);
  for (const s of [-1, 1]) {
    const px = s * (W / 2 - 0.10), pz = D / 2 - 0.10;
    box(M.post, px, (H - 0.13) / 2, pz, 0.10, H - 0.13, 0.10);
    box(M.metal, px, 0.055, pz, 0.115, 0.11, 0.115);
    box(M.metal, px, H - 0.23, pz - 0.13, 0.06, 0.18, 0.32);
    // Small enamel status plates clip to the original posts, below the beam.
    const plateX = px - s * 0.055;
    box(M.door, plateX, H - 0.47, pz + 0.045, 0.29, 0.17, 0.035);
    label(s < 0 ? 2 : B ? 8 : 11, plateX, H - 0.47, pz + 0.069, 0.25, 0.125);
    // Rear brackets physically connect the raised B canopy to the roof edge.
    const supportH = H - 0.13 - 2.61;
    box(M.post, s * (right - 0.08), 2.61 + supportH / 2, canopyBack + 0.14,
      0.10, supportH, 0.10);
  }
  box(M.canopy, 0, H - 0.155, D / 2 - 0.025, W - 0.06, 0.05, 0.045);
  for (let i = -1; i <= 1; i++) box(M.lamp, i * W * 0.25, H - 0.145,
    D / 2 - 1.05, 0.60, 0.025, 0.075);
  for (const s of [-1, 1]) {
    const x = s * bw * 0.4266666667, z = f + 1.05;
    chargingPost(x, z);
    // Paint only, with no added paving slab around the original footprint.
    label(14, x, 0.003, D / 2 - 0.45, 0.37, 0.37, 'up');
    for (const side of [-1, 1]) box(M.brass, x + side * 0.43, 0.006,
      D / 2 - 0.50, 0.025, 0.012, 0.82);
  }
  const benchX = left - 0.61;
  bench(benchX, f + 0.94, 0, 0.86);
  plant(benchX - 0.15, D / 2 - 0.48, 0.94);
  plant(right + 0.52, b + 0.62, 0.85);
  bins(right + 0.38, f + 0.63);
  condenser(right, cz - 0.45, 1.52, 0.26);
  for (const s of [-1, 1]) drain(s * (right - 0.10), b, 2.53);
  lowVent(0.65, b + 0.74, 2.61, 0.73, 0.49);
  if (B) {
    simpleCylinder(M.steel, -0.68, 2.82, b + 0.70, 0.22, 0.42, { seg: 10 });
    for (const y of [2.67, 2.98]) simpleCylinder(M.brass, -0.68, y, b + 0.70, 0.228, 0.025, { seg: 10, caps: false });
    simpleCylinder(M.edge, -0.68, 3.045, b + 0.70, 0.235, 0.03, { seg: 10 });
  }
  box(M.steel, left + 0.40, 0.95, b - 0.055, 0.38, 0.53, 0.10);
  label(11, left + 0.40, 1.01, b - 0.112, 0.18, 0.15, '-z');
  box(M.edge, left + 0.40, 0.44, b - 0.04, 0.027, 0.48, 0.027);
}

function gableRoof(g) {
  const xl = -g.W / 2, xr = g.W / 2, zb = -3.571, zf = 3.479, ridge = -0.046;
  const eave = 3.23, peak = 4.13, slab = 0.06;
  for (const [outer, front] of [[zb, false], [zf, true]]) {
    const top = front ? [[xl, peak, ridge], [xr, peak, ridge], [xr, eave, outer], [xl, eave, outer]]
      : [[xl, eave, outer], [xr, eave, outer], [xr, peak, ridge], [xl, peak, ridge]];
    top.reverse();
    face(M.roof, top);
    face(M.roof, top.map(([x, y, z]) => [x, y - slab, z]).reverse());
  }
  for (const [x, flip] of [[xl, true], [xr, false]]) {
    const v = [[x, eave, zb], [x, peak, ridge], [x, eave, zf]];
    face(M.roof, flip ? v.reverse() : v);
  }
  for (const z of [-3.571, 3.479]) box(M.edge, 0, 3.28, z, g.W, 0.12, 0.09);
  // The little folded ridge cap sets the original 4.1983 m maximum exactly.
  face(M.edge, [[xl, g.H, ridge], [xr, g.H, ridge], [xr, peak, ridge - 0.05], [xl, peak, ridge - 0.05]]);
  face(M.edge, [[xl, peak, ridge + 0.05], [xr, peak, ridge + 0.05], [xr, g.H, ridge], [xl, g.H, ridge]]);
  // Low roof box, supported at both ends of the sloping roof.
  const z = -2.40, roofY = (zz) => eave + (peak - eave) * (zz - zb) / (ridge - zb);
  const base = roofY(z + 0.23);
  for (const zz of [z - 0.18, z + 0.18]) {
    const bottom = roofY(zz), height = base - bottom + 0.03;
    box(M.steel, 2.65, bottom + height / 2, zz, 0.45, height, 0.055);
  }
  lowVent(2.65, z, base + 0.02, 0.75, 0.44);
}

function barrelRoof(g) {
  const n = 16, xl = g.left - 0.15, xr = g.right + 0.15;
  const zb = -g.D / 2, zf = g.D / 2 - 0.09, cx = g.cx, half = (xr - xl) / 2;
  const profile = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n;
    return [cx - half * Math.cos(a), g.top + 0.90 * Math.sin(a)];
  });
  for (let i = 1; i < profile.length; i++) {
    const [xa, ya] = profile[i - 1], [xb, yb] = profile[i];
    const top = face(M.roof, [[xa, ya, zb], [xa, ya, zf], [xb, yb, zf], [xb, yb, zb]]);
    const bottom = face(M.roof, [[xa, ya - 0.055, zf], [xa, ya - 0.055, zb], [xb, yb - 0.055, zb], [xb, yb - 0.055, zf]]);
    // Shared analytic ellipse normals retain the original smooth barrel roof.
    const normalAt = (x, y) => {
      const nx = (x - cx) / (half * half), ny = (y - g.top) / (0.90 * 0.90), len = Math.hypot(nx, ny);
      return [nx / len, ny / len, 0];
    };
    const normals = [normalAt(xa, ya), normalAt(xa, ya), normalAt(xb, yb), normalAt(xb, yb)];
    top.normals = normals.flat();
    bottom.normals = normals.flatMap((v) => v.map((q) => -q));
    for (const [z, reverse] of [[zb, true], [zf, false]]) {
      const v = [[xa, g.top, z], [xb, g.top, z], [xb, yb, z], [xa, ya, z]];
      // The first/last face has one zero edge, so use a nondegenerate triangle.
      const points = i === 1 ? [v[0], v[1], v[2]] : i === n ? [v[0], v[1], v[3]] : v;
      face(M.trim, reverse ? points.reverse() : points);
    }
  }
  for (const x of [xl + 0.05, xr - 0.05]) box(M.edge, x, g.top - 0.035, (zb + zf) / 2,
    0.10, 0.10, zf - zb);
}

function toolCart(x, z, B) {
  for (const s of [-1, 1]) for (const t of [-1, 1]) simpleCylinder(M.rubber, x + s * 0.30, 0.27,
    z + t * 0.17, 0.09, 0.055, { axis: 'x' });
  roundedBox(B ? M.accent : M.red, x, 0.66, z, 0.76, 0.64, 0.46, 0.018, { seg: 1, res: 2 });
  box(M.metal, x, 1.01, z, 0.82, 0.06, 0.51);
  for (let i = 0; i < 3; i++) {
    box(M.edge, x, 0.48 + i * 0.17, z + 0.238, 0.64, 0.018, 0.014);
    box(M.steel, x, 0.53 + i * 0.17, z + 0.258, 0.29, 0.025, 0.035);
  }
  box(M.steel, x + 0.43, 0.90, z, 0.06, 0.05, 0.33);
  for (let i = 0; i < 2; i++) simpleCylinder(i ? M.brass : M.steel, x - 0.22 + i * 0.20,
    1.10, z, 0.055, 0.12, { seg: 6 });
}

function carOnLift(x, z, B) {
  for (const s of [-1, 1]) {
    box(M.edge, x + s * 0.88, 0.24, z - 0.18, 0.35, 0.12, 0.40);
    box(M.accent, x + s * 0.88, 1.38, z - 0.18, 0.17, 2.17, 0.23);
    box(M.brass, x + s * 0.58, 0.76, z - 0.18, 0.71, 0.11, 0.13);
    box(M.rubber, x + s * 0.40, 0.85, z - 0.18, 0.14, 0.09, 0.18);
    box(M.edge, x + s * 0.88, 1.12, z - 0.05, 0.09, 0.29, 0.05);
  }
  box(M.accent, x, 2.49, z - 0.18, 1.93, 0.11, 0.18);
  roundedBox(M.car, x, 1.02, z, 1.25, 0.39, 2.15, 0.065, { seg: 1, res: 3 });
  box(M.car, x, 1.30, z - 0.16, 1.10, 0.34, 1.04);
  box(M.car, x, 1.49, z - 0.20, 1.06, 0.06, 0.92);
  face(M.glass, [[x - 0.50, 1.19, z + 0.55], [x + 0.50, 1.19, z + 0.55],
    [x + 0.46, 1.46, z + 0.25], [x - 0.46, 1.46, z + 0.25]]);
  for (const s of [-1, 1]) {
    box(M.glass, x + s * 0.558, 1.34, z - 0.16, 0.014, 0.23, 0.76);
    box(M.car, x + s * 0.573, 1.34, z - 0.16, 0.018, 0.25, 0.035);
    box(M.steel, x + s * 0.58, 1.17, z - 0.23, 0.03, 0.025, 0.13);
    for (const end of [-1, 1]) {
      simpleCylinder(M.rubber, x + s * 0.64, 0.94, z + end * 0.71, 0.245, 0.14, { axis: 'x', seg: 10 });
      simpleCylinder(M.steel, x + s * 0.719, 0.94, z + end * 0.71, 0.135, 0.018, { axis: 'x', seg: 8 });
    }
    box(M.lamp, x + s * 0.40, 1.05, z + 1.082, 0.24, 0.10, 0.025);
  }
  box(M.steel, x, 0.90, z + 1.087, 1.07, 0.07, 0.035);
  box(M.trim, x, 0.985, z + 1.103, 0.27, 0.08, 0.018);
  if (B) box(M.accent, x, 1.23, z + 0.78, 0.09, 0.025, 0.50);
}

function workshopEquipment(g, B) {
  const centers = [-1, 0, 1].map((i) => g.cx + i * g.bw / 3);
  // Original long ochre bay guides remain visible around the new equipment.
  for (const x of centers) box(M.brass, x, 0.20, (g.back + g.front) / 2, 0.06, 0.02, g.front - g.back - 0.35);
  carOnLift(centers[1], 0.25, B);
  toolCart(centers[2] + 0.28, g.front - 1.08, B);
  for (let i = 0; i < 3; i++) simpleCylinder(M.rubber, centers[2] - 0.55, 0.30 + i * 0.21,
    g.front - 1.00, 0.27, 0.20, { seg: 10 });
  simpleCylinder(M.steel, centers[2] - 0.55, 0.835, g.front - 1.00, 0.15, 0.025, { seg: 10 });
  // Pegboard, spanners and bench occupy the left bay clear of the service door.
  const bx = centers[0] + 0.25, bz = 1.12;
  for (const s of [-1, 1]) box(M.steel, bx + s * 0.47, 0.54, bz, 0.07, 0.72, 0.39);
  box(M.wood, bx, 0.94, bz, 1.10, 0.08, 0.52);
  box(M.accent, bx, 1.31, bz - 0.21, 1.08, 0.70, 0.05);
  for (let i = 0; i < 4; i++) {
    const xx = bx - 0.36 + i * 0.24;
    box(M.steel, xx, 1.35, bz - 0.172, 0.025, 0.29 - (i % 2) * 0.05, 0.025);
    box(M.brass, xx, 1.47, bz - 0.169, 0.10, 0.035, 0.026);
  }
  box(M.edge, bx + 0.31, 1.025, bz + 0.05, 0.22, 0.10, 0.15);
  for (let i = 0; i < 2; i++) simpleCylinder(i ? M.red : M.brass, bx - 0.34 + i * 0.17,
    1.07, bz + 0.06, 0.05, 0.18, { seg: 6 });
  // Rear shelves, oil cans and cartons give the open room depth.
  const sx = centers[2], sz = g.back + 0.43;
  for (const s of [-1, 1]) box(M.steel, sx + s * 0.72, 1.26, sz, 0.06, 2.16, 0.36);
  for (const y of [0.36, 1.02, 1.68, 2.27]) box(M.wood, sx, y, sz, 1.50, 0.055, 0.47);
  for (let i = 0; i < 5; i++) box([M.pot, M.accent, M.brass][i % 3], sx - 0.50 + (i % 3) * 0.46,
    (i < 3 ? 0.58 : 1.25), sz, 0.32, 0.38, 0.32);
  const monitorX = centers[0] + 0.15, monitorZ = g.back + 0.47;
  box(M.wood, monitorX, 0.96, monitorZ, 1.10, 0.07, 0.49);
  for (const s of [-1, 1]) box(M.steel, monitorX + s * 0.43, 0.56, monitorZ, 0.045, 0.73, 0.38);
  box(M.edge, monitorX, 1.24, monitorZ, 0.45, 0.32, 0.055);
  box(M.glass, monitorX, 1.25, monitorZ + 0.034, 0.37, 0.24, 0.014);
  box(M.steel, monitorX, 1.065, monitorZ, 0.05, 0.11, 0.05);
  box(M.edge, monitorX, 0.995, monitorZ + 0.11, 0.31, 0.025, 0.11);
  bench(centers[0] + 0.20, g.front - 0.54, 0.18, 0.78);
  // Ceiling lamps attach to beams that span the existing side walls.
  for (const z of [0.85, -1.65]) {
    box(M.steel, g.cx, g.top - 0.06, z, g.bw, 0.12, 0.12);
    for (const x of [centers[0], centers[2]]) {
      box(M.edge, x, g.top - 0.15, z, 0.90, 0.065, 0.13);
      box(M.lamp, x, g.top - 0.19, z, 0.79, 0.025, 0.10);
    }
  }
  // A red extinguisher clips to the right entrance column.
  const ex = g.right - 0.10, ez = g.front + 0.10;
  box(M.metal, ex, 0.85, ez - 0.045, 0.12, 0.36, 0.11);
  simpleCylinder(M.red, ex, 0.89, ez + 0.035, 0.075, 0.34);
  box(M.metal, ex, 1.10, ez + 0.035, 0.14, 0.04, 0.035);
}

function annex(row, g) {
  const cx = row.entrance.x, f = row.entrance.z - 0.15, b = -f - 0.09, w = 1.40, d = f - b;
  const left = cx - w / 2, right = cx + w / 2, cz = (f + b) / 2;
  const sideWins = [-1.36155, 1.27155], rearWins = [cx - 0.35, cx + 0.35];
  box(M.stone, cx, 0.10, cz, w + 0.15, 0.16, d + 0.15);
  box(M.floor, cx, 0.19, cz, w - 0.16, 0.02, d - 0.16);
  wall('z', f, 1, left, right, 0.18, 2.38, [opening(cx, 0.44, 0.88, 1.40)]);
  wall('z', b, -1, left, right, 0.18, 2.38, rearWins.map((x) => opening(x, 0.266, 1.22, 0.65)));
  wall('x', right, 1, b, f, 0.18, 2.38, sideWins.map((z) => opening(z, 0.60, 1.145, 0.70)));
  // The inside office partition joins the original workshop side wall.
  wall('x', left, -1, b, f, 0.18, 2.38);
  for (const z of sideWins) windowUnit('x', right, 1, z, 1.145, 0.60, 0.70, false);
  for (const x of rearWins) windowUnit('z', b, -1, x, 1.22, 0.266, 0.65, true);
  box(M.roof, cx, 2.445, cz, w + 0.40, 0.13, d + 0.40);
  for (const s of [-1, 1]) {
    box(M.wall, cx + s * (w / 2 + 0.20), 2.52, cz, 0.10, 0.28, d + 0.40);
    box(M.wall, cx, 2.52, cz + s * (d / 2 + 0.20), w + 0.40, 0.28, 0.10);
  }
  door(cx, row.entrance.z, { w: 0.42, h: 1.40, edgeZ: f, smallCanopy: true });
  box(M.door, cx + 0.44, 1.72, f + 0.055, 0.28, 0.22, 0.08);
  label(1, cx + 0.44, 1.72, f + 0.101, 0.24, 0.17);
  box(M.accent, cx, 2.09, f + 0.055, 0.94, 0.24, 0.07);
  label(3, cx, 2.09, f + 0.098, 0.65, 0.19);
  condenser(right, -0.06, 1.56, 0.15);
  drain(right - 0.08, b, 2.40);
  lowVent(cx, b + 0.72, 2.51, 0.69, 0.44);
  plant(cx + 0.57, f + 0.43, 0.83);
  bins(cx + 0.34, b - 0.09);
}

function workshop(row, B) {
  const g = { W: row.w, D: row.d, H: row.h, cx: B ? -0.70 : 0,
    bw: B ? row.w - 1.70 : row.w - 0.30,
    top: B ? 3.83 : 3.33, front: B ? 3.20575 : 3.329, back: B ? -3.31075 : -3.436 };
  g.left = g.cx - g.bw / 2; g.right = g.cx + g.bw / 2;
  const cz = (g.front + g.back) / 2, bd = g.front - g.back;
  const backDoorX = B ? g.left + 0.74 : g.right - 0.74;
  box(M.floor, g.cx, 0.09, cz, g.bw, 0.18, bd);
  wall('z', g.back, -1, g.left, g.right, 0.18, g.top,
    [opening(backDoorX, 0.65, 0.99, 1.62)]);
  wall('x', g.left, -1, g.back, g.front, 0.18, g.top);
  wall('x', g.right, 1, g.back, g.front, 0.18, g.top);
  // A full front wall would close this diorama. Only the original four
  // 14 cm columns, overhead lintel and three raised shutter strips are built.
  for (let i = 0; i <= 3; i++) {
    const x = g.left + i * g.bw / 3;
    box(M.trim, x, (0.18 + g.top) / 2, g.front - 0.07, 0.14, g.top - 0.18, 0.14);
    box(M.edge, x, 0.40, g.front + 0.008, 0.10, 0.41, 0.023);
    for (let j = 0; j < 3; j++) box(M.brass, x, 0.26 + j * 0.13, g.front + 0.027, 0.10, 0.035, 0.012);
  }
  box(M.wall, g.cx, g.top - 0.105, g.front - 0.05, g.bw, 0.45, 0.15);
  for (let i = -1; i <= 1; i++) {
    const x = g.cx + i * g.bw / 3;
    for (let j = 0; j < 3; j++) box(M.roof, x, g.top - 0.155 - j * 0.12,
      g.front + 0.03, g.bw / 3 - 0.25, 0.07, 0.07);
    box(M.accent, x, g.top - 0.62, g.front + 0.047, 0.37, 0.27, 0.06);
    label(5 + i, x, g.top - 0.62, g.front + 0.084, 0.30, 0.22);
  }
  if (B) { barrelRoof(g); annex(row, g); }
  else {
    gableRoof(g);
    const ex = row.entrance.x, p = g.front + 0.05;
    wall('z', p, 1, ex - 0.53, ex + 0.53, 0.18, 2.88,
      [opening(ex, 0.67, 0.98, 1.60)], M.wall, 0.18);
    door(ex, row.entrance.z, { w: 0.65, h: 1.60, edgeZ: p, frontLimit: row.d / 2 });
    label(1, ex, 2.30, p + 0.008, 0.45, 0.24);
    condenser(g.right, -0.65, 1.75, 0.09);
    plant(ex + 0.65, g.front + 0.04, 0.87);
    bins(g.right - 0.42, g.front + 0.10);
  }
  // Nameboard remains centered in its original position above the open bays.
  const sy = B ? 3.855 : 3.355, front = B ? g.D / 2 : 3.57;
  box(M.door, g.cx, sy, front - (B ? 0.067 : 0.055), 2.74, 0.65, 0.11);
  if (B) for (const s of [-1, 1]) box(M.brass, g.cx + s * 1.345, sy, front - 0.010, 0.05, 0.65, 0.020);
  panel(M.names, g.cx, sy, front + (B ? -0.004 : 0.004), 2.62, 0.56, '+z', [0, B ? 0.75 : 0.50, 1, 0.25]);
  workshopEquipment(g, B);
  door(backDoorX, g.back - 0.005, { w: 0.65, h: 1.62, back: true });
  for (const s of [-1, 1]) drain(g.cx + s * (g.bw / 2 - 0.25), g.back, g.top - 0.12);
  box(M.steel, g.cx - 0.70, 1.55, g.back - 0.055, 0.47, 0.58, 0.10);
  label(11, g.cx - 0.70, 1.58, g.back - 0.112, 0.22, 0.20, '-z');
  box(M.edge, g.cx - 0.70, 0.77, g.back - 0.035, 0.03, 0.95, 0.03);
  box(M.accent, g.cx + 0.60, 2.20, g.back - 0.033, 0.84, 0.37, 0.06);
  label(7, g.cx + 0.60, 2.20, g.back - 0.069, 0.72, 0.28, '-z');
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || row.name.includes('B ·');
  const garage = row.name.includes('정비');
  if (row.entrance && (row.entrance.nx !== 0 || row.entrance.nz !== 1)) throw new Error('T08 entry must face +z');
  const materials = [
    { name: B ? 'Warm golden cream render B' : 'Original warm cream render A', color: B ? [0.85, 0.735, 0.50, 1] : [0.8632, 0.7758, 0.6038, 1] },
    { name: 'Clear cream stone frames and barrel ends', color: [0.9473, 0.8714, 0.7084, 1] },
    { name: 'Warm stone footings and real door steps', color: [0.5776, 0.5210, 0.4125, 1] },
    { name: 'Original dark blue slate roof', color: [0.1221, 0.1779, 0.2016, 1] },
    { name: 'Dark folded roof edges and drainpipes', color: [0.105, 0.151, 0.165, 1] },
    { name: B ? 'Deep green canopy B' : 'Olive green canopy A', color: B ? [0.255, 0.355, 0.17, 1] : [0.2831, 0.3663, 0.1812, 1] },
    { name: B ? 'Saturated blue teal doors B' : 'Saturated green doors A', color: B ? [0.073, 0.205, 0.235, 1] : [0.1384, 0.2623, 0.2270, 1] },
    { name: 'Original clean opaque mint glass', color: [0.3467, 0.6240, 0.5583, 1] },
    { name: 'New clean translucent mint display panes', color: [0.3467, 0.6240, 0.5583, 0.44], alpha: 'blend' },
    { name: 'Charcoal service brackets', color: [0.12, 0.15, 0.15, 1] },
    { name: 'Matte grey equipment and window hardware', color: [0.39, 0.44, 0.44, 1] },
    { name: 'Warm brass handles and bay guides', color: [0.6584, 0.4397, 0.1470, 1] },
    { name: 'Oiled oak canopy posts and benches', texture: 2, color: [0.72, 0.60, 0.42, 1] },
    { name: 'Warm workshop floor finish', texture: 3 },
    { name: 'Light warm interior alcoves', color: rgba(PALETTE.cream) },
    { name: 'Warm door and ceiling lights', color: rgba(PALETTE.butter) },
    { name: 'Neighbourhood green foliage', color: [0.24, 0.43, 0.16, 1] },
    { name: 'Terracotta plant pots', color: [0.59, 0.26, 0.14, 1] },
    { name: 'Potting soil', color: [0.15, 0.10, 0.06, 1] },
    { name: B ? 'Blue workshop equipment B' : 'Green workshop equipment A', color: B ? [0.10, 0.32, 0.40, 1] : [0.14, 0.36, 0.29, 1] },
    { name: 'Safety red tool cabinets', color: [0.61, 0.18, 0.11, 1] },
    { name: 'Dark rubber tires and charging cables', color: [0.045, 0.055, 0.055, 1] },
    { name: 'Shared Korean building name atlas', texture: 0 },
    { name: 'Shared Korean labels and charger display atlas', texture: 1 },
    { name: B ? 'Copper service vehicle B' : 'Blue service vehicle A', color: B ? [0.65, 0.25, 0.10, 1] : [0.13, 0.36, 0.53, 1] },
    { name: 'Original warm golden timber canopy posts', color: [0.6172, 0.4020, 0.1651, 1] },
  ];
  if (garage) workshop(row, B); else lounge(row, B);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
