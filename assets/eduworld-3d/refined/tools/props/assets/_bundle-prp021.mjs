// Transport service facilities. Dimensions and the locations of the original parts are retained.
import { M, surfaces } from './_bundle-prp021-materials.mjs';
import { rb, flat, cyl, tube, rod, print, sign, bolt, foot, base, rails, pull, insetRoof, valve } from './_bundle-prp021-geometry.mjs';

function cableway(row) {
  base(row);
  // Original central mast, deck at 2.45 m, two crossarms, and the ladder on its +x/+z side.
  cyl(M.teal, 0, (row.h + 0.12) / 2, 0, 0.25, row.h - 0.12, { seg: 20, bevel: 0.025, res: 0.55 });
  cyl(M.steel, 0, 0.135, 0, 0.43, 0.11, { seg: 16, bevel: 0.015 });
  cyl(M.teal, 0, 0.225, 0, 0.31, 0.07, { seg: 16, bevel: 0.009 });
  for (const x of [-0.25, 0.25]) for (const z of [-0.25, 0.25]) bolt(x, 0.201, z, 'up', 0.026);
  for (const y of [1.25, 2.3]) cyl(M.steel, 0, y, 0, 0.257, 0.045, { seg: 16, caps: false });
  rb(M.cream, 0, 2.45, 0, 2, 0.1, 1.4, 0.028, { res: 0.6, seg: 2 });
  print(15, 0, 2.5015, 0, 1.9, 1.3, 'up');
  rb(M.navy, 0.43, 2.511, 0.14, 0.49, 0.02, 0.43, 0.012);
  print(17, 0.43, 2.522, 0.14, 0.44, 0.38, 'up');
  for (const x of [-0.94, 0.94]) for (const z of [-0.64, 0.64]) {
    rod(M.teal, [x, 2.5, z], [x, 3.005, z], 0.025);
    bolt(x, 2.52, z, 'up', 0.018);
  }
  for (const z of [-0.64, 0.64]) {
    rod(M.teal, [-0.94, 3.005, z], [0.94, 3.005, z], 0.025);
    flat(M.butter, 0, 2.55, z, 1.87, 0.075, 0.022);
    rod(M.teal, [-0.9, 3.1, z * 0.9375], [0.9, 3.1, z * 0.9375], 0.04);
    for (const x of [-0.65, 0.65]) {
      cyl(M.navy, x, 3.18, z * 0.9375, 0.11, 0.075, { axis: 'z', seg: 12, bevel: 0.008 });
      cyl(M.steel, x, 3.18, z * 0.9375 + 0.045, 0.064, 0.026, { axis: 'z', seg: 10 });
    }
  }
  for (const x of [-0.94, 0.94]) rod(M.teal, [x, 3.005, -0.64], [x, 3.005, 0.64], 0.025);
  for (const z of [-0.64, 0.64]) rod(M.teal, [-0.94, 2.78, z], [0.94, 2.78, z], 0.018);
  for (const x of [-0.94, 0.94]) rod(M.teal, [x, 2.78, -0.64], [x, 2.78, 0.64], 0.018);
  for (const x of [0.15, 0.65]) rod(M.steel, [x, 0.18, 0.15], [x, 2.77, 0.15], 0.022);
  for (let i = 0; i < 10; i++) rod(M.cream, [0.15, 0.22 + i * 2.2 / 9, 0.15], [0.65, 0.22 + i * 2.2 / 9, 0.15], 0.023);
  for (const z of [-0.46, 0.46]) for (const side of [-1, 1]) rod(M.steel, [0, 2.01, z * 0.25], [side * 0.83, 2.39, z], 0.027);
  sign(0, -0.35, 2.43, 0.714, 0.68, 0.18);
  sign(9, -0.08, 1.45, 0.253, 0.3, 0.15);
  print(31, -0.1, 0.78, 0.251, 0.22, 0.11);
  print(22, 0, 1.81, -0.252, 0.25, 0.125, '-z');
  rb(M.teal, -0.48, 2.63, -0.34, 0.36, 0.25, 0.23, 0.025);
  print(22, -0.48, 2.65, -0.2235, 0.29, 0.14);
  pull(-0.36, 2.63, -0.22, 0.08);
}

