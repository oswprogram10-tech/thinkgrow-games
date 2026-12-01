// Farm transport bundle: keep the originals' +z end gate / blower and their -z drawbar / cab.
import { rb, slab, cyl, ring, rod, sticker, transform, fit } from './_bundle-prp156-geometry.mjs';
import { M, CROP, surfaces } from './_bundle-prp156-materials.mjs';

function wheel(x, y, z, r, outside, variant) {
  const s = Math.sign(x);
  cyl(M.tyre, x, y, z, r, 0.13, 'x', 16, 0.024);
  cyl(M.ivory, s * (Math.abs(x) + 0.071), y, z, r * 0.61, 0.022, 'x', 12, 0.005);
  cyl(M.steel, s * (outside - 0.014), y, z, r * 0.235, 0.028, 'x', 10, 0.003);
  for (let j = 0; j < 5 + variant; j++) {
    const a = j * Math.PI * 2 / (5 + variant);
    cyl(M.frame, s * (outside - 0.016), y + Math.cos(a) * r * 0.4, z + Math.sin(a) * r * 0.4, 0.012, 0.014, 'x', 6);
  }
  // Broad, quiet agricultural tread with rounded tyre shoulders underneath.
  for (let j = 0; j < 10; j++) {
    const a = (j + 0.5) * Math.PI * 2 / 10;
    const p = sticker(M.frame, x, y + Math.cos(a) * (r - 0.003), z + Math.sin(a) * (r - 0.003), 0.103, 0.036, 'up');
    transform(p, { rotX: a * 180 / Math.PI, about: [x, y + Math.cos(a) * (r - 0.003), z + Math.sin(a) * (r - 0.003)] });
  }
}

function bolt(x, y, z, facing = 'z', m = M.steel) { return cyl(m, x, y, z, 0.011, 0.008, facing, 6); }
const numberCrop = v => [8, 374 + v * 42, 118, 34];

