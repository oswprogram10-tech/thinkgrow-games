import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts, append } from './_bundle-bld097-source.mjs';
import { bundleTextures, regions } from './_bundle-bld097-art.mjs';

const linear = (c) => [...c.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), 1];

export default async function make(row) {
  const B = row.short.includes('-b-'), boxing = row.short.includes('-05-');
  const materials = [], cached = new Map();
  const mat = (name, color, extra = {}) => { const key = JSON.stringify([color, extra]); if (!cached.has(key)) { cached.set(key, materials.length); materials.push({ name, color, ...extra }); } return cached.get(key); };
  const paint = (name, color) => mat(name, linear(color));
  const WALL = paint('Flat painted render', boxing ? (B ? PALETTE.sky : PALETTE.butter) : (B ? PALETTE.mint : PALETTE.peach));
  const TRIM = paint('Warm porcelain trim', PALETTE.cream);
  const ACCENT = paint('Studio accent', boxing ? (B ? PALETTE.navy : PALETTE.clay) : (B ? PALETTE.teal : PALETTE.lilac));
  const DARK = paint('Powder coated frame', PALETTE.navy), GREEN = paint('Leaves', PALETTE.teal), LEAF = paint('Light leaves', PALETTE.sage);
  const STONE = paint('Stone threshold', PALETTE.sand), METAL = paint('Galvanised fittings', PALETTE.steel);
  const WOOD = mat('Oak bench slats', [1, 1, 1, 1], { texture: 3 });
  const ATLAS = mat('Shared Korean sign atlas', [1, 1, 1, 1], { texture: 0 });
  const DISPLAY = mat('Flat original tinted glass with gym equipment behind', [1, 1, 1, 1], { texture: boxing ? 2 : 1 });
  const LAMP = paint('Warm door light', PALETTE.butter), SOIL = paint('Potting soil', PALETTE.charcoal);
  const parts = sourceParts(row);
  const main = parts.find((p) => p.box.max[0] - p.box.min[0] > 6 && p.box.max[1] - p.box.min[1] > 3);
  const porch = parts.find((p) => p.box.max[0] - p.box.min[0] > 2 && p.box.max[1] - p.box.min[1] > 2 && p !== main);
  if (!main || !porch) throw new Error('Expected the original main hall and projecting porch');
  const mx = main.box, px = porch.box, wallRight = mx.max[0], wallLeft = mx.min[0], back = mx.min[2], front = mx.max[2];
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  const awning = parts.find((p) => Math.abs(p.color[0] - 0.2831) < 0.002);
  const canopy = awning.box;
  const glass = [];
  for (const p of parts) {
    const c = p.color, size = p.box.max.map((v, k) => v - p.box.min[k]);
    let material = mat('Original colour ' + c.map((v) => v.toFixed(3)).join('/'), [...c, 1]);
    if (p === main) material = WALL;
    else if (p === porch) material = TRIM;
    else if (Math.abs(c[0] - 0.5776) < 0.002) material = STONE;
    else if (Math.abs(c[0] - 0.8632) < 0.002 || Math.abs(c[0] - 0.9473) < 0.002) material = TRIM;
    else if (Math.abs(c[0] - 0.1384) < 0.002) material = ACCENT;
    if (Math.abs(c[0] - 0.3467) < 0.002) glass.push(p);
    // The roof, green full-depth awning, metal handles and all pane geometry retain their source dimensions.
    append(p, material);
  }
  const sticker = (key, x, y, z, w, h, facing = '+z') => {
    const p = decal(ATLAS, x, y, z, w, h, facing), r = regions[key];
    p.uvs = p.uvs.map((v, i) => i % 2 ? (r[1] + v * r[3]) / 256 : (r[0] + v * r[2]) / 512);
    return p;
  };
  const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 10 });
  const soft = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

  // Put the readable Korean name in the existing sign location, connected to the original board and parapet.
  const signWidth = Math.min(3.1, px.max[0] - px.min[0] - 0.08), signZ = doorZ + 0.015;
  soft(ACCENT, doorX, 2.70, signZ - 0.075, signWidth, 0.72, 0.15);
  sticker(boxing ? 'boxing' : 'aerobics', doorX, 2.70, signZ + 0.004, signWidth - 0.07, 0.65);

  // Original green canopy remains full width/depth. Narrow ivory stripes and a sewn valance refine its fabric.
  const aw = canopy.max[0] - canopy.min[0], ad = canopy.max[2] - canopy.min[2];
  for (let x = canopy.min[0] + 0.18; x < canopy.max[0] - 0.08; x += 0.38)
    box(TRIM, x, canopy.max[1] + 0.003, (canopy.min[2] + canopy.max[2]) / 2, 0.065, 0.006, ad - 0.018);
  box(ACCENT, (canopy.min[0] + canopy.max[0]) / 2, canopy.min[1] - 0.035, canopy.max[2] - 0.017, aw, 0.07, 0.032);

  // Keep clean full panes in the original tint. Equipment pictures sit 5 mm forward of their surface.
  for (const g of glass) {
    const a = g.box.min, b = g.box.max;
    if (b[2] - a[2] < 0.06) decal(DISPLAY, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, b[2] + 0.005, b[0] - a[0] - 0.012, b[1] - a[1] - 0.012, '+z');
    else decal(DISPLAY, b[0] + 0.005, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, b[2] - a[2] - 0.012, b[1] - a[1] - 0.012, '+x');
  }

  // The exterior door leaf reaches the catalog entrance plane; the original frame, panels and steps remain.
  box(ACCENT, doorX, 0.88, doorZ - 0.024, 0.69, 1.38, 0.048);
  box(DARK, doorX, 1.21, doorZ + 0.004, 0.47, 0.56, 0.008);
  const glassMat = mat('Original flat sea green glass', [0.3467, 0.624, 0.5583, 1]);
  box(glassMat, doorX, 1.21, doorZ + 0.010, 0.41, 0.50, 0.006);
  sticker('open', doorX, 0.73, doorZ + 0.004, 0.37, 0.15);
  box(TRIM, doorX + 0.63, 1.91, px.max[2] + 0.026, 0.30, 0.18, 0.052);
  sticker(B ? 'numberB' : 'numberA', doorX + 0.63, 1.91, px.max[2] + 0.056, 0.28, 0.145);
  box(DARK, doorX, 1.94, px.max[2] + 0.075, 0.34, 0.09, 0.15);
  box(LAMP, doorX, 1.925, px.max[2] + 0.155, 0.26, 0.045, 0.018);
  box(ACCENT, doorX - 0.85, 1.91, px.max[2] + 0.022, 0.46, 0.21, 0.044);
  sticker(boxing ? 'gym' : 'studio', doorX - 0.85, 1.91, px.max[2] + 0.048, 0.43, 0.18);

  // Flat render, restrained corner pilasters and a low painted plinth rather than a new paved base.
  for (const x of [wallLeft + 0.065, wallRight - 0.065]) {
    box(TRIM, x, (mx.min[1] + mx.max[1]) / 2, front + 0.013, 0.13, mx.max[1] - mx.min[1], 0.026);
    box(TRIM, x, (mx.min[1] + mx.max[1]) / 2, back - 0.013, 0.13, mx.max[1] - mx.min[1], 0.026);
  }
  box(ACCENT, 0, 0.36, back - 0.012, mx.max[0] - mx.min[0], 0.30, 0.024);
  box(ACCENT, wallRight + 0.012, 0.36, (front + back) / 2, 0.024, 0.30, front - back);

  // The expanded variants use the exposed right wing for a large sports badge and a real ventilation grille.
  if (B) {
    soft(ACCENT, 2.22, 2.59, front + 0.033, 0.86, 0.86, 0.066, 0.025);
    sticker(boxing ? 'boxingBadge' : 'rhythmBadge', 2.22, 2.59, front + 0.071, 0.79, 0.79);
    box(TRIM, 2.22, 3.39, front + 0.024, 1.18, 0.35, 0.048);
    box(DARK, 2.22, 3.39, front + 0.051, 1.06, 0.25, 0.014);
    for (const y of [3.30, 3.36, 3.42, 3.48]) box(TRIM, 2.22, y, front + 0.065, 1.04, 0.025, 0.020);
  }

  // Front bench, planted pots, a separated recycling bin, and a small wall mailbox.
  const benchX = B ? 2.20 : 2.45, benchZ = front + 0.31;
  for (const x of [benchX - 0.43, benchX + 0.43]) {
    box(DARK, x, 0.22, benchZ, 0.055, 0.44, 0.33);
    box(DARK, x, 0.64, benchZ - 0.15, 0.045, 0.48, 0.045);
  }
  for (const z of [-0.12, 0, 0.12]) box(WOOD, benchX, 0.46, benchZ + z, 1.14, 0.055, 0.095);
  for (const y of [0.66, 0.81]) box(WOOD, benchX, y, benchZ - 0.14, 1.14, 0.105, 0.045);
  const plant = (x, z, scale = 1) => {
    const ground = 0, h = 0.28 * scale, r = 0.15 * scale;
    tube(ACCENT, x, ground + h / 2, z, r, h);
    tube(TRIM, x, ground + h - 0.012, z, r + 0.014, 0.042 * scale);
    tube(SOIL, x, ground + h + 0.011, z, r - 0.018, 0.008);
    tube(GREEN, x, ground + h + 0.15 * scale, z, 0.023 * scale, 0.30 * scale);
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4;
      const p = soft(i % 2 ? LEAF : GREEN, x + Math.cos(angle) * 0.075 * scale, ground + h + (0.10 + i * 0.035) * scale, z + Math.sin(angle) * 0.075 * scale, 0.18 * scale, 0.075 * scale, 0.10 * scale);
      transform(p, { rotY: angle * 180 / Math.PI, about: [x, ground + h, z] });
    }
  };
  plant(px.max[0] + 0.28, doorZ - 0.03, 1.05);
  if (!B) plant(px.min[0] - 0.27, doorZ + 0.03, 0.85);
  else plant(px.max[0] + 0.70, doorZ - 0.14, 0.72);
  const binX = B ? 3.19 : -2.48, binZ = front + 0.34;
  soft(ACCENT, binX, 0.32, binZ, 0.36, 0.64, 0.33);
  box(TRIM, binX, 0.65, binZ, 0.39, 0.05, 0.36);
  box(DARK, binX, 0.54, binZ + 0.171, 0.22, 0.055, 0.014);
  const mailboxX = px.max[0] - (B ? 0.13 : 0.09);
  box(ACCENT, mailboxX, 1.02, px.max[2] + 0.055, B ? 0.20 : 0.16, 0.25, 0.11);
  box(DARK, mailboxX, 1.08, px.max[2] + 0.115, B ? 0.14 : 0.11, 0.014, 0.012);

  // Downpipes stay attached to wall clips and inside the existing roof envelope.
  for (const z of [back + 0.18, front - 0.18]) {
    const x = wallRight + 0.046, top = B ? 3.88 : 3.50;
    tube(METAL, x, (top + 0.20) / 2, z, 0.031, top - 0.20);
    for (const y of [0.50, 1.64, 2.91]) box(DARK, x - 0.018, y, z, 0.072, 0.038, 0.086);
    tube(METAL, x, 0.20, z + 0.045, 0.031, 0.09, 'z');
    if (B) box(METAL, wallRight + 0.051, 3.90, z, 0.102, 0.15, 0.105);
    else tube(METAL, wallRight + 0.09, top + 0.01, z, 0.031, 0.12, 'x');
  }

  // A slim wall-mounted AC, connected conduit, and a real framed service door on the rear.
  const acX = -1.75, acY = 1.26, acZ = back - 0.09;
  soft(TRIM, acX, acY, acZ, 1.02, 0.61, 0.18);
  for (const x of [acX - 0.37, acX + 0.37]) box(DARK, x, acY - 0.35, back - 0.08, 0.055, 0.10, 0.16);
  tube(DARK, acX + 0.20, acY, back - 0.183, 0.205, 0.012, 'z', 12);
  tube(METAL, acX + 0.20, acY, back - 0.187, 0.155, 0.008, 'z', 12);
  for (const y of [-0.16, -0.08, 0, 0.08, 0.16]) box(TRIM, acX + 0.20, acY + y, back - 0.188, 0.39, 0.014, 0.008);
  for (const y of [-0.17, -0.085, 0, 0.085, 0.17]) box(METAL, acX - 0.29, acY + y, back - 0.186, 0.25, 0.018, 0.01);
  tube(TRIM, acX - 0.52, 0.80, back - 0.04, 0.025, 0.93);
  const rearX = 1.35;
  box(TRIM, rearX, 1.05, back - 0.032, 0.98, 1.83, 0.064);
  box(ACCENT, rearX, 1.02, back - 0.072, 0.82, 1.66, 0.030);
  box(DARK, rearX + 0.27, 1.00, back - 0.096, 0.028, 0.18, 0.027);
  box(STONE, rearX, 0.09, back - 0.098, 1.03, 0.18, 0.188);
  sticker('rear', rearX, 1.51, back - 0.092, 0.42, 0.16, '-z');
  box(DARK, rearX, 2.08, back - 0.07, 0.32, 0.075, 0.14);
  box(LAMP, rearX, 2.06, back - 0.147, 0.23, 0.034, 0.014);

  // Small high-level rear windows add depth without changing the hall massing or roof form.
  for (const x of [-1.70, -0.15, 1.40]) {
    box(TRIM, x, 2.72, back - 0.025, 1.05, 0.64, 0.05);
    box(glassMat, x, 2.72, back - 0.058, 0.94, 0.53, 0.016);
    box(TRIM, x, 2.72, back - 0.073, 0.035, 0.53, 0.018);
    box(TRIM, x, 2.39, back - 0.077, 1.14, 0.065, 0.15);
  }

  // A roofs have only 15 cm below the parapet crown: use low vents, never raise the roofline.
  if (!B) for (const x of [-1.62, 1.42]) {
    tube(METAL, x, 3.70, -1.45, 0.12, 0.08);
    tube(TRIM, x, 3.755, -1.45, 0.19, 0.03);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
