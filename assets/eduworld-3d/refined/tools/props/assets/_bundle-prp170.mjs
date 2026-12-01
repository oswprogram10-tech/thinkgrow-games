import { transform } from '../../kit.mjs';
import { ORIGINALS, makeMaterials } from './_bundle-prp170-materials.mjs';
import { soft, disc, rod, line, ellipsoid, guard, sticker, sidePoint, sideLabel, turned, fitCatalog } from './_bundle-prp170-geometry.mjs';

const BODY = 0, FRAME = 1, BLADE = 2, GLASS = 3, LABEL = 4, SEAM = 5, RUBBER = 6, IVORY = 7, BOLT = 8, RED = 9, GREEN = 10, WARNING = 11, WOOD = 12;
const radians = a => a * Math.PI / 180;

function bolt(x, y, z, axis = 'y', radius = 0.009) {
  disc(BOLT, x, y, z, radius, 0.005, axis, 6);
  if (axis === 'y') soft(RUBBER, x, y + 0.003, z, radius * 1.1, 0.0014, 0.002, 0.0005);
}

function propeller(cx, cy, cz, radius, count, width, thickness, angleOffset = 0, tipped = true) {
  // The base version has a two-blade bar, the green version three blades, and pink four.
  for (let i = 0; i < count; i++) {
    const a = angleOffset + i * 360 / count;
    turned(soft(BLADE, cx - radius / 2, cy, cz, radius, thickness, width, Math.min(0.01, width * 0.2)), [cx, cy, cz], a);
    if (tipped) turned(soft(IVORY, cx - radius * 0.89, cy + thickness / 2 + 0.001, cz, radius * 0.075, 0.002, width * 0.84, 0.001), [cx, cy, cz], a);
  }
}