function hydrogen(row) {
  base(row);
  for (let i = 0; i < 3; i++) {
    const x = -0.8 + i * 0.8;
    cyl(M.rubber, x, 0.145, 0, 0.3, 0.09, { seg: 16, bevel: 0.012 });
    cyl(M.mint, x, 1.01, 0, 0.28, 1.74, { seg: 20, bevel: 0.06, res: 0.44 });
    for (const y of [0.43, 1.54]) cyl(M.teal, x, y, 0, 0.285, 0.055, { seg: 16, caps: false });
    cyl(M.teal, x, 1.95, 0, 0.072, 0.14, { seg: 12, bevel: 0.009 });
    rod(M.brass, [x - 0.095, 1.947, 0], [x + 0.095, 1.947, 0], 0.021);
    print(2 + i, x, 1.16, 0.282, 0.34, 0.21);
    sign(10, x, 1.68, 0.28, 0.21, 0.105);
    print(30, x, 0.73, 0.281, 0.26, 0.13);
    tube(M.steel, [[x, 1.91, -0.05], [x, 1.91, -0.31], [x, 0.35, -0.4]], 0.025, 8, 3);
    for (const y of [0.49, 1.48]) rb(M.teal, x, y, -0.35, 0.105, 0.04, 0.17, 0.009);
    print(31, x, 1.06, -0.282, 0.25, 0.125, '-z');
    bolt(x, 0.45, 0.286, '+z', 0.02);
  }
  tube(M.teal, [[-1, 0.35, -0.4], [1.2, 0.35, -0.4], [1.5, 0.35, -0.2], [1.5, 0.35, 0.2]], 0.045, 10, 3);
  // Original slim dispenser and the hanging hose on its right side.
  rb(M.navy, 1.5, 0.145, 0.4, 0.47, 0.09, 0.47, 0.018);
  rb(M.cream, 1.5, 0.752, 0.4, 0.4, 1.204, 0.4, 0.035, { res: 0.45, seg: 2 });
  rb(M.teal, 1.5, 1.36, 0.4, 0.43, 0.06, 0.43, 0.022);
  print(1, 1.5, 1.225, 0.602, 0.36, 0.18);
  sign(11, 1.5, 0.995, 0.607, 0.31, 0.155);
  print(13, 1.5, 0.77, 0.603, 0.29, 0.145);
  print(14, 1.5, 0.38, 0.603, 0.28, 0.13);
  cyl(M.clay, 1.59, 0.62, 0.629, 0.032, 0.035, { axis: 'z', seg: 10, bevel: 0.006 });
  for (const y of [0.42, 1.1]) rb(M.steel, 1.305, y, 0.61, 0.025, 0.09, 0.025, 0.006);
  tube(M.rubber, [[1.71, 1.23, 0.4], [1.81, 1.17, 0.65], [1.82, 0.57, 0.76], [1.75, 0.4, 0.74], [1.71, 0.49, 0.67], [1.74, 0.96, 0.65]], 0.026, 8, 4);
  rb(M.teal, 1.74, 1.025, 0.65, 0.075, 0.21, 0.09, 0.018);
  rod(M.steel, [1.74, 1.13, 0.65], [1.71, 1.18, 0.53], 0.023);
  print(24, 1.5, 0.55, 0.197, 0.31, 0.15, '-z');
  for (const x of [1.18, 1.94]) {
    cyl(M.cream, x, 0.245, 0.84, 0.055, 0.33, { seg: 10, bevel: 0.012 });
    cyl(M.butter, x, 0.3, 0.84, 0.057, 0.07, { seg: 10, caps: false });
  }
  print(27, 0.08, 0.082, 0.92, 0.65, 0.3, 'up');
}

