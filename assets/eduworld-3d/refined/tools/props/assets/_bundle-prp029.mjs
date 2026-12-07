// Bundle prp029: marine facilities. The original slab, part locations and +z fronts are retained.
import { M, rb, flat, cyl, ring, pipe, sticker, plate, bolt, feetBolts, handle, platform, cabinet, finishes } from './_bundle-prp029-shared.mjs';

function radar(row) {
  platform(row, 0);
  // Three original 2.2m masts, with their two crossed 1.2m antenna elements at y=1.2.
  for (const [i, x] of [-1.3, 0, 1.3].entries()) {
    rb(M.navy, x, 0.108, 0, 0.24, 0.056, 0.24, 0.012);
    feetBolts(x, 0, 0.085, 0.085, 0.14);
    rb(M.cream, x, 1.148, 0, 0.07, 2.104, 0.07, 0.013, { res: 0.55 });
    rb(M.butter, x, 2.177, 0, 0.071, 0.046, 0.071, 0.012);
    rb(M.teal, x, 0.25, 0, 0.085, 0.20, 0.085, 0.009);
    cyl(M.teal, x, 1.2, 0, 0.025, 1.2, 'x', 8);
    cyl(M.teal, x, 1.2, 0, 0.025, 1.2, 'z', 8);
    rb(M.navy, x, 1.2, 0, 0.11, 0.085, 0.11, 0.015);
    // Split clamps and small feed connectors, without changing the crossed antenna silhouette.
    for (const yy of [1.155, 1.245]) flat(M.steel, x, yy, 0.048, 0.09, 0.012, 0.016);
    cyl(M.brass, x + 0.045, 1.15, 0, 0.014, 0.04, 'x', 8);
    for (const sign of [-1, 1]) {
      cyl(M.cream, x + sign * 0.57, 1.2, 0, 0.027, 0.06, 'x', 8);
      cyl(M.cream, x, 1.2, sign * 0.57, 0.027, 0.06, 'z', 8);
    }
    pipe(M.rubber, [[x, 1.16, -0.055], [x, 0.14, -0.055], [x, 0.105, -0.16]], 0.009, 6);
    for (const yy of [0.45, 0.86]) flat(M.steel, x, yy, -0.053, 0.08, 0.018, 0.025);
    sticker(23 + i, x, 0.28, 0.047, 0.07, 0.06);
  }
  rb(M.navy, 0.3, 0.098, -0.16, 3.23, 0.036, 0.085, 0.009);
  for (const x of [-0.7, 0.65, 1.4]) flat(M.steel, x, 0.12, -0.16, 0.045, 0.008, 0.10);
  cabinet(1.9, 0, 0.50, 0.70, 0.50, 0.10, 8);
  sticker(0, 1.9, 0.36, 0.268, 0.28, 0.09);
  pipe(M.navy, [[1.88, 0.2, -0.27], [1.88, 0.105, -0.27], [1.6, 0.105, -0.16]], 0.018);
  sticker(6, -0.05, 0.084, 0.64, 0.65, 0.14, 'up');
}

