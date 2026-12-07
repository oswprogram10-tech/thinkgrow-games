// Exhibition halls and international conference halls share their measured
// source parts; each A/B pair uses this one implementation and its own palette.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { sourceComponents, addSource, heightAt, checkEnvelope } from './_bundle-bld138-source.mjs';
import bundleArt from './_bundle-bld138-art.mjs';

const M = { wall: 0, porch: 1, trim: 2, stone: 3, roof: 4, roofEdge: 5, accent: 6,
  canopy: 7, glass: 8, brass: 9, metal: 10, dark: 11, pot: 12, leaf: 13,
  lightLeaf: 14, light: 15, pink: 16, sky: 17, wood: 18, sign: 19, poster: 20, label: 21 };
const mix = (a, b, f) => a.map((v, k) => v * (1 - f) + b[k] * f);
const linear = (rgb) => [...rgb.map((v) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}), 1];

function materials(expanded, conference) {
  const solid = (name, c) => ({ name, color: linear(c) });
  const wall = conference ? (expanded ? mix(P.peach, P.cream, 0.22) : mix(P.sky, P.cream, 0.42)) :
    (expanded ? mix(P.mint, P.sage, 0.22) : mix(P.butter, P.cream, 0.44));
  const roof = expanded ? mix(P.navy, P.teal, conference ? 0.30 : 0.48) : mix(P.teal, P.navy, 0.40);
  return [
    solid('Smooth coloured plaster', wall), solid('Warm porch render', expanded ? mix(wall, P.ivory, 0.48) : P.cream),
    solid('Original thickness ivory window joinery', P.ivory), solid('Sandstone steps and plinths', P.sand),
    solid('Original roof shell', roof), solid('Folded standing seams and gutters', mix(roof, P.charcoal, 0.18)),
    solid('Painted entrance doors and sign backing', expanded ? (conference ? P.teal : P.navy) : P.teal),
    { name: 'Original olive green full width awning', color: [0.2831, 0.3663, 0.1812, 1] },
    { name: 'Original flat opaque jade glass', color: [0.3467, 0.624, 0.5583, 1] },
    solid('Brass door furniture and original emblem', P.brass), solid('Painted steel appliances', P.steel),
    solid('Charcoal grilles and soil', P.charcoal), solid('Terracotta plant pots', expanded ? P.clay : P.peach),
    solid('Sage foliage', P.sage), solid('Teal foliage', P.teal), solid('Warm door lamps', P.butter),
    solid('Rose display accents', P.blush), solid('Sky display accents', P.sky),
    { name: 'Shared oak furniture', texture: 3 }, { name: 'Shared Korean nameboards', texture: 0 },
    { name: 'Shared exhibition and conference notices', texture: 1 }, { name: 'Shared small Korean labels', texture: 2 },
  ];
}

function oriented(x, y, z, facing, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first))
    transform(part, { rotY: { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing], move: [x, y, z] });
}

function image(material, rect, atlasW, atlasH, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / atlasW, (v + rh) / atlasH, (u + rw) / atlasW, (v + rh) / atlasH,
    (u + rw) / atlasW, v / atlasH, u / atlasW, v / atlasH];
  return part;
}

function label(cell, x, y, z, w, h, facing = '+z') {
  return image(M.label, [(cell % 4) * 64 + 3, Math.floor(cell / 4) * 64 + 3, 58, 58], 256, 128, x, y, z, w, h, facing);
}

function lamp(x, y, z, facing = '+z') {
  oriented(x, y, z, facing, () => {
    box(M.roofEdge, 0, 0.025, 0.022, 0.11, 0.23, 0.044);
    box(M.brass, 0, 0.07, 0.083, 0.04, 0.04, 0.15);
    roundedBox(M.light, 0, -0.025, 0.112, 0.14, 0.18, 0.11, 0.018, { res: 2, seg: 1 });
    box(M.roofEdge, 0, 0.09, 0.112, 0.18, 0.045, 0.15);
    box(M.roofEdge, 0, -0.13, 0.112, 0.17, 0.035, 0.14);
  });
}

