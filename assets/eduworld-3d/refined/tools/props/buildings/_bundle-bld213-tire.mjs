import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { REGIONS, bundleTextures } from './_bundle-bld213-tire-textures.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const soft = { seg: 1, res: 12 };

function label(m, key, x, y, z, w, h, facing = '+z') {
  const p = decal(m.atlas, x, y, z, w, h, facing), [u, v, rw, rh] = REGIONS[key];
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value * rh : u + value * rw) / 512);
  return p;
}

function local(x, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, 0, z] });
}

// Explicit flat faces retain the catalog's elliptical vault and shallow gable.
function surface(material, faces) {
  const P = [], N = [], U = [], I = [];
  for (const face of faces) {
    const a = face[1].map((v, k) => v - face[0][k]), b = face[2].map((v, k) => v - face[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n), start = P.length / 3;
    for (const p of face) { P.push(...p); N.push(...n.map((v) => v / l)); U.push(p[0], p[2]); }
    I.push(start, start + 1, start + 2);
    if (face.length === 4) I.push(start, start + 2, start + 3);
  }
  const min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))), max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(p);
  return p;
}

function gable(m, g) {
  const x0 = -g.W / 2, x1 = g.W / 2, bz = -g.D / 2 + 0.045, fz = g.D / 2 - 0.137, cz = -0.046, e = 3.33, ridge = 4.13;
  surface(m.roof, [
    [[x0, e, fz], [x1, e, fz], [x1, ridge, cz], [x0, ridge, cz]],
    [[x1, e, bz], [x0, e, bz], [x0, ridge, cz], [x1, ridge, cz]],
    [[x0, e - 0.1, fz], [x0, ridge - 0.1, cz], [x1, ridge - 0.1, cz], [x1, e - 0.1, fz]],
    [[x1, e - 0.1, bz], [x1, ridge - 0.1, cz], [x0, ridge - 0.1, cz], [x0, e - 0.1, bz]],
    [[x0, e, bz], [x0, e, fz], [x0, ridge, cz]],
    [[x1, e, fz], [x1, e, bz], [x1, ridge, cz]],
  ]);
  box(m.roof, 0, 3.28, bz, g.W, 0.12, 0.09);
  box(m.roof, 0, 3.28, fz, g.W, 0.12, 0.09);
  // A low extractor sits on the back slope, following the existing pitch.
  const vz = -2.13, vy = ridge - 0.8 * Math.abs(vz - cz) / ((fz - bz) / 2);
  const vent = box(m.roof, 1.18, vy + 0.07, vz, 0.85, 0.16, 0.4);
  const slope = Math.atan2(0.8, (fz - bz) / 2) * 180 / Math.PI;
  transform(vent, { rotX: -slope, about: [1.18, vy, vz] });
  for (let i = 0; i < 4; i++) {
    const louvre = box(m.steel, 1.18, vy + 0.156, vz - 0.135 + i * 0.09, 0.69, 0.012, 0.023);
    transform(louvre, { rotX: -slope, about: [1.18, vy, vz] });
  }
  const cap = cylinder(m.roof, 0, g.H - 0.045, cz, 0.045, g.W, { axis: 'x', seg: 8, res: 20 });
  // A low cap, not an enlarged roof: highest vertex is exactly the catalog height.
  for (let i = 0; i < cap.positions.length; i += 3) cap.positions[i + 1] += g.H - cap.box.max[1];
  cap.box.min[1] += g.H - cap.box.max[1]; cap.box.max[1] = g.H;
}

function vault(m, g) {
  const x0 = g.cx - g.bw / 2 - 0.15, x1 = g.cx + g.bw / 2 + 0.15, bz = -g.D / 2, fz = g.front + 0.15;
  const e = g.top, rise = g.H - e, half = (x1 - x0) / 2;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16;
    const xa = g.cx + half * Math.cos(a), xb = g.cx + half * Math.cos(b), ya = e + rise * Math.sin(a), yb = e + rise * Math.sin(b);
    surface(m.roof, [
      [[xa, ya, bz], [xb, yb, bz], [xb, yb, fz], [xa, ya, fz]],
      [[xa, ya - 0.05, fz], [xb, yb - 0.05, fz], [xb, yb - 0.05, bz], [xa, ya - 0.05, bz]],
    ]);
    surface(m.trim, [
      [[xb, yb, fz], [g.cx, e, fz], [xa, ya, fz]],
      [[xa, ya, bz], [g.cx, e, bz], [xb, yb, bz]],
    ]);
  }
}

