// Six healthcare room modules. The original open-front shells, furniture axes,
// object centres and principal silhouettes are preserved; front remains +z.
import { transform, allParts } from '../../kit.mjs';
import { soft, flat, tube, ball, sticker } from './_bundle-prp008-geometry.mjs';
import { M, bundleMaterials } from './_bundle-prp008-textures.mjs';

function room(row, key) {
  const { w: W, d: D } = row, H = 1.65;
  const floor = soft(M.floor, 0, 0.05, 0, W, 0.1, D, 0.012, 0.55);
  floor.uvs = floor.uvs.map(v => v * (0.65 / 1.35));
  soft(M.cream, 0, (H + 0.1) / 2, -D / 2 + 0.055, W - 0.02, H - 0.1, 0.09, 0.014, 0.55);
  soft(M.cream, -W / 2 + 0.055, (H + 0.1) / 2, 0, 0.09, H - 0.1, D - 0.02, 0.014, 0.55);
  soft(M.cream, W / 2 - 0.055, (H + 0.1) / 2, -D / 4, 0.09, H - 0.1, D / 2 - 0.02, 0.014, 0.55);
  // Washable mint lower panels, teal skirtings and small cap seams.
  flat(M.mint, 0, 0.415, -D / 2 + 0.102, W - 0.2, 0.57, 0.006);
  flat(M.mint, -W / 2 + 0.102, 0.415, 0, 0.006, 0.57, D - 0.2);
  flat(M.mint, W / 2 - 0.102, 0.415, -D / 4, 0.006, 0.57, D / 2 - 0.1);
  flat(M.teal, 0, 0.135, -D / 2 + 0.11, W - 0.2, 0.07, 0.018);
  flat(M.teal, -W / 2 + 0.11, 0.135, 0, 0.018, 0.07, D - 0.2);
  flat(M.teal, W / 2 - 0.11, 0.135, -D / 4, 0.018, 0.07, D / 2 - 0.1);
  // Washable exterior skirtings stay inside the exact catalog footprint.
  flat(M.teal, 0, 0.145, -D / 2 + 0.007, W - 0.04, 0.085, 0.014);
  flat(M.teal, -W / 2 + 0.007, 0.145, 0, 0.014, 0.085, D - 0.04);
  flat(M.teal, W / 2 - 0.007, 0.145, -D / 4, 0.014, 0.085, D / 2 - 0.04);
  sticker(M.label, key, -W * 0.19, 1.19, -D / 2 + 0.009, 0.90, 0.225, '-z');
  const signX = key === 'speech' ? -0.66 : key === 'proton' ? 0.62 : 0.35;
  if (key === 'proton') sticker(M.label, key, -W / 2 + 0.106, 1.37, 0.30, 1.18, 0.295, '+x');
  else sticker(M.label, key, signX, 1.41, -D / 2 + 0.106, key === 'speech' ? 0.92 : 1.24, key === 'speech' ? 0.285 : 0.31);
  // Outlet plates, sockets and a small protective bumper at the open right edge.
  flat(M.white, -W / 2 + 0.113, 0.84, -0.45, 0.014, 0.12, 0.18);
  for (const dz of [-0.045, 0.045]) for (const dy of [-0.018, 0.018])
    flat(M.navy, -W / 2 + 0.122, 0.84 + dy, -0.45 + dz, 0.004, 0.014, 0.012);
  soft(M.teal, W / 2 - 0.05, 0.77, 0.009, 0.096, 0.10, 0.03, 0.009);
}

function pull(x, y, z, w = 0.18) {
  flat(M.steel, x - w / 2 + 0.012, y, z - 0.006, 0.023, 0.04, 0.024);
  flat(M.steel, x + w / 2 - 0.012, y, z - 0.006, 0.023, 0.04, 0.024);
  soft(M.steel, x, y, z + 0.007, w, 0.022, 0.022, 0.008);
}

