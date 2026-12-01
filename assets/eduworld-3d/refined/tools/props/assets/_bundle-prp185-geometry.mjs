import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';

const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// A softly bevelled extrusion of a four-corner side profile, ordered as
// front/bottom, front/top, rear/top, rear/bottom. Inverse-transpose normals
// keep the sloping faces matte and continuous with the rounded perimeter.
export function taperedShell(material, width, profile, radius = 0.012) {
  const bottom = [profile[0], profile[3]], top = [profile[1], profile[2]];
  const ys = profile.map((p) => p[1]), zs = profile.map((p) => p[0]);
  const h = Math.max(...ys) - Math.min(...ys), d = Math.max(...zs) - Math.min(...zs);
  const part = roundedBox(material, 0, 0, 0, width, h, d, radius, { seg: 2, res: 0.14, uv: 0.32 });
  for (let i = 0; i < part.positions.length; i += 3) {
    const u = part.positions[i + 2] / d + 0.5, v = part.positions[i + 1] / h + 0.5;
    const lo = bottom[0].map((a, k) => a + (bottom[1][k] - a) * u);
    const hi = top[0].map((a, k) => a + (top[1][k] - a) * u);
    const dzdy = (hi[0] - lo[0]) / h, dydy = (hi[1] - lo[1]) / h;
    const dzdz = ((bottom[1][0] - bottom[0][0]) * (1 - v) + (top[1][0] - top[0][0]) * v) / d;
    const dydz = ((bottom[1][1] - bottom[0][1]) * (1 - v) + (top[1][1] - top[0][1]) * v) / d;
    const det = dydy * dzdz - dydz * dzdy, [nx, ny, nz] = part.normals.slice(i, i + 3);
    const n = unit([nx, (dzdz * ny - dzdy * nz) / det, (dydy * nz - dydz * ny) / det]);
    part.positions[i + 1] = lo[1] + (hi[1] - lo[1]) * v;
    part.positions[i + 2] = lo[0] + (hi[0] - lo[0]) * v;
    part.normals.splice(i, 3, ...n);
  }
  part.box = {
    min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  return part;
}

export function rod(material, a, b, radius, seg = 8, caps = false) {
  const dir = unit(b.map((v, k) => v - a[k]));
  const u = unit(cross(dir, Math.abs(dir[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1]));
  const v = cross(dir, u), P = [], N = [], U = [], I = [];
  for (const end of [a, b]) for (let i = 0; i <= seg; i++) {
    const t = i / seg * Math.PI * 2, n = u.map((x, k) => x * Math.cos(t) + v[k] * Math.sin(t));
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

// An x-axis tyre ring. `outer` is deliberately the outside radius so the wheel
// can be placed exactly on the floor and exactly at the catalog depth ends.
export function torusX(material, cx, cy, cz, outer, halfWidth = 0.021, radial = 0.015, seg = 18, crossSeg = 6) {
  const P = [], N = [], U = [], I = [], mid = outer - radial;
  for (let j = 0; j <= crossSeg; j++) for (let i = 0; i <= seg; i++) {
    const t = j / crossSeg * Math.PI * 2, a = i / seg * Math.PI * 2, r = mid + radial * Math.sin(t);
    P.push(cx + halfWidth * Math.cos(t), cy + r * Math.cos(a), cz + r * Math.sin(a));
    N.push(...unit([Math.cos(t) / halfWidth, Math.sin(t) * Math.cos(a) / radial, Math.sin(t) * Math.sin(a) / radial]));
    U.push(i / seg * 5, j / crossSeg);
  }
  for (let j = 0; j < crossSeg; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

export function rimX(material, cy, cz, radius, halfWidth = 0.014, seg = 18) {
  const P = [], N = [], U = [], I = [];
  const profile = [[-halfWidth, radius - 0.006, -0.8, -0.2], [-halfWidth, radius, -0.7, 0.7],
    [halfWidth, radius, 0.7, 0.7], [halfWidth, radius - 0.006, 0.8, -0.2], [-halfWidth, radius - 0.006, -0.8, -0.2]];
  for (const [x, r, nx, nr] of profile) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2; P.push(x, cy + r * Math.cos(a), cz + r * Math.sin(a));
    N.push(...unit([nx, nr * Math.cos(a), nr * Math.sin(a)])); U.push(i / seg, x);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  return mesh(material, P, N, U, I);
}

export function bolt(material, x, y, z, axis = 'x', radius = 0.007) {
  return cylinder(material, x, y, z, radius, 0.006, { axis, seg: 6, res: 2 });
}

export function sticker(material, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = col / 2 + 0.006 + p.uvs[i] * 0.488;
    p.uvs[i + 1] = row / 4 + 0.003 + p.uvs[i + 1] * 0.244;
  }
  return p;
}