function window(m, x, z, angle, y, w, h, plant = false) {
  local(x, z, angle, () => {
    const t = 0.055;
    box(m.glass, 0, y, 0.032, w - 2 * t, h - 2 * t, 0.025);
    for (const s of [-1, 1]) {
      box(m.trim, s * (w / 2 - t / 2), y, 0.044, t, h, 0.075);
      box(m.trim, 0, y + s * (h / 2 - t / 2), 0.044, w - 2 * t, t, 0.075);
      box(m.curtain, s * (w / 2 - 0.09), y, 0.047, 0.055, h - 0.12, 0.006);
    }
    box(m.trim, 0, y, 0.085, 0.025, h - 0.11, 0.026);
    box(m.trim, 0, y - 0.05, 0.085, w - 0.11, 0.025, 0.026);
    box(m.trim, 0, y - h / 2 - 0.015, 0.045, w + 0.08, 0.065, 0.17);
    if (plant) {
      box(m.pot, -w * 0.23, y - h * 0.31, 0.05, 0.12, 0.12, 0.008);
      box(m.leaf, -w * 0.23, y - h * 0.17, 0.051, 0.11, 0.18, 0.008);
      box(m.paper, w * 0.21, y - h * 0.27, 0.051, 0.12, 0.18, 0.008);
    }
  });
}

function entrance(m, g, row) {
  const ex = row.entrance.x, ez = row.entrance.z, w = g.B ? 0.42 : 0.65, h = g.B ? 1.4 : 1.6, base = 0.18;
  const wallZ = g.B ? g.officeFront : g.front + 0.05;
  for (const s of [-1, 1]) {
    box(m.trim, ex + s * (w / 2 + 0.04), base + (h + 0.12) / 2, (wallZ + ez) / 2, 0.08, h + 0.12, ez - wallZ + 0.035);
    box(m.brass, ex + s * w * 0.3, base + h / 2, ez + 0.006, 0.014, h - 0.2, 0.012);
  }
  box(m.trim, ex, base + h + 0.08, ez - 0.02, w + 0.16, 0.08, 0.09);
  box(m.door, ex, base + h / 2, ez - 0.03, w, h, 0.06);
  box(m.brass, ex, base + h / 2, ez + 0.006, 0.014, h - 0.2, 0.012);
  box(m.brass, ex + w * 0.29, 0.93, ez + 0.026, 0.028, 0.11, 0.035);
  const front = g.B ? ez + 0.29 : g.D / 2;
  box(m.plinth, ex, 0.04, front - 0.14, w + 0.28, 0.08, 0.28);
  box(m.trim, ex, 0.12, ez - 0.035, w + 0.16, 0.08, 0.16);
  label(m, 'open', ex, g.B ? 1.28 : 1.46, ez + 0.008, w * 0.68, 0.14);
  const cy = base + h + 0.33;
  box(m.accent, ex, cy, (wallZ + ez) / 2 - 0.005, w + 0.35, 0.065, ez - wallZ + 0.06);
  for (const s of [-1, 0, 1]) box(m.trim, ex + s * (w + 0.35) * 0.27, cy + 0.0355, (wallZ + ez) / 2 - 0.005, 0.055, 0.006, ez - wallZ + 0.06);
  for (const s of [-1, 1]) box(m.metal, ex + s * (w / 2 + 0.05), cy - 0.095, wallZ + 0.04, 0.025, 0.17, 0.06);
  box(m.metal, ex, cy + 0.15, wallZ + 0.035, 0.2, 0.095, 0.07);
  box(m.light, ex, cy + 0.125, wallZ + 0.076, 0.135, 0.04, 0.018);
  const plateX = g.B ? ex + 0.43 : ex + 0.37;
  box(m.door, plateX, 1.78, wallZ + 0.0125, 0.23, 0.23, 0.025);
  label(m, g.wash ? 'number7' : 'number6', plateX, 1.78, wallZ + 0.026, 0.22, 0.22);
  if (!g.B) {
    box(m.door, ex, 2.58, g.front + 0.083, 0.86, 0.31, 0.026);
    label(m, g.wash ? 'washPrice' : 'reception', ex, 2.58, g.front + 0.101, 0.8, 0.27);
  }
}

