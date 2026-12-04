import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld030-source.mjs';
import { bundleTextures } from './_bundle-bld030-art.mjs';

const M = { wall: 0, inner: 1, trim: 2, roof: 3, accent: 4, steel: 5, dark: 6, glass: 7,
  mint: 8, sky: 9, brass: 10, green: 11, clay: 12, light: 13, floor: 14, wood: 15, sign: 16, art: 17 };
const CONFIG = {
  45: { cx: 0.0751, z: -0.145, w: 6.6, d: 4.8, top: 2.42, roofTop: 2.57, wy: 1.63, windows: [-1.4429, 0.0751, 1.5931], accent: 'mint', signW: 2.2 },
  46: { cx: 0.0837, z: -0.145, w: 5.4, d: 4.2, top: 3.32, roofTop: 3.32, wy: 2.125, windows: [-1.1583, 0.0837, 1.3257], accent: 'sky', signW: 2.2 },
  47: { cx: 0.07135, z: -0.145, w: 4.6, d: 5, top: 4.52, roofTop: 4.68, wy: 2.785, windows: [-0.98665, 0.07135, 1.12935], accent: 'lilac', signW: 1.78 },
  48: { cx: -0.12875, z: -0.85538, w: 10, d: 5.5, top: 2.52, roofTop: 2.68, wy: 1.685, windows: [-2.42875, -0.12875, 2.17125], accent: 'peach', signW: 2.6 },
};
const linear = name => [...PALETTE[name].map(v => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }), 1];
const B = (m, x, y, z, w, h, d, opts) => box(m, x, y, z, w, h, d, opts);
const C = (m, x, y, z, r, h, axis = 'y', seg = 10) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const soft = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

function atlas(tile, x, y, z, w, h, facing = '+z', name = false) {
  const p = decal(name ? M.sign : M.art, x, y, z, w, h, facing);
  const u = name ? 0 : tile % 4 / 4, v = name ? tile / 4 : Math.floor(tile / 4) / 4;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = u + (0.005 + p.uvs[i] * 0.99) * (name ? 1 : 0.25);
    p.uvs[i + 1] = v + (0.005 + p.uvs[i + 1] * 0.99) / 4;
  }
}

function source(row, c, materials) {
  const parts = sourceParts(row.short), colorMaterials = new Map();
  for (const p of parts) {
    const { min, max } = p.box;
    if (p.sourceMaterial === 0 && p.start === 0) p.material = M.floor;
    else if (p.sourceMaterial === 0 && p.start >= 36 && p.start < 144) {
      p.material = M.wall;
      // Give only the room-facing triangles a lighter interior finish, without adding wall surfaces.
      const inside = [], outside = [];
      for (let i = 0; i < p.indices.length; i += 3) {
        const n = p.normals.slice(p.indices[i] * 3, p.indices[i] * 3 + 3);
        const inner = max[0] - min[0] < 0.3 ? (min[0] < c.cx ? n[0] > 0.9 : n[0] < -0.9) : n[2] > 0.9;
        (inner ? inside : outside).push(...p.indices.slice(i, i + 3));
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
        allParts().push({ material, positions, normals, uvs, indices: mapped, box: p.box });
      }
      continue;
    } else {
      // Keep the original clean glazing, roof colours, equipment colours, and structural thicknesses.
      const key = p.color.map(v => v.toFixed(6)).join('/') + '/' + (p.alpha || '');
      if (!colorMaterials.has(key)) {
        const metallic = p.pbr?.metallicFactor || 0;
        const color = p.color.map((v, k) => k < 3 ? v * (p.pbr?.baseColorFactor?.[k] ?? 1) * (metallic > 0.3 ? 1 - metallic : 1) : v);
        colorMaterials.set(key, materials.length);
        materials.push({ name: `Original finish ${colorMaterials.size}`, color, ...(p.alpha === 'BLEND' ? { alpha: 'blend' } : {}) });
      }
      p.material = colorMaterials.get(key);
    }
    // One continuous gable has several original colour strips. Their loose AO boxes must not
    // shadow neighbouring coplanar strips as if solid blocks lay above the roof.
    if (row.short === 'fac-mf-046-v1' && p.sourceMaterial === 1 && p.start < 252) p.aoGroup = 'lens-gable';
    allParts().push(p);
  }
}

