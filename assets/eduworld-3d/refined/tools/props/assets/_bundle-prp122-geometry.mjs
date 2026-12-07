import { allParts, cylinder, transform, decal } from '../../kit.mjs';

const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((x, k) => x - b[k]);

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function mesh(material, positions, uvs, indices, normals) {
  if (!normals) {
    normals = positions.map(() => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map((n) => n * 3);
      const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
      for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

export function oval(material, x, y, z, rx, ry, rz, { seg = 12, rings = 6, lobes = 0, phase = 0, rotY = 0, rotZ = 0 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, a = Math.PI * v;
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, b = u * 2 * Math.PI;
      const lobe = 1 + lobes * Math.cos(b * 5 + phase) * Math.sin(a) ** 2;
      const nx = Math.sin(a) * Math.cos(b), ny = Math.cos(a), nz = Math.sin(a) * Math.sin(b);
      P.push(x + nx * rx * lobe, y + ny * ry, z + nz * rz * lobe);
      N.push(...unit([nx / rx, ny / ry, nz / rz])); U.push(u, v);
      if (i < seg && j < rings) {
        const k = j * (seg + 1) + i;
        I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
      }
    }
  }
  const p = mesh(material, P, U, I, N);
  if (rotY || rotZ) transform(p, { rotY, rotZ, about: [x, y, z] });
  return p;
}

// A curved, solid blade, with a raised central rib and a gently cupped edge.
// Two grids close along their perimeter, so both sides work in the game's one-sided loader.
export function leaf(material, start, end, width, { bend = 0.015, curl = 0, steps = 6, vein = false } = {}) {
  const delta = sub(end, start), horizontal = Math.hypot(delta[0], delta[2]);
  const side = horizontal > 0.0001 ? [-delta[2] / horizontal, 0, delta[0] / horizontal] : [1, 0, 0];
  const P = [], U = [], I = [], cols = 5, count = (steps + 1) * cols;
  for (const face of [1, -1]) for (let j = 0; j <= steps; j++) {
    const t = j / steps, profile = Math.sin(Math.PI * t) ** 0.78;
    for (let i = 0; i < cols; i++) {
      const q = (i / (cols - 1)) * 2 - 1, spread = q * width * 0.5 * profile;
      P.push(start[0] + delta[0] * t + side[0] * spread,
        start[1] + delta[1] * t + Math.sin(Math.PI * t) * (bend + (1 - Math.abs(q)) * width * 0.10 + q * q * curl) + face * 0.0009 * profile,
        start[2] + delta[2] * t + side[2] * spread);
      U.push(i / (cols - 1), 1 - t);
    }
  }
  for (let f = 0; f < 2; f++) for (let j = 0; j < steps; j++) for (let i = 0; i < cols - 1; i++) {
    const k = f * count + j * cols + i;
    I.push(...(f === 0 ? [k, k + 1, k + cols, k + 1, k + cols + 1, k + cols] : [k, k + cols, k + 1, k + 1, k + cols, k + cols + 1]));
  }
  for (let j = 0; j < steps; j++) for (const i of [0, cols - 1]) {
    const a = j * cols + i, b = a + cols;
    I.push(...(i === 0 ? [a, b, a + count, b, b + count, a + count] : [a, a + count, b, b, a + count, b + count]));
  }
  const part = mesh(material, P, U, I);
  if (vein) {
    const points = Array.from({ length: 5 }, (_, j) => {
      const t = 0.12 + j * 0.18;
      return [start[0] + delta[0] * t, start[1] + delta[1] * t + Math.sin(Math.PI * t) * (bend + width * 0.1) + 0.0012, start[2] + delta[2] * t];
    });
    tube(vein, points, 0.0013, 4);
  }
  return part;
}

export function tube(material, points, radius, seg = 6) {
  const P = [], U = [], N = [], I = [];
  for (let j = 0; j < points.length; j++) {
    const tangent = unit(sub(points[Math.min(points.length - 1, j + 1)], points[Math.max(0, j - 1)]));
    const a = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(tangent, a);
    for (let i = 0; i <= seg; i++) {
      const angle = i / seg * 2 * Math.PI, n = a.map((v, k) => v * Math.cos(angle) + b[k] * Math.sin(angle));
      P.push(...points[j].map((v, k) => v + n[k] * radius)); N.push(...n); U.push(i / seg, j / (points.length - 1));
      if (j < points.length - 1 && i < seg) {
        const k = j * (seg + 1) + i;
        I.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
      }
    }
  }
  return mesh(material, P, U, I, N);
}

export function rod(material, a, b, radius, seg = 6) {
  return tube(material, [a, b], radius, seg);
}

export function band(material, x, y, z, rx, rz, radius, segments = 24) {
  return tube(material, Array.from({ length: segments + 1 }, (_, i) => {
    const a = i / segments * 2 * Math.PI; return [x + Math.cos(a) * rx, y, z + Math.sin(a) * rz];
  }), radius, 4);
}

export function stamp(material, row, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = [0, (row + 1) / 8, 1, (row + 1) / 8, 1, row / 8, 0, row / 8];
  return p;
}

export function foot(material, x, z, y = 0.005) {
  return cylinder(material, x, y, z, 0.014, y * 2, { seg: 8, res: 1 });
}

// Fit actual vertices, including labels. Normals follow the inverse scale.
// No dependency on the build runner's deliberately loose dimensional tolerance.
export function finish({ w, d, h }) {
  const parts = allParts(), target = [w, h, d], bb = bounds(parts.flatMap((p) => p.positions));
  const scale = target.map((v, k) => v / (bb.max[k] - bb.min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - bb.min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp122: ${points} points exceeds 6000`);
}
