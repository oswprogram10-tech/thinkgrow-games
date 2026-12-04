import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing, labelTexture, roofTexture, woodTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const dim = (c, k) => c.map((v) => v * k);
const rgba = (c) => [...c.map((v) => v / 255), 1];
const linear = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// These four sources are enclosed shops. Keep the original wall, roof, canopy and
// roof-room coordinates; the catalog entrance is farther forward under the canopy.
function layout(row, expanded) {
  const cx = expanded ? row.entrance.x : 0, cz = expanded ? -0.5375 : -0.325;
  const bw = row.w - (expanded ? 0.775 : 0.5), bd = row.d - (expanded ? 1.575 : 1.15);
  return { cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: expanded ? 4.13 : 2.63,
    canopyY: expanded ? 2.215 : 2.015, canopyW: bw + (expanded ? 0.45 : 0.20),
    canopyEnd: row.d / 2 - (expanded ? 0 : 0.02), expanded };
}

function face(x, z, rotation = 0) { return { x, z, rotation }; }
function onFace(f, part) {
  return transform(part, { rotY: f.rotation, about: [0, 0, 0], move: [f.x, 0, f.z] });
}
function fb(f, mat, x, y, n, w, h, d) { return onFace(f, box(mat, x, y, n, w, h, d)); }
function fd(f, mat, x, y, n, w, h, crop) {
  const part = decal(mat, x, y, n, w, h, '+z');
  if (crop) {
    const [u, v, du, dv] = crop;
    part.uvs = part.uvs.map((value, i) => (i % 2 ? v + value * dv : u + value * du));
  }
  return onFace(f, part);
}

function wall(f, m, width, top, openings = []) {
  const bottom = 0.18, thickness = 0.16;
  const levels = [...new Set([bottom, top, ...openings.flatMap((o) => [o.y0, o.y1])])]
    .filter((y) => y >= bottom && y <= top).sort((a, b) => a - b);
  for (let i = 0; i < levels.length - 1; i++) {
    const lo = levels[i], hi = levels[i + 1], mid = (lo + hi) / 2;
    const holes = openings.filter((o) => mid > o.y0 && mid < o.y1)
      .map((o) => [o.x - o.w / 2, o.x + o.w / 2]).sort((a, b) => a[0] - b[0]);
    let cursor = -width / 2;
    for (const [a, b] of [...holes, [width / 2, width / 2]]) {
      const left = clamp(a, -width / 2, width / 2);
      if (left > cursor + 0.001) fb(f, m.wall, (cursor + left) / 2, mid, -thickness / 2, left - cursor, hi - lo, thickness);
      cursor = Math.max(cursor, clamp(b, -width / 2, width / 2));
    }
  }
}

function triangle(mat, a, b, c, expected) {
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  if (n.reduce((sum, v, i) => sum + v * expected[i], 0) < 0) { [b, c] = [c, b]; n = n.map((v) => -v); }
  const length = Math.hypot(...n) || 1;
  n = n.map((v) => v / length);
  const points = [a, b, c];
  allParts().push({ material: mat, positions: points.flat(), normals: [...n, ...n, ...n],
    uvs: points.flatMap(([x, y, z]) => [x / 1.3, (z + y * 0.15) / 1.3]), indices: [0, 1, 2],
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } });
}

