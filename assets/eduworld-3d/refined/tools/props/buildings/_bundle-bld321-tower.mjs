import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, LABELS, EQUIPMENT } from './_bundle-bld321-tower-art.mjs';

const soft = { seg: 1, res: 12 };
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];

// Dimensions reconstructed from both original meshes, including B's offset
// tower, asymmetric annex parapets, and original left-to-right hipped ridge.
export function form(row) {
  const B = row.h > 9, x = row.entrance.x, z = B ? 0.075 : 0;
  // The reviewed bld314 tower measured on t16-10; scale its plan to this row's footprint.
  const sx = row.w / (B ? 6.5531 : 4.88), sz = row.d / (B ? 3.4562 : 3.54);
  const roofW = B ? row.w - 0.7995 * sx : row.w;
  const roofD = B ? row.d - 0.15 : row.d;
  return {
    B, x, z, roofW, roofD, eave: row.h - 1.37, ridge: row.h - 0.82,
    cabBottom: row.h - 2.82, glassBottom: row.h - 2.62,
    cabW: (B ? 4.81824 : 4.302) * sx, cabD: (B ? 2.95088 : 3.173) * sz,
    glassW: (B ? 4.6041 : 4.1108) * sx, glassD: (B ? 2.79558 : 3.006) * sz,
    shaftW: (B ? 2.56973 : 2.2944) * sx, shaftD: (B ? 1.5531 : 1.67) * sz,
    annex: B ? { x0: -0.18561 * sx, x1: 3.02655 * sx, back: -1.4781 * sz, front: 0.69624 * sz,
      roofX0: -0.38561 * sx, roofX1: 3.22655 * sx, roofBack: -1.6781 * sz, roofFront: 0.89624 * sz } : null,
  };
}

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((n, k) => n - a[k]), v = c.map((n, k) => n - a[k]);
  const q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...q), n = q.map((t) => t / l), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((p) => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k]))),
      max: [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k]))) } });
}

