import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld029-art.mjs';

// Surveyed from the four originals: the missing front wall, small entrance, partial rear roof,
// clean benches, storage racks, panel conveyor, and sawtooth profile all retain their positions.
const CONFIG = {
  41: { cx: 0.1277, z: -0.145, w: 8.2, d: 6.2, top: 2.32, roofD: 2.976, roofH: 0.16,
    windows: [-1.7583, 0.1277, 2.0137], wy: 1.575, hvac: [-1.6763, 0.1277, 1.9317], hvz: -0.889,
    wall: 'cream', accent: 'mint' },
  42: { cx: 0.06975, z: -0.82375, w: 7, d: 5, top: 2.62, roofD: 2.4, roofH: 0.15,
    windows: [-1.54025, 0.06975, 1.67975], wy: 1.74, hvac: [-1.47025, 0.06975, 1.60975], hvz: -1.42375,
    wall: 'cream', accent: 'peach' },
  43: { cx: 0, z: -0.145, w: 11, d: 5.4, top: 2.32, roofD: 2.592, roofH: 0.16,
    windows: [-2.53, 0, 2.53], wy: 1.575, hvac: [-2.42, 0, 2.42], hvz: -0.793,
    wall: 'cream', accent: 'sky' },
  44: { cx: 0.11255, z: -0.145, w: 8.3, d: 4.6, top: 2.52,
    windows: [-1.79645, 0.11255, 2.02155], wy: 1.685,
    wall: 'butter', accent: 'sage' },
};
const rgba = (name) => [...PALETTE[name].map(v => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}), 1];
const M = { wall: 0, inner: 1, roof: 2, trim: 3, mint: 4, dark: 5, steel: 6, accent: 7,
  glass: 8, wood: 9, floor: 10, clay: 11, green: 12, light: 13, brass: 14, sign: 15, art: 16, white: 17 };
const B = (m, x, y, z, w, h, d, opts) => box(m, x, y, z, w, h, d, opts);
const C = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

function atlas(tile, x, y, z, w, h, face = '+z', sign = false) {
  const p = decal(sign ? M.sign : M.art, x, y, z, w, h, face);
  const u0 = sign ? 0 : tile % 4 / 4, v0 = sign ? tile / 4 : Math.floor(tile / 4) / 4;
  const uw = sign ? 1 : 0.25, vh = 0.25;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u0 + (0.007 + p.uvs[i] * 0.986) * uw;
    p.uvs[i + 1] = v0 + (0.007 + p.uvs[i + 1] * 0.986) * vh;
  }
  return p;
}

function sign(kind, x, y, z, w, h) {
  soft(M.trim, x, y, z, w, h, 0.06, 0.018);
  atlas(kind - 41, x, y, z + 0.033, w - 0.035, h - 0.035, '+z', true);
}

function backWindows(c) {
  const back = c.z - c.d / 2, holeBottom = c.wy - 0.3, holeTop = c.wy + 0.3;
  B(M.wall, c.cx, (0.12 + holeBottom) / 2, back + 0.09, c.w, holeBottom - 0.12, 0.18);
  B(M.wall, c.cx, (holeTop + c.top) / 2, back + 0.09, c.w, c.top - holeTop, 0.18);
  let left = c.cx - c.w / 2;
  for (const x of c.windows) {
    const edge = x - 0.35;
    B(M.wall, (left + edge) / 2, c.wy, back + 0.09, edge - left, 0.6, 0.18);
    left = x + 0.35;
    // A flat opaque original-colour pane, a separate casing and the original 35 mm mullions.
    B(M.glass, x, c.wy, back - 0.117, 0.7, 0.6, 0.036);
    for (const dx of [-0.3825, 0.3825]) B(M.trim, x + dx, c.wy, back - 0.0625, 0.065, 0.73, 0.175);
    for (const dy of [-0.3325, 0.3325]) B(M.trim, x, c.wy + dy, back - 0.0625, 0.7, 0.065, 0.175);
    B(M.trim, x, c.wy, back - 0.143, 0.035, 0.6, 0.024);
    B(M.trim, x, c.wy - 0.0475, back - 0.143, 0.7, 0.035, 0.024);
    B(M.trim, x, c.wy - 0.37, back - 0.13, 0.92, 0.07, 0.19);
    // Interior binders sit on a shelf behind each pane.
    B(M.wood, x, c.wy - 0.39, back + 0.28, 0.8, 0.055, 0.3);
    for (let j = 0; j < 3; j++) B(j % 2 ? M.accent : M.mint, x - 0.22 + j * 0.15, c.wy - 0.2, back + 0.28, 0.1, 0.3, 0.15);
  }
  const edge = c.cx + c.w / 2;
  B(M.wall, (left + edge) / 2, c.wy, back + 0.09, edge - left, 0.6, 0.18);
  // Crisp low plinths, with no noise on the large wall surfaces.
  B(M.accent, c.cx, 0.215, back - 0.009, c.w, 0.19, 0.016);
}

