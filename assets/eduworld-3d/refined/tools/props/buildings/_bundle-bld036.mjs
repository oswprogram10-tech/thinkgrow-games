import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld036-source.mjs';
import { bundleTextures } from './_bundle-bld036-art.mjs';

const M = { wall: 0, inner: 1, trim: 2, roof: 3, accent: 4, steel: 5, dark: 6, glass: 7,
  mint: 8, sky: 9, brass: 10, green: 11, clay: 12, light: 13, floor: 14, wood: 15, sign: 16, art: 17, peach: 18 };
const CONFIG = {
  69: { cx: 0, z: -0.145, w: 11.2, d: 4.5, top: 2.52, wy: 1.685, windows: [-2.576, 0, 2.576], accent: 'mint', signW: 2.8, bench: [0, 1.68], plant: [-2.5, 1.65], bin: [1.25, 1.68] },
  70: { cx: 0, z: -1.18248, w: 10, d: 4.3, top: 2.72, wy: 1.795, windows: [-2.3, 0, 2.3], accent: 'peach', signW: 3.05, bench: [2.9, 0.62], plant: [-2.13, 0.6], bin: [4.25, 0.64] },
  71: { cx: 0, z: -0.145, w: 10.5, d: 5.6, top: 2.42, wy: 1.63, windows: [-2.415, 0, 2.415], accent: 'sage', signW: 2.85, bench: [-0.15, 2.16], plant: [-2.0, 2.1], bin: [1.2, 2.16] },
  72: { cx: -0.015, z: -0.145, w: 10.2, d: 4.5, top: 2.82, wy: 1.85, windows: [-2.361, -0.015, 2.331], accent: 'sky', signW: 2.85, bench: [3.55, 1.7], plant: [-2.77, 1.59], bin: [3.55, 0.69] },
};
const linear = name => [...PALETTE[name].map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), 1];
const B = (m, x, y, z, w, h, d, opts) => box(m, x, y, z, w, h, d, opts);
const C = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const soft = (m, x, y, z, w, h, d, r = 0.016) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

function atlas(tile, x, y, z, w, h, facing = '+z', name = false) {
  const p = decal(name ? M.sign : M.art, x, y, z, w, h, facing);
  const u = name ? 0 : tile % 4 / 4, v = name ? tile / 4 : Math.floor(tile / 4) / 4;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u + (0.005 + p.uvs[i] * 0.99) * (name ? 1 : 0.25);
    p.uvs[i + 1] = v + (0.005 + p.uvs[i + 1] * 0.99) / 4;
  }
}

function wallPart(p, c) {
  const { min, max } = p.box, inside = [], outside = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const n = p.normals.slice(p.indices[i] * 3, p.indices[i] * 3 + 3);
    const room = max[0] - min[0] < 0.3 ? (min[0] < c.cx ? n[0] > 0.9 : n[0] < -0.9) : n[2] > 0.9;
    (room ? inside : outside).push(...p.indices.slice(i, i + 3));
  }
  for (const [indices, material] of [[outside, M.wall], [inside, M.inner]]) {
    if (!indices.length) continue;
    const used = new Map(), positions = [], normals = [], uvs = [], mapped = [];
    for (const old of indices) {
      if (!used.has(old)) {
        used.set(old, positions.length / 3); positions.push(...p.positions.slice(old * 3, old * 3 + 3));
        normals.push(...p.normals.slice(old * 3, old * 3 + 3)); uvs.push(...p.uvs.slice(old * 2, old * 2 + 2));
      }
      mapped.push(used.get(old));
    }
    allParts().push({ material, positions, normals, uvs, indices: mapped, box: p.box, sourceMaterial: p.sourceMaterial, sourceStart: p.start });
  }
}

