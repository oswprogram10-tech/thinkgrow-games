// Transport facilities: preserve the original plan, equipment orientation and exact 5 x 3 m pads.
import { M, surfaces } from './_bundle-prp018-materials.mjs';
import { rb, flat, cyl, rod, beam, print, plaque, bolt, ring, pad, deck, handle } from './_bundle-prp018-geometry.mjs';

function store() {
  for (const x of [-1.1, 1.1]) {
    rb(M.cream, x, 0.8, 0, 0.3, 1.6, 2, 0.035, { seg: 2, res: 0.7 });
    rb(M.sand, x, 1.574, 0, 0.305, 0.05, 2, 0.012);
    for (const y of [0.46, 0.94]) flat(M.sand, x, y, 1.001, 0.27, 0.009, 0.003);
    for (const z of [-0.72, 0.72]) bolt(x, 1.603, z, 'up', 0.021);
  }
  rb(M.teal, 0, 0.725, 0, 1.5, 1.25, 1.2, 0.055, { seg: 2, res: 0.75 });
  rb(M.navy, 0, 0.164, 0.02, 1.49, 0.13, 1.19, 0.018);
  rb(M.rubber, 0, 0.745, 0.608, 1.32, 1.06, 0.024, 0.034);
  rb(M.teal, 0, 0.745, 0.629, 1.26, 1, 0.035, 0.027);
  plaque('store', -0.06, 1.065, 0.654, 0.9, 0.225);
  handle(0.4, 0.65, 0.652, 0.24, true);
  cyl(M.metal, 0.4, 0.43, 0.66, 0.043, 0.018, 'z');
  flat(M.navy, 0.4, 0.43, 0.67, 0.006, 0.025, 0.003);
  for (const y of [0.39, 0.95]) rb(M.metal, -0.61, y, 0.659, 0.065, 0.13, 0.04, 0.009);
  print('locked', -0.23, 0.7, 0.65, 0.42, 0.21);
  print('hazard', 0, 0.258, 0.652, 1.16, 0.065);
  rb(M.teal, 0, 0.77, -0.608, 1.17, 0.89, 0.025, 0.023);
  print('checked', 0, 0.96, -0.624, 0.48, 0.24, '-z');
  for (let i = 0; i < 4; i++) rb(M.navy, 0, 0.43 + i * 0.058, -0.625, 0.63, 0.019, 0.012, 0.005);
  for (const x of [-0.52, 0.52]) for (const y of [0.39, 1.13]) bolt(x, y, -0.629, '-z', 0.014);
  for (const x of [-1.1, 1.1]) print('hazard', x, 0.45, 1.006, 0.22, 0.11);
  print('keepout', 0, 0.084, 1.21, 0.68, 0.34, 'up');
}

function recovery() {
  rb(M.paving, 0, 0.11, 0, 3.98, 0.06, 2.18, 0.017);
  rb(M.teal, 0, 0.16, 0, 3.8, 0.04, 2, 0.012);
  for (const x of [-1.9, 1.9]) rb(M.cream, x, 0.315, 0, 0.12, 0.35, 2, 0.02);
  for (const z of [-1, 1]) rb(M.cream, 0, 0.315, z, 3.8, 0.35, 0.12, 0.02);
  for (const x of [-1.5, -1.125, -0.75, -0.375, 0, 0.375, 0.75, 1.125, 1.5]) {
    rb(M.navy, x, 0.32, 0, 0.06, 0.04, 1.8, 0.011);
    for (const z of [-0.83, 0.83]) flat(M.metal, x, 0.343, z, 0.063, 0.005, 0.11);
  }
  for (const z of [-0.53, 0.53]) rb(M.metal, 0, 0.288, z, 3.22, 0.024, 0.035, 0.008);
  for (const x of [-1.72, 1.72]) for (const z of [-1, 1]) bolt(x, 0.493, z, 'up', 0.022);
  plaque('water', 0, 0.33, 1.065, 1.15, 0.225);
  print('hazard', -1.04, 0.492, 1, 0.85, 0.09, 'up');
  print('hazard', 1.04, 0.492, 1, 0.85, 0.09, 'up');
  print('flow', 0.4, 0.183, 0.4, 0.72, 0.16, 'up');
  for (const x of [-1.7, 1.7]) {
    flat(M.mint, x, 0.183, -0.24, 0.042, 0.002, 0.42);
    flat(M.mint, x + 0.08, 0.183, 0.37, 0.022, 0.002, 0.24);
  }
  // Return elbow, brass union and removable basket hatch stay below the original 49 cm curb.
  rod(M.teal, [1.74, 0.245, -0.72], [1.74, 0.245, -0.34], 0.045);
  rod(M.teal, [1.74, 0.245, -0.34], [1.51, 0.245, -0.34], 0.045);
  cyl(M.brass, 1.59, 0.245, -0.34, 0.061, 0.055, 'x');
  rb(M.metal, -2.15, 0.115, -0.72, 0.36, 0.055, 0.46, 0.015);
  for (let i = 0; i < 4; i++) flat(M.navy, -2.15, 0.144, -0.87 + i * 0.1, 0.25, 0.002, 0.027);
  ring(M.metal, -0.67, 0.346, -0.05, 0.055, 0.012, 'y', 12);
  ring(M.metal, 0.67, 0.346, -0.05, 0.055, 0.012, 'y', 12);
  print('checked', 0, 0.33, -1.064, 0.52, 0.22, '-z');
}

