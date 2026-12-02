import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp251-source.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, t) => a.map((v) => v * t);
export const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);

export function mesh(material, positions, indices, { uv, normals } = {}) {
  const box = bounds(positions);
  if (!normals) {
    normals = positions.map(() => 0);
    for (let t = 0; t < indices.length; t += 3) {
      const ids = indices.slice(t, t + 3), p = ids.map((i) => positions.slice(i * 3, i * 3 + 3));
      const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
      for (const i of ids) for (let k = 0; k < 3; k++) normals[i * 3 + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const p = positions.slice(i, i + 3);
    uvs.push(...(uv ? uv(p, box) : [(p[0] - box.min[0]) / (box.size[0] || 1) + (p[2] - box.min[2]) / (box.size[2] || 1) * 0.4,
      1 - (p[1] - box.min[1]) / (box.size[1] || 1)]));
  }
  const part = { material, positions, normals, uvs, indices, box: { min: box.min, max: box.max } };
  allParts().push(part);
  return part;
}

function fit(positions, target) {
  const got = bounds(positions);
  return positions.map((v, i) => {
    const k = i % 3;
    return target.center[k] + (v - got.center[k]) * (target.size[k] / (got.size[k] || 1));
  });
}

// Solve for the original ellipsoid, including its rotation, rather than guessing its radii.
function quadric(source) {
  const a = Array.from({ length: 6 }, () => Array(7).fill(0));
  const scale = source.size.map((v) => v / 2);
  for (let i = 0; i < source.positions.length; i += 3) {
    const [x, y, z] = source.positions.slice(i, i + 3).map((v, k) => (v - source.center[k]) / scale[k]);
    const q = [x * x, y * y, z * z, 2 * x * y, 2 * x * z, 2 * y * z];
    for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) a[r][c] += q[r] * q[c]; a[r][6] += q[r]; }
  }
  for (let i = 0; i < 6; i++) {
    let pivot = i;
    for (let r = i + 1; r < 6; r++) if (Math.abs(a[r][i]) > Math.abs(a[pivot][i])) pivot = r;
    [a[i], a[pivot]] = [a[pivot], a[i]];
    const d = a[i][i];
    for (let c = i; c < 7; c++) a[i][c] /= d;
    for (let r = 0; r < 6; r++) if (r !== i) { const f = a[r][i]; for (let c = i; c < 7; c++) a[r][c] -= f * a[i][c]; }
  }
  const q = a.map((r) => r[6]);
  return (p) => {
    const u = p.map((v, k) => (v - source.center[k]) / scale[k]), [x, y, z] = u;
    const length = Math.sqrt(q[0] * x * x + q[1] * y * y + q[2] * z * z + 2 * q[3] * x * y + 2 * q[4] * x * z + 2 * q[5] * y * z);
    return u.map((v, k) => source.center[k] + v * scale[k] / length);
  };
}

export function refinePart(source, material, { subdivision = 0, ellipsoid = false, uv } = {}) {
  let vertices = [], indices = [];
  const ids = new Map();
  for (let i = 0; i < source.positions.length; i += 3) {
    const p = source.positions.slice(i, i + 3), key = p.map((v) => v.toFixed(7)).join(',');
    if (!ids.has(key)) { ids.set(key, vertices.length); vertices.push(p); }
    indices.push(ids.get(key));
  }
  const project = ellipsoid ? quadric(source) : null;
  for (let step = 0; step < subdivision; step++) {
    const edges = new Map(), neighbors = vertices.map(() => new Set()), boundary = vertices.map(() => []);
    const edgeKey = (a, b) => a < b ? `${a}/${b}` : `${b}/${a}`;
    for (let t = 0; t < indices.length; t += 3) {
      const tri = indices.slice(t, t + 3);
      for (let e = 0; e < 3; e++) {
        const a = tri[e], b = tri[(e + 1) % 3], c = tri[(e + 2) % 3], key = edgeKey(a, b);
        if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
        edges.get(key).opposite.push(c); neighbors[a].add(b); neighbors[b].add(a);
      }
    }
    for (const { a, b, opposite } of edges.values()) if (opposite.length === 1) { boundary[a].push(b); boundary[b].push(a); }
    const next = vertices.map((p, i) => {
      if (project) return p;
      if (boundary[i].length === 2) return add(mul(p, 0.75), mul(add(vertices[boundary[i][0]], vertices[boundary[i][1]]), 0.125));
      const ns = [...neighbors[i]], beta = ns.length === 3 ? 3 / 16 : 3 / (8 * ns.length);
      return add(mul(p, 1 - beta * ns.length), mul(ns.reduce((s, n) => add(s, vertices[n]), [0, 0, 0]), beta));
    });
    for (const edge of edges.values()) {
      const { a, b, opposite } = edge;
      let p = mix(vertices[a], vertices[b], 0.5);
      if (project) p = project(p);
      else if (opposite.length === 2) p = add(mul(add(vertices[a], vertices[b]), 3 / 8), mul(add(vertices[opposite[0]], vertices[opposite[1]]), 1 / 8));
      edge.index = next.length; next.push(p);
    }
    const out = [];
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = indices.slice(t, t + 3), ab = edges.get(edgeKey(a, b)).index, bc = edges.get(edgeKey(b, c)).index, ca = edges.get(edgeKey(c, a)).index;
      out.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    vertices = next; indices = out;
  }
  return mesh(material, fit(vertices.flat(), source), indices, { uv });
}