function plant(x, z, floor = 0.12, scale = 1) {
  C(M.clay, x, floor + 0.14 * scale, z, 0.145 * scale, 0.28 * scale, 'y', 8);
  C(M.dark, x, floor + 0.282 * scale, z, 0.127 * scale, 0.012 * scale, 'y', 8);
  for (const [dx, dz, h] of [[-0.08, 0.03, 0.42], [0.07, 0, 0.52], [0, -0.06, 0.61]]) {
    B(M.green, x + dx * scale, floor + (0.28 + h / 2) * scale, z + dz * scale, 0.028 * scale, h * scale, 0.026 * scale);
    for (const side of [-1, 1]) {
      const p = soft(M.green, x + (dx + side * 0.055) * scale, floor + (0.28 + h * 0.71) * scale,
        z + dz * scale, 0.19 * scale, 0.055 * scale, 0.11 * scale, 0.02 * scale);
      transform(p, { rotZ: side * 27, about: [x + dx * scale, floor + (0.28 + h * 0.71) * scale, z + dz * scale] });
    }
  }
}

function bin(x, z, floor = 0.12) {
  soft(M.accent, x, floor + 0.26, z, 0.34, 0.52, 0.34);
  soft(M.trim, x, floor + 0.536, z, 0.37, 0.045, 0.37, 0.012);
  B(M.dark, x, floor + 0.56, z, 0.23, 0.007, 0.13);
  atlas(7, x, floor + 0.3, z + 0.174, 0.22, 0.22);
}

function bench(x, z, width = 1.35, floor = 0.12) {
  for (const dx of [-(width / 2 - 0.17), width / 2 - 0.17]) {
    B(M.steel, x + dx, floor + 0.16, z, 0.075, 0.32, 0.39);
    B(M.steel, x + dx, floor + 0.49, z - 0.175, 0.045, 0.48, 0.045);
  }
  for (let i = 0; i < 3; i++) soft(M.wood, x, floor + 0.35, z - 0.14 + i * 0.14, width, 0.055, 0.12, 0.012);
  for (let i = 0; i < 2; i++) soft(M.wood, x, floor + 0.52 + i * 0.14, z - 0.19, width, 0.11, 0.04, 0.012);
}

function monitor(x, y, z, w = 0.58, h = 0.39) {
  soft(M.dark, x, y, z, w, h, 0.055, 0.013);
  atlas(4, x, y, z + 0.031, w - 0.045, h - 0.045);
}

function tubeBetween(m, a, b, radius) {
  const delta = b.map((n, i) => n - a[i]), length = Math.hypot(...delta), center = a.map((n, i) => (n + b[i]) / 2);
  const p = C(m, 0, 0, 0, radius, length, 'y', 8);
  transform(p, { rotX: Math.asin(delta[2] / length) * 180 / Math.PI,
    rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, move: center });
}

function worktable(x, z, width = 1.5, top = 0.98) {
  for (const dx of [-(width / 2 - 0.12), width / 2 - 0.12]) for (const dz of [-0.27, 0.27]) {
    B(M.steel, x + dx, (0.12 + top - 0.06) / 2, z + dz, 0.045, top - 0.18, 0.045);
  }
  soft(M.trim, x, top - 0.03, z, width, 0.06, 0.7, 0.014);
  B(M.dark, x, top + 0.11, z - 0.18, 0.055, 0.22, 0.045);
  B(M.steel, x, top + 0.015, z - 0.18, 0.28, 0.03, 0.19);
  monitor(x, top + 0.36, z - 0.18);
  B(M.dark, x, top + 0.012, z + 0.18, 0.42, 0.024, 0.13);
}

function ac(x, y, back) {
  for (const dx of [-0.24, 0.24]) B(M.steel, x + dx, y - 0.24, back - 0.075, 0.065, 0.06, 0.15);
  soft(M.trim, x, y, back - 0.105, 0.69, 0.43, 0.18, 0.02);
  C(M.dark, x - 0.105, y, back - 0.203, 0.142, 0.018, 'z', 12);
  C(M.steel, x - 0.105, y, back - 0.216, 0.043, 0.012, 'z', 10);
  for (const offset of [-0.08, 0, 0.08]) B(M.steel, x - 0.105 + offset, y, back - 0.216, 0.012, 0.245, 0.012);
  atlas(13, x + 0.21, y, back - 0.199, 0.15, 0.28, '-z');
}

