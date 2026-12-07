// Four measured open transport workshops. Dimensions are taken from the supplied
// sources: the missing front, narrow rear roof, roof monitor and machinery remain.
import { allParts, box, roundedBox, cylinder as kitCylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { transportTextures } from './_bundle-bld051-art.mjs';

const SOFT = { seg: 1, res: 10 };
const LOOKS = {
  cable: { index: 0, cx: -0.15965, back: -2.90036, accent: P.teal, trim: P.mint },
  cabin: { index: 1, cx: 0, back: -2.445, accent: P.navy, trim: P.sky },
  switch: { index: 2, cx: -0.23510, back: -2.445, accent: P.teal, trim: P.butter },
  brake: { index: 3, cx: 0.07545, back: -2.90036, accent: P.clay, trim: P.peach },
};

const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const rgb = c => [...c.map(v => v / 255), 1];

function registry(look) {
  const materials = [], m = { materials };
  const add = (key, color, convert = linear) => { m[key] = materials.push({ name: key, color: convert(color) }) - 1; };
  // The original materials have metallicFactor = 0 and opaque, green glazing.
  for (const [key, name, color] of [
    ['wall', 'Original flat warm plaster', [0.863157, 0.775822, 0.603827, 1]],
    ['roof', 'Original blue teal steel and roof', [0.144128, 0.287441, 0.341914, 1]],
    ['glass', 'Original clean opaque green glass', [0.34670, 0.62396, 0.55834, 1]],
    ['ivory', 'Original ivory frames and equipment', [0.94731, 0.87137, 0.70838, 1]],
    ['sleeper', 'Original ochre rail sleepers', [0.61721, 0.40198, 0.16513, 1]],
  ]) m[key] = materials.push({ name, color }) - 1;
  add('inside', P.cream, rgb); add('accent', look.accent); add('trim', look.trim);
  for (const key of ['navy', 'mint', 'butter', 'clay', 'steel', 'charcoal', 'sage', 'sky', 'brass', 'lilac']) add(key, P[key]);
  add('white', P.white, rgb);
  for (const [key, texture] of [['sign', 0], ['labels', 1], ['floor', 2], ['wood', 3]]) m[key] = materials.push({ name: key, texture }) - 1;
  return m;
}

function cylinder(material, x, y, z, radius, length, options = {}) {
  const p = kitCylinder(material, x, y, z, radius, length, { seg: 8, res: 10, ...options });
  // The kit's z-axis swap reverses the winding; fix only this bundle's parts.
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

function pipe(material, a, b, radius = 0.025) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const p = cylinder(material, 0, 0, 0, radius, length);
  transform(p, { rotZ: -Math.atan2(Math.hypot(v[0], v[2]), v[1]) * 180 / Math.PI });
  transform(p, { rotY: -Math.atan2(v[2], v[0]) * 180 / Math.PI });
  return transform(p, { move: a.map((n, k) => (n + b[k]) / 2) });
}

function atlas(material, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const p = decal(material, x, y, z, w, h, facing);
  const u0 = (index % cols + 0.012) / cols, u1 = (index % cols + 0.988) / cols;
  const v0 = (Math.floor(index / cols) + 0.012) / rows, v1 = (Math.floor(index / cols) + 0.988) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function shell(look, m) {
  const { cx, back } = look, front = back + 4.6, roofZ = back + 1.104;
  box(m.floor, cx, 0.06, back + 2.3, 7.2, 0.12, 4.6, { uv: 2 });
  // The side walls retain their 18 cm thickness and full original length.
  for (const s of [-1, 1]) {
    box(m.trim, cx + s * 3.51, 0.285, back + 2.3, 0.18, 0.33, 4.6);
    box(m.wall, cx + s * 3.51, 1.785, back + 2.3, 0.18, 2.67, 4.6, { res: 1.25 });
    decal(m.inside, cx + s * 3.416, 1.785, back + 2.39, 4.40, 2.67, s < 0 ? '+x' : '-x');
  }
  // The rear wall is split around the three source windows; no front wall.
  const rear = (x, y, w, h, mat) => {
    box(mat, x, y, back + 0.09, w, h, 0.18, { res: h > 1 ? 1.25 : 0 });
    if (mat === m.wall) decal(m.inside, x, y, back + 0.184, w, h, '+z');
  };
  rear(cx, 0.285, 7.2, 0.33, m.trim);
  rear(cx, (0.45 + 1.715) / 2, 7.2, 1.265, m.wall);
  rear(cx, (2.315 + 3.12) / 2, 7.2, 0.805, m.wall);
  const edges = [cx - 3.6, cx - 2.006, cx - 1.306, cx - 0.35, cx + 0.35, cx + 1.306, cx + 2.006, cx + 3.6];
  for (let i = 0; i < edges.length; i += 2) rear((edges[i] + edges[i + 1]) / 2, 2.015, edges[i + 1] - edges[i], 0.60, m.wall);

  // This is intentionally only a 2.208 m rear roof strip, never a full roof.
  box(m.roof, cx, 3.195, roofZ, 7.38, 0.15, 2.208);
  box(m.glass, cx, 3.495, roofZ, 3.24, 0.45, 1.656);
  box(m.ivory, cx, 3.78, roofZ, 3.60, 0.12, 1.8768);
  for (const s of [-1, 1]) {
    for (const dx of [-1.59, -0.53, 0.53, 1.59]) box(m.ivory, cx + dx, 3.495, roofZ + s * 0.84, 0.032, 0.45, 0.024);
    box(m.ivory, cx, 3.293, roofZ + s * 0.84, 3.24, 0.035, 0.024);
  }
  const signZ = back + 2.254;
  roundedBox(m.ivory, cx, 2.99, signZ, 4.95, 0.55, 0.092, 0.022, SOFT);
  atlas(m.sign, cx, 2.99, signZ + 0.050, 4.81, 0.47, '+z', look.index, 1, 4);
  for (const dx of [-2.21, 2.21]) {
    box(m.roof, cx + dx, 3.14, signZ - 0.076, 0.065, 0.28, 0.14);
    box(m.navy, cx + dx, 3.30, signZ + 0.012, 0.24, 0.065, 0.20);
    box(m.white, cx + dx, 3.263, signZ + 0.060, 0.19, 0.012, 0.085);
  }
  for (const dx of [-2.65, 2.65]) {
    box(m.roof, cx + dx, 3.087, back + 0.85, 0.90, 0.066, 0.19);
    box(m.white, cx + dx, 3.048, back + 0.85, 0.80, 0.012, 0.14);
    cylinder(m.steel, cx + dx, 3.36, back + 0.65, 0.10, 0.18);
    cylinder(m.ivory, cx + dx, 3.48, back + 0.65, 0.15, 0.06);
  }
  return { front };
}

function windows(look, m) {
  const { cx, back } = look;
  for (const dx of [-1.656, 0, 1.656]) {
    const x = cx + dx, y = 2.015;
    box(m.glass, x, y, back - 0.117, 0.70, 0.60, 0.036);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, y, back - 0.07, 0.065, 0.73, 0.075);
      box(m.ivory, x, y + s * 0.3325, back - 0.07, 0.70, 0.065, 0.075);
    }
    box(m.ivory, x, y, back - 0.143, 0.035, 0.60, 0.024);
    box(m.ivory, x, y - 0.0475, back - 0.143, 0.70, 0.035, 0.024);
    box(m.ivory, x, y - 0.37, back - 0.13, 0.92, 0.07, 0.19);
    // Opaque originals stay clean opaque panes; their room-side sills carry life.
    box(m.glass, x, y, back + 0.191, 0.70, 0.60, 0.014);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, y, back + 0.205, 0.065, 0.73, 0.042);
      box(m.ivory, x, y + s * 0.3325, back + 0.205, 0.70, 0.065, 0.042);
    }
    box(m.ivory, x, y, back + 0.223, 0.035, 0.60, 0.018);
    box(m.ivory, x, y - 0.37, back + 0.25, 0.92, 0.07, 0.17);
    box(m.clay, x + 0.20, 1.735, back + 0.26, 0.16, 0.11, 0.12);
    roundedBox(m.sage, x + 0.20, 1.87, back + 0.26, 0.12, 0.18, 0.10, 0.025, SOFT);
    for (const [i, mat] of [[0, m.trim], [1, m.mint]]) box(mat, x - 0.24 + i * 0.09, 1.78, back + 0.26, 0.065, 0.20, 0.11);
  }
}