function shell(c, kind) {
  B(M.floor, c.cx, 0.06, c.z, c.w, 0.12, c.d, { uv: 3 });
  backWindows(c);
  for (const sx of [-1, 1]) {
    const x = c.cx + sx * (c.w / 2 - 0.09);
    B(M.wall, x, (c.top + 0.12) / 2, c.z, 0.18, c.top - 0.12, c.d);
    B(M.inner, x - sx * 0.094, (c.top + 0.23) / 2, c.z + 0.08, 0.008, c.top - 0.23, c.d - 0.16);
    B(M.accent, x, 0.215, c.z + c.d / 2 + 0.006, 0.18, 0.19, 0.012);
  }
  if (kind !== 44) {
    const back = c.z - c.d / 2, z = back + c.roofD / 2;
    B(M.roof, c.cx, c.top + c.roofH / 2, z, c.w + 0.18, c.roofH, c.roofD);
    for (let x = c.cx - c.w / 2 + 0.5; x < c.cx + c.w / 2; x += 0.85) {
      B(M.roof, x, c.top + c.roofH + 0.009, z, 0.025, 0.018, c.roofD - 0.06);
    }
    for (const x of c.hvac) hvac(x, c.top + c.roofH + 0.03, c.hvz);
    for (const x of [c.cx - c.w * 0.23, c.cx + c.w * 0.23]) {
      B(M.steel, x, c.top - 0.042, back + 1.1, 0.85, 0.065, 0.16);
      B(M.light, x, c.top - 0.08, back + 1.1, 0.72, 0.016, 0.11);
    }
  }
  // No front wall or invented beam crosses the original open factory face.
}

function hvac(x, bottom, z) {
  for (const dx of [-0.29, 0.29]) B(M.steel, x + dx, bottom - 0.015, z, 0.1, 0.03, 0.74);
  soft(M.trim, x, bottom + 0.225, z, 0.9, 0.45, 0.85, 0.025);
  B(M.steel, x, bottom + 0.225, z + 0.429, 0.67, 0.29, 0.018);
  for (let i = 0; i < 5; i++) B(M.dark, x, bottom + 0.12 + i * 0.05, z + 0.441, 0.6, 0.013, 0.012);
  B(M.roof, x - 0.33, bottom + 0.4, z + 0.449, 0.1, 0.035, 0.015);
}

