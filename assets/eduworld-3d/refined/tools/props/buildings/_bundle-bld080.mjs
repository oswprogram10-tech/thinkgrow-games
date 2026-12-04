// Dyeing and hanji workshops. Keep the actual original shells, open bays, roofs,
// annexes, thin posts and glazing; add separate equipment and neighbourhood life.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { source } from './_bundle-bld080-source.mjs';
import { workshopTextures } from './_bundle-bld080-art.mjs';

const linear = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const rgba = (c, k = 1) => [...c.map(v => linear(v) * k), 1];
const soft = (m, x, y, z, w, h, d, r = 0.025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
const F = 0.194;

function face(mat, vertices, normal) {
  const positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material: mat, positions, normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(v => [v[0], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(p); return p;
}

function beam(mat, a, b, width = 0.035) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), p = box(mat, 0, 0, 0, width, len, width);
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function image(mat, x, y, z, w, h, facing, rect = [0, 0, 1, 1]) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v]; return p;
}
const tag = (M, i, x, y, z, w, h, facing = '+z') => image(M.label, x, y, z, w, h, facing, [i % 4 / 4, Math.floor(i / 4) / 4, 0.25, 0.25]);
const pattern = (M, i, x, y, z, w, h, facing = '+z') => image(M.craft, x, y, z, w, h, facing, [i % 4 / 4, i < 4 ? 0 : 0.5, 0.25, 0.5]);

function finishes(craft, expanded) {
  const materials = [], M = {};
  const color = (name, c, k = 1) => { M[name] = materials.push({ name, color: rgba(c, k) }) - 1; };
  const dye = craft === 'dye';
  color('wall', dye ? (expanded ? P.peach : P.butter) : (expanded ? P.lilac : P.mint));
  color('annex', dye ? P.butter : P.peach);
  color('inside', P.ivory); color('trim', P.cream);
  color('roof', dye ? (expanded ? P.teal : P.navy) : (expanded ? P.navy : P.clay), expanded || !dye ? 0.82 : 1);
  color('seam', dye ? (expanded ? P.teal : P.navy) : (expanded ? P.navy : P.clay), 0.67);
  color('accent', dye ? (expanded ? P.teal : P.navy) : (expanded ? P.navy : P.clay));
  color('steel', P.steel, 0.65); color('dark', P.charcoal, 0.70); color('brass', P.brass);
  color('light', P.butter); color('white', P.white); color('leaf', P.sage, 0.7); color('leafLight', P.mint, 0.7);
  color('pot', P.clay); color('walnut', WOODS.walnut.base); color('sand', P.sand);
  for (const c of ['mint', 'sky', 'peach', 'blush', 'lilac', 'teal', 'navy', 'butter']) color(c, P[c]);
  M.glass = materials.push({ name: 'Original clean opaque green glass', color: [0.3467040658, 0.6239603758, 0.5583403707, 1] }) - 1;
  M.door = materials.push({ name: 'Entrance door at catalog position', color: rgba(dye ? (expanded ? P.teal : P.navy) : (expanded ? P.navy : P.clay)) }) - 1;
  for (const [name, texture] of [['wood', 0], ['floor', 1], ['sign', 2], ['label', 3], ['craft', 4], ['brick', 5]]) {
    M[name] = materials.push({ name, texture }) - 1;
  }
  return { materials, M };
}

