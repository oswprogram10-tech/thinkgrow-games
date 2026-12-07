import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { M, ATLAS } from './_bundle-prp030-materials.mjs';

export const rb = (m, x, y, z, w, h, d, r = 0.015, res = 1) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.75 });
export const small = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.4 });
export const cyl = (m, x, y, z, r, h, axis = 'y', seg = 16) => cylinder(m, x, y, z, r, h, { axis, seg, res: 1.5 });

export function print(key, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = ATLAS[key];
  for (let i = 0; i < part.uvs.length; i += 2) { part.uvs[i] = (u + part.uvs[i] * a) / 512; part.uvs[i + 1] = (v + part.uvs[i + 1] * b) / 512; }
  return part;
}

// A round bar between two points. Its bevel-free rings keep repeated braces inexpensive.
export function rod(m, a, b, r = 0.025, seg = 10, caps = true) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), n = d.map(v => v / len);
  let u = [n[2], 0, -n[0]], ul = Math.hypot(...u);
  if (ul < 1e-8) { u = [1, 0, 0]; ul = 1; }
  u = u.map(v => v / ul);
  const v = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  const p = cylinder(m, 0, 0, 0, r, len, { seg, caps, res: 5 });
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = p.positions.slice(i, i + 3), no = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = (a[k] + b[k]) / 2 + u[k] * q[0] + n[k] * q[1] + v[k] * q[2]; p.normals[i + k] = u[k] * no[0] + n[k] * no[1] + v[k] * no[2]; }
  }
  return transform(p, {});
}

export function torus(m, x, y, z, radius, tube, axis = 'y', seg = 24, sides = 6) {
  const P = [], N = [], U = [], I = [];
  const orient = (a, b, c) => axis === 'y' ? [a, b, c] : axis === 'z' ? [a, c, b] : [b, a, c];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = i / seg * Math.PI * 2, b = j / sides * Math.PI * 2, r = radius + Math.cos(b) * tube;
    const p = orient(r * Math.cos(a), Math.sin(b) * tube, r * Math.sin(a)), n = orient(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
    P.push(x + p[0], y + p[1], z + p[2]); N.push(...n); U.push(i / seg, j / sides);
    if (i < seg && j < sides) {
      const k = i * (sides + 1) + j, q = [k, k + sides + 1, k + sides + 2, k + 1];
      I.push(...(axis === 'y' ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]]));
    }
  }
  const part = { material: m, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(part); return transform(part, {});
}

export function shell(m, x, y, z, ro, ri, h, seg = 32) {
  const P = [], N = [], U = [], I = [];
  const rings = [[ro, -h / 2, 1, 0], [ro, h / 2, 1, 0], [ro, h / 2, 0, 1], [ri, h / 2, 0, 1], [ri, h / 2, -1, 0], [ri, -h / 2, -1, 0], [ri, -h / 2, 0, -1], [ro, -h / 2, 0, -1]];
  for (const [r, dy, nr, ny] of rings) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    P.push(x + Math.cos(a) * r, y + dy, z + Math.sin(a) * r); N.push(nr * Math.cos(a), ny, nr * Math.sin(a)); U.push(i / seg, dy / 0.7);
  }
  for (let j = 0; j < rings.length; j += 2) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i, n = k + seg + 1;
    I.push(k, n + 1, k + 1, k, n, n + 1);
  }
  const part = { material: m, positions: P, normals: N, uvs: U, indices: I };
  allParts().push(part); return transform(part, {});
}

export function plate(key, x, y, z, w, h, facing = '+z', m = M.cream) {
  const side = facing === '+x' || facing === '-x';
  rb(m, x, y, z, side ? 0.018 : w, h, side ? w : 0.018, 0.007);
  const off = 0.010;
  print(key, x + (facing === '+x' ? off : facing === '-x' ? -off : 0), y, z + (facing === '+z' ? off : facing === '-z' ? -off : 0), w - 0.014, h - 0.014, facing);
}

export function topBolt(x, y, z, r = 0.018) { cyl(M.steel, x, y, z, r, 0.012, 'y', 6); }
export function faceBolt(x, y, z, r = 0.016) { cyl(M.steel, x, y, z, r, 0.012, 'z', 6); }

export function base(row, key) {
  rb(M.deck, 0, 0.04, 0, row.w, 0.08, row.d, 0.025, 0.65);
  for (const x of [-1.65, 0, 1.65]) small(M.seam, x, 0.0803, 0, 0.009, 0.001, row.d - 0.09);
  for (const z of [-0.85, 0.85]) small(M.seam, 0, 0.0803, z, row.w - 0.08, 0.001, 0.009);
  print('grate', -2.16, 0.082, 1.06, 0.31, 0.22, 'up');
  for (const x of [-1.75, -1.05, -0.35, 0.35, 1.05, 1.75]) small(M.cream, x, 0.082, row.d / 2 - 0.16, 0.40, 0.003, 0.025);
  print(key, 1.85, 0.082, 1.0, 0.70, 0.175, 'up');
}

export function foot(x, z, y = 0.10, w = 0.19, d = 0.19) {
  rb(M.navy, x, y, z, w, 0.035, d, 0.008);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) topBolt(x + dx * w * 0.33, y + 0.023, z + dz * d * 0.33, 0.012);
}

export function lifeRing(x, y, z, r = 0.18, axis = 'z') {
  torus(M.cream, x, y, z, r, r * 0.23, axis, 24, 6);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    if (axis === 'z') {
      const p = rb(M.peach, x + Math.cos(a) * r, y + Math.sin(a) * r, z, r * 0.48, r * 0.25, r * 0.49, 0.008);
      transform(p, { rotZ: i * 90, about: [x + Math.cos(a) * r, y + Math.sin(a) * r, z] });
    } else {
      const p = rb(M.peach, x, y + Math.cos(a) * r, z + Math.sin(a) * r, r * 0.49, r * 0.48, r * 0.25, 0.008);
      transform(p, { rotX: i * 90, about: [x, y + Math.cos(a) * r, z + Math.sin(a) * r] });
    }
  }
}
