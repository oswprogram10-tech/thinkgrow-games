import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { finishes, signRect, tagRect, artRect } from './_bundle-bld081-art.mjs';

// Original shell measurements: 160 mm side walls, 150 mm back wall, 140 mm
// front posts, 180 mm slab; open bays remain open in both variants.
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) =>
  cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const soft = (m, x, y, z, w, h, d, r = 0.025) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });

function poly(material, points, normal, uv = 1) {
  const part = {
    material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0] / uv, (p[1] + p[2]) / uv]), indices: [],
    box: {
      min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
    },
  };
  for (let i = 1; i < points.length - 1; i++) part.indices.push(0, i, i + 1);
  allParts().push(part);
  return part;
}

function beam(m, a, b, t = 0.04) {
  const d = b.map((v, k) => v - a[k]);
  const p = box(m, 0, 0, 0, t, Math.hypot(...d), t);
  transform(p, {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return p;
}

function atlas(m, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v];
  return p;
}

function gable(row, M) {
  const a = row.w / 2, rear = -row.d / 2 + 0.045;
  const front = row.d / 2 - 0.137, ridge = -0.046, top = 4.13, eave = 3.33;
  for (const [z, s] of [[rear, -1], [front, 1]]) {
    const n = [0, Math.abs(z - ridge), s * (top - eave)], l = Math.hypot(...n);
    let q = [[-a, eave, z], [a, eave, z], [a, top, ridge], [-a, top, ridge]];
    if (s < 0) q = q.reverse();
    poly(M.roof, q, n.map(v => v / l));
    poly(M.roof, [...q].reverse().map(p => [p[0], p[1] - 0.08, p[2]]), [0, -1, 0]);
    for (const x of [-a, a]) {
      const edge = [[x, eave - 0.08, z], [x, eave, z], [x, top, ridge], [x, top - 0.08, ridge]];
      poly(M.roof, x > 0 ? edge.reverse() : edge, [Math.sign(x), 0, 0]);
    }
    box(M.roof, 0, 3.28, z, row.w, 0.12, 0.09);
    for (let x = -a + 0.40; x < a - 0.20; x += 0.67)
      beam(M.seam, [x, eave + 0.006, z], [x, top + 0.006, ridge], 0.015);
  }
  tube(M.roof, 0, row.h - 0.045, ridge, 0.045, row.w, 'x');
  for (const x of [-a, a]) {
    const q = [[x, 3.25, rear], [x, 3.25, front], [x, 4.05, ridge]];
    poly(M.wall, x > 0 ? q.reverse() : q, [Math.sign(x), 0, 0]);
  }
}

function barrel(row, M, S) {
  const a = (S.bodyW + 0.30) / 2, front = row.d / 2 - 0.09, back = -row.d / 2;
  // The original is an elliptical barrel, with the same 16 arch segments.
  for (let i = 0; i < 16; i++) {
    const t0 = Math.PI * i / 16, t1 = Math.PI * (i + 1) / 16;
    const x0 = S.cx + a * Math.cos(t0), x1 = S.cx + a * Math.cos(t1);
    const y0 = 3.83 + 0.9 * Math.sin(t0), y1 = 3.83 + 0.9 * Math.sin(t1);
    const nx = Math.cos((t0 + t1) / 2) / a, ny = Math.sin((t0 + t1) / 2) / 0.9, l = Math.hypot(nx, ny);
    const top = poly(M.roof, [[x1, y1, back], [x1, y1, front], [x0, y0, front], [x0, y0, back]], [nx / l, ny / l, 0]);
    const normal = t => {
      const n = [Math.cos(t) / a, Math.sin(t) / 0.9, 0], len = Math.hypot(...n);
      return n.map(v => v / len);
    };
    top.normals = [...normal(t1), ...normal(t1), ...normal(t0), ...normal(t0)];
    poly(M.roof, [[x0, y0 - 0.07, back], [x0, y0 - 0.07, front], [x1, y1 - 0.07, front], [x1, y1 - 0.07, back]], [0, -1, 0]);
    for (const [z, s] of [[back, -1], [front, 1]]) {
      const q = [[x1, 3.83, z], [x0, 3.83, z], [x0, y0, z], [x1, y1, z]];
      poly(M.trim, s < 0 ? q.reverse() : q, [0, 0, s]);
    }
    if (i > 0 && i % 2 === 0 && i !== 8)
      box(M.seam, x0, y0 + 0.005, (front + back) / 2, 0.014, 0.012, front - back);
  }
}

function frame(M, x, y, z, w, h, face = '-z', display = false) {
  const start = allParts().length;
  box(M.accent, 0, y, 0, w + 0.10, h + 0.10, 0.05);
  box(M.glass, 0, y, 0.034, w, h, 0.014);
  for (const xx of [-w / 2, w / 2]) box(M.trim, xx, y, 0.058, 0.065, h + 0.08, 0.045);
  for (const yy of [y - h / 2, y + h / 2]) box(M.trim, 0, yy, 0.058, w + 0.06, 0.065, 0.045);
  box(M.trim, 0, y, 0.060, 0.035, h, 0.045);
  box(M.trim, 0, y - h / 2 - 0.055, 0.06, w + 0.18, 0.07, 0.14);
  if (display) {
    // Separate silhouettes appear through the clean, flat green pane.
    for (const xx of [-w * 0.38, w * 0.38]) box(M.inside, xx, y + 0.02, 0.047, w * 0.12, h * 0.88, 0.006);
    box(M.wood, w * 0.20, y - h * 0.34, 0.047, w * 0.22, h * 0.17, 0.006);
    box(M.blush, w * 0.20, y - h * 0.22, 0.049, w * 0.14, h * 0.15, 0.006);
  }
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[face];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, 0, z] });
}