function original(row, c, kind, materials) {
  const finishes = new Map();
  for (const p of sourceParts(row.short)) {
    if (p.sourceMaterial === 0 && p.start === 0) p.material = M.floor;
    else if (p.sourceMaterial === 0 && p.start >= 36 && p.start < 144) { wallPart(p, c); continue; }
    else if (kind === 72 && p.sourceMaterial === 0 && p.start >= 828 && p.start <= 936) p.material = M.wood;
    else {
      const key = p.color.join('/') + '/' + (p.alpha || '');
      if (!finishes.has(key)) {
        const metallic = p.pbr?.metallicFactor || 0;
        const color = p.color.map((v, k) => k < 3 ? v * (p.pbr?.baseColorFactor?.[k] ?? 1) * (metallic > 0.3 ? 1 - metallic : 1) : v);
        finishes.set(key, materials.length);
        materials.push({ name: `Original factory finish ${finishes.size}`, color, ...(p.alpha === 'BLEND' ? { alpha: 'blend' } : {}) });
      }
      p.material = finishes.get(key);
    }
    p.sourceStart = p.start;
    allParts().push(p);
  }
}

function plant(x, z, floor = 0.12) {
  C(M.clay, x, floor + 0.13, z, 0.145, 0.26);
  C(M.dark, x, floor + 0.265, z, 0.126, 0.012);
  for (const [dx, dz, h] of [[-0.07, 0.02, 0.35], [0.065, 0, 0.46], [0, -0.055, 0.57]]) {
    B(M.green, x + dx, floor + 0.26 + h / 2, z + dz, 0.024, h, 0.024);
    for (const side of [-1, 1]) {
      const p = B(M.green, x + dx + side * 0.065, floor + 0.26 + h * 0.72, z + dz, 0.19, 0.045, 0.11);
      transform(p, { rotZ: side * 29, about: [x + dx, floor + 0.26 + h * 0.72, z + dz] });
    }
  }
}

function bin(x, z) {
  soft(M.accent, x, 0.37, z, 0.34, 0.5, 0.34);
  soft(M.trim, x, 0.64, z, 0.37, 0.04, 0.37, 0.01);
  B(M.dark, x, 0.664, z, 0.22, 0.008, 0.13);
  atlas(7, x, 0.4, z + 0.174, 0.24, 0.24);
}

function bench(x, z, width = 1.28) {
  for (const dx of [-(width / 2 - 0.16), width / 2 - 0.16]) {
    B(M.steel, x + dx, 0.27, z, 0.07, 0.3, 0.38);
    B(M.steel, x + dx, 0.59, z - 0.16, 0.045, 0.58, 0.045);
  }
  for (let i = 0; i < 3; i++) soft(M.wood, x, 0.445, z - 0.13 + i * 0.13, width, 0.05, 0.11, 0.01);
  for (let i = 0; i < 2; i++) soft(M.wood, x, 0.65 + i * 0.14, z - 0.18, width, 0.11, 0.04, 0.01);
}

function monitor(x, y, z, w = 0.45, h = 0.31) {
  soft(M.dark, x, y, z, w, h, 0.05, 0.012);
  atlas(4, x, y, z + 0.029, w - 0.035, h - 0.035);
}

function controls(x, y, z, tile = 5) {
  soft(M.steel, x, y - 0.07, z, 0.33, 0.72, 0.07, 0.012);
  monitor(x, y + 0.075, z + 0.041, 0.265, 0.22);
  C(M.clay, x - 0.075, y - 0.15, z + 0.043, 0.031, 0.035, 'z');
  C(M.mint, x + 0.075, y - 0.15, z + 0.043, 0.026, 0.035, 'z');
  atlas(tile, x, y - 0.35, z + 0.04, 0.29, 0.13);
}

function carton(x, y, z, w = 0.42, h = 0.36, d = 0.35, tile = 11) {
  B(M.wood, x, y, z, w, h, d);
  B(M.trim, x, y + h / 2 + 0.004, z, 0.045, 0.008, d - 0.01);
  B(M.trim, x, y, z + d / 2 + 0.004, 0.045, h - 0.01, 0.008);
  atlas(tile, x + w * 0.2, y, z + d / 2 + 0.01, w * 0.31, h * 0.55);
}

