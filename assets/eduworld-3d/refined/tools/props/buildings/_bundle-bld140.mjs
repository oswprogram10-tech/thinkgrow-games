// L20 memorial halls and literature halls. Dimensions below were measured from
// the four originals, including the offset pavilions and their original hips.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { makeTextures } from './_bundle-bld140-art.mjs';

const M = { wall: 0, trim: 1, stone: 2, roof: 3, edge: 4, accent: 5,
  glass: 6, wood: 7, steel: 8, brass: 9, dark: 10, leaf: 11, mint: 12,
  pot: 13, paper: 14, rose: 15, yellow: 16, blue: 17, sign: 18, poster: 19 };
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const linear = (rgb) => [...rgb.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const LOOKS = {
  '06a': { wall: mix(PALETTE.butter, PALETTE.cream, 0.45), roof: mix(PALETTE.teal, PALETTE.navy, 0.52), accent: PALETTE.teal, pot: PALETTE.clay },
  '06b': { wall: mix(PALETTE.peach, PALETTE.cream, 0.22), roof: PALETTE.navy, accent: PALETTE.teal, pot: PALETTE.clay },
  '07a': { wall: mix(PALETTE.cream, PALETTE.butter, 0.17), roof: mix(PALETTE.teal, PALETTE.navy, 0.65), accent: PALETTE.clay, pot: PALETTE.blush },
  '07b': { wall: mix(PALETTE.mint, PALETTE.sage, 0.35), roof: mix(PALETTE.teal, PALETTE.navy, 0.35), accent: PALETTE.clay, pot: PALETTE.peach },
};

function makeMaterials(look) {
  const solid = (name, c) => ({ name, color: linear(c) });
  return [
    solid('Smooth flat-colour render', look.wall), solid('Ivory stone joinery', PALETTE.ivory),
    solid('Sandstone footing and steps', PALETTE.sand),
    { name: 'Small slate courses', texture: 3, color: linear(look.roof) },
    solid('Folded roof edges', look.roof), solid('Painted doors and brackets', look.accent),
    // Keep the originals opaque, flat, and the same jade colour.
    { name: 'Original clean jade glazing', color: [0.3467, 0.624, 0.5583, 1] },
    { name: 'Oak benches and cabinets', texture: 2 }, solid('Painted steel', PALETTE.steel),
    solid('Brass hardware', PALETTE.brass), solid('Vent slots and soil', PALETTE.charcoal),
    solid('Sage leaves', PALETTE.sage), solid('Mint leaves', PALETTE.mint),
    solid('Ceramic planters', look.pot), solid('Paper and curtains', PALETTE.white),
    solid('Rose book covers', PALETTE.blush), solid('Warm light and flowers', PALETTE.butter),
    solid('Blue book covers', PALETTE.sky), { name: 'Shared Korean signs', texture: 0 },
    { name: 'Shared exhibition posters', texture: 1 },
  ];
}

function face(mat, vertices, uv = 1.5) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...cross) || 1, n = cross.map((v) => v / len);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
  const axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap((v) => axes.map((k) => v[k] / uv)),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k]))),
      max: [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k]))) } };
  allParts().push(part); return part;
}

function oriented(x, y, z, facing, fn) {
  const first = allParts().length;
  fn();
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function print(rect, x, y, z, w, h, facing = '+z', material = M.sign) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect, tw = material === M.sign ? 512 : 256;
  p.uvs = [u / tw, (v + rh) / 256, (u + rw) / tw, (v + rh) / 256,
    (u + rw) / tw, v / 256, u / tw, v / 256];
  return p;
}

function hipRoof(x, eave, z, w, d, rise) {
  const a = [x - w / 2, eave, z + d / 2], b = [x + w / 2, eave, z + d / 2];
  const c = [x + w / 2, eave, z - d / 2], e = [x - w / 2, eave, z - d / 2];
  const r0 = [x - w / 4, eave + rise, z], r1 = [x + w / 4, eave + rise, z];
  face(M.roof, [a, b, r1, r0]); face(M.roof, [c, e, r0, r1]);
  face(M.roof, [e, a, r0]); face(M.roof, [b, c, r1]);
  for (const s of [-1, 1]) {
    box(M.edge, x, eave, z + s * d / 2, w, 0.12, 0.10);
    box(M.edge, x + s * w / 2, eave, z, 0.10, 0.12, d);
  }
  box(M.edge, x, eave + rise - 0.022, z, w / 2 + 0.035, 0.044, 0.075);
}

