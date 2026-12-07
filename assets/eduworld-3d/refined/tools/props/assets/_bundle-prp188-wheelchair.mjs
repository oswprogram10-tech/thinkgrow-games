import { M, rb, cy, link, wheel, sticker, piping } from './_bundle-prp188.mjs';

export function wheelchair(row, look) {
  const z0 = look.basket ? -0.0225 : 0.06388368738869712;
  const yc = look.basket ? 0.13849567473090943 : 0.13648990770545533;
  const backZ = z0 + 0.24, seatTop = yc + 0.37, backTop = yc + 0.32 + look.backHeight;
  // Keep the original direction: the seated person and the footplates face -z.
  rb(M.DARK, 0, yc + 0.028, z0, 0.4588, 0.12, 0.645, 0.015);
  rb(M.PAINT, 0, yc + 0.15, z0 + 0.03, 0.48, 0.25, 0.55, 0.026);
  rb(M.CLOTH, 0, yc + 0.32, z0, look.seatWidth, 0.10, 0.51, 0.027, { seg: 2 });
  piping(M.SEAM, 0, seatTop - 0.017, z0, look.seatWidth - 0.013, 0.494, 0.0035);
  rb(M.PAINT, 0, yc + 0.32 + look.backHeight / 2, backZ, look.seatWidth, look.backHeight, 0.065, 0.025, { seg: 2 });
  rb(M.CLOTH, 0, yc + 0.35 + (look.backHeight - 0.065) / 2, backZ - 0.029, look.seatWidth - 0.043, look.backHeight - 0.065, 0.019, 0.018);
  // Same-colour sewn edges, lumbar seam, and rear slip pocket.
  for (const s of [-1, 1]) rb(M.SEAM, s * (look.seatWidth / 2 - 0.026), yc + 0.32 + look.backHeight / 2, backZ - 0.0388, 0.003, look.backHeight - 0.07, 0.002, 0.0008);
  rb(M.SEAM, 0, yc + 0.43, backZ - 0.039, look.seatWidth - 0.075, 0.003, 0.002, 0.0007);
  // Subtle vertical upholstery channels read from the seated side.
  for (const s of [-1, 1]) rb(M.SEAM, s * 0.09, yc + 0.39 + (look.backHeight - 0.17) / 2, backZ - 0.039, 0.002, look.backHeight - 0.17, 0.002, 0.0006);
  if (!look.basket) {
    rb(M.PAINT, 0, yc + 0.48, backZ + 0.043, 0.32, 0.145, 0.028, 0.010);
    rb(M.SEAM, 0, yc + 0.55, backZ + 0.058, 0.29, 0.004, 0.004, 0.001);
    sticker(3, 0, yc + 0.48, backZ + 0.0575, 0.235, 0.078, '+z');
  }
  for (const z of [z0 + 0.26, z0 - 0.25]) {
    cy(M.DARK, 0, yc, z, 0.035, 0.6448, 'x', 8);
    for (const s of [-1, 1]) wheel(s * 0.31, yc, z, 0.14, 0.41);
  }
  for (const s of [-1, 1]) {
    // Rear push handles, side armrest posts and rounded metal armrests.
    link(M.FRAME, [s * 0.23, yc + 0.29, backZ], [s * 0.23, yc + 0.81, backZ], 0.036);
    link(M.DARK, [s * 0.23, yc + 0.81, backZ], [s * 0.23, yc + 0.79, z0 + 0.40], 0.036);
    link(M.FRAME, [s * 0.22, yc + 0.29, z0 - 0.18], [s * 0.22, yc + 0.51, z0 - 0.18], 0.034);
    rb(M.FRAME, s * 0.22, yc + 0.51, z0 - 0.035, 0.046, 0.046, 0.37, 0.016);
    cy(M.RIM, s * 0.246, yc + 0.33, z0 - 0.18, 0.009, 0.006, 'x', 6);
    cy(M.RIM, s * 0.22, yc + 0.534, z0 + 0.10, 0.006, 0.003, 'y', 6);
    // Original two separate footplates and their diagonal mounting tubes.
    link(M.FRAME, [s * 0.20, yc + 0.28, z0 - 0.20], [s * 0.20, yc + 0.04, z0 - 0.40], 0.036);
    rb(M.FRAME, s * 0.15, yc + 0.04, z0 - 0.42, 0.24, 0.035, 0.22, 0.010);
    for (let k = 0; k < 3; k++) rb(M.DARK, s * 0.15, yc + 0.058, z0 - 0.47 + k * 0.045, 0.17, 0.0015, 0.009, 0.0005);
    // Battery cooling slots and tyre release levers are small, functional details.
    for (let k = 0; k < 3; k++) rb(M.DARK, s * 0.2405, yc + 0.10 + k * 0.020, z0 + 0.08, 0.002, 0.005, 0.105, 0.001);
    rb(M.FRAME, s * 0.285, yc + 0.12, z0 + 0.20, 0.045, 0.022, 0.065, 0.005);
    cy(M.DARK, s * 0.243, yc + 0.20, z0 + 0.21, 0.015, 0.006, 'x', 10);
    cy(M.RIM, s * 0.247, yc + 0.20, z0 + 0.21, 0.006, 0.003, 'x', 6);
  }
  sticker(5, 0.242, yc + 0.225, z0 - 0.04, 0.125, 0.047, '+x');
  const number = look.basket ? 14 : look.headrest ? 13 : 12;
  sticker(number, 0.241, yc + 0.19, z0 - 0.18, 0.052, 0.038, '+x');
  // Original left-side controller, with a recessed panel, charge meter and stick.
  link(M.FRAME, [-0.24, yc + 0.50, z0 - 0.07], [-0.34, yc + 0.50, z0 - 0.12], 0.036);
  rb(M.FRAME, -0.34, yc + 0.54, z0 - 0.12, 0.10, 0.04, 0.14, 0.010);
  sticker(4, -0.34, yc + 0.561, z0 - 0.135, 0.082, 0.102, 'up');
  rb(M.DARK, -0.34, yc + 0.565, z0 - 0.089, 0.026, 0.008, 0.026, 0.003);
  cy(M.DARK, -0.34, yc + 0.574, z0 - 0.089, 0.010, 0.025, 'y', 8);
  rb(M.DARK, -0.34, yc + 0.592, z0 - 0.089, 0.028, 0.022, 0.028, 0.009);
  // Ivory transverse braces stay ivory, inside the coloured back as originally.
  for (let k = 0; k < (look.basket ? 3 : look.headrest ? 2 : 1); k++) cy(M.RIM, 0, yc + 0.44 + k * 0.10, backZ, 0.012, 0.46, 'x', 8);

  if (look.headrest) {
    for (const s of [-1, 1]) {
      cy(M.FRAME, s * 0.10, yc + 0.94, backZ, 0.014, 0.16, 'y', 8);
      cy(M.DARK, s * 0.10, backTop - 0.015, backZ, 0.019, 0.025, 'y', 8);
    }
    rb(M.CLOTH, 0, row.h - 0.08, backZ, 0.29, 0.16, 0.08, 0.025, { seg: 2 });
    rb(M.SEAM, 0, row.h - 0.13, backZ - 0.0405, 0.23, 0.003, 0.002, 0.0007);
  }
  if (look.basket) basket(yc, z0);
}

