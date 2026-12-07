import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';

export const M = { body: 0, tyre: 1, metal: 2, dark: 3, ivory: 4, glass: 5, trim: 6, seat: 7, print: 8 };
const key = a => a.map(n => n.toFixed(5)).join(',');
const bounds = positions => ({
  min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))),
});

export function rb(mat, x, y, z, w, h, d, r = 0.006) {
  const p = roundedBox(mat, x, y, z, w, h, d, Math.min(r, w * 0.2, h * 0.2, d * 0.2), { seg: 1, res: 10, uv: 0.35 });
  // Neutral material grain permits continuous UVs across bevel joins. Weld
  // identical bevel vertices instead of paying for all six face copies.
  const positions = [], normals = [], uvs = [], seen = new Map(), remap = [];
  for (let i = 0; i < p.positions.length; i += 3) {
    const point = p.positions.slice(i, i + 3), normal = p.normals.slice(i, i + 3), k = key(point) + ':' + key(normal);
    if (!seen.has(k)) {
      seen.set(k, positions.length / 3); positions.push(...point); normals.push(...normal);
      uvs.push((point[0] + point[2] * 0.61) / 0.35, (point[1] + point[2] * 0.45) / 0.35);
    }
    remap.push(seen.get(k));
  }
  p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
  return p;
}

export function rod(mat, a, b, r = 0.012, segments = 8) {
  const delta = b.map((v, i) => v - a[i]), length = Math.hypot(...delta);
  const part = cylinder(mat, 0, 0, 0, r, length, { axis: 'y', seg: segments, res: 10 });
  const direction = delta.map(v => v / length);
  // Rodrigues rotation from +y to the requested segment.
  const cross = [direction[2], 0, -direction[0]], sine = Math.hypot(...cross), cosine = direction[1];
  const turn = v => {
    if (sine < 1e-8) return cosine > 0 ? v : [v[0], -v[1], -v[2]];
    const a = cross.map(v => v / sine), dot = a.reduce((s, n, i) => s + n * v[i], 0);
    const av = [a[1] * v[2] - a[2] * v[1], a[2] * v[0] - a[0] * v[2], a[0] * v[1] - a[1] * v[0]];
    return v.map((n, i) => n * cosine + av[i] * sine + a[i] * dot * (1 - cosine));
  };
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = turn(part.positions.slice(i, i + 3)), n = turn(part.normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) { part.positions[i + k] = p[k] + (a[k] + b[k]) / 2; part.normals[i + k] = n[k]; }
  }
  part.box = bounds(part.positions);
  return part;
}

export function sticker(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing);
  const u = cell % 4, v = Math.floor(cell / 4);
  p.uvs = p.uvs.map((n, i) => {
    const strip = i % 2 && (cell === 0 || cell === 1);
    return (n * (strip ? 48 / 128 : 0.984) + (strip ? 40 / 128 : 0.008) + (i % 2 ? v : u)) / 4;
  });
  return p;
}

export function originalGeometry(s) {
  let rounded = 0, preserved = 0;
  for (const primitive of s.primitives) {
    const parent = primitive.positions.map((_, i) => i), positionIds = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const union = (a, b) => { parent[root(a)] = root(b); };
    primitive.positions.forEach((p, i) => {
      const k = key(p) + ':' + key(primitive.colors[i]);
      if (positionIds.has(k)) union(i, positionIds.get(k)); else positionIds.set(k, i);
    });
    for (let i = 0; i < primitive.indices.length; i += 3) {
      union(primitive.indices[i], primitive.indices[i + 1]); union(primitive.indices[i], primitive.indices[i + 2]);
    }
    const groups = new Map();
    for (let i = 0; i < primitive.indices.length; i += 3) {
      const r = root(primitive.indices[i]);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...primitive.indices.slice(i, i + 3));
    }
    for (const indices of groups.values()) {
      const color = primitive.colors[indices[0]].slice(0, 3);
      const name = Object.keys(s.palette).find(name => color.every((c, i) => Math.abs(c - s.palette[name][i]) < 0.00001));
      if (!name) throw Error(`Unmapped source colour ${color}`);
      const material = M[name], points = indices.map(i => primitive.positions[i]);
      const unique = [...new Map(points.map(p => [key(p), p])).values()];
      const b = bounds(points.flat()), size = b.max.map((v, k) => v - b.min[k]), center = b.max.map((v, k) => (v + b.min[k]) / 2);
      const isBox = unique.length === 8 && unique.every(p => p.every((v, k) => Math.min(Math.abs(v - b.min[k]), Math.abs(v - b.max[k])) < 0.00001));
      if (isBox && Math.min(...size) >= 0.075 && name !== 'tyre') {
        rb(material, ...center, ...size, Math.min(0.018, Math.min(...size) * 0.12));
        rounded++;
        continue;
      }
      const p = { material, positions: [], normals: [], uvs: [], indices: [], box: b }, seen = new Map();
      for (const i of indices) {
        const point = primitive.positions[i], normal = primitive.normals[i], k = key(point) + ':' + key(normal);
        if (!seen.has(k)) {
          seen.set(k, p.positions.length / 3); p.positions.push(...point); p.normals.push(...normal);
          const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
          let uv = axis === 0 ? [point[2], point[1]] : axis === 1 ? [point[0], point[2]] : [point[0], point[1]];
          if (name === 'glass') {
            const a = axis === 0 ? 2 : 0;
            uv = [(point[a] - b.min[a]) / (size[a] || 1), 1 - (point[1] - b.min[1]) / (size[1] || 1)];
            p.uvs.push((3 + 0.008 + uv[0] * 0.984) / 4, (1 + 0.008 + uv[1] * 0.984) / 4);
          } else p.uvs.push(...uv.map(n => n / 0.32));
        }
        p.indices.push(seen.get(k));
      }
      allParts().push(p); preserved++;
    }
  }
  return { rounded, preserved };
}

export function fitCatalog(row) {
  const parts = allParts(), b = bounds(parts.filter(p => !p.decal).flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], scale = b.max.map((v, k) => target[k] / (v - b.min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (p.positions[i + k] - b.min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp161 point budget exceeded: ${points}`);
  return points;
}
