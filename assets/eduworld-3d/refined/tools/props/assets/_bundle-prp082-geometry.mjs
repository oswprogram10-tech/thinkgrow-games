import { allParts, roundedBox, cylinder, box, decal, transform } from '../../kit.mjs';

// Small, repeated parts keep the kit's rounded profile but share coincident
// vertices. The neutral material textures do not need separate UV seams here.
export function compact(part) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
  const remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3);
    const n = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...p, ...n].map(v => v.toFixed(8)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3);
      positions.push(...p); normals.push(...n); uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(seen.get(key));
  }
  for (let i = 0; i < part.indices.length; i += 3) {
    const a = remap[part.indices[i]], b = remap[part.indices[i + 1]], c = remap[part.indices[i + 2]];
    if (a !== b && b !== c && a !== c) indices.push(a, b, c);
  }
  Object.assign(part, { positions, normals, uvs, indices });
  return part;
}

export const soft = (m, x, y, z, w, h, d, r = 0.004, options = {}) =>
  compact(roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 3, uv: 0.42, ...options }));

export const tube = (m, x, y, z, radius, length, options = {}) =>
  compact(cylinder(m, x, y, z, radius, length, { seg: 8, res: 3, uv: 0.18, ...options }));

export function line(m, a, b, radius, sides = 8, options = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = tube(m, 0, 0, 0, radius, Math.hypot(dx, dy, dz), { seg: sides, ...options });
  transform(p, {
    rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
  return p;
}

// An eight-sided continuous sweep gives the original upward-bent pot hooks a
// soft bend without overlapping cylinders or a large tessellation cost.
export function wire(m, path, radius, sides = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  let distance = 0;
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    if (i) distance += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    for (let s = 0; s <= sides; s++) {
      const angle = s / sides * Math.PI * 2, nx = -dy / len * Math.cos(angle);
      const ny = dx / len * Math.cos(angle), nz = Math.sin(angle);
      positions.push(path[i][0] + nx * radius, path[i][1] + ny * radius, path[i][2] + nz * radius);
      normals.push(nx, ny, nz); uvs.push(distance / 0.2, s / sides);
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * (sides + 1) + s, b = a + sides + 1;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material: m, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

export function screw(metal, ink, x, y, z, facing = '+z', radius = 0.0038) {
  const axis = facing === 'up' ? 'y' : facing.endsWith('x') ? 'x' : 'z';
  tube(metal, x, y, z, radius, 0.0024, { axis, seg: 6 });
  const direction = facing.startsWith('-') ? -1 : 1;
  if (axis === 'z') decal(ink, x, y, z + direction * 0.0013, radius * 1.35, 0.0011, facing);
  else if (axis === 'x') decal(ink, x + direction * 0.0013, y, z, radius * 1.35, 0.0011, facing);
  else decal(ink, x, y + 0.0013, z, radius * 1.35, 0.0011, 'up');
}

export const flat = box;
export { decal, transform, allParts };
