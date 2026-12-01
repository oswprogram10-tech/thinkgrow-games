// Six railway facilities. The original pads, positions, equipment silhouettes, and +z fronts are retained.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { MAT as M, surfaces } from './_bundle-prp023-textures.mjs';

const small = { seg: 1, res: 10, uv: 0.5 };
function soft(mat, x, y, z, w, h, d, r = 0.008, opt = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { ...small, ...opt });
}
function flat(mat, x, y, z, w, h, d) {
  return box(mat, x, y, z, w, h, d, { uv: 0.5 });
}
function cyl(mat, x, y, z, radius, length, axis = 'y', seg = 10, opt = {}) {
  return cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10, uv: 0.35, ...opt });
}
function rod(mat, a, b, radius, { seg = 8, split = 1 } = {}) {
  const delta = b.map((v, k) => v - a[k]), len = Math.hypot(...delta);
  for (let i = 0; i < split; i++) {
    const center = a.map((v, k) => v + delta[k] * (i + 0.5) / split);
    const p = cyl(mat, 0, 0, 0, radius, len / split, 'y', seg, { caps: false });
    transform(p, {
      rotX: Math.asin(delta[2] / len) * 180 / Math.PI,
      rotZ: Math.atan2(-delta[0], delta[1]) * 180 / Math.PI,
      move: center,
    });
  }
}
function label(index, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const col = index % 2, row = Math.floor(index / 2), inset = 0.004;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + inset + p.uvs[i] * (1 - 2 * inset)) / 2;
    p.uvs[i + 1] = (row + inset + p.uvs[i + 1] * (1 - 2 * inset)) / 4;
  }
  return p;
}
function bolt(x, y, z, axis = 'y', radius = 0.015, mat = M.steel) {
  return cyl(mat, x, y, z, radius, 0.012, axis, 6);
}
function flange(x, z, width = 0.29) {
  soft(M.steel, x, 0.103, z, width, 0.045, width, 0.012);
  for (const a of [-1, 1]) for (const b of [-1, 1]) bolt(x + a * width * 0.34, 0.133, z + b * width * 0.34);
}
function foundation({ w, d }) {
  soft(M.ground, 0, 0.04, 0, w, 0.08, d, 0.018, { seg: 2, res: 0.75, uv: 1.2 });
  // Hairline slab joints stop short of the rounded pad edges.
  for (const x of [-1.15, 1.15]) flat(M.navy, x, 0.0805, 0, 0.004, 0.001, d - 0.1);
}

function detectorPosts(row, rockfall = false) {
  for (const side of [-1, 1]) {
    const x = side * 1.7, inward = -side;
    flange(x, 0);
    soft(M.cream, x, (0.12 + row.h - 0.025) / 2, 0, 0.12, row.h - 0.145, 0.12, 0.009, { res: 0.65 });
    soft(M.butter, x, row.h - 0.0125, 0, 0.135, 0.025, 0.135, 0.008);
    soft(M.teal, x, 1.7, 0, 0.25, 0.4, 0.25, 0.018, { seg: 2 });
    soft(M.teal, x, 1.918, 0.008, 0.285, 0.036, 0.29, 0.012);
    // Recessed service cover faces the original +z front; optics face the opposite post.
    soft(M.navy, x, 1.698, 0.128, 0.202, 0.326, 0.009, 0.007);
    soft(M.teal, x, 1.698, 0.135, 0.185, 0.307, 0.012, 0.009);
    label(rockfall ? 3 : 1, x, 1.661, 0.142, 0.171, 0.0855);
    for (const dx of [-0.075, 0.075]) for (const y of [1.573, 1.823]) bolt(x + dx, y, 0.147, 'z', 0.009);
    cyl(M.rubber, x + inward * 0.13, 1.7, 0, 0.091, 0.018, 'x', 12);
    for (const y of [1.645, 1.768]) {
      cyl(M.navy, x + inward * 0.143, y, 0, 0.052, 0.018, 'x', 12);
      cyl(M.sky, x + inward * 0.154, y, 0, 0.038, 0.01, 'x', 12);
      cyl(M.cream, x + inward * 0.161, y + 0.013, -0.009, 0.009, 0.003, 'x', 8);
    }
    cyl(side < 0 ? M.mint : M.butter, x, 1.796, 0.15, 0.015, 0.012, 'z', 10);
    soft(M.navy, x, 1.698, -0.128, 0.2, 0.306, 0.008, 0.007);
    soft(M.teal, x, 1.698, -0.134, 0.184, 0.289, 0.01, 0.007);
    label(6, x, 1.699, -0.14, 0.158, 0.079, '-z');
    for (const y of [1.59, 1.8]) bolt(x + side * 0.078, y, -0.145, 'z', 0.009);
    // Rear conduit, compression gland, and three saddle clips.
    rod(M.navy, [x, 0.15, -0.083], [x, 1.49, -0.083], 0.013);
    cyl(M.brass, x, 1.485, -0.083, 0.026, 0.045, 'y', 8);
    for (const y of [0.46, 0.88, 1.28]) soft(M.steel, x, y, -0.074, 0.16, 0.025, 0.036, 0.005);
    soft(M.butter, x, 1.155, 0.064, 0.108, 0.12, 0.009, 0.004);
    flat(M.navy, x, 1.155, 0.069, 0.065, 0.012, 0.003);
    soft(M.teal, x, 0.205, 0, 0.16, 0.12, 0.16, 0.008);
  }
  // A shallow protected cable duct connects the two detectors behind their posts.
  soft(M.cream, 0, 0.096, -0.25, 3.4, 0.03, 0.075, 0.007, { res: 1 });
  for (const x of [-1.7, 1.7]) rod(M.navy, [x, 0.11, -0.25], [x, 0.15, -0.083], 0.012);
}

