import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';

const norm = v => { const length = Math.hypot(...v) || 1; return v.map(q => q / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const actualBounds = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};
const add = (material, positions, normals, uvs, indices) => {
  const part = { material, positions, normals, uvs, indices, box: actualBounds(positions) };
  allParts().push(part); return part;
};

export const rb = (mat, x, y, z, w, h, d, radius = .004, opts = {}) =>
  roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 10, uv: .45, ...opts });
export { box, decal, transform };

// Rotate a proper y-axis cylinder, preserving triangle winding on every axis.
export function cyl(mat, x, y, z, radius, length, axis = 'y', options = {}) {
  const part = cylinder(mat, 0, 0, 0, radius, length, { seg: 12, res: 10, ...options });
  return transform(part, { rotX: axis === 'z' ? 90 : 0, rotZ: axis === 'x' ? -90 : 0, move: [x, y, z] });
}
export function rod(mat, a, b, radius = .004, segments = 6) {
  const v = b.map((q, k) => q - a[k]), length = Math.hypot(...v);
  const part = cylinder(mat, 0, 0, 0, radius, length, { seg: segments, res: 10 });
  return transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((q, k) => (q + b[k]) / 2),
  });
}

// Profile [radius-x, radius-z, y], from the lower face around the outside to the upper / inner face.
export function lathe(mat, cx, cz, profile, segments = 24) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [rx, rz, y] = profile[j];
    const prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const drx = next[0] - prev[0], drz = next[1] - prev[1], dy = next[2] - prev[2];
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(cx + rx * c, y, cz + rz * s);
      const useX = rx || next[0] || prev[0] || 1, useZ = rz || next[1] || prev[1] || 1;
      const normal = norm([dy * useZ * c, -(drx * useZ * c * c + drz * useX * s * s), dy * useX * s]);
      normals.push(...normal);
      uvs.push(i / segments, y / .45);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    indices.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return add(mat, positions, normals, uvs, indices);
}

export function torus(mat, x, y, z, radiusX, radiusZ, tube, segments = 24, sides = 6) {
  const profile = Array.from({ length: sides + 1 }, (_, i) => {
    const a = -Math.PI / 2 + i / sides * Math.PI * 2;
    return [radiusX + tube * Math.cos(a), radiusZ + tube * Math.cos(a), y + tube * Math.sin(a)];
  });
  return lathe(mat, x, z, profile, segments);
}

export function ovalSolid(mat, cx, cy, cz, rx, ry, depth, bevel = .008, segments = 24) {
  const half = depth / 2;
  const part = lathe(mat, 0, 0, [
    [0, 0, -half], [rx - bevel, ry - bevel, -half], [rx - bevel * .25, ry - bevel * .25, -half + bevel * .3],
    [rx, ry, -half + bevel], [rx, ry, half - bevel], [rx - bevel * .25, ry - bevel * .25, half - bevel * .3],
    [rx - bevel, ry - bevel, half], [0, 0, half],
  ], segments);
  transform(part, { rotX: 90, move: [cx, cy, cz] });
  part.uvs = part.positions.flatMap((v, i, positions) => i % 3 === 0 ? [positions[i + 1] / .7, v / .7] : []);
  return part;
}

// Swept round or oval tubing: efficient hollow handles with smooth, connected corners.
export function tubePath(mat, points, radius, { closed = false, sides = 8, planeNormal = [0, 0, 1], depthRadius = radius } = {}) {
  const positions = [], normals = [], uvs = [], indices = [], n = points.length;
  for (let j = 0; j <= (closed ? n : n - 1); j++) {
    const k = j % n, point = points[k];
    const prev = points[closed ? (k + n - 1) % n : Math.max(0, k - 1)];
    const next = points[closed ? (k + 1) % n : Math.min(n - 1, k + 1)];
    const tangent = norm(next.map((v, i) => v - prev[i]));
    const inPlane = norm(cross(tangent, planeNormal));
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const normal = norm(planeNormal.map((v, k) => v * c / depthRadius + inPlane[k] * s / radius));
      positions.push(...point.map((v, k) => v + planeNormal[k] * c * depthRadius + inPlane[k] * s * radius));
      normals.push(...normal); uvs.push(i / sides, j / n);
    }
  }
  const rows = closed ? n : n - 1;
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return add(mat, positions, normals, uvs, indices);
}

export function roundLoopXY(mat, cx, cy, z, width, height, corner, radius, depthRadius = radius) {
  const points = [];
  for (const [x, y, start] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    const ox = cx + x * (width / 2 - corner), oy = cy + y * (height / 2 - corner);
    for (let j = 0; j <= 3; j++) {
      const a = (start + j * 30) * Math.PI / 180;
      points.push([ox + Math.cos(a) * corner, oy + Math.sin(a) * corner, z]);
    }
  }
  return tubePath(mat, points, radius, { closed: true, depthRadius });
}

export function spout(mat, innerMat, a, b, baseRadius, tipRadius) {
  const v = b.map((q, k) => q - a[k]), length = Math.hypot(...v);
  const turn = part => transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a,
  });
  turn(lathe(mat, 0, 0, [
    [baseRadius, baseRadius, 0], [baseRadius * .94, baseRadius * .94, length * .35],
    [tipRadius, tipRadius, length - .004], [tipRadius + .002, tipRadius + .002, length],
    [tipRadius - .004, tipRadius - .004, length + .002], [tipRadius - .010, tipRadius - .010, length - .002],
    [tipRadius - .010, tipRadius - .010, length - .016],
  ], 20));
  turn(lathe(innerMat, 0, 0, [
    [tipRadius - .010, tipRadius - .010, length - .016], [tipRadius - .016, tipRadius - .016, length - .052],
    [0, 0, length - .052],
  ], 20));
}

// Include real decal geometry so the exported GLB, including its printed surfaces, fits the exact catalog box.
export function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) {
    const b = actualBounds(p.positions);
    for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.min[k]); hi[k] = Math.max(hi[k], b.max[k]); }
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = [];
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        normal.push(p.normals[i + k] / scale[k]);
      }
      p.normals.splice(i, 3, ...norm(normal));
    }
    p.box = actualBounds(p.positions);
  }
}