function entrance(row, c, kind) {
  // The catalog marker is the same 0.45 m approach point used by each original door.
  const x = row.entrance.x, front = row.entrance.z - 0.45, wallZ = front - 0.1;
  B(M.trim, x, 0.81, wallZ, 1.01, 1.62, 0.08);
  B(M.dark, x, 0.75, front - 0.035, 0.85, 1.5, 0.06);
  B(M.glass, x, 0.78, front + 0.001, 0.68, 1.3, 0.012);
  for (const dx of [-0.366, 0, 0.366]) B(M.trim, x + dx, 0.78, front + 0.012, 0.035, 1.39, 0.022);
  B(M.trim, x, 0.155, front + 0.02, 0.75, 0.07, 0.025);
  B(M.brass, x + 0.23, 0.78, front + 0.048, 0.035, 0.27, 0.035);
  for (const y of [0.67, 0.89]) B(M.brass, x + 0.23, y, front + 0.03, 0.035, 0.035, 0.06);
  // The landing and canopy keep the exact original extents.
  B(M.steel, x, 0.0225, wallZ + 0.2, 1.5, 0.045, 0.55);
  B(M.trim, x, 0.065, front - 0.045, 1.06, 0.04, 0.24);
  B(M.roof, x, 1.75, wallZ + 0.15, 1.35, 0.1, 0.5);
  for (let i = 0; i < 5; i++) B(i % 2 ? M.trim : M.accent, x - 0.54 + i * 0.27, 1.806, wallZ + 0.15, 0.255, 0.012, 0.48);
  for (const dx of [-0.45, 0.45]) {
    B(M.steel, x + dx, 1.635, wallZ + 0.04, 0.055, 0.13, 0.22);
    B(M.steel, x + dx, 1.905, wallZ + 0.15, 0.035, 0.21, 0.035);
  }
  sign(kind, x, 2.04, wallZ + 0.34, 2.55, 0.4);
  B(M.dark, x + 0.46, 1.32, wallZ + 0.04, 0.1, 0.24, 0.06);
  B(M.light, x + 0.46, 1.33, wallZ + 0.076, 0.075, 0.17, 0.012);
  B(M.roof, x - 0.44, 1.27, wallZ + 0.054, 0.21, 0.2, 0.03);
  atlas(kind - 41, x - 0.44, 1.27, wallZ + 0.072, 0.19, 0.18);
}

function monitor(x, y, z, w = 0.65, h = 0.42) {
  B(M.dark, x, y, z, w, h, 0.075);
  atlas(6, x, y, z + 0.041, w - 0.06, h - 0.06);
}

function jars(x, z, span = 0.465) {
  for (const dx of [-span, 0, span]) {
    C(M.steel, x + dx, 1.26325, z, 0.14, 0.0155, 'y', 10);
    C(M.glass, x + dx, 1.457, z, 0.1395, 0.372, 'y', 10);
    C(M.trim, x + dx, 1.645, z, 0.144, 0.026, 'y', 10);
  }
}

function hood(x, z, kind) {
  B(M.floor, x, 0.062, z, 2.79, 0.124, 2.17, { uv: 3 });
  B(M.roof, x, 2.945, z, 2.79, 0.31, 2.17);
  for (const dx of [-1.3175, 1.3175]) B(M.mint, x + dx, 1.4415, z, 0.093, 2.635, 2.17);
  for (const dx of [-0.62, 0.62]) {
    soft(M.trim, x + dx, 3.2395, z, 0.93, 0.279, 1.0075, 0.02);
    B(M.steel, x + dx, 3.2395, z + 0.512, 0.65, 0.17, 0.015);
    for (let i = 0; i < 4; i++) B(M.dark, x + dx, 3.185 + i * 0.036, z + 0.523, 0.55, 0.011, 0.01);
    B(M.dark, x + dx, 0.558, z, 0.1085, 1.116, 0.837);
  }
  B(M.trim, x, 1.18575, z, 1.55, 0.1395, 1.054);
  B(M.dark, x, 1.736, z - 0.3875, 1.085, 0.93, 0.093);
  monitor(x, 1.8, z - 0.326, 0.83, 0.5);
  B(M.light, x, 2.765, z + 0.45, 1.8, 0.04, 0.14);
  B(M.steel, x, 1.287, z + 0.48, 0.57, 0.07, 0.16);
  for (const dx of [-1.245, 1.245]) {
    B(M.trim, x + dx, 1.45, z + 1.06, 0.036, 2.59, 0.04);
  }
  jars(x, z);
  atlas(5, x - 0.91, 2.945, z + 1.093, 0.25, 0.24);
  atlas(14, x + 0.81, 2.945, z + 1.09, 0.49, 0.23);
  for (const [dy, m] of [[3.03, M.mint], [2.945, M.light], [2.86, M.clay]]) {
    C(m, x + 1.2, dy, z + 1.105, 0.03, 0.04, 'z');
  }
}

