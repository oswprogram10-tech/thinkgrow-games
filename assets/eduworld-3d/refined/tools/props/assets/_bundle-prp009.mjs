// Healthcare cutaways: retain the original +z opening, 1.65 m shells and each
// equipment grouping. Catalog heights above the shell belong to the equipment.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, metalTexture, tileTexture, fabricTexture } from '../../style.mjs';
import { PRINT as T, printAtlas } from './_bundle-prp009-print.mjs';

const M = {
  WALL: 0, IVORY: 1, TEAL: 2, MINT: 3, SKY: 4, NAVY: 5, STEEL: 6, RUBBER: 7,
  FLOOR: 8, FABRIC: 9, BUTTER: 10, PEACH: 11, PRINT: 12, SAGE: 13, BRASS: 14, LINEN: 15,
};
// GLTF colour factors are linear; converting palette swatches keeps the golden
// rolls and pastel plastics as saturated as the original vertex colours.
const rgb = c => [...c.map(v => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const clinicalBlue = P.teal.map((v, i) => Math.round((v + P.navy[i]) / 2));
const r = (m, x, y, z, w, h, d, radius = 0.012, opts = {}) =>
  roundedBox(m, x, y, z, w, h, d, radius, { seg: 1, res: 0.65, uv: 0.75, ...opts });
const b = (m, x, y, z, w, h, d, opts = {}) => box(m, x, y, z, w, h, d, { uv: 0.75, ...opts });
const cy = (m, x, y, z, radius, length, axis = 'y', seg = 10, opts = {}) =>
  cylinder(m, x, y, z, radius, length, { axis, seg, res: 0.8, uv: 0.55, ...opts });

function label(tile, x, y, z, w, h, facing = '+z') {
  const part = decal(M.PRINT, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = ((tile % 4) * 128 + 2 + part.uvs[i] * 124) / 512;
    part.uvs[i + 1] = (Math.floor(tile / 4) * 64 + 1 + part.uvs[i + 1] * 62) / 512;
  }
  return part;
}

function beam(m, a, c, radius = 0.012, seg = 8) {
  const d = c.map((v, k) => v - a[k]), length = Math.hypot(...d);
  if (length < 1e-5) return;
  const part = cy(m, 0, 0, 0, radius, length, 'y', seg);
  transform(part, { rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI });
  return transform(part, { rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + c[k]) / 2) });
}

function ring(m, x, y, z, radius, tube) {
  const positions = [], normals = [], uvs = [], indices = [], n = 20, sides = 6;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= sides; j++) {
    const a = i / n * Math.PI * 2, q = j / sides * Math.PI * 2;
    positions.push(x + (radius + tube * Math.cos(q)) * Math.cos(a),
      y + (radius + tube * Math.cos(q)) * Math.sin(a), z + tube * Math.sin(q));
    normals.push(Math.cos(q) * Math.cos(a), Math.cos(q) * Math.sin(a), Math.sin(q));
    uvs.push(i / n, j / sides);
    if (i < n && j < sides) {
      const k = i * (sides + 1) + j;
      indices.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
    }
  }
  allParts().push({ material: m, positions, normals, uvs, indices,
    box: { min: [x - radius - tube, y - radius - tube, z - tube],
      max: [x + radius + tube, y + radius + tube, z + tube] } });
}

function screw(x, y, z, facing = '+z', size = 0.016) {
  const axis = facing.endsWith('x') ? 'x' : 'z', sign = facing.startsWith('-') ? -1 : 1;
  cy(M.STEEL, x, y, z, size / 2, 0.006, axis, 6);
  if (axis === 'z') b(M.NAVY, x, y, z + sign * 0.0035, size * 0.7, 0.002, 0.001);
  else b(M.NAVY, x + sign * 0.0035, y, z, 0.001, 0.002, size * 0.7);
}

function pull(x, y, z, width = 0.16) {
  for (const sign of [-1, 1]) r(M.STEEL, x + sign * (width / 2 - 0.012), y, z + 0.012,
    0.022, 0.032, 0.036, 0.006);
  r(M.STEEL, x, y, z + 0.03, width, 0.022, 0.024, 0.008);
}