function office(m, g) {
  const x = g.officeX, z = -0.045, w = 1.4, d = g.officeD, h = 2.2;
  box(m.plinth, x, 0.09, z, 1.55, 0.18, d + 0.15);
  box(m.wall, x, 0.18 + h / 2, z, w, h, d);
  box(m.roof, x, 2.445, z, 1.8, 0.13, d + 0.4);
  for (const s of [-1, 1]) {
    box(m.wall, x + s * 0.9, 2.52, z, 0.1, 0.28, d + 0.4);
    box(m.trim, x + s * 0.9, 2.67, z, 0.1, 0.035, d + 0.4);
    box(m.wall, x, 2.52, z + s * (d / 2 + 0.2), 1.8, 0.28, 0.1);
    box(m.trim, x, 2.67, z + s * (d / 2 + 0.2), 1.82, 0.035, 0.11);
    for (const zz of [-d * 0.27 - 0.045, d * 0.27 - 0.045]) window(m, x + s * 0.7, zz, s * 90, 1.145, 0.73, 0.83, true);
  }
  for (const xx of [-0.35, 0.35]) window(m, x + xx, z - d / 2, 180, 1.22, 0.396, 0.78);
  label(m, g.wash ? 'washPrice' : 'reception', x, 1.99, g.officeFront + 0.006, 0.84, 0.3);
}

function planter(m, x, z, floor = 0.18, scale = 1) {
  cylinder(m.pot, x, floor + 0.135 * scale, z, 0.16 * scale, 0.27 * scale, { seg: 8, res: 10 });
  cylinder(m.pot, x, floor + 0.27 * scale, z, 0.18 * scale, 0.04 * scale, { seg: 8, res: 10 });
  box(m.wood, x, floor + 0.42 * scale, z, 0.025, 0.28 * scale, 0.025);
  for (let i = 0; i < 3; i++) roundedBox(m.leaf, x + Math.cos(i * 2.1) * 0.06 * scale, floor + (0.46 + i * 0.065) * scale, z + Math.sin(i * 2.1) * 0.05 * scale, 0.24 * scale, 0.17 * scale, 0.2 * scale, 0.045, soft);
}

function bench(m, x, z, angle = 0, floor = 0.18) {
  local(x, z, angle, () => {
    for (const s of [-1, 1]) {
      box(m.metal, s * 0.38, floor + 0.2, 0, 0.04, 0.4, 0.23);
      box(m.metal, s * 0.38, floor + 0.54, -0.1, 0.04, 0.32, 0.035);
    }
    for (const zz of [-0.08, 0, 0.08]) box(m.wood, 0, floor + 0.42, zz, 1.04, 0.045, 0.075);
    for (const yy of [0.56, 0.7]) box(m.wood, 0, floor + yy, -0.1, 1.04, 0.1, 0.035);
  });
}