function hipRoof(row, g, m) {
  const w = row.w - 0.10, d = row.d - 0.75, x = g.cx, z = g.cz, y = 2.63, peak = 3.33, r = w / 4;
  const faces = [
    [[[-w / 2, y, d / 2], [w / 2, y, d / 2], [r, peak, 0], [-r, peak, 0]], [0, 1, 1]],
    [[[w / 2, y, -d / 2], [-w / 2, y, -d / 2], [-r, peak, 0], [r, peak, 0]], [0, 1, -1]],
    [[[-w / 2, y, -d / 2], [-w / 2, y, d / 2], [-r, peak, 0]], [-1, 1, 0]],
    [[[w / 2, y, d / 2], [w / 2, y, -d / 2], [r, peak, 0]], [1, 1, 0]],
  ];
  for (const [vertices, normal] of faces) {
    const at = vertices.map(([a, b, c]) => [x + a, b, z + c]);
    for (let i = 1; i < at.length - 1; i++) triangle(m.roof, at[0], at[i], at[i + 1], normal);
  }
  // The original gutter, rather than an enlarged roof, sets the A footprint.
  for (const sign of [-1, 1]) {
    box(m.metal, x, y, z + sign * d / 2, w, 0.12, 0.10);
    box(m.metal, x + sign * w / 2, y, z, 0.10, 0.12, d);
  }
  box(m.roof, x, peak, z, w / 2 + 0.05, 0.055, 0.11);
  const chimneyX = x - g.bw * 0.30, chimneyZ = z - g.bd * 0.20;
  box(m.clay, chimneyX, 3.075, chimneyZ, 0.25, 0.75, 0.30);
  box(m.trim, chimneyX, 3.49, chimneyZ, 0.36, 0.08, 0.40);
  for (let i = 0; i < 3; i++) box(m.sand, chimneyX, 3.13 + i * 0.10, chimneyZ + 0.153, 0.25, 0.012, 0.012);
  const ventZ = z - 0.52, roofY = y + 0.70 * (1 - 0.52 / (d / 2));
  cylinder(m.metal, x + 0.75, roofY + 0.07, ventZ, 0.065, 0.18, { seg: 8, res: 1 });
  box(m.metal, x + 0.75, roofY + 0.17, ventZ, 0.19, 0.045, 0.19);
}

function raisedRoof(row, g, m) {
  const w = g.bw + 0.40, d = g.bd + 0.40;
  box(m.roof, g.cx, 4.195, g.cz, w, 0.13, d);
  for (const sign of [-1, 1]) {
    box(m.wall, g.cx + sign * w / 2, 4.27, g.cz, 0.10, 0.28, d);
    box(m.wall, g.cx, 4.27, g.cz + sign * d / 2, w, 0.28, 0.10);
    box(m.trim, g.cx + sign * w / 2, 4.395, g.cz, 0.10, 0.03, d);
    box(m.trim, g.cx, 4.395, g.cz + sign * d / 2, w, 0.03, 0.10);
  }
  const hx = g.cx - g.bw * 0.25, hz = g.cz - g.bd * 0.20, hw = g.bw * 0.36, hd = g.bd * 0.55;
  box(m.sand, hx, 4.22, hz, hw + 0.15, 0.16, hd + 0.15);
  box(m.wall, hx, 4.625, hz, hw, 0.65, hd);
  prism(m.roof, m.wall, hx, 4.95, hz, hw + 0.40, hd + 0.40, 0.70, { ridge: 'x', slab: 0.10, res: 0, uv: 1.3 });
  box(m.roof, hx, 5.65, hz, hw + 0.40, 2 * (row.h - 5.65), 0.14);
  const hutFront = face(hx, hz + hd / 2);
  fb(hutFront, m.metal, 0, 4.64, 0.021, 0.38, 0.22, 0.042);
  for (let i = 0; i < 4; i++) fb(hutFront, m.trim, 0, 4.57 + i * 0.047, 0.049, 0.31, 0.014, 0.015);
  // Tank and roof vents stand on the exposed roof, clear of the offset gable room.
  const tx = g.cx + g.bw * 0.29, tz = g.cz - g.bd * 0.18;
  box(m.metal, tx, 4.30, tz, 0.52, 0.08, 0.52);
  cylinder(m.tank, tx, 4.67, tz, 0.24, 0.66, { seg: 12, res: 1 });
  for (const yy of [4.38, 4.95]) cylinder(m.metal, tx, yy, tz, 0.244, 0.035, { seg: 12, res: 1 });
  cylinder(m.trim, tx, 5.015, tz, 0.25, 0.03, { seg: 12, res: 1 });
  cylinder(m.metal, tx - 0.50, 4.40, tz + 0.55, 0.065, 0.28, { seg: 8, res: 1 });
  box(m.metal, tx - 0.50, 4.56, tz + 0.55, 0.20, 0.045, 0.20);
}