function entrance(row, porch, expanded, conference) {
  const x = row.entrance.x, z = row.entrance.z;
  // The front of the real door leaf is exactly on the catalog entrance plane.
  // Jamb returns connect it to the original porch wall, 20 cm farther in.
  box(M.accent, x, 0.88, z - 0.060, 0.72, 1.40, 0.12);
  for (const s of [-1, 1]) box(M.trim, x + s * 0.40, 0.94, z - 0.09, 0.08, 1.52, 0.22);
  box(M.trim, x, 1.66, z - 0.09, 0.88, 0.08, 0.22);
  for (const s of [-1, 1]) {
    decal(M.glass, x + s * 0.17, 1.28, z + 0.005, 0.27, 0.38, '+z');
    box(M.brass, x + s * 0.216, 0.57, z + 0.012, 0.018, 0.56, 0.018);
    box(M.brass, x + s * 0.27, 0.98, z + 0.032, 0.024, 0.035, 0.064);
  }
  box(M.trim, x, 0.88, z + 0.013, 0.026, 1.40, 0.024);
  box(M.brass, x, 0.98, z + 0.068, 0.57, 0.032, 0.035);
  box(M.stone, x, 0.045, z + 0.24, 1.12, 0.09, 0.37);
  box(M.trim, x, 0.12, z + 0.115, 0.96, 0.08, 0.24);
  box(M.roofEdge, x, 0.166, z + 0.12, 0.80, 0.012, 0.16);
  label(conference ? 5 : 4, x, 0.77, z + 0.014, 0.29, 0.12);
  const plateX = expanded ? x + 0.70 : x - 0.70;
  box(M.trim, plateX, 1.86, porch.max[2] + 0.021, 0.47, 0.25, 0.042);
  label((conference ? 2 : 0) + (expanded ? 1 : 0), plateX, 1.86, porch.max[2] + 0.047, 0.40, 0.18);
  lamp(x + 0.66, 1.72, porch.max[2]);
}

function nameboard(row, originalSign, expanded, conference) {
  const x = row.entrance.x, y = originalSign.center[1], z = originalSign.max[2];
  const w = expanded ? 3.55 : 3.23;
  roundedBox(M.trim, x, y, z - 0.044, w + 0.10, 0.82, 0.105, 0.025, { seg: 1, res: 8 });
  image(M.sign, [3, conference ? 131 : 3, 506, 122], 512, 256, x, y, z + 0.013, w, 0.72);
  // Retain the original mountain-and-sun emblem beside the Korean name.
  const emblemX = x - w * 0.365;
  cylinder(M.accent, emblemX, y, z + 0.023, 0.275, 0.020, { axis: 'z', seg: 12, res: 1 });
  return { emblemX, front: z + 0.037 };
}

function awningStripes(sourceAwning) {
  const [x, y, z] = sourceAwning.center, [w, h, d] = sourceAwning.size;
  const count = Math.floor(w / 0.44);
  for (let i = 0; i < count; i++) {
    const xx = x - w / 2 + (i + 0.5) * w / count;
    box(M.trim, xx, y + h / 2 + 0.003, z, 0.11, 0.006, d - 0.02);
    box(M.trim, xx, y, sourceAwning.max[2] - 0.003, 0.11, h - 0.02, 0.006);
  }
  // Under-canopy brackets meet the porch and the original full-depth awning.
  for (const s of [-1, 1]) {
    const xx = x + s * (w / 2 - 0.22);
    box(M.accent, xx, y - 0.20, sourceAwning.min[2] + 0.055, 0.055, 0.38, 0.10);
    box(M.accent, xx, y - h / 2 - 0.025, z - 0.06, 0.055, 0.05, d - 0.16);
  }
}

function poster(x, y, z, conference, facing = '+z', width = 0.68, height = 1.28) {
  oriented(x, y, z, facing, () => {
    box(M.wood, 0, 0, 0.026, width + 0.10, height + 0.10, 0.052);
    image(M.poster, [conference ? 131 : 3, 3, 122, 250], 256, 256, 0, 0, 0.058, width, height);
    box(M.roofEdge, 0, height / 2 + 0.071, 0.045, width + 0.19, 0.06, 0.13);
  });
}

