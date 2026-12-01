import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';

export { box, transform };

// Weld the kit's coincident bevel vertices. A continuous, neutral material texture
// does not need a separate UV seam on every face of a tiny fitting.
export function soft(mat, x, y, z, w, h, d, r = .004, options = {}) {
  const p = roundedBox(mat, x, y, z, w, h, d, r,
    { seg: 1, res: 4, uv: .6, ...options });
  return weld(p, options.uv ?? .6);
}

function weld(p, uv) {
  const P = [], N = [], U = [], remap = [], seen = new Map();
  for (let i = 0; i < p.positions.length / 3; i++) {
    const v = p.positions.slice(i * 3, i * 3 + 3);
    const n = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...v, ...n].map(a => a.toFixed(8)).join(',');
    if (!seen.has(key)) {
      seen.set(key, P.length / 3);
      P.push(...v); N.push(...n);
      U.push((v[0] + .37 * v[1]) / uv, (v[2] + .41 * v[1]) / uv);
    }
    remap.push(seen.get(key));
  }
  p.positions = P; p.normals = N; p.uvs = U;
  p.indices = p.indices.map(i => remap[i]);
  return p;
}

export function round(mat, x, y, z, r, length, axis = 'y', seg = 10) {
  const p = cylinder(mat, x, y, z, r, length, { axis, seg, res: 5, uv: .25 });
  // The kit's z-axis placement swaps y/z; correct the mirrored triangle order
  // here, without changing the shared kit used by the other workers.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) {
    [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  }
  return weld(p, .25);
}

export function beam(mat, a, b, width = .025, depth = width) {
  const v = b.map((n, k) => n - a[k]);
  const length = Math.hypot(...v);
  const p = soft(mat, 0, 0, 0, width, length, depth, Math.min(.004, width / 4));
  transform(p, { rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI });
  transform(p, { rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2) });
  return p;
}

function finish(p) {
  p.box = {
    min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
  };
  allParts().push(p); return p;
}

export function cup(mat, x, y, z, radius, height, segments = 14) {
  const profile = [[0, 0], [radius - .003, 0], [radius, .004],
    [radius, height - .003], [radius - .002, height],
    [radius - .004, height], [radius - .005, height - .003],
    [radius - .005, .007], [0, .007]];
  const p = { material: mat, positions: [], normals: [], uvs: [], indices: [] };
  for (let i = 0; i < profile.length - 1; i++) {
    const [r0, h0] = profile[i], [r1, h1] = profile[i + 1];
    const dr = r1 - r0, dh = h1 - h0, length = Math.hypot(dr, dh);
    const base = p.positions.length / 3;
    for (const [r, h] of [[r0, h0], [r1, h1]]) for (let s = 0; s <= segments; s++) {
      const angle = s / segments * Math.PI * 2, c = Math.cos(angle), sn = Math.sin(angle);
      p.positions.push(x + r * c, y + h, z + r * sn);
      p.normals.push(dh / length * c, -dr / length, dh / length * sn);
      p.uvs.push(s / segments, h / .25);
    }
    for (let s = 0; s < segments; s++) {
      const a = base + s, b = a + segments + 1;
      p.indices.push(a, b + 1, a + 1, a, b, b + 1);
    }
  }
  return finish(p);
}

