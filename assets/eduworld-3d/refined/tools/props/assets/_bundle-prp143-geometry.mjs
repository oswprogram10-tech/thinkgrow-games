import { allParts, box } from '../../kit.mjs';

const normal = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function mesh(material, P, N, U, I, decal = false) {
  const part = { material, positions: P.flat(), normals: N.flat(), uvs: U.flat(), indices: I, decal };
  updateBox(part); allParts().push(part); return part;
}
export function updateBox(p) {
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
}

// Convex source profiles retain the original hood and cabin slopes, with a small soft bevel.
export function roundedProfile(material, source, bevel = .018) {
  const half = source.size[0] / 2, cx = source.centre[0], cy = source.centre[1], cz = source.centre[2];
  const unique = [...new Map(source.positions.filter(p => p[0] > cx).map(p => [`${p[1]},${p[2]}`, [p[2], p[1]]])).values()];
  unique.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cz) - Math.atan2(b[1] - cy, b[0] - cz));
  const path = [];
  for (let i = 0; i < unique.length; i++) {
    const a = unique[(i + unique.length - 1) % unique.length], b = unique[i], c = unique[(i + 1) % unique.length];
    const v = normal([a[0] - b[0], a[1] - b[1]]), w = normal([c[0] - b[0], c[1] - b[1]]);
    // Acute cabin corners need a fillet wider than the side bevel, so the inset cannot fold back on itself.
    const t = Math.min(bevel * 4.2, Math.hypot(a[0] - b[0], a[1] - b[1]) * .25, Math.hypot(c[0] - b[0], c[1] - b[1]) * .25);
    const q = [b[0] + v[0] * t, b[1] + v[1] * t], r = [b[0] + w[0] * t, b[1] + w[1] * t];
    for (let j = 0; j <= 3; j++) { const u = j / 3; path.push([q[0] * (1 - u) ** 2 + 2 * b[0] * u * (1 - u) + r[0] * u ** 2,
      q[1] * (1 - u) ** 2 + 2 * b[1] * u * (1 - u) + r[1] * u ** 2]); }
  }
  const P = [], N = [], U = [], I = [], n = path.length;
  const outer = path.map((p, i) => { const a = path[(i + n - 1) % n], b = path[(i + 1) % n]; return normal([b[1] - a[1], -(b[0] - a[0])]); });
  const rings = [[-half, bevel, -1, .15], [-half + bevel, 0, -.35, 1], [half - bevel, 0, .35, 1], [half, bevel, 1, .15]];
  for (const [x, inset, nx, nyz] of rings) for (let i = 0; i <= n; i++) {
    const j = i % n, [z, y] = path[j], [nz, ny] = outer[j];
    P.push([cx + x, y - ny * inset, z - nz * inset]); N.push(normal([nx, ny * nyz, nz * nyz])); U.push([z / .8, y / .8]);
  }
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const a = r * (n + 1) + i, b = a + n + 1; I.push(a, b + 1, a + 1, a, b, b + 1); }
  for (const side of [-1, 1]) {
    const base = P.length; P.push([cx + side * half, cy, cz]); N.push([side, 0, 0]); U.push([cz, cy]);
    for (let i = 0; i <= n; i++) { const j = i % n, [z, y] = path[j], [nz, ny] = outer[j];
      P.push([cx + side * half, y - ny * bevel, z - nz * bevel]); N.push([side, 0, 0]); U.push([z / .8, y / .8]); }
    for (let i = 0; i < n; i++) I.push(...(side > 0 ? [base, base + i + 2, base + i + 1] : [base, base + i + 1, base + i + 2]));
  }
  return mesh(material, P, N, U, I);
}

export function beam(material, a, b, width = .009, depth = width) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d);
  // A direct orthogonal frame handles arbitrary slopes without Euler-order ambiguity.
  const z = normal(d), x = normal(cross(Math.abs(z[1]) > .95 ? [1, 0, 0] : [0, 1, 0], z)), y = cross(z, x);
  const q = box(material, 0, 0, 0, width, depth, len);
  for (let i = 0; i < q.positions.length; i += 3) {
    const v = q.positions.slice(i, i + 3), n = q.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) { q.positions[i + k] = (a[k] + b[k]) / 2 + x[k] * v[0] + y[k] * v[1] + z[k] * v[2]; q.normals[i + k] = x[k] * n[0] + y[k] * n[1] + z[k] * n[2]; }
  }
  updateBox(q); return q;
}

