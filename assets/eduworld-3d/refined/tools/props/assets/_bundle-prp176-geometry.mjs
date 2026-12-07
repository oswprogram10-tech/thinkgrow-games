import { allParts } from '../../kit.mjs';

const TAU = Math.PI * 2;
const sub = (a, b) => a.map((v, i) => v - b[i]);
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

function register(material, positions, normals, uvs, indices, extra = {}) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max }, ...extra };
  allParts().push(part);
  return part;
}

export function rod(material, a, b, radius, sides = 8, caps = true) {
  const axis = unit(sub(b, a));
  const ref = Math.abs(axis[0]) < 0.82 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = cross(axis, u);
  const P = [], N = [], U = [], I = [];
  for (const at of [a, b]) for (let i = 0; i < sides; i++) {
    const angle = i / sides * TAU, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    P.push(...add(at, mul(n, radius))); N.push(...n); U.push(i / sides, at === a ? 0 : 1);
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, a0 = i, a1 = j, b1 = sides + j, b0 = sides + i;
    I.push(a0, a1, b1, a0, b1, b0);
  }
  if (caps) for (const end of [0, 1]) {
    const base = P.length / 3, at = end ? b : a, normal = mul(axis, end ? 1 : -1);
    P.push(...at); N.push(...normal); U.push(.5, .5);
    for (let i = 0; i < sides; i++) {
      const angle = i / sides * TAU, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(at, mul(n, radius))); N.push(...normal); U.push(.5 + Math.cos(angle) * .5, .5 + Math.sin(angle) * .5);
    }
    for (let i = 0; i < sides; i++) I.push(...(end ? [base, base + 1 + i, base + 1 + (i + 1) % sides] : [base, base + 1 + (i + 1) % sides, base + 1 + i]));
  }
  return register(material, P, N, U, I);
}

// Tire and rim loops lie in the bicycle's y-z wheel plane, with the axle on x.
export function wheelLoop(material, centre, radius, tubeRadius, segments = 36, sides = 8, xScale = 1) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i / segments * TAU, b = j / sides * TAU;
    const radial = radius + tubeRadius * Math.cos(b), xoff = tubeRadius * xScale * Math.sin(b);
    P.push(centre[0] + xoff, centre[1] + radial * Math.cos(a), centre[2] + radial * Math.sin(a));
    const n = unit([Math.sin(b) / xScale, Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a)]);
    N.push(...n); U.push(i / segments, j / sides);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = ((i + 1) % segments) * sides + j;
    const c = ((i + 1) % segments) * sides + (j + 1) % sides, d = i * sides + (j + 1) % sides;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

export function path(material, points, radius, sides = 6) {
  const made = [];
  for (let i = 1; i < points.length; i++) made.push(rod(material, points[i - 1], points[i], radius, sides));
  return made;
}

export function fitExact(row) {
  const parts = allParts();
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
        if (p.normals?.length) p.normals[i + k] /= scale[k];
      }
      if (p.normals?.length) {
        const n = unit(p.normals.slice(i, i + 3));
        p.normals.splice(i, 3, ...n);
      }
    }
    p.box = { min, max };
  }
}
