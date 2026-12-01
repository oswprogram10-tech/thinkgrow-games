import { decal, transform, allParts } from '../../kit.mjs';
import { M, surfacePack } from './_bundle-prp019-materials.mjs';
import { rb, slab, round, sticker, beam, bolt, foundation, base, arch } from './_bundle-prp019-geometry.mjs';

const frameZ = [-1, -0.3, 0.4, 1.1];

function rumble(row) {
  base(row);
  // The twelve original narrow transverse strips, on a painted test rectangle.
  decal(M.navy, 0, 0.0818, 0, 3.4, 2.58, 'up');
  for (let i = 0; i < 12; i++) {
    const z = -1.2 + i * 2.4 / 11;
    rb(M.cream, 0, 0.0975, z, 3.4, 0.035, 0.06, 0.009);
    for (const x of [-1.59, 1.59]) slab(M.butter, x, 0.1157, z, 0.09, 0.001, 0.042);
  }
  for (const x of [-1.71, 1.71]) slab(M.butter, x, 0.083, 0, 0.025, 0.003, 2.58);
  for (const z of [-1.35, 1.35]) sticker(0, 0, 0.0823, z, 0.88, 0.18, 'up');
  // Retain the single sensor on the right, including its exact 58 cm overall height.
  rb(M.steel, 1.8, 0.099, 0, 0.29, 0.038, 0.29, 0.012);
  rb(M.teal, 1.8, 0.333, 0, 0.2, 0.454, 0.2, 0.021);
  rb(M.navy, 1.8, 0.568, 0, 0.216, 0.024, 0.216, 0.011);
  rb(M.cream, 1.8, 0.407, 0.103, 0.171, 0.129, 0.012, 0.009);
  sticker(6, 1.8, 0.408, 0.110, 0.151, 0.102);
  sticker(11, 1.8, 0.245, 0.1015, 0.149, 0.062);
  sticker(13, 1.9015, 0.308, 0, 0.135, 0.13, '+x');
  rb(M.cream, 1.8, 0.312, -0.103, 0.16, 0.285, 0.009, 0.008);
  sticker(13, 1.8, 0.329, -0.109, 0.133, 0.166, '-z');
  sticker(11, 1.8, 0.216, -0.109, 0.128, 0.044, '-z');
  rb(M.steel, 1.907, 0.245, 0.078, 0.015, 0.072, 0.012, 0.004);
  round(M.mint, 1.8, 0.507, 0.105, 0.019, 0.011, 'z');
  for (const x of [1.694, 1.906]) for (const z of [-0.106, 0.106]) bolt(x, 0.119, z, 'up', 0.012);
  for (const y of [0.16, 0.32]) rb(M.steel, 1.696, y, -0.051, 0.012, 0.055, 0.019, 0.004);
  rb(M.navy, 1.8, 0.093, -0.31, 0.028, 0.026, 0.43, 0.009);
  rb(M.teal, 1.8, 0.1, -0.53, 0.16, 0.035, 0.12, 0.009);
  round(M.clay, 1.845, 0.31, 0.106, 0.012, 0.012, 'z', 8);
  round(M.brass, 1.758, 0.31, 0.106, 0.012, 0.012, 'z', 8);
  for (const z of [-0.95, 0.95]) {
    slab(M.cream, -1.95, 0.082, z, 0.035, 0.002, 0.3);
    for (const side of [-1, 1]) {
      const x = -1.95 + side * 0.0475, az = z - 0.09;
      transform(slab(M.cream, x, 0.082, az, 0.027, 0.002, 0.147), { rotY: side * 41, about: [x, 0.082, az] });
    }
  }
  sticker(11, -2.21, 0.0822, -0.99, 0.33, 0.14, 'up');
}

function columns() {
  for (const z of frameZ) for (const x of [-1.7, 1.7]) {
    foundation(x, z);
    rb(M.cream, x, 1.04, z, 0.12, 1.92, 0.12, 0.015, { res: 1.2 });
    rb(M.teal, x, 0.3, z, 0.139, 0.21, 0.139, 0.013);
    slab(M.butter, x, 0.71, z + 0.061, 0.078, 0.16, 0.008);
    slab(M.butter, x, 0.71, z - 0.061, 0.078, 0.16, 0.008);
    slab(M.steel, x, 1.975, z, 0.19, 0.05, 0.19);
  }
}