function common(row, c, kind) {
  const front = c.z + c.d / 2, back = c.z - c.d / 2;
  const left = c.cx - c.w / 2, right = c.cx + c.w / 2, x = row.entrance.x, face = front + 0.135;
  // Preserve the original door leaf at the approach marker minus 0.45 m, and its original landing.
  B(M.glass, x, 0.77, face + 0.0013, 0.78, 1.29, 0.0014);
  B(M.brass, x + 0.23, 0.83, face + 0.053, 0.024, 0.25, 0.027);
  for (const y of [0.72, 0.94]) B(M.brass, x + 0.23, y, face + 0.035, 0.025, 0.025, 0.055);
  B(M.trim, x, 0.075, front + 0.19, 1.04, 0.06, 0.24);
  // New striped cover touches the existing canopy; the name is carried by two canopy brackets.
  for (let i = 0; i < 6; i++) B(i % 2 ? M.trim : M.accent, x - 0.5625 + i * 0.225, 1.805, front + 0.19, 0.213, 0.01, 0.475);
  for (const dx of [-0.45, 0.45]) B(M.steel, x + dx, 1.9, front + 0.23, 0.032, 0.2, 0.032);
  soft(M.roof, x, 2.02, front + 0.23, c.signW, 0.36, 0.06, 0.015);
  atlas(kind - 45, x, 2.02, front + 0.264, c.signW - 0.035, 0.325, '+z', true);
  B(M.steel, x + 0.555, 1.39, front + 0.04, 0.14, 0.045, 0.06);
  B(M.dark, x + 0.607, 1.39, front + 0.04, 0.1, 0.25, 0.13);
  B(M.light, x + 0.607, 1.39, front + 0.111, 0.075, 0.17, 0.02);
  B(M.roof, x - 0.58, 1.3, front + 0.037, 0.24, 0.2, 0.045);
  atlas(kind - 45, x - 0.58, 1.3, front + 0.0635, 0.22, 0.18);
  B(M.trim, x + 0.6, 0.9, front + 0.022, 0.23, 0.24, 0.035);
  atlas(14, x + 0.6, 0.9, front + 0.043, 0.215, 0.22);
  // Shallow rear service fittings remain inside the originals' projecting sill footprint.
  ac(right - 0.52, Math.min(1.05, c.wy - 0.48), back);
  const px = right - 0.12;
  C(M.roof, px, (0.18 + c.top) / 2, back - 0.115, 0.036, c.top - 0.18, 'y', 8);
  C(M.roof, px, c.top - 0.025, back - 0.08, 0.036, 0.1, 'z', 8);
  for (const y of [0.35, c.top - 0.22]) B(M.steel, px, y, back - 0.048, 0.09, 0.045, 0.13);
  B(M.roof, c.cx, c.top + 0.015, back - 0.035, c.w + 0.08, 0.055, 0.07);
  for (const wx of c.windows) {
    B(M.accent, wx, c.wy + 0.405, back - 0.105, 0.88, 0.045, 0.21);
    B(M.wood, wx, c.wy - 0.405, back + 0.23, 0.78, 0.045, 0.25);
    for (let i = 0; i < 3; i++) B(i % 2 ? M.accent : M.mint, wx - 0.22 + i * 0.17, c.wy - 0.24, back + 0.23, 0.11, 0.28, 0.15);
  }
  // Interior lighting under the surviving rear roof; nothing spans the open front.
  for (const lx of [c.cx - c.w * 0.22, c.cx + c.w * 0.22]) {
    B(M.steel, lx, c.top - 0.035, back + 0.72, 0.77, 0.07, 0.16);
    B(M.light, lx, c.top - 0.076, back + 0.72, 0.69, 0.014, 0.12);
  }
  B(M.accent, c.cx, 0.23, back - 0.005, c.w - 0.05, 0.19, 0.01);
  for (const sx of [-1, 1]) {
    const wx = c.cx + sx * (c.w / 2 - 0.004);
    B(M.accent, wx, 0.23, c.z, 0.012, 0.19, c.d - 0.03);
  }
  // A safety placard fixed to the rear wall, visible through the open room.
  atlas(5, left + 0.45, Math.min(c.top - 0.5, 2.3), back + 0.185, 0.32, 0.38);
  // Small extinguisher on an actual side-wall bracket, beside the original entrance.
  B(M.steel, left + 0.197, 0.4, front - 0.38, 0.034, 0.25, 0.11);
  C(M.clay, left + 0.255, 0.4, front - 0.38, 0.065, 0.3, 'y', 8);
  C(M.brass, left + 0.255, 0.565, front - 0.38, 0.023, 0.03, 'y', 8);
  B(M.dark, left + 0.255, 0.592, front - 0.365, 0.035, 0.023, 0.1);
  B(M.dark, left + 0.255, 0.465, front - 0.3, 0.018, 0.25, 0.018);
}

