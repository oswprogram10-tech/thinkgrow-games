import { transform } from '../../kit.mjs';
import { M, soft, small, cyl, rod, sticker, wheel, torus } from './_bundle-prp160-common.mjs';

export default function forklift(row, look) {
  const H = row.h, y0 = 0.214484, n = look.stages;
  // Original wheelbase, coloured counterweight, overhead guard and -z load end.
  soft(M.dark, 0, 0.2585, 0.39, 0.666, 0.12, 1.419, 0.018);
  soft(M.body, 0, 0.5145, 0.6085, 0.86, 0.62, 1.0, 0.040, 2);
  soft(M.body, 0, 1.6245, 0.49, 0.85, 0.055, 0.65, 0.014);
  for (const z of [-0.04, 0.89]) {
    cyl(M.dark, 0, y0, z, 0.035, 0.936, 'x', 8);
    for (const s of [-1, 1]) wheel(s, 0.45, y0, z, 0.22, 0.065, 0.132, 0.55, n);
  }
  for (const s of [-1, 1]) {
    cyl(M.frame, s * 0.37, 1.0345, 0.74, 0.025, 1.14, 'y', 8);
    soft(M.frame, s * 0.25, (0.2095 + H) / 2, -0.26, 0.065, H - 0.2095, 0.07, 0.009);
    soft(M.frame, s * 0.25, 0.1945, -0.66, 0.10, 0.075, 0.90, 0.009);
    // Fork heels, hydraulic carriage, work lamps and roof mounting sockets.
    soft(M.frame, s * 0.25, 0.28, -0.285, 0.10, 0.19, 0.085, 0.010);
    soft(M.dark, s * 0.37, 1.574, 0.74, 0.075, 0.045, 0.075, 0.008);
    soft(M.dark, s * 0.32, 1.42, -0.26, 0.10, 0.073, 0.075, 0.014);
    sticker('light', s * 0.32, 1.42, -0.2985, 0.085, 0.050, '-z');
    sticker('caution', s * 0.25, 0.233, -0.42, 0.075, 0.028, 'up');
    // Small recessed service grille and a lower sill step on each body side.
    sticker('vent', s * 0.431, 0.57, 0.72, 0.25, 0.11, s > 0 ? '+x' : '-x');
    sticker('service', s * 0.431, 0.70, 0.41, 0.22, 0.055, s > 0 ? '+x' : '-x');
    soft(M.frame, s * 0.47, 0.405, 0.27, 0.12, 0.035, 0.24, 0.009);
    sticker('step', s * 0.47, 0.4235, 0.27, 0.10, 0.21, 'up');
    small(M.dark, s * 0.431, 0.51, 0.91, 0.002, 0.31, 0.002);
    cyl(M.bolt, s * 0.432, 0.68, 0.91, 0.009, 0.005, 'x', 6);
  }
  for (let i = 0; i < n; i++) cyl(M.frame, 0, 0.3445 + i * 0.32, -0.26, 0.017, 0.5, 'x', 8);
  // A narrow chain and a hydraulic piston sit inside the existing mast silhouette.
  soft(M.dark, 0, 0.67, -0.255, 0.065, 0.68, 0.065, 0.010);
  cyl(M.frame, 0, 1.17, -0.255, 0.018, 0.36, 'y', 8);
  for (const x of [-0.13, 0.13]) {
    small(M.dark, x, 0.95, -0.299, 0.022, 1.23, 0.009);
    sticker('chain', x, 0.95, -0.3045, 0.021, 1.22, '-z');
  }
  soft(M.dark, 0, 0.354, -0.313, 0.46, 0.085, 0.04, 0.008);
  sticker('caution', 0, 0.354, -0.334, 0.43, 0.052, '-z');
  // Keep the original seat position on the equipment block, adding useful controls.
  soft(M.frame, 0, 0.836, 0.49, 0.27, 0.035, 0.32, 0.007);
  soft(M.dark, 0, 0.9145, 0.49, 0.43, 0.14, 0.44, 0.031);
  soft(M.dark, 0, 1.062, 0.68, 0.43, 0.23, 0.075, 0.024);
  small(M.frame, 0, 0.986, 0.68, 0.32, 0.002, 0.003);
  for (const x of [-0.135, 0, 0.135]) small(M.rubber, x, 0.985, 0.46, 0.0015, 0.0008, 0.27);
  small(M.rubber, 0, 0.986, 0.48, 0.34, 0.002, 0.024);
  small(M.frame, 0.07, 0.991, 0.48, 0.035, 0.012, 0.029);
  rod(M.dark, [0, 0.83, 0.17], [0, 1.135, 0.10], 0.027);
  torus(M.rubber, 0, 1.135, 0.10, 0.108, 0.012, 22);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const p = small(M.frame, Math.cos(a) * 0.05, 1.135, 0.10 + Math.sin(a) * 0.05, 0.10, 0.009, 0.013);
    transform(p, { rotY: -a * 180 / Math.PI, about: [Math.cos(a) * 0.05, 1.135, 0.10 + Math.sin(a) * 0.05] });
    transform(p, { rotX: 22, about: [0, 1.135, 0.10] });
  }
  transform(cyl(M.frame, 0, 1.136, 0.10, 0.027, 0.024, 'y', 8), { rotX: 22, about: [0, 1.135, 0.10] });
  soft(M.dark, 0.22, 0.925, 0.25, 0.12, 0.05, 0.19, 0.009);
  for (let i = 0; i < 2; i++) {
    rod(M.frame, [0.22, 0.95, 0.21 + i * 0.08], [0.22, 1.075 + i * 0.025, 0.19 + i * 0.08], 0.008, 6);
    cyl(M.rubber, 0.22, 1.085 + i * 0.025, 0.19 + i * 0.08, 0.020, 0.026, 'y', 8, 0.004);
  }
  soft(M.dark, -0.17, 0.857, 0.18, 0.16, 0.055, 0.09, 0.008);
  sticker('dash', -0.17, 0.886, 0.18, 0.145, 0.075, 'up');
  soft(M.dark, 0, 0.31, 1.078, 0.72, 0.075, 0.045, 0.012);
  // Counterweight access-panel seam and two small quarter-turn catches.
  small(M.dark, 0, 0.425, 1.109, 0.57, 0.0018, 0.001);
  for (const x of [-0.22, 0.22]) {
    cyl(M.frame, x, 0.58, 1.109, 0.013, 0.0015, 'z', 6);
    small(M.dark, x, 0.58, 1.1098, 0.015, 0.002, 0.0002);
  }
  sticker('fork', 0, 0.60, 1.1098, 0.30, 0.11);
  for (const x of [-0.29, 0.29]) sticker('lamp', x, 0.71, 1.1098, 0.10, 0.053);
}
