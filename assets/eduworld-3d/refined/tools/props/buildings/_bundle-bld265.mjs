import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld265-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 0.08 };
let M = {};

function face(material, vertices, uv = 1.7) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n); n = n.map(v => v / l);
  const indices = vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n), uvs: vertices.flatMap(p => [p[0] / uv, p[2] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function panel(material, x, y, z, w, h, facing, crop, tw, th) {
  const p = decal(material, x, y, z, w, h, facing);
  if (crop) {
    const [u, v, rw, rh] = crop;
    p.uvs = p.uvs.map((value, i) => i % 2 ? (v + value * rh) / th : (u + value * rw) / tw);
  }
  return p;
}

function plan(row) {
  const B = row.h > 4, cx = 0, cz = -0.625;
  const bw = row.w - (B ? 0.775 : 0.5), bd = row.d - 1.75;
  return { B, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2, front: cz + bd / 2, back: cz - bd / 2,
    top: B ? 4.13 : 2.63, roofDepth: row.d, daycare: row.name.includes('어린이집') };
}

function hipRoof(M, row, g) {
  const x = row.w / 2 - 0.05, z = g.roofDepth / 2, e = 2.63, r = x / 2;
  const fl = [-x, e, z], fr = [x, e, z], bl = [-x, e, -z], br = [x, e, -z];
  const rl = [-r, row.h, 0], rr = [r, row.h, 0];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]); face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, e, s * z, row.w - 0.1, 0.12, 0.1);
    box(M.roofEdge, s * x, e, 0, 0.1, 0.12, g.roofDepth);
  }
}

function window(M, g, x, y, z, w, h, facing = '+z', display = false) {
  const side = facing === '+x' || facing === '-x', sign = facing === '+x' || facing === '+z' ? 1 : -1;
  const b = (mat, xx, yy, zz, ww, hh, dd) => side ? box(mat, xx, yy, zz, dd, hh, ww) : box(mat, xx, yy, zz, ww, hh, dd);
  const wall = side ? g.right : facing === '+z' ? g.front : g.back;
  const out = sign * (side ? wall : wall);
  const local = (mat, u, yy, depth, ww, hh, dd) => {
    if (side) return b(mat, g.right + sign * depth, yy, z - u * sign, ww, hh, dd);
    return b(mat, x + u, yy, wall + sign * depth, ww, hh, dd);
  };
  local(M.dark, 0, y, 0.014, w + 0.1, h + 0.1, 0.035);
  if (side) {
    panel(M.glass, g.right + sign * 0.044, y, z, w, h, facing);
    if (display) panel(M.display, g.right + sign * 0.052, y, z, w - 0.08, h - 0.08, facing, [0, 0, .5, 1], 1, 1);
  } else {
    panel(M.glass, x, y, wall + sign * 0.044, w, h, facing);
    if (display) panel(M.display, x, y, wall + sign * 0.052, w - 0.08, h - 0.08, facing, [0, 0, .5, 1], 1, 1);
  }
  for (const s of [-1, 1]) {
    local(M.trim, s * (w / 2 + 0.0325), y, 0.08, 0.065, h + 0.13, 0.075);
    local(M.trim, 0, y + s * (h / 2 + 0.0325), 0.08, w, 0.065, 0.075);
  }
  local(M.trim, 0, y, 0.095, 0.035, h, 0.024);
  local(M.trim, 0, y - 0.047, 0.095, w - 0.05, 0.035, 0.024);
  local(M.plinth, 0, y - h / 2 - 0.075, 0.09, w + 0.22, 0.07, 0.19);
  // A warm interior rail and a small plant make the opaque classroom glass feel occupied.
  local(M.wood, 0, y - h / 2 + 0.16, 0.02, w - 0.1, 0.035, 0.19);
  local(M.green, w * 0.22, y - h / 2 + 0.22, 0.03, 0.12, 0.16, 0.09);
}