function shell(row, M, expanded) {
  const { parts } = source(row), floor = parts[0], back = parts[1];
  const g = { cx: floor.center[0], cz: floor.center[2], fw: floor.size[0], fd: floor.size[2],
    left: floor.box.min[0], right: floor.box.max[0], front: parts[4].center[2],
    back: back.box.min[2], insideBack: back.box.max[2], top: expanded ? 3.83 : 3.33, panes: [] };
  // Remove only the old flat sign glyphs, inset door leaf and its inlay/knob.
  // The differently coloured roof strips partition the source roof surface;
  // keep every strip, with its original vertices and normals.
  for (const p of parts) {
    const [x, y, z] = p.center, [w, h, d] = p.size;
    const oldSign = Math.abs(x - g.cx) < 0.3 && y > 3 && z > g.front + 0.15 && (w < 1.8 || p.material === 2);
    const oldDoor = p.material === 1 && Math.abs(x - row.entrance.x) < 0.35 && y < 2 && z > row.entrance.z - 0.12;
    if (oldSign || oldDoor) continue;
    if (p.material === 2 && p.color[0] < 0.5) g.panes.push(p);
    if (p.material === 0) {
      if (Math.abs(p.color[0] - 0.57758) < 0.01) p.material = h < 0.2 ? M.sand : M.wood;
      else if (p.color[0] > 0.92) p.material = M.trim;
      else if (p.color[0] < 0.7) p.material = M.brass;
      else p.material = expanded && x > g.right - 0.15 && y < 3 ? M.annex : M.wall;
    } else if (p.material === 1) p.material = M.roof;
    else p.material = M.glass;
    // The hanji original includes one small tool block, kept in place on the
    // finished floor rather than partly intersecting the structural slab.
    if (h > 0.3 && h < 0.33 && w < 0.18 && y < 0.2) transform(p, { move: [0, F, 0.125] });
    delete p.colors;
    allParts().push(p);
  }
  box(M.floor, g.cx, 0.187, g.cz, g.fw - 0.33, 0.014, g.fd - 0.18, { uv: 1.0 });
  box(M.inside, g.cx, (g.top + F) / 2, g.insideBack + 0.009, g.fw - 0.34, g.top - F, 0.014);
  for (const x of [g.left + 0.168, g.right - 0.168]) box(M.inside, x, (g.top + F) / 2, g.cz, 0.014, g.top - F, g.fd - 0.18);
  // A narrow brick skirt is part of the walls, never a surrounding pavement.
  box(M.brick, g.cx, 0.35, g.back - 0.005, g.fw, 0.34, 0.015, { uv: 1.1 });
  for (const x of [g.left - 0.004, g.right + 0.004]) box(M.brick, x, 0.35, g.cz, 0.014, 0.34, g.fd - 0.05, { uv: 1.1 });
  for (const x of [g.left, g.cx, g.right]) box(M.accent, x, 0.32, g.front, 0.142, 0.28, 0.142);
  return g;
}

function entrance(row, M, g, expanded, craft) {
  const { x, z } = row.entrance, w = expanded ? 0.42 : 0.65, h = expanded ? 1.4 : 1.6;
  const wallFront = expanded ? row.entrance.z - 0.15 : g.front + 0.12;
  const mid = (wallFront + z) / 2, depth = z - wallFront;
  for (const dx of [-w / 2 - 0.04, w / 2 + 0.04]) box(M.trim, x + dx, 0.18 + h / 2, mid, 0.08, h + 0.14, depth + 0.015);
  box(M.trim, x, h + 0.225, mid, w + 0.16, 0.09, depth + 0.015);
  box(M.door, x, 0.18 + h / 2, z - 0.03, w, h, 0.06);
  for (const dx of [-w * 0.3, 0, w * 0.3]) box(M.brass, x + dx, 0.18 + h / 2, z + 0.007, 0.018, h - 0.2, 0.014);
  for (const y of [0.89, 1.07]) box(M.steel, x + w * 0.3, y, z + 0.017, 0.025, 0.025, 0.034);
  box(M.brass, x + w * 0.3, 0.98, z + 0.035, 0.026, 0.22, 0.022);
  tag(M, 0, x - 0.025, h + 0.02, z + 0.012, w * 0.68, 0.22);
  if (!expanded) {
    const front = Math.min(z + 0.03, row.d / 2 - 0.01), sd = front - wallFront;
    box(M.sand, x, 0.045, front - sd / 2, w + 0.22, 0.09, sd);
    box(M.trim, x, 0.135, z - 0.07, w + 0.1, 0.09, 0.18);
  }
  const ay = expanded ? 1.99 : 2.19, aw = expanded ? 0.94 : 1.02;
  const canopyFront = Math.min(z + 0.025, row.d / 2 - 0.008), ad = canopyFront - wallFront;
  for (let i = 0; i < 7; i++) {
    box(i % 2 ? M.trim : M.accent, x - aw / 2 + (i + 0.5) * aw / 7, ay, wallFront + ad / 2, aw / 7 - 0.002, 0.045, ad);
    box(i % 2 ? M.trim : M.accent, x - aw / 2 + (i + 0.5) * aw / 7, ay - 0.055, canopyFront - 0.012, aw / 7 - 0.002, 0.08, 0.024);
  }
  for (const dx of [-aw * 0.37, aw * 0.37]) beam(M.brass, [x + dx, ay - 0.20, wallFront + 0.005], [x + dx, ay - 0.02, canopyFront - 0.025], 0.022);
  const lx = x + (expanded ? 0.48 : -0.44), ly = expanded ? 1.90 : 2.43;
  box(M.dark, lx, ly, wallFront + 0.028, 0.105, 0.22, 0.07);
  soft(M.light, lx, ly, wallFront + 0.075, 0.075, 0.15, 0.06, 0.018);
  box(M.dark, lx, ly + 0.12, wallFront + 0.066, 0.14, 0.035, 0.12);
  const px = x + (expanded ? -0.46 : 0.44), py = expanded ? 1.79 : 2.46;
  box(M.accent, px, py, wallFront + 0.022, 0.23, 0.23, 0.045);
  tag(M, (craft === 'dye' ? 2 : 4) + (expanded ? 1 : 0), px, py, wallFront + 0.05, 0.21, 0.21);
  const mx = expanded ? x - 0.48 : x + 0.45;
  box(M.accent, mx, 1.20, wallFront + 0.03, 0.19, 0.28, 0.06);
  box(M.trim, mx, 1.35, wallFront + 0.033, 0.21, 0.035, 0.07);
  box(M.dark, mx, 1.27, wallFront + 0.064, 0.13, 0.018, 0.01);
}

