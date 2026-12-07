import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp257-source.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, n) => a.map((v) => v * n);
export const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

export function normals(positions, indices) {
  const N = Array(positions.length).fill(0);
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
  const box = bounds(positions), N = suppliedNormals || normals(positions, indices), uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const n = N.slice(i, i + 3).map(Math.abs), axis = n.indexOf(Math.max(...n));
    uvs.push(positions[i + (axis === 0 ? 2 : 0)] / .12, positions[i + (axis === 1 ? 2 : 1)] / .12);
  }
  const part = { material, positions, normals: N, uvs, indices, box };
  allParts().push(part);
  return part;
}

function smoothOnce(component, strength = .64) {
  const V = Array.from({ length: component.positions.length / 3 }, (_, i) => component.positions.slice(i * 3, i * 3 + 3));
  const I = component.indices, edges = new Map(), adjacent = V.map(() => new Set());
  const key = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
  for (let i = 0; i < I.length; i += 3) {
    const tri = I.slice(i, i + 3);
    for (let j = 0; j < 3; j++) {
      const a = tri[j], b = tri[(j + 1) % 3], opposite = tri[(j + 2) % 3], k = key(a, b);
      adjacent[a].add(b); adjacent[b].add(a);
      if (!edges.has(k)) edges.set(k, { a, b, opposite: [] });
      edges.get(k).opposite.push(opposite);
    }
  }
  const boundary = V.map(() => []);
  for (const e of edges.values()) if (e.opposite.length === 1) { boundary[e.a].push(e.b); boundary[e.b].push(e.a); }
  const moved = V.map((p, i) => {
    if (boundary[i].length === 2) return add(mul(p, 1 - .25 * strength), mul(add(V[boundary[i][0]], V[boundary[i][1]]), .125 * strength));
    const n = adjacent[i].size, beta = n === 3 ? 3 / 16 : (n ? 3 / (8 * n) : 0);
    return add(mul(p, 1 - n * beta * strength), mul([...adjacent[i]].reduce((a, id) => add(a, V[id]), [0, 0, 0]), beta * strength));
  });
  for (const e of edges.values()) {
    const ends = add(V[e.a], V[e.b]);
    e.id = moved.length;
    moved.push(e.opposite.length === 2
      ? add(mul(ends, .5 - .125 * strength), mul(add(V[e.opposite[0]], V[e.opposite[1]]), .125 * strength))
      : mul(ends, .5));
  }
  const next = [];
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3), ab = edges.get(key(a, b)).id, bc = edges.get(key(b, c)).id, ca = edges.get(key(c, a)).id;
    next.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
  }
  const raw = moved.flat(), before = bounds(component.positions), after = bounds(raw);
  const fitted = raw.map((v, i) => { const k = i % 3; return before.min[k] + (v - after.min[k]) * before.size[k] / (after.size[k] || 1); });
  return { positions: fitted, indices: next };
}

export function sourcePart(component, material, smooth = false) {
  const geometry = smooth ? smoothOnce(component) : { positions: component.positions.slice(), indices: component.indices.slice() };
  return mesh(material, geometry.positions, geometry.indices);
}

function distanceSq(a, b) { return a.reduce((n, v, i) => n + (v - b[i]) ** 2, 0); }

// Keep multicolour face and coat patches on their original triangles; each face is
// assigned the nearest source vertex-colour cluster rather than recoloured globally.
export function sourceColourParts(component, materialFor) {
  const palette = [...new Map(component.colors.map((c) => [c.map((v) => v.toFixed(6)).join(','), c])).values()];
  const groups = new Map(palette.map((_, i) => [i, []]));
  for (let i = 0; i < component.indices.length; i += 3) {
    const tri = component.indices.slice(i, i + 3), avg = [0, 1, 2].map((k) => tri.reduce((s, id) => s + component.colors[id][k] / 3, 0));
    let chosen = 0;
    for (let j = 1; j < palette.length; j++) if (distanceSq(avg, palette[j]) < distanceSq(avg, palette[chosen])) chosen = j;
    groups.get(chosen).push(...tri);
  }
  const made = [];
  for (const [i, indices] of groups) {
    if (!indices.length) continue;
    const used = [...new Set(indices)], remap = new Map(used.map((id, j) => [id, j]));
    made.push(mesh(materialFor(palette[i]), used.flatMap((id) => component.positions.slice(id * 3, id * 3 + 3)), indices.map((id) => remap.get(id))));
  }
  return made;
}

export function surface(part, origin, direction, lift = 0) {
  if (!part) return null;
  let best = Infinity, point;
  const ray = unit(direction), P = part.positions;
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), determinant = dot(e1, h);
    if (Math.abs(determinant) < 1e-10) continue;
    const f = 1 / determinant, s = sub(origin, a), u = f * dot(s, h), q = cross(s, e1), v = f * dot(ray, q), t = f * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= best) continue;
    best = t;
    let n = unit(cross(e1, e2));
    if (dot(n, ray) > 0) n = mul(n, -1);
    point = add(add(origin, mul(ray, t)), mul(n, lift));
  }
  return point;
}

export function stroke(material, path, radius, sides = 5, taper = true) {
  if (path.length < 2) return null;
  const P = [], N = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = unit(cross(axis, u));
    const r = radius * (taper ? .48 + .52 * Math.sin(Math.PI * j / (path.length - 1)) : 1);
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

export function fitCatalog(row) {
  const parts = allParts(), box = bounds(parts.flatMap((p) => p.positions));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / box.size[k]);
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => { const k = i % 3; return (v - (k === 1 ? box.min[k] : box.center[k])) * scale[k]; });
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals[i] = n[0]; p.normals[i + 1] = n[1]; p.normals[i + 2] = n[2];
    }
    p.box = bounds(p.positions);
  }
  return scale;
}