function table(x, z, width) {
  B(M.trim, x, 1.18575, z, width, 0.1395, 1.054);
  for (const dx of [-(width / 2 - 0.2325), width / 2 - 0.2325]) B(M.dark, x + dx, 0.558, z, 0.1085, 1.116, 0.837);
  B(M.dark, x, 1.736, z - 0.3875, 1.085, 0.93, 0.093);
  monitor(x, 1.8, z - 0.326, 0.83, 0.5);
}

function inspection(x, z, wafer = false) {
  // An additional human-scale workstation, below the original roof and out of the main approach.
  B(M.accent, x, 0.64, z, 1.1, 1.04, 0.58);
  soft(M.trim, x, 1.2, z, 1.2, 0.08, 0.68, 0.02);
  for (const dx of [-0.26, 0.26]) {
    B(M.trim, x + dx, 0.65, z + 0.299, 0.46, 0.91, 0.024);
    B(M.steel, x + dx, 0.97, z + 0.32, 0.19, 0.025, 0.025);
  }
  B(M.dark, x - 0.28, 1.325, z - 0.14, 0.035, 0.17, 0.035);
  monitor(x - 0.28, 1.57, z - 0.14, 0.48, 0.33);
  if (wafer) {
    C(M.steel, x + 0.21, 1.263, z + 0.09, 0.235, 0.025, 'y', 12);
    C(M.glass, x + 0.21, 1.281, z + 0.09, 0.21, 0.012, 'y', 12);
    for (let i = 0; i < 3; i++) B(M.brass, x + 0.09 + i * 0.1, 1.289, z + 0.09, 0.008, 0.004, 0.3);
  } else {
    B(M.mint, x + 0.22, 1.27, z + 0.09, 0.39, 0.04, 0.35);
    atlas(15, x + 0.22, 1.293, z + 0.09, 0.36, 0.31, 'up');
  }
  B(M.roof, x + 0.42, 1.52, z - 0.2, 0.035, 0.56, 0.035);
  B(M.roof, x + 0.29, 1.79, z - 0.04, 0.29, 0.035, 0.35);
  B(M.light, x + 0.17, 1.76, z + 0.13, 0.24, 0.05, 0.15);
  atlas(11, x - 0.26, 0.56, z + 0.318, 0.21, 0.2);
  // Four-legged chair with its feet on the 120 mm floor slab.
  for (const dx of [-0.14, 0.14]) for (const dz of [-0.13, 0.13]) B(M.roof, x + dx, 0.34, z + 0.79 + dz, 0.035, 0.44, 0.035);
  soft(M.accent, x, 0.58, z + 0.79, 0.39, 0.07, 0.36, 0.02);
  for (const dx of [-0.14, 0.14]) B(M.roof, x + dx, 0.76, z + 0.96, 0.035, 0.36, 0.035);
  soft(M.accent, x, 0.91, z + 0.96, 0.38, 0.21, 0.06, 0.02);
}

function rack(x, z) {
  B(M.steel, x, 0.19375, z + 0.5425, 2.48, 0.3875, 2.015);
  for (const dx of [-1.085, 1.085]) B(M.roof, x + dx, 1.27875, z, 0.1085, 2.5575, 0.93);
  for (let row = 0; row < 3; row++) {
    const y = 0.28675 + row * 0.93;
    B(M.trim, x, y, z, 2.17, 0.1085, 0.93);
    for (let col = -1; col <= 1; col++) {
      const bx = x + col * 0.6076, by = 0.62 + row * 0.93;
      B(M.wood, bx, by, z, 0.5425, 0.527, 0.651, { uv: 0.7 });
      B(M.trim, bx, by + 0.265, z, 0.075, 0.004, 0.65);
      B(M.trim, bx, by, z + 0.328, 0.075, 0.525, 0.005);
      atlas(7, bx + 0.13, by - 0.03, z + 0.335, 0.18, 0.17);
    }
    B(M.accent, x, y + 0.003, z + 0.47, 2.15, 0.07, 0.024);
  }
  B(M.roof, x, 0.50375, z + 1.4725, 1.705, 0.2325, 0.62);
  // An attached transfer platform, with nonintersecting exposed rollers.
  for (let i = 0; i < 6; i++) C(M.steel, x - 0.68 + i * 0.272, 0.631, z + 1.4725, 0.035, 0.54, 'z');
  for (const dx of [-0.68, 0.68]) B(M.roof, x + dx, 0.19375, z + 1.4725, 0.06, 0.3875, 0.5);
}

