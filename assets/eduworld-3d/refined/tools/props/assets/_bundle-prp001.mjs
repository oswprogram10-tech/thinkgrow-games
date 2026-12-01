import { roundedBox, decal, allParts } from '../../kit.mjs';
import { M, TILES, surfaceSet } from './_bundle-prp001-materials.mjs';

const TAU = Math.PI * 2;
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function part(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  const p = { material, positions, normals, uvs, indices, box: { min, max } }; allParts().push(p); return p;
}

// A welded, softly shaded bevel box: 24 points, including its edge and corner faces.
// Large room surfaces use the kit's subdivided version for the AO bake.
function softBox(material, x, y, z, w, h, d, radius = 0.012) {
  const half = [w / 2, h / 2, d / 2], r = Math.max(0.0001, Math.min(radius, ...half.map(v => v * 0.8))), inner = half.map(v => v - r);
  const P = [], N = [], U = [], I = [], ids = new Map(), center = [x, y, z];
  const key = (a, signs) => `${a}:${signs.join(',')}`;
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const other = [0, 1, 2].filter(k => k !== a);
    for (const b of [-1, 1]) for (const c of [-1, 1]) {
      const signs = [0, 0, 0]; signs[a] = s; signs[other[0]] = b; signs[other[1]] = c;
      const v = signs.map((sign, k) => center[k] + sign * (a === k ? half[k] : inner[k]));
      ids.set(key(a, signs), P.length / 3); P.push(...v); N.push(...signs.map((sign, k) => a === k ? sign : 0));
      U.push(v[other[0]] / 0.65, v[other[1]] / 0.65);
    }
  }
  const vertex = (a, signs) => ids.get(key(a, signs));
  function face(vs, out) {
    const pa = P.slice(vs[0] * 3, vs[0] * 3 + 3), pb = P.slice(vs[1] * 3, vs[1] * 3 + 3), pc = P.slice(vs[2] * 3, vs[2] * 3 + 3);
    const normal = cross(pb.map((v, k) => v - pa[k]), pc.map((v, k) => v - pa[k]));
    if (normal.reduce((sum, v, k) => sum + v * out[k], 0) < 0) vs.reverse();
    for (let i = 1; i < vs.length - 1; i++) I.push(vs[0], vs[i], vs[i + 1]);
  }
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    const other = [0, 1, 2].filter(k => k !== a), signs = [0, 0, 0]; signs[a] = s;
    const vs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([b, c]) => { signs[other[0]] = b; signs[other[1]] = c; return vertex(a, signs); });
    face(vs, [0, 1, 2].map(k => k === a ? s : 0));
  }
  for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) for (const sa of [-1, 1]) for (const sb of [-1, 1]) {
    const t = 3 - a - b, signs = [0, 0, 0]; signs[a] = sa; signs[b] = sb;
    signs[t] = -1; const a0 = vertex(a, signs), b0 = vertex(b, signs);
    signs[t] = 1; const a1 = vertex(a, signs), b1 = vertex(b, signs);
    face([a0, a1, b1, b0], signs.map((v, k) => k === t ? 0 : v));
  }
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) { const s = [sx, sy, sz]; face([vertex(0, s), vertex(1, s), vertex(2, s)], s); }
  return part(material, P, N, U, I);
}

function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.ink, x, y, z, w, h, facing), [tx, ty, tw, th] = TILES[tile];
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (tx + 0.5 + p.uvs[i] * (tw - 1)) / 512; p.uvs[i + 1] = (ty + 0.5 + p.uvs[i + 1] * (th - 1)) / 512; }
  return p;
}