function entrance(row, look, m) {
  const x = row.entrance.x, z = Math.min(row.entrance.z, row.d / 2 - 0.065);
  // The two 5.34 m models have approach markers 75 mm beyond their footprint.
  // Recess the face just enough to keep the handle inside; x and +z stay exact.
  const front = look.back + 4.6, stepFront = Math.min(row.d / 2, z + 0.12);
  const stepBack = Math.min(front - 0.06, z - 0.48);
  box(m.floor, x, 0.0225, (stepFront + stepBack) / 2, 1.50, 0.045, stepFront - stepBack, { uv: 1 });
  box(m.ivory, x, 0.855, z - 0.080, 1.01, 1.62, 0.08);
  roundedBox(m.accent, x, 0.795, z - 0.025, 0.85, 1.50, 0.05, 0.012, SOFT);
  box(m.glass, x, 1.12, z + 0.005, 0.61, 0.56, 0.01);
  for (const s of [-1, 1]) {
    box(m.ivory, x + s * 0.32, 1.12, z + 0.019, 0.026, 0.60, 0.014);
    box(m.ivory, x, 1.12 + s * 0.287, z + 0.019, 0.61, 0.026, 0.014);
  }
  for (const dx of [-0.255, 0, 0.255]) box(m.brass, x + dx, 0.41, z + 0.007, 0.018, 0.56, 0.012);
  box(m.steel, x + 0.255, 0.81, z + 0.040, 0.034, 0.25, 0.028);
  for (const y of [0.71, 0.91]) box(m.steel, x + 0.255, y, z + 0.023, 0.026, 0.025, 0.032);
  const canopyZ = Math.min(z - 0.02, row.d / 2 - 0.25);
  roundedBox(m.roof, x, 1.75, canopyZ, 1.35, 0.10, 0.50, 0.015, SOFT);
  for (const dx of [-0.48, 0, 0.48]) box(m.trim, x + dx, 1.804, canopyZ, 0.20, 0.008, 0.46);
  for (const dx of [-0.45, 0.45]) {
    box(m.navy, x + dx, 1.68, z - 0.08, 0.042, 0.08, 0.12);
    pipe(m.navy, [x + dx, 1.59, z - 0.07], [x + dx, 1.70, canopyZ + 0.16], 0.018);
  }
  box(m.navy, x - 0.26, 1.60, z - 0.012, 0.17, 0.07, 0.11);
  box(m.butter, x - 0.26, 1.559, z + 0.022, 0.13, 0.012, 0.050);
  box(m.ivory, x - 0.29, 1.435, z + 0.012, 0.23, 0.15, 0.024);
  atlas(m.labels, x - 0.29, 1.435, z + 0.028, 0.21, 0.13, '+z', look.index);
  atlas(m.labels, x, 1.10, z + 0.014, 0.25, 0.15, '+z', 4);
}