export function atlasUV(part, cell, inset = .015) {
  const col = cell % 4, row = Math.floor(cell / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + inset + part.uvs[i] * (1 - 2 * inset)) / 4;
    part.uvs[i + 1] = (row + inset + part.uvs[i + 1] * (1 - 2 * inset)) / 4;
  }
  return part;
}

export function quad(material, points, cell) {
  const a = points[1].map((v, k) => v - points[0][k]), b = points[2].map((v, k) => v - points[0][k]), n = normal(cross(a, b));
  const part = mesh(material, points, [n, n, n, n], [[0, 1], [1, 1], [1, 0], [0, 0]], [0, 1, 2, 0, 2, 3], true);
  return cell === undefined ? part : atlasUV(part, cell);
}

export function pane(material, gasket, source, cell) {
  const unique = [...new Map(source.positions.map(p => [p.map(v => v.toFixed(5)).join(','), p])).values()];
  if (unique.length !== 4) throw Error('Expected a four-corner original window');
  const n = source.normals[0], c = source.centre;
  const right = Math.abs(n[0]) > .8 ? [0, 0, -Math.sign(n[0])] : [Math.sign(n[2]) || 1, 0, 0];
  const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
  const ordered = unique.slice().sort((a, b) => a[1] - b[1]);
  const low = ordered.slice(0, 2).sort((a, b) => dot(a, right) - dot(b, right));
  const high = ordered.slice(2).sort((a, b) => dot(b, right) - dot(a, right));
  const outer = [...low, ...high].map(p => p.map((v, k) => v + n[k] * .001));
  const inner = outer.map(p => p.map((v, k) => c[k] + (v - c[k]) * (k === 1 ? .955 : .975) + n[k] * .0005));
  for (let i = 0; i < 4; i++) quad(gasket, [outer[i], outer[(i + 1) % 4], inner[(i + 1) % 4], inner[i]]);
  quad(material, inner, cell);
  // Convertibles have no opaque cabin behind the windshield, so the reverse is a real second face.
  if (source.positions.length === 6 && Math.abs(n[2]) > .8) quad(material, inner.slice().reverse().map(p => p.map((v, k) => v - n[k] * .0015)), cell);
  return { outer, inner, normal: n };
}

export function disc(material, x, y, z, radius, side, cell, seg = 20) {
  const P = [[x, y, z]], N = [[side, 0, 0]], U = [[.5, .5]], I = [];
  for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2; P.push([x, y + Math.sin(a) * radius, z + Math.cos(a) * radius]); N.push([side, 0, 0]); U.push([.5 + side * Math.cos(a) * .5, .5 - Math.sin(a) * .5]); }
  for (let i = 1; i <= seg; i++) I.push(...(side > 0 ? [0, i + 1, i] : [0, i, i + 1]));
  return atlasUV(mesh(material, P, N, U, I), cell);
}

export function steering(material, centre, outer = .104, inner = .082) {
  const P = [], N = [], U = [], I = [], seg = 18, tube = (outer - inner) / 2, mid = (outer + inner) / 2;
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= 5; j++) {
    const a = i / seg * 2 * Math.PI, b = j / 5 * 2 * Math.PI, r = mid + Math.cos(b) * tube;
    P.push([centre[0] + Math.cos(a) * r, centre[1] + Math.sin(a) * r, centre[2] + Math.sin(b) * tube]);
    N.push([Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]); U.push([i / seg, j / 5]);
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < 5; j++) { const a = i * 6 + j; I.push(a, a + 7, a + 1, a, a + 6, a + 7); }
  return mesh(material, P, N, U, I);
}

export function fit(row) {
  const parts = allParts(), P = parts.flatMap(p => p.positions);
  const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
      const n = normal(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])); p.normals.splice(i, 3, ...n);
    }
    updateBox(p);
  }
}

// Neutral microtextures do not need separate UV seams on coincident bevel vertices.
// Keep all text/atlas UVs intact; weld only exactly coincident positions and normals.
export function compactGeometry(atlasMaterial) {
  for (const p of allParts()) {
    if (p.material === atlasMaterial) continue;
    const seen = new Map(), remap = [], P = [], N = [], U = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const xyz = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const key = [...xyz, ...n].map(v => v.toFixed(7)).join(',');
      if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...xyz); N.push(...n); U.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
      remap[i] = seen.get(key);
    }
    const I = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const a = remap[p.indices[i]], b = remap[p.indices[i + 1]], c = remap[p.indices[i + 2]];
      if (a !== b && b !== c && a !== c) I.push(a, b, c);
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = I;
  }
}