function plant(x, z, scale = 1) {
  const h = 0.31 * scale, r = 0.18 * scale;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 9, res: 1 });
  cylinder(M.pot, x, h - 0.017, z, r + 0.022 * scale, 0.045 * scale, { seg: 9, res: 1 });
  cylinder(M.dark, x, h + 0.005, z, r * 0.87, 0.014, { seg: 8, res: 1 });
  box(M.lightLeaf, x, h + 0.085 * scale, z, 0.16 * scale, 0.17 * scale, 0.16 * scale);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.39996, dx = Math.cos(a) * 0.09 * scale, dz = Math.sin(a) * 0.09 * scale;
    const p = roundedBox(i % 2 ? M.leaf : M.lightLeaf, x + dx, h + (0.16 + i * 0.015) * scale, z + dz,
      0.105 * scale, (0.27 + i * 0.035) * scale, 0.095 * scale, 0.025 * scale, { res: 1, seg: 1 });
    transform(p, { rotZ: Math.cos(a) * 20, about: [x + dx, h, z + dz] });
  }
}

function bench(x, z, width = 1.48) {
  for (const s of [-1, 1]) {
    box(M.roofEdge, x + s * width * 0.35, 0.225, z, 0.07, 0.45, 0.37);
    box(M.roofEdge, x + s * width * 0.35, 0.66, z - 0.16, 0.055, 0.49, 0.055);
    box(M.roofEdge, x + s * width * 0.35, 0.56, z, 0.055, 0.055, 0.43);
  }
  for (let i = 0; i < 3; i++) {
    roundedBox(M.wood, x, 0.46, z - 0.15 + i * 0.14, width, 0.065, 0.115, 0.011, { seg: 1, res: 3 });
    box(M.wood, x, 0.64 + i * 0.12, z - 0.17, width, 0.09, 0.045);
  }
}

function bins(x, z) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.34;
    roundedBox(i ? M.canopy : M.accent, xx, 0.26, z, 0.28, 0.52, 0.30, 0.024, { seg: 1, res: 2 });
    box(M.trim, xx, 0.54, z, 0.32, 0.055, 0.33);
    box(M.dark, xx, 0.43, z + 0.153, 0.16, 0.05, 0.012);
    label(7, xx, 0.27, z + 0.153, 0.20, 0.14);
  }
}

function aircon(x, z) {
  oriented(x, 1.05, z, '+x', () => {
    for (const s of [-1, 1]) {
      box(M.roofEdge, s * 0.28, -0.295, 0.067, 0.045, 0.045, 0.134);
      box(M.roofEdge, s * 0.28, -0.23, 0.02, 0.045, 0.17, 0.04);
    }
    roundedBox(M.trim, 0, 0, 0.073, 0.83, 0.52, 0.146, 0.022, { seg: 1, res: 2 });
    cylinder(M.dark, -0.14, 0, 0.150, 0.174, 0.012, { axis: 'z', seg: 12, res: 1 });
    for (let i = -2; i <= 2; i++) box(M.metal, -0.14 + i * 0.058, 0, 0.163, 0.016, 0.28, 0.014);
    cylinder(M.metal, -0.14, 0, 0.176, 0.043, 0.012, { axis: 'z', seg: 8, res: 1 });
    for (let i = 0; i < 4; i++) box(M.roofEdge, 0.24, -0.12 + i * 0.075, 0.154, 0.16, 0.014, 0.014);
    box(M.trim, 0.45, 0.12, 0.035, 0.08, 0.06, 0.07);
  });
}