function drone(row, source) {
  const v = source.rotors - 1;
  // Original body, diagonal arms, four motor stations, belly camera and twin skids.
  soft(BODY, 0, 0.403, 0, 0.44, 0.18, 0.52, 0.036, 3);
  // A fine seam around the clamshell; the lid remains the original colour.
  soft(SEAM, 0, 0.435, 0, 0.443, 0.008, 0.523, 0.026, 2);
  soft(BODY, 0, 0.453, 0, 0.438, 0.078, 0.517, 0.032, 2);
  soft(SEAM, 0, 0.490, 0.045, 0.306, 0.007, 0.31, 0.02, 2);
  soft(BODY, 0, 0.492, 0.045, 0.29, 0.008, 0.294, 0.02, 2);
  sticker(LABEL, 3 + v, 0, 0.497, 0.055, 0.23, 0.105);
  sticker(LABEL, 0, 0, 0.497, -0.125, 0.19, 0.072);
  // Battery latch, charge contacts and small cooling slots.
  soft(FRAME, 0, 0.467, 0.259, 0.105, 0.028, 0.01, 0.004);
  soft(BOLT, 0, 0.468, 0.267, 0.065, 0.009, 0.008, 0.003);
  for (let i = 0; i < 5; i++) soft(BLADE, (i - 2) * 0.037, 0.372, 0.260, 0.021, 0.012, 0.004, 0.003);
  for (const x of [-0.174, 0.174]) for (const z of [-0.206, 0.206]) bolt(x, 0.492, z, 'y', 0.008);
  for (const s of [-1, 1]) {
    soft(s < 0 ? RED : GREEN, s * 0.214, 0.414, -0.199, 0.016, 0.025, 0.038, 0.007, 2);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.64, z = sz * 0.64;
    const arm = soft(BODY, sx * 0.32, 0.403, sz * 0.32, Math.hypot(0.64, 0.64), 0.055, 0.055, 0.012, 2);
    transform(arm, { rotY: -sx * sz * 45, about: [sx * 0.32, 0.403, sz * 0.32] });
    // Original upright shaft and motor, with a separate lower collar and motor vents.
    disc(FRAME, x, 0.463, z, 0.035, 0.12, 'y', 12);
    disc(RUBBER, x, 0.516, z, 0.060, 0.015, 'y', 16);
    disc(FRAME, x, 0.543, z, 0.065, 0.1, 'y', 16);
    propeller(x, 0.533, z, 0.31, source.rotors, 0.055, 0.055);
    disc(BOLT, x, 0.587, z, 0.022, 0.01, 'y', 10);
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + i * Math.PI / 2;
      soft(BLADE, x + Math.cos(a) * 0.060, 0.551, z + Math.sin(a) * 0.060, 0.011, 0.022, 0.011, 0.003);
    }
    sticker(LABEL, 15 + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0), sx * 0.38, 0.433, sz * 0.38, 0.052, 0.025);
    if (source.guards) {
      guard(FRAME, x, 0.533, z, (row.w - 1.28) / 2, (row.d - 1.28) / 2);
      // The pink carrier has a diagonal shock brace; the green expansion has orthogonal rails.
      if (source.cargo) rod(FRAME, [x - 0.24, 0.413, z], [x, 0.533, z], 0.012, 8);
      if (source.reinforced) {
        rod(FRAME, [x - 0.30, 0.529, z], [x + 0.30, 0.529, z], 0.009, 6);
        rod(FRAME, [x, 0.529, z - 0.30], [x, 0.529, z + 0.30], 0.009, 6);
      }
    }
  }
  for (const s of [-1, 1]) {
    for (const z of [-0.24, 0.24]) {
      rod(FRAME, [s * 0.14, 0.359, z], [s * 0.25, 0.024, z], 0.018, 10);
      disc(BOLT, s * 0.16, 0.329, z, 0.023, 0.008, 'z', 8);
    }
    rod(FRAME, [s * 0.25, 0.018, -0.31], [s * 0.25, 0.018, 0.31], 0.018, 10);
    for (const z of [-0.19, 0.19]) soft(RUBBER, s * 0.25, 0.010, z, 0.041, 0.018, 0.08, 0.006);
  }
  // Camera remains at the original -z end, suspended between the landing legs.
  rod(FRAME, [0, 0.316, -0.2], [0, 0.224, -0.25], 0.021, 10);
  soft(FRAME, 0, 0.213, -0.25, 0.22, 0.20, 0.21, 0.048, 3);
  disc(RUBBER, 0, 0.214, -0.354, 0.067, 0.035, 'z', 18);
  disc(BOLT, 0, 0.214, -0.374, 0.052, 0.009, 'z', 18);
  disc(BLADE, 0, 0.214, -0.381, 0.044, 0.009, 'z', 18);
  disc(GLASS, -0.008, 0.223, -0.387, 0.024, 0.003, 'z', 14);
  for (const s of [-1, 1]) disc(BOLT, s * 0.112, 0.228, -0.25, 0.024, 0.009, 'x', 10);
  sticker(LABEL, 22, 0, 0.277, -0.357, 0.095, 0.035, '-z');
  if (source.cargo) cargo();
}

function cargo() {
  // Original pink open cargo basket, warm wooden floor and three ivory straps on its -z face.
  soft(WOOD, 0, 0.063, 0.05, 0.27, 0.05, 0.26, 0.008);
  for (const s of [-1, 1]) soft(BODY, s * 0.126, 0.133, 0.05, 0.018, 0.13, 0.26, 0.007);
  for (const s of [-1, 1]) soft(BODY, 0, 0.133, 0.05 + s * 0.121, 0.27, 0.13, 0.018, 0.007);
  for (const x of [-0.081, 0, 0.081]) soft(IVORY, x, 0.118, -0.084, 0.03, 0.128, 0.012, 0.003);
  for (const x of [-0.13, 0.13]) {
    soft(BODY, x, 0.196, 0.05, 0.025, 0.014, 0.265, 0.005);
    rod(FRAME, [x, 0.196, 0.12], [x, 0.313, 0.12], 0.008, 6);
  }
  sticker(LABEL, 12, 0, 0.136, 0.181, 0.144, 0.051, '+z');
  // A small folded ivory cargo liner keeps the open basket legible.
  soft(IVORY, 0, 0.103, 0.065, 0.18, 0.025, 0.14, 0.006);
  sticker(LABEL, 13, 0, 0.117, 0.06, 0.12, 0.045);
}

