import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { materialsFor, TILES } from './_bundle-prp144-materials.mjs';

const small = { seg: 1, res: 10, uv: 0.5 };
const rb = (m, x, y, z, w, h, d, r = 0.015, options = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...small, ...options });
const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const cy = (m, x, y, z, r, length, axis = 'y', seg = 12, bevel = 0) => cylinder(m, x, y, z, r, length, { axis, seg, bevel, res: 10 });

// End faces buried in joined ladder rails need no vertices or triangles.
function uncapped(p, axis) {
  const first = { y: 0, z: 8, x: 16 }[axis], map = new Map();
  const keep = Array.from({ length: 24 }, (_, i) => i).filter(i => i < first || i >= first + 8);
  keep.forEach((v, i) => map.set(v, i));
  for (const [key, width] of [['positions', 3], ['normals', 3], ['uvs', 2]]) {
    const old = p[key]; p[key] = keep.flatMap(i => old.slice(i * width, (i + 1) * width));
  }
  const indices = [];
  for (let i = 0; i < p.indices.length; i += 3) {
    const triangle = p.indices.slice(i, i + 3);
    if (triangle.every(v => map.has(v))) indices.push(...triangle.map(v => map.get(v)));
  }
  p.indices = indices;
  return p;
}

function stamp(m, tile, x, y, z, w, h, face) {
  const p = decal(m, x, y, z, w, h, face), [u, v, a, b] = TILES[tile];
  p.uvs = p.uvs.map((value, i) => ((i % 2 ? v : u) + value * (i % 2 ? b : a)) / 512);
  return p;
}

