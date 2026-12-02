import { allParts, roundedBox, decal } from '../../kit.mjs';
import { bounds } from './_bundle-prp205-original.mjs';

const unit = v => { const len = Math.hypot(...v) || 1; return v.map(n => n / len); };
const key = p => p.map(v => Math.round(v * 1e6)).join(',');

// Keep the source shell's exact contour. Weld triangle soup and blend adjacent surface
// normals instead of substituting generic body proportions or oversized hair boxes.
export function sourceShell(c, material) {
  const p = c.primitive, normalsAt = new Map();
  for (let i = 0; i < c.indices.length; i += 3) {
    const tri = c.indices.slice(i, i + 3), ps = tri.map(v => p.positions.slice(v * 3, v * 3 + 3));
    const a = ps[1].map((v, k) => v - ps[0][k]), b = ps[2].map((v, k) => v - ps[0][k]);
    const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (let j = 0; j < 3; j++) {
      const k = key(ps[j]); if (!normalsAt.has(k)) normalsAt.set(k, []); normalsAt.get(k).push(n);
    }
  }
  const positions = [], normals = [], uvs = [], indices = [], welded = new Map();
  for (const v of c.indices) {
    const pos = p.positions.slice(v * 3, v * 3 + 3), old = p.normals.slice(v * 3, v * 3 + 3), neighbours = normalsAt.get(key(pos));
    const sum = [0, 0, 0];
    for (const n of neighbours) {
      const u = unit(n);
      if (u.reduce((s, a, i) => s + a * old[i], 0) > 0.48) for (let j = 0; j < 3; j++) sum[j] += n[j];
    }
    const normal = unit(sum), k = `${key(pos)}|${normal.map(v => v.toFixed(3)).join(',')}`;
    if (!welded.has(k)) {
      welded.set(k, positions.length / 3); positions.push(...pos); normals.push(...normal);
      // Stable world-space fabric/wood coordinates; independent of the source triangle UV seams.
      uvs.push(pos[0] / 0.38 + pos[2] / 0.76, pos[1] / 0.38);
    }
    indices.push(welded.get(k));
  }
  const part = { material, positions, normals, uvs, indices, box: { min: [...c.min], max: [...c.max] }, sourcePart: c.id };
  allParts().push(part); return part;
}

export function softenedShell(c, material) {
  const p = c.primitive;
  const axisAligned = [0, 1, 2].every(k => new Set(c.vertices.map(i => p.positions[i * 3 + k].toFixed(6))).size === 2);
  if (axisAligned && c.vertices.length === 36) {
    const r = Math.min(0.006, Math.min(...c.size) * 0.20);
    const part = roundedBox(material, ...c.center, ...c.size, r, { seg: 1, res: 1, uv: 0.38 });
    part.sourcePart = c.id; return part;
  }
  return sourceShell(c, material);
}

export function atlasDecal(material, cx, cy, cz, w, h, rect, facing = '+z') {
  const p = decal(material, cx, cy, cz, w, h, facing);
  const [x, y, rw, rh] = rect;
  p.uvs = p.uvs.map((v, i) => (i % 2 ? y + v * rh : x + v * rw) / 512);
  return p;
}

// Surface-conforming seams. Ray intersection avoids floating lines on tapered torsos,
// aprons, rounded heads, pockets, trousers, and the original clay study.
export function surfaceZ(c, x, y, front = true) {
  const p = c.primitive; let result = front ? -Infinity : Infinity;
  for (let i = 0; i < c.indices.length; i += 3) {
    const [a, b, d] = c.indices.slice(i, i + 3).map(v => p.positions.slice(v * 3, v * 3 + 3));
    const div = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(div) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / div;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / div, t = 1 - u - v;
    if (Math.min(u, v, t) >= -1e-5) {
      const z = u * a[2] + v * b[2] + t * d[2]; result = front ? Math.max(result, z) : Math.min(result, z);
    }
  }
  return Number.isFinite(result) ? result : front ? c.max[2] : c.min[2];
}

export function ribbon(material, c, points, width = 0.0015, front = true, offset = 0.0007) {
  const positions = [], normals = [], uvs = [], indices = [], sign = front ? 1 : -1;
  for (let i = 0; i < points.length; i++) {
    const before = points[Math.max(0, i - 1)], after = points[Math.min(points.length - 1, i + 1)];
    const dx = after[0] - before[0], dy = after[1] - before[1], len = Math.hypot(dx, dy) || 1;
    for (const side of [-1, 1]) {
      const x = points[i][0] - side * dy / len * width / 2, y = points[i][1] + side * dx / len * width / 2;
      positions.push(x, y, surfaceZ(c, x, y, front) + sign * offset); normals.push(0, 0, sign); uvs.push(i / Math.max(1, points.length - 1), (side + 1) / 2);
    }
    if (i) { const v = i * 2; indices.push(...(front ? [v - 2, v - 1, v, v - 1, v + 1, v] : [v - 2, v, v - 1, v - 1, v, v + 1])); }
  }
  const part = { material, positions, normals, uvs, indices, decal: true, box: bounds(positions) };
  allParts().push(part); return part;
}

export function fitSourceEnvelope(source, row) {
  const scales = [row.w / source.size[0], row.h / source.size[1], row.d / source.size[2]];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      // Small applied details remain within the measured source envelope, including its
      // original brim, hair, fingers and equipment; no invisible bounding-box padding.
      const value = Math.max(source.min[k], Math.min(source.max[k], p.positions[i + k]));
      p.positions[i + k] = (value - (k === 1 ? source.min[k] : source.center[k])) * scales[k];
    }
    const b = bounds(p.positions); p.box = { min: b.min, max: b.max };
  }
  return scales;
}