function caster(x, z, hub = true) {
  r(M.STEEL, x, 0.18, z, 0.033, 0.07, 0.033, 0.006);
  cy(M.RUBBER, x, 0.145, z, 0.045, 0.035, 'x', 8);
  if (hub) cy(M.STEEL, x + 0.019, 0.145, z, 0.017, 0.005, 'x', 6);
}

function plaque(tile, x, y, z, w = 1.0, h = 0.25) {
  r(M.TEAL, x, y, z, w + 0.04, h + 0.035, 0.025, 0.012);
  label(tile, x, y, z + 0.014, w, h);
}

function room({ w: W, d: D }, title, accent = M.MINT, titleX = 0) {
  const floor = 0.1, wall = 0.1, shellH = 1.65, wallH = shellH - floor;
  r(M.FLOOR, 0, 0.05, 0, W, floor, D, 0.018, { res: 0.7, uv: 1.2 });
  r(M.WALL, 0, floor + wallH / 2, -D / 2 + wall / 2, W, wallH, wall, 0.014, { res: 0.65 });
  r(M.WALL, -W / 2 + wall / 2, floor + wallH / 2, 0, wall, wallH, D, 0.014, { res: 0.65 });
  r(M.WALL, W / 2 - wall / 2, floor + wallH / 2, -D / 4, wall, wallH, D / 2, 0.014, { res: 0.65 });
  // Rounded hygienic wall panels and a continuous slim bumper rail.
  r(accent, 0, 0.36, -D / 2 + 0.108, W - 0.23, 0.45, 0.014, 0.006, { res: 1 });
  r(accent, -W / 2 + 0.108, 0.36, 0, 0.014, 0.45, D - 0.23, 0.006, { res: 1 });
  r(accent, W / 2 - 0.108, 0.36, -D / 4, 0.014, 0.45, D / 2 - 0.13, 0.006, { res: 1 });
  for (const [x, z, w, d] of [[0, -D / 2 + 0.123, W - 0.23, 0.025],
    [-W / 2 + 0.123, 0, 0.025, D - 0.23], [W / 2 - 0.123, -D / 4, 0.025, D / 2 - 0.13]])
    r(M.TEAL, x, 0.62, z, w, 0.028, d, 0.006, { res: 1.1 });
  plaque(title, titleX, 1.36, -D / 2 + 0.116, 1.05, 0.25);
  const ox = W / 2 - 0.4, back = -D / 2 + 0.117;
  r(M.IVORY, ox, 0.83, back, 0.16, 0.10, 0.026, 0.009);
  for (const x of [ox - 0.03, ox + 0.03]) b(M.NAVY, x, 0.83, back + 0.014, 0.01, 0.023, 0.002);
  // Small dispenser is attached to the inside of the left wall.
  const sx = -W / 2 + 0.137;
  r(M.IVORY, sx, 0.98, 0.61, 0.07, 0.22, 0.15, 0.016);
  r(M.TEAL, sx + 0.04, 0.98, 0.61, 0.015, 0.12, 0.095, 0.006);
  r(M.STEEL, sx + 0.055, 1.10, 0.61, 0.06, 0.022, 0.04, 0.006);
  label(T.WASH, sx + 0.049, 0.98, 0.61, 0.10, 0.06, '+x');
}

function screen(x, y, z, w, h, tile = T.ECG) {
  r(M.TEAL, x, y, z, w, h, 0.075, 0.018);
  r(M.NAVY, x, y, z + 0.04, w - 0.055, h - 0.055, 0.012, 0.008);
  label(tile, x, y, z + 0.047, w - 0.075, h - 0.075);
  cy(M.MINT, x + w / 2 - 0.025, y - h / 2 + 0.025, z + 0.04, 0.009, 0.01, 'z', 6);
}