function rockfallPortal(row) {
  detectorPosts(row, true);
  // The original detector grid is a SIDE panel, in the y/z plane at x=-1.6.
  for (let i = 0; i < 7; i++) {
    const z = -0.9 + i * 0.3;
    rod(M.teal, [-1.6, 0.2, z], [-1.6, 2, z], 0.017);
    for (const y of [0.235, 1.965]) cyl(M.cream, -1.6, y, z, 0.026, 0.045, 'y', 8);
  }
  for (const y of [0.4, 0.8, 1.2, 1.6, 2]) rod(M.teal, [-1.6, y, -0.9], [-1.6, y, 0.9], 0.017);
  for (const z of [-0.9, 0.9]) for (const y of [0.4, 1.2, 2]) bolt(-1.576, y, z, 'x', 0.022, M.brass);
  soft(M.teal, -1.6, 0.33, -0.9, 0.13, 0.18, 0.17, 0.012);
  label(3, -1.532, 0.345, -0.9, 0.145, 0.0725, '+x');
  rod(M.navy, [-1.6, 0.235, -0.9], [-1.6, 0.14, -0.9], 0.013);
  rod(M.navy, [-1.6, 0.14, -0.9], [-1.7, 0.14, -0.25], 0.013, { split: 3 });
  // Two bracket straps secure the grid to the left detector post.
  for (const y of [0.45, 1.35]) soft(M.steel, -1.65, y, 0, 0.16, 0.045, 0.18, 0.006);
  for (const z of [-0.9, 0.9]) {
    cyl(M.brass, -1.6, 0.69, z, 0.026, 0.075, 'y', 8);
    soft(M.navy, -1.6, 0.69, z, 0.055, 0.018, 0.044, 0.004);
  }
}

