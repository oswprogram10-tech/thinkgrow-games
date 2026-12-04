// Railway material stores: preserve the flat main roofs, paired ventilation
// boxes, original inset entrances, and B's low hipped side store.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld089-art.mjs';

const M = { wall: 0, trim: 1, roof: 2, accent: 3, steel: 4, dark: 5, glass: 6, inner: 7, wood: 8, brick: 9, floor: 10, sign: 11, label: 12, pot: 13, leaf: 14, light: 15, gold: 16, stock: 17 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function faceAt(face, x, z) {
  const n = { '+z': [0, 1], '-z': [0, -1], '+x': [1, 0], '-x': [-1, 0] }[face];
  const r = [n[1], -n[0]];
  const point = (u, y, offset = 0) => [x + r[0] * u + n[0] * offset, y, z + r[1] * u + n[1] * offset];
  const part = (mat, u, y, offset, w, h, d) => box(mat, ...point(u, y, offset), n[0] ? d : w, h, n[0] ? w : d);
  const pane = (mat, u, y, offset, w, h) => decal(mat, ...point(u, y, offset), w, h, face);
  return { face, n, r, point, part, pane };
}

function label(at, index, u, y, offset, w, h) {
  const p = at.pane(M.label, u, y, offset, w, h);
  p.uvs = p.uvs.map((v, i) => v / 4 + (i % 2 ? Math.floor(index / 4) : index % 4) / 4);
}

function wall(at, span, top, openings = []) {
  const xs = [...new Set([-span / 2, span / 2, ...openings.flatMap(o => [o.u - o.w / 2, o.u + o.w / 2])])].sort((a, b) => a - b);
  const ys = [...new Set([0.18, top, ...openings.flatMap(o => [o.y - o.h / 2, o.y + o.h / 2])])].sort((a, b) => a - b);
  const solid = (i, j) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const u = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2;
    return !openings.some(o => Math.abs(u - o.u) < o.w / 2 && Math.abs(y - o.y) < o.h / 2);
  };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    if (!solid(i, j)) continue;
    const u0 = xs[i], u1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1];
    const positions = [], normals = [], uvs = [], indices = [];
    const face = (vertices, normal) => {
      const a = vertices[1].map((v, k) => v - vertices[0][k]), b = vertices[2].map((v, k) => v - vertices[0][k]);
      const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      if (cross.reduce((s, v, k) => s + v * normal[k], 0) < 0) vertices.reverse();
      const base = positions.length / 3;
      for (const p of vertices) { positions.push(...p); normals.push(...normal); uvs.push(p[0] + p[2], p[1]); }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const front = [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
    face(front.map(p => at.point(...p, 0)), [at.n[0], 0, at.n[1]]);
    face(front.map(p => at.point(...p, -0.16)), [-at.n[0], 0, -at.n[1]]);
    // Only genuine wall ends and opening reveals get edge faces. Shared cell
    // edges use identical coordinates and have no coincident internal surfaces.
    for (const [edge, adjacent, normal] of [
      [[[u0, y0], [u0, y1]], solid(i - 1, j), [-at.r[0], 0, -at.r[1]]],
      [[[u1, y0], [u1, y1]], solid(i + 1, j), [at.r[0], 0, at.r[1]]],
      [[[u0, y0], [u1, y0]], solid(i, j - 1), [0, -1, 0]],
      [[[u0, y1], [u1, y1]], solid(i, j + 1), [0, 1, 0]],
    ]) if (!adjacent) face([at.point(...edge[0], 0), at.point(...edge[1], 0), at.point(...edge[1], -0.16), at.point(...edge[0], -0.16)], normal);
    const corners = front.flatMap(p => [at.point(...p, 0), at.point(...p, -0.16)]);
    allParts().push({ material: M.wall, positions, normals, uvs, indices, box: { min: [0, 1, 2].map(k => Math.min(...corners.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...corners.map(p => p[k]))) } });
  }
  // A low brick skirt, rather than noisy texture over the broad plaster walls.
  const doors = openings.filter(o => o.y - o.h / 2 < 0.19).sort((a, b) => a.u - b.u);
  let start = -span / 2;
  for (const d of [...doors, { u: span / 2, w: 0 }]) {
    const end = d.u - d.w / 2;
    if (end > start) at.part(M.brick, (start + end) / 2, 0.31, 0.007, end - start, 0.26, 0.014);
    start = d.u + d.w / 2;
  }
}

