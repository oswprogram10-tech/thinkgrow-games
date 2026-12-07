import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures, REGIONS } from './_bundle-prp037-textures.mjs';

const M = { wood: 0, paint: 1, trim: 2, metal: 3, dark: 4, print: 5, accent: 6 };
const coarse = { seg: 1, res: 4, uv: 0.7 };
const smooth = { seg: 2, res: 4, uv: 0.7 };
const linear = (v) => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
// Texture pixels are decoded from sRGB, while glTF material factors are linear.
const tint = (color) => [...color.map((v, i) => linear(v) / linear(PALETTE.white[i])), 1];

function sticker(region, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const [u, v, du, dv] = region;
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value * dv : u + value * du) / 512);
  return p;
}

function screw(x, y, z, size = 0.010, facing = '+z') {
  return sticker(REGIONS.screw, x, y, z, size, size, facing);
}

function handle(x, y, front, D, length) {
  for (const sy of [-1, 1]) {
    roundedBox(M.metal, x, y + sy * (length / 2 - 0.013), front + 0.019, 0.018, 0.018, 0.038, 0.005, coarse);
  }
  // Its front is exactly +D/2, reserving the catalog depth for real hardware.
  roundedBox(M.metal, x, y, D / 2 - 0.006, 0.014, length, 0.012, 0.0055, coarse);
}

function hinge(x, y, front) {
  box(M.metal, x + 0.005, y, front + 0.001, 0.022, 0.033, 0.003);
  cylinder(M.metal, x - 0.004, y, front + 0.002, 0.006, 0.047, { seg: 6, axis: 'y', res: 1 });
  sticker(REGIONS.hinge, x - 0.004, y, front + 0.0081, 0.008, 0.044);
  screw(x + 0.010, y, front + 0.0027, 0.007);
}

