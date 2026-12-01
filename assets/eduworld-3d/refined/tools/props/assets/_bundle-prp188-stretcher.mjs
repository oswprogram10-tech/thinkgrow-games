import { M, rb, cy, link, wheel, sticker, piping } from './_bundle-prp188.mjs';

export function stretcher(row, look) {
  const top = 0.7477435120963641, frameY = 0.6077435120963641, railY = row.h - 0.015;
  // Original long steel deck, ivory mattress, and coloured pillow at the +z end.
  rb(M.FRAME, 0, frameY, 0, 0.69, 0.10, 1.8, 0.018);
  rb(M.IVORY, 0, top - 0.05, 0, 0.65, 0.10, 1.76, 0.027, { seg: 2, res: 0.4 });
  piping(M.HEM, 0, top - 0.026, 0, 0.647, 1.747, 0.0035);
  rb(M.HEM, 0, top + 0.0004, -0.24, 0.58, 0.0012, 0.0025, 0.0004);
  rb(M.CLOTH, 0, top + 0.04, 0.59, 0.46, 0.08, 0.30, 0.031, { seg: 2 });
  piping(M.SEAM, 0, top + 0.027, 0.59, 0.444, 0.283, 0.0035);
  rb(M.FRAME, 0.231, top + 0.030, 0.62, 0.004, 0.012, 0.022, 0.0015);
  // A tiny stitched linen tag, kept off the coloured pillow face.
  sticker(7, 0.24, top + 0.0008, -0.70, 0.10, 0.049, 'up');

  for (const s of [-1, 1]) {
    // The original crossed lifting beams and four exposed small wheels.
    link(M.FRAME, [s * 0.29, 0.15, -0.64], [s * 0.29, frameY - 0.03, 0.64], 0.035, true);
    link(M.FRAME, [s * 0.29, 0.15, 0.64], [s * 0.29, frameY - 0.03, -0.64], 0.035, true);
    cy(M.DARK, s * 0.312, 0.364, 0, 0.036, 0.012, 'x', 12);
    cy(M.RIM, s * 0.32, 0.364, 0, 0.014, 0.008, 'x', 8);
    for (const z of [-0.66, 0.66]) {
      wheel(s * 0.29, 0.08774351209636412, z, 0.09, 0.39);
      cy(M.FRAME, s * 0.29, 0.182, z, 0.021, 0.07, 'y', 8);
      rb(M.FRAME, s * 0.29, 0.164, z, 0.115, 0.024, 0.041, 0.005);
      rb(M.DARK, s * 0.29, 0.146, z - 0.067, 0.064, 0.012, 0.042, 0.004);
      rb(M.FRAME, s * 0.29, 0.153, z - 0.071, 0.046, 0.003, 0.024, 0.001);
    }
    for (let k = 0; k < look.railPosts; k++) {
      const z = 0.6 - k * 1.2 / (look.railPosts - 1);
      cy(M.FRAME, s * 0.32, (0.6277435 + railY) / 2, z, 0.012, railY - 0.6277435, 'y', 8);
    }
    cy(M.FRAME, s * 0.32, railY, 0, 0.015, 1.30, 'z', 10);
    // Folding rail collars, small lock levers, and their visible fasteners.
    for (const z of [-0.6, 0.6]) {
      cy(M.DARK, s * 0.32, 0.652, z, 0.018, 0.035, 'y', 8);
      cy(M.RIM, s * 0.34, 0.655, z, 0.008, 0.007, 'x', 6);
    }
    rb(M.FRAME, s * 0.344, 0.629, -0.48, 0.015, 0.025, 0.092, 0.004);
    sticker(1, s * 0.352, 0.628, -0.44, 0.14, 0.043, s > 0 ? '+x' : '-x');
    sticker(12 + look.railPosts - 4, s * 0.346, 0.604, 0.34, 0.049, 0.039, s > 0 ? '+x' : '-x');
    for (const z of [-0.75, 0.75]) cy(M.RIM, s * 0.347, 0.605, z, 0.005, 0.005, 'x', 6);
    // End grip inserts sit within the original deck footprint.
    for (const z of [-0.845, 0.845]) rb(M.DARK, s * 0.256, 0.623, z, 0.11, 0.023, 0.04, 0.01);
    for (const z of [-0.892, 0.892]) rb(M.DARK, s * 0.302, frameY - 0.004, z, 0.066, 0.040, 0.024, 0.010);
  }
  // Cross-shafts, an adjustment ram and a discreet foot-operated pump pedal.
  for (const z of [-0.59, 0.59]) cy(M.FRAME, 0, 0.185, z, 0.018, 0.58, 'x', 8);
  link(M.DARK, [0, 0.20, -0.45], [0, 0.47, 0.23], 0.038);
  link(M.FRAME, [0, 0.40, 0.07], [0, 0.55, 0.43], 0.02);
  rb(M.FRAME, 0.20, 0.274, -0.26, 0.14, 0.014, 0.064, 0.005);
  sticker(2, 0.20, 0.282, -0.26, 0.105, 0.045, 'up');
  sticker(0, 0, frameY, 0.9005, 0.235, 0.068, '+z');
  sticker(10, 0, frameY, -0.9005, 0.19, 0.058, '-z');
}