function door(row, M, expanded, craft) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected workshop entrance normal');
  const w = expanded ? 0.42 : 0.65, h = expanded ? 1.4 : 1.6, y = 0.18 + h / 2;
  // The front plane, rather than a handle or threshold, is the catalog entrance.
  box(M.accent, x, y, z - 0.03, w, h, 0.06);
  for (const sx of [-1, 1]) box(M.trim, x + sx * (w / 2 + 0.04), y + 0.06, z - 0.09, 0.08, h + 0.12, 0.16);
  box(M.trim, x, y + h / 2 + 0.08, z - 0.09, w + 0.16, 0.08, 0.16);
  for (const dx of [-0.24, 0, 0.24]) box(M.wood, x + dx * w, y, z + 0.004, 0.018, h - 0.20, 0.008);
  tube(M.brass, x + w * 0.30, 0.97, z + 0.029, 0.018, 0.22);
  for (const yy of [0.88, 1.06]) box(M.brass, x + w * 0.30, yy, z + 0.014, 0.025, 0.025, 0.03);
  atlas(M.labels, x - 0.04, expanded ? 1.35 : 1.52, z + 0.009, 0.28, 0.14, tagRect(0));
  const aw = w + 0.32, cy = expanded ? 2.12 : 2.31;
  box(M.accent, x, cy, z - 0.10, aw, 0.06, 0.27);
  for (let i = 0; i < 6; i++) box(i % 2 ? M.trim : M.accent, x - aw / 2 + aw * (i + 0.5) / 6, cy - 0.055, z + 0.023, aw / 6 - 0.003, 0.07, 0.022);
  const lx = expanded ? x + 0.44 : x + 0.46;
  box(M.dark, lx, 1.94, z - 0.11, 0.09, 0.25, 0.23);
  box(M.light, lx, 1.94, z + 0.014, 0.07, 0.16, 0.020);
  const py = expanded ? 1.88 : 2.06;
  box(M.accent, x, py, z - 0.14, 0.42, 0.20, 0.28);
  atlas(M.labels, x, py, z + 0.006, 0.39, 0.18, tagRect(craft === 'print' ? 2 : 3));
  if (expanded) {
    for (const [yy, zz] of [[0.04, z + 0.03], [0.11, z + 0.14]]) box(M.floor, x, yy, zz, 0.90, 0.08, 0.28);
  } else {
    box(M.floor, x, 0.04, z - 0.13, 0.92, 0.08, 0.34);
    box(M.trim, x, 0.12, z - 0.17, 0.82, 0.08, 0.25);
  }
}

function plant(M, x, z, s = 1, base = 0.18) {
  tube(M.pot, x, base + 0.13 * s, z, 0.14 * s, 0.26 * s);
  tube(M.trim, x, base + 0.25 * s, z, 0.155 * s, 0.04 * s);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.08 * s;
    tube(M.leaf, xx, base + 0.38 * s, z, 0.015 * s, 0.28 * s);
    soft(i % 2 ? M.leafLight : M.leaf, xx, base + (0.50 + i * 0.04) * s, z, 0.18 * s, 0.24 * s, 0.16 * s, 0.06 * s);
  }
}