function window(at, u, y, w = 0.78, h = 0.68, kind = 0) {
  // Real recessed stock shelves behind a single flat, translucent pane.
  at.part(M.inner, u, y, -0.26, w, h, 0.025);
  for (const v of [-0.23, 0.07]) at.part(M.wood, u, y + v, -0.14, w - 0.04, 0.035, 0.2);
  for (let i = 0; i < 3; i++) {
    at.part(i === 1 ? M.stock : M.gold, u + (i - 1) * w * 0.27, y - 0.115, -0.14, w * 0.2, 0.17 + (i % 2) * 0.04, 0.13);
    at.part(M.trim, u + (i - 1) * w * 0.27, y - 0.12, -0.067, 0.07, 0.035, 0.008);
  }
  if (kind) {
    at.part(M.dark, u + 0.08, y + 0.18, -0.145, w * 0.5, 0.18, 0.11);
    at.part(M.gold, u + 0.08, y + 0.18, -0.083, w * 0.32, 0.035, 0.012);
  } else {
    at.part(M.stock, u - 0.12, y + 0.19, -0.14, 0.2, 0.2, 0.12);
    at.part(M.gold, u + 0.16, y + 0.16, -0.14, 0.23, 0.14, 0.12);
  }
  at.pane(M.glass, u, y, 0.012, w, h);
  for (const a of [-1, 1]) {
    at.part(M.trim, u + a * (w / 2 + 0.025), y, 0.035, 0.05, h + 0.1, 0.06);
    at.part(M.trim, u, y + a * (h / 2 + 0.025), 0.035, w, 0.05, 0.06);
  }
  at.part(M.accent, u, y, 0.041, 0.025, h, 0.033);
  at.part(M.trim, u, y - h / 2 - 0.068, 0.045, w + 0.17, 0.045, 0.14);
}

function door(at, { u = 0, h = 1.5, w = 0.72, offset = 0.14, front = false } = {}) {
  at.part(M.dark, u, 0.18 + h / 2, offset - 0.06, w + 0.12, h + 0.08, 0.075);
  at.part(M.accent, u, 0.18 + h / 2, offset - 0.03, w, h, 0.06);
  for (const s of [-1, 1]) at.part(M.trim, u + s * (w / 2 + 0.035), 0.18 + h / 2, offset - 0.01, 0.07, h + 0.1, 0.1);
  at.part(M.trim, u, h + 0.215, offset - 0.01, w + 0.14, 0.07, 0.1);
  // Keep the original three slender brass door strips.
  for (const a of [-0.21, 0, 0.21]) at.part(M.gold, u + a, 0.79, offset + 0.008, 0.018, 1.09, 0.016);
  at.part(M.steel, u + w * 0.31, 0.89, offset + 0.035, 0.038, 0.21, 0.04);
  label(at, front ? 2 : 8, u, 1.36, offset + 0.02, w * 0.52, 0.17);
  if (front) {
    at.part(M.floor, u, 0.04, 0.31, w + 0.22, 0.08, 0.26);
    at.part(M.floor, u, 0.11, 0.15, w + 0.16, 0.06, 0.26);
    at.part(M.trim, u, 0.16, 0.08, w + 0.1, 0.04, 0.18);
    at.part(M.roof, u, 1.765, 0.15, w + 0.34, 0.04, 0.3);
    for (let i = 0; i < 7; i++) at.part(i % 2 ? M.trim : M.accent, u - (w + 0.34) / 2 + (i + 0.5) * (w + 0.34) / 7, 1.789, 0.15, (w + 0.34) / 7 - 0.003, 0.008, 0.3);
    for (const a of [-0.38, 0.38]) at.part(M.steel, u + a, 1.69, 0.075, 0.025, 0.15, 0.15);
  } else {
    at.part(M.floor, u, 0.055, 0.1, w + 0.2, 0.11, 0.2);
    at.part(M.trim, u, 0.15, 0.05, w + 0.12, 0.08, 0.12);
  }
}

function lamp(at, u, y) {
  at.part(M.accent, u, y, 0.045, 0.13, 0.23, 0.09);
  at.part(M.light, u, y, 0.103, 0.095, 0.145, 0.028);
  at.part(M.roof, u, y + 0.105, 0.074, 0.17, 0.04, 0.15);
}