function entry(M, g, row) {
  const edge = Math.min(row.entrance.z, row.d / 2), x = row.entrance.x, front = g.front, reveal = edge - front;
  for (const s of [-1, 1]) box(M.wall, x + s * 0.415, 0.98, front + reveal / 2, 0.07, 1.64, reveal);
  box(M.trim, x, 1.79, front + reveal / 2, 0.9, 0.08, reveal + 0.02);
  box(M.door, x, 0.88, edge - 0.03, 0.76, 1.4, 0.06);
  panel(M.glass, x, 1.23, edge - 0.061, 0.42, 0.43, '+z');
  box(M.trim, x, 1.23, edge - 0.09, 0.035, 0.45, 0.02);
  for (const s of [-1, 1]) box(M.trim, x + s * 0.42, 0.98, edge - 0.04, 0.08, 1.64, 0.08);
  box(M.trim, x, 1.79, edge - 0.04, 0.92, 0.08, 0.08);
  for (const dx of [-0.23, 0, 0.23]) box(M.brass, x + dx, 0.88, edge - 0.095, 0.018, 1.18, 0.016);
  box(M.brass, x + 0.25, 0.92, edge - 0.12, 0.035, 0.2, 0.035);
  box(M.plinth, x, 0.04, edge - 0.13, 1.0, 0.08, 0.26);
  box(M.plinth, x, 0.115, edge - 0.22, 0.91, 0.07, 0.16);
  box(M.dark, x, 0.16, edge - 0.33, 0.62, 0.012, 0.15);
  box(M.light, x + 0.58, 1.72, front + 0.025, 0.16, 0.1, 0.08);
  box(M.trim, x + 0.58, 1.79, front + 0.01, 0.2, 0.04, 0.1);
  panel(M.labels, x - 0.02, 1.47, edge - 0.101, 0.36, 0.12, '+z', [0, 0, .5, .25], 256, 256);
  panel(M.labels, x + 0.6, 1.48, front + 0.096, 0.25, 0.1, '+z', [0.5, 0, .5, .25], 256, 256);
}

function rearDoor(M, g) {
  const x = g.cx - 0.29 * g.bw, edge = g.back;
  box(M.door, x, 0.905, edge - 0.03, 0.65, 1.45, 0.06);
  for (const s of [-1, 1]) box(M.trim, x + s * 0.37, 0.965, edge - 0.04, 0.08, 1.57, 0.08);
  box(M.trim, x, 1.71, edge - 0.04, 0.81, 0.08, 0.08);
  for (const dx of [-0.2, 0, 0.2]) box(M.brass, x + dx, 0.9, edge - 0.095, 0.018, 1.2, 0.014);
  box(M.brass, x - 0.2, 0.92, edge - 0.12, 0.025, 0.2, 0.04);
  box(M.plinth, x, 0.06, edge - 0.12, 0.88, 0.12, 0.22);
  panel(M.labels, x, 1.83, edge - 0.091, 0.48, 0.11, '-z', [0.5, 0.25, .5, .25], 256, 256);
}

function canopyAndSign(M, g, row) {
  const cY = g.B ? 2.215 : 2.015, depth = g.B ? 1.35 : 0.9;
  const cz = g.front + depth / 2 - (g.B ? 0.025 : 0.02);
  const width = g.B ? row.w - 0.325 : row.w - 0.3;
  box(M.canopy, g.cx, cY, cz, width, 0.13, depth);
  box(M.canopyEdge, g.cx, cY - 0.075, cz + depth / 2 - 0.015, width, 0.06, 0.035);
  if (!g.B) {
    for (let i = 0; i < Math.floor(width / 0.45); i += 2) box(M.trim, g.cx - width / 2 + (i + 0.5) * 0.45, cY - 0.108, cz + depth / 2 - 0.035, 0.07, 0.1, 0.012);
  } else {
    for (const s of [-1, 1]) box(M.post, g.cx + s * (width / 2 - 0.1), 1.075, row.d / 2 - 0.1, 0.1, 2.15, 0.1);
    box(M.canopy, g.right + 0.0625, cY, g.cz, 0.65, 0.13, g.bd + 0.25);
  }
  const sy = g.B ? 2.705 : 2.545, sz = g.front + 0.395;
  box(M.signEdge, g.cx, sy, sz, 1.65, 0.75, 0.09);
  const crop = g.daycare ? [0, 0, 512, 128] : g.B ? [0, 256, 512, 128] : [0, 128, 512, 128];
  panel(M.sign, g.cx, sy, sz + 0.051, 1.57, 0.67, '+z', crop, 512, 384);
  for (const s of [-1, 1]) box(M.metal, g.cx + s * 0.57, (cY + 0.065 + sy - 0.375) / 2, sz - 0.015, 0.045, sy - 0.375 - cY - 0.065, 0.055);
}