function ac(m, g) {
  local(g.B ? g.officeX + 0.7 : g.right, g.B ? -0.1 : -1.9, 90, () => {
    const y = g.B ? 1.9 : 2.35, dep = g.B ? 0.18 : 0.115;
    for (const s of [-1, 1]) box(m.metal, s * 0.23, y - 0.245, dep / 2, 0.035, 0.035, dep);
    roundedBox(m.trim, 0, y, dep / 2, 0.72, 0.45, dep, 0.022, soft);
    cylinder(m.metal, -0.15, y, dep + 0.007, 0.155, 0.014, { axis: 'z', seg: 12, res: 10 });
    cylinder(m.steel, -0.15, y, dep + 0.018, 0.042, 0.015, { axis: 'z', seg: 8, res: 10 });
    for (let i = -2; i <= 2; i++) box(m.trim, -0.15, y + i * 0.052, dep + 0.025, 0.27, 0.009, 0.008);
    for (let i = 0; i < 5; i++) box(m.metal, 0.21, y - 0.12 + i * 0.055, dep + 0.007, 0.17, 0.012, 0.008);
    box(m.trim, 0.4, y - 0.38, 0.02, 0.025, 0.77, 0.025);
  });
}

function utilities(m, g) {
  const pipeZ = g.back - 0.065;
  for (const x of [g.left + 0.22, g.right - 0.23]) {
    const top = g.B ? g.top + (g.H - g.top) * Math.sqrt(1 - ((x - g.cx) / (g.bw / 2 + 0.15)) ** 2) - 0.025 : g.top - 0.04;
    cylinder(m.metal, x, (top + 0.04) / 2, pipeZ, 0.028, top - 0.04, { seg: 8, res: 10 });
    for (const y of [0.45, top - 0.3]) box(m.steel, x, y, g.back - 0.025, 0.08, 0.035, 0.09);
    box(m.metal, x, 0.09, pipeZ - 0.015, 0.055, 0.08, 0.1);
  }
  ac(m, g);
  // A framed, stepped service door remains a door in the solid rear wall.
  local(g.cx, g.back, 180, () => {
    box(m.door, 0, 1.0, 0.025, 0.68, 1.64, 0.05);
    for (const s of [-1, 1]) box(m.trim, s * 0.38, 1.03, 0.035, 0.075, 1.7, 0.07);
    box(m.trim, 0, 1.9, 0.035, 0.835, 0.08, 0.07);
    box(m.brass, -0.23, 1.02, 0.072, 0.035, 0.14, 0.025);
    box(m.plinth, 0, 0.06, 0.05, 0.9, 0.12, 0.1);
    label(m, 'staff', 0, 1.5, 0.054, 0.49, 0.2);
  });
  // Low, wide extractor boxes, attached to the rear wall under the original roof.
  for (const x of [g.cx - 1.75, g.cx + 1.75]) {
    box(m.trim, x, g.top - 0.53, g.back - 0.05, 0.74, 0.28, 0.105);
    for (let i = 0; i < 4; i++) box(m.metal, x, g.top - 0.615 + i * 0.055, g.back - 0.113, 0.62, 0.018, 0.008);
  }
}

function inspectionEquipment(m, g, x, i) {
  for (const s of [-1, 1]) {
    box(m.metal, x + s * 0.5, 0.22, 0.88, 0.38, 0.08, 2.5);
    box(m.yellow, x + s * 0.5, 0.265, 0.88, 0.34, 0.012, 2.4);
    box(m.metal, x + s * 0.5, 0.277, 1.17, 0.29, 0.014, 0.62);
    for (let r = 0; r < 3; r++) cylinder(m.steel, x + s * 0.5, 0.3, 0.95 + r * 0.2, 0.06, 0.28, { axis: 'x', seg: 8, res: 10 });
  }
  if (i === 1) for (const s of [-1, 1]) {
    box(m.yellow, x + s * 0.89, 1.13, 0.9, 0.16, 1.9, 0.18);
    box(m.metal, x + s * 0.89, 0.225, 0.9, 0.32, 0.09, 0.43);
    box(m.metal, x + s * 0.65, 0.47, 0.9, 0.6, 0.085, 0.15);
  }
  const sx = x + 0.76, sz = 1.72;
  box(m.accent, sx, 0.61, sz, 0.45, 0.86, 0.4);
  box(m.trim, sx, 1.065, sz, 0.56, 0.05, 0.43);
  box(m.metal, sx, 1.22, sz - 0.1, 0.045, 0.3, 0.04);
  box(m.metal, sx, 1.38, sz - 0.08, 0.47, 0.33, 0.06);
  label(m, 'screen', sx, 1.38, sz - 0.045, 0.41, 0.27);
  label(m, 'bay' + (i + 1), sx, 0.66, sz + 0.206, 0.23, 0.23);
  const z = g.back + 0.39;
  box(m.wood, x - 0.22, 0.96, z, 1.1, 0.07, 0.43);
  for (const s of [-1, 1]) box(m.metal, x - 0.22 + s * 0.44, 0.58, z, 0.045, 0.76, 0.32);
  box(m.accent, x - 0.22, 0.64, z, 0.77, 0.73, 0.34);
  for (let k = 0; k < 3; k++) {
    box(m.metal, x - 0.22, 0.43 + k * 0.19, z + 0.176, 0.7, 0.013, 0.012);
    box(m.brass, x - 0.22, 0.5 + k * 0.19, z + 0.19, 0.2, 0.02, 0.02);
  }
  label(m, 'tools', x - 0.22, 1.5, g.back + 0.156, 1.15, 0.575);
}