function electronics(c) {
  monitor(-3.0776, 1.91, 0.679, 0.34, 0.4);
  atlas(8, -3.0776, 1.43, 0.659, 0.3, 0.23);
  // Original front reel is retained, with a spindle, face plate, and indicator lamps.
  C(M.steel, -1.9151, 1.24, 0.635, 0.23, 0.022, 'z', 12);
  C(M.brass, -1.9151, 1.24, 0.652, 0.065, 0.012, 'z', 10);
  B(M.steel, -2.898, 1.99, 0.666, 0.065, 0.35, 0.03);
  for (const [dy, m] of [[2.12, M.mint], [1.99, M.light], [1.86, M.clay]]) C(m, -2.898, dy, 0.681, 0.026, 0.025, 'z', 8);
  worktable(0.88, -0.1, 2.05);
  for (const px of [0.2, 1.55]) {
    B(M.mint, px, 0.997, -0.03, 0.43, 0.034, 0.32);
    B(M.dark, px, 1.035, -0.03, 0.15, 0.04, 0.13);
    for (let i = 0; i < 4; i++) B(M.brass, px - 0.14 + i * 0.09, 1.02, 0.087, 0.025, 0.012, 0.05);
  }
  B(M.accent, 0.8, 0.4, -0.7, 0.38, 0.055, 0.35);
  for (const dx of [-0.13, 0.13]) B(M.steel, 0.8 + dx, 0.246, -0.7, 0.032, 0.25, 0.28);
  // The original raised roof monitor is kept, with a proper louvred front.
  B(M.steel, 0.0751, 2.8, -0.517, 2.55, 0.28, 0.024);
  for (let i = 0; i < 5; i++) B(M.roof, 0.0751, 2.705 + i * 0.047, -0.499, 2.42, 0.016, 0.016);
  // The original low foreground block becomes a slatted neighbourhood seat.
  for (let i = 0; i < 3; i++) soft(M.wood, 1.9231, 0.325, 2.0 + i * 0.19, 1.7, 0.05, 0.16, 0.012);
  for (const dx of [-0.65, 0.65]) B(M.steel, 1.9231 + dx, 0.59, 1.98, 0.045, 0.57, 0.045);
  for (let i = 0; i < 2; i++) soft(M.wood, 1.9231, 0.59 + i * 0.14, 1.96, 1.7, 0.11, 0.04, 0.012);
  plant(2.92, 1.56); bin(-0.64, 1.83);
}

function optical(c) {
  monitor(-1.9251, 1.736, -0.3045, 0.9, 0.7);
  B(M.steel, -1.9251, 1.26325, -0.375, 1.085, 0.0155, 0.093);
  for (const x of [-2.6226, -1.9251, -1.2276]) {
    C(M.steel, x, 1.26325, 0.0125, 0.1395, 0.0155, 'y', 10);
    C(M.steel, x, 1.654, 0.0125, 0.143, 0.022, 'y', 10);
    C(M.glass, x, 1.67, 0.0125, 0.116, 0.01, 'y', 10);
    atlas(6, x, 1.187, 0.544, 0.25, 0.09);
  }
  // Retain the original right-side green clean bench screen, including its full pane.
  monitor(1.9251, 1.581, 0.198, 0.87, 0.4);
  B(M.trim, 0.837, 1.94, 0.338, 0.025, 0.04, 1.8);
  B(M.trim, 0.837, 0.2, 0.338, 0.025, 0.04, 1.8);
  atlas(9, 2.69, 1.65, -0.521, 0.3, 0.36);
  for (const x of [1.55, 2.2]) {
    C(M.steel, x, 1.273, 0.48, 0.095, 0.035, 'y', 10);
    C(M.glass, x, 1.299, 0.48, 0.074, 0.018, 'y', 10);
  }
  // A short roof vent follows the rear gable slope and stays below its original ridge cap.
  C(M.steel, 2.23, 3.65, -1.9, 0.12, 0.31, 'y', 10);
  C(M.roof, 2.23, 3.816, -1.9, 0.165, 0.035, 'y', 10);
  bench(0.02, 1.45, 1.05); plant(2.45, 1.55, 0.12, 0.85); bin(-0.72, 1.42);
}