function mooring(row) {
  platform(row, 1);
  // Preserve the original central drum, transverse ivory cap and right-hand load display.
  cyl(M.navy, 0, 0.123, 0, 0.43, 0.085, 'y', 18, 0.008);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; bolt(Math.cos(a) * 0.39, 0.172, Math.sin(a) * 0.39, 'y', 0.019); }
  cyl(M.teal, 0, 0.505, 0, 0.35, 0.75, 'y', 24, 0.018);
  for (const y of [0.24, 0.68]) cyl(M.navy, 0, y, 0, 0.357, 0.045, 'y', 24);
  rb(M.cream, 0, 0.85, 0, 1.10, 0.20, 0.35, 0.045, { seg: 2, res: 0.35 });
  for (const x of [-0.46, 0.46]) rb(M.teal, x, 0.85, 0, 0.065, 0.17, 0.355, 0.018);
  plate(1, 0, 0.85, 0.180, 0.53, 0.115);
  for (const x of [-0.515, 0.515]) flat(M.steel, x, 0.817, 0.176, 0.025, 0.007, 0.004);
  plate(9, 0, 0.60, 0.354, 0.22, 0.14);
  // Two thick rope turns touch the drum; the loose end rests on the apron.
  for (const y of [0.38, 0.433]) ring(M.concrete, 0, y, 0, 0.371, 0.026, 'y', 28, 6);
  pipe(M.concrete, [[-0.36, 0.433, 0.08], [-0.47, 0.30, 0.20], [-0.55, 0.112, 0.40], [-0.79, 0.112, 0.46]], 0.026, 10);
  cabinet(0.9, 0, 0.4, 0.45, 0.4, 0.10, 7);
  pipe(M.rubber, [[0.32, 0.31, 0], [0.46, 0.31, 0], [0.46, 0.12, 0], [0.72, 0.12, 0], [0.72, 0.23, 0]], 0.018, 8);
  cyl(M.steel, 0.344, 0.31, 0, 0.048, 0.035, 'x', 10);
  sticker(16, 0.25, 0.083, 0.56, 1.8, 0.09, 'up');
  sticker(14, 0, 0.85, -0.177, 0.29, 0.10, '-z');
}

function tideGate(row) {
  platform(row, 2);
  for (const x of [-2.15, -0.25]) {
    rb(M.cream, x, 1.14, -0.45, 0.18, 2.12, 0.30, 0.018, { res: 0.6, seg: 2 });
    rb(M.navy, x, 0.14, -0.45, 0.24, 0.12, 0.36, 0.012);
    feetBolts(x, -0.45, 0.085, 0.135, 0.204, 0.012);
    flat(M.navy, x + (x < -1 ? 0.108 : -0.108), 1.03, -0.45, 0.035, 1.75, 0.15);
  }
  rb(M.teal, -1.2, 2.3, -0.45, 2.1, 0.2, 0.35, 0.025, { seg: 2, res: 0.45 });
  plate(2, -1.2, 2.3, -0.268, 0.89, 0.12);
  rb(M.navy, -1.2, 0.36, -0.45, 1.66, 0.045, 0.14, 0.007);
  rb(M.mint, -1.2, 1.0, -0.45, 1.60, 1.30, 0.10, 0.012, { seg: 2, res: 0.4 });
  for (const z of [-0.511, -0.389]) {
    for (const yy of [0.47, 1.0, 1.53]) rb(M.teal, -1.2, yy, z, 1.54, 0.05, 0.025, 0.008);
    for (const xx of [-1.94, -0.46]) flat(M.teal, xx, 1, z, 0.045, 1.25, 0.025);
    for (const xx of [-1.92, -0.48]) for (const yy of [0.47, 1.53]) bolt(xx, yy, z + (z > -0.45 ? 0.017 : -0.017), 'z');
    rb(M.teal, -1.2, 1.0, z, 0.04, 1.20, 0.024, 0.006);
  }
  plate(2, -1.2, 2.3, -0.632, 0.89, 0.12, '-z');
  sticker(14, -0.78, 0.70, -0.525, 0.26, 0.085, '-z');
  for (const x of [-1.65, -0.75]) {
    cyl(M.steel, x, 1.92, -0.45, 0.020, 0.56, 'y', 10);
    rb(M.navy, x, 2.17, -0.45, 0.16, 0.08, 0.18, 0.012);
    cyl(M.brass, x, 1.71, -0.45, 0.035, 0.065, 'y', 10);
    for (let i = 0; i < 6; i++) cyl(M.navy, x, 1.79 + i * 0.060, -0.45, 0.024, 0.012, 'y', 8);
  }
  for (const x of [-2.15, -0.25]) for (const yy of [2.255, 2.345]) bolt(x, yy, -0.267, 'z', 0.014);
  cabinet(-0.10, -0.45, 0.30, 0.40, 0.30, 0.10, 7);
  ring(M.butter, -0.08, 0.60, -0.255, 0.066, 0.012, 'z', 14);
  for (const rot of [false, true]) flat(M.navy, -0.08, 0.60, -0.255, rot ? 0.015 : 0.12, rot ? 0.12 : 0.015, 0.016);
  pipe(M.navy, [[-0.1, 0.46, -0.615], [-0.1, 2.13, -0.615], [-0.75, 2.13, -0.615]], 0.012);
  // Staff gauge is actual geometry so the markings stay crisp in the room view.
  flat(M.cream, -2.15, 1.04, -0.292, 0.09, 1.56, 0.012);
  for (let i = 0; i < 15; i++) flat(M.navy, -2.15, 0.34 + i * 0.1, -0.284, i % 5 === 0 ? 0.075 : 0.040, 0.012, 0.006);
  sticker(6, -1.2, 0.084, 0.18, 0.75, 0.15, 'up');
}

