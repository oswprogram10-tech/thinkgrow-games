import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld053-art.mjs';

// Coordinates are measured from the original cutaways, including their offset wings.
const SHAPES = {
  205: { cx: -0.09105, cz: -0.145, bw: 5.6, bd: 4.2, wall: 2.5, roofZ: -1.237, roofD: 2.016, roofY: 2.7,
    doorZ: 2.06, windowY: 1.74, roof: 'teal', accent: 'mint', seat: 'peach', sign: 0,
    table: [1.81855, 0.338, 2.325], chair: [-2.17425, 0.0125] },
  206: { cx: 0.19065, cz: -0.145, bw: 4.8, bd: 5.8, wall: 2.2, roofZ: -1.653, roofD: 2.784, roofY: 2.4,
    doorZ: 2.86, windowY: 1.575, roof: 'navy', accent: 'sky', seat: 'mint', sign: 1,
    table: [1.82745, 0.522, 1.395], portal: [-1.59495, 0.0725] },
  207: { cx: 0, cz: -0.257, bw: 5.6, bd: 4.2, wall: 2.5, roofZ: -1.349, roofD: 2.016, roofY: 2.7,
    doorZ: 1.948, windowY: 1.74, roof: 'teal', accent: 'sage', seat: 'sky', sign: 2,
    table: [1.55, -0.053, 2.48], chair: [1.55, 2.117], bed: [-1.55, 1.187] },
  208: { cx: 0.04805, cz: -0.77315, bw: 5.6, bd: 4.2, wall: 2.15, roofZ: -1.86515, roofD: 2.016, roofY: 2.35,
    doorZ: 1.43185, windowY: 1.5475, roof: 'teal', accent: 'lilac', seat: 'mint', sign: 3,
    table: [-2.03515, -0.61565, 2.325], portal: [0.04805, 1.85815] },
};

const linear = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const rgba = (c) => [...c.map(linear), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 20 });

function atlas(m, tile, x, y, z, w, h, facing = '+z', cols = 4, rows = 4) {
  const part = decal(m, x, y, z, w, h, facing), col = tile % cols, row = Math.floor(tile / cols);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + 0.02 + part.uvs[i] * 0.96) / cols;
    part.uvs[i + 1] = (row + 0.02 + part.uvs[i + 1] * 0.96) / rows;
  }
  return part;
}