function worktable(x, z, w = 1.45) {
  for (const dx of [-w / 2 + 0.1, w / 2 - 0.1]) for (const dz of [-0.25, 0.25]) B(M.steel, x + dx, 0.5, z + dz, 0.05, 0.76, 0.05);
  soft(M.trim, x, 0.91, z, w, 0.06, 0.66, 0.013);
  B(M.steel, x, 0.32, z, w - 0.1, 0.04, 0.56);
}

function ac(x, y, back) {
  for (const dx of [-0.25, 0.25]) B(M.steel, x + dx, y - 0.24, back - 0.07, 0.065, 0.065, 0.15);
  soft(M.trim, x, y, back - 0.1, 0.71, 0.42, 0.18, 0.02);
  C(M.dark, x - 0.115, y, back - 0.198, 0.14, 0.016, 'z', 12);
  for (const dx of [-0.08, 0, 0.08]) B(M.steel, x - 0.115 + dx, y, back - 0.209, 0.012, 0.24, 0.012);
  C(M.steel, x - 0.115, y, back - 0.218, 0.035, 0.012, 'z');
  atlas(13, x + 0.22, y, back - 0.195, 0.14, 0.29, '-z');
}

function common(row, c, kind) {
  const front = c.z + c.d / 2, back = c.z - c.d / 2;
  const left = c.cx - c.w / 2, right = c.cx + c.w / 2, x = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(row.entrance.z - front - 0.59) > 0.001) throw Error('Unexpected factory entrance');
  // The approach marker is 0.45 m ahead of the original leaf. Keep that original door and its landing.
  for (const dx of [-0.13, 0.13]) B(M.glass, x + dx, 1.05, front + 0.139, 0.22, 0.58, 0.004);
  B(M.brass, x + 0.24, 0.85, front + 0.18, 0.025, 0.24, 0.026);
  for (const y of [0.75, 0.95]) B(M.brass, x + 0.24, y, front + 0.157, 0.025, 0.025, 0.06);
  B(M.trim, x, 0.065, front + 0.25, 1.05, 0.04, 0.26);
  for (let i = 0; i < 6; i++) {
    B(i % 2 ? M.trim : M.accent, x - 0.5625 + i * 0.225, 1.806, front + 0.19, 0.213, 0.012, 0.478);
    B(i % 2 ? M.trim : M.accent, x - 0.5625 + i * 0.225, 1.724, front + 0.444, 0.213, 0.13, 0.018);
  }
  for (const dx of [-0.45, 0.45]) B(M.steel, x + dx, 1.9, front + 0.23, 0.035, 0.22, 0.035);
  soft(M.roof, x, 2.1, front + 0.23, c.signW, 0.43, 0.07);
  atlas(kind - 69, x, 2.1, front + 0.269, c.signW - 0.045, 0.39, '+z', true);
  B(M.dark, x + 0.46, 1.4, front + 0.093, 0.11, 0.2, 0.09);
  B(M.light, x + 0.46, 1.4, front + 0.147, 0.08, 0.13, 0.018);
  atlas(kind - 69, x - 0.445, 1.39, front + 0.084, 0.15, 0.15);
  atlas(12, x - 0.11, 0.57, front + 0.146, 0.18, 0.15);
  // Rear windows retain the full clean original panes and all original frame thicknesses.
  for (const wx of c.windows) {
    B(M.accent, wx, c.wy + 0.395, back - 0.105, 0.89, 0.045, 0.21);
    B(M.wood, wx, c.wy - 0.39, back + 0.245, 0.76, 0.045, 0.28);
    for (let i = 0; i < 3; i++) B(i % 2 ? M.accent : M.mint, wx - 0.22 + i * 0.2, c.wy - 0.245, back + 0.24, 0.13, 0.25, 0.16);
  }
  ac(right - 0.62, 0.73, back);
  const px = right - 0.14;
  C(M.roof, px, (0.2 + c.top) / 2, back - 0.115, 0.035, c.top - 0.2);
  C(M.roof, px, c.top - 0.025, back - 0.068, 0.035, 0.12, 'z');
  for (const y of [0.36, c.top - 0.2]) B(M.steel, px, y, back - 0.05, 0.085, 0.035, 0.125);
  B(M.roof, c.cx, c.top - 0.025, back - 0.04, c.w - 0.04, 0.06, 0.085);
  B(M.accent, c.cx, 0.23, back - 0.005, c.w - 0.04, 0.18, 0.01);
  for (const sx of [-1, 1]) B(M.accent, c.cx + sx * (c.w / 2 - 0.185), 0.23, c.z, 0.012, 0.18, c.d - 0.36);
  for (const lx of [c.cx - c.w * 0.2, c.cx + c.w * 0.2]) {
    B(M.steel, lx, c.top - 0.04, back + 0.7, 0.82, 0.075, 0.15);
    B(M.light, lx, c.top - 0.085, back + 0.7, 0.73, 0.018, 0.115);
    for (const dx of [-0.3, 0.3]) {
      let roof = c.top;
      if (kind === 69) {
        const x = Math.abs(lx + dx), xs = [0, 1.4493866, 2.8, 3.9597979, 4.8497424, 5.4091845, 5.6];
        const ys = [3.15, 3.1244445, 3.0495191, 2.9303300, 2.775, 2.5941143, 2.4];
        const i = xs.findIndex((v, k) => k > 0 && v >= x);
        roof = ys[i - 1] + (ys[i] - ys[i - 1]) * (x - xs[i - 1]) / (xs[i] - xs[i - 1]);
      } else if (kind === 72) {
        const u = ((lx + dx + 5.115) % 2.55 + 2.55) % 2.55;
        roof = 2.8 + u / 2.55 * 0.75;
      }
      if (roof > c.top + 0.02) B(M.steel, lx + dx, (roof + c.top - 0.01) / 2, back + 0.7, 0.025, roof - c.top + 0.01, 0.025);
    }
  }
  atlas(5, left + 0.55, c.top - 0.47, back + 0.185, 0.34, 0.36);
  // Paint stays slightly above the floor, with a clear route through the open cut-away.
  const laneZ = kind === 70 ? 0.3 : front - 0.86;
  if (kind !== 72) {
    B(M.brass, kind === 70 ? -1.5 : -0.4, 0.123, laneZ, kind === 70 ? 0.65 : 3.8, 0.004, 0.045);
    for (let i = 0; i < 3; i++) B(M.accent, kind === 70 ? -1.73 + i * 0.21 : -1.4 + i * 0.85, 0.123, laneZ - 0.17, 0.32, 0.004, 0.08);
  }
  bench(...c.bench);
  plant(...c.plant);
  bin(...c.bin);
}