function caisson(row) {
  platform(row, 3);
  for (const x of [-2.1, -0.3]) {
    rb(M.teal, x, 0.19, -0.45, 0.15, 0.22, 0.9, 0.015);
    rb(M.navy, x, 0.105, -0.45, 0.23, 0.05, 0.97, 0.012);
    feetBolts(x, -0.45, 0.08, 0.4, 0.135);
  }
  rb(M.cream, -1.2, 0.41, -0.45, 2.20, 0.22, 1.2, 0.035, { seg: 2, res: 0.5 });
  flat(M.teal, -1.2, 0.32, 0.155, 2.08, 0.035, 0.012);
  plate(3, -1.2, 0.416, 0.16, 0.82, 0.13);
  // The paired original raised rails now have bolted stanchions, preserving their exact crest.
  for (const z of [-1.0, 0.1]) {
    for (const x of [-2.1, -0.3]) {
      cyl(M.teal, x, 0.81, z, 0.028, 0.58, 'y', 8);
      rb(M.navy, x, 0.535, z, 0.16, 0.030, 0.14, 0.007);
      feetBolts(x, z, 0.055, 0.04, 0.555, 0.010);
    }
    cyl(M.teal, -1.2, 1.1, z, 0.035, 1.8, 'x', 12);
  }
  // Casting-bed panel seams, four reusable mould inserts and an embedded measuring strip.
  for (const x of [-1.9, -1.43, -0.96, -0.49]) {
    rb(M.navy, x, 0.525, -0.45, 0.37, 0.010, 0.75, 0.02);
    rb(M.mint, x, 0.531, -0.45, 0.32, 0.009, 0.69, 0.014);
    for (const z of [-0.82, -0.08]) {
      rb(M.navy, x, 0.549, z, 0.075, 0.026, 0.11, 0.006);
      bolt(x, 0.567, z, 'y', 0.012);
    }
  }
  sticker(12, -1.2, 0.523, -0.90, 1.35, 0.08, 'up');
  for (const x of [-2.21, -0.19]) for (const z of [-0.80, -0.11]) {
    rb(M.steel, x, 0.533, z, 0.07, 0.025, 0.08, 0.006);
    ring(M.navy, x, 0.573, z, 0.033, 0.009, 'x', 12, 5);
  }
  sticker(16, -1.2, 0.084, 0.39, 2.1, 0.08, 'up');
}

