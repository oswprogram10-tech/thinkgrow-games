// Geometry measured from all four T11-06/07 originals. The hangar mouths stay
// open; the gable, barrel profile, thin posts and lower B annex keep their sizes.
import { allParts, box, decal, cylinder, transform } from '../../kit.mjs';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);

export function mesh(material, faces) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const { points, normal } of faces) {
    const p = [...points], n = unit(normal);
    const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]);
    if (dot(cross(a, b), n) < 0) p.reverse();
    const base = positions.length / 3;
    for (const v of p) { positions.push(...v); normals.push(...n); uvs.push(v[0], v[1] + v[2]); }
    for (let i = 1; i + 1 < p.length; i++) indices.push(base, base + i, base + i + 1);
  }
  const bound = (fn) => [0, 1, 2].map((k) => fn(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min: bound(Math.min), max: bound(Math.max) } };
  allParts().push(part);
  return part;
}

export const face = (points, normal) => ({ points, normal });

export function compactGeometry() {
  // The kit repeats the centre of each cylinder cap for every segment. Welding
  // identical vertices saves points without thinning posts or changing shapes.
  for (const part of allParts()) {
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map((v) => v.toFixed(9)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv); }
      remap.push(seen.get(key));
    }
    part.positions = positions; part.normals = normals; part.uvs = uvs;
    part.indices = part.indices.map((i) => remap[i]);
  }
}

export function beam(material, a, b, thickness = 0.04, depth = thickness) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const center = a.map((v, i) => (v + b[i]) / 2);
  const p = box(material, ...center, Math.hypot(dx, dy, dz), thickness, depth);
  transform(p, { rotZ: Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI, about: center });
  transform(p, { rotY: -Math.atan2(dz, dx) * 180 / Math.PI, about: center });
  return p;
}

export function dimensions(row, expanded, fire) {
  const W = row.w, D = row.d;
  const cx = expanded ? -0.70 : 0;
  const bodyW = W - (expanded ? 1.70 : 0.30);
  const left = cx - bodyW / 2, right = cx + bodyW / 2;
  return {
    ...row, expanded, fire, cx, bodyW, left, right, bays: fire ? 3 : 2,
    rear: -D / 2 + (expanded ? 0.135 : 0.180),
    back: -D / 2 + (expanded ? 0.150 : 0.195),
    front: D / 2 - (expanded ? 0.240 : 0.287),
    top: expanded ? 3.83 : 3.33,
    roofLeft: expanded ? -W / 2 : -W / 2,
    roofRight: expanded ? W / 2 - 1.40 : W / 2,
    roofBack: expanded ? -D / 2 : -D / 2 + 0.045,
    roofFront: D / 2 - (expanded ? 0.090 : 0.137),
  };
}

// Split only the solid original walls around genuine window / door openings.
// This is never called for the large front opening.
export function wall(M, material, facing, plane, u0, u1, y0, y1, thickness, holes = [], inner = true) {
  const us = [...new Set([u0, u1, ...holes.flatMap((h) => [h.u - h.w / 2, h.u + h.w / 2])])]
    .filter((v) => v >= u0 && v <= u1).sort((a, b) => a - b);
  const ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h.y - h.h / 2, h.y + h.h / 2])])]
    .filter((v) => v >= y0 && v <= y1).sort((a, b) => a - b);
  const zFace = facing.endsWith('z'), s = facing[0] === '+' ? 1 : -1;
  for (let j = 0; j + 1 < ys.length; j++) {
    const y = (ys[j] + ys[j + 1]) / 2, h = ys[j + 1] - ys[j], spans = [];
    for (let i = 0; i + 1 < us.length; i++) {
      const u = (us[i] + us[i + 1]) / 2;
      if (holes.some((hole) => Math.abs(u - hole.u) < hole.w / 2 && Math.abs(y - hole.y) < hole.h / 2)) continue;
      const last = spans[spans.length - 1];
      if (last && Math.abs(last[1] - us[i]) < 0.00001) last[1] = us[i + 1];
      else spans.push([us[i], us[i + 1]]);
    }
    for (const [a, b] of spans) {
      const u = (a + b) / 2, w = b - a;
      if (w < 0.0001 || h < 0.0001) continue;
      if (zFace) box(material, u, y, plane - s * thickness / 2, w, h, thickness);
      else box(material, plane - s * thickness / 2, y, u, thickness, h, w);
      if (inner) {
        const inside = plane - s * (thickness + 0.003), f = (s < 0 ? '+' : '-') + facing[1];
        if (zFace) decal(M.inner, u, y, inside, w, h, f);
        else decal(M.inner, inside, y, u, w, h, f);
      }
    }
  }
}