function rearDetails(main, row, expanded, conference) {
  const first = allParts().length;
  const back = main.min[2], x = expanded ? 1.75 : 0.9, z = back;
  oriented(x, 0, z, '-z', () => {
    box(M.accent, 0, 1.04, 0.035, 0.78, 1.78, 0.07);
    for (const s of [-1, 1]) box(M.trim, s * 0.43, 1.06, 0.037, 0.08, 1.86, 0.074);
    box(M.trim, 0, 1.99, 0.037, 0.94, 0.08, 0.074);
    decal(M.glass, 0, 1.50, 0.075, 0.57, 0.39, '+z');
    box(M.brass, 0.27, 0.99, 0.10, 0.028, 0.24, 0.045);
    box(M.brass, 0.24, 1.08, 0.085, 0.08, 0.025, 0.06);
    box(M.stone, 0, 0.035, 0.088, 1.08, 0.07, 0.176);
    box(M.trim, 0, 0.105, 0.050, 0.92, 0.07, 0.10);
    label(6, 0, 1.12, 0.075, 0.39, 0.14);
  });
  lamp(x - 0.72, 1.82, back, '-z');
  for (const xx of [main.min[0] + 0.22, main.max[0] - 0.22]) {
    const top = main.max[1] - 0.10;
    cylinder(M.roofEdge, xx, (top + 0.15) / 2, back - 0.065, 0.029, top - 0.15, { seg: 8, res: 10 });
    for (const y of [0.48, 1.70, top - 0.25]) box(M.metal, xx, y, back - 0.043, 0.09, 0.035, 0.086);
    cylinder(M.roofEdge, xx, 0.16, back - 0.092, 0.032, 0.10, { axis: 'z', seg: 8, res: 1 });
  }
  box(M.roofEdge, main.center[0], main.max[1] - 0.035, back - 0.027, main.size[0] - 0.2, 0.065, 0.054);
  poster(-1.30, 1.62, back, conference, '-z', 0.54, 1.03);
  const ventX = main.min[0] + 1.35;
  oriented(ventX, 2.45, back, '-z', () => {
    box(M.metal, 0, 0, 0.025, 0.71, 0.36, 0.05);
    for (let i = 0; i < 4; i++) box(M.roofEdge, 0, -0.12 + i * 0.08, 0.055, 0.58, 0.024, 0.018);
  });
  // B has a 15 cm rear overhang; fit the service steps and lamp beneath it.
  if (expanded) for (const part of allParts().slice(first)) {
    for (let i = 2; i < part.positions.length; i += 3) part.positions[i] = back + (part.positions[i] - back) * 0.74;
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = part.normals.slice(i, i + 3); n[2] /= 0.74;
      const length = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    transform(part, {});
  }
}

function windowLife(components, row) {
  for (const c of components.filter((c) => c.sourceMaterial === 2 && c.color[0] > 0.3 && c.color[0] < 0.4 && c.max[1] < 3)) {
    const side = c.size[0] < c.size[2], facing = side ? '+x' : '+z';
    const width = side ? c.size[2] : c.size[0], h = c.size[1];
    const x = side ? c.max[0] : c.center[0], z = side ? c.center[2] : c.max[2];
    oriented(x, c.center[1], z, facing, () => {
      // Small physical curtains and display books sit behind the retained opaque pane.
      for (const s of [-1, 1]) box(M.trim, s * (width / 2 - 0.035), 0, -0.030, 0.055, h - 0.03, 0.022);
      box(M.wood, 0, -h / 2 + 0.075, -0.09, width * 0.76, 0.05, 0.12);
      for (let i = 0; i < 3; i++) box([M.sky, M.pink, M.light][i], -0.13 + i * 0.12, -h / 2 + 0.19, -0.09,
        0.075, 0.18 + i * 0.035, 0.06);
    });
  }
}

function windowBoxes(components) {
  const sideWindows = components.filter((c) => c.sourceMaterial === 2 && c.color[0] > 0.3 && c.color[0] < 0.4 &&
    c.max[1] < 3 && c.size[0] < c.size[2]).sort((a, b) => a.center[2] - b.center[2]);
  for (const c of [sideWindows[0], sideWindows.at(-1)]) {
    const width = c.size[2] * 0.71, y = c.min[1] - 0.17;
    oriented(c.min[0] - 0.069, y, c.center[2], '+x', () => {
      for (const s of [-1, 1]) {
        box(M.roofEdge, s * width * 0.34, -0.12, 0.067, 0.035, 0.035, 0.134);
        box(M.roofEdge, s * width * 0.34, -0.04, 0.019, 0.035, 0.18, 0.038);
      }
      box(M.pot, 0, 0, 0.080, width, 0.17, 0.15);
      box(M.trim, 0, 0.074, 0.080, width + 0.035, 0.035, 0.17);
      box(M.dark, 0, 0.095, 0.080, width - 0.045, 0.012, 0.12);
      for (let i = -1; i <= 1; i++) {
        const x = i * width * 0.31;
        box(M.lightLeaf, x, 0.175, 0.08, 0.020, 0.16, 0.020);
        box(M.leaf, x - 0.035, 0.17, 0.08, 0.10, 0.08, 0.07);
        cylinder(i ? M.pink : M.light, x, 0.27, 0.095, 0.049, 0.038, { axis: 'z', seg: 7, res: 1 });
      }
    });
  }
}

