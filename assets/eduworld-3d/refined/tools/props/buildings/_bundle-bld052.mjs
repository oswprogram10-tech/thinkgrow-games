// Four healthcare dioramas: keep the original open shell, narrow rear roof,
// equipment, annexes, canopy dimensions and exhaust stacks recognisable.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts } from './_bundle-bld052-source.mjs';
import { bundleTextures } from './_bundle-bld052-art.mjs';

const linear = rgb => [...rgb.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const NEAR = (a, b) => Math.abs(a - b) < 0.004;
const LOOKS = [
  { accent: 'mint', second: 'peach', roof: mix(PALETTE.teal, PALETTE.navy, 0.3) },
  { accent: 'sky', second: 'butter', roof: mix(PALETTE.teal, PALETTE.navy, 0.6) },
  { accent: 'sage', second: 'mint', roof: mix(PALETTE.teal, PALETTE.navy, 0.1) },
  { accent: 'peach', second: 'sky', roof: mix(PALETTE.teal, PALETTE.navy, 0.35) },
];

export default async function make(row) {
  const variant = Number(row.short.match(/mf-(\d+)/)[1]) - 201, look = LOOKS[variant];
  const materials = [], add = (name, color, texture) => {
    materials.push({ name, ...(color ? { color: linear(color) } : {}), ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const M = {
    wall: add('Flat warm cream plaster', PALETTE.cream),
    inner: add('Lighter washable interior', PALETTE.ivory),
    trim: add('Ivory window and cut edge trim', PALETTE.ivory),
    roof: add('Original teal roof and equipment frame', look.roof),
    accent: add('Clinic identity ' + look.accent, PALETTE[look.accent]),
    second: add('Clinic secondary ' + look.second, PALETTE[look.second]),
    white: add('Clean medical enamel', PALETTE.white),
    steel: add('Matte steel fittings', PALETTE.steel),
    navy: add('Signs and equipment outlines', PALETTE.navy),
    sand: add('Original slab and threshold stone', PALETTE.sand),
    brass: add('Original brass door fittings', PALETTE.brass),
    dark: add('Rubber feet and vent slots', PALETTE.charcoal),
    leaf: add('Plant foliage', PALETTE.sage),
    clay: add('Terracotta planter', PALETTE.clay),
    sign: add('Shared Korean signboard atlas', null, 0),
    art: add('Shared clinic labels and equipment', null, 1),
    tile: add('Small hygienic floor tiles', null, 2),
    wood: add('Oak bench slats', null, 3),
  };
  // The originals use clean opaque jade glazing. Keep that colour and opacity.
  M.glass = materials.length;
  materials.push({ name: 'Original flat jade glazing', color: [0.347, 0.624, 0.558, 1] });
  M.door = materials.length;
  materials.push({ name: 'Original green painted door', color: [0.138, 0.262, 0.227, 1] });

  const source = sourceParts(row.short), cx = source[0].center[0], dx = row.entrance.x;
  const booth = source.find(p => NEAR(p.size[0], 1.395) && NEAR(p.size[1], 0.1395));
  const specimenTable = source.find(p => NEAR(p.size[0], 2.325) && NEAR(p.size[1], 0.1395));
  const stacks = source.filter(p => p.center[1] > 2.78 && p.size[1] > 1);
  if (specimenTable) {
    const top = specimenTable.max[1];
    for (const p of source.filter(p => p.material === 1 && NEAR(p.size[1], 0.372))) {
      const shift = top - p.min[1];
      for (let i = 1; i < p.positions.length; i += 3) p.positions[i] += shift;
      p.min[1] += shift; p.max[1] += shift; p.center[1] += shift;
    }
  }

  function B(mat, x, y, z, w, h, d) { return box(mat, x, y, z, w, h, d); }
  function soft(mat, x, y, z, w, h, d, r = 0.018) {
    return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 10 });
  }
  function C(mat, x, y, z, radius, length, axis = 'y', seg = 8) {
    return cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });
  }
  function atlas(mat, x, y, z, w, h, rect, facing = '+z', sheet = [512, 256]) {
    const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
    p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / sheet[1] : (u + value * rw) / sheet[0]);
    return p;
  }
  function plate(x, y, z, w, h, rect, facing = '+z') {
    const side = facing === '-z' ? -1 : 1;
    B(M.navy, x, y, z, w + 0.035, h + 0.035, 0.026);
    atlas(M.sign, x, y, z + side * 0.018, w, h, rect, facing);
  }
  function art(x, y, z, w, h, quadrant, facing = '+z') {
    const rect = [[0, 0, 128, 128], [128, 0, 128, 128], [0, 128, 128, 128], [128, 128, 128, 128]][quadrant];
    return atlas(M.art, x, y, z, w, h, rect, facing, [256, 256]);
  }
  function cross(x, y, z, scale = 1) {
    B(M.clay, x, y, z, 0.075 * scale, 0.28 * scale, 0.025);
    B(M.clay, x, y, z + 0.002, 0.28 * scale, 0.075 * scale, 0.025);
  }

  // Index the source geometry and rematerial it without altering its forms.
  // Split the touching U-shaped shell into three walls so its AO box cannot
  // incorrectly fill the open rooms with shade.
  for (const p of source) {
    if (NEAR(p.size[0], 5.6) && NEAR(p.size[1], 2.5) && NEAR(p.size[2], 4.2)) {
      box(M.wall, cx, 1.37, -2.155, 5.6, 2.5, 0.18, { res: 0.8 });
      for (const side of [-1, 1]) box(M.wall, cx + side * 2.71, 1.37, -0.145, 0.18, 2.5, 4.2, { res: 0.8 });
      continue;
    }
    let material;
    if (p.material === 2) material = M.glass;
    else if (p.material === 1 && NEAR(p.color[0], 0.138)) material = M.door;
    else if (NEAR(p.color[0], 0.863)) material = M.wall;
    else if (NEAR(p.color[0], 0.947)) material = M.trim;
    else if (NEAR(p.color[0], 0.144)) material = M.roof;
    else if (NEAR(p.color[0], 0.347)) material = p.size[1] > 1 ? M.accent : M.glass;
    else if (NEAR(p.color[0], 0.578)) material = M.sand;
    else material = M.brass;
    const positions = [...p.positions];
    // Thin table feet stop at the room floor instead of disappearing into it.
    const footOnSlab = source.some(s => s.size[1] < 0.13 && s.max[1] > 0.1 &&
      s.min[0] <= p.min[0] && s.max[0] >= p.max[0] && s.min[2] <= p.min[2] && s.max[2] >= p.max[2]);
    if (NEAR(p.size[0], 0.1085) && p.min[1] < 0.001 && footOnSlab) {
      for (let i = 1; i < positions.length; i += 3) if (positions[i] < 0.001) positions[i] = 0.13;
    }
    const part = { material, positions, normals: [...p.normals], indices: [...p.indices], uvs: [], box: { min: [...p.min], max: [...p.max] } };
    for (let i = 0; i < positions.length; i += 3) {
      const ny = Math.abs(p.normals[i + 1]), nx = Math.abs(p.normals[i]);
      part.uvs.push(ny > 0.5 ? positions[i] : nx > 0.5 ? positions[i + 2] : positions[i], ny > 0.5 ? positions[i + 2] : positions[i + 1]);
    }
    allParts().push(part);
  }

  // The slab finishes and pale lining follow only walls that already exist.
  decal(M.tile, cx, 0.128, -0.145, 5.215, 3.81, 'up').uvs = [0, 3.18, 4.35, 3.18, 4.35, 0, 0, 0];
  B(M.inner, cx, 1.4, -2.059, 5.22, 2.36, 0.012);
  B(M.accent, cx, 0.245, -2.045, 5.22, 0.17, 0.018);
  for (const side of [-1, 1]) {
    B(M.inner, cx + side * 2.614, 1.4, -0.145, 0.012, 2.36, 4.0);
    B(M.accent, cx + side * 2.602, 0.245, -0.145, 0.018, 0.17, 3.99);
    // A cut edge and coping make the missing front wall explicit.
    B(M.trim, cx + side * 2.71, 1.37, 1.962, 0.18, 2.5, 0.014);
    B(M.trim, cx + side * 2.71, 2.627, 0.86, 0.184, 0.014, 2.19);
    B(M.sand, cx + side * 2.806, 0.285, -0.145, 0.012, 0.30, 4.16);
  }
  B(M.sand, cx, 0.285, -2.251, 5.6, 0.30, 0.012);

  // The solid right wall carries a framed clinical notice and a low air grille.
  // All fittings are shallow enough to remain inside the catalog footprint.
  B(M.navy, cx + 2.816, 1.53, 0.66, 0.032, 0.84, 0.66);
  art(cx + 2.836, 1.53, 0.66, 0.60, 0.78, variant === 2 ? 2 : 1, '+x');
  B(M.accent, cx + 2.815, 2.075, 0.66, 0.030, 0.19, 0.92);
  atlas(M.sign, cx + 2.834, 2.075, 0.66, 0.87, 0.145, [variant * 128, 144, 128, 36], '+x');
  B(M.trim, cx + 2.815, 0.66, 0.13, 0.030, 0.28, 0.56);
  for (let i = 0; i < 4; i++) B(M.roof, cx + 2.837, 0.58 + i * 0.05, 0.13, 0.014, 0.016, 0.45);

  // Main sign hangs from the existing back roof fascia; nothing spans the open front.
  for (const x of [cx - 1.48, cx + 1.48]) B(M.steel, x, 2.56, -0.27, 0.045, 0.13, 0.055);
  plate(cx, 2.43, -0.245, 4.02, 0.34, [0, variant * 36, 512, 36]);
  B(M.roof, cx, 2.665, -2.278, 5.70, 0.08, 0.075); // attached rear gutter
  for (const offset of [-2.20, -0.85, 0.5, 1.85]) {
    B(M.steel, cx + offset, 2.785 - 0.012, -1.23, 0.018, 0.014, 1.98);
  }

  // Entry: retain the original short door and little canopy, refine its fittings.
  B(M.trim, dx, 1.54, 2.10, 0.93, 0.055, 0.065);
  for (const side of [-1, 1]) B(M.trim, dx + side * 0.446, 0.80, 2.09, 0.035, 1.46, 0.045);
  B(M.steel, dx, 0.78, 2.133, 0.51, 0.035, 0.035);
  for (const side of [-1, 1]) B(M.steel, dx + side * 0.21, 0.78, 2.113, 0.025, 0.055, 0.055);
  B(M.sand, dx, 0.077, 2.24, 1.14, 0.065, 0.37);
  B(M.accent, dx, 0.112, 2.32, 0.82, 0.006, 0.10);
  for (const offset of [-0.38, 0.38]) {
    B(M.roof, dx + offset, 1.65, 2.16, 0.14, 0.10, 0.12);
    B(M.second, dx + offset, 1.592, 2.16, 0.10, 0.014, 0.08);
  }
  plate(dx + 0.395, 1.375, 2.050, 0.16, 0.095, [variant * 128, 180, 128, 36]);
  for (let i = 0; i < 7; i++) {
    B(i % 2 ? M.trim : M.accent, dx - 0.57 + i * 0.19, 1.806, 2.15, 0.18, 0.012, 0.49);
  }

  function pot(x, z, bottom = 0.13, size = 1) {
    C(M.clay, x, bottom + 0.12 * size, z, 0.145 * size, 0.24 * size);
    C(M.sand, x, bottom + 0.242 * size, z, 0.127 * size, 0.015 * size);
    C(M.leaf, x, bottom + 0.39 * size, z, 0.11 * size, 0.28 * size);
    for (const side of [-1, 1]) {
      const leaf = soft(M.accent, x + side * 0.095 * size, bottom + 0.40 * size, z, 0.15 * size, 0.11 * size, 0.08 * size, 0.025);
      transform(leaf, { rotZ: side * 24, about: [x, bottom + 0.33 * size, z] });
    }
  }
  pot(dx + 0.84, 1.72);

  function bench(x, z, width) {
    for (const side of [-1, 1]) {
      B(M.navy, x + side * width * 0.35, 0.335, z, 0.055, 0.41, 0.36);
      B(M.navy, x + side * width * 0.35, 0.625, z - 0.15, 0.045, 0.60, 0.045);
    }
    for (let i = 0; i < 3; i++) B(M.wood, x, 0.55, z - 0.125 + i * 0.12, width, 0.055, 0.105);
    for (let i = 0; i < 2; i++) B(M.wood, x, 0.76 + i * 0.105, z - 0.17, width, 0.085, 0.04);
  }
  bench(variant === 0 ? cx - 0.29 : cx + 1.44, 1.68, variant === 0 ? 0.82 : 1.13);
  const binX = variant === 0 ? cx + 0.35 : cx + 2.36;
  soft(M.accent, binX, 0.385, 1.65, 0.25, 0.51, 0.29);
  soft(M.roof, binX, 0.657, 1.65, 0.27, 0.035, 0.31, 0.007);
  B(M.white, binX, 0.43, 1.802, 0.095, 0.09, 0.01);

  // Rear windows keep the original pane, surround, sill and mullion thickness.
  for (const p of source.filter(p => p.material === 2)) {
    const x = p.center[0];
    B(M.trim, x, 1.74, -2.26125, 0.83, 0.73, 0.0325);
    // Small blinds and objects appear through the clean jade glass without a texture.
    B(M.inner, x - 0.26, 1.77, -2.386, 0.065, 0.51, 0.008);
    B(M.inner, x + 0.26, 1.77, -2.386, 0.065, 0.51, 0.008);
    B(M.sand, x + 0.11, 1.49, -2.386, 0.065, 0.10, 0.008);
    B(M.leaf, x + 0.11, 1.60, -2.389, 0.10, 0.12, 0.01);
  }

  // An outdoor AC and its brackets fit inside the original rear sill depth.
  const acX = cx - 2.02;
  B(M.navy, acX, 0.58, -2.316, 0.73, 0.065, 0.16);
  for (const offset of [-0.27, 0.27]) B(M.navy, acX + offset, 0.67, -2.264, 0.045, 0.19, 0.10);
  soft(M.white, acX, 0.89, -2.334, 0.72, 0.55, 0.18, 0.025);
  art(acX - 0.09, 0.89, -2.428, 0.43, 0.43, 3, '-z');
  for (let i = 0; i < 5; i++) B(M.steel, acX + 0.24, 0.76 + i * 0.063, -2.431, 0.12, 0.018, 0.014);
  C(M.steel, acX + 0.39, 1.32, -2.30, 0.025, 0.82);
  const pipeX = cx + 2.51;
  C(M.steel, pipeX, 1.37, -2.316, 0.035, 2.50);
  C(M.steel, pipeX, 2.61, -2.278, 0.035, 0.13, 'z');
  for (const y of [0.45, 1.40, 2.37]) B(M.navy, pipeX, y, -2.272, 0.11, 0.035, 0.075);
  // Air inlet below the original roof, respecting the original height envelope.
  B(M.trim, cx + 2.25, 2.25, -2.266, 0.55, 0.30, 0.035);
  for (let i = 0; i < 5; i++) B(M.roof, cx + 2.25, 2.15 + i * 0.045, -2.288, 0.45, 0.018, 0.016);

  // A ceiling fitting belongs to the roof strip, not to an imaginary front roof.
  B(M.navy, cx + 0.25, 2.592, -1.16, 0.94, 0.055, 0.27);
  B(M.white, cx + 0.25, 2.560, -1.16, 0.86, 0.012, 0.21);
  plate(cx + 0.22, 1.87, -2.040, 0.53, 0.17, [variant * 128, 144, 128, 36]);
  B(M.trim, cx + 0.22, 1.31, -2.0355, 0.53, 0.66, 0.035);
  art(cx + 0.22, 1.31, -2.014, 0.47, 0.60, variant === 2 ? 2 : 1);

  function monitor(x, y, z, width = 0.50) {
    soft(M.navy, x, y, z, width + 0.06, width * 0.65 + 0.05, 0.055, 0.012);
    art(x, y, z + 0.032, width, width * 0.65, 0);
    B(M.steel, x, y - width * 0.40, z - 0.01, 0.04, width * 0.18, 0.045);
    B(M.steel, x, y - width * 0.50, z + 0.025, 0.24, 0.025, 0.16);
  }
  function stool(x, z) {
    for (const offset of [-0.13, 0.13]) for (const dz of [-0.10, 0.10]) B(M.steel, x + offset, 0.35, z + dz, 0.025, 0.44, 0.025);
    soft(M.accent, x, 0.60, z, 0.37, 0.075, 0.32);
  }
  function bottle(x, y, z, mat = M.accent, size = 1) {
    C(mat, x, y + 0.09 * size, z, 0.045 * size, 0.18 * size);
    C(M.white, x, y + 0.195 * size, z, 0.032 * size, 0.035 * size);
    B(M.white, x, y + 0.09 * size, z + 0.046 * size, 0.045 * size, 0.055 * size, 0.005);
  }

  // Preserve and dress the original specimen table and its three large containers.
  if (specimenTable) {
    const [x, y, z] = specimenTable.center, top = y + specimenTable.size[1] / 2;
    B(M.accent, x, y - 0.09, z + 0.45, 2.12, 0.12, 0.04);
    for (const p of source.filter(p => p.material === 1 && NEAR(p.size[1], 0.372))) {
      C(M.white, p.center[0], p.max[1] + 0.0125, p.center[2], 0.142, 0.025, 'y', 10);
      B(M.white, p.center[0], p.center[1], p.center[2] + 0.135, 0.12, 0.095, 0.008);
    }
    B(M.white, x + 0.42, top + 0.035, z + 0.28, 0.33, 0.055, 0.21);
    for (let i = 0; i < 4; i++) C(i % 2 ? M.second : M.accent, x + 0.31 + i * 0.073, top + 0.11, z + 0.28, 0.018, 0.12);
    atlas(M.sign, x, 1.86, -0.322, 0.84, 0.22, [256, 216, 128, 40]);
    stool(x + 0.30, 1.02);
  }

  // Keep the original display and counter in each booth and add clinical tools.
  if (booth) {
    const [x, y, z] = booth.center, top = y + booth.size[1] / 2;
    B(M.accent, x, y - 0.10, z + 0.49, 1.26, 0.115, 0.035);
    const display = source.find(p => NEAR(p.size[0], 0.93) && NEAR(p.size[1], 0.465));
    if (display) art(display.center[0], display.center[1], display.max[2] + 0.004, 0.85, 0.39, variant === 2 ? 2 : 0);
    bottle(x - 0.43, top, z + 0.20, M.accent, 0.78);
    B(M.white, x + 0.28, top + 0.06, z + 0.14, 0.28, 0.12, 0.22);
    cross(x + 0.28, top + 0.064, z + 0.254, 0.34);
    if (variant === 3) {
      B(M.steel, x, top + 0.025, z + 0.37, 0.34, 0.04, 0.20);
      for (let i = 0; i < 5; i++) {
        C(M.glass, x - 0.125 + i * 0.062, top + 0.11, z + 0.37, 0.014, 0.145);
        C(i % 2 ? M.second : M.accent, x - 0.125 + i * 0.062, top + 0.19, z + 0.37, 0.019, 0.025);
      }
    }
  }

  if (variant === 0) {
    // Original tall isolation exhausts: retain height, radius and exact positions.
    for (const p of stacks) {
      for (const y of [p.min[1] + 0.13, p.max[1] - 0.15]) C(M.steel, p.center[0], y, p.center[2], p.size[0] / 2 + 0.002, 0.045, 'y', 12);
    }
    // Add a bed and vital monitor within the central open room.
    const bx = cx - 0.28, bz = -0.54;
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      B(M.steel, bx + side * 0.30, 0.36, bz + end * 0.58, 0.05, 0.46, 0.05);
      C(M.dark, bx + side * 0.30, 0.19, bz + end * 0.58, 0.06, 0.04, 'x');
    }
    B(M.steel, bx, 0.59, bz, 0.80, 0.075, 1.49);
    soft(M.white, bx, 0.70, bz, 0.76, 0.16, 1.46, 0.035);
    B(M.accent, bx, 0.789, bz + 0.26, 0.765, 0.018, 0.79);
    soft(M.trim, bx, 0.815, bz - 0.46, 0.53, 0.09, 0.29, 0.035);
    for (const end of [-1, 1]) B(M.accent, bx, 0.92, bz + end * 0.73, 0.82, 0.48, 0.06);
    monitor(cx - 0.57, 1.47, -1.994, 0.48);
    B(M.steel, cx - 0.57, 1.27, -2.023, 0.36, 0.07, 0.07);
    // Compact IV stand beside the bed, with supported bags and a thin drip line.
    const ivX = cx + 0.35, ivZ = -0.94;
    B(M.steel, ivX, 0.15, ivZ, 0.32, 0.04, 0.07);
    B(M.steel, ivX, 0.15, ivZ, 0.07, 0.04, 0.33);
    C(M.steel, ivX, 1.005, ivZ, 0.018, 1.67);
    B(M.steel, ivX, 1.82, ivZ, 0.29, 0.025, 0.025);
    for (const side of [-1, 1]) {
      B(M.steel, ivX + side * 0.115, 1.77, ivZ, 0.016, 0.10, 0.016);
      soft(side < 0 ? M.accent : M.second, ivX + side * 0.115, 1.615, ivZ, 0.115, 0.21, 0.055, 0.012);
      B(M.white, ivX + side * 0.115, 1.63, ivZ + 0.033, 0.063, 0.09, 0.008);
    }
    C(M.steel, ivX - 0.115, 1.15, ivZ, 0.007, 0.72);
    // Refine the original ochre door of the right-hand chamber and canopy.
    const annex = source.find(p => NEAR(p.size[0], 2.635));
    const ax = annex.center[0];
    plate(ax, 1.97, 1.287, 1.43, 0.18, [0, 144, 128, 36]);
    B(M.trim, ax, 1.32, 1.321, 1.49, 0.055, 0.025);
    B(M.steel, ax + 0.59, 0.87, 1.326, 0.035, 0.31, 0.028);
    B(M.accent, ax, 0.72, 1.325, 0.55, 0.30, 0.02);
    cross(ax, 0.72, 1.341, 0.62);
  } else {
    // Low work cabinet and equipment against the real back wall.
    const x = cx + 1.18, z = -1.70;
    B(M.accent, x, 0.55, z, 1.32, 0.84, 0.56);
    soft(M.white, x, 0.993, z, 1.37, 0.055, 0.60, 0.012);
    for (const side of [-1, 1]) {
      B(M.inner, x + side * 0.33, 0.55, z + 0.289, 0.59, 0.72, 0.015);
      B(M.steel, x + side * 0.11, 0.71, z + 0.309, 0.035, 0.14, 0.02);
    }
    if (variant === 3) {
      soft(M.second, x + 0.28, 1.19, z, 0.55, 0.34, 0.40, 0.025);
      B(M.white, x + 0.28, 1.37, z, 0.57, 0.04, 0.42);
      cross(x + 0.28, 1.20, z + 0.211, 0.62);
      bottle(x - 0.38, 1.024, z + 0.05);
    } else {
      monitor(x - 0.22, 1.25, z + 0.09, 0.42);
      bottle(x + 0.41, 1.024, z + 0.08);
    }
  }

  if (variant === 1) {
    // Screening thermometer at the edge of the open central aisle.
    const x = cx + 0.28, z = 0.64;
    C(M.navy, x, 0.149, z, 0.16, 0.038, 'y', 10);
    C(M.steel, x, 0.73, z, 0.022, 1.13);
    soft(M.accent, x, 1.45, z, 0.24, 0.32, 0.12, 0.02);
    B(M.navy, x, 1.445, z + 0.066, 0.13, 0.13, 0.012);
    C(M.white, x, 1.53, z + 0.068, 0.028, 0.018, 'z');
    plate(x, 1.08, z + 0.028, 0.53, 0.15, [128, 144, 128, 36]);
  }
  if (variant === 2) stool(booth.center[0], 1.01);

  // A fixed sanitiser dispenser attaches to the existing doorway surround.
  B(M.navy, dx - 0.47, 1.11, 2.052, 0.13, 0.21, 0.035);
  soft(M.white, dx - 0.47, 1.12, 2.086, 0.11, 0.16, 0.055, 0.012);
  B(M.accent, dx - 0.47, 1.12, 2.119, 0.055, 0.055, 0.008);

  // Reject any accidental new silhouette growth before the builder writes a file.
  const geometry = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...geometry.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...geometry.map(p => p.box.max[k])));
  if (Math.abs(min[0] + row.w / 2) > 0.001 || Math.abs(max[0] - row.w / 2) > 0.001 ||
      Math.abs(min[2] + row.d / 2) > 0.001 || Math.abs(max[2] - row.d / 2) > 0.001 ||
      Math.abs(min[1]) > 0.001 || Math.abs(max[1] - row.h) > 0.001) {
    throw Error(`Bundle silhouette changed: ${JSON.stringify({ min, max })}`);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
