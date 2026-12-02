import { allParts } from '../../kit.mjs';
import { original } from './_bundle-prp235-source.mjs';

const rgb = {
  ivory: [208, 192, 168], pale: [232, 216, 184], dark: [24, 32, 40], eye: [16, 24, 24],
  glint: [235, 214, 183], cowSpot: [104, 88, 72], cowSpotLight: [152, 144, 120], pink: [168, 112, 104],
  goat: [144, 120, 88], duckOrange: [152, 120, 56], heron: [104, 128, 136],
  turtle: [80, 120, 72], shell: [152, 160, 104], belly: [168, 152, 88],
};
const mats = ['ivory', 'pale', 'dark', 'eye', 'glint', 'cowSpot', 'cowSpotLight', 'pink', 'goat', 'duckOrange', 'heron', 'turtle', 'shell', 'belly'];
const materialIndex = Object.fromEntries(mats.map((m, i) => [m, i]));
const materials = mats.map(name => ({ name, color: [...rgb[name].map(x => x / 255), 1] }));
const P = (m, x, y, z, sx, sy, sz, rz = 0, ry = 0, detail = false) => {
  const lat = detail ? 5 : 7, lon = detail ? 8 : 10, pos = [], norm = [], uv = [], idx = [];
  const az = rz * Math.PI / 180, ay = ry * Math.PI / 180, ca = Math.cos(az), sa = Math.sin(az), cy = Math.cos(ay), syaw = Math.sin(ay);
  for (let j = 0; j <= lat; j++) {
    const v = j / lat, phi = Math.PI * v, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let i = 0; i <= lon; i++) {
      const u = i / lon, theta = u * Math.PI * 2, nx = sp * Math.cos(theta), nz = sp * Math.sin(theta), ny = cp;
      let px = nx * sx / 2, py = ny * sy / 2, pz = nz * sz / 2;
      let qx = px * ca - py * sa, qy = px * sa + py * ca; px = qx; py = qy;
      qx = px * cy + pz * syaw; const qz = -px * syaw + pz * cy; px = qx; pz = qz;
      let vx = nx, vy = ny, vz = nz; qx = vx * ca - vy * sa; qy = vx * sa + vy * ca; vx = qx; vy = qy;
      qx = vx * cy + vz * syaw; const vz2 = -vx * syaw + vz * cy; vx = qx; vz = vz2;
      const vl = Math.hypot(vx, vy, vz) || 1;
      pos.push(x + px, y + py, z + pz); norm.push(vx / vl, vy / vl, vz / vl); uv.push(u, v);
    }
  }
  for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
    const a = j * (lon + 1) + i, b = a + lon + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const lo = [x - sx / 2, y - sy / 2, z - sz / 2], hi = [x + sx / 2, y + sy / 2, z + sz / 2];
  allParts().push({ material: materialIndex[m], positions: pos, normals: norm, uvs: uv, indices: idx, box: { min: lo, max: hi } });
};

const eyePair = (x, y, z, spread, size, front = 1) => {
  for (const side of [-1, 1]) {
    P('eye', side * spread, y, z, size, size, size * 0.72, 0, 0, true);
    P('glint', side * spread - side * size * 0.12, y + size * 0.13, z + size * 0.34 * front, size * 0.22, size * 0.22, size * 0.18, 0, 0, true);
  }
};