function washEquipment(m, g, x, i) {
  const z = 1.42;
  for (const s of [-1, 1]) {
    box(m.accent, x + s * 0.83, 1.33, z, 0.13, 2.3, 0.19);
    box(m.metal, x + s * 0.83, 0.23, z, 0.34, 0.1, 0.37);
    cylinder(m.brush, x + s * 0.62, 1.19, z + 0.07, 0.17, 1.68, { seg: 8, res: 10 });
    for (const y of [0.69, 1.59]) cylinder(m.brushLight, x + s * 0.62, y, z + 0.07, 0.177, 0.065, { seg: 8, res: 10 });
  }
  box(m.accent, x, 2.52, z, 1.79, 0.16, 0.23);
  cylinder(m.brush, x, 2.2, z + 0.08, 0.16, 1.05, { axis: 'x', seg: 10, res: 10 });
  label(m, 'bay' + (i + 1), x, 2.52, z + 0.121, 0.13, 0.13);
  const bz = g.back + 0.22;
  box(m.trim, x, 0.9, bz, 1.3, 0.07, 0.28);
  for (let k = 0; k < 3; k++) {
    const xx = x - 0.39 + k * 0.38;
    box(k === 1 ? m.yellow : m.accent, xx, 1.075, bz, 0.2, 0.28, 0.17);
    box(m.paper, xx, 1.075, bz + 0.091, 0.13, 0.12, 0.008);
    box(m.metal, xx, 1.25, bz, 0.1, 0.07, 0.1);
  }
  box(m.accent, x + 0.65, 1.64, g.back + 0.215, 0.39, 0.63, 0.13);
  label(m, 'controls', x + 0.65, 1.71, g.back + 0.286, 0.33, 0.21);
  box(m.metal, x, 0.186, 1.34, 1.7, 0.012, 0.19);
  for (let k = 0; k < 11; k++) box(m.steel, x - 0.74 + k * 0.148, 0.196, 1.34, 0.028, 0.008, 0.17);
  label(m, 'washPoster', x - 0.25, 1.76, g.back + 0.156, 0.85, 0.425);
}