function tensionMast(row) {
  const H = row.h;
  flange(0, 0, 0.34);
  soft(M.teal, 0, (0.12 + H) / 2, 0, 0.12, H - 0.12, 0.12, 0.012, { seg: 2, res: 0.65 });
  soft(M.teal, 0, H - 0.013, 0, 0.132, 0.026, 0.132, 0.009);
  soft(M.teal, 0, 0.23, 0, 0.165, 0.19, 0.165, 0.012);
  for (const x of [-0.9, 0.9]) {
    // A small rear offset gives the right brace physical clearance around the original weight stack.
    const anchorZ = x > 0 ? -0.27 : 0, topZ = x > 0 ? -0.06 : 0;
    soft(M.steel, x, 0.103, anchorZ, 0.18, 0.045, 0.18, 0.01);
    rod(M.teal, [x, 0.12, anchorZ], [0, 2.5, topZ], 0.023, { split: 8 });
    for (const dz of [-0.055, 0.055]) bolt(x, 0.133, anchorZ + dz, 'y', 0.014);
  }
  soft(M.steel, 0, 2.498, 0, 0.17, 0.075, 0.17, 0.01);
  soft(M.cream, 0, 2.1335, 0, 0.7, 0.05, 0.05, 0.01);
  for (const x of [-0.255, -0.205, 0.205, 0.255]) cyl(M.cream, x, 2.1335, 0, 0.048, 0.035, 'x', 10);
  // Original offset boom and four concrete counterweight discs on its hanging rod.
  rod(M.teal, [0.15, 2.3085, 0], [0.8, 2.3085, 0], 0.035);
  rod(M.teal, [0.8, 2.3085, 0], [0.8, 0.33, 0], 0.026);
  soft(M.teal, 0.1, 2.3085, 0, 0.24, 0.1, 0.14, 0.012);
  for (const z of [-0.08, 0.08]) {
    cyl(M.brass, 0.17, 2.3085, z, 0.09, 0.028, 'z', 14);
    cyl(M.navy, 0.17, 2.3085, z * 1.2, 0.064, 0.012, 'z', 14);
    bolt(0.17, 2.3085, z * 1.35, 'z', 0.024);
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.4585 + i * 0.15;
    cyl(M.ground, 0.8, y, 0, 0.2, 0.1, 'y', 18, { bevel: 0.009 });
    cyl(M.cream, 0.8, y + 0.034, 0, 0.201, 0.013, 'y', 18);
  }
  for (const z of [-0.12, 0.12]) rod(M.steel, [0.8, 0.355, z], [0.8, 1.015, z], 0.011);
  soft(M.steel, 0.8, 0.357, 0, 0.29, 0.03, 0.29, 0.007);
  cyl(M.brass, 0.8, 1.01, 0, 0.056, 0.065, 'y', 10);
  rod(M.steel, [0.75, 0.322, 0], [0.85, 0.322, 0], 0.009);
  soft(M.teal, 0, 1.52, 0.077, 0.3, 0.19, 0.025, 0.01);
  label(0, 0, 1.52, 0.091, 0.279, 0.1395);
  label(7, 0, 0.96, 0.063, 0.115, 0.0575);
  for (const y of [0.72, 1.91]) {
    soft(M.steel, 0, y, 0, 0.145, 0.036, 0.145, 0.005);
    bolt(0, y, 0.08, 'z', 0.013);
  }
  rod(M.brass, [0.068, 0.34, -0.058], [0.14, 0.18, -0.11], 0.009, { split: 2 });
  rod(M.brass, [0.14, 0.18, -0.11], [0.23, 0.103, -0.11], 0.009);
  bolt(0.23, 0.105, -0.11, 'y', 0.019, M.brass);
}

function gate(row) {
  for (const x of [-1.7, 1.7]) {
    flange(x, 0);
    soft(M.cream, x, (0.12 + row.h - 0.025) / 2, 0, 0.12, row.h - 0.145, 0.12, 0.009, { res: 0.6 });
    soft(M.butter, x, row.h - 0.0125, 0, 0.135, 0.025, 0.135, 0.007);
    soft(M.cream, x, 0.22, 0, 0.16, 0.17, 0.16, 0.009);
  }
  for (let i = 0; i < 13; i++) soft(M.teal, -1.5 + i * 0.25, 0.95, 0, 0.035, 1.7, 0.035, 0.007, { res: 1 });
  for (const y of [0.1725, 0.9225, 1.8225]) soft(M.teal, 0, y, 0, 3.2, 0.045, 0.05, 0.009, { res: 1 });
  for (const x of [-1.58, 1.58]) soft(M.teal, x, 0.995, 0, 0.045, 1.7, 0.055, 0.008, { res: 1 });
  for (const y of [0.45, 1.55]) {
    soft(M.steel, -1.7, y, 0.071, 0.13, 0.22, 0.022, 0.007);
    cyl(M.steel, -1.635, y, 0.015, 0.046, 0.18, 'y', 10, { bevel: 0.005 });
    for (const dy of [-0.075, 0.075]) bolt(-1.72, y + dy, 0.092, 'z', 0.013);
    soft(M.teal, -1.59, y, 0, 0.12, 0.055, 0.085, 0.009);
  }
  // Latch, keeper, pull handle, key cylinder, and a rubber closing buffer.
  soft(M.steel, 1.48, 0.985, 0.055, 0.19, 0.25, 0.055, 0.012);
  soft(M.rubber, 1.638, 0.98, 0, 0.025, 0.18, 0.065, 0.006);
  soft(M.steel, 1.67, 0.985, 0.045, 0.09, 0.13, 0.08, 0.009);
  rod(M.steel, [1.43, 1.035, 0.13], [1.57, 1.035, 0.13], 0.018);
  for (const x of [1.43, 1.57]) rod(M.steel, [x, 1.035, 0.08], [x, 1.035, 0.13], 0.014);
  cyl(M.navy, 1.48, 0.925, 0.09, 0.023, 0.01, 'z', 10);
  flat(M.brass, 1.48, 0.925, 0.097, 0.007, 0.025, 0.003);
  for (const y of [0.9, 1.075]) bolt(1.415, y, 0.091, 'z', 0.01);
  soft(M.butter, 0, 1.39, 0.044, 0.82, 0.375, 0.034, 0.02, { seg: 2 });
  label(4, 0, 1.39, 0.063, 0.77, 0.335);
  // Two channel straps and their bolts secure the sign to the bars on its rear face.
  for (const x of [-0.25, 0.25]) {
    soft(M.steel, x, 1.39, -0.026, 0.05, 0.3, 0.018, 0.004);
    for (const y of [1.27, 1.51]) bolt(x, y, -0.044, 'z', 0.012);
  }
  label(6, 1.7, 1.77, 0.064, 0.116, 0.058);
  for (const x of [-1.5, 1.5]) soft(M.butter, x, 1.39, 0.025, 0.048, 0.15, 0.012, 0.004);
  soft(M.rubber, 1.61, 0.113, 0, 0.095, 0.065, 0.14, 0.01);
  // Grease nipples on the two hinge barrels and a small keeper cap finish the moving hardware.
  for (const y of [0.45, 1.55]) bolt(-1.635, y, 0.071, 'z', 0.009, M.brass);
  soft(M.butter, 1.67, 1.058, 0.045, 0.09, 0.012, 0.08, 0.004);
}

