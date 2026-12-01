// Airport transport equipment: retain the original six layouts and +z fronts.
import { transform } from '../../kit.mjs';
import {
  M, rb, thin, cyl, link, ring, label, graphic, bolt, pull, hinges,
  apron, corners, finishes, exactCatalog,
} from './_bundle-prp017-kit.mjs';

function fuelPit(row) {
  apron(row, 0);
  // Original cream pit rim and teal hatch, with the same left-to-right pipe.
  rb(M.cream, 0, 0.12, 0, 1.4, 0.08, 1, 0.025, { seg: 2 });
  rb(M.rubber, 0, 0.162, 0, 1.06, 0.012, 0.76, 0.012);
  rb(M.teal, 0, 0.185, 0, 1, 0.05, 0.7, 0.018, { seg: 2 });
  graphic(6, 0, 0.2105, 0, 0.88, 0.57, 'up');
  for (const x of [-0.61, 0.61]) for (const z of [-0.4, 0.4]) bolt(x, 0.165, z);
  for (const x of [-0.34, 0.34]) {
    rb(M.steel, x, 0.205, -0.36, 0.15, 0.045, 0.08, 0.008);
    cyl(M.steel, x, 0.225, -0.36, 0.022, 0.17, 'x', { seg: 8 });
  }
  pull(0, 0.186, 0.353, 0.22);
  cyl(M.teal, -0.15, 0.3, 0, 0.08, 1.5, 'x', { seg: 16 });
  cyl(M.teal, 0.6, 0.55, 0, 0.08, 0.5, 'y', { seg: 16 });
  for (const x of [-0.5, 0.2]) {
    rb(M.steel, x, 0.229, 0, 0.12, 0.042, 0.19, 0.008);
    for (const z of [-0.08, 0.08]) bolt(x, 0.256, z, 'y', 0.012);
  }
  for (const x of [-0.76, 0.38]) {
    cyl(M.steel, x, 0.3, 0, 0.105, 0.055, 'x', { seg: 12, bevel: 0.005 });
    cyl(M.teal, x, 0.3, 0, 0.088, 0.08, 'x', { seg: 12 });
  }
  cyl(M.brass, -0.9, 0.3, 0, 0.1, 0.05, 'x', { seg: 12, bevel: 0.01 });
  cyl(M.navy, -0.927, 0.3, 0, 0.063, 0.004, 'x', { seg: 12 });
  cyl(M.teal, 0.6, 0.4, 0, 0.14, 0.045, 'y', { seg: 16, bevel: 0.008 });
  for (const [x, z] of [[0.5, 0], [0.7, 0], [0.6, -0.1], [0.6, 0.1]]) bolt(x, 0.43, z, 'y', 0.016);
  // The brass cap remains the highest part at precisely 0.88 m.
  cyl(M.brass, 0.6, 0.84, 0, 0.16, 0.08, 'y', { seg: 20, bevel: 0.012 });
  cyl(M.brass, 0.6, 0.785, 0, 0.105, 0.035, 'y', { seg: 12 });
  rb(M.cream, 0.6, 0.6, 0.086, 0.24, 0.115, 0.018, 0.009);
  label(1, 0.6, 0.6, 0.096, 0.215, 0.09);
  // Captive safety chain: small open links rather than a loose hose.
  for (let i = 0; i < 7; i++) {
    const x = 0.75 + Math.sin(i * Math.PI / 6) * 0.055 - i * 0.05 / 6;
    const y = 0.77 - i * 0.0575;
    const p = ring(M.steel, x, y, 0.035, 0.025, 0.006, { seg: 10, sides: 4 });
    if (i % 2) transform(p, { rotY: 70, about: [x, y, 0.035] });
  }
  corners(0, 0, 1.72, 1.28);
}

