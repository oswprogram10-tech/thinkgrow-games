// Bundle prp010: retain the source room shells, furniture and equipment layout.
// All six rooms share these six small textures, including one Korean decal atlas.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, fabricTexture, drawing } from '../../style.mjs';

const ROOM = 0, TEAL = 1, WOOD = 2, METAL = 3, FABRIC = 4, LABEL = 5;
const RUBBER = 6, DARK = 7, BRASS = 8, IVORY = 9, MINT = 10, SAND = 11, SAGE = 12;
const rgb = c => [...c.map(v => v / 255), 1];
const linear = c => [...c.map(v => (v / 255) ** 2.2), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const small = { uv: 0.45, res: 4, seg: 1 };
const soft = { uv: 0.7, res: 0.5, seg: 2 };
const panel = { uv: 0.7, res: 0.65, seg: 1 };
const roomOpt = { uv: 1.4, res: 0.8, seg: 1 };

function rb(mat, x, y, z, w, h, d, r = 0.012, opt = small) {
  return roundedBox(mat, x, y, z, w, h, d, r, opt);
}
function line(mat, x, y, z, w, h, d) {
  return box(mat, x, y, z, w, h, d, { uv: 0.5 });
}
function tube(mat, x, y, z, radius, length, axis = 'y', seg = 10, bevel = 0) {
  const part = cylinder(mat, x, y, z, radius, length, { axis, seg, bevel, res: 2, uv: 0.5 });
  // The kit's z placement reflects its y cylinder; restore outward winding here.
  if (axis === 'z') for (let i = 0; i < part.indices.length; i += 3)
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  return part;
}
function between(mat, a, b, radius = 0.016, seg = 8) {
  const v = a.map((c, k) => b[k] - c), len = Math.hypot(...v);
  const part = tube(mat, 0, 0, 0, radius, len, 'y', seg);
  return transform(part, {
    rotX: Math.asin(v[2] / len) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((c, k) => (c + b[k]) / 2),
  });
}
function screw(x, y, z, axis = 'z') {
  tube(METAL, x, y, z, 0.012, 0.008, axis, 6);
}

// UV regions in the same 512 x 512 atlas for every room.
const CELL = { dialysis: 0, emg: 1, training: 2, rotation: 3, day: 4, ward: 5,
  screen: 6, call: 7, wash: 8, slow: 9, bed: 10, activity: 11,
  towels: 12, chart: 13, check: 14, journal: 15 };
function sticker(key, x, y, z, w, h, facing = '+z') {
  const n = CELL[key], col = n % 2, row = Math.floor(n / 2);
  const part = decal(LABEL, x, y, z, w, h, facing);
  part.uvs = part.uvs.map((v, i) => i % 2
    ? (row * 64 + 1.5 + v * 61) / 512
    : (col * 256 + 1.5 + v * 253) / 512);
  return part;
}
function plaque(key, x, y, z, w = 0.66, h = 0.17) {
  rb(TEAL, x, y, z, w + 0.035, h + 0.035, 0.026, 0.009);
  sticker(key, x, y, z + 0.014, w, h);
}
function clock(x, y, z) {
  tube(TEAL, x, y, z, 0.12, 0.025, 'z', 16);
  tube(IVORY, x, y, z + 0.014, 0.104, 0.008, 'z', 16);
  line(DARK, x, y + 0.027, z + 0.021, 0.009, 0.065, 0.004);
  line(DARK, x + 0.027, y, z + 0.022, 0.06, 0.009, 0.004);
  for (const s of [-1, 1]) line(TEAL, x + s * 0.082, y, z + 0.02, 0.009, 0.016, 0.004);
}

function shell(row, key) {
  // Three source floors are offset because equipment projects past the right wall.
  const cx = { 'fac-mf-197-v1': -0.064, 'fac-mf-230-v1': -0.139, 'fac-mf-221-v1': -0.1 }[row.short] || 0;
  const W = row.short === 'fac-mf-439-v1' ? 5 : 3.6, D = row.d;
  rb(ROOM, cx, 0.05, 0, W, 0.1, D, 0.012, roomOpt);
  rb(ROOM, cx, 0.875, -D / 2 + 0.05, W, 1.55, 0.1, 0.012, roomOpt);
  rb(ROOM, cx - W / 2 + 0.05, 0.875, 0, 0.1, 1.55, D, 0.012, roomOpt);
  rb(ROOM, cx + W / 2 - 0.05, 0.875, -D / 4, 0.1, 1.55, D / 2, 0.012, roomOpt);
  // Coved skirting, a protective wall rail and fine floor joints.
  rb(TEAL, cx, 0.16, -D / 2 + 0.107, W - 0.22, 0.1, 0.024, 0.009);
  rb(TEAL, cx - W / 2 + 0.107, 0.16, 0, 0.024, 0.1, D - 0.22, 0.009);
  rb(TEAL, cx + W / 2 - 0.107, 0.16, -D / 4, 0.024, 0.1, D / 2 - 0.12, 0.009);
  line(IVORY, cx, 0.85, -D / 2 + 0.108, W - 0.25, 0.045, 0.018);
  for (let z = -D / 2 + 0.75; z < D / 2; z += 0.75)
    line(SAND, cx, 0.1005, z, W - 0.24, 0.001, 0.006);
  plaque(key, cx - 0.55, 1.34, -D / 2 + 0.119);
  clock(cx + 1.1, 1.35, -D / 2 + 0.121);
  return cx;
}

function caster(x, z, top = 0.36) {
  rb(TEAL, x, (0.17 + top) / 2, z, 0.044, top - 0.17, 0.044, 0.008);
  rb(METAL, x, 0.166, z, 0.058, 0.06, 0.035, 0.007);
  tube(RUBBER, x, 0.136, z, 0.036, 0.04, 'x', 8);
}
function clinicalBed(x, z, { secure = false } = {}) {
  const w = 0.75, d = 1.45;
  rb(TEAL, x, 0.45, z, w, 0.18, d, 0.035, soft);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) caster(x + sx * 0.3, z + sz * 0.6);
  rb(IVORY, x, 0.615, z, 0.68, 0.11, 1.32, 0.035, soft);
  rb(SAND, x, 0.725, z - 0.43, 0.56, 0.11, 0.32, 0.035, soft);
  rb(MINT, x, 0.697, z + 0.37, 0.65, 0.054, 0.43, 0.018, soft);
  line(IVORY, x, 0.726, z + 0.49, 0.59, 0.003, 0.012);
  line(TEAL, x, 0.727, z + 0.23, 0.59, 0.003, 0.008);
  const railD = secure ? 0.92 : 0.65;
  for (const sx of [-1, 1]) {
    tube(METAL, x + sx * 0.355, 0.81, z, 0.016, railD, 'z', 8);
    for (const sz of [-1, 1]) tube(TEAL, x + sx * 0.355, 0.65, z + sz * (railD / 2 - 0.03), 0.017, 0.3, 'y', 8);
  }
  rb(TEAL, x, 0.44, z + 0.739, 0.27, 0.18, 0.026, 0.009);
  sticker('bed', x, 0.44, z + 0.753, 0.23, 0.085);
  for (const sx of [-1, 1]) screw(x + sx * 0.28, 0.45, z + 0.728);
}