function windowAt(x, y, z, facing, w = 0.93, h = 1.28, flowers = false) {
  oriented(x, y, z, facing, () => {
    // An entire pane, original 65 mm frame, original 35 mm cross. Each plane
    // has its own depth; the shelf and books sit behind the opaque glass.
    box(M.wood, 0, -h / 2 + 0.11, 0.009, w - 0.14, 0.045, 0.08);
    for (let i = 0; i < 4; i++) box([M.blue, M.rose, M.yellow, M.accent][i],
      -0.17 + i * 0.105, -h / 2 + 0.24, 0.015, 0.075, 0.22 + i * 0.02, 0.035);
    decal(M.glass, 0, 0, 0.038, w - 0.13, h - 0.13, '+z');
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - 0.0325), 0, 0.045, 0.065, h, 0.085);
      box(M.trim, 0, s * (h / 2 - 0.0325), 0.045, w - 0.13, 0.065, 0.085);
      box(M.paper, s * (w / 2 - 0.11), 0.015, 0.026, 0.07, h - 0.18, 0.012);
    }
    box(M.trim, 0, 0, 0.065, 0.035, h - 0.13, 0.024);
    box(M.trim, 0, -0.0475, 0.065, w - 0.13, 0.035, 0.024);
    box(M.trim, 0, -h / 2 - 0.005, 0.080, w + 0.09, 0.07, 0.19);
    box(M.stone, 0, h / 2 + 0.022, 0.032, w + 0.08, 0.045, 0.12);
    if (flowers) {
      box(M.pot, 0, -h / 2 - 0.045, 0.13, w * 0.75, 0.18, 0.18);
      box(M.dark, 0, -h / 2 + 0.05, 0.13, w * 0.66, 0.012, 0.14);
      for (const s of [-1, 0, 1]) {
        box(M.leaf, s * w * 0.23, -h / 2 + 0.14, 0.13, 0.14, 0.18, 0.13);
        cylinder(s ? M.rose : M.yellow, s * w * 0.23, -h / 2 + 0.235, 0.13,
          0.055, 0.035, { seg: 7, res: 1 });
      }
    }
  });
}

function lamp(x, y, z, facing = '+z', depth = 1) {
  oriented(x, y, z, facing, () => {
    const first = allParts().length;
    box(M.edge, 0, 0.03, 0.025, 0.13, 0.25, 0.05);
    box(M.brass, 0, 0.10, 0.12, 0.04, 0.04, 0.23);
    roundedBox(M.yellow, 0, -0.03, 0.20, 0.15, 0.19, 0.13, 0.018, { seg: 1, res: 1 });
    for (const s of [-1, 1]) box(M.edge, 0, -0.03 + s * 0.12, 0.20, 0.20, 0.035, 0.18);
    if (depth !== 1) for (const p of allParts().slice(first)) {
      for (let i = 2; i < p.positions.length; i += 3) p.positions[i] *= depth;
      transform(p, {});
    }
  });
}

function door(x, z, { wide = false, stepEnd = z + 0.43, label = false } = {}) {
  const w = wide ? 1.02 : 0.88, h = wide ? 1.80 : 1.82, bottom = 0.18;
  box(M.accent, x, bottom + h / 2, z - 0.012, w, h, 0.06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (w / 2 + 0.035), bottom + h / 2, z - 0.005, 0.07, h + 0.08, 0.09);
    box(M.brass, x + s * w * 0.30, 0.92, z + 0.024, 0.018, 1.22, 0.012);
    box(M.edge, x + s * w * 0.23, 0.59, z + 0.029, w * 0.35, 0.44, 0.018);
  }
  box(M.trim, x, bottom + h + 0.02, z - 0.005, w + 0.14, 0.08, 0.09);
  decal(M.glass, x, 1.56, z + 0.026, w - 0.18, 0.45, '+z');
  box(M.trim, x, bottom + h / 2, z + 0.045, 0.025, h, 0.018);
  box(M.brass, x + w * 0.29, 1.03, z + 0.059, 0.027, 0.26, 0.025);
  for (const yy of [0.93, 1.13]) box(M.brass, x + w * 0.29, yy, z + 0.037, 0.037, 0.032, 0.055);
  if (stepEnd > z) {
    box(M.stone, x, 0.045, (z + stepEnd) / 2, w + 0.32, 0.09, stepEnd - z);
    const upper = Math.min(z + 0.22, stepEnd);
    box(M.trim, x, 0.13, (z - 0.035 + upper) / 2, w + 0.14, 0.08, upper - z + 0.035);
  }
  if (label) print([262, 214, 116, 35], x, 1.10, z + 0.028, 0.40, 0.12);
}