function tunnel(row) {
  base(row); columns();
  for (const z of frameZ) {
    rb(M.cream, 0, 2.174, z, 3.7, 0.348, 0.3, 0.028, { res: 1.1 });
    for (const x of [-1.7, 1.7]) {
      rb(M.teal, x, 2.155, z + 0.154, 0.22, 0.245, 0.014, 0.009);
      for (const y of [2.078, 2.229]) bolt(x, y, z + 0.162, '+z');
    }
    for (const x of [-1.34, 1.34]) slab(M.carton, x, 2.349, z, 0.014, 0.002, 0.245);
  }
  for (const x of [-1.65, 1.65]) rb(M.teal, x, 1.95, 0.05, 0.075, 0.08, 2.35, 0.013);
  for (const z of frameZ) for (const side of [-1, 1]) {
    beam(M.teal, [side * 1.7, 1.73, z], [side * 1.43, 2.015, z], 0.055, 0.065, 0.009);
  }
  sticker(11, -1.7, 1.46, 1.1618, 0.098, 0.055);
  for (const z of [-1.157, 1.257]) {
    rb(M.teal, 0, 2.175, z, 1.42, 0.255, 0.024, 0.018);
    sticker(1, 0, 2.175, z + (z > 0 ? 0.013 : -0.013), 1.365, 0.221, z > 0 ? '+z' : '-z');
  }
  for (const z of frameZ) for (const x of [-1.02, 1.02]) {
    round(M.navy, x, 2.192, z + 0.1509, 0.033, 0.002, 'z', 8);
    bolt(x, 2.192, z + 0.153, '+z', 0.017);
  }
  for (const x of [-2.25, 2.25]) {
    rb(M.navy, x, 0.089, 0.1, 0.16, 0.018, 2.55, 0.008);
    for (let i = 0; i < 14; i++) slab(M.steel, x, 0.099, -1.05 + i * 0.174, 0.12, 0.003, 0.022);
  }
  for (const x of [-1.39, 1.39]) slab(M.cream, x, 0.082, 0, 0.04, 0.003, 2.75);
}

function rack(cx, z, panels) {
  for (const x of [cx - 0.75, cx + 0.75]) {
    rb(M.teal, x, 0.94, z, 0.07, 1.72, 0.6, 0.014);
    rb(M.navy, x, 0.108, z, 0.1, 0.056, 0.64, 0.011);
    for (const y of [0.23, 0.83, 1.43]) bolt(x, y, z + 0.304, '+z', 0.014);
    for (const y of [0.49, 1.09, 1.66]) sticker(13, x, y, z + 0.3017, 0.048, 0.19);
  }
  for (let level = 0; level < 3; level++) {
    const shelf = 0.185 + level * 0.6;
    rb(M.cream, cx, shelf, z, 1.5, 0.07, 0.6, 0.01);
    slab(M.teal, cx, shelf - 0.013, z + 0.306, 1.36, 0.036, 0.012);
    sticker(panels ? 15 : 9, cx, shelf - 0.009, z + 0.313, 0.59, 0.029);
    for (let col = 0; col < 3; col++) {
      const x = cx + (col - 1) * 0.42;
      if (panels) {
        // Three thin replacement acoustic panels in each of the original nine slots.
        for (let p = 0; p < 3; p++) {
          const pz = z - 0.14 + p * 0.14, y = shelf + 0.035 + 0.18;
          rb(p === 1 ? M.teal : M.mint, x, y, pz, 0.33, 0.36, 0.035, 0.008);
          sticker(10, x, y, pz + 0.0187, 0.292, 0.315);
          sticker(10, x, y, pz - 0.0187, 0.292, 0.315, '-z');
        }
      } else {
        const y = shelf + 0.035 + 0.17;
        rb(M.carton, x, y, z, 0.35, 0.34, 0.42, 0.012);
        slab(M.clay, x, y + 0.171, z, 0.015, 0.001, 0.39);
        slab(M.butter, x, y + 0.173, z, 0.073, 0.003, 0.405);
        slab(M.butter, x, y + 0.112, z + 0.212, 0.073, 0.12, 0.004);
        sticker(9, x, y - 0.032, z + 0.212, 0.277, 0.105);
        sticker(9, x, y - 0.032, z - 0.212, 0.277, 0.105, '-z');
        slab(M.butter, x, y + 0.112, z - 0.212, 0.073, 0.12, 0.004);
      }
    }
  }
  // Rear diagonal bracing leaves the stocked shelves visible from the back.
  beam(M.steel, [cx - 0.71, 0.21, z - 0.307], [cx + 0.71, 1.74, z - 0.307], 0.026, 0.012, 0.004);
  beam(M.steel, [cx + 0.71, 0.21, z - 0.321], [cx - 0.71, 1.74, z - 0.321], 0.026, 0.012, 0.004);
}

