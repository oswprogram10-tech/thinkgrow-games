// Three open rail bays, the original transverse gable (A), and the original
// elliptical barrel roof with a low right office (B). All dimensions are metres.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld085-textures.mjs';

const M = { wall: 0, trim: 1, roof: 2, accent: 3, floor: 4, steel: 5, dark: 6, yellow: 7, glass: 8, wood: 9, sign: 10, labels: 11, brick: 12, inner: 13, green: 14, pot: 15, light: 16, blue: 17 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const bounds = P => ({ min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) });

function surface(material, vertices, normal) {
  const positions = vertices.flat(), uvs = vertices.flatMap(v => [v[0] + v[2], v[1] + v[2]]);
  const part = { material, positions, normals: vertices.flatMap(() => normal), uvs, indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: bounds(positions) };
  allParts().push(part);
  return part;
}

function panel(label, x, y, z, w, h, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing);
  const u = label % 4 / 4, v = Math.floor(label / 4) / 4;
  p.uvs = p.uvs.map((value, i) => value / 4 + (i % 2 ? v : u));
  return p;
}

function beam(material, a, b, thickness = 0.035) {
  const mid = a.map((v, i) => (v + b[i]) / 2), delta = b.map((v, i) => v - a[i]);
  const length = Math.hypot(...delta);
  // All detail beams lie in either xy or yz; keep square tube profiles.
  if (Math.abs(delta[2]) < 1e-8) return transform(box(material, ...mid, length, thickness, thickness), { rotZ: Math.atan2(delta[1], delta[0]) * 180 / Math.PI, about: mid });
  return transform(box(material, ...mid, thickness, thickness, length), { rotX: -Math.atan2(delta[1], delta[2]) * 180 / Math.PI, about: mid });
}

function gable(W, D, H) {
  const zb = -D / 2 + 0.045, zf = D / 2 - 0.137, cz = -0.046, eave = 3.33, ridge = 4.13;
  const slope = (ridge - eave) / (zf - cz), ny = 1 / Math.hypot(1, slope), nz = slope * ny;
  surface(M.roof, [[-W / 2, eave, zf], [W / 2, eave, zf], [W / 2, ridge, cz], [-W / 2, ridge, cz]], [0, ny, nz]);
  surface(M.roof, [[W / 2, eave, zb], [-W / 2, eave, zb], [-W / 2, ridge, cz], [W / 2, ridge, cz]], [0, ny, -nz]);
  for (const side of [-1, 1]) {
    const x = side * W / 2;
    const v = [[x, eave - 0.1, zb], [x, eave - 0.1, zf], [x, eave, zf], [x, ridge, cz], [x, eave, zb]];
    for (let i = 1; i < v.length - 1; i++) surface(M.roof, side > 0 ? [v[0], v[i + 1], v[i]] : [v[0], v[i], v[i + 1]], [side, 0, 0]);
  }
  for (const z of [zb, zf]) box(M.roof, 0, eave - 0.05, z, W, 0.1, 0.022);
  // Original hexagonal ridge cap, with the catalog's exact highest point.
  const cap = cylinder(M.roof, 0, H - Math.sqrt(3) * 0.025, cz, 0.05, W, { axis: 'x', seg: 6, res: W + 1 });
  transform(cap, { rotX: 30, about: [0, H - Math.sqrt(3) * 0.025, cz] });
  for (const z of [-D / 2 + 0.045, D / 2 - 0.137]) box(M.roof, 0, 3.28, z, W, 0.12, 0.09);
  for (let x = -W / 2 + 0.5; x < W / 2 - 0.3; x += 0.85) {
    for (const z of [zb, zf]) beam(M.steel, [x, eave + 0.006, z], [x, ridge + 0.006, cz], 0.012);
  }
}