function signage(row, M, g, craft, expanded) {
  const y = expanded ? 3.855 : 3.355, z = row.d / 2 - 0.04, w = 2.62, h = 0.70;
  // The frame reaches the original front extent; its printed face is offset.
  soft(M.accent, g.cx, y, z - 0.038, w, h, 0.12, 0.025);
  const faceZ = row.d / 2 - 0.014;
  for (const dy of [-h / 2 + 0.016, h / 2 - 0.016]) box(M.brass, g.cx, y + dy, row.d / 2 - 0.009, w, 0.032, 0.018);
  for (const dx of [-w / 2 + 0.016, w / 2 - 0.016]) box(M.brass, g.cx + dx, y, row.d / 2 - 0.009, 0.032, h, 0.018);
  image(M.sign, g.cx, y, faceZ, w - 0.06, h - 0.06, '+z', [0, ((craft === 'dye' ? 0 : 2) + (expanded ? 1 : 0)) / 4, 1, 0.25]);
  for (const dx of [-0.91, 0.91]) {
    box(M.accent, g.cx + dx, y - 0.04, (g.front + z) / 2, 0.055, 0.32, z - g.front);
    box(M.dark, g.cx + dx, y + 0.38, z - 0.05, 0.055, 0.16, 0.11);
    box(M.dark, g.cx + dx, y + 0.42, z - 0.02, 0.18, 0.05, 0.10);
    box(M.light, g.cx + dx, y + 0.389, z - 0.02, 0.14, 0.012, 0.07);
  }
  for (const [i, dx] of [-g.fw * 0.28, g.fw * 0.28].entries()) {
    box(M.accent, g.cx + dx, g.top - 0.10, g.front + 0.126, 0.24, 0.20, 0.064);
    tag(M, 9 + i, g.cx + dx, g.top - 0.10, g.front + 0.164, 0.21, 0.18);
  }
}

function originalPaneDetails(M, g, row) {
  // Keep the source panes flat and green. Small curtains and craft samples sit
  // within their original deep framed reveals, 5–8 mm clear of the glass.
  for (const p of g.panes) {
    const side = p.size[0] < 0.04;
    const facing = side ? (p.center[0] > row.entrance.x ? '+x' : '-x') : '-z';
    const w = side ? p.size[2] : p.size[0], h = p.size[1], y = p.center[1];
    const x = side ? (facing === '+x' ? p.box.max[0] + 0.005 : p.box.min[0] - 0.005) : p.center[0];
    const z = side ? p.center[2] : p.box.min[2] - 0.005, start = allParts().length;
    for (const dx of [-w * 0.39, w * 0.39]) decal(M.inside, dx, y + 0.01, 0, w * 0.10, h * 0.91, '+z');
    decal(M.peach, -w * 0.22, y - h * 0.28, 0.002, w * 0.21, h * 0.15, '+z');
    decal(M.lilac, w * 0.22, y - h * 0.27, 0.003, w * 0.18, h * 0.17, '+z');
    for (const part of allParts().slice(start)) transform(part, { rotY: { '+x': 90, '-x': -90, '-z': 180 }[facing], move: [x, 0, z] });
  }
}