function interiors(m, g) {
  // Insets finish only the existing floor; there is no surrounding paved platform.
  box(m.floor, g.cx, 0.184, -0.045, g.bw - 0.34, 0.008, g.bd - 0.22);
  if (g.wash) {
    box(m.tile, g.cx, 0.73, g.back + 0.156, g.bw - 0.33, 1.1, 0.012);
    for (const s of [-1, 1]) box(m.tile, g.cx + s * (g.bw / 2 - 0.165), 0.73, -0.045, 0.012, 1.1, g.bd - 0.2);
  }
  for (let i = 0; i < 3; i++) {
    const x = g.cx + (i - 1) * g.bw / 3;
    // Retain the originals' thin ochre lane centre lines.
    box(m.yellow, x, 0.203, -0.045, 0.06, 0.014, g.bd - 0.35);
    if (g.wash) washEquipment(m, g, x, i); else inspectionEquipment(m, g, x, i);
    label(m, 'arrow', x, 0.213, g.front - 0.68, 0.28, 0.45, 'up');
    box(m.metal, x, g.top - 0.35, -0.1, 0.065, 0.04, 1.3);
    box(m.light, x, g.top - 0.38, -0.1, 0.045, 0.02, 1.2);
    for (const z of [-0.6, 0.4]) {
      const roofY = g.B ? g.top + (g.H - g.top) * Math.sqrt(1 - ((x - g.cx) / (g.bw / 2 + 0.15)) ** 2) - 0.06
        : 4.13 - 0.8 * Math.abs(z + 0.046) / (g.D / 2 - 0.091) - 0.105;
      const bottom = g.top - 0.33;
      box(m.metal, x, (roofY + bottom) / 2, z, 0.022, roofY - bottom, 0.022);
    }
  }
  // A narrow waiting bench fits beside the open bay and does not span its entrance.
  bench(m, g.left + 0.43, 1.7, 90);
  planter(m, g.right - 0.39, g.front - 0.48, 0.18, 0.85);
}