function window(f, o, m, display) {
  const y = (o.y0 + o.y1) / 2, h = o.y1 - o.y0, w = o.w, t = 0.065;
  fb(f, m.glass, o.x, y, 0.026, w - 2 * t, h - 2 * t, 0.024);
  // Flat, original-colour glazing with a shallow shop display drawn behind the muntins.
  const crop = display === 'chocolate' ? [0, 0, 0.5, 0.5]
    : display === 'snacks' ? [0.5, 0, 0.5, 0.5] : [0, 0.5, 0.5, 0.5];
  fd(f, m.display, o.x, y, 0.043, w - 2 * t, h - 2 * t, crop);
  for (const sign of [-1, 1]) {
    fb(f, m.frame, o.x + sign * (w / 2 - t / 2), y, 0.059, t, h, 0.075);
    fb(f, m.frame, o.x, y + sign * (h / 2 - t / 2), 0.059, w - 2 * t, t, 0.075);
  }
  fb(f, m.frame, o.x, y, 0.100, 0.035, h - 0.13, 0.024);
  const halfRail = (w - 0.13 - 0.035) / 2;
  for (const sign of [-1, 1]) fb(f, m.frame, o.x + sign * (halfRail / 2 + 0.0175), y - 0.045, 0.100, halfRail, 0.035, 0.024);
  fb(f, m.trim, o.x, o.y0 - 0.005, 0.065, w + 0.09, 0.07, 0.19);
}

function flowerBox(f, x, y, m) {
  for (const sign of [-1, 1]) fb(f, m.metal, x + sign * 0.19, y - 0.04, 0.04, 0.035, 0.22, 0.08);
  fb(f, m.wood, x, y, 0.12, 0.57, 0.15, 0.17);
  fb(f, m.trim, x, y + 0.067, 0.13, 0.61, 0.025, 0.19);
  for (const dx of [-0.18, 0, 0.18]) {
    fb(f, m.leaf, x + dx, y + 0.13, 0.13, 0.13, 0.11, 0.11);
    onFace(f, cylinder(m.clay, x + dx, y + 0.19, 0.13, 0.054, 0.045, { seg: 6, res: 1 }));
  }
}

function door(f, x, bottom, w, h, m, shop = false) {
  const y = bottom + h / 2;
  // The outside of the leaf is exactly on its face, including the catalog entrance.
  fb(f, m.door, x, y, -0.035, w, h, 0.07);
  for (const sign of [-1, 1]) {
    fb(f, m.trim, x + sign * (w / 2 + 0.04), y, 0.005, 0.08, h, 0.10);
    fb(f, m.brass, x + sign * w * 0.30, y, 0.0065, 0.018, h * 0.88, 0.015);
  }
  fb(f, m.trim, x, bottom + h + 0.035, 0.005, w + 0.16, 0.07, 0.10);
  fb(f, m.doorPanel, x, bottom + h * 0.26, 0.006, w * 0.47, h * 0.30, 0.018);
  fb(f, m.brass, x + w * 0.31, y, 0.033, 0.035, 0.16, 0.04);
  if (shop) {
    fb(f, m.sign, x, bottom + h * 0.70, 0.0125, 0.37, 0.16, 0.025);
    fd(f, m.labels, x, bottom + h * 0.70, 0.030, 0.33, 0.12, [0, 0.25, 1, 0.25]);
  }
}

function entrance(row, g, m) {
  const x = row.entrance.x, z = row.entrance.z, depth = z - g.front;
  // A short covered reveal connects the catalog-aligned leaf to the existing shop.
  // It fits entirely beneath the unchanged full-depth original canopy.
  for (const sign of [-1, 1]) box(m.wall, x + sign * 0.44, 1.00, g.front + depth / 2, 0.10, 1.72, depth);
  box(m.wall, x, 1.875, g.front + depth / 2, 0.98, 0.13, depth);
  box(m.sand, x, 0.09, g.front + depth / 2, 0.98, 0.18, depth);
  door(face(x, z), 0, 0.14, 0.76, 1.70, m, true);
  const stepDepth = row.d / 2 - z;
  box(m.sand, x, 0.04, z + stepDepth / 2, 1.04, 0.08, stepDepth);
  box(m.trim, x, 0.10, z + stepDepth * 0.24, 0.91, 0.08, stepDepth * 0.48);
}