function ac(M, g) {
  const y = g.B ? 2.82 : 1.78, x = g.left - 0.09, z = g.cz + 0.2;
  for (const dz of [-0.22, 0.22]) box(M.metal, g.left - 0.045, y - 0.27, z + dz, 0.18, 0.05, 0.06);
  roundedBox(M.trim, x, y, z, 0.2, 0.43, 0.62, 0.025, { seg: 1, res: 0.1 });
  cylinder(M.metal, x - 0.11, y, z + 0.08, 0.15, 0.018, { axis: 'x', seg: 10, res: 0.1 });
  cylinder(M.steel, x - 0.125, y, z + 0.08, 0.06, 0.02, { axis: 'x', seg: 8, res: 0.1 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - 0.14, y + i * 0.045, z + 0.08, 0.014, 0.014, 0.25);
  box(M.pipe, g.left - 0.015, y - 0.39, z + 0.26, 0.04, 0.42, 0.04);
}

function pipesAndBins(M, g) {
  for (const x of [g.left + 0.12, g.right - 0.12]) {
    const top = g.top - 0.04;
    cylinder(M.pipe, x, (top + 0.16) / 2, g.back - 0.04, 0.03, top - 0.16, { seg: 8, res: 0.1 });
    for (const y of [0.55, 1.5, ...(g.B ? [3.25] : [])]) box(M.metal, x, y, g.back - 0.075, 0.08, 0.04, 0.08);
    box(M.pipe, x, 0.16, g.back - 0.1, 0.06, 0.08, 0.14);
  }
  for (let i = 0; i < 2; i++) {
    const x = g.cx + 0.65 + i * 0.34, z = g.back - 0.14;
    roundedBox(i ? M.green : M.canopy, x, 0.23, z, 0.27, 0.46, 0.2, 0.025, { seg: 1, res: 0.1 });
    box(M.metal, x, 0.48, z, 0.3, 0.04, 0.22);
    panel(M.labels, x, 0.28, z - 0.106, 0.17, 0.08, '-z', [0, 0.5, .5, .25], 256, 256);
  }
}

function plant(M, x, z, size = 1) {
  cylinder(M.pot, x, 0.14 * size, z, 0.13 * size, 0.28 * size, { seg: 8, res: 0.1 });
  cylinder(M.plinth, x, 0.285 * size, z, 0.145 * size, 0.035 * size, { seg: 8, res: 0.1 });
  cylinder(M.dark, x, 0.31 * size, z, 0.11 * size, 0.012 * size, { seg: 8, res: 0.1 });
  box(M.wood, x, 0.47 * size, z, 0.025 * size, 0.3 * size, 0.025 * size);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7;
    roundedBox(i % 2 ? M.green : M.greenLight, x + Math.cos(a) * 0.08 * size, (0.54 + i % 2 * 0.08) * size, z + Math.sin(a) * 0.06 * size, 0.16 * size, 0.1 * size, 0.09 * size, 0.025, soft);
  }
}

function bench(M, x, z, width = 0.95) {
  for (const s of [-1, 1]) box(M.metal, x + s * width * 0.36, 0.2, z, 0.06, 0.4, 0.25);
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.39, z - 0.1 + i * 0.1, width, 0.055, 0.08);
  for (const y of [0.59, 0.69]) box(M.wood, x, y, z - 0.12, width, 0.065, 0.035);
}

function rooftop(M, row, g) {
  const roofW = g.bw + 0.4, roofD = g.bd + 0.4;
  box(M.roofEdge, g.cx, 4.195, g.cz, roofW, 0.13, roofD);
  for (const s of [-1, 1]) {
    box(M.wall, g.cx + s * (g.bw / 2 + 0.2), 4.27, g.cz, 0.1, 0.28, roofD);
    box(M.wall, g.cx, 4.27, g.cz + s * (g.bd / 2 + 0.2), roofW, 0.28, 0.1);
  }
  const x = g.cx - 0.25 * g.bw, z = g.cz - 0.2 * g.bd, rw = 0.36 * g.bw, rd = 0.55 * g.bd;
  box(M.plinth, x, 4.22, z, rw + 0.15, 0.16, rd + 0.15);
  box(M.wall, x, 4.625, z, rw, 0.65, rd);
  prism(M.roof, M.wall, x, 4.95, z, rw + 0.4, rd + 0.4, 0.7, { ridge: 'x', slab: 0.08, uv: 1.7, res: 0 });
  for (const s of [-1, 1]) box(M.roofEdge, x, 4.9, z + s * (rd / 2 + 0.2), rw + 0.4, 0.12, 0.09);
  box(M.roofEdge, x, row.h - 0.0433, z, rw + 0.4, 0.0866, 0.1);
  box(M.door, x + 0.25, 4.59, z + rd / 2 + 0.018, 0.42, 0.55, 0.036);
  box(M.brass, x + 0.39, 4.59, z + rd / 2 + 0.05, 0.02, 0.08, 0.028);
  // A low wide utility unit keeps the rooftop silhouette, rather than adding a tall chimney.
  box(M.metal, g.cx + 0.27 * g.bw, 4.3, g.cz - 0.18, 0.58, 0.08, 0.5);
  box(M.steel, g.cx + 0.27 * g.bw, 4.42, g.cz - 0.18, 0.64, 0.18, 0.54);
  for (let i = 0; i < 4; i++) box(M.metal, g.cx + 0.27 * g.bw, 4.34 + i * 0.035, g.cz + 0.05, 0.48, 0.012, 0.012);
  // Discreet rain gutters finish the raised roof within its centred catalog bounds.
  for (const s of [-1, 1]) box(M.roofEdge, s * (row.w / 2 - 0.05), 4.22, g.cz, 0.1, 0.08, g.bd + 0.4);
  box(M.roofEdge, 0, 4.22, -row.d / 2 + 0.05, row.w - 0.1, 0.08, 0.1);
}