function bench(M, x, z, w = 1.05) {
  for (const xx of [x - w * 0.35, x + w * 0.35]) {
    box(M.accent, xx, 0.36, z, 0.06, 0.36, 0.38);
    box(M.accent, xx, 0.69, z - 0.15, 0.05, 0.55, 0.05);
  }
  for (const zz of [-0.12, 0, 0.12]) box(M.wood, x, 0.55, z + zz, w, 0.055, 0.105);
  for (const yy of [0.75, 0.89]) box(M.wood, x, yy, z - 0.15, w, 0.10, 0.045);
}

function table(M, x, z, w = 1.60, d = 0.76, y = 1.04) {
  soft(M.wood, x, y, z, w, 0.09, d, 0.018);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.accent, x + sx * (w / 2 - 0.10), (y + 0.135) / 2, z + sz * (d / 2 - 0.08), 0.065, y - 0.225, 0.065);
  box(M.wood, x, 0.37, z, w - 0.12, 0.06, d - 0.12);
  return y + 0.045;
}

function stool(M, x, z) {
  tube(M.wood, x, 0.65, z, 0.22, 0.07, 'y', 10);
  for (const dx of [-0.12, 0.12]) box(M.accent, x + dx, 0.405, z, 0.045, 0.44, 0.30);
}

function picture(M, x, y, z, w, h, i, face = '+z') {
  const d = face === '+z' ? 1 : -1;
  box(M.wood, x, y, z, w + 0.09, h + 0.09, 0.05);
  atlas(M.art, x, y, z + d * 0.031, w, h, artRect(i), face);
}

function printing(M, S, expanded) {
  const left = S.cx - S.bodyW * 0.23, right = S.cx + S.bodyW * 0.24;
  const z = S.front - 1.34, y = table(M, left, z, 1.65);
  // Small etching press: its sliding bed passes between two real rollers.
  box(M.dark, left, y + 0.06, z, 1.14, 0.12, 0.48);
  box(M.steel, left, y + 0.15, z + 0.07, 1.34, 0.06, 0.55);
  for (const dx of [-0.47, 0.47]) {
    box(M.accent, left + dx, y + 0.34, z - 0.10, 0.09, 0.48, 0.15);
    tube(M.brass, left + dx, y + 0.65, z - 0.10, 0.035, 0.25);
  }
  for (const yy of [y + 0.23, y + 0.44]) tube(M.steel, left, yy, z - 0.10, 0.09, 1.03, 'x', 10);
  tube(M.dark, left + 0.64, y + 0.43, z - 0.10, 0.27, 0.045, 'x', 10);
  tube(M.brass, left + 0.69, y + 0.43, z - 0.10, 0.06, 0.08, 'x');
  for (const dy of [-0.19, 0.19]) box(M.steel, left + 0.67, y + 0.43 + dy / 2, z - 0.10, 0.04, 0.22, 0.045);
  box(M.white, left - 0.10, y + 0.189, z + 0.13, 0.60, 0.012, 0.35);
  atlas(M.art, left - 0.10, y + 0.197, z + 0.13, 0.55, 0.30, artRect(0), 'up');
  const ry = table(M, right, z + 0.12, 1.54);
  box(M.mint, right, ry + 0.012, z + 0.12, 0.84, 0.024, 0.48);
  box(M.wood, right - 0.08, ry + 0.039, z + 0.12, 0.57, 0.03, 0.33);
  atlas(M.art, right - 0.08, ry + 0.058, z + 0.12, 0.52, 0.29, artRect(1), 'up');
  tube(M.dark, right + 0.41, ry + 0.075, z + 0.12, 0.055, 0.25, 'z');
  box(M.wood, right + 0.41, ry + 0.075, z + 0.36, 0.035, 0.035, 0.25);
  for (let i = 0; i < 3; i++) tube([M.brass, M.accent, M.pot][i], right - 0.54 + i * 0.16, ry + 0.07, z - 0.13, 0.055, 0.14);
  // A table-mounted drying rail brings finished prints into the open bay.
  for (const dx of [-0.62, 0.62]) box(M.wood, right + dx, (ry + 2.48) / 2, z - 0.18, 0.045, 2.48 - ry, 0.045);
  box(M.wood, right, 2.45, z - 0.18, 1.30, 0.06, 0.055);
  for (let i = 0; i < 3; i++) {
    const xx = right - 0.42 + i * 0.42;
    box(M.white, xx, 2.0, z - 0.17, 0.35, 0.60, 0.016);
    atlas(M.art, xx, 2.0, z - 0.156, 0.31, 0.56, artRect(i % 2));
    box(M.brass, xx, 2.36, z - 0.155, 0.045, 0.18, 0.03);
  }
  stool(M, right, z + 0.85);
  // Open paper drawers and a wall drying line make the print process readable.
  const rz = S.back + 0.40;
  box(M.accent, left, 0.78, rz, 1.54, 1.20, 0.52);
  for (let i = 0; i < 4; i++) {
    box(M.wood, left, 0.37 + i * 0.27, rz + 0.025, 1.62, 0.06, 0.62);
    box(M.white, left - 0.12, 0.42 + i * 0.27, rz + 0.12, 1.15, 0.045, 0.40);
  }
  box(M.wood, right, 2.42, S.back + 0.19, 1.95, 0.055, 0.06);
  for (let i = 0; i < 3; i++) {
    picture(M, right - 0.64 + i * 0.64, 1.94, S.back + 0.24, 0.46, 0.68, i % 2);
    box(M.brass, right - 0.64 + i * 0.64, 2.30, S.back + 0.27, 0.055, 0.09, 0.035);
  }
  if (expanded) {
    table(M, left + 0.14, S.back + 1.15, 1.10, 0.55, 0.88);
    box(M.white, left + 0.14, 0.98, S.back + 1.15, 0.75, 0.11, 0.38);
    box(M.accent, left + 0.40, 1.15, S.back + 1.15, 0.10, 0.30, 0.40);
  }
}