function chair(x, z, { fabric = IVORY } = {}) {
  rb(TEAL, x, 0.51, z, 0.6, 0.12, 0.6, 0.025, soft);
  rb(fabric, x, 0.91, z - 0.26, 0.6, 0.7, 0.1, 0.024, soft);
  for (const sx of [-1, 1]) {
    rb(TEAL, x + sx * 0.24, 0.295, z, 0.045, 0.35, 0.5, 0.009);
    line(RUBBER, x + sx * 0.24, 0.116, z, 0.055, 0.03, 0.48);
    screw(x + sx * 0.24, 0.52, z + 0.303);
  }
  line(TEAL, x, 1.13, z - 0.202, 0.46, 0.012, 0.01);
  rb(MINT, x, 0.58, z + 0.035, 0.51, 0.025, 0.43, 0.008);
}

function desk(x, z, w, { d = 0.68, top = 0.81, mat = IVORY } = {}) {
  rb(mat, x, top - 0.045, z, w, 0.09, d, 0.018, panel);
  for (const sx of [-1, 1]) {
    rb(TEAL, x + sx * (w / 2 - 0.07), 0.41, z, 0.07, 0.62, d - 0.14, 0.012);
    line(RUBBER, x + sx * (w / 2 - 0.07), 0.108, z, 0.075, 0.016, d - 0.15);
  }
  line(TEAL, x, top - 0.034, z + d / 2 + 0.002, w - 0.07, 0.015, 0.008);
  for (const sx of [-1, 1]) line(IVORY, x + sx * w * 0.27, top - 0.034, z + d / 2 + 0.007, 0.035, 0.003, 0.003);
}
function monitor(x, z) {
  rb(DARK, x, 0.827, z, 0.27, 0.024, 0.17, 0.008);
  rb(METAL, x, 0.88, z, 0.06, 0.1, 0.05, 0.007);
  rb(TEAL, x, 1.045, z, 0.75, 0.45, 0.08, 0.022, soft);
  rb(DARK, x, 1.035, z + 0.047, 0.65, 0.34, 0.018, 0.007);
  sticker('screen', x, 1.035, z + 0.058, 0.59, 0.29);
  tube(BRASS, x + 0.29, 0.861, z + 0.047, 0.014, 0.014, 'z', 8);
  for (let i = 0; i < 4; i++) line(DARK, x - 0.2 + i * 0.13, 1.067, z - 0.042, 0.065, 0.1, 0.006);
}
function keyboard(x, z, y = 0.827) {
  rb(DARK, x, y, z, 0.4, 0.024, 0.17, 0.006);
  for (let row = 0; row < 3; row++) line(IVORY, x, y + 0.013, z - 0.055 + row * 0.045, 0.34, 0.002, 0.009);
  for (let col = 0; col < 6; col++) line(TEAL, x - 0.14 + col * 0.055, y + 0.015, z, 0.008, 0.002, 0.12);
}
function cabinet(x, z, w = 0.6, d = 0.6, h = 0.55) {
  rb(TEAL, x, 0.1 + h / 2, z, w, h, d, 0.018, soft);
  rb(IVORY, x, 0.12 + h / 2, z + d / 2 + 0.008, w - 0.04, h - 0.065, 0.018, 0.007);
  rb(METAL, x + w * 0.24, 0.1 + h * 0.63, z + d / 2 + 0.036, 0.025, 0.12, 0.026, 0.008);
  line(DARK, x, 0.13, z + d / 2 + 0.02, w - 0.09, 0.035, 0.008);
  for (const yy of [0.24, 0.54]) line(METAL, x - w / 2 + 0.045, yy, z + d / 2 + 0.019, 0.027, 0.045, 0.009);
}
function bowl(x, y, z) {
  tube(BRASS, x, y, z, 0.2, 0.16, 'y', 16, 0.012);
  tube(BRASS, x, y + 0.083, z, 0.173, 0.008, 'y', 16);
  tube(SAND, x, y + 0.088, z, 0.13, 0.004, 'y', 14);
}
function utilityBox(x, y, z) {
  rb(TEAL, x, y, z, 0.3, 0.4, 0.3, 0.014);
  rb(IVORY, x, y + 0.045, z + 0.156, 0.24, 0.23, 0.016, 0.006);
  line(DARK, x, y + 0.09, z + 0.167, 0.16, 0.018, 0.005);
  rb(TEAL, x, y + 0.217, z, 0.32, 0.034, 0.32, 0.01);
  sticker('towels', x, y - 0.08, z + 0.168, 0.22, 0.06);
}