function maintenance(row) {
  base(row);
  // The left carton rack, right panel rack and offset privacy workstation retain their original positions.
  rack(-1.2, -0.45, false); rack(1.1, -0.3, true);
  rb(M.navy, 0, 0.101, 0.69, 1.5, 0.042, 1.2, 0.014);
  rb(M.mint, -0.75, 0.68, 0.69, 0.08, 1.2, 1.2, 0.017);
  rb(M.cream, 0, 0.68, 0.09, 1.5, 1.2, 0.08, 0.017);
  rb(M.teal, -0.75, 1.273, 0.69, 0.092, 0.014, 1.19, 0.005);
  rb(M.teal, 0, 1.273, 0.09, 1.49, 0.014, 0.092, 0.005);
  rb(M.cream, 0, 0.765, 0.69, 0.9, 0.09, 0.68, 0.021);
  for (const x of [-0.36, 0.36]) {
    rb(M.teal, x, 0.422, 0.69, 0.07, 0.598, 0.54, 0.009);
    rb(M.navy, x, 0.137, 0.69, 0.088, 0.028, 0.55, 0.009);
    sticker(13, x, 0.305, 0.965, 0.055, 0.25);
  }
  rb(M.teal, 0, 1.045, 0.51, 0.75, 0.45, 0.08, 0.021);
  rb(M.navy, 0, 1.036, 0.558, 0.646, 0.333, 0.019, 0.009);
  sticker(8, 0, 1.04, 0.569, 0.6, 0.296);
  rb(M.navy, 0, 0.824, 0.51, 0.22, 0.025, 0.18, 0.008);
  round(M.mint, 0.292, 0.858, 0.555, 0.012, 0.012, 'z', 8);
  rb(M.navy, 0.02, 0.824, 0.868, 0.37, 0.026, 0.12, 0.009);
  for (let i = 0; i < 3; i++) slab(M.steel, 0.02, 0.838, 0.833 + i * 0.034, 0.32, 0.002, 0.017);
  rb(M.teal, 0.31, 0.831, 0.884, 0.077, 0.04, 0.11, 0.019);
  slab(M.mint, 0.309, 0.8115, 0.883, 0.142, 0.003, 0.186);
  rb(M.carton, -0.322, 0.82, 0.828, 0.17, 0.018, 0.265, 0.005);
  sticker(14, -0.322, 0.8305, 0.828, 0.149, 0.23, 'up');
  slab(M.steel, -0.322, 0.837, 0.709, 0.075, 0.012, 0.027);
  rb(M.brass, -0.409, 0.819, 0.93, 0.012, 0.012, 0.14, 0.004);
  sticker(2, 0, 1.168, 0.132, 1.13, 0.159);
  sticker(2, -0.791, 0.987, 0.69, 0.77, 0.2, '-x');
  sticker(11, -0.791, 0.47, 0.93, 0.33, 0.12, '-x');
  sticker(14, -0.7082, 1.047, 0.71, 0.65, 0.18, '+x');
  sticker(14, 0, 1.04, 0.0482, 0.7, 0.176, '-z');
}