function lineSupports(x, z, tableTop = 0.806) {
  for (const dx of [-1.395, 1.395]) for (const dz of [-0.8525, 0.8525]) B(M.steel, x + dx, (tableTop + 1.705) / 2, z + dz, 0.045, 1.705 - tableTop, 0.045);
  for (const dx of [-1.395, 1.395]) B(M.steel, x + dx, 1.705, z, 0.05, 0.05, 1.705);
}

function bottle(x, z, floor) {
  C(M.mint, x, floor + 0.125, z, 0.073, 0.25);
  C(M.accent, x, floor + 0.287, z, 0.038, 0.074);
  C(M.trim, x, floor + 0.332, z, 0.043, 0.02);
  atlas(9, x, floor + 0.13, z + 0.075, 0.09, 0.11);
}

function bottling() {
  // Refine the original pump and left-hand machine, leaving the curved rear roof untouched.
  controls(-4.8639, 1.74, 0.675, 15);
  C(M.steel, -3.7014, 1.24, 0.625, 0.247, 0.025, 'z', 12);
  C(M.brass, -3.7014, 1.24, 0.645, 0.067, 0.02, 'z');
  atlas(13, -3.7014, 0.87, 0.533, 0.7, 0.17);
  lineSupports(3.8192, 0.3725);
  for (const x of [2.65, 3.42, 4.2, 4.96]) for (const z of [0.05, 0.69]) bottle(x, z, 0.806);
  B(M.steel, 3.8192, 1.76, 0.37, 2.65, 0.07, 0.17);
  for (const x of [2.65, 3.82, 4.98]) C(M.brass, x, 1.55, 0.37, 0.027, 0.35);
  B(M.accent, 3.8192, 0.6355, 1.307, 3.23, 0.24, 0.009);
  atlas(9, 3.8192, 0.625, 1.316, 0.75, 0.2);
  worktable(-0.8, -0.15, 1.55);
  carton(-1.19, 1.13, -0.15, 0.54, 0.38, 0.47, 9);
  carton(-0.4, 0.52, -0.15, 0.53, 0.36, 0.44, 9);
  B(M.dark, -0.37, 1.045, -0.24, 0.035, 0.21, 0.035);
  monitor(-0.37, 1.27, -0.24);
  // A labeled shipping crate on a low pallet belongs to the existing packing station.
  for (const dx of [-0.23, 0.23]) B(M.wood, 0.78 + dx, 0.18, -0.15, 0.09, 0.12, 0.48);
  for (const dz of [-0.16, 0, 0.16]) B(M.wood, 0.78, 0.26, -0.15 + dz, 0.67, 0.04, 0.13);
  carton(0.78, 0.49, -0.15, 0.59, 0.42, 0.42, 9);
  const boot = B(M.steel, 4.45, 2.862, -1.4, 0.38, 0.035, 0.32);
  transform(boot, { rotZ: -9.9, about: [4.45, 2.862, -1.4] });
  C(M.steel, 4.45, 2.95, -1.4, 0.1, 0.16, 'y', 10);
  C(M.roof, 4.45, 3.05, -1.4, 0.14, 0.04, 'y', 10);
}

