// Six small watercraft. Source bow, glass, stern gear, cabin and winch stations
// are retained. Variant colors are read separately from each source COLOR_0.
import { allParts, transform } from '../../kit.mjs';
import { surfaces } from './_bundle-prp172-surfaces.mjs';
import { soft, box, cylinder, rod, torus, coil, tube, hullShape, makeHull, hullName, sticker, cleat, hatch } from './_bundle-prp172-geometry.mjs';

function wheel(M, x, y, z, radius = 0.087) {
  torus(M.rubber, x, y, z, radius, 0.011, 'z', 14, 4);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    rod(M.metal, [x, y, z], [x + Math.cos(a) * radius, y + Math.sin(a) * radius, z], 0.007, 5);
  }
  cylinder(M.frame, x, y, z + 0.006, 0.023, 0.022, { axis: 'z', seg: 8, res: 10 });
}

function deck(M, W, D, motor) {
  // A narrow sole sits on the source's V-shaped ivory inner hull.
  soft(M.ivory, 0, 0.268, motor ? 0.08 : 0.12, W * 0.53, 0.026, D * 0.64, 0.012);
  const z = motor ? -1.02 - (D - 3.04) * 0.3 : -1.26 - (D - 3.7) * 0.3;
  soft(M.ivory, 0, 0.232, z, motor ? 0.40 : 0.48, 0.096, motor ? 0.37 : 0.43, 0.018);
  hatch(M, 0, 0.288, z, motor ? 0.31 : 0.39, motor ? 0.27 : 0.34);
  coil(M.rope, motor ? -0.08 : 0.15, 0.289, motor ? 0.91 : 0.20, motor ? 0.075 : 0.10);
}

function motorboat(row, M, n) {
  const { w: W, d: D } = row;
  const shape = makeHull(hullShape(W, D, true), M);
  hullName(shape, M, true);
  deck(M, W, D, true);

  // The original colored instrument console, its blue screen and paired ivory
  // seats remain at their original coordinates; the seats face the -z bow.
  soft(M.ivory, 0, 0.39, -0.52, 0.46, 0.22, 0.32, 0.022);
  soft(M.body, 0, 0.69, -0.52, 0.65, 0.40, 0.44, 0.034);
  soft(M.glass, 0, 0.97, -0.57, 0.74, 0.26, 0.035, 0.012);
  for (const s of [-1, 1]) {
    sticker(M.glassPrint, 0, 0.972, -0.57 + s * 0.018, 0.705, 0.232, s > 0 ? '+z' : '-z', 0, 0);
    rod(M.ivory, [s * 0.364, 0.846, -0.57], [s * 0.364, 1.089, -0.57], 0.011, 5);
  }
  rod(M.ivory, [-0.358, 0.851, -0.57], [0.358, 0.851, -0.57], 0.011, 5);
  // A visible wiper sits on the bow face, preserving the open blue windshield.
  rod(M.frame, [-0.10, 0.858, -0.592], [0.08, 1.025, -0.592], 0.006, 5);
  rod(M.rubber, [0.03, 0.996, -0.595], [0.18, 1.055, -0.595], 0.005, 5);
  sticker(M.print, 0.10, 0.766, -0.298, 0.22, 0.16, '+z', 3, 0);
  wheel(M, -0.19, 0.729, -0.257);
  rod(M.frame, [0.265, 0.69, -0.285], [0.265, 0.793, -0.24], 0.009, 5);
  soft(M.rubber, 0.265, 0.797, -0.24, 0.034, 0.042, 0.034, 0.009);
  sticker(M.print, 0.11, 0.565, -0.297, 0.17, 0.095, '+z', 1, 1);
  for (const s of [-1, 1]) {
    soft(M.ivory, s * 0.23, 0.34, 0.16, 0.17, 0.13, 0.23, 0.018);
    soft(M.ivory, s * 0.23, 0.46, 0.16, 0.34, 0.16, 0.45, 0.03);
    soft(M.ivory, s * 0.23, 0.68, 0.35, 0.34, 0.43, 0.08, 0.025);
    // Upholstery piping and two small stitch lines use warm ivory tones.
    tube(M.seam, [[s * 0.23 - 0.13, 0.548, -0.025], [s * 0.23 + 0.13, 0.548, -0.025],
      [s * 0.23 + 0.13, 0.548, 0.315]], 0.0035, 4);
    rod(M.seam, [s * 0.23 - 0.10, 0.785, 0.305], [s * 0.23 + 0.10, 0.785, 0.305], 0.003, 4);
    rod(M.frame, [s * 0.23 - 0.07, 0.63, 0.401], [s * 0.23 + 0.07, 0.63, 0.401], 0.01, 5);
    for (const dx of [-0.08, 0.08]) box(M.metal, s * 0.23 + dx, 0.60, 0.398, 0.019, 0.052, 0.009);
  }

  // Original 1/2/3 transverse equipment rails, including their spacing.
  for (let i = 0; i < n; i++) {
    const z = 0.63 - i * 0.18;
    rod(M.frame, [-0.40, 0.66, z], [0.40, 0.66, z], 0.018, 8);
    for (const s of [-1, 1]) {
      rod(M.frame, [s * 0.40, 0.54, z], [s * 0.40, 0.66, z], 0.012, 6);
      box(M.metal, s * 0.40, 0.548, z, 0.065, 0.015, 0.06);
    }
  }

  // Stern outboard: the original housing and prop shaft retain their envelope.
  const mz = D / 2 - 0.14;
  soft(M.frame, 0, 0.42, mz, 0.28, 0.56, 0.25, 0.032);
  box(M.rubber, 0, 0.547, mz + 0.124, 0.235, 0.010, 0.005);
  soft(M.frame, 0, 0.18, mz + 0.014, 0.070, 0.18, 0.085, 0.012);
  cylinder(M.frame, 0, 0.25, D / 2 - 0.12, 0.025, 0.24, { axis: 'z', seg: 8, res: 10 });
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) box(M.rubber, s * 0.141, 0.48 + j * 0.033, mz, 0.004, 0.012, 0.105);
    cylinder(M.metal, s * 0.143, 0.34, mz + 0.04, 0.012, 0.006, { axis: 'x', seg: 6, res: 10 });
  }
  sticker(M.print, 0, 0.621, mz + 0.127, 0.155, 0.087, '+z', 3, 1);
  for (let i = 0; i < 3; i++) {
    const p = soft(M.metal, 0.053, 0.25, D / 2 - 0.035, 0.10, 0.031, 0.015, 0.007);
    transform(p, { rotZ: 120 * i, about: [0, 0.25, D / 2 - 0.035] });
  }
  for (const s of [-1, 1]) {
    const cz = shape.end - 0.12, lx = shape.width(-0.85) - 0.035;
    cleat(M, s * (shape.width(cz) - 0.025), 0.555, cz);
    box(M.frame, s * lx, 0.555, -0.85, 0.060, 0.024, 0.055);
    soft(s > 0 ? M.green : M.red, s * lx, 0.577, -0.85, 0.049, 0.025, 0.037, 0.009);
  }
}

