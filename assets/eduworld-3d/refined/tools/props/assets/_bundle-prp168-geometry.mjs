import { allParts, roundedBox, cylinder, transform, decal } from '../../kit.mjs';
import { bounds } from './_bundle-prp168-source.mjs';

const TAU = Math.PI * 2;
const unit = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function mesh(material, positions, indices, uvs, normals, isDecal = false) {
  if (!normals) {
    normals = new Array(positions.length).fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map(n => n * 3);
      const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
      const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
      const n = cross(ab, ac);
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const part = { material, positions, indices, normals, uvs: uvs || positions.flatMap((v, i) => i % 3 === 0 ? [v, positions[i + 2]] : []), box: bounds(positions), ...(isDecal ? { decal: true } : {}) };
  allParts().push(part); return part;
}

export function soft(material, x, y, z, w, h, d, r = 0.008) {
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 5, uv: 0.35 });
}
export function disk(material, x, y, z, radius, depth = 0.008, axis = 'y', seg = 8, bevel = 0) {
  return cylinder(material, x, y, z, radius, depth, { axis, seg, bevel, res: 5, uv: 0.25 });
}
export function rod(material, a, b, radius = 0.005, seg = 6) {
  const v = b.map((n, k) => n - a[k]), l = Math.hypot(...v);
  const part = disk(material, 0, 0, 0, radius, l, 'y', seg);
  return transform(part, { rotX: Math.asin(v[2] / l) * 180 / Math.PI, rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI, move: a.map((n, k) => (n + b[k]) / 2) });
}
export function path(material, points, radius = 0.004, seg = 5) {
  for (let i = 1; i < points.length; i++) rod(material, points[i - 1], points[i], radius, seg);
}

// The source's ellipsoid envelopes, with smooth analytic normals and indexed rings.
export function ellipsoid(material, component, { around = 24, rings = 12, texture = false } = {}) {
  const center = component.center, radius = component.size.map(n => n / 2);
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, a = v * Math.PI;
    for (let i = 0; i <= around; i++) {
      const u = i / around, b = u * TAU, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      P.push(...n.map((v, k) => center[k] + v * radius[k]));
      N.push(...unit(n.map((v, k) => v / radius[k]))); U.push(texture ? u : u * 3, texture ? v : v);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < around; i++) {
    const a = j * (around + 1) + i, b = a + around + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return mesh(material, P, I, U, N);
}

export function outline(component, axis) {
  const axes = [0, 1, 2].filter(k => k !== axis), unique = new Map();
  for (let i = 0; i < component.positions.length; i += 3) {
    const p = axes.map(k => component.positions[i + k]); unique.set(p.map(n => n.toFixed(5)).join(','), p);
  }
  const points = [...unique.values()], center = axes.map(k => component.center[k]);
  return points.sort((a, b) => Math.atan2(a[1] - center[1], a[0] - center[0]) - Math.atan2(b[1] - center[1], b[0] - center[0]));
}

// Fillet the original wing/fin outline, then roll its edges through four shallow bevel rings.
export function plate(material, component, axis, radius = 0.009) {
  const polygon = outline(component, axis), axes = [0, 1, 2].filter(k => k !== axis), rounded = [];
  for (let i = 0; i < polygon.length; i++) {
    const p = polygon[i], before = polygon[(i + polygon.length - 1) % polygon.length], after = polygon[(i + 1) % polygon.length];
    const move = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.min(0.12, radius / d); return p.map((v, k) => v + (q[k] - v) * t); };
    const a = move(before), b = move(after);
    for (const t of [0, 0.5, 1]) rounded.push(p.map((v, k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * v + t * t * b[k]));
  }
  const range = axes.map((k, i) => [Math.min(...rounded.map(p => p[i])), Math.max(...rounded.map(p => p[i]))]);
  for (const p of rounded) for (let k = 0; k < 2; k++) p[k] = component.min[axes[k]] + (p[k] - range[k][0]) / (range[k][1] - range[k][0]) * component.size[axes[k]];
  const P = [], I = [], U = [], center = axes.map(k => component.center[k]), half = component.size[axis] / 2;
  const bevel = Math.min(radius, half * 0.75), n = rounded.length;
  for (const [height, inset] of [[-half, bevel], [-half + bevel, 0], [half - bevel, 0], [half, bevel]]) {
    for (const p of rounded) {
      const at = [...component.center]; at[axis] += height;
      for (let k = 0; k < 2; k++) at[axes[k]] = center[k] + (p[k] - center[k]) * (1 - inset / Math.max(0.02, component.size[axes[k]] / 2));
      P.push(...at); U.push(p[0] / 0.4, p[1] / 0.4);
    }
  }
  const addTri = (a, b, c, expect) => {
    const ab = [0, 1, 2].map(k => P[b * 3 + k] - P[a * 3 + k]), ac = [0, 1, 2].map(k => P[c * 3 + k] - P[a * 3 + k]);
    const normal = cross(ab, ac);
    if (normal.reduce((s, v, k) => s + v * expect[k], 0) < 0) I.push(a, c, b); else I.push(a, b, c);
  };
  for (let j = 0; j < 3; j++) for (let i = 0; i < n; i++) {
    const a = j * n + i, b = j * n + (i + 1) % n, c = b + n, d = a + n;
    const outward = [0, 0, 0]; for (const k of axes) outward[k] = P[a * 3 + k] - component.center[k];
    addTri(a, b, c, outward); addTri(a, c, d, outward);
  }
  for (const j of [0, 3]) {
    const c = P.length / 3, at = [...component.center]; at[axis] += j ? half : -half;
    P.push(...at); U.push(center[0] / 0.4, center[1] / 0.4);
    const normal = [0, 0, 0]; normal[axis] = j ? 1 : -1;
    for (let i = 0; i < n; i++) addTri(c, j * n + i, j * n + (i + 1) % n, normal);
  }
  return mesh(material, P, I, U);
}

export function atlasDecal(material, cell, x, y, z, w, h, facing = 'up') {
  const part = decal(material, x, y, z, w, h, facing);
  atlasUV(part, cell); return part;
}
export function atlasUV(part, cell) {
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col * 256 + 3 + part.uvs[i] * 250) / 512;
    part.uvs[i + 1] = (row * 128 + 3 + part.uvs[i + 1] * 122) / 512;
  }
}

export function finish(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal), b = bounds(solid.flatMap(p => p.positions));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (b.max[k] - b.min[k]));
  const center = b.min.map((v, k) => (v + b.max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? b.min[k] : center[k])) * scale[k];
      p.normals.splice(i, 3, ...unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    }
    p.box = bounds(p.positions);
    // Kit cylinder caps repeat the same centre once per segment. Weld only identical
    // position/normal/UV tuples, retaining every hard edge and texture seam.
    const vertices = new Map(), P = [], N = [], U = [], remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const position = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...position, ...normal, ...uv].map(n => n.toFixed(7)).join(',');
      if (!vertices.has(key)) {
        vertices.set(key, P.length / 3); P.push(...position); N.push(...normal); U.push(...uv);
      }
      remap.push(vertices.get(key));
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`prp168 point limit: ${points}`);
  console.log(`  source envelope retained; ${points} points before GLB export`);
}
