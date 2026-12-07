// Compact smooth geometry for this bicycle bundle. Every mesh is registered with the shared kit.
import { allParts } from '../../kit.mjs';

const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

export function register(material, positions, normals, uvs, indices, extra = {}) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max }, ...extra };
  allParts().push(part);
  return part;
}

// Shared corner vertices give a softly chamfered box in 24 points instead of a subdivided grid.
export function softBox(material, cx, cy, cz, w, h, d, radius = 0.003, uv = 0.25) {
  const half = [w / 2, h / 2, d / 2], centre = [cx, cy, cz];
  const r = Math.min(radius, ...half.map((v) => v * 0.92));
  const P = [], N = [], U = [], I = [], vertices = new Map();
  const vertex = (signs, axis) => {
    const key = signs.join(',') + ':' + axis;
    if (!vertices.has(key)) {
      const p = half.map((v, k) => signs[k] * (v - (k === axis ? 0 : r)));
      const n = [0, 0, 0]; n[axis] = signs[axis];
      vertices.set(key, P.length / 3); P.push(...add(p, centre)); N.push(...n);
      const axes = [0, 1, 2].filter((k) => k !== axis);
      U.push((p[axes[0]] + centre[axes[0]]) / uv, (p[axes[1]] + centre[axes[1]]) / uv);
    }
    return vertices.get(key);
  };
  const face = (ids, normal) => {
    const pts = ids.map((i) => P.slice(i * 3, i * 3 + 3));
    if (dot(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])), normal) < 0) ids.reverse();
    for (let i = 1; i < ids.length - 1; i++) I.push(ids[0], ids[i], ids[i + 1]);
  };
  for (let axis = 0; axis < 3; axis++) for (const side of [-1, 1]) {
    const axes = [0, 1, 2].filter((k) => k !== axis);
    const ids = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
      const signs = [0, 0, 0]; signs[axis] = side; signs[axes[0]] = a; signs[axes[1]] = b;
      return vertex(signs, axis);
    });
    const n = [0, 0, 0]; n[axis] = side; face(ids, n);
  }
  for (let along = 0; along < 3; along++) {
    const [a, b] = [0, 1, 2].filter((k) => k !== along);
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const low = [0, 0, 0]; low[along] = -1; low[a] = sa; low[b] = sb;
      const high = [...low]; high[along] = 1;
      const n = [0, 0, 0]; n[a] = sa; n[b] = sb;
      face([vertex(low, a), vertex(high, a), vertex(high, b), vertex(low, b)], n);
    }
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const signs = [sx, sy, sz]; face([0, 1, 2].map((k) => vertex(signs, k)), signs);
  }
  return register(material, P, N, U, I);
}

export function sweep(material, path, radius, { sides = 8, caps = true, closed = false, uv = 0.2 } = {}) {
  const P = [], N = [], U = [], I = [], count = path.length;
  let distance = 0;
  const frames = [];
  for (let j = 0; j < count; j++) {
    if (j) distance += Math.hypot(...sub(path[j], path[j - 1]));
    const before = path[j ? j - 1 : closed ? count - 1 : 0];
    const after = path[j < count - 1 ? j + 1 : closed ? 0 : count - 1];
    const tangent = unit(sub(after, before));
    const reference = Math.abs(tangent[0]) > 0.85 ? [0, 1, 0] : [1, 0, 0];
    const u = unit(cross(tangent, reference)), v = cross(tangent, u);
    frames.push({ tangent, u, v });
    const r = Array.isArray(radius) ? radius[j] : radius;
    for (let s = 0; s < sides; s++) {
      const angle = s / sides * Math.PI * 2, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(path[j], mul(n, r))); N.push(...n); U.push(s / sides, distance / uv);
    }
  }
  for (let j = 0; j < (closed ? count : count - 1); j++) for (let s = 0; s < sides; s++) {
    const a = j * sides + s, b = j * sides + (s + 1) % sides;
    const c = ((j + 1) % count) * sides + (s + 1) % sides, d = ((j + 1) % count) * sides + s;
    I.push(a, b, c, a, c, d);
  }
  if (caps && !closed) for (const end of [0, count - 1]) {
    const normal = mul(frames[end].tangent, end ? 1 : -1), base = P.length / 3;
    P.push(...path[end]); N.push(...normal); U.push(0.5, 0.5);
    for (let s = 0; s < sides; s++) {
      P.push(...P.slice((end * sides + s) * 3, (end * sides + s) * 3 + 3)); N.push(...normal);
      U.push(0.5 + Math.cos(s / sides * Math.PI * 2) * 0.5, 0.5 + Math.sin(s / sides * Math.PI * 2) * 0.5);
    }
    for (let s = 0; s < sides; s++) {
      const a = base + 1 + s, b = base + 1 + (s + 1) % sides;
      I.push(...(end ? [base, a, b] : [base, b, a]));
    }
  }
  return register(material, P, N, U, I);
}