function ac(at, y) {
  for (const u of [-0.28, 0.28]) at.part(M.steel, u, y - 0.24, 0.095, 0.045, 0.08, 0.19);
  at.part(M.trim, 0, y, 0.1, 0.75, 0.4, 0.18);
  cylinder(M.dark, ...at.point(-0.12, y, 0.197), 0.135, 0.012, { axis: at.n[0] ? 'x' : 'z', seg: 12, res: 1 });
  for (const v of [-0.075, -0.025, 0.025, 0.075]) at.part(M.steel, -0.12, y + v, 0.208, 0.25, 0.013, 0.01);
  for (const v of [-0.08, 0, 0.08]) at.part(M.steel, 0.24, y + v, 0.198, 0.14, 0.018, 0.012);
  at.part(M.trim, 0.38, y - 0.25, 0.022, 0.028, 0.47, 0.035);
}

function pot(x, z, y = 0, small = false) {
  const r = small ? 0.12 : 0.15, height = small ? 0.2 : 0.27;
  cylinder(M.pot, x, y + height / 2, z, r, height, { seg: 8, res: 2 });
  cylinder(M.trim, x, y + height - 0.015, z, r + 0.012, 0.04, { seg: 8, res: 2 });
  cylinder(M.dark, x, y + height + 0.003, z, r * 0.82, 0.012, { seg: 8, res: 2 });
  for (const [dx, dz, dy] of [[-0.06, 0, 0], [0.055, 0.025, 0.05], [0, -0.03, 0.15]]) {
    const p = roundedBox(M.leaf, x + dx, y + height + 0.12 + dy, z + dz, 0.105, 0.25, 0.07, 0.031, { seg: 1, res: 1 });
    transform(p, { rotZ: dx * 230, about: [x + dx, y + height, z + dz] });
  }
}

function bench(at, u) {
  for (const n of [0.095, 0.19, 0.285]) at.part(M.wood, u, 0.46, n, 0.98, 0.05, 0.08);
  for (const y of [0.65, 0.8]) at.part(M.wood, u, y, 0.065, 0.98, 0.11, 0.045);
  for (const a of [-0.36, 0.36]) {
    at.part(M.accent, u + a, 0.2175, 0.19, 0.05, 0.435, 0.2);
    at.part(M.accent, u + a, 0.63, 0.052, 0.035, 0.38, 0.035);
  }
}

function bin(at, u, big = false) {
  at.part(M.accent, u, 0.25, 0.215, 0.29, 0.5, 0.26);
  at.part(big ? M.gold : M.trim, u, 0.52, 0.215, 0.32, 0.04, 0.28);
  at.part(M.dark, u, 0.47, 0.351, 0.14, 0.055, 0.012);
  label(at, 7, u, 0.31, 0.349, 0.18, 0.13);
}

function stockDetails(back, left, big) {
  // A freestanding cable reel fits entirely in the original rear eave margin.
  // Its flanges rest on y=0, outside the building's small concrete plinth.
  for (const n of [0.095, 0.215]) cylinder(M.wood, ...back.point(0.25, 0.23, n), 0.23, 0.03, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.dark, ...back.point(0.25, 0.23, 0.155), 0.16, 0.09, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.steel, ...back.point(0.25, 0.23, 0.236), 0.055, 0.012, { axis: 'z', seg: 8, res: 1 });
  for (const y of [0.17, 0.29]) back.part(M.gold, 0.25, y, 0.234, 0.32, 0.014, 0.008);
  back.part(M.trim, 0.25, 0.76, 0.025, 0.44, 0.2, 0.05);
  label(back, big ? 6 : 5, 0.25, 0.76, 0.054, 0.39, 0.16);

  // Three short sections of rail stock on two wall-mounted cantilever brackets.
  for (const u of [-0.36, 0.36]) {
    left.part(M.accent, u, 0.61, 0.025, 0.045, 0.42, 0.05);
    for (const y of [0.46, 0.59, 0.72]) left.part(M.steel, u, y - 0.0335, 0.11, 0.045, 0.045, 0.22);
  }
  for (const y of [0.46, 0.59, 0.72]) {
    left.part(M.steel, 0, y, 0.115, 0.95, 0.022, 0.08);
    left.part(M.roof, 0, y + 0.026, 0.115, 0.95, 0.03, 0.025);
    left.part(M.steel, 0, y + 0.051, 0.115, 0.95, 0.02, 0.065);
  }
}