function chair(x, z, cushion = M.TEAL) {
  r(M.TEAL, x, 0.51, z, 0.60, 0.12, 0.60, 0.025);
  r(cushion, x, 0.575, z + 0.015, 0.54, 0.035, 0.52, 0.016);
  r(M.IVORY, x, 0.91, z - 0.26, 0.60, 0.70, 0.10, 0.023);
  r(cushion, x, 0.94, z - 0.203, 0.50, 0.48, 0.025, 0.02);
  for (const sx of [-1, 1]) {
    r(M.TEAL, x + sx * 0.24, 0.30, z, 0.045, 0.36, 0.045, 0.008);
    r(M.TEAL, x + sx * 0.24, 0.14, z, 0.045, 0.05, 0.50, 0.009);
    for (const sz of [-1, 1]) r(M.RUBBER, x + sx * 0.24, 0.115, z + sz * 0.20, 0.055, 0.03, 0.07, 0.008);
    screw(x + sx * 0.25, 0.73, z - 0.197);
  }
  for (const dx of [-0.19, 0.19]) b(M.MINT, x + dx, 0.94, z - 0.188, 0.004, 0.32, 0.002);
}

function driving(row) {
  room(row, T.DRIVE, M.SKY, 0.97);
  // The original chair, console, wheel and elevated panel keep their exact axes.
  chair(0, 0.40, M.FABRIC);
  r(M.TEAL, 0, 0.75, -0.35, 1.10, 0.30, 0.35, 0.024);
  r(M.IVORY, 0, 0.908, -0.35, 1.11, 0.035, 0.36, 0.012);
  for (const x of [-0.44, 0.44]) {
    r(M.TEAL, x, 0.36, -0.38, 0.045, 0.52, 0.07, 0.009);
    r(M.STEEL, x, 1.16, -0.6, 0.025, 0.67, 0.025, 0.006);
  }
  screen(0, 1.45, -0.60, 1.20, 0.60, T.ROAD);
  beam(M.STEEL, [0, 0.84, -0.31], [0, 1.0, -0.1], 0.025);
  ring(M.NAVY, 0, 1.0, -0.10, 0.222, 0.025);
  for (const [dx, dy] of [[0.2, 0.04], [-0.2, 0.04], [0, -0.21]])
    beam(M.IVORY, [0, 1.0, -0.10], [dx, 1.0 + dy, -0.10], 0.014);
  cy(M.TEAL, 0, 1.0, -0.076, 0.055, 0.02, 'z', 12);
  for (const [x, mat] of [[-0.40, M.MINT], [-0.32, M.BUTTER], [0.32, M.PEACH]])
    cy(mat, x, 0.935, -0.30, 0.023, 0.02, 'y', 8);
  label(T.READY, 0.36, 0.945, -0.39, 0.24, 0.11, 'up');
  for (const x of [-0.14, 0.14]) {
    r(M.STEEL, x, 0.135, -0.16, 0.16, 0.05, 0.22, 0.012);
    r(M.RUBBER, x, 0.167, -0.14, 0.12, 0.025, 0.14, 0.008);
    for (const z of [-0.18, -0.13, -0.08]) b(M.STEEL, x, 0.181, z, 0.09, 0.003, 0.007);
  }
  beam(M.RUBBER, [0.46, 0.62, -0.4], [0.50, 0.15, -0.45], 0.009, 6);
  label(T.CHECK, -0.34, 0.75, -0.171, 0.28, 0.13);
  for (const x of [-0.5, 0.5]) screw(x, 0.65, -0.171);
  r(M.NAVY, -0.35, 0.933, -0.44, 0.29, 0.012, 0.09, 0.004);
  for (const x of [-0.43, -0.35, -0.27]) cy(M.BUTTER, x, 0.943, -0.44, 0.021, 0.008, 'y', 8);
  // A visible restraint and buckle identify the driving assessment seat.
  transform(r(M.NAVY, -0.02, 0.94, 0.222, 0.029, 0.47, 0.009, 0.004),
    { rotZ: -22, about: [-0.02, 0.94, 0.222] });
  r(M.BRASS, -0.102, 0.743, 0.231, 0.062, 0.045, 0.016, 0.006);
  b(M.NAVY, -0.102, 0.743, 0.241, 0.028, 0.020, 0.003);
  for (const x of [-0.246, 0.246]) b(M.IVORY, x, 0.595, 0.43, 0.005, 0.003, 0.44);
}