export function ellipsoid(material, center, size, { rings = 4, segments = 8, rotY = 0 } = {}) {
  const p = [], indices = [], c = Math.cos(rotY), s = Math.sin(rotY);
  const place = (x, y, z) => p.push(center[0] + x * c + z * s, center[1] + y, center[2] - x * s + z * c);
  place(0, size[1] / 2, 0);
  for (let j = 1; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = i / segments * Math.PI * 2, v = j / rings * Math.PI;
    place(Math.sin(v) * Math.cos(a) * size[0] / 2, Math.cos(v) * size[1] / 2, Math.sin(v) * Math.sin(a) * size[2] / 2);
  }
  const bottom = p.length / 3; place(0, -size[1] / 2, 0);
  for (let i = 0; i < segments; i++) {
    const n = (i + 1) % segments;
    indices.push(0, 1 + n, 1 + i);
    for (let j = 0; j < rings - 2; j++) {
      const a = 1 + j * segments + i, b = 1 + j * segments + n;
      indices.push(a, b, b + segments, a, b + segments, a + segments);
    }
    indices.push(bottom, 1 + (rings - 2) * segments + i, 1 + (rings - 2) * segments + n);
  }
  return mesh(material, p, indices);
}

export function tube(material, path, radii, sides = 5) {
  if (path.length < 2) return;
  const positions = [], indices = [];
  for (let i = 0; i < path.length; i++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const u = unit(cross(tangent, Math.abs(tangent[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0])), v = cross(tangent, u);
    const r = Array.isArray(radii) ? radii[i] : radii;
    for (let k = 0; k < sides; k++) {
      const a = k / sides * Math.PI * 2;
      positions.push(...add(path[i], add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))));
    }
    if (i) for (let k = 0; k < sides; k++) {
      const a = (i - 1) * sides + k, b = (i - 1) * sides + (k + 1) % sides;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  const base = positions.length / 3;
  positions.push(...path[0], ...path.at(-1));
  for (let k = 0; k < sides; k++) {
    indices.push(base, (k + 1) % sides, k);
    indices.push(base + 1, (path.length - 1) * sides + k, (path.length - 1) * sides + (k + 1) % sides);
  }
  return mesh(material, positions, indices);
}

// Cast onto the real refined surface so feather work and facial details cannot float.
export function surface(part, axis, sign, coordinates, offset = 0) {
  const plane = [0, 1, 2].filter((k) => k !== axis), positions = part.positions;
  let best = sign > 0 ? -Infinity : Infinity, result;
  for (let t = 0; t < part.indices.length; t += 3) {
    const p = part.indices.slice(t, t + 3).map((i) => positions.slice(i * 3, i * 3 + 3));
    const [a, b] = plane, det = (p[1][b] - p[2][b]) * (p[0][a] - p[2][a]) + (p[2][a] - p[1][a]) * (p[0][b] - p[2][b]);
    if (Math.abs(det) < 1e-14) continue;
    const u = ((p[1][b] - p[2][b]) * (coordinates[a] - p[2][a]) + (p[2][a] - p[1][a]) * (coordinates[b] - p[2][b])) / det;
    const v = ((p[2][b] - p[0][b]) * (coordinates[a] - p[2][a]) + (p[0][a] - p[2][a]) * (coordinates[b] - p[2][b])) / det, w = 1 - u - v;
    if (Math.min(u, v, w) < -1e-6) continue;
    const value = p[0][axis] * u + p[1][axis] * v + p[2][axis] * w;
    if ((value - best) * sign <= 0) continue;
    best = value; result = coordinates.slice(); result[axis] = value + sign * offset;
  }
  return result;
}

export function section(part, axis, level) {
  const points = [];
  for (let t = 0; t < part.indices.length; t += 3) {
    const p = part.indices.slice(t, t + 3).map((i) => part.positions.slice(i * 3, i * 3 + 3));
    for (let k = 0; k < 3; k++) {
      const a = p[k], b = p[(k + 1) % 3];
      if ((a[axis] - level) * (b[axis] - level) <= 0 && Math.abs(a[axis] - b[axis]) > 1e-9) points.push(...mix(a, b, (level - a[axis]) / (b[axis] - a[axis])));
    }
  }
  return points.length ? bounds(points) : null;
}

export function feather(material, part, axis, sign, start, end, width, lift) {
  const plane = [0, 1, 2].filter((k) => k !== axis), d = sub(end, start), side = [0, 0, 0];
  side[plane[0]] = -d[plane[1]]; side[plane[1]] = d[plane[0]];
  const transverse = unit(side), p = [], indices = [];
  for (let j = 0; j < 5; j++) {
    const t = 0.04 + j * 0.23, center = mix(start, end, t), breadth = Math.pow(Math.sin(t * Math.PI), 0.7) * width / 2;
    for (let k = -1; k <= 1; k++) {
      const at = surface(part, axis, sign, add(center, mul(transverse, k * breadth)), lift * (k === 0 ? 1 : 0.07));
      if (!at) return;
      p.push(...at);
    }
    if (j) for (let k = 0; k < 2; k++) {
      const a = (j - 1) * 3 + k, b = a + 1, c = b + 3, e = a + 3;
      // The two projected axes have alternating handedness.
      const reverse = (axis === 1 ? -1 : 1) * sign > 0;
      indices.push(...(reverse ? [a, c, b, a, e, c] : [a, b, c, a, c, e]));
    }
  }
  return mesh(material, p, indices);
}

export function roundedBill(source, material, tipMaterial, stations) {
  const p = [], indices = [], sides = 12;
  const smoothStations = [];
  for (let i = 0; i < stations.length - 1; i++) for (let step = 0; step < 3; step++) {
    const t = step / 3, a = stations[Math.max(0, i - 1)], b = stations[i], c = stations[i + 1], d = stations[Math.min(stations.length - 1, i + 2)];
    smoothStations.push(b.map((v, k) => k === 0 ? v * (1 - t) + c[k] * t :
      0.5 * (2 * v + (-a[k] + c[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (-a[k] + 3 * v - 3 * c[k] + d[k]) * t * t * t)));
  }
  smoothStations.push(stations.at(-1));
  for (let j = 0; j < smoothStations.length; j++) {
    const [z, halfWidth, yBottom, yTop] = smoothStations[j];
    for (let k = 0; k < sides; k++) {
      const a = k / sides * Math.PI * 2;
      // A rounded, broad-sided bill keeps the original paddle/wedge profile.
      const soft = (v) => Math.sign(v) * Math.abs(v) ** 0.72;
      p.push(source.center[0] + halfWidth * soft(Math.cos(a)), (yTop + yBottom) / 2 + (yTop - yBottom) / 2 * soft(Math.sin(a)), z);
    }
    if (j) for (let k = 0; k < sides; k++) {
      const a = (j - 1) * sides + k, b = (j - 1) * sides + (k + 1) % sides;
      indices.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  const fitted = fit(p, source), body = mesh(material, fitted, indices);
  const ring = fitted.slice(-sides * 3), center = bounds(ring).center, capIndices = [];
  for (let k = 0; k < sides; k++) capIndices.push(sides, k, (k + 1) % sides);
  mesh(tipMaterial ?? material, [...ring, ...center], capIndices);
  return body;
}

export function normalizeToCatalog(row) {
  const parts = allParts(), got = bounds(parts.flatMap((p) => p.positions)), target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / got.size[k]);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - got.center[k]) * scale[k] + (k === 1 ? row.h / 2 : 0);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    const b = bounds(part.positions); part.box = { min: b.min, max: b.max };
  }
}