function canopy(row, g, m) {
  const z0 = g.front - (g.expanded ? 0.025 : 0.020), z1 = g.canopyEnd;
  const depth = z1 - z0, y = g.canopyY, count = Math.ceil(g.canopyW / 0.51), sw = g.canopyW / count;
  // Stop the slab 6 mm behind the valance to avoid coplanar front faces.
  box(m.awning, g.cx, y, (z0 + z1 - 0.006) / 2, g.canopyW, 0.13, depth - 0.006);
  for (let i = 0; i < count; i++) {
    const xx = g.cx - g.canopyW / 2 + sw * (i + 0.5);
    if (i % 2 === 0) box(m.awningStripe, xx, y + 0.071, (z0 + z1) / 2, sw * 0.34, 0.012, depth - 0.04);
    box(i % 2 === 0 ? m.awningStripe : m.awning, xx, y - 0.055, z1 - 0.023, sw, 0.13, 0.046);
  }
  if (g.expanded) {
    // Full-width terracotta canopy on the original slender 0.10 m posts.
    for (const sign of [-1, 1]) {
      const xx = g.cx + sign * (g.canopyW / 2 - 0.10);
      box(m.wood, xx, 1.075, z1 - 0.10, 0.10, 2.15, 0.10);
      box(m.brass, xx, 0.08, z1 - 0.10, 0.115, 0.10, 0.115);
    }
    // The original narrow canopy also runs down the right elevation.
    const sideZ0 = g.back - 0.125, sideZ1 = g.front + 0.125;
    box(m.awning, g.right + 0.197, y, (sideZ0 + sideZ1) / 2, 0.644, 0.13, sideZ1 - sideZ0);
    box(m.awning, row.w / 2 - 0.025, y - 0.055, (sideZ0 + sideZ1) / 2, 0.05, 0.13, sideZ1 - sideZ0);
  }
}

function signboard(g, m) {
  const y0 = g.expanded ? 2.33 : 2.17, z = g.front + 0.395;
  for (const sign of [-1, 1]) box(m.metal, g.cx + sign * 0.55, (y0 + g.canopyY) / 2, z, 0.045, y0 - g.canopyY, 0.05);
  box(m.sign, g.cx, y0 + 0.375, z, 1.65, 0.75, 0.09);
  decal(m.signInk, g.cx, y0 + 0.375, z + 0.051, 1.51, 0.62, '+z');
  box(m.trim, g.cx, y0 + 0.75, z, 1.73, 0.045, 0.14);
}

function planter(x, z, m) {
  cylinder(m.clay, x, 0.17, z, 0.17, 0.34, { seg: 8, res: 1 });
  cylinder(m.sand, x, 0.33, z, 0.185, 0.055, { seg: 8, res: 1 });
  box(m.wood, x, 0.49, z, 0.04, 0.36, 0.04);
  for (const [dx, yy, dz, scale] of [[0, 0.69, 0, 0.30], [-0.12, 0.56, 0.03, 0.22], [0.11, 0.62, -0.03, 0.23]]) {
    roundedBox(dx < 0 ? m.leafLight : m.leaf, x + dx, yy, z + dz, scale, scale * 0.90, scale,
      scale * 0.30, { seg: 1, res: 1 });
  }
}

