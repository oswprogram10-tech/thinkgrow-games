// Marine facility props: original positions and silhouettes, with serviceable fittings and readable surfaces.
import { allParts, transform } from '../../kit.mjs';
import { M, marineMaterials } from './_bundle-prp030-materials.mjs';
import { rb, small, cyl, print, rod, torus, shell, plate, topBolt, faceBolt, base, foot, lifeRing } from './_bundle-prp030-geometry.mjs';

function walkway(cx, cz) {
  rb(M.cream, cx, 0.41, cz, 2.2, 0.22, 1.2, 0.025, 0.7);
  for (const x of [cx - 0.9, cx + 0.9]) {
    rb(M.teal, x, 0.19, cz, 0.15, 0.22, 0.9, 0.015);
    for (const z of [cz - 0.55, cz + 0.55]) {
      cyl(M.teal, x, 0.81, z, 0.026, 0.58, 'y', 8);
      small(M.steel, x, 0.532, z, 0.09, 0.023, 0.09);
      topBolt(x, 0.551, z, 0.018);
    }
  }
  for (const z of [cz - 0.55, cz + 0.55]) {
    cyl(M.teal, cx, 1.1, z, 0.035, 1.8, 'x', 12);
    cyl(M.teal, cx, 0.81, z, 0.018, 1.8, 'x', 8);
  }
  print('grate', cx, 0.522, cz, 1.69, 0.88, 'up');
  print('hazard', cx, 0.524, cz + 0.48, 1.70, 0.055, 'up');
  for (const dx of [-0.97, 0.97]) for (const dz of [-0.43, 0.43]) topBolt(cx + dx, 0.525, cz + dz, 0.016);
}

function lock(row) {
  base(row, 'lock');
  rb(M.deck, -1.2, 0.12, -0.45, 1.88, 0.08, 1.48, 0.025);
  rb(M.teal, -1.2, 0.31, -0.45, 1.70, 0.04, 1.30, 0.015);
  print('water', -1.2, 0.331, -0.45, 1.57, 1.16, 'up');
  for (const x of [-2.05, -0.35]) rb(M.cream, x, 0.315, -0.45, 0.12, 0.35, 1.3, 0.018);
  for (const z of [-1.1, 0.2]) rb(M.cream, -1.2, 0.315, z, 1.7, 0.35, 0.12, 0.018);
  for (const x of [-2.05, -0.35]) {
    rb(M.teal, x, 0.39, -0.45, 0.075, 0.49, 0.13, 0.012);
    for (const z of [-0.94, 0.04]) topBolt(x, 0.497, z);
  }
  for (const y of [0.29, 0.49]) rb(M.navy, -1.2, y, -0.45, 1.58, 0.035, 0.055, 0.008);
  for (const x of [-1.9, -1.62, -1.34, -1.06, -0.78, -0.50]) small(M.teal, x, 0.39, -0.45, 0.045, 0.20, 0.04);
  rb(M.teal, -1.2, 0.59, -0.45, 1.8, 0.08, 0.17, 0.018);
  for (const x of [-1.97, -0.43]) faceBolt(x, 0.59, -0.358, 0.02);
  cyl(M.steel, -0.35, 0.70, -0.45, 0.023, 0.25, 'y', 8);
  torus(M.butter, -0.35, 0.81, -0.41, 0.105, 0.018, 'z', 20, 5);
  rod(M.steel, [-0.45, 0.81, -0.41], [-0.25, 0.81, -0.41], 0.011, 6);
  rod(M.steel, [-0.35, 0.71, -0.41], [-0.35, 0.91, -0.41], 0.011, 6);
  plate('lock', -1.2, 0.34, 0.271, 1.08, 0.18);
  plate('check', -1.2, 0.33, -1.171, 0.34, 0.23, '-z');
  for (let i = 0; i < 6; i++) small(i % 2 ? M.butter : M.navy, -2.119, 0.20 + i * 0.04, -0.8, 0.014, 0.012, 0.13);
  walkway(1.1, -0.3);
  rb(M.teal, 0.45, 0.72, -0.33, 0.30, 0.40, 0.25, 0.025);
  print('control', 0.45, 0.75, -0.202, 0.25, 0.125);
  cyl(M.peach, 0.51, 0.63, -0.195, 0.026, 0.025, 'z', 10);
  rb(M.steel, 0.34, 0.67, -0.19, 0.018, 0.08, 0.018, 0.004);
  plate('check', 1.52, 0.407, 0.309, 0.34, 0.15);
  rod(M.steel, [-0.29, 0.47, -0.85], [0.05, 0.47, -0.85], 0.018, 8);
}