function signboard(x, y, z, w, h, literature, facing = '+z', small = false) {
  oriented(x, y, z, facing, () => {
    roundedBox(M.trim, 0, 0, 0.035, w + 0.10, h + 0.08, 0.07, 0.018, { seg: 1, res: 10 });
    const rect = small ? [literature ? 264 : 6, 168, 242, 32] : [6, literature ? 87 : 6, 500, 70];
    print(rect, 0, 0, 0.074, w, h);
    if (!small) for (const s of [-1, 1]) cylinder(M.brass, s * (w / 2 - 0.055), 0, 0.080,
      0.022, 0.012, { axis: 'z', seg: 6, res: 1 });
  });
}

function poster(x, y, z, literature, facing = '+z', scale = 1) {
  oriented(x, y, z, facing, () => {
    box(M.wood, 0, 0, 0.029, 0.76 * scale, 1.38 * scale, 0.058);
    print([literature ? 132 : 4, 4, 120, 248], 0, 0, 0.062, 0.66 * scale, 1.27 * scale, '+z', M.poster);
    box(M.edge, 0, 0.71 * scale, 0.058, 0.86 * scale, 0.055, 0.17);
  });
}

function plant(x, z, s = 1) {
  cylinder(M.pot, x, 0.15 * s, z, 0.17 * s, 0.30 * s, { seg: 10, res: 1 });
  cylinder(M.pot, x, 0.28 * s, z, 0.195 * s, 0.055 * s, { seg: 10, res: 1 });
  cylinder(M.dark, x, 0.307 * s, z, 0.15 * s, 0.01, { seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.39996;
    cylinder(i % 2 ? M.mint : M.leaf, x + Math.cos(a) * 0.08 * s, (0.44 + i * 0.035) * s,
      z + Math.sin(a) * 0.08 * s, (0.10 - i * 0.007) * s, 0.30 * s, { seg: 7, res: 1 });
  }
}

function bench(x, z, w = 1.42, literature = false) {
  for (const s of [-1, 1]) {
    box(M.edge, x + s * w * 0.35, 0.22, z, 0.065, 0.44, 0.34);
    box(M.edge, x + s * w * 0.35, 0.63, z - 0.15, 0.055, 0.45, 0.055);
    box(M.edge, x + s * w * 0.35, 0.56, z, 0.055, 0.05, 0.34);
  }
  for (let i = 0; i < 3; i++) {
    box(M.wood, x, 0.455, z - 0.13 + i * 0.13, w, 0.065, 0.11, { uv: 0.8 });
    box(M.wood, x, 0.64 + i * 0.105, z - 0.16, w, 0.075, 0.05, { uv: 0.8 });
  }
  // A visitor's hardback or exhibition guide rests on the seat, with a brass
  // coloured ribbon crossing the cover. It stays between the two armrests.
  box(literature ? M.rose : M.blue, x + 0.12, 0.500, z + 0.035, 0.34, 0.025, 0.23);
  box(M.paper, x + 0.12, 0.521, z + 0.035, 0.31, 0.017, 0.21);
  box(literature ? M.rose : M.blue, x + 0.12, 0.534, z + 0.035, 0.34, 0.009, 0.23);
  box(M.brass, x + 0.22, 0.542, z + 0.035, 0.022, 0.007, 0.23);
}

function bins(x, z) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * 0.34;
    box(i ? M.accent : M.edge, xx, 0.26, z, 0.28, 0.52, 0.28);
    box(M.trim, xx, 0.54, z, 0.30, 0.05, 0.30);
    box(M.dark, xx, 0.44, z + 0.143, 0.15, 0.04, 0.012);
    decal(i ? M.blue : M.paper, xx, 0.26, z + 0.149, 0.10, 0.11, '+z');
  }
}