function street(g, row, m, chocolate) {
  const barrelX = g.cx - g.bw * 0.32, barrelZ = g.front + 0.565;
  cylinder(m.wood, barrelX, 0.36, barrelZ, 0.32, 0.64, { seg: 12, res: 1 });
  cylinder(m.wood, barrelX, 0.025, barrelZ, 0.27, 0.05, { seg: 12, res: 1 });
  for (const y of [0.16, 0.55]) cylinder(m.brass, barrelX, y, barrelZ, 0.324, 0.035, { seg: 12, res: 1 });
  cylinder(m.sand, barrelX, 0.70, barrelZ, 0.33, 0.06, { seg: 12, res: 1 });
  for (const sign of [-1, 1]) {
    const x = barrelX + sign * 0.53;
    box(m.wood, x, 0.16, barrelZ, 0.25, 0.32, 0.28);
    box(m.trim, x, 0.285, barrelZ + 0.146, 0.25, 0.045, 0.025);
    box(m.sand, x, 0.19, barrelZ + 0.146, 0.20, 0.025, 0.025);
    box(chocolate ? m.product : m.clay, x, 0.35, barrelZ, 0.16, 0.11, 0.15);
  }
  planter(g.right - 0.18, g.front + 0.43, m);
  const front = face(g.cx, g.front);
  fb(front, m.metal, -0.63, 1.81, 0.025, 0.095, 0.20, 0.05);
  fb(front, m.metal, -0.63, 1.87, 0.09, 0.15, 0.045, 0.16);
  fb(front, m.lamp, -0.63, 1.765, 0.11, 0.115, 0.17, 0.10);
  fb(front, m.sign, 0.63, 1.87, 0.025, 0.33, 0.16, 0.05);
  fd(front, m.labels, 0.63, 1.87, 0.054, 0.29, 0.12, [0, 0, 1, 0.25]);
  // A compact bench runs along the previously blank left wall, inside the eaves.
  const benchZ = g.cz + 0.12, benchX = g.left - 0.12;
  for (const z of [benchZ - 0.38, benchZ + 0.38]) box(m.metal, benchX, 0.20, z, 0.16, 0.40, 0.055);
  box(m.wood, benchX, 0.425, benchZ, 0.23, 0.055, 1.00);
  box(m.wood, g.left - 0.025, 0.65, benchZ, 0.045, 0.26, 1.00);
  for (const z of [benchZ - 0.40, benchZ + 0.40]) box(m.metal, g.left - 0.026, 0.54, z, 0.04, 0.41, 0.045);
  if (g.expanded) {
    const x = g.cx + g.bw * 0.28, z = g.canopyEnd - 0.29;
    const board = box(m.wood, x, 0.445, z, 0.45, 0.80, 0.065);
    transform(board, { rotX: -9, about: [x, 0, z] });
    const rear = box(m.wood, x, 0.43, z - 0.18, 0.43, 0.81, 0.055);
    transform(rear, { rotX: 9, about: [x, 0, z - 0.18] });
    box(m.wood, x, 0.025, z - 0.08, 0.49, 0.05, 0.40);
    const printed = decal(m.labels, x, 0.57, z + 0.039, 0.36, 0.21, '+z');
    printed.uvs = printed.uvs.map((v, i) => i % 2 ? 0.5 + v * 0.25 : v);
    transform(printed, { rotX: -9, about: [x, 0, z] });
  }
}

function utilities(g, m) {
  const right = face(g.right, g.cz, 90), y = g.expanded ? 2.89 : 2.00;
  // Back and brackets touch the wall; its fan is on the outside face.
  fb(right, m.metal, 0.02, y - 0.205, 0.09, 0.61, 0.045, 0.18);
  fb(right, m.trim, 0.02, y, 0.11, 0.66, 0.38, 0.18);
  onFace(right, cylinder(m.metal, -0.14, y, 0.213, 0.127, 0.026, { axis: 'z', seg: 12, res: 1 }));
  onFace(right, cylinder(m.sand, -0.14, y, 0.23, 0.095, 0.014, { axis: 'z', seg: 10, res: 1 }));
  for (let i = 0; i < 5; i++) fb(right, m.metal, 0.20, y - 0.115 + i * 0.052, 0.208, 0.16, 0.014, 0.018);
  for (const xx of [g.left + 0.12, g.right - 0.12]) {
    const top = g.expanded ? 4.20 : 2.63, z = g.back - 0.07;
    cylinder(m.metal, xx, (0.12 + top) / 2, z, 0.028, top - 0.12, { seg: 8, res: 2 });
    box(m.metal, xx, top - 0.035, g.back - 0.13, 0.056, 0.07, 0.20);
    for (let yy = 0.4; yy < top; yy += 1.05) box(m.metal, xx, yy, g.back - 0.032, 0.09, 0.035, 0.075);
  }
  // Real rear service leaf and landing at the source's original left-hand location.
  const rear = face(g.cx, g.back, 180), x = g.bw * 0.29;
  door(rear, x, 0.18, 0.65, 1.45, m);
  fb(rear, m.sand, x, 0.065, 0.095, 0.91, 0.13, 0.19);
  fb(rear, m.metal, x + 0.53, 1.73, 0.025, 0.08, 0.16, 0.05);
  fb(rear, m.lamp, x + 0.53, 1.73, 0.065, 0.10, 0.10, 0.055);
  for (const [offset, mat] of [[0, m.sign], [0.32, m.awning]]) {
    fb(rear, mat, -g.bw * 0.25 + offset, 0.23, 0.11, 0.26, 0.46, 0.20);
    fb(rear, m.metal, -g.bw * 0.25 + offset, 0.47, 0.11, 0.29, 0.04, 0.22);
    fb(rear, m.trim, -g.bw * 0.25 + offset, 0.30, 0.216, 0.10, 0.065, 0.012);
  }
  fb(rear, m.sign, -0.20, 1.54, 0.025, 0.53, 0.17, 0.05);
  fd(rear, m.labels, -0.20, 1.54, 0.054, 0.47, 0.12, [0, 0.75, 1, 0.25]);
}

