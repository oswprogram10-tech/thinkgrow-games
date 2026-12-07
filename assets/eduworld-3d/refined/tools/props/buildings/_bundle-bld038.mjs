import { box, roundedBox, cylinder, decal, transform, prism, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { factoryTextures, atlasUV, signRegion, labelRegion } from './_bundle-bld038-art.mjs';

// Surveyed from the originals. In particular, the front half remains an open diorama.
const SURVEY = {
  77: { i: 0, cx: -0.015, rear: -3.145, front: 2.855, width: 10, wall: 2.32,
    roofFront: -0.265, roofLow: 2.3, roofHigh: 3.05, rack: [-3.735, -0.4625, 2.17], accent: 'butter' },
  78: { i: 1, cx: -0.015, rear: -3.4364, front: 1.7636, width: 12.2, wall: 2.52,
    roofFront: -0.9404, roofLow: 2.5, roofHigh: 3.25, rack: [-0.015, 1.8789, 2.17], accent: 'lilac' },
  79: { i: 2, cx: 0.01855, rear: -2.645, front: 2.355, width: 9.3, wall: 2.82,
    roofFront: -0.245, accent: 'peach' },
  80: { i: 3, cx: 0, rear: -3.045, front: 2.755, width: 8.6, wall: 2.42,
    roofFront: -0.261, accent: 'mint' },
};

const M = {
  wall: 0, inside: 1, trim: 2, roof: 3, frame: 4, glass: 5, floor: 6, wood: 7,
  accent: 8, dark: 9, brass: 10, steel: 11, clay: 12, leaf: 13, paper: 14,
  sign: 15, tile: 16, blush: 17, sky: 18, lilac: 19, teal: 20,
};
const linear = (rgb) => [...rgb.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const paint = (name, key) => ({ name, color: linear(PALETTE[key]) });
const small = { seg: 1, res: 10 };
const cyl = { seg: 10, res: 10 };

function materials(c) {
  return [
    paint('Flat cream rendered masonry', 'cream'), paint('Light interior plaster', 'ivory'),
    paint('Ivory frames and cut edges', 'ivory'), paint('Teal factory roof', 'teal'),
    paint('Painted teal steel', 'teal'),
    // The originals have opaque, untextured green glass and no metallic materials.
    { name: 'Original clean flat green glazing', color: [0.347, 0.624, 0.558, 1] },
    paint('Sand concrete plinths', 'sand'), { name: 'Shared birch grain', texture: 1 },
    paint('Factory identity paint', c.accent), paint('Charcoal rubber and recesses', 'charcoal'),
    paint('Brass fittings and yarn cores', 'brass'), paint('Matte steel', 'steel'),
    paint('Terracotta pots', 'clay'), paint('Sage foliage', 'sage'), paint('Cotton and paper', 'white'),
    { name: 'Shared Korean factory sign atlas', texture: 0 }, { name: 'Shared tiled work floor', texture: 2 },
    paint('Blush textiles', 'blush'), paint('Sky textiles', 'sky'), paint('Lilac textiles', 'lilac'),
    paint('Mint textiles', 'mint'),
  ];
}

function boundsBox(mat, x0, y0, z0, x1, y1, z1, options) {
  return box(mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, options);
}

function label(index, x, y, z, w, h, facing = '+z') {
  return atlasUV(decal(M.sign, x, y, z, w, h, facing), labelRegion(index));
}

function beam(mat, a, b, width, depth = width) {
  const mid = a.map((v, k) => (v + b[k]) / 2), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, width, length, depth);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI });
  return transform(p, { move: mid });
}

function plant(x, z, ground = 0.12, scale = 1) {
  cylinder(M.clay, x, ground + 0.15 * scale, z, 0.18 * scale, 0.3 * scale, cyl);
  cylinder(M.floor, x, ground + 0.304 * scale, z, 0.16 * scale, 0.012 * scale, cyl);
  cylinder(M.leaf, x, ground + 0.50 * scale, z, 0.028 * scale, 0.4 * scale, { ...cyl, seg: 6 });
  for (let j = 0; j < 5; j++) {
    const a = j * Math.PI * 2 / 5;
    const p = roundedBox(j % 2 ? M.leaf : M.teal, x, ground + (0.45 + j * 0.045) * scale, z,
      0.14 * scale, 0.09 * scale, 0.36 * scale, 0.04 * scale, small);
    transform(p, { rotY: a * 180 / Math.PI, rotX: -25, about: [x, ground + (0.45 + j * 0.045) * scale, z],
      move: [Math.sin(a) * 0.10 * scale, 0, Math.cos(a) * 0.10 * scale] });
  }
}