function aircon(x, y, z) {
  oriented(x, y, z, '+x', () => {
    for (const s of [-1, 1]) {
      box(M.edge, s * 0.28, -0.27, 0.10, 0.05, 0.045, 0.20);
      box(M.edge, s * 0.28, -0.20, 0.02, 0.05, 0.18, 0.04);
    }
    roundedBox(M.trim, 0, 0, 0.09, 0.79, 0.49, 0.18, 0.022, { seg: 1, res: 1 });
    cylinder(M.dark, -0.13, 0, 0.188, 0.17, 0.014, { axis: 'z', seg: 12, res: 1 });
    for (let i = -2; i <= 2; i++) box(M.steel, -0.13 + i * 0.056, 0, 0.201, 0.014, 0.28, 0.012);
    cylinder(M.steel, -0.13, 0, 0.214, 0.042, 0.015, { axis: 'z', seg: 8, res: 1 });
    for (let i = 0; i < 4; i++) box(M.edge, 0.22, -0.11 + i * 0.075, 0.187, 0.15, 0.014, 0.014);
    box(M.trim, 0.43, 0.13, 0.03, 0.08, 0.06, 0.06);
  });
}

function drain(x, back, top) {
  cylinder(M.steel, x, (top + 0.12) / 2, back - 0.12, 0.034, top - 0.12, { seg: 8, res: 10 });
  for (const y of [0.55, 1.85, top - 0.25]) box(M.edge, x, y, back - 0.065, 0.10, 0.035, 0.14);
  cylinder(M.steel, x, 0.12, back - 0.15, 0.04, 0.10, { axis: 'z', seg: 8, res: 1 });
}

function rooftopTank(x, z) {
  for (const s of [-1, 1]) box(M.edge, x + s * 0.22, 3.91, z, 0.075, 0.20, 0.51);
  cylinder(M.steel, x, 4.26, z, 0.34, 0.64, { seg: 12, res: 1 });
  for (const y of [3.99, 4.51]) cylinder(M.edge, x, y, z, 0.349, 0.025, { seg: 12, res: 1 });
  cylinder(M.trim, x, 4.60, z, 0.37, 0.045, { seg: 12, res: 1 });
  cylinder(M.edge, x + 0.40, 4.08, z, 0.033, 0.47, { seg: 8, res: 1 });
  box(M.edge, x + 0.33, 4.30, z, 0.20, 0.055, 0.055);
}

function exhibitCabinet(x, z, literature) {
  // A weatherproof book-return cabinet or a miniature local-history display.
  box(M.wood, x, 0.14, z, 0.54, 0.28, 0.40);
  box(M.accent, x, 0.64, z, 0.57, 0.78, 0.40);
  box(M.trim, x, 1.05, z, 0.63, 0.07, 0.45);
  if (literature) {
    box(M.dark, x, 0.83, z + 0.204, 0.39, 0.06, 0.012);
    print([390, 214, 116, 35], x, 0.61, z + 0.208, 0.44, 0.14);
    box(M.brass, x, 0.34, z + 0.214, 0.12, 0.025, 0.025);
  } else {
    box(M.trim, x, 0.67, z + 0.21, 0.45, 0.49, 0.035);
    print([10, 42, 110, 97], x, 0.67, z + 0.231, 0.40, 0.40, '+z', M.poster);
    box(M.brass, x, 0.37, z + 0.214, 0.33, 0.07, 0.018);
  }
  // A shallow leaflet pocket on the cabinet's side, attached to its carcass.
  box(M.brass, x - 0.18, 1.17, z + 0.04, 0.025, 0.24, 0.035);
  box(M.brass, x + 0.18, 1.17, z + 0.04, 0.025, 0.24, 0.035);
  box(M.wood, x, 1.10, z + 0.04, 0.40, 0.045, 0.17);
  for (let i = 0; i < 3; i++) {
    box([M.blue, M.rose, M.yellow][i], x - 0.12 + i * 0.12, 1.205, z + 0.02, 0.095, 0.18, 0.025);
    box(M.paper, x - 0.12 + i * 0.12, 1.23, z + 0.035, 0.055, 0.05, 0.008);
  }
}