function gem(M, x, y, z, s = 0.10, material = M.mint) {
  const ring = Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * Math.PI / 3) * s, y, z + Math.sin(i * Math.PI / 3) * s]);
  for (let i = 0; i < 6; i++) {
    const a = ring[i], b = ring[(i + 1) % 6], c = [x, y + s * 0.65, z];
    const n = [Math.cos((i + 0.5) * Math.PI / 3) * 0.5, 0.866, Math.sin((i + 0.5) * Math.PI / 3) * 0.5];
    poly(material, [a, c, b], n);
  }
}

function jewellery(M, S, expanded) {
  const left = S.cx - S.bodyW * 0.23, right = S.cx + S.bodyW * 0.24;
  const z = S.front - 1.30, y = table(M, left, z, 1.70);
  // Jeweller's bench, bench pin, vise, task lamp, and separate hand tools.
  box(M.mint, left - 0.06, y + 0.014, z + 0.03, 0.95, 0.026, 0.48);
  box(M.wood, left, y + 0.03, z + 0.47, 0.20, 0.06, 0.29);
  box(M.steel, left - 0.54, y + 0.12, z + 0.17, 0.18, 0.23, 0.18);
  tube(M.brass, left - 0.54, y + 0.13, z + 0.29, 0.014, 0.29, 'x');
  tube(M.accent, left + 0.52, y + 0.26, z - 0.20, 0.028, 0.50);
  beam(M.accent, [left + 0.52, y + 0.50, z - 0.20], [left + 0.20, y + 0.68, z + 0.04], 0.045);
  box(M.accent, left + 0.20, y + 0.64, z + 0.04, 0.30, 0.10, 0.24);
  box(M.light, left + 0.20, y + 0.584, z + 0.04, 0.25, 0.012, 0.18);
  for (const dx of [-0.24, -0.08, 0.08]) {
    beam(M.brass, [left + dx, y + 0.04, z + 0.07], [left + dx + 0.09, y + 0.04, z + 0.27], 0.023);
    gem(M, left + dx, y + 0.05, z - 0.10, 0.055, dx < 0 ? M.blush : M.sky);
  }
  stool(M, left, z + 0.92);
  const ry = table(M, right, z + 0.08, 1.60, 0.78, 1.12);
  box(M.accent, right, ry + 0.04, z + 0.08, 1.33, 0.08, 0.61);
  for (let i = 0; i < 3; i++) {
    const xx = right - 0.43 + i * 0.43;
    box(M.trim, xx, ry + 0.10, z + 0.09, 0.37, 0.04, 0.49);
    gem(M, xx, ry + 0.13, z + 0.07, 0.10, [M.blush, M.mint, M.sky][i]);
    tube(M.brass, xx, ry + 0.14, z + 0.24, 0.07, 0.025);
  }
  // The finished necklace sits on a supported bust behind the foreground trays.
  box(M.wood, right, ry + 0.095, z - 0.18, 0.42, 0.11, 0.27);
  soft(M.inside, right, ry + 0.395, z - 0.18, 0.35, 0.49, 0.16, 0.055);
  beam(M.brass, [right - 0.12, ry + 0.53, z - 0.089], [right, ry + 0.29, z - 0.089], 0.018);
  beam(M.brass, [right, ry + 0.29, z - 0.089], [right + 0.12, ry + 0.53, z - 0.089], 0.018);
  gem(M, right, ry + 0.29, z - 0.071, 0.055, M.blush);
  // Backlit display shelves hold busts, necklaces, bead jars and ring boxes.
  const rz = S.back + 0.28;
  box(M.accent, right, 1.39, rz, 1.92, 2.02, 0.27);
  for (const yy of [0.52, 1.16, 1.80, 2.40]) box(M.wood, right, yy, rz + 0.12, 2.02, 0.065, 0.42);
  for (const dx of [-0.59, 0, 0.59]) {
    soft(M.inside, right + dx, 2.08, rz + 0.20, 0.34, 0.45, 0.17, 0.065);
    beam(M.brass, [right + dx - 0.12, 2.20, rz + 0.297], [right + dx, 1.94, rz + 0.297], 0.018);
    beam(M.brass, [right + dx, 1.94, rz + 0.297], [right + dx + 0.12, 2.20, rz + 0.297], 0.018);
    gem(M, right + dx, 1.94, rz + 0.31, 0.055, M.mint);
    box(M.blush, right + dx, 0.67, rz + 0.19, 0.35, 0.22, 0.30);
    tube(M.glass, right + dx, 1.38, rz + 0.20, 0.10, 0.32);
    tube(M.brass, right + dx, 1.55, rz + 0.20, 0.11, 0.04);
  }
  picture(M, left - 0.41, 2.04, S.back + 0.18, 0.64, 0.86, 2);
  picture(M, left + 0.41, 2.04, S.back + 0.18, 0.64, 0.86, 3);
  if (expanded) {
    const py = table(M, left, S.back + 1.05, 1.0, 0.60, 0.84);
    box(M.steel, left, py + 0.08, S.back + 1.05, 0.52, 0.16, 0.36);
    for (const dx of [-0.15, 0.15]) tube(M.accent, left + dx, py + 0.29, S.back + 1.05, 0.11, 0.22, 'x');
  }
}