function bench(x, z, ground = 0.12, width = 1.45) {
  for (const side of [-1, 1]) {
    box(M.frame, x + side * (width / 2 - 0.15), ground + 0.2, z, 0.09, 0.4, 0.43);
    box(M.frame, x + side * (width / 2 - 0.15), ground + 0.56, z - 0.18, 0.065, 0.65, 0.065);
  }
  for (let j = 0; j < 3; j++) box(M.wood, x, ground + 0.435, z + (j - 1) * 0.14, width, 0.07, 0.12);
  for (let j = 0; j < 2; j++) box(M.wood, x, ground + 0.68 + j * 0.15, z - 0.185, width, 0.12, 0.055);
}

function bin(x, z, ground = 0.12) {
  roundedBox(M.frame, x, ground + 0.24, z, 0.34, 0.48, 0.32, 0.025, small);
  box(M.dark, x, ground + 0.48, z, 0.30, 0.025, 0.28);
  box(M.trim, x, ground + 0.51, z - 0.04, 0.36, 0.045, 0.26);
  box(M.paper, x, ground + 0.26, z + 0.164, 0.13, 0.14, 0.008);
}

function rearWindow(c, x, y, row) {
  const z = c.rear - 0.015;
  // Separate frame pieces, rather than a coplanar box over a glass surface.
  box(M.glass, x, y, z, 0.7, 0.60, 0.018);
  for (const sx of [-1, 1]) box(M.trim, x + sx * 0.3825, y, z - 0.018, 0.065, 0.73, 0.06);
  for (const sy of [-1, 1]) box(M.trim, x, y + sy * 0.3325, z - 0.018, 0.70, 0.065, 0.06);
  box(M.trim, x, y, z - 0.035, 0.035, 0.60, 0.024);
  box(M.trim, x, y - 0.05, z - 0.037, 0.70, 0.035, 0.024);
  // Each sill bridges all the way to the wall, and reaches the catalog's rear edge.
  boundsBox(M.trim, x - 0.46, y - 0.405, -row.d / 2, x + 0.46, y - 0.335, c.rear + 0.04);
  box(M.frame, x, y + 0.37, c.rear - 0.017, 0.86, 0.045, 0.05);
}

function sideWindow(c, z, y) {
  const x = c.cx + c.width / 2 + 0.004;
  box(M.glass, x, y, z, 0.014, 0.67, 0.88);
  for (const sz of [-1, 1]) box(M.trim, x + 0.006, y, z + sz * 0.472, 0.025, 0.79, 0.064);
  for (const sy of [-1, 1]) box(M.trim, x + 0.006, y + sy * 0.367, z, 0.025, 0.055, 0.88);
  box(M.trim, x + 0.012, y, z, 0.025, 0.67, 0.035);
}

