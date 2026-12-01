// Small, closed meshes for this bundle. Rings keep the original narrow, open wheels.
import { allParts, cylinder, transform, decal } from '../../kit.mjs';

const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function mesh(material, positions, normals, uvs, indices) {
  // All helper surfaces are wound against their explicit outward normals.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map((v) => v * 3);
    const ab = [0, 1, 2].map((k) => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map((k) => positions[c + k] - positions[a + k]);
    const n = cross(ab, ac);
    if (n.reduce((s, v, k) => s + v * (normals[a + k] + normals[b + k] + normals[c + k]), 0) < 0) {
      [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
    }
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

export function rod(material, a, b, radius, seg = 8, caps = false) {
  const dir = unit(b.map((v, k) => v - a[k]));
  const u = unit(cross(dir, Math.abs(dir[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]));
  const v = cross(dir, u), P = [], N = [], U = [], I = [];
  for (const end of [a, b]) for (let i = 0; i <= seg; i++) {
    const t = i / seg * Math.PI * 2;
    const n = u.map((x, k) => x * Math.cos(t) + v[k] * Math.sin(t));
    P.push(...end.map((x, k) => x + radius * n[k])); N.push(...n); U.push(i / seg, end === a ? 0 : 1);
  }
  for (let i = 0; i < seg; i++) I.push(i, i + 1, i + seg + 2, i, i + seg + 2, i + seg + 1);
  if (caps) for (let end = 0; end < 2; end++) {
    const at = P.length / 3; P.push(...(end ? b : a)); N.push(...dir.map((x) => x * (end ? 1 : -1))); U.push(0.5, 0.5);
    for (let i = 0; i < seg; i++) I.push(at, end * (seg + 1) + i, end * (seg + 1) + i + 1);
  }
  return mesh(material, P, N, U, I);
}

export function cable(material, points, radius = 0.003) {
  for (let i = 0; i < points.length - 1; i++) rod(material, points[i], points[i + 1], radius, 6);
}

export function torusX(material, cx, cy, cz, outer, halfWidth, radial, seg = 24, crossSeg = 8) {
  const P = [], N = [], U = [], I = [], mid = outer - radial;
  for (let j = 0; j <= crossSeg; j++) for (let i = 0; i <= seg; i++) {
    const t = j / crossSeg * Math.PI * 2, a = i / seg * Math.PI * 2;
    const r = mid + radial * Math.sin(t);
    P.push(cx + halfWidth * Math.cos(t), cy + r * Math.cos(a), cz + r * Math.sin(a));
    N.push(...unit([Math.cos(t) / halfWidth, Math.sin(t) * Math.cos(a) / radial, Math.sin(t) * Math.sin(a) / radial]));
    U.push(i / seg * 5, j / crossSeg);
  }
  for (let j = 0; j < crossSeg; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

export function rimX(material, cy, cz, radius, halfWidth = 0.017, seg = 24) {
  const P = [], N = [], U = [], I = [];
  const profile = [[-halfWidth, radius - 0.007, -0.8, -0.2], [-halfWidth, radius, -0.7, 0.7],
    [halfWidth, radius, 0.7, 0.7], [halfWidth, radius - 0.007, 0.8, -0.2], [-halfWidth, radius - 0.007, -0.8, -0.2]];
  for (const [x, r, nx, nr] of profile) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2; P.push(x, cy + r * Math.cos(a), cz + r * Math.sin(a));
    N.push(...unit([nx, nr * Math.cos(a), nr * Math.sin(a)])); U.push(i / seg, x);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

export function ellipsoid(material, center, radii, seg = 16, rings = 8) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const lat = j / rings * Math.PI, lon = i / seg * Math.PI * 2;
    const p = [Math.sin(lat) * Math.cos(lon), Math.cos(lat), Math.sin(lat) * Math.sin(lon)];
    P.push(...p.map((x, k) => center[k] + x * radii[k])); N.push(...unit(p.map((x, k) => x / radii[k])));
    U.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

export function fender(material, cy, cz, radius, width, start = -67, end = 68, seg = 12) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= seg; i++) for (let j = 0; j < 4; j++) {
    const a = (start + (end - start) * i / seg) * Math.PI / 180;
    const r = radius + (j < 2 ? 0 : -0.009), x = (j === 0 || j === 3 ? -1 : 1) * width / 2;
    P.push(x, cy + r * Math.cos(a), cz + r * Math.sin(a));
    const s = j < 2 ? 1 : -1; N.push(0, s * Math.cos(a), s * Math.sin(a)); U.push(j % 2, i / seg);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 4; j++) {
    const a = i * 4 + j, b = i * 4 + (j + 1) % 4;
    I.push(a, b, b + 4, a, b + 4, a + 4);
  }
  return mesh(material, P, N, U, I);
}

export function bolt(material, x, y, z, axis = 'x', r = 0.008) {
  return cylinder(material, x, y, z, r, 0.006, { axis, seg: 6, res: 2 });
}

export function sticker(material, cell, x, y, z, w, h, facing = '+z', rotate = 0) {
  const p = decal(material, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = col / 2 + 0.006 + p.uvs[i] * 0.488;
    p.uvs[i + 1] = row / 4 + 0.003 + p.uvs[i + 1] * 0.244;
  }
  if (rotate) transform(p, { rotY: rotate, about: [x, y, z] });
  return p;
}
