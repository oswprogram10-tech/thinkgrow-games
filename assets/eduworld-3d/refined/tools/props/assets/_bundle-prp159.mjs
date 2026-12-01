// prp159: preserve each source vehicle's proportions, orientation and material placement.
// Source GLBs use white material factors and LINEAR COLOR_0 values. Keep those values
// as material factors; neutral finish textures must not apply another sRGB conversion.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, paintTexture, woodTexture, drawing } from '../../style.mjs';

// Sampled independently from all six original GLBs, including their wheel references.
const SOURCE = {
  'v96-airport-baggage-tug-001-v1': {
    body: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
    wheels: [0.436, -0.812], stripes: 1, number: 1,
  },
  'v96-airport-baggage-tug-003-v1': {
    body: [0.68668532371521, 0.5028864741325378, 0.577580451965332],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
    wheels: [0.55665, -0.84495], stripes: 3, number: 3,
  },
  'v96-airport-baggage-tug-002-v1': {
    body: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
    wheels: [0.4936, -0.8312], stripes: 2, number: 2,
  },
  'v96-baggage-trailer-001-v1': {
    body: [0.4507857859134674, 0.5972017645835876, 0.6444796919822693],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
    wood: [0.6038273572921753, 0.4507857859134674, 0.28744083642959595],
    wheels: [0.9925547983011165, -0.28744520169888355], bed: 2, stripes: 1, number: 1,
  },
  'v96-baggage-trailer-003-v1': {
    body: [0.68668532371521, 0.5028864741325378, 0.577580451965332],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
    wood: [0.6038273572921753, 0.4507857859134674, 0.28744083642959595],
    wheels: [1.0135547983011164, -0.4584452016988835], bed: 2.3, stripes: 3, number: 3,
  },
  'v96-baggage-trailer-002-v1': {
    body: [0.5457244515419006, 0.6172065734863281, 0.3967552185058594],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
    wood: [0.6038273572921753, 0.4507857859134674, 0.28744083642959595],
    wheels: [1.0030547983011164, -0.37294520169888346], bed: 2.15, stripes: 2, number: 2,
  },
};
// These secondary colours were also checked in every source, rather than inferred
// from the painted-body palette. Ivory wheel discs remain ivory; wood stays tan.
const STEEL = [0.3324515223503113, 0.40724021196365356, 0.43965718150138855];
const WINDOW = [0.5583403706550598, 0.7758222222328186, 0.8227857351303101];
const HANDLE = [0.9046611785888672, 0.8631572127342224, 0.7605245113372803];
const MIRROR_ARM = [0.03433980792760849, 0.07036009430885315, 0.12477181851863861];
const M = { body: 0, rubber: 1, frame: 2, ivory: 3, steel: 4, surface: 5, label: 6, seam: 7, handle: 8, arm: 9, paintJoint: 10, ivoryJoint: 11 };
const rgba = (c) => [...c, 1];
const mul = (c, a) => c.map((v) => v * a);
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const rb = (m, x, y, z, w, h, d, r = 0.008, opts = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 0.7, uv: 0.5, ...opts });
const cy = (m, x, y, z, radius, length, axis = 'y', opts = {}) =>
  cylinder(m, x, y, z, radius, length, { axis, seg: 8, res: 2, bevel: 0, ...opts });

