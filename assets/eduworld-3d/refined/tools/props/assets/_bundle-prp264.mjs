import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// The principal finishes below are the original GLB COLOR_0 values, kept on their
// original workbench parts. Small new fittings use restrained workshop colours.
const C = {
  ivory: [0.806952, 0.760525, 0.651406],
  steel: [0.366253, 0.456411, 0.479320],
  darkSteel: [0.242281, 0.327778, 0.346704],
  pink: [0.679542, 0.491021, 0.533276],
  tan: [0.672443, 0.545724, 0.346704],
  wood: [0.630757, 0.456412, 0.274677],
  lilac: [0.508881, 0.502886, 0.658375],
  mint: [0.396755, 0.577580, 0.502886],
  ink: [0.205, 0.275, 0.29],
  cream: [0.91, 0.84, 0.67],
  coral: [0.78, 0.38, 0.30],
  sage: [0.43, 0.61, 0.49],
  blue: [0.34, 0.53, 0.67],
  brass: [0.71, 0.56, 0.30],
  white: [0.93, 0.91, 0.84],
};

const mat = (name, color, texture) => ({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
const rb = (m, x, y, z, w, h, d, r = 0.008, res = 0.32, seg = 1) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg, res, uv: 1 });
const cyl = (m, x, y, z, radius, length, axis = 'y', seg = 10) =>
  cylinder(m, x, y, z, radius, length, { axis, seg, bevel: Math.min(0.002, radius * 0.16), caps: true, res: 0.08, uv: 1 });

async function common(labelText) {
  const label = await labelTexture([{ text: labelText, size: 46, color: '#51493c' }], {
    width: 320, height: 140, paper: '#f4ecd8', border: '#b9a987', radius: 12, out: [256, 112],
  });
  return { label, labelMaterial: mat('printed safety label', [1, 1, 1], 0) };
}

function frontLabel(m, x, y, z, w = 0.19, h = 0.027) {
  decal(m, x, y, z, w * 1.12, h * 1.12, '+z');
}

function legs(m, xs, zs, bottom, top, w = 0.05, d = 0.05) {
  for (const x of xs) for (const z of zs) rb(m, x, (bottom + top) / 2, z, w, top - bottom, d, 0.012, 0.3);
}

function feet(m, xs, zs, y = 0.018, radius = 0.018) {
  for (const x of xs) for (const z of zs) cyl(m, x, y, z, radius, y * 2, 'y', 8);
}

function boltRow(m, xs, y, z, axis = 'z', radius = 0.006) {
  for (const x of xs) cyl(m, x, y, z, radius, 0.004, axis, 8);
}