async function sharedTextures() {
  const glass = '#9fcfc5', cream = hex(P.ivory), gold = hex(P.brass), clay = hex(P.clay);
  const cocoa = hex(dim(WOODS.walnut.base, 0.64)), mint = hex(P.mint), pink = hex(P.blush);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${cocoa}" font-weight="bold">
    <text x="128" y="48" font-size="46">12-3</text><text x="128" y="110" font-size="40">영업중</text>
    <text x="128" y="173" font-size="30">포장 · 선물</text><text x="128" y="238" font-size="25">매일 10:00–20:00</text></g></svg>`, 256, 256);
  let sweets = '';
  for (let i = 0; i < 4; i++) {
    const x = 9 + i * 29;
    sweets += `<rect x="${x}" y="73" width="21" height="35" rx="2" fill="${i % 2 ? clay : cocoa}"/>
      <rect x="${x}" y="91" width="21" height="10" fill="${cream}"/>
      <path d="M${x + 4} 77h13m-13 5h13m-13 5h13" stroke="${gold}" stroke-width="1.6"/>
      <rect x="${x + 132}" y="75" width="18" height="33" rx="3" fill="${i % 2 ? pink : gold}"/>
      <rect x="${x + 134}" y="69" width="14" height="7" fill="${cream}"/>
      <circle cx="${x + 141}" cy="91" r="5" fill="${i % 2 ? mint : cream}"/>`;
  }
  const display = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${glass}"/>
    <g fill="${cream}"><path d="M0 0h12v68l-7 15H0zm116 0h12v83l-7-15zM128 0h12v68l-7 15h-5zm116 0h12v83l-7-15z"/></g>
    ${sweets}<path d="M4 112h120m8 0h120" stroke="${clay}" stroke-width="5"/>
    <g fill="${cream}"><path d="M0 128h17v92l-8 16H0zm111 0h17v108h-9l-8-16z"/></g>
    <path d="M32 242h63v5H32z" fill="${clay}"/><path d="M51 221h20v21H51z" fill="${pink}"/>
    <path d="M61 225v-35m0 17l-13-11m13 4l12-15" stroke="${hex(P.teal)}" stroke-width="5"/>
    <path d="M151 156h80v65h-80z" fill="${cream}"/><path d="M160 170h61m-61 13h52m-52 13h57" stroke="${clay}" stroke-width="5"/>
    </svg>`, 256, 256);
  return [await roofTexture(mix(P.navy, P.teal, 0.28), { size: 256, seed: 166, rows: 7 }),
    await woodTexture('oak', { size: 128, seed: 166, marks: false }), labels, display];
}