function makeCow({ w, d, h }) {
  const yBody = h * 0.524, zBody = -d * 0.023;
  P('ivory', 0, yBody, zBody, w * 0.88, h * 0.36, d * 0.63);
  P('ivory', 0, h * 0.705, d * 0.292, w * 0.45, h * 0.31, d * 0.22, -8);
  P('ivory', 0, h * 0.826, d * 0.348, w * 0.49, h * 0.265, d * 0.22, -5);
  P('pale', 0, h * 0.737, d * 0.426, w * 0.39, h * 0.135, d * 0.20);
  P('pink', 0, h * 0.37, -d * 0.04, w * 0.29, h * 0.12, d * 0.19);
  // Four attached, tapered-looking legs and rounded split hooves.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * w * 0.274, z = sz < 0 ? -d * 0.225 : d * 0.155, top = sz < 0 ? h * 0.45 : h * 0.50, len = top - h * 0.045;
    P('ivory', x, (top + h * 0.045) / 2, z, w * 0.155, len, w * 0.145, sx * 2, 0, true);
    P('dark', x, h * 0.026, z, w * 0.16, h * 0.052, w * 0.16, 0, 0, true);
    P('cowSpot', x - sx * w * 0.043, h * 0.027, z + 0.001, w * 0.025, h * 0.025, w * 0.14, 0, 0, true);
  }
  // Hide markings follow the back and visible flanks, matching the source's warm brown patches.
  for (const side of [-1, 1]) {
    P('cowSpot', side * w * 0.24, h * 0.66, -d * 0.12, w * 0.05, h * 0.17, d * 0.21, -8, 0, true);
    P('cowSpotLight', side * w * 0.20, h * 0.678, -d * 0.295, w * 0.04, h * 0.12, d * 0.13, 7, -10, true);
    P('cowSpot', side * w * 0.175, h * 0.61, -d * 0.006, w * 0.04, h * 0.10, d * 0.11, 10, 5, true);
    // Broad ears and short upturned horns sit within the original head/ear outline.
    P('ivory', side * w * 0.31, h * 0.906, d * 0.315, w * 0.18, h * 0.07, d * 0.09, side * -16, side * -12, true);
    P('pink', side * w * 0.31, h * 0.906, d * 0.356, w * 0.105, h * 0.027, d * 0.034, side * -16, side * -12, true);
    P('pale', side * w * 0.245, h * 0.949, d * 0.31, w * 0.105, h * 0.13, d * 0.08, side * -15, side * 22, true);
    P('ivory', side * w * 0.22, h * 0.94, d * 0.302, w * 0.055, h * 0.10, d * 0.052, side * -15, side * 20, true);
    P('dark', side * w * 0.111, h * 0.846, d * 0.487, 0.024, 0.018, 0.012, 0, 0, true);
  }
  eyePair(w * 0.19, h * 0.857, d * 0.453, w * 0.11, 0.055);
  // Rear tail, swaying slightly to the left, with a dark tuft.
  P('ivory', -w * 0.15, h * 0.39, -d * 0.355, 0.075, h * 0.43, 0.085, -15, -18);
  P('dark', -w * 0.18, h * 0.12, -d * 0.486, 0.08, 0.13, 0.065, -8, -12, true);
  // Small udder teats and a leather-toned neck band with a quiet clapper.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) P('pink', sx * w * 0.06, h * 0.315, -d * 0.038 + sz * d * 0.045, 0.035, 0.075, 0.035, 0, 0, true);
  P('cowSpotLight', 0, h * 0.722, d * 0.307, w * 0.34, 0.04, 0.045, -8, 0, true);
  P('cowSpot', 0, h * 0.698, d * 0.324, 0.065, 0.075, 0.055, 0, 0, true);
}

