// C09 cleaning supplies and ceramics shops. A/B share construction and preserve the source roof forms.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld195-art.mjs';

const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 5 };

function polygon(material, vertices, uv = 0.7) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / len)),
    uvs: vertices.flatMap(v => [v[0] / uv, (Math.abs(n[1]) > Math.abs(n[2]) ? v[2] : v[1]) / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])) - 0.0001), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])) + 0.0001) },
  };
  allParts().push(part);
  return part;
}

function atlas(mat, x, y, z, w, h, row, rows, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] = (row + 0.02 + p.uvs[i] * 0.96) / rows;
  return p;
}

// Small, open ceramic forms: a continuous outside, rolled lip, inside and a visible bowl floor.
function vessel(mat, x, y, z, r, h, bowl = false) {
  const profile = bowl
    ? [[r * 0.4, 0], [r * 0.55, h * 0.15], [r, h * 0.85], [r, h], [r * 0.83, h], [r * 0.42, h * 0.23], [0, h * 0.23]]
    : [[r * 0.55, 0], [r, h * 0.3], [r * 0.9, h * 0.64], [r * 0.5, h * 0.82], [r * 0.52, h], [r * 0.34, h], [r * 0.33, h * 0.84]];
  const positions = [], normals = [], uvs = [], indices = [], seg = 8;
  for (let j = 0; j < profile.length; j++) {
    const [radius, yy] = profile[j];
    const prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const nr = next[1] - prev[1], ny = prev[0] - next[0], len = Math.hypot(nr, ny) || 1;
    for (let k = 0; k <= seg; k++) {
      const angle = k / seg * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + radius * c, y + yy, z + radius * s);
      normals.push(nr / len * c, ny / len, nr / len * s); uvs.push(k / seg, yy / h);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let k = 0; k < seg; k++) {
    const a = j * (seg + 1) + k, b = a + seg + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - r, y, z - r], max: [x + r, y + h, z + r] } });
}

// Tapered leaves share their root with the stem. Eight flat faces replace a tiny 96-point rounded box.
function leaf(material, root, tip, width, depth) {
  const axis = tip.map((v, k) => v - root[k]), span = Math.hypot(axis[0], axis[2]);
  const side = [axis[2] / span, 0, -axis[0] / span];
  const n = [axis[1] * side[2], axis[2] * side[0] - axis[0] * side[2], -axis[1] * side[0]];
  const norm = Math.hypot(...n), center = root.map((v, k) => v + axis[k] * 0.56);
  const ring = [
    center.map((v, k) => v + side[k] * width / 2),
    center.map((v, k) => v + n[k] / norm * depth / 2),
    center.map((v, k) => v - side[k] * width / 2),
    center.map((v, k) => v - n[k] / norm * depth / 2),
  ];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < 4; i++) for (const vertices of [[tip, ring[i], ring[(i + 1) % 4]], [root, ring[(i + 1) % 4], ring[i]]]) {
    const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
    const face = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], length = Math.hypot(...face);
    const base = positions.length / 3;
    positions.push(...vertices.flat()); normals.push(...vertices.flatMap(() => face.map(v => v / length)));
    uvs.push(0.5, 0, 0, 1, 1, 1); indices.push(base, base + 1, base + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } });
}

