import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';

export { allParts, box, cylinder, decal, transform };
export const round = (m, x, y, z, w, h, d, r = 0.006, options = {}) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: 0.35, ...options });

export function mesh(material, positions, normals, uvs, indices, extra = {}) {
  const p = { material, positions, normals, uvs, indices, ...extra };
  p.box = {
    min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
  allParts().push(p);
  return p;
}

export function ellipsoid(material, x, y, z, rx, ry, rz, seg = 10, rings = 5) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const phi = Math.PI * j / rings, a = Math.PI * 2 * i / seg;
    const q = [Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)];
    P.push(x + q[0] * rx, y + q[1] * ry, z + q[2] * rz);
    const n = q.map((v, k) => v / [rx, ry, rz][k]), len = Math.hypot(...n);
    N.push(...n.map(v => v / len)); U.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

// Thin raised piping, a curved cord, or the stems of a paper-flower garland.
export function tube(material, path, radius, seg = 6) {
  const P = [], N = [], U = [], I = [];
  let length = 0;
  for (let j = 0; j < path.length; j++) {
    const a = path[Math.max(0, j - 1)], b = path[Math.min(path.length - 1, j + 1)];
    const t = b.map((v, k) => v - a[k]), len = Math.hypot(...t);
    t.forEach((v, k) => { t[k] /= len; });
    let u = Math.abs(t[1]) > 0.95 ? [1, 0, 0] : [-t[1], t[0], 0];
    const ul = Math.hypot(...u); u = u.map(v => v / ul);
    const v = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    if (j) length += Math.hypot(...path[j].map((v, k) => v - path[j - 1][k]));
    for (let i = 0; i <= seg; i++) {
      const a = i * Math.PI * 2 / seg, n = u.map((q, k) => q * Math.cos(a) + v[k] * Math.sin(a));
      P.push(...path[j].map((q, k) => q + n[k] * radius)); N.push(...n);
      U.push(length / 0.08, i / seg);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  for (const end of [0, path.length - 1]) {
    const center = P.length / 3, n = end ? [1, 0, 0] : [-1, 0, 0];
    P.push(...path[end]); N.push(...n); U.push(0.5, 0.5);
    const base = end * (seg + 1);
    for (let i = 0; i < seg; i++) I.push(...(end ? [center, base + i, base + i + 1] : [center, base + i + 1, base + i]));
  }
  return mesh(material, P, N, U, I);
}

export function ring(material, x, y, z, outer, inner, facing = 'up', seg = 20) {
  const P = [], N = [], U = [], I = [];
  for (const r of [outer, inner]) for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg;
    if (facing === 'up') { P.push(x + r * Math.cos(a), y, z - r * Math.sin(a)); N.push(0, 1, 0); }
    else { P.push(x + r * Math.cos(a), y + r * Math.sin(a), z); N.push(0, 0, facing === '-z' ? -1 : 1); }
    U.push(r * Math.cos(a) / (outer * 2) + 0.5, r * Math.sin(a) / (outer * 2) + 0.5);
  }
  for (let i = 0; i < seg; i++) {
    const a = i, b = i + seg + 1;
    I.push(...(facing === '-z' ? [a, b + 1, a + 1, a, b, b + 1] : [a, a + 1, b + 1, a, b + 1, b]));
  }
  return mesh(material, P, N, U, I, { decal: true });
}

export function dishRim(material, x, y, z, seg = 24) {
  const P = [], N = [], U = [], I = [];
  // A real shallow dish: rounded outer wall, rolled lip, and an inner wall down to the tray floor.
  const profile = [[0.15, 0, 1, 0], [0.15, 0.023, 1, 0], [0.144, 0.03, 0, 1],
    [0.131, 0.03, 0, 1], [0.125, 0.023, -1, 0], [0.125, 0, -1, 0]];
  for (const [r, h, nr, ny] of profile) for (let i = 0; i <= seg; i++) {
    const a = i * Math.PI * 2 / seg, c = Math.cos(a), s = Math.sin(a);
    P.push(x + r * c, y + h, z + r * s); N.push(nr * c, ny, nr * s); U.push(i / seg, h / 0.03);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, b + 1, a + 1, a, b, b + 1);
  }
  return mesh(material, P, N, U, I);
}

// A small, bevelled polygon slab. Used for cloth flags, folded paper, and tiny stars.
export function polygon(material, outline, z, depth, bevel = 0.0015) {
  const cx = outline.reduce((n, p) => n + p[0], 0) / outline.length;
  const cy = outline.reduce((n, p) => n + p[1], 0) / outline.length;
  const P = [], N = [], U = [], I = [], n = outline.length;
  const b = Math.min(depth / 3, bevel);
  for (const [zz, inset, face] of [[z - depth / 2, b, -1], [z - depth / 2 + b, 0, 0], [z + depth / 2 - b, 0, 0], [z + depth / 2, b, 1]]) {
    for (const p of outline) {
      const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy) || 1;
      P.push(p[0] - dx / l * inset, p[1] - dy / l * inset, zz);
      const k = face ? 0 : 1;
      N.push(dx / l * k, dy / l * k, face); U.push(p[0] / 0.25, p[1] / 0.25);
    }
  }
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n;
    I.push(a, b, b + n, a, b + n, a + n);
  }
  const back = P.length / 3; P.push(cx, cy, z - depth / 2); N.push(0, 0, -1); U.push(0.5, 0.5);
  const front = P.length / 3; P.push(cx, cy, z + depth / 2); N.push(0, 0, 1); U.push(0.5, 0.5);
  for (let i = 0; i < n; i++) {
    I.push(back, (i + 1) % n, i, front, 3 * n + i, 3 * n + (i + 1) % n);
  }
  return mesh(material, P, N, U, I);
}

export function star(material, x, y, z, radius = 0.018, facing = '+z') {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = Math.PI / 2 + i * Math.PI / 5, r = radius * (i % 2 ? 0.46 : 1);
    return [x + Math.cos(a) * r, y + Math.sin(a) * r];
  });
  const p = polygon(material, pts, z, 0.0012, 0.0002);
  if (facing === 'up') transform(p, { rotX: -90, about: [x, y, z] });
  return p;
}

export function stamp(material, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [cx, cy, cw, ch] = cell;
  p.uvs = p.uvs.map((v, i) => (i % 2 ? cy + v * ch : cx + v * cw) / 512);
  return p;
}

export function exactBounds(row) {
  const ps = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] = n[k] / len;
      }
    }
    p.box = {
      min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
    };
  }
}