function makeSheep({ w, d, h }) {
  const bodyY = h * 0.524, bodyZ = -d * 0.043;
  P('ivory', 0, bodyY, bodyZ, w * 0.92, h * 0.34, d * 0.66);
  // Close-set rounded fleece locks recreate the sheep's distinctive scalloped wool outline.
  const rows = [
    { y: bodyY + h * 0.112, z: [-0.255, -0.085, 0.085, 0.255], x: 0.125 },
    { y: bodyY + h * 0.012, z: [-0.30, -0.12, 0.08, 0.27], x: 0.232 },
    { y: bodyY - h * 0.115, z: [-0.23, -0.035, 0.16], x: 0.19 },
  ];
  for (let r = 0; r < rows.length; r++) for (const side of [-1, 1]) for (let i = 0; i < rows[r].z.length; i++) {
    const row = rows[r], z = bodyZ + row.z[i] * d, x = side * row.x * w;
    const sc = r === 1 ? 0.26 : 0.24;
    P((i + r) % 3 ? 'ivory' : 'pale', x, row.y, z, w * sc, h * 0.14, d * (r === 1 ? 0.16 : 0.17), side * 4, 0, true);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * w * 0.29, z = sz < 0 ? -d * 0.23 : d * 0.15, top = h * 0.51, bottom = 0.055;
    P('ivory', x, (top + bottom) / 2, z, w * 0.13, top - bottom, w * 0.13, sx * 2, 0);
    P('dark', x, 0.025, z, w * 0.13, 0.05, w * 0.13, 0, 0, true);
  }
  // Fleece hood, rounded face, little soft ears and muzzle.
  P('ivory', 0, h * 0.83, d * 0.31, w * 0.46, h * 0.24, d * 0.22);
  P('pale', 0, h * 0.78, d * 0.382, w * 0.30, h * 0.18, d * 0.15);
  P('ivory', 0, h * 0.755, d * 0.443, w * 0.22, h * 0.105, d * 0.08, 0, 0, true);
  for (const side of [-1, 1]) {
    P('pale', side * w * 0.40, h * 0.83, d * 0.29, w * 0.19, h * 0.075, d * 0.105, side * -10, side * -15, true);
    P('pink', side * w * 0.40, h * 0.83, d * 0.33, w * 0.11, h * 0.028, d * 0.025, side * -10, side * -15, true);
    P('eye', side * w * 0.125, h * 0.85, d * 0.459, 0.026, 0.03, 0.018, 0, 0, true);
    P('glint', side * w * 0.13, h * 0.861, d * 0.468, 0.007, 0.008, 0.006, 0, 0, true);
  }
  P('dark', -0.018, h * 0.78, d * 0.486, 0.024, 0.014, 0.009, 0, 0, true);
  P('dark', 0.018, h * 0.78, d * 0.486, 0.024, 0.014, 0.009, 0, 0, true);
  P('ivory', 0, h * 0.76, -d * 0.36, 0.12, 0.15, 0.12, 0, -8, true);
}

function makeGoat({ w, d, h }) {
  const y = h * 0.463, z = d * 0.048;
  P('goat', 0, y, z, w * 0.90, h * 0.34, d * 0.61);
  P('goat', 0, h * 0.683, d * 0.285, w * 0.39, h * 0.32, d * 0.24, -8);
  P('goat', 0, h * 0.741, d * 0.358, w * 0.53, h * 0.235, d * 0.25, -3);
  P('pale', 0, h * 0.695, d * 0.444, w * 0.40, h * 0.12, d * 0.20);
  P('pale', 0, h * 0.542, d * 0.31, w * 0.44, h * 0.20, d * 0.25);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * w * 0.275, zz = sz < 0 ? -d * 0.19 : d * 0.18, top = sz < 0 ? h * 0.45 : h * 0.48, bottom = 0.045;
    P('goat', x, (top + bottom) / 2, zz, w * 0.15, top - bottom, w * 0.14, sx * 2, 0);
    P('dark', x, 0.024, zz, w * 0.15, 0.048, w * 0.15, 0, 0, true);
  }
  for (const side of [-1, 1]) {
    P('goat', side * w * 0.35, h * 0.795, d * 0.30, w * 0.26, h * 0.072, d * 0.09, side * -20, side * -18);
    P('pale', side * w * 0.35, h * 0.795, d * 0.34, w * 0.14, h * 0.026, d * 0.028, side * -20, side * -18, true);
    // Two gently swept, tapered horns are built up in overlapping small joints.
    P('pale', side * w * 0.17, h * 0.88, d * 0.27, w * 0.14, h * 0.22, d * 0.13, side * 12, side * 20);
    P('ivory', side * w * 0.205, h * 0.966, d * 0.255, w * 0.075, h * 0.12, d * 0.07, side * 18, side * 22, true);
  }
  P('pale', 0, h * 0.58, d * 0.412, w * 0.13, h * 0.19, d * 0.12, 12, 0);
  P('pale', 0, h * 0.48, d * 0.448, w * 0.09, h * 0.12, d * 0.09, 12, 0, true);
  eyePair(w * 0.135, h * 0.765, d * 0.424, w * 0.12, 0.032);
  P('dark', -0.014, h * 0.70, d * 0.531, 0.021, 0.014, 0.008, 0, 0, true);
  P('dark', 0.014, h * 0.70, d * 0.531, 0.021, 0.014, 0.008, 0, 0, true);
  P('goat', 0, h * 0.37, -d * 0.315, 0.07, h * 0.36, 0.08, -12, -15);
  P('dark', 0, h * 0.11, -d * 0.41, 0.085, 0.11, 0.07, -10, -12, true);
  P('goat', 0, h * 0.59, d * 0.285, w * 0.30, 0.032, 0.05, -8, 0, true);
  P('cowSpot', 0, h * 0.56, d * 0.31, 0.045, 0.06, 0.05, 0, 0, true);
}

