import { allParts } from '../../kit.mjs';
import { bounds } from './_bundle-prp247-source.mjs';

export const add = (a, b) => a.map((v, k) => v + b[k]);
export const sub = (a, b) => a.map((v, k) => v - b[k]);
export const mul = (a, n) => a.map((v) => v * n);
export const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

export function normals(positions, indices) {
  const result = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map((id) => positions.slice(id * 3, id * 3 + 3));
    const n = cross(sub(b, a), sub(c, a));
    for (const id of indices.slice(i, i + 3)) for (let k = 0; k < 3; k++) result[id * 3 + k] += n[k];
  }
  for (let i = 0; i < result.length; i += 3) {
    const n = unit(result.slice(i, i + 3));
    result[i] = n[0]; result[i + 1] = n[1]; result[i + 2] = n[2];
  }
  return result;
}

export function mesh(material, positions, indices, suppliedNormals) {
  const box = bounds(positions), N = suppliedNormals || normals(positions, indices), uvs = [];
  for (let i = 0; i < positions.length; i += 3) {
    const n = N.slice(i, i + 3).map(Math.abs), axis = n.indexOf(Math.max(...n));
    uvs.push(positions[i + (axis === 0 ? 2 : 0)] / 0.14, positions[i + (axis === 1 ? 2 : 1)] / 0.14);
  }
  const part = { material, positions, normals: N, uvs, indices, box };
  allParts().push(part);
  return part;
}

/** A compact rounded organic detail, used for embedded nostrils and freckles. */
export function ellipsoid(material, center, radii, longitude = 6, latitude = 4) {
  const P = [], N = [], I = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      P.push(center[0] + radii[0] * cp * ct, center[1] + radii[1] * sp, center[2] + radii[2] * cp * st);
      N.push(...unit([cp * ct / radii[0], sp / radii[1], cp * st / radii[2]]));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return mesh(material, P, I, N);
}

export function sourcePigments(part, colors, base) {
  const pigment = colors.flatMap((color) => color.map((value, k) => value / base[k]));
  let baked = pigment.slice();
  Object.defineProperty(part, 'colors', {
    enumerable: true,
    get: () => baked,
    set: (occlusion) => { baked = occlusion.map((value, i) => value * pigment[i]); },
  });
  return part;
}

export function smoothPatchedBody(component, material) {
  const b = component.box;
  const part = ellipsoid(material, b.center, b.size.map((v) => v / 2), 64, 32);
  const original = { positions: component.positions, indices: component.indices,
    normals: normals(component.positions, component.indices) };
  const colors = [];
  for (let i = 0; i < part.positions.length; i += 3) {
    const point = part.positions.slice(i, i + 3), outward = unit(sub(point, b.center));
    const origin = add(b.center, mul(outward, Math.max(...b.size) * 2));
    const hit = surface(original, origin, mul(outward, -1));
    colors.push(hit ? [0, 1, 2].map((k) => hit.ids.reduce((sum, id, j) =>
      sum + (component.faceColors?.[hit.triangleIndex]?.[j]?.[k] ?? component.colors[id][k]) * hit.weights[j], 0)) : component.base.slice());
  }
  part.sourceIndex = component.index;
  return sourcePigments(part, colors, component.base);
}

