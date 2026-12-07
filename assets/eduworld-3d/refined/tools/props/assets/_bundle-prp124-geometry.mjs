import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';

export const M = { wood: 0, cloth: 1, ivory: 2, frame: 3, welt: 4, woodJoint: 5, felt: 6, brass: 7, print: 8, stitch: 9, ivoryStitch: 10, pillow: 11, pillowStitch: 12 };

export function soft(material, x, y, z, w, h, d, r = .009, opts = {}) {
  return compact(roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: .42, ...opts }));
}

// Round-box face grids repeat the same bevel points. Share these within this bundle;
// the low-contrast material texture can continue over the tiny corner UV joins.
function compact(part) {
  const positions = [], normals = [], uvs = [], map = [], seen = new Map();
  for (let i = 0; i < part.positions.length; i += 3) {
    const key = [...part.positions.slice(i, i + 3), ...part.normals.slice(i, i + 3)].map(v => v.toFixed(7)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3);
      positions.push(...part.positions.slice(i, i + 3)); normals.push(...part.normals.slice(i, i + 3));
      uvs.push(...part.uvs.slice(i / 3 * 2, i / 3 * 2 + 2));
    }
    map.push(seen.get(key));
  }
  const indices = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = part.indices.slice(i, i + 3).map(n => map[n]);
    if (a !== b && b !== c && a !== c) indices.push(a, b, c);
  }
  Object.assign(part, { positions, normals, uvs, indices }); return part;
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function pin(material, x, y, z, r = .008, length = .004, axis = 'z') {
  const p = cylinder(material, x, y, z, r, length, { axis, seg: 8, res: 10, uv: .2 });
  // The kit's z-axis cylinder mapping reverses its winding.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return compact(p);
}

export function cord(material, path, radius = .0025, closed = false) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 4;
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const n = path.length, rings = closed ? n + 1 : n;
  for (let i = 0; i < rings; i++) {
    const at = path[i % n], prev = path[closed ? (i - 1 + n) % n : Math.max(0, i - 1)], next = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t = unit(next.map((v, k) => v - prev[k])), a = unit(cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), b = cross(t, a);
    for (let s = 0; s <= sides; s++) {
      const angle = s / sides * Math.PI * 2, normal = a.map((v, k) => v * Math.cos(angle) + b[k] * Math.sin(angle));
      positions.push(...at.map((v, k) => v + radius * normal[k])); normals.push(...normal); uvs.push(i / n, s / sides);
    }
  }
  for (let i = 0; i < rings - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * (sides + 1) + s, b = a + sides + 1; indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  // Four small bounds follow the perimeter, avoiding a solid rectangular AO shadow across its middle.
  if (closed && n >= 8) {
    const made = [], step = Math.ceil(n / 4), stride = sides + 1;
    for (let start = 0; start < n; start += step) {
      const end = Math.min(n, start + step), pp = positions.slice(start * stride * 3, (end + 1) * stride * 3);
      const nn = normals.slice(start * stride * 3, (end + 1) * stride * 3), uu = uvs.slice(start * stride * 2, (end + 1) * stride * 2), ii = [];
      for (let j = 0; j < end - start; j++) for (let s = 0; s < sides; s++) { const a = j * stride + s, b = a + stride; ii.push(a, a + 1, b + 1, a, b + 1, b); }
      const part = { material, positions: pp, normals: nn, uvs: uu, indices: ii, box: bounds(pp) }; allParts().push(part); made.push(part);
    }
    return made;
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) }; allParts().push(p); return p;
}

// A rounded rectangle in either the xz or xy plane, used for sewn cushion welts.
export function welt(material, x, y, z, w, d, r = .024, facing = 'up', tube = .0028) {
  const path = [];
  for (let corner = 0; corner < 4; corner++) {
    const sx = corner === 0 || corner === 3 ? 1 : -1, sz = corner < 2 ? 1 : -1;
    for (let step = 0; step < 4; step++) {
      const a = (corner + step / 3) * Math.PI / 2, px = sx * (w / 2 - r) + Math.cos(a) * r, pz = sz * (d / 2 - r) + Math.sin(a) * r;
      path.push(facing === 'up' ? [x + px, y, z + pz] : [x + px, y + pz, z]);
    }
  }
  return cord(material, path, tube, true);
}

// A shared 4 by 4 atlas supplies stitch work, embroidery, care labels, and module numbers.
export function patch(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (col + .006 + p.uvs[i] * .988) / 4;
    p.uvs[i + 1] = (row + .006 + p.uvs[i + 1] * .988) / 4;
  }
  return p;
}

// Recover both original back-panel axes, including the small nonuniform catalog stretch.
export function panelFrame(component) {
  const yz = [...new Map(component.vertices.map(v => [v.slice(1).map(n => n.toFixed(6)).join(','), v.slice(1)])).values()].sort((a, b) => a[0] - b[0]);
  const bottom = yz[0], lowerFront = yz[1], upperBack = yz[2];
  const normal = lowerFront.map((v, k) => v - bottom[k]), along = upperBack.map((v, k) => v - bottom[k]);
  const t = Math.hypot(...normal), length = Math.hypot(...along);
  return { x: component.center[0], y: component.center[1], z: component.center[2], w: component.size[0], t, length, normal: normal.map(v => v / t), along: along.map(v => -v / length) };
}

export function onPanel(part, f) {
  if (Array.isArray(part)) { part.forEach(p => onPanel(p, f)); return part; }
  const [a, b] = f.normal, [c, d] = f.along, det = a * d - b * c;
  for (let i = 0; i < part.positions.length; i += 3) {
    const y = part.positions[i + 1], z = part.positions[i + 2], ny = part.normals[i + 1], nz = part.normals[i + 2];
    part.positions[i] += f.x; part.positions[i + 1] = f.y + a * y + c * z; part.positions[i + 2] = f.z + b * y + d * z;
    const n = [part.normals[i], (d * ny - b * nz) / det, (-c * ny + a * nz) / det], l = Math.hypot(...n);
    for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / l;
  }
  part.box = bounds(part.positions); return part;
}

// Match the true exported vertex bounds to the catalog, with the bottom at zero.
export function exactSize(row) {
  const ps = allParts(), boxes = ps.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k]))), max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k])), origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = n[k] / l; }
    }
    p.box = bounds(p.positions);
  }
  const points = ps.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp124 point budget: ${points} > 6000`);
}
