import { allParts } from '../../kit.mjs';
import { M, makeMaterials } from './_bundle-prp138-materials.mjs';
import { space, verticalPull, horizontalPull, plate } from './_bundle-prp138-geometry.mjs';

function reception(row, variant) {
  const g = space(row, 2.07, 0.748, 1.02);
  const { B, Q, C, stamp, screw, turn } = g;
  const count = variant === 3 ? 3 : variant === 2 ? 2 : 1;

  // Original high storage unit at left, low writing surface at right, doors toward +z.
  for (const x of [-0.9825, 0.1725]) B(M.wood, x, 0.485, -0.019, 0.045, 0.97, 0.65, 0.007);
  B(M.wood, -0.405, 0.485, -0.3215, 1.2, 0.97, 0.045, 0.007);
  for (let j = 1; j < count; j++) B(M.wood, -1.005 + j * 1.2 / count, 0.485, -0.019, 0.045, 0.97, 0.65, 0.004);
  for (const y of [0.0225, 0.485, 0.9475]) B(M.ivory, -0.405, y, -0.019, 1.2, 0.045, 0.65, 0.007);
  B(M.ivory, -0.405, 0.995, -0.019, 1.26, 0.05, 0.71, 0.014, { seg: 2 });
  B(M.ivory, 0.625, 0.73, -0.019, 0.82, 0.06, 0.65, 0.014, { seg: 2 });

  for (let i = 0; i < count; i++) {
    const pitch = 1.2 / count, cx = -1.005 + (i + 0.5) * pitch, dw = pitch - 0.025;
    B(M.face, cx, 0.485, 0.318, dw, 0.945, 0.035, 0.009);
    const hx = cx + dw * 0.28;
    verticalPull(g, hx, 0.485, 0.3355, 0.374);
    for (const y of [0.235, 0.735]) {
      Q(M.steel, cx - dw / 2 + 0.018, y, 0.3364, 0.017, 0.042, 0.004);
      screw(cx - dw / 2 + 0.018, y, 0.3386, '+z', 0.01);
    }
    stamp('lock', hx - 0.027, 0.622, 0.3363, 0.022, 0.022);
    plate(g, 'door' + (i + 1), cx, 0.893, 0.337, Math.min(0.19, dw * 0.62), 0.052);
  }
  plate(g, 'reception', -0.405, 0.795, 0.3375, 0.275, 0.095);

  if (variant === 3) {
    // Modular variant keeps the original broad panel legs and rear modesty rail.
    for (const x of [0.3, 0.95]) {
      B(M.frame, x, 0.35, -0.019, 0.045, 0.7, 0.57, 0.008);
      Q(M.rubber, x, 0.009, -0.019, 0.045, 0.018, 0.55);
      for (const z of [-0.24, 0.2]) screw(x + 0.0228, 0.64, z, '+x');
    }
    B(M.frame, 0.625, 0.476, -0.266, 0.66, 0.065, 0.04, 0.006);
  } else {
    const xs = variant === 2 ? [0.295, 0.955] : [0.285, 0.965];
    for (const x of xs) for (const z of [-0.274, 0.236]) {
      B(M.frame, x, 0.358, z, 0.045, 0.684, 0.045, 0.007);
      B(M.rubber, x, 0.008, z, 0.045, 0.016, 0.045, 0.004);
      screw(x, 0.642, z + 0.023, '+z', 0.011);
    }
    if (variant === 2) {
      for (const x of xs) {
        B(M.frame, x, 0.125, -0.019, 0.045, 0.025, 0.55, 0.005);
        B(M.frame, x, 0.49, -0.019, 0.035, 0.028, 0.55, 0.005);
      }
      B(M.frame, 0.625, 0.476, -0.2335, 0.66, 0.055, 0.04, 0.005);
    }
  }

  // A compact visitor terminal fits on the low counter and below the original high top.
  B(M.navy, 0.835, 0.773, -0.17, 0.17, 0.026, 0.13, 0.01);
  B(M.frame, 0.835, 0.819, -0.185, 0.035, 0.075, 0.03, 0.006);
  const screen = B(M.navy, 0.835, 0.887, -0.17, 0.205, 0.123, 0.022, 0.009);
  turn(screen, -12, 0.835, 0.887, -0.17);
  const display = stamp('screen', 0.835, 0.887, -0.1586, 0.183, 0.101);
  turn(display, -12, 0.835, 0.887, -0.17);
  const terminalBack = stamp('brand', 0.835, 0.887, -0.182, 0.14, 0.052, '-z');
  turn(terminalBack, -12, 0.835, 0.887, -0.17);

  // Shallow tray, printed forms, ticket and a pen in its weighted holder.
  B(M.frame, 0.465, 0.767, 0.105, 0.29, 0.014, 0.225, 0.007);
  for (const x of [0.326, 0.604]) Q(M.frame, x, 0.778, 0.105, 0.012, 0.016, 0.225);
  Q(M.frame, 0.465, 0.778, 0.2115, 0.29, 0.016, 0.012);
  Q(M.paper, 0.465, 0.7765, 0.102, 0.252, 0.006, 0.183);
  stamp('form', 0.465, 0.7801, 0.102, 0.245, 0.174, 'up');
  Q(M.paper, 0.748, 0.762, 0.174, 0.095, 0.003, 0.055);
  stamp('ticket', 0.748, 0.7637, 0.174, 0.092, 0.05, 'up');
  B(M.navy, 0.4, 0.771, -0.17, 0.072, 0.022, 0.065, 0.008);
  C(M.brass, 0.4, 0.818, -0.17, 0.006, 0.09);
  C(M.navy, 0.4, 0.868, -0.17, 0.005, 0.016);
  stamp('grommet', 0.965, 0.7608, -0.255, 0.034, 0.034, 'up');
  plate(g, 'accessible', 0.625, 0.726, 0.3085, 0.235, 0.04);
  plate(g, 'inventory', 0.1955, 0.17, -0.09, 0.16, 0.065, '+x');
}