function railwayTrack() {
  for (let i = 0; i < 7; i++) {
    const z = -1.1 + i * 2.2 / 6;
    soft(M.wood, 0, 0.1, z, 1.1, 0.06, 0.1, 0.009, { uv: 0.75 });
    for (const side of [-1, 1]) {
      const x = side * 0.38;
      flat(M.steel, x, 0.133, z, 0.18, 0.012, 0.14);
      for (const offset of [-0.065, 0.065]) bolt(x + offset, 0.148, z, 'y', 0.013, M.brass);
      flat(M.navy, x + side * 0.042, 0.163, z, 0.039, 0.016, 0.036);
    }
  }
  for (const x of [-0.38, 0.38]) {
    soft(M.teal, x, 0.148, 0, 0.105, 0.035, 2.4, 0.006, { res: 0.8 });
    soft(M.teal, x, 0.185, 0, 0.036, 0.045, 2.4, 0.006, { res: 0.8 });
    soft(M.teal, x, 0.214, 0, 0.067, 0.02, 2.4, 0.006, { res: 0.8 });
    flat(M.steel, x, 0.2245, 0, 0.027, 0.001, 2.38);
  }
}

function tallCabinet(row, motor = false) {
  // This narrow, higher cabinet is present beside the track in both originals.
  soft(M.navy, 0.7, 0.112, 0, 0.25, 0.035, 0.57, 0.006);
  soft(M.cream, 0.7, 0.271, 0, 0.25, 0.318, 0.6, 0.014, { seg: 2 });
  soft(M.navy, 0.7, row.h - 0.029, 0, 0.253, 0.008, 0.603, 0.002);
  soft(M.cream, 0.7, row.h - 0.013, 0, 0.27, 0.026, 0.62, 0.01);
  soft(M.navy, 0.7, 0.272, 0.303, 0.218, 0.265, 0.009, 0.007);
  soft(M.cream, 0.7, 0.272, 0.31, 0.202, 0.248, 0.012, 0.007);
  label(motor ? 5 : 2, 0.7, 0.337, 0.317, 0.184, 0.092);
  cyl(M.mint, 0.74, 0.389, 0.322, 0.011, 0.008, 'z', 8);
  for (const y of [0.206, 0.254]) soft(M.steel, 0.755, y, 0.328, 0.024, 0.014, 0.024, 0.004);
  soft(M.steel, 0.755, 0.23, 0.342, 0.017, 0.062, 0.015, 0.004);
  for (const y of [0.185, 0.35]) soft(M.steel, 0.603, y, 0.322, 0.025, 0.034, 0.018, 0.004);
  for (const x of [0.61, 0.79]) for (const z of [-0.25, 0.25]) bolt(x, row.h - 0.006, z, 'y', 0.01);
  label(6, 0.7, 0.34, -0.302, 0.17, 0.085, '-z');
  for (const x of [0.64, 0.7, 0.76]) flat(M.navy, x, 0.177, -0.302, 0.012, 0.03, 0.003);
  if (!motor) {
    label(2, 0.827, 0.335, 0, 0.39, 0.13, '+x');
    for (let i = 0; i < 6; i++) flat(M.navy, 0.827, 0.206, -0.19 + i * 0.076, 0.003, 0.046, 0.014);
    for (const z of [-0.21, 0.21]) bolt(0.831, 0.26, z, 'x', 0.009);
  }
}

