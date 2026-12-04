import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld040-source.mjs';
import { bundleTextures } from './_bundle-bld040-textures.mjs';

const VARIANTS = {
  'fac-mf-095-v1': { index: 0, accent: [100, 173, 178], deep: [53, 119, 130] },
  'fac-mf-096-v1': { index: 1, accent: [67, 157, 180], deep: [43, 111, 136] },
  'fac-mf-097-v1': { index: 2, accent: [203, 123, 99], deep: [143, 78, 68] },
  'fac-mf-098-v1': { index: 3, accent: [132, 119, 185], deep: [91, 83, 143] },
};

const center = (part, axis) => (part.box.min[axis] + part.box.max[axis]) / 2;
const span = (part, axis) => part.box.max[axis] - part.box.min[axis];
const closeColor = (a, b) => a.length >= 3 && b.every((n, i) => Math.abs(a[i] - n) < 0.025);
const linear = rgb => [...rgb.map(v => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}), 1];

function atlas(material, tile, columns, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), col = tile % columns, row = Math.floor(tile / columns);
  p.uvs = p.uvs.map((n, i) => i % 2 ? (row + 0.018 + n * 0.964) / rows : (col + 0.014 + n * 0.972) / columns);
  return p;
}

function interiorFace(part, material) {
  const outside = [], inside = { material, positions: [], normals: [], uvs: [], indices: [] };
  for (let t = 0; t < part.indices.length; t += 3) {
    const tri = part.indices.slice(t, t + 3), v = tri[0], n = part.normals.slice(v * 3, v * 3 + 3);
    const x = tri.reduce((s, i) => s + part.positions[i * 3], 0) / 3;
    const z = tri.reduce((s, i) => s + part.positions[i * 3 + 2], 0) / 3;
    const inward = (n[2] > 0.8 && z < 0) || (n[0] > 0.8 && x < 0) || (n[0] < -0.8 && x > 0);
    if (!inward) { outside.push(...tri); continue; }
    for (const i of tri) {
      inside.indices.push(inside.positions.length / 3);
      inside.positions.push(...part.positions.slice(i * 3, i * 3 + 3));
      inside.normals.push(...part.normals.slice(i * 3, i * 3 + 3));
      inside.uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
  }
  part.indices = outside;
  inside.box = inside.positions.length ? bounds(inside.positions) : part.box;
  return inside;
}

function normalizeSource(parts, row) {
  const all = parts.flatMap(p => p.positions), b = bounds(all);
  const scale = [row.w / (b.max[0] - b.min[0]), row.h / (b.max[1] - b.min[1]), row.d / (b.max[2] - b.min[2])];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - b.min[0]) * scale[0] - row.w / 2;
      p.positions[i + 1] = (p.positions[i + 1] - b.min[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - b.min[2]) * scale[2] - row.d / 2;
      let nx = p.normals[i] / scale[0], ny = p.normals[i + 1] / scale[1], nz = p.normals[i + 2] / scale[2];
      const len = Math.hypot(nx, ny, nz) || 1;
      p.normals[i] = nx / len; p.normals[i + 1] = ny / len; p.normals[i + 2] = nz / len;
    }
    p.box = bounds(p.positions);
  }
}

function tube(material, start, end, radius = 0.025) {
  const dx = end[0] - start[0], dy = end[1] - start[1], dz = end[2] - start[2];
  const length = Math.hypot(dx, dy, dz), c = start.map((v, i) => (v + end[i]) / 2);
  const axis = Math.abs(dx) > 0.001 ? 'x' : Math.abs(dz) > 0.001 ? 'z' : 'y';
  return cylinder(material, c[0], c[1], c[2], radius, length, { axis, seg: 8, res: 10 });
}

