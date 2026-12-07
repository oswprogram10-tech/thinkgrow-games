// The original six installations retain their front (+z), footprints and equipment positions.
import { decal, transform } from '../../kit.mjs';
import { M, materials, sharedTextures } from './_bundle-prp022-look.mjs';
import { rb, small, cy, print, screw, rod, pull, ring, foundation } from './_bundle-prp022-geom.mjs';

function power(row) {
  foundation(row, 'power');
  // Original right-rear cabinet and its four pale cooling ribs.
  rb(M.teal, 1.2, 0.64, -0.7, 1.2, 1.12, 0.8, 0.028, { seg: 2, res: 0.42 });
  rb(M.navy, 1.2, 0.64, -0.291, 1.11, 1.025, 0.022, 0.018);
  rb(M.teal, 1.2, 0.64, -0.272, 1.075, 0.99, 0.028, 0.014);
  for (const y of [0.27, 0.52, 0.77, 0.97]) rb(M.ivory, 1.2, y, -0.238, 1.1, 0.04, 0.072, 0.013);
  print('power', 1.18, 1.1, -0.251, 0.68, 0.17);
  for (const y of [0.4, 0.86]) rb(M.steel, 0.675, y, -0.229, 0.038, 0.1, 0.036, 0.01);
  rb(M.navy, 1.66, 0.61, -0.218, 0.065, 0.19, 0.04, 0.02);
  rb(M.steel, 1.66, 0.63, -0.185, 0.026, 0.13, 0.03, 0.009);
  cy(M.brass, 1.66, 0.505, -0.19, 0.018, 0.014, 'z', { seg: 8 });
  for (const x of [0.72, 1.68]) for (const y of [0.19, 1.06]) screw(x, y, -0.244);
  for (const [x, color] of [[0.99, M.mint], [1.2, M.butter], [1.41, M.mint]]) {
    cy(M.rubber, x, 0.395, -0.249, 0.032, 0.014, 'z', { seg: 10 });
    cy(color, x, 0.395, -0.237, 0.022, 0.016, 'z', { seg: 10 });
  }
  print('safety', 1.803, 0.96, -0.7, 0.57, 0.1425, '+x');
  // Three insulated terminals, at exactly the original 1.6 m top.
  for (const x of [0.8, 1.2, 1.6]) {
    cy(M.steel, x, 1.22, -0.7, 0.115, 0.04, 'y', { seg: 12 });
    cy(M.ivory, x, 1.4, -0.7, 0.075, 0.34, 'y', { seg: 12 });
    for (const y of [1.29, 1.39, 1.49]) cy(M.cream, x, y, -0.7, 0.1, 0.025, 'y', { seg: 10 });
    cy(M.brass, x, 1.585, -0.7, 0.09, 0.03, 'y', { seg: 12 });
  }
  // Rear access plate and right-side conduit, following the original angled return.
  rb(M.cream, 1.2, 0.61, -1.109, 0.82, 0.73, 0.02, 0.018);
  print('service', 1.2, 0.78, -1.121, 0.48, 0.12, '-z');
  for (const y of [0.4, 0.46, 0.52]) small(M.navy, 1.2, y, -1.121, 0.48, 0.014, 0.005);
  rod(M.teal, [1.77, 0.71, -0.7], [2.06, 0.13, -0.24], 0.048, 10);
  rod(M.teal, [2.06, 0.13, -0.24], [2.06, 0.09, -0.75], 0.048, 10);
  rb(M.steel, 1.805, 0.65, -0.65, 0.035, 0.06, 0.15, 0.009);
  // Twelve brass approach lights, still in the original 3 x 4 grid.
  for (const z of [-1, -0.3, 0.4, 1.1]) {
    rod(M.navy, [-0.62, 0.096, z], [0.62, 0.096, z], 0.013, 6);
    for (const x of [-0.5, 0, 0.5]) {
      cy(M.steel, x, 0.098, z, 0.08, 0.036, 'y', { seg: 10 });
      cy(M.brass, x, 0.181, z, 0.055, 0.14, 'y', { seg: 10 });
      cy(M.butter, x, 0.264, z, 0.054, 0.032, 'y', { seg: 10, bevel: 0.005 });
      small(M.ivory, x, 0.173, z + 0.0555, 0.027, 0.038, 0.002);
    }
  }
  rod(M.navy, [0.62, 0.096, -1], [0.62, 0.096, 1.1], 0.013, 6);
  rod(M.navy, [0.62, 0.096, -0.7], [0.85, 0.096, -0.7], 0.013, 6);
  rb(M.teal, 0.66, 0.127, -0.7, 0.13, 0.07, 0.13, 0.014);
  screw(0.66, 0.167, -0.7, 'up');
}