function conveyor(x, z, width) {
  for (const dx of [-(width * 0.4), width * 0.4]) B(M.roof, x + dx, 0.50375, z, 0.1395, 1.0075, 0.992);
  B(M.roof, x, 1.1005, z, width, 0.186, 0.961);
  for (let i = 0; i < 7; i++) B(M.trim, x - width * 0.43 + width * 0.86 * i / 6, 1.23225, z, 0.155, 0.0465, 0.93);
  for (const dz of [-0.435, 0.435]) B(M.steel, x, 1.205, z + dz, width, 0.035, 0.03);
  for (const dz of [-0.44, 0.44]) B(M.steel, x, 1.273, z + dz, width, 0.035, 0.025);
}

function sawtooth(c) {
  const left = c.cx - c.w / 2, span = c.w / 3, depth = 2.208, z = -1.341;
  const slope = 0.75 / span, ang = -Math.atan(slope) * 180 / Math.PI;
  for (let i = 0; i < 3; i++) {
    const x = left + span * (i + 0.5);
    // Thin metal slabs follow the original three rising planes, with the top surface unchanged.
    const p = B(M.roof, 0, 0, 0, Math.hypot(span, 0.75), 0.035, depth);
    transform(p, { rotZ: -ang, move: [x, 2.875 - 0.0181, z] });
    const right = left + span * (i + 1);
    B(M.glass, right, 2.875, z, 0.06, 0.75, depth);
    for (const dz of [-1.077, 0, 1.077]) B(M.trim, right - 0.035, 2.875, z + dz, 0.018, 0.72, 0.035);
    for (const y of [2.52, 3.23]) B(M.trim, right - 0.035, y, z, 0.018, 0.035, depth);
    B(M.light, x, 2.46, z + 0.4, 0.75, 0.04, 0.12);
  }
  for (const x of [-2.37745, 1.93855]) {
    C(M.trim, x, 3.355, -1.433, 0.18, 1.35, 'y', 10);
    C(M.steel, x, 3.94, -1.433, 0.184, 0.045, 'y', 10);
    C(M.steel, x, 3.36, -1.433, 0.184, 0.045, 'y', 10);
  }
}

function pcbFactory(c) {
  sawtooth(c);
  const x = -2.97505, z = 0.0275;
  B(M.wall, x, 1.085, z, 2.635, 2.17, 1.86);
  B(M.clay, x, 1.0385, 0.973, 1.86, 1.395, 0.062);
  B(M.dark, x, 1.0385, 1.012, 1.5, 1.05, 0.016);
  B(M.brass, x, 0.54, 1.026, 1.5, 0.055, 0.02);
  for (const dx of [-0.67, 0, 0.67]) B(M.light, x + dx, 0.72, 1.028, 0.13, 0.25, 0.018);
  C(M.trim, -2.20005, 2.79, -0.4375, 0.2015, 1.24, 'y', 10);
  C(M.steel, -2.20005, 3.31, -0.4375, 0.208, 0.05, 'y', 10);
  monitor(x, 1.83, 0.982, 0.8, 0.38);
  conveyor(x, 1.5775, 1.395);
  for (let i = 0; i < 3; i++) {
    B(M.mint, x - 0.4 + i * 0.4, 1.267, 1.57, 0.31, 0.022, 0.38);
    atlas(15, x - 0.4 + i * 0.4, 1.28, 1.57, 0.29, 0.35, 'up');
  }
  rack(2.94285, -0.1585);
  B(M.steel, 2.43655, 0.15, 2.155, 1.8, 0.3, 0.7);
  atlas(10, x - 0.98, 1.73, 0.972, 0.25, 0.29);
}