function categorize(part, m, roofPart) {
  const c = part.originalColor;
  if (part.sourceMaterial === 2 || closeColor(c, [0.35, 0.62, 0.56])) return m.glass;
  if (closeColor(c, [0.86, 0.78, 0.60])) return m.wall;
  if (closeColor(c, [0.95, 0.87, 0.71])) return m.ivory;
  if (closeColor(c, [0.58, 0.52, 0.41])) return m.stone;
  if (closeColor(c, [0.62, 0.40, 0.17])) return m.wood;
  if (closeColor(c, [0.31, 0.14, 0.06])) return m.walnut;
  if (closeColor(c, [0.66, 0.44, 0.15])) return m.brass;
  if (closeColor(c, [0.19, 0.53, 0.50])) return m.liquid;
  if (closeColor(c, [0.14, 0.29, 0.34])) {
    if (part === roofPart) return m.roof;
    return part.sourceMaterial === 1 ? m.deep : m.accent;
  }
  if (closeColor(c, [0.14, 0.26, 0.23])) return m.deep;
  return part.sourceMaterial === 1 ? m.accent : m.ivory;
}

function addTag(m, x, y, z, w, h, tile, facing = '+z') {
  const depth = 0.022;
  if (facing === '+z') {
    box(m.deep, x, y, z, w + 0.04, h + 0.035, depth);
    atlas(m.label, tile, 4, 4, x, y, z + depth / 2 + 0.003, w, h, facing);
  } else if (facing === '+x') {
    box(m.deep, x, y, z, depth, h + 0.035, w + 0.04);
    atlas(m.label, tile, 4, 4, x + depth / 2 + 0.003, y, z, w, h, facing);
  }
}

function sourceMaterials(variant) {
  const materials = [], add = (name, color, extra = {}) => materials.push({ name, ...(color ? { color: linear(color) } : {}), ...extra }) - 1;
  const m = {
    wall: add('Warm butter cream factory plaster', [239, 218, 176]),
    inner: add('Light cream inside of the open rooms', [248, 239, 216]),
    roof: add('Deep clear blue teal factory roof', [75, 139, 151]),
    ivory: add('Warm ivory enamel and window trim', [249, 240, 218]),
    stone: add('Warm stone base and work surfaces', [180, 163, 130]),
    walnut: add('Dark walnut timber framing', [120, 77, 54]),
    brass: add('Brass handles and warning fittings', PALETTE.brass),
    steel: add('Matte steel service hardware', [149, 166, 171]),
    dark: add('Graphite rubber, grills and controls', [58, 69, 73]),
    light: add('Warm safety lamps', [248, 210, 116]),
    leaf: add('Sage green leaves', [123, 159, 93]),
    pot: add('Terracotta planters', [185, 111, 81]),
    glass: materials.push({ name: 'Original clean flat mint green glazing', color: [0.35, 0.62, 0.56, 1] }) - 1,
    liquid: materials.push({ name: 'Original clear turquoise process liquid', color: [0.19, 0.53, 0.50, 1] }) - 1,
    accent: add('Factory identity accent', variant.accent),
    deep: add('Deep accent for doors and safety edges', variant.deep),
    wood: add('Shared oak timber and shipping cases', null, { texture: 2 }),
    sign: materials.push({ name: 'Shared Korean factory fascia signs', texture: 0 }) - 1,
    label: materials.push({ name: 'Shared Korean machine and crate labels', texture: 1 }) - 1,
  };
  return { materials, m };
}