function makeDuck({ w, d, h }) {
  P('ivory', 0, h * 0.51, -d * 0.03, w * 0.83, h * 0.46, d * 0.60, -4);
  P('ivory', 0, h * 0.66, d * 0.105, w * 0.61, h * 0.29, d * 0.38, -8);
  P('ivory', 0, h * 0.81, d * 0.205, w * 0.57, h * 0.36, d * 0.47);
  P('ivory', 0, h * 0.58, -d * 0.405, w * 0.42, h * 0.18, d * 0.18, 8, 0, true);
  for (const side of [-1, 1]) {
    P('pale', side * w * 0.245, h * 0.555, -d * 0.03, w * 0.27, h * 0.26, d * 0.37, -6, side * 8);
    for (let i = 0; i < 3; i++) P('ivory', side * w * (0.275 + i * 0.018), h * (0.49 - i * 0.035), -d * (0.12 - i * 0.07), w * 0.13, h * 0.13, d * 0.12, -14 - i * 8, side * 8, true);
  }
  P('duckOrange', 0, h * 0.715, d * 0.443, w * 0.46, h * 0.10, d * 0.20, -2);
  P('duckOrange', 0, h * 0.687, d * 0.49, w * 0.36, h * 0.045, d * 0.105, -2, 0, true);
  eyePair(w * 0.235, h * 0.82, d * 0.391, w * 0.22, 0.023);
  for (const side of [-1, 1]) {
    P('dark', side * w * 0.09, h * 0.72, d * 0.526, 0.008, 0.009, 0.007, 0, 0, true);
    P('duckOrange', side * w * 0.285, h * 0.22, d * 0.045, 0.028, h * 0.34, 0.028, 3, 0, true);
    P('duckOrange', side * w * 0.30, h * 0.035, d * 0.105, 0.065, 0.035, 0.17, 0, -5, true);
    for (let toe = -1; toe <= 1; toe++) P('duckOrange', side * (w * 0.30 + toe * w * 0.09), h * 0.022, d * (0.18 + toe * 0.025), 0.025, 0.025, 0.13, 0, toe * 18, true);
  }
  for (let i = 0; i < 3; i++) P('pale', (i - 1) * w * 0.12, h * 0.63, -d * 0.25, w * 0.10, h * 0.10, d * 0.13, 8, (i - 1) * 8, true);
}

function makeHeron({ w, d, h }) {
  P('heron', 0, h * 0.558, -d * 0.054, w * 0.83, h * 0.23, d * 0.54);
  P('heron', 0, h * 0.633, d * 0.04, w * 0.65, h * 0.20, d * 0.39);
  // Slim neck sections overlap to form a continuous gentle S rather than disconnected rods.
  P('heron', 0, h * 0.75, d * 0.115, w * 0.31, h * 0.25, d * 0.20, 4);
  P('heron', 0, h * 0.865, d * 0.16, w * 0.30, h * 0.27, d * 0.18, -4);
  P('heron', 0, h * 0.94, d * 0.19, w * 0.55, h * 0.135, d * 0.20);
  P('duckOrange', 0, h * 0.914, d * 0.386, w * 0.20, h * 0.032, d * 0.225, -4);
  P('duckOrange', 0, h * 0.938, d * 0.408, w * 0.18, h * 0.025, d * 0.13, -4, 0, true);
  eyePair(w * 0.205, h * 0.94, d * 0.275, w * 0.24, 0.026);
  // Long planted legs, ankles, knees and the original bird's narrow splayed toes.
  for (const side of [-1, 1]) {
    P('duckOrange', side * w * 0.285, h * 0.265, -d * 0.00, 0.033, h * 0.50, 0.033, side * 2, side * 5);
    P('duckOrange', side * w * 0.285, h * 0.56, -d * 0.00, 0.042, h * 0.34, 0.04, side * -4, 0, true);
    P('duckOrange', side * w * 0.285, h * 0.025, d * 0.065, 0.045, 0.035, 0.15, 0, side * 8, true);
    for (let toe = -1; toe <= 1; toe++) P('duckOrange', side * w * (0.285 + toe * 0.11), 0.015, d * (0.13 + toe * 0.04), 0.022, 0.025, 0.15, 0, toe * 14, true);
    P('heron', side * w * 0.37, h * 0.55, -d * 0.10, w * 0.19, h * 0.18, d * 0.34, 0, side * -8);
    for (let i = 0; i < 3; i++) P('ivory', side * w * (0.36 + i * 0.025), h * (0.57 - i * 0.055), -d * (0.19 - i * 0.06), w * 0.10, h * 0.08, d * 0.15, 0, side * -8, true);
  }
  for (let i = -1; i <= 1; i++) P('heron', i * w * 0.13, h * 0.93, d * 0.09, w * 0.075, h * 0.10, d * 0.08, i * 12, 0, true);
  P('heron', 0, h * 0.52, -d * 0.39, w * 0.14, h * 0.12, d * 0.20, 8, 0, true);
}

