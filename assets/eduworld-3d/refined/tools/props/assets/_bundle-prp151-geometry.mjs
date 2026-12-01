import { allParts, decal } from '../../kit.mjs';

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
const minus = (a, b) => a.map((x, i) => x - b[i]);
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

export function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  p.box = { min, max }; return p;
}

function mesh(material) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  allParts().push(p); return p;
}
function vertex(p, at, n, uv = [at[0] + at[2] * 0.17, at[1] + at[2]]) {
  const i = p.positions.length / 3; p.positions.push(...at); p.normals.push(...n); p.uvs.push(...uv); return i;
}
function polygon(p, ids, normal) {
  const at = (i) => p.positions.slice(i * 3, i * 3 + 3);
  if (dot(cross(minus(at(ids[1]), at(ids[0])), minus(at(ids[2]), at(ids[0]))), normal) < 0) ids = ids.toReversed();
  for (let i = 1; i < ids.length - 1; i++) p.indices.push(ids[0], ids[i], ids[i + 1]);
}

// Three shared vertices at each corner give a smooth, compact 24-point bevelled box.
export function softBox(material, x, y, z, w, h, d, radius = 0.015) {
  const p = mesh(material), half = [w / 2, h / 2, d / 2], r = Math.min(radius, ...half.map(v => v * 0.88));
  const ids = new Map(), key = (s, a) => `${s.join(',')}/${a}`;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
    const s = [sx, sy, sz];
    for (let a = 0; a < 3; a++) {
      const at = half.map((v, k) => s[k] * (v - (k === a ? 0 : r)) + [x, y, z][k]);
      const n = [0, 0, 0]; n[a] = s[a]; ids.set(key(s, a), vertex(p, at, n));
    }
    polygon(p, [0, 1, 2].map(a => ids.get(key(s, a))), s);
  }
  for (let a = 0; a < 3; a++) for (const sign of [-1, 1]) {
    const b = (a + 1) % 3, c = (a + 2) % 3, face = [];
    for (const [sb, sc] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const s = [0, 0, 0]; s[a] = sign; s[b] = sb; s[c] = sc; face.push(ids.get(key(s, a)));
    }
    const n = [0, 0, 0]; n[a] = sign; polygon(p, face, n);
  }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
    const c = 3 - a - b;
    for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
      const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[a] = s1[a] = sa; s0[b] = s1[b] = sb; s0[c] = -1; s1[c] = 1;
      const n = [0, 0, 0]; n[a] = sa; n[b] = sb;
      polygon(p, [ids.get(key(s0, a)), ids.get(key(s1, a)), ids.get(key(s1, b)), ids.get(key(s0, b))], n);
    }
  }
  return bounds(p);
}

// The measured original side profile, with a narrow rounded band along each end.
export function profile(material, halfX, yz, r = 0.025) {
  const p = mesh(material), n = yz.length;
  const area = yz.reduce((s, a, i) => { const b = yz[(i + 1) % n]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
  const edge = yz.map((a, i) => { const b = yz[(i + 1) % n]; return unit([b[1] - a[1], a[0] - b[0]]).map(v => v * Math.sign(area)); });
  const normals = edge.map((e, i) => unit(e.map((v, k) => v + edge[(i + n - 1) % n][k])));
  const inner = yz.map((a, i) => { const m = normals[i], scale = r / Math.max(0.35, dot(m, edge[i])); return a.map((v, k) => v - m[k] * scale); });
  const rings = [];
  for (const s of [-1, 1]) {
    const cap = inner.map((a) => vertex(p, [s * halfX, ...a], [s, 0, 0]));
    const band = yz.map((a, i) => vertex(p, [s * (halfX - r), ...a], [0, ...normals[i]]));
    polygon(p, cap, [s, 0, 0]);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; polygon(p, [cap[i], cap[j], band[j], band[i]], [s, ...edge[i]]); }
    rings.push(band);
  }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; polygon(p, [rings[0][i], rings[0][j], rings[1][j], rings[1][i]], [0, ...edge[i]]); }
  return bounds(p);
}

export function quad(material, corners, normal, uv = [[0, 1], [1, 1], [1, 0], [0, 0]]) {
  const p = mesh(material), ids = corners.map((at, i) => vertex(p, at, normal, uv[i]));
  polygon(p, ids, normal); p.decal = true; return bounds(p);
}

export function rod(material, a, b, width = 0.012) {
  const p = mesh(material), dir = unit(minus(b, a));
  const u = unit(cross(dir, Math.abs(dir[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(dir, u), rings = [];
  for (const at of [a, b]) {
    const ids = [];
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3, n = u.map((x, k) => x * Math.cos(angle) + v[k] * Math.sin(angle));
      ids.push(vertex(p, at.map((x, k) => x + n[k] * width / 2), n));
    }
    rings.push(ids);
  }
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; polygon(p, [rings[0][i], rings[0][j], rings[1][j], rings[1][i]], minus(p.positions.slice(rings[0][i] * 3, rings[0][i] * 3 + 3), a)); }
  polygon(p, rings[0], dir.map(x => -x)); polygon(p, rings[1], dir); return bounds(p);
}

export function wheelRing(material, x, y, z, contour, segments = 16) {
  const p = mesh(material), rings = [];
  for (let k = 0; k < contour.length; k++) {
    const [offset, radius] = contour[k], a = contour[Math.max(0, k - 1)], b = contour[Math.min(contour.length - 1, k + 1)];
    const normal = unit([a[1] - b[1], b[0] - a[0]]), ids = [];
    for (let i = 0; i < segments; i++) {
      const t = i * 2 * Math.PI / segments, c = Math.cos(t), s = Math.sin(t);
      ids.push(vertex(p, [x + offset, y + radius * c, z + radius * s], [normal[0], normal[1] * c, normal[1] * s], [i / segments, offset * 5]));
    }
    rings.push(ids);
  }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments, t = (i + 0.5) * Math.PI * 2 / segments;
    const a = contour[k], b = contour[k + 1], nx = a[1] - b[1], nr = b[0] - a[0];
    polygon(p, [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]], [nx, nr * Math.cos(t), nr * Math.sin(t)]);
  }
  return bounds(p);
}

export function sticker(material, rect, x, y, z, w, h, facing) {
  const p = decal(material, x, y, z, w, h, facing), [rx, ry, rw, rh] = rect;
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? ry : rx) + v * (i % 2 ? rh : rw)) / 512); return p;
}

export function fit(row) {
  const ps = allParts(), solid = ps.filter(p => !p.decal);
  const lo = [0, 1, 2].map(k => Math.min(...solid.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...solid.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const center = [(hi[0] + lo[0]) / 2, lo[1], (hi[2] + lo[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k]; p.normals[i + k] = n[k]; }
    }
    bounds(p);
  }
  const count = ps.reduce((s, p) => s + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`prp151 point budget exceeded: ${count}`);
}