function dolphin(row) {
  base(row, 'dolphin');
  for (const x of [-1, 1]) for (const z of [-0.45, 0.55]) {
    cyl(M.deck, x, 0.64, z, 0.14, 1.12, 'y', 16);
    cyl(M.steel, x, 0.21, z, 0.156, 0.10, 'y', 16);
    cyl(M.teal, x, 1.08, z, 0.155, 0.09, 'y', 16);
    foot(x, z, 0.1, 0.36, 0.34);
  }
  rb(M.cream, 0, 1.297, 0.05, 2.4, 0.194, 1.4, 0.028, 0.7);
  for (const z of [-0.635, 0.735]) rb(M.cream, 0, 1.394, z, 2.34, 0.012, 0.03, 0.004);
  for (const x of [-1.185, 1.185]) rb(M.cream, x, 1.394, 0.05, 0.03, 0.012, 1.34, 0.004);
  print('grip', 0, 1.395, 0.05, 2.14, 1.13, 'up');
  small(M.navy, 0, 1.396, 0.05, 0.70, 0.001, 0.48);
  small(M.cream, 0, 1.397, 0.05, 0.66, 0.001, 0.44);
  small(M.navy, 0, 1.398, 0.05, 0.20, 0.001, 0.032);
  for (const x of [-0.27, 0.27]) for (const z of [-0.11, 0.21]) print('bolt', x, 1.398, z, 0.05, 0.05, 'up');
  for (const x of [-0.75, 0.75]) {
    rb(M.navy, x, 1.27, 0.766, 0.40, 0.16, 0.035, 0.014);
    torus(M.steel, x, 1.15, 0.81, 0.115, 0.023, 'z', 20, 6);
    for (const dx of [-0.14, 0.14]) faceBolt(x + dx, 1.27, 0.793);
    rb(M.rubber, x, 1.13, 0.721, 0.43, 0.10, 0.12, 0.018);
  }
  plate('dolphin', 0, 1.30, 0.763, 0.77, 0.16);
  // The original narrow gangway extends behind the four-pile cap.
  rb(M.teal, 0, 1.225, -1.05, 0.6, 0.15, 1.0, 0.018);
  print('grate', 0, 1.302, -1.04, 0.47, 0.91, 'up');
  for (const x of [-0.265, 0.265]) print('hazard', x, 1.303, -1.04, 0.045, 0.92, 'up');
  for (const x of [-0.21, 0.21]) for (const z of [-1.47, -0.64]) topBolt(x, 1.31, z, 0.014);
  cyl(M.steel, 0, 1.315, -0.69, 0.022, 0.66, 'x', 12);
  for (const x of [-1.19, 1.19]) {
    rb(M.rubber, x, 1.245, 0.05, 0.065, 0.17, 0.61, 0.018);
    for (const z of [-0.18, 0.28]) plate('bolt', x + Math.sign(x) * 0.035, 1.245, z, 0.06, 0.06, x > 0 ? '+x' : '-x', M.navy);
  }
  // A tidy hanging coil is tied through the left mooring ring.
  for (let i = 0; i < 3; i++) torus(M.rope, -0.75, 0.88, 0.85 + i * 0.025, 0.14 - i * 0.012, 0.014, 'z', 20, 5);
  rod(M.rope, [-0.78, 1.21, 0.84], [-0.84, 0.91, 0.88], 0.014, 8);
  for (const x of [-1.1, 1.1]) for (const z of [-0.54, 0.64]) print('bolt', x, 1.3955, z, 0.06, 0.06, 'up');
}

