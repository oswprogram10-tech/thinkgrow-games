import { box, cylinder, prism, decal, roundedBox, allParts, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld220-textures.mjs';

const C = {
  cream: [0.93, 0.86, 0.70, 1], ivory: [0.97, 0.93, 0.83, 1], slate: [0.12, 0.18, 0.20, 1],
  slateEdge: [0.09, 0.14, 0.16, 1], glass: [0.35, 0.63, 0.59, 1], brass: [0.69, 0.48, 0.19, 1],
  wood: [0.47, 0.29, 0.16, 1], leaf: [0.30, 0.52, 0.24, 1], soil: [0.22, 0.15, 0.11, 1],
  peach: [0.84, 0.40, 0.24, 1], light: [0.99, 0.77, 0.35, 1], dark: [0.10, 0.20, 0.22, 1],
  steel: [0.35, 0.38, 0.37, 1],
};
const rgba = (c) => [...c.map((v) => v / 255), 1];

function face(mat, points, normal) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); n = n.map((q) => q / (len || 1));
  const flip = normal && n.reduce((sum, q, i) => sum + q * normal[i], 0) < 0;
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  if (flip) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => flip ? n.map((q) => -q) : n),
    uvs: points.flatMap((p) => [p[Math.abs(n[0]) > Math.abs(n[2]) ? 2 : 0] / 1.8, p[1] / (Math.hypot(n[0], n[2]) * 1.8)]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))) } };
  allParts().push(part);
}