function flood(row) {
  foundation(row, 'flood');
  rb(M.steel, 0, 0.102, 0, 3.89, 0.045, 0.34, 0.015);
  rb(M.rubber, 0, 0.137, 0.034, 3.62, 0.035, 0.17, 0.008);
  rb(M.teal, 0, 0.705, 0, 3.6, 1.25, 0.14, 0.018, { res: 0.75 });
  for (const y of [0.3175, 0.6175, 0.9175, 1.2175]) {
    rb(M.ivory, 0, y, 0.084, 3.5, 0.035, 0.035, 0.009);
    small(M.navy, 0, y - 0.032, 0.072, 3.48, 0.012, 0.004);
  }
  rb(M.steel, 0, 1.314, 0, 3.58, 0.035, 0.165, 0.011);
  print('flood', 0, 0.76, 0.073, 1.02, 0.255);
  print('safety', 0, 0.43, 0.074, 0.65, 0.1625);
  for (const x of [-1.9, 1.9]) {
    rb(M.steel, x, 0.103, 0, 0.4, 0.046, 0.52, 0.012);
    rb(M.ivory, x, 0.806, 0, 0.24, 1.388, 0.4, 0.018, { res: 0.65 });
    rb(M.cream, x, 1.47, 0, 0.27, 0.06, 0.43, 0.015);
    for (const z of [-0.205, 0.205]) screw(x, 0.131, z, 'up', 0.018);
    for (const y of [0.47, 1.065]) {
      rb(M.navy, x, y, 0.219, 0.15, 0.13, 0.038, 0.012);
      rb(M.steel, x + (x < 0 ? 0.055 : -0.055), y, 0.252, 0.23, 0.034, 0.026, 0.01);
      screw(x, y, 0.27, '+z', 0.022);
    }
  }
  for (const x of [-0.95, 0.95]) pull(x, 1.075, 0.076, 0.24);
  for (const x of [-1.48, 1.48]) {
    print('stripes', x, 0.465, 0.073, 0.27, 0.072);
    for (const y of [0.18, 1.26]) screw(x, y, 0.079, '+z', 0.012);
  }
  print('ruler', 1.9, 0.78, 0.202, 0.105, 0.99);
  print('checked', 0, 1.11, -0.073, 0.67, 0.1675, '-z');
  for (const y of [0.295, 0.595, 0.895]) small(M.navy, 0, y, -0.072, 3.47, 0.009, 0.004);
  rb(M.navy, 1.91, 0.086, 0.66, 0.4, 0.012, 0.3, 0.013);
  for (let i = 0; i < 6; i++) small(M.steel, 1.75 + i * 0.064, 0.095, 0.66, 0.018, 0.012, 0.26);
}