function bakery() {
  // Retain the silo, its cone and three metal bands, roof monitor, oven wing, and projecting conveyor.
  controls(2.7125, 1.74, -0.037, 15);
  C(M.steel, 3.875, 1.24, -0.086, 0.24, 0.023, 'z', 12);
  C(M.brass, 3.875, 1.24, -0.069, 0.065, 0.016, 'z');
  atlas(13, 3.875, 0.87, -0.179, 0.72, 0.16);
  B(M.peach, 0, 1.0385, 2.493, 1.72, 1.25, 0.01);
  soft(M.dark, 0, 1.3, 2.511, 1.37, 0.57, 0.04, 0.025);
  B(M.glass, 0, 1.3, 2.536, 1.2, 0.43, 0.008);
  B(M.brass, 0, 0.9, 2.54, 0.63, 0.03, 0.04);
  for (const x of [-0.34, 0.34]) B(M.steel, x, 0.9, 2.51, 0.03, 0.03, 0.06);
  atlas(10, 0, 1.94, 2.447, 1.7, 0.24);
  for (let i = 0; i < 5; i++) B(M.brass, 0, 0.52 + i * 0.065, 2.5, 1.53, 0.022, 0.018);
  for (const x of [-0.4, 0, 0.4]) {
    soft(M.peach, x, 1.3, 2.98, 0.24, 0.089, 0.35, 0.04);
    for (const dz of [-0.09, 0.02]) B(M.trim, x, 1.347, 2.98 + dz, 0.15, 0.008, 0.024);
  }
  // Flour delivery and a compact kneading bench remain visible beside the open oven wing.
  worktable(-0.35, -0.75, 1.5);
  C(M.steel, -0.78, 1.03, -0.75, 0.22, 0.18);
  C(M.trim, -0.78, 1.127, -0.75, 0.18, 0.015);
  carton(0.05, 1.12, -0.75, 0.42, 0.36, 0.38, 10);
  atlas(10, -3.72, 2.2, -0.3035, 0.63, 0.46);
  // Fix the silo placard to a tangent mounting pad rather than leaving it in the air.
  B(M.trim, -3.72, 2.2, -0.33, 0.65, 0.48, 0.045);
  for (const x of [-3, 2.2]) C(M.roof, x, 4.0, -2.38648, 0.186, 0.035, 'y', 12);
  // A compact cooling trolley, with grounded wheels and three trays of bread.
  for (const dx of [-0.29, 0.29]) for (const dz of [-0.2, 0.2]) {
    C(M.dark, -1.7 + dx, 0.22, -0.36 + dz, 0.1, 0.055, 'x');
    B(M.steel, -1.7 + dx, 1.01, -0.36 + dz, 0.035, 1.58, 0.035);
  }
  for (const y of [0.51, 1.02, 1.53]) {
    B(M.steel, -1.7, y, -0.36, 0.7, 0.035, 0.53);
    for (const x of [-1.87, -1.53]) {
      soft(M.peach, x, y + 0.073, -0.36, 0.25, 0.11, 0.36, 0.04);
      B(M.trim, x, y + 0.132, -0.36, 0.15, 0.009, 0.025);
    }
  }
  B(M.accent, -1.7, 1.77, -0.143, 0.7, 0.13, 0.025);
  atlas(10, -1.7, 1.77, -0.126, 0.65, 0.1);
}

