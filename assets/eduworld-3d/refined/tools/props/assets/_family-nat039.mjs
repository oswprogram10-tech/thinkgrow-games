// Floating/water-surface plants. Solid low-poly leaves; no transparent cards or ground pads.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c, s) => c.map((v, i) => v * (Array.isArray(s) ? s[i] : s));
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function seeded(text) {
  let state = 2166136261;
  for (const c of text) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => { state += 0x6D2B79F5; let t = state; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const UV = (tile, u, v) => [(tile % 2) * 0.5 + 0.015 + u * 0.47, Math.floor(tile / 2) * 0.5 + 0.015 + v * 0.47];

function part(material, positions, indices, uvs) {
  const normals = Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const n = cross(ab, ac);
    for (const vertex of [a, b, c]) for (let k = 0; k < 3; k++) normals[vertex + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const p = { material, positions, normals, uvs, indices };
  p.box = bounds(positions); allParts().push(p); return p;
}
function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

// A softly domed, fully closed floating leaf. Scallops/notches are geometry.
function pad(mat, x, y, z, rx, rz, { n = 12, angle = 0, dome = 0.015, thick = 0.007, lobes = 0, scallop = 0, notch = 0, tile = 1 } = {}) {
  const P = [x, y + dome, z], U = UV(tile, 0.5, 0.5), I = [];
  const outline = a => {
    const da = Math.atan2(Math.sin(a + Math.PI / 2), Math.cos(a + Math.PI / 2));
    return (1 + scallop * Math.cos(lobes * a)) * (1 - notch * Math.exp(-da * da / 0.10));
  };
  function ring(r, elevation) {
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, f = outline(a), u = Math.cos(a) * f * r, v = Math.sin(a) * f * r;
      const px = u * rx, pz = v * rz;
      P.push(x + px * Math.cos(angle) + pz * Math.sin(angle), y + elevation, z - px * Math.sin(angle) + pz * Math.cos(angle));
      U.push(...UV(tile, 0.5 + u * 0.46, 0.5 + v * 0.46));
    }
  }
  ring(0.57, dome * 0.81); ring(1, 0); ring(0.98, -thick);
  const bottom = P.length / 3; P.push(x, y - thick * 1.08, z); U.push(...UV(tile, 0.5, 0.5));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = 1 + i, b = 1 + j, c = 1 + n + i, d = 1 + n + j, e = 1 + 2 * n + i, f = 1 + 2 * n + j;
    I.push(0, b, a, a, b, d, a, d, c, c, d, f, c, f, e, e, f, bottom);
  }
  return part(mat, P, I, U);
}

// Curved spoon/sword leaf. Cross-section curls and a lifted midrib soften the silhouette.
function blade(mat, x, y, z, length, width, angle, {
  rise = 0.06, arch = 0.02, cup = 0.008, thick = 0.006, tile = 0,
  profile = [0.06, 0.48, 0.91, 1, 0.71, 0.035],
} = {}) {
  const ts = [0, 0.18, 0.44, 0.72, 0.92, 1], P = [], U = [], I = [];
  for (const lower of [false, true]) for (let i = 0; i < ts.length; i++) for (let j = 0; j < 3; j++) {
    const t = ts[i], s = j - 1, across = s * width * 0.5 * profile[i], forward = length * t;
    const lift = rise * t + arch * Math.sin(Math.PI * t) + cup * s * s * Math.sin(Math.PI * t);
    P.push(x + across * Math.cos(angle) + forward * Math.sin(angle), y + lift - (lower ? thick : 0), z - across * Math.sin(angle) + forward * Math.cos(angle));
    U.push(...UV(tile, 0.5 + s * profile[i] * 0.48, t));
  }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    const a = i * 3 + j, b = a + 1, c = a + 4, d = a + 3;
    I.push(a, d, c, a, c, b, a + 18, c + 18, d + 18, a + 18, b + 18, c + 18);
  }
  const edge = [0, 1, 2, 5, 8, 11, 14, 17, 16, 15, 12, 9, 6, 3];
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length]; I.push(a, b, b + 18, a, b + 18, a + 18);
  }
  return part(mat, P, I, U);
}