function screw(x, y, z) {
  tube(M.steel, x, y, z, 0.013, 0.007, 'z', 8);
  flat(M.navy, x, y, z + 0.004, 0.016, 0.0028, 0.001);
}

function chart(x, y, z, key = 'chart', w = 0.26, h = 0.29) {
  soft(M.teal, x, y, z, w + 0.025, h + 0.03, 0.021, 0.009);
  sticker(M.label, key, x, y, z + 0.012, w, h);
}

function desk(x, z, w, wood = false) {
  soft(wood ? M.wood : M.cream, x, 0.765, z, w, 0.09, 0.68, 0.022);
  flat(M.teal, x, 0.725, z + 0.336, w - 0.08, 0.016, 0.012);
  for (const sx of [-1, 1]) {
    const lx = x + sx * (w / 2 - (w === 2.2 ? 0.22 : 0.15));
    soft(M.teal, lx, 0.40, z, 0.07, 0.64, 0.54, 0.013);
    soft(M.rubber, lx, 0.12, z, 0.09, 0.04, 0.54, 0.009);
    screw(lx, 0.685, z + 0.273);
  }
}

function ocular() {
  // Original 2.2 m bench, two teal panel legs and the upright polishing unit.
  desk(0, 0, 2.2);
  soft(M.teal, -0.35, 1.02, 0, 0.3, 0.40, 0.30, 0.027);
  soft(M.navy, -0.35, 1.05, 0.154, 0.23, 0.19, 0.018, 0.012);
  for (let i = 0; i < 3; i++) flat(M.navy, -0.197, 1.08 + i * 0.042, -0.015, 0.006, 0.013, 0.16);
  tube(M.brass, -0.35, 1.05, 0.17, 0.055, 0.014, 'z', 12);
  tube(M.mint, -0.35, 0.91, 0.17, 0.022, 0.015, 'z', 8);
  for (let i = 0; i < 3; i++) {
    const x = -0.5 + i * 0.5;
    tube(M.teal, x, 0.845, 0, 0.08, 0.035, 'y', 12);
    ball(M.white, x, 0.95, 0, 0.16, 1, 12, 7);
    tube(i === 1 ? M.brass : M.teal, x, 0.956, 0.151, 0.067, 0.016, 'z', 16);
    tube(M.navy, x, 0.956, 0.162, 0.027, 0.007, 'z', 10);
    ball(M.white, x - 0.018, 0.976, 0.168, 0.009, 1, 6, 3);
  }
  tube(M.brass, 0.3, 0.90, -0.014, 0.20, 0.16, 'y', 18);
  tube(M.butter, 0.3, 0.976, -0.014, 0.19, 0.012, 'y', 18);
  soft(M.cream, -0.70, 0.637, 0.14, 0.51, 0.15, 0.36, 0.012);
  soft(M.cream, 0.03, 0.637, 0.14, 0.86, 0.15, 0.36, 0.012);
  pull(-0.70, 0.64, 0.335); pull(0.03, 0.64, 0.335, 0.24);
  soft(M.steel, 0.82, 0.825, 0.015, 0.32, 0.025, 0.43, 0.015);
  sticker(M.label, 'eyes', 0.82, 0.84, 0.015, 0.29, 0.39, 'up');
  sticker(M.label, 'sterile', -0.72, 0.812, 0.23, 0.37, 0.12, 'up');
  for (let i = 0; i < 2; i++) {
    const p = soft(M.steel, 0.37 + i * 0.19, 0.819, 0.245, 0.018, 0.012, 0.14, 0.005);
    transform(p, { rotY: i ? -15 : 12, about: [0.37 + i * 0.19, 0.819, 0.245] });
  }
  chart(-0.93, 1.12, -1.384, 'chart', 0.32, 0.38);
}

