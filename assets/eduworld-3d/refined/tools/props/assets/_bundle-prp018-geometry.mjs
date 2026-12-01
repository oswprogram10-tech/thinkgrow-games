import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { M, tiles } from './_bundle-prp018-materials.mjs';

export const rb = (m, x, y, z, w, h, d, r = 0.012, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1.1, uv: 0.8, ...opts });
export const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.8 });
export const cyl = (m, x, y, z, r, l, axis = 'y', opts = {}) => cylinder(m, x, y, z, r, l, { axis, seg: 10, res: 10, ...opts });
export function rod(m, a, b, r = 0.018, seg = 8) {
  const delta = b.map((v, k) => v - a[k]), len = Math.hypot(...delta), c = a.map((v, k) => (v + b[k]) / 2);
  const p = cyl(m, 0, 0, 0, r, len, 'y', { seg });
  return transform(p, { rotX: Math.asin(delta[2] / len) * 180 / Math.PI, rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, move: c });
}
export function beam(m, a, b, width = 0.04, depth = width) {
  const delta = b.map((v, k) => v - a[k]), len = Math.hypot(...delta), c = a.map((v, k) => (v + b[k]) / 2);
  return transform(rb(m, 0, 0, 0, width, len, depth, width * 0.2), { rotX: Math.asin(delta[2] / len) * 180 / Math.PI, rotZ: -Math.atan2(delta[0], delta[1]) * 180 / Math.PI, move: c });
}
export function print(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, tw, th] = tiles[key];
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (u + 1 + p.uvs[i] * (tw - 2)) / 512; p.uvs[i + 1] = (v + 1 + p.uvs[i + 1] * (th - 2)) / 512; }
  return p;
}
export function plaque(key, x, y, z, w, h, facing = '+z') {
  if (facing === '+z' || facing === '-z') rb(M.metal, x, y, z, w + 0.025, h + 0.025, 0.014, 0.006);
  else if (facing === 'up') rb(M.metal, x, y, z, w + 0.025, 0.014, h + 0.025, 0.006);
  else rb(M.metal, x, y, z, 0.014, h + 0.025, w + 0.025, 0.006);
  const n = facing === '+z' ? [0, 0, 0.008] : facing === '-z' ? [0, 0, -0.008] : facing === 'up' ? [0, 0.008, 0] : facing === '+x' ? [0.008, 0, 0] : [-0.008, 0, 0];
  return print(key, x + n[0], y + n[1], z + n[2], w, h, facing);
}
export function bolt(x, y, z, facing = 'up', r = 0.019) {
  const axis = facing === 'up' ? 'y' : facing.endsWith('x') ? 'x' : 'z';
  cyl(M.metal, x, y, z, r, 0.01, axis, { seg: 6 });
  if (axis === 'y') flat(M.navy, x, y + 0.0055, z, r * 1.15, 0.001, r * 0.2);
  else if (axis === 'z') flat(M.navy, x, y, z + (facing === '-z' ? -0.0055 : 0.0055), r * 1.15, r * 0.2, 0.001);
  else flat(M.navy, x + (facing === '-x' ? -0.0055 : 0.0055), y, z, 0.001, r * 0.2, r * 1.15);
}
export function ring(m, x, y, z, radius, tube, axis = 'z', segments = 20) {
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [] }, sides = 6;
  const orient = v => axis === 'z' ? v : axis === 'x' ? [v[2], v[0], v[1]] : [v[0], v[2], v[1]];
  for (let a = 0; a <= segments; a++) for (let b = 0; b <= sides; b++) {
    const u = a * Math.PI * 2 / segments, v = b * Math.PI * 2 / sides;
    const q = orient([(radius + tube * Math.cos(v)) * Math.cos(u), (radius + tube * Math.cos(v)) * Math.sin(u), tube * Math.sin(v)]);
    const n = orient([Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)]);
    p.positions.push(q[0] + x, q[1] + y, q[2] + z); p.normals.push(...n); p.uvs.push(a / segments, b / sides);
    if (a < segments && b < sides) { const k = a * (sides + 1) + b; const indices = [k, k + sides + 1, k + sides + 2, k, k + sides + 2, k + 1]; if (axis === 'y') indices.reverse(); p.indices.push(...indices); }
  }
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  allParts().push(p); return p;
}
export function pad(row) {
  rb(M.paving, 0, 0.04, 0, row.w, 0.08, row.d, 0.018, { res: 1, seg: 1, uv: 1.5 });
  for (const x of [-1.6, 1.6]) flat(M.sand, x, 0.0806, 0, 0.009, 0.001, 2.86);
  flat(M.sand, 0, 0.0806, 0.99, 4.86, 0.001, 0.009);
  for (const x of [-2.28, 2.28]) for (const z of [-1.28, 1.28]) cyl(M.metal, x, 0.082, z, 0.023, 0.003, 'y', { seg: 6 });
}
export function deck(x, z, label) {
  rb(M.cream, x, 0.41, z, 2.2, 0.22, 1.2, 0.025, { res: 1 });
  flat(M.sand, x, 0.523, z, 2.06, 0.004, 1.07);
  for (const dx of [-0.9, 0.9]) {
    rb(M.teal, x + dx, 0.19, z, 0.15, 0.22, 0.9, 0.018);
    for (const dz of [-0.55, 0.55]) {
      rod(M.teal, [x + dx, 0.52, z + dz], [x + dx, 1.1, z + dz], 0.022);
      rb(M.metal, x + dx, 0.542, z + dz, 0.11, 0.038, 0.11, 0.008);
    }
  }
  for (const dz of [-0.55, 0.55]) rod(M.teal, [x - 0.9, 1.1, z + dz], [x + 0.9, 1.1, z + dz], 0.035, 10);
  print('hazard', x, 0.531, z + 0.47, 1.86, 0.08, 'up');
  print(label, x, 0.413, z + 0.612, 0.94, 0.18);
  for (const dx of [-0.99, 0.99]) bolt(x + dx, 0.534, z + 0.43, 'up', 0.015);
}
export function handle(x, y, z, width = 0.18, vertical = false) {
  if (vertical) {
    for (const dy of [-width / 2, width / 2]) rod(M.metal, [x, y + dy, z], [x, y + dy, z + 0.065], 0.017);
    rod(M.metal, [x, y - width / 2, z + 0.065], [x, y + width / 2, z + 0.065], 0.019);
  } else {
    for (const dx of [-width / 2, width / 2]) rod(M.metal, [x + dx, y, z], [x + dx, y, z + 0.055], 0.015);
    rod(M.metal, [x - width / 2, y, z + 0.055], [x + width / 2, y, z + 0.055], 0.018);
  }
}