function annex(row, M) {
  const x = row.entrance.x, front = row.entrance.z - 0.15, back = -front - 0.09;
  box(M.floor, x, 0.10, -0.045, 1.55, 0.16, front - back + 0.15);
  box(M.wall, x, 1.28, -0.045, 1.4, 2.20, front - back);
  // Original flat roof and 100 mm parapet, with the same 1.90 m width.
  box(M.roof, x, 2.445, -0.045, 1.8, 0.13, front - back + 0.40);
  for (const sx of [-1, 1]) box(M.trim, x + sx * 0.9, 2.52, -0.045, 0.10, 0.28, front - back + 0.40);
  for (const zz of [front + 0.20, back - 0.20]) box(M.trim, x, 2.52, zz, 1.8, 0.28, 0.10);
  for (const zz of [front - 0.82, back + 0.82]) frame(M, x + 0.7, 1.145, zz, 0.60, 0.70, '+x', true);
  for (const xx of [x - 0.35, x + 0.35]) frame(M, xx, 1.22, back - 0.006, 0.27, 0.65, '-z', true);
  // Low annex tank and connected pipe stay below the existing barrel roof.
  tube(M.steel, x, 2.79, back + 0.67, 0.25, 0.56, 'y', 10);
  for (const yy of [2.55, 3.03]) tube(M.trim, x, yy, back + 0.67, 0.26, 0.045, 'y', 10);
  tube(M.accent, x, 3.10, back + 0.67, 0.14, 0.08);
  tube(M.steel, x + 0.34, 2.76, back + 0.67, 0.025, 0.52);
  tube(M.steel, x + 0.18, 3.01, back + 0.67, 0.025, 0.32, 'x');
}

