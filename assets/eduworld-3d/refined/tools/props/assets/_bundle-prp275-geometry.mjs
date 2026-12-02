import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';

export function soft(mat, x, y, z, w, h, d, r = 0.004, options = {}) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 5, uv: 0.4, ...options });
}

export function round(mat, x, y, z, r, length, axis = 'y', seg = 16, bevel = 0.002) {
  return cylinder(mat, x, y, z, r, length, { axis, seg, bevel, res: 1, uv: 0.3 });
}

function append(material, positions, normals, uvs, indices, extra = {}) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max }, ...extra };
  allParts().push(part);
  return part;
}

// A compact turned profile with smooth normals, rounded transitions and exact radial bounds.
export function turned(material, profile, seg = 16) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], prev = profile[Math.max(0, j - 1)], next = profile[Math.min(profile.length - 1, j + 1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dr, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i * 2 * Math.PI / seg, c = Math.cos(a), s = Math.sin(a);
      P.push(r * c, y, r * s); N.push(dy * c / len, -dr / len, dy * s / len); U.push(i / seg, y / 0.3);
      if (j && i < seg) { const k = j * (seg + 1) + i, q = k - seg - 1; I.push(q, k, k + 1, q, k + 1, q + 1); }
    }
  }
  return append(material, P, N, U, I);
}

function inset(poly, amount) {
  return poly.map((v, i) => {
    const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length];
    const u = [v[0] - a[0], v[1] - a[1]], t = [b[0] - v[0], b[1] - v[1]];
    const lu = Math.hypot(...u), lt = Math.hypot(...t), n1 = [-u[1] / lu, u[0] / lu], n2 = [-t[1] / lt, t[0] / lt];
    const n = [n1[0] + n2[0], n1[1] + n2[1]], denom = 1 + n1[0] * n2[0] + n1[1] * n2[1];
    return [v[0] + amount * n[0] / denom, v[1] + amount * n[1] / denom];
  });
}

// Convex sign outline, bevelled on both faces. Edge materials retain the trail's white tip edges.
export function polygon(material, poly, depth, bevel = 0.004, sideMaterials = []) {
  const inner = inset(poly, bevel), n = poly.length;
  const rings = [[-depth / 2, inner], [-depth / 2 + bevel, poly], [depth / 2 - bevel, poly], [depth / 2, inner]];
  const made = [];
  for (let edge = 0; edge < n; edge++) {
    if (sideMaterials[edge] === null) continue;
    const P = [], N = [], U = [], I = [], e = (edge + 1) % n;
    for (let j = 0; j < 3; j++) {
      const v = [[...rings[j][1][edge], rings[j][0]], [...rings[j][1][e], rings[j][0]], [...rings[j + 1][1][e], rings[j + 1][0]], [...rings[j + 1][1][edge], rings[j + 1][0]]];
      const a = v[1].map((x, k) => x - v[0][k]), b = v[2].map((x, k) => x - v[0][k]);
      const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = Math.hypot(...normal);
      const base = P.length / 3;
      for (const p of v) { P.push(...p); N.push(...normal.map(x => x / len)); U.push(p[0] / 0.3, p[1] / 0.3); }
      I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    made.push(append(sideMaterials[edge] ?? material, P, N, U, I));
  }
  for (const side of [-1, 1]) {
    const P = inner.flatMap(p => [...p, side * depth / 2]), N = inner.flatMap(() => [0, 0, side]), U = inner.flatMap(p => [p[0] / 0.3, p[1] / 0.3]), I = [];
    for (let i = 1; i < n - 1; i++) I.push(...(side > 0 ? [0, i, i + 1] : [0, i + 1, i]));
    made.push(append(material, P, N, U, I));
  }
  return made;
}

export function arrow(material, root, shoulder, tip, y, h, depth, { rotY = 0, edgeMaterial = material, openRoot = false } = {}) {
  const parts = polygon(material, [[root, y - h / 2], [shoulder, y - h / 2], [tip, y], [shoulder, y + h / 2], [root, y + h / 2]], depth, 0.0035, [material, edgeMaterial, edgeMaterial, material, openRoot ? null : material]);
  for (const p of parts) transform(p, { rotY });
  return parts;
}

export function sprite(material, rect, x, y, z, w, h, facing = '+z', rotY = 0) {
  const p = decal(material, x, y, z, w, h, facing), [sx, sy, sw, sh] = rect;
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? sy : sx) + v * (i % 2 ? sh : sw)) / 512);
  if (rotY) transform(p, { rotY });
  return p;
}

export const signRect = i => [(i % 2) * 256, Math.floor(i / 2) * 64, 256, 64];

export function diskArt(material, rect, y, z, radius, facing = 1, seg = 32) {
  const [sx, sy, sw, sh] = rect, P = [0, y, z], N = [0, 0, facing], U = [(sx + sw / 2) / 512, (sy + sh / 2) / 512], I = [];
  for (let i = 0; i <= seg; i++) {
    const a = i * 2 * Math.PI / seg, x = Math.cos(a), v = Math.sin(a);
    P.push(x * radius, y + v * radius, z); N.push(0, 0, facing); U.push((sx + (facing * x + 1) * sw / 2) / 512, (sy + (1 - v) * sh / 2) / 512);
    if (i < seg) I.push(...(facing > 0 ? [0, i + 1, i + 2] : [0, i + 2, i + 1]));
  }
  return append(material, P, N, U, I, { decal: true });
}

export function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) { const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]); }
  const dims = [row.w, row.h, row.d], scale = dims.map((v, k) => v / (max[k] - min[k]));
  if (scale.some(v => Math.abs(v - 1) > 0.025)) throw Error(`Unexpected source-size change: ${scale}`);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i++) { const k = i % 3; p.positions[i] = (p.positions[i] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k]; }
    for (let i = 0; i < p.normals.length; i += 3) { const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), len = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / len; }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`Bundle geometry budget exceeded: ${points} points`);
}