function sawmill() {
  // The original three bent log rails are kept, and gain an anchored rack and circular log ends.
  for (const x of [-4.98, -3.22]) B(M.roof, x, 0.955, -0.4, 0.07, 1.67, 0.075);
  for (const y of [0.6975, 1.1625, 1.6275]) {
    C(M.wood, -4.13, y + 0.195, -0.4, 0.135, 1.7, 'x');
    C(M.trim, -3.273, y + 0.195, -0.4, 0.107, 0.012, 'x');
    C(M.brass, -3.263, y + 0.195, -0.4, 0.065, 0.006, 'x');
  }
  lineSupports(3.5805, 0.499);
  // A visible toothed blade and guide make the original worktable read as a saw station.
  C(M.steel, 3.5805, 0.94, 0.499, 0.27, 0.035, 'z', 16);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    const p = B(M.steel, 3.5805 + Math.cos(a) * 0.268, 0.94 + Math.sin(a) * 0.268, 0.499, 0.055, 0.052, 0.042);
    transform(p, { rotZ: i * 30, about: [3.5805 + Math.cos(a) * 0.268, 0.94 + Math.sin(a) * 0.268, 0.499] });
  }
  for (const z of [0.04, 0.91]) B(M.wood, 3.66, 0.84, z, 2.63, 0.065, 0.24);
  B(M.brass, 3.5805, 0.846, 0.25, 2.9, 0.035, 0.06);
  B(M.steel, 3.5805, 1.705, 0.499, 2.79, 0.05, 0.05);
  B(M.steel, 3.5805, 1.465, 0.499, 0.04, 0.48, 0.04);
  soft(M.accent, 3.5805, 1.24, 0.499, 0.52, 0.1, 0.15, 0.02);
  atlas(4, 2.47, 0.6355, 1.435, 0.34, 0.19);
  C(M.clay, 2.78, 0.6355, 1.447, 0.035, 0.027, 'z');
  atlas(5, 3.5805, 0.62, 1.434, 0.44, 0.23);
  // Low plank stack on bearers, within the open room and away from the doorway.
  for (const x of [-0.85, 0.85]) B(M.roof, x, 0.21, 0.45, 0.14, 0.18, 0.95);
  for (let i = 0; i < 4; i++) B(M.wood, 0, 0.34 + i * 0.13, 0.45, 2.25, 0.105, 0.82);
  for (const x of [-0.7, 0.7]) B(M.trim, x, 0.537, 0.867, 0.055, 0.49, 0.012);
  atlas(11, 0.25, 0.55, 0.874, 0.48, 0.33);
}