function windowUnit(M, x, y, z, w, h, facing = '-z', items = true) {
  const start = allParts().length;
  box(M.accent, 0, y, 0.013, w + 0.10, h + 0.10, 0.026);
  box(M.glass, 0, y, 0.033, w, h, 0.014);
  for (const xx of [-w / 2 - 0.025, w / 2 + 0.025]) box(M.trim, xx, y, 0.044, 0.05, h + 0.10, 0.055);
  for (const yy of [y - h / 2 - 0.025, y + h / 2 + 0.025]) box(M.trim, 0, yy, 0.044, w, 0.05, 0.055);
  box(M.trim, 0, y, 0.054, 0.035, h, 0.035);
  box(M.trim, 0, y - h / 2 - 0.07, 0.055, w + 0.18, 0.065, 0.11);
  if (items) {
    for (const xx of [-w * 0.40, w * 0.40]) box(M.inside, xx, y, 0.046, w * 0.10, h * 0.91, 0.01);
    box(M.wood, 0, y - h * 0.34, 0.048, w * 0.86, 0.025, 0.014);
    box(M.peach, -w * 0.22, y - h * 0.24, 0.052, w * 0.15, h * 0.17, 0.015);
    box(M.lilac, w * 0.23, y - h * 0.23, 0.053, w * 0.14, h * 0.19, 0.017);
  }
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, 0, z] });
}

function plant(M, x, z, size = 1) {
  tube(M.pot, x, F + 0.13 * size, z, 0.13 * size, 0.26 * size);
  tube(M.trim, x, F + 0.25 * size, z, 0.145 * size, 0.04 * size);
  tube(M.walnut, x, F + 0.275 * size, z, 0.12 * size, 0.012 * size);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * 0.07 * size;
    box(M.leaf, xx, F + 0.4 * size, z, 0.022 * size, 0.27 * size, 0.022 * size);
    soft(i % 2 ? M.leafLight : M.leaf, xx, F + (0.51 + i * 0.035) * size, z, 0.18 * size, 0.20 * size, 0.15 * size, 0.06 * size);
  }
}

function bench(M, x, z) {
  for (const dx of [-0.40, 0.40]) {
    box(M.accent, x + dx, F + 0.21, z, 0.055, 0.42, 0.32);
    box(M.accent, x + dx, F + 0.56, z - 0.14, 0.05, 0.43, 0.05);
  }
  for (const zz of [-0.10, 0.02, 0.14]) box(M.wood, x, F + 0.44, z + zz, 1.12, 0.055, 0.095);
  for (const yy of [0.64, 0.78]) box(M.wood, x, F + yy, z - 0.14, 1.12, 0.095, 0.045);
}

function table(M, x, z, w = 1.5, d = 0.78, top = 1.04) {
  soft(M.wood, x, top - 0.045, z, w, 0.09, d, 0.024);
  for (const dx of [-w / 2 + 0.12, w / 2 - 0.12]) for (const dz of [-d / 2 + 0.10, d / 2 - 0.10])
    box(M.accent, x + dx, (F + top - 0.09) / 2, z + dz, 0.065, top - 0.09 - F, 0.065);
  box(M.wood, x, 0.38, z, w - 0.15, 0.045, d - 0.13);
  return top;
}

function stool(M, x, z) {
  tube(M.wood, x, F + 0.43, z, 0.19, 0.06, 'y', 10);
  for (const dx of [-0.11, 0.11]) for (const dz of [-0.09, 0.09]) box(M.accent, x + dx, F + 0.20, z + dz, 0.045, 0.40, 0.045);
}