function ventilation(row) {
  foundation(row, 'vent');
  rb(M.ivory, 0, 1.33, 0, 1.6, 2.5, 1.2, 0.035, { seg: 2, res: 0.6 });
  rb(M.cream, 0, 2.54, 0, 1.6, 0.08, 1.2, 0.022);
  rb(M.navy, 0, 1.39, 0.611, 1.46, 2.22, 0.027, 0.018);
  print('grille', 0, 1.39, 0.626, 1.42, 2.16);
  for (const x of [-0.744, 0.744]) rb(M.steel, x, 1.39, 0.645, 0.034, 2.28, 0.07, 0.01);
  for (let i = 0; i < 12; i++) {
    const y = 0.3375 + i * (2.1 / 11);
    const blade = rb(M.teal, 0, y, 0.63, 1.4, 0.075, 0.16, 0.012);
    transform(blade, { rotX: -12, about: [0, y, 0.63] });
    rb(M.teal, 0, y - 0.009, 0.719, 1.35, 0.043, 0.022, 0.007);
    small(M.mint, 0, y + 0.012, 0.732, 1.33, 0.008, 0.005);
  }
  for (const x of [-0.744, 0.744]) for (const y of [0.31, 1.37, 2.45]) screw(x, y, 0.684, '+z', 0.016);
  print('vent', 0, 0.18, 0.607, 0.92, 0.13);
  // A sealed maintenance door on the original plain rear face.
  rb(M.navy, 0, 1.28, -0.61, 1.31, 2.06, 0.018, 0.018);
  rb(M.cream, 0, 1.28, -0.625, 1.265, 2.015, 0.023, 0.015);
  print('service', 0, 1.95, -0.64, 0.7, 0.175, '-z');
  for (const y of [0.62, 1.24, 1.86]) rb(M.steel, -0.628, y, -0.644, 0.05, 0.14, 0.044, 0.012);
  // Rear pull faces -z.
  for (const y of [1.1, 1.3]) rb(M.steel, 0.47, y, -0.66, 0.04, 0.04, 0.07, 0.01);
  rb(M.steel, 0.47, 1.2, -0.7, 0.027, 0.23, 0.028, 0.01);
  for (let i = 0; i < 5; i++) small(M.navy, 0, 0.54 + i * 0.078, -0.64, 0.64, 0.024, 0.005);
  for (const x of [-0.68, 0.68]) for (const z of [-0.49, 0.49]) {
    rb(M.steel, x, 0.105, z, 0.32, 0.05, 0.3, 0.009);
    screw(x, 0.137, z, 'up', 0.022);
  }
  print('checked', 0.803, 1.58, 0, 0.64, 0.16, '+x');
  small(M.steel, 0.803, 0.91, 0, 0.006, 0.008, 0.92);
}

function turntable(row) {
  foundation(row, 'turn');
  rb(M.ground, -1.2, 0.165, -0.45, 1.4, 0.17, 1.3, 0.022);
  rb(M.navy, -1.2, 0.257, -0.45, 1.2, 0.035, 1.1, 0.012);
  cy(M.ivory, -1.2, 1, -0.45, 0.8, 1.2, 'z', { seg: 40, bevel: 0.022, res: 0.4 });
  ring(M.teal, -1.2, 1, 0.15, 0.83, 0.735, 0.1, 40, 0.012);
  ring(M.steel, -1.2, 1, -0.96, 0.805, 0.78, 0.027, 40, 0.005);
  ring(M.cream, -1.2, 1, -0.38, 0.804, 0.782, 0.024, 40, 0.005);
  ring(M.navy, -1.2, 1, 0.157, 0.736, 0.717, 0.015, 40, 0.004);
  cy(M.steel, -1.2, 1, 0.177, 0.15, 0.055, 'z', { seg: 24, bevel: 0.009 });
  cy(M.teal, -1.2, 1, 0.208, 0.088, 0.014, 'z', { seg: 16 });
  ring(M.cream, -1.2, 1, 0.155, 0.616, 0.603, 0.009, 40, 0.002);
  rb(M.cream, -1.2, 0.595, 0.16, 0.66, 0.2, 0.016, 0.015);
  print('turn', -1.2, 0.595, 0.171, 0.56, 0.14);
  for (const a of [Math.PI / 4, Math.PI * 3 / 4, Math.PI * 5 / 4, Math.PI * 7 / 4]) {
    screw(-1.2 + Math.cos(a) * 0.56, 1 + Math.sin(a) * 0.56, 0.157, '+z', 0.017);
  }
  for (const y of [0.246, 1.754]) rb(M.butter, -1.2, y, 0.209, 0.06, 0.038, 0.012, 0.008);
  // Index marks and recessed fasteners distinguish the rotating flange from the casing.
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, x = -1.2 + Math.cos(a) * 0.784, y = 1 + Math.sin(a) * 0.784;
    screw(x, y, 0.202, '+z', 0.015);
  }
  for (const x of [-1.75, -0.65]) for (const z of [-0.99, 0.09]) screw(x, 0.259, z, 'up', 0.022);
  print('turn', -0.394, 1.03, -0.57, 0.59, 0.1475, '+x');
  print('service', -1.2, 1.12, -1.052, 0.52, 0.13, '-z');
  for (const y of [0.72, 0.78, 0.84]) small(M.navy, -1.2, y, -1.052, 0.42, 0.014, 0.004);
  rb(M.teal, -0.59, 0.34, 0.045, 0.24, 0.17, 0.21, 0.02);
  print('gauge', -0.59, 0.355, 0.152, 0.09, 0.09);
  cy(M.clay, -0.59, 0.435, 0.045, 0.026, 0.025, 'y', { seg: 10 });
  print('stripes', -1.2, 0.167, 0.204, 0.78, 0.055);
  // Two short lifting eyes remain below the catalog top of the front flange.
  for (const a of [Math.PI / 5, Math.PI * 4 / 5]) {
    const x = -1.2 + Math.cos(a) * 0.78, y = 1 + Math.sin(a) * 0.78;
    rod(M.brass, [x, y, -0.72], [x, y + 0.045, -0.72], 0.014);
    ring(M.steel, x, y + 0.066, -0.72, 0.035, 0.018, 0.025, 12, 0.004);
  }
}