function barrel(W, D) {
  const cx = -0.7, r = (W - 1.4) / 2, zb = -D / 2, zf = D / 2 - 0.13, eave = 3.83;
  const curve = Array.from({ length: 17 }, (_, i) => [cx + r * Math.cos(i * Math.PI / 16), eave + 0.9 * Math.sin(i * Math.PI / 16)]);
  for (let i = 0; i < 16; i++) {
    const [x0, y0] = curve[i], [x1, y1] = curve[i + 1], l = Math.hypot(y1 - y0, x1 - x0);
    const roof = surface(M.roof, [[x0, y0, zb], [x1, y1, zb], [x1, y1, zf], [x0, y0, zf]], [(y1 - y0) / l, (x0 - x1) / l, 0]);
    const smooth = (x, y) => {
      const nx = (x - cx) / (r * r), ny = (y - eave) / (0.9 * 0.9), length = Math.hypot(nx, ny);
      return [nx / length, ny / length, 0];
    };
    roof.normals = [...smooth(x0, y0), ...smooth(x1, y1), ...smooth(x1, y1), ...smooth(x0, y0)];
    for (const [z, sign] of [[zb, -1], [zf, 1]]) {
      const v = [[cx, eave, z], [x0, y0, z], [x1, y1, z]];
      surface(M.trim, sign > 0 ? v : v.reverse(), [0, 0, sign]);
    }
  }
  // Slim standing seams follow the same sixteen roof facets.
  for (const i of [2, 4, 6, 10, 12, 14]) {
    const [x, y] = curve[i];
    box(M.steel, x, y + 0.004, (zb + zf) / 2, 0.018, 0.012, zf - zb - 0.03);
  }
  for (const x of [cx - r + 0.035, cx + r - 0.035]) box(M.roof, x, eave - 0.025, (zb + zf) / 2, 0.07, 0.09, zf - zb);
}

function windowFrame(x, y, z, w, h, facing = '+x', things = false) {
  const alongX = facing.endsWith('z'), sign = facing.startsWith('-') ? -1 : 1;
  const place = (mat, u, v, n, a, b, t) => alongX ? box(mat, x + u, y + v, z + n * sign, a, b, t) : box(mat, x + n * sign, y + v, z + u, t, b, a);
  place(M.dark, 0, 0, 0.012, w + 0.09, h + 0.09, 0.028);
  // Solid, clean glass in the original opaque green tint. No reflection texture.
  place(M.glass, 0, 0, 0.035, w, h, 0.024);
  for (const u of [-w / 2 - 0.028, w / 2 + 0.028]) place(M.trim, u, 0, 0.057, 0.065, h + 0.13, 0.07);
  for (const v of [-h / 2 - 0.028, h / 2 + 0.028]) place(M.trim, 0, v, 0.057, w + 0.13, 0.065, 0.07);
  place(M.trim, 0, 0, 0.074, 0.032, h, 0.032);
  place(M.trim, 0, -h / 2 - 0.078, 0.075, w + 0.22, 0.05, 0.15);
  if (things) {
    place(M.inner, -w * 0.33, 0.02, 0.055, w * 0.12, h * 0.88, 0.014);
    place(M.pot, w * 0.23, -h * 0.35, 0.065, 0.1, 0.11, 0.025);
    place(M.green, w * 0.23, -h * 0.19, 0.065, 0.15, 0.2, 0.025);
  }
}

function door(x, z, wallZ, small, back = false) {
  const sign = back ? -1 : 1, base = back ? 0.14 : 0.18, height = small ? 1.78 : 1.88, w = small ? 0.62 : 0.65;
  const at = (mat, u, y, n, a, b, d) => box(mat, x + u, y, z + n * sign, a, b, d);
  const reveal = Math.max(0.04, Math.abs(z - wallZ));
  const revealDepth = Math.max(0.035, reveal - 0.04);
  at(M.dark, 0, base + height / 2, -0.065 - revealDepth / 2, w + 0.12, height + 0.1, revealDepth);
  at(M.accent, 0, base + height / 2, -0.035, w, height, 0.07);
  for (const u of [-w / 2 - 0.035, w / 2 + 0.035]) at(M.trim, u, base + height / 2, -0.005, 0.065, height + 0.13, 0.07);
  at(M.trim, 0, base + height + 0.04, -0.005, w + 0.14, 0.075, 0.07);
  at(M.glass, 0, base + height - 0.35, 0.009, w - 0.14, 0.43, 0.01);
  at(M.trim, 0, base + height - 0.585, 0.014, w - 0.1, 0.035, 0.02);
  for (const u of [-w * 0.25, 0, w * 0.25]) at(M.yellow, u, base + 0.43, 0.006, 0.018, 0.66, 0.012);
  at(M.steel, w * 0.28, base + 0.76, 0.028, 0.045, 0.22, 0.038);
  at(M.floor, 0, 0.06, -0.055, w + 0.24, 0.12, back ? 0.13 : 0.2);
  at(M.trim, 0, 0.15, -0.05, w + 0.14, 0.06, 0.12);
  const face = back ? '-z' : '+z';
  panel(back ? 14 : small ? 6 : 5, x, base + 1.08, z + sign * 0.013, 0.36, 0.19, face);
  // The little striped canopy attaches directly to the personnel door wall.
  const canopyD = Math.min(0.22, Math.abs(z - wallZ) + 0.04), canopyZ = wallZ + sign * canopyD / 2;
  at(M.dark, 0, base + height + 0.19, sign * (canopyZ - z), w + 0.29, 0.055, canopyD);
  for (let i = 0; i < 7; i++) box(i % 2 ? M.trim : M.accent, x - (w + 0.29) / 2 + (i + 0.5) * (w + 0.29) / 7, base + height + 0.225, canopyZ, (w + 0.29) / 7 - 0.004, 0.022, canopyD);
  at(M.dark, -w * 0.62, base + height - 0.03, -Math.abs(z - wallZ) + 0.025, 0.12, 0.2, 0.09);
  at(M.light, -w * 0.62, base + height - 0.03, -Math.abs(z - wallZ) + 0.077, 0.08, 0.13, 0.022);
}