function shelf(M, x, z, w = 1.55) {
  for (const dx of [-w / 2, w / 2]) box(M.accent, x + dx, F + 0.93, z, 0.055, 1.86, 0.34);
  for (const y of [0.25, 0.82, 1.39, 1.98]) box(M.wood, x, y, z, w, 0.055, 0.38);
}

function basin(M, x, z, mat, w = 0.93, d = 0.75, top = 1.04, legs = true) {
  // Separate sides and a visible liquid/pulp surface leave the vessel open.
  const bottom = top - 0.48;
  box(M.steel, x, bottom, z, w, 0.065, d);
  for (const dx of [-w / 2 + 0.035, w / 2 - 0.035]) box(M.steel, x + dx, (bottom + top) / 2, z, 0.07, top - bottom, d);
  for (const dz of [-d / 2 + 0.035, d / 2 - 0.035]) box(M.steel, x, (bottom + top) / 2, z + dz, w - 0.14, top - bottom, 0.07);
  box(mat, x, top - 0.075, z, w - 0.15, 0.016, d - 0.15);
  if (legs) for (const dx of [-w * 0.33, w * 0.33]) for (const dz of [-d * 0.3, d * 0.3]) box(M.accent, x + dx, (F + bottom - 0.033) / 2, z + dz, 0.06, bottom - 0.033 - F, 0.06);
  return top;
}

function dyeInterior(M, g, expanded) {
  const left = g.cx - g.fw * 0.24, right = g.cx + g.fw * 0.24, z = g.front - 1.23;
  // Two dye baths, each visibly open, with a separate paddle and wrung cloth.
  for (const [i, xx] of [left - 0.48, left + 0.53].entries()) {
    const zz = z - i * 0.08;
    basin(M, xx, zz, i ? M.pot : M.navy, 0.86, 0.78);
    beam(M.wood, [xx - 0.16, 0.86, zz], [xx + 0.19, 1.49, zz - 0.08], 0.04);
    box(M.wood, xx - 0.16, 0.91, zz, 0.17, 0.22, 0.035);
    box(i ? M.peach : M.sky, xx + 0.23, 1.0, zz + 0.35, 0.22, 0.12, 0.035);
  }
  // A light, freestanding drying rack fits within the second open bay.
  const rz = z - 0.25, rackW = expanded ? 1.9 : 1.65;
  for (const dx of [-rackW / 2, rackW / 2]) {
    box(M.wood, right + dx, (F + 2.30) / 2, rz, 0.065, 2.30 - F, 0.065);
    box(M.wood, right + dx, F + 0.04, rz, 0.10, 0.08, 0.76);
    beam(M.wood, [right + dx, F + 0.10, rz + 0.30], [right + dx, 1.10, rz], 0.035);
  }
  box(M.wood, right, 2.28, rz, rackW + 0.12, 0.065, 0.065);
  for (let i = 0; i < 3; i++) {
    const xx = right + (i - 1) * rackW * 0.30, c = [M.navy, M.teal, M.peach][i], h = 0.85 + (i % 2) * 0.17;
    box(c, xx, 2.21 - h / 2, rz + 0.028, rackW * 0.245, h, 0.022);
    pattern(M, i, xx, 2.21 - h / 2, rz + 0.044, rackW * 0.245 - 0.02, h - 0.03);
    for (const dx of [-0.10, 0.10]) box(M.brass, xx + dx, 2.225, rz + 0.04, 0.028, 0.075, 0.025);
  }
  // Low folding table keeps the open frontage readable beneath the hanging cloth.
  table(M, right, z + 0.30, 1.60, 0.67, 0.86);
  for (let i = 0; i < 3; i++) {
    const xx = right - 0.43 + i * 0.43, yy = 0.8825;
    box([M.sky, M.peach, M.mint][i], xx, yy, z + 0.26, 0.39, 0.045, 0.42);
    pattern(M, i, xx, yy + 0.026, z + 0.26, 0.36, 0.39, 'up');
  }
  const sz = g.insideBack + 0.23;
  shelf(M, g.cx - 0.05, sz, 1.70);
  const colors = [M.navy, M.butter, M.pot, M.teal, M.lilac, M.peach];
  for (let i = 0; i < 6; i++) {
    const xx = g.cx - 0.62 + i % 3 * 0.58, yy = 0.85 + Math.floor(i / 3) * 0.57;
    tube(colors[i], xx, yy + 0.12, sz, 0.11, 0.24);
    tube(M.trim, xx, yy + 0.255, sz, 0.115, 0.035);
    box(M.inside, xx, yy + 0.12, sz + 0.112, 0.12, 0.09, 0.014);
  }
  tag(M, 7, g.cx + 0.05, 2.35, g.insideBack + 0.034, 1.06, 0.58);
  const sx = left, sz2 = g.insideBack + 0.39;
  const cabinetTop = 1.02 - 0.48 - 0.0325;
  box(M.accent, sx, (F + cabinetTop) / 2, sz2, 1.18, cabinetTop - F, 0.58);
  basin(M, sx, sz2, M.glass, 1.23, 0.64, 1.02, false);
  tube(M.brass, sx, 1.20, sz2 - 0.18, 0.022, 0.36);
  tube(M.brass, sx, 1.38, sz2 - 0.09, 0.022, 0.18, 'z');
  tag(M, 13, sx, 1.82, g.insideBack + 0.034, 0.48, 0.35);
  if (expanded) {
    table(M, right, g.insideBack + 0.60, 1.45, 0.63, 0.95);
    for (let i = 0; i < 3; i++) tube(colors[i + 1], right - 0.4 + i * 0.37, 1.09, g.insideBack + 0.59, 0.105, 0.28);
  }
}

