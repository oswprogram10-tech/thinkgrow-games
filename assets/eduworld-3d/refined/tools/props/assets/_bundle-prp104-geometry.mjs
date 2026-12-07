import { allParts, roundedBox, cylinder, transform } from '../../kit.mjs';

export const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const unit = v => { const d = Math.hypot(...v) || 1; return v.map(x => x / d); };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function mesh(material, positions, indices, normals = null, uvs = null, options = {}) {
  if (!normals) {
    normals = positions.map(() => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map(j => positions.slice(3 * j, 3 * j + 3));
      const n = cross(b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k]));
      for (const j of indices.slice(i, i + 3)) for (let k = 0; k < 3; k++) normals[3 * j + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const part = { material, positions, normals, uvs: uvs || positions.flatMap((_, i) => i % 3 === 0 ? [positions[i], positions[i + 1]] : []), indices, ...options };
  refreshBounds(part);
  allParts().push(part);
  return part;
}

export function refreshBounds(p) {
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
}

export function originalPart(component, material, { smooth = true, uv = 1 } = {}) {
  const P = [], I = [], U = [], N = [], map = new Map();
  for (const v of component.vertices) {
    const key = v.position.map(x => x.toFixed(5)).join(',') + (smooth ? '' : '/' + v.normal.map(x => x.toFixed(4)).join(','));
    if (!map.has(key)) {
      map.set(key, P.length / 3); P.push(...v.position); N.push(...(v.normal || [0, 1, 0]));
      U.push(v.position[0] / uv, (Math.abs(v.normal?.[1] || 0) > 0.6 ? v.position[2] : v.position[1]) / uv);
    }
    I.push(map.get(key));
  }
  return mesh(material, P, I, smooth ? null : N, U);
}

export function ellipsoid(material, x, y, z, rx, ry, rz, { around = 16, rows = 8 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows * Math.PI;
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, s = Math.sin(t);
      P.push(x + rx * s * Math.cos(a), y + ry * Math.cos(t), z + rz * s * Math.sin(a));
      N.push(...unit([s * Math.cos(a) / rx, Math.cos(t) / ry, s * Math.sin(a) / rz]));
      U.push(i / around, j / rows);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + around + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, I, N, U);
}

export function line(material, a, b, radius, segments = 6) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta), d = unit(delta);
  const p = cylinder(material, 0, 0, 0, radius, length, { seg: segments, res: 20 });
  const u = unit(cross(Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0], d)), v = cross(u, d);
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = p.positions.slice(i, i + 3), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (a[k] + b[k]) / 2 + q[0] * u[k] + q[1] * d[k] + q[2] * v[k];
      p.normals[i + k] = n[0] * u[k] + n[1] * d[k] + n[2] * v[k];
    }
  }
  refreshBounds(p); return p;
}

export function torus(material, cx, cy, cz, rx, ry, tube, { segments = 48, sides = 6, start = 0, end = Math.PI * 2 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= segments; i++) {
    const a = start + (end - start) * i / segments;
    for (let j = 0; j <= sides; j++) {
      const b = 2 * Math.PI * j / sides;
      P.push(cx + (rx + tube * Math.cos(b)) * Math.cos(a), cy + (ry + tube * Math.cos(b)) * Math.sin(a), cz + tube * Math.sin(b));
      N.push(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)); U.push(i / segments, j / sides);
    }
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return mesh(material, P, I, N, U);
}