function mammography(row) {
  room(row, T.MAMMO, M.MINT, 0.95);
  r(M.TEAL, 0, 0.14, 0, 0.63, 0.08, 0.59, 0.018);
  r(M.IVORY, 0, 0.925, 0, 0.45, 1.55, 0.45, 0.025);
  r(M.TEAL, 0, 1.63, 0.235, 0.36, 0.07, 0.022, 0.01);
  r(M.STEEL, 0, 1.09, 0.233, 0.16, 0.80, 0.025, 0.008);
  r(M.TEAL, 0, 0.90, 0.35, 0.65, 0.10, 0.55, 0.018);
  r(M.IVORY, 0, 0.958, 0.36, 0.58, 0.018, 0.47, 0.006);
  r(M.MINT, 0, 1.26, 0.35, 0.55, 0.08, 0.45, 0.016);
  r(M.SKY, 0, 1.212, 0.36, 0.49, 0.018, 0.39, 0.006);
  r(M.IVORY, 0, 1.11, 0.245, 0.26, 0.27, 0.05, 0.01);
  for (const side of [-1, 1]) {
    r(M.STEEL, side * 0.295, 1.09, 0.29, 0.06, 0.028, 0.06, 0.006);
    r(M.TEAL, side * 0.325, 1.09, 0.38, 0.028, 0.20, 0.028, 0.009);
    cy(M.STEEL, side * 0.25, 1.10, 0.16, 0.045, 0.04, 'x', 10);
  }
  label(T.EXAM, 0, 1.48, 0.228, 0.31, 0.14);
  transform(label(T.RULER, -0.17, 1.05, 0.228, 0.42, 0.055),
    { rotZ: 90, about: [-0.17, 1.05, 0.228] });
  label(T.CHECK, 0, 0.56, 0.228, 0.27, 0.12);
  label(T.STERILE, 0, 0.90, 0.628, 0.32, 0.055);
  for (const x of [-0.12, 0.12]) screw(x, 0.70, 0.229);
  cy(M.PEACH, 0.16, 1.40, 0.237, 0.025, 0.02, 'z', 8);
  r(M.NAVY, 0.64, 0.125, 0.54, 0.23, 0.05, 0.29, 0.012);
  label(T.FOOT, 0.64, 0.152, 0.54, 0.19, 0.12, 'up');
  beam(M.RUBBER, [0.64, 0.13, 0.39], [0.40, 0.13, 0.22], 0.008, 6);
  beam(M.RUBBER, [0.40, 0.13, 0.22], [0.22, 0.25, 0.14], 0.008, 6);
  r(M.IVORY, 0.230, 0.49, -0.01, 0.012, 0.41, 0.32, 0.006);
  for (const y of [0.38, 0.43, 0.48, 0.53]) b(M.NAVY, 0.238, y, -0.01, 0.002, 0.009, 0.19);
  label(T.CHECK, 0.239, 0.62, -0.01, 0.24, 0.075, '+x');
  for (const z of [-0.14, 0.12]) screw(0.24, 0.32, z, '+x');
  for (const x of [-0.325, 0.325]) cy(M.BUTTER, x, 1.19, 0.38, 0.019, 0.022, 'y', 8);
  r(M.WALL, 0, 0.32, 0.232, 0.31, 0.18, 0.012, 0.006);
  label(T.CAUTION, 0, 0.32, 0.240, 0.25, 0.11);
}

