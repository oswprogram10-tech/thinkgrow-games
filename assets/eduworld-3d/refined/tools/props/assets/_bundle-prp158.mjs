// Six agricultural vehicles: original orientation and measured component positions, with shared detail recipes.
import { rb, slab, cyl, rod, quad, sticker, bolt, cab, track, mesh, fit, transform } from './_bundle-prp158-geometry.mjs';
import { M, C, surfaces } from './_bundle-prp158-materials.mjs';

const variant = row => Number(row.short.match(/-(00[123])-v1$/)[1]);

function wheel(side, z, n) {
  const x = side * 0.55, y = 0.34122477;
  cyl(M.tyre, x, y, z, 0.337, 0.13, 'x', 16, 0.018, 0.97493);
  for (let j = 0; j < 12; j++) {
    const a = j * Math.PI / 6, yy = y + 0.324 * Math.cos(a), zz = z + 0.333 * Math.sin(a);
    transform(slab(M.frame, x, yy, zz, 0.145, 0.026, 0.082), { rotX: j * 30, about: [x, yy, zz] });
  }
  const ox = side * 0.623;
  cyl(M.ivory, ox, y, z, 0.21, 0.018, 'x', 16, 0.004);
  cyl(M.steel, side * 0.638, y, z, 0.08, 0.018, 'x', 10, 0.003);
  for (let j = 0; j < n + 2; j++) {
    const a = j * Math.PI * 2 / (n + 2), yy = y + 0.125 * Math.cos(a), zz = z + 0.125 * Math.sin(a);
    transform(slab(M.frame, side * 0.641, yy, zz, 0.018, 0.115, 0.014), { rotX: j * 360 / (n + 2), about: [side * 0.641, yy, zz] });
  }
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 2 / 5;
    bolt(M.ivory, side * 0.649, y + 0.053 * Math.cos(a), z + 0.053 * Math.sin(a), side > 0 ? '+x' : '-x', 0.008);
  }
}

