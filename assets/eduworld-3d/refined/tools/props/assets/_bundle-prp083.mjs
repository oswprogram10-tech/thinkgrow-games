import { transform } from '../../kit.mjs';
import { M, PRINT, materialsFor } from './_bundle-prp083-materials.mjs';
import { soft, pin, print, bowl, dishes, jar, mug, basket, towel, beam, exactEnvelope } from './_bundle-prp083-geometry.mjs';

function labelHolder(id, x, y, z, width = 0.13) {
  soft(M.METAL, x, y, z - 0.003, width + 0.012, 0.038, 0.006, 0.003);
  print(id, x, y, z + 0.0003, width, 0.032);
}

function rack(row, variant) {
  const { w: W, h: H, d: D } = row;
  const cols = variant === 1 ? 1 : variant === 3 ? 3 : 2, levels = cols + 2;
  const t = W / 1.1 * 0.045, slab = 0.045, step = (H - slab) / levels;
  const verticals = [-W / 2 + t / 2, W / 2 - t / 2];
  for (let i = 1; i < cols; i++) verticals.push(-W / 2 + W * i / cols);
  // Original ivory slabs cross the tan panels. Splitting the panels at each
  // slab preserves those side stripes without coplanar overlapping faces.
  for (const x of verticals) for (let j = 0; j < levels; j++) {
    const low = j * step + slab, high = (j + 1) * step;
    soft(M.WOOD, x, (low + high) / 2, 0, t, high - low, D, 0.005, { res: 2 });
    // Recessed shelf pin / cam fixing on the narrow front edge.
    print(PRINT.WOOD_SCREW, x, low + 0.028, D / 2 + 0.0001, t * 0.72, t * 0.36);
  }
  for (let j = 0; j <= levels; j++) {
    const y = j * step + slab / 2;
    soft(M.IVORY, 0, y, -0.002, W, slab, D - 0.004, 0.007, { res: 0.4 });
    // Thin laminate edge visible at the front; an inset line stays ivory.
    soft(M.EDGE, 0, y - 0.011, D / 2 - 0.003, W - 0.018, 0.003, 0.002, 0.0008);
    if (j < levels) {
      labelHolder([PRINT.DISHES, PRINT.CUPS, PRINT.PREP, PRINT.TIDY, PRINT.CARE][j], cols === 1 ? -W * 0.27 : -W / 2 + W / cols / 2, y, D / 2 - 0.0012, cols === 1 ? 0.15 : 0.115);
    }
  }
  // Quiet, recessed foot pads and rear anti-tip brackets.
  for (const x of verticals.slice(0, 2)) for (const sign of [-1, 1]) {
    soft(M.RUBBER, x, 0.005, sign * (D / 2 - 0.045), t - 0.01, 0.01, 0.045, 0.003);
  }
  for (const x of verticals.slice(0, 2)) {
    soft(M.METAL, x, H - 0.065, -D / 2 + 0.006, t * 0.7, 0.065, 0.008, 0.003);
    print(PRINT.METAL_SCREW, x, H - 0.055, -D / 2 + 0.0015, 0.022, 0.011, '-z');
  }
  labelHolder(PRINT.RACK, W * 0.24, H - slab / 2, D / 2 - 0.0012, 0.17);
  const cell = (c, r) => [-W / 2 + W / cols * (c + 0.5), r * step + slab, 0.012];
  if (cols === 1) {
    let [x, y, z] = cell(0, 0);
    basket(x - 0.24, y, z, 0.32, 0.27, 0.17);
    towel(x + 0.2, y, z + 0.01, 0.28, 0.21, 3);
    [x, y, z] = cell(0, 1);
    dishes(x - 0.27, y, z, 0.106, 3);
    bowl(M.MINT, x + 0.02, y, z, 0.088, 0.07);
    bowl(M.CERAMIC, x + 0.02, y + 0.026, z, 0.083, 0.064);
    mug(x + 0.26, y, z + 0.01, M.PEACH);
    [x, y, z] = cell(0, 2);
    jar(x - 0.27, y, z, M.MINT, PRINT.RICE, 0.22, 0.073);
    jar(x - 0.06, y, z, M.BUTTER, PRINT.BARLEY, 0.19);
    jar(x + 0.14, y, z, M.CERAMIC, PRINT.SALT, 0.15, 0.052);
    utensilPot(x + 0.33, y, z, 0.21);
  } else if (cols === 3) {
    let [x, y, z] = cell(0, 0);
    basket(x, y, z, 0.27, 0.25, 0.15);
    [x, y, z] = cell(1, 0);
    for (let i = 0; i < 2; i++) {
      soft(i ? M.CERAMIC : M.PEACH, x, y + 0.031 + i * 0.066, z, 0.2, 0.061, 0.17, 0.01);
      soft(M.CERAMIC, x, y + 0.06 + i * 0.066, z, 0.207, 0.012, 0.177, 0.005);
    }
    print(PRINT.PREP, x, y + 0.033, z + 0.086, 0.08, 0.035);
    [x, y, z] = cell(2, 0);
    towel(x, y, z, 0.25, 0.19, 2);
    [x, y, z] = cell(1, 1);
    dishes(x, y, z, 0.09, 3, M.MINT);
    [x, y, z] = cell(2, 1);
    mug(x - 0.01, y, z, M.CERAMIC);
    [x, y, z] = cell(0, 2);
    jar(x, y, z, M.MINT, PRINT.RICE, 0.18, 0.062);
    [x, y, z] = cell(2, 2);
    bowl(M.SKY, x, y, z, 0.075, 0.06);
    bowl(M.CERAMIC, x, y + 0.022, z, 0.07, 0.054);
    [x, y, z] = cell(1, 3);
    jar(x, y, z, M.BUTTER, PRINT.BARLEY, 0.17, 0.058);
    [x, y, z] = cell(0, 3);
    jar(x, y, z, M.CERAMIC, PRINT.SALT, 0.135, 0.05);
    [x, y, z] = cell(0, 4);
    mug(x - 0.018, y, z, M.PEACH);
    [x, y, z] = cell(2, 4);
    utensilPot(x, y, z, 0.19);
  } else {
    let [x, y, z] = cell(0, 0);
    basket(x, y, z, 0.34, 0.27, 0.17);
    [x, y, z] = cell(1, 0);
    towel(x, y, z, 0.29, 0.22, 3);
    [x, y, z] = cell(0, 1);
    dishes(x, y, z, 0.1, 3, M.SAGE);
    [x, y, z] = cell(1, 1);
    bowl(M.SKY, x, y, z, 0.082, 0.065);
    bowl(M.CERAMIC, x, y + 0.023, z, 0.078, 0.058);
    [x, y, z] = cell(0, 2);
    mug(x - 0.09, y, z, M.PEACH);
    mug(x + 0.075, y, z, M.CERAMIC);
    [x, y, z] = cell(1, 2);
    utensilPot(x, y, z, 0.2);
    [x, y, z] = cell(0, 3);
    jar(x, y, z, M.MINT, PRINT.RICE, 0.205, 0.068);
    [x, y, z] = cell(1, 3);
    jar(x, y, z, M.BUTTER, PRINT.BARLEY, 0.18, 0.062);
  }
}

