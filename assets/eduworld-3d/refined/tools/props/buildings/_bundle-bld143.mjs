// 야외공연장 무대동: retain the original hall, four-post porch, hip roof (A),
// and flat roof / offset hip lantern / long narrow entrance gable (B).
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { artwork } from './_bundle-bld143-art.mjs';

const M = { wall: 0, trim: 1, roof: 2, edge: 3, accent: 4, glass: 5, stone: 6,
  brick: 7, wood: 8, metal: 9, brass: 10, light: 11, pot: 12, green: 13,
  leaf: 14, soil: 15, sign: 16, print: 17, curtain: 18, dark: 19 };
const color = (p, k = 1) => [...p.map(v => v * k / 255), 1];
const coarse = { res: 10, seg: 1 };
const tube = { seg: 8, res: 10 };
const angles = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };

function groupAt(start, x, y, z, facing = '+z') {
  for (const p of allParts().slice(start)) transform(p, { rotY: angles[facing], move: [x, y, z] });
}

function beam(mat, a, b, thick = 0.025, wide = thick) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]);
  const p = box(mat, 0, 0, 0, thick, wide, Math.hypot(dx, dy, dz));
  transform(p, { rotX: -Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI });
  transform(p, { rotY: Math.atan2(dx, dz) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function quad(mat, pts) {
  const a = pts[1].map((v, k) => v - pts[0][k]), b = pts[2].map((v, k) => v - pts[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n[1] < 0) { pts = [...pts].reverse(); n = n.map(v => -v); }
  const l = Math.hypot(...n); n = n.map(v => v / l);
  const p = { material: mat, positions: pts.flat(), normals: pts.flatMap(() => n),
    uvs: pts.flatMap(p => [p[0], p[2]]), indices: pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...pts.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...pts.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function hip(x, z, w, d, eave, peak) {
  // The original ridge has half the eave's width. Eave trims keep their 10 x 12 cm sections.
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
  const l = [x - w / 4, peak, z], r = [x + w / 4, peak, z];
  quad(M.roof, [[x0, eave, z1], [x1, eave, z1], r, l]);
  quad(M.roof, [[x1, eave, z0], [x0, eave, z0], l, r]);
  quad(M.roof, [[x0, eave, z0], [x0, eave, z1], l]);
  quad(M.roof, [[x1, eave, z1], [x1, eave, z0], r]);
  for (const zz of [z0, z1]) box(M.edge, x, eave, zz, w, 0.12, 0.1);
  for (const xx of [x0, x1]) box(M.edge, xx, eave, z, 0.1, 0.12, d);
  box(M.edge, x, peak - 0.023, z, w / 2 + 0.03, 0.045, 0.055);
  for (const side of [-1, 1]) for (let u = -w / 2 + 0.45; u < w / 2 - 0.2; u += 0.64) {
    const t = Math.min(0.94, Math.max(0.05, (w / 2 - Math.abs(u)) / (w / 4)));
    const end = [x + u, eave + (peak - eave) * t + 0.007, z + side * d / 2 * (1 - t)];
    beam(M.edge, [x + u, eave + 0.018, z + side * (d / 2 - 0.045)], end, 0.018, 0.012);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    beam(M.edge, [x + sx * (w / 2 - 0.035), eave + 0.015, z + sz * (d / 2 - 0.035)],
      [x + sx * w / 4, peak - 0.018, z + sz * 0.04], 0.035, 0.018);
  }
}

function print(x, y, z, w, h, rect, facing = '+z', mat = M.print) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u0, v0, u1, v1] = rect.map(v => v / 256);
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function poster(x, y, z, rect, facing = '+z') {
  const st = allParts().length;
  box(M.accent, 0, 0, 0.025, 0.72, 1.04, 0.05);
  print(0, 0, 0.054, 0.65, 0.96, rect);
  box(M.brass, -0.30, 0.46, 0.06, 0.035, 0.035, 0.01);
  box(M.brass, 0.30, 0.46, 0.06, 0.035, 0.035, 0.01);
  groupAt(st, x, y, z, facing);
}

function windowAt(x, y, z, w, h, facing = '+z', flowers = false) {
  const st = allParts().length, t = 0.065;
  // Curtains occupy narrow recesses beside the original clean, opaque green pane.
  box(M.curtain, 0, 0, -0.035, w - t, h - t, 0.035);
  box(M.glass, 0, 0, -0.008, w - 0.28, h - 0.13, 0.022);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w - t) / 2, 0, 0.012, t, h, 0.075);
    box(M.trim, 0, s * (h - t) / 2, 0.012, w, t, 0.075);
    box(M.curtain, s * (w / 2 - 0.1), 0, -0.008, 0.08, h - 0.13, 0.027);
  }
  box(M.trim, 0, 0, 0.029, 0.035, h - 0.12, 0.045);
  box(M.trim, 0, -0.05, 0.029, w - 0.12, 0.035, 0.045);
  box(M.stone, 0, -h / 2 - 0.02, 0.045, w + 0.09, 0.07, 0.19);
  // A shallow blind box has a clean edge, rather than a texture over the glass.
  box(M.accent, 0, h / 2 + 0.018, 0.035, w + 0.08, 0.075, 0.11);
  if (flowers) {
    box(M.pot, 0, -h / 2 - 0.15, 0.105, w * 0.75, 0.22, 0.22);
    box(M.soil, 0, -h / 2 - 0.033, 0.105, w * 0.69, 0.016, 0.16);
    for (const u of [-0.26, 0, 0.26]) {
      beam(M.green, [u, -h / 2 - 0.03, 0.1], [u + 0.04, -h / 2 + 0.13, 0.1], 0.035);
      box(M.leaf, u + 0.02, -h / 2 + 0.08, 0.11, 0.14, 0.07, 0.09);
      box(M.light, u + 0.05, -h / 2 + 0.15, 0.11, 0.07, 0.06, 0.07);
    }
  }
  groupAt(st, x, y, z, facing);
}

function doorAt(x, z, { back = false, w = 1.02, bottom = 0.18, h = 1.98 } = {}) {
  const st = allParts().length;
  const cy = bottom + h / 2, t = 0.075;
  box(M.dark, 0, cy, -0.037, w, h, 0.035);
  box(M.accent, 0, cy, -0.005, w - 0.12, h - 0.08, 0.042);
  for (const s of [-1, 1]) box(M.trim, s * (w - t) / 2, cy, 0.015, t, h + 0.08, 0.09);
  box(M.trim, 0, bottom + h + 0.02, 0.015, w, 0.075, 0.09);
  if (!back) {
    box(M.glass, 0, cy + 0.27, 0.023, w - 0.29, h * 0.40, 0.018);
    box(M.brass, 0, cy + 0.27, 0.038, 0.025, h * 0.40, 0.018);
    box(M.brass, 0, cy - 0.19, 0.043, w - 0.29, 0.035, 0.028);
    print(0, cy + 0.45, 0.054, 0.48, 0.105, [132, 196, 252, 220]);
  } else {
    box(M.glass, 0, cy + 0.40, 0.022, w - 0.32, 0.38, 0.015);
    print(0, cy + 0.02, 0.038, 0.34, 0.15, [132, 228, 188, 252]);
    for (let i = 0; i < 4; i++) box(M.edge, 0, bottom + 0.27 + i * 0.045, 0.025, w - 0.34, 0.015, 0.014);
  }
  box(M.brass, w * 0.29, cy - 0.04, 0.060, 0.026, 0.21, 0.035);
  box(M.stone, 0, 0.07, back ? 0.065 : 0.18, w + 0.18, 0.14, back ? 0.13 : 0.39);
  box(M.stone, 0, 0.035, back ? 0.125 : 0.41, w + 0.34, 0.07, back ? 0.04 : 0.20);
  box(M.brass, 0, bottom - 0.016, 0.038, w - 0.13, 0.025, 0.07);
  groupAt(st, x, 0, z + (back ? 0.016 : -0.016), back ? '-z' : '+z');
}

function lampAt(x, y, z, facing = '+z') {
  const st = allParts().length;
  box(M.edge, 0, 0, 0.022, 0.13, 0.23, 0.045);
  box(M.brass, 0, 0.045, 0.10, 0.065, 0.045, 0.16);
  roundedBox(M.light, 0, -0.025, 0.15, 0.19, 0.20, 0.15, 0.025, coarse);
  box(M.edge, 0, 0.09, 0.15, 0.24, 0.045, 0.20);
  groupAt(st, x, y, z, facing);
}

function plant(x, z, r = 0.20, h = 0.36, tall = false) {
  cylinder(M.pot, x, h / 2, z, r, h, tube);
  cylinder(M.pot, x, h - 0.025, z, r + 0.025, 0.065, tube);
  cylinder(M.soil, x, h + 0.012, z, r - 0.025, 0.018, tube);
  const top = h + (tall ? 0.53 : 0.28);
  beam(M.green, [x, h, z], [x, top, z], 0.035);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, yy = h + 0.11 + (i % 3) * 0.09, reach = r * (i % 2 ? 1 : 0.75);
    const tip = [x + Math.cos(a) * reach, yy + 0.13, z + Math.sin(a) * reach];
    beam(i % 2 ? M.green : M.leaf, [x, yy, z], tip, 0.075, 0.035);
  }
}