function supplyCrate(x, y, z, n) {
  rb(M.wood, x, y, z, 0.35, 0.34, 0.42, 0.018);
  small(M.seam, x, y + 0.11, z + 0.212, 0.325, 0.008, 0.004);
  rb(M.wood, x, y + 0.158, z, 0.36, 0.035, 0.43, 0.008);
  small(M.navy, x, y + 0.07, z + 0.216, 0.105, 0.028, 0.009);
  print('crate', x, y - 0.055, z + 0.218, 0.26, 0.13);
  print('crate', x, y - 0.055, z - 0.212, 0.23, 0.115, '-z');
  for (const dx of [-0.13, 0.13]) small(n % 2 ? M.butter : M.steel, x + dx, y - 0.01, z + 0.215, 0.018, 0.29, 0.008);
}

function depot(row) {
  base(row, 'depot');
  for (const x of [-1.95, -0.45]) for (const z of [-1.05, 0.15]) {
    rb(M.teal, x, 1.09, z, 0.09, 2.02, 0.09, 0.012);
    foot(x, z, 0.102, 0.19, 0.19);
  }
  rb(M.cream, -1.2, 2.16, -0.45, 1.65, 0.12, 1.35, 0.025, 0.7);
  for (const x of [-1.66, -1.20, -0.74]) small(M.teal, x, 2.16, -1.127, 0.012, 0.09, 0.004);
  small(M.teal, -1.2, 2.101, 0.211, 1.58, 0.05, 0.022);
  plate('depot', -1.2, 2.158, 0.236, 1.23, 0.102);
  for (const z of [-1.05, 0.15]) rod(M.cream, [-1.95, 0.20, z], [-0.45, 1.95, z], 0.025, 10);
  rb(M.teal, -1.2, 0.80, -0.45, 0.9, 0.4, 0.6, 0.018);
  for (const x of [-1.53, -0.87]) rb(M.navy, x, 0.35, -0.45, 0.10, 0.54, 0.43, 0.01);
  small(M.steel, -1.2, 1.012, -0.45, 0.95, 0.025, 0.66);
  rb(M.navy, -1.34, 0.78, -0.136, 0.36, 0.29, 0.025, 0.01);
  for (let i = 0; i < 3; i++) small(M.steel, -1.34, 0.71 + i * 0.055, -0.119, 0.21, 0.013, 0.012);
  print('dial', -0.97, 0.85, -0.128, 0.17, 0.17);
  rb(M.steel, -1.44, 0.82, -0.103, 0.018, 0.12, 0.022, 0.006);
  plate('check', -1.2, 0.8, -0.766, 0.30, 0.28, '-z', M.teal);
  for (const x of [-1.56, -0.84]) print('bolt', x, 0.83, -0.752, 0.048, 0.048, '-z');
  // An inspection buoy suspended directly over the original service machine.
  rod(M.steel, [-1.2, 2.10, -0.45], [-1.2, 1.78, -0.45], 0.012, 6);
  torus(M.steel, -1.2, 1.77, -0.45, 0.045, 0.012, 'z', 12, 5);
  cyl(M.butter, -1.2, 1.51, -0.45, 0.17, 0.36, 'y', 20);
  cyl(M.cream, -1.2, 1.53, -0.45, 0.174, 0.09, 'y', 20);
  cyl(M.butter, -1.2, 1.73, -0.45, 0.055, 0.08, 'y', 12);
  cyl(M.teal, -1.2, 1.305, -0.45, 0.09, 0.055, 'y', 12);
  for (const x of [0.35, 1.85]) {
    rb(M.teal, x, 0.94, -0.3, 0.07, 1.72, 0.6, 0.01);
    small(M.navy, x, 0.105, -0.3, 0.15, 0.05, 0.65);
  }
  for (let j = 0; j < 3; j++) {
    const sy = 0.185 + j * 0.6;
    rb(M.cream, 1.1, sy, -0.3, 1.5, 0.07, 0.6, 0.012);
    for (let i = 0; i < 3; i++) supplyCrate(0.68 + i * 0.42, 0.4 + j * 0.6, -0.3, i + j);
    for (const x of [0.35, 1.85]) faceBolt(x, sy, 0.011, 0.018);
  }
  rod(M.steel, [0.38, 0.25, -0.61], [1.82, 1.72, -0.61], 0.018, 8);
  plate('check', 1.90, 1.55, -0.3, 0.42, 0.30, '+x');
  walkway(0, 0.69);
  plate('depot', 0, 0.41, 1.304, 0.98, 0.16);
  // Bench tools, a spooled line and a small parts tray stay inside the two original rails.
  rb(M.teal, 0.46, 0.55, 0.64, 0.52, 0.05, 0.32, 0.009);
  for (const x of [0.32, 0.47, 0.62]) small(M.butter, x, 0.589, 0.64, 0.055, 0.035, 0.09);
  cyl(M.butter, -0.52, 0.58, 0.67, 0.135, 0.11, 'y', 16);
  cyl(M.cream, -0.52, 0.53, 0.67, 0.155, 0.022, 'y', 16);
  cyl(M.cream, -0.52, 0.64, 0.67, 0.155, 0.022, 'y', 16);
  print('rope', -0.52, 0.652, 0.67, 0.23, 0.23, 'up');
  rod(M.steel, [-0.15, 0.538, 0.55], [0.05, 0.538, 0.72], 0.017, 8);
}