function roleFixture(main, expanded, conference) {
  const x = expanded ? 1.60 : -2.80, z = main.max[2] + 0.17;
  if (conference) {
    // Three real shelves of information booklets, clear of the door and bench.
    box(M.wood, x, 0.54, z - 0.095, 0.58, 1.08, 0.055);
    for (const s of [-1, 1]) box(M.roofEdge, x + s * 0.24, 0.035, z, 0.07, 0.07, 0.29);
    for (let j = 0; j < 3; j++) {
      const y = 0.24 + j * 0.255;
      box(M.wood, x, y, z, 0.59, 0.045, 0.24);
      for (let i = -1; i <= 1; i++) {
        box([M.sky, M.trim, M.pink][i + 1], x + i * 0.16, y + 0.11, z + 0.015, 0.13, 0.18, 0.025);
        box(M.brass, x + i * 0.16, y + 0.17, z + 0.030, 0.09, 0.014, 0.008);
      }
      box(M.accent, x, y + 0.035, z + 0.12, 0.59, 0.06, 0.035);
    }
    label(5, x, 1.015, z - 0.062, 0.46, 0.11);
  } else {
    // A miniature design exhibit makes the exhibition entrance recognisable.
    box(M.accent, x, 0.35, z, 0.57, 0.70, 0.28);
    box(M.wood, x, 0.725, z, 0.65, 0.05, 0.34);
    label(4, x, 0.45, z + 0.146, 0.43, 0.17);
    for (let i = -1; i <= 1; i++) {
      const h = i === 0 ? 0.28 : 0.18;
      box([M.sky, M.pink, M.light][i + 1], x + i * 0.18, 0.75 + h / 2, z, 0.14, h, 0.15);
      box(M.trim, x + i * 0.18, 0.75 + h + 0.017, z, 0.17, 0.034, 0.18);
      box(M.glass, x + i * 0.18, 0.75 + h * 0.62, z + 0.079, 0.075, 0.06, 0.008);
    }
  }
}

function roofUtilities(main, roofParts, expanded) {
  const x = main.max[0] - 0.73, z = main.min[2] + 1.02, r = expanded ? 0.25 : 0.29;
  const points = [[x - r * 0.65, z - r * 0.65], [x + r * 0.65, z - r * 0.65],
    [x - r * 0.65, z + r * 0.65], [x + r * 0.65, z + r * 0.65]];
  const ys = points.map(([x, z]) => heightAt(roofParts, x, z)), floor = Math.max(...ys) + 0.055;
  for (let i = 0; i < points.length; i++) {
    const [xx, zz] = points[i];
    box(M.roofEdge, xx, (ys[i] + floor) / 2, zz, 0.055, floor - ys[i] + 0.006, 0.055);
  }
  box(M.roofEdge, x, floor, z, r * 1.8, 0.045, r * 1.8);
  const h = expanded ? 0.32 : 0.46;
  cylinder(M.metal, x, floor + 0.023 + h / 2, z, r, h, { seg: 12, res: 1 });
  for (const y of [floor + 0.07, floor + h - 0.025]) cylinder(M.roofEdge, x, y, z, r + 0.008, 0.024, { seg: 12, res: 1 });
  cylinder(M.trim, x, floor + h + 0.042, z, r + 0.022, 0.038, { seg: 12, res: 1 });
  cylinder(M.roofEdge, x, floor + h + 0.073, z, 0.075, 0.025, { seg: 8, res: 1 });
  const vx = main.min[0] + 0.62, vz = main.min[2] + 0.90, vy = heightAt(roofParts, vx, vz);
  cylinder(M.roofEdge, vx, vy + 0.115, vz, 0.12, 0.26, { seg: 8, res: 1 });
  cylinder(M.dark, vx, vy + 0.26, vz, 0.13, 0.04, { seg: 8, res: 1 });
  cylinder(M.metal, vx, vy + 0.31, vz, 0.18, 0.045, { seg: 8, res: 1 });
}