function instrumentBench(look, m) {
  const { cx } = look, x = cx - 2.6784, z = -0.42786;
  // The original bench extends through the cut wall edge; retain its full width.
  roundedBox(m.ivory, x, 1.18575, z, 2.325, 0.1395, 1.054, 0.018, SOFT);
  box(m.roof, x - 0.93, 0.558, z, 0.1085, 1.116, 0.837);
  box(m.roof, x + 0.93, 0.618, z, 0.1085, 0.996, 0.837);
  box(m.roof, x, 1.736, z - 0.3875, 1.085, 0.93, 0.093);
  for (const dx of [-0.6975, 0, 0.6975]) {
    cylinder(m.glass, x + dx, 1.457, z, 0.1395, 0.372, { seg: 10 });
    cylinder(m.ivory, x + dx, 1.648, z, 0.146, 0.035, { seg: 10 });
    cylinder(m.steel, x + dx, 1.28, z, 0.145, 0.018, { seg: 10 });
  }
  box(m.navy, x, 1.79, z - 0.334, 0.87, 0.59, 0.015);
  atlas(m.labels, x, 1.80, z - 0.323, 0.82, 0.53, '+z', 8 + look.index);
  for (const [i, mat] of [[0, m.mint], [1, m.butter], [2, m.clay]]) cylinder(mat, x - 0.21 + i * 0.21, 1.405, z - 0.324, 0.045, 0.021, { axis: 'z' });
  box(m.trim, x, 0.67, z + 0.28, 1.45, 0.67, 0.17);
  for (const dx of [-0.64, 0.64]) box(m.roof, x + dx, 1.06, z + 0.28, 0.06, 0.12, 0.16);
  for (const y of [0.48, 0.70, 0.92]) {
    box(m.ivory, x, y, z + 0.373, 1.40, 0.19, 0.018);
    box(m.steel, x, y + 0.01, z + 0.397, 0.35, 0.022, 0.035);
  }
}