function dialysis(row) {
  shell(row, 'dialysis');
  // Source low treatment pad, cylindrical filter, long table and twin rails.
  rb(TEAL, -0.784, 0.175, -0.48, 1.5, 0.15, 1.1, 0.03, soft);
  rb(MINT, -0.784, 0.29, -0.48, 1.4, 0.08, 1, 0.025, soft);
  rb(SAND, -1.18, 0.362, -0.48, 0.36, 0.09, 0.72, 0.025, soft);
  rb(IVORY, -0.49, 0.348, -0.48, 0.35, 0.034, 0.91, 0.012);
  line(TEAL, -0.49, 0.368, -0.07, 0.31, 0.003, 0.013);
  rb(IVORY, 0.764, 0.41, -0.54, 2.2, 0.22, 1.2, 0.027, soft);
  for (const x of [-0.136, 1.664]) rb(TEAL, x, 0.15, -0.54, 0.15, 0.3, 0.9, 0.017);
  line(TEAL, 0.764, 0.35, 0.065, 2.05, 0.018, 0.012);
  for (let i = 0; i < 3; i++) {
    const x = 0.1 + i * 0.65;
    line(SAND, x + 0.3, 0.42, 0.063, 0.008, 0.15, 0.008);
    rb(METAL, x, 0.43, 0.09, 0.18, 0.023, 0.035, 0.008);
  }
  tube(TEAL, 0.116, 0.45, -0.48, 0.268, 0.04, 'y', 16, 0.008);
  tube(TEAL, 0.116, 0.06, -0.48, 0.33, 0.12, 'y', 16, 0.012);
  tube(IVORY, 0.116, 0.62, -0.48, 0.25, 1, 'y', 18, 0.02);
  tube(TEAL, 0.116, 1.155, -0.48, 0.23, 0.07, 'y', 18, 0.012);
  rb(DARK, 0.116, 0.89, -0.229, 0.26, 0.2, 0.025, 0.009);
  sticker('screen', 0.116, 0.89, -0.215, 0.22, 0.14);
  for (const x of [0.04, 0.19]) tube(BRASS, x, 0.705, -0.224, 0.024, 0.019, 'z', 10);
  for (let i = 0; i < 3; i++) line(TEAL, 0.116, 0.56 + i * 0.027, -0.228, 0.17, 0.009, 0.008);
  rb(IVORY, -1.334, 1.05, -0.48, 0.12, 1.5, 0.12, 0.02);
  rb(IVORY, -0.989, row.h - 0.03, -0.48, 0.81, 0.06, 0.12, 0.018);
  rb(MINT, -0.95, 1.52, -0.48, 0.21, 0.32, 0.065, 0.018, soft);
  line(IVORY, -0.95, 1.52, -0.44, 0.1, 0.17, 0.008);
  between(METAL, [-0.95, 1.68, -0.48], [-0.95, 1.8, -0.48], 0.009);
  between(TEAL, [-0.95, 1.35, -0.48], [-0.95, 0.69, -0.48], 0.009);
  between(TEAL, [-0.95, 0.69, -0.48], [-0.25, 0.54, -0.48], 0.009);
  between(SAND, [-0.1, 0.75, -0.32], [-0.4, 0.52, -0.22], 0.012);
  for (const z of [-1.09, 0.01]) {
    rb(TEAL, 0.764, 1.1, z, 1.8, 0.07, 0.07, 0.02);
    tube(METAL, 1.6, 0.79, z, 0.018, 0.58, 'y', 8);
    screw(1.6, 1.105, z + 0.037);
  }
  sticker('check', 0.95, 0.525, -0.62, 0.32, 0.13, 'up');
  sticker('chart', 0.75, 0.37, 0.068, 0.28, 0.065);
}