function addSinkTable(row, labelIndex) {
  const [ivory, steel, dark, aqua] = [0, 1, 2, 3];
  const topBottom = 0.73, top = 0.8;
  // Four countertop leaves retain the original square sink opening near the middle.
  rb(ivory, -0.55, 0.765, 0, 0.90, 0.07, 0.8, 0.012, 0.42);
  rb(ivory, 0.60, 0.765, 0, 0.80, 0.07, 0.8, 0.012, 0.42);
  rb(ivory, 0.05, 0.765, -0.265, 0.30, 0.07, 0.27, 0.008, 0.25);
  rb(ivory, 0.05, 0.765, 0.245, 0.30, 0.07, 0.31, 0.008, 0.25);

  // Shallow inset basin, rolled rim, drain, and a school-safe gooseneck tap.
  rb(steel, 0.05, 0.748, -0.02, 0.274, 0.012, 0.194, 0.006, 0.16);
  rb(steel, -0.102, 0.791, -0.02, 0.012, 0.014, 0.226, 0.004, 0.1);
  rb(steel, 0.202, 0.791, -0.02, 0.012, 0.014, 0.226, 0.004, 0.1);
  rb(steel, 0.05, 0.791, -0.137, 0.30, 0.014, 0.012, 0.004, 0.1);
  rb(steel, 0.05, 0.791, 0.097, 0.30, 0.014, 0.012, 0.004, 0.1);
  cyl(steel, 0.05, 0.756, -0.02, 0.016, 0.008, 'y', 12);
  cyl(dark, 0.05, 0.761, -0.02, 0.006, 0.003, 'y', 8);
  cyl(steel, 0.05, (top + row.h) / 2, -0.275, 0.012, row.h - top, 'y', 12);
  cyl(steel, 0.05, 1.018, -0.196, 0.010, 0.158, 'z', 12);
  cyl(steel, 0.018, 0.91, -0.275, 0.012, 0.064, 'x', 10);
  cyl(steel, 0.082, 0.91, -0.275, 0.012, 0.064, 'x', 10);
  cyl(steel, 0.018, 0.91, -0.275, 0.014, 0.014, 'y', 8);
  cyl(steel, 0.082, 0.91, -0.275, 0.014, 0.014, 'y', 8);

  legs(steel, [-0.93, 0.93], [-0.33, 0.33], 0, topBottom, 0.05, 0.05);
  rb(steel, 0, 0.708, -0.33, 1.84, 0.035, 0.035, 0.008, 0.35);
  rb(steel, 0, 0.708, 0.33, 1.84, 0.035, 0.035, 0.008, 0.35);
  rb(steel, -0.93, 0.708, 0, 0.035, 0.035, 0.62, 0.008, 0.3);
  rb(steel, 0.93, 0.708, 0, 0.035, 0.035, 0.62, 0.008, 0.3);
  feet(dark, [-0.93, 0.93], [-0.33, 0.33], 0.016, 0.017);
  boltRow(steel, [-0.91, 0.91], 0.714, 0.358, 'z', 0.006);
  boltRow(steel, [-0.91, 0.91], 0.714, -0.358, 'z', 0.006);

  // Soap, sponge, and a tidy label make the sink read as a working classroom station.
  rb(aqua, -0.60, 0.855, -0.22, 0.075, 0.11, 0.065, 0.012, 0.12);
  cyl(steel, -0.60, 0.918, -0.22, 0.009, 0.016, 'y', 8);
  rb(3, -0.46, 0.812, -0.22, 0.09, 0.024, 0.065, 0.008, 0.1);
  frontLabel(labelIndex, -0.50, 0.765, row.d / 2, 0.18, 0.026);
}