export function framedWindow(M, facing, plane, u, y, w, h, crossbar = true) {
  const zFace = facing.endsWith('z'), s = facing[0] === '+' ? 1 : -1;
  const part = (mat, du, yy, offset, ww, hh, tt) => zFace
    ? box(mat, u + du, yy, plane + s * offset, ww, hh, tt)
    : box(mat, plane + s * offset, yy, u + du, tt, hh, ww);
  // A real, clean, opaque pane in the original sea-green colour, kept clear of
  // both the frame and the objects behind it. No reflection / crack texture.
  part(M.glass, 0, y, 0.013, w, h, 0.016);
  for (const d of [-1, 1]) {
    part(M.trim, d * (w / 2 + 0.026), y, 0.040, 0.052, h + 0.104, 0.055);
    part(M.trim, 0, y + d * (h / 2 + 0.026), 0.040, w, 0.052, 0.055);
  }
  part(M.trim, 0, y, 0.049, 0.028, h, 0.026);
  if (crossbar) part(M.trim, 0, y - 0.045, 0.049, w, 0.028, 0.026);
  part(M.sand, 0, y - h / 2 - 0.080, 0.058, w + 0.16, 0.065, 0.15);
}

export function gableRoof(M, s) {
  const { w: W, h: H, roofBack: zb, roofFront: zf } = s;
  const zr = -0.046, eave = 3.33, peak = 4.13, t = 0.10;
  for (const [z, n] of [[zb, -1], [zf, 1]]) {
    const rise = peak - eave, run = Math.abs(z - zr), slopeNormal = [0, 1, n * rise / run];
    const a = [-W / 2, eave, z], b = [W / 2, eave, z], c = [W / 2, peak, zr], d = [-W / 2, peak, zr];
    const low = [a, b, c, d].map((p) => [p[0], p[1] - t, p[2]]);
    mesh(M.roof, [face([a, b, c, d], slopeNormal), face(low, slopeNormal.map((v) => -v)),
      face([a, b, low[1], low[0]], [0, 0, n]),
      face([a, d, low[3], low[0]], [-1, 0, 0]), face([b, c, low[2], low[1]], [1, 0, 0])]);
  }
  for (const side of [-1, 1]) mesh(M.roof, [face([
    [side * W / 2, eave - 0.003, zb], [side * W / 2, eave - 0.003, zf], [side * W / 2, peak - 0.003, zr],
  ], [side, 0, 0])]);
  // The original six-sided ridge cap defines the exact 4.1983 m height.
  const cy = 4.155, r = (H - cy) / Math.sin(Math.PI / 3), ring = [];
  for (let i = 0; i < 6; i++) ring.push([cy + r * Math.sin(i * Math.PI / 3), zr + r * Math.cos(i * Math.PI / 3)]);
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    mesh(M.roofEdge, [face([[-W / 2, ...ring[i]], [W / 2, ...ring[i]], [W / 2, ...ring[j]], [-W / 2, ...ring[j]]],
      [0, Math.sin((i + 0.5) * Math.PI / 3), Math.cos((i + 0.5) * Math.PI / 3)])]);
  }
  for (const z of [-s.d / 2 + 0.045, s.d / 2 - 0.137]) box(M.roofEdge, 0, 3.28, z, W, 0.12, 0.09);
  return (_x, z) => peak - (peak - eave) * Math.min(1, Math.abs(z - zr) / (z > zr ? zf - zr : zr - zb));
}