function commonEntrance(row, variant, parts, m) {
  const e = row.entrance, front = row.d / 2;
  const door = parts.filter(p => p.sourceMaterial === 1 && span(p, 1) > 1.2 && Math.abs(center(p, 0) - e.x) < 0.8)
    .sort((a, b) => Math.abs(center(a, 0) - e.x) - Math.abs(center(b, 0) - e.x))[0];
  const doorZ = door ? door.box.max[2] : Math.min(front, e.z) - 0.38;
  const step = parts.filter(p => p.sourceMaterial === 0 && span(p, 0) > 1.0 && p.box.max[1] < 0.12 && center(p, 0) < 0 && p.box.max[2] > front - 0.7)
    .sort((a, b) => Math.abs(center(a, 0) - e.x) - Math.abs(center(b, 0) - e.x))[0];
  if (step) {
    const top = step.box.max[1], x = center(step, 0), z = step.box.max[2] - 0.08;
    box(m.light, x, top + 0.006, z, Math.max(0.8, span(step, 0) - 0.14), 0.012, 0.045);
  }

  // The source doorway, its open surroundings and canopy stay in place. These fittings attach to the existing portal.
  const number = [4, 5, 6, 7][variant.index];
  const plateX = e.x + 0.49, plateY = 1.43, plateZ = doorZ + 0.011;
  addTag(m, plateX, plateY, plateZ, 0.3, 0.15, number);
  box(m.steel, e.x - 0.47, 1.53, doorZ + 0.035, 0.18, 0.19, 0.09);
  box(m.light, e.x - 0.47, 1.53, doorZ + 0.084, 0.12, 0.125, 0.012);
  box(m.brass, e.x + 0.18, 0.83, doorZ + 0.009, 0.035, 0.16, 0.018);

  const canopy = parts.filter(p => closeColor(p.originalColor, [0.14, 0.29, 0.34]) && Math.abs(center(p, 0) - e.x) < 0.8 && p.box.min[1] > 1.55 && p.box.max[1] < 1.95 && span(p, 0) > 0.9 && span(p, 2) > 0.3)
    .sort((a, b) => span(b, 0) - span(a, 0))[0];
  if (canopy) {
    const y = canopy.box.max[1] + 0.006, z = center(canopy, 2), width = span(canopy, 0) - 0.08;
    for (let i = 0; i < 7; i++) {
      const x = center(canopy, 0) - width / 2 + (i + 0.5) * width / 7;
      box(i % 2 ? m.ivory : m.accent, x, y, z, width / 8, 0.012, span(canopy, 2) - 0.1);
    }
  }
}

function commonSign(row, variant, roof, m) {
  const edge = roof.box.max[2], bottom = roof.box.min[1];
  const y = bottom - 0.31, width = Math.min(4.75, row.w * 0.64), h = 0.5, depth = 0.07;
  const z = edge + depth / 2;
  box(m.deep, 0, y, z, width, h, depth);
  atlas(m.sign, variant.index, 1, 4, 0, y, edge + depth + 0.004, width - 0.08, h - 0.045, '+z');
  for (const x of [-width * 0.39, width * 0.39]) {
    const hanger = bottom - (y + h / 2);
    box(m.steel, x, bottom - hanger / 2, edge + 0.02, 0.035, hanger, 0.05);
    box(m.light, x, y + h / 2 + 0.018, edge + 0.073, 0.14, 0.035, 0.028);
  }
}

