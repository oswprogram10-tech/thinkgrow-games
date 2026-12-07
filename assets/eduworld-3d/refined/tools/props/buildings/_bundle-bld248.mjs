import { box, roundedBox, cylinder as kitCylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld248-art.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const original = {
  wall: [0.8631572, 0.7758222, 0.6038274, 1], trim: [0.9473065, 0.8713671, 0.7083758, 1],
  roof: [0.1441285, 0.2874408, 0.3419144, 1], glass: [0.3467041, 0.6239604, 0.5583404, 1],
  floor: [0.5775805, 0.5209956, 0.4125426, 1], door: [0.1384316, 0.2622507, 0.2269659, 1],
  carton: [0.6172066, 0.4019778, 0.1651322, 1], brass: [0.6583748, 0.4396572, 0.1470273, 1],
};
const schemes = [
  { accent: [32, 106, 112], panel: [52, 143, 139] },
  { accent: [43, 98, 142], panel: [73, 145, 167] },
  { accent: [27, 121, 107], panel: [58, 158, 140] },
  { accent: [156, 54, 40], panel: [190, 76, 50] },
];

function cylinder(material, x, y, z, radius, length, options = {}) {
  const p = kitCylinder(material, x, y, z, radius, length, options);
  // The kit's z-axis coordinate permutation reverses handedness; correct only this bundle's faces.
  if (options.axis === 'z') for (let i = 0; i < p.indices.length; i += 3) {
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return p;
}

function atlas(mat, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const p = decal(mat, x, y, z, w, h, facing), u = index % cols / cols, v = Math.floor(index / cols) / rows;
  const du = 1 / cols, dv = 1 / rows, e = 0.002;
  p.uvs = [u + e, v + dv - e, u + du - e, v + dv - e, u + du - e, v + e, u + e, v + e];
  return p;
}
function pipe(M, x, y, z, r, length, axis = 'y', material = M.pipe) {
  return cylinder(material, x, y, z, r, length, { axis, seg: 8, res: 5 });
}
function plate(M, x, y, z, w, h, index, facing = '+z') {
  const s = facing === '-z' ? -1 : 1;
  box(M.accent, x, y, z, w + 0.035, h + 0.035, 0.035);
  atlas(M.labels, x, y, z + s * 0.022, w, h, facing, index);
}

function window(M, x) {
  // Preserve the original 0.83 x 0.73 window and its thin cream crossbars.
  const y = 1.905, face = -2.479;
  box(M.glass, x, y, -2.461, 0.70, 0.60, 0.036);
  for (const dx of [-0.3825, 0.3825]) box(M.trim, x + dx, y, -2.399, 0.065, 0.73, 0.165);
  for (const dy of [-0.3325, 0.3325]) box(M.trim, x, y + dy, -2.399, 0.70, 0.065, 0.165);
  box(M.trim, x, y, face - 0.014, 0.035, 0.60, 0.024);
  box(M.trim, x, 1.8575, face - 0.014, 0.70, 0.035, 0.024);
  box(M.trim, x, 1.535, -2.475, 0.92, 0.07, 0.19);
  // Roller blind and a small office shelf are visible from inside the cut-away.
  box(M.sand, x, 2.25, -2.125, 0.79, 0.075, 0.08);
  box(M.wood, x, 1.47, -2.07, 0.84, 0.065, 0.19);
  for (let i = 0; i < 3; i++) box(i % 2 ? M.accent : M.carton, x - 0.20 + i * 0.14, 1.62, -2.04, 0.095, 0.23, 0.10);
}

function door(M, row, index) {
  const x = row.entrance.x;
  // The catalog entrance is the approach point, 0.075 m beyond the step.
  for (const s of [-1, 1]) box(M.trim, x + s * 0.465, 0.81, 2.095, 0.08, 1.62, 0.08);
  box(M.trim, x, 1.58, 2.095, 1.01, 0.08, 0.08);
  box(M.door, x, 0.78, 2.16, 0.85, 1.47, 0.06);
  for (const dx of [-0.255, 0, 0.255]) box(M.brass, x + dx, 0.78, 2.199, 0.018, 1.30, 0.012);
  for (const y of [0.17, 1.36]) box(M.accent, x, y, 2.198, 0.74, 0.035, 0.012);
  pipe(M, x + 0.27, 0.80, 2.235, 0.023, 0.20, 'y', M.brass);
  box(M.brass, x + 0.27, 0.80, 2.214, 0.09, 0.25, 0.025);
  box(M.floor, x, 0.0225, 2.295, 1.50, 0.045, 0.55);
  box(M.sand, x, 0.055, 2.18, 1.12, 0.065, 0.25);
  // Original teal slab canopy, with small brackets touching its underside and jambs.
  box(M.roof, x, 1.75, 2.245, 1.35, 0.10, 0.50);
  for (const dx of [-0.43, 0.43]) {
    box(M.pipe, x + dx, 1.64, 2.103, 0.045, 0.18, 0.07);
    box(M.pipe, x + dx, 1.685, 2.20, 0.045, 0.035, 0.23);
  }
  plate(M, x, 1.99, 2.10, 0.46, 0.23, index);
  box(M.trim, x, 1.90, 2.059, 0.11, 0.26, 0.07);
  box(M.dark, x + 0.62, 1.47, 2.09, 0.15, 0.21, 0.12);
  roundedBox(M.lamp, x + 0.62, 1.47, 2.162, 0.11, 0.15, 0.045, 0.015, { seg: 1, res: 5 });
  box(M.trim, x + 0.53, 1.47, 2.084, 0.13, 0.055, 0.07);
}

function shell(M, row, index, cx) {
  box(M.floor, cx, 0.06, -0.145, 6.4, 0.12, 4.4);
  box(M.tiles, cx, 0.125, -0.13, 6.02, 0.01, 4.0, { uv: 2 });
  box(M.wall, cx, 1.52, -2.255, 6.4, 2.8, 0.18);
  for (const s of [-1, 1]) box(M.wall, cx + s * 3.11, 1.52, -0.145, 0.18, 2.8, 4.4);
  // The source has a 2.112 m-deep rear strip, not a full roof over the open room.
  box(M.roof, cx, 3.0, -1.289, 6.58, 0.16, 2.112);
  box(M.roof, cx, 2.91, -0.244, 6.58, 0.03, 0.04);
  for (const s of [-1, 1]) {
    box(M.trim, cx + s * 3.11, 2.93, 0.91, 0.19, 0.02, 2.27);
    box(M.floor, cx + s * 3.005, 0.245, -0.09, 0.025, 0.23, 4.25);
  }
  for (const dx of [-1.472, 0, 1.472]) window(M, cx + dx);
  door(M, row, index);
  // Fascia sign hangs just ahead of the rear roof edge, visible above the original equipment.
  box(M.accent, cx + 0.10, 2.795, -0.145, 3.14, 0.43, 0.13);
  for (const dx of [-1.30, 1.50]) box(M.pipe, cx + dx, 2.865, -0.248, 0.045, 0.17, 0.10);
  atlas(M.signs, cx + 0.10, 2.795, -0.072, 3.04, 0.37, '+z', index, 1, 4);
  for (const dx of [-2.2, 2.2]) {
    box(M.pipe, cx + dx, 2.86, -1.48, 0.74, 0.08, 0.20);
    box(M.lamp, cx + dx, 2.811, -1.48, 0.64, 0.025, 0.12);
  }
}

function plant(M, x, z) {
  cylinder(M.pot, x, 0.255, z, 0.17, 0.25, { seg: 8, res: 5 });
  cylinder(M.brass, x, 0.385, z, 0.18, 0.04, { seg: 8, res: 5 });
  box(M.wood, x, 0.57, z, 0.03, 0.39, 0.03);
  for (const [dx, y, a] of [[-0.11, 0.60, -25], [0.10, 0.69, 30], [-0.07, 0.78, -15], [0.07, 0.88, 20]]) {
    const p = roundedBox(M.leaf, x + dx, y, z, 0.20, 0.13, 0.10, 0.025, { seg: 1, res: 5 });
    transform(p, { rotZ: a, about: [x + dx, y, z] });
  }
}
function acAndDrain(M, cx) {
  const x = cx + 2.46;
  box(M.trim, x, 1.99, -1.985, 0.75, 0.43, 0.36);
  cylinder(M.dark, x - 0.13, 1.99, -1.793, 0.15, 0.024, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.pipe, x - 0.13, 1.99, -1.774, 0.09, 0.019, { axis: 'z', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.pipe, x + 0.22, 1.86 + i * 0.056, -1.789, 0.18, 0.018, 0.022);
  for (const dx of [-0.25, 0.25]) box(M.pipe, x + dx, 1.75, -2.02, 0.08, 0.05, 0.29);
  pipe(M, x + 0.39, 1.70, -2.09, 0.025, 0.62);
  for (const s of [-1, 1]) {
    const xx = cx + s * 2.91;
    pipe(M, xx, 1.50, -2.07, 0.034, 2.67);
    for (const y of [0.40, 1.50, 2.59]) box(M.pipe, xx, y, -2.135, 0.09, 0.035, 0.08);
    pipe(M, xx, 0.18, -1.98, 0.034, 0.20, 'z');
  }
  // A low wide louver is fastened under the roof; it does not raise or enlarge it.
  box(M.pipe, cx + 1.0, 2.83, -1.1, 0.76, 0.18, 0.43);
  for (let i = 0; i < 4; i++) box(M.dark, cx + 0.75 + i * 0.17, 2.815, -0.876, 0.09, 0.07, 0.015);
  // Flush-mounted rear service hatch, with its leaf and label proud of the wall.
  box(M.roof, cx + 2.43, 0.73, -2.374, 0.54, 0.65, 0.058);
  box(M.panel, cx + 2.43, 0.73, -2.409, 0.44, 0.54, 0.018);
  box(M.brass, cx + 2.57, 0.73, -2.425, 0.025, 0.10, 0.015);
  for (const y of [0.56, 0.91]) box(M.trim, cx + 2.19, y, -2.413, 0.055, 0.065, 0.025);
  plate(M, cx - 2.35, 0.88, -2.367, 0.34, 0.27, 8, '-z');
}
function streetLife(M, cx, index) {
  const bx = cx + 0.20, bz = 1.67;
  for (const dx of [-0.45, 0.45]) {
    box(M.pipe, bx + dx, 0.31, bz, 0.065, 0.37, 0.34);
    box(M.pipe, bx + dx, 0.65, bz - 0.12, 0.04, 0.42, 0.04);
  }
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, bx, 0.51, bz + dz, 1.08, 0.06, 0.095);
  for (const y of [0.67, 0.80]) box(M.wood, bx, y, bz - 0.135, 1.08, 0.085, 0.04);
  plant(M, cx + 2.74, 1.46);
  for (let i = 0; i < 2; i++) {
    const x = cx + 1.31 + i * 0.37;
    box(i ? M.accent : M.panel, x, 0.39, 1.44, 0.29, 0.52, 0.32);
    box(M.dark, x, 0.67, 1.44, 0.31, 0.045, 0.34);
    atlas(M.labels, x, 0.43, 1.608, 0.22, 0.20, '+z', i + 4);
  }
  // Small wall notice and fire extinguisher remain beside the working aisle.
  plate(M, cx + 1.57, 1.22, -2.105, 0.43, 0.37, index === 3 ? 15 : 8);
  pipe(M, cx + 1.94, 0.48, -1.97, 0.09, 0.49, 'y', M.red);
  box(M.pipe, cx + 1.94, 0.51, -2.10, 0.13, 0.08, 0.16);
  box(M.dark, cx + 1.94, 0.76, -1.97, 0.15, 0.07, 0.06);
}

function cartons(M, x, y, z, w, h, d, label) {
  box(M.carton, x, y, z, w, h, d);
  box(M.tape, x, y + h / 2 + 0.004, z, 0.07, 0.009, d - 0.02);
  box(M.tape, x, y, z + d / 2 + 0.005, 0.07, h - 0.02, 0.01);
  if (label !== undefined) atlas(M.labels, x - w * 0.19, y, z + d / 2 + 0.013, w * 0.43, h * 0.36, '+z', label);
}
function rack(M, row, left, cx) {
  const x0 = left ? -row.w / 2 : cx + 0.9424, x1 = left ? x0 + 2.4335 : row.w / 2;
  const x = (x0 + x1) / 2, w = x1 - x0;
  const z = left ? 0.02 : -0.1815;
  for (const xx of [x0 + 0.05425, x1 - 0.05425]) box(M.roof, xx, 1.395, z, 0.1085, 2.79, 0.93);
  for (let level = 0; level < 3; level++) {
    const sy = 0.287 + 0.93 * level;
    box(M.trim, x, sy, z, w - 0.1085, 0.1085, 0.93);
    for (let i = 0; i < 3; i++) {
      const xx = x - w * 0.267 + i * w * 0.267;
      cartons(M, xx, 0.60475 + level * 0.93, z, 0.5425, 0.527, 0.651, left ? 7 : 6);
    }
  }
  if (!left) {
    box(M.roof, x, 0.31, 1.291, w - 0.10, 0.62, 0.62);
    box(M.floor, cx + 1.792, 0.15, 2.055, 1.80, 0.30, 0.70);
    for (let i = 0; i < 6; i++) box(M.brass, cx + 0.98 + i * 0.31, 0.305, 2.30, 0.13, 0.01, 0.15);
  }
}
function machine(M, row, right, cx) {
  const x0 = right ? cx + 1.0974 : -row.w / 2, z = right ? 0.361 : 0.02;
  box(M.roof, x0 + 1.085, 0.31, z, 2.17, 0.62, 1.705);
  box(M.trim, x0 + 0.3875, 1.4725, z, 0.465, 1.705, 1.24);
  box(M.wall, x0 + 1.55, 1.124, z, 1.085, 1.008, 1.008);
  // Original large round face on the waste handling / spill response machine.
  cylinder(M.roof, x0 + 1.55, 1.24, z + 0.542, 0.341, 0.093, { axis: 'z', seg: 16, res: 5 });
  cylinder(M.trim, x0 + 1.55, 1.24, z + 0.595, 0.25, 0.017, { axis: 'z', seg: 16, res: 5 });
  box(M.panel, x0 + 0.3875, 1.67, z + 0.632, 0.31, 0.35, 0.025);
  box(M.dark, x0 + 0.3875, 1.74, z + 0.649, 0.22, 0.10, 0.014);
  for (const dx of [-0.08, 0.08]) pipe(M, x0 + 0.3875 + dx, 1.58, z + 0.66, 0.026, 0.018, 'z', dx > 0 ? M.red : M.lamp);
  for (let i = 0; i < 4; i++) box(M.pipe, x0 + 0.3875, 0.87 + i * 0.07, z + 0.634, 0.31, 0.024, 0.018);
  plate(M, x0 + 1.55, 0.92, z + 0.619, 0.49, 0.15, right ? 7 : 6);
}
function solidWaste(M, row, cx) {
  const min = -row.w / 2, sx = min + 1.2245, z = 0.02;
  box(M.roof, min + 1.2245, 0.062, z, 2.325, 0.124, 1.86);
  box(M.glass, min + 0.062, 1.054, z, 0.124, 1.86, 1.86);
  box(M.wall, sx, 1.054, z - 0.93, 2.325, 1.86, 0.124);
  box(M.trim, sx, 1.18575, z, 1.395, 0.1395, 1.054);
  for (const dx of [-0.558, 0.558]) box(M.roof, sx + dx, 0.558, z, 0.1085, 1.116, 0.837);
  box(M.roof, sx, 1.61975, z - 0.279, 1.1625, 0.6975, 0.124);
  box(M.pipe, sx, 1.263, z - 0.279, 0.24, 0.03, 0.09);
  box(M.glass, sx, 1.581, z - 0.186, 0.93, 0.465, 0.0388);
  box(M.dark, sx, 1.60, z - 0.158, 0.73, 0.30, 0.018);
  for (let i = 0; i < 3; i++) box(M.panel, sx - 0.27 + i * 0.26, 1.59, z - 0.144, 0.12, 0.06 + i * 0.06, 0.012);
  box(M.pipe, sx, 1.273, z + 0.23, 0.51, 0.025, 0.20);
  for (let i = 0; i < 3; i++) {
    const x = cx - 0.21 + i * 0.54;
    box(i === 2 ? M.accent : M.panel, x, 0.54, 0.15, 0.43, 0.82, 0.53);
    box(M.dark, x, 0.97, 0.15, 0.46, 0.06, 0.56);
    atlas(M.labels, x, 0.62, 0.426, 0.31, 0.25, '+z', 4 + i);
  }
  box(M.floor, cx + 1.792, 0.15, 2.055, 1.80, 0.30, 0.70);
}
function fireSupport(M, row, cx) {
  const min = -row.w / 2, x = min + 1.705, z = 0.02;
  box(M.trim, x, 0.6355, z, 3.410, 0.341, 1.860);
  for (const dx of [-1.395, 1.395]) box(M.roof, x + dx, 0.2325, z, 0.2325, 0.465, 1.395);
  // Preserve the two long rails, and add their missing practical supports.
  for (const dz of [-0.8525, 0.8525]) {
    pipe(M, x, 1.705, z + dz, 0.05425, 2.790, 'x', M.roof);
    for (const dx of [-1.33, 1.33]) pipe(M, x + dx, 1.255, z + dz, 0.034, 0.90, 'y', M.roof);
  }
  // A low hose cradle and folded fire boat support gear sit on the original platform.
  for (const dx of [-0.83, 0.83]) box(M.accent, x + dx, 0.94, z, 0.07, 0.26, 0.64);
  for (let i = 0; i < 3; i++) {
    cylinder(M.hose, x - 0.53 + i * 0.52, 0.98, z, 0.17, 0.36, { axis: 'x', seg: 10, res: 5 });
    cylinder(M.brass, x - 0.53 + i * 0.52 + 0.185, 0.98, z, 0.075, 0.035, { axis: 'x', seg: 8, res: 5 });
  }
  plate(M, x, 0.62, z + 0.95, 0.91, 0.23, 11);
  box(M.accent, cx + 1.16, 0.79, -0.05, 0.69, 1.32, 0.43);
  for (const dx of [-0.17, 0.17]) {
    box(M.panel, cx + 1.16 + dx, 0.84, 0.175, 0.31, 1.12, 0.025);
    box(M.brass, cx + 1.16 + dx, 0.86, 0.20, 0.027, 0.16, 0.025);
  }
  atlas(M.labels, cx + 1.16, 1.22, 0.202, 0.42, 0.22, '+z', 14);
}

export default async function make(row) {
  const index = Number(row.short.match(/mf-(\d+)/)[1]) - 153, scheme = schemes[index];
  if (!scheme) throw new Error(`Unknown bld248 model: ${row.short}`);
  const materials = [], M = {};
  const add = (name, value) => { M[name] = materials.length; materials.push({ name: `bld248-${name}`, ...value }); };
  for (const [name, color] of Object.entries(original)) add(name, { color });
  for (const [name, color] of Object.entries({ accent: scheme.accent, panel: scheme.panel, pipe: [78, 108, 108], dark: [30, 54, 60], sand: P.sand, lamp: P.butter, pot: P.clay, leaf: [64, 128, 64], tape: P.butter, red: [180, 47, 31], hose: P.peach })) add(name, { color: rgba(color) });
  add('signs', { texture: 0 }); add('labels', { texture: 1 }); add('wood', { texture: 2 }); add('tiles', { texture: 3 });
  const cx = index === 1 ? row.entrance.x + 2.176 : row.w / 2 - 3.29;
  shell(M, row, index, cx);
  if (index === 0) solidWaste(M, row, cx);
  if (index === 1) { machine(M, row, false, cx); rack(M, row, false, cx); }
  if (index === 2) { rack(M, row, true, cx); machine(M, row, true, cx); }
  if (index === 3) fireSupport(M, row, cx);
  acAndDrain(M, cx); streetLife(M, cx, index);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