function collector(row) {
  base(row, 'bin');
  shell(M.teal, 0, 0.525, 0, 0.65, 0.59, 0.85, 32);
  cyl(M.navy, 0, 0.19, 0, 0.59, 0.08, 'y', 32);
  cyl(M.mint, 0, 0.69, 0, 0.576, 0.018, 'y', 32);
  torus(M.steel, 0, 0.84, 0, 0.579, 0.014, 'y', 32, 5);
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2;
    rod(M.steel, [Math.sin(a) * 0.578, 0.70, Math.cos(a) * 0.578], [Math.sin(a) * 0.578, 0.94, Math.cos(a) * 0.578], 0.008, 6, false);
  }
  torus(M.cream, 0, 0.98, 0, 0.65, 0.045, 'y', 32, 8);
  torus(M.steel, 0, 0.88, 0, 0.65, 0.016, 'y', 32, 5);
  torus(M.navy, 0, 0.145, 0, 0.65, 0.024, 'y', 32, 5);
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, x = Math.sin(a) * 0.651, z = Math.cos(a) * 0.651;
    const p = rb(M.navy, x, 0.795, z, 0.075, 0.12, 0.012, 0.005);
    transform(p, { rotY: i * 36, about: [x, 0.795, z] });
  }
  for (const x of [-0.46, 0.46]) {
    rod(M.steel, [x, 0.85, -0.31], [x, 1.08, -0.31], 0.016, 8);
    rod(M.steel, [x, 1.08, -0.31], [x, 1.08, 0.31], 0.016, 8);
    rod(M.steel, [x, 1.08, 0.31], [x, 0.85, 0.31], 0.016, 8);
  }
  plate('bin', 0, 0.57, 0.655, 0.77, 0.20, '+z', M.teal);
  plate('check', 0, 0.52, -0.655, 0.35, 0.30, '-z', M.teal);
  for (const x of [-0.22, 0.22]) print('bolt', x, 0.52, -0.624, 0.06, 0.06, '-z');
  for (const x of [-0.29, 0.29]) faceBolt(x, 0.39, 0.599, 0.018);
  cyl(M.teal, 1.2, 0.85, 0, 0.09, 0.9, 'y', 16);
  rod(M.teal, [0.55, 0.35, 0], [1.2, 0.35, 0], 0.075, 12);
  rb(M.teal, 1.2, 0.40, 0, 0.21, 0.16, 0.25, 0.022);
  foot(1.2, 0, 0.105, 0.32, 0.32);
  print('dial', 1.2, 0.73, 0.095, 0.115, 0.115);
  cyl(M.steel, 1.2, 1.19, 0, 0.102, 0.035, 'y', 16);
  rod(M.rubber, [1.15, 1.18, -0.05], [0.85, 1.18, -0.13], 0.018, 8);
  rod(M.rubber, [0.85, 1.18, -0.13], [0.64, 0.92, -0.13], 0.018, 8);
  // A few clean, recognizable collected items make the purpose readable through the open basket.
  cyl(M.butter, -0.12, 0.75, 0.03, 0.053, 0.23, 'x', 12);
  cyl(M.cream, 0.025, 0.75, 0.03, 0.035, 0.05, 'x', 10);
  const paper = rb(M.cream, 0.16, 0.72, -0.17, 0.20, 0.018, 0.13, 0.006);
  transform(paper, { rotY: 22, about: [0.16, 0.72, -0.17] });
  rb(M.peach, -0.21, 0.721, 0.21, 0.16, 0.025, 0.09, 0.008);
}