export function disc(material, cx, cy, z0, z1, rx, ry, { bevel = .002, segments = 48, frontMaterial = material, backMaterial = material, frontCell = null, backCell = null } = {}) {
  const f = Math.min(.15, bevel / Math.min(rx, ry)), rings = [[z0, 1 - f], [z0 + bevel, 1], [z1 - bevel, 1], [z1, 1 - f]];
  const P = [], U = [], I = [];
  for (const [z, r] of rings) for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2; P.push(cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a), z); U.push(i / segments, z / .1);
  }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1; I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  mesh(material, P, I, null, U);
  for (const [z, facing, m, cell] of [[z0, -1, backMaterial, backCell], [z1, 1, frontMaterial, frontCell]]) {
    const ps = [cx, cy, z], ns = [0, 0, facing], us = [cell ? (cell[0] + .5) / 3 : .5, cell ? (cell[1] + .5) / 3 : .5], ix = [];
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, x = Math.cos(a), y = Math.sin(a);
      ps.push(cx + rx * (1 - f) * x, cy + ry * (1 - f) * y, z); ns.push(0, 0, facing);
      const u = .5 + (facing > 0 ? x : -x) * .5, v = .5 - y * .5;
      us.push(cell ? (cell[0] + u) / 3 : u, cell ? (cell[1] + v) / 3 : v);
      if (i) ix.push(...(facing > 0 ? [0, i, i + 1] : [0, i + 1, i]));
    }
    mesh(m, ps, ix, ns, us);
  }
}

export function cuboid(component, material, radius = .002) {
  const c = component.min.map((v, k) => (v + component.max[k]) / 2);
  const axes = [];
  for (const v of component.vertices) if (v.normal && !axes.some(n => Math.abs(dot(n, v.normal)) > .99)) axes.push(unit(v.normal));
  if (axes.length !== 3) throw Error('Expected an oriented cuboid');
  const sorted = axes.map(axis => ({ axis, size: Math.max(...component.vertices.map(v => dot(v.position, axis))) - Math.min(...component.vertices.map(v => dot(v.position, axis))) })).sort((a, b) => a.size - b.size);
  let y = sorted[2].axis.map(v => v * (sorted[2].axis[1] < 0 ? -1 : 1));
  let x = sorted[1].axis.map(v => v * (sorted[1].axis[0] < 0 ? -1 : 1));
  let z = unit(cross(x, y));
  if (z[2] < 0) { x = x.map(v => -v); z = z.map(v => -v); }
  const dims = [sorted[1].size, sorted[2].size, sorted[0].size];
  const p = roundedBox(material, 0, 0, 0, ...dims, radius, { seg: 2, res: 10, uv: .05 });
  const place = q => c.map((v, k) => v + q[0] * x[k] + q[1] * y[k] + q[2] * z[k]);
  for (let i = 0; i < p.positions.length; i += 3) {
    const q = place(p.positions.slice(i, i + 3)), n = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { p.positions[i + k] = q[k]; p.normals[i + k] = n[0] * x[k] + n[1] * y[k] + n[2] * z[k]; }
  }
  refreshBounds(p); return { part: p, center: c, axes: [x, y, z], dims, place };
}

export function foliageCone(component, material) {
  const tip = component.vertices.reduce((a, b) => a.position[1] > b.position[1] ? a : b).position;
  const [cx, top, cz] = tip, bottom = component.min[1], height = top - bottom;
  const rx = (component.max[0] - component.min[0]) / 2, rz = (component.max[2] - component.min[2]) / 2;
  const profile = [[0, .93], [.035, 1], [.10, .96], [.36, .71], [.66, .40], [.90, .13], [1, 0]], P = [], U = [], I = [], segments = 16;
  for (const [y, r] of profile) for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2; P.push(cx + rx * r * Math.cos(a), bottom + y * height, cz + rz * r * Math.sin(a)); U.push(i / segments, y);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1; I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const part = mesh(material, P, I, null, U);
  const ps = [cx, bottom, cz], ns = [0, -1, 0], us = [.5, .5], is = [];
  for (let i = 0; i <= segments; i++) { const a = i / segments * Math.PI * 2; ps.push(cx + rx * .93 * Math.cos(a), bottom, cz + rz * .93 * Math.sin(a)); ns.push(0, -1, 0); us.push(.5 + .5 * Math.cos(a), .5 + .5 * Math.sin(a)); if (i) is.push(0, i, i + 1); }
  mesh(material, ps, is, ns, us); return part;
}

export function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k]; p.normals[i + k] = n[k]; }
    }
    refreshBounds(p);
  }
}