function snow(row) {
  base(row); columns();
  for (const z of frameZ) {
    arch(M.cream, z, row.h);
    for (const x of [-1.75, 1.75]) {
      rb(M.teal, x, 1.987, z, 0.28, 0.116, 0.27, 0.012);
      bolt(x, 1.99, z + 0.139, '+z');
    }
  }
  const rise = row.h - 0.09 - 2;
  for (const x of [-1.26, 0, 1.26]) {
    const y = 2 + rise * Math.sqrt(1 - (x / 1.8) ** 2) - 0.095;
    rb(M.teal, x, y, 0.05, 0.07, 0.065, 2.34, 0.012);
    for (const z of frameZ) slab(M.steel, x, y - 0.035, z, 0.14, 0.025, 0.27);
  }
  for (const z of [-1.128, 1.228]) {
    rb(M.teal, 0, row.h - 0.17, z, 1.3, 0.22, 0.025, 0.012);
    sticker(3, 0, row.h - 0.17, z + (z > 0 ? 0.014 : -0.014), 1.255, 0.19, z > 0 ? '+z' : '-z');
  }
  for (const x of [-1.7, 1.7]) {
    rb(M.cream, x, 1.94, 0.05, 0.07, 0.06, 2.35, 0.01);
    for (const z of [-1, 1.1]) {
      slab(M.navy, x + Math.sign(x) * 0.072, 0.93, z, 0.023, 0.72, 0.09);
      for (let i = 0; i < 5; i++) slab(M.butter, x + Math.sign(x) * 0.085, 0.67 + i * 0.13, z, 0.005, 0.045, 0.087);
    }
  }
  for (const x of [-1.39, 1.39]) slab(M.cream, x, 0.082, 0, 0.04, 0.003, 2.75);
}

function weigh(row) {
  base(row);
  for (const x of [-0.96, 0.96]) for (const z of [-0.79, 0.79]) rb(M.navy, x, 0.105, z, 0.2, 0.05, 0.2, 0.01);
  rb(M.teal, 0, 0.175, 0, 2.4, 0.15, 2.1, 0.025, { res: 0.7 });
  for (const x of [-0.8, 0.8]) {
    rb(M.cream, x, 0.28, 0, 0.1, 0.06, 2, 0.013);
    for (const z of [-0.87, 0.87]) bolt(x, 0.31, z, 'up', 0.016);
  }
  for (const z of [-0.35, 0.35]) slab(M.navy, 0, 0.2508, z, 1.43, 0.001, 0.013);
  for (const x of [-1.08, 1.08]) for (const z of [-0.92, 0.92]) {
    slab(M.steel, x, 0.252, z, 0.14, 0.004, 0.14); bolt(x, 0.255, z, 'up', 0.016);
  }
  for (const z of [-0.96, 0.96]) sticker(12, 0, 0.252, z, 1.38, 0.085, 'up');
  for (const x of [-1.201, 1.201]) for (const z of [-0.65, 0.65]) {
    slab(M.steel, x, 0.175, z, 0.012, 0.075, 0.17);
    bolt(x + Math.sign(x) * 0.007, 0.175, z, x > 0 ? '+x' : '-x', 0.015);
  }
  sticker(4, 0, 0.2518, 0, 1.02, 0.24, 'up');
  rb(M.steel, 1.7, 0.103, 0, 0.86, 0.046, 0.86, 0.018);
  rb(M.cream, 1.7, 0.753, 0, 0.8, 1.254, 0.8, 0.026);
  rb(M.teal, 1.7, 1.381, 0, 0.81, 0.038, 0.81, 0.016);
  rb(M.teal, 1.7, 0.95, 0.425, 0.55, 0.35, 0.05, 0.017);
  rb(M.navy, 1.7, 0.95, 0.455, 0.489, 0.271, 0.018, 0.01);
  sticker(7, 1.7, 0.95, 0.465, 0.461, 0.235);
  sticker(4, 1.7, 1.219, 0.4018, 0.66, 0.147);
  sticker(11, 1.7, 0.426, 0.4018, 0.45, 0.13);
  sticker(13, 2.1018, 0.6, 0, 0.51, 0.27, '+x');
  rb(M.teal, 1.7, 0.739, -0.405, 0.606, 0.878, 0.015, 0.014);
  sticker(13, 1.7, 0.818, -0.414, 0.5, 0.31, '-z');
  sticker(11, 1.7, 0.48, -0.414, 0.45, 0.13, '-z');
  rb(M.steel, 1.7, 0.603, -0.427, 0.137, 0.021, 0.026, 0.007);
  for (const x of [1.459, 1.941]) for (const y of [0.36, 1.115]) bolt(x, y, -0.415, '-z', 0.014);
  for (const x of [1.344, 2.056]) slab(M.carton, x, 0.746, 0.4012, 0.005, 1.095, 0.002);
  for (const y of [0.199, 1.293]) slab(M.carton, 1.7, y, 0.4012, 0.717, 0.005, 0.002);
  for (const [i, mat] of [M.mint, M.brass, M.clay].entries()) round(mat, 1.51 + i * 0.19, 0.699, 0.414, 0.036, 0.026, 'z');
  rb(M.steel, 1.946, 0.496, 0.42, 0.027, 0.161, 0.036, 0.009);
  round(M.navy, 1.947, 0.61, 0.415, 0.022, 0.024, 'z', 8);
  for (const y of [0.35, 1.15]) rb(M.steel, 1.3, y, 0.29, 0.022, 0.13, 0.05, 0.007);
  for (const x of [1.36, 2.04]) for (const z of [-0.34, 0.34]) bolt(x, 0.128, z, 'up', 0.018);
  rb(M.navy, 1.35, 0.097, -0.31, 0.47, 0.028, 0.034, 0.01);
}