// A single atlas is identical in every GLB. Colour-independent finish, tyre and
// glass/wood textures are likewise reused, with source colours in the materials.
let atlas;
function fleetAtlas() {
  return atlas ??= drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${hex(PALETTE.ivory)}"/>
    ${Array.from({ length: 8 }, (_, i) => {
      const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
      const text = i < 3 ? '공항 견인' : i < 6 ? '수하물 운반' : i === 6 ? '천천히 · 안전 운행' : '정기 점검 확인';
      const code = i < 3 ? `T-0${i + 1}` : i < 6 ? `B-0${i - 2}` : i === 6 ? '10 km/h' : '✓ OK';
      return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="250" height="58" rx="6" fill="none" stroke="${hex(PALETTE.steel)}" stroke-width="2"/>
        <path d="M14 17h10m-5-5v10" stroke="${hex(PALETTE.teal)}" stroke-width="3"/>
        <text x="32" y="27" font-family="WenQuanYi Zen Hei" font-size="21" fill="#4b605f">${text}</text>
        <text x="242" y="51" text-anchor="end" font-family="sans-serif" font-weight="bold" font-size="22" fill="#536578">${code}</text>
        <path d="M14 43h72m-72 5h49" stroke="#b9bcb2" stroke-width="2"/></g>`;
    }).join('')}
  </svg>`, 512, 256);
}

function sticker(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.label, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (row + v * 0.96 + 0.02) / 4 : (col + v * 0.98 + 0.01) / 2);
  return p;
}

function wheel(row, s, z, side) {
  const tug = !s.bed, radius = tug ? 0.22423341980181943 : 0.21448414068000118;
  const tireX = tug ? 0.51 : 0.52, discX = tug ? 0.583 : 0.593;
  cy(M.rubber, side * tireX, radius, z, radius, 0.13, 'x', { seg: 12, bevel: 0.012, uv: 0.24 });
  cy(M.ivory, side * discX, radius, z, tug ? 0.138 : 0.132, 0.028, 'x', { seg: 12, bevel: 0.004 });
  cy(M.steel, side * (row.w / 2 - 0.01), radius, z, radius * 0.27, 0.02, 'x', { seg: 8 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    cy(M.frame, side * (row.w / 2 - 0.006), radius + Math.sin(a) * radius * 0.40,
      z + Math.cos(a) * radius * 0.40, 0.010, 0.011, 'x', { seg: 4 });
  }
}

function wheels(row, s) {
  for (const z of s.wheels) {
    cy(M.frame, 0, s.bed ? 0.21448 : 0.22423, z, 0.035, row.w - 0.16, 'x');
    for (const side of [-1, 1]) wheel(row, s, z, side);
  }
}

function eye(x, y, z, outer = 0.045, inner = 0.023) {
  // A real open tow eye, using a small annulus rather than a solid black cap.
  const p = decal(M.steel, x, y, z, outer * 2, outer * 2, 'up');
  p.positions = []; p.normals = []; p.uvs = []; p.indices = []; p.decal = false;
  const n = 12;
  for (let i = 0; i <= n; i++) for (const r of [outer, inner]) {
    const a = i / n * Math.PI * 2;
    p.positions.push(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
    p.normals.push(0, 1, 0); p.uvs.push((Math.cos(a) * r + x) / 0.5, (Math.sin(a) * r + z) / 0.5);
  }
  for (let i = 0; i < n; i++) { const k = i * 2; p.indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  transform(p, {});
  return p;
}

function cabShell(cabZ) {
  const base = 0.8142334198018194, height = 0.39, depth = 0.6912;
  const p = rb(M.body, 0, base + height / 2, cabZ, 0.7553, height, depth, 0.016, { seg: 2, res: 0.5 });
  // The source has a 19 cm front rake and an 8 cm rear rake, not a vertical cab.
  for (let i = 0; i < p.positions.length; i += 3) {
    const z = p.positions[i + 2] - cabZ, t = (p.positions[i + 1] - base) / height;
    const scale = 1 - 0.27 / depth * t, dzdy = (0.055 - 0.27 / depth * z) / height;
    p.positions[i + 2] = cabZ + z * scale + 0.055 * t;
    const n = [p.normals[i], p.normals[i + 1] - dzdy * p.normals[i + 2] / scale, p.normals[i + 2] / scale];
    const length = Math.hypot(...n);
    p.normals.splice(i, 3, ...n.map((v) => v / length));
  }
  transform(p, {});
  rb(M.body, 0, 1.19323, cabZ + 0.055, 0.778, 0.022, 0.445, 0.01);
  const y = 1.0142334198018194, angle = Math.atan(0.19 / 0.39) * 180 / Math.PI;
  const front = decal(M.surface, 0, y, cabZ - 0.25616, 0.64956, Math.hypot(0.26, 0.12667), '-z');
  transform(front, { rotX: angle, about: [0, y, cabZ - 0.25616] });
  const back = decal(M.surface, 0, y, cabZ + 0.31257, 0.64956, Math.hypot(0.26, 0.05333), '+z');
  transform(back, { rotX: -Math.atan(0.08 / 0.39) * 180 / Math.PI, about: [0, y, cabZ + 0.31257] });
  for (const side of [-1, 1]) {
    const p = decal(M.surface, side * 0.38365, y, cabZ, 0.58, 0.26, side > 0 ? '+x' : '-x');
    const frontBottom = cabZ - 0.2965, backBottom = cabZ + 0.3172;
    const frontTop = cabZ - 0.1698, backTop = cabZ + 0.2639;
    const corners = side > 0
      ? [[backBottom, y - 0.13], [frontBottom, y - 0.13], [frontTop, y + 0.13], [backTop, y + 0.13]]
      : [[frontBottom, y - 0.13], [backBottom, y - 0.13], [backTop, y + 0.13], [frontTop, y + 0.13]];
    p.positions = corners.flatMap(([z, cy]) => [side * 0.38365, cy, z]);
    transform(p, {});
  }
  // Fine wiper on the sloping windscreen, and the original coloured mirrors.
  const wiper = rb(M.arm, 0.065, 0.930, cabZ - 0.304, 0.28, 0.009, 0.009, 0.003);
  transform(wiper, { rotZ: -9, about: [0.065, 0.930, cabZ - 0.304] });
  for (const side of [-1, 1]) {
    rb(M.arm, side * 0.43265, 0.89423, cabZ - 0.1756, 0.11, 0.024, 0.024, 0.006);
    rb(M.body, side * 0.49765, 0.91423, cabZ - 0.1756, 0.11, 0.08, 0.1, 0.014);
    rb(M.surface, side * 0.49765, 0.916, cabZ - 0.122, 0.080, 0.053, 0.004, 0.002);
    rb(M.ivory, side * 0.3818, 0.85423, cabZ, 0.035, 0.025, 0.16, 0.006);
    rb(M.handle, side * 0.424, 0.772, cabZ + 0.13, 0.018, 0.024, 0.13, 0.006);
    // A narrow door shut line and tiny hinge blocks, on the coloured cab base.
    box(M.seam, side * 0.416, 0.688, cabZ + 0.285, 0.002, 0.23, 0.004);
    for (const yy of [0.62, 0.78]) rb(M.steel, side * 0.421, yy, cabZ - 0.275, 0.012, 0.028, 0.025, 0.004);
  }
}

function tug(row, s) {
  const bodyZ = row.d / 2 - 1.13, cabZ = row.d / 2 - 1.61, backZ = row.d / 2 - 0.255;
  wheels(row, s);
  rb(M.frame, 0, 0.27023, (s.wheels[0] + s.wheels[1]) / 2, 0.7548, 0.12, s.wheels[0] - s.wheels[1] + 0.43, 0.017);
  rb(M.body, 0, 0.51423, bodyZ, 1, 0.43, 1.75, 0.031, { seg: 2 });
  rb(M.body, 0, 0.67423, cabZ, 0.83, 0.30, 0.72, 0.021);
  cabShell(cabZ);
  // The +z equipment deck stays completely open, including on the sage variant.
  for (let i = 0; i < s.stripes; i++) rb(M.ivory, 0, 0.75423, cabZ + 1.05 - i * 0.16, 0.66, 0.035, 0.08, 0.009);
  // Flush battery-access cover: a hairline joint with four quarter-turn fasteners.
  const hatchZ = cabZ + 0.88;
  for (const side of [-1, 1]) {
    decal(M.seam, side * 0.407, 0.730, hatchZ, 0.004, 0.62, 'up');
    decal(M.seam, 0, 0.730, hatchZ + side * 0.31, 0.814, 0.004, 'up');
    for (const dz of [-0.26, 0.26]) cy(M.steel, side * 0.374, 0.731, hatchZ + dz, 0.010, 0.003, 'y', { seg: 4 });
  }
  // Original short coupling extends at +z, opposite the cab's driving direction.
  cy(M.steel, 0, 0.31423, row.d / 2 - 0.115, 0.045, 0.23, 'z', { seg: 12 });
  rb(M.steel, 0, 0.333, backZ + 0.054, 0.14, 0.035, 0.10, 0.009);
  cy(M.ivory, 0, 0.374, backZ + 0.054, 0.018, 0.065, 'y', { seg: 6 });
  rb(M.frame, 0, 0.314, bodyZ - 0.872, 0.85, 0.065, 0.075, 0.019);
  // Rear lamps, side access vents, ID plates and inspection stickers.
  for (const side of [-1, 1]) {
    rb(M.ivory, side * 0.387, 0.525, backZ + 0.005, 0.10, 0.052, 0.016, 0.008);
    rb(M.handle, side * 0.387, 0.525, backZ + 0.015, 0.071, 0.032, 0.006, 0.003);
    sticker(s.number - 1, side * 0.501, 0.590, bodyZ + 0.31, 0.31, 0.085, side > 0 ? '+x' : '-x');
    for (let i = 0; i < 4; i++) decal(M.seam, side * 0.501, 0.43 + i * 0.022, bodyZ + 0.35, 0.21, 0.007, side > 0 ? '+x' : '-x');
    cy(M.steel, side * 0.502, 0.425, bodyZ + 0.49, 0.010, 0.006, 'x', { seg: 4 });
  }
  sticker(s.number - 1, 0, 0.59, backZ + 0.001, 0.31, 0.085);
  sticker(6, 0, 0.45, bodyZ - 0.876, 0.24, 0.062, '-z');
  sticker(7, 0.20, 0.732, bodyZ + 0.62, 0.13, 0.045, 'up');
  // Warm recessed headlamps and a small radiator intake at the driving end.
  for (const side of [-1, 1]) {
    rb(M.ivory, side * 0.335, 0.585, bodyZ - 0.88, 0.115, 0.078, 0.018, 0.014);
    decal(M.handle, side * 0.335, 0.585, bodyZ - 0.890, 0.082, 0.043, '-z');
  }
  for (let i = 0; i < 4; i++) decal(M.seam, 0, 0.56 + i * 0.024, bodyZ - 0.876, 0.24, 0.006, '-z');
  // Folded cab-roof gutter, in the same paint colour, and a washer/wiper pivot.
  for (const side of [-1, 1]) decal(M.paintJoint, side * 0.390, 1.190, cabZ + 0.055, 0.40, 0.004, side > 0 ? '+x' : '-x');
  cy(M.steel, 0.19, 0.914, cabZ - 0.318, 0.012, 0.008, 'z', { seg: 4 });
}

function trailer(row, s) {
  const bedZ = row.d / 2 - s.bed / 2, front = bedZ - s.bed / 2, back = row.d / 2;
  wheels(row, s);
  // Only a thin central chassis and two slim, high edge bearers: no low slab.
  rb(M.frame, 0, 0.25848, bedZ, 0.7696, 0.12, s.bed * 0.86, 0.012);
  for (const side of [-1, 1]) rb(M.steel, side * 0.46, 0.437, bedZ, 0.028, 0.034, s.bed - 0.05, 0.006);
  rb(M.surface, 0, 0.47948, bedZ, 1.04, 0.05, s.bed, 0.008);
  for (const side of [-1, 1]) rb(M.body, side * 0.504, 0.60448, bedZ, 0.032, 0.30, s.bed, 0.009);
  for (const z of [front + 0.016, back - 0.018]) rb(M.body, 0, 0.60448, z, 1.04, 0.30, 0.032, 0.009);
  for (let i = 0; i < s.stripes; i++) rb(M.ivory, 0.312 - i * 0.312, 0.60448, front - 0.004, 0.03, 0.24, 0.012, 0.003);
  // Long, exposed steel drawbar with an open coupling eye and pivot pin at -z.
  const tip = -row.d / 2;
  rb(M.steel, 0, 0.26448, tip + 0.39, 0.066, 0.056, 0.65, 0.011);
  eye(0, 0.294, tip + 0.045);
  cy(M.steel, 0, 0.276, tip + 0.70, 0.063, 0.035, 'y');
  cy(M.ivory, 0, 0.303, tip + 0.70, 0.018, 0.025, 'y', { seg: 6 });
  // Long warm timber planks, with restrained seams; the colour is from this GLB.
  for (const x of [-0.288, -0.096, 0.096, 0.288]) box(M.seam, x, 0.505, bedZ, 0.002, 0.0015, s.bed - 0.07);
  for (const x of [-0.37, 0.37]) for (const z of [front + 0.13, bedZ, back - 0.13])
    cy(M.steel, x, 0.506, z, 0.009, 0.002, 'y', { seg: 4 });
  for (const side of [-1, 1]) {
    sticker(s.number + 2, side * 0.522, 0.615, bedZ, 0.31, 0.086, side > 0 ? '+x' : '-x');
    for (const z of [front + 0.11, back - 0.11]) {
      // Drop-side corner hinges, silver rivets and upper tie-down eyes.
      rb(M.steel, side * 0.525, 0.526, z, 0.012, 0.072, 0.041, 0.004);
      cy(M.ivory, side * 0.534, 0.545, z, 0.012, 0.009, 'x', { seg: 6 });
      cy(M.ivory, side * 0.534, 0.505, z, 0.010, 0.009, 'x', { seg: 6 });
      eye(side * 0.46, 0.757, z, 0.026, 0.014);
    }
  }
  sticker(s.number + 2, 0, 0.614, back - 0.001, 0.29, 0.08);
  sticker(6, 0, 0.612, front - 0.011, 0.23, 0.062, '-z');
  for (const side of [-1, 1]) decal(M.handle, side * 0.39, 0.595, back - 0.0005, 0.070, 0.025, '+z');
  if (s.number > 1) {
    for (const side of [-1, 1]) for (const dz of [-0.83, 0.83]) {
      cy(M.steel, side * 0.47, 0.93448, bedZ + dz, 0.023, 0.92, 'y');
      box(M.steel, side * 0.47, 0.763, bedZ + dz, 0.058, 0.018, 0.060);
    }
    rb(M.body, 0, 1.41448, bedZ, 1.08, 0.055, 1.95, 0.012, { seg: 2 });
    for (const side of [-1, 1]) {
      decal(M.paintJoint, side * 0.541, 1.409, bedZ, 1.88, 0.004, side > 0 ? '+x' : '-x');
      decal(M.paintJoint, 0, 1.409, bedZ + side * 0.976, 0.99, 0.004, side > 0 ? '+z' : '-z');
      for (const x of [-0.47, 0.47]) cy(M.steel, x, 1.414, bedZ + side * 0.977, 0.009, 0.004, 'z', { seg: 4 });
    }
    // Pink source's ivory end screen is at +z, across the bed, not on a side.
    if (s.number === 3) {
      rb(M.ivory, 0, 0.93448, bedZ + 0.94, 1.01, 0.88, 0.035, 0.008);
      for (const side of [-1, 1]) {
        decal(M.ivoryJoint, side * 0.47, 0.94, bedZ + 0.958, 0.004, 0.76, '+z');
        decal(M.ivoryJoint, 0, 0.94 + side * 0.38, bedZ + 0.958, 0.94, 0.004, '+z');
      }
      sticker(7, 0, 1.08, bedZ + 0.958, 0.24, 0.066, '+z');
    }
    // Small checked bags leave the open bed, drawbar and canopy legible.
    for (const [i, x] of [-0.21, 0.20].entries()) {
      const z = bedZ - 0.14 + i * 0.24;
      rb(M.ivory, x, 0.585, z, 0.23, 0.16, 0.30, 0.022);
      rb(M.steel, x, 0.667, z, 0.095, 0.015, 0.022, 0.005);
      box(M.handle, x, 0.586, z, 0.026, 0.166, 0.306);
      sticker(7, x + 0.055, 0.669, z + 0.05, 0.075, 0.027, 'up');
    }
  }
}

function fitToCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = [0, 1, 2].map((k) => p.normals[i + k] / scale[k]), len = Math.hypot(...n);
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = n[k] / len; }
    }
    transform(p, {});
    // sizeCheck must use actual physical bounds for tiny planar annuli as well.
    if (!p.decal) for (let k = 0; k < 3; k++) {
      const values = p.positions.filter((_, i) => i % 3 === k);
      p.box.min[k] = Math.min(...values); p.box.max[k] = Math.max(...values);
    }
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
}

export default async function make(row) {
  const s = SOURCE[row.short];
  if (!s) throw Error(`Unknown prp159 source ${row.short}`);
  (s.bed ? trailer : tug)(row, s);
  fitToCatalog(row);
  const textures = [
    await paintTexture([255, 255, 255], { seed: 159, chips: 1, size: 128 }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><rect width="128" height="64" fill="#fff"/><path d="M0 17h128M0 47h128" stroke="#eee" stroke-width="2"/><path d="M0 7l16 10-16 10m32-20l16 10-16 10m32-20l16 10-16 10m32-20l16 10-16 10M16 37l16 10-16 10m32-20l16 10-16 10m32-20l16 10-16 10m32-20l16 10-16 10" fill="none" stroke="#dedede" stroke-width="2"/></svg>', 128, 64),
    s.bed
      ? await woodTexture({ base: [255, 255, 255], grain: 0.028 }, { seed: 159, size: 128, marks: false })
      : await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><path d="M8 128L68 0h14L22 128zM92 128l36-76v12l-30 64z" fill="#f0f2f2"/><path d="M5 119h118" stroke="#f3f4f4" stroke-width="3"/></svg>', 128, 128),
    await fleetAtlas(),
  ];
  return {
    materials: [
      { name: 'Source pastel body', color: rgba(s.body), texture: 0 },
      { name: 'Source rubber with fine tread', color: rgba(s.rubber), texture: 1 },
      { name: 'Source thin chassis', color: rgba(s.frame), texture: 0 },
      { name: 'Source ivory rims and details', color: rgba(s.ivory), texture: 0 },
      { name: 'Source brushed steel fittings', color: rgba(STEEL), texture: 0 },
      { name: s.bed ? 'Source warm tan timber deck' : 'Source opaque blue glass', color: rgba(s.bed ? s.wood : WINDOW), texture: 2 },
      { name: 'Korean fleet and service labels', texture: 3 },
      { name: 'Fine seams', color: rgba(mul(s.bed ? s.wood : s.body, s.bed ? 0.82 : 0.65)) },
      { name: 'Source warm light handles', color: rgba(HANDLE), texture: 0 },
      { name: 'Source mirror arms and wiper', color: rgba(MIRROR_ARM) },
      { name: 'Fine folded paint edge', color: rgba(mul(s.body, 0.91)) },
      { name: 'Fine ivory panel joint', color: rgba(mul(s.ivory, 0.90)) },
    ],
    textures,
    bake: { far: 0.14, strength: 0.16 },
  };
}
