// bld087: original crew blocks, hipped side lean-to, transverse gable shed,
// and elliptical barrel shed with its low office. No temporary source assets.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld087-art.mjs';

const M = { wall: 0, trim: 1, roof: 2, enamel: 3, floor: 4, steel: 5, dark: 6, yellow: 7, glass: 8, wood: 9, sign: 10, label: 11, brick: 12, inside: 13, leaf: 14, clay: 15, light: 16, paper: 17 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const cheap = { res: 5, seg: 1 };

function bounds(positions) {
  return { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) };
}

function surface(material, vertices, normal) {
  const positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions, normals: vertices.flatMap(() => normal), uvs: vertices.flatMap(v => [v[0] + v[2], v[1] + v[2]]), indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

function beam(mat, a, b, thickness = 0.035) {
  const c = a.map((v, k) => (v + b[k]) / 2), delta = b.map((v, k) => v - a[k]), len = Math.hypot(...delta);
  const p = box(mat, ...c, thickness, len, thickness);
  return transform(p, { rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, rotX: Math.atan2(delta[2], Math.hypot(delta[0], delta[1])) * 180 / Math.PI, about: c });
}

function mount(x, y, z, facing = '+z') {
  const n = facing === '+z' ? [0, 0, 1] : facing === '-z' ? [0, 0, -1] : facing === '+x' ? [1, 0, 0] : [-1, 0, 0];
  const right = [n[2], 0, -n[0]], alongX = !!n[2];
  const point = (u, v, depth) => [x + right[0] * u + n[0] * depth, y + v, z + right[2] * u + n[2] * depth];
  return {
    point,
    put: (mat, u, v, depth, w, h, d) => box(mat, ...point(u, v, depth), alongX ? w : d, h, alongX ? d : w),
    label: (id, u, v, depth, w, h) => panel(id, ...point(u, v, depth), w, h, facing),
  };
}

function panel(id, x, y, z, w, h, face = '+z') {
  const p = decal(M.label, x, y, z, w, h, face);
  p.uvs = p.uvs.map((v, i) => (v + (i % 2 ? Math.floor(id / 4) : id % 4)) / 4);
  return p;
}

function signboard(id, x, y, wallZ, faceZ, w, h) {
  for (const dx of [-w * 0.32, w * 0.32]) box(M.steel, x + dx, y, (wallZ + faceZ - 0.065) / 2, 0.065, 0.2, faceZ - 0.065 - wallZ + 0.016);
  roundedBox(M.enamel, x, y, faceZ - 0.035, w, h, 0.07, 0.025, cheap);
  for (const yy of [y - h / 2 + 0.01, y + h / 2 - 0.01]) box(M.trim, x, yy, faceZ - 0.003, w - 0.05, 0.02, 0.012);
  const p = decal(M.sign, x, y, faceZ + 0.003, w - 0.045, h - 0.04, '+z');
  p.uvs = p.uvs.map((v, i) => i % 2 ? (v + id) / 4 : v);
}

function windowFrame(x, y, z, w, h, facing = '+z', things = true, projection = 1) {
  const wall = mount(x, y, z, facing);
  const q = { put: (mat, u, v, n, a, b, d) => wall.put(mat, u, v, n * projection, a, b, d * projection) };
  q.put(M.dark, 0, 0, 0.012, w + 0.09, h + 0.09, 0.024);
  // Untextured, flat opaque glazing in the original green tint.
  q.put(M.glass, 0, 0, 0.035, w, h, 0.024);
  for (const u of [-w / 2 - 0.028, w / 2 + 0.028]) q.put(M.trim, u, 0, 0.06, 0.065, h + 0.13, 0.075);
  for (const v of [-h / 2 - 0.028, h / 2 + 0.028]) q.put(M.trim, 0, v, 0.06, w + 0.13, 0.065, 0.075);
  q.put(M.trim, 0, 0, 0.073, 0.032, h, 0.028);
  q.put(M.trim, 0, -h / 2 - 0.08, 0.075, w + 0.22, 0.05, 0.15);
  if (things) {
    q.put(M.inside, -w * 0.35, 0.005, 0.052, w * 0.12, h * 0.86, 0.008);
    q.put(M.clay, w * 0.25, -h * 0.34, 0.055, w * 0.13, h * 0.13, 0.014);
    q.put(M.leaf, w * 0.25, -h * 0.16, 0.056, w * 0.21, h * 0.23, 0.016);
  }
}

function windowHood(x, y, z, w, facing = '+z', depth = 0.17) {
  const q = mount(x, y, z, facing), strip = w / 6;
  q.put(M.enamel, 0, -0.006, depth / 2, w, 0.05, depth);
  for (let i = 0; i < 6; i++) q.put(i % 2 ? M.trim : M.enamel, -w / 2 + (i + 0.5) * strip, 0.025, depth / 2, strip - 0.004, 0.012, depth);
  q.put(M.enamel, 0, -0.038, depth - 0.015, w, 0.035, 0.03);
}

function door({ x, z, wallZ, w = 0.72, h = 1.4, base = 0.18, back = false, label = 4, stepFront, canopy = true, canopyLift = 0.2 }) {
  const facing = back ? '-z' : '+z', sign = back ? -1 : 1, q = mount(x, 0, z, facing), reveal = Math.abs(z - wallZ);
  q.put(M.dark, 0, base + h / 2, -(reveal + 0.05) / 2, w + 0.15, h + 0.1, Math.max(0.035, reveal - 0.04));
  // The door leaf's exterior plane is exactly the catalog entrance z.
  q.put(M.enamel, 0, base + h / 2, -0.03, w, h, 0.06);
  for (const u of [-w / 2 - 0.04, w / 2 + 0.04]) q.put(M.trim, u, base + h / 2, 0.004, 0.08, h + 0.14, 0.08);
  q.put(M.trim, 0, base + h + 0.035, 0.004, w + 0.16, 0.07, 0.08);
  q.put(M.glass, 0, base + h - 0.29, 0.007, w - 0.16, 0.35, 0.014);
  q.put(M.trim, 0, base + h - 0.49, 0.015, w - 0.12, 0.035, 0.026);
  for (const u of [-w * 0.3, 0, w * 0.3]) q.put(M.yellow, u, base + 0.38, 0.007, 0.018, 0.48, 0.014);
  q.put(M.steel, w * 0.3, base + h * 0.48, 0.025, 0.04, 0.18, 0.04);
  for (const y of [base + 0.21, base + h - 0.2]) q.put(M.steel, -w / 2 + 0.015, y, 0.016, 0.04, 0.085, 0.032);
  q.put(M.steel, -w * 0.19, base + h + 0.006, 0.026, 0.18, 0.035, 0.04);
  q.label(label, 0, base + h - 0.28, 0.018, Math.min(0.3, w - 0.13), 0.18);
  const front = stepFront ?? z + sign * 0.18, inner = wallZ - sign * 0.035;
  box(M.floor, x, base / 2, (front - sign * 0.1 + inner) / 2, w + 0.24, base, Math.abs(front - sign * 0.1 - inner));
  box(M.floor, x, 0.04, front - sign * 0.1, w + 0.32, 0.08, 0.2);
  q.put(M.trim, 0, base - 0.015, -0.035, w + 0.12, 0.03, 0.14);
  if (canopy) {
    const projection = Math.min(0.22, reveal + 0.04), cz = wallZ + sign * projection / 2;
    box(M.enamel, x, base + h + canopyLift, cz, w + 0.4, 0.065, projection);
    for (let i = 0; i < 6; i++) box(i % 2 ? M.trim : M.enamel, x - (w + 0.4) / 2 + (i + 0.5) * (w + 0.4) / 6, base + h + canopyLift + 0.039, cz, (w + 0.4) / 6 - 0.004, 0.013, projection);
    for (const dx of [-w * 0.5, w * 0.5]) beam(M.steel, [x + dx, base + h + 0.015, wallZ], [x + dx, base + h + canopyLift - 0.035, wallZ + sign * projection * 0.8], 0.025);
  }
  const lamp = mount(x - w / 2 - 0.23, base + h - 0.03, wallZ, facing);
  lamp.put(M.enamel, 0, 0, 0.047, 0.13, 0.23, 0.094);
  lamp.put(M.light, 0, 0, 0.103, 0.09, 0.15, 0.022);
}

function ac(x, y, z, facing = '-z', maxDepth = 0.235) {
  const q = mount(x, y, z, facing), depth = maxDepth - 0.045;
  for (const u of [-0.26, 0.26]) q.put(M.steel, u, -0.255, maxDepth / 2, 0.05, 0.07, maxDepth);
  q.put(M.trim, 0, 0, 0.035 + depth / 2, 0.74, 0.45, depth);
  const p = q.point(-0.14, 0, maxDepth - 0.006);
  cylinder(M.dark, ...p, 0.148, 0.012, { axis: facing.endsWith('z') ? 'z' : 'x', seg: 12, res: 2 });
  for (const v of [-0.09, -0.03, 0.03, 0.09]) q.put(M.steel, -0.14, v, maxDepth + 0.004, 0.27, 0.014, 0.012);
  for (const v of [-0.1, 0, 0.1]) q.put(M.steel, 0.23, v, maxDepth - 0.003, 0.15, 0.02, 0.015);
  q.put(M.trim, 0.43, -0.12, 0.025, 0.045, 0.55, 0.045);
}

function downpipe(x, z, top, facing = '+z', projection = 0.15) {
  const q = mount(x, 0, z, facing), p = q.point(0, 0, 0.055);
  cylinder(M.steel, p[0], (top + 0.18) / 2, p[2], 0.032, top - 0.18, { seg: 8, res: 6 });
  for (const y of [0.45, top * 0.59, top - 0.15]) q.put(M.trim, 0, y, 0.04, 0.11, 0.045, 0.08);
  q.put(M.steel, 0, 0.16, projection - 0.06, 0.065, 0.08, 0.12);
}

function bench(x, z, width = 1.15, base = 0) {
  for (const dz of [-0.1, 0, 0.1]) box(M.wood, x, base + 0.49, z + dz, width, 0.055, 0.084, { uv: 1.2 });
  for (const y of [base + 0.71, base + 0.88]) box(M.wood, x, y, z - 0.13, width, 0.115, 0.04, { uv: 1.2 });
  for (const dx of [-width * 0.37, width * 0.37]) {
    box(M.enamel, x + dx, base + 0.24, z, 0.055, 0.48, 0.23);
    box(M.enamel, x + dx, base + 0.69, z - 0.13, 0.04, 0.42, 0.04);
  }
}

function pot(x, z, radius = 0.16, base = 0) {
  cylinder(M.clay, x, base + 0.135, z, radius, 0.27, { seg: 8, res: 2 });
  cylinder(M.trim, x, base + 0.26, z, radius + 0.015, 0.045, { seg: 8, res: 2 });
  for (const [dx, dz, dy] of [[-0.06, 0, 0.34], [0.05, 0.02, 0.39], [0, -0.015, 0.52]]) {
    const cx = x + dx, cy = base + dy, cz = z + dz, r = radius * 0.7;
    const ring = [[cx - r, cy, cz], [cx, cy, cz + r], [cx + r, cy, cz], [cx, cy, cz - r]];
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
      const vertices = s > 0 ? [[cx, cy + 0.16, cz], ring[(i + 1) % 4], ring[i]] : [[cx, cy - 0.09, cz], ring[i], ring[(i + 1) % 4]];
      const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((n, k) => n - vertices[0][k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
      surface(M.leaf, vertices, n.map(c => c / len));
    }
  }
}

function bin(x, z, base = 0) {
  box(M.enamel, x, base + 0.3, z, 0.3, 0.6, 0.27);
  box(M.trim, x, base + 0.61, z, 0.33, 0.045, 0.3);
  box(M.dark, x, base + 0.5, z + 0.141, 0.17, 0.06, 0.016);
  panel(12, x, base + 0.26, z + 0.143, 0.17, 0.19);
}

function materials(big, crew) {
  return [
    { name: 'Flat clear painted render', color: rgb(big ? (crew ? PALETTE.peach : PALETTE.mint) : PALETTE.butter) },
    { name: 'Ivory frames and original columns', color: rgb(PALETTE.ivory) },
    { name: 'Original slate blue roof', color: [0.12214, 0.17789, 0.20156, 1] },
    { name: 'Railway enamel', color: rgb(big ? PALETTE.clay : PALETTE.teal, big ? 0.68 : 0.58) },
    { name: 'Concrete floors and entry steps', texture: 4 },
    { name: 'Matte steel fittings', color: rgb(PALETTE.steel, 0.64) },
    { name: 'Rail web and recesses', color: rgb(PALETTE.charcoal, 0.6) },
    { name: 'Safety ochre', color: rgb(PALETTE.butter, 0.84) },
    { name: 'Original clean opaque green glass', color: [0.3473, 0.624, 0.558, 1] },
    { name: 'Oak benches and worktops', texture: 2 },
    { name: 'Shared Korean railway signs', texture: 0 },
    { name: 'Shared numbers and safety labels', texture: 1 },
    { name: 'Brick plinth facing', texture: 3 },
    { name: 'Light room lining and curtains', color: rgb(PALETTE.cream) },
    { name: 'Plant foliage', color: rgb(PALETTE.sage, 0.61) },
    { name: 'Terracotta pots and tool cases', color: rgb(PALETTE.clay) },
    { name: 'Warm lamp lenses', color: rgb(PALETTE.butter) },
    { name: 'Paper schedules', color: rgb(PALETTE.white) },
  ];
}

function roofVent(x, z, deckY, top) {
  const h = top - deckY;
  box(M.dark, x, deckY + h / 2, z, 0.8, h - 0.025, 0.5);
  for (const dx of [-0.42, 0.42]) box(M.trim, x + dx, deckY + h / 2, z, 0.06, h, 0.585);
  box(M.trim, x, deckY + 0.025, z, 0.9, 0.05, 0.585);
  box(M.trim, x, top - 0.03, z, 0.9, 0.06, 0.585);
  box(M.trim, x, deckY + h / 2, z - 0.264, 0.79, h - 0.1, 0.055);
  for (let i = 1; i <= 3; i++) box(M.steel, x, deckY + 0.04 + i * (h - 0.1) / 4, z + 0.273, 0.77, 0.034, 0.045);
}

function hipLeanTo(x, z, w, d, eave = 1.68, ridge = 2.38) {
  const l = x - w / 2, r = x + w / 2, b = z - d / 2, f = z + d / 2, rl = x - w / 4, rr = x + w / 4;
  const side = (vertices) => {
    const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((n, k) => n - vertices[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
    surface(M.roof, vertices, n.map(c => c / len));
  };
  side([[l, eave, f], [r, eave, f], [rr, ridge, z], [rl, ridge, z]]);
  side([[r, eave, b], [l, eave, b], [rl, ridge, z], [rr, ridge, z]]);
  side([[r, eave, f], [r, eave, b], [rr, ridge, z]]);
  side([[l, eave, b], [l, eave, f], [rl, ridge, z]]);
  for (const zz of [b, f]) box(M.roof, x, eave, zz, w, 0.12, 0.1);
  for (const xx of [l, r]) box(M.roof, xx, eave, z, 0.1, 0.12, d);
}

export async function makeCrew(row) {
  const { w: W, d: D, h: H, entrance: e } = row, big = row.short.includes('-b-');
  const cx = e.x, cz = -0.095, mw = 2 * (cx + W / 2 - 0.25), md = D - 0.69;
  const top = H - 0.57, l = cx - mw / 2, r = cx + mw / 2, b = cz - md / 2, f = cz + md / 2;
  box(M.floor, cx, 0.09, cz, mw + 0.15, 0.18, md + 0.15, { uv: 2.4 });
  box(M.wall, cx, (top + 0.18) / 2, cz, mw, top - 0.18, md);
  for (const zz of [b - 0.008, f + 0.008]) box(M.brick, cx, 0.35, zz, mw, 0.34, 0.016, { uv: 1.8 });
  for (const xx of [l - 0.008, r + 0.008]) box(M.brick, xx, 0.35, cz, 0.016, 0.34, md, { uv: 1.8 });
  box(M.roof, cx, top + 0.065, cz, mw + 0.4, 0.13, md + 0.4);
  for (const xx of [l - 0.2, r + 0.2]) box(M.wall, xx, top + 0.14, cz, 0.1, 0.28, md + 0.4);
  for (const zz of [b - 0.2, f + 0.2]) box(M.wall, cx, top + 0.14, zz, mw + 0.4, 0.28, 0.1);
  for (const xx of [l - 0.2, r + 0.2]) box(M.trim, xx, top + 0.265, cz, 0.1, 0.03, md + 0.5);
  for (const zz of [b - 0.2, f + 0.2]) box(M.trim, cx, top + 0.265, zz, mw + 0.4, 0.03, 0.1);
  for (const xx of [l + 0.04, r - 0.04]) for (const zz of [b - 0.018, f + 0.018]) box(M.trim, xx, (top + 0.52) / 2, zz, 0.08, top - 0.52, 0.036);
  roofVent(cx - mw * 0.3, cz - md * 0.2, top + 0.13, H);
  roofVent(cx + mw * 0.3, cz - md * 0.2, top + 0.13, H);
  signboard(big ? 1 : 0, cx, 2.125, f, e.z + 0.058, 2.03, 0.69);
  door({ x: e.x, z: e.z, wallZ: f, stepFront: D / 2, canopyLift: 0.14, label: big ? 5 : 4 });
  for (const xx of [cx - mw * 0.31, cx + mw * 0.31]) {
    windowFrame(xx, 1.45, f, 0.96, 0.85);
    windowHood(xx, 2.04, f, 1.08);
  }
  for (const zz of [cz - md * 0.24, cz + md * 0.25]) windowFrame(l, 1.59, zz, 0.92, 0.85, '-x');
  windowFrame(r, big ? 2.58 : 1.59, cz + md * 0.28, 0.92, big ? 0.58 : 0.85, '+x');
  windowFrame(cx + 0.55, 1.7, b, 1.15, 0.84, '-z');
  door({ x: cx - mw * 0.3, z: b - 0.06, wallZ: b, w: 0.63, h: 1.63, back: true, label: 11, stepFront: b - 0.22 });
  ac(cx + mw * 0.32, 1.05, b, '-z');
  downpipe(l + 0.17, f, top + 0.13);
  downpipe(r - 0.17, b, top + 0.13, '-z');
  panel(big ? 1 : 0, cx - 0.64, 1.4, f + 0.036, 0.28, 0.28);
  const mail = mount(cx + 0.66, 0.92, f);
  mail.put(M.enamel, 0, 0, 0.07, 0.25, 0.3, 0.14);
  mail.put(M.dark, 0, 0.07, 0.145, 0.16, 0.018, 0.016);
  bench(cx + mw * 0.3, f + 0.23, 1.12);
  pot(cx - mw * 0.3, f + 0.23, 0.15);
  bin(l + 0.27, f + 0.2);
  // A wall-mounted timetable with a glazed cover, beside the staff entrance.
  box(M.enamel, cx + 0.76, 1.35, f + 0.034, 0.32, 0.4, 0.068);
  panel(14, cx + 0.76, 1.35, f + 0.074, 0.26, 0.33);
  if (big) {
    const wx = 1.87376, wz = cz - md * 0.2, ww = 2.14144, wd = 1.78095;
    box(M.floor, wx, 0.09, wz, ww + 0.15, 0.18, wd + 0.15);
    box(M.wall, wx, 0.93, wz, ww, 1.5, wd);
    hipLeanTo(wx, wz, 2 * (W / 2 - 0.05 - wx), wd + 0.4);
    windowFrame(wx + ww / 2, 0.94, wz, 0.74, 0.61, '+x');
    windowFrame(wx + 0.56, 0.94, wz + wd / 2, 0.44, 0.6, '+z', false);
    downpipe(wx + ww / 2 - 0.12, wz - wd / 2, 1.68, '-z');
  }
  return { materials: materials(big, true), textures: await bundleTextures(), bake: { strength: 0.15 } };
}

function gableRoof(W, D, H) {
  const zb = -D / 2 + 0.045, zf = D / 2 - 0.137, cz = -0.046, eave = 3.33, ridge = 4.13;
  const slope = (ridge - eave) / (zf - cz), ny = 1 / Math.hypot(1, slope), nz = slope * ny;
  surface(M.roof, [[-W / 2, eave, zf], [W / 2, eave, zf], [W / 2, ridge, cz], [-W / 2, ridge, cz]], [0, ny, nz]);
  surface(M.roof, [[W / 2, eave, zb], [-W / 2, eave, zb], [-W / 2, ridge, cz], [W / 2, ridge, cz]], [0, ny, -nz]);
  for (const s of [-1, 1]) {
    const x = s * W / 2, vertices = [[x, eave - 0.1, zb], [x, eave - 0.1, zf], [x, eave, zf], [x, ridge, cz], [x, eave, zb]];
    surface(M.roof, s < 0 ? vertices : vertices.reverse(), [s, 0, 0]);
  }
  for (const z of [zb, zf]) box(M.roof, 0, eave - 0.05, z, W, 0.1, 0.022);
  for (const z of [-D / 2 + 0.045, D / 2 - 0.137]) box(M.roof, 0, 3.28, z, W, 0.12, 0.09);
  const cy = H - Math.sqrt(3) * 0.025;
  transform(cylinder(M.roof, 0, cy, cz, 0.05, W, { axis: 'x', seg: 6, res: 20 }), { rotX: 30, about: [0, cy, cz] });
  for (let x = -W / 2 + 0.46; x < W / 2 - 0.2; x += 0.82) for (const z of [zb, zf]) beam(M.steel, [x, eave + 0.006, z], [x, ridge + 0.006, cz], 0.012);
  // Small service vent stays below the original ridge cap.
  const z = -2.0, y = ridge - (ridge - eave) * Math.abs(z - cz) / (cz - zb);
  cylinder(M.steel, -2.7, y + 0.1, z, 0.12, 0.22, { seg: 8, res: 2 });
  cylinder(M.roof, -2.7, y + 0.21, z, 0.17, 0.035, { seg: 8, res: 2 });
}

function barrelRoof(W, D, H) {
  const cx = -0.7, radius = (W - 1.4) / 2, zb = -D / 2, zf = D / 2 - 0.13, eave = H - 0.9;
  const curve = Array.from({ length: 17 }, (_, i) => [cx + radius * Math.cos(i * Math.PI / 16), eave + 0.9 * Math.sin(i * Math.PI / 16)]);
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = curve[i], [x1, y1] = curve[i + 1];
    const p = surface(M.roof, [[x0, y0, zb], [x1, y1, zb], [x1, y1, zf], [x0, y0, zf]], [0, 1, 0]);
    const n = (x, y) => { const nx = (x - cx) / radius ** 2, ny = (y - eave) / 0.9 ** 2, len = Math.hypot(nx, ny); return [nx / len, ny / len, 0]; };
    p.normals = [...n(x0, y0), ...n(x1, y1), ...n(x1, y1), ...n(x0, y0)];
    for (const [z, s] of [[zb, -1], [zf, 1]]) surface(M.trim, s > 0 ? [[cx, eave, z], [x0, y0, z], [x1, y1, z]] : [[cx, eave, z], [x1, y1, z], [x0, y0, z]], [0, 0, s]);
  }
  for (const i of [2, 4, 6, 10, 12, 14]) {
    const [x, y] = curve[i];
    box(M.steel, x, y + 0.005, (zb + zf) / 2, 0.015, 0.012, zf - zb - 0.04);
  }
  for (const x of [cx - radius + 0.04, cx + radius - 0.04]) box(M.roof, x, eave - 0.03, (zb + zf) / 2, 0.08, 0.1, zf - zb);
}

function toolBench(x, rear) {
  const z = rear + 0.4;
  box(M.enamel, x, 0.54, z, 1.36, 0.72, 0.5);
  box(M.wood, x, 0.94, z, 1.47, 0.08, 0.6, { uv: 1.2 });
  for (const dx of [-0.44, 0, 0.44]) {
    box(M.trim, x + dx, 0.55, z + 0.26, 0.39, 0.59, 0.026);
    box(M.steel, x + dx, 0.71, z + 0.284, 0.13, 0.023, 0.025);
  }
  box(M.wood, x, 1.65, rear + 0.065, 1.43, 0.9, 0.055, { uv: 1.2 });
  for (let i = 0; i < 5; i++) {
    const xx = x - 0.52 + i * 0.26;
    box(i % 2 ? M.yellow : M.steel, xx, 1.64, rear + 0.111, 0.035, 0.36, 0.032);
    box(M.steel, xx, 1.82, rear + 0.12, i % 2 ? 0.12 : 0.085, 0.055, 0.04);
  }
  box(M.dark, x - 0.34, 1.05, z, 0.36, 0.12, 0.22);
  box(M.steel, x - 0.34, 1.15, z, 0.2, 0.14, 0.12);
  box(M.clay, x + 0.36, 1.12, z, 0.28, 0.28, 0.25);
  // Two stand-offs span the small gap between the pegboard and the inner wall.
  for (const dx of [-0.48, 0.48]) box(M.enamel, x + dx, 1.65, rear, 0.055, 0.61, 0.11);
}

function shelf(x, rear) {
  const z = rear + 0.33;
  for (const dx of [-0.6, 0.6]) box(M.enamel, x + dx, 0.98, z, 0.055, 1.6, 0.47);
  for (const y of [0.22, 0.75, 1.28, 1.8]) box(M.wood, x, y, z, 1.27, 0.05, 0.5, { uv: 1.2 });
  for (let i = 0; i < 4; i++) {
    const xx = x - 0.37 + (i % 2) * 0.65, y = 0.41 + Math.floor(i / 2) * 0.53;
    box(i % 2 ? M.clay : M.yellow, xx, y, z, 0.47, 0.33, 0.37);
    box(M.trim, xx, y + 0.03, z + 0.193, 0.23, 0.08, 0.016);
  }
  panel(13, x, 1.52, z + 0.263, 0.36, 0.28);
}

function railTrolley(cx, z, big) {
  // Its four wheels rest directly on the original 44 cm gauge rails.
  for (const zz of [z - 0.32, z + 0.32]) {
    cylinder(M.steel, cx, 0.345, zz, 0.035, 0.55, { axis: 'x', seg: 8, res: 2 });
    for (const dx of [-0.22, 0.22]) cylinder(M.dark, cx + dx, 0.345, zz, 0.11, 0.055, { axis: 'x', seg: 10, res: 2 });
  }
  box(M.yellow, cx, 0.49, z, 0.9, 0.14, 0.99);
  box(M.enamel, cx - 0.15, 0.7, z - 0.03, 0.46, 0.28, 0.46);
  box(M.steel, cx - 0.15, 0.87, z - 0.03, 0.35, 0.065, 0.39);
  for (const dx of [-0.35, 0.35]) box(M.enamel, cx + dx, 0.87, z - 0.39, 0.035, 0.62, 0.035);
  box(M.enamel, cx, 1.18, z - 0.39, 0.735, 0.035, 0.035);
  box(big ? M.clay : M.trim, cx + 0.22, 0.72, z + 0.16, 0.25, 0.33, 0.27);
  panel(7, cx, 0.49, z + 0.505, 0.42, 0.11);
}

function office(W, D, e) {
  const cx = e.x, cz = -0.065, ww = 1.4, wd = 4.77848, b = cz - wd / 2, f = cz + wd / 2;
  box(M.floor, cx, 0.09, cz, ww + 0.15, 0.18, wd + 0.15);
  box(M.wall, cx, 1.28, cz, ww, 2.2, wd);
  box(M.roof, cx, 2.445, cz, 1.8, 0.13, wd + 0.4);
  for (const x of [cx - 0.9, W / 2 - 0.05]) box(M.wall, x, 2.52, cz, 0.1, 0.28, wd + 0.4);
  for (const z of [b - 0.2, f + 0.2]) box(M.wall, cx, 2.52, z, 1.8, 0.28, 0.1);
  for (const z of [cz - 1.29019, cz + 1.29019]) {
    // The original office has paired 60 x 70 cm green side panes.
    windowFrame(cx + 0.7, 1.145, z, 0.6, 0.7, '+x');
    windowHood(cx + 0.7, 1.69, z, 0.8, '+x', 0.13);
    windowFrame(cx - 0.7, 1.145, z, 0.6, 0.7, '-x', false);
  }
  for (const x of [cx - 0.35, cx + 0.35]) windowFrame(x, 1.22, b, 0.266, 0.65, '-z', false);
  door({ x: e.x, z: e.z, wallZ: f, w: 0.42, h: 1.4, label: 6, stepFront: e.z + 0.29, canopyLift: 0.14 });
  box(M.enamel, cx, 2.06, f + 0.035, 1.11, 0.36, 0.07);
  panel(6, cx, 2.06, f + 0.077, 0.93, 0.29);
  ac(cx + 0.7, 1.99, cz, '+x', 0.218);
  downpipe(cx + 0.57, b, 2.48, '-z');
  panel(3, cx - 0.49, 0.99, f + 0.04, 0.22, 0.24);
}

export async function makeShed(row) {
  const { w: W, d: D, h: H, entrance: e } = row, big = row.short.includes('-b-');
  const cx = big ? -0.7 : 0, cz = big ? -0.065 : -0.046, mw = W - (big ? 1.7 : 0.3), md = D - (big ? 0.43 : 0.482);
  const top = big ? 3.83 : 3.33, l = cx - mw / 2, r = cx + mw / 2, b = cz - md / 2, f = cz + md / 2, pitch = mw / 3;
  box(M.floor, cx, 0.09, cz, mw, 0.18, md, { uv: 2.4 });
  box(M.wall, cx, (top + 0.18) / 2, b + 0.06, mw, top - 0.18, 0.15);
  for (const x of [l + 0.08, r - 0.08]) box(M.wall, x, (top + 0.18) / 2, cz, 0.16, top - 0.18, md);
  box(M.inside, cx, (top + 0.18) / 2, b + 0.142, mw - 0.32, top - 0.18, 0.014);
  for (const x of [l + 0.168, r - 0.168]) box(M.inside, x, (top + 0.18) / 2, cz, 0.014, top - 0.18, md - 0.18);
  // Four original 14 cm columns and only the original upper fascia across the front.
  for (let i = 0; i < 4; i++) box(M.trim, l + i * pitch, (top + 0.18) / 2, f - 0.07, 0.14, top - 0.18, 0.14);
  for (let i = 0; i < 4; i++) {
    const x = l + i * pitch;
    for (const [y, mat] of [[0.29, M.yellow], [0.43, M.dark], [0.57, M.yellow]]) box(mat, x, y, f + 0.007, 0.135, 0.115, 0.014);
  }
  box(M.wall, cx, top - 0.105, f - 0.05, mw, 0.45, 0.15);
  box(M.steel, cx, top - 0.035, -0.8, mw - 0.16, 0.07, 0.09);
  for (let i = 0; i < 3; i++) {
    const x = l + (i + 0.5) * pitch;
    for (const y of [top - 0.155, top - 0.275, top - 0.395]) box(M.roof, x, y, f + 0.03, pitch - 0.25, 0.07, 0.07);
    box(M.enamel, x, top - 0.515, f + 0.047, 0.34, 0.26, 0.056);
    panel(8 + i, x, top - 0.515, f + 0.081, 0.3, 0.22);
    box(M.yellow, x, 0.2, cz, 0.06, 0.02, md - 0.35);
    panel(8 + i, x, top - 0.72, b + 0.157, 0.48, 0.38);
    box(M.steel, x, top - 0.16, -0.8, 0.035, 0.31, 0.035);
    box(M.enamel, x, top - 0.34, -0.8, 1.05, 0.07, 0.2);
    box(M.light, x, top - 0.382, -0.8, 0.93, 0.018, 0.15);
  }
  // The rails and ochre floor guides retain their original positions and gauge.
  const rails = big ? [cx - mw * 0.3, cx, cx + mw * 0.3] : [-2.328, 0, 2.328];
  for (const x of rails) {
    for (const dx of [-0.22, 0.22]) box(M.dark, x + dx, 0.2175, cz, 0.04, 0.035, md - 0.1);
    for (let i = 0; i < 5; i++) box(M.wood, x, 0.1925, b + 0.65 + i * 1.18, 0.66, 0.025, 0.11, { uv: 1 });
  }
  if (big) barrelRoof(W, D, H); else gableRoof(W, D, H);
  if (big) office(W, D, e);
  else {
    // The little personnel door occupies the original left pier, not an open bay.
    box(M.wall, e.x, 1.53, f - 0.04, 1.06, 2.7, 0.18);
    door({ x: e.x, z: e.z, wallZ: f + 0.05, w: 0.65, h: 1.6, label: 4, stepFront: D / 2, canopy: false });
    // Match the original handle's front extent exactly.
    box(M.steel, e.x + 0.195, 0.96, D / 2 - 0.006, 0.035, 0.14, 0.012);
    panel(2, e.x, 2.23, f + 0.058, 0.3, 0.3);
  }
  const signZ = big ? D / 2 - 0.003 : f + 0.192;
  signboard(big ? 3 : 2, cx, top + 0.025, f + 0.025, signZ, 2.8, 0.67);
  toolBench(cx - pitch * 0.86, b + 0.18);
  shelf(cx + pitch * 0.81, b + 0.18);
  box(M.enamel, cx, 1.64, b + 0.174, 0.78, 0.67, 0.05);
  panel(14, cx, 1.64, b + 0.206, 0.68, 0.56);
  railTrolley(big ? rails[0] : rails[1], big ? 0.7 : 0.9, big);
  // A mobile tool chest beside the third track, with a clear equipment silhouette.
  const tx = cx + pitch * 0.78, tz = 1.25;
  for (const dx of [-0.24, 0.24]) for (const dz of [-0.18, 0.18]) box(M.dark, tx + dx, 0.25, tz + dz, 0.08, 0.14, 0.08);
  box(M.enamel, tx, 0.59, tz, 0.67, 0.56, 0.5);
  box(M.steel, tx, 0.9, tz, 0.73, 0.07, 0.54);
  for (const y of [0.43, 0.61, 0.79]) {
    box(M.trim, tx, y, tz + 0.26, 0.59, 0.14, 0.018);
    box(M.steel, tx, y + 0.025, tz + 0.28, 0.22, 0.018, 0.025);
  }
  // Rear and side elevations are finished too, with real service doors.
  for (const x of [cx - pitch * 0.75, cx + pitch * 0.75]) windowFrame(x, 2.41, b - 0.015, 1.1, 0.63, '-z', false, big ? 0.8 : 1);
  door({ x: cx, z: b - 0.07, wallZ: b - 0.015, w: 0.7, h: 1.82, back: true, label: 11, stepFront: b - 0.14, canopy: false });
  if (!big) ac(cx + pitch * 0.85, 1.36, b - 0.015, '-z', 0.16);
  for (const z of [cz - md * 0.26, cz + md * 0.24]) windowFrame(l, 1.93, z, 1.05, 0.68, '-x', false);
  windowFrame(r, 2.7, cz + md * 0.27, 0.9, 0.6, '+x', false);
  downpipe(l + 0.16, b - 0.015, top, '-z', big ? 0.12 : 0.15);
  downpipe(r - 0.16, b - 0.015, top, '-z', big ? 0.12 : 0.15);
  bench(cx + pitch * 0.7, f - 0.29, 1.2, 0.18);
  pot(big ? e.x + 0.43 : l + 0.23, big ? e.z - 0.01 : f - 0.22, 0.14, big ? 0 : 0.18);
  bin(big ? e.x - 0.43 : r - 0.25, big ? e.z - 0.015 : f - 0.21, big ? 0 : 0.18);
  return { materials: materials(big, false), textures: await bundleTextures(), bake: { strength: 0.15 } };
}