function basket(yc, z0) {
  // Original pink rear carrier, its warm tan bottom, and two small anti-tip wheels.
  for (const s of [-1, 1]) {
    link(M.FRAME, [s * 0.19, yc + 0.22, z0 + 0.22], [s * 0.19, 0.058495674730909414, z0 + 0.48], 0.030);
    wheel(s * 0.19, 0.058495674730909414, z0 + 0.48, 0.06, 0.29, true);
    link(M.FRAME, [s * 0.16, yc + 0.32, z0 + 0.24], [s * 0.16, yc + 0.37, z0 + 0.45], 0.032);
  }
  rb(M.WOOD, 0, yc + 0.355, z0 + 0.45, 0.33, 0.05, 0.25, 0.007);
  for (const s of [-1, 1]) {
    rb(M.PAINT, s * 0.157, yc + 0.43, z0 + 0.45, 0.016, 0.20, 0.25, 0.006);
    rb(M.PAINT, 0, yc + 0.43, z0 + 0.45 + s * 0.117, 0.33, 0.20, 0.016, 0.006);
    rb(M.PAINT, s * 0.157, yc + 0.526, z0 + 0.45, 0.020, 0.012, 0.254, 0.004);
    rb(M.PAINT, 0, yc + 0.526, z0 + 0.45 + s * 0.117, 0.334, 0.012, 0.018, 0.004);
  }
  for (const x of [-0.099, 0, 0.099]) rb(M.RIM, x, yc + 0.43, z0 + 0.321, 0.03, 0.16, 0.012, 0.003);
  sticker(6, 0, yc + 0.43, z0 + 0.5755, 0.24, 0.074, '+z');
  // A neatly folded care cloth and a capped bottle inside the open basket.
  rb(M.IVORY, -0.068, yc + 0.405, z0 + 0.46, 0.12, 0.045, 0.16, 0.013);
  rb(M.HEM, -0.068, yc + 0.40, z0 + 0.538, 0.10, 0.003, 0.002, 0.0007);
  rb(M.IVORY, 0.081, yc + 0.427, z0 + 0.46, 0.065, 0.095, 0.065, 0.013);
  cy(M.FRAME, 0.081, yc + 0.48, z0 + 0.46, 0.022, 0.015, 'y', 10);
}