function snowMelter(row) {
  railwayTrack();
  tallCabinet(row);
  for (const side of [-1, 1]) {
    const x = side * 0.45;
    cyl(M.brass, x, 0.25, 0, 0.025, 2.2, 'z', 10, { bevel: 0.004 });
    for (const z of [-0.7333, 0, 0.7333]) {
      soft(M.steel, x, 0.229, z, 0.078, 0.025, 0.073, 0.006);
      cyl(M.clay, x, 0.25, z, 0.028, 0.031, 'z', 8);
    }
    // Insulated tails and protected junctions attach the rods to the controller.
    rod(M.navy, [x, 0.25, -1.1], [x, 0.14, -1.14], 0.014);
  }
  // One tee feeds both heater tails without doubled, coincident cable segments.
  rod(M.navy, [-0.45, 0.14, -1.14], [0.7, 0.14, -1.14], 0.014);
  rod(M.navy, [0.7, 0.14, -1.14], [0.7, 0.14, -0.3], 0.014);
  cyl(M.clay, 0.7, 0.14, -0.315, 0.023, 0.04, 'z', 8);
  for (const z of [-0.2, 0.2]) cyl(M.brass, 0.568, 0.173, z, 0.022, 0.04, 'x', 8);
}

function pointMotor(row) {
  railwayTrack();
  // Keep the original broad, low drive case and overlapping taller connector case.
  soft(M.navy, 0.8, 0.117, 0, 0.65, 0.034, 0.43, 0.008);
  soft(M.cream, 0.8, 0.25, 0, 0.65, 0.26, 0.45, 0.018, { seg: 2 });
  soft(M.navy, 0.8, 0.38, 0, 0.654, 0.009, 0.454, 0.003);
  soft(M.cream, 0.8, 0.392, 0, 0.675, 0.024, 0.47, 0.012);
  tallCabinet(row, true);
  for (const x of [0.51, 1.09]) for (const z of [-0.185, 0.185]) bolt(x, 0.408, z, 'y', 0.012);
  soft(M.teal, 0.979, 0.26, 0.231, 0.24, 0.158, 0.013, 0.009);
  label(6, 0.979, 0.275, 0.239, 0.216, 0.108);
  for (let i = 0; i < 5; i++) flat(M.navy, 1.127, 0.248, -0.145 + i * 0.0725, 0.003, 0.065, 0.016);
  for (const z of [-0.17, 0.17]) bolt(1.133, 0.324, z, 'x', 0.012);
  rod(M.steel, [0, 0.22, 0], [0.6, 0.22, 0], 0.034);
  cyl(M.teal, 0.48, 0.22, 0, 0.054, 0.2, 'x', 10);
  cyl(M.brass, 0.31, 0.22, 0, 0.05, 0.055, 'x', 8);
  soft(M.teal, 0.025, 0.22, 0, 0.1, 0.095, 0.13, 0.008);
  bolt(0.025, 0.278, 0, 'y', 0.023);
  cyl(M.brass, 0.025, 0.291, 0, 0.009, 0.014, 'y', 8);
  rod(M.steel, [0, 0.263, 0.035], [0.05, 0.263, 0.035], 0.005, { seg: 6 });
  soft(M.steel, -0.12, 0.188, 0, 0.26, 0.025, 0.09, 0.006);
  for (const x of [0.87, 1.055]) soft(M.steel, x, 0.112, 0.195, 0.085, 0.04, 0.1, 0.007);
  cyl(M.clay, 0.7, 0.17, -0.315, 0.024, 0.04, 'z', 8);
  rod(M.navy, [0.7, 0.17, -0.33], [0.7, 0.14, -0.47], 0.014);
}

export default async function make(row) {
  const materialSet = await surfaces();
  foundation(row);
  const code = row.short.match(/mf-(\d+)/)?.[1];
  if (code === '494') tensionMast(row);
  else if (code === '497') detectorPosts(row);
  else if (code === '491') snowMelter(row);
  else if (code === '492') rockfallPortal(row);
  else if (code === '498') gate(row);
  else if (code === '496') pointMotor(row);
  else throw new Error('Unknown prp023 asset: ' + row.short);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`${row.short}: ${points} points exceeds the bundle budget`);
  return { ...materialSet, bake: { far: 0.24, strength: 0.45 } };
}