function triangle(mat, a, b, c) {
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...cross), normal = cross.map(n => n / length), P = [...a, ...b, ...c];
  allParts().push({ material: mat, positions: P, normals: [...normal, ...normal, ...normal], uvs: [a[0], a[2], b[0], b[2], c[0], c[2]], indices: [0, 1, 2], box: { min: [0, 1, 2].map(k => Math.min(a[k], b[k], c[k])), max: [0, 1, 2].map(k => Math.max(a[k], b[k], c[k])) } });
}

function annex() {
  // B's original hip: six roof triangles, including the short ridge along x.
  const A = [0.5224, 1.68, 0.2733], B = [2.8488, 1.68, 0.2733], C = [2.8488, 1.68, -1.81], D = [0.5224, 1.68, -1.81];
  const L = [1.104, 2.38, -0.7683], R = [2.2672, 2.38, -0.7683];
  for (const tri of [[A, B, R], [A, R, L], [B, C, R], [C, D, L], [C, L, R], [D, A, L]]) triangle(M.roof, ...tri);
  for (const x of [0.5224, 2.8488]) box(M.roof, x, 1.68, -0.76835, 0.1, 0.12, 2.0833);
  for (const z of [-1.81, 0.2733]) box(M.roof, 1.6856, 1.68, z, 2.3264, 0.12, 0.1);
  // Only the exposed annex walls are built, avoiding a buried second building.
  box(M.floor, 2.4455, 0.09, -0.76835, 0.5566, 0.18, 1.8333);
  const side = faceAt('+x', 2.6488, -0.76835);
  wall(side, 1.6833, 1.68, [{ u: 0, y: 0.855, w: 0.76, h: 1.35 }]);
  for (const z of [-1.61, 0.0733]) box(M.wall, 2.328, 0.93, z, 0.3216, 1.5, 0.14);
  door(side, { h: 1.25, w: 0.62, offset: 0.04 });
  label(side, 6, 0, 1.48, 0.1, 0.53, 0.16);
}