function winch(M, z) {
  // The source drum has a .34 diameter and .68 span across x.
  for (const s of [-1, 1]) {
    box(M.frame, s * 0.265, 0.435, z, 0.055, 0.31, 0.15);
    cylinder(M.frame, s * 0.323, 0.74, z, 0.17, 0.034, { axis: 'x', seg: 10, res: 10 });
    cylinder(M.metal, s * 0.345, 0.74, z, 0.049, 0.016, { axis: 'x', seg: 8, res: 10 });
  }
  cylinder(M.frame, 0, 0.74, z, 0.137, 0.61, { axis: 'x', seg: 10, res: 10, caps: false });
  const turns = 5;
  tube(M.frame, Array.from({ length: turns * 5 + 1 }, (_, i) => {
    const t = i / (turns * 5), a = t * Math.PI * 2 * turns;
    return [-0.285 + t * 0.57, 0.74 + Math.cos(a) * 0.143, z + Math.sin(a) * 0.143];
  }), 0.006, 3);
  rod(M.metal, [0.36, 0.74, z], [0.40, 0.74, z], 0.015, 6);
  rod(M.frame, [0.40, 0.74, z], [0.40, 0.83, z], 0.011, 5);
  rod(M.rubber, [0.40, 0.83, z], [0.46, 0.83, z], 0.016, 6);
}