function instrument(x = 0.828, z = -0.54, trauma = false) {
  soft(M.teal, x, 0.25, z, 1.4, 0.30, 1.1, 0.025);
  flat(M.rubber, x, 0.115, z, 1.30, 0.03, 1.02);
  // The original tall narrow equipment tower and adjacent circular-front console.
  soft(M.cream, x - 0.45, 0.95, z, 0.30, 1.1, 0.80, 0.023);
  soft(M.cream, x + 0.30, 0.725, z, 0.70, 0.65, 0.65, 0.035);
  sticker(M.label, 'vitals', x - 0.45, 1.27, z + 0.405, 0.23, 0.25);
  flat(M.navy, x - 0.45, 0.99, z + 0.407, 0.23, 0.09, 0.014);
  for (const [i, mat] of [M.mint, M.butter, trauma ? M.peach : M.sky].entries())
    tube(mat, x - 0.53 + i * 0.08, 0.99, z + 0.42, 0.023, 0.012, 'z', 8);
  for (let i = 0; i < 4; i++) flat(M.navy, x - 0.45, 0.55 + i * 0.052, z + 0.405, 0.19, 0.014, 0.008);
  // Solid blue insert: the game deliberately uses opaque glass.
  tube(M.sky, x + 0.30, 0.80, z + 0.353, 0.179, 0.014, 'z', 24);
  sticker(M.label, 'mirror', x + 0.30, 0.80, z + 0.362, 0.25, 0.25);
  tube(M.teal, x + 0.30, 0.80, z + 0.35, 0.22, 0.068, 'z', 24, 0.174);
  for (const [dx, dy] of [[-0.25, -0.22], [0.25, -0.22], [-0.25, 0.22], [0.25, 0.22]])
    screw(x + 0.30 + dx, 0.80 + dy, z + 0.331);
  sticker(M.label, trauma ? 'sterile' : 'clean', x + 0.30, 0.48, z + 0.332, 0.40, 0.10);
  flat(M.butter, x, 0.385, z + 0.555, 1.24, 0.027, 0.012);
  pull(x - 0.45, 0.85, z + 0.43, 0.16);
}

function proton() {
  // Three shelves and nine mint storage bins, at their original centres.
  for (const x of [-1.47, 0.03]) {
    soft(M.teal, x, 0.95, -0.48, 0.07, 1.70, 0.60, 0.012);
    soft(M.rubber, x, 0.12, -0.48, 0.095, 0.04, 0.61, 0.009);
    soft(M.teal, x, 1.785, -0.48, 0.07, 0.03, 0.60, 0.008);
  }
  for (let level = 0; level < 3; level++) {
    const shelf = 0.185 + 0.60 * level;
    soft(M.cream, -0.72, shelf, -0.48, 1.50, 0.07, 0.60, 0.012);
    for (let col = 0; col < 3; col++) {
      const x = -1.14 + col * 0.42, y = 0.41 + level * 0.60;
      soft(M.mint, x, y, -0.48, 0.33, 0.36, 0.315, 0.018);
      flat(M.teal, x, y + 0.165, -0.48, 0.34, 0.025, 0.33);
      soft(M.cream, x, y + 0.10, -0.313, 0.12, 0.032, 0.025, 0.009);
      sticker(M.label, ['bin1', 'bin2', 'bin3'][col], x, y - 0.035, -0.319, 0.17, 0.17);
    }
    sticker(M.label, 'sterile', -0.72, shelf, -0.175, 0.42, 0.058);
  }
  soft(M.mint, 0.72, 0.825, -0.69, 0.09, 1.45, 1.35, 0.018);
  soft(M.cream, 0.72, 1.54, -0.69, 0.11, 0.025, 1.35, 0.01);
  instrument();
  soft(M.teal, 1.296, 0.12, 0.30, 0.55, 0.04, 0.65, 0.015);
  sticker(M.label, 'step1', 1.296, 0.142, 0.30, 0.21, 0.24, 'up');
}

