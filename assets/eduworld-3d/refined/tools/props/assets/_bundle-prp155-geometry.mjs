// Compact rounded details for the railway bundle; large surfaces use kit.roundedBox.
import { allParts, cylinder, decal, transform } from '../../kit.mjs';

const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((x) => x / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export function bounds(part) {
  part.box = { min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  return part;
}

function mesh(material) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  p.vertex = (at, normal, uv = [at[2] * 2, at[1] * 2]) => {
    const i = p.positions.length / 3; p.positions.push(...at); p.normals.push(...normal); p.uvs.push(...uv); return i;
  };
  p.tri = (a, b, c) => {
    const pos = (i) => p.positions.slice(i * 3, i * 3 + 3), aa = pos(a), bb = pos(b), cc = pos(c);
    const n = cross(bb.map((v, k) => v - aa[k]), cc.map((v, k) => v - aa[k]));
    const dot = n.reduce((sum, v, k) => sum + v * (p.normals[a * 3 + k] + p.normals[b * 3 + k] + p.normals[c * 3 + k]), 0);
    p.indices.push(...(dot < 0 ? [a, c, b] : [a, b, c]));
  };
  p.quad = (a, b, c, d) => { p.tri(a, b, c); p.tri(a, c, d); };
  p.finish = () => { delete p.vertex; delete p.tri; delete p.quad; delete p.finish; bounds(p); allParts().push(p); return p; };
  return p;
}

// A 24-point bevelled box. Shared face normals interpolate over the little round-shaded edges.
export function smallBox(material, cx, cy, cz, w, h, d, radius = 0.007) {
  const p = mesh(material), half = [w / 2, h / 2, d / 2], center = [cx, cy, cz];
  const r = Math.min(radius, ...half.map((v) => v * 0.92)), inner = half.map((v) => v - r), ids = new Map();
  const signs = [-1, 1];
  const id = (axis, sx, sy, sz) => ids.get([axis, sx, sy, sz].join('/'));
  for (let axis = 0; axis < 3; axis++) for (const s of signs) {
    const a = (axis + 1) % 3, b = (axis + 2) % 3, face = [];
    for (const [sa, sb] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const sg = [0, 0, 0]; sg[axis] = s; sg[a] = sa; sg[b] = sb;
      const at = half.map((v, k) => center[k] + sg[k] * (k === axis ? v : inner[k])), n = [0, 0, 0]; n[axis] = s;
      const vi = p.vertex(at, n, [at[a] * 2, at[b] * 2]); ids.set([axis, ...sg].join('/'), vi); face.push(vi);
    }
    p.quad(...face);
  }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
    const c = 3 - a - b;
    for (const sa of signs) for (const sb of signs) {
      const sg = [0, 0, 0]; sg[a] = sa; sg[b] = sb; sg[c] = -1;
      const a0 = id(a, ...sg), b0 = id(b, ...sg); sg[c] = 1;
      p.quad(a0, id(a, ...sg), id(b, ...sg), b0);
    }
  }
  for (const sx of signs) for (const sy of signs) for (const sz of signs) p.tri(id(0, sx, sy, sz), id(1, sx, sy, sz), id(2, sx, sy, sz));
  return p.finish();
}

export function rod(material, a, b, radius = 0.012, seg = 8) {
  const v = b.map((x, k) => x - a[k]), len = Math.hypot(...v), mid = a.map((x, k) => (x + b[k]) / 2);
  const p = cylinder(material, 0, 0, 0, radius, len, { seg, res: 10 });
  transform(p, { rotX: Math.acos(v[1] / len) * 180 / Math.PI, rotY: 0 });
  // A y-axis cylinder tilted around x points into +z; rotate it around y to the requested x/z heading.
  transform(p, { rotY: Math.atan2(v[0], v[2]) * 180 / Math.PI, move: mid });
  return p;
}

export function sticker(material, rect, cx, cy, cz, w, h, facing = '+z') {
  const p = decal(material, cx, cy, cz, w, h, facing), [x, y, rw, rh] = rect;
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? y : x) + v * (i % 2 ? rh : rw)) / 512);
  return p;
}