function addScienceIsland(row, labelIndex) {
  const [ivory, steel, pink, dark, aqua, clear] = [0, 1, 2, 3, 4, 5];
  rb(ivory, 0, 0.765, 0, row.w, 0.07, row.d, 0.016, 0.46, 2);
  legs(steel, [-1.105, 1.105], [-0.455, 0.455], 0, 0.73, 0.05, 0.05);
  rb(pink, 0, 0.22, 0, 2.13, 0.055, 0.89, 0.012, 0.35);
  rb(steel, 0, 0.258, -0.425, 2.10, 0.026, 0.028, 0.006, 0.3);
  rb(steel, 0, 0.258, 0.425, 2.10, 0.026, 0.028, 0.006, 0.3);
  rb(steel, -1.04, 0.258, 0, 0.028, 0.026, 0.82, 0.006, 0.25);
  rb(steel, 1.04, 0.258, 0, 0.028, 0.026, 0.82, 0.006, 0.25);
  rb(steel, 0, 0.708, -0.455, 2.16, 0.035, 0.035, 0.008, 0.35);
  rb(steel, 0, 0.708, 0.455, 2.16, 0.035, 0.035, 0.008, 0.35);
  feet(dark, [-1.105, 1.105], [-0.455, 0.455], 0.015, 0.016);
  boltRow(steel, [-1.06, -0.35, 0.35, 1.06], 0.252, 0.447, 'z', 0.006);

  // Stowage on the lower shelf: a lipped tray, tube rack, and grouped sample vials.
  rb(dark, -0.50, 0.260, 0.02, 0.42, 0.025, 0.28, 0.014, 0.18);
  rb(aqua, -0.50, 0.276, 0.02, 0.38, 0.012, 0.24, 0.008, 0.14);
  rb(steel, 0.47, 0.260, -0.03, 0.42, 0.025, 0.20, 0.009, 0.15);
  rb(steel, 0.47, 0.334, -0.03, 0.38, 0.016, 0.16, 0.006, 0.15);
  for (const x of [0.30, 0.64]) for (const z of [-0.10, 0.04]) {
    rb(steel, x, 0.29925, z, 0.016, 0.0535, 0.016, 0.003, 0.10);
  }
  for (let i = 0; i < 5; i++) {
    const x = 0.32 + i * 0.075;
    cyl(clear, x, 0.377, -0.03, 0.012, 0.072, 'y', 8);
    cyl(aqua, x, 0.412, -0.03, 0.012, 0.012, 'y', 8);
  }
  rb(steel, 0.00, 0.2975, -0.03, 0.10, 0.10, 0.12, 0.012, 0.1);

  // Stored beneath the bench: a compact microscope and two capped reagent beakers.
  rb(steel, -0.82, 0.263, -0.15, 0.18, 0.03, 0.13, 0.010, 0.10);
  rb(steel, -0.82, 0.309, -0.15, 0.045, 0.065, 0.045, 0.009, 0.08);
  cyl(dark, -0.82, 0.341, -0.19, 0.012, 0.08, 'z', 10);
  rb(dark, -0.82, 0.329, -0.13, 0.09, 0.022, 0.07, 0.007, 0.08);
  cyl(clear, 0.63, 0.31, -0.16, 0.027, 0.12, 'y', 12);
  cyl(aqua, 0.63, 0.273, -0.16, 0.022, 0.035, 'y', 12);
  cyl(steel, 0.63, 0.372, -0.16, 0.029, 0.008, 'y', 12);
  cyl(clear, 0.75, 0.29, -0.16, 0.021, 0.08, 'y', 12);
  cyl(steel, 0.75, 0.334, -0.16, 0.023, 0.008, 'y', 12);
  frontLabel(labelIndex, 0, 0.765, row.d / 2, 0.20, 0.026);
}

function addArtBench(row, labelIndex) {
  const [ivory, steel, support, wood, dark, paint, brush, bristles] = [0, 1, 2, 3, 4, 5, 6, 7];
  rb(ivory, 0, 0.715, 0, 2, 0.07, 0.8, 0.014, 0.42, 2);
  // The original's two warm trestle panels and rear wood stop stay on their own parts.
  rb(support, -0.70, 0.40, 0, 0.40, 0.50, 0.55, 0.018, 0.35, 2);
  rb(support, 0.70, 0.40, 0, 0.40, 0.50, 0.55, 0.018, 0.35, 2);
  rb(wood, 0, 0.78, -0.38, 2, 0.045, 0.035, 0.006, 0.25);
  legs(steel, [-0.93, 0.93], [-0.33, 0.33], 0, 0.68, 0.05, 0.05);
  rb(steel, 0, 0.665, -0.33, 1.84, 0.03, 0.03, 0.006, 0.3);
  rb(steel, 0, 0.665, 0.33, 1.84, 0.03, 0.03, 0.006, 0.3);
  feet(dark, [-0.93, 0.93], [-0.33, 0.33], 0.016, 0.017);
  for (const x of [-0.78, -0.62, 0.62, 0.78]) {
    cyl(steel, x, 0.22, 0.278, 0.008, 0.006, 'z', 8);
    cyl(steel, x, 0.58, 0.278, 0.008, 0.006, 'z', 8);
  }

  // A low paint tray, four pigment wells, and two brushes sit safely below the original height.
  rb(dark, -0.42, 0.758, 0.12, 0.26, 0.016, 0.15, 0.012, 0.12);
  rb(bristles, -0.42, 0.768, 0.12, 0.235, 0.008, 0.125, 0.008, 0.1);
  for (let i = 0; i < 4; i++) cyl(paint, -0.51 + i * 0.06, 0.775, 0.12, 0.018, 0.008, 'y', 10);
  cyl(wood, 0.12, 0.756, 0.16, 0.006, 0.30, 'x', 8);
  cyl(bristles, 0.25, 0.758, 0.16, 0.008, 0.06, 'x', 8);
  cyl(steel, 0.21, 0.756, 0.16, 0.006, 0.05, 'x', 8);
  rb(wood, 0.52, 0.758, -0.02, 0.24, 0.016, 0.12, 0.008, 0.12);
  frontLabel(labelIndex, 0, 0.715, 0.4, 0.19, 0.026);
}

