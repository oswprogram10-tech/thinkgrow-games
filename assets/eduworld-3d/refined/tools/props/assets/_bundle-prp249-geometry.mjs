import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp249-source.mjs';

const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, n) => a.map((v) => v * n);
const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

function normals(positions, indices) {
  const N = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map((id) => positions.slice(id * 3, id * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) {
    const n = unit(N.slice(i, i + 3));
    N[i] = n[0]; N[i + 1] = n[1]; N[i + 2] = n[2];
  }
  return N;
}

export function mesh(material, positions, indices, suppliedNormals) {
  const N = suppliedNormals || normals(positions, indices), uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const n = N.slice(i, i + 3).map(Math.abs), axis = n.indexOf(Math.max(...n));
    uvs.push(positions[i + (axis === 0 ? 2 : 0)] / .14, positions[i + (axis === 1 ? 2 : 1)] / .14);
  }
  const part = { material, positions, normals: N, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function subdivide(P, I) {
  const vertices = Array.from({ length: P.length / 3 }, (_, i) => P.slice(i * 3, i * 3 + 3));
  const edges = new Map(), adjacent = vertices.map(() => new Set());
  const keyOf = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
  for (let i = 0; i < I.length; i += 3) {
    const tri = I.slice(i, i + 3);
    for (let j = 0; j < 3; j++) {
      const a = tri[j], b = tri[(j + 1) % 3], opposite = tri[(j + 2) % 3], key = keyOf(a, b);
      adjacent[a].add(b); adjacent[b].add(a);
      if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
      edges.get(key).opposite.push(opposite);
    }
  }
  const boundary = vertices.map(() => []);
  for (const edge of edges.values()) if (edge.opposite.length === 1) {
    boundary[edge.a].push(edge.b); boundary[edge.b].push(edge.a);
  }
  const next = vertices.map((p, i) => {
    if (boundary[i].length === 2) return add(mul(p, .75), mul(add(vertices[boundary[i][0]], vertices[boundary[i][1]]), .125));
    const n = adjacent[i].size, beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    return add(mul(p, 1 - n * beta), mul([...adjacent[i]].reduce((a, id) => add(a, vertices[id]), [0, 0, 0]), beta));
  });
  for (const edge of edges.values()) {
    const ends = add(vertices[edge.a], vertices[edge.b]);
    const p = edge.opposite.length === 2
      ? add(mul(ends, .375), mul(add(vertices[edge.opposite[0]], vertices[edge.opposite[1]]), .125))
      : mul(ends, .5);
    edge.id = next.length; next.push(p);
  }
  const nextI = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3), ab = edges.get(keyOf(a, b)).id, bc = edges.get(keyOf(b, c)).id, ca = edges.get(keyOf(c, a)).id;
    nextI.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  return { positions: next.flat(), indices: nextI };
}

export function refineComponent(component, material, passes = 1) {
  let P = component.positions.slice(), I = component.indices.slice();
  for (let i = 0; i < passes; i++) ({ positions: P, indices: I } = subdivide(P, I));
  const got = bounds(P), expected = component.box;
  P = P.map((v, i) => { const k = i % 3; return expected.min[k] + (v - got.min[k]) * expected.size[k] / got.size[k]; });
  const part = mesh(material, P, I);
  part.sourceIndex = component.index;
  return part;
}

export function stroke(material, path, radius, sides = 5, taper = true) {
  if (path.length < 2 || radius <= 0) return null;
  const P = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
    const r = radius * (taper ? Math.sin(Math.PI * j / (path.length - 1)) * .72 + .28 : 1);
    for (let i = 0; i < sides; i++) {
      const a = Math.PI * 2 * i / sides;
      P.push(...add(path[j], mul(add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), r)));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, d, a, d, c);
  }
  return mesh(material, P, I);
}

export function ellipsoid(material, center, radius, longitude = 8, latitude = 5) {
  const P = [], N = [], I = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = Math.PI * j / latitude;
    for (let i = 0; i <= longitude; i++) {
      const theta = Math.PI * 2 * i / longitude, n = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      P.push(...center.map((v, k) => v + n[k] * radius[k]));
      N.push(...unit(n.map((v, k) => v / radius[k])));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, I, N);
}

export function surface(part, origin, direction, lift = 0) {
  const ray = unit(direction), P = part.positions;
  let best = Infinity, hit = null;
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), det = dot(e1, h);
    if (Math.abs(det) < 1e-10) continue;
    const f = 1 / det, s = sub(origin, a), u = f * dot(s, h), q = cross(s, e1), v = f * dot(ray, q), t = f * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= best) continue;
    best = t;
    const w = 1 - u - v, n = unit([0, 1, 2].map((k) =>
      part.normals[ids[0] * 3 + k] * w + part.normals[ids[1] * 3 + k] * u + part.normals[ids[2] * 3 + k] * v));
    hit = { point: add(add(origin, mul(ray, t)), mul(n, lift)), normal: n };
  }
  return hit;
}

export function fitCatalog(row) {
  const parts = allParts(), all = bounds(parts.flatMap((p) => p.positions));
  const scale = [row.w / all.size[0], row.h / all.size[1], row.d / all.size[2]];
  for (const part of parts) {
    part.positions = part.positions.map((v, i) => {
      const k = i % 3;
      return (v - (k === 1 ? all.min[k] : all.center[k])) * scale[k];
    });
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals[i] = n[0]; part.normals[i + 1] = n[1]; part.normals[i + 2] = n[2];
    }
    part.box = bounds(part.positions);
  }
  return scale;
}