function riceShoot(x, y, z, h = 0.045) {
  // Two small bent leaves, double sided and solid, sitting on an ivory seedling mat.
  const a = [[x, y, z], [x - 0.024, y + h, z - 0.006], [x + 0.004, y + h * 0.45, z + 0.003]];
  const b = [[x, y, z], [x + 0.028, y + h * 0.85, z + 0.005], [x + 0.007, y + h * 0.35, z - 0.002]];
  const P = [], N = [];
  for (const t of [a, a.toReversed(), b, b.toReversed()]) {
    const u = t[1].map((v, k) => v - t[0][k]), v = t[2].map((v, k) => v - t[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
    P.push(...t.flat()); N.push(...Array.from({ length: 3 }, () => n.map(v => v / l)).flat());
  }
  mesh(M.leaf, P, N, Array.from({ length: 12 }, () => [0, 0]).flat(), Array.from({ length: 12 }, (_, i) => i));
}

function transplanter(row, n) {
  const zc = n === 1 ? -0.026 : n === 2 ? -0.0052 : 0;
  const frontWheel = n === 1 ? -0.794 : n === 2 ? -0.8148 : -0.8512;
  const rearWheel = n === 1 ? 0.742 : n === 2 ? 0.8044 : 0.8512;
  const trayCount = n + 2, trayWidth = n === 1 ? 0.375 : n === 2 ? 0.275 : 0.215;
  const trayZ = zc + 0.82, chDepth = n === 1 ? 2.064 : n === 2 ? 2.1758 : 2.2876;
  rb(M.frame, 0, 0.41122, zc, 0.814, 0.12, chDepth, 0.028);
  rb(M.paint, 0, 0.59122, zc, 1.02, 0.12, 1.82, 0.025, 0.34);
  rb(M.paint, 0, 0.80122, zc - 0.25, 0.45, 0.28, 0.7, 0.035, 0.22);
  rb(M.frame, 0, 0.96622, zc + 0.05, 0.35, 0.04, 0.33, 0.012);
  rb(M.frame, 0, 1.02122, zc + 0.05, 0.43, 0.11, 0.42, 0.035);
  for (const sx of [-1, 1]) {
    slab(M.steel, sx * 0.174, 1.069, zc + 0.05, 0.006, 0.006, 0.29);
    sticker(M.labels, sx * 0.355, 0.6535, zc - 0.12, 0.22, 0.48, 'up', C.grip);
    rb(M.paint, sx * 0.228, 0.795, zc - 0.27, 0.012, 0.17, 0.51, 0.005);
    sticker(M.labels, sx * 0.236, 0.81, zc - 0.27, 0.31, 0.09, sx > 0 ? '+x' : '-x', C.vent);
    for (const zz of [-0.47, -0.06]) bolt(M.steel, sx * 0.238, 0.742, zc + zz, sx > 0 ? '+x' : '-x', 0.009);
    for (const zz of [-0.72, 0.53]) bolt(M.steel, sx * 0.46, 0.6535, zc + zz, 'up');
    rb(M.frame, sx * 0.37, 0.665, zc - 0.79, 0.16, 0.09, 0.045, 0.013);
    rb(M.lamp, sx * 0.37, 0.67, zc - 0.815, 0.113, 0.046, 0.008, 0.007);
  }
  for (const z of [frontWheel, rearWheel]) {
    cyl(M.frame, 0, 0.34122, z, 0.035, 1.144, 'x', 8);
    for (const sx of [-1, 1]) wheel(sx, z, n);
  }
  // The original steering is a T bar. Keep the same profile, with rubber grips and a small dash below it.
  rod(M.steel, [0, 0.74122, zc - 0.5], [0, 1.15122, zc - 0.55], 0.028, 8);
  cyl(M.frame, 0, 1.15122, zc - 0.55, 0.025, 0.4, 'x', 10, 0.003);
  for (const sx of [-1, 1]) {
    cyl(M.seal, sx * 0.157, 1.15122, zc - 0.55, 0.026, 0.085, 'x', 10, 0.004);
    cyl(M.steel, sx * 0.112, 1.15122, zc - 0.55, 0.027, 0.008, 'x', 8);
  }
  rb(M.frame, 0, 0.947, zc - 0.42, 0.28, 0.025, 0.12, 0.009);
  sticker(M.labels, 0, 0.9605, zc - 0.42, 0.24, 0.10, 'up', C.gauges);
  rod(M.steel, [0.29, 0.66, zc + 0.06], [0.31, 0.87, zc + 0.03], 0.009);
  rb(M.frame, 0.31, 0.881, zc + 0.03, 0.041, 0.035, 0.04, 0.011);
  rb(M.frame, 0.28, 0.678, zc - 0.47, 0.095, 0.025, 0.14, 0.007);
  sticker(M.labels, 0, 0.805, zc - 0.603, 0.31, 0.08, '-z', C.rice);
  sticker(M.labels, 0.23, 0.647, zc + 0.64, 0.085, 0.067, 'up', C.number(n));
  cyl(M.steel, -0.12, 0.950, zc - 0.18, 0.036, 0.016, 'y', 10, 0.003);
  slab(M.frame, -0.12, 0.96, zc - 0.18, 0.045, 0.007, 0.009);
  // Ivory tray count, spacing and width are the original variant's. Added rims retain the same ivory.
  for (let i = 0; i < trayCount; i++) {
    const x = 0.6 - i * 1.2 / (trayCount - 1);
    rb(M.ivory, x, 0.87122, trayZ, trayWidth, 0.06, 0.7, 0.012);
    sticker(M.seed, x, 0.9025, trayZ, trayWidth - 0.035, 0.65, 'up', C.seed);
    for (const sx of [-1, 1]) rb(M.ivory, x + sx * (trayWidth / 2 - 0.009), 0.910, trayZ, 0.014, 0.027, 0.66, 0.004);
    rb(M.ivory, x, 0.910, trayZ - 0.326, trayWidth - 0.02, 0.027, 0.014, 0.004);
    for (const sz of [-1, 1]) bolt(M.steel, x, 0.925, trayZ + sz * 0.3, 'up', 0.007);
    rod(M.steel, [x, 0.575, zc + 0.40], [x, 0.84, trayZ + 0.05], 0.014);
    rod(M.steel, [x, 0.52, trayZ - 0.12], [x, 0.18, trayZ + 0.285], 0.019);
    cyl(M.steel, x, 0.50, trayZ + 0.02, 0.055, 0.055, 'x', 8);
    slab(M.ivory, x, 0.175, trayZ + 0.285, 0.055, 0.025, 0.07);
    for (const dz of [-0.16, 0.035, 0.22]) for (const dx of [-0.045, 0.035]) riceShoot(x + dx, 0.905, trayZ + dz, 0.082 + (i % 2) * 0.013);
    bolt(M.brass, x + 0.03, 0.50, trayZ + 0.02, '+x', 0.009);
  }
}

function combine(row, n) {
  const cx = 0.177 + (n - 1) * 0.05, rollers = n + 3, cutters = 8 + n * 2;
  for (const side of [-1, 1]) {
    const x = cx + side * 0.546;
    track(M.tyre, x);
    // Same ground cleats as the source, continued over the top and the end curves of the rubber track.
    for (let j = 0; j < n + 8; j++) {
      const z = 1.093 - j * 1.456 / (n + 7);
      for (const y of [0.018, 0.386]) slab(M.frame, x, y, z, 0.268, 0.028, 0.055);
    }
    for (const end of [-1, 1]) for (const a of [-50, 0, 50]) {
      const angle = (end > 0 ? 90 : -90) + a, rad = angle * Math.PI / 180;
      const y = 0.2 + 0.19 * Math.cos(rad), z = (end > 0 ? 1.075 : -0.345) + 0.19 * Math.sin(rad);
      transform(slab(M.frame, x, y, z, 0.268, 0.027, 0.055), { rotX: angle, about: [x, y, z] });
    }
    for (let j = 0; j < rollers; j++) {
      const z = 0.9474 - j * 1.1648 / (rollers - 1), outer = x + side * 0.135;
      cyl(M.steel, outer, 0.192, z, 0.128, 0.03, 'x', 12, 0.003);
      cyl(M.frame, outer + side * 0.019, 0.192, z, 0.043, 0.01, 'x', 8);
      bolt(M.ivory, outer + side * 0.026, 0.192, z, side > 0 ? '+x' : '-x', 0.016);
    }
  }
  rb(M.steel, cx, 0.34, 0.365, 1.001, 0.18, 1.365, 0.023);
  rb(M.paint, cx, 0.99, 0.555, 1.18, 1.05, 1.6, 0.045, 0.34);
  rb(M.paint, cx, 0.83, -0.065, 0.8, 0.30, 0.85, 0.029);
  cab(M.paint, cx);
  rb(M.paint, cx, 1.714, -0.010, 0.758, 0.072, 0.605, 0.022);
  // Opaque blue glazing follows the source's sloping front and rear cabin faces exactly.
  quad(M.glass, [[cx + 0.31304, 1.04, -0.46495], [cx - 0.31304, 1.04, -0.46495],
    [cx - 0.31304, 1.69, -0.30662], [cx + 0.31304, 1.69, -0.30662]], [0, 0.2367, -0.9716]);
  quad(M.glass, [[cx - 0.31304, 1.04, 0.34482], [cx + 0.31304, 1.04, 0.34482],
    [cx + 0.31304, 1.69, 0.27815], [cx - 0.31304, 1.69, 0.27815]], [0, 0.102, 0.9948]);
  // One parked wiper lies on the sloped blue front glass, with a small pivot and flexible blade.
  rod(M.seal, [cx - 0.20, 1.077, -0.462], [cx + 0.025, 1.33, -0.401], 0.009);
  rod(M.seal, [cx - 0.075, 1.29, -0.411], [cx + 0.13, 1.485, -0.363], 0.012);
  bolt(M.steel, cx - 0.20, 1.077, -0.474, '-z', 0.019);
  for (const side of [-1, 1]) {
    const x = cx + side * 0.37;
    const v = side > 0 ? [[x, 1.04, 0.288], [x, 1.04, -0.418], [x, 1.69, -0.260], [x, 1.69, 0.221]]
      : [[x, 1.04, -0.418], [x, 1.04, 0.288], [x, 1.69, 0.221], [x, 1.69, -0.260]];
    quad(M.glass, v, [side, 0, 0]);
    rod(M.paint, [x, 1.05, 0.095], [x, 1.68, 0.031], 0.009);
    rb(M.paint, cx + side * 0.484, 1.07, -0.303, 0.11, 0.08, 0.1, 0.015);
    rb(M.seal, cx + side * 0.419, 1.05, -0.303, 0.11, 0.024, 0.024, 0.007);
    rb(M.lamp, cx + side * 0.484, 1.075, -0.357, 0.071, 0.036, 0.009, 0.006);
    rb(M.ivory, cx + side * 0.368, 1.01, -0.065, 0.035, 0.025, 0.16, 0.007);
    const handleCount = n === 2 ? 2 : 1;
    for (let j = 0; j < handleCount; j++) rb(M.handle, cx + side * 0.376, 0.88, n === 2 ? -0.23636 + j * 0.408 : 0.00028, 0.022, 0.025, 0.13, 0.006);
    // Subtle side engine hatch, access pull, hinges, and a short step under the cab.
    rb(M.seam, cx + side * 0.592, 0.975, 0.57, 0.009, 0.66, 1.15, 0.004);
    rb(M.paint, cx + side * 0.598, 0.975, 0.57, 0.008, 0.632, 1.12, 0.003);
    sticker(M.labels, cx + side * 0.604, 1.08, 0.63, 0.66, 0.22, side > 0 ? '+x' : '-x', C.rearVent);
    sticker(M.labels, cx + side * 0.604, 0.91, 0.62, 0.28, 0.055, side > 0 ? '+x' : '-x', C.service);
    rb(M.handle, cx + side * 0.611, 0.79, 0.15, 0.025, 0.025, 0.14, 0.005);
    for (const z of [0.17, 1.01]) {
      rb(M.steel, cx + side * 0.607, 0.72, z, 0.017, 0.095, 0.036, 0.005);
      bolt(M.ivory, cx + side * 0.618, 0.705, z, side > 0 ? '+x' : '-x', 0.008);
      bolt(M.ivory, cx + side * 0.618, 0.749, z, side > 0 ? '+x' : '-x', 0.008);
    }
    rb(M.steel, cx + side * 0.49, 0.55, -0.37, 0.26, 0.035, 0.23, 0.009);
    sticker(M.labels, cx + side * 0.49, 0.569, -0.37, 0.21, 0.18, 'up', C.grip);
    rod(M.steel, [cx + side * 0.52, 0.58, -0.25], [cx + side * 0.52, 0.84, -0.25], 0.014);
    bolt(M.brass, cx + side * 0.52, 0.579, -0.25, 'up', 0.009);
  }
  // Rear hull faces +z in the original. Keep it painted, with a service door rather than a blank cube.
  rb(M.seam, cx, 0.995, 1.355, 0.96, 0.82, 0.012, 0.014);
  rb(M.paint, cx, 0.995, 1.365, 0.93, 0.79, 0.012, 0.014);
  sticker(M.labels, cx, 1.20, 1.373, 0.58, 0.15, '+z', C.combine);
  sticker(M.labels, cx, 0.94, 1.373, 0.65, 0.21, '+z', C.rearVent);
  rb(M.handle, cx, 0.72, 1.393, 0.17, 0.022, 0.029, 0.007);
  for (const x of [-0.49, 0.49]) {
    rb(M.frame, cx + x, 0.62, 1.367, 0.115, 0.085, 0.025, 0.012);
    rb(M.tail, cx + x, 0.626, 1.383, 0.075, 0.045, 0.009, 0.007);
  }
  for (const x of [-0.40, 0.40]) for (const y of [0.65, 1.33]) bolt(M.steel, cx + x, y, 1.374, '+z', 0.01);
  sticker(M.labels, cx + 0.34, 0.69, 1.374, 0.086, 0.065, '+z', C.number(n));
  // Grain hatch, slight edge wear, a filler cap, and a clipped folded hose on the rear roof.
  rb(M.seam, cx + 0.08, 1.518, 0.70, 0.74, 0.023, 0.79, 0.013);
  rb(M.paint, cx + 0.08, 1.535, 0.70, 0.71, 0.02, 0.76, 0.011);
  rb(M.handle, cx + 0.08, 1.555, 0.70, 0.16, 0.022, 0.025, 0.007);
  for (const x of [-0.21, 0.37]) for (const z of [0.40, 1.0]) bolt(M.steel, cx + x, 1.547, z, 'up', 0.008);
  cyl(M.steel, cx + 0.45, 1.531, 1.12, 0.055, 0.027, 'y', 12, 0.005);
  slab(M.frame, cx + 0.45, 1.548, 1.12, 0.067, 0.008, 0.012);
  // The side discharge auger retains the source elbow, rectangular outlet, and variant-specific extension.
  const tipX = -row.w / 2, elbowX = cx - 0.665, outletLength = 0.5 + (n - 1) * 0.1;
  const elbow = rb(M.steel, elbowX, 1.52, 0.765, 0.17, 0.43, 0.12, 0.018);
  transform(elbow, { rotZ: 44, about: [elbowX, 1.52, 0.765] });
  const outletX = tipX + 0.084 + outletLength / 2;
  rb(M.steel, outletX, 1.66, 0.765, outletLength, 0.12, 0.12, 0.022);
  cyl(M.steel, cx - 0.85, 1.66, 0.765, 0.078, 0.13, 'y', 12, 0.009);
  rod(M.steel, [cx - 0.55, 1.345, 0.765], [tipX, 1.625, 0.765], 0.014, 8);
  rb(M.frame, tipX + 0.087, 1.658, 0.765, 0.009, 0.075, 0.074, 0.003);
  for (const x of [outletX - outletLength * 0.35, outletX + outletLength * 0.35]) {
    slab(M.handle, x, 1.66, 0.829, 0.035, 0.11, 0.012);
    bolt(M.steel, x, 1.66, 0.836, '+z', 0.008);
  }
  // Original broad shallow cutting header: paint stays on its back and two cheeks; floor and reel stay dark.
  rb(M.frame, cx, 0.145, -0.885, 2.16, 0.05, 0.64, 0.012);
  rb(M.paint, cx, 0.31, -0.565, 2.16, 0.38, 0.045, 0.016);
  for (const side of [-1, 1]) {
    const x = cx + side * 1.06;
    rb(M.paint, x - side * 0.002, 0.31, -0.885, 0.04, 0.38, 0.64, 0.014);
    for (const z of [-1.14, -0.64]) bolt(M.steel, x + side * 0.019, 0.29, z, side > 0 ? '+x' : '-x', 0.009);
    rod(M.steel, [x - side * 0.07, 0.18, -0.68], [x - side * 0.07, 0.38, -1.015], 0.017);
  }
  cyl(M.frame, cx, 0.41, -1.035, 0.07, 2.04, 'x', 12, 0.008);
  for (const t of [-0.77, -0.38, 0, 0.38, 0.77]) {
    cyl(M.steel, cx + t, 0.41, -1.035, 0.074, 0.023, 'x', 10);
    slab(M.steel, cx + t, 0.306, -1.045, 0.015, 0.12, 0.015);
  }
  const ivoryCount = n + 3;
  for (let j = 0; j < ivoryCount; j++) rb(M.ivory, cx + 0.864 - j * 1.728 / (ivoryCount - 1), 0.13, -1.265, 0.055, 0.04, 0.15, 0.008);
  for (let j = 0; j < cutters; j++) rb(M.steel, cx + 0.98 - j * 1.96 / (cutters - 1), 0.12, -1.265, 0.045, 0.05, 0.18, 0.012);
  sticker(M.labels, cx, 0.37, -0.540, 0.43, 0.09, '+z', C.slow);
  sticker(M.labels, cx + 0.72, 0.40, -0.540, 0.22, 0.04, '+z', C.warning);
}

export default async function make(row) {
  const n = variant(row), look = await surfaces(row);
  if (row.short.includes('rice-transplanter')) transplanter(row, n); else combine(row, n);
  fit(row);
  return look;
}