function cutWall(mat, axis, fixed, lo, hi, bottom, top, holes, thickness = 0.18) {
  const ys = [...new Set([bottom, top, ...holes.flatMap((h) => [Math.max(bottom, h.y0), Math.min(top, h.y1)])])].sort((a, b) => a - b);
  const strip = (a, b, y0, y1) => {
    if (b - a < 0.001 || y1 - y0 < 0.001) return;
    const u = (a + b) / 2, span = b - a;
    if (axis === 'z') box(mat, u, (y0 + y1) / 2, fixed, span, y1 - y0, thickness);
    else box(mat, fixed, (y0 + y1) / 2, u, thickness, y1 - y0, span);
  };
  for (let j = 0; j < ys.length - 1; j++) {
    const y0 = ys[j], y1 = ys[j + 1], mid = (y0 + y1) / 2;
    const open = holes.filter((h) => mid > h.y0 && mid < h.y1)
      .map((h) => [Math.max(lo, h.lo), Math.min(hi, h.hi)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
    let x = lo;
    for (const [a, b] of open) { strip(x, a, y0, y1); x = Math.max(x, b); }
    strip(x, hi, y0, y1);
  }
}

function hipRoof(m, cx, cz, width, depth, eave, ridge) {
  const x = (width - 0.1) / 2, zf = cz + (depth - 0.1) / 2, zb = cz - (depth - 0.1) / 2, rx = (width - 0.1) / 4;
  const l = cx - rx, r = cx + rx;
  face(m.roof, [[cx - x, eave, zf], [cx + x, eave, zf], [r, ridge, cz], [l, ridge, cz]], [0, 1, 0]);
  face(m.roof, [[cx + x, eave, zb], [cx - x, eave, zb], [l, ridge, cz], [r, ridge, cz]], [0, 1, 0]);
  face(m.roof, [[cx - x, eave, zb], [cx - x, eave, zf], [l, ridge, cz]], [-1, 0, 0]);
  face(m.roof, [[cx + x, eave, zf], [cx + x, eave, zb], [r, ridge, cz]], [1, 0, 0]);
  // Thin folded eaves preserve the original four-sided hip profile.
  box(m.roofEdge, cx, eave, zf, width, 0.12, 0.10);
  box(m.roofEdge, cx, eave, zb, width, 0.12, 0.10);
  box(m.roofEdge, cx - x, eave, cz, 0.10, 0.12, depth);
  box(m.roofEdge, cx + x, eave, cz, 0.10, 0.12, depth);
}

function windowUnit(m, x, z, y, w, h, side, display = 0) {
  const plane = side ? x : z;
  const uBox = (mat, u, yy, offset, uw, hh, dep) => side
    ? box(mat, plane + offset, yy, u, dep, hh, uw)
    : box(mat, u, yy, plane + offset, uw, hh, dep);
  const u = side ? z : x, paneW = w - 0.13, paneH = h - 0.13;
  const frameOffset = 0.14, barOffset = 0.185;
  // Flat, opaque glass stays clear of its projecting timber frame.
  uBox(m.glass, u, y, 0.112, paneW, paneH, 0.025);
  for (const s of [-1, 1]) {
    uBox(m.trim, u + s * (w / 2 - 0.035), y, frameOffset, 0.07, h + 0.09, 0.08);
    uBox(m.trim, u, y + s * (h / 2 - 0.035), frameOffset, w, 0.07, 0.08);
  }
  uBox(m.trim, u, y, barOffset, 0.035, paneH, 0.025);
  uBox(m.trim, u, y - 0.045, barOffset, paneW, 0.035, 0.025);
  uBox(m.trim, u, y - h / 2 - 0.095, side ? 0.11 : 0.135, w + 0.18, 0.08, side ? 0.18 : 0.22);
  // A flat illustration reads as a shelf behind the original jade glass, without noisy reflections.
  if (display) {
    const p = side ? decal(m.display, plane + 0.129, y, u, paneW, paneH, '+x')
      : decal(m.display, u, y, plane + 0.129, paneW, paneH, '+z');
    p.uvs = p.uvs.map((v, i) => i % 2 ? v : (v + m.displayCell) / 2);
  }
}

function label(mat, x, y, z, w, h, key, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = REGIONS[key];
  p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / 512 : (u + value * rw) / 512);
}

function door(g, m, x, z, back = false) {
  const sign = back ? -1 : 1, leafZ = z - sign * 0.045;
  const width = back ? 0.72 : 0.82, height = back ? 1.53 : 1.63;
  box(m.door, x, 0.16 + height / 2, leafZ, width, height, 0.09);
  const faceZ = z + sign * 0.035;
  for (const s of [-1, 1]) box(m.trim, x + s * (width / 2 + 0.045), 0.98, z + sign * 0.018, 0.09, 1.72, 0.11);
  box(m.trim, x, 1.85, z + sign * 0.018, width + 0.18, 0.09, 0.11);
  for (const s of [-1, 1]) box(m.brass, x + s * 0.24, 0.98, faceZ, 0.022, 1.24, 0.018);
  box(m.brass, x + 0.25, 0.92, z + sign * 0.087, 0.035, 0.17, 0.04);
  // Recessed door panels add depth without washing out the saturated door colour.
  for (const y of [0.56, 1.36]) box(m.doorInset, x - 0.11, y, z + sign * 0.003, 0.36, 0.46, 0.014);
  if (!back) {
    const reveal = Math.max(0, z - g.front - 0.03);
    if (reveal > 0.02) {
      for (const s of [-1, 1]) box(m.wall, x + s * 0.46, 0.97, (g.front + z) / 2, 0.08, 1.62, reveal);
      box(m.wall, x, 1.90, (g.front + z) / 2, 1.00, 0.16, reveal + 0.08);
      box(m.trim, x, 1.81, (g.front + z) / 2, 0.91, 0.08, reveal);
    }
    const stepD = Math.min(0.31, Math.max(0.12, g.D / 2 - z + 0.13));
    box(m.stone, x, 0.055, z + 0.015, width + 0.22, 0.11, stepD);
    box(m.trim, x, 0.125, z - 0.045, width + 0.12, 0.05, 0.14);
    box(m.metal, x, 1.88, z + 0.018, 0.21, 0.11, 0.12);
    box(m.light, x, 1.865, z + 0.084, 0.15, 0.065, 0.018);
    label(m.sign, x, 1.45, z + 0.021, 0.38, 0.095, 'open');
  } else {
    const stepD = Math.min(0.20, Math.max(0.06, g.D / 2 + z));
    box(m.stone, x, 0.055, z - stepD / 2, width + 0.16, 0.11, stepD);
    box(m.metal, x, 1.83, z - 0.03, 0.17, 0.12, 0.12);
    box(m.light, x, 1.82, z - 0.097, 0.13, 0.065, 0.018);
  }
}

function planter(m, x, z, scale = 1) {
  const r = 0.16 * scale;
  cylinder(m.pot, x, 0.15 * scale, z, r, 0.30 * scale, { seg: 9, res: 8 });
  cylinder(m.brass, x, 0.315 * scale, z, r * 1.12, 0.035 * scale, { seg: 9, res: 8 });
  cylinder(m.soil, x, 0.337 * scale, z, r * 0.88, 0.012 * scale, { seg: 9, res: 8 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4, px = x + Math.cos(a) * r * 0.58, pz = z + Math.sin(a) * r * 0.58;
    box(m.leaf, px, 0.43 * scale, pz, 0.018 * scale, 0.19 * scale, 0.018 * scale);
    const leaf = box(i % 2 ? m.herb : m.leaf, px, 0.49 * scale + (i % 2) * 0.045 * scale, pz, 0.15 * scale, 0.11 * scale, 0.12 * scale);
    if (i % 2) {
      transform(leaf, { rotZ: (i - 2) * 14, about: [px, 0.49 * scale, pz] });
    }
  }
}

function acUnit(m, x, y, z) {
  // Wall brackets bear the condenser; circular fan and grille sit on its exposed end.
  for (const dz of [-0.2, 0.2]) box(m.steel, x - 0.02, y - 0.25, z + dz, 0.16, 0.06, 0.07);
  roundedBox(m.steel, x + 0.14, y, z, 0.18, 0.48, 0.64, 0.018, { seg: 1, res: 0.4 });
  cylinder(m.darkMetal, x + 0.236, y, z - 0.08, 0.16, 0.012, { axis: 'x', seg: 10, res: 6 });
  for (let i = -2; i <= 2; i++) box(m.ivory, x + 0.246, y + i * 0.045, z - 0.08, 0.008, 0.014, 0.27);
  box(m.steel, x + 0.17, y - 0.29, z, 0.035, 0.56, 0.035);
}

function canopy(g, m, B) {
  const width = B ? g.W - 0.325 : g.W - 0.30;
  const depth = B ? 1.35 : 0.90;
  const front = g.D / 2 - (B ? 0 : 0.02), back = front - depth;
  const y = B ? 2.215 : 2.015;
  box(m.canopy, g.cx, y, (front + back) / 2, width, 0.13, depth);
  if (B) {
    for (const s of [-1, 1]) box(m.wood, g.cx + s * (width / 2 - 0.10), 1.075, front - 0.10, 0.10, 2.15, 0.10);
    // The original terracotta slab returns along the entire right wall.
    box(m.canopy, g.right + 0.20, y, g.cz, 0.65, 0.13, g.bodyDepth + 0.25);
  }
  // Alternating short valance panels are offset from the slab's front face.
  const n = Math.floor(width / 0.48);
  for (let i = 0; i < n; i += 2) {
    const x = g.cx - width / 2 + (i + 0.5) * width / n;
    box(m.ivory, x, y - 0.065, front - 0.008, width / n * 0.72, 0.065, 0.014);
  }
  const signZ = g.front + 0.395, signY = B ? 2.705 : 2.545, signH = 0.75;
  box(m.signBase, g.cx, signY, signZ, 1.65, signH, 0.09);
  label(m.sign, g.cx, signY, signZ + 0.05, 1.59, signH - 0.065, g.signKey);
  for (const s of [-1, 1]) {
    box(m.metal, g.cx + s * 0.56, B ? 2.34 : 2.12, signZ, 0.035, 0.18, 0.035);
    box(m.metal, g.cx + s * 0.56, B ? 2.38 : 2.20, (signZ + g.front) / 2, 0.035, 0.035, signZ - g.front);
  }
}

function frontMenu(m, x, z, key) {
  // A compact pavement menu, feet and board contained within the inherited footprint.
  box(m.wood, x, 0.48, z, 0.48, 0.60, 0.065);
  for (const s of [-1, 1]) {
    box(m.wood, x + s * 0.17, 0.24, z - 0.045, 0.035, 0.44, 0.045);
    box(m.wood, x + s * 0.17, 0.10, z + 0.02, 0.04, 0.20, 0.24);
  }
  box(m.ivory, x, 0.48, z + 0.039, 0.38, 0.48, 0.012);
  label(m.sign, x, 0.48, z + 0.050, 0.36, 0.44, key);
}

function streetDetails(g, m, entrance) {
  planter(m, g.right - 0.30, g.D / 2 - 0.20, 0.85);
  const menuX = g.cx + g.bodyW * 0.32;
  frontMenu(m, menuX, g.front + 0.40, g.vegetarian ? 'menuV' : 'menuM');
  // Door-side opening-hours plaque and a separate street number plate.
  const plaqueX = entrance.x + (entrance.x < 0 ? 0.66 : -0.66);
  box(m.signBase, plaqueX, 1.55, g.front + 0.112, 0.37, 0.22, 0.045);
  label(m.sign, plaqueX, 1.55, g.front + 0.139, 0.33, 0.17, 'open');
  box(m.trim, entrance.x + 0.57, 1.78, g.front + 0.12, 0.27, 0.12, 0.05);
  label(m.sign, entrance.x + 0.57, 1.78, g.front + 0.15, 0.24, 0.095, g.B ? 'addressB' : 'addressA');
  // Compact waste/recycling bins sit against the rear wall, clear of the back door.
  for (let i = 0; i < 2; i++) {
    const x = g.right - 0.42 - i * 0.34, z = g.back - 0.12;
    roundedBox(i ? m.leaf : m.door, x, 0.24, z, 0.27, 0.48, 0.20, 0.018, { seg: 1, res: 0.4 });
    box(m.steel, x, 0.49, z, 0.29, 0.045, 0.22);
    label(m.sign, x, 0.30, z - 0.105, 0.21, 0.085, 'recycling', '-z');
  }
  // The original barrel table and two stools remain beside the front window.
  const tx = g.cx - g.bodyW * 0.32, tz = g.front + 0.58;
  cylinder(m.wood, tx, 0.325, tz, 0.28, 0.65, { seg: 10, res: 2 });
  cylinder(m.wood, tx, 0.665, tz, 0.32, 0.07, { seg: 12, res: 2 });
  for (const y of [0.17, 0.51]) cylinder(m.brass, tx, y, tz, 0.286, 0.025, { seg: 10, res: 2 });
  for (const dx of [-0.52, 0.52]) {
    box(m.trim, tx + dx, 0.18, tz, 0.22, 0.36, 0.23);
    box(m.wood, tx + dx, 0.375, tz, 0.25, 0.04, 0.25);
  }
  cylinder(m.ivory, tx, 0.711, tz, 0.12, 0.022, { seg: 10, res: 2 });
  cylinder(g.vegetarian ? m.herb : m.peach, tx + 0.035, 0.7645, tz - 0.02, 0.038, 0.085, { seg: 8, res: 2 });
  cylinder(m.darkMetal, tx + 0.035, 0.808, tz - 0.02, 0.029, 0.004, { seg: 8, res: 2 });
  // A narrow waiting bench fits beneath the left roof overhang.
  const bx = g.left - 0.11, bz = g.cz + 0.12;
  for (const dz of [-0.38, 0.38]) box(m.metal, bx, 0.215, bz + dz, 0.22, 0.43, 0.045);
  for (const dx of [-0.08, 0, 0.08]) box(m.wood, bx + dx, 0.45, bz, 0.075, 0.055, 1.02);
  for (const dz of [-0.38, 0.38]) box(m.metal, bx + 0.09, 0.57, bz + dz, 0.035, 0.33, 0.035);
  for (const y of [0.59, 0.73]) box(m.wood, bx + 0.09, y, bz, 0.045, 0.10, 1.02);
}

function roofAndUtilities(g, m, B) {
  if (!B) {
    hipRoof(m, g.cx, g.cz, g.W, g.D - 0.65, 2.63, 3.33);
    // Original full-height capped chimney sets the 3.53 m silhouette above the hip.
    const x = g.cx - g.bodyW * 0.30, z = g.cz - g.bodyDepth * 0.20;
    box(m.chimney, x, 3.075, z, 0.25, 0.75, 0.30);
    box(m.ivory, x, g.H - 0.04, z, 0.35, 0.08, 0.40);
    return;
  }
  // Exact original terrace, parapets, and full rear-left rooftop room with its own gable.
  box(m.roofEdge, g.cx, 4.195, g.cz, g.bodyW + 0.40, 0.13, g.bodyDepth + 0.40);
  for (const s of [-1, 1]) {
    box(m.wall, g.cx + s * (g.bodyW / 2 + 0.20), 4.27, g.cz, 0.10, 0.28, g.bodyDepth + 0.40);
    box(m.wall, g.cx, 4.27, g.cz + s * (g.bodyDepth / 2 + 0.20), g.bodyW + 0.40, 0.28, 0.10);
  }
  const rw = g.bodyW * 0.36, rd = g.bodyDepth * 0.55, rx = g.cx - g.bodyW * 0.25, rz = g.cz - g.bodyDepth * 0.20;
  box(m.stone, rx, 4.22, rz, rw + 0.15, 0.16, rd + 0.15);
  box(m.wall, rx, 4.625, rz, rw, 0.65, rd);
  prism(m.roof, m.roofEdge, rx, 4.95, rz, rw + 0.40, rd + 0.40, 0.70, { ridge: 'x', slab: 0.11, uv: 1.8, res: 0 });
  for (const s of [-1, 1]) box(m.roofEdge, rx, 4.895, rz + s * (rd / 2 + 0.20), rw + 0.40, 0.11, 0.09);
  cylinder(m.roofEdge, rx, 5.65, rz, g.H - 5.65, rw + 0.40, { axis: 'x', seg: 8, res: 8 });
  // Roof-room ventilator is attached to the front wall.
  const rzFront = rz + rd / 2;
  box(m.darkMetal, rx, 4.62, rzFront + 0.02, 0.50, 0.25, 0.04);
  for (let i = 0; i < 4; i++) box(m.steel, rx, 4.54 + i * 0.05, rzFront + 0.048, 0.43, 0.014, 0.018);
  // Low equipment and tank sit on the terrace, below the original roof landmark.
  const ux = g.right - 0.48, uz = g.cz - 0.30;
  box(m.steel, ux, 4.38, uz, 0.68, 0.30, 0.54);
  box(m.roofEdge, ux, 4.55, uz, 0.74, 0.05, 0.59);
  for (let i = -2; i <= 2; i++) box(m.ivory, ux + i * 0.105, 4.37, uz + 0.28, 0.045, 0.17, 0.018);
  const tx = g.right - 0.55, tz = g.back + 0.60;
  for (const dx of [-0.16, 0.16]) box(m.steel, tx + dx, 4.30, tz, 0.06, 0.14, 0.42);
  cylinder(m.tank, tx, 4.52, tz, 0.25, 0.38, { seg: 10, res: 0.3 });
  cylinder(m.brass, tx, 4.72, tz, 0.26, 0.035, { seg: 10, res: 0.3 });
  cylinder(m.steel, tx, 4.755, tz, 0.20, 0.035, { seg: 10, res: 0.3 });
}

function serviceDetails(g, m, B, rearX) {
  const top = B ? 4.06 : 2.57;
  for (const x of [g.left + 0.12, g.right - 0.12]) {
    cylinder(m.darkMetal, x, top / 2, g.back - 0.11, 0.032, top, { seg: 8, res: 8 });
    for (const y of [0.45, 1.6, top - 0.16]) box(m.brass, x, y, g.back - 0.075, 0.07, 0.032, 0.08);
  }
  acUnit(m, g.right, B ? 3.05 : 1.95, g.cz - 0.15);
  box(m.darkMetal, g.cx, top - 0.015, g.back - 0.10, g.bodyW, 0.065, 0.08);
  // The rear entrance has a real leaf, frame, handle, lamp and shallow step.
  door(g, m, rearX, g.back - 0.115, true);
  label(m.sign, rearX + 0.75, 1.28, g.back - 0.095, 0.42, 0.17, 'delivery', '-z');
}

function herbBoxes(g, m, windows) {
  for (const o of [windows[0], windows[2]]) {
    const z = g.front + 0.29, w = Math.min(0.76, o.w - 0.10);
    for (const s of [-1, 1]) box(m.metal, o.x + s * w * 0.32, 3.035, g.front + 0.19, 0.035, 0.04, 0.20);
    box(m.pot, o.x, 3.13, z, w, 0.15, 0.18);
    box(m.soil, o.x, 3.209, z, w - 0.055, 0.012, 0.135);
    for (let i = 0; i < 5; i++) {
      const x = o.x - w * 0.39 + i * w * 0.195;
      box(i % 2 ? m.leaf : m.herb, x, 3.28 + (i % 2) * 0.025, z, 0.12, 0.13, 0.12);
      if (!g.vegetarian && i % 2) box(m.peach, x, 3.36, z, 0.055, 0.055, 0.055);
    }
  }
}

export async function makeRestaurant(row, cuisine) {
  const B = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const vegetarian = cuisine === 'vegetarian', textures = await bundleTextures(), materials = [];
  const mat = (name, color, extra = {}) => { materials.push({ name, color, ...extra }); return materials.length - 1; };
  const wallA = vegetarian ? [0.87, 0.81, 0.64, 1] : [0.90, 0.79, 0.58, 1];
  const wallB = vegetarian ? [0.84, 0.77, 0.57, 1] : [0.88, 0.75, 0.53, 1];
  const m = {};
  m.wall = mat('Saturated neighbourhood restaurant render', B ? wallB : wallA);
  m.trim = mat('Warm ivory window and door frames', C.ivory);
  m.stone = mat('Sandstone thresholds and steps', [0.66, 0.55, 0.38, 1]);
  m.roof = mat('Original dark slate roof with fine courses', [1, 1, 1, 1], { texture: 3 });
  m.roofEdge = mat('Dark folded slate eaves and terrace', [0.1221, 0.1779, 0.2016, 1]);
  m.canopy = mat(B ? 'Original full-depth terracotta canopy' : 'Original olive green canopy', B ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1]);
  m.wood = mat('Oiled oak posts, tables and benches', [1, 1, 1, 1], { texture: 1 });
  m.door = mat('Deep saturated entrance doors', vegetarian ? [0.08, 0.23, 0.15, 1] : [0.12, 0.20, 0.24, 1]);
  m.doorInset = mat('Recessed door panels', vegetarian ? [0.12, 0.30, 0.19, 1] : [0.19, 0.28, 0.30, 1]);
  m.glass = mat('Flat original-colour opaque glazing', [0.3467, 0.6240, 0.5583, 1]);
  m.display = mat('Quiet restaurant displays behind jade glass', [1, 1, 1, 1], { texture: 2 });
  m.displayCell = vegetarian ? 1 : 0;
  m.signBase = mat('Painted Korean restaurant signboard', vegetarian ? [0.13, 0.27, 0.17, 1] : B ? [0.28, 0.16, 0.12, 1] : [0.15, 0.25, 0.20, 1]);
  m.sign = mat('Korean restaurant signs and menu', [1, 1, 1, 1], { texture: 0 });
  m.brass = mat('Warm brass handles and accents', C.brass);
  m.light = mat('Warm entrance lamps', C.light);
  m.metal = mat('Charcoal wall fixtures', [0.24, 0.26, 0.25, 1]);
  m.darkMetal = mat('Dark condenser fan and downpipes', [0.18, 0.20, 0.20, 1]);
  m.steel = mat('Matte outdoor service equipment', C.steel);
  m.pot = mat('Terracotta planters', rgba(PALETTE.clay));
  m.leaf = mat('Leafy street planters', [0.22, 0.40, 0.18, 1]);
  m.herb = mat('Fresh culinary herbs', vegetarian ? [0.36, 0.62, 0.22, 1] : [0.46, 0.55, 0.20, 1]);
  m.soil = mat('Potting soil', C.soil);
  m.peach = mat('Warm ceramic and menu accents', C.peach);
  m.ivory = mat('Clean cream lettering and highlights', C.ivory);
  m.chimney = mat('Original warm terracotta chimney', [0.57, 0.30, 0.20, 1]);
  m.tank = mat('Muted rooftop water tank', vegetarian ? [0.32, 0.50, 0.39, 1] : [0.38, 0.50, 0.51, 1]);

  const W = row.w, D = row.d, H = row.h, entrance = row.entrance || { x: 0, z: D / 2 - 0.25, nx: 0, nz: 1 };
  if (entrance.nz !== 1 || entrance.nx !== 0) throw new Error('C04 shop entrance must face +z');
  const cx = B ? -0.1375 : 0, cz = B ? -0.5375 : -0.325;
  const bodyW = W - (B ? 0.775 : 0.50), bodyDepth = D - (B ? 1.575 : 1.15);
  const left = cx - bodyW / 2, right = cx + bodyW / 2;
  const back = cz - bodyDepth / 2, front = cz + bodyDepth / 2;
  const top = B ? 4.13 : 2.63, wallBottom = 0.18, doorHole = { lo: entrance.x - 0.46, hi: entrance.x + 0.46, y0: 0.14, y1: 1.82 };
  const low = [-0.305, 0.295].map((p) => ({ x: cx + bodyW * p, y: 1.155, w: bodyW * 0.22 + 0.18, h: 1.21 }));
  const upper = B ? [-0.30, 0, 0.30].map((p) => ({ x: cx + p * bodyW, y: 3.555, w: bodyW * 0.19, h: 0.75 })) : [];
  const holesFront = [...low, ...upper].map((w) => ({ lo: w.x - w.w / 2, hi: w.x + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2 }));
  holesFront.push(doorHole);
  const sideZ = [cz - bodyDepth * 0.27, cz + bodyDepth * 0.22];
  const holesSide = sideZ.map((z) => ({ lo: z - 0.36, hi: z + 0.36, y0: 0.72, y1: 1.68 }));
  const rearX = cx - bodyW * 0.29;

  // Slim masonry footing and an interior floor; front, rear and side walls are cut around real openings.
  box(m.stone, cx, 0.10, cz, bodyW + 0.15, 0.16, bodyDepth + 0.15);
  box(m.peach, cx, 0.205, cz, bodyW - 0.22, 0.045, bodyDepth - 0.22);
  cutWall(m.wall, 'z', front, left, right, wallBottom, top, holesFront);
  // A continuous rear wall keeps its render flat; the separate rear door is set in front of it.
  box(m.wall, cx, (wallBottom + top) / 2, back, bodyW, top - wallBottom, 0.18);
  cutWall(m.wall, 'x', right, back, front, wallBottom, top, holesSide);
  cutWall(m.wall, 'x', left, back, front, wallBottom, top, []);

  for (const o of [...low, ...upper]) windowUnit(m, o.x, front, o.y, o.w, o.h, false, true);
  for (const z of sideZ) windowUnit(m, right, z, 1.19, 0.72, 0.96, true, true);
  const signKey = cuisine + (B ? 'B' : 'A');
  const g = { W, D, H, bodyW, bodyDepth, left, right, back, front, cx, cz, signKey, B, vegetarian };
  canopy(g, m, B);
  if (B) herbBoxes(g, m, upper);
  door(g, m, entrance.x, entrance.z);
  serviceDetails(g, m, B, rearX);
  roofAndUtilities(g, m, B);
  streetDetails(g, m, entrance);

  return { materials, textures, bake: { strength: 0.15 } };
}

export default makeRestaurant;
