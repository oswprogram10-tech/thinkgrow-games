import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';

export const rb = (mat, x, y, z, w, h, d, radius = 0.006, options = {}) =>
  roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 2, uv: 0.35, ...options });

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

function part(material, positions, normals, uvs, indices, isDecal = false) {
  // Winding follows the supplied normals for both horizontal and vertical swept surfaces.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(n => n * 3);
    const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    if (n.reduce((s, v, k) => s + v * normals[a + k], 0) < 0) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions), ...(isDecal ? { decal: true } : {}) };
  allParts().push(p);
  return p;
}

export function beam(mat, a, b, radius = 0.008, seg = 8) {
  const v = b.map((x, k) => x - a[k]);
  const p = cylinder(mat, 0, 0, 0, radius, Math.hypot(...v), { seg, res: 2 });
  return transform(p, { rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI, move: a.map((x, k) => (x + b[k]) / 2) });
}

export function strip(mat, a, b, width, facing = 'front') {
  const horizontal = facing === 'up';
  const dx = b[0] - a[0], dy = b[horizontal ? 2 : 1] - a[horizontal ? 2 : 1];
  const len = Math.hypot(dx, dy), ox = -dy / len * width / 2, oy = dx / len * width / 2;
  const offset = (p, sign) => horizontal ? [p[0] + sign * ox, p[1], p[2] + sign * oy] : [p[0] + sign * ox, p[1] + sign * oy, p[2]];
  const n = horizontal ? [0, 1, 0] : [0, 0, facing === 'back' ? -1 : 1];
  return part(mat, [...offset(a, -1), ...offset(b, -1), ...offset(b, 1), ...offset(a, 1)], Array(4).fill(n).flat(), [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3], true);
}

// Eight-profile bevelled rings. Each small swept sector has its own tight AO bounds, keeping the holes open to light.
export function ring(mat, cx, cy, cz, rx, ry, radial, axial, { plane = 'front', seg = 32, bevel = 0.006, start = 0, end = Math.PI * 2, wave = 0 } = {}) {
  const b = Math.min(bevel, radial * 0.8, axial * 0.8);
  const profile = [[-radial + b, -axial], [radial - b, -axial], [radial, -axial + b], [radial, axial - b],
    [radial - b, axial], [-radial + b, axial], [-radial, axial - b], [-radial, -axial + b]];
  const ns = [[-0.383, -0.924], [0.383, -0.924], [0.924, -0.383], [0.924, 0.383],
    [0.383, 0.924], [-0.383, 0.924], [-0.924, 0.383], [-0.924, -0.383]];
  for (let i = 0; i < seg; i++) {
    const P = [], N = [], U = [], I = [];
    for (let side = 0; side < 2; side++) {
      const angle = start + (end - start) * (i + side) / seg, c = Math.cos(angle), s = Math.sin(angle);
      for (let j = 0; j < profile.length; j++) {
        const [r, a] = profile[j], [nr, na] = ns[j];
        const p = plane === 'up' ? [cx + (rx + r) * c, cy + a, cz + (ry + r) * s] : [cx + (rx + r) * c, cy + (ry + r) * s, cz + a + wave * Math.sin(2 * angle)];
        P.push(...p); N.push(...(plane === 'up' ? [nr * c, na, nr * s] : [nr * c, nr * s, na]));
        U.push((i + side) / seg * 3, j / profile.length);
      }
    }
    for (let j = 0; j < 8; j++) { const k = (j + 1) % 8; I.push(j, k, k + 8, j, k + 8, j + 8); }
    part(mat, P, N, U, I);
  }
}