function waveWall(row) {
  platform(row, 4);
  // The catalog original is a protected monitoring desk: retain its L-wall, desk and display.
  rb(M.teal, -1.2, 0.10, -0.45, 1.50, 0.04, 1.2, 0.012);
  rb(M.mint, -1.95, 0.68, -0.45, 0.08, 1.20, 1.2, 0.018, { res: 0.4, seg: 2 });
  rb(M.cream, -1.2, 0.68, -1.05, 1.50, 1.20, 0.08, 0.018, { res: 0.4, seg: 2 });
  rb(M.teal, -1.95, 1.259, -0.45, 0.083, 0.042, 1.20, 0.008);
  rb(M.teal, -1.2, 1.259, -1.05, 1.50, 0.042, 0.083, 0.008);
  for (const x of [-1.56, -0.84]) {
    rb(M.navy, x, 0.42, -0.45, 0.07, 0.60, 0.54, 0.012);
    rb(M.rubber, x, 0.13, -0.45, 0.09, 0.04, 0.56, 0.006);
  }
  rb(M.cream, -1.2, 0.765, -0.45, 0.9, 0.09, 0.68, 0.026, { seg: 2, res: 0.35 });
  rb(M.teal, -1.2, 0.682, -0.45, 0.55, 0.075, 0.48, 0.010);
  rb(M.steel, -1.2, 0.68, -0.196, 0.17, 0.015, 0.024, 0.006);
  rb(M.navy, -1.2, 1.045, -0.63, 0.75, 0.45, 0.08, 0.022, { seg: 2, res: 0.4 });
  sticker(13, -1.2, 1.02, -0.588, 0.64, 0.31);
  cyl(M.mint, -0.91, 0.86, -0.583, 0.009, 0.008, 'z', 8);
  sticker(10, -1.2, 1.05, -0.672, 0.52, 0.23, '-z');
  rb(M.navy, -1.25, 0.817, -0.26, 0.40, 0.014, 0.15, 0.009);
  sticker(21, -1.25, 0.825, -0.26, 0.38, 0.13, 'up');
  rb(M.teal, -0.91, 0.828, -0.26, 0.055, 0.035, 0.08, 0.017);
  rb(M.cream, -1.56, 0.816, -0.30, 0.16, 0.009, 0.18, 0.003);
  sticker(15, -1.56, 0.822, -0.30, 0.14, 0.16, 'up');
  // Desk radio and its short aerial, tucked beside the original monitor.
  rb(M.navy, -0.88, 0.875, -0.43, 0.10, 0.13, 0.09, 0.012);
  sticker(10, -0.88, 0.867, -0.383, 0.07, 0.07);
  cyl(M.rubber, -0.91, 0.981, -0.44, 0.007, 0.10, 'y', 6);
  pipe(M.rubber, [[-1.51, 0.95, -0.68], [-1.51, 0.73, -0.68], [-1.51, 0.18, -0.68], [-1.86, 0.18, -0.68]], 0.009, 6);
  plate(4, -1.90, 1.04, -0.40, 0.62, 0.15, '+x');
  plate(15, -0.75, 1.07, -1.002, 0.45, 0.23);
  sticker(18, -1.15, 0.79, -1.092, 0.52, 0.21, '-z');
  for (const x of [-1.70, -1.20, -0.70]) flat(M.joint, x, 0.44, -1.093, 0.008, 0.60, 0.003);
  rb(M.navy, -1.2, 0.16, -1.096, 1.48, 0.08, 0.020, 0.006);
  rb(M.navy, -1.996, 0.16, -0.45, 0.020, 0.08, 1.18, 0.006);
  for (const x of [-1.88, -0.52]) {
    flat(M.steel, x, 0.67, -1.097, 0.024, 1.06, 0.006);
    for (const yy of [0.26, 0.68, 1.12]) bolt(x, yy, -1.105, 'z', 0.009);
  }
  rb(M.teal, -0.76, 0.44, -1.118, 0.20, 0.18, 0.055, 0.013);
  sticker(18, -0.76, 0.45, -1.147, 0.16, 0.10, '-z');
  pipe(M.navy, [[-0.76, 0.36, -1.12], [-0.76, 0.16, -1.12], [-0.49, 0.16, -1.12]], 0.010, 6);
  sticker(14, -1.76, 0.40, 0.02, 0.17, 0.07, 'up');
}