function tube(mat, a, b, r0, r1 = r0, sides = 4) {
  const axis = unit(b.map((v, k) => v - a[k])), u = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(axis, u);
  const P = [], U = [], I = [];
  for (let end = 0; end < 2; end++) for (let i = 0; i < sides; i++) {
    const angle = i * TAU / sides, c = end ? b : a, r = end ? r1 : r0;
    P.push(...c.map((q, k) => q + r * (Math.cos(angle) * u[k] + Math.sin(angle) * v[k]))); U.push(...UV(0, i / sides, end));
  }
  const start = P.length / 3; P.push(...a, ...b); U.push(...UV(0, 0.5, 0), ...UV(0, 0.5, 1));
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides; I.push(i, j, j + sides, i, j + sides, i + sides, start, j, i, start + 1, i + sides, j + sides);
  }
  return part(mat, P, I, U);
}

// Small inflated petiole or a rootless Wolffia bead: 18 points, softly shaded.
function bead(mat, x, y, z, rx, ry, rz, angle = 0, sides = 8) {
  const P = [x, y + ry, z], U = UV(0, 0.5, 1), I = [];
  for (const latitude of [Math.PI / 3, 2 * Math.PI / 3]) for (let i = 0; i < sides; i++) {
    const a = i * TAU / sides, dx = rx * Math.sin(latitude) * Math.cos(a), dz = rz * Math.sin(latitude) * Math.sin(a);
    P.push(x + dx * Math.cos(angle) + dz * Math.sin(angle), y + ry * Math.cos(latitude), z - dx * Math.sin(angle) + dz * Math.cos(angle));
    U.push(...UV(0, 0.5 + Math.cos(a) * 0.43, 0.5 + Math.sin(a) * 0.43));
  }
  const bottom = P.length / 3; P.push(x, y - ry, z); U.push(...UV(0, 0.5, 0));
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, a = 1 + i, b = 1 + j, c = 1 + sides + i, d = 1 + sides + j;
    I.push(0, b, a, a, b, d, a, d, c, bottom, c, d);
  }
  return part(mat, P, I, U);
}

function fanLeaf(mat, x, y, z, size, angle) {
  const outline = [[0, 0], [-0.24, 0.22], [-0.46, 0.50], [-0.57, 0.75], [-0.51, 0.92], [-0.32, 1.02], [-0.12, 1.02], [0, 0.94], [0.12, 1.02], [0.32, 1.02], [0.51, 0.92], [0.57, 0.75], [0.46, 0.50], [0.24, 0.22]];
  const P = [], U = [], I = [], n = outline.length;
  const place = (u, v, down = 0) => [x + size * (u * Math.cos(angle) + v * Math.sin(angle)), y + 0.022 * Math.sin(v * Math.PI) + Math.abs(u) * 0.016 - down, z + size * (-u * Math.sin(angle) + v * Math.cos(angle))];
  P.push(...place(0, 0.60)); U.push(...UV(0, 0.5, 0.60));
  for (const [u, v] of outline) {
    const iu = u * 0.64, iv = 0.60 + (v - 0.60) * 0.64;
    P.push(...place(iu, iv)); U.push(...UV(0, 0.5 + iu * 0.85, iv));
  }
  for (const down of [0, 0.006]) for (const [u, v] of outline) { P.push(...place(u, v, down)); U.push(...UV(0, 0.5 + u * 0.85, Math.min(1, v))); }
  const bottom = P.length / 3; P.push(...place(0, 0.6, 0.006)); U.push(...UV(0, 0.5, 0.6));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = 1 + i, b = 1 + j, c = 1 + n + i, d = 1 + n + j, e = 1 + 2 * n + i, f = 1 + 2 * n + j;
    I.push(0, a, b, a, c, d, a, d, b, c, e, f, c, f, d, bottom, f, e);
  }
  return part(mat, P, I, U);
}