function bench(x, z, wide = 1.12) {
  for (const s of [-1, 1]) {
    box(M.edge, x + s * (wide / 2 - 0.14), 0.23, z, 0.055, 0.46, 0.34);
    box(M.edge, x + s * (wide / 2 - 0.14), 0.65, z - 0.14, 0.05, 0.45, 0.045);
  }
  for (const zz of [-0.12, 0, 0.12]) box(M.wood, x, 0.46, z + zz, wide, 0.055, 0.1, { uv: 1.1 });
  for (const yy of [0.69, 0.82]) box(M.wood, x, yy, z - 0.14, wide, 0.105, 0.04, { uv: 1.1 });
  box(M.edge, x, 0.23, z, wide - 0.20, 0.045, 0.055);
}

function pipeAt(x, z, top) {
  cylinder(M.edge, x, (top + 0.18) / 2, z, 0.035, top - 0.18, tube);
  for (const y of [0.65, top - 0.35]) box(M.metal, x, y, z + 0.026, 0.11, 0.05, 0.09);
  beam(M.edge, [x, 0.18, z], [x, 0.09, z - 0.12], 0.07);
}

function ac(x, y, z) {
  const st = allParts().length;
  for (const u of [-0.3, 0.3]) box(M.edge, u, -0.25, 0.08, 0.055, 0.055, 0.22);
  roundedBox(M.trim, 0, 0, 0.105, 0.86, 0.46, 0.20, 0.025, coarse);
  cylinder(M.edge, -0.17, 0, 0.215, 0.17, 0.012, { ...tube, seg: 12, axis: 'z' });
  for (let i = -2; i <= 2; i++) box(M.metal, -0.17, i * 0.052, 0.226, 0.31 - Math.abs(i) * 0.022, 0.013, 0.012);
  for (let i = 0; i < 5; i++) box(M.edge, 0.25, -0.12 + i * 0.06, 0.217, 0.17, 0.014, 0.012);
  groupAt(st, x, y, z, '+x');
}