function unloading(row) {
  base(row);
  rails(-1.2, -0.375);
  // Original offset four-post gantry with its raised landing and diagonal ties.
  for (const x of [-0.65, 0.65]) for (const z of [0.265, 1.265]) {
    foot(x, z, 0.2);
    rb(M.teal, x, 1.25, z, 0.09, 2.3, 0.09, 0.013);
  }
  for (const z of [0.265, 1.265]) rod(M.steel, [-0.65, 0.2, z], [0.65, 2.25, z], 0.025);
  insetRoof(0, row.h, 0.765, 1.45, 1.15);
  rb(M.cream, 0, 0.49, 0.765, 1.1, 0.18, 0.9, 0.02);
  print(17, 0, 0.5815, 0.765, 1.02, 0.82, 'up');
  for (const x of [-0.49, 0.49]) {
    rod(M.teal, [x, 0.59, 0.35], [x, 1.15, 0.35], 0.023);
    rod(M.teal, [x, 0.59, 1.18], [x, 1.15, 1.18], 0.023);
    rod(M.teal, [x, 1.15, 0.35], [x, 1.15, 1.18], 0.023);
  }
  sign(5, 0, 2.3, 1.323, 0.88, 0.21);
  sign(9, 0, 2.31, 0.18, 0.62, 0.17, '-z');
  rb(M.cream, -0.5, 0.275, -0.375, 0.25, 0.35, 0.6, 0.02);
  print(17, -0.5, 0.4515, -0.375, 0.21, 0.52, 'up');
  rod(M.steel, [-0.5, 0.12, 0.365], [-0.5, 2.3, 0.365], 0.06, 10);
  // Original cream tank, mint receiving basin, and inverted-L loading arm.
  rb(M.teal, 1.1, 0.125, -0.225, 1.5, 0.25, 1.1, 0.025);
  rb(M.mint, 1.1, 0.26, -0.225, 1.36, 0.035, 0.96, 0.012);
  for (const x of [0.38, 1.82]) rb(M.cream, x, 0.29, -0.225, 0.06, 0.08, 1.05, 0.009);
  for (const z of [-0.72, 0.27]) rb(M.cream, 1.1, 0.29, z, 1.4, 0.08, 0.06, 0.009);
  cyl(M.teal, 2, 0.06, -0.225, 0.33, 0.12, { seg: 16, bevel: 0.012 });
  cyl(M.cream, 2, 0.62, -0.225, 0.25, 1, { seg: 16, bevel: 0.027, res: 0.4 });
  cyl(M.teal, 2, 1.155, -0.225, 0.23, 0.07, { seg: 16, bevel: 0.012 });
  for (const x of [-0.12, 0.12]) for (const z of [-0.12, 0.12]) bolt(2 + x, 1.194, -0.225 + z, 'up', 0.014);
  for (const y of [0.45, 0.99]) cyl(M.steel, 2, y, -0.225, 0.268, 0.04, { seg: 16, caps: false });
  print(24, 2, 0.75, 0.027, 0.29, 0.15);
  print(22, 2, 0.76, -0.477, 0.26, 0.13, '-z');
  rb(M.navy, 2.172, 0.68, -0.021, 0.043, 0.33, 0.028, 0.008);
  flat(M.sky, 2.172, 0.69, -0.004, 0.016, 0.22, 0.009);
  for (const s of [-1, 1]) bolt(2 + s * 0.21, 0.13, -0.225, 'up', 0.021);
  tube(M.cream, [[0.55, 0.31, -0.225], [0.55, 1.72, -0.225], [0.61, 1.8, -0.225], [1.3, 1.8, -0.225]], 0.06, 10, 3);
  cyl(M.steel, 0.55, 0.52, -0.225, 0.082, 0.065, { seg: 12 });
  cyl(M.steel, 0.55, 1.55, -0.225, 0.082, 0.065, { seg: 12 });
  tube(M.rubber, [[1.3, 1.8, -0.225], [1.34, 1.65, -0.225], [1.31, 1.18, -0.225]], 0.036, 8, 4);
  tube(M.steel, [[1.78, 0.36, -0.225], [1.53, 0.36, -0.225], [1.53, 0.44, -0.225]], 0.03, 8, 3);
  valve(0.55, 0.98, -0.15, 0.075);
  sign(10, 0.55, 1.34, -0.142, 0.22, 0.11);
  print(9, 1.1, 0.127, 0.327, 0.57, 0.14);
  print(27, 1.11, 0.082, 0.97, 0.52, 0.26, 'up');
}