// A single opaque atlas is embedded identically in every member of this family.
let atlas;
async function leafAtlas() {
  return atlas ??= texture(256, (u, v) => {
    const col = Math.floor(u * 2), row = Math.floor(v * 2), tile = row * 2 + col;
    u = (u * 2) % 1; v = (v * 2) % 1;
    let light = 0.94, dx = Math.abs(u - 0.5);
    if (tile === 0) {
      const vein = Math.abs(Math.sin((v + dx * 0.70) * Math.PI * 8));
      light += dx < 0.011 ? 0.055 : vein < 0.10 && dx > 0.04 ? 0.025 : 0;
      light -= 0.07 * Math.pow(dx * 2, 3) + 0.02 * (1 - v);
    } else if (tile === 1) {
      const a = Math.atan2(v - 0.5, u - 0.5), r = Math.hypot(u - 0.5, v - 0.5);
      light += Math.abs(Math.sin(a * 6)) < 0.07 && r > 0.045 ? 0.035 : 0;
      light -= r * 0.06;
    } else if (tile === 2) {
      const ribs = Math.cos((u + Math.sin(v * Math.PI) * (u - 0.5) * 0.12) * Math.PI * 14);
      light += ribs * 0.045 + (dx < 0.012 ? 0.035 : 0);
    } else {
      light += Math.cos(u * Math.PI * 10) * 0.025;
      if (Math.sin(u * 63 + v * 14) * Math.sin(v * 57 - u * 13) > 0.92) light -= 0.035;
    }
    const grain = Math.sin(u * 411 + v * 727) * Math.sin(u * 293 - v * 373) * 0.009;
    return PALETTE.white.map(c => c * (light + grain));
  }, { quality: 86 });
}

const SPECIES = {
  spirodela: { token: 'spirodela-polyrhiza', ko: '개구리밥', green: [0.47, 0.78, 0.32] },
  wolffia: { token: 'wolffia-globosa', ko: '분개구리밥', green: [0.52, 0.78, 0.26] },
  pistia: { token: 'pistia-stratiotes', ko: '워터레터스', green: [0.54, 0.83, 0.42] },
  pontederia: { token: 'pontederia-crassipes', ko: '부레옥잠', green: [0.34, 0.68, 0.31] },
  stratiotes: { token: 'stratiotes-aloides', ko: '워터솔저', green: [0.39, 0.65, 0.30] },
  brasenia: { token: 'brasenia-schreberi', ko: '순채', green: [0.40, 0.64, 0.34] },
  marsilea: { token: 'marsilea-quadrifolia', ko: '네가래', green: [0.43, 0.78, 0.28] },
  vulgaris: { token: 'hydrocotyle-vulgaris', ko: '유럽피막이풀', green: [0.56, 0.77, 0.32] },
  leucocephala: { token: 'hydrocotyle-leucocephala', ko: '브라질페니워트', green: [0.35, 0.73, 0.42] },
};

function centers(wide, random, spacing = 0.28) {
  const pattern = wide ? [[-1.25, -0.75], [0.02, -1], [1.22, -0.55], [-1.05, 0.72], [0.16, 0.43], [1.22, 0.91]] : [[-0.82, -0.78], [0.84, -0.59], [-0.62, 0.82], [0.98, 0.78]];
  const turn = (random() - 0.5) * 0.42;
  return pattern.map(([x, z], i) => ({
    x: spacing * (x * Math.cos(turn) + z * Math.sin(turn)) + (random() - 0.5) * 0.05,
    z: spacing * (-x * Math.sin(turn) + z * Math.cos(turn)) + (random() - 0.5) * 0.05,
    size: 0.85 + random() * 0.24, angle: random() * TAU, height: 0.065 + random() * 0.025, i,
  }));
}

function duckweed(wolffia, wide, random) {
  const count = wolffia ? (wide ? 57 : 39) : 29;
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963 + random() * 0.22, r = Math.sqrt((i + 0.4) / count) * 0.45;
    const x = Math.cos(a) * r + (random() - 0.5) * 0.022, z = Math.sin(a) * r + (random() - 0.5) * 0.022;
    const size = 0.78 + random() * 0.38, mat = i % 5 === 0 ? 1 : i % 7 === 0 ? 2 : 0;
    if (wolffia) {
      bead(mat, x, 0.0011, z, 0.047 * size, 0.00062 * size, 0.037 * size, a);
      if (i % 3 === 0) bead(1, x + Math.cos(a) * 0.043, 0.001, z - Math.sin(a) * 0.039, 0.023, 0.00051, 0.020, a);
    } else {
      pad(mat, x, 0.15 + random() * 0.007, z, 0.095 * size, 0.077 * size, { n: 10, dome: 0.010, thick: 0.005, angle: a });
      if (i % 3 !== 0) pad(1, x + Math.cos(a) * 0.085, 0.159, z + Math.sin(a) * 0.063, 0.048, 0.038, { n: 8, dome: 0.006, thick: 0.004, angle: a + 0.3 });
      for (let j = 0; j < 2; j++) {
        const rx = x + (j - 0.5) * 0.013, depth = 0.045 + random() * 0.10;
        tube(4, [rx, 0.148, z], [rx + (random() - 0.5) * 0.015, 0.15 - depth, z + 0.006], 0.0019, 0.00055, 3);
      }
    }
  }
}