function drawingCabinet(row, variant) {
  const g = space(row, 1.45, 0.918, 0.95);
  const { B, Q, C, stamp, screw } = g;
  const count = variant === 3 ? 8 : variant === 2 ? 6 : 4;

  // Warm wooden carcass, original ivory shelves, full-width coloured shallow drawers.
  for (const x of [-0.6995, 0.6995]) B(M.wood, x, 0.482, -0.034, 0.045, 0.936, 0.85, 0.007);
  B(M.wood, 0, 0.482, -0.4365, 1.45, 0.936, 0.045, 0.007);
  for (let i = 0; i <= count; i++) {
    const y = i * (0.95 - 0.045) / count + 0.0225;
    if (i === count) {
      // Full, uninterrupted ivory working surface flush with the original catalog height.
      B(M.ivory, 0, 0.93125, -0.034, 1.45, 0.0375, 0.85, 0.007);
    } else B(M.ivory, 0, y, -0.034, 1.45, 0.045, 0.85, 0.006);
  }

  const pitch = 0.95 / count;
  for (let i = 0; i < count; i++) {
    const cy = (i + 0.5) * pitch;
    B(M.face, 0, cy, 0.403, 1.425, pitch - 0.025, 0.035, 0.008);
    horizontalPull(g, 0, cy, 0.4205, 0.459);
    plate(g, 'drawer' + (count - 1 - i), -0.4, cy, 0.422, 0.235, 0.046);
    for (const x of [-0.675, 0.675]) screw(x, cy, 0.4213, '+z', 0.012);
  }
  stamp('lock', 0.57, 0.95 - pitch / 2, 0.4215, 0.03, 0.03);
  for (const x of [-0.654, 0.654]) for (const z of [-0.4, 0.328]) B(M.rubber, x, 0.007, z, 0.075, 0.014, 0.07, 0.004);

  // Recessed paper stack and butter-yellow drafting pencil; nothing rises above the catalog height.
  Q(M.paper, -0.16, 0.9494, -0.035, 0.56, 0.001, 0.34);
  stamp('plan', -0.16, 0.94995, -0.035, 0.548, 0.328, 'up');
  C(M.pencil, 0.26, 0.9467, 0.08, 0.0026, 0.225, 'z', 6);
  C(M.navy, 0.26, 0.9467, 0.195, 0.0024, 0.009, 'z', 6);
  B(M.eraser, 0.4, 0.9465, -0.225, 0.052, 0.006, 0.027, 0.002);
  Q(M.paper, 0.4, 0.9467, -0.225, 0.027, 0.0064, 0.0273);
  const step = (0.95 - 0.045) / count, clear = step - 0.045;
  plate(g, 'archive', 0.7225, 0.905 - clear / 2, -0.075, 0.22, Math.min(0.085, clear - 0.018), '+x');
  plate(g, 'inventory', 0.7225, 0.045 + clear / 2, -0.12, 0.165, Math.min(0.065, clear - 0.018), '+x');
  stamp('care', 0.38, 0.83, -0.4588, 0.21, 0.072, '-z');
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)?.[1]);
  const look = await makeMaterials(row);
  if (row.short.includes('split-height-reception')) reception(row, variant);
  else drawingCabinet(row, variant);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000 || look.textures.length > 6) throw Error(`prp138 hard budget exceeded: ${points} points / ${look.textures.length} textures`);
  return { ...look, bake: { strength: 0.1, far: 0.18 } };
}