function cableStation() {
  rb(M.teal, -1.2, 0.24, -0.45, 1.4, 0.32, 1.1, 0.025);
  rb(M.cream, -1.65, 0.95, -0.45, 0.3, 1.1, 0.8, 0.028, { seg: 2 });
  rb(M.cream, -0.9, 0.725, -0.45, 0.7, 0.65, 0.65, 0.035, { seg: 2 });
  ring(M.navy, -0.9, 0.8, -0.1, 0.195, 0.025);
  cyl(M.metal, -0.9, 0.8, -0.097, 0.12, 0.035, 'z');
  cyl(M.brass, -0.9, 0.8, -0.067, 0.045, 0.035, 'z');
  rod(M.metal, [-0.9, 0.8, -0.042], [-0.77, 0.68, -0.042], 0.018);
  rod(M.rubber, [-0.77, 0.68, -0.042], [-0.77, 0.68, 0.04], 0.028);
  plaque('cable', -1.65, 1.27, -0.043, 0.25, 0.25);
  print('checked', -0.9, 0.725, -0.778, 0.36, 0.18, '-z');
  deck(1.1, -0.3, 'safety');
  rb(M.teal, 0, 0.64, 0.69, 1.2, 1.12, 0.8, 0.035, { seg: 2, res: 0.8 });
  for (const x of [-0.4, 0, 0.4]) {
    cyl(M.cream, x, 1.4, 0.69, 0.1, 0.4, 'y', { seg: 12, bevel: 0.01 });
    cyl(M.brass, x, 1.23, 0.69, 0.113, 0.045, 'y');
    cyl(M.metal, x, 1.55, 0.69, 0.103, 0.025, 'y');
    flat(M.navy, x, 1.602, 0.69, 0.075, 0.002, 0.012);
  }
  for (const y of [0.27, 0.52, 0.77, 0.97]) rb(M.cream, 0, y, 1.11, 1.1, 0.04, 0.08, 0.012);
  for (const x of [-0.49, 0.49]) for (const y of [0.27, 0.97]) bolt(x, y, 1.157, '+z', 0.014);
  print('hydraulic', 0, 1.09, 1.096, 0.32, 0.15);
  rod(M.navy, [0.5, 0.7, 0.69], [0.9, 0.7, 0.69], 0.06);
  rod(M.navy, [0.9, 0.7, 0.69], [0.9, 0.15, 1.19], 0.06);
  cyl(M.brass, 0.61, 0.7, 0.69, 0.07, 0.07, 'x');
  plaque('gauge', 0.609, 0.98, 0.68, 0.15, 0.15, '+x');
  handle(-0.37, 0.67, -0.14, 0.16, true);
}

