import { roundedBox, box, cylinder, decal } from '../../kit.mjs';

// Small, uniformly textured parts can share the kit's coincident bevel vertices.
// The actual bevels and normals remain intact; this saves room for useful detail.
export function weld(part) {
  const found = new Map(), positions = [], normals = [], uvs = [], remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...p, ...n].map(v => Math.round(v * 1e7)).join(',');
    let index = found.get(key);
    if (index === undefined) {
      index = positions.length / 3; found.set(key, index);
      positions.push(...p); normals.push(...n); uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(index);
  }
  part.positions = positions; part.normals = normals; part.uvs = uvs;
  part.indices = part.indices.map(i => remap[i]);
  return part;
}

export function soft(mat, x, y, z, w, h, d, radius = .006, options = {}) {
  const { compact = true, ...shape } = options;
  const p = roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 1, uv: .45, ...shape });
  return compact ? weld(p) : p;
}

export const flat = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d);
export const tube = (mat, x, y, z, r, length, axis = 'y', segments = 10) =>
  weld(cylinder(mat, x, y, z, r, length, { axis, seg: segments, res: 2 }));

export function fit(part, min, max) {
  const old = part.box, scale = min.map((v, k) => (max[k] - v) / (old.max[k] - old.min[k]));
  for (let i = 0; i < part.positions.length; i += 3) {
    let length = 0;
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = min[k] + (part.positions[i + k] - old.min[k]) * scale[k];
      part.normals[i + k] /= scale[k]; length += part.normals[i + k] ** 2;
    }
    length = Math.sqrt(length);
    for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
  }
  part.box = { min: [...min], max: [...max] };
  return part;
}

export function originalTube(mat, element, height) {
  const axis = element.size.indexOf(Math.max(...element.size)), axes = ['x', 'y', 'z'];
  const cross = element.size.filter((_, k) => k !== axis);
  const part = tube(mat, ...element.center, Math.max(...cross) / 2, element.size[axis], axes[axis], 10);
  return fit(part, element.min, element.max.map((v, k) => k === 1 ? Math.min(v, height) : v));
}

export function print(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [rx, ry, rw, rh] = rect;
  p.uvs = p.uvs.map((v, i) => (i % 2 ? ry + v * rh : rx + v * rw) / 512);
  return p;
}

export function screw(M, x, y, z, facing = '+z', radius = .005) {
  const axis = facing.endsWith('x') ? 'x' : facing === 'up' ? 'y' : 'z';
  tube(M.METAL, x, y, z, radius, .0014, axis, 8);
  const offset = facing.startsWith('-') ? -.0009 : .0009;
  if (axis === 'x') decal(M.INK, x + offset, y, z, radius * 1.15, radius * .2, facing);
  else if (axis === 'y') decal(M.INK, x, y + offset, z, radius * 1.15, radius * .2, facing);
  else decal(M.INK, x, y, z + offset, radius * 1.15, radius * .2, facing);
}