function addWoodworkingBench(row, labelIndex) {
  const [wood, steel, dark, toolWood, tan, ink] = [0, 1, 2, 3, 4, 5];
  const tableZ = -0.1045;
  rb(wood, 0, 0.765, tableZ, 2, 0.07, 0.8, 0.014, 0.42, 2);
  legs(steel, [-0.93, 0.93], [-0.4345, 0.383], 0, 0.73, 0.05, 0.05);
  rb(steel, 0, 0.707, -0.4345, 1.84, 0.034, 0.034, 0.008, 0.35);
  rb(steel, 0, 0.707, 0.383, 1.84, 0.034, 0.034, 0.008, 0.35);
  rb(steel, -0.93, 0.34, -0.025, 0.034, 0.03, 0.72, 0.008, 0.3);
  rb(steel, 0.93, 0.34, -0.025, 0.034, 0.03, 0.72, 0.008, 0.3);
  feet(dark, [-0.93, 0.93], [-0.4345, 0.383], 0.016, 0.017);

  // Right-front vise: fixed jaw, sliding jaw, threaded screw and crank remain on the original end.
  rb(steel, 0.55, 0.714, 0.40, 0.166, 0.0136, 0.209, 0.004, 0.12);
  rb(steel, 0.55, 0.789, 0.344, 0.166, 0.136, 0.055, 0.012, 0.13);
  rb(steel, 0.55, 0.8564, 0.482, 0.166, 0.0328, 0.045, 0.008, 0.12);
  rb(dark, 0.55, 0.855, 0.5035, 0.132, 0.018, 0.002, 0.001, 0.08);
  cyl(steel, 0.55, 0.755, 0.395, 0.012, 0.18, 'z', 12);
  cyl(steel, 0.55, 0.755, 0.484, 0.015, 0.012, 'z', 10);
  cyl(steel, 0.55, 0.755, 0.48, 0.009, 0.13, 'x', 10);
  cyl(steel, 0.485, 0.755, 0.48, 0.012, 0.022, 'x', 8);
  cyl(steel, 0.615, 0.755, 0.48, 0.012, 0.022, 'x', 8);
  for (const x of [0.49, 0.61]) cyl(steel, x, 0.82, 0.374, 0.008, 0.006, 'z', 8);

  // Flat sanding stock, a pencil, a small chisel and ruler ticks dress the clear working surface.
  rb(tan, -0.43, 0.813, -0.16, 0.32, 0.026, 0.12, 0.008, 0.12);
  cyl(toolWood, -0.45, 0.806, 0.12, 0.006, 0.28, 'x', 8);
  cyl(steel, -0.29, 0.806, 0.12, 0.006, 0.04, 'x', 8);
  cyl(toolWood, -0.12, 0.809, -0.25, 0.009, 0.22, 'x', 8);
  cyl(steel, 0.00, 0.809, -0.25, 0.006, 0.08, 'x', 8);
  for (let i = 0; i < 9; i++) rb(ink, -0.82 + i * 0.055, 0.802, 0.255, 0.003, 0.003, i % 2 ? 0.024 : 0.038, 0.001, 0.1);
  frontLabel(labelIndex, -0.28, 0.765, tableZ + 0.4, 0.18, 0.026);
}