function image(material, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function originalRoof(m, f, row) {
  const hw = (f.roofW - 0.1) / 2, hd = (f.roofD - 0.1) / 2, r = hw / 2;
  const fl = [f.x - hw, f.eave, f.z + hd], fr = [f.x + hw, f.eave, f.z + hd];
  const bl = [f.x - hw, f.eave, f.z - hd], br = [f.x + hw, f.eave, f.z - hd];
  const rl = [f.x - r, f.ridge, f.z], rr = [f.x + r, f.ridge, f.z];
  face(m.roof, [fl, fr, rr, rl]); face(m.roof, [br, bl, rl, rr]);
  face(m.roof, [bl, fl, rl]); face(m.roof, [fr, br, rr]);
  // The original 10 cm gutters define the exact catalog width and depth.
  for (const s of [-1, 1]) {
    box(m.roof, f.x, f.eave, f.z + s * hd, hw * 2, 0.12, 0.1);
    box(m.roof, f.x + s * hw, f.eave, f.z, 0.1, 0.12, hd * 2);
  }
  cylinder(m.roof, f.x, row.h - 0.6, f.z, 0.035, 1.2, { seg: 6, res: 5 });
  cylinder(m.metal, f.x, f.ridge + 0.02, f.z, 0.065, 0.08, { seg: 8, res: 5 });
  const vx = f.x + (f.B ? 0.98 : 0.72), vz = f.z - 0.65;
  const roofY = f.ridge - 0.55 * 0.65 / hd;
  box(m.metal, vx, roofY + 0.055, vz, 0.45, 0.18, 0.28);
  box(m.roof, vx, roofY + 0.153, vz, 0.51, 0.045, 0.33);
  for (let i = 0; i < 4; i++) box(m.dark, vx - 0.15 + i * 0.1, roofY + 0.08, vz - 0.145, 0.035, 0.095, 0.015);
}

function cabin(m, f) {
  const floorY = f.cabBottom + 0.1, top = f.eave;
  box(m.trim, f.x, floorY, f.z, f.cabW, 0.2, f.cabD);
  const gh = top - f.glassBottom;
  // Opaque jade is intentional: it is the original's clean, flat glass.
  box(m.glass, f.x, f.glassBottom + gh / 2, f.z, f.glassW, gh, f.glassD);
  const halfX = (f.glassW - 0.0956) / 2, front = f.z + f.glassD / 2 + 0.034;
  // Keep the original three front posts at their original 6 cm thickness.
  for (const dx of [-halfX, 0, halfX]) box(m.trim, f.x + dx, f.glassBottom + gh / 2, front, 0.06, gh, 0.06);
  for (const side of [-1, 1]) {
    box(m.trim, f.x + side * halfX, f.glassBottom + gh / 2, f.z - f.glassD / 2 - 0.018, 0.06, gh, 0.06);
    box(m.trim, f.x + side * (f.glassW / 2 + 0.012), f.glassBottom + gh / 2, f.z, 0.045, gh, 0.05);
  }
  for (const s of [-1, 1]) box(m.trim, f.x, f.glassBottom + 0.014, f.z + s * f.glassD / 2, f.glassW, 0.035, 0.045);
  // Restrained, glass-tinted silhouettes of control consoles at the pane foot.
  // Their separate faces avoid z-fighting against the original solid glazing.
  const consoles = f.B ? [-0.34, -0.15, 0.15, 0.34] : [-0.27, 0.27];
  for (const dx of consoles.map((n) => n * f.glassW)) {
    box(m.interior, f.x + dx, f.glassBottom + 0.19, f.z + f.glassD / 2 + 0.008, 0.52, 0.27, 0.012);
    box(m.glassTint, f.x + dx, f.glassBottom + 0.20, f.z + f.glassD / 2 + 0.017, 0.43, 0.18, 0.006);
    box(m.interior, f.x + dx, f.glassBottom + 0.045, f.z + f.glassD / 2 + 0.008, 0.65, 0.045, 0.013);
  }
  const signZ = f.z + f.cabD / 2 + 0.008;
  image(m.labels, f.B ? LABELS.fasciaB : LABELS.fasciaA, f.x, floorY, signZ, 0.94, 0.155);
  // Physical equipment is also retained inside the enclosed observation cabin.
  box(m.wood, f.x, f.glassBottom + 0.25, f.z + 0.35, f.glassW - 0.6, 0.08, 0.45);
  for (const dx of [-0.6, 0.6]) {
    box(m.dark, f.x + dx, f.glassBottom + 0.51, f.z + 0.32, 0.42, 0.30, 0.055);
    image(m.equipment, EQUIPMENT.monitor, f.x + dx, f.glassBottom + 0.51, f.z + 0.353, 0.37, 0.23);
  }
  // Compact CCTV housings connect to the underside of the existing fascia.
  for (const dx of (f.B ? [-1.62, 1.62] : [1.45])) {
    const cz = f.z + f.cabD / 2 - 0.08;
    box(m.metal, f.x + dx, f.cabBottom - 0.055, cz, 0.045, 0.12, 0.05);
    box(m.steel, f.x + dx, f.cabBottom - 0.13, cz + 0.045, 0.18, 0.11, 0.20);
    cylinder(m.dark, f.x + dx, f.cabBottom - 0.13, cz + 0.151, 0.035, 0.018, { axis: 'z', seg: 8, res: 5 });
  }
}

function entrance(m, f, row) {
  const ex = row.entrance.x, ez = row.entrance.z, front = f.z + f.shaftD / 2;
  const leafW = f.B ? 0.72 : 0.68832, fw = leafW + 0.16;
  // Door leaf's outer face is exactly on the catalog entrance plane.
  box(m.door, ex, 0.88, ez - 0.03, leafW, 1.4, 0.06);
  for (const s of [-1, 1]) box(m.trim, ex + s * (fw / 2 - 0.04), 0.94, (front + ez) / 2, 0.08, 1.52, ez - front);
  box(m.trim, ex, 1.66, (front + ez) / 2, fw, 0.08, ez - front);
  for (const dx of [-leafW * 0.30, 0, leafW * 0.30]) box(m.brass, ex + dx, 0.88, ez + 0.009, 0.018, 1.2, 0.012);
  for (const side of [-1, 1]) box(m.glass, ex + side * leafW * 0.14, 1.20, ez + 0.007, 0.105, 0.43, 0.01);
  box(m.brass, ex + leafW * 0.29, 0.90, ez + 0.047, 0.028, 0.17, 0.025);
  for (const yy of [0.84, 0.96]) box(m.brass, ex + leafW * 0.29, yy, ez + 0.025, 0.028, 0.025, 0.05);
  box(m.stone, ex, 0.04, ez + 0.20, 0.9, 0.08, 0.22);
  box(m.stone, ex, 0.105, ez + 0.035, 0.9, 0.13, 0.15);
  box(m.dark, ex, 0.179, ez - 0.005, 0.60, 0.015, 0.09);
  // A little wall-mounted weather hood stays below the original plaque.
  box(m.accent, ex, 1.755, front + 0.15, 1.02, 0.055, 0.30);
  for (const s of [-1, 1]) box(m.metal, ex + s * 0.37, 1.69, front + 0.075, 0.035, 0.13, 0.15);
  for (const dx of [-0.37, 0.37]) box(m.metal, ex + dx, 2.18, front + 0.065, 0.08, 0.12, 0.13);
  const signZ = front + 0.09;
  roundedBox(m.accent, ex, 2.20, signZ, 1.10, 0.80, 0.09, 0.025, soft);
  image(m.labels, f.B ? LABELS.b : LABELS.a, ex, 2.20, signZ + 0.049, 1.02, 0.75);
  const lampX = ex + 0.70;
  box(m.metal, lampX, 1.91, front + 0.055, 0.11, 0.24, 0.11);
  box(m.lamp, lampX, 1.91, front + 0.116, 0.077, 0.15, 0.018);
  box(m.accent, lampX, 1.63, front + 0.03, 0.30, 0.16, 0.05);
  image(m.labels, f.B ? LABELS.numberB : LABELS.numberA, lampX, 1.63, front + 0.059, 0.28, 0.14);
  box(m.metal, ex - 0.60, 1.04, front + 0.035, 0.13, 0.18, 0.07);
  image(m.equipment, EQUIPMENT.access, ex - 0.60, 1.04, front + 0.075, 0.105, 0.145);
}

function slitWindow(m, f, side, y) {
  const x = f.x + side * f.shaftW / 2, z = f.z;
  box(m.glass, x + side * 0.012, y, z, 0.024, 0.62, 0.29);
  for (const s of [-1, 1]) {
    box(m.trim, x + side * 0.035, y, z + s * 0.17, 0.07, 0.72, 0.05);
    box(m.trim, x + side * 0.035, y + s * 0.335, z, 0.07, 0.05, 0.29);
  }
  box(m.stone, x + side * 0.065, y - 0.38, z, 0.16, 0.07, 0.43);
}

function condenser(m, x, y, wallZ) {
  const z = wallZ - 0.11;
  for (const s of [-1, 1]) box(m.metal, x + s * 0.23, y - 0.22, wallZ - 0.095, 0.055, 0.055, 0.24);
  roundedBox(m.steel, x, y, z, 0.66, 0.43, 0.2, 0.025, soft);
  image(m.equipment, EQUIPMENT.fan, x - 0.12, y, z - 0.104, 0.34, 0.34, '-z');
  for (let i = 0; i < 5; i++) box(m.metal, x + 0.225, y - 0.13 + i * 0.065, z - 0.105, 0.12, 0.018, 0.012);
  box(m.pipe, x + 0.28, y - 0.39, wallZ - 0.025, 0.026, 0.41, 0.035);
}

function towerUtilities(m, f) {
  const back = f.z - f.shaftD / 2, px = f.x - f.shaftW / 2 + 0.15;
  cylinder(m.pipe, px, (f.cabBottom + 0.13) / 2, back - 0.035, 0.026, f.cabBottom - 0.13, { seg: 8, res: 20 });
  for (const y of [0.45, 2.4, f.cabBottom - 0.22]) box(m.metal, px, y, back - 0.01, 0.08, 0.045, 0.08);
  box(m.pipe, px, f.cabBottom - 0.045, (back + f.z - f.cabD / 2) / 2, 0.052, 0.052, back - (f.z - f.cabD / 2) + 0.07);
  const cabBack = f.z - f.cabD / 2 - 0.022;
  cylinder(m.pipe, px, (f.cabBottom - 0.045 + f.eave) / 2, cabBack, 0.026, f.eave - f.cabBottom + 0.045, { seg: 8, res: 8 });
  const gutterZ = f.z - f.roofD / 2 + 0.05;
  box(m.pipe, px, f.eave - 0.035, (cabBack + gutterZ) / 2, 0.052, 0.07, Math.abs(cabBack - gutterZ) + 0.052);
  box(m.metal, px, f.glassBottom + 0.58, cabBack + 0.018, 0.09, 0.035, 0.065);
  box(m.pipe, px, 0.10, back - 0.065, 0.055, 0.08, 0.11);
  for (const s of [-1, 1]) {
    const xx = f.x + s * (f.shaftW / 2 - 0.055);
    box(m.trim, xx, (f.cabBottom + 0.18) / 2, f.z + f.shaftD / 2 + 0.012, 0.055, f.cabBottom - 0.18, 0.025);
  }
  for (const y of (f.B ? [3.6, 5.1, 6.55] : [3.35, 4.55])) slitWindow(m, f, -1, y);
  if (!f.B) condenser(m, f.x + 0.38, 2.9, back);
  if (!f.B) {
    const boardX = f.x + f.shaftW / 2;
    box(m.accent, boardX + 0.035, 2.20, f.z + 0.10, 0.07, 0.61, 0.61);
    image(m.equipment, EQUIPMENT.timetable, boardX + 0.075, 2.20, f.z + 0.10, 0.54, 0.51, '+x');
  }
  // A rear maintenance cabinet, not an invented second entrance.
  box(m.steel, f.x + 0.45, 1.0, back - 0.055, 0.48, 0.62, 0.11);
  box(m.accent, f.x + 0.45, 1.0, back - 0.114, 0.38, 0.51, 0.015);
  for (let i = 0; i < 4; i++) box(m.steel, f.x + 0.45, 0.90 + i * 0.065, back - 0.125, 0.25, 0.018, 0.012);
}

function annex(m, f) {
  const a = f.annex, shaftRight = f.x + f.shaftW / 2, shaftBack = f.z - f.shaftD / 2;
  const body = (x0, x1, z0, z1) => box(m.wall, (x0 + x1) / 2, 1.13, (z0 + z1) / 2, x1 - x0, 1.90, z1 - z0);
  body(a.x0, a.x1, a.back, shaftBack);
  body(shaftRight, a.x1, shaftBack, a.front);
  box(m.stone, (a.x0 + a.x1) / 2, 0.10, (a.back + a.front) / 2, a.x1 - a.x0 + 0.15, 0.16, a.front - a.back + 0.15);
  box(m.roof, (a.roofX0 + a.roofX1) / 2, 2.145, (a.roofBack + a.roofFront) / 2,
    a.roofX1 - a.roofX0, 0.13, a.roofFront - a.roofBack);
  // Original 10 cm cream parapets, with the exact asymmetric outer bounds.
  for (const x of [a.roofX0, a.roofX1]) box(m.wall, x, 2.22, (a.roofBack + a.roofFront) / 2, 0.1, 0.28, a.roofFront - a.roofBack);
  for (const z of [a.roofBack, a.roofFront]) box(m.wall, (a.roofX0 + a.roofX1) / 2, 2.22, z, a.roofX1 - a.roofX0, 0.28, 0.1);
  // Low paired ventilation units remain below the annex's roof parapet.
  for (const x of [1.45, 2.35]) {
    box(m.steel, x, 2.265, -0.63, 0.58, 0.11, 0.43);
    for (let i = 0; i < 4; i++) box(m.metal, x - 0.18 + i * 0.12, 2.325, -0.63, 0.045, 0.014, 0.30);
  }
  const wx = 1.36, wy = 1.15;
  box(m.glass, wx, wy, a.front + 0.014, 0.68, 0.72, 0.025);
  for (const s of [-1, 1]) {
    box(m.trim, wx + s * 0.37, wy, a.front + 0.038, 0.06, 0.84, 0.08);
    box(m.trim, wx, wy + s * 0.39, a.front + 0.038, 0.68, 0.06, 0.08);
  }
  box(m.stone, wx, 0.70, a.front + 0.075, 0.87, 0.08, 0.20);
  box(m.accent, 2.34, 1.24, a.front + 0.037, 0.92, 0.76, 0.07);
  image(m.equipment, EQUIPMENT.map, 2.34, 1.24, a.front + 0.077, 0.85, 0.69);
  box(m.accent, 1.99, 1.85, a.front + 0.04, 1.85, 0.28, 0.08);
  image(m.labels, LABELS.annex, 1.99, 1.85, a.front + 0.085, 1.78, 0.235);
  // The annex's side opening has its own shallow, wall-supported rain hood.
  const sideZ = -0.31, sideY = 1.12;
  box(m.glass, a.x1 + 0.014, sideY, sideZ, 0.025, 0.68, 0.84);
  for (const s of [-1, 1]) {
    box(m.trim, a.x1 + 0.039, sideY, sideZ + s * 0.45, 0.08, 0.80, 0.06);
    box(m.trim, a.x1 + 0.039, sideY + s * 0.37, sideZ, 0.08, 0.06, 0.84);
  }
  box(m.stone, a.x1 + 0.07, sideY - 0.45, sideZ, 0.20, 0.08, 1.02);
  box(m.accent, a.x1 + 0.10, 1.64, sideZ, 0.20, 0.06, 1.06);
  for (const s of [-1, 1]) box(m.metal, a.x1 + 0.045, 1.57, sideZ + s * 0.34, 0.09, 0.12, 0.03);
  // Framed, stepped service door on the rear annex wall.
  const dx = 1.45, dz = a.back - 0.025;
  box(m.door, dx, 0.98, dz, 0.76, 1.60, 0.05);
  for (const s of [-1, 1]) box(m.trim, dx + s * 0.42, 1.0, dz, 0.08, 1.72, 0.09);
  box(m.trim, dx, 1.85, dz, 0.92, 0.08, 0.09);
  box(m.brass, dx - 0.23, 0.96, dz - 0.04, 0.035, 0.16, 0.035);
  box(m.stone, dx, 0.07, a.back - 0.10, 0.95, 0.14, 0.20);
  box(m.trim, dx, 1.99, a.back - 0.015, 0.70, 0.16, 0.03);
  image(m.labels, LABELS.staff, dx, 1.99, a.back - 0.035, 0.66, 0.14, '-z');
  condenser(m, 2.56, 1.49, a.back);
}

function plant(m, x, z, variant = 0) {
  cylinder(m.pot, x, 0.16, z, 0.17, 0.32, { seg: 8, res: 8 });
  cylinder(m.trim, x, 0.315, z, 0.18, 0.045, { seg: 8, res: 8 });
  cylinder(m.soil, x, 0.34, z, 0.14, 0.01, { seg: 8, res: 8 });
  box(m.wood, x, 0.47, z, 0.03, 0.26, 0.03);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094, dx = Math.cos(a) * 0.065, dz = Math.sin(a) * 0.065;
    roundedBox(i % 2 ? m.leaf2 : m.leaf, x + dx, 0.52 + (i % 2) * 0.09 + variant * 0.04, z + dz, 0.19, 0.23, 0.17, 0.045, soft);
  }
}

