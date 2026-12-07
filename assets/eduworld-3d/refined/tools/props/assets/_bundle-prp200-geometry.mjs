import { allParts, roundedBox, transform } from '../../kit.mjs';

export const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
export function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

export function soft(m, x, y, z, w, h, d, r = .004, seg = 1) {
  return roundedBox(m, x, y, z, w, h, d, Math.min(r, w * .45, h * .45, d * .45), { seg, res: 2, uv: .18 });
}

export function beam(m, a, b, w, d = w, r = .002) {
  const v = b.map((q, k) => q - a[k]), length = Math.hypot(...v);
  return transform(soft(m, 0, 0, 0, w, length, d, r), {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((q, k) => (q + b[k]) / 2),
  });
}

// Sample the actual source triangles: stitching follows the sloped torso,
// raised arms, brim, shoes and flags instead of floating above their boxes.
export function surface(c, x, y, side = 1, up = false) {
  const axes = up ? [0, 2, 1] : [0, 1, 2];
  let best = side > 0 ? -Infinity : Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => axes.map(k => c.positions[j][k]));
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-12) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) {
      const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
      best = side > 0 ? Math.max(best, z) : Math.min(best, z);
    }
  }
  return Number.isFinite(best) ? best : (side > 0 ? c.max[axes[2]] : c.min[axes[2]]);
}

export function seam(m, c, points, w = .0018, side = 1, up = false, lift = .0012) {
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [], decal: true };
  points.forEach(([x, y], i) => {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const l = Math.hypot(next[0] - prev[0], next[1] - prev[1]) || 1;
    const dx = -(next[1] - prev[1]) / l * w / 2, dy = (next[0] - prev[0]) / l * w / 2;
    for (const s of [-1, 1]) {
      const px = x + s * dx, py = y + s * dy, z = surface(c, px, py, side, up) + side * lift;
      p.positions.push(...(up ? [px, z, py] : [px, py, z]));
      p.normals.push(...(up ? [0, side, 0] : [0, 0, side]));
      p.uvs.push((s + 1) / 2, i / Math.max(1, points.length - 1));
    }
    if (i) {
      const a = i * 2 - 2;
      p.indices.push(...((side > 0) !== up ? [a, a + 2, a + 3, a, a + 3, a + 1] : [a, a + 3, a + 2, a, a + 1, a + 3]));
    }
  });
  p.box = bounds(p.positions); allParts().push(p); return p;
}

export function outline(m, c, x, y, w, h, side = 1, t = .0018) {
  return seam(m, c, [[x - w / 2, y + h / 2], [x + w / 2, y + h / 2], [x + w / 2, y - h / 2], [x - w / 2, y - h / 2], [x - w / 2, y + h / 2]], t, side);
}

export function patch(m, c, x, y, w, h, { tile, side = 1, lift = .0016, nx = 1, ny = 1 } = {}) {
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [], decal: true };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    const px = x + (i / nx - .5) * w, py = y + (j / ny - .5) * h;
    p.positions.push(px, py, surface(c, px, py, side) + side * lift); p.normals.push(0, 0, side);
    p.uvs.push(tile ? (tile[0] + i / nx * tile[2]) / 512 : i / nx, tile ? (tile[1] + (1 - j / ny) * tile[3]) / 512 : 1 - j / ny);
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, e = d + 1;
    p.indices.push(...(side > 0 ? [a, b, e, a, e, d] : [a, e, b, a, d, e]));
  }
  p.box = bounds(p.positions); allParts().push(p); return p;
}

export function stud(m, x, y, z, radius = .0035, side = 1, seg = 8) {
  const p = { material: m, positions: [x, y, z + side * radius * .22], normals: [0, 0, side], uvs: [.5, .5], indices: [] };
  for (let i = 0; i < seg; i++) {
    const a = i * Math.PI * 2 / seg;
    p.positions.push(x + Math.cos(a) * radius, y + Math.sin(a) * radius, z);
    p.normals.push(0, 0, side); p.uvs.push(.5 + Math.cos(a) * .5, .5 + Math.sin(a) * .5);
    p.indices.push(...(side > 0 ? [0, i + 1, (i + 1) % seg + 1] : [0, (i + 1) % seg + 1, i + 1]));
  }
  p.box = bounds(p.positions); allParts().push(p); return p;
}

export function ring(m, c, radius, width = .0025, side = 1, seg = 24) {
  const p = { material: m, positions: [], normals: [], uvs: [], indices: [], decal: true };
  for (let i = 0; i <= seg; i++) for (const r of [radius - width / 2, radius + width / 2]) {
    const a = i * Math.PI * 2 / seg, x = c.center[0] + Math.cos(a) * r, y = c.center[1] + Math.sin(a) * r;
    p.positions.push(x, y, surface(c, x, y, side) + side * .0012);
    p.normals.push(0, 0, side); p.uvs.push(i / seg, r / radius);
    if (i && r > radius) { const j = i * 2 - 2; p.indices.push(...(side > 0 ? [j, j + 1, j + 3, j, j + 3, j + 2] : [j, j + 3, j + 1, j, j + 2, j + 3])); }
  }
  p.box = bounds(p.positions); allParts().push(p); return p;
}

export function finish(row) {
  const ps = allParts();
  // Repeating neutral textures permit sharing coincident bevel vertices.
  for (const p of ps) {
    if (p.decal) continue;
    const seen = new Map(), remap = [], P = [], N = [], U = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const position = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3);
      const key = [...position, ...normal].map(v => v.toFixed(6)).join('/');
      if (!seen.has(key)) {
        seen.set(key, P.length / 3); P.push(...position); N.push(...normal); U.push(...p.uvs.slice(i * 2, i * 2 + 2));
      }
      remap.push(seen.get(key));
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
    p.box = bounds(p.positions);
  }
  const b = bounds(ps.flatMap(p => p.positions));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (b.max[k] - b.min[k]));
  const origin = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  if (scale.some(v => Math.abs(v - 1) > .015)) throw Error(`${row.short}: detail changed the original silhouette by over 1.5%: ${scale}`);
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  console.log(`${row.short}: ${points} POSITION points; exact fit scale ${scale.map(v => v.toFixed(6)).join(' / ')}`);
}