function testTable(look, m) {
  const x = look.cx + 2.4552, z = look.back + 2.829;
  roundedBox(m.ivory, x, 0.6355, z, 3.41, 0.341, 1.86, 0.022, SOFT);
  for (const s of [-1, 1]) {
    const outside = s > 0;
    box(m.roof, x + s * 1.395, outside ? 0.2325 : 0.2925, z, 0.2325, outside ? 0.465 : 0.345, 1.395);
  }
  // Source rail diameter is 108.5 mm; add the missing supports under each end.
  for (const dz of [-0.8525, 0.8525]) {
    cylinder(m.roof, x, 1.705, z + dz, 0.05425, 2.79, { axis: 'x' });
    for (const dx of [-1.395, 1.395]) cylinder(m.roof, x + dx, 1.25525, z + dz, 0.05425, 0.8995);
  }
  box(m.trim, x, 0.67, z + 0.939, 3.25, 0.11, 0.018);
  const controlX = x - 0.83;
  roundedBox(m.trim, controlX, 1.005, z + 0.12, 0.63, 0.40, 0.56, 0.02, SOFT);
  atlas(m.labels, controlX, 1.02, z + 0.407, 0.36, 0.29, '+z', 8 + look.index);
  if (look.index === 2) {
    // A tabletop turnout jig makes this workshop's branching-rail role visible.
    box(m.trim, x + 0.52, 0.831, z, 1.35, 0.05, 1.25);
    for (let i = 0; i < 6; i++) box(m.wood, x + 0.475, 0.881, z - 0.5 + i * 0.2, 1.25, 0.05, 0.07);
    for (const dx of [0.10, 0.85]) box(m.steel, x + dx, 0.941, z, 0.055, 0.07, 1.10);
    const branch = box(m.steel, x + 0.475, 0.941, z, 0.055, 0.07, Math.hypot(0.75, 0.92));
    transform(branch, { rotY: Math.atan2(0.75, 0.92) * 180 / Math.PI, about: [x + 0.475, 0.941, z] });
    box(m.navy, x + 1.10, 0.936, z + 0.30, 0.18, 0.16, 0.25);
    atlas(m.labels, x + 1.10, 0.936, z + 0.429, 0.13, 0.12, '+z', 14);
    pipe(m.charcoal, [controlX + 0.26, 0.99, z + 0.12], [x - 0.10, 0.85, z + 0.12], 0.018);
  } else {
    box(m.steel, x + 0.42, 0.91, z, 0.47, 0.21, 0.43);
    box(m.navy, x + 0.42, 1.035, z, 0.62, 0.045, 0.16);
    cylinder(m.brass, x + 0.42, 1.14, z, 0.043, 0.21);
    pipe(m.charcoal, [controlX + 0.26, 0.99, z + 0.12], [x + 0.24, 0.85, z + 0.12], 0.018);
    // Reel flanges rest on a cradle on the retained cable test table.
    const reelX = x + 0.70, reelZ = z - 0.51;
    box(m.navy, reelX, 0.827, reelZ, 0.64, 0.042, 0.49);
    cylinder(m.charcoal, reelX, 1.09, reelZ, 0.185, 0.50, { axis: 'x', seg: 12 });
    for (const dx of [-0.27, 0.27]) cylinder(m.steel, reelX + dx, 1.09, reelZ, 0.245, 0.035, { axis: 'x', seg: 12 });
    for (const dx of [-0.15, 0, 0.15]) cylinder(m.brass, reelX + dx, 1.09, reelZ, 0.190, 0.028, { axis: 'x', seg: 12 });
  }
}