// Sector bounds leave real holes open to the ambient-occlusion rays.
function lathe(material, cx, cy, cz, profile, segments = 24, axis = 'z', closed = true) {
  const count = profile.length;
  const ns = profile.map((p, j) => {
    const prev = profile[(j + count - 1) % count], next = profile[(j + 1) % count];
    const n0 = unit([p[1] - prev[1], prev[0] - p[0]]), n1 = unit([next[1] - p[1], p[0] - next[0]]);
    if (!closed && j === 0) return n1;
    if (!closed && j === count - 1) return n0;
    return unit([n0[0] + n1[0], n0[1] + n1[1]]);
  });
  const place = (r, a, t) => axis === 'y' ? [r * Math.cos(a), t, r * Math.sin(a)] : [r * Math.cos(a), r * Math.sin(a), t];
  for (let s = 0; s < segments; s++) {
    const P = [], N = [], U = [], I = [];
    for (let j = 0; j < count; j++) for (const k of [s, s + 1]) {
      const a = k / segments * TAU, p = place(profile[j][0], a, profile[j][1]), n = place(ns[j][0], a, ns[j][1]);
      P.push(cx + p[0], cy + p[1], cz + p[2]); N.push(...n); U.push(k / segments * 4, j / count);
    }
    for (let j = 0; j < count - (closed ? 0 : 1); j++) {
      const a = j * 2, b = a + 1, c = ((j + 1) % count) * 2 + 1, d = ((j + 1) % count) * 2;
      I.push(...(axis === 'y' ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    }
    part(material, P, N, U, I);
  }
}

function ring(material, x, y, z, outer, inner, depth, axis = 'z', segments = 24) {
  const b = Math.min(0.035, depth * 0.24, (outer - inner) * 0.3), h = depth / 2;
  lathe(material, x, y, z, [[outer - b, -h], [outer, -h + b], [outer, h - b], [outer - b, h], [inner + b, h], [inner, h - b], [inner, -h + b], [inner + b, -h]], segments, axis);
}

function rod(material, a, b, radius, segments = 8) {
  const direction = unit(b.map((v, k) => v - a[k])), side = unit(cross(direction, Math.abs(direction[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), up = cross(side, direction);
  const P = [], N = [], U = [], I = [];
  for (const [end, p] of [a, b].entries()) for (let j = 0; j < segments; j++) {
    const t = j / segments * TAU, n = side.map((v, k) => v * Math.cos(t) + up[k] * Math.sin(t));
    P.push(...p.map((v, k) => v + n[k] * radius)); N.push(...n); U.push(j / segments, end);
  }
  for (let j = 0; j < segments; j++) { const k = (j + 1) % segments; I.push(j, j + segments, k + segments, j, k + segments, k); }
  P.push(...a, ...b); N.push(...direction.map(v => -v), ...direction); U.push(0.5, 0.5, 0.5, 0.5);
  for (let j = 0; j < segments; j++) { const k = (j + 1) % segments; I.push(2 * segments, j, k, 2 * segments + 1, k + segments, j + segments); }
  return part(material, P, N, U, I);
}

function cable(points, radius = 0.012, material = M.navy) { for (let i = 0; i < points.length - 1; i++) rod(material, points[i], points[i + 1], radius, 8); }

function tubeElbow(x) {
  const P = [], N = [], U = [], I = [], sides = 12, steps = 6;
  for (let i = 0; i <= steps; i++) {
    const a = i / steps * Math.PI / 2, y = 1.57 + Math.sin(a) * 0.08, z = -0.08 + Math.cos(a) * 0.08;
    for (let j = 0; j <= sides; j++) {
      const b = j / sides * TAU, n = [Math.cos(b), Math.sin(b) * Math.sin(a), Math.sin(b) * Math.cos(a)];
      P.push(x + n[0] * 0.06, y + n[1] * 0.06, z + n[2] * 0.06); N.push(...n); U.push(j / sides, i / steps * 0.2);
    }
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; I.push(a, b, b + 1, a, b + 1, a + 1); }
  return part(M.shell, P, N, U, I);
}

function sphereSticker(tile, x, y, z, radius, py, w, h) {
  const P = [], N = [], U = [], I = [], [tx, ty, tw, th] = TILES[tile], steps = 8;
  for (let iy = 0; iy <= 2; iy++) for (let ix = 0; ix <= steps; ix++) {
    const u = ix / steps, v = iy / 2, px = (u - 0.5) * w, yy = py + (v - 0.5) * h - y;
    const zz = Math.sqrt(Math.max(0.0001, radius * radius - px * px - yy * yy));
    P.push(x + px, y + yy, z + zz + 0.002); N.push(...unit([px, yy, zz]));
    U.push((tx + 0.5 + u * (tw - 1)) / 512, (ty + 0.5 + (1 - v) * (th - 1)) / 512);
  }
  for (let iy = 0; iy < 2; iy++) for (let ix = 0; ix < steps; ix++) { const a = iy * (steps + 1) + ix, b = a + steps + 1; I.push(a, a + 1, b + 1, a, b + 1, b); }
  const p = part(M.ink, P, N, U, I); p.decal = true; return p;
}

function plaque(tile, x, y, z, w, h, facing = '+z') {
  softBox(M.teal, x, y, z, w + 0.04, h + 0.035, 0.023, 0.012);
  sticker(tile, x, y, z + (facing === '-z' ? -0.013 : 0.013), w, h, facing);
}

function room(row, kind, accent) {
  const { w: W, d: D } = row;
  roundedBox(M.floor, 0, 0.05, 0, W, 0.1, D, 0.018, { seg: 1, res: 0.6, uv: 1.5 });
  const rearZ = -D / 2 + 0.056, leftX = -W / 2 + 0.056, rightX = W / 2 - 0.056;
  roundedBox(M.cream, 0, 0.875, rearZ, W - 0.012, 1.55, 0.1, 0.012, { seg: 1, res: 0.6, uv: 0.8 });
  roundedBox(M.cream, leftX, 0.875, 0, 0.1, 1.55, D - 0.012, 0.012, { seg: 1, res: 0.6, uv: 0.8 });
  roundedBox(M.cream, rightX, 0.875, -D / 4 + 0.003, 0.1, 1.55, D / 2 - 0.006, 0.012, { seg: 1, res: 0.6, uv: 0.8 });
  // Wipe-clean lower wall panels and impact rails; the original right wall ends at z=0.
  softBox(accent, 0, 0.35, rearZ + 0.052, W - 0.21, 0.48, 0.012, 0.005);
  softBox(accent, leftX + 0.052, 0.35, 0, 0.012, 0.48, D - 0.18, 0.005);
  softBox(accent, rightX - 0.052, 0.35, -D / 4, 0.012, 0.48, D / 2 - 0.14, 0.005);
  for (const [y, h, mat] of [[0.145, 0.07, M.teal], [0.64, 0.035, M.teal]]) {
    softBox(mat, 0, y, rearZ + 0.065, W - 0.19, h, 0.028, 0.009);
    softBox(mat, leftX + 0.065, y, 0, 0.028, h, D - 0.16, 0.009);
    softBox(mat, rightX - 0.065, y, -D / 4, 0.028, h, D / 2 - 0.13, 0.009);
  }
  const titleX = W > 3 ? -1.03 : -0.48;
  plaque(kind, titleX, 1.43, rearZ + 0.064, W > 3 ? 1.12 : 1.22, 0.126);
  softBox(M.teal, leftX + 0.062, 1.42, 0.43, 0.024, 0.181, 1.29, 0.008);
  sticker(kind, leftX + 0.076, 1.42, 0.43, 1.24, 0.14, '+x');
  sticker('chart', leftX + 0.052, 1.07, 0.27, 0.28, 0.35, '+x');
  // Exterior service stickers stay inside the floor's exact footprint.
  sticker(kind, 0.45, 1.19, rearZ - 0.051, 1.1, 0.124, '-z');
  sticker('vent', -0.92, 0.49, rearZ - 0.051, 0.44, 0.147, '-z');
  sticker('service', 0.79, 0.42, rearZ - 0.051, 0.25, 0.125, '-z');
  softBox(M.teal, 0, 0.102, D / 2 - 0.12, W - 0.3, 0.004, 0.025, 0.001);
}

function bed(offset = 0, accent = M.sky) {
  const z = 0.25 + offset;
  softBox(M.teal, 0, 0.45, z, 0.75, 0.18, 1.45, 0.035);
  softBox(M.shell, 0, 0.548, z, 0.7, 0.03, 1.36, 0.013);
  softBox(M.fabric, 0, 0.615, z, 0.68, 0.11, 1.32, 0.04);
  for (const side of [-1, 1]) {
    softBox(accent, side * 0.327, 0.63, z, 0.012, 0.012, 1.22, 0.005);
    for (const sz of [-0.6, 0.6]) {
      softBox(M.teal, side * 0.3, 0.265, z + sz, 0.05, 0.25, 0.05, 0.014);
      rod(M.rubber, [side * 0.3 - 0.025, 0.146, z + sz], [side * 0.3 + 0.025, 0.146, z + sz], 0.046, 12);
    }
    sticker('screw', side * 0.3, 0.445, z + 0.727, 0.03, 0.03);
    for (const zz of [z - 0.12, z + 0.37]) rod(M.metal, [side * 0.398, 0.48, zz], [side * 0.398, 0.69, zz], 0.014);
    rod(M.metal, [side * 0.398, 0.69, z - 0.14], [side * 0.398, 0.69, z + 0.39], 0.019, 10);
  }
  softBox(M.fabric, 0, 0.725, -0.18 + offset, 0.56, 0.11, 0.32, 0.035);
  softBox(M.shell, 0, 0.776, -0.18 + offset, 0.46, 0.008, 0.24, 0.003);
  softBox(accent, 0, 0.685, z + 0.43, 0.64, 0.03, 0.31, 0.012);
  softBox(M.fabric, 0, 0.703, z + 0.36, 0.61, 0.007, 0.025, 0.002);
  sticker('ruler', 0.368, 0.49, z + 0.04, 0.7, 0.033, '+x');
  softBox(M.navy, 0.17, 0.27, z + 0.56, 0.2, 0.028, 0.12, 0.01);
  rod(M.metal, [0.17, 0.282, z + 0.56], [0.17, 0.38, z + 0.56], 0.012);
  softBox(M.metal, 0, 0.45, z + 0.744, 0.25, 0.16, 0.022, 0.012);
  sticker('ready', 0, 0.462, z + 0.757, 0.224, 0.07);
}

function consoleDesk(z = -0.6) {
  softBox(M.shell, 1.3, 0.765, z, 0.8, 0.09, 0.68, 0.028);
  for (const x of [0.98, 1.62]) {
    softBox(M.teal, x, 0.415, z, 0.07, 0.61, 0.54, 0.018);
    softBox(M.rubber, x, 0.112, z, 0.09, 0.024, 0.56, 0.007);
  }
  softBox(M.teal, 1.3, 0.675, z + 0.23, 0.55, 0.1, 0.17, 0.015);
  rod(M.metal, [1.21, 0.68, z + 0.326], [1.39, 0.68, z + 0.326], 0.011);
  softBox(M.navy, 1.3, 1.045, z - 0.18, 0.75, 0.45, 0.08, 0.023);
  softBox(M.teal, 1.3, 0.827, z - 0.18, 0.22, 0.035, 0.15, 0.009);
  sticker('screen', 1.3, 1.045, z - 0.138, 0.64, 0.365);
  sticker('vent', 1.3, 1.04, z - 0.221, 0.44, 0.146, '-z');
  softBox(M.metal, 1.26, 0.821, z + 0.17, 0.48, 0.018, 0.16, 0.009);
  sticker('keyboard', 1.26, 0.832, z + 0.17, 0.455, 0.152, 'up');
  softBox(M.teal, 1.61, 0.83, z + 0.18, 0.072, 0.036, 0.1, 0.016);
  cable([[1.62, 0.814, z - 0.15], [1.65, 0.59, z - 0.22], [1.51, 0.15, z - 0.2]], 0.008);
}

function divider() {
  softBox(M.mint, 0.72, 0.56, -0.69, 0.09, 0.92, 1.35, 0.012);
  for (const z of [-1.32, -0.06]) softBox(M.teal, 0.72, 0.825, z, 0.09, 1.45, 0.09, 0.015);
  softBox(M.teal, 0.72, 1.505, -0.69, 0.09, 0.09, 1.35, 0.012);
  softBox(M.sky, 0.72, 1.24, -0.69, 0.06, 0.44, 1.12, 0.012);
  for (const side of [-1, 1]) sticker('glass', 0.72 + side * 0.032, 1.24, -0.69, 1.1, 0.42, side === 1 ? '+x' : '-x');
  sticker('safety', 0.72, 0.88, -0.013, 0.075, 0.072);
  softBox(M.mint, 1.296, 0.106, 0.3, 0.55, 0.012, 0.65, 0.012);
}

function gantry(radius, cy, z, depth, accent, kind) {
  const inner = radius * 0.66;
  ring(M.shell, 0, cy, z, radius, inner, depth);
  ring(accent, 0, cy, z + depth / 2 - 0.008, radius - 0.055, radius - 0.145, 0.018);
  ring(M.teal, 0, cy, z + depth / 2 - 0.03, inner + 0.027, inner - 0.005, 0.018);
  lathe(accent, 0, cy, z - depth / 2 - 0.001, [[radius - 0.115, 0], [radius - 0.075, 0]], 24, 'z', false);
  sticker(kind, 0, cy + radius - 0.17, z - depth / 2 - 0.002, 0.4, 0.045, '-z');
  const front = z + depth / 2 + 0.003;
  sticker(kind, 0, cy + radius - 0.16, front, 0.43, 0.048);
  sticker('controls', radius * 0.81, cy - 0.08, front, 0.13, 0.1);
  sticker('light', -radius * 0.81, cy + 0.06, front, 0.045, 0.045);
  sticker('serial', -radius * 0.78, cy - 0.12, front, 0.1, 0.031);
  for (const side of [-1, 1]) sticker('screw', side * radius * 0.8, cy + 0.24, front, 0.024, 0.024);
  softBox(M.teal, 0, 0.285, z - 0.04, 0.46, 0.37, depth + 0.14, 0.035);
}

function scanRoom(row, kind, accent) {
  room(row, kind, accent);
  if (kind !== 'ct') divider();
  if (kind === 'pet') {
    gantry(0.9, 1, -0.7, 0.24, M.butter, kind);
    gantry(0.9, 1, -0.2, 0.24, accent, kind);
    bed(0.35, accent); consoleDesk(-0.7);
  } else {
    gantry(0.8, 1.1, -0.4, 0.42, accent, kind);
    softBox(M.teal, 0, 0.36, -0.45, 0.4, 0.2, 0.6, 0.025);
    bed(0, accent); consoleDesk();
  }
  sticker('comfort', -1.06, 1.03, -1.391, 0.4, 0.3);
}

function gammaRoom(row) {
  room(row, 'gamma', M.lilac); bed(0.1, M.lilac);
  // The original spherical treatment head and its forward bed keep their silhouette.
  lathe(M.shell, 0, 1.25, -0.65, [[0, -0.65], [0.25, -0.60], [0.46, -0.46], [0.60, -0.25], [0.65, 0], [0.60, 0.25], [0.46, 0.46], [0.30, 0.575], [0.25, 0.575], [0.22, 0.49]], 24, 'z', false);
  ring(M.lilac, 0, 1.25, -0.055, 0.305, 0.237, 0.06);
  rod(M.navy, [0, 1.25, -0.18], [0, 1.25, -0.16], 0.235, 24);
  ring(M.teal, 0, 1.25, -0.019, 0.265, 0.239, 0.022);
  ring(M.lilac, 0, 1.25, -0.65, 0.65, 0.643, 0.014);
  softBox(M.teal, 0, 0.38, -0.83, 0.49, 0.56, 0.57, 0.05);
  sphereSticker('gamma', 0, 1.25, -0.65, 0.65, 1.72, 0.5, 0.07);
  for (const side of [-1, 1]) {
    rod(M.metal, [side * 0.61, 1.2, -0.68], [side * 0.675, 1.2, -0.68], 0.11, 12);
    sticker('screw', side * 0.39, 1.03, -0.098, 0.035, 0.035);
    softBox(M.lilac, side * 0.262, 0.815, -0.08, 0.06, 0.13, 0.26, 0.022);
    rod(M.metal, [side * 0.265, 0.67, -0.08], [side * 0.265, 0.78, -0.08], 0.012);
  }
  plaque('ready', 1.12, 1.21, -1.376, 0.39, 0.122);
  softBox(M.navy, 1.12, 0.98, -1.374, 0.4, 0.25, 0.035, 0.018);
  sticker('touch', 1.12, 0.98, -1.354, 0.36, 0.206);
  sticker('comfort', -1.03, 1.05, -1.391, 0.42, 0.315);
}

function tubeRoom(row) {
  room(row, 'tube', M.mint);
  const stations = [[-0.5, M.mint, 'port1'], [0.1, M.peach, 'port2'], [0.7, M.lilac, 'port3']];
  stations.forEach(([x, accent, tile]) => {
    // Original three risers turn toward the rear at y=1.65.
    rod(M.shell, [x, 0.37, 0], [x, 1.57, 0], 0.06, 12);
    tubeElbow(x);
    rod(M.shell, [x, 1.65, -0.08], [x, 1.65, -0.8], 0.06, 12);
    rod(M.shell, [x, 1.65, -0.79], [x, 1.65, -1.02], 0.06, 12);
    rod(M.teal, [x, 1.65, -1.034], [x, 1.65, -1.012], 0.08, 16);
    for (const y of [0.51, 1.13, 1.48]) ring(M.metal, x, y, 0, 0.071, 0.056, 0.035, 'y', 12);
    // A broad rear coupling reaches the original exact 1.73m top.
    rod(M.metal, [x, 1.65, -0.69], [x, 1.65, -0.77], 0.08, 16);
    softBox(M.teal, x, 1.06, -0.11, 0.16, 0.07, 0.12, 0.015);
    lathe(M.teal, x, 0.275, 0, [[0, -0.175], [0.115, -0.175], [0.14, -0.15], [0.14, 0.13], [0.115, 0.17], [0, 0.17]], 16, 'y');
    ring(accent, x, 0.43, 0, 0.145, 0.062, 0.045, 'y', 16);
    softBox(accent, x, 0.275, 0.138, 0.224, 0.2, 0.028, 0.019);
    sticker(tile, x, 0.29, 0.154, 0.207, 0.078);
    rod(M.metal, [x - 0.055, 0.215, 0.168], [x + 0.055, 0.215, 0.168], 0.009);
    for (const side of [-1, 1]) softBox(M.metal, x + side * 0.09, 0.265, 0.159, 0.012, 0.12, 0.012, 0.004);
    softBox(M.shell, x, 0.76, 0.009, 0.205, 0.14, 0.13, 0.017);
    sticker('controls', x, 0.76, 0.076, 0.175, 0.13);
    softBox(accent, x, 1.36, 0.065, 0.23, 0.102, 0.024, 0.009);
    sticker(tile, x, 1.36, 0.079, 0.2, 0.075);
  });
  softBox(M.shell, -0.37, 0.69, -1.031, 1.15, 0.3, 0.028, 0.012);
  sticker('service', -0.6, 0.7, -1.014, 0.42, 0.21);
  sticker('ready', -0.11, 0.72, -1.013, 0.37, 0.116);
}

function tmsRoom(row) {
  room(row, 'tms', M.sky);
  softBox(M.teal, 0, 0.49, 0, 0.6, 0.08, 0.6, 0.028);
  softBox(M.fabric, 0, 0.56, 0, 0.6, 0.08, 0.6, 0.036);
  softBox(M.teal, 0, 0.91, -0.26, 0.6, 0.7, 0.1, 0.042);
  softBox(M.sky, 0, 0.94, -0.197, 0.52, 0.57, 0.055, 0.04);
  softBox(M.fabric, 0, 1.115, -0.156, 0.39, 0.17, 0.065, 0.026);
  for (const side of [-1, 1]) {
    softBox(M.teal, side * 0.24, 0.3, 0, 0.044, 0.34, 0.5, 0.015);
    softBox(M.rubber, side * 0.24, 0.125, 0, 0.062, 0.05, 0.52, 0.015);
    softBox(M.shell, side * 0.265, 0.935, -0.173, 0.012, 0.48, 0.012, 0.004);
    sticker('screw', side * 0.24, 0.493, 0.302, 0.032, 0.032);
  }
  softBox(M.teal, 0, 0.54, 0.45, 0.56, 0.08, 0.65, 0.023);
  softBox(M.fabric, 0, 0.6, 0.45, 0.56, 0.04, 0.65, 0.02);
  softBox(M.sky, 0, 0.624, 0.66, 0.54, 0.012, 0.028, 0.004);
  softBox(M.peach, 0, 0.606, 0.08, 0.6, 0.013, 0.055, 0.005);
  softBox(M.metal, 0.03, 0.618, 0.08, 0.08, 0.012, 0.065, 0.005);
  softBox(M.teal, -0.4, 0.625, 0, 0.2, 0.45, 0.25, 0.025);
  softBox(M.shell, -0.4, 0.86, 0.015, 0.22, 0.035, 0.28, 0.014);
  sticker('controls', -0.4, 0.879, 0.015, 0.18, 0.135, 'up');
  for (const [x, material] of [[-0.455, M.mint], [-0.4, M.butter], [-0.345, M.peach]]) softBox(material, x, 0.885, 0.105, 0.029, 0.015, 0.025, 0.005);
  // Original cabinet remains to the sitter's right; the mast is behind it.
  softBox(M.teal, 1, 0.6, 0.5, 0.6, 1, 0.5, 0.035);
  softBox(M.shell, 1, 1.09, 0.5, 0.58, 0.025, 0.48, 0.012);
  softBox(M.sky, 1, 0.58, 0.755, 0.51, 0.82, 0.018, 0.015);
  sticker('touch', 1, 0.86, 0.767, 0.4, 0.23);
  sticker('vent', 1, 0.34, 0.767, 0.4, 0.133);
  rod(M.metal, [0.89, 0.63, 0.785], [1.11, 0.63, 0.785], 0.012);
  for (const y of [0.45, 0.7]) softBox(M.metal, 1.246, y, 0.772, 0.022, 0.075, 0.018, 0.006);
  sticker('serial', 1.302, 0.63, 0.51, 0.22, 0.069, '+x');
  softBox(M.teal, 1.01, 0.2, -0.3, 0.16, 0.2, 0.21, 0.023);
  rod(M.metal, [1.01, 0.2, -0.3], [1.01, 1.77, -0.3], 0.032, 12);
  rod(M.shell, [0.4, 1.72, -0.3], [1.01, 1.72, -0.3], 0.035, 12);
  rod(M.shell, [0.2, 1.33, -0.2], [0.4, 1.72, -0.3], 0.035, 12);
  for (const [x, y, z] of [[1.01, 1.72, -0.3], [0.4, 1.72, -0.3]]) rod(M.teal, [x, y, z - 0.045], [x, y, z + 0.045], 0.045, 12);
  ring(M.teal, 0.2, 1.3, -0.2, 0.22, 0.14, 0.08, 'y');
  ring(M.sky, 0.2, 1.335, -0.2, 0.205, 0.15, 0.012, 'y');
  cable([[0.23, 1.34, -0.24], [0.45, 1.67, -0.34], [0.88, 1.67, -0.34], [0.96, 1.52, -0.34], [0.96, 0.82, -0.35], [1.12, 0.61, 0.24]], 0.012);
  for (const y of [0.89, 1.45]) softBox(M.teal, 0.988, y, -0.329, 0.09, 0.024, 0.065, 0.007);
  cable([[-0.41, 0.81, 0.06], [-0.49, 0.64, 0.13], [-0.39, 0.43, 0.11]], 0.009);
  softBox(M.navy, 0.57, 0.121, 0.61, 0.18, 0.038, 0.14, 0.015);
  softBox(M.sky, 0.57, 0.143, 0.61, 0.15, 0.009, 0.105, 0.004);
  cable([[0.62, 0.123, 0.57], [0.67, 0.12, 0.42], [0.72, 0.2, 0.35]], 0.008);
  sticker('comfort', -0.97, 1.07, -1.391, 0.4, 0.3);
}

export default async function make(row) {
  const suffix = row.short.match(/mf-(\d+)-/)?.[1];
  if (suffix === '192') scanRoom(row, 'ct', M.sky);
  else if (suffix === '191') scanRoom(row, 'mri', M.mint);
  else if (suffix === '193') scanRoom(row, 'pet', M.peach);
  else if (suffix === '431') gammaRoom(row);
  else if (suffix === '454') tubeRoom(row);
  else if (suffix === '551') tmsRoom(row);
  else throw new Error(`Unknown prp001 asset: ${row.short}`);
  return { ...await surfaceSet(), bake: { rays: 32, far: 0.28, strength: 0.43 } };
}