function shell(c, row) {
  const x0 = c.cx - c.width / 2, x1 = c.cx + c.width / 2, depth = c.front - c.rear;
  boundsBox(M.floor, x0, 0, c.rear, x1, 0.12, c.front);
  box(M.tile, c.cx, 0.124, (c.front + c.rear) / 2, c.width - 0.36, 0.008, depth - 0.36, { uv: 2.4 });
  boundsBox(M.wall, x0, 0.12, c.rear, x1, c.wall, c.rear + 0.18);
  boundsBox(M.inside, x0 + 0.18, 0.2, c.rear + 0.18, x1 - 0.18, c.wall - 0.04, c.rear + 0.186);
  for (const sx of [-1, 1]) {
    const x = sx < 0 ? x0 : x1 - 0.18;
    boundsBox(M.wall, x, 0.12, c.rear + 0.18, x + 0.18, c.wall, c.front);
    box(M.trim, x + 0.09, c.wall - 0.025, (c.rear + c.front) / 2, 0.18, 0.05, depth);
    box(M.accent, x + 0.09, 0.32, c.front + 0.004, 0.18, 0.4, 0.008);
    box(M.accent, x + (sx < 0 ? 0.184 : -0.004), 0.31, (c.rear + c.front) / 2,
      0.008, 0.36, depth - 0.36);
  }
  box(M.accent, c.cx, 0.31, c.rear - 0.004, c.width, 0.36, 0.008);
  const spacing = c.width * 0.23, wy = c.wall * 0.55 + 0.299;
  for (const n of [-1, 0, 1]) rearWindow(c, c.cx + n * spacing, wy, row);
  for (const z of [c.front - 1.15, c.front - 2.75]) sideWindow(c, z, c.wall * 0.59);
  // Rear downpipes remain within the original sill projection.
  for (const x of [x0 + 0.28, x1 - 0.28]) {
    cylinder(M.frame, x, (c.wall + 0.12) / 2, c.rear - 0.072, 0.032, c.wall - 0.12, { ...cyl, seg: 8 });
    for (const y of [0.5, c.wall - 0.3]) box(M.steel, x, y, c.rear - 0.035, 0.10, 0.045, 0.07);
  }
  // A bracketed AC on the rear wall; casing and brackets touch the masonry.
  const ax = x1 - 1.27, az = c.rear - 0.085;
  roundedBox(M.trim, ax, 0.84, az, 0.72, 0.48, 0.17, 0.035, small);
  cylinder(M.steel, ax - 0.10, 0.84, az - 0.091, 0.17, 0.018, { ...cyl, axis: 'z', seg: 12 });
  for (let j = 0; j < 5; j++) box(M.frame, ax - 0.10, 0.72 + j * 0.06, az - 0.105, 0.29, 0.012, 0.012);
  for (const sx of [-1, 1]) box(M.steel, ax + sx * 0.26, 0.57, c.rear - 0.065, 0.05, 0.08, 0.13);
  cylinder(M.trim, ax + 0.43, 0.74, c.rear - 0.046, 0.023, 0.85, { ...cyl, seg: 6 });
}

function entrance(c, row) {
  const e = row.entrance, x = e.x;
  // The surveyed originals put the door 0.44 m behind the approach port. The port is
  // 75 mm beyond the landing edge; preserving this clearance also preserves the exact envelope.
  const z = e.z - 0.44, back = z - 0.15;
  box(M.floor, x, 0.0225, e.z - 0.35, 1.50, 0.045, 0.55);
  for (const sx of [-1, 1]) box(M.trim, x + sx * 0.465, 0.81, back + 0.04, 0.08, 1.62, 0.12);
  box(M.trim, x, 1.58, back + 0.04, 1.01, 0.08, 0.12);
  box(M.frame, x, 0.755, z - 0.035, 0.85, 1.42, 0.07);
  for (const sx of [-1, 1]) box(M.glass, x + sx * 0.205, 0.92, z + 0.003, 0.33, 0.98, 0.012);
  box(M.trim, x, 0.92, z + 0.018, 0.036, 1.05, 0.025);
  box(M.brass, x + 0.27, 0.76, z + 0.048, 0.035, 0.30, 0.035);
  label(0, x - 0.17, 1.13, z + 0.012, 0.29, 0.08);
  roundedBox(M.roof, x, 1.75, z + 0.04, 1.35, 0.10, 0.50, 0.02, small);
  for (let j = 0; j < 6; j++) box(M.trim, x - 0.54 + j * 0.216, 1.806, z + 0.04, 0.085, 0.012, 0.48);
  for (const sx of [-1, 1]) beam(M.frame, [x + sx * 0.46, 1.44, back + 0.1], [x + sx * 0.46, 1.70, z + 0.24], 0.035);
  box(M.frame, x, 2.015, z - 0.12, 2.70, 0.45, 0.07);
  atlasUV(decal(M.sign, x, 2.015, z - 0.081, 2.62, 0.38, '+z'), signRegion(c.i));
  box(M.frame, x, 1.65, z - 0.105, 0.15, 0.08, 0.13);
  box(M.paper, x, 1.626, z - 0.03, 0.12, 0.04, 0.08);
  // Number plate has its own little mounting tongue on the original door jamb.
  box(M.frame, x + 0.55, 1.35, back + 0.04, 0.2, 0.14, 0.08);
  label(4 + c.i, x + 0.55, 1.35, back + 0.085, 0.19, 0.10);
}