function portal(row) {
  base(row);
  for (const x of [-1.8, 1.8]) {
    foundation(x, 0, 0.08, 0.34);
    rb(M.cream, x, 1.34, 0, 0.15, 2.52, 0.15, 0.017, { res: 0.9 });
    rb(M.teal, x, 0.32, 0, 0.171, 0.25, 0.171, 0.017);
    sticker(12, x, 0.56, 0.077, 0.12, 0.19);
    sticker(11, x, 1.17, 0.077, 0.12, 0.068);
    sticker(12, x, 0.56, -0.077, 0.12, 0.19, '-z');
    rb(M.steel, x, 2.526, 0.084, 0.25, 0.146, 0.022, 0.009);
    for (const dx of [-0.073, 0.073]) bolt(x + dx, 2.53, 0.098, '+z');
  }
  rb(M.teal, 0, row.h - 0.1, 0, 3.9, 0.2, 0.2, 0.019, { res: 1.2 });
  for (const x of [-1.917, 1.917]) rb(M.navy, x, 2.7, 0, 0.063, 0.177, 0.204, 0.011);
  for (let i = 0; i < 13; i++) {
    const x = -1.6 + i * 3.2 / 12;
    rb(M.brass, x, 2.425, 0, 0.07, 0.35, 0.07, 0.012);
    slab(M.cream, x, 2.294, 0.036, 0.067, 0.075, 0.004);
    slab(M.cream, x, 2.294, -0.036, 0.067, 0.075, 0.004);
    rb(M.navy, x, 2.267, 0, 0.073, 0.034, 0.073, 0.008);
    round(M.steel, x, 2.581, 0.04, 0.018, 0.023, 'z', 6);
  }
  for (const side of [-1, 1]) {
    rb(M.cream, 0, 2.702, side * 0.108, 1.17, 0.166, 0.014, 0.008);
    sticker(5, 0, 2.702, side * 0.117, 1.13, 0.142, side > 0 ? '+z' : '-z');
    for (const x of [-1.1, 1.1]) sticker(12, x, 2.701, side * 0.1015, 0.64, 0.118, side > 0 ? '+z' : '-z');
    for (let i = 0; i < 5; i++) slab(M.teal, -1.812, 1.5 + i * 0.115, side * 0.077, i % 2 ? 0.045 : 0.075, 0.009, 0.003);
  }
  for (const x of [-1.53, 1.53]) slab(M.butter, x, 0.082, 0, 0.035, 0.003, 2.76);
}

export default async function make(row) {
  const makers = {
    'fac-mf-513-v1': rumble, 'fac-mf-509-v1': tunnel, 'fac-mf-379-v1': maintenance,
    'fac-mf-510-v1': snow, 'fac-mf-377-v1': weigh, 'fac-mf-512-v1': portal,
  };
  const maker = makers[row.short];
  if (!maker) throw new Error(`Unknown prp019 asset ${row.short}`);
  maker(row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds the bundle budget`);
  return surfacePack();
}