function bench(m, x, z, side = false) {
  const b = (mat, dx, y, dz, w, h, d) => side ? box(mat, x + dz, y, z + dx, d, h, w) : box(mat, x + dx, y, z + dz, w, h, d);
  for (const s of [-1, 1]) {
    b(m.metal, s * 0.35, 0.20, 0, 0.045, 0.40, 0.29);
    b(m.metal, s * 0.35, 0.49, -0.115, 0.045, 0.34, 0.045);
  }
  for (let i = 0; i < 3; i++) b(m.wood, 0, 0.40, -0.09 + i * 0.09, 0.88, 0.05, 0.07);
  for (let i = 0; i < 2; i++) b(m.wood, 0, 0.54 + i * 0.10, -0.12, 0.88, 0.07, 0.045);
}

function street(m, f, row) {
  plant(m, f.x - 0.82, row.entrance.z + 0.24);
  plant(m, f.B ? 2.91 : f.x + 0.82, row.entrance.z + 0.24, f.B ? 1 : 0);
  bench(m, f.B ? 2.04 : 1.57, f.B ? 1.17 : 0.15, !f.B);
  const bx = f.x - f.shaftW / 2 - 0.30, bz = f.z + 0.30;
  roundedBox(m.accent, bx, 0.28, bz, 0.33, 0.56, 0.32, 0.025, soft);
  box(m.metal, bx, 0.575, bz, 0.36, 0.055, 0.35);
  box(m.dark, bx, 0.47, bz + 0.167, 0.20, 0.065, 0.012);
  image(m.equipment, EQUIPMENT.recycle, bx, 0.25, bz + 0.165, 0.19, 0.21);
}