// Each short arc has its own bounds, so the AO bake does not treat a foot ring
// or a cup rim as a solid box that fills its opening.
export function ring(mat, x, y, z, radius, tube, { axis = 'y', steps = 20,
  sides = 6, start = 0, end = Math.PI * 2 } = {}) {
  for (let i = 0; i < steps; i++) {
    const p = { material: mat, positions: [], normals: [], uvs: [], indices: [] };
    const place = (a, b, c) => axis === 'z' ? [a, c, b] : axis === 'x' ? [b, a, c] : [a, b, c];
    for (let j = 0; j < 2; j++) {
      const a = start + (end - start) * (i + j) / steps;
      for (let k = 0; k <= sides; k++) {
        const b = Math.PI * 2 * k / sides;
        const v = place((radius + tube * Math.cos(b)) * Math.cos(a),
          tube * Math.sin(b), (radius + tube * Math.cos(b)) * Math.sin(a));
        const n = place(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
        p.positions.push(x + v[0], y + v[1], z + v[2]);
        p.normals.push(...n); p.uvs.push((i + j) / steps, k / sides);
      }
    }
    for (let k = 0; k < sides; k++) {
      const q = [k, k + 1, k + sides + 2, k + sides + 1];
      p.indices.push(...(axis === 'y' ? [q[0], q[1], q[2], q[0], q[2], q[3]] :
        [q[0], q[2], q[1], q[0], q[3], q[2]]));
    }
    finish(p);
  }
}

export const CELLS = {
  science: [0, 0, 256, 64], wood: [256, 0, 256, 64],
  art: [0, 64, 256, 64], stool: [256, 64, 256, 64],
  class: [0, 128, 256, 64], arm: [256, 128, 256, 64],
  water: [0, 192, 256, 64], power: [256, 192, 256, 64],
  sketch: [0, 256, 160, 128], plan: [160, 256, 192, 128],
  worksheet: [352, 256, 160, 128],
  grid: [0, 384, 256, 128], ruler: [256, 384, 256, 32],
  tools: [256, 416, 128, 32], materials: [384, 416, 128, 32],
  caution: [256, 448, 128, 32], scale: [384, 448, 64, 64],
  screw: [448, 448, 32, 32], hole: [480, 448, 32, 32],
  blank: [256, 480, 64, 32], cloth: [320, 480, 64, 32],
};

export function stamp(mat, cell, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, du, dv] = CELLS[cell];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * dv : u + n * du) / 512);
  return p;
}

// Put atlas artwork directly on a solid's top without raising its catalog height.
export function topArt(p, cell, x, z, w, d) {
  const [u, v, du, dv] = CELLS[cell];
  for (let i = 0; i < p.positions.length / 3; i++) {
    const top = p.normals[i * 3 + 1] > .7;
    p.uvs[i * 2] = top ? (u + ((p.positions[i * 3] - x) / w + .5) * du) / 512 : 270 / 512;
    p.uvs[i * 2 + 1] = top ? (v + ((p.positions[i * 3 + 2] - z) / d + .5) * dv) / 512 : 490 / 512;
  }
  return p;
}

export function curveBack(p, width) {
  for (let i = 0; i < p.positions.length; i += 3) {
    const x = p.positions[i], y = p.positions[i + 1];
    const bend = .016 * (x / (width / 2)) ** 2 - .006 * (y - .63) / .22;
    p.positions[i + 2] += bend;
    const n = p.normals.slice(i, i + 3);
    n[0] -= .032 * x / (width / 2) ** 2 * n[2];
    n[1] += .006 / .22 * n[2];
    const length = Math.hypot(...n);
    p.normals.splice(i, 3, ...n.map(a => a / length));
  }
  p.box.min[2] = Math.min(...p.positions.filter((_, i) => i % 3 === 2));
  p.box.max[2] = Math.max(...p.positions.filter((_, i) => i % 3 === 2));
  return p;
}

export function scoopSeat(p) {
  for (let i = 0; i < p.positions.length; i += 3) {
    if (p.normals[i + 1] < .99 || p.positions[i + 1] < .43) continue;
    const x = p.positions[i], z = p.positions[i + 2];
    if (Math.abs(x) >= .165 || Math.abs(z) >= .17) continue;
    const a = 1 - (x / .165) ** 2, b = 1 - (z / .17) ** 2;
    p.positions[i + 1] -= .004 * a * a * b * b;
    const dx = .016 * x / .165 ** 2 * a * b * b;
    const dz = .016 * z / .17 ** 2 * b * a * a;
    const length = Math.hypot(dx, 1, dz);
    p.normals.splice(i, 3, -dx / length, 1 / length, -dz / length);
  }
  return p;
}

export function verifyGeometry(row) {
  const parts = allParts(), count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`${row.short}: ${count} points exceeds 6000`);
  const min = [0, 1, 2].map(k => Math.min(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...parts.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const expected = [[-row.w / 2, 0, -row.d / 2], [row.w / 2, row.h, row.d / 2]];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - expected[0][k]) > 1e-7 || Math.abs(max[k] - expected[1][k]) > 1e-7) {
    throw Error(`${row.short}: bounds ${JSON.stringify({ min, max })} do not match catalog`);
  }
  return count;
}