function helicopter(row, source) {
  const { cx: x, cz: z, tail, radius, rotors } = source, y = 0.8079676275;
  ellipsoid(BODY, x, y, z, 0.5, 0.46, 1.07242, 32, 18);
  // Separate opaque bubble glazing, in precisely the same -z nose position as the original.
  ellipsoid(GLASS, x, 0.9179676275, z - 0.62, 0.41846487, 0.34, 0.39944378, 28, 16);
  const wind = t => [x, 0.9179676275 + 0.343 * Math.sin(t), z - 0.62 - 0.402 * Math.cos(t)];
  line(BODY, Array.from({ length: 14 }, (_, i) => wind(0.05 + i * 1.52 / 13)), 0.010, 6);
  // Short wipers follow the visible forward glass, with two pivot buttons.
  for (const s of [-1, 1]) {
    const p = [x + s * 0.11, 1.018, z - 0.991];
    rod(BLADE, p, [x + s * 0.205, 1.112, z - 0.924], 0.006, 6);
    disc(BOLT, ...p, 0.014, 0.008, 'z', 8);
  }
  // Keep a coloured door on each side; seam, hinges and pull sit on the fuselage surface.
  for (const s of [-1, 1]) {
    const outline = [[0.57, -0.35], [0.98, -0.42], [1.095, -0.23], [1.095, 0.32], [0.98, 0.48], [0.57, 0.40], [0.57, -0.35]];
    const points = outline.map(([yy, zz]) => sidePoint(s, x, y, z, yy, z + zz, 0.006));
    line(SEAM, points, 0.0045, 6);
    sideLabel(LABEL, 2, s, x, y, z, 0.82, z + 0.05, 0.58, 0.19);
    sideLabel(LABEL, rotors + 6, s, x, y, z, 0.64, z + 0.05, 0.22, 0.065);
    const handleAt = sidePoint(s, x, y, z, 0.9, z + 0.30, 0.019);
    for (const dz of [-0.055, 0.055]) rod(BOLT, [handleAt[0] - s * 0.012, 0.9, handleAt[2] + dz], [handleAt[0] + s * 0.014, 0.9, handleAt[2] + dz], 0.008, 6);
    rod(BOLT, [handleAt[0] + s * 0.014, 0.9, handleAt[2] - 0.055], [handleAt[0] + s * 0.014, 0.9, handleAt[2] + 0.055], 0.010, 8);
    for (const yy of [0.70, 0.94]) {
      const h = sidePoint(s, x, y, z, yy, z - 0.31, 0.009);
      disc(BOLT, ...h, 0.016, 0.011, 'x', 8);
    }
    // Engine service grille at the coloured aft shoulder, plus a circular fuel cap.
    for (let i = 0; i < 5; i++) {
      const zz = z + 0.50 + i * 0.053;
      const a = sidePoint(s, x, y, z, 0.92, zz, 0.008), b = sidePoint(s, x, y, z, 1.015, zz, 0.008);
      rod(BLADE, a, b, 0.008, 6);
    }
    const fuel = sidePoint(s, x, y, z, 0.72, z + 0.66, 0.015);
    disc(FRAME, ...fuel, 0.047, 0.009, 'x', 14);
    disc(BOLT, fuel[0] + s * 0.006, fuel[1], fuel[2], 0.032, 0.008, 'x', 12);
    // Door step, original sloping landing struts, and original thin skids.
    for (const zz of [-0.50, 0.45]) {
      rod(FRAME, [x + s * 0.30, 0.566, z + zz], [x + s * 0.53, 0.07, z + zz], 0.03, 10);
      disc(BOLT, x + s * 0.325, 0.513, z + zz, 0.039, 0.015, 'z', 10);
    }
    rod(FRAME, [x + s * 0.53, 0.028, z - 0.98], [x + s * 0.53, 0.028, z + 0.85], 0.028, 12);
    rod(FRAME, [x + s * 0.53, 0.028, z - 0.98], [x + s * 0.53, 0.169, z - 1.008], 0.028, 12);
    for (const zz of [-0.53, 0.43]) soft(RUBBER, x + s * 0.53, 0.031, z + zz, 0.06, 0.046, 0.13, 0.012, 2);
    for (const zz of [-0.23, 0.19]) rod(FRAME, [x + s * 0.425, 0.45, z + zz], [x + s * 0.61, 0.29, z + zz], 0.015, 8);
    rod(FRAME, [x + s * 0.61, 0.29, z - 0.23], [x + s * 0.61, 0.29, z + 0.19], 0.019, 10);
    soft(RUBBER, x + s * 0.61, 0.31, z - 0.02, 0.055, 0.018, 0.26, 0.006);
    const nav = sidePoint(s, x, y, z, 0.83, z - 0.48, 0.012);
    ellipsoid(s < 0 ? RED : GREEN, ...nav, 0.018, 0.025, 0.032, 10, 6);
  }
  // The original tail boom starts at the aft body and rises gently to the vertical fin.
  const boomA = [x, 0.858, z + 0.60], boomB = [x, 1.008, z + tail + 0.05];
  const mid = boomA.map((v, k) => (v + boomB[k]) / 2), length = Math.hypot(boomB[1] - boomA[1], boomB[2] - boomA[2]);
  const boom = soft(BODY, ...mid, 0.13, 0.13, length, 0.025, 2);
  transform(boom, { rotX: -Math.atan2(boomB[1] - boomA[1], boomB[2] - boomA[2]) * 180 / Math.PI, about: mid });
  rod(FRAME, [x - 0.091, 0.817, z + 0.60], [x - 0.091, 0.967, z + tail + 0.05], 0.0182, 10);
  soft(BODY, x, 1.218, z + tail, 0.045, 0.48, 0.40, 0.021, 2);
  // Tail registration and small inspection rivets retain the coloured fin.
  for (const s of [-1, 1]) {
    sticker(LABEL, 6 + rotors, x + s * 0.0235, 1.232, z + tail, 0.235, 0.105, s > 0 ? '+x' : '-x');
    for (const yy of [1.04, 1.40]) disc(BOLT, x + s * 0.025, yy, z + tail - 0.12, 0.007, 0.004, 'x', 6);
  }
  // Original tail rotor is on the -x side of the fin, not on the nose.
  const tx = x - 0.10, ty = 1.19214, tz = z + tail + 0.03;
  disc(FRAME, tx, ty, tz, 0.036, 0.16, 'x', 12);
  for (let i = 0; i < 3; i++) {
    const a = radians(15 + i * 120), r = 0.236;
    rod(BLADE, [tx - 0.035, ty, tz], [tx - 0.035, ty + Math.sin(a) * r, tz + Math.cos(a) * r], 0.023, 6);
  }
  disc(BOLT, tx - 0.06, ty, tz, 0.036, 0.014, 'x', 12);
  // Mast, bearing collars and exposed pitch links fit under the unchanged rotor height.
  const rz = z + 0.05;
  disc(FRAME, x, 1.428, rz, 0.045, 0.54, 'y', 16);
  disc(FRAME, x, 1.285, rz, 0.108, 0.07, 'y', 18);
  disc(RUBBER, x, 1.337, rz, 0.074, 0.025, 'y', 16);
  disc(BOLT, x, 1.516, rz, 0.065, 0.026, 'y', 16);
  for (const s of [-1, 1]) rod(BOLT, [x + s * 0.071, 1.342, rz], [x + s * 0.045, 1.662, rz], 0.008, 8);
  propeller(x, 1.698, rz, radius, rotors, 0.055, 0.055);
  disc(FRAME, x, 1.708, rz, 0.065, 0.10, 'y', 16);
  disc(BOLT, x, 1.749, rz, 0.027, 0.014, 'y', 12);
  // A small belly landing lamp and front pitot tube stay at the cockpit end.
  ellipsoid(FRAME, x, 0.496, z - 0.77, 0.085, 0.045, 0.09, 14, 8);
  disc(IVORY, x, 0.497, z - 0.852, 0.045, 0.009, 'z', 14);
  rod(FRAME, [x + 0.16, 0.72, z - 0.98], [x + 0.16, 0.69, z - 1.055], 0.008, 8);
}

export default async function make(row) {
  const source = ORIGINALS[row.short];
  if (!source) throw Error(`Not a prp170 aircraft: ${row.short}`);
  const result = await makeMaterials(source);
  if (row.short.includes('quadcopter')) drone(row, source); else helicopter(row, source);
  fitCatalog(row);
  // The original vertex colours are deliberately bright; keep contact shading soft, not muddy.
  return { ...result, bake: { strength: 0.09, far: row.h > 1 ? 0.12 : 0.08, rays: 32 } };
}