function commonRoom(row, roof, wall, parts, variant, m) {
  const front = row.d / 2, back = -row.d / 2;
  const panes = parts.filter(p => p.sourceMaterial === 2).sort((a, b) => center(a, 0) - center(b, 0));
  for (const pane of panes) {
    const x = center(pane, 0), base = pane.box.min[1], z = pane.box.max[2] + 0.2;
    box(m.wood, x, base - 0.0325, z, Math.max(0.5, span(pane, 0) + 0.2), 0.055, 0.28);
    box(m.ivory, x - 0.17, base + 0.08, z + 0.03, 0.1, 0.2, 0.15);
    box(m.accent, x - 0.03, base + 0.085, z + 0.03, 0.095, 0.21, 0.15);
    cylinder(m.pot, x + 0.21, base + 0.05, z + 0.03, 0.065, 0.11, { seg: 8, res: 0.1 });
    cylinder(m.leaf, x + 0.21, base + 0.18, z + 0.03, 0.085, 0.18, { seg: 6, res: 0.1 });
  }

  // Short warm luminaires touch the roof underside and remain in the open cut-away.
  const lightY = roof.box.min[1] - 0.08;
  for (const [x, z] of [[-1.65, roof.box.max[2] - 0.52], [1.15, (roof.box.min[2] + roof.box.max[2]) / 2]]) {
    const safeX = Math.max(-row.w / 2 + 0.45, Math.min(row.w / 2 - 0.45, x));
    box(m.steel, safeX, roof.box.min[1] - 0.035, z, 0.045, 0.07, 0.045);
    box(m.light, safeX, lightY, z, 0.78, 0.04, 0.16);
  }

  // A compact exhaust grille and service pipe are fixed to the underside and inside of the shell.
  const ventX = Math.min(row.w / 2 - 0.8, row.w * 0.31), ventZ = roof.box.max[2] - 0.38;
  const ventY = roof.box.min[1] - 0.105;
  box(m.steel, ventX, ventY, ventZ, 0.48, 0.21, 0.39);
  box(m.dark, ventX, ventY - 0.11, ventZ + 0.005, 0.4, 0.016, 0.3);
  for (let i = 0; i < 5; i++) box(m.ivory, ventX - 0.16 + i * 0.08, ventY - 0.11, ventZ + 0.014, 0.018, 0.012, 0.26);

  // Downpipe in the rear right corner, with two visible retaining clips.
  const side = wall.box.max[0], pipeX = side - 0.07, pipeZ = back + 0.3;
  cylinder(m.steel, pipeX, 1.52, pipeZ, 0.028, 2.72, { seg: 8, res: 0.12 });
  for (const y of [0.46, 2.63]) box(m.deep, pipeX, y, pipeZ, 0.1, 0.045, 0.065);
  cylinder(m.steel, pipeX - 0.025, 0.17, pipeZ + 0.07, 0.026, 0.18, { axis: 'z', seg: 8, res: 0.1 });

  // Small side-mounted condenser, its grille sits a few millimetres in front of the casing.
  const faceX = Math.min(row.w / 2 - 0.05, side + 0.04), acX = faceX - 0.055;
  const acY = 0.93, acZ = back + 1.48;
  box(m.ivory, acX, acY, acZ, 0.11, 0.47, 0.56);
  cylinder(m.dark, faceX + 0.012, acY, acZ, 0.145, 0.022, { axis: 'x', seg: 10, res: 0.1 });
  for (let i = 0; i < 5; i++) box(m.steel, faceX + 0.028, acY - 0.17 + i * 0.075, acZ + 0.2, 0.012, 0.016, 0.14);

  // A small seat and recycling station make the factory entrance feel occupied.
  const bx = row.w / 2 - 0.82, bz = front - 0.48;
  for (const x of [bx - 0.42, bx + 0.42]) {
    box(m.dark, x, 0.27, bz, 0.055, 0.42, 0.28);
    box(m.steel, x, 0.12, bz, 0.04, 0.13, 0.24);
  }
  for (let i = 0; i < 3; i++) box(m.wood, bx, 0.49, bz - 0.1 + i * 0.1, 1.08, 0.055, 0.075);
  box(m.ivory, eX(row) + 0.79, 0.32, front - 0.62, 0.38, 0.48, 0.34);
  box(m.deep, eX(row) + 0.79, 0.575, front - 0.62, 0.4, 0.055, 0.36);
  box(m.steel, eX(row) + 0.79, 0.42, front - 0.441, 0.2, 0.14, 0.012);
  atlas(m.label, variant.index + 12, 4, 4, eX(row) + 0.79, 0.42, front - 0.432, 0.17, 0.1, '+z');

  const px = row.w / 2 - 0.45, pz = front - 1.3;
  cylinder(m.pot, px, 0.16, pz, 0.15, 0.3, { seg: 10, res: 0.1 });
  cylinder(m.dark, px, 0.33, pz, 0.132, 0.04, { seg: 10, res: 0.1 });
  for (const [dx, dz, h] of [[0, 0, 0.42], [-0.08, 0.025, 0.33], [0.07, -0.03, 0.37]]) {
    const leaf = cylinder(m.leaf, px + dx, 0.34 + h / 2, pz + dz, 0.047, h, { seg: 6, res: 0.1 });
    transform(leaf, { rotZ: -dx * 90, about: [px + dx, 0.34, pz + dz] });
  }
}

