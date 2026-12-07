import { allParts } from '../../kit.mjs';

export function ellipsoid(material, x, y, z, rx, ry, rz, rings = 8, sides = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) {
    const lat = -Math.PI / 2 + Math.PI * j / rings;
    const c = Math.cos(lat), s = Math.sin(lat);
    for (let i = 0; i <= sides; i++) {
      const lon = Math.PI * 2 * i / sides, a = c * Math.cos(lon), b = c * Math.sin(lon);
      positions.push(x + rx * a, y + ry * s, z + rz * b);
      const nx = a / rx, ny = s / ry, nz = b / rz, l = Math.hypot(nx, ny, nz) || 1;
      normals.push(nx / l, ny / l, nz / l);
      uvs.push(i / sides, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  const part = { material, positions, normals, uvs, indices };
  allParts().push(part);
  return part;
}

export function tubePath(material, path, radii, sides = 7) {
  const positions = [], normals = [], uvs = [], indices = [];
  const radiusAt = i => Array.isArray(radii) ? radii[i] : radii;
  const smoothPath = [], smoothRadii = [], steps = 3;
  for (let i = 0; i < path.length - 1; i++) {
    const p0 = path[Math.max(0, i - 1)], p1 = path[i], p2 = path[i + 1], p3 = path[Math.min(path.length - 1, i + 2)];
    for (let step = 0; step < steps; step++) {
      const t = step / steps, t2 = t * t, t3 = t2 * t;
      smoothPath.push(p1.map((v, k) => 0.5 * ((2 * v) + (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * v - 3 * p2[k] + p3[k]) * t3)));
      smoothRadii.push(radiusAt(i) + (radiusAt(i + 1) - radiusAt(i)) * t);
    }
  }
  smoothPath.push(path[path.length - 1]);
  smoothRadii.push(radiusAt(path.length - 1));
  for (let i = 0; i < smoothPath.length; i++) {
    const before = smoothPath[Math.max(0, i - 1)], after = smoothPath[Math.min(smoothPath.length - 1, i + 1)];
    let tangent = after.map((v, k) => v - before[k]);
    let length = Math.hypot(...tangent) || 1;
    tangent = tangent.map(v => v / length);
    let ref = Math.abs(tangent[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
    let n1 = [tangent[1] * ref[2] - tangent[2] * ref[1], tangent[2] * ref[0] - tangent[0] * ref[2], tangent[0] * ref[1] - tangent[1] * ref[0]];
    length = Math.hypot(...n1) || 1; n1 = n1.map(v => v / length);
    const n2 = [tangent[1] * n1[2] - tangent[2] * n1[1], tangent[2] * n1[0] - tangent[0] * n1[2], tangent[0] * n1[1] - tangent[1] * n1[0]];
    const radius = smoothRadii[i];
    for (let s = 0; s <= sides; s++) {
      const a = Math.PI * 2 * s / sides, ca = Math.cos(a), sa = Math.sin(a);
      const n = n1.map((v, k) => v * ca + n2[k] * sa);
      positions.push(...smoothPath[i].map((v, k) => v + radius * n[k]));
      normals.push(...n); uvs.push(i / (smoothPath.length - 1 || 1), s / sides);
    }
  }
  for (let j = 0; j < smoothPath.length - 1; j++) for (let s = 0; s < sides; s++) {
    const a = j * (sides + 1) + s, b = a + sides + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions, normals, uvs, indices };
  allParts().push(part);
  return part;
}

export function membrane(material, points, center, side) {
  const positions = [], normals = [], uvs = [], indices = [];
  const outline = [];
  for (let i = 0; i < points.length; i++) {
    const p0 = points[(i + points.length - 1) % points.length], p1 = points[i];
    const p2 = points[(i + 1) % points.length], p3 = points[(i + 2) % points.length];
    for (let step = 0; step < 3; step++) {
      const t = step / 3, t2 = t * t, t3 = t2 * t;
      outline.push(p1.map((v, k) => 0.5 * ((2 * v) + (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * v + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * v - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  // A fan is emitted on both sides so the thin wing remains legible from front and rear.
  for (const back of [false, true]) {
    const base = positions.length / 3;
    positions.push(center[0] * side, center[1], center[2]);
    normals.push(0, 0, back ? -1 : 1); uvs.push(.5, .48);
    for (const p of outline) {
      positions.push(p[0] * side, p[1], p[2]);
      normals.push(0, 0, back ? -1 : 1);
      uvs.push((p[0] + .55) / 1.1, p[1] / .55);
    }
    for (let i = 0; i < outline.length; i++) {
      const a = base, b = base + 1 + i, c = base + 1 + (i + 1) % outline.length;
      indices.push(...(back ? [a, c, b] : [a, b, c]));
    }
  }
  const part = { material, positions, normals, uvs, indices };
  allParts().push(part);
  return part;
}

export function fitToCatalog(row) {
  const parts = allParts().filter(p => p.positions?.length);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]);
    max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const extent = max.map((v, k) => v - min[k]);
  const scale = [row.w / extent[0], row.h / extent[1], row.d / extent[2]];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - (min[0] + max[0]) / 2) * scale[0];
      p.positions[i + 1] = (p.positions[i + 1] - min[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - (min[2] + max[2]) / 2) * scale[2];
      const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]];
      const l = Math.hypot(...n) || 1;
      p.normals[i] = n[0] / l; p.normals[i + 1] = n[1] / l; p.normals[i + 2] = n[2] / l;
    }
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
    }
    p.box = { min: lo, max: hi };
  }
  return { scale, extent };
}