function emg(row) {
  shell(row, 'emg');
  clinicalBed(0, 0.2);
  desk(1, -0.5, 0.7);
  monitor(1, -0.68);
  keyboard(1, -0.32);
  // Keep the original articulated arm: console -> high elbow -> patient probe.
  between(TEAL, [1, 1, -0.5], [0.7, 1.3, 0], 0.025);
  between(TEAL, [0.7, 1.3, 0], [0, 0.9, 0.1], 0.025);
  tube(BRASS, 0.7, 1.3, 0, 0.042, 0.045, 'z', 10);
  tube(METAL, 0, 0.884, 0.1, 0.028, 0.045, 'y', 10);
  between(DARK, [0.04, 0.9, 0.11], [0.1, 0.7, 0.14], 0.008);
  for (const x of [-0.14, 0.14]) {
    tube(METAL, x, 0.682, 0.12, 0.035, 0.014, 'y', 10);
    between(TEAL, [x, 0.69, 0.12], [0.1, 0.71, 0.19], 0.006, 6);
  }
  rb(IVORY, 1.25, 0.85, -0.3, 0.075, 0.08, 0.09, 0.012);
  sticker('chart', 0.95, 0.814, -0.3, 0.22, 0.14, 'up');
  plaque('check', -1.16, 0.96, -1.377, 0.38, 0.13);
}