function services(row, M, S, expanded, craft) {
  const left = S.cx - S.bodyW / 2, right = S.cx + S.bodyW / 2;
  for (const x of [left + 0.12, right - 0.12]) {
    tube(M.accent, x, (S.wallH + 0.18) / 2, S.back - 0.047, 0.035, S.wallH - 0.25);
    for (const yy of [0.55, 1.65, 2.78]) box(M.steel, x, yy, S.back - 0.016, 0.10, 0.045, 0.10);
    tube(M.accent, x, 0.24, S.back - 0.074, 0.035, 0.11, 'z');
    if (!expanded) tube(M.accent, x, S.wallH - 0.06, S.back - 0.085, 0.035, 0.10, 'z');
  }
  if (expanded) {
    const roofBack = -row.d / 2, roofFront = row.d / 2 - 0.09;
    for (const s of [-1, 1]) {
      const edge = s < 0 ? left : right;
      box(M.roof, edge + s * 0.115, 3.80, (roofBack + roofFront) / 2, 0.07, 0.10, roofFront - roofBack);
      tube(M.accent, edge + s * 0.015, S.wallH - 0.06, S.back - 0.047, 0.035, 0.27, 'x');
    }
  }
  box(M.trim, left - 0.055, 1.89, S.back + 1.12, 0.11, 0.46, 0.71);
  tube(M.dark, left - 0.119, 1.89, S.back + 1.12, 0.16, 0.018, 'x', 10);
  for (let i = -2; i <= 2; i++) box(M.steel, left - 0.131, 1.89 + i * 0.055, S.back + 1.12, 0.012, 0.013, 0.28);
  for (const zz of [S.back + 0.88, S.back + 1.36]) box(M.steel, left - 0.05, 1.63, zz, 0.13, 0.065, 0.05);
  for (const dx of [-S.bodyW * 0.28, S.bodyW * 0.03, S.bodyW * 0.31]) frame(M, S.cx + dx, 2.04, S.back - 0.003, 0.87, 0.70, '-z', true);
  if (!expanded) frame(M, right + 0.004, 1.85, S.back + 1.26, 0.82, 0.88, '+x', true);
  for (const dx of [-S.bodyW / 4, S.bodyW / 4]) {
    box(M.brass, S.cx + dx, 0.20, (S.front + S.back) / 2, 0.06, 0.02, S.front - S.back - 0.35);
    box(M.dark, S.cx + dx, S.wallH - 0.26, S.back + 1.25, 0.025, 0.36, 0.025);
    box(M.trim, S.cx + dx, S.wallH - 0.47, S.back + 1.25, 0.64, 0.06, 0.22);
    box(M.light, S.cx + dx, S.wallH - 0.507, S.back + 1.25, 0.55, 0.014, 0.16);
  }
  // A small vent follows the current roof; it never becomes a new tower.
  const vx = S.cx + S.bodyW * 0.24, vz = S.back + 0.68;
  const roofY = expanded
    ? 3.83 + 0.9 * Math.sqrt(1 - ((vx - S.cx) / ((S.bodyW + 0.30) / 2)) ** 2)
    : 3.33 + 0.80 * (vz - (-row.d / 2 + 0.045)) / (-0.046 - (-row.d / 2 + 0.045));
  tube(M.steel, vx, roofY + (expanded ? 0.025 : 0.11), vz, 0.105, expanded ? 0.10 : 0.26);
  tube(M.dark, vx, roofY + (expanded ? 0.07 : 0.26), vz, 0.15, expanded ? 0.03 : 0.05);
  const bx = expanded ? left + 0.83 : right - 0.84;
  bench(M, bx, S.front - 0.29, 1.05);
  plant(M, expanded ? left + 0.28 : right - 0.24, S.front - 0.34, 0.8);
  const tx = expanded ? right - 0.25 : S.cx + 0.30;
  soft(M.accent, tx, 0.43, S.front - 0.28, 0.30, 0.50, 0.30);
  box(M.dark, tx, 0.70, S.front - 0.28, 0.32, 0.045, 0.32);
  atlas(M.labels, tx, 0.48, S.front - 0.123, 0.25, 0.125, tagRect(4));
  const mx = expanded ? S.cx + 0.10 : S.cx + 0.87;
  for (const dx of [-0.22, 0.22]) box(M.wood, mx + dx, 0.60, S.front - 0.55, 0.055, 0.84, 0.055);
  box(M.accent, mx, 0.82, S.front - 0.55, 0.55, 0.48, 0.06);
  atlas(M.labels, mx, 0.85, S.front - 0.514, 0.49, 0.245, tagRect(craft === 'print' ? 5 : 6));
}