function utensilPot(x, y, z, h) {
  bowl(M.SAGE, x, y, z, 0.05, h * 0.56);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.023, top = h - (i % 2) * 0.018;
    const p = soft(i === 1 ? M.LID : M.METAL, xx, y + top * 0.55, z, 0.009, top * 0.78, 0.009, 0.003);
    transform(p, { rotZ: (i - 1) * -9, about: [xx, y + 0.02, z] });
    soft(i === 1 ? M.LID : M.METAL, xx + (i - 1) * 0.012, y + top, z, i === 1 ? 0.027 : 0.023, 0.036, 0.009, 0.009);
  }
}

function leaf(row, variant) {
  const { w: W, h: H, d: D } = row, sx = W / 1.1, sz = D / 0.6;
  const underside = H - 0.06;
  soft(M.IVORY, 0, H - 0.03, 0, W, 0.06, D, 0.014, { seg: 2, res: 0.35 });
  // Same ivory, a fine underside lamination line and a lightly engraved scale.
  soft(M.EDGE, 0, H - 0.047, D / 2 - 0.001, W - 0.028, 0.003, 0.003, 0.0007);
  print(PRINT.SCALE, -W * 0.21, H + 0.00015, D / 2 - 0.043, 0.25, 0.03, 'up');
  labelHolder(PRINT.LEAF, W * 0.28, H - 0.029, D / 2 - 0.0002, 0.14);
  // Two original diagonal supports, back (-z) low to front (+z) high.
  // Vertical wall plates and horizontal arms make the folding mechanism real.
  for (const sign of [-1, 1]) {
    const x = sign * 0.38 * sx, back = -0.26 * sz, front = 0.18 * sz;
    beam(M.FRAME, x, [0.011825, back], [0.491825, front], 0.035 * sx, 0.035 * sz);
    soft(M.FRAME, x, (underside - 0.012) / 2, back - 0.009 * sz, 0.047 * sx, underside - 0.012, 0.018 * sz, 0.005, { res: 0.3 });
    soft(M.FRAME, x, underside - 0.012, (back + front) / 2, 0.039 * sx, 0.024, front - back + 0.024, 0.005, { res: 0.3 });
    for (const yy of [0.046, underside - 0.065]) {
      print(PRINT.METAL_SCREW, x, yy, back - 0.019 * sz, 0.027, 0.0135, '-z');
    }
    // Upper pivot and the lower wall hinge, with slotted bolt heads.
    for (const [yy, zz] of [[0.034, back], [0.478, front - 0.012]]) {
      pin(M.METAL, x, yy, zz, 0.021, 0.046 * sx, 'x', 10);
      print(PRINT.METAL_SCREW, x + sign * 0.0235 * sx, yy, zz, 0.028, 0.014, sign > 0 ? '+x' : '-x');
    }
    soft(M.RUBBER, x, underside - 0.001, front - 0.05, 0.035 * sx, 0.008, 0.058, 0.003);
    soft(M.METAL, x, underside - 0.045, front - 0.087, 0.062 * sx, 0.052, 0.012, 0.006);
    print(PRINT.RELEASE, x, underside - 0.045, front - 0.0805, 0.056 * sx, 0.028);
    soft(M.RUBBER, x, 0.008, back, 0.046 * sx, 0.016, 0.041 * sz, 0.004);
  }
  // Original one / three / two rear wood mounting blocks, including their
  // asymmetric positions. They belong on the wall side of the asset.
  for (let i = 0; i < variant; i++) {
    const x = (-0.3 + i * 0.15) * sx, z = -0.26 * sz;
    soft(M.WOOD, x, H - 0.3, z, 0.045 * sx, 0.12, 0.04 * sz, 0.004);
    for (const yy of [H - 0.337, H - 0.263]) {
      print(PRINT.WOOD_SCREW, x, yy, z - 0.0201 * sz, 0.025, 0.0125, '-z');
    }
    soft(M.RUBBER, x, H - 0.3, z + 0.021 * sz, 0.03 * sx, 0.055, 0.004, 0.002);
  }
  // Low-profile piano hinge along the back edge: separate alternating leaves.
  const hingeZ = -D / 2 + 0.014;
  soft(M.METAL, 0, underside - 0.004, hingeZ + 0.008, W - 0.12, 0.009, 0.028, 0.003, { res: 0.3 });
  for (let i = 0; i < 9; i++) {
    const x = -W * 0.39 + i * W * 0.0975;
    pin(i % 2 ? M.FRAME : M.METAL, x, underside - 0.009, hingeZ, 0.0075, W * 0.092, 'x', 8);
    if (i % 2 === 0) print(PRINT.IVORY_SCREW, x, underside - 0.003, hingeZ + 0.02, 0.022, 0.011, 'up');
  }
  print(PRINT.FOLD, W * 0.19, underside - 0.021, -D / 2 + 0.007, 0.13, 0.045, '-z');
  // A small washable tea towel hangs over the front rim, within the footprint.
  // It adds an everyday kitchen detail without raising the working surface.
  const towelX = (variant === 3 ? 0.22 : -0.22) * W;
  soft(M.CLOTH, towelX, H - 0.099, D / 2 - 0.005, 0.154, 0.136, 0.012, 0.006);
  print(PRINT.TOWEL, towelX, H - 0.099, D / 2 + 0.0011, 0.148, 0.13);
  soft(M.CLOTH, towelX, H - 0.025, D / 2 - 0.012, 0.154, 0.018, 0.028, 0.007);
  print(PRINT.SEAM, towelX, H - 0.155, D / 2 + 0.0013, 0.147, 0.015);
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  const key = row.short.replace(/^interior-200-/, '').replace(/-v1$/, '');
  const look = await materialsFor(key);
  if (row.short.includes('kitchen-rack')) rack(row, variant);
  else leaf(row, variant);
  exactEnvelope(row);
  // Slightly shorter contact shade keeps the original ivory and tan clear.
  return { ...look, bake: { strength: 0.37, far: row.short.includes('rack') ? 0.2 : 0.14 } };
}