export async function make(row) {
  const g = plan(row);
  const textures = await bundleTextures(), materials = [];
  const mat = (name, color, texture) => { materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); return materials.length - 1; };
  const wallColor = g.B ? [225, 205, 175] : g.daycare ? [213, 221, 185] : [222, 207, 168];
  M = {};
  M.wall = mat('Clear warm classroom render', rgba(wallColor));
  M.trim = mat('Ivory framed windows and door trim', rgba([245, 237, 211]));
  M.plinth = mat('Warm sandstone thresholds and sills', rgba([207, 187, 143]));
  M.roof = mat('Original dark slate roof tiles', [1, 1, 1, 1], 2);
  M.roofEdge = mat('Slate roof edges and parapet caps', [0.12, 0.17, 0.19, 1]);
  M.canopy = mat(g.B ? 'Original terracotta full depth canopy' : 'Original sage full width canopy', g.B ? [0.48, 0.16, 0.09, 1] : [0.34, 0.47, 0.22, 1]);
  M.canopyEdge = mat('Canopy fascia', g.B ? [0.38, 0.11, 0.065, 1] : [0.25, 0.36, 0.15, 1]);
  M.post = mat('Warm timber canopy posts', [0.58, 0.37, 0.16, 1], 4);
  M.door = mat('Deep saturated teal doors', g.B ? [0.11, 0.19, 0.25, 1] : [0.08, 0.25, 0.23, 1]);
  M.glass = mat('Clean opaque mint glazing', [1, 1, 1, 1], 3);
  M.display = mat('Classroom goods and curtains behind glass', [1, 1, 1, 1], 1);
  M.wood = mat('Oiled oak rails and seating', [1, 1, 1, 1], 4);
  M.metal = mat('Matte charcoal fittings', rgba(P.charcoal, 0.78));
  M.steel = mat('Dull grey AC grilles', rgba(P.steel, 0.6));
  M.brass = mat('Warm brass handles and signs', rgba(P.brass, 0.82));
  M.signEdge = mat('Signboard casing', g.B ? [0.24, 0.12, 0.1, 1] : [0.18, 0.3, 0.28, 1]);
  M.sign = mat('Korean building nameboard atlas', [1, 1, 1, 1], 0);
  M.labels = mat('Korean neighbourhood labels', [1, 1, 1, 1], 1);
  M.light = mat('Warm entry lamps', rgba(P.butter, 0.95));
  M.green = mat('Sage indoor plants and bins', rgba(P.sage, 0.88));
  M.greenLight = mat('Mint plant highlights', rgba(P.mint, 0.92));
  M.pot = mat('Terracotta pots', rgba(P.clay, 0.9));
  M.dark = mat('Deep window recesses and mats', rgba(P.charcoal, 0.6));

  box(M.plinth, g.cx, 0.1, g.cz, g.bw + 0.15, 0.2, g.bd + 0.15);
  box(M.wall, g.cx, g.B ? 2.155 : 1.405, g.cz, g.bw, g.B ? 3.95 : 2.45, g.bd);
  if (g.B) {
    rooftop(M, row, g);
  } else {
    hipRoof(M, row, g);
    // Low roof vent and a thin ridge service cap remain below the original ridge.
    const vx = g.right - 0.42;
    box(M.metal, vx, 2.73, g.cz - 0.55, 0.3, 0.14, 0.22);
    box(M.roofEdge, vx, 2.82, g.cz - 0.55, 0.38, 0.045, 0.28);
  }

  const lowW = 0.24 * g.bw + 0.13;
  const lowXs = [g.cx - 0.31 * g.bw, g.cx + 0.30 * g.bw];
  lowXs.forEach((x, i) => window(M, g, x, 1.155, g.front, lowW, 1.08, '+z', true));
  const sideZ = [g.cz - 0.27 * g.bd, g.cz + 0.22 * g.bd];
  sideZ.forEach(z => window(M, g, g.right, 1.14, z, 0.65, 0.85, '+x', false));
  if (g.B) {
    const upperW = 0.2 * g.bw + 0.13;
    [-0.31, 0, 0.30].forEach(v => window(M, g, g.cx + v * g.bw, 3.555, g.front, upperW, 0.62, '+z', false));
  }
  canopyAndSign(M, g, row);
  entry(M, g, row);
  rearDoor(M, g);
  ac(M, g);
  pipesAndBins(M, g);
  bench(M, g.cx - 0.78, g.front + 0.45, 0.9);
  plant(M, g.right - 0.22, g.front + 0.48, g.B ? 1.0 : 0.85);
  plant(M, g.left + 0.24, g.front + 0.38, 0.72);
  return { materials, textures, bake: { strength: 0.15 } };
}