function deckle(M, x, y, z, w = 0.76, d = 0.50) {
  for (const dx of [-w / 2, w / 2]) box(M.wood, x + dx, y, z, 0.045, 0.045, d + 0.045);
  for (const dz of [-d / 2, d / 2]) box(M.wood, x, y, z + dz, w, 0.045, 0.045);
  box(M.inside, x, y - 0.012, z, w - 0.045, 0.012, d - 0.045);
  for (let i = 1; i < 5; i++) box(M.sand, x - w / 2 + i * w / 5, y - 0.003, z, 0.012, 0.006, d - 0.05);
}

function hanjiInterior(M, g, expanded) {
  const left = g.cx - g.fw * 0.24, right = g.cx + g.fw * 0.24, z = g.front - 1.2;
  // Open pulp vat, with the wooden deckle resting across the vat's rim.
  basin(M, left, z, M.inside, 1.62, 0.95, 1.0);
  deckle(M, left - 0.12, 1.025, z - 0.03, 0.90, 0.62);
  beam(M.wood, [left + 0.55, 0.88, z + 0.05], [left + 0.62, 1.43, z - 0.14], 0.035);
  table(M, right, z, 1.58, 0.82, 1.04);
  // Small hand screw press: two posts, upper crosshead, moving platen and handle.
  const px = right + 0.33;
  for (const dx of [-0.29, 0.29]) box(M.wood, px + dx, 1.43, z - 0.12, 0.075, 0.78, 0.085);
  box(M.wood, px, 1.80, z - 0.12, 0.75, 0.10, 0.16);
  box(M.wood, px, 1.12, z - 0.12, 0.74, 0.10, 0.50);
  for (let i = 0; i < 3; i++) box(M.inside, px, 1.20 + i * 0.028, z - 0.12, 0.55, 0.023, 0.39);
  box(M.wood, px, 1.33, z - 0.12, 0.65, 0.075, 0.43);
  tube(M.brass, px, 1.63, z - 0.12, 0.035, 0.53);
  tube(M.walnut, px, 1.91, z - 0.12, 0.026, 0.48, 'x');
  for (const dx of [-0.23, 0.23]) tube(M.brass, px + dx, 1.91, z - 0.12, 0.045, 0.07, 'x');
  box(M.peach, right - 0.45, 1.06, z + 0.08, 0.43, 0.035, 0.48);
  pattern(M, 5, right - 0.45, 1.08, z + 0.08, 0.41, 0.46, 'up');
  stool(M, right - 0.45, z + 0.64);
  // A drying cabinet shows each sheet and each shelf as a separate thin part.
  const sx = left, sz = g.insideBack + 0.35, sw = 1.48;
  for (const dx of [-sw / 2, sw / 2]) box(M.wood, sx + dx, F + 0.91, sz, 0.065, 1.82, 0.55);
  for (let i = 0; i < 6; i++) {
    const yy = 0.37 + i * 0.29;
    box(M.wood, sx, yy, sz, sw, 0.045, 0.56);
    box([M.inside, M.peach, M.sky][i % 3], sx, yy + 0.031, sz, sw - 0.14, 0.016, 0.47);
  }
  tag(M, 14, sx, 2.20, g.insideBack + 0.034, 0.64, 0.32);
  // Two framed hanji works hang directly against the rear interior wall.
  for (let i = 0; i < 2; i++) {
    const xx = right + (i - 0.5) * 0.75;
    box(M.wood, xx, 2.14, g.insideBack + 0.036, 0.63, 0.95, 0.06);
    pattern(M, 4 + i, xx, 2.14, g.insideBack + 0.073, 0.54, 0.86);
  }
  // Preserve and refine the original small rear-floor tool box.
  const tx = g.cx - g.fw * 0.34, tz = g.back + 0.260;
  box(M.brass, tx, F + 0.30, tz + 0.11, 0.11, 0.025, 0.018);
  if (expanded) {
    table(M, g.cx, g.insideBack + 0.60, 1.18, 0.62, 0.88);
    for (let i = 0; i < 4; i++) box([M.peach, M.sky, M.lilac, M.butter][i], g.cx, 0.91 + i * 0.055, g.insideBack + 0.60, 0.86 - i * 0.08, 0.05, 0.45);
  }
}

