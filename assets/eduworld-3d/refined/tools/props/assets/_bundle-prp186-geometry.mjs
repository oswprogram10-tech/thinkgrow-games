import { allParts } from '../../kit.mjs';

const TAU = Math.PI * 2;
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const add = (a, b) => a.map((v, i) => v + b[i]);
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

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

/** A low-cost round-ended bar between two arbitrary points. */
export function rod(material, a, b, radius, sides = 6, caps = true) {
  const axis = unit(sub(b, a));
  const ref = Math.abs(axis[0]) < 0.82 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = cross(axis, u);
  const P = [], N = [], U = [], I = [];
  for (const at of [a, b]) for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * TAU, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    P.push(...add(at, mul(n, radius))); N.push(...n); U.push(i / sides, at === a ? 0 : 1);
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    I.push(i, j, sides + j, i, sides + j, sides + i);
  }
  if (caps) for (const end of [0, 1]) {
    const base = P.length / 3, at = end ? b : a, normal = mul(axis, end ? 1 : -1);
    P.push(...at); N.push(...normal); U.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const angle = (i / sides) * TAU, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(at, mul(n, radius))); N.push(...normal); U.push(0.5 + Math.cos(angle) * 0.5, 0.5 + Math.sin(angle) * 0.5);
    }
    for (let i = 0; i < sides; i++) I.push(...(end ? [base, base + 1 + i, base + 1 + ((i + 1) % sides)] : [base, base + 1 + ((i + 1) % sides), base + 1 + i]));
  }
  return register(material, P, N, U, I);
}

/** A torus-like tyre or rim loop in the y-z wheel plane, with its axle on x. */
export function wheelLoop(material, centre, radius, tubeRadius, segments = 24, sides = 6, xScale = 0.85) {
  const P = [], N = [], U = [], I = [];
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = (i / segments) * TAU, b = (j / sides) * TAU;
    const radial = radius + tubeRadius * Math.cos(b), xoff = tubeRadius * xScale * Math.sin(b);
    P.push(centre[0] + xoff, centre[1] + radial * Math.cos(a), centre[2] + radial * Math.sin(a));
    N.push(...unit([Math.sin(b) / xScale, Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a)]));
    U.push(i / segments, j / sides);
  }
  for (let i = 0; i < segments; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = ((i + 1) % segments) * sides + j, c = ((i + 1) % segments) * sides + (j + 1) % sides, d = i * sides + (j + 1) % sides;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

/** A softly shouldered solid tyre. Separate vertical/depth radii retain the source wheel envelope. */
export function tyre(material, centre, radiusY, radiusZ, width, segments = 16) {
  const P = [], N = [], U = [], I = [], shoulder = 0.012;
  const profile = [
    [-width / 2, 0, -1, 0],
    [-width / 2, 0.82, -1, 0],
    [-width / 2 + shoulder, 1, -0.45, 0.89],
    [width / 2 - shoulder, 1, 0.45, 0.89],
    [width / 2, 0.82, 1, 0],
    [width / 2, 0, 1, 0],
  ];
  for (const [x, r, nx, nr] of profile) for (let i = 0; i <= segments; i++) {
    const a = i / segments * TAU, c = Math.cos(a), s = Math.sin(a);
    P.push(centre[0] + x, centre[1] + r * radiusY * c, centre[2] + r * radiusZ * s);
    N.push(...unit([nx, nr * c / radiusY, nr * s / radiusZ]));
    U.push(i / segments * 2, (x + width / 2) / width);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + 1, c = b + segments + 1, d = a + segments + 1;
    I.push(a, b, c, a, c, d);
  }
  return register(material, P, N, U, I);
}

/** Fit the authored silhouette to the catalog envelope while retaining its centred layout. */
export function fitExact(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of parts) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
      }
      if (p.normals?.length) {
        const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]];
        const l = Math.hypot(...n) || 1; p.normals.splice(i, 3, n[0] / l, n[1] / l, n[2] / l);
      }
    }
    p.box = { min, max };
  }
}

export function pointCount() {
  return allParts().reduce((n, p) => n + p.positions.length / 3, 0);
}