function streetDetails(row, main, porch, expanded, conference) {
  const hz = row.d / 2, left = main.min[0], right = main.max[0];
  const benchX = expanded ? 2.77 : 2.76, benchZ = main.max[2] + 0.50;
  bench(benchX, benchZ);
  plant(expanded ? left + 0.15 : -2.63, hz - 0.36, 0.93);
  plant(expanded ? 1.67 : 2.0, hz - 0.38, 0.78);
  bins(expanded ? right - 0.64 : left + 0.28, main.max[2] + 0.47);
  poster(expanded ? 2.79 : 2.82, 1.82, main.max[2], conference);
  if (!expanded) poster(-2.82, 1.84, main.max[2], !conference, '+z', 0.59, 1.15);
  // A compact freestanding registration easel stays within the original footprint.
  const x = expanded ? 3.29 : -2.80, z = hz - 0.25;
  for (const s of [-1, 1]) {
    box(M.wood, x + s * 0.25, 0.48, z, 0.05, 0.96, 0.05);
    box(M.wood, x + s * 0.25, 0.15, z - 0.10, 0.05, 0.30, 0.25);
  }
  box(M.accent, x, 0.75, z + 0.02, 0.60, 0.58, 0.06);
  label(conference ? 5 : 4, x, 0.84, z + 0.055, 0.48, 0.22);
  for (let i = 0; i < 3; i++) box(M.trim, x, 0.65 - i * 0.065, z + 0.055, 0.40 - i * 0.05, 0.014, 0.012);
  aircon(main.max[0], main.center[2] - 0.10);
  // A second slim gutter follows the exposed right eave and joins the downpipe.
  box(M.roofEdge, main.max[0] + 0.025, main.max[1] - 0.045, main.center[2], 0.055, 0.065, main.size[2]);
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short), conference = /-03-/.test(row.short);
  const components = sourceComponents(row);
  const main = components.find((c) => c.sourceMaterial === 0 && c.color[0] > 0.8 && c.color[0] < 0.9 && c.size[1] > 3);
  const porch = components.find((c) => c.sourceMaterial === 0 && c.color[0] > 0.9 && c.size[0] > 3 && c.size[1] > 2 && c.max[1] < 3);
  const originalSign = components.find((c) => c.sourceMaterial === 1 && c.color[0] > 0.13 && c.color[0] < 0.15 && c.min[1] > 2.3);
  const awning = components.find((c) => c.sourceMaterial === 1 && c.color[0] > 0.28 && c.color[0] < 0.3);
  if (!main || !porch || !originalSign || !awning) throw Error('bld138 missing measured hall component');
  const roofParts = [], emblems = [];
  for (const c of components) {
    const v = c.color[0], sm = c.sourceMaterial;
    const outerDoor = Math.abs(c.center[0] - row.entrance.x) < 0.45 && c.min[1] >= 0.17 && c.max[1] <= 1.71 &&
      c.min[2] > row.entrance.z - 0.24 && c.max[2] < row.entrance.z + 0.12 && c.size[0] < 0.95;
    if (outerDoor || c === originalSign) continue;
    let mat;
    if (sm === 0) mat = v < 0.7 ? M.stone : v < 0.9 ? M.wall : (c === porch || c.size[1] > 1.45 ? M.porch : M.trim);
    else if (sm === 1) mat = v < 0.13 ? (c.min[1] > 3.4 ? M.roof : M.roofEdge) : v < 0.15 ? M.accent :
      v < 0.3 ? M.canopy : M.brass;
    else mat = v > 0.9 ? M.trim : v > 0.6 ? M.brass : M.glass;
    const part = addSource(c, mat);
    // The source's narrow darker roof strips originally lie on the main skin.
    // Lift them along the face normal to prevent coplanar flicker.
    if (sm === 1 && v > 0.117 && v < 0.119 && c.size[1] < 0.3) {
      const n = part.normals.slice(0, 3);
      transform(part, { move: n.map((v) => v * 0.006) });
    }
    if (mat === M.roof && c.size[0] > 2) roofParts.push(part);
    if (sm === 2 && v > 0.6) emblems.push(c);
  }
  const board = nameboard(row, originalSign, expanded, conference);
  for (const c of emblems) {
    const targetZ = board.front + (c.color[0] > 0.9 ? 0 : -0.005);
    transform(c.part, { move: [board.emblemX - row.entrance.x, 0, targetZ - c.min[2]] });
  }
  entrance(row, porch, expanded, conference);
  awningStripes(awning);
  windowLife(components, row);
  windowBoxes(components);
  streetDetails(row, main, porch, expanded, conference);
  roleFixture(main, expanded, conference);
  rearDetails(main, row, expanded, conference);
  roofUtilities(main, roofParts, expanded);
  checkEnvelope(row);
  return { materials: materials(expanded, conference), textures: await bundleArt(), bake: { strength: 0.15 } };
}