function rearDoor(back) {
  oriented(0, 0, back, '-z', () => {
    door(0, 0.032, { stepEnd: 0.22 });
    box(M.edge, 0, 2.18, 0.10, 1.13, 0.06, 0.20);
    lamp(0.73, 1.83, 0, '+z', 0.75);
  });
}

function longCanopy(front, maxZ) {
  const z0 = -2.1303, y = 3.15, peak = 3.70;
  face(M.roof, [[-0.55, y, maxZ], [0, peak, maxZ], [0, peak, z0], [-0.55, y, z0]]);
  face(M.roof, [[0, peak, maxZ], [0.55, y, maxZ], [0.55, y, z0], [0, peak, z0]]);
  face(M.edge, [[-0.55, y, maxZ], [0.55, y, maxZ], [0, peak, maxZ]]);
  for (const s of [-1, 1]) {
    box(M.edge, s * 0.55, 3.10, (z0 + maxZ) / 2, 0.09, 0.12, maxZ - z0);
    for (const zz of [front + 1.65, maxZ - 0.17]) {
      box(M.trim, s * 0.51, 1.53, zz, 0.10, 3.06, 0.10);
      box(M.stone, s * 0.51, 0.065, zz, 0.17, 0.13, 0.17);
    }
  }
  cylinder(M.edge, 0, 3.725, (z0 + maxZ) / 2, 0.05, maxZ - z0, { axis: 'z', seg: 6, res: 10 });
  box(M.trim, 0, 3.05, maxZ - 0.16, 1.08, 0.09, 0.10);
  box(M.brass, 0, 2.90, maxZ - 0.16, 0.025, 0.25, 0.03);
  signboard(0, 2.73, maxZ - 0.20, 0.85, 0.23, false, '+z', true);
}

function domePorch(front, maxZ, entrance) {
  const r = 1.90072, cz = 1.90304, radius = r + 0.12, n = 24;
  cylinder(M.trim, 0, 1.485, cz, r, 2.65, { seg: n, res: 10 });
  cylinder(M.stone, 0, 0.12, cz, r, 0.24, { seg: n, res: 10 });
  // Same shallow elliptical dome as the original: 0.75 m rise, 2.02072 m radius.
  for (let j = 0; j < 6; j++) {
    const a0 = j * Math.PI / 12, a1 = (j + 1) * Math.PI / 12;
    const r0 = Math.cos(a0) * radius, r1 = Math.cos(a1) * radius;
    const y0 = 2.81 + Math.sin(a0) * 0.75, y1 = 2.81 + Math.sin(a1) * 0.75;
    for (let i = 0; i < 20; i++) {
      const b0 = i * Math.PI / 10, b1 = (i + 1) * Math.PI / 10;
      const bottom0 = [Math.cos(b0) * r0, y0, cz + Math.sin(b0) * r0];
      const bottom1 = [Math.cos(b1) * r0, y0, cz + Math.sin(b1) * r0];
      if (j === 5) face(M.roof, [bottom0, [0, 3.56, cz], bottom1]);
      else face(M.roof, [bottom0,
        [Math.cos(b0) * r1, y1, cz + Math.sin(b0) * r1],
        [Math.cos(b1) * r1, y1, cz + Math.sin(b1) * r1], bottom1]);
    }
  }
  cylinder(M.edge, 0, 2.825, cz, radius, 0.045, { seg: 20, res: 10, caps: false });
  const doorZ = Math.min(entrance.z - 0.015, maxZ - 0.08);
  // A solid shallow portal bridges the original cylindrical wall and door.
  box(M.trim, 0, 1.10, 3.76, 1.24, 1.93, (doorZ - 3.76) * 2);
  door(entrance.x, doorZ, { wide: true, stepEnd: maxZ });
  for (const s of [-1, 1]) box(M.accent, s * 0.88, 2.39, 3.74, 0.065, 0.22, 0.34);
  signboard(0, 2.39, 3.81, 2.88, 0.44, true);
  for (const s of [-1, 1]) {
    const angle = s * 53, xx = s * r * Math.sin(53 * Math.PI / 180), zz = cz + r * Math.cos(53 * Math.PI / 180);
    const first = allParts().length;
    windowAt(0, 0, 0, '+z', 0.71, 1.13);
    for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [xx, 1.38, zz] });
  }
  lamp(-0.88, 1.83, 3.57);
}