function lettuce(wide, random) {
  for (const c of centers(wide, random, 0.32)) {
    for (let i = 0; i < 8; i++) {
      const a = c.angle + i * TAU / 8 + (random() - 0.5) * 0.18;
      blade(i % 5 === 0 ? 1 : 0, c.x, 0.018, c.z, (0.265 + random() * 0.055) * c.size, 0.182 * c.size, a,
        { tile: 2, rise: 0.10 + random() * 0.045, arch: 0.048, cup: 0.018, thick: 0.009 });
    }
    for (let j = 0; j < 2; j++) blade(1, c.x, 0.025, c.z, 0.14 * c.size, 0.095 * c.size, c.angle + j * 2.7,
      { tile: 2, rise: 0.175, arch: 0.033, cup: 0.021, thick: 0.008 });
    for (let j = 0; j < 2; j++) tube(4, [c.x + j * 0.012, 0.025, c.z], [c.x + j * 0.018, 0, c.z + 0.009], 0.004, 0.0015);
  }
}

function hyacinth(wide, random) {
  const clumps = centers(wide, random, 0.32);
  for (const c of clumps) {
    for (let i = 0; i < 5; i++) {
      const a = c.angle + i * TAU / 5, r = (0.18 + random() * 0.025) * c.size;
      const x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, y = 0.068 + random() * 0.027;
      tube(3, [c.x, 0.016, c.z], [x, y, z], 0.012, 0.007);
      if (i < 3) bead(1, c.x + Math.sin(a) * r * 0.56, 0.041, c.z + Math.cos(a) * r * 0.56, 0.035, 0.031, 0.045, a);
      pad(i % 3 === 0 ? 1 : 0, x, y, z, 0.12 * c.size, 0.135 * c.size, { n: i % 2 === 0 ? 12 : 10, angle: a, dome: 0.025, thick: 0.008, notch: 0.12 });
    }
    if (c.i === 0 || c.i === 2) {
      const sx = c.x + 0.025, sz = c.z - 0.01;
      tube(3, [c.x, 0.035, c.z], [sx, 0.185, sz], 0.007, 0.005);
      for (let f = 0; f < 2; f++) {
        const a = f * 2.5 + c.angle, fx = sx + Math.sin(a) * 0.026, fz = sz + Math.cos(a) * 0.026, fy = 0.155 + f * 0.043;
        for (let p = 0; p < 6; p++) {
          const pa = p * TAU / 6 + a, px = fx + Math.sin(pa) * 0.025, pz = fz + Math.cos(pa) * 0.025;
          pad(p % 2 ? 5 : 6, px, fy, pz, 0.017, 0.028, { n: 6, angle: pa, dome: 0.008, thick: 0.0025, tile: 3 });
        }
        pad(7, fx, fy + 0.006, fz - 0.015, 0.0065, 0.010, { n: 6, dome: 0.002, thick: 0.002, tile: 3 });
      }
    }
  }
}

function soldier(wide, random) {
  for (const c of centers(wide, random, 0.31)) {
    for (let i = 0; i < 8; i++) {
      const a = c.angle + i * TAU / 8 + (random() - 0.5) * 0.16;
      blade(i % 4 === 0 ? 1 : 0, c.x, 0.042, c.z, (0.24 + random() * 0.12) * c.size, 0.075 * c.size, a,
        { rise: 0.15 + random() * 0.11, arch: -0.018, cup: 0.010, profile: [0.35, 0.78, 1, 0.72, 0.29, 0.012] });
    }
    for (let i = 0; i < 2; i++) blade(1, c.x, 0.043, c.z, 0.095, 0.048, c.angle + i * 2.9,
      { rise: 0.29, arch: 0.012, cup: 0.008, profile: [0.3, 0.80, 1, 0.7, 0.28, 0.01] });
    tube(3, [c.x, 0, c.z], [c.x, 0.065, c.z], 0.009, 0.015);
  }
}