function slopedSheet(material, left, right, rear, front, low, high) {
  const t = 0.045;
  const vertices = [[left, low, rear], [right, high, rear], [right, high, front], [left, low, front],
    [left, low - t, rear], [right, high - t, rear], [right, high - t, front], [left, low - t, front]];
  const P = [], N = [], U = [], I = [];
  for (const face of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]]) {
    const [a, b, d] = face.map((i) => vertices[i]);
    const ab = b.map((v, k) => v - a[k]), ad = d.map((v, k) => v - a[k]);
    const normal = [ab[1] * ad[2] - ab[2] * ad[1], ab[2] * ad[0] - ab[0] * ad[2], ab[0] * ad[1] - ab[1] * ad[0]];
    const length = Math.hypot(...normal), base = P.length / 3;
    for (const i of face) { P.push(...vertices[i]); N.push(...normal.map((v) => v / length)); U.push(vertices[i][0], vertices[i][2]); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [left, low - t, rear], max: [right, high, front] } };
  allParts().push(part);
}

function sawRoof(c) {
  const tooth = c.width / 4, depth = c.roofFront - c.rear, rise = c.roofHigh - c.roofLow;
  const angle = Math.atan2(rise, tooth) * 180 / Math.PI;
  for (let j = 0; j < 4; j++) {
    const left = c.cx - c.width / 2 + j * tooth, right = left + tooth;
    // Thin slopes are capped at the original elevation, with all thickness below them.
    slopedSheet(M.roof, left, right, c.rear, c.roofFront, c.roofLow, c.roofHigh);
    boundsBox(M.glass, right - 0.03, c.roofLow, c.rear, right + 0.03, c.roofHigh, c.roofFront);
    for (const y of [c.roofLow + 0.025, c.roofHigh - 0.025])
      box(M.trim, right + 0.004, y, (c.rear + c.roofFront) / 2, 0.045, 0.05, depth);
    for (let k = 1; k < 4; k++) box(M.trim, right + 0.004, (c.roofLow + c.roofHigh) / 2,
      c.rear + depth * k / 4, 0.045, rise - 0.08, 0.036);
    // Subtle raised standing seams on the steel slopes.
    for (let k = 1; k <= 3; k++) {
      const q = box(M.frame, 0, 0, 0, Math.hypot(tooth, rise) - 0.12, 0.014, 0.016);
      transform(q, { rotZ: angle, move: [(left + right) / 2, (c.roofLow + c.roofHigh) / 2 + 0.004,
        c.rear + depth * k / 4] });
    }
  }
}

function pitchedRoof(c, row) {
  const cx = 0.01855, cz = -1.445, width = 9.48;
  const roof = prism(M.roof, M.roof, cx, 2.82, cz, width, 2.4, 0.65, { slab: 0.045, res: 10, ridge: 'x' });
  // The kit pads zero-width triangle bounds by 1 mm. These solid gable ends use the
  // actual surveyed edge, so the build's size line agrees with the GLB's coordinates.
  for (const p of roof) if (p.positions.length === 9) {
    p.box.min[0] = p.box.max[0] = p.positions[0];
  }
  for (const z of [-2.645, -0.245]) box(M.roof, cx, 2.77, z, width, 0.12, 0.09);
  roundedBox(M.roof, cx, row.h - 0.04165, cz, width, 0.0833, 0.10, 0.022, small);
  for (let j = 1; j < 10; j++) {
    const x = cx - width / 2 + width * j / 10;
    for (const side of [-1, 1]) beam(M.frame, [x, 2.825, cz + side * 1.2], [x, 3.475, cz], 0.018);
  }
}

function skylightRoof(c) {
  box(M.roof, 0, 2.495, -1.653, 8.78, 0.15, 2.784);
  // Preserve the raised rectangular mint clerestory and broad ivory cap.
  box(M.glass, 0, 2.795, -1.653, 3.87, 0.45, 2.088);
  box(M.trim, 0, 3.08, -1.653, 4.30, 0.12, 2.3664);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(M.trim, sx * 1.918, 2.795, -1.653 + sz * 1.027, 0.034, 0.45, 0.034);
  for (const x of [-1.16, -0.39, 0.39, 1.16])
    box(M.trim, x, 2.795, -0.600, 0.035, 0.45, 0.025);
  for (let j = 0; j < 7; j++) box(M.frame, -3.8 + j * 1.25, 2.575, -1.653, 0.018, 0.01, 2.70);
}