function tide(row) {
  base(row, 'tide');
  cyl(M.cream, -0.4, 0.88, 0, 0.35, 1.6, 'y', 24);
  cyl(M.steel, -0.4, 0.12, 0, 0.43, 0.07, 'y', 24);
  for (let i = 0; i < 8; i++) topBolt(-0.4 + Math.sin(i * Math.PI / 4) * 0.385, 0.162, Math.cos(i * Math.PI / 4) * 0.385, 0.02);
  for (const y of [0.27, 1.52]) torus(M.steel, -0.4, y, 0, 0.352, 0.018, 'y', 24, 5);
  rb(M.navy, -0.4, 0.91, 0.344, 0.19, 1.06, 0.026, 0.015);
  print('window', -0.4, 0.91, 0.359, 0.145, 0.99);
  rb(M.teal, -0.4, 0.88, -0.348, 0.30, 0.43, 0.026, 0.016);
  print('check', -0.4, 0.89, -0.364, 0.24, 0.34, '-z');
  for (const y of [0.43, 1.40]) faceBolt(-0.4, y, 0.368, 0.017);
  cyl(M.cream, -0.4, 1.675, 0, 0.37, 0.08, 'y', 24);
  rb(M.teal, -0.4, 1.85, 0, 0.8, 0.3, 0.6, 0.024);
  plate('tide', -0.4, 1.88, 0.313, 0.64, 0.16, '+z', M.teal);
  rb(M.steel, -0.71, 1.82, 0.322, 0.016, 0.10, 0.025, 0.005);
  rb(M.steel, -0.11, 1.82, 0.322, 0.015, 0.09, 0.027, 0.005);
  for (const y of [1.77, 1.84, 1.91]) small(M.navy, -0.4, y, -0.304, 0.43, 0.018, 0.012);
  rb(M.steel, -0.4, 2.008, 0, 0.66, 0.016, 0.44, 0.008);
  print('solar', -0.4, 2.018, 0, 0.61, 0.39, 'up');
  rb(M.teal, 0.5, 1.28, 0, 0.10, 2.4, 0.15, 0.012);
  foot(0.5, 0, 0.10, 0.25, 0.28);
  rb(M.cream, 0.625, 1.26, 0.109, 0.19, 2.22, 0.025, 0.009);
  for (let i = 0; i < 12; i++) {
    const y = 0.215 + i * (2.1 / 11);
    small(M.butter, 0.60, y, 0.134, 0.20, 0.03, 0.04);
    if (i < 11) small(M.navy, 0.581, y + 2.1 / 22, 0.125, 0.086, 0.012, 0.018);
  }
  for (let i = 0; i < 5; i++) print('n' + i, 0.644, 0.29 + i * 0.47, 0.156, 0.13, 0.052);
  for (const y of [0.53, 1.53]) {
    rod(M.steel, [-0.07, y, 0], [0.5, y, 0], 0.025, 8);
    small(M.navy, 0.5, y, 0.025, 0.13, 0.09, 0.20);
  }
  rod(M.rubber, [-0.20, 1.73, -0.25], [0.47, 1.62, -0.12], 0.012, 8);
  rod(M.rubber, [0.47, 1.62, -0.12], [0.47, 0.55, -0.12], 0.012, 8);
  for (const y of [0.8, 1.3]) small(M.steel, 0.48, y, -0.111, 0.10, 0.022, 0.028);
  small(M.butter, 0.5, 2.44, 0.082, 0.075, 0.025, 0.012);
}