function bed(school = false) {
  soft(M.teal, -0.72, 0.45, -0.48, 0.75, 0.18, 1.45, 0.024);
  soft(M.fabric, -0.72, 0.615, -0.48, 0.68, 0.11, 1.32, 0.035);
  soft(M.fabric, -0.72, 0.725, -0.91, 0.56, 0.11, 0.32, 0.04);
  flat(M.cream, -0.72, 0.678, -0.91, 0.50, 0.012, 0.25);
  for (const x of [-1.048, -0.392]) flat(M.cream, x, 0.639, -0.48, 0.008, 0.009, 1.18);
  for (const z of [-1.035, -0.785]) flat(M.cream, -0.72, 0.781, z, 0.45, 0.003, 0.008);
  // A folded, woven cover with a visible hem and two stitched stripes.
  soft(school ? M.butter : M.sky, -0.72, 0.689, -0.17, 0.64, 0.035, 0.45, 0.012);
  for (const dz of [-0.17, 0.17]) flat(M.cream, -0.72, 0.708, -0.17 + dz, 0.58, 0.003, 0.015);
  for (const x of [-1.02, -0.42]) for (const z of [-1.08, 0.12]) {
    soft(M.teal, x, 0.265, z, 0.05, 0.25, 0.05, 0.008);
    tube(M.rubber, x, 0.145, z, 0.045, 0.045, 'x', 10);
    tube(M.steel, x + 0.025, 0.145, z, 0.018, 0.009, 'x', 8);
  }
  soft(M.teal, -0.72, 0.71, -1.17, 0.72, 0.25, 0.055, 0.018);
  sticker(M.label, 'bin1', -0.72, 0.73, -1.14, 0.12, 0.12);
  for (const z of [-0.86, -0.08]) {
    soft(M.steel, -1.09, 0.69, z, 0.022, 0.31, 0.022, 0.007);
    screw(-1.095, 0.515, z + 0.015);
  }
  tube(M.steel, -1.09, 0.845, -0.47, 0.017, 0.78, 'z', 10);
  chart(-0.72, 0.46, 0.253, 'chart', 0.23, 0.24);
}

function school() {
  bed(true);
  // Learning accessories sit on the original bed, rather than replacing it with classroom desks.
  soft(M.wood, -0.72, 0.765, -0.18, 0.63, 0.035, 0.36, 0.012);
  for (const x of [-0.98, -0.46]) soft(M.wood, x, 0.72, -0.18, 0.028, 0.08, 0.27, 0.007);
  soft(M.peach, -0.83, 0.798, -0.19, 0.24, 0.027, 0.27, 0.006);
  sticker(M.label, 'lesson', -0.83, 0.813, -0.19, 0.20, 0.23, 'up');
  flat(M.white, -0.58, 0.788, -0.19, 0.18, 0.007, 0.25);
  sticker(M.label, 'lesson', -0.58, 0.793, -0.19, 0.17, 0.23, 'up');
  tube(M.butter, -0.49, 0.801, -0.20, 0.008, 0.21, 'z', 6);
  chart(-0.81, 1.26, -1.383, 'lesson', 0.48, 0.50);
  // Small bedside book pocket, stitched tabs and a friendly corner badge.
  soft(M.peach, -0.343, 0.43, -0.45, 0.03, 0.20, 0.34, 0.008);
  flat(M.wood, -0.335, 0.55, -0.46, 0.035, 0.14, 0.20);
  for (const z of [-0.58, -0.32]) flat(M.cream, -0.323, 0.44, z, 0.002, 0.15, 0.01);
}