export default async function make(row) {
  const chocolate = row.name.includes('초콜릿'), expanded = /-b-v1$/.test(row.short || row.id || '') || row.name.includes('B ·');
  const g = layout(row, expanded);
  const wallColor = chocolate ? (expanded ? P.peach : mix(P.butter, P.cream, 0.20)) : (expanded ? P.mint : P.butter);
  const doorColor = chocolate ? dim(expanded ? P.navy : P.teal, 0.43) : dim(expanded ? P.teal : P.sage, 0.39);
  const awningColor = expanded ? dim(P.clay, 0.92) : dim(P.sage, 0.85);
  const signColor = dim(chocolate ? P.teal : P.navy, 0.48);
  const [roof, wood, labels, display] = await sharedTextures();
  const sign = await labelTexture([
    { text: chocolate ? '초콜릿가게' : '과자 전문점', size: 43, color: hex(dim(WOODS.walnut.base, 0.60)) },
    { text: chocolate ? (expanded ? '수제 초콜릿 · 선물 공방' : '달콤한 하루 · 수제 초콜릿') : (expanded ? '바삭한 과자 · 포장 선물' : '우리 동네 달콤한 간식'), size: 17, color: hex(dim(P.clay, 0.60)) },
  ], { width: 320, height: 140, paper: hex(P.butter), border: hex(P.clay), radius: 8, out: [256, 128] });
  const materials = [
    { name: 'flat pastel render', color: rgba(wallColor) },
    { name: 'shared blue slate shingles', texture: 0 },
    { name: 'clear cream stone trim', color: rgba(P.cream) },
    { name: 'original thickness window frames', color: rgba(P.ivory) },
    { name: 'original clean opaque green glazing', color: [0.347, 0.624, 0.558, 1] },
    { name: 'shared oak joinery', texture: 1 },
    { name: 'saturated shop and service doors', color: rgba(doorColor) },
    { name: 'deep door panels', color: rgba(dim(doorColor, 0.84)) },
    { name: 'original sage or terracotta canopy', color: linear(awningColor) },
    { name: 'awning cream stripes', color: rgba(P.butter) },
    { name: 'enamel sign surround', color: rgba(signColor) },
    { name: 'Korean shop sign', texture: 4 },
    { name: 'matte dark metal', color: rgba(dim(P.navy, 0.61)) },
    { name: 'warm door lights', color: rgba(P.butter) },
    { name: 'cocoa or biscuit products', color: rgba(chocolate ? WOODS.walnut.base : P.brass) },
    { name: 'foliage', color: linear(dim(P.sage, 0.88)) },
    { name: 'young foliage', color: linear(P.sage) },
    { name: 'roof tank enamel', color: linear(dim(P.teal, 0.85)) },
    { name: 'sandstone foundation', color: rgba(P.sand) },
    { name: 'terracotta pots and chimney', color: rgba(P.clay) },
    { name: 'brass handles and hoops', color: rgba(dim(P.brass, 0.77)) },
    { name: 'shared number and opening hours atlas', texture: 2 },
    { name: 'shared shop displays behind flat glass', texture: 3 },
  ];
  const m = { wall: 0, roof: 1, trim: 2, frame: 3, glass: 4, wood: 5, door: 6, doorPanel: 7,
    awning: 8, awningStripe: 9, sign: 10, signInk: 11, metal: 12, lamp: 13, product: 14,
    leaf: 15, leafLight: 16, tank: 17, sand: 18, clay: 19, brass: 20, labels: 21, display: 22 };

  box(m.sand, g.cx, 0.09, g.cz, g.bw + 0.15, 0.18, g.bd + 0.15);
  box(m.wood, g.cx, 0.18, g.cz, g.bw - 0.16, 0.04, g.bd - 0.16);
  const front = face(g.cx, g.front), rear = face(g.cx, g.back, 180), right = face(g.right, g.cz, 90);
  const windows = [-0.31, 0.30].map((x) => ({ x: g.bw * x, w: g.bw * 0.24 + 0.13, y0: 0.55, y1: 1.76 }));
  if (expanded) for (const x of [-0.31, 0, 0.30]) windows.push({ x: g.bw * x, w: g.bw * 0.20 + 0.13, y0: 3.18, y1: 3.93 });
  wall(front, m, g.bw, g.top, [...windows, { x: row.entrance.x - g.cx, w: 0.98, y0: 0.18, y1: 1.94 }]);
  wall(rear, m, g.bw, g.top, [{ x: g.bw * 0.29, w: 0.81, y0: 0.18, y1: 1.70 }]);
  const sideWindows = [0.27, -0.22].map((x) => ({ x: g.bd * x, w: 0.78, y0: 0.65, y1: 1.63 }));
  wall(right, m, g.bd, g.top, sideWindows);
  wall(face(g.left, g.cz, -90), m, g.bd, g.top);
  for (const o of windows) window(front, o, m, o.y0 > 3 ? 'curtains' : chocolate ? 'chocolate' : 'snacks');
  for (const o of sideWindows) window(right, o, m, chocolate ? 'chocolate' : 'snacks');
  if (expanded) {
    for (const x of [-0.31, 0.30]) flowerBox(front, g.bw * x, 3.07, m);
    box(m.wood, g.cx, 2.57, g.cz, g.bw - 0.20, 0.12, g.bd - 0.20);
    raisedRoof(row, g, m);
  } else hipRoof(row, g, m);
  entrance(row, g, m);
  canopy(row, g, m);
  signboard(g, m);
  street(g, row, m, chocolate);
  utilities(g, m);
  return { materials, textures: [roof, wood, labels, display, sign], bake: { strength: 0.15 } };
}