function bin(x, z) {
  box(M.accent, x, 0.29, z, 0.37, 0.58, 0.34);
  box(M.edge, x, 0.61, z, 0.41, 0.07, 0.38);
  box(M.dark, x, 0.53, z + 0.176, 0.23, 0.075, 0.012);
  print(x, 0.32, z + 0.177, 0.27, 0.12, [196, 228, 252, 252]);
}

function vent(x, y, z, r = 0.12) {
  box(M.metal, x, y + 0.018, z, r * 2.8, 0.036, r * 2.8);
  cylinder(M.edge, x, y + 0.10, z, r, 0.19, tube);
  cylinder(M.metal, x, y + 0.21, z, r * 1.25, 0.055, tube);
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || '') || row.name.includes('B ·');
  const front = B ? 1.12436 : 2.5675, back = B ? -row.d / 2 + 0.25 : -3.1925;
  const bw = B ? 7.9952 : 7.46, wallTop = B ? 3.68 : 3.38;
  const center = (front + back) / 2, bodyDepth = front - back;
  const canopyW = B ? 6.23626 : 5.8188, postZ = front + 0.55;
  const postXs = B ? [-2.39856, -0.79952, 0.79952, 2.39856] : [-2.238, -0.746, 0.746, 2.238];

  // The plinth is the building's original foundation; no surrounding paving is added.
  box(M.stone, 0, 0.09, center, bw + 0.15, 0.18, bodyDepth + 0.15);
  box(M.wall, 0, (0.18 + wallTop) / 2, center, bw, wallTop - 0.18, bodyDepth, { res: 1.15 });
  box(M.brick, 0, 0.35, center, bw + 0.012, 0.34, bodyDepth + 0.012, { uv: 1.75 });
  box(M.trim, 0, 0.535, center, bw + 0.035, 0.045, bodyDepth + 0.035);
  for (const x of [-bw / 2 + 0.055, bw / 2 - 0.055]) for (const z of [back - 0.012, front + 0.012]) {
    box(M.trim, x, 1.86, z, 0.11, 2.56, 0.055);
  }
  box(M.trim, 0, wallTop - 0.065, center, bw + 0.08, 0.13, bodyDepth + 0.08);

  // Keep the full-width cream canopy, including its depth, height and four original posts.
  box(M.wall, 0, 3.05, front + 0.35, canopyW, 0.20, 1.05);
  box(M.trim, 0, 2.965, front + 0.35, canopyW + 0.01, 0.04, 1.05);
  for (const x of postXs) {
    box(M.trim, x, 1.55, postZ, 0.15, 2.80, 0.16);
    box(M.stone, x, 0.075, postZ, 0.19, 0.15, 0.20);
    box(M.accent, x, 0.30, postZ, 0.151, 0.30, 0.161);
    box(M.trim, x, 2.90, postZ, 0.21, 0.10, 0.23);
  }
  for (const x of [-1.5, 1.5]) box(M.light, x, 2.931, front + 0.38, 0.32, 0.025, 0.14);

  if (B) {
    // Original parapet sections are 0.10 m thick, not a replacement pitched roof.
    box(M.roof, 0, 3.745, center, 8.3952, 0.13, 5.8968);
    for (const x of [-4.1976, 4.1976]) box(M.wall, x, 3.82, center, 0.10, 0.28, 5.8968);
    for (const z of [back - 0.20, front + 0.20]) box(M.wall, 0, 3.82, z, 8.3952, 0.28, 0.10);
    // No caps extend past the original width/depth envelope.
    for (const x of [-4.1976, 4.1976]) box(M.trim, x, 3.955, center, 0.10, 0.01, 5.8968);
    for (const z of [back - 0.20, front + 0.20]) box(M.trim, 0, 3.955, z, 8.3952, 0.01, 0.10);
    const lx = -1.838895, lz = -2.283655;
    box(M.stone, lx, 3.57, lz, 3.50799, 0.16, 3.55801);
    box(M.wall, lx, 4.15, lz, 3.35799, 1.0, 3.40801);
    hip(lx, lz, 3.75799, 3.80801, 4.65, 5.35);
    for (const u of [-0.85, 0, 0.85]) windowAt(lx + u, 4.17, lz + 1.704005, 0.63, 0.45);
    // Its narrow gable keeps the original 6.396 m projection and 0.55 m rise.
    const gableFar = row.d / 2, gableNear = -1.77372;
    const gz = (gableFar + gableNear) / 2, gd = gableFar - gableNear;
    prism(M.roof, M.edge, 0, 3.15, gz, 1.10, gd, 0.55, { ridge: 'z', slab: 0.07, res: 10 });
    box(M.edge, 0, 3.085, gz, 1.19, 0.09, gd);
    beam(M.edge, [-0.55, 3.16, gableFar - 0.02], [0, 3.70, gableFar - 0.02], 0.035);
    beam(M.edge, [0, 3.70, gableFar - 0.02], [0.55, 3.16, gableFar - 0.02], 0.035);
    for (const x of [-0.50, 0.50]) {
      box(M.trim, x, 1.575, 4.38, 0.15, 3.15, 0.16);
      box(M.accent, x, 0.18, 4.38, 0.151, 0.36, 0.161);
      box(M.stone, x, 0.055, 4.38, 0.21, 0.11, 0.22);
    }
    // The long original gable hides the hall fascia from a high street camera.
    // A two-line hanging nameboard at its outer end stays inside the same roof outline.
    box(M.accent, 0, 2.76, gableFar - 0.035, 1.08, 0.54, 0.06);
    const endSign = decal(M.sign, 0, 2.76, gableFar - 0.001, 1.01, 0.49, '+z');
    endSign.uvs = [0, 1, 0.375, 1, 0.375, 0.5, 0, 0.5];
    for (const x of [-0.40, 0.40]) box(M.brass, x, 3.04, gableFar - 0.07, 0.025, 0.12, 0.025);
    // A compact vestibule puts B's actual door at the supplied entrance, in the original covered approach.
    const dz = row.entrance.z, length = dz - front;
    for (const s of [-1, 1]) {
      box(M.accent, s * 0.61, 1.27, front + length / 2, 0.07, 2.18, length);
      windowAt(s * 0.655, 1.48, front + length / 2, 0.66, 1.14, s > 0 ? '+x' : '-x');
    }
    box(M.wall, 0, 2.49, front + length / 2, 1.30, 0.26, length);
    doorAt(row.entrance.x, dz);
    vent(2.4, 3.81, -0.85, 0.12);
    for (const x of [2.65, 3.12]) box(M.edge, x, 3.88, -3.15, 0.08, 0.14, 0.62);
    cylinder(M.metal, 2.885, 4.18, -3.15, 0.35, 0.53, { ...tube, seg: 12 });
    cylinder(M.trim, 2.885, 4.465, -3.15, 0.37, 0.05, { ...tube, seg: 12 });
    for (const y of [3.99, 4.35]) cylinder(M.edge, 2.885, y, -3.15, 0.355, 0.025, { ...tube, seg: 12 });
  } else {
    hip(0, -0.3125, 7.86, 6.16, 3.38, 4.08);
    doorAt(0, front + 0.155);
    vent(2.65, 3.65, -2.12, 0.10);
    vent(-2.55, 3.68, -2.03, 0.09);
  }

  // Hang the sign from the original canopy, where it reads from a street view.
  // Its face remains inside the canopy edge, with 4 mm between the print and backing.
  const signZ = front + 0.874;
  box(M.accent, 0, 2.62, signZ - 0.034, 3.08, 0.60, 0.06);
  const hallSign = decal(M.sign, 0, 2.62, signZ, 2.96, 0.54, '+z');
  hallSign.uvs = [0, 0.5, 1, 0.5, 1, 0, 0, 0];
  for (const x of [-1.25, 1.25]) box(M.brass, x, 2.939, signZ - 0.055, 0.035, 0.07, 0.035);
  lampAt(-0.74, 2.12, front + 0.02);
  lampAt(0.74, 2.12, front + 0.02);
  box(M.accent, 1.05, 1.66, front + 0.035, 0.36, 0.28, 0.05);
  print(1.05, 1.66, front + 0.064, 0.32, 0.24, [4, 196, 124, 252]);
  for (const s of [-1, 1]) windowAt(s * (B ? 1.57 : 1.46), 1.63, front + 0.021, 0.93, 1.20);
  poster(-bw / 2 + 0.48, 1.72, front + 0.02, [4, 4, 124, 188]);
  poster(bw / 2 - 0.48, 1.72, front + 0.02, [132, 4, 252, 188]);
  bench(B ? -1.60 : -1.49, front + 0.32);
  plant(B ? 1.62 : 1.48, front + 0.48, 0.19, 0.34, true);
  plant(bw / 2 - 0.49, front + 0.42, 0.17, 0.30);
  bin(-bw / 2 + 0.51, front + 0.40);

  const rearWinX = B ? 2.71837 : 2.5364;
  for (const s of [-1, 1]) windowAt(s * rearWinX, 1.34, back - 0.035, 0.93, 1.28, '-z', s > 0);
  doorAt(0, back - 0.04, { back: true, w: 0.92, h: 1.96 });
  lampAt(-0.66, 2.21, back + 0.015, '-z');
  box(M.accent, 0, 2.43, back - 0.045, 0.67, 0.24, 0.06);
  print(0, 2.43, back - 0.079, 0.59, 0.17, [132, 228, 188, 252], '-z');
  for (const x of [-bw / 2 + 0.16, bw / 2 - 0.16]) {
    pipeAt(x, back - 0.085, wallTop - 0.01);
    beam(M.edge, [x, wallTop - 0.01, back - 0.085], [x, wallTop + 0.005, back - 0.20], 0.07);
  }
  ac(bw / 2 + 0.004, 2.26, back + 1.13);
  windowAt(bw / 2 + 0.015, 1.57, front - 1.45, 1.12, 1.25, '+x', true);
  windowAt(-bw / 2 - 0.015, 1.57, front - 1.55, 1.12, 1.25, '-x');
  plant(-1.12, back - 0.11, 0.09, 0.22);

  // Normalize the 0.02 mm rounded source dimensions, without changing any landmarks.
  // Decals are included: no printed face is allowed outside the actual catalog envelope.
  const all = allParts(), mins = [0, 1, 2].map(k => Math.min(...all.map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const maxs = [0, 1, 2].map(k => Math.max(...all.map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const target = [row.w, row.h, row.d], shift = [(mins[0] + maxs[0]) / 2, mins[1], (mins[2] + maxs[2]) / 2];
  const scale = target.map((v, k) => v / (maxs[k] - mins[k]));
  for (const p of all) {
    p.positions = p.positions.map((v, i) => (v - shift[i % 3]) * scale[i % 3]);
    p.normals = p.normals.map((v, i) => v / scale[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const l = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= l;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  console.log(`bld143 ${B ? 'B' : 'A'}: ${all.reduce((n, p) => n + p.positions.length / 3, 0)} points; source adjustment ${scale.map(v => v.toFixed(6)).join(', ')}; entrance ${JSON.stringify(row.entrance)}`);
  return {
    materials: [
      { name: B ? 'Peach plaster' : 'Butter plaster', color: color(B ? PALETTE.peach : PALETTE.butter) },
      { name: 'Ivory porch and window frames', color: color(PALETTE.ivory) },
      { name: B ? 'Teal standing seam roof' : 'Blue slate standing seam roof', color: color(B ? PALETTE.teal : PALETTE.navy, B ? 0.45 : 0.42) },
      { name: 'Folded roof edges and ironwork', color: color(B ? PALETTE.teal : PALETTE.navy, B ? 0.38 : 0.36) },
      { name: B ? 'Navy painted joinery' : 'Deep teal painted joinery', color: color(B ? PALETTE.navy : PALETTE.teal, 0.61) },
      { name: 'Original clean green glass', color: [0.3467, 0.6240, 0.5583, 1] },
      { name: 'Sandstone foundation and steps', color: color(PALETTE.sand, 0.81) },
      { name: 'Sand brick foundation courses', texture: 0 },
      { name: 'Oak bench slats', texture: 1 },
      { name: 'Matte galvanized steel', color: color(PALETTE.steel, 0.64) },
      { name: 'Brass handles', color: color(PALETTE.brass, 0.72) },
      { name: 'Warm porch light and blossoms', color: color(PALETTE.butter) },
      { name: B ? 'Lilac flower pots' : 'Terracotta flower pots', color: color(B ? PALETTE.lilac : PALETTE.clay, 0.85) },
      { name: 'Plant stems', color: color(PALETTE.teal, 0.44) },
      { name: 'Fresh sage leaves', color: color(PALETTE.sage, 0.64) },
      { name: 'Potting soil', color: color(PALETTE.charcoal, 0.28) },
      { name: 'Korean performance hall sign', texture: 2 },
      { name: 'Concert notice and address atlas', texture: 3 },
      { name: 'Curtains inside the window recess', color: color(PALETTE.cream) },
      { name: 'Door recesses', color: color(PALETTE.charcoal, 0.35) },
    ],
    textures: await artwork(),
    bake: { strength: 0.15 },
  };
}