function occupational(row) {
  shell(row, 'training');
  // Two cupboard bases and the open central knee space of the original counter.
  for (const x of [-0.7, 0.7]) cabinet(x, -0.7);
  rb(IVORY, 0, 0.7, -0.7, 2, 0.1, 0.65, 0.024, soft);
  rb(METAL, 0.36, 0.758, -0.7, 0.5, 0.018, 0.39, 0.016);
  rb(DARK, 0.36, 0.769, -0.7, 0.41, 0.006, 0.3, 0.01);
  rb(IVORY, 0.36, 0.774, -0.7, 0.32, 0.006, 0.23, 0.009);
  tube(METAL, 0.36, 0.88, -0.93, 0.02, 0.22, 'y', 10);
  tube(METAL, 0.36, 0.984, -0.855, 0.021, 0.15, 'z', 10);
  tube(METAL, 0.36, 0.96, -0.78, 0.021, 0.06, 'y', 10);
  rb(MINT, 0.8, 0.84, -0.72, 0.1, 0.17, 0.1, 0.015);
  rb(IVORY, 0.82, 0.936, -0.72, 0.14, 0.027, 0.035, 0.008);
  rb(FABRIC, -0.63, 0.77, -0.66, 0.36, 0.045, 0.3, 0.012);
  line(TEAL, -0.63, 0.794, -0.56, 0.32, 0.002, 0.014);
  sticker('wash', 0.62, 1.2, -1.396, 0.54, 0.17);
  desk(-1, 0, 0.8);
  utilityBox(-1.35, 1.02, 0);
  bowl(-0.7, 0.9, 0);
  // Original low practice step and the separate high-backed chair.
  rb(WOOD, 0, 0.225, 0.8, 1, 0.25, 0.7, 0.025, soft);
  for (const z of [0.58, 0.8, 1.02]) line(TEAL, 0, 0.351, z, 0.83, 0.003, 0.027);
  sticker('slow', 0, 0.24, 1.152, 0.47, 0.12);
  chair(0.8, 0.5);
  for (const sx of [-1, 1]) rb(METAL, 0.8 + sx * 0.27, 0.72, 0.5, 0.025, 0.025, 0.32, 0.009);
}

function annulus(cx, y, cz) {
  // One continuous, softly bevelled annulus instead of overlapping tube segments.
  const seg = 40, profile = [[0.785, 0.1], [0.8, 0.085], [0.8, -0.085], [0.785, -0.1],
    [0.665, -0.1], [0.65, -0.085], [0.65, 0.085], [0.665, 0.1]];
  const normals = [[0.707, 0.707], [1, 0], [1, 0], [0.707, -0.707],
    [-0.707, -0.707], [-1, 0], [-1, 0], [-0.707, 0.707]];
  const positions = [], ns = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a), [r, dy] = profile[j];
    positions.push(cx + r * c, y + dy, cz + r * s);
    ns.push(c * normals[j][0], normals[j][1], s * normals[j][0]);
    uvs.push((cx + r * c) / 0.7, (cz + r * s) / 0.7);
  }
  for (let j = 0; j < profile.length; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = ((j + 1) % profile.length) * (seg + 1) + i;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  allParts().push({ material: IVORY, positions, normals: ns, uvs, indices,
    box: { min: [cx - 0.8, y - 0.1, cz - 0.8], max: [cx + 0.8, y + 0.1, cz + 0.8] } });
}

function vestibular(row) {
  shell(row, 'rotation');
  rb(TEAL, 0, 0.11, 0, 1.4, 0.02, 1.4, 0.009);
  chair(0, 0);
  annulus(0, 1.2, 0);
  for (const sx of [-1, 1]) {
    tube(METAL, sx * 0.715, 0.65, 0, 0.024, 1.06, 'y', 10);
    rb(TEAL, sx * 0.715, 0.15, 0, 0.13, 0.05, 0.18, 0.012);
    rb(TEAL, sx * 0.27, 0.78, 0.18, 0.035, 0.035, 0.25, 0.011);
  }
  for (const [x, z] of [[0.72, 0], [-0.72, 0], [0, 0.72], [0, -0.72]]) screw(x, 1.303, z, 'y');
  line(DARK, 0, 0.6, 0.07, 0.49, 0.022, 0.075);
  rb(DARK, 0, 1.15, -0.191, 0.29, 0.12, 0.025, 0.014);
  rb(TEAL, 0.72, 0.92, 0.02, 0.25, 0.2, 0.08, 0.018);
  sticker('check', 0.72, 0.944, 0.062, 0.2, 0.07);
  tube(BRASS, 0.72, 0.87, 0.067, 0.023, 0.018, 'z', 10);
  sticker('slow', 0, 0.124, 0.5, 0.5, 0.15, 'up');
}