export const rod = (material, a, b, r, options = {}) => sweep(material, [a, b], r, options);

// A revolved profile about x: profile entries are [axial offset, radius, axial normal, radial normal].
export function ring(material, centre, profile, { segments = 40, closed = true, uv = 0.14 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) {
    const [x, radius, nx, nr] = profile[j];
    for (let s = 0; s < segments; s++) {
      const a = s / segments * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      P.push(centre[0] + x, centre[1] + radius * c, centre[2] + radius * sn);
      N.push(nx, nr * c, nr * sn); U.push(a * radius / uv, j / profile.length);
    }
  }
  for (let j = 0; j < (closed ? profile.length : profile.length - 1); j++) for (let s = 0; s < segments; s++) {
    const ids = [j * segments + s, ((j + 1) % profile.length) * segments + s,
      ((j + 1) % profile.length) * segments + (s + 1) % segments, j * segments + (s + 1) % segments];
    const a = P.slice(ids[0] * 3, ids[0] * 3 + 3), b = P.slice(ids[1] * 3, ids[1] * 3 + 3), c = P.slice(ids[2] * 3, ids[2] * 3 + 3);
    const normal = N.slice(ids[0] * 3, ids[0] * 3 + 3);
    if (dot(cross(sub(b, a), sub(c, a)), normal) < 0) ids.reverse();
    I.push(ids[0], ids[1], ids[2], ids[0], ids[2], ids[3]);
  }
  return register(material, P, N, U, I);
}

export function annulus(material, x, y, z, outer, inner, thickness, segments = 32) {
  const t = thickness / 2;
  return ring(material, [x, y, z], [[-t, inner, -0.7, -0.7], [-t, outer, -0.7, 0.7],
    [t, outer, 0.7, 0.7], [t, inner, 0.7, -0.7]], { segments });
}

export function sticker(material, cell, cx, cy, cz, w, h, facing = '+x') {
  const frames = {
    '+x': [[0, 0, -1], [0, 1, 0], [1, 0, 0]], '-x': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]], '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
  };
  const [right, up, normal] = frames[facing], P = [], U = [];
  const [x, y, width, height] = cell;
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    P.push(...add([cx, cy, cz], add(mul(right, a * w / 2), mul(up, b * h / 2))));
    U.push((x + (a + 1) * width / 2) / 512, (y + (1 - b) * height / 2) / 256);
  }
  return register(material, P, [...normal, ...normal, ...normal, ...normal], U, [0, 1, 2, 0, 2, 3], { decal: true });
}

export function fitWidth(parts, width) {
  const lo = Math.min(...parts.map((p) => p.box.min[0])), hi = Math.max(...parts.map((p) => p.box.max[0]));
  const scale = width / (hi - lo), mid = (hi + lo) / 2;
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) p.positions[i] = (p.positions[i] - mid) * scale;
    p.box.min[0] = (p.box.min[0] - mid) * scale; p.box.max[0] = (p.box.max[0] - mid) * scale;
  }
}

export function saddle(material, y, z) {
  const outline = [[-0.030, -0.130], [0.030, -0.130], [0.045, -0.050], [0.085, 0.015],
    [0.100, 0.065], [0.087, 0.115], [0.040, 0.130], [-0.040, 0.130],
    [-0.087, 0.115], [-0.100, 0.065], [-0.085, 0.015], [-0.045, -0.050]];
  const layers = [[-0.0225, 0.86, -0.8], [-0.009, 1, -0.2], [0.012, 1, 0.25], [0.0225, 0.86, 0.9]];
  const P = [], N = [], U = [], I = [], n = outline.length;
  for (const [dy, scale, ny] of layers) for (const [x, dz] of outline) {
    const radial = unit([x, 0, dz * 0.45]), normal = unit([radial[0] * (1 - Math.abs(ny)), ny, radial[2] * (1 - Math.abs(ny))]);
    P.push(x * scale, y + dy, z + dz * scale); N.push(...normal); U.push(x / 0.12, dz / 0.12);
  }
  for (let j = 0; j < layers.length - 1; j++) for (let i = 0; i < n; i++) {
    const next = (i + 1) % n, a = j * n + i, b = j * n + next, c = (j + 1) * n + next, d = (j + 1) * n + i;
    I.push(a, c, b, a, d, c);
  }
  for (const top of [false, true]) {
    const centre = P.length / 3, start = top ? (layers.length - 1) * n : 0;
    P.push(0, y + (top ? 0.021 : -0.0225), z + 0.035); N.push(0, top ? 1 : -1, 0); U.push(0, 0);
    for (let i = 0; i < n; i++) I.push(...(top ? [centre, start + (i + 1) % n, start + i] : [centre, start + i, start + (i + 1) % n]));
  }
  const part = register(material, P, N, U, I);
  return { part, outline: outline.map(([x, dz]) => [x * 0.96, y + 0.015, z + dz * 0.96]) };
}