function plant(x, z, size = 1) {
  C(M.clay, x, 0.26 * size, z, 0.2 * size, 0.28 * size);
  C(M.steel, x, 0.408 * size, z, 0.175 * size, 0.014 * size);
  B(M.green, x, 0.62 * size, z, 0.032 * size, 0.43 * size, 0.032 * size);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const p = B(i % 2 ? M.mint : M.green, x + Math.cos(a) * 0.11 * size, (0.6 + i * 0.05) * size, z + Math.sin(a) * 0.11 * size,
      0.14 * size, 0.045 * size, 0.31 * size);
    transform(p, { rotY: i * 90, rotZ: i % 2 ? -24 : 24, about: [x, 0.63 * size, z] });
  }
}

function bench(x, z, length = 1.3) {
  for (const dx of [-length * 0.36, length * 0.36]) {
    B(M.roof, x + dx, 0.345, z, 0.06, 0.45, 0.38);
    B(M.roof, x + dx, 0.72, z - 0.16, 0.05, 0.3, 0.05);
  }
  for (const dz of [-0.13, 0, 0.13]) B(M.wood, x, 0.59, z + dz, length, 0.05, 0.115, { uv: 0.8 });
  for (const y of [0.73, 0.86]) B(M.wood, x, y, z - 0.18, length, 0.1, 0.035, { uv: 0.8 });
}

function bin(x, z) {
  soft(M.accent, x, 0.435, z, 0.35, 0.63, 0.35, 0.025);
  B(M.roof, x, 0.755, z, 0.38, 0.06, 0.38);
  B(M.dark, x, 0.79, z + 0.01, 0.2, 0.025, 0.13);
  atlas(9, x, 0.49, z + 0.179, 0.22, 0.23);
}

function service(c, kind) {
  const right = c.cx + c.w / 2, back = c.z - c.d / 2;
  // Roof gutter, connected downpipe and its wall clips, entirely inside the catalog footprint.
  B(M.steel, right - 0.215, c.top - 0.025, c.z - 0.3, 0.08, 0.08, c.d - 0.8);
  const px = right - 0.23, pz = c.z - c.d / 2 + 0.37;
  C(M.steel, px, (c.top + 0.14) / 2, pz, 0.037, c.top - 0.14);
  B(M.steel, right - 0.145, c.top - 0.1, pz, 0.19, 0.06, 0.075);
  for (const y of [0.47, 1.53]) B(M.roof, right - 0.14, y, pz, 0.19, 0.045, 0.1);
  // A wall-mounted outdoor AC with support brackets and short refrigerant lines.
  const ax = right - 0.33, az = back + 1.15;
  B(M.trim, ax, 1.65, az, 0.46, 0.49, 0.8);
  C(M.steel, ax - 0.238, 1.65, az, 0.172, 0.022, 'x', 10);
  for (let i = 0; i < 5; i++) B(M.dark, ax - 0.253, 1.52 + i * 0.065, az, 0.012, 0.016, 0.48);
  for (const dz of [-0.25, 0.25]) B(M.roof, ax + 0.07, 1.37, az + dz, 0.5, 0.06, 0.06);
  B(M.trim, right - 0.195, 1.7, az + 0.47, 0.035, 0.4, 0.05);
  // Interior noticeboard and clock on the back wall, away from the glazing.
  B(M.wood, c.cx + c.w * 0.34, 1.63, back + 0.19, 0.65, 0.61, 0.025);
  atlas(12, c.cx + c.w * 0.34, 1.63, back + 0.212, 0.55, 0.5);
  const bz = c.z + c.d / 2 - 0.51;
  if (kind === 41) {
    bench(0.6, bz, 1.35); bin(3.64, bz); plant(-1.3, bz, 0.8); plant(2.8, bz, 0.85);
  } else if (kind === 42) {
    bench(-2.25, 0.65, 1.25); bin(-3.08, 0.7); plant(-1.48, 1.42, 0.8);
  } else if (kind === 43) {
    bench(3.94, 1.82, 1.2); bin(4.98, 1.92); plant(-4.9, 1.9, 0.9); plant(3.24, 0.25, 0.85);
  } else {
    bench(0.15, 1.34, 1.2); bin(0.98, 0.48); plant(-1.25, 1.56, 0.85);
  }
}