function careBed(x, z, child = false) {
  // Original footprint is 0.75 x 1.45, head at -z, with a cream mattress.
  r(M.TEAL, x, 0.45, z, 0.75, 0.18, 1.45, 0.022);
  r(M.IVORY, x, 0.615, z, 0.68, 0.11, 1.32, 0.035, { seg: 2 });
  r(M.BUTTER, x, 0.725, z - 0.43, 0.56, 0.11, 0.32, 0.035, { seg: 2 });
  r(child ? M.PEACH : M.FABRIC, x, 0.697, z + 0.24, 0.63, 0.05, 0.48, 0.018);
  b(M.IVORY, x, 0.724, z + 0.08, 0.61, 0.003, 0.017);
  for (const side of [-1, 1]) {
    b(M.MINT, x + side * 0.322, 0.668, z, 0.006, 0.005, 1.20);
    b(M.IVORY, x + side * 0.244, 0.781, z - 0.43, 0.005, 0.002, 0.24);
  }
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      const lx = x + side * 0.30, lz = z + end * 0.60;
      r(M.TEAL, lx, 0.295, lz, 0.045, 0.20, 0.045, 0.008);
      caster(lx, lz, !child);
    }
    for (const rz of [-0.20, 0.35]) {
      r(M.STEEL, x + side * 0.40, 0.74, z + rz, 0.025, 0.25, 0.025, 0.006);
      cy(M.BRASS, x + side * 0.40, 0.81, z + rz, 0.021, 0.028, 'y', 6);
    }
    r(M.TEAL, x + side * 0.40, 0.87, z + 0.075, 0.035, 0.035, 0.62, 0.01);
    screw(x + side * 0.30, 0.45, z + 0.733);
  }
  if (child) {
    r(M.TEAL, x, 0.80, z - 0.70, 0.72, 0.29, 0.045, 0.018);
    label(T.REST, x, 0.82, z - 0.675, 0.43, 0.14);
  }
  r(M.TEAL, x, 0.47, z + 0.75, 0.27, 0.21, 0.026, 0.01);
  label(T.CHART, x, 0.48, z + 0.765, 0.23, 0.16);
  b(M.STEEL, x, 0.57, z + 0.77, 0.07, 0.015, 0.006);
}

function surgery(row) {
  room(row, T.SURGERY, M.SAGE, 0.90);
  careBed(-1.0, -0.64);
  chair(-1.65, -0.44, M.MINT);
  // Retain the thin privacy screen beside the head and the small monitor desk.
  r(M.IVORY, -0.4, 0.75, -1.04, 0.09, 1.30, 0.70, 0.018);
  r(M.MINT, -0.346, 0.90, -1.04, 0.015, 0.77, 0.58, 0.009);
  for (const z of [-1.27, -1.12, -0.97, -0.82]) b(M.IVORY, -0.337, 0.90, z, 0.002, 0.67, 0.01);
  r(M.IVORY, -0.25, 0.765, -0.24, 0.60, 0.09, 0.68, 0.018);
  for (const x of [-0.49, -0.01]) {
    r(M.TEAL, x, 0.41, -0.24, 0.07, 0.62, 0.54, 0.012);
    r(M.RUBBER, x, 0.115, -0.24, 0.075, 0.03, 0.54, 0.008);
  }
  r(M.STEEL, -0.25, 0.835, -0.42, 0.05, 0.09, 0.05, 0.008);
  screen(-0.25, 1.045, -0.42, 0.75, 0.45);
  r(M.NAVY, -0.25, 0.823, -0.04, 0.43, 0.02, 0.15, 0.006);
  for (const x of [-0.41, -0.33, -0.25, -0.17, -0.09]) b(M.IVORY, x, 0.835, -0.04, 0.045, 0.003, 0.065);
  r(M.TEAL, -0.25, 0.65, 0.018, 0.42, 0.10, 0.025, 0.006);
  pull(-0.25, 0.65, 0.035, 0.14);
  label(T.STERILE, -0.25, 0.768, 0.103, 0.28, 0.065);
  // A small articulated task light is mounted on the original screen frame.
  beam(M.STEEL, [-0.4, 1.38, -1.05], [-0.65, 1.50, -1.05], 0.018);
  beam(M.STEEL, [-0.65, 1.50, -1.05], [-1.0, 1.43, -0.87], 0.018);
  cy(M.TEAL, -1.0, 1.40, -0.87, 0.16, 0.06, 'y', 12, { bevel: 0.008 });
  cy(M.IVORY, -1.0, 1.365, -0.87, 0.125, 0.012, 'y', 12);
  label(T.CAUTION, -0.8, 1.35, -1.883, 0.44, 0.21);
  r(M.STEEL, -0.28, 0.827, -0.23, 0.25, 0.018, 0.18, 0.008);
  for (const dx of [-0.05, 0.05]) beam(M.STEEL, [-0.28 + dx, 0.842, -0.29], [-0.28 + dx, 0.842, -0.18], 0.007, 6);
  beam(M.RUBBER, [0.09, 0.98, -0.44], [0.09, 0.44, -0.45], 0.007, 6);
  cy(M.BRASS, -0.604, 0.47, -0.48, 0.028, 0.025, 'x', 8);
}