// One Loop pass softens the source's broad polygon facets, then the result is
// fitted to that source component's own exact box so ears, limbs and features
// retain their original centres and dimensions.
export function refineComponent(component, material, passes = 0, smoothing = 1, materialForColor = null, preserveVertexColors = false) {
  let P = component.positions.slice(), I = component.indices.slice(), C = component.colors.map((color) => color.slice());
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
    for (const edge of edges.values()) if (edge.opposite.length === 1) {
      boundary[edge.a].push(edge.b); boundary[edge.b].push(edge.a);
    }
    const blend = (a, wa, b, wb, c, wc) => a.map((v, k) => v * wa + b[k] * wb + c[k] * wc);
    const next = vertices.map((point, i) => {
      if (boundary[i].length === 2) return add(mul(point, 1 - 0.25 * smoothing),
        mul(add(vertices[boundary[i][0]], vertices[boundary[i][1]]), 0.125 * smoothing));
      const n = adjacent[i].size, beta = n === 3 ? 3 / 16 : 3 / (8 * n);
      return add(mul(point, 1 - n * beta * smoothing),
        mul([...adjacent[i]].reduce((sum, id) => add(sum, vertices[id]), [0, 0, 0]), beta * smoothing));
    });
    const nextColors = C.map((color, i) => {
      if (boundary[i].length === 2) return color.map((v, k) => v * (1 - 0.25 * smoothing) +
        (C[boundary[i][0]][k] + C[boundary[i][1]][k]) * 0.125 * smoothing);
      const n = adjacent[i].size, beta = n === 3 ? 3 / 16 : 3 / (8 * n);
      return color.map((v, k) => v * (1 - n * beta * smoothing) +
        [...adjacent[i]].reduce((sum, id) => sum + C[id][k], 0) * beta * smoothing);
    });
    for (const edge of edges.values()) {
      const ends = add(vertices[edge.a], vertices[edge.b]);
      const point = edge.opposite.length === 2
        ? add(mul(ends, 0.5 - 0.125 * smoothing), mul(add(vertices[edge.opposite[0]], vertices[edge.opposite[1]]), 0.125 * smoothing))
        : mul(ends, 0.5);
      edge.id = next.length; next.push(point);
      nextColors.push(C[edge.a].map((v, k) => edge.opposite.length === 2
        ? v * (0.5 - 0.125 * smoothing) + C[edge.b][k] * (0.5 - 0.125 * smoothing) +
          (C[edge.opposite[0]][k] + C[edge.opposite[1]][k]) * 0.125 * smoothing
        : (v + C[edge.b][k]) * 0.5));
    }
    const nextIndices = [];
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = I.slice(i, i + 3);
      const ab = edges.get(edgeKey(a, b)).id, bc = edges.get(edgeKey(b, c)).id, ca = edges.get(edgeKey(c, a)).id;
      nextIndices.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    P = next.flat(); C = nextColors; I = nextIndices;
  }
  const fitted = bounds(P), original = component.box;
  P = P.map((v, i) => { const k = i % 3; return original.min[k] + (v - fitted.min[k]) * original.size[k] / fitted.size[k]; });
  if (preserveVertexColors) {
    const part = mesh(material, P, I);
    // The kit supplies AO through this standard color property after make().
    // Preserve the measured source vertex pigments while multiplying that AO,
    // so smooth patches retain their original position and interpolated edge.
    sourcePigments(part, C, component.base);
    part.sourceIndex = component.index;
    return part;
  }
  if (component.palette.length < 2 || !materialForColor) {
    const part = mesh(material, P, I);
    part.sourceIndex = component.index;
    return part;
  }
  const smoothNormals = normals(P, I), groups = component.palette.map(() => []);
  for (let i = 0; i < I.length; i += 3) {
    const tri = I.slice(i, i + 3), avg = [0, 1, 2].map((k) => tri.reduce((sum, id) => sum + C[id][k], 0) / 3);
    let best = Infinity, selected = 0;
    for (let j = 0; j < component.palette.length; j++) {
      const dist = component.palette[j].reduce((sum, v, k) => sum + (v - avg[k]) ** 2, 0);
      if (dist < best) { best = dist; selected = j; }
    }
    groups[selected].push(...tri);
  }
  return groups.flatMap((indices, group) => {
    if (!indices.length) return [];
    const used = [...new Set(indices)], remap = new Map(used.map((id, i) => [id, i]));
    const localPositions = used.flatMap((id) => P.slice(id * 3, id * 3 + 3));
    const localIndices = indices.map((id) => remap.get(id));
    const localNormals = used.flatMap((id) => smoothNormals.slice(id * 3, id * 3 + 3));
    const part = mesh(materialForColor(component.palette[group]), localPositions, localIndices, localNormals);
    part.sourceIndex = component.index;
    return [part];
  });
}

export function stroke(material, path, radius, sides = 4) {
  if (path.length < 2) return null;
  const P = [], N = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(axis, u);
    for (let i = 0; i < sides; i++) {
      const angle = Math.PI * 2 * i / sides, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(path[j], mul(n, radius))); N.push(...n);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, d, a, d, c);
  }
  return mesh(material, P, I, N);
}

export function surface(part, origin, direction, lift = 0) {
  let best = Infinity, normal, point, triangle, weights, triangleIndex;
  const ray = unit(direction), P = part.positions;
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), determinant = dot(e1, h);
    if (Math.abs(determinant) < 1e-10) continue;
    const f = 1 / determinant, s = sub(origin, a), u = f * dot(s, h), q = cross(s, e1), v = f * dot(ray, q), t = f * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= best) continue;
    best = t;
    normal = unit(ids.reduce((n, id, j) => add(n,
      mul(part.normals.slice(id * 3, id * 3 + 3), [1 - u - v, u, v][j])), [0, 0, 0]));
    point = add(add(origin, mul(ray, t)), mul(normal, lift));
    triangle = ids; weights = [1 - u - v, u, v]; triangleIndex = i / 3;
  }
  return point ? { point, normal, ids: triangle, weights, triangleIndex } : null;
}

export function fitCatalog(row) {
  const parts = allParts(), box = bounds(parts.flatMap((part) => part.positions));
  const size = [row.w, row.h, row.d], scale = size.map((value, axis) => value / box.size[axis]);
  for (const part of parts) {
    part.positions = part.positions.map((v, i) => { const k = i % 3; return (v - (k === 1 ? box.min[k] : box.center[k])) * scale[k]; });
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals[i] = n[0]; part.normals[i + 1] = n[1]; part.normals[i + 2] = n[2];
    }
    part.box = bounds(part.positions);
  }
  return scale;
}
