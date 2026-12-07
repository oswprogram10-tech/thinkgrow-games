import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld039-source.mjs';
import { ACCENTS, bundleTextures } from './_bundle-bld039-art.mjs';

const unit = color => [...color.map(n => n / 255), 1];
const center = (p, k) => (p.box.min[k] + p.box.max[k]) / 2;

function atlas(mat, tile, columns, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), col = tile % columns, row = Math.floor(tile / columns);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (row + 0.015 + n * 0.97) / rows : (col + 0.012 + n * 0.976) / columns);
  return p;
}

function inwardRender(p, material) {
  const outside = [], inside = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let t = 0; t < p.indices.length; t += 3) {
    const tri = p.indices.slice(t, t + 3), v = tri[0], n = p.normals.slice(v * 3, v * 3 + 3);
    const x = tri.reduce((s, i) => s + p.positions[i * 3], 0) / 3;
    const z = tri.reduce((s, i) => s + p.positions[i * 3 + 2], 0) / 3;
    if (!((n[2] > 0.8 && z < 0) || (n[0] > 0.8 && x < 0) || (n[0] < -0.8 && x > 0))) { outside.push(...tri); continue; }
    for (const i of tri) {
      inside.indices.push(inside.positions.length / 3);
      inside.positions.push(...p.positions.slice(i * 3, i * 3 + 3));
      inside.normals.push(...p.normals.slice(i * 3, i * 3 + 3));
      inside.uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
    }
  }
  p.indices = outside;
  inside.box = bounds(inside.positions);
  return inside;
}