export default async function make(row) {
  const n = Number(row.short.match(/mf-(\d+)/)[1]), s = SHAPES[n];
  if (!s) throw new Error('bld053: unknown building ' + row.short);
  const materials = [], add = (name, color, texture) => { materials.push({ name, ...(color ? { color } : {}), ...(texture !== undefined ? { texture } : {}) }); return materials.length - 1; };
  const M = {};
  for (const k of ['ivory', 'cream', 'mint', 'sky', 'butter', 'peach', 'blush', 'lilac', 'sage', 'sand', 'clay', 'teal', 'navy', 'charcoal', 'steel', 'brass', 'white']) M[k] = add(k, rgba(PALETTE[k]));
  M.roof = add('Clear blue-green metal roof', rgba(mix(PALETTE.teal, PALETTE.navy, n === 206 ? 0.42 : n === 207 ? 0.28 : 0.36)));
  M.glass = add('Original clean opaque green glazing', [0.3467, 0.624, 0.5583, 1]);
  M.door = add('Original green entrance', [0.1384, 0.2623, 0.227, 1]);
  M.sign = add('Shared Korean healthcare signs', null, 0);
  M.info = add('Shared healthcare labels', null, 1);
  M.tile = add('Clean small-format floor tile', null, 2);
  M.wood = add('Birch bench and counter edging', null, 3);

  const left = s.cx - s.bw / 2, right = s.cx + s.bw / 2, back = s.cz - s.bd / 2;
  const front = s.cz + s.bd / 2, wallTop = 0.12 + s.wall, roofTop = s.roofY + 0.08;
  const trim = M[s.accent];

  // The original floor is retained; there is no added surrounding pavement.
  box(M.sand, s.cx, 0.06, s.cz, s.bw, 0.12, s.bd);
  box(M.tile, s.cx, 0.124, s.cz, s.bw - 0.36, 0.008, s.bd - 0.36, { uv: 1.35 });

  // The rear wall has real window apertures. Every original open front remains open.
  const windows = [-0.23, 0, 0.23].map((f) => s.cx + s.bw * f);
  const wy0 = s.windowY - 0.365, wy1 = s.windowY + 0.365;
  box(M.cream, s.cx, (0.12 + wy0) / 2, back + 0.09, s.bw, wy0 - 0.12, 0.18);
  box(M.cream, s.cx, (wy1 + wallTop) / 2, back + 0.09, s.bw, wallTop - wy1, 0.18);
  let edge = left;
  for (const wx of [...windows, right + 0.415]) {
    const end = wx - 0.415;
    if (end > edge) box(M.cream, (end + edge) / 2, s.windowY, back + 0.09, end - edge, 0.73, 0.18);
    edge = wx + 0.415;
  }

  // A small pass-through at the existing worktop stops the original intersecting
  // wall/counter geometry from burying the worktop, without closing any cutaway.
  function sideWall(x, side) {
    const [tx, tz, tw] = s.table;
    const crosses = side < 0 ? tx - tw / 2 < left + 0.18 : tx + tw / 2 > right - 0.18;
    if (!crosses) box(M.cream, x, 0.12 + s.wall / 2, s.cz, 0.18, s.wall, s.bd);
    else {
      const z0 = tz - 0.527, z1 = tz + 0.527, top = 1.26;
      for (const [a, b] of [[back, z0], [z1, front]]) if (b > a) box(M.cream, x, 0.12 + s.wall / 2, (a + b) / 2, 0.18, s.wall, b - a);
      box(M.cream, x, (top + wallTop) / 2, tz, 0.18, wallTop - top, 1.054);
    }
    const insideX = x - side * 0.094;
    decal(M.ivory, insideX, (1.28 + wallTop) / 2, s.cz, s.bd - 0.25, wallTop - 1.28, side < 0 ? '+x' : '-x');
    box(trim, insideX, 0.235, s.cz - 0.6, 0.018, 0.15, s.bd - 1.35);
  }
  sideWall(left + 0.09, -1);
  sideWall(right - 0.09, 1);

  // Keep the characteristic narrow, flat rear roof strip: exact original profile.
  box(M.roof, s.cx, s.roofY - 0.003, s.roofZ, s.bw + 0.18, 0.154, s.roofD);
  for (let x = s.cx - s.bw / 2 + 0.18; x < s.cx + s.bw / 2; x += 0.46) box(M.roof, x, roofTop - 0.003, s.roofZ, 0.015, 0.006, s.roofD);
  box(M.roof, s.cx, roofTop - 0.075, back + 0.018, s.bw + 0.08, 0.075, 0.055);

  for (const [i, wx] of windows.entries()) {
    // Ring frames, a solid pane, separate mullions: no coincident glass/frame faces.
    for (const sign of [-1, 1]) {
      // Original 75 mm frames, with separate reveals connecting them to the wall.
      box(M.ivory, wx + sign * 0.3825, s.windowY, back - 0.0925, 0.065, 0.73, 0.075);
      box(M.ivory, wx, s.windowY + sign * 0.3325, back - 0.0925, 0.7, 0.065, 0.075);
      box(M.cream, wx + sign * 0.3825, s.windowY, back + 0.01, 0.065, 0.73, 0.13);
      box(M.cream, wx, s.windowY + sign * 0.3325, back + 0.01, 0.7, 0.065, 0.13);
    }
    box(M.glass, wx, s.windowY, back - 0.117, 0.7, 0.6, 0.036);
    box(M.ivory, wx, s.windowY, back - 0.151, 0.035, 0.6, 0.024);
    box(M.ivory, wx, s.windowY - 0.0475, back - 0.151, 0.7, 0.035, 0.024);
    box(M.ivory, wx, s.windowY - 0.37, back - 0.13, 0.92, 0.07, 0.19);
    // Curtains and small room objects behind the opaque original glazing.
    for (const sign of [-1, 1]) box(M[i === 1 ? 'peach' : s.accent], wx + sign * 0.29, s.windowY, back + 0.205, 0.09, 0.57, 0.035);
    box(M.wood, wx, s.windowY - 0.35, back + 0.28, 0.72, 0.035, 0.2);
    for (let j = 0; j < 3; j++) box(M[['mint', 'peach', 'sky'][j]], wx - 0.2 + j * 0.13, s.windowY - 0.23, back + 0.28, 0.085, 0.21, 0.08);
  }

  // Small mounted flower trough beneath the middle rear sill, within its footprint.
  for (const dx of [-0.23, 0.23]) box(M.steel, s.cx + dx, s.windowY - 0.565, back - 0.08, 0.035, 0.035, 0.16);
  box(M.clay, s.cx, s.windowY - 0.50, back - 0.166, 0.65, 0.16, 0.09);
  box(M.sand, s.cx, s.windowY - 0.415, back - 0.166, 0.68, 0.025, 0.098);
  for (let j = 0; j < 3; j++) {
    const x = s.cx - 0.21 + j * 0.21;
    box(M.sage, x, s.windowY - 0.34, back - 0.169, 0.018, 0.14, 0.018);
    for (const sign of [-1, 1]) {
      const leaf = box(M.mint, x + sign * 0.035, s.windowY - 0.33, back - 0.169, 0.065, 0.11, 0.025);
      transform(leaf, { rotZ: sign * 28, about: [x, s.windowY - 0.40, back - 0.169] });
    }
    tube(M[j === 1 ? 'butter' : 'blush'], x, s.windowY - 0.245, back - 0.188, 0.036, 0.016, 'z', 6);
  }

  box(M.teal, left + 0.1925, 1.66, front - 0.90, 0.025, 0.55, 0.40);
  atlas(M.info, 15, left + 0.208, 1.66, front - 0.90, 0.36, 0.49, '+x');

  const ex = row.entrance.x, dz = s.doorZ;
  // Catalog entrances are approach points 0.485 m in front of the original leaf.
  // Retain the original leaf, entrance axis, and its projecting threshold.
  for (const sign of [-1, 1]) box(M.ivory, ex + sign * 0.465, 0.81, dz - 0.065, 0.08, 1.62, 0.08);
  box(M.ivory, ex, 1.57, dz - 0.065, 0.85, 0.10, 0.08);
  box(M.door, ex, 0.81, dz, 0.85, 1.5, 0.06);
  for (const dx of [-0.255, 0, 0.255]) box(M.brass, ex + dx, 0.81, dz + 0.039, 0.018, 1.3, 0.012);
  box(M.glass, ex, 1.275, dz + 0.036, 0.67, 0.31, 0.009);
  box(M.brass, ex + 0.26, 0.86, dz + 0.075, 0.035, 0.23, 0.035);
  box(M.brass, ex + 0.26, 0.86, dz + 0.058, 0.09, 0.025, 0.06);
  atlas(M.info, 0, ex - 0.09, 1.03, dz + 0.046, 0.28, 0.22);
  const canopyZ = dz + 0.085;
  box(M.roof, ex, 1.75, canopyZ, 1.35, 0.1, 0.5);
  for (const dx of [-0.52, 0.52]) box(trim, ex + dx, 1.645, dz - 0.085, 0.055, 0.11, 0.16);
  for (let i = 0; i < 5; i++) box(trim, ex - 0.54 + i * 0.27, 1.692, canopyZ + 0.24, 0.13, 0.06, 0.025);
  const stepEnd = Math.min(row.d / 2, dz + 0.41), stepStart = dz - 0.14;
  box(M.sand, ex, 0.0225, (stepStart + stepEnd) / 2, 1.5, 0.045, stepEnd - stepStart);
  box(M.ivory, ex, 0.0625, dz + 0.095, 1.13, 0.035, 0.28);
  box(M.navy, ex + 0.465, 1.225, dz - 0.018, 0.21, 0.17, 0.022);
  atlas(M.info, 8 + s.sign, ex + 0.465, 1.225, dz - 0.004, 0.19, 0.15);
  box(M.navy, ex + 0.48, 1.525, dz - 0.01, 0.12, 0.08, 0.12);
  soft(M.butter, ex + 0.48, 1.51, dz + 0.058, 0.095, 0.055, 0.035, 0.01);

  function mainSign(x, y, z, w, h) {
    box(M.ivory, x, y, z, w, h, 0.065);
    atlas(M.sign, s.sign, x, y, z + 0.036, w - 0.035, h - 0.025, '+z', 1, 4);
  }
  if (!s.portal) {
    const rz = s.roofZ + s.roofD / 2;
    for (const dx of [-1.22, 1.22]) box(M.navy, s.cx + dx, 2.555, rz - 0.012, 0.045, 0.13, 0.055);
    mainSign(s.cx, 2.36, rz + 0.01, 3.12, 0.39);
  } else {
    const [px, pz] = s.portal;
    for (const sign of [-1, 1]) {
      box(M.ivory, px + sign * 1.4725, 1.705, pz, 0.279, 3.41, 0.465);
      box(trim, px + sign * 1.4725, 0.16, pz, 0.279, 0.32, 0.465);
    }
    box(M.roof, px, 3.565, pz, 3.255, 0.31, 0.5425);
    box(M.glass, px, 1.55, pz, 2.48, 2.015, 0.155);
    for (const sign of [-1, 1]) {
      box(M.ivory, px + sign * 1.225, 1.55, pz + 0.084, 0.03, 2.015, 0.025);
      box(M.ivory, px, 1.55 + sign * 0.9925, pz + 0.084, 2.48, 0.03, 0.025);
    }
    mainSign(px, 3.505, pz + 0.30375, 3.02, 0.37);
    const pedestalFloor = n === 208 ? 0.3875 : 0.128;
    box(M.roof, px + 1.705, (pedestalFloor + 0.775) / 2, pz, 0.465, 0.775 - pedestalFloor, 0.465);
    atlas(M.info, n === 208 ? 3 : 12, px + 1.705, 0.54, pz + 0.237, 0.31, 0.31);
  }

  function worktop(x, z, w, floor = 0.128) {
    box(M.ivory, x, 1.18575, z, w, 0.1395, 1.054);
    box(trim, x, 1.105, z + 0.45, w - 0.06, 0.028, 0.07);
    const span = w * 0.8;
    for (const sign of [-1, 1]) {
      const lx = x + sign * span / 2;
      // Source counters sometimes project through a side-wall opening. Give the
      // exterior part a ground-level foot and the interior part a slab-level foot.
      const x0 = lx - 0.05425, x1 = lx + 0.05425;
      const spans = floor === 0.186 ? [[x0, x1, floor]] : [
        [x0, Math.min(x1, left), 0],
        [Math.max(x0, left), Math.min(x1, right), floor],
        [Math.max(x0, right), x1, 0],
      ];
      for (const [a, b, level] of spans) if (b > a) box(M.roof, (a + b) / 2, (level + 1.116) / 2, z, b - a, 1.116 - level, 0.837);
    }
    box(M.steel, x, 0.43, z - 0.15, span, 0.045, 0.44);
    box(trim, x, 0.98, z - 0.05, Math.max(0.5, w * 0.48), 0.18, 0.68);
    box(M.brass, x, 0.98, z + 0.302, 0.20, 0.025, 0.03);
    atlas(M.info, n === 205 ? 2 : n === 208 ? 3 : 5, x, 0.91, z + 0.305, 0.20, 0.12);
  }
  const [tx, tz, tw] = s.table;
  if (n === 206) {
    box(M.sage, 1.82745, 0.093, 0.522, 2.79, 0.186, 2.17);
    for (const x of [0.74245, 2.91245]) {
      box(M.ivory, x, 0.651, 0.522, 0.279, 0.93, 1.705);
      box(M.sky, x, 1.13, 0.522, 0.295, 0.028, 1.705);
    }
  }
  if (n === 208) {
    box(M.roof, 1.95765, 0.062, -0.29015, 2.325, 0.124, 1.86);
    box(M.glass, 0.79515, 1.054, -0.29015, 0.124, 1.86, 1.86);
    box(M.cream, 1.95765, 1.054, -1.22015, 2.325, 1.86, 0.124);
    worktop(1.95765, -0.29015, 1.395);
    monitor(1.95765, -0.56915, 1.1625, 0.6975, 1.61975);
  }
  worktop(tx, tz, tw, n === 206 ? 0.186 : 0.128);

  function monitor(x, z, w = 1.085, h = 0.93, y = 1.736) {
    box(M.roof, x, y, z, w, h, 0.093);
    atlas(M.info, 14, x, y, z + 0.05, w - 0.12, h - 0.12);
    box(M.steel, x, 1.27, z, 0.075, 0.06, 0.075);
    box(M.steel, x, 1.26, z + 0.035, 0.36, 0.018, 0.20);
  }
  if (n === 205 || n === 208) {
    monitor(tx, tz - 0.3875);
    for (let i = 0; i < 3; i++) {
      const x = tx - 0.6975 + i * 0.6975;
      tube(M.glass, x, 1.4415, tz, 0.1395, 0.372);
      tube(M.ivory, x, 1.636, tz, 0.142, 0.025);
      atlas(M.info, 2, x, 1.445, tz + 0.1405, 0.16, 0.19);
    }
  } else if (n === 207) monitor(tx, tz - 0.279, 1.1625, 0.6975, 1.61975);
  else {
    soft(M.roof, 1.28495, 1.5655, 0.522, 0.465, 0.62, 0.465, 0.025);
    atlas(M.info, 14, 1.28495, 1.64, 0.7575, 0.33, 0.30);
    for (const dx of [-0.1, 0.1]) tube(M.butter, 1.28495 + dx, 1.395, 0.76, 0.035, 0.018, 'z');
    tube(M.peach, 2.29245, 1.3795, 0.522, 0.31, 0.248, 'y', 10);
    tube(M.ivory, 2.29245, 1.51, 0.522, 0.315, 0.018, 'y', 10);
    atlas(M.info, 5, 2.29245, 1.38, 0.834, 0.31, 0.15);
  }

  function chair(x, z) {
    soft(M.roof, x, 0.7905, z, 0.93, 0.186, 0.93, 0.025);
    box(M.ivory, x, 1.4105, z - 0.403, 0.93, 1.085, 0.155);
    soft(M[s.seat], x, 1.43, z - 0.316, 0.80, 0.91, 0.035, 0.015);
    soft(M[s.seat], x, 0.896, z, 0.82, 0.025, 0.78, 0.01);
    for (const dx of [-0.372, 0.372]) {
      // A cutaway chair can straddle the slab edge: each foot meets its own level.
      const z0 = z - 0.3875, z1 = z + 0.3875;
      const spans = z1 <= front ? [[z0, z1, 0.128]] : [[z0, front, 0.128], [Math.max(z0, front), z1, 0]];
      for (const [a, b, floor] of spans) if (b > a) {
        box(M.roof, x + dx, (floor + 0.7285) / 2, (a + b) / 2, 0.06975, 0.7285 - floor, b - a);
        box(M.steel, x + dx, floor + 0.012, (a + b) / 2, 0.086, 0.024, b - a);
      }
      box(M.ivory, x + dx, 0.995, z + 0.06, 0.06, 0.045, 0.55);
      box(M.roof, x + dx, 0.93, z + 0.30, 0.045, 0.10, 0.045);
    }
  }
  if (s.chair) chair(...s.chair);
  if (s.bed) {
    const [x, z] = s.bed;
    box(M.roof, x, 0.6975, z, 1.1625, 0.279, 2.2475);
    box(M.wood, x, 0.8525, z, 1.054, 0.031, 2.046);
    soft(M.ivory, x, 0.95325, z, 1.054, 0.1705, 2.046, 0.04);
    soft(M.cream, x, 1.12375, z - 0.6665, 0.868, 0.1705, 0.496, 0.04);
    soft(M.peach, x, 1.055, z + 0.43, 1.07, 0.033, 0.96, 0.01);
    for (const dx of [-0.40, 0.40]) box(M.ivory, x + dx, 1.074, z + 0.43, 0.04, 0.005, 0.92);
    for (const dx of [-0.465, 0.465]) for (const dz of [-0.93, 0.93]) {
      const floor = z + dz + 0.03875 > front ? 0 : 0.128;
      box(M.roof, x + dx, (floor + 0.558) / 2, z + dz, 0.0775, 0.558 - floor, 0.0775);
    }
    atlas(M.info, 13, x, 0.69, z + 1.127, 0.29, 0.18);
  }

  if (n === 208) {
    // Preserve the three-tier, nine-carton landmark and its original thick uprights.
    box(M.sand, 1.95765, 0.19375, 1.85815, 2.48, 0.3875, 2.015);
    for (const x of [0.87265, 3.04265]) box(M.roof, x, 1.4725, 1.31565, 0.1085, 2.17, 0.93);
    for (let level = 0; level < 3; level++) {
      const top = 0.3875 + level * 0.93;
      box(M.ivory, 1.95765, top - 0.05425, 1.31565, 2.17, 0.1085, 0.93);
      for (let j = 0; j < 3; j++) {
        const x = 1.35005 + j * 0.6076, cy = top + 0.2635;
        box(M[j === 1 && level === 1 ? 'clay' : 'brass'], x, cy, 1.31565, 0.5425, 0.527, 0.651);
        box(M.ivory, x, cy, 1.64515, 0.052, 0.527, 0.008);
        box(M.ivory, x, top + 0.531, 1.31565, 0.052, 0.008, 0.651);
        atlas(M.info, level === 1 ? 3 : 7, x + 0.12, cy, 1.65215, 0.17, 0.16);
      }
    }
    box(M.roof, 1.95765, 0.50375, 2.78815, 1.705, 0.2325, 0.62);
    box(M.ivory, 1.95765, 0.626, 2.78815, 1.61, 0.012, 0.53);
  }

  function plant(x, z, floor = 0.128, color = M.clay) {
    tube(color, x, floor + 0.12, z, 0.16, 0.24, 'y', 8);
    tube(M.sand, x, floor + 0.248, z, 0.164, 0.018, 'y', 8);
    tube(M.charcoal, x, floor + 0.257, z, 0.13, 0.006, 'y', 8);
    for (let i = 0; i < 5; i++) {
      const a = i * 72;
      const stem = box(M.sage, x, floor + 0.40, z, 0.025, 0.29, 0.025);
      transform(stem, { rotZ: 17, rotY: a, about: [x, floor + 0.26, z] });
      const leaf = soft(M[i % 2 ? 'mint' : 'sage'], x + 0.06, floor + 0.48, z, 0.14, 0.22, 0.04, 0.018);
      transform(leaf, { rotZ: -25, rotY: a, about: [x, floor + 0.26, z] });
    }
  }
  function bench(x, z, w = 1.03) {
    for (let j = 0; j < 3; j++) box(M.wood, x, 0.52, z - 0.13 + j * 0.13, w, 0.055, 0.10);
    for (const dx of [-w * 0.37, w * 0.37]) {
      box(M.roof, x + dx, 0.32, z, 0.055, 0.384, 0.31);
      box(M.roof, x + dx, 0.66, z - 0.17, 0.045, 0.33, 0.045);
    }
    for (const y of [0.68, 0.81]) box(M.wood, x, y, z - 0.17, w, 0.09, 0.04);
    box(M.sky, x - w / 2 + 0.22, 0.565, z + 0.015, 0.24, 0.035, 0.19);
    box(M.peach, x - w / 2 + 0.225, 0.5885, z + 0.015, 0.22, 0.012, 0.18);
    atlas(M.info, 4, x - w / 2 + 0.225, 0.597, z + 0.015, 0.20, 0.16, 'up');
  }
  if (n === 205) { bench(-0.10, 1.55); plant(2.22, 1.53); }
  if (n === 206) { bench(0.33, 2.21, 1.08); plant(1.78, 2.21, 0.128, M.peach); }
  if (n === 207) { plant(0.05, 1.57); plant(2.23, -1.36, 0.128, M.peach); }
  if (n === 208) { bench(-0.47, 0.92, 0.88); plant(-2.48, 0.89); }

  // Tidy paired clinical/recycling bins on the original floor, not in the doorway.
  const bx = n === 208 ? -0.38 : n === 206 ? 1.74 : n === 207 ? 2.16 : 0.28;
  const bz = n === 208 ? -1.60 : n === 206 ? -1.99 : n === 207 ? -1.5 : -1.30;
  for (let i = 0; i < 2; i++) {
    const x = bx + i * 0.29;
    box(M[i ? s.accent : 'ivory'], x, 0.34, bz, 0.24, 0.424, 0.26);
    soft(M.roof, x, 0.565, bz, 0.255, 0.035, 0.275, 0.01);
    atlas(M.info, i ? 6 : 7, x, 0.38, bz + 0.134, 0.17, 0.17);
  }

  // Rear AC and drainpipe fit inside the existing projecting window-sill envelope.
  const acx = right - 0.60;
  box(M.ivory, acx, 0.78, back - 0.085, 0.68, 0.45, 0.17);
  tube(M.charcoal, acx - 0.13, 0.78, back - 0.181, 0.145, 0.018, 'z', 12);
  tube(M.steel, acx - 0.13, 0.78, back - 0.194, 0.052, 0.008, 'z', 8);
  for (let j = 0; j < 5; j++) box(M.steel, acx + 0.20, 0.65 + j * 0.055, back - 0.174, 0.18, 0.014, 0.008);
  for (const dx of [-0.23, 0.23]) {
    box(M.steel, acx + dx, 0.525, back - 0.085, 0.04, 0.06, 0.17);
    box(M.steel, acx + dx, 0.605, back - 0.015, 0.04, 0.19, 0.035);
  }
  const pipeX = right - 0.08;
  tube(M.roof, pipeX, (0.15 + wallTop) / 2, back - 0.041, 0.026, wallTop - 0.15);
  for (const y of [0.45, wallTop - 0.35]) box(M.brass, pipeX, y, back - 0.036, 0.09, 0.035, 0.075);
  tube(M.roof, pipeX, 0.16, back - 0.067, 0.026, 0.09, 'z');

  // A readable street-side clinic plaque is mounted directly on the existing wall.
  const plaqueZ = front - 0.66;
  soft(M.ivory, right + 0.018, 1.82, plaqueZ, 0.036, 0.52, 0.46, 0.012);
  box(M.clay, right + 0.039, 1.89, plaqueZ, 0.006, 0.24, 0.078);
  box(M.clay, right + 0.043, 1.89, plaqueZ, 0.006, 0.078, 0.24);
  atlas(M.info, 8 + s.sign, right + 0.040, 1.665, plaqueZ, 0.26, 0.15, '+x');

  // High side-wall vent and ceiling lights stay below the low roof on 205/207.
  box(M.ivory, left - 0.029, wallTop - 0.42, back + 0.68, 0.058, 0.31, 0.43);
  for (let j = 0; j < 5; j++) box(M.roof, left - 0.061, wallTop - 0.53 + j * 0.055, back + 0.68, 0.007, 0.018, 0.34);
  for (const x of [s.cx - 0.83, s.cx + 0.83]) {
    box(M.ivory, x, s.roofY - 0.095, s.roofZ + 0.55, 0.55, 0.03, 0.18);
    box(M.butter, x, s.roofY - 0.114, s.roofZ + 0.55, 0.48, 0.008, 0.13);
  }
  if (s.portal) {
    const x = right - 0.73, z = back + 0.65;
    for (const dx of [-0.17, 0.17]) box(M.roof, x + dx, roofTop + 0.055, z, 0.045, 0.11, 0.36);
    tube(M.steel, x, roofTop + 0.32, z, 0.28, 0.42, 'y', 12);
    for (const y of [roofTop + 0.14, roofTop + 0.50]) tube(M.ivory, x, y, z, 0.285, 0.027, 'y', 12);
    tube(M.roof, x, roofTop + 0.54, z, 0.11, 0.035);
  }
  atlas(M.info, 15, s.cx - 0.55, 1.73, back + 0.185, 0.42, 0.46);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`bld053: ${row.short} uses ${points} points`);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