function addElectronicsBench(row, labelIndex) {
  const [ivory, steel, lilac, dark, board, brass, white] = [0, 1, 2, 3, 4, 5, 6];
  rb(ivory, 0, 0.765, 0.01, 2, 0.07, 0.8, 0.014, 0.42, 2);
  legs(steel, [-0.93, 0.93], [-0.32, 0.34], 0, 0.73, 0.05, 0.05);
  rb(steel, 0, 0.708, -0.32, 1.84, 0.035, 0.035, 0.008, 0.35);
  rb(steel, 0, 0.708, 0.34, 1.84, 0.035, 0.035, 0.008, 0.35);
  rb(steel, -0.93, 0.71, 0.01, 0.035, 0.035, 0.66, 0.008, 0.3);
  rb(steel, 0.93, 0.71, 0.01, 0.035, 0.035, 0.66, 0.008, 0.3);

  // Back-mounted risers hold the lavender upper shelf, leaving the stepped silhouette clear.
  rb(steel, -0.82, 1.01125, -0.20, 0.045, 0.4225, 0.045, 0.009, 0.25);
  rb(steel, 0.82, 1.01125, -0.20, 0.045, 0.4225, 0.045, 0.009, 0.25);
  rb(steel, -0.82, 0.82, -0.20, 0.11, 0.025, 0.10, 0.006, 0.12);
  rb(steel, 0.82, 0.82, -0.20, 0.11, 0.025, 0.10, 0.006, 0.12);
  rb(lilac, 0, 1.25, -0.20, 1.8, 0.055, 0.42, 0.012, 0.34, 2);
  for (const x of [-0.80, 0.80]) cyl(steel, x, 1.25, 0.008, 0.008, 0.004, 'z', 8);

  // A compact PCB, component chips, solder spool, and hand tool sit on the main top.
  rb(board, 0.40, 0.814, 0.13, 0.42, 0.028, 0.24, 0.008, 0.14);
  rb(dark, 0.34, 0.837, 0.10, 0.07, 0.018, 0.06, 0.004, 0.1);
  rb(dark, 0.45, 0.836, 0.16, 0.05, 0.016, 0.04, 0.004, 0.1);
  for (let i = 0; i < 4; i++) rb(brass, 0.27 + i * 0.055, 0.835, 0.245, 0.025, 0.012, 0.012, 0.003, 0.08);
  cyl(white, -0.37, 0.823, 0.16, 0.032, 0.046, 'y', 14);
  cyl(brass, -0.37, 0.849, 0.16, 0.021, 0.008, 'y', 12);
  cyl(steel, -0.37, 0.850, 0.16, 0.009, 0.009, 'y', 10);
  cyl(steel, -0.05, 0.812, 0.23, 0.010, 0.30, 'x', 10);
  cyl(brass, -0.19, 0.812, 0.23, 0.012, 0.07, 'x', 8);
  rb(white, -0.05, 0.809, -0.12, 0.18, 0.018, 0.10, 0.008, 0.1);
  frontLabel(labelIndex, 0, 0.765, 0.41, 0.19, 0.026);
}

function addRollingBench(row, labelIndex) {
  const [ivory, steel, mint, wheel, dark, caseColor, tool, brass] = [0, 1, 2, 3, 4, 5, 6, 7];
  const topY = row.h, bottomOfTop = topY - 0.07;
  rb(ivory, 0, topY - 0.035, 0, 2, 0.07, 0.8, 0.014, 0.42, 2);
  legs(steel, [-0.92, 0.92], [-0.32, 0.32], 0.09755, bottomOfTop, 0.07, 0.07);
  rb(mint, 0, 0.21755, 0, 1.78, 0.055, 0.64, 0.012, 0.34);
  rb(mint, 0, 0.258, 0.307, 1.76, 0.022, 0.026, 0.006, 0.28);
  rb(mint, 0, 0.258, -0.307, 1.76, 0.022, 0.026, 0.006, 0.28);
  rb(steel, 0, 0.704, -0.32, 1.82, 0.035, 0.035, 0.008, 0.3);
  rb(steel, 0, 0.704, 0.32, 1.82, 0.035, 0.035, 0.008, 0.3);

  // Four visible casters with fork stems and axle caps; the original wheel finish is retained.
  for (const x of [-0.90, 0.90]) for (const z of [-0.32, 0.32]) {
    cyl(wheel, x, 0.04755, z, 0.04755, 0.055, 'x', 16);
    rb(steel, x, 0.094, z, 0.06, 0.025, 0.055, 0.008, 0.15);
    cyl(steel, x, 0.04755, z + 0.030, 0.010, 0.012, 'x', 8);
  }

  // A lidded portable tool case and its neatly nested tools occupy the lower mint tray.
  rb(caseColor, -0.43, 0.32, -0.015, 0.36, 0.15, 0.27, 0.018, 0.16);
  rb(steel, -0.43, 0.398, -0.015, 0.34, 0.012, 0.25, 0.006, 0.12);
  rb(dark, -0.43, 0.335, 0.124, 0.10, 0.035, 0.012, 0.004, 0.1);
  rb(brass, -0.43, 0.34, 0.133, 0.035, 0.024, 0.008, 0.003, 0.08);
  cyl(tool, 0.22, 0.253, 0.00, 0.008, 0.34, 'x', 8);
  cyl(brass, 0.11, 0.253, 0.00, 0.010, 0.08, 'x', 8);
  cyl(steel, 0.42, 0.253, -0.12, 0.010, 0.30, 'x', 8);
  cyl(tool, 0.30, 0.253, -0.12, 0.009, 0.08, 'x', 8);
  rb(steel, 0.45, 0.26255, 0.15, 0.18, 0.035, 0.12, 0.008, 0.1);
  frontLabel(labelIndex, 0, topY - 0.035, row.d / 2, 0.19, 0.026);
}