function towingStation() {
  rb(M.teal, -1.2, 0.09, -0.45, 1.5, 0.02, 1.2, 0.008);
  rb(M.mint, -1.95, 0.68, -0.45, 0.08, 1.2, 1.2, 0.018, { seg: 2 });
  rb(M.cream, -1.2, 0.68, -1.05, 1.5, 1.2, 0.08, 0.018, { seg: 2 });
  for (const x of [-1.89, -0.52]) rb(M.teal, x, 0.68, -1.001, 0.025, 1.15, 0.025, 0.005);
  rb(M.cream, -1.2, 0.765, -0.45, 0.9, 0.09, 0.68, 0.023, { seg: 2 });
  for (const x of [-1.56, -0.84]) {
    rb(M.teal, x, 0.405, -0.45, 0.07, 0.63, 0.54, 0.012);
    rb(M.rubber, x, 0.105, -0.45, 0.088, 0.04, 0.55, 0.01);
  }
  rb(M.navy, -1.2, 1.045, -0.63, 0.75, 0.45, 0.08, 0.025, { seg: 2 });
  rb(M.sky, -1.2, 1.02, -0.577, 0.6, 0.3, 0.025, 0.008);
  print('screen', -1.2, 1.02, -0.562, 0.59, 0.29);
  rb(M.teal, -1.2, 0.835, -0.65, 0.06, 0.05, 0.05, 0.009);
  rb(M.metal, -1.16, 0.825, -0.25, 0.54, 0.025, 0.18, 0.009);
  print('keys', -1.16, 0.84, -0.25, 0.52, 0.16, 'up');
  rb(M.navy, -1.52, 0.853, -0.46, 0.13, 0.075, 0.23, 0.015);
  rb(M.teal, -1.52, 0.906, -0.46, 0.17, 0.04, 0.07, 0.013);
  cyl(M.brass, -0.87, 0.862, -0.65, 0.04, 0.095);
  rod(M.navy, [-0.886, 0.88, -0.65], [-0.895, 0.997, -0.65], 0.007, 6);
  rod(M.clay, [-0.858, 0.88, -0.65], [-0.85, 0.973, -0.64], 0.007, 6);
  plaque('tow', -1.2, 0.91, -1.098, 1.05, 0.26, '-z');
  print('safety', -1.998, 0.97, -0.45, 0.5, 0.25, '-x');
  print('checked', -1.2, 0.755, -0.1, 0.34, 0.07);
  deck(1.1, -0.3, 'tow');
  // A folded towing strap and a closed service box on the original waiting platform.
  rb(M.teal, 1.73, 0.63, -0.53, 0.33, 0.21, 0.3, 0.022);
  rb(M.metal, 1.73, 0.735, -0.53, 0.35, 0.035, 0.32, 0.01);
  handle(1.73, 0.65, -0.371, 0.12);
  rb(M.butter, 1.17, 0.555, -0.5, 0.34, 0.06, 0.19, 0.018);
  for (const x of [1.07, 1.27]) flat(M.navy, x, 0.589, -0.5, 0.023, 0.005, 0.18);
  ring(M.metal, 0.99, 0.55, -0.5, 0.054, 0.012, 'y', 12);
}

function bogieLift() {
  deck(-1.2, -0.45, 'checked');
  for (const x of [0.45, 1.75]) for (const z of [-0.8, 0.2]) {
    rb(M.teal, x, 1.2, z, 0.09, 2.4, 0.09, 0.018, { seg: 2 });
    rb(M.metal, x, 0.113, z, 0.24, 0.065, 0.23, 0.014);
    for (const dx of [-0.08, 0.08]) bolt(x + dx, 0.15, z, 'up', 0.016);
    rb(M.butter, x, 0.42, z + 0.052, 0.09, 0.13, 0.015, 0.005);
  }
  rb(M.cream, 1.1, 2.46, -0.3, 1.45, 0.12, 1.15, 0.024, { seg: 2 });
  for (const z of [-0.8, 0.2]) {
    rod(M.cream, [0.45, 0.2, z], [1.75, 2.25, z], 0.025);
    rb(M.teal, 1.1, 2.37, z, 1.3, 0.065, 0.075, 0.012);
    for (const x of [0.49, 1.71]) bolt(x, 2.37, z + 0.046, '+z', 0.016);
  }
  rb(M.cream, 1.1, 0.49, -0.3, 1.1, 0.18, 0.9, 0.024);
  rb(M.navy, 1.1, 0.405, -0.3, 1.02, 0.03, 0.82, 0.008);
  print('hazard', 1.1, 0.583, 0.04, 0.95, 0.09, 'up');
  cyl(M.teal, 0.6, 1.15, -0.7, 0.06, 2.3);
  cyl(M.metal, 0.6, 1.47, -0.7, 0.043, 1.45);
  cyl(M.brass, 0.6, 0.8, -0.7, 0.08, 0.06);
  rb(M.teal, 1.1, 2.24, -0.55, 0.38, 0.24, 0.25, 0.023);
  cyl(M.metal, 1.1, 2.15, -0.37, 0.105, 0.065, 'z');
  rod(M.navy, [1.1, 2.14, -0.37], [1.1, 1.68, -0.37], 0.014);
  ring(M.brass, 1.1, 1.61, -0.37, 0.065, 0.015, 'z', 12);
  plaque('lift', 1.1, 2.255, 0.26, 0.95, 0.235);
  rb(M.cream, 1.82, 0.93, 0.2, 0.19, 0.3, 0.15, 0.018);
  cyl(M.clay, 1.82, 0.985, 0.286, 0.033, 0.025, 'z');
  cyl(M.mint, 1.82, 0.886, 0.286, 0.025, 0.025, 'z');
  print('hydraulic', 1.82, 0.79, 0.283, 0.16, 0.08);
}