function rehab() {
  for (const x of [-1.1, 1.1]) {
    soft(M.teal, x, 1.30, 0, 0.15, 2.4, 0.15, 0.015);
    soft(M.rubber, x, 0.12, 0, 0.28, 0.04, 0.30, 0.012);
    soft(M.cream, x, 1.90, 0, 0.95, 1.20, 0.18, 0.025);
    sticker(M.label, 'mirror', x, 1.91, 0.093, 0.78, 0.99);
    // Mirrors have a serviceable back, not a second reflective front.
    for (const dx of [-0.22, 0.22]) soft(M.steel, x + dx, 1.90, -0.103, 0.055, 0.89, 0.025, 0.008);
    sticker(M.label, 'clean', x, 2.35, -0.118, 0.44, 0.17, '-z');
    sticker(M.label, 'rehab', x, 2.43, 0.094, 0.76, 0.10);
    for (let i = 0; i < 9; i++) flat(M.teal, x - 0.43, 1.46 + i * 0.10, 0.095, i % 2 ? 0.04 : 0.065, 0.009, 0.006);
    soft(M.steel, x, 0.78, 0.01, 0.19, 0.10, 0.19, 0.01);
    tube(M.brass, x, 0.78, 0.122, 0.037, 0.035, 'z', 12);
    screw(x, 1.33, 0.102);
  }
  for (const x of [-0.60, 0.60]) {
    for (const z of [-1, 1]) {
      tube(M.teal, x, 0.50, z, 0.04, 0.80, 'y', 12);
      soft(M.rubber, x, 0.12, z, 0.16, 0.04, 0.17, 0.012);
      tube(M.steel, x, 0.38, z, 0.049, 0.08, 'y', 12);
      screw(x, 0.39, z + 0.052);
    }
    tube(M.teal, x, 0.90, 0, 0.04, 2.0, 'z', 12);
    tube(M.mint, x, 0.90, 0.39, 0.047, 0.34, 'z', 12);
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.4 + i * 0.4;
    soft(M.brass, x, 0.20, 0.40, 0.3, 0.2, 0.3, 0.018);
    soft(M.butter, x, 0.302, 0.4, 0.26, 0.012, 0.26, 0.006);
    sticker(M.label, ['step1', 'step2', 'step3'][i], x, 0.309, 0.40, 0.19, 0.19, 'up');
    for (const z of [0.29, 0.51]) flat(M.cream, x, 0.31, z, 0.22, 0.003, 0.01);
  }
  for (const z of [-0.90, -0.50, -0.10, 0.85]) {
    sticker(M.label, 'footL', -0.15, 0.102, z, 0.115, 0.23, 'up');
    sticker(M.label, 'footR', 0.15, 0.102, z + 0.12, 0.115, 0.23, 'up');
  }
  chart(-0.92, 1.17, -1.383, 'exercise', 0.43, 0.43);
}