function trailer(row, v) {
  const H = row.h, L = 2.6 + v * 0.16, front = row.d / 2, back = front - L, center = (front + back) / 2;
  const floor = 0.63, top = H, wallH = top - floor, cy = (top + floor) / 2, axleZ = 0.85051 - v * 0.04;
  rb(M.frame, 0, 0.384, center, 0.9028, 0.12, L * 0.86, 0.016);
  for (const s of [-1, 1]) {
    rb(M.frame, s * 0.48, 0.535, center, 0.065, 0.14, L - 0.08, 0.01);
    for (const dy of [0, 0.025]) rb(M.steel, s * 0.39, 0.385 + dy, axleZ, 0.055, 0.016, 0.6 - dy * 3, 0.006);
  }
  cyl(M.frame, 0, 0.32, axleZ, 0.035, 1.25, 'x', 10);
  for (const s of [-1, 1]) wheel(s * 0.61, 0.32, axleZ, 0.32, 0.71, v);

  for (let j = 0; j < 5; j++) {
    const x = (j - 2) * 0.244;
    rb(M.wood, x, 0.655, center, 0.241, 0.05, L, 0.004);
    for (const z of [back + 0.075, front - 0.075]) cyl(M.steel, x, 0.681, z, 0.007, 0.002, 'y', 6);
  }
  for (const s of [-1, 1]) {
    rb(M.paint, s * 0.594, cy, center, 0.032, wallH, L, 0.01);
    rb(M.paint, 0, cy, s > 0 ? front - 0.016 : back + 0.016, 1.22, wallH, 0.032, 0.01);
    rb(M.paint, s * 0.588, top - 0.017, center, 0.044, 0.034, L - 0.028, 0.014);
    rb(M.paint, 0, top - 0.017, s > 0 ? front - 0.02 : back + 0.02, 1.19, 0.034, 0.04, 0.013);
    rb(M.paint, s * 0.612, floor + 0.11, center, 0.018, 0.026, L - 0.11, 0.007);
    for (let j = 0; j < 3; j++) {
      const z = back + 0.14 + j * (L - 0.28) / 2;
      rb(M.paint, s * 0.613, cy - 0.026, z, 0.026, wallH - 0.09, 0.045, 0.008);
      for (const y of [floor + 0.11, top - 0.1]) bolt(s * 0.628, y, z, 'x');
    }
    sticker(M.labels, s * 0.6135, top - 0.26, center - 0.25, 0.48, 0.074, s > 0 ? '+x' : '-x', CROP.grain);
    sticker(M.labels, s * 0.614, top - 0.26, center + 0.28, 0.108, 0.032, s > 0 ? '+x' : '-x', numberCrop(v));
    rb(M.tail, s * 0.49, 0.586, front - 0.012, 0.1, 0.044, 0.02, 0.009);
    for (const z of [back + 0.23, front - 0.23]) ring(M.steel, s * 0.632, floor + 0.1, z, 0.032, 0.006, 'x', 10, 4);
  }

  // The original ivory reinforcement bars remain on the drawbar end, with one/two/three per variant.
  for (let j = 0; j <= v; j++) {
    const x = 0.366 - j * 0.366;
    rb(M.ivory, x, floor + wallH * 0.5, back - 0.006, 0.03, wallH * 0.8, 0.012, 0.004);
    for (const y of [floor + wallH * 0.14, top - wallH * 0.14]) bolt(x, y, back - 0.016, 'z', M.ivory);
  }

  // End-gate seams, compact grain hatch, hinge pins and latch levers face +z.
  rb(M.shadow, 0, floor + 0.235, front + 0.001, 0.5, 0.355, 0.005, 0.012);
  rb(M.paint, 0, floor + 0.235, front + 0.006, 0.476, 0.33, 0.009, 0.012);
  rb(M.steel, 0, floor + 0.375, front + 0.015, 0.14, 0.025, 0.023, 0.007);
  for (const s of [-1, 1]) {
    cyl(M.steel, s * 0.45, floor + 0.045, front + 0.012, 0.018, 0.13, 'x', 8);
    rb(M.steel, s * 0.515, top - 0.2, front + 0.011, 0.032, 0.13, 0.022, 0.006);
    rb(M.ivory, s * 0.515, top - 0.18, front + 0.029, 0.07, 0.019, 0.018, 0.007);
    for (const y of [floor + 0.105, floor + 0.355]) bolt(s * 0.203, y, front + 0.015);
  }
  sticker(M.labels, 0, top - 0.17, front + 0.012, 0.49, 0.058, '+z', CROP.slow);

  const hitchZ = -row.d / 2;
  rod(M.steel, [0, 0.46, back + 0.015], [0, 0.275, hitchZ + 0.09], 0.052, 10);
  rb(M.steel, 0, 0.274, hitchZ + 0.085, 0.14, 0.095, 0.17, 0.025);
  cyl(M.frame, 0, 0.325, hitchZ + 0.052, 0.027, 0.005, 'y', 10);
  rb(M.ivory, 0, 0.346, hitchZ + 0.105, 0.039, 0.02, 0.1, 0.008);
  const jackZ = back - 0.32;
  cyl(M.steel, 0, 0.21, jackZ, 0.023, 0.38, 'y', 8);
  rb(M.steel, 0, 0.02, jackZ, 0.2, 0.04, 0.2, 0.008);
  rod(M.steel, [0, 0.407, jackZ], [0.11, 0.407, jackZ], 0.012, 6);
  cyl(M.frame, 0.11, 0.432, jackZ, 0.016, 0.06, 'y', 8);
  ring(M.steel, -0.08, 0.28, hitchZ + 0.21, 0.047, 0.007, 'x', 10, 4);
  ring(M.steel, -0.08, 0.23, hitchZ + 0.25, 0.037, 0.007, 'x', 10, 4);
}