function roofVent(c) {
  if (c.i === 2) return; // The original boiler flue already supplies the dye factory's roof vent.
  let x, z, y;
  if (c.i < 2) {
    const tooth = c.width / 4, slope = (c.roofHigh - c.roofLow) / tooth;
    x = c.cx - c.width / 2 + tooth + 0.48;
    z = c.rear + 0.62;
    y = c.roofLow + slope * 0.48;
    slopedSheet(M.steel, x - 0.14, x + 0.14, z - 0.14, z + 0.14,
      y - slope * 0.14 + 0.008, y + slope * 0.14 + 0.008);
  } else {
    x = 3.12; z = -2.32; y = 2.57;
    box(M.steel, x, y + 0.013, z, 0.28, 0.026, 0.28);
  }
  cylinder(M.steel, x, y + 0.13, z, 0.085, 0.22, { ...cyl, seg: 8 });
  cylinder(M.trim, x, y + 0.25, z, 0.12, 0.04, { ...cyl, seg: 8 });
}

function carton(x, bottom, z, w = 0.5425, h = 0.527, depth = 0.651, colour = M.brass) {
  box(colour, x, bottom + h / 2, z, w, h, depth);
  box(M.paper, x, bottom + h / 2, z + depth / 2 + 0.004, 0.06, h - 0.03, 0.008);
  box(M.paper, x, bottom + h + 0.004, z, 0.06, 0.008, depth);
  box(M.trim, x + w * 0.2, bottom + h * 0.59, z + depth / 2 + 0.005, w * 0.22, h * 0.18, 0.010);
}

function stockRack(c) {
  const [x, z, width] = c.rack;
  box(M.floor, x, 0.19375, z + 0.5425, 2.48, 0.3875, 2.015);
  for (const sx of [-1, 1]) box(M.frame, x + sx * width / 2, 1.4725, z, 0.1085, 2.17, 0.93);
  for (let level = 0; level < 3; level++) {
    const y = 0.45 + level * 0.875;
    box(M.trim, x, y, z, width, 0.1085, 0.93);
    for (let j = 0; j < 3; j++) carton(x + (j - 1) * 0.60765, y + 0.05425, z, 0.5425, 0.527);
    box(M.frame, x, y - 0.015, z + 0.474, width, 0.045, 0.018);
  }
  label(2, x, 1.34, z + 0.474, 0.58, 0.145);
  box(M.frame, x, 0.50375, z + 1.4725, 1.705, 0.2325, 0.62);
}

function spool(x, y, z, radius = 0.09, height = 0.23, mat = M.paper) {
  cylinder(mat, x, y + height / 2, z, radius, height, { ...cyl, seg: 8 });
  for (const sy of [0.015, height - 0.015]) cylinder(M.wood, x, y + sy, z, radius + 0.025, 0.03, { ...cyl, seg: 8 });
  cylinder(M.brass, x, y + height + 0.022, z, radius * 0.24, 0.045, { ...cyl, seg: 8 });
}

function spinning(c) {
  stockRack(c);
  for (let row = 0; row < 2; row++) {
    const x = 0.05 + row * 2.65, z = 0.45;
    for (const sx of [-1, 1]) box(M.frame, x + sx * 0.93, 0.38, z, 0.12, 0.52, 0.72);
    roundedBox(M.accent, x, 0.72, z, 2.20, 0.26, 0.80, 0.04, small);
    box(M.trim, x, 0.88, z, 2.24, 0.06, 0.82);
    for (let j = 0; j < 6; j++) spool(x - 0.83 + j * 0.33, 0.91, z, 0.09, 0.29, j % 2 ? M.paper : M.teal);
    box(M.frame, x, 1.40, z - 0.30, 2.12, 0.045, 0.045);
    for (const sx of [-1, 1]) box(M.frame, x + sx * 1.035, 1.15, z - 0.30, 0.045, 0.52, 0.045);
    for (let j = 0; j < 6; j++) beam(M.paper, [x - 0.83 + j * 0.33, 1.40, z - 0.30],
      [x - 0.83 + j * 0.33, 1.22, z], 0.011);
    label(1, x, 0.745, z + 0.407, 0.48, 0.12);
  }
}