function linenRack() {
  const x = -0.72, z = -0.48;
  for (const side of [-1, 1]) r(M.TEAL, x + side * 0.75, 0.95, z, 0.07, 1.70, 0.60, 0.014, { res: 2 });
  for (const y of [0.185, 0.785, 1.385]) {
    r(M.IVORY, x, y, z, 1.50, 0.07, 0.60, 0.012, { res: 2 });
    for (const dx of [-0.42, 0, 0.42]) {
      const rx = x + dx, ry = y + 0.226;
      cy(M.LINEN, rx, ry, z, 0.185, 0.34, 'x', 10, { bevel: 0.01 });
      cy(M.IVORY, rx, ry, z, 0.189, 0.026, 'x', 10, { caps: false });
      if (dx > 0) cy(M.BUTTER, rx + 0.173, ry, z, 0.13, 0.006, 'x', 8);
    }
    label(T.LINEN, x, y + 0.002, z + 0.303, 0.35, 0.055);
  }
}

function careEquipment() {
  // The front platform, tall cream unit and round-port unit are all original parts.
  r(M.TEAL, 0, 0.25, 0.66, 1.40, 0.30, 1.10, 0.024);
  r(M.IVORY, -0.45, 0.95, 0.66, 0.30, 1.10, 0.80, 0.025);
  r(M.IVORY, 0.30, 0.725, 0.66, 0.70, 0.65, 0.65, 0.025);
  cy(M.TEAL, 0.30, 0.80, 1.01, 0.22, 0.06, 'z', 18, { bevel: 0.008 });
  cy(M.SKY, 0.30, 0.80, 1.045, 0.154, 0.012, 'z', 16);
  transform(b(M.IVORY, 0.34, 0.83, 1.053, 0.012, 0.17, 0.002), { rotZ: -32, about: [0.34, 0.83, 1.053] });
  label(T.FILTER, -0.45, 1.32, 1.062, 0.25, 0.12);
  pull(-0.45, 1.12, 1.063, 0.17);
  for (const y of [0.68, 0.74, 0.80, 0.86]) b(M.TEAL, -0.45, y, 1.064, 0.20, 0.016, 0.009);
  for (const x of [-0.56, -0.34]) screw(x, 0.51, 1.067);
  label(T.CARE, 0.30, 0.51, 0.989, 0.33, 0.11);
  for (const [x, mat] of [[0.15, M.MINT], [0.45, M.PEACH]]) cy(mat, x, 1.014, 0.992, 0.021, 0.012, 'z', 8);
  for (const x of [-0.57, 0.57]) r(M.RUBBER, x, 0.125, 1.12, 0.15, 0.05, 0.08, 0.01);
  b(M.STEEL, 0.075, 0.80, 1.053, 0.025, 0.09, 0.014);
  r(M.STEEL, 0.535, 0.80, 1.055, 0.035, 0.10, 0.025, 0.009);
  cy(M.BRASS, 0.535, 0.80, 1.073, 0.012, 0.01, 'z', 6);
}

function childShelter(row) {
  room(row, T.CHILD, M.PEACH, 0.83);
  linenRack();
  careBed(0.828, -0.54, true);
  r(M.TEAL, 1.528, 0.85, -0.74, 0.06, 1.50, 0.06, 0.01);
  screen(1.528, 1.29, -0.74, 0.38, 0.28);
  r(M.IVORY, 1.528, 1.53, -0.74, 0.13, 0.12, 0.11, 0.012);
  label(T.CARE, 1.528, 1.53, -0.68, 0.11, 0.07);
  beam(M.STEEL, [1.53, 0.12, -0.74], [1.35, 0.12, -0.62], 0.018);
  beam(M.RUBBER, [1.50, 1.20, -0.69], [1.27, 0.81, -0.53], 0.007, 6);
  careEquipment();
  for (const dx of [-0.20, 0, 0.20]) b(M.IVORY, 0.828 + dx, 0.724, -0.23, 0.008, 0.003, 0.22);
  r(M.IVORY, 1.03, 0.82, -1.208, 0.08, 0.065, 0.018, 0.008);
  cy(M.PEACH, 1.03, 0.82, -1.196, 0.018, 0.01, 'z', 8);
}