function tower(row) {
  base(row, 'tower');
  for (const x of [-1, 1]) for (const z of [-1.35, -0.05]) {
    rb(M.teal, x, 1.44, z, 0.09, 2.72, 0.09, 0.012);
    foot(x, z, 0.102, 0.19, 0.19);
    for (const y of [0.27, 2.60]) small(M.steel, x, y, z + 0.052, 0.13, 0.09, 0.018);
  }
  for (const z of [-1.35, -0.05]) rod(M.cream, [-1, 0.2, z], [1, 2.65, z], 0.025, 10);
  rb(M.cream, 0, 2.86, -0.7, 2.15, 0.12, 1.45, 0.025, 0.7);
  print('grip', -0.58, 2.922, -0.92, 0.67, 0.54, 'up');
  rb(M.cream, 0.5, 2.875, -0.1, 1.2, 0.15, 1.3, 0.022);
  print('grip', 0.5, 2.952, -0.1, 1.05, 1.16, 'up');
  print('arrow', 0.5, 2.954, 0.23, 0.31, 0.28, 'up');
  print('hazard', 0.5, 2.955, 0.497, 1.10, 0.065, 'up');
  plate('tower', 0.5, 2.866, 0.561, 1.06, 0.14, '+z', M.teal);
  for (let i = 0; i < 10; i++) {
    const y = 0.15 + i * 0.28, z = 0.80 - i * 0.13;
    rb(M.cream, -0.55, y, z, 0.8, 0.30, 0.16, 0.015);
    print('grip', -0.55, y + 0.151, z - 0.008, 0.68, 0.105, 'up');
    small(M.butter, -0.55, y + 0.147, z + 0.063, 0.77, 0.012, 0.025);
    if (i % 3 === 0) print('n' + Math.floor(i / 3), -0.55, y + 0.015, z + 0.082, 0.18, 0.052);
  }
  // The two original sloping rails define the catalog height. The round end profile is included in the fit.
  let top = row.h - 0.0134164;
  for (let i = 0; i < 8; i++) top = row.h - 0.03 * 1.4 / Math.hypot(top - 0.6, 1.4);
  for (const x of [-0.95, -0.15]) {
    rod(M.teal, [x, 0.6, 0.9], [x, top, -0.5], 0.03, 12);
    rod(M.teal, [x, 0.19, 0.82], [x, 2.78, -0.38], 0.026, 10);
    for (const i of [1, 4, 7]) {
      const z = 0.8 - i * 0.13, sy = 0.30 + i * 0.28, ry = 0.6 + (0.9 - z) / 1.4 * (top - 0.6);
      rod(M.teal, [x, sy, z], [x, ry, z], 0.018, 8);
    }
  }
  // Low protective rails follow the rear and right edge, leaving the original front jumping opening clear.
  for (const [x, z] of [[-1, -1.32], [0, -1.32], [1, -1.32], [1, -0.74]]) rod(M.teal, [x, 2.92, z], [x, 3.32, z], 0.02, 8);
  rod(M.teal, [-1, 3.32, -1.32], [1, 3.32, -1.32], 0.025, 12);
  rod(M.teal, [1, 3.32, -1.32], [1, 3.32, -0.74], 0.025, 12);
  rod(M.teal, [-1, 3.10, -1.32], [1, 3.10, -1.32], 0.016, 8);
  small(M.teal, 0, 2.96, -1.34, 2.05, 0.06, 0.025);
  lifeRing(1.0, 1.85, 0.06, 0.19, 'z');
  rod(M.rope, [1.00, 1.65, 0.08], [1.06, 1.51, 0.11], 0.012, 8);
  for (let i = 0; i < 3; i++) torus(M.rope, 1.03, 1.46, 0.09 + i * 0.018, 0.072 - i * 0.008, 0.010, 'z', 16, 5);
  small(M.steel, 1.0, 2.13, 0.015, 0.09, 0.05, 0.12);
  plate('rescue', 1, 1.18, 0.017, 0.19, 0.19, '+z', M.teal);
  plate('check', 1.052, 2.30, -0.90, 0.34, 0.26, '+x');
}

const MAKERS = { 'fac-mf-161-v1': lock, 'fac-mf-168-v1': dolphin, 'fac-mf-167-v1': depot, 'fac-mf-538-v1': collector, 'fac-mf-534-v1': tide, 'fac-mf-527-v1': tower };

export default async function make(row) {
  const makeModel = MAKERS[row.short];
  if (!makeModel) throw new Error('Unexpected marine asset: ' + row.short);
  makeModel(row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds the 10,000-point budget`);
  return { ...await marineMaterials(), bake: { far: 0.30, strength: 0.40 } };
}