export default async function make(row) {
  const big = row.short.includes('-b-'), { w: W, d: D, h: H, entrance } = row;
  const cx = entrance.x, cz = -0.095, mw = W - (big ? 0.9816 : 0.5), md = D - 0.69;
  const l = cx - mw / 2, r = cx + mw / 2, f = entrance.z - 0.14, b = -D / 2 + 0.25, top = H - 0.57;
  const front = faceAt('+z', cx, f), back = faceAt('-z', cx, b), left = faceAt('-x', l, cz), right = faceAt('+x', r, cz);
  const materials = [
    { name: 'Flat warm painted plaster', color: rgb(big ? PALETTE.peach : PALETTE.butter) },
    { name: 'Ivory concrete and frames', color: rgb(PALETTE.ivory) },
    { name: 'Original blue grey roof', color: [0.1221, 0.1779, 0.2016, 1] },
    { name: 'Railway enamel', color: big ? rgb(PALETTE.navy, 0.72) : [0.1384, 0.2623, 0.227, 1] },
    { name: 'Matte utility steel', color: rgb(PALETTE.steel, 0.64) },
    { name: 'Deep grey recesses', color: rgb(PALETTE.charcoal, 0.55) },
    { name: 'Clean flat seafoam glass', color: [0.3467, 0.624, 0.5583, 0.38], alpha: 'blend' },
    { name: 'Light shelf interiors', color: rgb(PALETTE.cream) },
    { name: 'Oak bench and shelves', texture: 2 },
    { name: 'Low brick skirt', texture: 3 },
    { name: 'Concrete original plinth and steps', texture: 4 },
    { name: 'Shared Korean building signs', texture: 0 },
    { name: 'Shared utility label atlas', texture: 1 },
    { name: 'Terracotta planters', color: rgb(PALETTE.clay) },
    { name: 'Sage leaves', color: rgb(PALETTE.sage, 0.67) },
    { name: 'Warm porch light', color: rgb(PALETTE.butter) },
    { name: 'Brass strips and parts boxes', color: rgb(PALETTE.brass) },
    { name: 'Labelled railway stock', color: rgb(big ? PALETTE.sky : PALETTE.mint) },
  ];

  box(M.floor, cx, 0.09, cz, mw + 0.15, 0.18, md + 0.15);
  const fw = big ? 0.88 : 0.78, wy = 1.29;
  wall(front, mw, top, [{ u: 0, y: 0.98, w: 0.88, h: 1.6 }, ...[-1.35, 1.35].map(u => ({ u, y: wy, w: fw, h: 0.68 }))]);
  wall(back, mw, top, [{ u: -0.7, y: 1.01, w: 0.88, h: 1.66 }, { u: 1.08, y: 1.88, w: 1.02, h: 0.62 }]);
  wall(left, md - 0.32, top, [{ u: 0.15, y: 1.77, w: 1.02, h: 0.68 }]);
  wall(right, md - 0.32, top, [{ u: -0.15, y: big ? 2.55 : 1.48, w: 0.92, h: 0.68 }]);
  for (const u of [-1.35, 1.35]) window(front, u, wy, fw, 0.68, u > 0 ? 1 : 0);
  window(back, 1.08, 1.88, 1.02, 0.62, 1);
  window(left, 0.15, 1.77, 1.02, 0.68);
  window(right, -0.15, big ? 2.55 : 1.48, 0.92, 0.68, 1);
  door(front, { front: true });
  door(back, { u: -0.7, h: 1.56, offset: 0.025 });
  lamp(front, -0.62, 1.48);
  lamp(back, -1.27, 1.68);
  front.part(M.trim, 0.66, 1.17, 0.035, 0.25, 0.24, 0.07);
  label(front, big ? 1 : 0, 0.66, 1.17, 0.075, 0.21, 0.2);

  // Same sign location and monitor emblem as the source; Korean name added.
  roundedBox(M.accent, cx, 2.16, f + 0.065, 1.64, 0.72, 0.13, 0.022, { seg: 1, res: 4 });
  const sign = front.pane(M.sign, 0, 2.16, 0.134, 1.57, 0.665);
  sign.uvs = sign.uvs.map((v, i) => i % 2 ? (v + Number(big)) / 2 : v);

  // Main roof is the original thin flat slab with four 10cm parapet strips.
  box(M.roof, cx, top + 0.065, cz, mw + 0.3, 0.13, md + 0.3);
  for (const x of [cx - (mw + 0.4) / 2, cx + (mw + 0.4) / 2]) box(M.trim, x, top + 0.14, cz, 0.1, 0.28, md + 0.3);
  for (const z of [cz - (md + 0.4) / 2, cz + (md + 0.4) / 2]) box(M.trim, cx, top + 0.14, z, mw + 0.5, 0.28, 0.1);
  for (const x of [cx - mw * 0.3, cx + mw * 0.3]) {
    const z = cz - md * 0.2;
    box(M.trim, x, H - 0.22, z, 0.9, 0.44, 0.585);
    const vent = faceAt('+z', x, z + 0.2925);
    for (let i = 0; i < 4; i++) vent.part(M.roof, 0, H - 0.4 + i * 0.1066667, 0.014, 0.72, 0.04, 0.028);
    vent.part(M.steel, 0, H - 0.025, 0.007, 0.81, 0.025, 0.014);
  }
  // Downpipes attach to the rear corners and end above ground, inside the eaves.
  for (const x of [l + 0.08, r - 0.08]) {
    cylinder(M.accent, x, (top + 0.2) / 2, b - 0.07, 0.034, top - 0.2, { seg: 8, res: 5 });
    for (const y of [0.4, top - 0.3]) box(M.steel, x, y, b - 0.05, 0.09, 0.025, 0.1);
    box(M.accent, x, top - 0.025, b - 0.04, 0.07, 0.07, 0.14);
  }
  ac(faceAt('+x', r, big ? -0.95 : -0.78), big ? 2.9 : 2.18);
  back.part(M.trim, -1.65, 0.84, 0.045, 0.35, 0.51, 0.09);
  label(back, 13, -1.65, 0.9, 0.096, 0.22, 0.21);
  back.part(M.steel, -1.65, 0.45, 0.018, 0.025, 0.28, 0.035);
  stockDetails(back, left, big);

  bench(front, -1.33);
  bin(front, big ? 1.1 : 1.36, big);
  pot(l + 0.2, f + 0.24);
  pot(r - 0.21, f + 0.24, 0, true);
  // The expanded store also has a shallow labelled crate next to the bin.
  if (big) {
    front.part(M.wood, 1.7, 0.18, 0.23, 0.35, 0.36, 0.29);
    for (const y of [0.1, 0.27]) front.part(M.gold, 1.7, y, 0.381, 0.35, 0.022, 0.012);
    label(front, 5, 1.7, 0.18, 0.391, 0.25, 0.17);
    annex();
  }
  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