function ventilation(left, right, y, front, spacing = 0.026) {
  if (right - left < 0.020) return;
  for (let j = -1; j <= 1; j++) sticker(REGIONS.vent, (left + right) / 2, y + j * spacing, front + 0.001, right - left, 0.009);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const family = row.short.includes('single-locker') ? 'personal' : 'shared';
  const variant = Number(row.short.match(/-(\d{3})-v1$/)[1]);
  const doors = family === 'personal' ? { 1: 1, 2: 2, 3: 3 }[variant] : { 1: 3, 2: 4, 3: 5 }[variant];
  const paint = { 1: PALETTE.teal, 2: PALETTE.sage, 3: PALETTE.blush }[variant];
  const accent = { 1: PALETTE.sky, 2: PALETTE.mint, 3: PALETTE.lilac }[variant];
  const front = D / 2 - 0.044;

  // Original full-height wooden cabinet, including the pale top edge and low plinth.
  roundedBox(M.wood, 0, (H + 0.015) / 2, -0.029, W - 0.008, H - 0.065, D - 0.062, 0.012, smooth);
  roundedBox(M.trim, 0, H - 0.0125, -0.0275, W, 0.025, D - 0.055, 0.009, smooth);
  roundedBox(M.trim, 0, 0.061, -0.0275, W - 0.010, 0.046, D - 0.055, 0.008, coarse);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(M.dark, sx * (W / 2 - 0.075), 0.0225, sz < 0 ? -D / 2 + 0.070 : D / 2 - 0.105, 0.080, 0.045, 0.070, 0.008, coarse);
  }
  // A recessed shadow behind the door gaps, without changing the original door count.
  box(M.dark, 0, (H + 0.058) / 2, front - 0.026, W - 0.038, H - 0.130, 0.012);
  const inside = W - 0.048, cell = inside / doors, bottom = 0.099, top = H - 0.046;
  for (let i = 0; i < doors; i++) {
    const x = -inside / 2 + cell * (i + 0.5), width = cell - 0.010;
    const left = x - width / 2, right = x + width / 2;
    roundedBox(M.paint, x, (bottom + top) / 2, front - 0.014, width, top - bottom, 0.028, 0.008, smooth);
    roundedBox(M.accent, x, bottom + 0.040, front + 0.0015, width - 0.032, 0.025, 0.003, 0.0013, coarse);
    const hx = left + width * 0.76, hy = H * (family === 'personal' ? 0.455 : 0.435);
    handle(hx, hy, front, D, family === 'personal' ? 0.150 : 0.118);
    for (const yy of [H * 0.23, H * 0.79]) hinge(left + 0.011, yy, front);

    const plateWidth = Math.min(0.225, width * 0.72), plateY = H * (family === 'personal' ? 0.615 : 0.845);
    roundedBox(M.metal, x, plateY, front + 0.002, plateWidth + 0.012, 0.091, 0.004, 0.0018, coarse);
    sticker(REGIONS.number[i], x, plateY, front + 0.0042, plateWidth, 0.079);
    cylinder(M.metal, hx, hy + 0.115, front + 0.003, 0.012, 0.006, { seg: 6, axis: 'z', res: 1 });
    sticker(REGIONS.key, hx, hy + 0.115, front + 0.0062, 0.018, 0.018);

    if (family === 'personal') {
      ventilation(Math.max(left + 0.025, -W * 0.23), Math.min(right - 0.025, W * 0.23), H * 0.756, front, 0.045);
    } else {
      ventilation(x - width * 0.22, x + width * 0.22, H * 0.225, front, 0.020);
    }
  }
  // Two small rub marks on the first door's replaceable scuff guard.
  const firstDoor = -inside / 2 + cell / 2;
  for (const [dx, dy, length] of [[-0.027, 0.035, 0.019], [-0.005, 0.039, 0.011]]) {
    sticker([112, 238, 160, 2], firstDoor + dx, bottom + dy, front + 0.0032, length, 0.0014);
  }

  // Individual top panels remain readable on the original multi-door modules.
  for (let i = 1; i < doors; i++) {
    box(M.wood, -inside / 2 + cell * i, H - 0.001, -0.0275, 0.007, 0.002, D - 0.073);
  }

  if (family === 'personal') {
    roundedBox(M.trim, 0, H * 0.865, front + 0.002, 0.242, 0.069, 0.004, 0.0018, coarse);
    sticker(REGIONS.personal, 0, H * 0.865, front + 0.0042, 0.231, 0.058);
  }

  // Back and side rails follow the original segmentation, including the modular variants.
  const rows = family === 'personal' ? variant + 1 : 2;
  for (let k = 1; k < rows; k++) {
    const y = H * k / rows;
    box(M.trim, 0, y, -D / 2 + 0.0011, W - 0.026, 0.012, 0.002);
    for (const side of [-1, 1]) box(M.trim, side * (W / 2 - 0.0025), y, -0.030, 0.003, 0.012, D - 0.072);
  }
  for (const side of [-1, 1]) {
    box(M.trim, side * (W / 2 - 0.027), H / 2, -D / 2 + 0.0011, 0.010, H - 0.105, 0.002);
    for (const y of [0.14, H - 0.10]) {
      screw(side * (W / 2 - 0.052), y, -D / 2 + 0.0015, 0.012, '-z');
      screw(side * (W / 2 - 0.0035), y, -D * 0.24, 0.012, side > 0 ? '+x' : '-x');
    }
    // Recessed mounting plates sit inside the original overall depth.
    const anchorX = side * W * 0.31, anchorY = H - 0.092;
    roundedBox(M.metal, anchorX, anchorY, -D / 2 + 0.0025, 0.034, 0.058, 0.003, 0.0013, coarse);
    for (const dy of [-0.018, 0.018]) screw(anchorX, anchorY + dy, -D / 2 + 0.0008, 0.010, '-z');
  }
  sticker(REGIONS.service, 0, H * 0.16, -D / 2 + 0.0015, 0.177, 0.076, '-z');
  sticker([REGIONS.star, REGIONS.leaf, REGIONS.book][variant - 1], -inside / 2 + cell * 0.40, H * 0.355, front + 0.001, 0.047, 0.047);

  return {
    materials: [
      { name: 'Warm oak cabinet', texture: 0 },
      { name: 'Locker enamel', texture: 1, color: tint(paint) },
      { name: 'Cream rounded edging', texture: 1, color: tint(PALETTE.cream) },
      { name: 'Brushed hardware', texture: 2 },
      { name: 'Rubber feet and door recess', color: [...PALETTE.charcoal.map((c) => c / 255), 1] },
      { name: 'Shared Korean labels and hardware atlas', texture: 3 },
      { name: 'Variant accent', texture: 1, color: tint(accent) },
    ],
    textures: await bundleTextures(),
    bake: { strength: 0.46, far: 0.20 },
  };
}
