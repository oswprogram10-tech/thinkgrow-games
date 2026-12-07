import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';

// Weld a rounded part's shared face boundaries, retaining its smooth normals and planar UVs.
// Rounded thin hardware then costs about 56 vertices, instead of a densely subdivided box.
export function compact(part) {
  const positions = [], normals = [], uvs = [], indices = [], found = new Map(), remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
    // Painted and metal textures are fine neutral grain, so sharing boundary UVs is invisible.
    const key = [...p, ...n].map(x => x.toFixed(7)).join(',');
    if (!found.has(key)) {
      found.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv);
    }
    remap.push(found.get(key));
  }
  for (const i of part.indices) indices.push(remap[i]);
  Object.assign(part, { positions, normals, uvs, indices });
  return part;
}

export function rb(mat, x, y, z, w, h, d, r = 0.008, large = false) {
  return compact(roundedBox(mat, x, y, z, w, h, d, r,
    { seg: large ? 2 : 1, res: large ? 0.55 : 10, uv: 0.32 }));
}

export function cyl(mat, x, y, z, radius, length, axis = 'y', seg = 12, bevel = 0) {
  return compact(cylinder(mat, x, y, z, radius, length, { axis, seg, bevel, res: 10, uv: 0.4 }));
}

export function bar(mat, a, b, width = 0.012, depth = width) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], length = Math.hypot(dx, dy, dz);
  const part = rb(mat, 0, 0, 0, width, length, depth, Math.min(width, depth) * 0.27);
  const zAngle = -Math.atan2(dx, Math.hypot(dy, dz)) * 180 / Math.PI;
  const xAngle = Math.atan2(dz, dy) * 180 / Math.PI;
  return transform(part, { rotX: xAngle, rotZ: zAngle, move: a.map((x, k) => (x + b[k]) / 2) });
}

export function tile(mat, index, x, y, z, w, h, facing) {
  const part = decal(mat, x, y, z, w, h, facing);
  const col = index % 4, row = Math.floor(index / 4), inset = 1.5 / 512;
  part.uvs = part.uvs.map((v, k) => (k % 2 ? row : col) / 4 + inset + v * (0.25 - 2 * inset));
  return part;
}

function hubFace(mat, x, y, z, radius, side, variant) {
  // An opaque circular cap avoids square sticker corners. Its real face sets the original wheel width.
  const quadrant = variant - 1, col = quadrant % 2, row = Math.floor(quadrant / 2), seg = 20;
  const u0 = (128 + col * 64 + 1) / 512, v0 = (256 + row * 64 + 1) / 512, span = 62 / 512;
  const P = [x, y, z], N = [side, 0, 0], U = [u0 + span / 2, v0 + span / 2], I = [];
  for (let i = 0; i < seg; i++) {
    const angle = i / seg * Math.PI * 2, a = Math.cos(angle), b = Math.sin(angle);
    P.push(x, y + b * radius, z - side * a * radius); N.push(side, 0, 0);
    U.push(u0 + (a + 1) / 2 * span, v0 + (1 - b) / 2 * span);
    I.push(0, i + 1, (i + 1) % seg + 1);
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [x, y - radius, z - radius], max: [x, y + radius, z + radius] } };
  allParts().push(part);
  return part;
}

export function wheel(m, x, y, z, radius, variant) {
  // The originals use a 14-sided tyre with z at a polygon tip. Keep that radius and floor contact.
  const tyre = cyl(m.rubber, x, y, z, radius, 0.13, 'x', 14, 0.012);
  transform(tyre, { rotX: 90, about: [x, y, z] });
  const side = x > 0 ? 1 : -1;
  cyl(m.ivory, x + side * 0.073, y, z, radius * 0.6, 0.018, 'x', 16);
  cyl(m.frame, x + side * 0.091, y, z, radius * 0.43, 0.017, 'x', 12);
  cyl(m.metal, x + side * 0.087, y, z, radius * 0.23, 0.018, 'x', 10);
  hubFace(m.wheelPrint, x + side * 0.1, y, z, radius * 0.41, side, variant);
  // Tiny valve and an embossed sidewall stripe, placed within the original tyre silhouette.
  const angle = (variant + 1) * 0.55;
  cyl(m.metal, x + side * 0.083, y + Math.sin(angle) * radius * 0.71, z + Math.cos(angle) * radius * 0.71, 0.009, 0.012, 'x', 6);
}

export function finish(row) {
  const parts = allParts(), solid = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solid.map(p => Math.min(...p.positions.filter((_, i) => i % 3 === k)))));
  const max = [0, 1, 2].map(k => Math.max(...solid.map(p => Math.max(...p.positions.filter((_, i) => i % 3 === k)))));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => {
      const k = i % 3, next = (v - center[k]) * scale[k];
      // A label on the outermost hub never changes the exact catalog footprint.
      return p.decal ? Math.max(k === 1 ? 0 : -target[k] / 2, Math.min(k === 1 ? target[k] : target[k] / 2, next)) : next;
    });
    p.normals = p.normals.map((v, i) => v / scale[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const length = Math.hypot(...p.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) p.normals[i + k] /= length || 1;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds bundle budget`);
}