function tieDown(row) {
  apron(row, 2);
  const anchors = [[0, 0.8], [1.03923, 0.4], [1.03923, -0.4], [0, -0.8], [-1.03923, -0.4], [-1.03923, 0.4]];
  for (let i = 0; i < anchors.length; i++) {
    const [x, z] = anchors[i];
    cyl(M.steel, x, 0.097, z, 0.17, 0.034, 'y', { seg: 16, bevel: 0.005 });
    cyl(M.teal, x, 0.126, z, 0.12, 0.068, 'y', { seg: 16, bevel: 0.008 });
    ring(M.teal, x, 0.23, z, 0.095, 0.025, { seg: 20, sides: 8 });
    for (const dx of [-0.105, 0.105]) rb(M.teal, x + dx, 0.155, z, 0.035, 0.07, 0.075, 0.009);
    cyl(M.brass, x, 0.155, z, 0.018, 0.27, 'x', { seg: 10 });
    for (const dx of [-0.115, 0.115]) for (const dz of [-0.085, 0.085]) bolt(x + dx, 0.121, z + dz, 'y', 0.014);
    rb(M.cream, x, 0.091, z + 0.235, 0.28, 0.019, 0.13, 0.008);
    label(10 + i, x, 0.1012, z + 0.235, 0.25, 0.108, 'up');
    thin(M.butter, x, 0.081, z - 0.23, 0.24, 0.002, 0.025);
  }
  label(2, 0, 0.0812, 0.05, 0.9, 0.24, 'up');
  corners(0, 0, 2.82, 2.26);
}

function generator(row) {
  apron(row, 3);
  rb(M.slab, 0, 0.33, 0, 2.2, 0.5, 1.3, 0.035, { seg: 2, res: 0.65, uv: 0.8 });
  // Isolation mounts sit between the plinth and the original cream enclosure.
  for (const x of [-0.89, 0.1]) for (const z of [-0.32, 0.32]) {
    rb(M.rubber, x, 0.606, z, 0.19, 0.052, 0.16, 0.008);
    thin(M.steel, x, 0.631, z, 0.21, 0.014, 0.18);
  }
  rb(M.cream, -0.4, 0.98, 0, 1.3, 0.7, 0.9, 0.035, { seg: 2, res: 0.65 });
  rb(M.ivory, -0.4, 1.318, 0, 1.34, 0.024, 0.94, 0.012);
  for (const z of [-0.45, 0.45]) thin(M.teal, -0.4, 0.675, z, 1.24, 0.045, 0.015);
  rb(M.navy, -0.4, 0.996, 0.457, 1.16, 0.54, 0.018, 0.015);
  rb(M.ivory, -0.4, 0.996, 0.469, 1.125, 0.505, 0.018, 0.012);
  label(3, -0.43, 1.19, 0.481, 0.79, 0.14);
  graphic(4, -0.72, 0.96, 0.481, 0.3, 0.23);
  graphic(1, -0.22, 0.94, 0.481, 0.48, 0.255);
  hinges(-0.98, 0.98, 0.48, 0.31);
  pull(0.045, 1.035, 0.483, 0.13);
  cyl(M.brass, 0.09, 0.87, 0.488, 0.02, 0.015, 'z', { seg: 8 });
  // Original cylindrical alternator on the right, with steel bands and a grille.
  cyl(M.teal, 0.6, 1, 0, 0.4, 0.8, 'x', { seg: 24, bevel: 0.025, res: 0.4 });
  for (const x of [0.32, 0.87]) cyl(M.steel, x, 1, 0, 0.405, 0.035, 'x', { seg: 20 });
  cyl(M.teal, 1.015, 1, 0, 0.34, 0.045, 'x', { seg: 20, bevel: 0.008 });
  graphic(5, 1.039, 1, 0, 0.66, 0.66, '+x');
  for (const z of [-0.24, 0.24]) rb(M.teal, 0.65, 0.634, z, 0.58, 0.08, 0.12, 0.018);
  // Same tall, right-facing exhaust elbow as the original.
  cyl(M.teal, -0.5, 1.55, 0, 0.08, 0.5, 'y', { seg: 16 });
  cyl(M.teal, -0.1, 1.8, 0, 0.08, 0.8, 'x', { seg: 16 });
  cyl(M.steel, -0.5, 1.37, 0, 0.105, 0.07, 'y', { seg: 12 });
  cyl(M.steel, 0.25, 1.8, 0, 0.08, 0.04, 'x', { seg: 12 });
  cyl(M.navy, 0.302, 1.8, 0, 0.062, 0.004, 'x', { seg: 16 });
  for (const x of [-0.87, 0.07]) ring(M.steel, x, 1.367, 0.16, 0.043, 0.009, { seg: 12, sides: 6 });
  // Back service panel, fill cap and a real earth lead to the plinth.
  rb(M.teal, -0.43, 0.98, -0.458, 1.1, 0.45, 0.018, 0.012);
  graphic(1, -0.5, 0.99, -0.469, 0.7, 0.3, '-z');
  label(7, 0.02, 1.1, -0.47, 0.25, 0.105, '-z');
  pull(-0.44, 0.796, -0.471, 0.18, '-z');
  for (const x of [-0.92, 0.06]) rb(M.steel, x, 0.97, -0.474, 0.038, 0.09, 0.014, 0.005);
  cyl(M.brass, -0.8, 1.34, -0.2, 0.055, 0.024, 'y', { seg: 12, bevel: 0.004 });
  link(M.rubber, [0.07, 0.74, -0.48], [0.17, 0.45, -0.66], 0.013);
  link(M.rubber, [0.17, 0.45, -0.66], [0.52, 0.43, -0.66], 0.013);
  bolt(0.52, 0.43, -0.661, 'z');
  label(9, 0.64, 0.36, 0.652, 0.47, 0.17);
  graphic(3, -0.53, 0.36, 0.652, 0.65, 0.09);
  for (const x of [-0.96, 0.96]) bolt(x, 0.59, 0.52, 'y', 0.024);
  corners(0, 0, 2.6, 1.7);
}