function weaving(c) {
  stockRack(c);
  // Original rail cart on the left, loom with its canopy and cloth table on the right.
  const tx = -4.5534;
  for (const sx of [-1, 1]) box(M.frame, tx + sx * 0.589, 0.29, -0.6414, 0.093, 0.155, 3.72);
  for (let j = 0; j < 7; j++) box(M.wood, tx, 0.17, -2.3464 + j * 0.56833, 1.705, 0.10, 0.155);
  box(M.accent, tx, 0.72, -0.55, 1.15, 0.38, 0.91);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    cylinder(M.dark, tx + sx * 0.58, 0.4725, -0.55 + sz * 0.32, 0.105, 0.075, { ...cyl, seg: 8, axis: 'x' });
  for (let j = 0; j < 3; j++) spool(tx + (j - 1) * 0.32, 0.91, -0.55, 0.12, 0.37, M.paper);
  const x = 4.14525, z = -0.23835;
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(M.frame, x + sx * 1.1625, 1.2225, z + sz * 0.8525, 0.1395, 2.205, 0.1395);
  box(M.trim, x, 2.418, z, 2.5575, 0.186, 1.9375);
  for (const zz of [-1.09085, 0.61415]) cylinder(M.wood, x, 2.10, zz, 0.03875, 2.325, { ...cyl, axis: 'x' });
  for (let j = 0; j < 10; j++) beam(j % 2 ? M.paper : M.accent,
    [3.1377 + j * 0.2239, 2.17, -0.85], [3.1377 + j * 0.2239, 1.09, 0.53], 0.0372, 0.014);
  for (const sx of [-1, 1]) box(M.frame, x + sx * 0.992, 0.59, 0.8466, 0.1395, 0.94, 0.992);
  box(M.frame, x, 1.10, 0.8466, 2.48, 0.186, 0.961);
  for (let j = 0; j < 7; j++) box(j % 2 ? M.trim : M.accent,
    3.07875 + j * 0.35547, 1.23225, 0.8466, 0.155, 0.0465, 0.93);
  box(M.wood, x, 0.83, 0.15, 1.9, 0.06, 0.11);
  label(1, x, 2.423, 0.7354, 0.75, 0.17);
  box(M.floor, 3.401, 0.15, 1.7636, 1.80, 0.30, 0.70);
  bench(3.401, 1.7636, 0.30, 1.64);
}

function dyeing(c) {
  // The large boiler housing and tall flue retain their original silhouettes and placement.
  boundsBox(M.accent, -4.75855, 0.12, -0.8875, -2.12355, 2.17, 0.9725);
  box(M.brass, -3.44105, 1.0385, 0.988, 1.86, 1.395, 0.062);
  box(M.trim, -3.44105, 2.195, 0.0425, 2.635, 0.05, 1.86);
  cylinder(M.trim, -2.66605, 2.79, -0.4225, 0.2015, 1.24, { ...cyl, seg: 12 });
  cylinder(M.steel, -2.66605, 3.39, -0.4225, 0.225, 0.04, { ...cyl, seg: 12 });
  for (const x of [-3.93, -3.40]) {
    cylinder(M.trim, x, 1.39, 1.030, 0.145, 0.025, { ...cyl, axis: 'z', seg: 12 });
    beam(M.dark, [x, 1.39, 1.048], [x + 0.064, 1.47, 1.048], 0.014);
  }
  box(M.dark, -2.87, 0.92, 1.029, 0.20, 0.34, 0.016);
  for (let j = 0; j < 3; j++) box(M.frame, -3.65, 0.66 + j * 0.10, 1.029, 0.88, 0.025, 0.016);
  label(1, -3.48, 1.86, 1.025, 0.7, 0.16);
  // Keep the original textile handling table in front of the boiler.
  for (const sx of [-1, 1]) box(M.frame, -3.44105 + sx * 0.63, 0.60, 1.5925, 0.1395, 0.96, 0.992);
  box(M.frame, -3.44105, 1.10, 1.5925, 1.395, 0.186, 0.961);
  for (let j = 0; j < 7; j++) box(j % 2 ? M.trim : M.blush,
    -4.04 + j * 0.20, 1.23225, 1.5925, 0.155, 0.0465, 0.93);
  for (let j = 0; j < 2; j++) {
    const x = -0.3 + j * 2.12, z = 0.15;
    cylinder(M.steel, x, 0.57, z, 0.52, 0.9, { ...cyl, seg: 12, caps: false });
    cylinder(j ? M.lilac : M.sky, x, 0.985, z, 0.505, 0.025, { ...cyl, seg: 12 });
    cylinder(M.trim, x, 1.025, z, 0.53, 0.045, { ...cyl, seg: 12, caps: false });
    for (const sx of [-1, 1]) box(M.frame, x + sx * 0.54, 0.72, z, 0.08, 0.16, 0.2);
    cylinder(M.frame, x, 0.36, z + 0.57, 0.045, 0.16, { ...cyl, axis: 'z', seg: 8 });
    box(M.accent, x, 0.61, z + 0.52, 0.37, 0.23, 0.025);
  }
  // Pipes are supported from the rear wall and terminate in the processing tanks.
  box(M.frame, 0.76, 1.68, -1.04, 3.18, 0.065, 0.065);
  for (const x of [-0.3, 1.82]) {
    box(M.frame, x, 1.34, -1.04, 0.065, 0.68, 0.065);
    box(M.frame, x, 1.0, -0.68, 0.065, 0.065, 0.72);
    box(M.frame, x, 1.68, -1.75, 0.045, 0.045, 1.40);
  }
}