function wasteBin(x, index) {
  r(M.WALL, x, 0.55, 0, 0.60, 0.90, 0.60, 0.022);
  r(M.RUBBER, x, 1.001, 0, 0.61, 0.018, 0.61, 0.007);
  r(M.TEAL, x, 1.04, 0, 0.65, 0.08, 0.65, 0.018);
  r(M.BRASS, x, 0.76, 0.305, 0.34, 0.18, 0.018, 0.008);
  label(T.BIN1 + index, x, 0.76, 0.315, 0.30, 0.14);
  label(T.BIO, x, 0.50, 0.304, 0.18, 0.11);
  pull(x, 0.93, 0.306, 0.19);
  // Back hinges, a gasket, an unbroken lid seal and a front foot pedal.
  for (const side of [-1, 1]) {
    cy(M.STEEL, x + side * 0.20, 1.03, -0.319, 0.022, 0.09, 'x', 8);
    screw(x + side * 0.23, 0.95, 0.306);
    r(M.RUBBER, x + side * 0.21, 0.13, 0, 0.08, 0.06, 0.48, 0.01);
  }
  r(M.STEEL, x, 0.16, 0.345, 0.23, 0.035, 0.10, 0.01);
  label(T.SEALED, x + 0.17, 1.083, 0.16, 0.12, 0.19, 'up');
  r(M.BRASS, x, 1.017, 0.332, 0.055, 0.11, 0.018, 0.006);
  cy(M.STEEL, x, 1.006, 0.345, 0.012, 0.009, 'z', 6);
  for (const side of [-1, 1]) r(M.STEEL, x + side * 0.075, 1.099, -0.10, 0.027, 0.035, 0.034, 0.007);
  r(M.STEEL, x, 1.12, -0.10, 0.18, 0.025, 0.027, 0.008);
  b(M.BRASS, x, 1.086, 0.295, 0.025, 0.008, 0.065);
}

function waste(row) {
  room(row, T.WASTE, M.SKY);
  for (const [index, x] of [-0.8, 0, 0.8].entries()) wasteBin(x, index);
}

function workbench() {
  const x = -0.70, z = 0;
  r(M.IVORY, x, 0.765, z, 1.60, 0.09, 0.68, 0.022);
  for (const side of [-1, 1]) {
    r(M.TEAL, x + side * 0.64, 0.41, z, 0.07, 0.62, 0.54, 0.012);
    r(M.RUBBER, x + side * 0.64, 0.115, z, 0.09, 0.03, 0.56, 0.009);
  }
  r(M.TEAL, x, 0.30, -0.18, 1.30, 0.045, 0.045, 0.009);
  // Preserve the original teal tool housing and butter coloured round workpiece.
  r(M.TEAL, -1.05, 1.02, 0, 0.30, 0.40, 0.30, 0.018);
  r(M.STEEL, -1.05, 1.18, 0.16, 0.25, 0.035, 0.08, 0.008);
  pull(-1.05, 1.0, 0.157, 0.17);
  label(T.TOOLS, -1.05, 0.87, 0.153, 0.24, 0.08);
  cy(M.BRASS, -0.40, 0.90, 0, 0.20, 0.16, 'y', 16, { bevel: 0.012 });
  cy(M.BUTTER, -0.40, 0.986, 0, 0.155, 0.012, 'y', 14);
  label(T.SIZE, -0.40, 0.994, 0, 0.22, 0.10, 'up');
  r(M.SKY, -0.20, 0.82, 0.20, 0.28, 0.014, 0.16, 0.004);
  label(T.PLAN, -0.20, 0.829, 0.20, 0.27, 0.15, 'up');
  beam(M.NAVY, [-0.77, 0.828, 0.12], [-0.77, 0.828, 0.30], 0.007, 6);
  cy(M.STEEL, -0.75, 0.765, 0.349, 0.022, 0.012, 'z', 8);
  label(T.WORKSHOP, -0.56, 0.766, 0.343, 0.41, 0.065);
  for (const x of [-1.16, -0.94]) screw(x, 1.12, 0.159);
  for (const z of [-0.09, 0.09]) r(M.STEEL, -1.05, 1.227, z, 0.23, 0.04, 0.036, 0.007);
  cy(M.PEACH, -0.77, 0.828, 0.302, 0.008, 0.025, 'z', 6);
  // The original front rail gets proper ground supports and measuring marks.
  beam(M.TEAL, [-0.60, 0.70, 1.10], [0.70, 0.70, 1.10], 0.04, 12);
  for (const x of [-0.60, 0.70]) {
    beam(M.STEEL, [x, 0.12, 1.10], [x, 0.70, 1.10], 0.018);
    r(M.TEAL, x, 0.12, 1.10, 0.23, 0.04, 0.24, 0.012);
  }
  label(T.RULER, 0.05, 0.742, 1.10, 0.80, 0.055, 'up');
}

