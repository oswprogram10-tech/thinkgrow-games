import { roundedBox, cylinder, decal, allParts } from '../../kit.mjs';

// Weld coincident bevel vertices on small repeated parts. Neutral fine-grain
// textures tolerate their shared corner UVs without visible material seams.
function weld(part) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map(), remap = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...p, ...n].map(v => v.toFixed(8)).join(',');
    if (!seen.has(key)) {
      seen.set(key, positions.length / 3);
      positions.push(...p); normals.push(...n); uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(seen.get(key));
  }
  for (let i = 0; i < part.indices.length; i += 3) {
    const [a, b, c] = part.indices.slice(i, i + 3).map(v => remap[v]);
    if (a !== b && b !== c && c !== a) indices.push(a, b, c);
  }
  Object.assign(part, { positions, normals, uvs, indices });
  return part;
}

export const soft = (m, x, y, z, w, h, d, r = .004, options = {}) =>
  weld(roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 3, uv: .55, ...options }));
export const tube = (m, x, y, z, radius, length, options = {}) =>
  weld(cylinder(m, x, y, z, radius, length, { seg: 8, res: 3, uv: .18, ...options }));

function add(material, positions, normals, uvs, indices, isDecal = false) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max }, ...(isDecal ? { decal: true } : {}) };
  allParts().push(part);
  return part;
}

// A fine rounded rectangular groove, on an otherwise solid coloured door.
export function outline(material, x, y, z, w, h, radius = .018, line = .002) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let corner = 0; corner < 4; corner++) {
    const sx = corner < 2 ? 1 : -1, sy = corner === 0 || corner === 3 ? 1 : -1;
    const cx = x + sx * (w / 2 - radius), cy = y + sy * (h / 2 - radius);
    for (let i = 0; i <= 3; i++) {
      const a = (90 - corner * 90 - i * 30) * Math.PI / 180;
      for (const r of [radius, radius - line]) {
        positions.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z);
        normals.push(0, 0, 1); uvs.push(0, 0);
      }
    }
  }
  const count = positions.length / 6;
  for (let i = 0; i < count; i++) {
    const a = i * 2, b = ((i + 1) % count) * 2;
    indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return add(material, positions, normals, uvs, indices, true);
}

export function slot(material, x, y, z, w, h) {
  const positions = [x, y, z], normals = [0, 0, 1], uvs = [.5, .5], indices = [];
  for (const end of [1, -1]) for (let i = 0; i <= 6; i++) {
    const a = (-90 + (end < 0 ? 180 : 0) + i * 30) * Math.PI / 180;
    positions.push(x + end * (w - h) / 2 + Math.cos(a) * h / 2, y + Math.sin(a) * h / 2, z);
    normals.push(0, 0, 1); uvs.push(0, 0);
  }
  for (let i = 0; i < 14; i++) indices.push(0, i + 1, (i + 1) % 14 + 1);
  return add(material, positions, normals, uvs, indices, true);
}

// Thin joined strokes for small, same-hue food pictograms. These are engraved
// marks on the painted leaves, with no opaque paper rectangle or extra texture.
export function engraving(material, x, y, z, scale, paths, line = .0016) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const path of paths) {
    const base = positions.length / 3, closed = path[0].every((v, k) => v === path.at(-1)[k]);
    for (let i = 0; i < path.length; i++) {
      const a = path[i === 0 && closed ? path.length - 2 : Math.max(0, i - 1)];
      const b = path[i === path.length - 1 && closed ? 1 : Math.min(path.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
      for (const side of [-1, 1]) {
        positions.push(x + path[i][0] * scale - side * dy / len * line / 2,
          y + path[i][1] * scale + side * dx / len * line / 2, z);
        normals.push(0, 0, 1); uvs.push(0, 0);
      }
    }
    for (let i = 0; i < path.length - 1; i++) {
      const a = base + i * 2, b = a + 2;
      indices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return add(material, positions, normals, uvs, indices, true);
}

// Low-point continuous U-shaped pull, swept in the y/z plane with round bends.
export function pull(material, x, cy, front, maxZ, height, radius) {
  const low = cy - height / 2, high = cy + height / 2, z = maxZ - radius;
  const path = [[low, front + .002], [low, z - .010], [low + .010, z],
    [cy, z], [high - .010, z], [high, z - .010], [high, front + .002]];
  const positions = [], normals = [], uvs = [], indices = [], sides = 8;
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const dy = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dy, dz);
    for (let j = 0; j <= sides; j++) {
      const angle = j / sides * Math.PI * 2, nx = Math.cos(angle);
      const ny = -dz / len * Math.sin(angle), nz = dy / len * Math.sin(angle);
      positions.push(x + nx * radius, path[i][0] + ny * radius, path[i][1] + nz * radius);
      normals.push(nx, ny, nz); uvs.push(j / sides, i / (path.length - 1));
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return add(material, positions, normals, uvs, indices);
}

// A flush circular fastener is a visible disc, with a separate real slot.
export function screw(material, slot, x, y, z, facing = '+z', radius = .004) {
  const frames = {
    '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    '+x': [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    '-x': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
  };
  const [right, up, normal] = frames[facing], center = [x, y, z];
  const positions = [...center], normals = [...normal], uvs = [.5, .5], indices = [];
  for (let j = 0; j <= 8; j++) {
    const a = j / 8 * Math.PI * 2;
    positions.push(...center.map((v, k) => v + radius * (right[k] * Math.cos(a) + up[k] * Math.sin(a))));
    normals.push(...normal); uvs.push(.5 + Math.cos(a) / 2, .5 + Math.sin(a) / 2);
    if (j < 8) indices.push(0, j + 1, j + 2);
  }
  add(material, positions, normals, uvs, indices, true);
  const at = center.map((v, k) => v + normal[k] * .00012);
  decal(slot, ...at, radius * 1.2, .0010, facing);
}

export { decal, allParts };