function sewingMachine(x, z) {
  const y = 1.271;
  roundedBox(M.frame, x, y + 0.05, z, 0.55, 0.10, 0.465, 0.025, small);
  roundedBox(M.frame, x + 0.17, y + 0.32, z, 0.13, 0.54, 0.32, 0.02, small);
  roundedBox(M.frame, x - 0.02, y + 0.55, z, 0.46, 0.14, 0.32, 0.03, small);
  box(M.steel, x - 0.18, y + 0.32, z + 0.04, 0.022, 0.33, 0.022);
  cylinder(M.trim, x + 0.28, y + 0.42, z, 0.12, 0.08, { ...cyl, axis: 'x' });
  cylinder(M.paper, x + 0.1, y + 0.66, z, 0.043, 0.08, { ...cyl, seg: 8 });
  box(M.brass, x - 0.18, y + 0.128, z + 0.04, 0.11, 0.025, 0.11);
}

function garments(c) {
  const stations = [{ x: -1.24, z: 1.421, w: 3.1, machine: -1.7825, spool: -0.775 },
    { x: 2.015, z: 1.731, w: 2.015, machine: 1.4725, spool: 2.48 }];
  for (const [i, s] of stations.entries()) {
    box(M.wood, s.x, 1.18575, s.z, s.w, 0.1395, 1.054);
    for (const sx of [-1, 1]) box(M.frame, s.x + sx * s.w * 0.4, 0.618, s.z, 0.1085, 0.996, 0.837);
    box(i ? M.blush : M.sky, s.machine - 0.08, 1.2615, s.z + 0.15, 0.80, 0.012, 0.64);
    sewingMachine(s.machine, s.z);
    cylinder(M.brass, s.spool, 1.395, s.z, 0.31, 0.248, { ...cyl, seg: 12 });
    cylinder(M.paper, s.spool, 1.523, s.z, 0.265, 0.008, { ...cyl, seg: 12 });
    cylinder(M.wood, s.spool, 1.545, s.z, 0.065, 0.045, { ...cyl, seg: 8 });
    box(M.frame, s.machine, 0.75, s.z - 0.68, 0.45, 0.08, 0.38);
    for (const sx of [-1, 1]) box(M.wood, s.machine + sx * 0.17, 0.43, s.z - 0.68, 0.045, 0.64, 0.28);
    box(M.wood, s.machine, 1.02, s.z - 0.83, 0.45, 0.44, 0.045);
  }
  const x = 1.86, z = -0.439;
  for (const sx of [-1, 1]) box(M.frame, x + sx * 1.24, 1.455, z, 0.1085, 2.67, 0.93);
  for (let level = 0; level < 3; level++) {
    const y = 0.28675 + level * 0.93;
    box(M.trim, x, y, z, 2.48, 0.1085, 0.93);
    for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) {
      const xx = 1.16565 + j * 0.69435, zz = -0.656 + k * 0.217;
      box([M.teal, M.sky, M.lilac][j], xx, y + 0.34875, zz, 0.5115, 0.558, 0.05425);
      if (k === 2) box(M.paper, xx, y + 0.46, zz + 0.033, 0.42, 0.025, 0.01);
    }
  }
  box(M.frame, x, 2.76, z, 2.48, 0.06, 0.93);
  label(3, x, 2.77, z + 0.477, 0.64, 0.14);
  box(M.floor, 2.408, 0.15, 2.755, 1.80, 0.30, 0.70);
  box(M.wood, 2.408, 0.34, 2.755, 1.70, 0.08, 0.61);
}