function boardingBridge(row) {
  apron(row, 4);
  rb(M.steel, 0.7, 0.115, 0, 0.58, 0.07, 0.62, 0.018);
  for (const x of [0.48, 0.92]) for (const z of [-0.24, 0.24]) bolt(x, 0.16, z, 'y', 0.025);
  rb(M.teal, 0.7, 0.7, 0, 0.3, 1.4, 0.35, 0.022, { seg: 2, res: 0.6 });
  for (const y of [0.35, 1.12]) rb(M.steel, 0.7, y, 0, 0.34, 0.055, 0.39, 0.009);
  rb(M.teal, 0.7, 1.365, 0, 0.8, 0.12, 0.58, 0.025);
  graphic(3, 0.7, 0.55, 0.177, 0.27, 0.13);
  rb(M.cream, 0, 1.94, 0, 3.8, 1.08, 1.1, 0.055, { seg: 2, res: 0.8 });
  rb(M.ivory, 0, 2.49, 0, 3.84, 0.02, 1.14, 0.009);
  // Keep the mint window strip exclusively on +z, split by slim mullions.
  rb(M.teal, 0, 2, 0.557, 3.34, 0.43, 0.025, 0.018);
  for (let i = 0; i < 6; i++) graphic(0, -1.375 + i * 0.55, 2, 0.571, 0.515, 0.37);
  for (const x of [-1.1, -0.55, 0, 0.55, 1.1]) rb(M.cream, x, 2, 0.574, 0.024, 0.4, 0.02, 0.005);
  thin(M.teal, 0, 1.44, 0.553, 3.66, 0.04, 0.016);
  for (const x of [-1.22, -0.28]) {
    rb(M.seam, x, 1.614, 0.554, 0.72, 0.24, 0.012, 0.008);
    rb(M.cream, x, 1.614, 0.562, 0.69, 0.21, 0.012, 0.008);
    pull(x + 0.2, 1.61, 0.57, 0.1);
  }
  label(4, 1.05, 1.61, 0.565, 0.72, 0.18);
  // Preserve the original large cream circular connector at the left end.
  ring(M.cream, -1.8, 1.9, 0, 0.575, 0.075, { seg: 24, sides: 8, depth: 0.125 });
  ring(M.steel, -1.8, 1.9, 0.128, 0.576, 0.018, { seg: 24, sides: 6 });
  ring(M.rubber, -1.8, 1.9, -0.129, 0.535, 0.022, { seg: 24, sides: 6 });
  for (const a of [120, 150, 180, 210, 240]) {
    const t = a * Math.PI / 180;
    bolt(-1.8 + Math.cos(t) * 0.575, 1.9 + Math.sin(t) * 0.575, 0.146, 'z', 0.015);
  }
  // Panel joints, rear inspection door, hinges and a sealed service light.
  for (const x of [-0.78, 0.34]) thin(M.seam, x, 1.94, -0.551, 0.009, 0.94, 0.005);
  rb(M.navy, 1.08, 1.94, -0.558, 0.51, 0.83, 0.014, 0.013);
  rb(M.cream, 1.08, 1.94, -0.569, 0.475, 0.795, 0.016, 0.013);
  pull(0.94, 1.94, -0.579, 0.095, '-z');
  label(7, 1.08, 2.15, -0.58, 0.34, 0.12, '-z');
  cyl(M.brass, 0.94, 1.81, -0.589, 0.018, 0.014, 'z', { seg: 8 });
  for (const y of [1.67, 2.22]) rb(M.steel, 1.33, y, -0.581, 0.055, 0.09, 0.018, 0.005);
  graphic(1, -0.2, 1.64, -0.555, 0.61, 0.18, '-z');
  thin(M.teal, 0, 2.43, -0.554, 3.64, 0.022, 0.012);
  link(M.navy, [0.86, 0.25, -0.18], [0.86, 1.38, -0.18], 0.011);
  rb(M.teal, 0.86, 0.24, -0.18, 0.09, 0.12, 0.065, 0.008);
  rb(M.brass, 1.89, 2.31, 0.42, 0.035, 0.09, 0.1, 0.016);
  corners(0.7, 0, 1.03, 0.99);
}