function railStorage(look, m) {
  const x = look.cx - 2.6784, z = 0.0275;
  for (const dx of [-0.589, 0.589]) {
    box(m.roof, x + dx, 0.2635, z, 0.093, 0.155, 3.72);
    box(m.steel, x + dx, 0.344, z, 0.093, 0.006, 3.70);
  }
  for (let i = 0; i < 7; i++) {
    const zz = z - 1.705 + i * (3.41 / 6);
    box(m.sleeper, x, 0.152, zz, 1.705, 0.068, 0.155);
    for (const dx of [-0.589, 0.589]) box(m.steel, x + dx, 0.192, zz, 0.15, 0.012, 0.13);
  }
  box(m.ivory, x + 1.085, 0.42625, z, 0.3875, 0.5425, 0.93);
  box(m.trim, x + 1.085, 0.46, z + 0.475, 0.33, 0.42, 0.02);
  atlas(m.labels, x + 1.085, 0.48, z + 0.489, 0.25, 0.28, '+z', 8 + look.index);
  // Supports now meet the original floor rather than sinking under it.
  for (const dx of [-0.589, 0.589]) for (const dz of [-1.72, 1.72]) box(m.navy, x + dx, 0.155, z + dz, 0.15, 0.07, 0.15);
}

function frontMachine(look, m) {
  const x = look.cx, z = 2.28154;
  roundedBox(m.roof, x, 0.93, z, 1.86, 1.86, 1.24, 0.025, SOFT);
  // Keep the three tall 155 mm radius cylinders and the four ivory bars.
  for (const dx of [-0.62, 0, 0.62]) {
    cylinder(m.ivory, x + dx, 2.17, z, 0.155, 0.62, { seg: 10 });
    cylinder(m.trim, x + dx, 1.89, z, 0.158, 0.045, { seg: 10 });
  }
  for (const y of [0.4185, 0.806, 1.1935, 1.5035]) {
    box(m.ivory, x, y, z + 0.651, 1.705, 0.062, 0.124);
    for (const dx of [-0.62, 0.62]) cylinder(m.steel, x + dx, y, z + 0.718, 0.024, 0.009, { axis: 'z' });
  }
  // Retained horizontal coupling and diagonal service pipe, at their source size.
  cylinder(m.roof, x + 1.085, 1.085, z, 0.093, 0.62, { axis: 'x' });
  pipe(m.roof, [x + 1.395, 1.085, z], [x + 1.395, 0.2325, z + 0.775], 0.093);
  box(m.navy, x + 1.395, 0.09, z + 0.775, 0.20, 0.18, 0.12);
  box(m.accent, x, 1.715, z + 0.628, 0.97, 0.22, 0.016);
  atlas(m.labels, x - 0.18, 1.718, z + 0.640, 0.20, 0.18, '+z', 12 + look.index);
  for (const [dx, mat] of [[0.09, m.mint], [0.29, m.butter]]) cylinder(mat, x + dx, 1.72, z + 0.648, 0.043, 0.02, { axis: 'z' });
}

function brakeRig(look, m) {
  const x = look.cx + 2.4552, z = -0.07136;
  box(m.roof, x, 0.31, z, 2.17, 0.62, 1.705);
  box(m.ivory, x - 0.6975, 1.4725, z, 0.465, 1.705, 1.24);
  roundedBox(m.wall, x + 0.465, 1.12375, z, 1.085, 1.0075, 1.0075, 0.022, SOFT);
  // An open ring, at the original 341 mm radius, remains the brake landmark.
  cylinder(m.roof, x + 0.465, 1.24, z + 0.5425, 0.341, 0.093, { axis: 'z', seg: 16, caps: false });
  // The kit has no annulus; retain the open brake ring with a local mesh.
  ring(m.roof, x + 0.465, 1.24, z + 0.597, 0.341, 0.255);
  box(m.trim, x, 0.44, z + 0.864, 1.98, 0.16, 0.022);
  for (const dx of [-0.82, -0.48, -0.14, 0.20, 0.54, 0.88]) box(m.butter, x + dx, 0.44, z + 0.881, 0.14, 0.14, 0.012);
  box(m.navy, x - 0.6975, 1.72, z + 0.632, 0.35, 0.58, 0.024);
  atlas(m.labels, x - 0.6975, 1.78, z + 0.648, 0.31, 0.34, '+z', 11);
  for (const [dy, mat] of [[1.43, m.mint], [1.30, m.clay]]) cylinder(mat, x - 0.6975, dy, z + 0.657, 0.044, 0.025, { axis: 'z' });
  pipe(m.charcoal, [x - 0.465, 1.15, z + 0.63], [x - 0.22, 0.73, z + 0.63], 0.021);
  pipe(m.charcoal, [x - 0.22, 0.73, z + 0.63], [x + 0.465, 0.73, z + 0.51], 0.021);
}

