import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp241-source.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, n) => a.map((v) => v * n);
export const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

export function normals(positions, indices) {
  const N = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map((id) => positions.slice(id * 3, id * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  return N;
}

export function mesh(material, positions, indices, suppliedNormals) {
  const box = bounds(positions), N = suppliedNormals || normals(positions, indices);
  const uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    // Triplanar-style projection with a consistent small physical fur scale.
    const n = N.slice(i, i + 3).map(Math.abs), axis = n.indexOf(Math.max(...n));
    uvs.push(positions[i + (axis === 0 ? 2 : 0)] / .14, positions[i + (axis === 1 ? 2 : 1)] / .14);
  }
  const part = { material, positions, normals: N, uvs, indices, box };
  allParts().push(part);
  return part;
}

// Loop smoothing, fitted back to the individual source component's exact bounds.
// This keeps the source animal's proportions, ears, stance and horn placement.
export function refineComponent(component, material, passes = 0, smoothing = 1) {
  let P = component.positions.slice(), I = component.indices.slice();
  for (let pass = 0; pass < passes; pass++) {
    const vertices = Array.from({ length: P.length / 3 }, (_, i) => P.slice(i * 3, i * 3 + 3));
    const edges = new Map(), adjacent = vertices.map(() => new Set());
    const edgeKey = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
    for (let i = 0; i < I.length; i += 3) {
      const tri = I.slice(i, i + 3);
      for (let j = 0; j < 3; j++) {
        const a = tri[j], b = tri[(j + 1) % 3], opposite = tri[(j + 2) % 3], key = edgeKey(a, b);
        adjacent[a].add(b); adjacent[b].add(a);
        if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
        edges.get(key).opposite.push(opposite);
      }
    }
    const boundary = vertices.map(() => []);
    for (const e of edges.values()) if (e.opposite.length === 1) { boundary[e.a].push(e.b); boundary[e.b].push(e.a); }
    const next = vertices.map((p, i) => {
      if (boundary[i].length === 2) return add(mul(p, 1 - .25 * smoothing), mul(add(vertices[boundary[i][0]], vertices[boundary[i][1]]), .125 * smoothing));
      const n = adjacent[i].size, beta = n === 3 ? 3 / 16 : 3 / (8 * n);
      return add(mul(p, 1 - n * beta * smoothing), mul([...adjacent[i]].reduce((a, id) => add(a, vertices[id]), [0, 0, 0]), beta * smoothing));
    });
    for (const e of edges.values()) {
      const ends = add(vertices[e.a], vertices[e.b]);
      const p = e.opposite.length === 2 ? add(mul(ends, .5 - .125 * smoothing), mul(add(vertices[e.opposite[0]], vertices[e.opposite[1]]), .125 * smoothing)) : mul(ends, .5);
      e.id = next.length; next.push(p);
    }
    const nextI = [];
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = I.slice(i, i + 3), ab = edges.get(edgeKey(a, b)).id, bc = edges.get(edgeKey(b, c)).id, ca = edges.get(edgeKey(c, a)).id;
      nextI.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    P = next.flat(); I = nextI;
  }
  const got = bounds(P), original = component.box;
  P = P.map((v, i) => { const k = i % 3; return original.min[k] + (v - got.min[k]) * original.size[k] / got.size[k]; });
  const part = mesh(material, P, I);
  part.sourceIndex = component.index;
  return part;
}

export function ellipsoid(material, center, radius, longitude = 8, latitude = 6) {
  const P = [], N = [], I = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = Math.PI * j / latitude;
    for (let i = 0; i <= longitude; i++) {
      const theta = Math.PI * 2 * i / longitude;
      const p = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      P.push(...center.map((v, k) => v + p[k] * radius[k])); N.push(...unit(p.map((v, k) => v / radius[k])));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, I, N);
}

export function stroke(material, path, radius, sides = 5, taper = true) {
  const P = [], N = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
    const r = radius * (taper ? Math.sin(Math.PI * j / (path.length - 1)) * .8 + .2 : 1);
    for (let i = 0; i < sides; i++) {
      const angle = Math.PI * 2 * i / sides, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(path[j], mul(n, r))); N.push(...n);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, d, a, d, c);
  }
  return mesh(material, P, I, N);
}

// A point on the actual refined surface, suitable for fur creases and eyelids.
export function surface(part, origin, direction, lift = 0) {
  let best = Infinity, normal, point;
  const ray = unit(direction), P = part.positions;
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), determinant = dot(e1, h);
    if (Math.abs(determinant) < 1e-10) continue;
    const f = 1 / determinant, s = sub(origin, a), u = f * dot(s, h), q = cross(s, e1), v = f * dot(ray, q), t = f * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= best) continue;
    best = t;
    normal = unit(ids.reduce((n, id, j) => add(n, mul(part.normals.slice(id * 3, id * 3 + 3), [1 - u - v, u, v][j])), [0, 0, 0]));
    point = add(add(origin, mul(ray, t)), mul(normal, lift));
  }
  return point ? { point, normal } : null;
}

export function fitCatalog(row) {
  const parts = allParts(), box = bounds(parts.flatMap((p) => p.positions));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / box.size[k]);
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => { const k = i % 3; return (v - (k === 1 ? box.min[k] : box.center[k])) * scale[k]; });
    for (let i = 0; i < p.normals.length; i += 3) p.normals.splice(i, 3, ...unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    p.box = bounds(p.positions);
  }
  return scale;
}
