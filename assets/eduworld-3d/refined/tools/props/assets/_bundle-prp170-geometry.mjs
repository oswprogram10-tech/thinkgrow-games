import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';

const normal = (a) => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
export function mesh(material, positions, normals, uvs, indices, isDecal = false) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions), ...(isDecal ? { decal: true } : {}) };
  allParts().push(p); return p;
}
export const soft = (m, x, y, z, w, h, d, r = 0.008, seg = 1) => roundedBox(m, x, y, z, w, h, d, r, { seg, res: 10, uv: 0.45 });
export const disc = (m, x, y, z, r, length, axis = 'y', seg = 12) => cylinder(m, x, y, z, r, length, { axis, seg, res: 10, uv: 0.25 });

export function rod(material, a, b, r, seg = 8) {
  const axis = normal(b.map((v, k) => v - a[k]));
  const u = normal(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
  const P = [], N = [], U = [], I = [];
  for (let end = 0; end < 2; end++) for (let i = 0; i <= seg; i++) {
    const angle = 2 * Math.PI * i / seg, n = u.map((x, k) => x * Math.cos(angle) + v[k] * Math.sin(angle));
    P.push(...(end ? b : a).map((x, k) => x + r * n[k])); N.push(...n); U.push(i / seg, end);
  }
  for (let i = 0; i < seg; i++) { const n = seg + 1; I.push(i, i + 1, i + n, i + 1, i + n + 1, i + n); }
  for (let end = 0; end < 2; end++) {
    const base = P.length / 3, sign = end ? 1 : -1;
    P.push(...(end ? b : a)); N.push(...axis.map(x => x * sign)); U.push(0.5, 0.5);
    for (let i = 0; i <= seg; i++) {
      const angle = 2 * Math.PI * i / seg, n = u.map((x, k) => x * Math.cos(angle) + v[k] * Math.sin(angle));
      P.push(...(end ? b : a).map((x, k) => x + r * n[k])); N.push(...axis.map(x => x * sign)); U.push(0.5 + Math.cos(angle) / 2, 0.5 + Math.sin(angle) / 2);
      if (i) I.push(...(end ? [base, base + i, base + i + 1] : [base, base + i + 1, base + i]));
    }
  }
  return mesh(material, P, N, U, I);
}
export function line(m, points, r = 0.004, seg = 6) {
  return points.slice(1).map((p, i) => rod(m, points[i], p, r, seg));
}

export function ellipsoid(m, cx, cy, cz, rx, ry, rz, lon = 28, lat = 14) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= lat; j++) for (let i = 0; i <= lon; i++) {
    const t = Math.PI * j / lat, a = 2 * Math.PI * i / lon;
    const n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    P.push(cx + rx * n[0], cy + ry * n[1], cz + rz * n[2]);
    N.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); U.push(i / lon, j / lat);
  }
  for (let j = 0; j < lat; j++) for (let i = 0; i < lon; i++) {
    const a = j * (lon + 1) + i, b = a + lon + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(m, P, N, U, I);
}

export function guard(m, x, y, z, rx, rz, r = 0.013, seg = 32) {
  const P = [], N = [], U = [], I = [], tube = 6;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= tube; j++) {
    const a = 2 * Math.PI * i / seg, b = 2 * Math.PI * j / tube;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)];
    P.push(x + (rx - r) * Math.cos(a) + r * n[0], y + r * n[1], z + (rz - r) * Math.sin(a) + r * n[2]);
    N.push(...n); U.push(i / seg * 4, j / tube);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < tube; j++) {
    const a = i * (tube + 1) + j, b = a + tube + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(m, P, N, U, I);
}

// A single shared 4 x 8 atlas. UVs are selected here instead of adding a texture per label.
export function sticker(m, tile, x, y, z, w, h, facing = 'up') {
  const p = decal(m, x, y, z, w, h, facing), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + 0.025 + p.uvs[i] * 0.95) / 4;
    p.uvs[i + 1] = (row + 0.06 + p.uvs[i + 1] * 0.88) / 8;
  }
  return p;
}

export function sidePoint(s, cx, cy, cz, y, z, offset = 0.004) {
  const q = Math.max(0.025, 1 - ((y - cy) / 0.46) ** 2 - ((z - cz) / 1.07242) ** 2);
  return [cx + s * (0.5 * Math.sqrt(q) + offset), y, z];
}
export function sideLabel(m, tile, s, cx, cy, cz, y, z, w, h) {
  const P = [], N = [], U = [], I = [], nx = 6, ny = 2;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const u = i / nx, v = j / ny, yy = y + (v - 0.5) * h, zz = z - s * (u - 0.5) * w;
    const p = sidePoint(s, cx, cy, cz, yy, zz, 0.009);
    P.push(...p); N.push(...normal([(p[0] - cx) / 0.25, (yy - cy) / 0.46 ** 2, (zz - cz) / 1.07242 ** 2]));
    U.push((tile % 4 + 0.025 + u * 0.95) / 4, (Math.floor(tile / 4) + 0.06 + (1 - v) * 0.88) / 8);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(m, P, N, U, I, true);
}

export function turned(part, center, angle) { return transform(part, { rotY: angle, about: center }); }

// Tiny rounding differences must not change a library asset's measured footprint.
export function fitCatalog(row) {
  const ps = allParts(), bb = bounds(ps.flatMap(p => p.positions));
  const desired = [row.w, row.h, row.d], scale = desired.map((v, k) => v / (bb.max[k] - bb.min[k]));
  const shift = [(bb.min[0] + bb.max[0]) / 2, bb.min[1], (bb.min[2] + bb.max[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - shift[k]) * scale[k];
      const n = normal(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
    // The kit repeats bevel vertices per face. Isotropic paint/metal can share those
    // vertices without changing the silhouette or normal; printed UVs remain separate.
    if (!p.decal && p.material !== 3 && p.material !== 12) {
      const map = new Map(), P = [], N = [], U = [], remap = [];
      for (let i = 0; i < p.positions.length / 3; i++) {
        const at = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
        const key = [...at, ...n].map(v => v.toFixed(7)).join(',');
        if (!map.has(key)) { map.set(key, P.length / 3); P.push(...at); N.push(...n); U.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
        remap.push(map.get(key));
      }
      p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
    }
  }
  const count = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`prp170 point budget: ${count}`);
}