function bar(m, a, b, w = 0.02, h = w, options = {}) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
  const p = options.round ? rb(m, 0, 0, 0, w, h, length, 0.008) : bx(m, 0, 0, 0, w, h, length);
  if (options.open) uncapped(p, 'z');
  // Pitch before yaw: kit.transform applies yaw first within a single call,
  // which would reverse the pitch of the boom's negative-z segments.
  transform(p, { rotX: -Math.asin(delta[1] / length) * 180 / Math.PI });
  transform(p, { rotY: Math.atan2(delta[0], delta[2]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function cabShell(m, s, tier) {
  const y0 = 0.741229, y1 = 1.401229 + tier * 0.025;
  const p = rb(m, 0, (y0 + y1) / 2, -1.4 * s, 1.1284, y1 - y0, 1.152 * s, 0.025, { seg: 2, res: 0.32 });
  // Keep the original tapered windscreen and rear cab wall, with softened edges.
  for (let i = 0; i < p.positions.length; i += 3) {
    const t = (p.positions[i + 1] - y0) / (y1 - y0), z = p.positions[i + 2];
    const q = (z + 1.976 * s) / (1.152 * s), scale = 1 - t * 0.27 / 1.152;
    const dzdy = (0.19 - q * 0.27) * s / (y1 - y0);
    p.positions[i + 2] = (-1.976 + 0.19 * t + q * (1.152 - 0.27 * t)) * s;
    const normal = [p.normals[i], p.normals[i + 1] - dzdy * p.normals[i + 2] / scale, p.normals[i + 2] / scale];
    const n = Math.hypot(...normal); normal.forEach((v, k) => { p.normals[i + k] = v / n; });
  }
  return p;
}

function quad(m, points, normal) {
  const p = decal(m, 0, 0, 0, 1, 1, '+z');
  p.positions = points.flat(); p.normals = points.flatMap(() => normal);
  return p;
}

function wheels(M, s) {
  for (const z of [1.32 * s, 0.72 * s, -1.28 * s]) {
    cy(M.dark, 0, 0.285, z, 0.048, 1.25, 'x', 8);
    for (const side of [-1, 1]) {
      cy(M.rubber, side * 0.62, 0.285, z, 0.285, 0.13, 'x', 16, 0.014);
      cy(M.steel, side * 0.691, 0.285, z, 0.197, 0.018, 'x', 12);
      cy(M.cream, side * 0.706, 0.285, z, 0.155, 0.018, 'x', 12);
      cy(M.steel, side * 0.719, 0.285, z, 0.069, 0.021, 'x', 10);
      for (let j = 0; j < 6; j++) {
        const angle = j * Math.PI / 3;
        stamp(M.ink, 'bolt', side * 0.731, 0.285 + Math.sin(angle) * 0.116, z + Math.cos(angle) * 0.116, 0.028, 0.028, side > 0 ? '+x' : '-x');
      }
    }
  }
}

function truck(M, s, tier) {
  const front = -2 * s, rear = 1.92 * s, bodyFront = -0.56 * s, length = rear - bodyFront, center = (rear + bodyFront) / 2;
  bx(M.chassis, 0, 0.34, 0, 0.92, 0.12, 3.44 * s);
  rb(M.body, 0, 0.601229, -1.4 * s, 1.24, 0.3, 1.2 * s, 0.035, { res: 0.38, seg: 2 });
  cabShell(M.body, s, tier);
  // The ivory roof sits above the body rather than coplanar with its top face.
  rb(M.body, 0, 0.956229, center, 1.24, 0.97, length, 0.035, { res: 0.42, seg: 2 });
  rb(M.cream, 0, 0.506229, center, 1.28, 0.07, length + 0.04, 0.012);
  rb(M.cream, 0, 1.446229, center, 1.265, 0.05, length + 0.025, 0.012);

  // Original three axle layout, ivory hubs, and mirrors defining catalog width.
  wheels(M, s);
  for (const side of [-1, 1]) {
    bar(M.steel, [side * 0.56, 0.848, -1.76 * s], [side * 0.66, 0.848, -1.806 * s], 0.018);
    rb(M.body, side * 0.6842, 0.841229, -1.806 * s, 0.11, 0.08, 0.1, 0.014);
    bx(M.cream, side * 0.568, 0.781229, -1.4 * s, 0.035, 0.025, 0.16);
    for (const z of tier === 1 ? [-1.642, -1.066] : [-1.308]) {
      rb(M.handle, side * 0.578, 0.65, z * s, 0.055, 0.022, 0.13, 0.006);
    }
    stamp(M.ink, 'badge', side * 0.624, 0.612, -1.64 * s, 0.34, 0.128, side > 0 ? '+x' : '-x');
  }

  // Opaque windows follow the existing taper instead of becoming flat blue boxes.
  for (const side of [-1, 1]) {
    const x = side * 0.5702;
    const top = 1.341229 + tier * 0.025;
    const points = [[x, 0.811229, -1.906 * s], [x, 0.811229, -0.855 * s], [x, top, -0.919 * s], [x, top, -1.754 * s]];
    quad(M.glass, side > 0 ? points.slice().reverse() : points, [side, 0, 0]);
    if (tier === 1) bx(M.body, side * 0.573, (0.811229 + top) / 2, -1.40 * s, 0.012, top - 0.811229, 0.028);
  }
  const low = 0.811229, high = 1.341229 + tier * 0.025, cabHeight = 0.66 + tier * 0.025;
  const frontZ = y => (-1.976 + 0.19 * (y - 0.741229) / cabHeight) * s - 0.006;
  const n = Math.hypot(0.19 * s / cabHeight, 1);
  quad(M.glass, [[0.5375, low, frontZ(low)], [-0.5375, low, frontZ(low)], [-0.5375, high, frontZ(high)], [0.5375, high, frontZ(high)]], [0, 0.19 * s / cabHeight / n, -1 / n]);
  quad(M.glass, [[-0.45, 0.87, -0.832 * s], [0.45, 0.87, -0.832 * s], [0.45, high - 0.04, -0.888 * s], [-0.45, high - 0.04, -0.888 * s]], [0, 0.12, 0.9928]);
  bar(M.body, [0, low, frontZ(low) - 0.004], [0, high, frontZ(high) - 0.004], 0.018);
  for (const side of [-1, 1]) {
    bar(M.dark, [side * 0.36, 0.831, frontZ(0.831) - 0.006], [side * 0.18, 0.94, frontZ(0.94) - 0.006], 0.013);
  }

  // Mounted warning light: original left blue / right red, cream centre.
  const roofLift = tier * 0.025;
  for (const side of [-1, 1]) bx(M.steel, side * 0.275, 1.443 + roofLift, -1.28 * s, 0.036, 0.085, 0.055);
  rb(M.dark, 0, 1.495 + roofLift, -1.28 * s, 0.806, 0.055, 0.16, 0.012);
  rb(M.red, 0.2176, 1.548 + roofLift, -1.28 * s, 0.258, 0.09, 0.14, 0.02);
  rb(M.blue, -0.2176, 1.548 + roofLift, -1.28 * s, 0.258, 0.09, 0.14, 0.02);
  rb(M.beaconCore, 0, 1.528 + roofLift, -1.28 * s, 0.129, 0.06, 0.13, 0.012);

  for (const end of [-1, 1]) {
    const z = end * (2 * s + 0.06);
    rb(M.steel, 0, 0.435, z, 1.26, 0.095, 0.128, 0.024);
    for (const side of [-1, 1]) {
      rb(M.dark, side * 0.42, 0.587, end * (2 * s + 0.055), 0.19, 0.112, 0.026, 0.012);
      rb(end < 0 ? M.headlight : M.taillight, side * 0.42, 0.59, end * (2 * s + 0.071), 0.156, 0.084, 0.018, 0.011);
    }
    stamp(M.ink, 'plate', 0, 0.449, end * (2 * s + 0.122), 0.28, 0.07, end > 0 ? '+z' : '-z');
  }
  stamp(M.ink, 'grille', 0, 0.665, front - 0.002, 0.62, 0.085, '-z');

  // Same body-coloured shutter faces and original cream vertical separators.
  const count = 3 + tier;
  const width = (length - 0.1) / count;
  for (const side of [-1, 1]) {
    const face = side > 0 ? '+x' : '-x';
    for (let i = 0; i < count; i++) {
      const z = bodyFront + 0.05 + width * (i + 0.5);
      stamp(M.shutter, 'shutter', side * 0.621, 0.967, z, width - 0.028, 0.81, face);
      if (i > 0) bx(M.cream, side * 0.628, 0.921, z - width / 2, 0.022, 0.77, 0.025);
      bx(M.steel, side * 0.637, 0.654, z, 0.024, 0.024, Math.min(0.20, width * 0.45));
      for (const y of [0.68, 1.21]) stamp(M.ink, 'bolt', side * 0.641, y, z + width * 0.37, 0.025, 0.025, face);
      if (i === 0 || i === count - 1) stamp(M.ink, i === 0 ? 'gear' : 'hose', side * 0.624, 1.25, z, Math.min(0.28, width * 0.8), 0.115, face);
    }
    rb(M.steel, side * 0.653, 0.46, -0.33 * s, 0.13, 0.035, 0.43, 0.009);
    stamp(M.ink, 'step', side * 0.653, 0.479, -0.33 * s, 0.115, 0.39, 'up');
  }
  // A small pump-service face: gauges above capped hose connections. Its
  // background remains the original body colour, like the closed shutters.
  for (const z of [bodyFront + width * 0.30, bodyFront + width * 0.67]) {
    cy(M.steel, 0.640, 0.973, z, 0.052, 0.038, 'x', 10);
    stamp(M.ink, 'dial', 0.660, 0.973, z, 0.095, 0.0713, '+x');
    cy(M.steel, 0.650, 0.82, z, 0.039, 0.045, 'x', 8);
    cy(M.rubber, 0.676, 0.82, z, 0.025, 0.012, 'x', 8);
  }
  for (const side of [-1, 1]) {
    stamp(M.shutter, 'shutter', side * 0.305, 0.975, rear + 0.003, 0.58, 0.83, '+z');
    bx(M.steel, side * 0.055, 0.79, rear + 0.018, 0.024, 0.15, 0.022);
    for (const y of [0.7, 1.27]) bx(M.steel, side * 0.55, y, rear + 0.018, 0.055, 0.025, 0.02);
  }
  bx(M.steel, 0, 0.971, rear + 0.012, 0.018, 0.90, 0.018);
  stamp(M.ink, 'safety', 0, 1.325, rear + 0.026, 0.62, 0.128, '+z');
  return { rear, center, bodyFront };
}

function ladder(M, s, tier, H) {
  const stages = 2 + tier, z0 = -1.6 * s, z1 = 1.6 * s;
  cy(M.steel, 0, 1.556, 0.3 * s, 0.33, 0.17, 'y', 16);
  bx(M.dark, 0, 1.65, 0.3 * s, 0.36, 0.045, 0.33);
  const top = H - 0.011, rise = 0.15, gap = 0.08;
  for (let stage = 0; stage < stages; stage++) {
    const half = 0.225 - stage * 0.0275;
    const y = z => top - (stages - 1 - stage) * gap - rise * ((z - z0) / (z1 - z0));
    for (const side of [-1, 1]) {
      for (const dh of [0, -0.15]) bar(M.steel, [side * half, y(z0) + dh, z0], [side * half, y(z1) + dh, z1], 0.022);
      for (let i = 0; i <= 4; i++) {
        const z = z0 + (z1 - z0) * i / 4;
        bar(M.steel, [side * half, y(z) - 0.15, z], [side * half, y(z), z], 0.016, 0.016, { open: true });
      }
      if (stage === 0) for (let i = 0; i < 4; i++) {
        const a = z0 + (z1 - z0) * i / 4, b = z0 + (z1 - z0) * (i + 1) / 4;
        bar(M.steel, [side * half, y(a) - (i % 2 ? 0 : 0.15), a], [side * half, y(b) - (i % 2 ? 0.15 : 0), b], 0.012);
      }
    }
    for (let i = 0; i <= 10; i++) {
      const z = z0 + (z1 - z0) * i / 10;
      uncapped(bx(M.steel, 0, y(z) - 0.132, z, half * 2, 0.022, 0.024), 'x');
    }
  }
  bar(M.steel, [0.11, 1.56, 0.50 * s], [0.11, 1.695, -0.30 * s], 0.038);
  bar(M.bolt, [0.11, 1.66, -0.09 * s], [0.11, 1.72, -0.45 * s], 0.023);
  for (const z of [-0.55 * s, 1.16 * s]) {
    for (const side of [-1, 1]) bx(M.steel, side * 0.235, 1.565, z, 0.055, 0.19, 0.10);
  }
  stamp(M.ink, 'ladder', 0.32, 1.473, 1.38 * s, 0.25, 0.125, 'up');
}

function aerial(M, s, tier, H) {
  const base = [0, 1.49, 0.65], elbow = [0, 2.32, 0.2], end = [0, 2.53, -0.9 - tier * 0.158];
  cy(M.steel, 0, 1.484, 0.65, 0.20, 0.09, 'y', 14);
  for (const [a, b] of [[base, elbow], [elbow, end]]) {
    bar(M.body, a, b, 0.15, 0.19, { round: true });
    for (const side of [-1, 1]) {
      const A = a.map((v, k) => k === 0 ? side * 0.105 : v), B = b.map((v, k) => k === 0 ? side * 0.105 : v);
      bar(M.steel, A, B, 0.033, 0.045);
    }
  }
  for (const joint of [base, elbow, end]) {
    cy(M.steel, ...joint, 0.095, 0.195, 'x', 12);
    for (const side of [-1, 1]) stamp(M.ink, 'bolt', side * 0.101, joint[1], joint[2], 0.07, 0.07, side > 0 ? '+x' : '-x');
  }
  bar(M.steel, [-0.13, 1.55, 0.6], [-0.13, 2.12, 0.32], 0.042);
  bar(M.bolt, [-0.13, 1.87, 0.44], [-0.13, 2.285, 0.24], 0.025);
  const z = -1.06 - tier * 0.158, floor = 2.501229;
  rb(M.dark, 0, floor + 0.025, z, 0.52, 0.05, 0.42, 0.012);
  rb(M.body, 0, (floor + H) / 2, z + 0.21, 0.52, H - floor, 0.045, 0.012);
  for (const side of [-1, 1]) rb(M.body, side * 0.24, (floor + H) / 2, z, 0.04, H - floor, 0.42, 0.009);
  for (let i = 0; i < 4; i++) rb(M.cream, -0.208 + i * 0.1387, 2.511, z - 0.27, 0.055, 0.04, 0.15, 0.008);
  stamp(M.ink, 'warning', 0, floor + 0.18, z + 0.234, 0.36, 0.125, '+z');
  stamp(M.ink, 'control', 0.216, floor + 0.19, z - 0.05, 0.15, 0.085, '-x');
  stamp(M.ink, 'aerial', 0.36, 1.473, 1.30 * s, 0.26, 0.125, 'up');
}

function fit(row) {
  const parts = allParts(), positions = parts.filter(p => !p.decal).flatMap(p => p.positions);
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const extent = [row.w, row.h, row.d], scale = extent.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = [];
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : extent[k] / 2);
        normal[k] = p.normals[i + k] / scale[k];
      }
      const n = Math.hypot(...normal); normal.forEach((v, k) => { p.normals[i + k] = v / n; });
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
}

export default async function make(row) {
  const { M, materials, textures } = await materialsFor(row.short);
  const variant = Number(row.short.match(/-(00[123])-v1$/)[1]), tier = variant - 1, s = 1 + tier * 0.04;
  truck(M, s, tier);
  if (row.short.includes('articulated')) aerial(M, s, tier, row.h);
  else ladder(M, s, tier, row.h);
  fit(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000 || textures.length > 6) throw Error(`prp144 budget: ${points} points / ${textures.length} textures`);
  return { materials, textures, bake: { rays: 40, far: 0.28, strength: 0.23 } };
}