function radio(row) {
  base(row);
  const top = row.h, shift = 0.00847;
  foot(-0.8, 0, 0.28);
  rb(M.teal, -0.8, (top + 0.1) / 2, 0, 0.12, top - 0.1, 0.12, 0.015, { res: 0.7 });
  rb(M.butter, -0.8, top - 0.018, 0, 0.13, 0.036, 0.13, 0.012);
  for (const x of [-1.7, 0.1]) {
    foot(x, 0, 0.16);
    rod(M.teal, [x, 0.14, 0], [-0.8, 2.49 + shift, 0], 0.024);
    cyl(M.steel, x, 0.17, 0, 0.031, 0.12, { seg: 8 });
  }
  rod(M.cream, [-1.15, 2.125 + shift, 0], [-0.45, 2.125 + shift, 0], 0.025);
  rod(M.teal, [-0.8, 2.6 + shift, 0], [0.8, 2.6 + shift, 0], 0.025);
  for (const x of [-1.02, -0.58]) cyl(M.cream, x, 2.145 + shift, 0, 0.047, 0.07, { seg: 10, bevel: 0.006 });
  foot(0.8, 0, 0.27);
  rb(M.teal, 0.8, 1.294, 0, 0.15, 2.428, 0.15, 0.015);
  rb(M.cream, 0.8, 1.9 + shift, 0, 0.95, 1.2, 0.18, 0.034, { seg: 2, res: 0.5 });
  rb(M.teal, 0.8, 2.519, 0, 1, 0.04, 0.22, 0.014);
  rb(M.navy, 0.8, 1.9 + shift, 0.093, 0.859, 1.096, 0.015, 0.02);
  rb(M.white, 0.8, 1.9 + shift, 0.105, 0.827, 1.064, 0.018, 0.02);
  print(6, 0.8, 2.28 + shift, 0.116, 0.73, 0.18);
  sign(12, 0.76, 1.98 + shift, 0.119, 0.54, 0.27);
  print(14, 0.77, 1.57 + shift, 0.116, 0.55, 0.18);
  pull(1.115, 1.84 + shift, 0.122, 0.22);
  for (const y of [1.54, 2.25]) rb(M.steel, 0.369, y, 0.12, 0.03, 0.12, 0.028, 0.008);
  for (const x of [0.42, 1.18]) for (const y of [1.42, 2.39]) bolt(x, y, 0.121, '+z', 0.015);
  for (let i = 0; i < 3; i++) cyl([M.mint, M.butter, M.teal][i], 0.62 + i * 0.13, 1.76, 0.126, 0.023, 0.015, { axis: 'z', seg: 10 });
  print(25, 0.8, 2.19, -0.092, 0.67, 0.335, '-z');
  print(29, 0.8, 1.64, -0.092, 0.65, 0.23, '-z');
  print(31, 0.8, 1.91, -0.092, 0.49, 0.13, '-z');
  for (const y of [1.53, 2.25]) rb(M.steel, 0.367, y, -0.098, 0.035, 0.1, 0.025, 0.007);
  for (const y of [0.6, 1.1]) rb(M.steel, 0.8, y, -0.108, 0.125, 0.025, 0.04, 0.006);
  cyl(M.brass, 0.8, 0.35, -0.128, 0.031, 0.018, { axis: 'z', seg: 8 });
  tube(M.rubber, [[-0.77, 2.58, -0.07], [0.78, 2.58, -0.07], [0.81, 2.52, -0.09], [0.81, 2.37, -0.1]], 0.013, 6, 3);
  tube(M.navy, [[-0.8, 0.13, -0.1], [0.7, 0.13, -0.1], [0.8, 0.23, -0.11], [0.8, 1.31, -0.11]], 0.026, 8, 3);
  print(9, -0.8, 0.082, 0.62, 0.51, 0.255, 'up');
}

function loadingRamp(row) {
  base(row);
  for (const x of [-0.7, 0.7]) for (let i = 0; i < 3; i++) {
    const z = -0.6125 + i * 0.8, y = 0.89 - i * 0.3, bottom = y - 0.09;
    // Preserve all six original tread blocks, and give the previously unsupported blocks real trestles.
    for (const zz of [-0.24, 0.24]) rb(M.teal, x, (bottom + 0.08) / 2, z + zz, 0.34, bottom - 0.08, 0.065, 0.012);
    rb(M.cream, x, y, z, 0.55, 0.18, 0.85, 0.024);
    print(17, x, y + 0.0915, z, 0.47, 0.75, 'up');
    rb(M.butter, x + Math.sign(x) * 0.247, y + 0.115, z, 0.036, 0.05, 0.76, 0.009);
    print(16, x, y, z + 0.426, 0.49, 0.11);
    for (const xx of [-0.19, 0.19]) bolt(x + xx, y + 0.098, z - 0.29, 'up', 0.015);
  }
  for (const x of [-1, 1]) for (const z of [-1.6125, -0.6125]) {
    foot(x, z, 0.15);
    rb(M.teal, x, 1.05, z, 0.09, 1.9, 0.09, 0.013);
  }
  for (const z of [-1.6125, -0.6125]) rod(M.steel, [-1, 0.22, z], [1, 1.83, z], 0.025);
  insetRoof(0, row.h, -1.1125, 2.15, 1.15);
  rb(M.teal, 0, 1.375, -1.1125, 2, 0.15, 1, 0.02);
  for (const x of [-0.7, 0.7]) {
    print(17, x, 1.4515, -1.1125, 0.5, 0.92, 'up');
    rb(M.butter, x + Math.sign(x) * 0.27, 1.49, -1.1125, 0.045, 0.08, 0.91, 0.012);
    rb(M.rubber, x, 1.475, -1.54, 0.38, 0.05, 0.065, 0.012);
  }
  sign(7, 0, 1.88, -0.523, 1.16, 0.22);
  for (const x of [-1, 1]) rb(M.steel, x, 1.9, -1.1125, 0.11, 0.12, 0.3, 0.012);
  print(27, 0, 0.082, 1.43, 0.52, 0.26, 'up');
  sign(9, 1.053, 1.22, -1.1, 0.4, 0.2, '+x');
  rb(M.cream, -1, 1.05, -0.526, 0.17, 0.23, 0.08, 0.02);
  print(13, -1, 1.05, -0.483, 0.15, 0.18);
}