async function makeBuilding(row, literature) {
  const expanded = /-b-v1$/.test(row.short || row.id);
  const look = LOOKS[`${literature ? '07' : '06'}${expanded ? 'b' : 'a'}`];
  const W = row.w, D = row.d, H = row.h;
  const entrance = row.entrance || { x: 0, z: D / 2, nx: 0, nz: 1 };
  const bodyW = W - 0.50, back = -D / 2 + 0.25;
  const bodyD = expanded ? (literature ? 5.49680 : 5.10620) : D - 1.125;
  const front = back + bodyD, cz = (front + back) / 2, top = expanded ? 3.68 : 3.38;
  box(M.stone, 0, 0.10, cz, bodyW + 0.15, 0.16, bodyD + 0.15);
  box(M.wall, 0, (0.18 + top) / 2, cz, bodyW, top - 0.18, bodyD);
  for (const s of [-1, 1]) {
    box(M.stone, 0, 0.30, s > 0 ? front + 0.017 : back - 0.017, bodyW, 0.22, 0.034);
    box(M.trim, 0, top - 0.17, s > 0 ? front + 0.025 : back - 0.025, bodyW, 0.085, 0.05);
    box(M.stone, s * (bodyW / 2 + 0.017), 0.30, cz, 0.034, 0.22, bodyD);
    for (let i = 0; i < 5; i++) box(M.trim, s * (bodyW / 2 - 0.10), 0.57 + i * 0.48,
      front + 0.025, 0.20, 0.14, 0.05);
  }

  if (!expanded) {
    hipRoof(0, top, cz, bodyW + 0.40, bodyD + 0.40, H - top);
    // Small vents rest on the existing hip; the ridge remains the tallest part.
    cylinder(M.edge, bodyW / 2 - 0.73, 3.73, cz, 0.10, 0.28, { seg: 8, res: 1 });
    cylinder(M.steel, bodyW / 2 - 0.73, 3.89, cz, 0.15, 0.05, { seg: 8, res: 1 });
  } else {
    const roofW = bodyW + 0.40, roofD = bodyD + 0.40;
    box(M.edge, 0, 3.745, cz, roofW, 0.13, roofD);
    for (const s of [-1, 1]) {
      box(M.wall, s * roofW / 2, 3.82, cz, 0.10, 0.28, roofD + 0.10);
      box(M.wall, 0, 3.82, cz + s * roofD / 2, roofW, 0.28, 0.10);
    }
    const tx = -1.90072, tw = 3.47088, td = literature ? 3.40801 : 3.16585;
    const tz = literature ? -1.704475 : -2.290545;
    box(M.stone, tx, 3.57, tz, tw + 0.15, 0.16, td + 0.15);
    box(M.wall, tx, 4.15, tz, tw, 1.00, td);
    box(M.trim, tx, 3.99, tz + td / 2 + 0.02, tw, 0.10, 0.04);
    hipRoof(tx, 4.65, tz, tw + 0.40, td + 0.40, H - 4.65);
    windowAt(tx, 4.28, tz + td / 2, '+z', 1.10, 0.43);
    rooftopTank(bodyW / 2 - 1.00, back + 1.00);
    box(M.steel, 1.25, 3.96, back + 1.05, 0.40, 0.30, 0.40);
    box(M.edge, 1.25, 4.13, back + 1.05, 0.47, 0.06, 0.47);
  }

  if (!(literature && expanded)) {
    const canopyW = bodyW * 0.78;
    roundedBox(M.wall, 0, 3.05, front + 0.35, canopyW, 0.20, 1.05, 0.016, { seg: 1, res: 10 });
    // All four original 15 x 16 cm posts remain separate and unthickened.
    for (const sx of [-0.30, -0.10, 0.10, 0.30]) {
      box(M.trim, sx * bodyW, 1.55, front + 0.55, 0.15, 2.80, 0.16);
      box(M.stone, sx * bodyW, 0.075, front + 0.55, 0.19, 0.15, 0.20);
    }
    for (let i = 0; i < 18; i++) box(i % 2 ? M.trim : M.accent,
      -canopyW / 2 + (i + 0.5) * canopyW / 18, 2.928, front + 0.827,
      canopyW / 18 - 0.012, 0.065, 0.045);
    for (const s of [-1, 1]) {
      box(M.brass, s * canopyW * 0.39, 2.935, front + 0.32, 0.21, 0.035, 0.16);
      box(M.yellow, s * canopyW * 0.39, 2.908, front + 0.32, 0.16, 0.025, 0.12);
    }
    // Preserve the recessed A door and its entrance axis. The catalog markers
    // for both A models lie 0.175 m outside their entire measured bounds.
    const doorZ = expanded ? entrance.z : front + 0.11;
    if (expanded) {
      // Short narrow vestibule connects the catalog B entrance to its facade.
      for (const s of [-1, 1]) box(M.trim, s * 0.51, 1.11, (front + doorZ) / 2,
        0.09, 1.86, doorZ - front);
      box(M.trim, 0, 2.06, (front + doorZ) / 2, 1.11, 0.10, doorZ - front);
    }
    door(entrance.x, doorZ, { stepEnd: expanded ? doorZ + 0.40 : front + 0.48, label: true });
    for (const s of [-1, 1]) box(M.brass, s * 1.16, 2.94, front + 0.79, 0.025, 0.14, 0.04);
    signboard(0, 2.68, front + 0.765, 3.42, 0.41, literature);
    lamp(-0.77, 2.08, front);
    poster(-bodyW / 2 + 0.59, 1.53, front, literature);
    exhibitCabinet(bodyW / 2 - 0.43, front + 0.29, literature);
    bench(bodyW * 0.30 + 0.05, front + 0.28, 1.34, literature);
    plant(-bodyW * 0.30, front + 0.28, 0.94);
    bins(-bodyW / 2 + 0.19, front + 0.35);
    if (expanded) longCanopy(front, D / 2);
  } else {
    domePorch(front, D / 2, entrance);
    poster(-3.29, 1.55, front, true);
    poster(3.29, 1.65, front, true, '+z', 0.82);
    bench(3.05, front + 0.28, 1.35, true);
    exhibitCabinet(-2.87, front + 0.31, true);
    plant(-2.27, front + 0.83, 1.06);
    plant(2.40, front + 0.74, 0.95);
    bins(-bodyW / 2 + 0.20, front + 0.35);
  }

  // Original rear windows: same positions, dimensions and slender mullions.
  for (const s of [-1, 1]) windowAt(s * bodyW * 0.34, 1.34, back, '-z', 0.93, 1.28, s > 0);
  if (!(expanded && literature)) for (const s of [-1, 1]) windowAt(s * bodyW * 0.20, 1.44, front, '+z', 1.04, 1.30);
  for (const s of [-1, 1]) windowAt(bodyW / 2, 1.75, cz + s * bodyD * 0.27, '+x', 0.96, 1.26, s > 0);
  windowAt(-bodyW / 2, 1.74, cz + bodyD * 0.23, '-x', 1.02, 1.26);
  aircon(bodyW / 2, 0.97, cz - 0.17);
  for (const s of [-1, 1]) drain(s * (bodyW / 2 - 0.18), back, top - 0.02);
  rearDoor(back);
  poster(1.40, 1.49, back, literature, '-z', 0.74);
  signboard(-bodyW / 2, 2.75, cz - bodyD * 0.20, 1.82, 0.28, literature, '-x', true);
  const plateX = expanded && literature ? -2.27 : 0.80;
  box(M.trim, plateX, 1.85, front + 0.033, 0.43, 0.23, 0.065);
  print([literature ? 134 : 6, 214, 114, 35], plateX, 1.85, front + 0.070, 0.37, 0.16);
  return { materials: makeMaterials(look), textures: await makeTextures(), bake: { strength: 0.15 } };
}

export const makeMemorial = (row) => makeBuilding(row, false);
export const makeLiterature = (row) => makeBuilding(row, true);