function signboard({ cx, front, top, wash, big, D }) {
  const w = (wash ? 2.85 : 2.5) + (big ? 0.2 : 0), h = 0.62, y = top + 0.025, z = D / 2 - 0.056;
  roundedBox(M.accent, cx, y, z - 0.025, w, h, 0.06, 0.025, { seg: 1, res: 4 });
  for (const x of [cx - w / 2 + 0.025, cx + w / 2 - 0.025]) box(M.trim, x, y, D / 2 - 0.015, 0.05, h, 0.03);
  for (const by of [y - h / 2 + 0.025, y + h / 2 - 0.025]) box(M.trim, cx, by, D / 2 - 0.015, w, 0.05, 0.03);
  const p = decal(M.sign, cx, y, D / 2 - 0.006, w - 0.1, h - 0.1, '+z'), row = (wash ? 2 : 0) + (big ? 1 : 0);
  p.uvs = p.uvs.map((v, i) => i % 2 ? (v + row) / 4 : v);
  for (const x of [cx - 0.55, cx + 0.55]) box(M.steel, x, y - 0.13, (front + 0.025 + z - 0.055) / 2, 0.065, 0.22, z - 0.055 - front - 0.025);
}

function pot(x, z, size = 0.22, y = 0.18) {
  cylinder(M.pot, x, y + size * 0.55, z, size * 0.55, size * 1.1, { seg: 8, res: 1 });
  cylinder(M.trim, x, y + size * 1.05, z, size * 0.59, 0.05, { seg: 8, res: 1 });
  box(M.dark, x, y + size * 1.1, z, size * 0.7, 0.015, size * 0.7);
  // Eight small leaf facets per shoot avoid dense bevel grids on little plants.
  for (const [dx, dz, dy] of [[-0.24, -0.04, 0.1], [0.25, 0.1, 0.17], [0, 0, 0.36]]) {
    const px = x + dx * size, pz = z + dz * size, py = y + size * (1.5 + dy), radius = size * 0.4, height = size * (0.9 + dy);
    const ring = Array.from({ length: 4 }, (_, i) => [px + Math.cos(i * Math.PI / 2) * radius, py, pz + Math.sin(i * Math.PI / 2) * radius]);
    for (let i = 0; i < 4; i++) for (const sign of [-1, 1]) {
      const a = ring[i], b = ring[(i + 1) % 4], tip = [px, py + sign * height / 2, pz];
      const verts = sign > 0 ? [tip, b, a] : [tip, a, b];
      const u = verts[1].map((v, k) => v - tip[k]), v = verts[2].map((n, k) => n - tip[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], len = Math.hypot(...n);
      surface(M.green, verts, n.map(value => value / len));
    }
  }
}

function bench(x, z, along = 'x') {
  const start = allParts().length;
  for (const zz of [-0.12, 0, 0.12]) box(M.wood, x, 0.64, z + zz, 1.22, 0.06, 0.105, { uv: 1.2 });
  for (const y of [0.83, 1.01]) box(M.wood, x, y, z - 0.16, 1.22, 0.12, 0.035, { uv: 1.2 });
  for (const xx of [-0.47, 0.47]) {
    box(M.accent, x + xx, 0.41, z, 0.065, 0.46, 0.32);
    box(M.accent, x + xx, 0.84, z - 0.16, 0.04, 0.45, 0.04);
  }
  if (along === 'z') for (const p of allParts().slice(start)) transform(p, { rotY: 90, about: [x, 0, z] });
}

function ac(x, y, z, face = '+x', depth = 1) {
  const alongX = face.endsWith('z'), sign = face.startsWith('-') ? -1 : 1;
  const put = (mat, u, v, n, a, b, d) => alongX ? box(mat, x + u, y + v, z + n * sign * depth, a, b, d * depth) : box(mat, x + n * sign * depth, y + v, z + u, d * depth, b, a);
  for (const u of [-0.29, 0.29]) put(M.steel, u, -0.25, 0.12, 0.05, 0.07, 0.32);
  put(M.trim, 0, 0, 0.17, 0.76, 0.45, 0.29);
  cylinder(M.dark, alongX ? x - 0.12 : x + sign * 0.323 * depth, y, alongX ? z + sign * 0.323 * depth : z - 0.12, 0.153, 0.012 * depth, { axis: alongX ? 'z' : 'x', seg: 12, res: 1 });
  for (const v of [-0.09, -0.03, 0.03, 0.09]) put(M.steel, -0.12, v, 0.336, 0.29, 0.015, 0.015);
  for (const v of [-0.1, 0, 0.1]) put(M.steel, 0.25, v, 0.326, 0.14, 0.02, 0.015);
}

function workshop(cx, rear, floorY, bay) {
  // Rear equipment stays visible through the original open front.
  const z = rear + 0.48;
  box(M.accent, cx, floorY + 0.37, z, 1.25, 0.7, 0.48);
  box(M.wood, cx, floorY + 0.76, z, 1.36, 0.075, 0.58, { uv: 1.2 });
  for (const x of [cx - 0.42, cx, cx + 0.42]) {
    box(M.trim, x, floorY + 0.41, z + 0.25, 0.36, 0.54, 0.025);
    box(M.steel, x, floorY + 0.5, z + 0.276, 0.13, 0.025, 0.025);
  }
  box(M.trim, cx, floorY + 1.4, rear + 0.11, 1.15, 0.72, 0.055);
  panel(9, cx, floorY + 1.4, rear + 0.144, 1.06, 0.64);
  if (bay !== 1) {
    box(M.dark, cx - 0.22, floorY + 0.94, z, 0.035, 0.28, 0.035);
    box(M.dark, cx - 0.22, floorY + 1.13, z, 0.41, 0.29, 0.05);
    box(M.glass, cx - 0.22, floorY + 1.13, z + 0.03, 0.35, 0.23, 0.012);
  } else {
    box(M.dark, cx - 0.23, floorY + 0.85, z, 0.43, 0.1, 0.28);
    cylinder(M.steel, cx - 0.23, floorY + 0.96, z, 0.15, 0.16, { axis: 'x', seg: 8, res: 1 });
  }
  box(M.yellow, cx + 0.4, floorY + 0.93, z, 0.21, 0.27, 0.2);
}

function washRig(cx, rear, floorY, top, bay, front) {
  // Compact paired brushes and rinse pipe, behind the open track mouth.
  const z = front - (bay === 1 ? 1.72 : 1.32), span = 1.24;
  for (const dx of [-span / 2, span / 2]) {
    box(M.steel, cx + dx, floorY + 1.16, z, 0.07, 2.32, 0.07);
    box(M.accent, cx + dx, floorY + 0.06, z, 0.24, 0.12, 0.31);
    cylinder(M.blue, cx + dx, floorY + 1.03, z, 0.19, 1.7, { seg: 8, res: 3, caps: false });
    for (const y of [floorY + 0.24, floorY + 1.82]) cylinder(M.trim, cx + dx, y, z, 0.201, 0.07, { seg: 8, res: 3 });
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3;
      box(M.accent, cx + dx + Math.cos(a) * 0.18, floorY + 1.03, z + Math.sin(a) * 0.18, 0.035, 1.56, 0.035);
    }
  }
  box(M.accent, cx, floorY + 2.34, z, span + 0.22, 0.17, 0.16);
  for (const dx of [-0.33, 0, 0.33]) box(M.steel, cx + dx, floorY + 2.2, z, 0.045, 0.14, 0.045);
  box(M.accent, cx + 0.53, 0.78, rear + 0.2, 0.38, 1.18, 0.23);
  box(M.trim, cx + 0.53, 0.94, rear + 0.323, 0.3, 0.45, 0.023);
  for (const dx of [-0.08, 0.08]) cylinder(dx < 0 ? M.green : M.pot, cx + 0.53 + dx, 0.84, rear + 0.345, 0.035, 0.018, { axis: 'z', seg: 8, res: 1 });
  box(M.dark, cx, floorY + 0.01, z + 0.7, 1.55, 0.018, 0.23);
  for (let i = 0; i < 7; i++) box(M.steel, cx - 0.63 + i * 0.21, floorY + 0.025, z + 0.7, 0.055, 0.014, 0.21);
  panel(11, cx, top - 0.48, rear + 0.04, 0.64, 0.28);
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance } = row, big = row.short.includes('-b-'), wash = row.short.includes('-05-');
  const cx = big ? -0.7 : 0, mw = W - (big ? 1.7 : 0.3), md = D - (big ? 0.43 : 0.482), cz = big ? -0.065 : -0.046;
  const top = big ? 3.83 : 3.33, f = cz + md / 2, b = cz - md / 2, l = cx - mw / 2, r = cx + mw / 2, pitch = mw / 3;
  const wall = big ? (wash ? PALETTE.mint : PALETTE.peach) : PALETTE.butter;
  const accent = big ? PALETTE.clay : PALETTE.teal;
  const materials = [
    { name: 'Clear painted masonry', color: rgb(wall) },
    { name: 'Ivory columns and original thickness frames', color: rgb(PALETTE.ivory) },
    { name: 'Folded metal roof', color: [0.12214, 0.17789, 0.20156, 1] },
    { name: 'Workshop enamel', color: rgb(accent, 0.8) },
    { name: 'Workshop concrete', texture: 3 },
    { name: 'Matte rail steel', color: rgb(PALETTE.steel, 0.63) },
    { name: 'Recesses and rails', color: rgb(PALETTE.charcoal, 0.65) },
    { name: 'Safety ochre', color: rgb(PALETTE.butter, 0.86) },
    { name: 'Original clean opaque glazing', color: [0.3473, 0.624, 0.558, 1] },
    { name: 'Oak worktops and bench', texture: 2 },
    { name: 'Shared Korean fascia signs', texture: 0 },
    { name: 'Shared work labels and tool diagrams', texture: 1 },
    { name: 'Terracotta plinth brick', texture: 4 },
    { name: 'Light interior finish', color: rgb(PALETTE.cream) },
    { name: 'Plant leaves', color: rgb(PALETTE.sage, 0.7) },
    { name: 'Plant pots and safety buttons', color: rgb(PALETTE.clay) },
    { name: 'Warm lamp lenses', color: rgb(PALETTE.butter) },
    { name: 'Wash brush blue', color: rgb(big ? PALETTE.teal : PALETTE.sky, 0.83) },
  ];

  // The only ground slab is the original building floor; no surrounding plaza.
  box(M.floor, cx, 0.09, cz, mw, 0.18, md, { uv: 2.5 });
  box(M.wall, cx, (top + 0.18) / 2, b + 0.06, mw, top - 0.18, 0.15);
  for (const x of [l + 0.08, r - 0.08]) box(M.wall, x, (top + 0.18) / 2, cz, 0.16, top - 0.18, md);
  // Lighter room faces end at the original side/back walls, never across the openings.
  box(M.inner, cx, 1.66, b + 0.141, mw - 0.32, 2.96, 0.012);
  for (const x of [l + 0.168, r - 0.168]) box(M.inner, x, 1.66, cz - 0.03, 0.012, 2.96, md - 0.16);
  for (let i = 0; i < 4; i++) box(M.trim, l + i * pitch, (top + 0.18) / 2, f - 0.07, 0.14, top - 0.18, 0.14);
  box(M.wall, cx, top - 0.105, f - 0.05, mw, 0.45, 0.15);
  box(M.steel, cx, top - 0.04, -0.55, mw - 0.12, 0.075, 0.095);
  for (let i = 0; i < 3; i++) {
    const x = l + (i + 0.5) * pitch;
    for (const y of [top - 0.155, top - 0.275, top - 0.395]) box(M.roof, x, y, f + 0.03, pitch - 0.25, 0.07, 0.07);
    panel(i, x, top - 0.63, f + 0.067, 0.28, 0.25);
    box(M.steel, x, top - 0.43, -0.55, 1.03, 0.075, 0.15);
    box(M.light, x, top - 0.478, -0.55, 0.91, 0.022, 0.13);
    for (const z of [-0.6, -0.5]) box(M.steel, x, top - 0.22, z, 0.022, 0.36, 0.022);
    const railX = cx + (i - 1) * mw * 0.3;
    for (const dx of [-0.22, 0.22]) {
      box(M.dark, railX + dx, 0.2175, cz, 0.04, 0.035, md - 0.1);
      box(M.steel, railX + dx, 0.238, cz, 0.055, 0.008, md - 0.1);
    }
    for (let j = 0; j < 6; j++) box(M.dark, railX, 0.1925, b + 0.52 + j * (md - 1) / 5, 0.75, 0.025, 0.1);
    decal(M.yellow, x, 0.181, cz, 0.06, md - 0.35, 'up');
    decal(M.yellow, railX - 0.4, 0.181, cz + 0.1, 0.035, md - 0.55, 'up');
    box(M.floor, railX - 0.3, 0.16, b + 0.12, 0.16, 0.32, 0.2);
    if (wash) box(M.floor, railX - 0.06, 0.1775, b + 0.12, 0.16, 0.355, 0.2);
    if (wash) washRig(railX, b + 0.16, 0.18, top, i, f);
    else {
      workshop(x, b + 0.17, 0.18, i);
      if (i > 0) {
        // A narrow wheeled tool chest sits in the aisle between track pairs.
        const tx = x - pitch * 0.32, tz = f - 0.78;
        roundedBox(M.accent, tx, 0.64, tz, 0.45, 0.67, 0.43, 0.025, { seg: 1, res: 2 });
        box(M.wood, tx, 0.998, tz, 0.49, 0.046, 0.47, { uv: 1.2 });
        for (const y of [0.48, 0.66, 0.84]) {
          box(M.trim, tx, y, tz + 0.222, 0.38, 0.135, 0.02);
          box(M.steel, tx, y + 0.025, tz + 0.24, 0.19, 0.022, 0.025);
        }
        for (const dx of [-0.15, 0.15]) for (const dz of [-0.14, 0.14]) cylinder(M.dark, tx + dx, 0.25, tz + dz, 0.07, 0.045, { axis: 'x', seg: 6, res: 1 });
        box(M.yellow, tx + 0.06, 1.076, tz, 0.2, 0.11, 0.16);
      }
    }
  }

  if (big) {
    barrel(W, D);
    const ex = entrance.x, ez = entrance.z, officeD = 2 * ez - 0.02, officeC = -0.065, frontWall = ez - 0.15, rearWall = -ez + 0.02;
    box(M.floor, ex, 0.01, officeC, 1.55, 0.02, officeD);
    box(M.floor, ex, 0.1, officeC, 1.55, 0.16, officeD);
    for (const x of [ex - 0.7, ex + 0.7]) box(M.wall, x, 1.28, officeC, 0.15, 2.2, officeD - 0.15);
    box(M.wall, ex, 1.28, rearWall, 1.55, 2.2, 0.15);
    for (const x of [ex - 0.58, ex + 0.58]) box(M.wall, x, 1.28, frontWall - 0.075, 0.39, 2.2, 0.15);
    box(M.wall, ex, 2.21, frontWall - 0.075, 1.55, 0.34, 0.15);
    box(M.roof, ex, 2.405, officeC, 1.8, 0.06, 2 * ez + 0.17);
    for (const x of [ex - 0.9, ex + 0.9]) box(M.wall, x, 2.52, officeC, 0.1, 0.28, 2 * ez + 0.28);
    for (const z of [-ez - 0.18, ez + 0.05]) box(M.wall, ex, 2.52, z, 1.8, 0.28, 0.1);
    box(M.trim, ex, 2.67, ez + 0.05, 1.9, 0.04, 0.1);
    for (const z of [officeC - officeD * 0.265, officeC + officeD * 0.265]) windowFrame(ex + 0.775, 1.145, z, 0.6, 0.7, '+x', true);
    for (const x of [ex - 0.35, ex + 0.35]) windowFrame(x, 1.22, rearWall - 0.075, 0.266, 0.65, '-z');
    door(ex, ez, frontWall, true);
    panel(wash ? 4 : 3, ex + 0.58, 1.92, frontWall + 0.007, 0.29, 0.19);
    ac(ex, 1.82, rearWall - 0.075, '-z');
    // A low office vent is below the barrel ridge and touches the flat roof.
    cylinder(M.steel, ex + 0.15, 2.61, -0.6, 0.16, 0.34, { seg: 10, res: 1 });
    cylinder(M.roof, ex + 0.15, 2.79, -0.6, 0.23, 0.07, { seg: 10, res: 1 });
    pot(ex + 0.54, ez + 0.27, 0.18, 0);
  } else {
    gable(W, D, H);
    box(M.wall, entrance.x, 1.53, f - 0.04, 1.06, 2.7, 0.18);
    door(entrance.x, entrance.z, f + 0.05, false);
    panel(wash ? 4 : 3, entrance.x, 2.61, f + 0.057, 0.34, 0.23);
    for (const z of [-1.8, 0.45]) windowFrame(r, 2.3, z, 0.9, 0.62, '+x', true);
    ac(r, 1.48, -2.45, '+x', 0.42);
    pot(l + 0.3, f - 0.5, 0.19);
  }
  signboard({ cx, front: f, top, wash, big, D });

  // Brick kick courses and connected gutter/downpipe runs on the closed walls.
  box(M.brick, cx, 0.39, b - 0.021, mw, 0.42, 0.018, { uv: 1.6 });
  for (const x of [l - 0.009, r + 0.009]) box(M.brick, x, 0.39, cz, 0.018, 0.42, md - 0.06, { uv: 1.6 });
  const pipeX = l + 0.23;
  cylinder(M.steel, pipeX, (top + 0.2) / 2, b - 0.055, 0.035, top - 0.2, { seg: 8, res: 5 });
  beam(M.steel, [pipeX, top - 0.02, b - 0.055], [pipeX, top - 0.02, -D / 2 + 0.055], 0.07);
  if (big) beam(M.steel, [pipeX, top - 0.02, -D / 2 + 0.055], [l - 0.115, top - 0.02, -D / 2 + 0.055], 0.07);
  for (const y of [0.65, 2.45]) box(M.accent, pipeX, y, b - 0.013, 0.11, 0.045, 0.11);
  const backDoorX = cx - mw * 0.22, backZ = b - 0.052;
  door(backDoorX, backZ, b - 0.015, true, true);
  panel(wash ? 11 : 10, cx + mw * 0.23, 2.54, b - 0.025, 1.1, 0.38, '-z');
  windowFrame(cx + mw * 0.24, 1.62, b + 0.003, 1.08, 0.69, '-z', true);
  bench(r - 0.46, f - 1.02, 'z');
  pot(r - 0.35, f - 0.19, 0.2);
  if (!wash) {
    box(M.accent, r - 0.29, 1.06, f - 2.0, 0.24, 1.75, 0.69);
    box(M.trim, r - 0.419, 1.06, f - 2.0, 0.022, 1.58, 0.57);
    panel(13, r - 0.438, 1.25, f - 2.0, 0.31, 0.47, '-x');
    cylinder(M.pot, l + pitch + 0.17, 0.455, f - 0.26, 0.09, 0.55, { seg: 8, res: 2 });
    box(M.dark, l + pitch + 0.17, 0.7675, f - 0.26, 0.13, 0.075, 0.065);
  }
  const binX = l + 0.41, binZ = big ? f - 0.25 : f - 1.2;
  box(M.accent, binX, 0.48, binZ, 0.38, 0.6, 0.34);
  box(M.trim, binX, 0.8075, binZ, 0.42, 0.055, 0.38);
  box(M.dark, binX, 0.765, binZ + 0.19, 0.18, 0.055, 0.012);
  panel(15, binX, 0.53, binZ + 0.179, 0.27, 0.17);

  return { materials, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