function boardingStairs(row) {
  apron(row, 5);
  for (const [cx, rise, h, dy] of [[-0.7, 0.15, 0.17, 1.5], [0.7, 0.22, 0.24, 2.2]]) {
    // The original has two independent, ten-tread flights of different heights.
    for (let i = 0; i < 10; i++) {
      const y = i * rise, z = 0.7 - i * 0.13;
      rb(M.cream, cx, y + h / 2, z, 0.8, h, 0.16, 0.01);
      graphic(2, cx, y + h + 0.0007, z - 0.008, 0.68, 0.105, 'up');
      rb(M.butter, cx, y + h - 0.012, z + 0.075, 0.78, 0.023, 0.017, 0.004);
      for (const sx of [-1, 1]) {
        if (i % 3 === 0) bolt(cx + sx * 0.406, y + h * 0.55, z, 'x', 0.014);
      }
    }
    for (const sx of [-1, 1]) {
      const x = cx + sx * 0.4;
      link(M.teal, [x, 0.6, 0.8], [x, 0.6 + dy, -0.6], 0.03, { seg: 16 });
      const railLen = Math.hypot(dy, 1.4), fy = dy / railLen, fz = -1.4 / railLen;
      link(M.ivory, [x, 0.6, 0.8], [x, 0.6 + fy * 0.042, 0.8 + fz * 0.042], 0.0305, { seg: 12 });
      link(M.teal, [x, 0.15, 0.69], [x, rise * 9 + 0.1, -0.47], 0.025);
      for (const i of [0, 3, 6, 9]) {
        const z = 0.7 - i * 0.13, treadY = i * rise + h;
        const railY = 0.6 + (0.8 - z) / 1.4 * dy;
        link(M.teal, [x, treadY - 0.025, z], [x, railY, z], 0.018);
        cyl(M.steel, x, treadY + 0.015, z, 0.028, 0.035, 'y', { seg: 8 });
      }
      // A lower guard follows the outer side of each flight.
      if (sx === (cx < 0 ? -1 : 1)) link(M.teal, [x, 0.4, 0.8], [x, 0.4 + dy, -0.6], 0.016);
    }
    for (const sx of [-1, 1]) {
      rb(M.rubber, cx + sx * 0.32, 0.103, 0.83, 0.15, 0.045, 0.17, 0.01);
      bolt(cx + sx * 0.32, 0.132, 0.85, 'y', 0.018);
    }
    label(5, cx, h * 0.55, 0.781, 0.56, Math.min(0.1, h * 0.6));
  }
  corners(0, 0.09, 2.65, 1.9);
}