function services(row, M, g, expanded, craft) {
  // Pipes and brackets sit behind the existing eaves, inside the catalog box.
  for (const x of [g.left + 0.12, g.right - 0.12]) {
    const z = g.back - 0.045, top = g.top - 0.04;
    tube(M.seam, x, (top + 0.20) / 2, z, 0.032, top - 0.20);
    for (const y of [0.55, 1.64, 2.78]) box(M.steel, x, y, g.back - 0.021, 0.10, 0.035, 0.065);
    tube(M.seam, x, 0.22, g.back - 0.065, 0.032, 0.12, 'z');
    tube(M.seam, x, top - 0.01, g.back - 0.045, 0.032, 0.13, 'z');
  }
  for (const dx of [-g.fw * 0.26, g.fw * 0.26]) windowUnit(M, g.cx + dx, 1.95, g.back - 0.004, 0.96, 0.84);
  const sx = expanded ? -1 : 1, wallX = sx > 0 ? g.right : g.left, az = g.back + 0.78, dep = 0.12;
  box(M.trim, wallX + sx * dep / 2, 2.34, az, dep, 0.46, 0.70);
  tube(M.dark, wallX + sx * (dep + 0.006), 2.34, az - 0.11, 0.155, 0.009, 'x', 10);
  for (const yy of [-0.10, 0, 0.10]) box(M.steel, wallX + sx * (dep + 0.013), 2.34 + yy, az - 0.11, 0.012, 0.013, 0.29);
  for (const zz of [-0.23, 0.23]) box(M.steel, wallX + sx * dep / 2, 2.08, az + zz, dep + 0.005, 0.055, 0.045);
  box(M.trim, wallX + sx * 0.025, 1.69, az + 0.30, 0.04, 0.80, 0.035);
  windowUnit(M, wallX + sx * 0.003, 1.68, g.cz + 0.34, 0.87, 0.80, sx > 0 ? '+x' : '-x');
  if (expanded) {
    const x = row.entrance.x, z = g.cz - 0.60, floor = 2.51;
    tube(M.steel, x, floor + 0.27, z, 0.255, 0.54, 'y', 10);
    for (const y of [floor + 0.08, floor + 0.43]) tube(M.trim, x, y, z, 0.265, 0.032, 'y', 10);
    tube(M.seam, x, floor + 0.57, z, 0.28, 0.06, 'y', 10);
    tube(M.seam, x + 0.31, floor + 0.28, z, 0.026, 0.56);
    tube(M.seam, x + 0.16, floor + 0.56, z, 0.026, 0.30, 'x');
  } else {
    const z = g.cz - (row.d - 0.182) * 0.32, roofY = 4.13 - 0.8 * 0.64;
    tube(M.steel, g.cx + g.fw * 0.30, roofY + 0.13, z, 0.11, 0.30);
    tube(M.seam, g.cx + g.fw * 0.30, roofY + 0.30, z, 0.16, 0.055);
  }
  // Roof seams stand clear of the retained planes and stay below the old apex.
  if (!expanded) {
    const rd = row.d - 0.182, angle = Math.atan2(0.8, rd / 2) * 180 / Math.PI;
    for (let x = -row.w / 2 + 0.48; x < row.w / 2 - 0.25; x += 0.72) for (const s of [-1, 1]) {
      const y = 3.738, z = g.cz + s * rd / 4;
      const p = box(M.seam, x, y, z, 0.018, 0.014, Math.hypot(rd / 2, 0.8) - 0.08);
      transform(p, { rotX: s * angle, about: [x, y, z] });
    }
  } else {
    const rw = g.fw + 0.30;
    for (const t of [-0.75, -0.38, 0.38, 0.75]) {
      const a = Math.acos(t), step = Math.PI / 16, lo = Math.floor(a / step) * step, hi = lo + step;
      const x0 = Math.cos(lo), x1 = Math.cos(hi), y = 3.83 + 0.9 * (Math.sin(lo) + (Math.sin(hi) - Math.sin(lo)) * (t - x0) / (x1 - x0));
      box(M.seam, g.cx + t * rw / 2, y + 0.008, g.cz, 0.018, 0.014, row.d - 0.14);
    }
  }
  // Pendant lights hang from a real cross beam tied into both side walls.
  const ly = g.top - 0.30, lz = g.cz + 0.15;
  box(M.wood, g.cx, g.top - 0.09, lz, g.fw - 0.28, 0.10, 0.10);
  for (const dx of [-g.fw * 0.23, g.fw * 0.23]) {
    box(M.steel, g.cx + dx, ly, lz, 0.90, 0.055, 0.15);
    box(M.light, g.cx + dx, ly - 0.034, lz, 0.81, 0.012, 0.105);
    for (const xx of [-0.30, 0.30]) box(M.steel, g.cx + dx + xx, ly + 0.10, lz, 0.018, 0.20, 0.018);
  }
  tag(M, craft === 'dye' ? 7 : 8, g.cx, 2.72, g.back - 0.028, 0.72, 0.42, '-z');
}