export default async function make(row) {
  const labelText = row.short.endsWith('001-v1') ? '싱크 실험대'
    : row.short.endsWith('002-v1') ? '목공 바이스'
      : row.short.endsWith('003-v1') ? '과학 실험대'
        : row.short.endsWith('004-v1') ? '미술 작업대'
          : row.short.endsWith('005-v1') ? '전자 작업대' : '공구 작업대';
  const { label, labelMaterial } = await common(labelText);
  let materials;
  if (row.short.endsWith('001-v1')) {
    materials = [mat('original ivory enamel', C.ivory), mat('original blue grey steel', C.steel), mat('drain shadow', C.ink), mat('soap bottle', C.sage), labelMaterial];
    addSinkTable(row, 4);
  } else if (row.short.endsWith('002-v1')) {
    materials = [mat('original warm worktop wood', C.wood), mat('original blue grey steel', C.steel), mat('rubber feet', C.darkSteel), mat('woodworking stock', C.tan), mat('pencil wood', C.brass), mat('ruler marks', C.ink), labelMaterial];
    addWoodworkingBench(row, 6);
  } else if (row.short.endsWith('003-v1')) {
    materials = [mat('original ivory enamel', C.ivory), mat('original blue grey steel', C.steel), mat('original pink lower shelf', C.pink), mat('rubber feet', C.darkSteel), mat('sample tray', C.mint), mat('sample vials', C.white), labelMaterial];
    addScienceIsland(row, 6);
  } else if (row.short.endsWith('004-v1')) {
    materials = [mat('original ivory enamel', C.ivory), mat('original blue grey steel', C.steel), mat('original tan trestles', C.tan), mat('original darker wood stop', C.wood), mat('tray and fittings', C.ink), mat('paint pigments', C.coral), mat('brush handle', C.brass), mat('brush bristles', C.white), labelMaterial];
    addArtBench(row, 8);
  } else if (row.short.endsWith('005-v1')) {
    materials = [mat('original ivory enamel', C.ivory), mat('original blue grey steel', C.steel), mat('original lilac upper shelf', C.lilac), mat('electronic board', C.sage), mat('component housings', C.ink), mat('copper contacts', C.brass), mat('solder spool', C.white), labelMaterial];
    addElectronicsBench(row, 7);
  } else if (row.short.endsWith('006-v1')) {
    materials = [mat('original ivory enamel', C.ivory), mat('original blue grey steel', C.steel), mat('original mint lower shelf', C.mint), mat('original dark caster wheels', C.darkSteel), mat('caster axle hardware', C.ink), mat('tool case', C.coral), mat('tool handles', C.brass), mat('metal tools', C.steel), labelMaterial];
    addRollingBench(row, 8);
  } else {
    throw new Error(`Unsupported prp264 asset: ${row.short}`);
  }
  return { materials, textures: [label], bake: { strength: 0.22 } };
}