function eX(row) { return row.entrance?.x ?? 0; }

function refineWoodPackaging(row, m) {
  // The source has two timber pallet racks. Cartons fit on their three original shelf levels.
  const shelves = [0.45, 1.30, 2.15], xs = [-1.69, -0.78, 0.78, 1.69];
  for (let level = 0; level < shelves.length; level++) for (let i = 0; i < xs.length; i++) {
    const x = xs[i], top = shelves[level], z = 1.28, w = 0.58, h = 0.27, d = 0.46;
    const y = top + h / 2;
    box(level === 1 && i % 2 ? m.ivory : m.wood, x, y, z, w, h, d);
    box(m.accent, x, y, z + d / 2 + 0.006, 0.035, h * 0.92, 0.012);
    atlas(m.label, (i + level) % 4, 4, 4, x + 0.09, y, z + d / 2 + 0.003, 0.24, 0.1, '+z');
  }
  for (const x of [-2.08, -0.35, 0.35, 2.08]) {
    box(m.steel, x, 0.16, 1.25, 0.08, 0.08, 1.48);
    box(m.deep, x, 0.208, 1.25, 0.12, 0.016, 1.28);
  }
}

function refineWashFactory(row, parts, m) {
  const panel = parts.filter(p => p.sourceMaterial === 0 && closeColor(p.originalColor, [0.14, 0.29, 0.34]) && center(p, 0) < -1.8 && center(p, 0) > -3.1 && center(p, 1) > 1.0 && span(p, 0) > 0.55 && span(p, 1) > 0.55 && span(p, 2) < 0.22)
    .sort((a, b) => Math.abs(center(a, 1) - 1.24) - Math.abs(center(b, 1) - 1.24))[0];
  if (panel) {
    const x = center(panel, 0), y = center(panel, 1), z = panel.box.max[2];
    cylinder(m.ivory, x, y, z + 0.025, 0.345, 0.05, { axis: 'z', seg: 14, res: 0.1 });
    cylinder(m.deep, x, y, z + 0.061, 0.277, 0.022, { axis: 'z', seg: 14, res: 0.1 });
    cylinder(m.glass, x, y, z + 0.078, 0.228, 0.012, { axis: 'z', seg: 14, res: 0.1 });
    box(m.steel, x - 0.37, y + 0.27, z + 0.04, 0.13, 0.035, 0.035);
    for (let i = 0; i < 3; i++) cylinder(i === 0 ? m.light : m.ivory, x + 0.3 + i * 0.07, y + 0.23, z + 0.045, 0.025, 0.028, { axis: 'z', seg: 8, res: 0.1 });
    addTag(m, x, y - 0.38, z + 0.012, 0.26, 0.11, 8);
  }

  // Three sealed sample bottles stand on the original right-side work table.
  for (let i = 0; i < 3; i++) {
    const x = 2.22 + i * 0.38, z = 0.12, y = 1.4;
    cylinder(i === 1 ? m.glass : m.ivory, x, y, z, 0.09, 0.27, { seg: 10, res: 0.1 });
    cylinder(m.deep, x, y + 0.15, z, 0.055, 0.055, { seg: 8, res: 0.1 });
    box(m.accent, x, y - 0.015, z + 0.091, 0.12, 0.07, 0.012);
  }
  addTag(m, 2.35, 1.78, -0.887, 0.54, 0.24, 8);
  tube(m.steel, [-3.55, 2.28, 0.1], [-2.95, 2.28, 0.1], 0.035);
  tube(m.steel, [-2.95, 2.28, 0.1], [-2.95, 1.83, 0.1], 0.035);
  for (const x of [-3.48, -3.06]) box(m.brass, x, 2.28, 0.1, 0.035, 0.12, 0.1);
}