export default async function make(row) {
  const variant = Number(row.short.match(/mf-(\d+)/)[1]) - 91;
  const materials = [], parts = allParts(), imported = sourceParts(row.short), mapped = new Map();
  const add = (name, color, extra = {}) => materials.push({ name, ...(color ? { color: unit(color) } : {}), ...extra }) - 1;
  const m = {
    ivory: add('Warm ivory enamel and inner render', PALETTE.ivory), accent: add('Workshop identity paint', ACCENTS[variant]),
    teal: add('Teal fittings', PALETTE.teal), mint: add('Mint instruments', PALETTE.mint), sky: add('Blue instrument faces', PALETTE.sky),
    navy: add('Blue machinery and brackets', PALETTE.navy), dark: add('Graphite grilles and rubber', PALETTE.charcoal),
    steel: add('Matte steel', PALETTE.steel), butter: add('Safety yellow and warm lamps', PALETTE.butter),
    clay: add('Terracotta pots and safety switches', PALETTE.clay), sage: add('Living plants', PALETTE.sage),
    wood: add('Shared oak grain', null, { texture: 2 }), floor: add('Shared jointed workshop floor', null, { texture: 3 }),
    sign: add('Shared Korean name boards', null, { texture: 0 }), label: add('Shared workshop labels', null, { texture: 1 }),
    display: add('Shared instrument display atlas', null, { texture: 4 }),
    glass: materials.push({ name: 'Clean flat original green glazing', color: [0.347, 0.624, 0.558, 1] }) - 1,
  };
  for (const p of imported) {
    const key = `${p.sourceMaterial}:${p.originalColor.join(',')}`;
    if (!mapped.has(key)) {
      const factor = p.sourcePbr.baseColorFactor || [1, 1, 1, 1], metallic = p.sourcePbr.metallicFactor || 0;
      const color = p.originalColor.map((n, k) => n * factor[k] * (k < 3 && metallic > 0.3 ? 1 - metallic : 1));
      const entry = { name: p.sourceMaterial === 2 ? 'Preserved original flat green glass' : `Preserved original finish ${mapped.size}`, color };
      if (p.sourceAlpha === 'BLEND' || color[3] < 1) entry.alpha = 'blend';
      mapped.set(key, materials.push(entry) - 1);
    }
    p.material = mapped.get(key);
  }
  imported[0].material = m.floor;
  parts.push(inwardRender(imported[1], m.ivory), ...imported);

  const shell = imported[1].box, roof = imported[2].box;
  const left = shell.min[0], right = shell.max[0], back = shell.min[2], front = shell.max[2], eave = shell.max[1];
  const B = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d);
  const C = (mat, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });
  const label = (tile, x, y, z, w = 0.32, h = 0.22, face = '+z') => atlas(m.label, tile, 4, 4, x, y, z, w, h, face);
  const screen = (tile, x, y, z, w = 0.38, h = 0.3) => atlas(m.display, tile, 2, 2, x, y, z, w, h);

  // A slim board hangs from the original rear roof edge, above the open room.
  const signX = variant === 3 ? 1.03 : 0.12, signW = variant === 3 ? 4.3 : 4.65;
  B(m.accent, signX, eave - 0.11, roof.max[2] + 0.04, signW + 0.1, 0.54, 0.08);
  atlas(m.sign, variant, 1, 4, signX, eave - 0.11, roof.max[2] + 0.084, signW, 0.48);
  for (const dx of [-signW / 2 + 0.04, signW / 2 - 0.04]) C(m.steel, signX + dx, eave - 0.11, roof.max[2] + 0.087, 0.018, 0.012, 'z', 6);

  // The catalog entrance points describe the approach outside these portals.
  // Retain the source portal, canopy and facing, centered on entrance.x.
  const ex = row.entrance.x;
  label(variant + 2, ex - 0.455, 1.39, front + 0.084, 0.095, 0.16);
  label(15, ex - 0.13, 1.08, front + 0.158, 0.19, 0.16);
  B(m.steel, ex + 0.12, 0.72, front + 0.172, 0.46, 0.035, 0.04);
  for (const dx of [-0.08, 0.31]) B(m.steel, ex + dx, 0.72, front + 0.15, 0.04, 0.065, 0.045);
  B(m.ivory, ex + 0.458, 1.39, front + 0.115, 0.09, 0.22, 0.07);
  B(m.butter, ex + 0.458, 1.39, front + 0.157, 0.073, 0.15, 0.018);
  B(m.ivory, ex, 0.064, front + 0.29, 1.16, 0.038, 0.29);
  B(m.butter, ex, 0.087, front + 0.415, 1.13, 0.008, 0.035);
  for (let i = 0; i < 7; i++) B(i % 2 ? m.accent : m.ivory, ex - 0.57 + i * 0.19, 1.804, front + 0.19, 0.185, 0.008, 0.48);
  B(m.accent, ex, 1.733, front + 0.443, 1.35, 0.075, 0.025);
  for (const dx of [-0.49, 0.49]) B(m.steel, ex + dx, 1.64, front + 0.04, 0.035, 0.15, 0.08);

  function plant(x, z, scale = 1) {
    const floor = 0.12;
    C(m.clay, x, floor + 0.12 * scale, z, 0.14 * scale, 0.24 * scale);
    C(m.dark, x, floor + 0.245 * scale, z, 0.122 * scale, 0.012);
    for (const [dx, dz, h] of [[0, 0, 0.39], [-0.07, 0.02, 0.27], [0.08, -0.02, 0.32]]) {
      const p = C(m.sage, x + dx * scale, floor + 0.24 * scale + h * scale / 2, z + dz * scale, 0.058 * scale, h * scale, 'y', 6);
      transform(p, { rotZ: dx * -110, about: [x + dx * scale, floor + 0.24 * scale, z + dz * scale] });
    }
  }
  function bench(x, z, width = 1.18) {
    for (const dx of [-width * 0.34, width * 0.34]) B(m.navy, x + dx, 0.32, z, 0.075, 0.4, 0.35);
    for (const dz of [-0.12, 0, 0.12]) B(m.wood, x, 0.54, z + dz, width, 0.055, 0.1);
    for (const dx of [-width * 0.38, width * 0.38]) B(m.navy, x + dx, 0.7, z - 0.16, 0.045, 0.4, 0.045);
    B(m.wood, x, 0.85, z - 0.16, width, 0.13, 0.055);
  }
  plant(variant === 2 ? left + 0.42 : ex + 0.94, front - (variant === 2 ? 0.92 : 0.34), 0.8);
  bench(variant === 0 ? -0.1 : variant === 2 ? -0.3 : right - 0.87, front - (variant === 2 ? 0.66 : 0.36));
  const binX = left + 0.34;
  B(m.accent, binX, 0.4, front - 0.4, 0.29, 0.56, 0.3);
  B(m.ivory, binX, 0.7, front - 0.4, 0.32, 0.045, 0.33);
  label(12, binX, 0.43, front - 0.244, 0.2, 0.2);
  // A floor-mounted extinguisher with a wall bracket beside the entry route.
  const fireX = left + 0.32, fireZ = front - 1.45;
  B(m.navy, fireX, 0.14, fireZ, 0.18, 0.04, 0.18);
  C(m.clay, fireX, 0.39, fireZ, 0.065, 0.46);
  C(m.steel, fireX, 0.65, fireZ, 0.025, 0.06);
  B(m.dark, fireX, 0.7, fireZ, 0.15, 0.04, 0.07);
  B(m.steel, left + 0.235, 0.44, fireZ, 0.13, 0.05, 0.08);
  C(m.dark, fireX + 0.08, 0.52, fireZ, 0.012, 0.34);
  B(m.dark, fireX + 0.045, 0.69, fireZ, 0.1, 0.025, 0.025);
  label(10, fireX, 0.42, fireZ + 0.07, 0.093, 0.19);

  // Rear service details fit between the wall and the original window-sill edge.
  const acx = right - 0.9, acz = back - 0.1;
  B(m.ivory, acx, 0.82, acz, 0.88, 0.49, 0.18);
  for (const dx of [-0.32, 0.32]) B(m.navy, acx + dx, 0.55, back - 0.035, 0.07, 0.07, 0.17);
  C(m.dark, acx + 0.18, 0.82, back - 0.198, 0.17, 0.014, 'z', 12);
  for (let i = -2; i <= 2; i++) B(m.steel, acx + 0.18, 0.82 + i * 0.052, back - 0.211, 0.32, 0.012, 0.01);
  for (let i = 0; i < 5; i++) B(m.steel, acx - 0.26, 0.66 + i * 0.07, back - 0.197, 0.18, 0.013, 0.014);
  C(m.steel, right - 0.18, eave / 2, back - 0.065, 0.033, eave - 0.12);
  for (const y of [0.35, eave - 0.25]) B(m.ivory, right - 0.18, y, back - 0.04, 0.11, 0.035, 0.12);
  C(m.steel, right - 0.18, eave - 0.06, back - 0.025, 0.033, 0.15, 'z');
  const ventx = left + 1.05;
  B(m.accent, ventx, eave - 0.38, back - 0.025, 0.72, 0.3, 0.05);
  for (let i = 0; i < 5; i++) B(m.ivory, ventx, eave - 0.48 + i * 0.05, back - 0.058, 0.59, 0.018, 0.022);
  label(0, center(imported[1], 0), 0.72, back - 0.006, 0.63, 0.36, '-z');
  // Interior sills with sample binders sit behind the original clean green panes.
  for (const p of imported.filter(p => p.sourceMaterial === 2)) {
    const x = center(p, 0), y = p.box.min[1];
    B(m.ivory, x, y - 0.04, back + 0.23, 0.82, 0.06, 0.25);
    B(m.glass, x, y + 0.29, back + 0.194, 0.69, 0.57, 0.018);
    for (const dx of [-0.38, 0.38]) B(m.ivory, x + dx, y + 0.3, back + 0.205, 0.045, 0.69, 0.055);
    for (const yy of [y - 0.025, y + 0.625]) B(m.ivory, x, yy, back + 0.205, 0.8, 0.045, 0.055);
    for (let j = 0; j < 3; j++) B(j % 2 ? m.accent : m.butter, x - 0.2 + j * 0.13, y + 0.09, back + 0.28, 0.08, 0.2, 0.12);
  }
  for (const x of [-0.8, 1.0]) {
    B(m.steel, x, eave - 0.08, back + 1.25, 0.025, 0.16, 0.025);
    B(m.ivory, x, eave - 0.19, back + 1.25, 0.76, 0.06, 0.18);
    B(m.butter, x, eave - 0.226, back + 1.25, 0.65, 0.012, 0.13);
  }
  for (let i = 0; i < 6; i++) B(m.butter, -1.05 + i * 0.42, 0.125, front - 0.15, 0.24, 0.009, 0.035);

  // Tape, identification plates and pads refine the source dispatch cartons.
  for (const p of imported.filter(p => p.sourceMaterial === 0 && p.originalColor[0] > 0.61 && p.originalColor[0] < 0.63)) {
    const x = center(p, 0), y = center(p, 1), z = p.box.max[2], h = p.box.max[1] - p.box.min[1];
    B(m.butter, x, y, z + 0.008, 0.05, h * 0.95, 0.012);
    B(m.butter, x, p.box.max[1] + 0.006, center(p, 2), 0.05, 0.01, p.box.max[2] - p.box.min[2]);
    B(m.ivory, x, p.box.min[1] - 0.008, center(p, 2), 0.3, 0.016, 0.4);
    label(13, x - 0.13, y + 0.05, z + 0.016, 0.16, 0.12);
  }

  function table(x, z, w, d = 0.82, top = 0.96) {
    for (const dx of [-w / 2 + 0.08, w / 2 - 0.08]) for (const dz of [-d / 2 + 0.07, d / 2 - 0.07]) B(m.navy, x + dx, (top + 0.12) / 2, z + dz, 0.075, top - 0.12, 0.075);
    B(m.wood, x, top + 0.04, z, w, 0.08, d);
  }
  function consoleAt(x, z, tile = variant) {
    roundedBox(m.accent, x, 0.52, z, 0.56, 0.8, 0.44, 0.025, { seg: 1, res: 10 });
    B(m.ivory, x, 0.96, z, 0.6, 0.08, 0.48);
    B(m.navy, x, 0.76, z + 0.226, 0.46, 0.31, 0.02);
    screen(tile, x - 0.04, 0.79, z + 0.24, 0.31, 0.24);
    for (let i = 0; i < 3; i++) C(i === 2 ? m.clay : m.butter, x + 0.19, 0.68 + i * 0.07, z + 0.246, 0.018, 0.014, 'z', 6);
    label(variant + 6, x, 0.39, z + 0.229, 0.34, 0.2);
  }
  function monitor(x, y, z, tile = variant) {
    B(m.navy, x, y + 0.04, z, 0.3, 0.06, 0.2);
    B(m.steel, x, y + 0.2, z, 0.045, 0.3, 0.045);
    B(m.navy, x, y + 0.38, z, 0.61, 0.43, 0.08);
    screen(tile, x, y + 0.38, z + 0.045, 0.54, 0.36);
  }

  if (variant === 0) {
    // Preserve the long left roller table and right rack; add a compact CNC mill.
    roundedBox(m.accent, 0.18, 0.7, -0.23, 1.95, 1.16, 1.12, 0.035, { seg: 1, res: 10 });
    B(m.ivory, 0.18, 1.34, -0.23, 2.02, 0.13, 1.18);
    B(m.navy, 0.18, 1.54, -0.62, 1.86, 0.85, 0.15);
    for (const dx of [-0.85, 0.85]) B(m.ivory, 0.18 + dx, 1.55, -0.23, 0.13, 0.86, 1.12);
    B(m.ivory, 0.18, 2.015, -0.23, 2.02, 0.12, 1.18);
    B(m.steel, 0.18, 1.51, -0.12, 1.48, 0.14, 0.68);
    B(m.steel, 0.18, 1.8, -0.51, 0.32, 0.29, 0.32);
    C(m.dark, 0.18, 1.59, -0.51, 0.045, 0.15);
    B(m.butter, 0.18, 1.63, -0.08, 0.58, 0.13, 0.36);
    label(6, 0.18, 0.78, 0.339, 0.65, 0.3);
    B(m.ivory, 0.18, 0.46, 0.341, 1.59, 0.22, 0.022);
    B(m.steel, 0.18, 0.47, 0.365, 0.42, 0.028, 0.028);
    C(m.steel, 0.65, 2.25, -0.6, 0.07, 0.35);
    C(m.steel, 0.65, 2.425, (back + 0.18 - 0.6) / 2, 0.07, -0.6 - (back + 0.18), 'z');
    C(m.navy, 0.65, 2.425, back + 0.195, 0.14, 0.03, 'z');
    consoleAt(1.43, 0.44);
    // Steel mould blanks and clamping stops on the original roller conveyor.
    for (const x of [-3.5, -2.7, -1.9]) {
      B(m.steel, x, 1.3455, 0.04, 0.48, 0.18, 0.48);
      B(m.navy, x, 1.4425, 0.04, 0.18, 0.014, 0.19);
      for (const dx of [-0.18, 0.18]) B(m.butter, x + dx, 1.45, 0.04, 0.055, 0.03, 0.35);
    }
    for (let i = 0; i < 5; i++) B(m.butter, 1.84 + i * 0.32, 0.305, 2.69, 0.16, 0.01, 0.3);
    table(-0.45, -1.75, 1.55, 0.68);
    monitor(-0.55, 1.04, -1.78);
  } else if (variant === 1) {
    // The conical-topped powder silo is a source landmark, retained in place.
    label(7, -2.9, 1.91, 0.759, 0.54, 0.27);
    for (const dx of [-0.19, 0.19]) C(m.steel, -2.9 + dx, 1.42, 0.798, 0.02, 2.22);
    for (let j = 0; j < 7; j++) C(m.steel, -2.9, 0.45 + j * 0.29, 0.798, 0.018, 0.4, 'x', 6);
    // Large open printer: visible gantry, feed head, print bed and sample.
    B(m.accent, 0.15, 0.49, -0.08, 1.62, 0.74, 1.17);
    B(m.ivory, 0.15, 0.92, -0.08, 1.7, 0.12, 1.23);
    for (const dx of [-0.73, 0.73]) for (const dz of [-0.49, 0.49]) B(m.navy, 0.15 + dx, 1.55, -0.08 + dz, 0.08, 1.2, 0.08);
    B(m.accent, 0.15, 2.2, -0.08, 1.7, 0.12, 1.23);
    B(m.steel, 0.15, 1.17, -0.08, 1.34, 0.11, 0.92);
    B(m.steel, 0.15, 1.89, -0.08, 1.4, 0.07, 0.09);
    B(m.ivory, 0.12, 1.77, -0.08, 0.23, 0.25, 0.25);
    C(m.clay, 0.12, 1.6, -0.08, 0.035, 0.09);
    C(m.mint, 0.12, 1.37, -0.08, 0.19, 0.29, 'y', 10);
    B(m.steel, 0.15, 2.355, -0.53, 0.045, 0.19, 0.045);
    C(m.navy, 0.15, 2.43, -0.53, 0.17, 0.14, 'x', 12);
    const feed = B(m.dark, 0.15, 2.365, -0.305, 0.012, 0.012, Math.hypot(0.13, 0.45));
    transform(feed, { rotX: Math.atan2(0.13, 0.45) * 180 / Math.PI, about: [0.15, 2.365, -0.305] });
    C(m.dark, 0.12, 2.0175, -0.08, 0.01, 0.245);
    for (let j = 0; j < 4; j++) C(m.mint, 0.12, 1.26 + j * 0.06, -0.08, 0.194, 0.014, 'y', 10);
    label(7, 0.15, 0.56, 0.512, 0.7, 0.27);
    consoleAt(1.27, 0.55);
    table(-0.2, -1.76, 1.7, 0.68);
    monitor(-0.48, 1.04, -1.81);
    for (let i = 0; i < 3; i++) C(i % 2 ? m.clay : m.mint, 0.1 + i * 0.22, 1.19, -1.69, 0.08, 0.26, 'y', 8);
  } else if (variant === 2) {
    // Retain the front inspection bed, both rails, rear samples and carton rack.
    // Bridge the original floating rails with slender grounded portal columns.
    for (const x of [-1.32, 1.39]) for (const z of [1.68, 3.385]) B(m.teal, x, 1.25, z, 0.065, 0.89, 0.065);
    B(m.accent, 0.03, 1.75, 2.53, 0.13, 0.16, 1.8);
    B(m.ivory, 0.03, 1.49, 2.53, 0.27, 0.38, 0.3);
    C(m.steel, 0.03, 1.225, 2.53, 0.065, 0.16);
    C(m.steel, 0.18, 0.97, 2.5, 0.16, 1.05, 'x', 12);
    for (const x of [-0.22, 0.59]) B(m.navy, x, 0.845, 2.5, 0.08, 0.085, 0.36);
    B(m.navy, -0.84, 1.93, 3.37, 0.58, 0.38, 0.08);
    screen(2, -0.84, 1.93, 3.415, 0.51, 0.31);
    // Low-profile meter and waveform console leave the room open.
    consoleAt(-1.03, 0.45);
    B(m.ivory, -2.88, 1.38, -0.92, 0.96, 0.52, 0.1);
    screen(2, -2.88, 1.41, -0.863, 0.84, 0.4);
    for (const x of [-3.56, -2.86, -2.17]) {
      C(m.ivory, x, 1.65, -0.646, 0.115, 0.028);
      B(m.navy, x, 1.47, -0.502, 0.095, 0.11, 0.015);
    }
    label(8, 0.03, 0.65, 3.47, 0.7, 0.25);
    // An instrument cabinet against the inner rear wall.
    B(m.accent, 0.1, 0.67, -2.82, 1.36, 1.1, 0.6);
    B(m.ivory, 0.1, 1.26, -2.82, 1.43, 0.08, 0.64);
    monitor(0.1, 1.3, -2.84);
  } else {
    // Keep the mint side chamber, flat cap and two white roof units unchanged.
    for (const x of [-3.37, -2.13]) {
      B(m.navy, x, 3.23, 0.574, 0.69, 0.16, 0.02);
      for (let j = 0; j < 4; j++) B(m.steel, x, 3.175 + j * 0.037, 0.588, 0.6, 0.01, 0.012);
    }
    label(9, -2.75, 2.92, 1.147, 1.12, 0.24);
    // A precision granite table with a bridge coordinate-measuring machine.
    table(0.8, 0.02, 2.24, 1.25, 0.96);
    B(m.dark, 0.8, 1.105, 0.02, 2.17, 0.13, 1.18);
    for (const dx of [-0.88, 0.88]) B(m.ivory, 0.8 + dx, 1.58, -0.2, 0.12, 0.86, 0.2);
    B(m.ivory, 0.8, 2.08, -0.2, 1.99, 0.14, 0.25);
    B(m.accent, 0.8, 1.91, -0.2, 0.22, 0.25, 0.22);
    C(m.steel, 0.8, 1.64, -0.2, 0.023, 0.29);
    C(m.dark, 0.8, 1.42, -0.2, 0.012, 0.15);
    B(m.steel, 0.8, 1.25, 0.03, 0.52, 0.17, 0.37);
    label(14, 0.8, 0.77, 0.654, 0.61, 0.25);
    consoleAt(2.4, 0.38);
    // Upgrade the source sample bench inside the original annex.
    screen(3, -2.75, 1.75, -0.275, 0.86, 0.51);
    for (const x of [-3.21, -2.75, -2.28]) {
      C(m.ivory, x, 1.657, 0.0575, 0.115, 0.028);
      B(m.navy, x, 1.43, 0.197, 0.11, 0.1, 0.014);
    }
    table(0.55, -1.79, 1.9, 0.7);
    monitor(0.08, 1.04, -1.83);
    for (let j = 0; j < 3; j++) {
      C(m.steel, 0.69 + j * 0.24, 1.13 + j * 0.025, -1.76, 0.075 + j * 0.015, 0.18 + j * 0.05);
      C(m.steel, 0.69 + j * 0.24, 1.245 + j * 0.05, -1.76, 0.035, 0.05);
    }
  }

  // Normalize only source float precision. Added details must stay in its bounds.
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) if (!p.decal) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const target = [row.w, row.h, row.d], scale = target.map((n, k) => n / (max[k] - min[k]));
  if (scale.some(n => Math.abs(n - 1) > 0.0001)) throw Error(`A detail exceeds the catalog envelope: ${scale}`);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
    p.box = bounds(p.positions);
  }
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