function fiber(c) {
  // Original tall cylinder, cone, circumferential rings, roof headhouse and stack all survive.
  B(M.steel, -1.40065, 5.05, -0.473, 0.7, 0.64, 0.024);
  atlas(13, -1.40065, 5.05, -0.457, 0.64, 0.58);
  for (const y of [5.65, 6.12]) C(M.steel, -1.40065, y, -1.445, 0.254, 0.035, 'y', 12);
  B(M.steel, -1.63985, 2.18, 0.744, 0.38, 0.52, 0.03);
  atlas(12, -1.63985, 2.18, 0.764, 0.34, 0.47);
  // Slim inspection ladder is fixed to the tower by three pairs of standoffs.
  for (const x of [-1.36, -1.06]) {
    C(M.steel, x, 1.98, 0.85, 0.017, 3.56, 'y', 8);
    for (const y of [0.5, 1.85, 3.22]) B(M.steel, x, y, 0.61, 0.025, 0.025, 0.48);
  }
  for (let i = 0; i < 12; i++) C(M.steel, -1.21, 0.35 + i * 0.28, 0.85, 0.014, 0.3, 'x', 8);
  worktable(1.15, -0.47, 1.45, 0.96);
  // Receiving reel, its axle and two grounded supports make the drawing process legible.
  for (const dx of [-0.31, 0.31]) B(M.roof, 1.24 + dx, 0.34, 0.67, 0.065, 0.44, 0.52);
  C(M.brass, 1.24, 0.58, 0.67, 0.3, 0.36, 'z', 12);
  for (const z of [0.478, 0.862]) C(M.steel, 1.24, 0.58, z, 0.335, 0.025, 'z', 12);
  C(M.dark, 1.24, 0.58, 0.887, 0.07, 0.025, 'z', 10);
  tubeBetween(M.brass, [-0.947, 0.9, 0.1], [1.0, 0.73, 0.67], 0.009);
  for (const y of [1.48, 2.96, 4.18]) B(M.accent, c.cx + c.w / 2 + 0.005, y, c.z, 0.01, 0.02, c.d - 0.04);
  bench(1.2, 1.9, 1.15); plant(2.0, 1.01, 0.12, 0.75); bin(-0.35, 1.75);
}