function refineLaundry(row, m) {
  // Folded linen samples decorate the original pressing table and screen station.
  for (let i = 0; i < 4; i++) {
    const x = -3.23 + i * 0.27, y = 1.36 + (i % 2) * 0.09, z = 0.12;
    roundedBox(i % 2 ? m.ivory : m.accent, x, y, z, 0.25, 0.13, 0.29, 0.018, { seg: 1, res: 0.1 });
    box(m.white, x, y + 0.07, z + 0.02, 0.21, 0.012, 0.23);
  }
  const x = 1.55, z = 0.15;
  box(m.steel, x, 0.19, z, 0.9, 0.06, 0.66);
  for (const dx of [-0.4, 0.4]) for (const dz of [-0.28, 0.28]) {
    cylinder(m.steel, x + dx, 0.52, z + dz, 0.022, 0.62, { seg: 8, res: 0.12 });
    cylinder(m.dark, x + dx, 0.085, z + dz, 0.075, 0.035, { axis: 'x', seg: 8, res: 0.1 });
  }
  for (const y of [0.31, 0.73]) {
    box(m.steel, x, y, z - 0.29, 0.82, 0.018, 0.018);
    box(m.steel, x, y, z + 0.29, 0.82, 0.018, 0.018);
    box(m.steel, x - 0.4, y, z, 0.018, 0.018, 0.58);
    box(m.steel, x + 0.4, y, z, 0.018, 0.018, 0.58);
  }
  box(m.accent, x, 0.43, z, 0.67, 0.23, 0.42);
  box(m.ivory, x, 0.56, z + 0.216, 0.46, 0.09, 0.014);
  box(m.ivory, x, 0.58, z, 0.54, 0.07, 0.34);
  box(m.accent, x, 0.65, z, 0.5, 0.07, 0.31);
  box(m.white, x, 0.65, z + 0.157, 0.45, 0.012, 0.012);
  box(m.brass, x, 0.77, z, 0.54, 0.035, 0.035);
  for (let i = 0; i < 5; i++) box(m.ivory, x - 0.24 + i * 0.12, 0.79, z, 0.018, 0.07, 0.018);
  addTag(m, x, 0.78, z + 0.292, 0.44, 0.16, 9);
}