export default async function make(row, kind) {
  const c = CONFIG[kind];
  shell(c, kind);
  entrance(row, c, kind);
  if (kind === 41) {
    hood(-2.9227, 0.0875, kind);
    inspection(0.9, -0.12, true);
    B(M.mint, 3.0797, 0.97, 1.095, 0.7, 1.7, 0.15);
    atlas(10, 3.0797, 1.27, 1.174, 0.48, 0.4);
  } else if (kind === 42) {
    B(M.glass, c.cx, 2.995, -2.12375, 3.15, 0.45, 1.8);
    B(M.trim, c.cx, 3.28, -2.12375, 3.5, 0.12, 2.04);
    for (const x of [-1.4, -0.7, 0, 0.7, 1.4]) B(M.trim, c.cx + x, 2.995, -1.215, 0.045, 0.45, 0.025);
    table(-2.53425, -0.63625, 2.325); jars(-2.53425, -0.63625, 0.6975);
    B(M.roof, 2.45675, 0.062, -0.24875, 2.325, 0.124, 1.86);
    B(M.mint, 1.29425, 1.054, -0.24875, 0.124, 1.86, 1.86);
    B(M.wall, 2.45675, 1.054, -1.17875, 2.325, 1.86, 0.124);
    table(2.45675, -0.24875, 1.395);
    hood(0.06975, 2.30875, kind); rack(2.45675, 1.76625);
    B(M.steel, 2.02975, 0.15, 1.67625, 1.8, 0.3, 0.7);
    B(M.mint, 2.58975, 0.97, 0.17625, 0.7, 1.7, 0.15);
  } else if (kind === 43) {
    inspection(3.85, -0.62);
    conveyor(0, 1.933, 5.425);
    for (const x of [-1.86, 0, 1.86]) {
      B(M.glass, x, 2.2475, 1.933, 1.24, 1.705, 0.1085);
      B(M.roof, x, 1.302, 1.933, 1.395, 0.124, 0.31);
      for (const dx of [-0.4, 0.4]) B(M.steel, x + dx, 1.38, 1.933, 0.035, 0.085, 0.06);
      for (const dx of [-0.6, 0.6]) B(M.trim, x + dx, 2.2475, 1.997, 0.04, 1.705, 0.018);
      for (const y of [1.415, 3.08]) B(M.trim, x, y, 1.997, 1.16, 0.04, 0.018);
      atlas(11, x, 1.3, 2.093, 0.31, 0.1);
    }
    B(M.mint, 3.96, 0.97, 0.935, 0.7, 1.7, 0.15);
    atlas(14, 3.96, 1.23, 1.014, 0.5, 0.31);
  } else pcbFactory(c);
  service(c, kind);
  return {
    materials: [
      { name: 'Smooth factory render', color: rgba(c.wall) },
      { name: 'Light interior render', color: rgba('ivory') },
      { name: 'Standing seam teal roof', color: rgba('teal') },
      { name: 'Ivory casings', color: rgba('ivory') },
      { name: 'Mint machine enamel', color: rgba('mint') },
      { name: 'Dark controls and seals', color: rgba('navy') },
      { name: 'Matte metal', color: rgba('steel') },
      { name: 'Factory accent', color: rgba(c.accent) },
      { name: 'Original clean flat green glazing', color: [0.347, 0.624, 0.558, 1] },
      { name: 'Oak packing and bench boards', texture: 3 },
      { name: 'Clean tiled factory floor', texture: 2 },
      { name: 'Clay and kiln enamel', color: rgba('clay') },
      { name: 'Plant leaves', color: rgba('sage') },
      { name: 'Warm light diffusers', color: rgba('butter') },
      { name: 'Brass hardware', color: rgba('brass') },
      { name: 'Shared Korean factory sign atlas', texture: 0 },
      { name: 'Shared safety, equipment and shipping labels', texture: 1 },
      { name: 'Clean white enamel', color: rgba('white') },
    ],
    textures: await bundleTextures(),
    bake: { strength: 0.15 },
  };
}
