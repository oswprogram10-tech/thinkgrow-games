import { allParts } from '../../kit.mjs';

const SOURCE = {
  deerCoat: [0.545724452, 0.407240212, 0.262250662, 1],
  foxCoat: [0.571124852, 0.356400132, 0.194617838, 1],
  ivory: [0.806952238, 0.760524511, 0.651405632, 1],
  detail: [0.0930589661, 0.124771819, 0.147027269, 1],
  eye: [0.0612460524, 0.0865004584, 0.104616486, 1],
  rose: [0.672443151, 0.439657182, 0.407240212, 1],
  glint: [0.921581864, 0.838799, 0.715693474, 1],
};

function pushMesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, cx, cy, cz, rx, ry, rz, sides = 12, rings = 8) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= rings; i++) {
    const theta = Math.PI * i / rings, sy = Math.cos(theta), sr = i === 0 || i === rings ? 0 : Math.sin(theta);
    for (let j = 0; j <= sides; j++) {
      const phi = 2 * Math.PI * j / sides, sx = sr * Math.cos(phi), sz = sr * Math.sin(phi);
      P.push(cx + rx * sx, cy + ry * sy, cz + rz * sz);
      const nx = sx / rx, ny = sy / ry, nz = sz / rz, n = Math.hypot(nx, ny, nz) || 1;
      N.push(nx / n, ny / n, nz / n);
      U.push(j / sides, i / rings);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  return pushMesh(material, P, N, U, I);
}

function unit(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return v.map((x) => x / l);
}

function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

function tapered(material, from, to, r0, r1, sides = 9, bands = 3) {
  const axis = unit(to.map((v, i) => v - from[i]));
  const ref = Math.abs(axis[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = cross(axis, u), P = [], N = [], U = [], I = [];
  for (let row = 0; row <= bands; row++) {
    const t = row / bands, radius = r0 + (r1 - r0) * t;
    for (let j = 0; j <= sides; j++) {
      const a = 2 * Math.PI * j / sides, radial = [u[0] * Math.cos(a) + v[0] * Math.sin(a), u[1] * Math.cos(a) + v[1] * Math.sin(a), u[2] * Math.cos(a) + v[2] * Math.sin(a)];
      P.push(...from.map((x, k) => x + (to[k] - x) * t + radial[k] * radius));
      const slope = (r0 - r1) / Math.max(1e-6, Math.hypot(...to.map((x, k) => x - from[k])));
      const normal = unit(radial.map((x, k) => x + axis[k] * slope));
      N.push(...normal); U.push(j / sides, t);
    }
  }
  for (let row = 0; row < bands; row++) for (let j = 0; j < sides; j++) {
    const a = row * (sides + 1) + j, b = a + 1, d = a + sides + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  const startCenter = P.length / 3;
  P.push(...from); N.push(...axis.map((x) => -x)); U.push(0.5, 0.5);
  const endCenter = P.length / 3;
  P.push(...to); N.push(...axis); U.push(0.5, 0.5);
  for (let j = 0; j < sides; j++) {
    I.push(startCenter, j + 1, j);
    const last = bands * (sides + 1) + j;
    I.push(endCenter, last, last + 1);
  }
  return pushMesh(material, P, N, U, I);
}

function eyePair({ white, pupil, glint, x, y, z, scale = 1 }) {
  for (const side of [-1, 1]) {
    ellipsoid(white, side * x, y, z, 0.021 * scale, 0.026 * scale, 0.013 * scale, 10, 6);
    ellipsoid(pupil, side * x, y, z + 0.010 * scale, 0.013 * scale, 0.017 * scale, 0.009 * scale, 10, 6);
    ellipsoid(glint, side * (x - 0.003 * scale), y + 0.006 * scale, z + 0.017 * scale, 0.004 * scale, 0.005 * scale, 0.003 * scale, 8, 4);
  }
}

function deer(row) {
  const coat = 0, ivory = 1, hoof = 2, rose = 3, dark = 4, glint = 5;
  const materials = [
    { name: 'original deer coat', color: SOURCE.deerCoat },
    { name: 'original ivory antler and eye accents', color: SOURCE.ivory },
    { name: 'original dark hoof details', color: SOURCE.detail },
    { name: 'original rose facial detail', color: SOURCE.rose },
    { name: 'original dark eyes', color: SOURCE.eye },
    { name: 'original warm eye glints', color: SOURCE.glint },
  ];

  // Long, deep torso, rounded haunches, and a raised shoulder preserve the stag's original silhouette.
  ellipsoid(coat, 0, 0.91, -0.075, 0.22, 0.29, 0.51, 16, 10);
  ellipsoid(coat, -0.105, 0.84, -0.34, 0.125, 0.235, 0.235, 12, 8);
  ellipsoid(coat, 0.105, 0.84, -0.34, 0.125, 0.235, 0.235, 12, 8);
  ellipsoid(coat, 0, 0.96, 0.30, 0.18, 0.245, 0.235, 12, 8);
  tapered(coat, [0, 1.00, 0.30], [0, 1.48, 0.59], 0.145, 0.105, 12, 4);
  ellipsoid(coat, 0, 1.49, 0.635, 0.135, 0.15, 0.16, 14, 9);
  ellipsoid(coat, 0, 1.365, 0.815, 0.088, 0.077, 0.09, 12, 7);
  ellipsoid(hoof, 0, 1.37, row.d / 2 - 0.012, 0.018, 0.014, 0.012, 10, 6);
  ellipsoid(rose, 0, 1.315, 0.885, 0.018, 0.009, 0.025, 10, 5);
  eyePair({ white: ivory, pupil: dark, glint, x: 0.102, y: 1.51, z: 0.741, scale: 0.8 });

  // Broad ears with inset rose inner surfaces.
  for (const side of [-1, 1]) {
    tapered(coat, [side * 0.095, 1.56, 0.59], [side * 0.165, 1.72, 0.575], 0.048, 0.012, 9, 3);
    ellipsoid(rose, side * 0.14, 1.635, 0.608, 0.019, 0.061, 0.009, 10, 6);
  }

  // Forked, tapering antlers: ivory remains confined to the antlers as on the source animal.
  for (const side of [-1, 1]) {
    tapered(ivory, [side * 0.075, 1.625, 0.595], [side * 0.135, 2.09, 0.62], 0.037, 0.024, 8, 4);
    tapered(ivory, [side * 0.135, 2.09, 0.62], [side * 0.195, row.h, 0.64], 0.024, 0, 8, 3);
    tapered(ivory, [side * 0.103, 1.82, 0.61], [side * 0.178, 1.94, 0.61], 0.027, 0.014, 8, 2);
    tapered(ivory, [side * 0.178, 1.94, 0.61], [side * row.w / 2, 2.04, 0.61], 0.014, 0, 8, 2);
    tapered(ivory, [side * 0.125, 2.00, 0.62], [side * 0.085, 2.15, 0.62], 0.02, 0, 8, 2);
  }

  // Four fine legs meet the body and end in split, dark hooves above the floor.
  for (const xSide of [-1, 1]) for (const front of [false, true]) {
    const x = xSide * 0.145, z = front ? 0.255 : -0.43;
    const kneeY = front ? 0.36 : 0.34, kneeZ = z + (front ? -0.015 : 0.02);
    ellipsoid(coat, x, 0.61, z, 0.042, 0.095, 0.054, 9, 6);
    tapered(coat, [x, 0.67, z], [xSide * 0.15, kneeY, kneeZ], 0.033, 0.024, 8, 3);
    tapered(coat, [xSide * 0.15, kneeY, kneeZ], [xSide * 0.155, 0.075, z + (front ? -0.02 : 0.035)], 0.024, 0.015, 8, 4);
    ellipsoid(hoof, xSide * 0.155, 0.034, z + (front ? -0.02 : 0.035), 0.043, 0.034, 0.063, 10, 6);
    // A narrow central cleft gives each hoof a readable cloven profile.
    ellipsoid(coat, xSide * 0.155, 0.033, z + (front ? -0.02 : 0.035) + 0.046, 0.003, 0.021, 0.015, 8, 4);
  }

  // A compact tail and small coat tufts add finish without changing the body outline.
  tapered(coat, [0, 0.96, -0.48], [0, 0.99, -row.d / 2], 0.052, 0, 9, 4);
  for (const side of [-1, 1]) {
    ellipsoid(coat, side * 0.17, 0.91, -0.10, 0.044, 0.10, 0.21, 10, 6);
    ellipsoid(coat, side * 0.145, 1.02, 0.36, 0.04, 0.12, 0.12, 10, 6);
  }
  return { materials, textures: [] };
}

function fox(row) {
  const coat = 0, ivory = 1, dark = 2, rose = 3, eye = 4, glint = 5;
  const materials = [
    { name: 'original fox russet coat', color: SOURCE.foxCoat },
    { name: 'original ivory tail tip and eye accents', color: SOURCE.ivory },
    { name: 'original dark muzzle details', color: SOURCE.detail },
    { name: 'original rose inner ears and mouth', color: SOURCE.rose },
    { name: 'original dark eyes', color: SOURCE.eye },
    { name: 'original warm eye glints', color: SOURCE.glint },
  ];

  ellipsoid(coat, 0, 0.275, 0.12, row.w / 2, 0.18, 0.34, 16, 10);
  ellipsoid(coat, -0.064, 0.245, -0.035, 0.066, 0.14, 0.13, 11, 7);
  ellipsoid(coat, 0.064, 0.245, -0.035, 0.066, 0.14, 0.13, 11, 7);
  ellipsoid(coat, 0, 0.31, 0.355, 0.105, 0.145, 0.16, 12, 8);
  tapered(coat, [0, 0.335, 0.39], [0, 0.435, 0.51], 0.084, 0.075, 11, 3);
  ellipsoid(coat, 0, 0.452, 0.535, 0.094, 0.096, 0.108, 13, 8);
  ellipsoid(coat, 0, 0.425, 0.647, 0.053, 0.039, 0.049, 11, 6);
  ellipsoid(dark, 0, 0.427, row.d / 2 - 0.005, 0.013, 0.011, 0.005, 9, 5);
  ellipsoid(rose, 0, 0.398, 0.687, 0.018, 0.007, 0.012, 9, 5);
  eyePair({ white: ivory, pupil: eye, glint, x: 0.066, y: 0.466, z: 0.603, scale: 0.74 });

  // Pointed ears and visibly inset pink inner fur.
  for (const side of [-1, 1]) {
    tapered(coat, [side * 0.052, 0.493, 0.50], [side * 0.071, row.h, 0.49], 0.036, 0, 9, 3);
    ellipsoid(rose, side * 0.062, 0.531, 0.522, 0.014, 0.036, 0.006, 9, 5);
    ellipsoid(coat, side * 0.07, 0.412, 0.58, 0.035, 0.052, 0.058, 10, 6);
  }

  // The long rear brush remains russet with the source's pale terminal tip.
  tapered(coat, [0, 0.29, -0.13], [0, 0.30, -0.36], 0.098, 0.096, 10, 4);
  tapered(coat, [0, 0.30, -0.36], [0, 0.335, -0.545], 0.096, 0.069, 10, 4);
  tapered(ivory, [0, 0.335, -0.545], [0, 0.375, -row.d / 2], 0.069, 0, 10, 4);

  // Short legs and softly rounded paws stay clearly below the belly.
  for (const side of [-1, 1]) for (const front of [false, true]) {
    const x = side * 0.079, z = front ? 0.345 : -0.055, pawZ = z + (front ? 0.018 : -0.008);
    ellipsoid(coat, x, 0.205, z, 0.037, 0.087, 0.047, 9, 6);
    tapered(coat, [x, 0.205, z], [x * 1.04, 0.055, pawZ], 0.025, 0.017, 8, 3);
    ellipsoid(coat, x * 1.04, 0.032, pawZ, 0.038, 0.032, 0.057, 9, 5);
  }
  return { materials, textures: [] };
}

function rabbit(row) {
  const ivory = 0, dark = 1, rose = 2, glint = 3;
  const materials = [
    { name: 'original ivory rabbit coat', color: SOURCE.ivory },
    { name: 'original dark eyes', color: SOURCE.eye },
    { name: 'original rose nose and ear detail', color: SOURCE.rose },
    { name: 'original warm eye glints', color: SOURCE.glint },
  ];

  ellipsoid(ivory, 0, 0.18, -0.025, row.w / 2, 0.14, 0.19, 15, 9);
  ellipsoid(ivory, -0.076, 0.17, -0.09, 0.078, 0.125, 0.10, 12, 8);
  ellipsoid(ivory, 0.076, 0.17, -0.09, 0.078, 0.125, 0.10, 12, 8);
  ellipsoid(ivory, 0, 0.305, 0.135, 0.086, 0.082, 0.09, 13, 8);
  ellipsoid(ivory, -0.027, 0.286, 0.205, 0.037, 0.027, 0.029, 10, 6);
  ellipsoid(ivory, 0.027, 0.286, 0.205, 0.037, 0.027, 0.029, 10, 6);
  ellipsoid(rose, 0, 0.304, row.d / 2 - 0.0075, 0.012, 0.009, 0.0075, 9, 5);
  tapered(rose, [0, 0.297, 0.222], [0, 0.282, 0.238], 0.003, 0.002, 7, 2);
  tapered(rose, [0, 0.282, 0.238], [-0.012, 0.275, 0.24], 0.002, 0, 7, 2);
  tapered(rose, [0, 0.282, 0.238], [0.012, 0.275, 0.24], 0.002, 0, 7, 2);

  // Large glossy eyes, upright ears and pink inset panels retain the rabbit's recognizable face.
  for (const side of [-1, 1]) {
    ellipsoid(dark, side * 0.052, 0.327, 0.207, 0.014, 0.02, 0.014, 10, 6);
    ellipsoid(glint, side * 0.048, 0.334, 0.219, 0.004, 0.005, 0.003, 8, 4);
    const earX = side * 0.037;
    ellipsoid(ivory, earX, 0.379, 0.115, 0.03, 0.0502, 0.024, 11, 7);
    ellipsoid(rose, earX, 0.379, 0.137, 0.015, 0.035, 0.006, 9, 6);
  }

  // Four tucked legs and soft paws meet the floor; the rear puff reaches the original back boundary.
  for (const side of [-1, 1]) for (const front of [false, true]) {
    const x = side * (front ? 0.082 : 0.105), z = front ? 0.10 : -0.145;
    ellipsoid(ivory, x, 0.087, z, 0.035, 0.075, 0.039, 9, 6);
    ellipsoid(ivory, x, 0.032, z + (front ? 0.016 : -0.005), 0.044, 0.032, 0.058, 9, 5);
  }
  ellipsoid(ivory, 0, 0.19, -row.d / 2 + 0.0225, 0.026, 0.028, 0.0225, 10, 6);
  // Tiny cheek-fur lobes soften the head-to-body transition without altering its outline.
  ellipsoid(ivory, -0.071, 0.285, 0.16, 0.023, 0.036, 0.04, 9, 5);
  ellipsoid(ivory, 0.071, 0.285, 0.16, 0.023, 0.036, 0.04, 9, 5);
  return { materials, textures: [] };
}

export default async function make(row) {
  if (row.short === 'animals-forestanimal-003') return deer(row);
  if (row.short === 'animals-forestanimal-002') return fox(row);
  if (row.short === 'animals-forestanimal-001') return rabbit(row);
  throw new Error(`unknown prp236 animal: ${row.short}`);
}