function radar(row) {
  apron(row, 6);
  for (const x of [-0.65, 0.65]) for (const z of [-0.65, 0.65]) {
    rb(M.steel, x, 0.106, z, 0.23, 0.052, 0.23, 0.012);
    rb(M.teal, x, 1.5, z, 0.09, 3, 0.09, 0.016, { seg: 2, res: 0.8 });
    for (const dx of [-0.078, 0.078]) for (const dz of [-0.078, 0.078]) bolt(x + dx, 0.14, z + dz, 'y', 0.015);
    for (const y of [0.28, 2.85]) rb(M.steel, x, y, z, 0.115, 0.065, 0.115, 0.008);
  }
  // Match the original two thin diagonal braces on the front and rear faces.
  for (const z of [-0.65, 0.65]) {
    link(M.cream, [-0.65, 0.2, z], [0.65, 2.85, z], 0.025);
    for (const [x, y] of [[-0.65, 0.22], [0.65, 2.82]]) rb(M.steel, x, y, z + 0.012, 0.12, 0.14, 0.035, 0.008);
  }
  rb(M.cream, 0, 3.06, 0, 1.45, 0.12, 1.45, 0.025, { seg: 2, res: 0.7 });
  thin(M.teal, 0, 3.003, 0.722, 1.34, 0.025, 0.012);
  graphic(2, 0, 3.1205, 0, 1.3, 1.3, 'up');
  cyl(M.teal, 0, 2.95, 0, 0.25, 0.3, 'y', { seg: 20, bevel: 0.01 });
  cyl(M.steel, 0, 2.84, 0, 0.267, 0.045, 'y', { seg: 20 });
  // Original long rectangular radar head, without changing it into a dish.
  rb(M.cream, 0, 3.275, 0, 1.4, 0.35, 0.3, 0.035, { seg: 2, res: 0.6 });
  graphic(7, 0, 3.28, 0.151, 1.21, 0.225);
  graphic(1, 0, 3.28, -0.151, 0.95, 0.2, '-z');
  for (const x of [-0.66, 0.66]) {
    rb(M.teal, x, 3.27, 0, 0.045, 0.25, 0.29, 0.012);
    bolt(x, 3.27, 0.151, 'z', 0.015);
  }
  label(6, 0, 3.062, 0.727, 0.81, 0.095);
  // Rear maintenance ladder, fixed to the same tower rather than a new base.
  for (const x of [0.28, 0.53]) link(M.steel, [x, 0.22, -0.755], [x, 2.94, -0.755], 0.018);
  for (let i = 0; i < 10; i++) cyl(M.steel, 0.405, 0.36 + i * 0.25, -0.755, 0.015, 0.25, 'x', { seg: 8 });
  for (const y of [0.52, 2.74]) for (const x of [0.28, 0.53]) link(M.teal, [x, y, -0.65], [x, y, -0.755], 0.018);
  link(M.navy, [-0.705, 0.3, -0.65], [-0.705, 2.94, -0.65], 0.012);
  link(M.navy, [-0.705, 2.94, -0.65], [-0.15, 2.94, -0.4], 0.012);
  rb(M.navy, -0.65, 0.59, -0.755, 0.28, 0.36, 0.12, 0.018);
  rb(M.cream, -0.65, 0.59, -0.82, 0.25, 0.33, 0.018, 0.012);
  label(7, -0.65, 0.65, -0.831, 0.22, 0.1, '-z');
  graphic(1, -0.65, 0.51, -0.831, 0.19, 0.1, '-z');
  for (const y of [0.49, 0.69]) rb(M.steel, -0.775, y, -0.831, 0.035, 0.055, 0.014, 0.004);
  cyl(M.brass, -0.56, 0.59, -0.836, 0.015, 0.014, 'z', { seg: 8 });
  cyl(M.teal, -0.57, 0.85, -0.77, 0.022, 0.13, 'y', { seg: 8 });
  cyl(M.brass, 0.59, 3.19, 0.55, 0.044, 0.12, 'y', { seg: 12, bevel: 0.008 });
  rb(M.teal, 0.59, 3.13, 0.55, 0.12, 0.025, 0.12, 0.01);
  corners(0, 0, 1.98, 1.98);
}

const MAKERS = {
  'fac-mf-507-v1': fuelPit,
  'fac-mf-503-v1': tieDown,
  'fac-mf-508-v1': generator,
  'fac-mf-504-v1': boardingBridge,
  'fac-mf-505-v1': boardingStairs,
  'fac-mf-396-v1': radar,
};

export default async function make(row) {
  const maker = MAKERS[row.short];
  if (!maker) throw Error(`Unknown prp017 asset ${row.short}`);
  maker(row);
  exactCatalog(row);
  return finishes();
}