function refineSynthesis(row, parts, m) {
  const vessels = parts.filter(p => p.sourceMaterial === 1 && span(p, 1) > 1.65 && span(p, 0) < 1.3 && center(p, 0) < 0 && p.box.min[1] > 0.35)
    .sort((a, b) => center(a, 0) - center(b, 0));
  for (const [i, tank] of vessels.slice(0, 3).entries()) {
    const x = center(tank, 0), y = tank.box.min[1] + span(tank, 1) * 0.58, z = tank.box.max[2] + 0.012;
    box(m.ivory, x, y, z, Math.min(0.36, span(tank, 0) * 0.6), 0.18, 0.025);
    atlas(m.label, i + 2, 4, 4, x, y, z + 0.014, Math.min(0.3, span(tank, 0) * 0.5), 0.13, '+z');
    for (const yy of [tank.box.min[1] + 0.54, tank.box.min[1] + 1.62]) {
      if (yy < tank.box.max[1] - 0.08) box(m.accent, x, yy, tank.box.max[2] + 0.018, span(tank, 0) * 0.8, 0.035, 0.035);
    }
    const gaugeY = tank.box.max[1] - 0.55, gaugeZ = tank.box.max[2];
    cylinder(m.dark, x, gaugeY, gaugeZ + 0.015, 0.125, 0.03, { axis: 'z', seg: 12, res: 0.1 });
    cylinder(m.ivory, x, gaugeY, gaugeZ + 0.037, 0.096, 0.014, { axis: 'z', seg: 12, res: 0.1 });
    const needle = box(m.deep, x + 0.012, gaugeY + 0.025, gaugeZ + 0.048, 0.012, 0.064, 0.008);
    transform(needle, { rotZ: 24, about: [x + 0.012, gaugeY + 0.025, gaugeZ + 0.048] });
    cylinder(m.brass, x, gaugeY, gaugeZ + 0.054, 0.016, 0.01, { axis: 'z', seg: 8, res: 0.1 });
  }
  if (vessels.length >= 2) {
    const a = vessels[0], b = vessels[1], y = Math.min(a.box.max[1], b.box.max[1]) - 0.24;
    const pipeZ = Math.max(a.box.max[2], b.box.max[2]) + 0.035;
    tube(m.steel, [center(a, 0), y, pipeZ], [center(b, 0), y, pipeZ], 0.035);
    for (const tank of vessels.slice(0, 2)) {
      const x = center(tank, 0), tankTop = tank.box.max[1] - 0.16;
      tube(m.steel, [x, y, pipeZ], [x, tankTop, pipeZ], 0.028);
      tube(m.steel, [x, tankTop, pipeZ], [x, tankTop, tank.box.max[2] + 0.01], 0.028);
      box(m.brass, x, y, pipeZ, 0.12, 0.035, 0.08);
    }
  }

  // Small batch identification tabs sit on the original shipping cartons.
  for (const p of parts.filter(p => closeColor(p.originalColor, [0.62, 0.40, 0.17]) && p.box.min[1] > 0.3 && p.box.max[1] < 2.9 && center(p, 2) > 1.5)) {
    const x = center(p, 0), y = center(p, 1), z = p.box.max[2] + 0.007;
    box(m.ivory, x, y, z, Math.min(0.24, span(p, 0) * 0.7), 0.12, 0.014);
    atlas(m.label, 2, 4, 4, x, y, z + 0.009, Math.min(0.19, span(p, 0) * 0.55), 0.085, '+z');
  }

  // A yellow and graphite threshold marks the clean processing chamber, whose front remains open.
  const start = 1.28, z = 0.9, count = 12;
  for (let i = 0; i < count; i++) box(i % 2 ? m.dark : m.light, start + i * 0.2, 0.126, z, 0.17, 0.012, 0.12);
  addTag(m, 2.78, 1.52, 0.322, 0.36, 0.2, 10);
}

export default async function make(row) {
  const variant = VARIANTS[row.short];
  if (!variant) throw new Error(`Unknown bld040 member: ${row.short}`);
  const imported = sourceParts(row.short);
  normalizeSource(imported, row);
  const roof = imported.filter(p => p.sourceMaterial === 0 && closeColor(p.originalColor, [0.14, 0.29, 0.34]) && span(p, 0) > row.w * 0.9 && span(p, 1) < 0.3)
    .sort((a, b) => span(b, 2) - span(a, 2))[0];
  const shell = imported.filter(p => closeColor(p.originalColor, [0.86, 0.78, 0.60]) && span(p, 0) > row.w * 0.9 && span(p, 1) > 2.7)
    .sort((a, b) => span(b, 1) - span(a, 1))[0];
  if (!roof || !shell) throw new Error(`Could not identify source shell and roof for ${row.short}`);

  const textures = await bundleTextures(), { materials, m } = sourceMaterials(variant);
  for (const p of imported) p.material = categorize(p, m, roof);
  const inside = interiorFace(shell, m.inner);
  allParts().push(inside, ...imported);

  commonSign(row, variant, roof, m);
  commonEntrance(row, variant, imported, m);
  commonRoom(row, roof, shell, imported, variant, m);
  if (variant.index === 0) refineWoodPackaging(row, m);
  if (variant.index === 1) refineWashFactory(row, imported, m);
  if (variant.index === 2) refineLaundry(row, m);
  if (variant.index === 3) refineSynthesis(row, imported, m);

  return { materials, textures, bake: { strength: 0.15 } };
}