function sample(x, z, number) {
  cy(M.rubber, x, 0.823, z, 0.088, 0.024, 'y', { seg: 12 });
  cy(M.mint, x, 0.93, z, 0.09, 0.205, 'y', { seg: 12, bevel: 0.007 });
  cy(M.steel, x, 1.045, z, 0.094, 0.03, 'y', { seg: 12 });
  cy(M.teal, x, 0.845, z, 0.091, 0.019, 'y', { seg: 12 });
  print('numbers', x, 0.932, z + 0.091, 0.073, 0.073, '+z', [number * 64, 448, 64, 64]);
}

function bench(x, z) {
  // Bench, upright instrument panel and three vessels occupy their original positions.
  rb(M.ivory, x, 0.765, z, 1.5, 0.09, 0.68, 0.018, { res: 0.65 });
  for (const s of [-1, 1]) {
    rb(M.teal, x + s * 0.6, 0.402, z, 0.07, 0.636, 0.54, 0.011);
    rb(M.rubber, x + s * 0.6, 0.1, z, 0.115, 0.04, 0.58, 0.009);
    screw(x + s * 0.6, 0.66, z + 0.278);
  }
  rb(M.teal, x, 0.21, z - 0.22, 1.18, 0.055, 0.045, 0.01);
  rb(M.teal, x, 1.12, z - 0.25, 0.7, 0.6, 0.06, 0.019);
  rb(M.navy, x, 1.13, z - 0.212, 0.61, 0.46, 0.027, 0.012);
  print('screen', x, 1.13, z - 0.196, 0.567, 0.405);
  cy(M.butter, x + 0.276, 0.859, z - 0.212, 0.012, 0.012, 'z', { seg: 8 });
  rb(M.cream, x, 0.645, z + 0.26, 0.97, 0.13, 0.08, 0.012);
  pull(x, 0.645, z + 0.3, 0.24);
  for (const dx of [-0.41, 0.41]) screw(x + dx, 0.645, z + 0.307, '+z', 0.01);
  rb(M.steel, x - 0.28, 0.235, z + 0.015, 0.48, 0.035, 0.32, 0.012);
  rb(M.sky, x - 0.28, 0.302, z + 0.015, 0.34, 0.1, 0.25, 0.016);
  rb(M.cream, x - 0.28, 0.359, z + 0.015, 0.35, 0.025, 0.26, 0.01);
  print('service', x - 0.28, 0.304, z + 0.142, 0.25, 0.0625);
  for (let i = 0; i < 3; i++) sample(x + (i - 1) * 0.45, z, i);
  // Small caliper, pencil and calibration slip at the clear front of the top.
  small(M.steel, x - 0.16, 0.819, z + 0.215, 0.29, 0.014, 0.027);
  for (const dx of [-0.11, 0.035]) small(M.steel, x - 0.16 + dx, 0.82, z + 0.24, 0.025, 0.018, 0.085);
  rb(M.teal, x - 0.12, 0.83, z + 0.215, 0.055, 0.022, 0.047, 0.006);
  cy(M.brass, x + 0.4, 0.819, z + 0.225, 0.006, 0.22, 'x', { seg: 6 });
  print('checked', x + 0.42, 0.812, z - 0.18, 0.3, 0.075, 'up');
  print('service', x, 1.14, z - 0.282, 0.44, 0.11, '-z');
  for (const y of [0.93, 0.98]) small(M.navy, x, y, z - 0.282, 0.36, 0.014, 0.004);
  rod(M.rubber, [x + 0.26, 0.94, z - 0.28], [x + 0.4, 0.82, z - 0.24], 0.011);
}

