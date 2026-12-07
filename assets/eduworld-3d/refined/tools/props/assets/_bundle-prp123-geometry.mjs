import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';

export const M = { wood: 0, fabric: 1, ivory: 2, frame: 3, piping: 4, woodEdge: 5, felt: 6, brass: 7, print: 8, stitch: 9, ivoryStitch: 10, pillow: 11, pillowStitch: 12 };

export function soft(m, x, y, z, w, h, d, r = .012, options = {}) {
  return roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .45, ...options });
}

export function pin(m, x, y, z, radius = .012, length = .006, axis = 'x') {
  const p = cylinder(m, x, y, z, radius, length, { axis, seg: 8, res: 10, uv: .3 });
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// A small sewn cord. Its round section is deliberately economical; the larger cushions carry the soft silhouette.
export function cord(material, path, radius = .003, closed = false) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 5;
  const unit = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = path.length, rings = closed ? n + 1 : n;
  for (let i = 0; i < rings; i++) {
    const at = path[i % n], prev = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], next = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const tangent = unit(next.map((v, k) => v - prev[k]));
    const u = unit(cross(tangent, Math.abs(tangent[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(tangent, u);
    for (let s = 0; s <= sides; s++) {
      const a = s / sides * Math.PI * 2, normal = u.map((c, k) => c * Math.cos(a) + v[k] * Math.sin(a));
      positions.push(...at.map((c, k) => c + normal[k] * radius)); normals.push(...normal); uvs.push(i / n, s / sides);
    }
  }
  for (let i = 0; i < rings - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * (sides + 1) + s, b = a + sides + 1; indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) }; allParts().push(p); return p;
}

export function welt(material, x, y, z, w, d, r = .025, plane = 'up', tube = .0028) {
  const path = [];
  for (let corner = 0; corner < 4; corner++) {
    const angle = corner * Math.PI / 2, sx = corner === 0 || corner === 3 ? 1 : -1, sz = corner < 2 ? 1 : -1;
    for (let step = 0; step < 4; step++) {
      const a = angle + step / 4 * Math.PI / 2;
      const px = sx * (w / 2 - r) + Math.cos(a) * r, pz = sz * (d / 2 - r) + Math.sin(a) * r;
      path.push(plane === 'up' ? [x + px, y, z + pz] : [x + px, y + pz, z]);
    }
  }
  return cord(material, path, tube, true);
}

// Four 256px squares in the shared atlas, cropped so filtering never reaches a neighbouring square.
export function patch(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), col = tile % 2, row = Math.floor(tile / 2);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + .006 + p.uvs[i] * .988) / 2;
    p.uvs[i + 1] = (row + .006 + p.uvs[i + 1] * .988) / 2;
  }
  return p;
}

export function backFrame(b) {
  const t = Math.hypot(b.ty, b.tz), length = Math.hypot(b.dy, b.dz);
  return { cy: b.y + (b.ty + b.dy) / 2, cz: b.z + (b.tz + b.dz) / 2, t, length, ey: [b.ty / t, b.tz / t], ez: [-b.dy / length, -b.dz / length] };
}

// The source variants have a small nonuniform stretch. Keep both original panel axes, including that stretch.
export function onBack(part, f, lower = 0) {
  const [a, b] = f.ey, [c, d] = f.ez, det = a * d - b * c;
  for (let i = 0; i < part.positions.length; i += 3) {
    const y = part.positions[i + 1], z = part.positions[i + 2], ny = part.normals[i + 1], nz = part.normals[i + 2];
    part.positions[i + 1] = f.cy + a * y + c * z + lower;
    part.positions[i + 2] = f.cz + b * y + d * z;
    const normal = [part.normals[i], (d * ny - b * nz) / det, (-c * ny + a * nz) / det], len = Math.hypot(...normal);
    for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k] / len;
  }
  part.box = bounds(part.positions); return part;
}

export function exactSize(row) {
  const ps = allParts(), boxes = ps.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k]))), max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k])), origin = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = n[k] / length; }
    }
    p.box = bounds(p.positions);
  }
  const points = ps.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp123 point budget: ${points} > 6000`);
}