function battery(c) {
  // Original 27 upright cell plates remain separate; add terminals and readable front-row QC labels.
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = -4.49975 + col * 0.651, y = 0.6355 + row * 0.93;
    for (const dx of [-0.14, 0.14]) B(M.steel, x + dx, y + 0.29, -0.4321, 0.07, 0.022, 0.04);
    atlas(6, x, y, -0.401, 0.29, 0.28);
  }
  B(M.roof, -3.84875, 2.86, -0.6491, 2.22, 0.13, 0.07);
  for (const x of [-4.93, -2.77]) B(M.steel, x, 2.81, -0.6491, 0.035, 0.1, 0.05);
  atlas(10, -3.84875, 2.86, -0.609, 0.79, 0.12);
  // Shipping rack: original cartons, shelf thicknesses, uprights and transfer plinth are retained.
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    const x = -0.73635 + col * 0.6076, y = 0.62 + row * 0.93;
    B(M.trim, x, y, 2.378, 0.055, 0.51, 0.008);
    B(M.trim, x, y + 0.268, 2.04788, 0.055, 0.008, 0.63);
    atlas(11, x + 0.12, y - 0.03, 2.386, 0.2, 0.23);
  }
  for (let row = 0; row < 3; row++) B(M.accent, -0.12875, 0.28675 + row * 0.93, 2.52, 2.15, 0.07, 0.014);
  for (let i = 0; i < 6; i++) C(M.steel, -0.811 + i * 0.273, 0.647, 3.52038, 0.027, 0.55, 'z', 8);
  for (const x of [-0.8, 0.55]) B(M.roof, x, 0.19, 3.5, 0.055, 0.38, 0.35);
  // Original green inspection pane stays a complete, flat pane inside the tall gantry.
  for (const x of [2.07, 4.49]) B(M.trim, x, 1.55, -0.13, 0.035, 1.95, 0.025);
  for (const y of [0.565, 2.53]) B(M.trim, 3.28125, y, -0.13, 2.455, 0.035, 0.025);
  B(M.dark, 4.754, 1.63, 0.039, 0.2, 0.43, 0.06);
  atlas(4, 4.754, 1.68, 0.074, 0.16, 0.25);
  C(M.clay, 4.754, 1.51, 0.079, 0.027, 0.025, 'z', 8);
  for (const [x, m] of [[4.67, M.mint], [4.75, M.light], [4.83, M.clay]]) C(m, x, 3.425, 0.063, 0.025, 0.04, 'z', 8);
  // Compact filtration unit on the existing flat rear roof, below the gantry's landmark height.
  for (const dx of [-0.3, 0.3]) B(M.steel, 2.8 + dx, 2.71, -2.45, 0.075, 0.06, 0.72);
  soft(M.trim, 2.8, 2.98, -2.45, 0.9, 0.48, 0.7, 0.024);
  atlas(13, 2.8, 2.98, -2.096, 0.76, 0.34);
  bench(3.1, 1.28, 1.6); plant(-4.6, 1.34); bin(1.47, 1.4);
}

function exactSize(row) {
  const parts = allParts(), b = bounds(parts.flatMap(p => p.positions));
  const expected = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(b.max[k] - b.min[k] - expected[k]) > 0.002) {
    throw Error(`A detail exceeds the original catalog envelope on axis ${k}: ${JSON.stringify(b)}`);
  }
  // Original exports have a few 1e-5 m rounding differences; remove those, including all decals.
  const scales = expected.map((v, k) => v / (b.max[k] - b.min[k]));
  const offsets = b.min.map((v, k) => k === 1 ? v : (v + b.max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = (p.positions[i] - offsets[i % 3]) * scales[i % 3];
    p.box = bounds(p.positions);
  }
  const groups = new Map();
  for (const p of parts) if (p.aoGroup) {
    if (!groups.has(p.aoGroup)) groups.set(p.aoGroup, []);
    groups.get(p.aoGroup).push(p);
  }
  for (const group of groups.values()) {
    const shared = bounds(group.flatMap(p => p.positions));
    for (const p of group) p.box = shared;
  }
}

export default async function make(row) {
  const kind = Number(row.short.match(/mf-(\d+)/)[1]), c = CONFIG[kind];
  if (!c) throw Error(`Not a bld030 building: ${row.short}`);
  const materials = [
    { name: 'Warm flat exterior render', color: linear('cream') },
    { name: 'Lighter room finish', color: linear('ivory') },
    { name: 'Ivory enamel', color: linear('ivory') },
    { name: 'Teal fixtures', color: linear('teal') },
    { name: `${c.accent} accent`, color: linear(c.accent) },
    { name: 'Matte grey service metal', color: linear('steel') },
    { name: 'Charcoal equipment', color: linear('charcoal') },
    { name: 'Clean original green glazing', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] },
    { name: 'Mint enamel', color: linear('mint') },
    { name: 'Sky enamel', color: linear('sky') },
    { name: 'Brass small fittings', color: linear('brass') },
    { name: 'Plant leaves', color: linear('sage') },
    { name: 'Terracotta pots and safety buttons', color: linear('clay') },
    { name: 'Warm light', color: linear('butter') },
    { name: 'Clean tiled floor', texture: 2 },
    { name: 'Oak bench slats', texture: 3 },
    { name: 'Shared Korean factory name atlas', texture: 0 },
    { name: 'Shared equipment, address and QC atlas', texture: 1 },
  ];
  source(row, c, materials);
  common(row, c, kind);
  ({45: electronics, 46: optical, 47: fiber, 48: battery})[kind](c);
  exactSize(row);
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