function surfaceLeaves(kind, wide, random) {
  const clumps = centers(wide, random, kind === 'marsilea' ? 0.33 : kind === 'leucocephala' ? 0.26 : 0.25);
  for (const c of clumps) {
    const y = c.height + (c.i % 2 ? 0.020 : 0);
    const base = [c.x - 0.025, 0, c.z + 0.012], top = [c.x, y, c.z];
    tube(kind === 'brasenia' ? 4 : 3, base, top, 0.0055, 0.004);
    if (kind === 'marsilea') {
      for (let i = 0; i < 4; i++) fanLeaf(i === 0 ? 1 : 0, c.x, y, c.z, 0.175 * c.size, c.angle + i * TAU / 4);
    } else if (kind === 'brasenia') {
      pad(c.i % 3 === 0 ? 1 : 0, c.x, y, c.z, 0.2875 * c.size, 0.21275 * c.size,
        { n: 20, angle: c.angle * 0.4, dome: 0.025, thick: 0.012 });
    } else {
      const kidney = kind === 'leucocephala';
      pad(c.i % 3 === 0 ? 1 : 0, c.x, y, c.z, 0.235 * c.size, (kidney ? 0.21 : 0.23) * c.size,
        { n: kidney ? 28 : 24, lobes: kidney ? 7 : 12, scallop: kidney ? 0.075 : 0.032,
          notch: kidney ? 0.33 : 0.025, angle: c.angle, dome: 0.018, thick: 0.008 });
      if (kidney && c.i > 0) {
        const prev = clumps[c.i - 1];
        tube(3, [prev.x, 0.013, prev.z], [c.x, 0.013, c.z], 0.004, 0.004);
      }
    }
  }
}

function fit(row, start) {
  const parts = allParts().slice(start), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat039 geometry budget: ${points} points`);
}

export default async function make(row) {
  const found = Object.entries(SPECIES).find(([, s]) => row.short.includes(s.token));
  if (!found) throw Error(`Unknown floating plant: ${row.name}`);
  const [kind, species] = found, wide = /넓게|퍼진/.test(row.name) || /-002-/.test(row.short);
  // Both species identity and form enter the seed: unrelated plants never share a layout.
  const random = seeded(`${species.token}:${wide ? 'wide' : 'basic'}`), start = allParts().length;
  const green = tint(PALETTE.sage, species.green), young = mix(green, tint(PALETTE.butter, [0.59, 0.81, 0.30]), 0.23);
  const material = (name, color, textured = true) => ({ name, color: [...color.map(c => c / 255), 1], ...(textured ? { texture: 0 } : {}) });
  const materials = [
    material(`${species.ko} mature leaf`, green),
    material(`${species.ko} new growth`, young),
    material(`${species.ko} shaded leaf`, tint(green, 0.86)),
    material('Living green petioles', tint(green, [0.88, 0.87, 0.72])),
    material('Fine russet roots and petioles', tint(PALETTE.clay, [0.61, 0.59, 0.53])),
    material('Clear blue hyacinth petals', tint(PALETTE.sky, [0.35, 0.52, 1.00])),
    material('Blue violet petal folds', tint(PALETTE.lilac, [0.40, 0.57, 0.98])),
    material('Golden upper petal eyes', PALETTE.butter),
  ];
  if (kind === 'spirodela' || kind === 'wolffia') duckweed(kind === 'wolffia', wide, random);
  else if (kind === 'pistia') lettuce(wide, random);
  else if (kind === 'pontederia') hyacinth(wide, random);
  else if (kind === 'stratiotes') soldier(wide, random);
  else surfaceLeaves(kind, wide, random);
  fit(row, start);
  return { materials, textures: [await leafAtlas()], bake: { strength: 0.32, far: 0.10, floor: false } };
}