function makeTurtle({ w, d, h }) {
  // Low olive underside, domed green carapace, and forward-facing head.
  P('belly', 0, h * 0.30, -d * 0.035, w * 0.56, h * 0.30, d * 0.59);
  P('turtle', 0, h * 0.37, -d * 0.035, w * 0.57, h * 0.29, d * 0.61);
  P('shell', 0, h * 0.48, -d * 0.035, w * 0.58, h * 0.78, d * 0.62);
  // Six low scute plates and a soft outer rim read as a finished shell without exceeding its crown.
  for (const side of [-1, 1]) {
    P('turtle', side * w * 0.24, h * 0.275, -d * 0.035, w * 0.10, h * 0.14, d * 0.48, 0, 0, true);
    for (const zf of [-0.25, 0, 0.24]) {
      const z = -d * 0.035 + zf * d;
      P('shell', side * w * 0.13, h * 0.65, z, w * 0.20, h * 0.08, d * 0.18, 0, 0, true);
    }
  }
  P('shell', 0, h * 0.72, -d * 0.035, w * 0.22, h * 0.075, d * 0.19, 0, 0, true);
  P('shell', 0, h * 0.70, -d * 0.035 + d * 0.20, w * 0.21, h * 0.075, d * 0.17, 0, 0, true);
  P('turtle', 0, h * 0.49, d * 0.355, w * 0.20, h * 0.46, d * 0.34, -4);
  P('turtle', 0, h * 0.48, d * 0.416, w * 0.30, h * 0.39, d * 0.32);
  for (const side of [-1, 1]) {
    eyePair(w * 0.105, h * 0.57, d * 0.505, w * 0.12, 0.038);
    P('belly', side * w * 0.49, h * 0.26, -d * 0.30, w * 0.34, h * 0.27, d * 0.24, 0, side * 12);
    P('belly', side * w * 0.49, h * 0.25, d * 0.27, w * 0.40, h * 0.25, d * 0.24, 0, side * -12);
    P('shell', side * w * 0.76, h * 0.25, -d * 0.30, w * 0.065, h * 0.07, d * 0.07, 0, side * 12, true);
    P('shell', side * w * 0.76, h * 0.24, d * 0.27, w * 0.065, h * 0.07, d * 0.07, 0, side * -12, true);
  }
  P('turtle', 0, h * 0.26, -d * 0.45, 0.12, h * 0.15, d * 0.18, 0, 0, true);
  P('belly', 0, h * 0.28, -d * 0.02, w * 0.18, 0.025, d * 0.44, 0, 0, true);
}

const makers = {
  'animals-farmanimal-003': makeCow,
  'animals-farmanimal-001': makeSheep,
  'animals-farmanimal-002': makeGoat,
  'animals-bird-002': makeDuck,
  'animals-bird-003': makeHeron,
  'animals-aquaticlife-002': makeTurtle,
};

export default async function make(row) {
  // Read the requested model's own source every time; its vertex-colour palette is the source of truth.
  const source = original(row.short);
  const main = source.components.map(c => c.colors).flat();
  if (!main.length) throw new Error(`Missing source colour data for ${row.short}`);
  makers[row.short](row);
  return { materials, textures: [] };
}