export async function makeWorkshop(row, craft) {
  const expanded = row.short.includes('-b-v1');
  const { materials, textures, M } = await finishes(craft, expanded);
  const S = {
    cx: expanded ? -0.70 : 0, bodyW: row.w - (expanded ? 1.70 : 0.30),
    front: row.d / 2 - (expanded ? 0.24 : 0.287),
    back: -row.d / 2 + (expanded ? 0.135 : 0.18), wallH: expanded ? 3.83 : 3.33,
  };
  const left = S.cx - S.bodyW / 2, right = S.cx + S.bodyW / 2;
  const mid = (S.front + S.back + 0.015) / 2, depth = S.front - S.back - 0.015;
  box(M.floor, S.cx, 0.09, mid, S.bodyW, 0.18, depth);
  box(M.wall, S.cx, (S.wallH + 0.18) / 2, S.back + 0.075, S.bodyW, S.wallH - 0.18, 0.15, { res: 1.1 });
  for (const x of [left + 0.08, right - 0.08]) box(M.wall, x, (S.wallH + 0.18) / 2, mid, 0.16, S.wallH - 0.18, depth, { res: 1.1 });
  // Light inner wall faces and a tiled workshop floor remain visible in the cut-away.
  box(M.inside, S.cx, 1.58, S.back + 0.156, S.bodyW - 0.34, 2.66, 0.012);
  box(M.tile, S.cx, 0.184, mid, S.bodyW - 0.34, 0.008, depth - 0.20, { uv: 1.2 });
  for (const x of [left, S.cx, right]) box(M.trim, x, (S.wallH + 0.18) / 2, S.front - 0.07, 0.14, S.wallH - 0.18, 0.14);
  box(M.wall, S.cx, S.wallH - 0.105, S.front - 0.05, S.bodyW, 0.45, 0.15);
  for (const x of [S.cx - S.bodyW / 4, S.cx + S.bodyW / 4]) for (let i = 0; i < 3; i++) box(M.roof, x, S.wallH - 0.155 - i * 0.12, S.front + 0.03, S.bodyW / 2 - 0.25, 0.07, 0.07);
  if (expanded) {
    barrel(row, M, S);
    annex(row, M);
  } else {
    gable(row, M);
    box(M.wall, row.entrance.x, 1.53, S.front - 0.04, 1.06, 2.70, 0.18);
    for (const dx of [-0.365, 0.365]) box(M.wall, row.entrance.x + dx, 1.04, row.entrance.z - 0.16, 0.12, 1.72, 0.22);
  }
  door(row, M, expanded, craft);
  // The Korean sign remains centred over the original fascia.
  const sy = expanded ? 3.855 : 3.355, sz = row.d / 2 - 0.056;
  for (const dx of [-0.84, 0.84]) box(M.accent, S.cx + dx, sy, (sz + S.front) / 2, 0.055, 0.34, sz - S.front + 0.02);
  soft(M.accent, S.cx, sy, sz, 2.66, 0.64, 0.10, 0.025);
  atlas(M.labels, S.cx, sy, sz + 0.056, 2.56, 0.59, signRect((craft === 'print' ? 0 : 2) + (expanded ? 1 : 0)));
  for (const dx of [-0.88, 0.88]) {
    box(M.accent, S.cx + dx, sy + 0.35, sz - 0.025, 0.05, 0.18, 0.06);
    box(M.dark, S.cx + dx, sy + 0.43, row.d / 2 - 0.055, 0.18, 0.05, 0.11);
    box(M.light, S.cx + dx, sy + 0.398, row.d / 2 - 0.055, 0.14, 0.014, 0.075);
  }
  if (craft === 'print') printing(M, S, expanded);
  else jewellery(M, S, expanded);
  services(row, M, S, expanded, craft);
  return { materials, textures, bake: { strength: 0.15 } };
}
