import { look, box, cylinder, label, windowPane, wallLamp, door, buildingSign, louver, acUnit, drain, bench, plant, bin, faces, finish } from './_bundle-bld088.mjs';

export default async function make(row) {
  const result = await look(row, 'sub'), { M, extended: B } = result;
  const x = row.entrance.x, z = row.entrance.z;
  const wallTop = B ? 3.33 : 2.83;
  const mainW = B ? 6.0704 : 5.42, mainD = B ? 3.1713 : 3.41;
  const cz = -0.095, front = cz + mainD / 2, back = cz - mainD / 2;
  const roofW = mainW + 0.4, roofD = mainD + 0.4;
  box(M.base, x, 0.10, cz, mainW + 0.15, 0.16, mainD + 0.15);
  box(M.wall, x, (0.18 + wallTop) / 2, cz, mainW, wallTop - 0.18, mainD, { res: 0.9 });
  box(M.accent, x, 0.35, front + 0.008, mainW, 0.34, 0.016);
  for (const s of [-1, 1]) box(M.accent, x + s * (mainW / 2 + 0.008), 0.35, cz, 0.016, 0.34, mainD);
  box(M.accent, x, 0.35, back - 0.008, mainW, 0.34, 0.016);
  // Keep the shallow flat roof, cream parapet and the two original roof machines.
  box(M.roof, x, wallTop + 0.065, cz, roofW, 0.13, roofD);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (roofW / 2), wallTop + 0.14, cz, 0.10, 0.28, roofD);
    box(M.wall, x, wallTop + 0.14, cz + s * (roofD / 2), roofW, 0.28, 0.10);
    const vx = x + s * (B ? 1.8211 : 1.626), vz = B ? -0.7293 : -0.777;
    box(M.trim, vx, wallTop + 0.32, vz, 0.90, 0.50, 0.585);
    louver(M, vx, wallTop + 0.32, vz + 0.2925, 0.76, 0.36, '+z', 4);
    box(M.steel, vx, wallTop + 0.074, vz, 0.98, 0.018, 0.66);
    louver(M, vx + s * 0.45, wallTop + 0.32, vz, 0.40, 0.30, s > 0 ? '+x' : '-x', 4);
  }
  // A flush access hatch and a low conduit keep the original roof machines visually separate.
  box(M.steel, x, wallTop + 0.154, -0.60, 0.58, 0.048, 0.52);
  box(M.roof, x, wallTop + 0.181, -0.60, 0.46, 0.014, 0.40);
  box(M.steel, x + 0.10, wallTop + 0.193, -0.60, 0.11, 0.014, 0.025);
  cylinder(M.steel, x, wallTop + 0.148, -0.20, 0.018, B ? 3.6422 : 3.252, { axis: 'x', seg: 6, res: 10 });
  for (const s of [-1, 1]) {
    const vz = (B ? -0.7293 : -0.777) + 0.2925;
    cylinder(M.steel, x + s * (B ? 1.8211 : 1.626), wallTop + 0.148, (vz - 0.20) / 2, 0.018, -0.20 - vz, { axis: 'z', seg: 6, res: 10 });
  }
  cylinder(M.steel, x, wallTop + 0.148, -0.27, 0.018, 0.14, { axis: 'z', seg: 6, res: 10 });
  door(M, row, { w: 0.88, top: 1.70, wall: front, plate: B ? 'subB' : 'subA' });
  buildingSign(M, 'sub', x, 2.125, front, z + 0.005);
  const canopyD = z + 0.18 - front;
  box(M.accent, x, 1.725, front + canopyD / 2, 1.06, 0.05, canopyD);
  for (let i = 0; i < 8; i++) box(i % 2 ? M.trim : M.accent, x - 0.465 + i * 0.133, 1.725, z + 0.186, 0.133, 0.07, 0.012);
  for (const s of [-1, 1]) box(M.steel, x + s * 0.43, 1.65, front + 0.08, 0.033, 0.10, 0.16);
  box(M.accent, x - 0.80, 0.87, front + 0.059, 0.25, 0.29, 0.118);
  box(M.dark, x - 0.80, 0.93, front + 0.122, 0.16, 0.022, 0.008);
  box(M.trim, x - 0.80, 0.81, front + 0.122, 0.10, 0.035, 0.008);
  for (const s of [-1, 1]) windowPane(M, x + s * (B ? 1.90 : 1.70), 1.68, front, 0.91, 0.70, '+z', true);
  for (const s of [-1, 1]) {
    const side = x + s * mainW / 2;
    windowPane(M, side, 1.82, B && s > 0 ? 0.95 : -0.47, B && s > 0 ? 0.82 : 1.08, 0.65, s > 0 ? '+x' : '-x', true);
    louver(M, side, 0.91, B && s > 0 ? 0.80 : 0.38, 0.70, 0.46, s > 0 ? '+x' : '-x');
    drain(M, x + s * (mainW / 2 - 0.07), front, wallTop + 0.12);
  }
  acUnit(M, x + mainW * 0.27, 1.53, back, '-z');
  louver(M, x - mainW * 0.25, 1.64, back, 1.0, 0.66, '-z');
  box(M.trim, x - 0.25, 1.01, back - 0.037, 0.53, 0.60, 0.074);
  label(M, 'danger', x - 0.25, 1.04, back - 0.078, 0.43, 0.22, '-z');
  cylinder(M.steel, x - 0.25, 0.42, back - 0.043, 0.018, 0.55, { seg: 6, res: 2 });
  box(M.trim, x + 0.78, 1.20, front + 0.022, 0.46, 0.30, 0.044);
  label(M, 'danger', x + 0.78, 1.20, front + 0.048, 0.42, 0.21);
  bench(M, x - (B ? 2.15 : 1.94), z + 0.08, 1.10);
  plant(M, x - 0.90, z + 0.08, 0, 0.80);
  plant(M, x + 1.55, z + 0.06, 0, 0.92);
  bin(M, x + 2.25, z + 0.07);
  if (B) {
    // Original low hipped transformer annex, partly tucked into the right side of the main block.
    const ax0 = 0.9106, ax1 = 3.3387, az0 = -1.5221, az1 = 0.0636;
    box(M.base, (ax0 + ax1) / 2, 0.10, (az0 + az1) / 2, ax1 - ax0 + 0.15, 0.16, az1 - az0 + 0.15);
    box(M.wall, (ax0 + ax1) / 2, 0.93, (az0 + az1) / 2, ax1 - ax0, 1.50, az1 - az0);
    const a = [0.7106, 1.68, 0.2636], b = [3.5387, 1.68, 0.2636], c = [3.5387, 1.68, -1.7221], d = [0.7106, 1.68, -1.7221];
    const r0 = [1.4176, 2.38, -0.7293], r1 = [2.8317, 2.38, -0.7293];
    faces(M.roof, [[a, b, r1, r0], [b, c, r1], [c, d, r0, r1], [d, a, r0]]);
    box(M.roof, 2.12465, 1.68, -1.7221, 2.8281, 0.12, 0.10);
    box(M.roof, 2.12465, 1.68, 0.2636, 2.8281, 0.12, 0.10);
    box(M.roof, 0.7106, 1.68, -0.72925, 0.10, 0.12, 1.9857);
    box(M.roof, 3.5387, 1.68, -0.72925, 0.10, 0.12, 1.9857);
    louver(M, ax1, 0.95, -0.72, 0.90, 0.60, '+x');
    wallLamp(M, 3.14, 1.37, az1);
  }
  return finish(row, result);
}