function laneGantry() {
  for (const x of [-1.8, 1.8]) {
    rb(M.cream, x, 1.3, 0, 0.15, 2.6, 0.15, 0.024, { seg: 2 });
    rb(M.metal, x, 0.115, 0, 0.34, 0.07, 0.36, 0.017);
    rb(M.teal, x, 0.3, 0, 0.175, 0.34, 0.175, 0.018);
    for (const dx of [-0.105, 0.105]) for (const z of [-0.12, 0.12]) bolt(x + dx, 0.157, z, 'up', 0.015);
    print('hazard', x, 0.55, 0.079, 0.135, 0.12);
  }
  rb(M.teal, 0, 2.7, 0, 3.9, 0.2, 0.2, 0.025, { seg: 2 });
  print('lane', 0, 2.7, 0.103, 0.78, 0.17);
  for (const [i, x] of [-0.8, 0.8].entries()) {
    rb(M.teal, x, 2.3, 0, 0.7, 0.5, 0.15, 0.028, { seg: 2 });
    rb(M.navy, x, 2.3, 0.083, 0.615, 0.414, 0.024, 0.019);
    rb(M.teal, x, 2.574, 0.075, 0.76, 0.034, 0.27, 0.011);
    rb(M.metal, x, 2.575, -0.008, 0.075, 0.05, 0.07, 0.01);
    beam(M.ivory, [x - 0.2, 2.15, 0.111], [x, 2.3, 0.111], 0.047, 0.04);
    beam(M.ivory, [x, 2.3, 0.111], [x + 0.2, 2.15, 0.111], 0.047, 0.04);
    for (const dx of [-0.27, 0.27]) bolt(x + dx, 2.46, 0.102, '+z', 0.012);
    rb(M.teal, x, 2.3, -0.088, 0.57, 0.36, 0.025, 0.013);
    print(i ? 'two' : 'one', x, 2.36, -0.103, 0.22, 0.11, '-z');
    for (const dx of [-0.24, 0.24]) rb(M.metal, x + dx, 2.3, -0.11, 0.025, 0.095, 0.018, 0.005);
  }
  rod(M.navy, [-0.8, 2.5, -0.135], [-0.8, 2.66, -0.135], 0.014);
  rod(M.navy, [0.8, 2.5, -0.135], [0.8, 2.66, -0.135], 0.014);
  rod(M.navy, [-0.8, 2.66, -0.135], [1.8, 2.66, -0.135], 0.014);
  rod(M.navy, [1.8, 0.43, -0.135], [1.8, 2.66, -0.135], 0.014);
  rb(M.cream, 1.8, 0.9, -0.145, 0.22, 0.34, 0.1, 0.017);
  print('earth', 1.8, 0.9, -0.198, 0.17, 0.085, '-z');
  for (const x of [-0.8, 0.8]) print('arrow', x, 0.084, 0.88, 0.3, 0.44, 'up');
}

export default async function make(row) {
  pad(row);
  const makers = { 'fac-mf-502-v1': store, 'fac-mf-506-v1': recovery, 'fac-mf-375-v1': cableStation, 'fac-mf-376-v1': towingStation, 'fac-mf-352-v1': bogieLift, 'fac-mf-511-v1': laneGantry };
  const build = makers[row.short];
  if (!build) throw new Error('Unknown prp018 transport facility: ' + row.short);
  build();
  return { ...await surfaces(), bake: { strength: 0.48, far: Math.min(0.42, Math.max(0.2, row.h * 0.16)) } };
}