function dayHospital(row) {
  shell(row, 'day');
  clinicalBed(-0.859, -0.48);
  chair(-1.509, -0.28);
  // Source short bed divider, tall frame, curtain, and projecting control box.
  rb(SAND, -0.259, 0.75, -0.88, 0.09, 1.3, 0.7, 0.018, panel);
  for (const x of [-0.261, 1.639]) rb(IVORY, x, 1.1, -0.54, 0.18, 2.2, 0.3, 0.024, panel);
  rb(TEAL, 0.689, row.h - 0.1, -0.54, 2.1, 0.2, 0.35, 0.025, panel);
  rb(MINT, 0.689, 1, -0.54, 1.6, 1.3, 0.1, 0.025, panel);
  for (let i = 0; i < 6; i++) {
    const x = 0.02 + i * 0.265;
    line(MINT, x, 1, -0.48, 0.032, 1.21, 0.025);
    between(METAL, [x, 1.65, -0.54], [x, 2.19, -0.54], 0.006, 6);
    tube(METAL, x, 2.17, -0.54, 0.034, 0.075, 'z', 8);
  }
  line(IVORY, 0.689, 0.4, -0.483, 1.48, 0.018, 0.006);
  sticker('day', 0.689, 2.3, -0.363, 0.8, 0.14);
  rb(TEAL, 1.789, 0.25, -0.54, 0.3, 0.5, 0.3, 0.018);
  sticker('call', 1.789, 0.34, -0.388, 0.23, 0.09);
  for (let i = 0; i < 3; i++) line(DARK, 1.789, 0.16 + i * 0.04, -0.387, 0.17, 0.009, 0.005);
  desk(-0.109, -0.08, 0.6);
  monitor(-0.109, -0.26);
  keyboard(-0.109, 0.08);
  // Preserve the green activity mat, desk, low side panels, box and gold bowl.
  rb(SAGE, -0.139, 0.11, 0.66, 1.8, 0.02, 1.4, 0.009);
  desk(-0.139, 0.66, 0.9);
  for (const x of [-0.839, 0.561]) {
    rb(IVORY, x, 0.42, 0.66, 0.18, 0.6, 1.1, 0.018, panel);
    line(TEAL, x, 0.727, 0.66, 0.14, 0.014, 1.02);
  }
  utilityBox(-0.489, 1.02, 0.66);
  bowl(0.161, 0.9, 0.66);
  sticker('journal', -0.12, 0.815, 0.77, 0.24, 0.17, 'up');
  line(BRASS, -0.16, 0.824, 0.88, 0.23, 0.012, 0.012);
}

function acute(row) {
  shell(row, 'ward');
  clinicalBed(-0.1, 0.2, { secure: true });
  for (const x of [-1.3, 1.1]) {
    rb(SAND, x, 0.75, 0, 0.15, 1.3, 1.8, 0.02, soft);
    rb(IVORY, x, 1.395, 0, 0.16, 0.03, 1.72, 0.009);
    line(TEAL, x, 0.17, 0.91, 0.1, 0.1, 0.01);
  }
  sticker('bed', -1.218, 1.13, 0.17, 0.46, 0.15, '+x');
  // Call plate is attached to the inner face of the original right partition.
  rb(TEAL, 1.012, 0.94, 0.45, 0.026, 0.22, 0.25, 0.008);
  sticker('call', 0.997, 0.99, 0.45, 0.21, 0.09, '-x');
  tube(BRASS, 0.99, 0.88, 0.45, 0.025, 0.02, 'x', 10);
  desk(1.5, -0.6, 0.8);
  monitor(1.5, -0.78);
  keyboard(1.5, -0.42);
  sticker('chart', 1.5, 0.815, -0.38, 0.28, 0.14, 'up');
  rb(IVORY, -0.1, 1.02, -1.365, 0.44, 0.12, 0.06, 0.014);
  line(TEAL, -0.1, 1.02, -1.328, 0.31, 0.022, 0.018);
}