function ring(mat, x, y, z, outer, inner) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 16;
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * 2 * Math.PI;
    for (const r of [outer, inner]) { positions.push(x + r * Math.cos(a), y + r * Math.sin(a), z); normals.push(0, 0, 1); uvs.push(i / seg, r === outer ? 0 : 1); }
  }
  for (let i = 0; i < seg; i++) { const k = i * 2; indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  allParts().push({ material: mat, positions, normals, uvs, indices, decal: true, box: { min: [x - outer, y - outer, z - 0.001], max: [x + outer, y + outer, z + 0.001] } });
}

function plant(m, x, z, size = 0.28) {
  cylinder(m.clay, x, 0.12 + size * 0.40, z, size * 0.45, size * 0.8);
  cylinder(m.ivory, x, 0.12 + size * 0.81, z, size * 0.48, 0.035);
  for (const [dx, dz, h] of [[0, 0, 0.31], [-0.075, 0.01, 0.24], [0.07, 0.03, 0.27]]) {
    const p = roundedBox(m.sage, x + dx, 0.12 + size * 0.8 + h / 2, z + dz, 0.09, h, 0.09, 0.025, SOFT);
    transform(p, { rotZ: -dx * 120, about: [x, 0.12 + size * 0.8, z] });
  }
}

function neighborhood(look, m) {
  const { cx, back } = look;
  // Rear services stay within the source's projecting window-sill envelope.
  box(m.ivory, cx + 2.70, 0.99, back - 0.10, 0.68, 0.48, 0.20);
  cylinder(m.navy, cx + 2.72, 0.99, back - 0.205, 0.17, 0.010, { axis: 'z', seg: 12 });
  for (let i = -2; i <= 2; i++) box(m.steel, cx + 2.72, 0.99 + i * 0.052, back - 0.215, 0.29, 0.012, 0.008);
  for (const dx of [-0.24, 0.24]) box(m.navy, cx + 2.70 + dx, 0.72, back - 0.085, 0.045, 0.075, 0.17);
  pipe(m.ivory, [cx + 3.07, 0.93, back - 0.10], [cx + 3.07, 0.18, back - 0.10], 0.018);
  box(m.roof, cx, 3.17, back - 0.03, 7.10, 0.075, 0.09);
  for (const s of [-1, 1]) {
    const x = cx + s * 3.22;
    pipe(m.accent, [x, 0.16, back - 0.07], [x, 3.17, back - 0.07], 0.032);
    for (const y of [0.50, 1.35, 2.25]) box(m.steel, x, y, back - 0.034, 0.10, 0.03, 0.080);
    pipe(m.accent, [x, 3.17, back - 0.07], [x, 3.17, back + 0.04], 0.032);
  }

  const bx = cx + 0.35, bz = back + 4.16;
  for (const s of [-1, 1]) {
    box(m.navy, bx + s * 0.48, 0.31, bz, 0.055, 0.38, 0.32);
    box(m.navy, bx + s * 0.48, 0.65, bz - 0.15, 0.04, 0.46, 0.04);
  }
  for (const dz of [-0.10, 0, 0.10]) box(m.wood, bx, 0.52, bz + dz, 1.20, 0.055, 0.085);
  for (const y of [0.69, 0.84]) box(m.wood, bx, y, bz - 0.16, 1.20, 0.10, 0.04);
  for (const [dx, mat] of [[0, m.trim], [0.40, m.mint]]) {
    const x = cx + 2.65 + dx, z = back + 0.62;
    roundedBox(mat, x, 0.42, z, 0.30, 0.60, 0.30, 0.02, SOFT);
    box(m.navy, x, 0.745, z, 0.33, 0.05, 0.33);
    box(m.charcoal, x, 0.66, z + 0.158, 0.18, 0.045, 0.012);
    atlas(m.labels, x, 0.41, z + 0.156, 0.18, 0.18, '+z', 5);
  }
  plant(m, cx + 3.10, back + 4.25);
  plant(m, cx - 1.40, back + 4.18, 0.25);
  // An actual mounted noticeboard, conduit and side role plaque.
  box(m.ivory, cx - 2.72, 1.49, back + 0.215, 0.58, 0.58, 0.062);
  atlas(m.labels, cx - 2.72, 1.49, back + 0.250, 0.48, 0.48, '+z', 12 + look.index);
  pipe(m.ivory, [cx + 3.22, 0.44, back + 0.21], [cx + 3.22, 2.85, back + 0.21], 0.023);
  box(m.ivory, cx + 3.625, 1.78, back + 3.60, 0.05, 0.72, 0.72);
  atlas(m.labels, cx + 3.654, 1.78, back + 3.60, 0.61, 0.61, '+x', 12 + look.index);
  for (let i = 0; i < 5; i++) decal(m.ivory, cx - 0.70, 0.124, back + 1.10 + i * 0.58, 0.055, 0.24, 'up');
}