export async function makeShop(row, kind) {
  const B = row.h > 4, pottery = kind === 'pottery';
  const ex = row.entrance.x, ez = row.entrance.z;
  const cx = B ? ex : 0, fz = B ? ez - 0.9 : ez - 0.65;
  const bodyW = B ? 5.264 : 4.7, bodyD = B ? 3.1713 : 3.41;
  const back = fz - bodyD, cz = (back + fz) / 2, top = B ? 4.13 : 2.63;
  const left = cx - bodyW / 2, right = cx + bodyW / 2;
  const canopyY = B ? 2.15 : 1.95, canopyTop = canopyY + 0.13;
  const canopyFront = row.d / 2, canopyDepth = B ? 1.35 : 0.9;
  const canopyW = B ? 5.714 : 4.9;
  const wallColor = pottery ? (B ? mix(P.butter, P.peach, 0.24) : mix(P.peach, P.cream, 0.3))
    : (B ? mix(P.butter, P.sage, 0.18) : mix(P.butter, P.cream, 0.35));
  const accentColor = pottery ? (B ? P.teal : P.clay) : (B ? P.navy : P.teal);
  const materials = [];
  const mat = (name, color, texture) => materials.push({ name, ...(color ? { color } : {}), ...(texture !== undefined ? { texture } : {}) }) - 1;
  const WALL = mat('Clear warm painted render', rgb(wallColor));
  const TRIM = mat('Cream stone frames', rgb(mix(P.butter, P.cream, 0.65)));
  const BASE = mat('Warm sandstone plinth', rgb(P.sand, 0.72));
  const ACCENT = mat('Shop painted joinery', rgb(accentColor, 0.65));
  const DOOR = mat('Deep saturated door', rgb(accentColor, pottery && !B ? 0.31 : 0.3));
  const ROOF = mat('Dark slate roof tiles', [0.18, 0.26, 0.30, 1], 0);
  const EDGE = mat('Dark slate gutters and ridge', [31 / 255, 45 / 255, 51 / 255, 1]);
  const CANOPY = mat('Original canopy colour', B ? [124 / 255, 41 / 255, 23 / 255, 1] : [72 / 255, 93 / 255, 46 / 255, 1]);
  const WOOD = mat('Oak shelves and bench slats', null, 1);
  const GLASS = mat('Original clean green glazing', [88 / 255, 159 / 255, 142 / 255, 1]);
  const BRASS = mat('Brass door furniture', rgb(P.brass, 0.72));
  const STEEL = mat('Painted utility metal', rgb(P.steel, 0.58));
  const DARK = mat('Ventilation slots and soil', rgb(P.charcoal, 0.33));
  const LEAF = mat('Leaf green', rgb(mix(P.sage, P.teal, 0.35), 0.48));
  const CLAY = mat('Terracotta and warm ceramics', rgb(P.clay));
  const MINT = mat('Mint goods and glazed ceramics', rgb(P.mint));
  const BLUE = mat('Blue goods and glazed ceramics', rgb(P.sky));
  const CREAM = mat('Ivory porcelain and paper', rgb(P.ivory));
  const SIGNS = mat('Shared Korean signboard atlas', null, 2);
  const LABELS = mat('Shared Korean street labels', null, 3);
  const POSTER = mat('Shared illustrated shop board atlas', null, 4);

  const cube = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
  const cylinder8 = (m, x, y, z, r, h, axis = 'y') => cylinder(m, x, y, z, r, h, { axis, seg: 8, res: 5 });
  const localBox = (m, x, y, z, w, h, d, facing) => cube(m, x, y, z, facing.endsWith('x') ? d : w, h, facing.endsWith('x') ? w : d);
  const shift = (x, y, z, delta, facing) => [x + (facing === '+x' ? delta : facing === '-x' ? -delta : 0), y, z + (facing === '+z' ? delta : facing === '-z' ? -delta : 0)];
  const along = (x, y, z, u, facing) => [x + (facing === '+z' ? u : facing === '-z' ? -u : 0), y, z + (facing === '+x' ? -u : facing === '-x' ? u : 0)];

  // The source slab is a tight foundation, with no surrounding paved base.
  cube(BASE, cx, 0.09, cz, bodyW + 0.15, 0.18, bodyD + 0.15);
  cube(WALL, cx, (top + 0.18) / 2, cz, bodyW, top - 0.18, bodyD);
  // Painted plinth and corner boards, all attached to the original closed walls.
  cube(ACCENT, cx, 0.29, fz + 0.014, bodyW, 0.22, 0.028);
  for (const x of [left + 0.045, right - 0.045]) cube(TRIM, x, (top + 0.18) / 2, fz + 0.035, 0.09, top - 0.18, 0.07);
  for (const x of [left - 0.014, right + 0.014]) cube(ACCENT, x, 0.29, cz, 0.028, 0.22, bodyD);

  if (!B) {
    // Four slopes, the source's short horizontal ridge, and the same original eaves.
    const y = 2.63, zf = 1.59, zb = -2.22, rz = -0.315, a = 2.55, r = 1.275;
    polygon(ROOF, [[-a, y, zf], [a, y, zf], [r, row.h, rz], [-r, row.h, rz]]);
    polygon(ROOF, [[a, y, zb], [-a, y, zb], [-r, row.h, rz], [r, row.h, rz]]);
    polygon(ROOF, [[a, y, zf], [a, y, zb], [r, row.h, rz]]);
    polygon(ROOF, [[-a, y, zb], [-a, y, zf], [-r, row.h, rz]]);
    for (const z of [-2.22, 1.59]) cube(EDGE, 0, y, z, 5.1, 0.12, 0.1);
    for (const x of [-2.55, 2.55]) cube(EDGE, x, y, -0.315, 0.1, 0.12, 3.81);
    // The ridge cap sits below the original maximum height.
    cube(EDGE, 0, row.h - 0.027, rz, 2.55, 0.05, 0.075);
    const flashing = cube(EDGE, -1.85, 2.846, -1.64, 0.25, 0.02, 0.25);
    transform(flashing, { rotX: -20.18, about: [-1.85, 2.846, -1.64] });
    cylinder8(EDGE, -1.85, 2.96, -1.64, 0.075, 0.32);
    cube(EDGE, -1.85, 3.1375, -1.64, 0.24, 0.035, 0.22);
  } else {
    // Original flat roof terrace, cream parapets, and the full-height rooftop block.
    cube(EDGE, cx, 4.195, cz, 5.664, 0.13, 3.5713);
    for (const x of [cx - 2.832, cx + 2.832]) cube(WALL, x, 4.27, cz, 0.1, 0.28, 3.5713);
    for (const z of [back - 0.2, fz + 0.2]) cube(WALL, cx, 4.27, z, 5.664, 0.28, 0.1);
    const rx = -1.4535, rz = -1.17176;
    cube(BASE, rx, 4.22, rz, 2.045, 0.16, 1.8942);
    cube(WALL, rx, 4.625, rz, 1.895, 0.65, 1.7442);
    const x0 = -2.60102, x1 = -0.30598, zb = -2.24387, zf = -0.09965;
    polygon(ROOF, [[x0, 4.95, zf], [x1, 4.95, zf], [x1, 5.65, rz], [x0, 5.65, rz]]);
    polygon(ROOF, [[x1, 4.95, zb], [x0, 4.95, zb], [x0, 5.65, rz], [x1, 5.65, rz]]);
    polygon(EDGE, [[x0, 4.85, zb], [x0, 4.85, zf], [x0, 4.95, zf], [x0, 5.65, rz], [x0, 4.95, zb]]);
    polygon(EDGE, [[x1, 4.85, zf], [x1, 4.85, zb], [x1, 4.95, zb], [x1, 5.65, rz], [x1, 4.95, zf]]);
    for (const z of [zb, zf]) cube(EDGE, rx, 4.9, z, x1 - x0, 0.12, 0.09);
    cylinder8(EDGE, rx, row.h - 0.05, rz, 0.05, x1 - x0, 'x');
    // This thin top strip retains the source's exact ridge-cap height (the source cap is hexagonal).
    cube(EDGE, rx, row.h - 0.003, rz, x1 - x0, 0.006, 0.035);
    // Rooftop water tank on a real support and a broad, low ventilation box.
    for (const x of [1.32, 1.88]) cube(STEEL, x, 4.34, -1.18, 0.08, 0.16, 0.48);
    cylinder8(STEEL, 1.6, 4.7, -1.18, 0.35, 0.56);
    cylinder8(EDGE, 1.6, 4.99, -1.18, 0.36, 0.035);
    cylinder8(STEEL, 1.6, 5.025, -1.18, 0.12, 0.035);
    cube(STEEL, 0.67, 4.38, -1.52, 0.64, 0.24, 0.45);
    for (let i = 0; i < 4; i++) cube(DARK, 0.67, 4.32 + i * 0.036, -1.288, 0.5, 0.012, 0.018);
    // Roof-room window, below the unchanged gabled roof.
    cube(TRIM, rx, 4.61, -0.277, 0.65, 0.41, 0.055);
    cube(GLASS, rx, 4.61, -0.242, 0.53, 0.29, 0.014);
    cube(TRIM, rx, 4.61, -0.226, 0.035, 0.29, 0.025);
    cube(TRIM, cx, 2.9, fz + 0.025, bodyW, 0.06, 0.05);
  }

  // Full-width, flat original canopy. B keeps its two 10 cm timber posts and its right-hand return.
  cube(CANOPY, cx, canopyY + 0.065, canopyFront - canopyDepth / 2, canopyW, 0.13, canopyDepth);
  cube(CANOPY, cx, canopyY + 0.026, canopyFront - 0.025, canopyW, 0.052, 0.05);
  // Narrow woven stripes on the existing canopy, with its overall green/red colour still dominant.
  for (let i = 0; i < 12; i++) {
    const x = cx - canopyW / 2 + 0.17 + i * (canopyW - 0.34) / 11;
    cube(TRIM, x, canopyTop + 0.002, canopyFront - canopyDepth * 0.46, 0.065, 0.004, canopyDepth * 0.86);
  }
  if (B) {
    for (const x of [cx - 2.757, cx + 2.757]) {
      cube(WOOD, x, canopyY / 2, canopyFront - 0.1, 0.1, canopyY, 0.1);
      cube(ACCENT, x, 0.08, canopyFront - 0.1, 0.104, 0.16, 0.104);
      const brace = cube(WOOD, x, canopyY - 0.2, canopyFront - 0.28, 0.065, 0.5, 0.065);
      transform(brace, { rotX: -38, about: [x, canopyY - 0.2, canopyFront - 0.28] });
    }
    cube(CANOPY, right + 0.2, canopyY + 0.065, cz, 0.65, 0.13, bodyD + 0.25);
  }

  // Original standing sign location, fixed to both canopy and wall with visible brackets.
  const signZ = B ? 1.44315 : 1.785, signY = B ? 2.705 : 2.545;
  const signW = pottery ? 1.96 : 1.8;
  for (const dx of [-0.6, 0.6]) {
    cube(EDGE, ex + dx, (canopyTop + signY) / 2, signZ - 0.035, 0.045, signY - canopyTop, 0.045);
    cube(EDGE, ex + dx, signY - 0.12, (fz + signZ) / 2, 0.045, 0.045, signZ - fz);
  }
  roundedBox(DOOR, ex, signY, signZ, signW, 0.75, 0.09, 0.018, soft);
  atlas(SIGNS, ex, signY, signZ + 0.050, signW - 0.06, 0.69, (pottery ? 2 : 0) + (B ? 1 : 0), 4);
  for (const dx of [-signW * 0.43, signW * 0.43]) {
    cube(EDGE, ex + dx, signY + 0.42, signZ - 0.012, 0.035, 0.1, 0.06);
    cube(EDGE, ex + dx, signY + 0.445, signZ + 0.04, 0.12, 0.045, 0.12);
    cube(CREAM, ex + dx, signY + 0.419, signZ + 0.045, 0.09, 0.009, 0.08);
  }

  function bottle(x, bottom, z, h, m, facing = '+z') {
    localBox(m, x, bottom + h * 0.4, z, 0.095, h * 0.8, 0.075, facing);
    localBox(CREAM, ...shift(x, bottom + h * 0.41, z, 0.041, facing), 0.065, h * 0.23, 0.005, facing);
    localBox(BRASS, x, bottom + h * 0.89, z, 0.045, h * 0.18, 0.045, facing);
  }

  function windowAt(x, y, z, w, h, facing = '+z', display = false) {
    // A flat original-colour pane, with a frame deeper than the tiny display pieces.
    localBox(GLASS, ...shift(x, y, z, 0.082, facing), w - 0.13, h - 0.13, 0.026, facing);
    for (const u of [-w / 2 + 0.0325, w / 2 - 0.0325]) localBox(TRIM, ...along(...shift(x, y, z, 0.045, facing), u, facing), 0.065, h, 0.075, facing);
    for (const yy of [y - h / 2 + 0.0325, y + h / 2 - 0.0325]) localBox(TRIM, ...shift(x, yy, z, 0.045, facing), w, 0.065, 0.075, facing);
    localBox(TRIM, ...shift(x, y, z, 0.117, facing), 0.035, h - 0.13, 0.026, facing);
    localBox(TRIM, ...shift(x, y - 0.0475, z, 0.117, facing), w - 0.13, 0.035, 0.026, facing);
    localBox(TRIM, ...shift(x, y - h / 2 - 0.005, z, 0.1, facing), w + 0.09, 0.07, 0.19, facing);
    if (display) {
      const shelfY = y - h / 2 + 0.14;
      localBox(WOOD, ...shift(x, shelfY, z, 0.114, facing), w - 0.17, 0.035, 0.065, facing);
      for (let i = 0; i < 4; i++) {
        const [px, , pz] = along(...shift(x, shelfY + 0.02, z, 0.119, facing), (i - 1.5) * (w - 0.3) / 4, facing);
        if (pottery) vessel([MINT, CLAY, CREAM, BLUE][i], px, shelfY + 0.019, pz, 0.065, i % 2 ? 0.14 : 0.23, i % 2 === 1);
        else bottle(px, shelfY + 0.019, pz, 0.22 + (i % 2) * 0.08, [MINT, BLUE, CREAM, CLAY][i], facing);
      }
    } else {
      for (const u of [-w * 0.36, w * 0.36]) localBox(CREAM, ...along(...shift(x, y, z, 0.1, facing), u, facing), w * 0.09, h - 0.15, 0.01, facing);
    }
  }

  const frontWindows = B ? [cx - 1.6318, cx + 1.5792] : [-1.457, 1.41];
  for (const x of frontWindows) {
    const w = B ? 1.3933 : 1.258;
    windowAt(x, 1.155, fz, w, 1.21, '+z', true);
    cube(ACCENT, x, 1.835, fz + 0.05, w + 0.06, 0.095, 0.1);
    // The fittings meet the canopy underside; the light diffuser meets the fitting below it.
    cube(EDGE, x, canopyY - 0.018, fz + 0.3, 0.25, 0.036, 0.14);
    cube(CREAM, x, canopyY - 0.043, fz + 0.3, 0.21, 0.014, 0.1);
  }
  for (const z of B ? [-1.39375, 0.16025] : [-1.2357, 0.4352]) windowAt(right, 1.14, z, 0.78, 0.98, '+x', true);
  if (B) for (const x of [cx - 1.6318, cx, cx + 1.5792]) windowAt(x, 3.555, fz, 1.1828, 0.75);

  if (B) for (const x of [cx - 1.6318, cx + 1.5792]) {
    // Thin boxes bolt to the deep original sills; all plants rise from their soil.
    cube(pottery ? CLAY : ACCENT, x, 3.11, fz + 0.23, 0.96, 0.16, 0.18);
    cube(DARK, x, 3.194, fz + 0.23, 0.86, 0.012, 0.12);
    cube(TRIM, x, 3.2, fz + 0.325, 0.99, 0.035, 0.03);
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * 0.27, yy = 3.33 + (i % 2) * 0.07;
      cube(LEAF, px, (3.2 + yy) / 2, fz + 0.23, 0.018, yy - 3.2, 0.018);
      for (const side of [-1, 1]) {
        const leaf = cube(LEAF, px + side * 0.034, yy - 0.035, fz + 0.23, 0.1, 0.035, 0.06);
        transform(leaf, { rotZ: side * 22, about: [px, yy - 0.035, fz + 0.23] });
      }
      if (pottery) cylinder8(i % 2 ? CREAM : CLAY, px, yy + 0.015, fz + 0.23, 0.046, 0.032, 'z');
    }
  }

  // The catalog's entry is on the outer edge of the porch: narrow returns join it back to the facade.
  const entryDepth = ez - fz - 0.04, entryTop = 1.78;
  cube(BASE, ex, 0.09, (fz + ez) / 2, 0.92, 0.18, ez - fz + 0.16);
  for (const x of [ex - 0.425, ex + 0.425]) cube(WALL, x, (0.18 + entryTop) / 2, fz + entryDepth / 2, 0.07, entryTop - 0.18, entryDepth);
  cube(TRIM, ex, 1.75, (fz + ez) / 2, 0.92, 0.1, ez - fz + 0.02);
  cube(BASE, ex, 0.1, ez + 0.075, 0.96, 0.08, 0.3);
  cube(BASE, ex, 0.035, ez + 0.14, 1.04, 0.07, 0.16);
  cube(TRIM, ex, 0.165, ez - 0.015, 0.94, 0.05, 0.15);
  cube(DOOR, ex, 0.93, ez - 0.035, 0.72, 1.48, 0.07);
  for (const x of [ex - 0.4, ex + 0.4]) cube(TRIM, x, 0.94, ez - 0.015, 0.08, 1.56, 0.11);
  cube(TRIM, ex, 1.7, ez - 0.015, 0.88, 0.08, 0.11);
  // Raised door panels and dark transom; brass push bar projects from its mounting blocks.
  for (const dx of [-0.2, 0, 0.2]) cube(BRASS, ex + dx, 0.89, ez + 0.006, 0.016, 1.2, 0.012);
  cube(GLASS, ex, 1.385, ez + 0.013, 0.57, 0.27, 0.012);
  for (const dx of [-0.24, 0.24]) cube(BRASS, ex + dx, 0.91, ez + 0.04, 0.035, 0.05, 0.065);
  cylinder8(BRASS, ex, 0.91, ez + 0.076, 0.018, 0.52, 'x');
  atlas(LABELS, ex, 1.14, ez + 0.018, 0.52, 0.105, 0, 8);
  // Number and wall light are on the connected entry returns.
  cube(DOOR, ex - 0.465, 1.51, ez - 0.095, 0.25, 0.16, 0.04);
  atlas(LABELS, ex - 0.465, 1.51, ez - 0.07, 0.23, 0.125, pottery ? 2 : 1, 8);
  cube(EDGE, ex + 0.46, 1.57, ez - 0.09, 0.08, 0.24, 0.06);
  roundedBox(CREAM, ex + 0.46, 1.58, ez - 0.035, 0.12, 0.15, 0.08, 0.018, soft);
  cube(EDGE, ex + 0.46, 1.67, ez - 0.035, 0.18, 0.035, 0.13);

  // Real rear service door: frame, saturated leaf, handle, hinges, threshold and two steps.
  const bx = cx - bodyW * 0.29;
  cube(BASE, bx, 0.045, back - 0.12, 0.98, 0.09, 0.24);
  cube(BASE, bx, 0.12, back - 0.065, 0.88, 0.06, 0.13);
  cube(TRIM, bx, 0.165, back - 0.087, 0.81, 0.03, 0.174);
  cube(DOOR, bx, 0.905, back - 0.096, 0.65, 1.45, 0.06);
  for (const x of [bx - 0.365, bx + 0.365]) cube(TRIM, x, 0.965, back - 0.07, 0.08, 1.57, 0.14);
  cube(TRIM, bx, 1.71, back - 0.07, 0.81, 0.08, 0.14);
  for (const dx of [-0.195, 0, 0.195]) cube(BRASS, bx + dx, 0.905, back - 0.133, 0.018, 1.22, 0.012);
  cube(BRASS, bx + 0.22, 0.9, back - 0.16, 0.04, 0.11, 0.04);
  for (const y of [0.46, 1.35]) cube(STEEL, bx - 0.31, y, back - 0.132, 0.05, 0.07, 0.02);
  cube(ACCENT, bx, 1.88, back - 0.026, 0.67, 0.15, 0.05);
  atlas(LABELS, bx, 1.88, back - 0.054, 0.63, 0.11, 6, 8, '-z');
  cube(EDGE, bx + 0.61, 1.77, back - 0.026, 0.08, 0.18, 0.05);
  cube(CREAM, bx + 0.61, 1.77, back - 0.077, 0.11, 0.12, 0.07);

  // Gutter downpipes with collars and a connected horizontal outlet on each end.
  for (const x of [left + 0.13, right - 0.13]) {
    cylinder8(EDGE, x, (top + 0.21) / 2, back - 0.074, 0.032, top - 0.21);
    for (const y of [0.43, 1.58, top - 0.2]) cube(STEEL, x, y, back - 0.066, 0.095, 0.035, 0.09);
    cylinder8(EDGE, x, top - 0.06, back - 0.11, 0.035, 0.13, 'z');
    cylinder8(EDGE, x, 0.2, back - 0.105, 0.035, 0.12, 'z');
  }

  // AC condenser and its brackets, connected refrigerant lines and thin fan grille.
  // The condenser is hung on the right-hand side wall, so its thin case stays inside the catalog footprint.
  const acx = right + 0.1, acy = B ? 2.62 : 1.64, acz = B ? -0.615 : -0.4;
  for (const z of [acz - 0.29, acz + 0.29]) {
    cube(STEEL, right + 0.035, acy - 0.28, z, 0.07, 0.08, 0.055);
    cube(STEEL, right + 0.035, acy - 0.22, z, 0.07, 0.2, 0.055);
  }
  roundedBox(CREAM, acx, acy, acz, 0.2, 0.48, 0.86, 0.025, soft);
  cylinder8(DARK, right + 0.21, acy, acz, 0.17, 0.016, 'x');
  cylinder8(STEEL, right + 0.224, acy, acz, 0.048, 0.014, 'x');
  for (let i = -2; i <= 2; i++) cube(STEEL, right + 0.24, acy, acz + i * 0.055, 0.012, 0.27, 0.012);
  for (let i = 0; i < 5; i++) cube(DARK, right + 0.215, acy - 0.12 + i * 0.055, acz + 0.25, 0.012, 0.012, 0.16);
  cylinder8(STEEL, right + 0.1, acy - 0.09, acz + 0.48, 0.018, 0.48, 'z');
  cube(STEEL, right + 0.05, acy - 0.09, acz + 0.68, 0.1, 0.036, 0.1);

  // Wall-mounted service vent and meter give the rear elevation believable working detail.
  const ventY = B ? 3.31 : 2.06, ventX = cx + 0.58;
  cube(ACCENT, ventX, ventY, back - 0.0275, 0.82, 0.32, 0.055);
  for (let i = 0; i < 5; i++) cube(DARK, ventX, ventY - 0.11 + i * 0.055, back - 0.061, 0.67, 0.018, 0.012);
  const meterX = cx + 0.75;
  cube(STEEL, meterX, 1.23, back - 0.04, 0.24, 0.34, 0.08);
  cube(DOOR, meterX, 1.29, back - 0.085, 0.16, 0.12, 0.01);
  cube(CREAM, meterX, 1.29, back - 0.093, 0.12, 0.075, 0.006);
  cube(BRASS, meterX + 0.067, 1.14, back - 0.09, 0.026, 0.035, 0.016);
  cylinder8(STEEL, meterX, 0.63, back - 0.034, 0.016, 0.86);
  cube(STEEL, meterX, 1.035, back - 0.034, 0.06, 0.055, 0.06);
  for (const y of [0.28, 0.86]) cube(STEEL, meterX, y, back - 0.023, 0.06, 0.03, 0.046);

  // Preserve the original left-hand oak display/bench, with slats and role-specific objects.
  const benchX = B ? -1.822 : -1.504, benchZ = B ? 1.62815 : 1.97;
  for (const dx of [-0.38, 0.38]) cube(WOOD, benchX + dx, 0.25, benchZ, 0.1, 0.5, 0.38);
  for (const dx of [-0.405, 0.405]) cube(WOOD, benchX + dx, 0.415, benchZ - 0.18, 0.055, 0.83, 0.065);
  for (let i = 0; i < 3; i++) cube(WOOD, benchX, 0.46, benchZ - 0.16 + i * 0.15, 0.95, 0.055, 0.12);
  for (let i = 0; i < 2; i++) cube(WOOD, benchX, 0.64 + i * 0.14, benchZ - 0.2, 0.95, 0.105, 0.05);
  for (const dx of [-0.405, 0.405]) cube(WOOD, benchX + dx, 0.7, benchZ - 0.015, 0.065, 0.045, 0.4);
  if (pottery) {
    vessel(CLAY, benchX - 0.23, 0.49, benchZ + 0.015, 0.115, 0.26);
    vessel(MINT, benchX + 0.15, 0.49, benchZ + 0.01, 0.15, 0.13, true);
    vessel(CREAM, benchX + 0.15, 0.59, benchZ + 0.01, 0.13, 0.07, true);
  } else {
    cube(ACCENT, benchX - 0.15, 0.59, benchZ + 0.015, 0.45, 0.2, 0.27);
    for (let i = 0; i < 3; i++) bottle(benchX - 0.3 + i * 0.15, 0.69, benchZ + 0.015, 0.25, [MINT, CREAM, BLUE][i]);
    cube(BRASS, benchX + 0.33, 0.99, benchZ - 0.08, 0.025, 0.92, 0.025);
    cube(WOOD, benchX + 0.33, 0.54, benchZ - 0.08, 0.27, 0.06, 0.11);
    cube(BRASS, benchX + 0.33, 0.5, benchZ - 0.08, 0.25, 0.03, 0.09);
  }

  function plant(x, z, small = false) {
    const r = small ? 0.1 : 0.17, h = small ? 0.23 : 0.3;
    vessel(CLAY, x, 0, z, r, h, true);
    cylinder8(DARK, x, h * 0.76, z, r * 0.76, 0.025);
    const soil = h * 0.76, stemTop = h + 0.28;
    cube(LEAF, x, (soil + stemTop) / 2, z, 0.025, stemTop - soil, 0.025);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2, rootY = h + 0.015 + (i % 2) * 0.09;
      leaf(LEAF, [x, rootY, z], [x + Math.cos(a) * (small ? 0.09 : 0.19), rootY + (small ? 0.19 : 0.26), z + Math.sin(a) * (small ? 0.09 : 0.19)], small ? 0.055 : 0.1, 0.025);
    }
  }
  plant(cx + 2.02, Math.min(canopyFront - 0.23, fz + 0.52));
  plant(left + 0.3, back - 0.13, true);

  // A small folding sign sits entirely inside the original porch footprint, clear of the entrance.
  const boardX = cx + 1.05, angle = 13, radians = angle * Math.PI / 180;
  const legY = 0.4 * Math.cos(radians) + 0.0175 * Math.sin(radians);
  for (const dx of [-0.235, 0.235]) for (const rear of [false, true]) {
    const z = canopyFront - (rear ? 0.41 : 0.23);
    transform(cube(WOOD, boardX + dx, legY, z, 0.035, 0.8, 0.035), { rotX: rear ? angle : -angle, about: [boardX + dx, legY, z] });
  }
  const boardY = 0.46, boardZ = canopyFront - 0.23 - (boardY - legY) * Math.tan(radians);
  const board = cube(DOOR, boardX, boardY, boardZ, 0.48, 0.62, 0.04);
  const poster = decal(POSTER, boardX, boardY, boardZ + 0.024, 0.445, 0.585, '+z');
  for (let i = 0; i < poster.uvs.length; i += 2) poster.uvs[i] = ((pottery ? 1 : 0) + 0.015 + poster.uvs[i] * 0.97) / 2;
  for (const part of [board, poster]) transform(part, { rotX: -angle, about: [boardX, boardY, boardZ] });
  cube(WOOD, boardX, legY * 2 - 0.002, canopyFront - 0.32, 0.55, 0.04, 0.065);
  cube(WOOD, boardX, 0.21, canopyFront - 0.32, 0.47, 0.035, 0.3);

  // Two small rear recycling bins stay within the source roof/canopy footprint.
  for (let i = 0; i < 2; i++) {
    const x = cx - 0.28 + i * 0.4;
    roundedBox(i ? ACCENT : CANOPY, x, 0.23, back - 0.08, 0.32, 0.46, 0.22, 0.015, soft);
    cube(EDGE, x, 0.48, back - 0.08, 0.35, 0.045, 0.25);
    cube(EDGE, x, 0.51, back - 0.08, 0.11, 0.035, 0.035);
    atlas(LABELS, x, 0.29, back - 0.196, 0.26, 0.075, 5, 8, '-z');
  }

  // Slim wall-mounted merchandise label, kept clear of the actual entry.
  cube(ACCENT, right + 0.025, 1.85, cz, 0.05, 0.18, 1.1);
  atlas(LABELS, right + 0.054, 1.85, cz, 1.02, 0.13, pottery ? 4 : 3, 8, '+x');

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