export default async function make(row) {
  const B = row.short.includes('-b-'), wash = row.short.includes('-07-'), W = row.w, D = row.d, H = row.h;
  const bw = B ? W - 1.7 : W - 0.3, bd = B ? D - 0.39 : D - 0.482, cx = B ? -0.7 : 0;
  const g = { B, wash, W, D, H, bw, bd, cx, top: B ? 3.83 : 3.33,
    left: cx - bw / 2, right: cx + bw / 2, front: bd / 2 - 0.045, back: -bd / 2 - 0.06,
    officeX: row.entrance.x, officeD: B ? (D - 0.39) * 0.75 : 0 };
  g.officeFront = -0.045 + g.officeD / 2;
  const materials = [], m = {}, mat = (key, name, color, extra = {}) => { m[key] = materials.length; materials.push({ name, color, ...extra }); };
  mat('wall', 'Original warm cream render', B ? [0.88, 0.747, 0.526, 1] : [0.8632, 0.7758, 0.6038, 1]);
  mat('trim', 'Original clear cream structural trim', [0.9473, 0.8714, 0.7084, 1]);
  mat('plinth', 'Original warm stone podium', [0.5776, 0.521, 0.4125, 1]);
  mat('roof', 'Original dark blue slate roof', [0.1221, 0.1779, 0.2016, 1]);
  mat('door', 'Saturated painted entrance', B ? [0.055, 0.145, 0.22, 1] : [0.1384, 0.2623, 0.227, 1]);
  mat('accent', 'Service equipment enamel', wash ? (B ? [0.08, 0.29, 0.43, 1] : [0.085, 0.4, 0.37, 1]) : (B ? [0.6, 0.205, 0.08, 1] : [0.15, 0.36, 0.31, 1]));
  mat('yellow', 'Original ochre lane markings and safety paint', [0.6584, 0.4397, 0.147, 1]);
  mat('brass', 'Original warm door ironmongery', [0.6172, 0.402, 0.1651, 1]);
  mat('glass', 'Original clean flat jade glazing', [0.3467, 0.624, 0.5583, 1]);
  mat('curtain', 'Curtains behind projecting window joinery', rgba(PALETTE.butter));
  mat('metal', 'Dark matte steel brackets', [0.105, 0.15, 0.16, 1]);
  mat('steel', 'Dull steel rollers and fan guards', [0.32, 0.36, 0.36, 1]);
  mat('floor', 'Smooth warm workshop floor', wash ? [0.56, 0.65, 0.59, 1] : [0.67, 0.61, 0.48, 1]);
  mat('tile', 'Clean jade wash-bay wainscot', [0.44, 0.64, 0.54, 1]);
  mat('paper', 'Warm labels and notices', rgba(PALETTE.cream));
  mat('light', 'Warm ceiling and entrance diffuser', rgba(PALETTE.butter));
  mat('pot', 'Terracotta plant pots', [0.58, 0.27, 0.13, 1]);
  mat('leaf', 'Evergreen neighbourhood planting', [0.16, 0.36, 0.16, 1]);
  mat('brush', 'Soft wash brushes', B ? [0.52, 0.16, 0.13, 1] : [0.14, 0.42, 0.43, 1]);
  mat('brushLight', 'Wash brush bands', B ? [0.83, 0.42, 0.22, 1] : [0.37, 0.68, 0.63, 1]);
  mat('atlas', 'Bundle Korean signs and equipment graphics', [1, 1, 1, 1], { texture: 0 });
  mat('wood', 'Oiled oak bench and worktop', [1, 1, 1, 1], { texture: 1 });
  const textures = await bundleTextures();
  box(m.plinth, cx, 0.09, -0.045, bw, 0.18, bd);
  box(m.wall, cx, 0.18 + (g.top - 0.18) / 2, g.back + 0.075, bw, g.top - 0.18, 0.15);
  for (const s of [-1, 1]) box(m.wall, cx + s * (bw / 2 - 0.08), 0.18 + (g.top - 0.18) / 2, -0.045, 0.16, g.top - 0.18, bd);
  box(m.wall, cx, g.top - 0.105, g.front - 0.02, bw, 0.45, 0.15);
  for (let i = 0; i < 4; i++) box(m.trim, g.left + i * bw / 3, 0.18 + (g.top - 0.18) / 2, g.front - 0.07, 0.14, g.top - 0.18, 0.14);
  for (let i = 0; i < 3; i++) {
    const x = cx + (i - 1) * bw / 3;
    for (let j = 0; j < 3; j++) box(m.roof, x, g.top - 0.155 - j * 0.12, g.front + 0.03, bw / 3 - 0.25, 0.07, 0.07);
    box(m.door, x, g.top - 0.395, g.front + 0.067, 0.19, 0.19, 0.012);
    label(m, 'bay' + (i + 1), x, g.top - 0.395, g.front + 0.076, 0.17, 0.17);
  }
  if (B) { vault(m, g); office(m, g); }
  else {
    gable(m, g);
    box(m.wall, row.entrance.x, 1.53, g.front - 0.02, 1.06, 2.7, 0.18);
    window(m, g.right, -0.25, 90, 1.56, 1.12, 0.85, true);
  }
  entrance(m, g, row);
  const sy = B ? 3.855 : 3.355, sz = B ? D / 2 - 0.055 : g.front + 0.105;
  for (const s of [-1, 1]) box(m.metal, cx + s, sy, (g.front + 0.04 + sz) / 2, 0.06, 0.08, sz - g.front - 0.04);
  box(m.door, cx, sy, sz, 2.8, 0.68, 0.085);
  label(m, (wash ? 'wash' : 'inspect') + (B ? 'B' : 'A'), cx, sy, sz + 0.048, 2.7, 0.56);
  if (B) for (const s of [-1, 1]) box(m.brass, cx + s * 1.385, sy, D / 2 - 0.01, 0.03, 0.68, 0.02);
  interiors(m, g);
  utilities(m, g);
  if (B) {
    // Office roof equipment remains below the main vaulted roof.
    box(m.trim, g.officeX, 2.56, -1.1, 0.65, 0.1, 0.63);
    cylinder(m.steel, g.officeX, 2.84, -1.1, 0.26, 0.48, { seg: 10, res: 10 });
    cylinder(m.metal, g.officeX, 3.095, -1.1, 0.28, 0.035, { seg: 10, res: 10 });
    box(m.metal, g.officeX + 0.29, 2.77, -1.1, 0.04, 0.4, 0.04);
    planter(m, g.officeX + 0.48, g.officeFront - 0.24, 0.18, 0.7);
  }
  // A small recycling bin sits on the existing interior slab.
  const bx = g.left + 0.34, bz = 0.78;
  roundedBox(m.accent, bx, 0.43, bz, 0.3, 0.5, 0.28, 0.025, soft);
  box(m.metal, bx, 0.7, bz, 0.32, 0.04, 0.3);
  label(m, 'recycle', bx, 0.45, bz + 0.146, 0.18, 0.18);
  return { materials, textures, bake: { strength: 0.15 } };
}