export function discSticker(material, rect, cx, cy, cz, r, facing = '+x', seg = 16) {
  const p = mesh(material), [x, y, w, h] = rect;
  const frame = facing === '+x' ? [[0, 0, -1], [0, 1, 0], [1, 0, 0]]
    : facing === '-x' ? [[0, 0, 1], [0, 1, 0], [-1, 0, 0]]
      : facing === '-z' ? [[-1, 0, 0], [0, 1, 0], [0, 0, -1]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const at = (a, b) => [cx, cy, cz].map((v, k) => v + frame[0][k] * a + frame[1][k] * b);
  const center = p.vertex([cx, cy, cz], frame[2], [(x + w / 2) / 512, (y + h / 2) / 512]);
  const ids = [];
  for (let i = 0; i <= seg; i++) {
    const a = Math.cos(i / seg * Math.PI * 2), b = Math.sin(i / seg * Math.PI * 2);
    ids.push(p.vertex(at(a * r, b * r), frame[2], [(x + (a + 1) * w / 2) / 512, (y + (1 - b) * h / 2) / 512]));
  }
  for (let i = 0; i < seg; i++) p.tri(center, ids[i], ids[i + 1]);
  p.decal = true; return p.finish();
}

export function ellipseBand(material, cx, cy, cz, rx, ry, length, seg = 32) {
  const p = mesh(material), rings = [];
  for (const z of [-length / 2, length / 2]) {
    const ring = [];
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      ring.push(p.vertex([cx + c * rx, cy + s * ry, cz + z], unit([c / rx, s / ry, 0]), [i / seg, (cz + z) * 3]));
    }
    rings.push(ring);
  }
  for (let i = 0; i < seg; i++) p.quad(rings[0][i], rings[1][i], rings[1][i + 1], rings[0][i + 1]);
  // Bands sit on a solid tank, so their hidden end rings do not need caps.
  p.decal = true; return p.finish();
}

export function hopperBody(material, w, profile, r = 0.018) {
  // Round the six corners of the original end-sloped hopper profile, then bevel its long side edges.
  const cy = profile.reduce((s, q) => s + q[0], 0) / profile.length, cz = 0, points = [];
  for (let i = 0; i < profile.length; i++) {
    const a = profile[(i + profile.length - 1) % profile.length], b = profile[i], c = profile[(i + 1) % profile.length];
    const ba = unit([a[0] - b[0], a[1] - b[1]]), bc = unit([c[0] - b[0], c[1] - b[1]]);
    const start = b.map((v, k) => v + ba[k] * r), end = b.map((v, k) => v + bc[k] * r);
    for (const t of [0, 0.5, 1]) points.push(b.map((v, k) => (1 - t) ** 2 * start[k] + 2 * t * (1 - t) * v + t * t * end[k]));
  }
  const p = mesh(material), rings = [];
  for (const [xx, inset, nx] of [[-w / 2, r, -1], [-w / 2 + r, 0, 0], [w / 2 - r, 0, 0], [w / 2, r, 1]]) {
    const ring = [];
    for (let i = 0; i < points.length; i++) {
      const q = points[i], prev = points[(i + points.length - 1) % points.length], next = points[(i + 1) % points.length];
      const tangent = unit([next[0] - prev[0], next[1] - prev[1]]), n = [0, tangent[1], -tangent[0]];
      if (n[1] * (q[0] - cy) + n[2] * q[1] < 0) { n[1] *= -1; n[2] *= -1; }
      const at = [xx, q[0] - n[1] * inset, q[1] - n[2] * inset];
      ring.push(p.vertex(at, nx ? [nx, 0, 0] : n));
    }
    rings.push(ring);
  }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < points.length; i++) {
    const next = (i + 1) % points.length; p.quad(rings[k][i], rings[k + 1][i], rings[k + 1][next], rings[k][next]);
  }
  for (const k of [0, 3]) {
    const center = p.vertex([k === 0 ? -w / 2 : w / 2, cy, cz], [k === 0 ? -1 : 1, 0, 0]);
    for (let i = 0; i < points.length; i++) p.tri(center, rings[k][i], rings[k][(i + 1) % points.length]);
  }
  return p.finish();
}