function welding(row) {
  base(row);
  // Original left-hand three-tier rack and nine ochre boxes; rail sample stays on the right.
  for (const x of [-1.95, -0.45]) {
    rb(M.teal, x, 0.9, -0.45, 0.07, 1.8, 0.6, 0.012);
    for (const y of [0.2, 0.8, 1.4, 1.75]) bolt(x, y, -0.144, '+z', 0.018);
    rb(M.rubber, x, 0.095, -0.45, 0.095, 0.03, 0.59, 0.01);
  }
  for (let rowIndex = 0; rowIndex < 3; rowIndex++) {
    const shelf = 0.185 + rowIndex * 0.6, y = 0.4 + rowIndex * 0.6;
    rb(M.cream, -1.2, shelf, -0.45, 1.5, 0.07, 0.6, 0.012);
    print(rowIndex === 2 ? 8 : 31, -1.2, shelf, -0.147, 0.48, 0.055);
    for (const x of [-1.62, -1.2, -0.78]) {
      rb(M.wood, x, y, -0.45, 0.35, 0.34, 0.42, 0.018);
      rb(M.brass, x, y + 0.165, -0.45, 0.355, 0.025, 0.425, 0.008);
      flat(M.cream, x, y + 0.18, -0.45, 0.053, 0.004, 0.39);
      print(18 + rowIndex, x, y, -0.238, 0.29, 0.135);
      rb(M.navy, x, y + 0.106, -0.231, 0.09, 0.022, 0.022, 0.007);
      print(23, x + 0.177, y - 0.01, -0.45, 0.29, 0.145, '+x');
      print(23, x, y, -0.663, 0.22, 0.11, '-z');
    }
  }
  rod(M.steel, [-1.91, 0.26, -0.736], [-0.49, 1.69, -0.736], 0.018);
  sign(8, -1.2, 1.275, -0.133, 0.65, 0.15);
  rails(1.1, -0.3);
  rb(M.cream, 1.8, 0.275, -0.3, 0.25, 0.35, 0.6, 0.024);
  print(13, 1.8, 0.3, 0.002, 0.21, 0.21);
  print(14, 1.928, 0.28, -0.3, 0.42, 0.21, '+x');
  pull(1.8, 0.29, -0.603, 0.15, '-z');
  for (const x of [0.72, 1.48]) {
    rb(M.clay, x, 0.236, -0.3, 0.075, 0.014, 0.065, 0.005);
    rb(M.navy, x + 0.075, 0.18, -0.3, 0.08, 0.055, 0.17, 0.009);
    rod(M.brass, [x + 0.07, 0.21, -0.3], [x + 0.07, 0.3, -0.3], 0.014, 6);
  }
  tube(M.rubber, [[1.84, 0.24, -0.08], [2.03, 0.13, 0.14], [1.91, 0.115, 0.4], [1.62, 0.115, 0.37], [1.56, 0.18, -0.22]], 0.019, 8, 4);
  rod(M.brass, [1.57, 0.23, -0.22], [1.5, 0.23, -0.3], 0.02, 8);
  sign(28, 1.1, 0.092, -0.72, 0.41, 0.2, 'up');
  print(9, -1.2, 0.082, 0.2, 0.5, 0.25, 'up');
}

const BUILDERS = {
  'fac-mf-519-v1': cableway,
  'fac-mf-360-v1': hydrogen,
  'fac-mf-364-v1': unloading,
  'fac-mf-399-v1': radio,
  'fac-mf-365-v1': loadingRamp,
  'fac-mf-366-v1': welding,
};

export default async function make(row) {
  const builder = BUILDERS[row.short];
  if (!builder) throw new Error(`Unknown prp021 model: ${row.short}`);
  builder(row);
  const { materials, textures } = await surfaces();
  return { materials, textures, bake: { strength: 0.35, far: 0.34 } };
}