function toolShelf() {
  const x = 1.0, z = -0.40;
  for (const side of [-1, 1]) r(M.TEAL, x + side * 0.55, 0.95, z, 0.07, 1.70, 0.60, 0.014);
  for (const [level, y] of [0.185, 0.785, 1.385].entries()) {
    r(M.IVORY, x, y, z, 1.10, 0.07, 0.60, 0.012);
    // Keep the original three by three arrangement of mint sheet material.
    for (const dx of [-0.308, 0, 0.308]) {
      for (const dz of [-0.14, 0, 0.14]) r(M.MINT, x + dx, y + 0.225, z + dz,
        0.33, 0.36, 0.035, 0.007);
      r(M.IVORY, x + dx, y + 0.205, -0.237, 0.21, 0.10, 0.008, 0.003);
      label([T.BRACE, T.GAUZE, T.CHECK][level], x + dx, y + 0.205, -0.231, 0.20, 0.09);
      for (const offset of [-0.12, 0.12]) b(M.TEAL, x + dx + offset, y + 0.23, -0.239, 0.004, 0.27, 0.002);
    }
    label(T.SIZE, x, y, -0.097, 0.31, 0.055);
  }
  for (const y of [0.40, 1.0, 1.60]) screw(0.45, y, -0.093);
}

function workshop(row) {
  room(row, T.WORKSHOP, M.MINT, -0.80);
  workbench();
  toolShelf();
}

const BUILDERS = {
  'fac-mf-250-v1': driving, 'fac-mf-446-v1': mammography, 'fac-mf-187-v1': surgery,
  'fac-mf-220-v1': childShelter, 'fac-mf-457-v1': waste, 'fac-mf-248-v1': workshop,
};

export default async function make(row) {
  const build = BUILDERS[row.short];
  if (!build) throw new Error(`Unknown prp009 asset: ${row.short}`);
  build(row);
  return {
    materials: [
      { name: 'Cream clinic walls', texture: 0, color: rgb(P.cream) },
      { name: 'Ivory enamel', texture: 0 }, { name: 'Teal powder coat', texture: 1 },
      { name: 'Mint plastic', texture: 0, color: rgb(P.mint) }, { name: 'Sky blue plastic', texture: 0, color: rgb(P.sky) },
      { name: 'Navy controls', color: rgb(P.navy) }, { name: 'Brushed medical steel', texture: 2 },
      { name: 'Charcoal rubber', color: rgb(P.charcoal) }, { name: 'Warm tiled floor', texture: 3 },
      { name: 'Woven mint upholstery', texture: 4, color: rgb(P.mint) }, { name: 'Butter accents', color: rgb(P.butter) },
      { name: 'Peach accents', color: rgb(P.peach) }, { name: 'Korean signs and equipment graphics', texture: 5 },
      { name: 'Sage panels', color: rgb(P.sage) }, { name: 'Warm brass fittings', color: rgb(P.brass) },
      { name: 'Golden woven linen', texture: 4, color: rgb(P.brass) },
    ],
    textures: [
      await paintTexture(P.ivory, { size: 128, chips: 0.998, under: P.cream, seed: 901 }),
      await paintTexture(clinicalBlue, { size: 128, chips: 0.995, under: P.mint, seed: 902 }),
      await metalTexture(P.steel, { size: 128, seed: 903 }),
      await tileTexture(P.sand, { size: 128, count: 2, grout: P.cream, seed: 904 }),
      await fabricTexture(P.ivory, { size: 128, seed: 905 }), await printAtlas(),
    ],
    bake: { rays: 40, far: 0.32, strength: 0.44 },
  };
}