function fishingBoat(row, M, n) {
  const { w: W, d: D, h: H } = row;
  const shape = makeHull(hullShape(W, D, false), M);
  hullName(shape, M, false);
  deck(M, W, D, false);

  // Original .85 square cabin, colored on every wall, ivory overhanging roof.
  box(M.ivory, 0, 0.41, -0.48, 0.77, 0.26, 0.77);
  soft(M.body, 0, 0.89, -0.48, 0.85, 0.70, 0.85, 0.028);
  soft(M.ivory, 0, 1.27, -0.48, 0.99, 0.065, 0.98, 0.018);
  box(M.seam, 0, 1.236, -0.48, 0.89, 0.012, 0.87);
  for (const s of [-1, 1]) for (const z of [-0.23, -0.65]) {
    soft(M.ivory, s * 0.429, 1.03, z, 0.020, 0.337, 0.307, 0.007);
    box(M.glass, s * 0.442, 1.03, z, 0.016, 0.310, 0.280);
    sticker(M.glassPrint, s * 0.451, 1.03, z, 0.265, 0.293, s > 0 ? '+x' : '-x', 0, 0);
    rod(M.ivory, [s * 0.453, 0.885, z + 0.017], [s * 0.453, 1.175, z + 0.017], 0.006, 4);
  }
  // Front glazing adds a readable helm end without moving the source's sides.
  soft(M.ivory, 0, 1.055, -0.909, 0.615, 0.272, 0.018, 0.009);
  sticker(M.glassPrint, 0, 1.055, -0.920, 0.57, 0.23, '-z', 0, 0);
  rod(M.ivory, [0, 0.946, -0.924], [0, 1.164, -0.924], 0.009, 5);
  rod(M.frame, [-0.18, 0.957, -0.929], [-0.075, 1.114, -0.929], 0.006, 5);
  // A same-color rear door, handle, hinges, boarding step and safety notice.
  soft(M.seam, 0.11, 0.855, -0.049, 0.375, 0.58, 0.016, 0.015);
  soft(M.body, 0.11, 0.855, -0.038, 0.347, 0.55, 0.014, 0.011);
  sticker(M.glassPrint, 0.11, 1.013, -0.029, 0.263, 0.183, '+z', 0, 0);
  rod(M.metal, [0.23, 0.775, -0.01], [0.23, 0.88, -0.01], 0.011, 6);
  for (const y of [0.69, 1.05]) box(M.metal, -0.065, y, -0.022, 0.028, 0.05, 0.012);
  soft(M.ivory, 0.11, 0.417, 0.012, 0.40, 0.055, 0.23, 0.014);
  soft(M.ivory, 0.11, 0.319, 0.085, 0.40, 0.075, 0.25, 0.012);
  sticker(M.print, 0.11, 0.646, -0.028, 0.21, 0.108, '+z', 1, 1);
  sticker(M.print, 0, 1.273, 0.012, 0.36, 0.052, '+z', 2, 0);
  soft(M.metal, 0, 1.175, -0.011, 0.09, 0.040, 0.050, 0.01);
  soft(M.ivory, 0, 1.17, 0.015, 0.068, 0.025, 0.014, 0.006);

  // Life buoy is attached beside the rear door rather than covering the paint.
  torus(M.peach, -0.265, 0.94, -0.006, 0.112, 0.026, 'z', 16, 5);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    rod(M.ivory, [-0.265 + Math.cos(a) * 0.087, 0.94 + Math.sin(a) * 0.087, 0.014],
      [-0.265 + Math.cos(a) * 0.137, 0.94 + Math.sin(a) * 0.137, 0.014], 0.012, 5);
  }

  // Original mast, crossbar, pair of stays, and winches, on the +z work deck.
  box(M.frame, 0, 0.408, 0.68, 0.13, 0.256, 0.12);
  cylinder(M.frame, 0, (0.53 + H) / 2, 0.68, 0.035, H - 0.53, { seg: 10, res: 10 });
  cylinder(M.frame, 0, 1.70, 0.68, 0.025, 1.20, { axis: 'x', seg: 8, res: 10 });
  for (const s of [-1, 1]) {
    rod(M.frame, [0, 1.95, 0.68], [s * 0.52, 0.56, 1.18], 0.0113, 5);
    soft(M.metal, s * 0.52, 0.563, 1.18, 0.065, 0.035, 0.07, 0.006);
    rod(M.frame, [s * 0.52, 0.56, 1.18], [s * (shape.width(1.18) - 0.025), 0.55, 1.18], 0.012, 5);
    cylinder(M.metal, s * 0.53, 1.694, 0.68, 0.043, 0.019, { axis: 'z', seg: 8, res: 10 });
    const cz = shape.end - 0.25;
    cleat(M, s * (shape.width(cz) - 0.025), 0.555, cz);
    box(M.frame, s * 0.455, 1.307, -0.61, 0.065, 0.015, 0.10);
    soft(s > 0 ? M.green : M.red, s * 0.455, 1.333, -0.61, 0.046, 0.035, 0.07, 0.009);
  }
  for (let i = 0; i < n; i++) winch(M, 1.10 - i * 0.27);
  // A compact tied net stack belongs to the working deck, clear of the drums.
  soft(M.rope, -0.34, 0.347, 0.25, 0.24, 0.12, 0.31, 0.03);
  sticker(M.print, -0.34, 0.409, 0.25, 0.22, 0.285, 'up', 2, 1);
  rod(M.rope, [-0.34, 0.411, 0.11], [-0.34, 0.411, 0.39], 0.009, 5);
}

export default async function make(row) {
  const { M, materials, textures } = await surfaces(row.short);
  const n = Number(row.short.match(/-(00[123])-v1$/)?.[1]);
  if (row.short.includes('small-fishing-boat')) fishingBoat(row, M, n);
  else motorboat(row, M, n);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the bundle limit`);
  return { materials, textures, bake: { strength: 0.28, far: 0.16, rays: 32 } };
}