export function barrelRoof(M, s) {
  const { roofLeft: left, roofRight: right, roofBack: zb, roofFront: zf, h: peak } = s;
  const cx = (left + right) / 2, rx = (right - left) / 2, eave = 3.83, ry = peak - eave, n = 16;
  const p = (i, z, lower = false) => [cx + rx * Math.cos(i * Math.PI / n), eave + ry * Math.sin(i * Math.PI / n) - (lower ? 0.08 : 0), z];
  for (let i = 0; i < n; i++) {
    const normal = [Math.cos((i + 0.5) * Math.PI / n) / rx, Math.sin((i + 0.5) * Math.PI / n) / ry, 0];
    mesh(M.roof, [face([p(i, zb), p(i, zf), p(i + 1, zf), p(i + 1, zb)], normal),
      face([p(i, zb, true), p(i, zf, true), p(i + 1, zf, true), p(i + 1, zb, true)], normal.map((v) => -v)),
      face([p(i, zb), p(i + 1, zb), p(i + 1, zb, true), p(i, zb, true)], [0, 0, -1]),
      face([p(i, zf), p(i + 1, zf), p(i + 1, zf, true), p(i, zf, true)], [0, 0, 1])]);
  }
  for (const [z, normal] of [[zb + 0.003, -1], [zf - 0.003, 1]]) {
    for (let i = 0; i < n; i++) mesh(M.gable, [face([[cx, eave, z], p(i, z), p(i + 1, z)], [0, 0, normal])]);
  }
  for (const x of [left + 0.035, right - 0.035]) box(M.roofEdge, x, eave - 0.040, (zb + zf) / 2, 0.07, 0.07, zf - zb);
  return (x) => eave + ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
}

export function drainpipe(M, x, z, top, back) {
  cylinder(M.roofEdge, x, (top + 0.22) / 2, z, 0.028, top - 0.22, { seg: 8, res: 8 });
  for (const y of [0.46, 1.38, top - 0.27]) box(M.steel, x, y, z + 0.026, 0.095, 0.032, 0.06);
  cylinder(M.roofEdge, x, top - 0.02, (z + back) / 2, 0.028, Math.abs(z - back) + 0.04, { axis: 'z', seg: 8, res: 8 });
  box(M.roofEdge, x, 0.20, z - 0.025, 0.056, 0.055, 0.10);
}

export function roofSeams(M, s, roofAt) {
  if (s.expanded) {
    // Each narrow standing seam follows the original sixteen-segment barrel.
    // The crown is left clear so its catalog height is unchanged.
    const rx = (s.roofRight - s.roofLeft) / 2;
    for (let i = 1; i < 16; i++) {
      if (i === 8) continue;
      const a = i * Math.PI / 16, x = s.cx + rx * Math.cos(a), y = 3.83 + 0.90 * Math.sin(a) + 0.006;
      const dx = 0.007 * Math.sin(a), dy = -0.007 * Math.cos(a);
      mesh(M.seam, [face([[x - dx, y - dy, s.roofBack + 0.025], [x + dx, y + dy, s.roofBack + 0.025],
        [x + dx, y + dy, s.roofFront - 0.025], [x - dx, y - dy, s.roofFront - 0.025]],
      [Math.cos(a) / rx, Math.sin(a) / 0.90, 0])]);
    }
  } else {
    const count = Math.ceil(s.w / 0.72);
    for (let i = 1; i < count; i++) {
      const x = -s.w / 2 + i * s.w / count;
      for (const [z0, z1] of [[s.roofBack + 0.025, -0.115], [0.025, s.roofFront - 0.025]]) {
        const y0 = roofAt(x, z0) + 0.007, y1 = roofAt(x, z1) + 0.007;
        mesh(M.seam, [face([[x - 0.007, y0, z0], [x + 0.007, y0, z0], [x + 0.007, y1, z1], [x - 0.007, y1, z1]],
          [0, 1, -(y1 - y0) / (z1 - z0)])]);
      }
    }
  }
}