async function texturesAndMaterials() {
  const p = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
  const titles = ['투석실', '근전도 검사', '생활훈련', '회전검사', '마음쉼터', '안정병실',
    '', '호출', '손 씻기', '천천히', '01 · 병상', '오늘의 활동', '수건', '기록', '안전 확인', '마음 일기'];
  let art = '';
  for (let i = 0; i < titles.length; i++) {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    art += `<g transform="translate(${x} ${y})"><rect width="256" height="64" fill="${p.ivory}"/>`;
    if (i === 6) {
      art += `<rect width="256" height="64" fill="${p.navy}"/><path d="M7 43H40L48 34L57 50L68 13L78 43H104L113 33L124 44H160L169 27L180 43H246" fill="none" stroke="${p.mint}" stroke-width="3"/><text x="14" y="19" font-size="14" fill="${p.ivory}">검사 중</text><text x="217" y="20" font-size="17" fill="${p.butter}">72</text>`;
    } else if (i === 13 || i === 15) {
      art += `<rect x="5" y="5" width="246" height="54" rx="5" fill="${p.ivory}" stroke="${p.teal}" stroke-width="2"/><text x="47" y="26" font-size="18" fill="${p.navy}">${titles[i]}</text><path d="M20 39H230M20 48H180" stroke="${p.teal}" stroke-width="2"/><circle cx="26" cy="23" r="10" fill="${p.butter}"/>`;
    } else {
      art += `<rect x="5" y="5" width="246" height="54" rx="7" fill="none" stroke="${i === 7 ? p.clay : p.teal}" stroke-width="3"/><text x="128" y="43" font-size="${i < 6 ? 34 : 30}" fill="${p.navy}" text-anchor="middle">${titles[i]}</text>`;
    }
    art += '</g>';
  }
  return {
    textures: [
      await paintTexture(PALETTE.cream, { seed: 301, size: 128, chips: 0.998 }),
      await paintTexture(PALETTE.teal, { seed: 302, size: 128, chips: 0.996 }),
      await woodTexture('birch', { seed: 303, size: 128, marks: true }),
      await metalTexture(PALETTE.steel, { seed: 304, size: 128 }),
      await fabricTexture(PALETTE.ivory, { seed: 305, size: 128 }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${art}</g></svg>`, 512, 512),
    ],
    materials: [
      { name: 'Warm cream painted room', texture: 0 },
      { name: 'Deep teal powder coat', texture: 1, color: rgb(PALETTE.sky) },
      { name: 'Birch activity furniture', texture: 2 },
      { name: 'Brushed clinical fittings', texture: 3 },
      { name: 'Clean woven linen', texture: 4 },
      { name: 'Shared Korean signs and instruments', texture: 5 },
      { name: 'Rubber wheels and feet', color: rgb(PALETTE.charcoal) },
      { name: 'Navy controls and cable', color: rgb(PALETTE.navy) },
      { name: 'Warm gold hardware', texture: 3, color: linear(PALETTE.brass) },
      { name: 'Ivory enamel', texture: 0, color: rgb(PALETTE.ivory) },
      { name: 'Mint woven upholstery', texture: 4, color: linear(PALETTE.teal) },
      { name: 'Sand woven padding', texture: 4, color: rgb(PALETTE.sand) },
      { name: 'Sage activity mat', texture: 4, color: linear(PALETTE.sage).map((v, i) => i < 3 ? v * PALETTE.sage[i] / 255 : v) },
    ],
  };
}

const BUILDERS = { 'fac-mf-197-v1': dialysis, 'fac-mf-442-v1': emg,
  'fac-mf-244-v1': occupational, 'fac-mf-439-v1': vestibular,
  'fac-mf-230-v1': dayHospital, 'fac-mf-221-v1': acute };

export default async function make(row) {
  const build = BUILDERS[row.short];
  if (!build) throw new Error(`prp010: unknown asset ${row.short}`);
  const out = await texturesAndMaterials();
  build(row);
  return out;
}