function speech() {
  desk(-0.544, -0.368, 1.50, true);
  soft(M.teal, -0.544, 1.12, -0.618, 0.70, 0.60, 0.06, 0.018);
  sticker(M.label, 'mirror', -0.544, 1.12, -0.585, 0.59, 0.48);
  for (let i = 0; i < 3; i++) {
    const x = -0.994 + i * 0.45;
    tube([M.mint, M.sky, M.peach][i], x, 0.94, -0.368, 0.09, 0.24, 'y', 14);
    tube(M.cream, x, 1.063, -0.368, 0.083, 0.018, 'y', 14);
    sticker(M.label, 'cup', x, 0.95, -0.277, 0.12, 0.10);
    tube(M.butter, x, 1.102, -0.368, 0.014, 0.07, 'y', 8);
  }
  soft(M.teal, 0.574, 0.12, -0.414, 1.50, 0.04, 1.20, 0.012);
  soft(M.mint, -0.176, 0.69, -0.414, 0.08, 1.18, 1.20, 0.018);
  soft(M.cream, 0.574, 0.69, -1.014, 1.50, 1.18, 0.08, 0.016);
  flat(M.teal, -0.176, 1.27, -0.414, 0.085, 0.018, 1.20);
  desk(0.574, -0.414, 0.90);
  soft(M.teal, 0.574, 1.045, -0.594, 0.75, 0.45, 0.08, 0.023);
  sticker(M.label, 'phonics', 0.574, 1.027, -0.551, 0.60, 0.31);
  tube(M.butter, 0.88, 0.875, -0.542, 0.014, 0.01, 'z', 8);
  soft(M.cream, 0.574, 0.675, -0.23, 0.57, 0.08, 0.34, 0.009);
  pull(0.574, 0.68, -0.048, 0.18);
  flat(M.white, 0.52, 0.816, -0.26, 0.32, 0.009, 0.24);
  sticker(M.label, 'phonics', 0.52, 0.822, -0.26, 0.30, 0.22, 'up');
  tube(M.peach, 0.86, 0.835, -0.24, 0.075, 0.03, 'y', 12);
  tube(M.navy, 0.86, 0.89, -0.24, 0.012, 0.10, 'y', 8);
  ball(M.navy, 0.86, 0.95, -0.24, 0.034, 1.25, 8, 5);
  soft(M.lilac, -0.75, 0.824, -0.14, 0.22, 0.025, 0.16, 0.006);
  sticker(M.label, 'phonics', -0.75, 0.838, -0.14, 0.20, 0.14, 'up');
  tube(M.butter, -1.09, 0.825, -0.18, 0.007, 0.20, 'x', 6);
  chart(0.60, 1.47, -1.041, 'clean', 0.42, 0.17);
}

function trauma() {
  bed(false); instrument(0.828, -0.54, true);
  // Preserve the large foreground slab and both crosswise elevated rails.
  soft(M.cream, 0, 0.41, 0.66, 2.20, 0.22, 1.20, 0.03);
  soft(M.fabric, 0, 0.55, 0.66, 2.12, 0.06, 1.10, 0.025);
  flat(M.peach, 0, 0.52, 1.263, 2.06, 0.034, 0.01);
  for (const x of [-0.95, 0.95]) {
    soft(M.teal, x, 0.225, 0.66, 0.05, 0.25, 0.90, 0.01);
    for (const z of [0.25, 1.07]) {
      tube(M.rubber, x, 0.143, z, 0.043, 0.05, 'x', 10);
      tube(M.steel, x + 0.026, 0.143, z, 0.018, 0.01, 'x', 8);
    }
  }
  for (const z of [0.11, 1.21]) {
    tube(M.teal, 0, 1.10, z, 0.035, 1.80, 'x', 14);
    for (const x of [-0.85, 0.85]) {
      tube(M.steel, x, 0.81, z, 0.019, 0.58, 'y', 10);
      screw(x, 0.61, z + 0.023);
    }
    tube(M.mint, 0, 1.10, z, 0.04, 0.43, 'x', 12);
  }
  for (const x of [-0.67, 0, 0.67]) {
    flat(M.teal, x, 0.40, 1.264, 0.61, 0.12, 0.008);
    soft(M.cream, x, 0.40, 1.272, 0.59, 0.10, 0.012, 0.005);
    pull(x, 0.40, 1.288, 0.19);
  }
  chart(0, 0.88, 1.236, 'chart', 0.22, 0.25);
  sticker(M.label, 'sterile', 0.74, 0.583, 0.67, 0.38, 0.20, 'up');
  chart(-0.90, 1.19, -1.383, 'vitals', 0.39, 0.39);
}

const MAKE = { '449': ['ocular', ocular], '195': ['proton', proton], '219': ['school', school],
  '216': ['rehab', rehab], '245': ['speech', speech], '182': ['trauma', trauma] };

export default async function make(row) {
  const code = row.short.match(/mf-(\d+)/)?.[1], entry = MAKE[code];
  if (!entry) throw new Error('Unknown prp008 healthcare module ' + row.short);
  room(row, entry[0]); entry[1]();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds bundle budget`);
  return { ...await bundleMaterials(), bake: { strength: 0.40, far: 0.27 } };
}