function street(M, g, craft, expanded) {
  const z = g.front - 0.34;
  plant(M, g.left + (expanded ? 0.34 : 1.26), z, 0.80);
  plant(M, g.right - 0.28, z - 0.04, 0.76);
  bench(M, g.right - 0.95, g.front - 0.30);
  const bx = g.cx + 0.26, bz = g.front - 0.28;
  soft(M.accent, bx, F + 0.25, bz, 0.28, 0.50, 0.29);
  box(M.trim, bx, F + 0.515, bz, 0.30, 0.03, 0.31);
  tag(M, 6, bx, F + 0.28, bz + 0.151, 0.22, 0.21);
  const ix = g.cx - 0.41, iz = g.front - 0.28;
  for (const dx of [-0.22, 0.22]) {
    beam(M.wood, [ix + dx, F, iz - 0.16], [ix + dx, 1.17, iz + 0.02], 0.045);
    beam(M.wood, [ix + dx, F, iz + 0.16], [ix + dx, 1.17, iz + 0.02], 0.045);
  }
  box(M.accent, ix, 0.91, iz + 0.08, 0.53, 0.56, 0.06);
  tag(M, 1, ix, 0.91, iz + 0.116, 0.47, 0.49);
}

export async function makeWorkshop(row, craft) {
  const expanded = /-b-v1$/.test(row.short || row.id || '') || row.name.includes('확장');
  const { materials, M } = finishes(craft, expanded), g = shell(row, M, expanded);
  entrance(row, M, g, expanded, craft);
  signage(row, M, g, craft, expanded);
  originalPaneDetails(M, g, row);
  if (craft === 'dye') dyeInterior(M, g, expanded); else hanjiInterior(M, g, expanded);
  services(row, M, g, expanded, craft);
  street(M, g, craft, expanded);
  return { materials, textures: await workshopTextures(), bake: { strength: 0.15 } };
}