function settling(row) {
  platform(row, 5);
  rb(M.concrete, -1.2, 0.11, -0.45, 1.88, 0.06, 1.48, 0.025, { res: 0.6 });
  rb(M.teal, -1.2, 0.16, -0.45, 1.70, 0.04, 1.30, 0.008);
  sticker(19, -1.2, 0.182, -0.45, 1.57, 1.17, 'up');
  for (const x of [-2.05, -0.35]) {
    rb(M.cream, x, 0.315, -0.45, 0.12, 0.35, 1.30, 0.015, { seg: 2, res: 0.45 });
    rb(M.cream, x, 0.475, -0.45, 0.145, 0.03, 1.33, 0.009);
  }
  for (const z of [-1.1, 0.2]) {
    rb(M.cream, -1.2, 0.315, z, 1.70, 0.35, 0.12, 0.015, { seg: 2, res: 0.45 });
    rb(M.cream, -1.2, 0.475, z, 1.74, 0.03, 0.145, 0.009);
    for (const x of [-1.75, -0.65]) flat(M.joint, x, 0.335, z + (z > 0 ? 0.061 : -0.061), 0.007, 0.20, 0.003);
  }
  for (const x of [-2.04, -0.36]) rb(M.navy, x, 0.52, -0.45, 0.09, 0.06, 0.17, 0.007);
  rb(M.teal, -1.2, 0.589, -0.45, 1.80, 0.08, 0.17, 0.012, { res: 0.5 });
  for (const z of [-0.528, -0.372]) rb(M.teal, -1.2, 0.59, z, 1.80, 0.08, 0.014, 0.004);
  sticker(11, -1.2, 0.630, -0.45, 1.65, 0.13, 'up');
  // Baffle and slotted filter rack underneath the original bridge.
  rb(M.navy, -1.2, 0.32, -0.45, 0.045, 0.28, 1.16, 0.005);
  for (let i = 0; i < 6; i++) flat(M.steel, -1.19, 0.33, -0.92 + i * 0.19, 0.055, 0.25, 0.012);
  // Removable sediment basket and clean settled material in the inlet half.
  for (const x of [-1.87, -1.40]) rb(M.steel, x, 0.285, -0.04, 0.018, 0.055, 0.27, 0.005);
  for (const z of [-0.17, 0.09]) rb(M.steel, -1.635, 0.285, z, 0.47, 0.055, 0.018, 0.005);
  for (const [x, z, w] of [[-1.78, -0.06, 0.12], [-1.61, -0.05, 0.16], [-1.47, -0.04, 0.10]]) rb(M.clay, x, 0.205, z, w, 0.045, 0.13, 0.020, { seg: 2 });
  pipe(M.teal, [[-1.71, 0.25, -0.86], [-1.71, 0.39, -0.86], [-1.71, 0.39, -1.25]], 0.052, 12);
  cyl(M.navy, -1.71, 0.39, -1.13, 0.08, 0.035, 'z', 12);
  for (const dx of [-0.045, 0.045]) for (const dy of [-0.045, 0.045]) bolt(-1.71 + dx, 0.39 + dy, -1.151, 'z', 0.008);
  pipe(M.teal, [[-0.65, 0.30, -0.77], [-0.20, 0.30, -0.77], [-0.20, 0.12, -0.77]], 0.045, 10);
  cyl(M.navy, -0.32, 0.3, -0.77, 0.070, 0.035, 'x', 10);
  ring(M.butter, -0.63, 0.45, -0.77, 0.065, 0.012, 'y', 14);
  cyl(M.steel, -0.63, 0.38, -0.77, 0.012, 0.14, 'y', 8);
  plate(15, -1.2, 0.337, 0.266, 0.69, 0.18);
  // Capped water samples sit directly on the coping, below the original bridge height.
  for (const [i, x] of [-0.98, -0.83, -0.68].entries()) {
    cyl(M.cream, x, 0.535, 0.20, 0.026, 0.09, 'y', 10, 0.004);
    cyl(M.teal, x, 0.586, 0.20, 0.028, 0.018, 'y', 10);
    sticker(23 + i, x, 0.537, 0.227, 0.032, 0.034);
  }
  for (let i = 0; i < 6; i++) flat(M.navy, -0.277, 0.21 + i * 0.037, -0.62, 0.006, 0.008, i % 2 ? 0.04 : 0.07);
}

const makers = { 'fac-mf-533-v1': radar, 'fac-mf-523-v1': mooring, 'fac-mf-162-v1': tideGate, 'fac-mf-165-v1': caisson, 'fac-mf-164-v1': waveWall, 'fac-mf-166-v1': settling };
export default async function make(row) {
  const build = makers[row.short];
  if (!build) throw new Error(`Not a prp029 asset: ${row.short}`);
  build(row);
  return finishes();
}