function cabinStores(look, m) {
  const x = look.cx + 0.92, z = look.back + 0.62;
  // Low parts shelving keeps the source's large cabin-storage bay open.
  for (const dx of [-0.73, 0.73]) box(m.roof, x + dx, 0.73, z, 0.06, 1.22, 0.48);
  for (const y of [0.23, 0.73, 1.23]) {
    box(m.wood, x, y, z, 1.50, 0.06, 0.48);
    for (const [dx, mat] of [[-0.44, m.sky], [0, m.mint], [0.44, m.butter]]) {
      box(mat, x + dx, y + 0.18, z, 0.34, 0.30, 0.36);
      box(m.ivory, x + dx, y + 0.185, z + 0.187, 0.17, 0.07, 0.014);
    }
  }
  // A small maintenance trolley, with wheels on the original floor.
  const tx = look.cx + 1.72, tz = look.back + 2.64;
  for (const dx of [-0.29, 0.29]) for (const dz of [-0.23, 0.23]) cylinder(m.charcoal, tx + dx, 0.19, tz + dz, 0.07, 0.06, { axis: 'x' });
  box(m.roof, tx, 0.30, tz, 0.75, 0.08, 0.62);
  roundedBox(m.sky, tx, 0.55, tz, 0.65, 0.42, 0.52, 0.025, SOFT);
  box(m.ivory, tx, 0.785, tz, 0.69, 0.05, 0.56);
  atlas(m.labels, tx, 0.55, tz + 0.266, 0.29, 0.25, '+z', 13);
  for (const dx of [-0.29, 0.29]) box(m.steel, tx + dx, 0.61, tz - 0.28, 0.03, 0.56, 0.03);
  box(m.navy, tx, 0.905, tz - 0.28, 0.61, 0.035, 0.035);
  // Cabin keys and inspection tags hang on the original rear wall.
  box(m.trim, look.cx - 0.72, 1.18, look.back + 0.214, 0.72, 0.52, 0.06);
  for (const [i, mat] of [[0, m.sky], [1, m.mint], [2, m.butter]]) {
    const keyX = look.cx - 0.94 + i * 0.22;
    box(m.steel, keyX, 1.31, look.back + 0.262, 0.018, 0.08, 0.075);
    box(mat, keyX, 1.18, look.back + 0.29, 0.11, 0.21, 0.022);
    box(m.steel, keyX, 1.03, look.back + 0.29, 0.032, 0.10, 0.018);
  }
}

function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const target = [row.w, row.h, row.d], scales = target.map((v, k) => v / (max[k] - min[k]));
  if (scales.some(v => Math.abs(v - 1) > 0.0001)) throw new Error(`Unexpected enlargement: ${max.map((v, k) => v - min[k])}`);
  // Only remove the source's sub-millimetre rounding, never rescale a design.
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = (p.positions[i] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scales[k];
    }
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i++) { const k = i % 3; p.box.min[k] = Math.min(p.box.min[k], p.positions[i]); p.box.max[k] = Math.max(p.box.max[k], p.positions[i]); }
  }
}

export async function makeTransport(row, type) {
  const look = LOOKS[type], m = registry(look), textures = await transportTextures();
  shell(look, m);
  windows(look, m);
  entrance(row, look, m);
  if (type === 'cable' || type === 'brake') { instrumentBench(look, m); frontMachine(look, m); }
  if (type === 'cabin' || type === 'switch') railStorage(look, m);
  if (type === 'cable' || type === 'switch') testTable(look, m);
  if (type === 'brake') brakeRig(look, m);
  if (type === 'cabin') cabinStores(look, m);
  neighborhood(look, m);
  fitCatalog(row);
  return { materials: m.materials, textures, bake: { strength: 0.15 } };
}