function plywood() {
  // The four original sawtooth roof planes, green vertical panes, press canopy, and braces are untouched.
  for (const y of [0.59675, 0.82925, 1.06175, 1.29425]) {
    for (const dy of [-0.025, 0.023]) B(M.brass, -0.015, y + dy, 2.0825, 3.79, 0.009, 0.01);
  }
  for (const x of [-1.5, 1.48]) B(M.roof, x, 0.33, 1.07, 0.18, 0.42, 1.9);
  for (const x of [-1.27, 1.24]) {
    C(M.steel, x, 2.42, 1.07, 0.13, 1.36, 'y', 10);
    C(M.brass, x, 2.13, 1.07, 0.078, 0.69, 'y', 10);
  }
  B(M.accent, -0.015, 1.86, 2.083, 3.73, 0.19, 0.012);
  atlas(6, -0.015, 1.86, 2.095, 0.85, 0.16);
  controls(2.155, 1.42, 2.319, 5);
  for (const x of [-1.2, 1.17]) B(M.steel, x, 3.244, 2.324, 0.035, 0.12, 0.09);
  soft(M.roof, -0.015, 3.25, 2.36, 2.9, 0.27, 0.055, 0.012);
  atlas(14, -0.015, 3.25, 2.393, 2.79, 0.23);
  // Veneer inspection bench at the right of the existing press.
  worktable(3.65, -0.48, 1.5);
  for (let i = 0; i < 3; i++) B(M.wood, 3.65, 0.955 + i * 0.028, -0.48, 1.31, 0.024, 0.56);
  B(M.steel, 3.65, 0.73, -0.23, 1.4, 0.045, 0.05);
  B(M.accent, 3.65, 0.73, -0.177, 0.61, 0.21, 0.06);
  atlas(11, 3.65, 0.73, -0.143, 0.55, 0.18);
  const boot = B(M.steel, 3.1, 2.984, -1.4, 0.38, 0.035, 0.32);
  transform(boot, { rotZ: 16.39, about: [3.1, 2.984, -1.4] });
  C(M.steel, 3.1, 3.115, -1.4, 0.105, 0.25, 'y', 10);
  C(M.roof, 3.1, 3.26, -1.4, 0.145, 0.04, 'y', 10);
}

function exactSize(row) {
  const parts = allParts(), b = bounds(parts.flatMap(p => p.positions)), expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(b.max[k] - b.min[k] - expected[k]) > 0.002) throw Error(`Detail exceeds catalog envelope on axis ${k}: ${JSON.stringify(b)}`);
  const scale = expected.map((v, k) => v / (b.max[k] - b.min[k]));
  const offset = b.min.map((v, k) => k === 1 ? v : (v + b.max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - offset[i % 3]) * scale[i % 3];
    p.box = bounds(p.positions);
  }
  if (parts.reduce((n, p) => n + p.positions.length / 3, 0) > 10000) throw Error('Bundle model exceeds 10,000 points');
}

export default async function make(row) {
  const kind = Number(row.short.match(/mf-(\d+)/)[1]), c = CONFIG[kind];
  if (!c) throw Error(`Not a bld036 building: ${row.short}`);
  const materials = [
    { name: 'Original warm flat masonry', color: [0.8631572, 0.7758222, 0.6038274, 1] },
    { name: 'Light warm interior', color: linear('ivory') },
    { name: 'Ivory enamel', color: linear('ivory') },
    { name: 'Teal fittings', color: linear('teal') },
    { name: `${c.accent} factory accents`, color: linear(c.accent) },
    { name: 'Matte service metal', color: linear('steel') },
    { name: 'Charcoal equipment', color: linear('charcoal') },
    { name: 'Clean original green glass', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] },
    { name: 'Mint enamel', color: linear('mint') },
    { name: 'Sky enamel', color: linear('sky') },
    { name: 'Brass small fittings', color: linear('brass') },
    { name: 'Plant leaves', color: linear('sage') },
    { name: 'Terracotta pots and buttons', color: linear('clay') },
    { name: 'Warm lamps', color: linear('butter') },
    { name: 'Shared washable floor tiles', texture: 2 },
    { name: 'Shared oak wood', texture: 3 },
    { name: 'Shared Korean factory sign atlas', texture: 0 },
    { name: 'Shared equipment and address atlas', texture: 1 },
    { name: 'Bakery peach', color: linear('peach') },
  ];
  original(row, c, kind, materials);
  common(row, c, kind);
  ({ 69: bottling, 70: bakery, 71: sawmill, 72: plywood })[kind]();
  exactSize(row);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
