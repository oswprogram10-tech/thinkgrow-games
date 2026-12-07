// Small opaque, closed surfaces. All coordinates are fitted to the catalog only after assembly.
import { allParts } from '../../kit.mjs';

const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]);
    max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

function register(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3).map(v => v * 3);
    const [a, b, c] = ids.map(v => positions.slice(v, v + 3));
    const n = cross(sub(b, a), sub(c, a));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

export function sweep(material, path, radii, { sides = 7, aspect = 1, side, repeat = 1, twist = 0 } = {}) {
  const p = [], uv = [], ix = [], columns = sides + 1;
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const x = side || unit(cross(tangent, Math.abs(tangent[2]) < 0.92 ? [0, 0, 1] : [1, 0, 0]));
    const z = unit(cross(x, tangent));
    for (let i = 0; i <= sides; i++) {
      const a = 2 * Math.PI * i / sides + twist * j / (path.length - 1);
      p.push(...add(path[j], add(mul(x, Math.cos(a) * radii[j]), mul(z, Math.sin(a) * radii[j] * aspect))));
      uv.push(i / sides, j / (path.length - 1) * repeat);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * columns + i, b = a + columns;
    ix.push(a, b, b + 1, a, b + 1, a + 1);
  }
  // Caps have their own center; no alpha cards and no back-face dependence.
  for (const j of [0, path.length - 1]) {
    const center = p.length / 3;
    p.push(...path[j]); uv.push(0.5, j ? repeat : 0);
    for (let i = 0; i < sides; i++) {
      const a = j * columns + i;
      if (j) ix.push(center, a + 1, a);
      else ix.push(center, a, a + 1);
    }
  }
  return register(material, p, ix, uv);
}

export function stem(material, a, b, r = 0.005, end = r * 0.72, sides = 6) {
  const path = [a, a.map((v, k) => v * 0.5 + b[k] * 0.5), b];
  return sweep(material, path, [r, (r + end) / 2, end], { sides, repeat: 2 });
}

export function blade(material, base, angle, height, reach, width, droop = 0.12, bend = 0) {
  const path = [], radii = [], n = 7;
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = reach * t ** 1.6, a = angle + bend * t;
    path.push([base[0] + Math.cos(a) * r, base[1] + height * (t + droop * Math.sin(Math.PI * t)), base[2] + Math.sin(a) * r]);
    radii.push(width * 0.5 * (i === n ? 0.018 : (0.38 + Math.sin(Math.PI * t) * 0.62) * (1 - t ** 2.3)));
  }
  return sweep(material, path, radii, { sides: 6, aspect: 0.105, side: [-Math.sin(angle), 0, Math.cos(angle)], repeat: 1 });
}

export function capsule(material, bottom, top, radius, { sides = 9, round = 0.2 } = {}) {
  const delta = sub(top, bottom), path = [], radii = [];
  const profile = [[0, 0.12], [round * 0.28, 0.72], [round, 1], [1 - round, 1], [1 - round * 0.28, 0.72], [1, 0.12]];
  for (const [t, r] of profile) { path.push(add(bottom, mul(delta, t))); radii.push(radius * r); }
  return sweep(material, path, radii, { sides });
}

export function bur(material, center, radius, phase = 0, lobed = true) {
  const p = [], uv = [], ix = [], sides = 8, rings = 5;
  for (let j = 0; j <= rings; j++) {
    const lat = Math.PI * j / rings;
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * Math.PI * 2;
      const lobe = lobed ? 1 + 0.12 * Math.cos(a * 5 + phase + j * 1.7) * Math.sin(lat) : 1;
      p.push(center[0] + radius * Math.sin(lat) * Math.cos(a) * lobe,
        center[1] - radius * Math.cos(lat), center[2] + radius * Math.sin(lat) * Math.sin(a) * lobe);
      uv.push(i / sides, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    ix.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return register(material, p, ix, uv);
}

export function florets(material, center, radius, phase = 0, lift = 0.47) {
  // Five small, convex sepals surrounding a rounded core retain the source's cream starbursts.
  const p = [], uv = [], ix = [];
  for (let i = 0; i < 5; i++) {
    const angle = phase + i * Math.PI * 2 / 5;
    const horizontal = Math.sqrt(1 - lift ** 2);
    const long = [Math.cos(angle) * horizontal, lift, Math.sin(angle) * horizontal];
    const side = [-Math.sin(angle), 0, Math.cos(angle)], normal = unit(cross(long, side));
    const c = add(center, mul(long, radius * 0.70));
    const base = p.length / 3;
    for (const point of [add(c, mul(long, radius * 0.62)), add(c, mul(side, radius * 0.31)),
      sub(c, mul(long, radius * 0.62)), sub(c, mul(side, radius * 0.31)),
      add(c, mul(normal, radius * 0.17)), sub(c, mul(normal, radius * 0.17))]) p.push(...point);
    uv.push(0.5, 1, 1, 0.5, 0.5, 0, 0, 0.5, 0.5, 0.5, 0.5, 0.5);
    for (let k = 0; k < 4; k++) {
      ix.push(base + 4, base + k, base + (k + 1) % 4, base + 5, base + (k + 1) % 4, base + k);
    }
  }
  return register(material, p, ix, uv);
}

export function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.box.min[k]); max[k] = Math.max(max[k], part.box.max[k]);
  }
  const dimensions = [Number(row.w), Number(row.h), Number(row.d)];
  const scale = dimensions.map((v, k) => v / (max[k] - min[k]));
  const center = min.map((v, k) => k === 1 ? v : (v + max[k]) / 2);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
  const count = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 4000) throw new Error(`${row.short}: ${count} points exceeds 4000`);
}
