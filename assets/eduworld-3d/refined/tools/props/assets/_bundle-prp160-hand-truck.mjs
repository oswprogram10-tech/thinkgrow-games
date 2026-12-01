import { M, soft, small, cyl, rod, sticker, wheel } from './_bundle-prp160-common.mjs';

export default function handTruck(row, look) {
  const H = row.h, n = look.stages;
  // The coloured toe faces -z, just as in this model's original (do not reverse it).
  soft(M.body, 0, 0.115, -0.1, 0.58, 0.06, 0.40, 0.009);
  for (const x of [-0.20, 0, 0.20]) soft(M.body, x, 0.146, -0.095, 0.018, 0.006, 0.32, 0.002);
  for (const s of [-1, 1]) {
    wheel(s, 0.28, 0.195, 0.1, 0.2, 0.065, 0.12, 0.38, n);
    rod(M.frame, [s * 0.23, 0.2, 0.1], [s * 0.23, H - 0.013, 0.2], 0.025);
    rod(M.rubber, [s * 0.23, H - 0.185, 0.184], [s * 0.23, H - 0.014, 0.2], 0.027);
    cyl(M.frame, s * 0.23, H - 0.008, 0.2, 0.025, 0.016);
    for (let i = 0; i < 4; i++) {
      const y = H - 0.15 + i * 0.034, z = 0.2 - (H - 0.014 - y) * 0.016 / 0.171;
      cyl(M.dark, s * 0.23, y, z, 0.028, 0.004, 'y', 8);
    }
    soft(M.frame, s * 0.215, 0.19, 0.071, 0.048, 0.10, 0.068, 0.008);
    cyl(M.bolt, s * 0.215, 0.19, 0.11, 0.011, 0.011, 'z', 6);
    cyl(M.bolt, s * 0.215, 0.150, -0.015, 0.009, 0.005, 'y', 6);
    // Axle brackets and a shallow wear line on the toe's leading edge.
    soft(M.dark, s * 0.21, 0.156, 0.04, 0.048, 0.022, 0.14, 0.004);
    small(M.frame, s * 0.19, 0.1465, -0.278, 0.053, 0.001, 0.003);
  }
  cyl(M.dark, 0, 0.195, 0.1, 0.025, 0.57, 'x', 8);
  for (let i = 0; i < n; i++) {
    const y = 0.315 + i * 0.9 / (n - 1), z = 0.1 + i * 0.1 / (n - 1);
    cyl(M.frame, 0, y, z, 0.020, 0.46, 'x', 8);
  }
  // A small equipment plate is attached to a rung, with readable labels both ways.
  const y = 0.315 + Math.floor((n - 1) / 2) * 0.9 / (n - 1);
  const z = 0.1 + (y - 0.315) / 9;
  soft(M.frame, 0, y, z, 0.22, 0.079, 0.026, 0.008);
  sticker('hand', 0, y, z + 0.014, 0.20, 0.070);
  sticker('hand', 0, y, z - 0.014, 0.20, 0.070, '-z');
  sticker('caution', 0, 0.1472, -0.235, 0.24, 0.026, 'up');
  // The extended and multi-rung versions retain their additional frame bracing.
  if (n > 3) for (const s of [-1, 1]) rod(M.frame, [s * 0.13, 0.17, 0.03], [s * 0.23, 0.40, 0.11], 0.012, 6);
}