function wheelLathe(row) {
  foundation(row, 'wheel');
  bench(-1.2, -0.45);
  // Seven original oak sleepers and two rail heads extending to the rear slab edge.
  for (let i = 0; i < 7; i++) {
    const z = -1.4 + i * (2.2 / 6);
    rb(M.wood, 1.1, 0.11, z, 1.1, 0.06, 0.1, 0.01);
    for (const x of [0.72, 1.48]) {
      small(M.steel, x, 0.145, z, 0.19, 0.012, 0.09);
      for (const s of [-1, 1]) screw(x + s * 0.07, 0.16, z, 'up', 0.011);
    }
  }
  for (const x of [0.72, 1.48]) {
    rb(M.steel, x, 0.151, -0.3, 0.1, 0.022, 2.4, 0.006);
    rb(M.teal, x, 0.183, -0.3, 0.035, 0.046, 2.4, 0.006);
    rb(M.teal, x, 0.21, -0.3, 0.07, 0.02, 2.4, 0.006);
    small(M.steel, x, 0.2204, -0.3, 0.026, 0.001, 2.36);
  }
  rb(M.cream, 1.8, 0.275, -0.3, 0.25, 0.35, 0.6, 0.023);
  rb(M.teal, 1.8, 0.29, 0.012, 0.2, 0.25, 0.028, 0.014);
  print('gauge', 1.8, 0.337, 0.028, 0.135, 0.135);
  for (const s of [-1, 1]) cy(s < 0 ? M.mint : M.clay, 1.8 + s * 0.047, 0.22, 0.035, 0.019, 0.017, 'z', { seg: 8 });
  print('safety', 1.1, 0.0815, 1.16, 0.79, 0.2, 'up');
}

function rack() {
  for (const x of [-1.95, -0.45]) {
    rb(M.teal, x, 0.94, -0.45, 0.07, 1.72, 0.6, 0.013);
    rb(M.steel, x, 0.101, -0.45, 0.16, 0.042, 0.66, 0.009);
    for (const y of [0.185, 0.785, 1.385, 1.73]) screw(x, y, -0.143, '+z', 0.013);
  }
  for (let row = 0; row < 3; row++) {
    const y = 0.185 + row * 0.6;
    rb(M.ivory, -1.2, y, -0.45, 1.5, 0.07, 0.6, 0.012);
    print('numbers', -1.2, y, -0.147, 0.105, 0.055, '+z', [row * 64, 448, 64, 64]);
    for (let col = 0; col < 3; col++) {
      const x = -1.62 + col * 0.42, cy = 0.4 + row * 0.6;
      rb((row + col) % 3 === 0 ? M.clay : M.brass, x, cy, -0.45, 0.35, 0.34, 0.42, 0.015);
      small(M.sand, x, cy + 0.171, -0.45, 0.05, 0.003, 0.39);
      small(M.sand, x, cy + 0.09, -0.238, 0.05, 0.16, 0.004);
      print('carton', x, cy - 0.06, -0.237, 0.255, 0.064);
      decal(M.navy, x, cy + 0.06, -0.235, 0.083, 0.019, '+z');
      small(M.cream, x, cy - 0.11, -0.239, 0.22, 0.004, 0.003);
      for (const side of [-1, 1]) small(M.ivory, x + side * 0.14, cy - 0.115, -0.237, 0.018, 0.045, 0.004);
    }
  }
  rod(M.steel, [-1.9, 0.27, -0.763], [-0.5, 1.7, -0.763], 0.013);
  rod(M.steel, [-1.9, 1.7, -0.763], [-0.5, 0.27, -0.763], 0.013);
}

function axleInspection(row) {
  foundation(row, 'axle');
  rack();
  bench(1.1, -0.3);
}

const makers = {
  'fac-mf-397-v1': power, 'fac-mf-517-v1': flood, 'fac-mf-518-v1': ventilation,
  'fac-mf-370-v1': turntable, 'fac-mf-351-v1': wheelLathe, 'fac-mf-353-v1': axleInspection,
};

export default async function make(row) {
  const maker = makers[row.short];
  if (!maker) throw Error('Unexpected prp022 asset: ' + row.short);
  maker(row);
  return { materials, textures: await sharedTextures(), bake: { far: 0.28, strength: 0.46 } };
}