export default async function make(row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw new Error('Unexpected tower entrance normal');
  const f = form(row), materials = [], m = {};
  const add = (key, color, name) => { m[key] = materials.push({ name, color }) - 1; };
  add('wall', f.B ? [0.96, 0.885, 0.70, 1] : [0.94, 0.86, 0.68, 1], 'Original pale warm cream mineral plaster');
  add('trim', [0.98, 0.925, 0.77, 1], 'Clean cream cabin fascia and original thin mullions');
  add('stone', [0.59, 0.54, 0.43, 1], 'Warm cut-stone foundation and entrance steps');
  add('roof', [0.1221, 0.1779, 0.2016, 1], 'Untextured original dark slate roof');
  add('glass', [0.3467, 0.624, 0.5583, 1], 'Clean flat original jade glazing');
  add('glassTint', f.B ? [0.25, 0.49, 0.47, 1] : [0.28, 0.54, 0.46, 1], 'Control screens seen through tinted glazing');
  add('interior', f.B ? [0.18, 0.37, 0.38, 1] : [0.20, 0.42, 0.33, 1], 'Glazed interior console silhouettes');
  add('accent', f.B ? [0.055, 0.18, 0.26, 1] : [0.06, 0.27, 0.19, 1], 'Variant navy or emerald enamel');
  add('door', f.B ? [0.045, 0.15, 0.20, 1] : [0.075, 0.25, 0.18, 1], 'Saturated dark entrance door');
  add('metal', rgba(P.charcoal), 'Matte dark steel hardware');
  add('dark', [0.075, 0.12, 0.12, 1], 'Vent openings and rubber threshold');
  add('brass', [0.66, 0.44, 0.15, 1], 'Original warm brass door rails');
  add('steel', rgba(P.steel), 'Light grey air-conditioning cabinet');
  add('pipe', [0.47, 0.53, 0.47, 1], 'Muted painted drainpipes');
  add('lamp', rgba(P.butter), 'Warm entrance lantern glazing');
  add('wood', rgba(WOODS.oak.base), 'Warm oak bench and control desk');
  add('pot', f.B ? rgba(P.clay) : [0.20, 0.43, 0.34, 1], 'Variant terracotta or green ceramic pots');
  add('leaf', [0.16, 0.40, 0.16, 1], 'Green planter foliage');
  add('leaf2', [0.29, 0.51, 0.20, 1], 'Sunlit planter foliage');
  add('soil', [0.19, 0.14, 0.08, 1], 'Planter soil');
  m.labels = materials.push({ name: 'Shared Korean signs atlas', texture: 0 }) - 1;
  m.equipment = materials.push({ name: 'Shared control equipment and neighbourhood details', texture: 1 }) - 1;
  const textures = await bundleTextures();
  box(m.stone, f.x, 0.10, f.z, f.shaftW + 0.15, 0.16, f.shaftD + 0.15);
  box(m.wall, f.x, (f.cabBottom + 0.18) / 2, f.z, f.shaftW, f.cabBottom - 0.18, f.shaftD, { res: 0.8 });
  if (f.B) annex(m, f);
  cabin(m, f);
  originalRoof(m, f, row);
  entrance(m, f, row);
  towerUtilities(m, f);
  street(m, f, row);
  return { materials, textures, bake: { strength: 0.15 } };
}