export function extrude(mat, polygon, z, depth, bevel = 0.004) {
  const center = polygon.reduce((sum, p) => sum.map((v, k) => v + p[k] / polygon.length), [0, 0]);
  const inset = polygon.map(p => p.map((v, k) => center[k] + (v - center[k]) * (1 - bevel * 4)));
  const n = polygon.length;
  for (const face of [-1, 1]) {
    const P = [center[0], center[1], z + face * depth / 2, ...inset.flatMap(p => [...p, z + face * depth / 2])];
    const N = Array(n + 1).fill([0, 0, face]).flat(), U = [0.5, 0.5, ...inset.flatMap(p => [p[0] * 2, p[1] * 2])], I = [];
    for (let i = 0; i < n; i++) I.push(0, i + 1, (i + 1) % n + 1);
    part(mat, P, N, U, I);
  }
  const layers = [inset, polygon, polygon, inset], zs = [-depth / 2, -depth / 2 + bevel, depth / 2 - bevel, depth / 2];
  for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = layers[k][i], b = layers[k][j], c = layers[k + 1][j], d = layers[k + 1][i];
    const dx = polygon[j][0] - polygon[i][0], dy = polygon[j][1] - polygon[i][1], length = Math.hypot(dx, dy);
    // The polygons are CCW: right-hand edge normal points outwards.
    const nz = k === 1 ? 0 : k === 0 ? -0.7 : 0.7, gain = Math.sqrt(1 - nz * nz);
    const normal = [dy / length * gain, -dx / length * gain, nz];
    part(mat, [[...a, z + zs[k]], [...b, z + zs[k]], [...c, z + zs[k + 1]], [...d, z + zs[k + 1]]].flat(),
      Array(4).fill(normal).flat(), [0, 0, length * 4, 0, length * 4, 1, 0, 1], [0, 1, 2, 0, 2, 3]);
  }
}

export function atlasDecal(mat, tile, x, y, z, w, h, facing = '+z', angle = 0) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, tw, th] = tile;
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value * th : u + value * tw) / 512);
  if (angle) transform(p, facing === 'up' ? { rotY: angle, about: [x, y, z] } : { rotZ: angle, about: [x, y, z] });
  return p;
}

export function atlasDisc(mat, tile, cx, cy, z, radius) {
  const [u, v, w, h] = tile, P = [cx, cy, z], N = [0, 0, 1], U = [(u + w / 2) / 512, (v + h / 2) / 512], I = [];
  for (let i = 0; i < 48; i++) {
    const angle = i / 48 * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
    P.push(cx + radius * c, cy + radius * s, z); N.push(0, 0, 1); U.push((u + w * (0.5 + 0.5 * c)) / 512, (v + h * (0.5 - 0.5 * s)) / 512);
    I.push(0, i + 1, (i + 1) % 48 + 1);
  }
  return part(mat, P, N, U, I, true);
}

export function curvedLabel(mat, tile, y, radius, width, height) {
  const [u, v, w, h] = tile, angle = width / radius / 2;
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i <= 12; i++) {
    const a = -angle + 2 * angle * i / 12, s = Math.sin(a), c = Math.cos(a);
    for (const side of [-1, 1]) {
      P.push(radius * s, y + side * height / 2, radius * c); N.push(s, 0, c);
      U.push((u + w * i / 12) / 512, (v + h * (side > 0 ? 0 : 1)) / 512);
    }
    if (i < 12) { const k = i * 2; I.push(k, k + 2, k + 3, k, k + 3, k + 1); }
  }
  return part(mat, P, N, U, I, true);
}

export function screw(mat, dark, x, y, z, axis = 'y', radius = 0.006) {
  cylinder(mat, x, y, z, radius, 0.003, { axis: axis === '-z' ? 'z' : axis, seg: 8, res: 2 });
  if (axis === 'y') strip(dark, [x - radius * 0.56, y + 0.0016, z], [x + radius * 0.56, y + 0.0016, z], 0.0014, 'up');
  else {
    const sign = axis === '-z' ? -1 : 1;
    strip(dark, [x - radius * 0.56, y, z + sign * 0.0016], [x + radius * 0.56, y, z + sign * 0.0016], 0.0014, sign < 0 ? 'back' : 'front');
  }
}

export function fitCatalog(row) {
  const parts = allParts(), b = bounds(parts.flatMap(p => p.positions)), target = [row.w, row.h, row.d];
  const factors = target.map((n, k) => n / (b.max[k] - b.min[k]));
  for (const p of parts) {
    p.positions = p.positions.map((n, i) => { const k = i % 3; return (n - b.min[k]) * factors[k] - (k === 1 ? 0 : target[k] / 2); });
    for (let i = 0; i < p.normals.length; i += 3) {
      const normal = [0, 1, 2].map(k => p.normals[i + k] / factors[k]), length = Math.hypot(...normal);
      normal.forEach((n, k) => { p.normals[i + k] = n / length; });
    }
    p.box = bounds(p.positions);
  }
}