function sprayer(row, v) {
  const baseY = 0.2827290945327288, tankY = baseY + 0.64, fanY = baseY + 0.65;
  const cabZ = -(0.84 + v * 0.0455), cabD = 0.72 + v * 0.039, top = 1.4012290945327288 + v * 0.025;
  const cabinH = top - 0.7412290945327288, cabinFront = cabZ - cabD * 0.48, cabinBack = cabZ + cabD * 0.48;
  rb(M.frame, 0, baseY + 0.058, 0, 0.777, 0.12, 2.064 + v * 0.1118, 0.018);
  for (const s of [-1, 1]) {
    rb(M.frame, s * 0.37, 0.465, 0, 0.055, 0.08, row.d - 0.26, 0.009);
    for (const z of [-1, 1]) {
      const wz = z * (0.768 + v * 0.0416);
      if (s > 0) cyl(M.frame, 0, baseY, wz, 0.035, 1.08, 'x', 10);
      wheel(s * 0.525, baseY, wz, baseY, 0.625, v);
    }
  }

  rb(M.paint, 0, 0.601229, cabZ, 1.05, 0.3, cabD, 0.025);
  rb(M.paint, 0, (top + 0.741229) / 2, cabZ, 0.9555, cabinH, cabD * 0.96, 0.019);
  // Coloured roof, door panels and mirrors retain each individual original's body colour.
  rb(M.paint, 0, top - 0.019, cabZ, 0.985, 0.038, cabD * 0.98, 0.013);
  for (const s of [-1, 1]) {
    sticker(M.glass, s * 0.4788, (top - 0.06 + 0.811229) / 2, cabZ, cabD * 0.79, cabinH - 0.13, s > 0 ? '+x' : '-x');
    rb(M.shadow, s * 0.526, 0.604, cabZ, 0.004, 0.225, cabD * 0.78, 0.004);
    rb(M.paint, s * 0.53, 0.604, cabZ, 0.006, 0.207, cabD * 0.74, 0.004);
    rb(M.handle, s * 0.539, 0.651229, cabZ + cabD * 0.08, 0.022, 0.025, 0.13, 0.008);
    rb(M.ivory, s * 0.483, 0.781229, cabZ, 0.035, 0.025, 0.16, 0.006);
    rod(M.seal, [s * 0.47775, 0.821229, cabinFront + 0.17], [s * 0.586, 0.821229, cabinFront + 0.17], 0.012, 6);
    rb(M.paint, s * 0.59775, 0.841229, cabinFront + 0.17, 0.11, 0.08, 0.1, 0.014);
    sticker(M.glass, s * 0.598, 0.846, cabinFront + 0.118, 0.075, 0.046, '-z');
    rb(M.steel, s * 0.539, 0.447, cabZ + 0.08, 0.12, 0.035, 0.25, 0.008);
    sticker(M.labels, s * 0.539, 0.466, cabZ + 0.08, 0.1, 0.21, 'up', CROP.grip);
    sticker(M.labels, s * 0.536, 0.584, cabZ + 0.015, 0.29, 0.045, s > 0 ? '+x' : '-x', CROP.orchard);
    sticker(M.labels, s * 0.536, 0.528, cabZ + 0.015, 0.09, 0.026, s > 0 ? '+x' : '-x', numberCrop(v));
    for (const y of [0.552, 0.69]) cyl(M.steel, s * 0.535, y, cabZ - cabD * 0.34, 0.009, 0.052, 'y', 6);
    for (const z of [cabZ - cabD * 0.29, cabZ + cabD * 0.29]) bolt(s * 0.537, 0.515, z, 'x');
  }
  for (const s of [-1, 1]) sticker(M.glass, 0, (top - 0.06 + 0.811229) / 2,
    s > 0 ? cabinBack + 0.001 : cabinFront - 0.001, 0.82175, cabinH - 0.13, s > 0 ? '+z' : '-z');
  // One / two / three original ivory equipment slats behind the cab.
  for (let j = 0; j <= v; j++) rb(M.ivory, 0, 0.751229, cabZ + cabD / 2 + 0.035 + j * 0.035,
    0.819, 0.045, 0.025, 0.006);
  const wiper = rb(M.seal, 0.06, 0.87, cabinFront - 0.005, 0.36, 0.012, 0.012, 0.004);
  transform(wiper, { rotZ: -11, about: [0.06, 0.87, cabinFront - 0.005] });
  rod(M.steel, [-0.1, 0.78, cabinFront - 0.007], [0.03, 0.87, cabinFront - 0.007], 0.006, 6);

  // The tank remains a single coloured drum, in the original position, with narrow service straps.
  cyl(M.paint, 0, tankY, 0.25, 0.46, 0.8, 'z', 20, 0.018);
  for (const z of [-0.065, 0.565]) {
    ring(M.steel, 0, tankY, z, 0.461, 0.011, 'z', 20, 4);
    rb(M.steel, 0, 0.532729, z + 0.055, 0.72, 0.22, 0.1, 0.013);
  }
  for (const s of [-1, 1]) {
    sticker(M.labels, s * 0.464, tankY, 0.23, 0.42, 0.067, s > 0 ? '+x' : '-x', CROP.orchard);
    sticker(M.labels, s * 0.463, tankY - 0.13, 0.31, 0.2, 0.057, s > 0 ? '+x' : '-x', CROP.service);
  }
  cyl(M.ivory, 0.18, 1.351, 0.09, 0.068, 0.04, 'y', 12, 0.005);
  rb(M.steel, 0.18, 1.376, 0.09, 0.09, 0.017, 0.023, 0.005);
  cyl(M.steel, 0.448, 0.64, 0.15, 0.063, 0.24, 'z', 10, 0.008);
  ring(M.tyre, 0.465, 0.682, 0.3, 0.103, 0.014, 'x', 16, 5);
  cyl(M.brass, 0.452, 0.78, 0.06, 0.022, 0.09, 'y', 8);
  cyl(M.steel, 0.487, 0.802, 0.075, 0.058, 0.026, 'x', 12, 0.004);
  sticker(M.labels, 0.502, 0.802, 0.075, 0.096, 0.096, '+x', CROP.gauge);
  sticker(M.labels, -0.465, tankY, -0.025, 0.041, 0.28, '-x', CROP.level);
  slab(M.steel, 0.488, 0.659, 0.294, 0.027, 0.063, 0.027);
  slab(M.ivory, 0.488, 0.697, 0.294, 0.085, 0.018, 0.022);

  cyl(M.steel, 0, fanY, 0.76, 0.405, 0.24, 'z', 16, 0.012);
  const fanStretch = (1.4054 - fanY) / 0.48;
  cyl(M.steel, 0, fanY, 0.935, 0.48, 0.13, 'z', 24, 0.01, fanStretch);
  cyl(M.steel, 0, fanY, 1.006, 0.439, 0.014, 'z', 20);
  const blades = 5 + v;
  for (let i = 0; i < blades; i++) {
    const a = i * Math.PI * 2 / blades;
    const blade = rb(M.frame, Math.cos(a) * 0.194, fanY + Math.sin(a) * 0.194, 1.073, 0.335, 0.055, 0.055, 0.014);
    transform(blade, { rotZ: a * 180 / Math.PI, about: [Math.cos(a) * 0.194, fanY + Math.sin(a) * 0.194, 1.073] });
  }
  cyl(M.steel, 0, fanY, 1.072, 0.065, 0.1, 'z', 12, 0.006);
  bolt(0, fanY, 1.125, 'z', M.ivory);
  ring(M.steel, 0, fanY, 1.112, 0.405, 0.009, 'z', 24, 4);
  for (const a of [0, Math.PI / 2]) rod(M.steel,
    [Math.cos(a) * -0.397, fanY + Math.sin(a) * -0.397, 1.12],
    [Math.cos(a) * 0.397, fanY + Math.sin(a) * 0.397, 1.12], 0.005, 6);
  for (let i = 0; i < 6 + v; i++) {
    const a = (i + 0.5) * Math.PI * 2 / (6 + v);
    cyl(M.brass, Math.cos(a) * 0.451, fanY + Math.sin(a) * 0.446, 1.003, 0.017, 0.032, 'z', 6);
  }

  for (const s of [-1, 1]) {
    const z = s * (row.d / 2 - 0.0425);
    rb(M.steel, 0, 0.437229, z, 0.945, 0.08, 0.07, 0.012);
    for (const x of [-0.36, 0.36]) rb(s > 0 ? M.tail : M.head, x, 0.587229, s * (row.d / 2 - 0.0125), 0.122, 0.09, 0.025, 0.012);
  }
  const frontZ = cabZ - cabD / 2;
  for (const y of [0.54, 0.568, 0.596]) slab(M.shadow, 0, y, frontZ - 0.003, 0.28, 0.009, 0.006);
  sticker(M.labels, 0, 0.468, -row.d / 2 + 0.004, 0.235, 0.054, '-z', CROP.plate);
}

export default async function make(row) {
  const v = Number(row.short.match(/-(\d{3})-v1$/)[1]) - 1;
  const result = await surfaces(row);
  if (row.short.includes('grain-trailer')) trailer(row, v); else sprayer(row, v);
  fit(row);
  return { ...result, bake: { far: 0.13, strength: 0.16, rays: 48 } };
}