function roomLife(c, row) {
  // A low inspection desk leaves the open production floor and the machinery visible.
  const x = c.i === 1 ? 1.70 : c.i === 3 ? -2.90 : c.cx + c.width / 2 - 0.88;
  const z = c.i === 1 ? 0 : c.i === 3 ? -0.45 : c.front - 1.05;
  box(M.wood, x, 0.86, z, 1.10, 0.08, 0.64);
  for (const sx of [-1, 1]) box(M.frame, x + sx * 0.43, 0.48, z, 0.06, 0.72, 0.48);
  box(M.dark, x, 1.15, z - 0.12, 0.48, 0.34, 0.045);
  box(M.sky, x, 1.15, z - 0.094, 0.42, 0.27, 0.008);
  box(M.steel, x, 0.94, z - 0.12, 0.055, 0.11, 0.055);
  box(M.steel, x, 0.912, z - 0.10, 0.24, 0.025, 0.16);
  box(M.paper, x + 0.32, 0.916, z + 0.04, 0.23, 0.028, 0.29);
  box(M.accent, x + 0.39, 1.0, z - 0.15, 0.10, 0.17, 0.11);
  // Ceiling battens hang under the existing rear roof rather than across the cut-away.
  for (const xx of [c.cx - c.width * 0.17, c.cx + c.width * 0.17]) {
    const zz = (c.rear + c.roofFront) / 2;
    const y = c.wall - 0.12;
    box(M.steel, xx, y, zz, 1.05, 0.045, 0.13);
    box(M.paper, xx, y - 0.027, zz, 0.92, 0.012, 0.095);
    let underside;
    if (c.i < 2) {
      const tooth = c.width / 4, fraction = ((xx - (c.cx - c.width / 2)) % tooth) / tooth;
      underside = c.roofLow + (c.roofHigh - c.roofLow) * fraction - 0.045;
    } else underside = c.i === 2 ? 3.445 : 2.42;
    const bottom = y + 0.0225;
    box(M.steel, xx, (bottom + underside) / 2, zz, 0.035, underside - bottom, 0.035);
  }
  plant(row.entrance.x + 0.98, row.entrance.z - 0.70, 0.12, 0.85);
  bin(c.cx + c.width / 2 - 0.44, c.front - 0.41);
  if (c.i === 0) bench(1.45, c.front - 0.39, 0.12, 1.5);
  if (c.i === 2) bench(1.55, c.front - 0.43, 0.12, 1.45);
  if (c.i === 3) plant(-0.32, 2.35, 0.12, 0.8);
  // Back-wall clock, switch box, and a fire extinguisher are useful from the open front.
  cylinder(M.trim, c.cx, c.wall - 0.36, c.rear + 0.205, 0.18, 0.025, { ...cyl, axis: 'z', seg: 12 });
  box(M.dark, c.cx, c.wall - 0.31, c.rear + 0.221, 0.013, 0.11, 0.01);
  box(M.dark, c.cx + 0.048, c.wall - 0.36, c.rear + 0.223, 0.10, 0.012, 0.01);
  box(M.steel, c.cx - c.width / 2 + 0.43, 1.14, c.rear + 0.205, 0.25, 0.37, 0.04);
  cylinder(M.clay, c.cx + c.width / 2 - 0.48, 0.43, c.front - 0.89, 0.07, 0.48, cyl);
  box(M.dark, c.cx + c.width / 2 - 0.48, 0.70, c.front - 0.89, 0.12, 0.06, 0.08);
}

export default async function make(row) {
  const n = Number(row.short?.match(/mf-(\d+)/)?.[1] || row.id?.match(/mf-(\d+)/)?.[1]);
  const c = SURVEY[n];
  if (!c) throw new Error('bld038 factory row is not recognised');
  shell(c, row);
  if (n < 79) sawRoof(c);
  else if (n === 79) pitchedRoof(c, row);
  else skylightRoof(c);
  roofVent(c);
  entrance(c, row);
  if (n === 77) spinning(c);
  else if (n === 78) weaving(c);
  else if (n === 79) dyeing(c);
  else garments(c);
  roomLife(c, row);
  return { materials: materials(c), textures: await factoryTextures(), bake: { strength: 0.15 } };
}
