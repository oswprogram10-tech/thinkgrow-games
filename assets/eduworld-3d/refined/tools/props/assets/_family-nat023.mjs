// Submerged plants: opaque curved leaves, open geometric lace, and floating runners.
// Every colour is mixed/tinted from the shared palette. No alpha cards or ground mats.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map((v) => v * s);
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const tint = (a, r, g, b) => a.map((v, k) => v * [r, g, b][k]);
const rgba = (a) => [...a.map((v) => v / 255), 1];
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6D2B79F5; let v = Math.imul(s ^ s >>> 15, 1 | s); v ^= v + Math.imul(v ^ v >>> 7, 61 | v); return ((v ^ v >>> 14) >>> 0) / 4294967296; };
}

function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map((j) => positions.slice(j * 3, j * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) normals[id * 3 + k] += n[k];
  }
  // Coincident tip vertices inherit their own face's neighbouring smooth normal.
  const accumulated = normals.slice();
  for (let i = 0; i < indices.length; i += 3) for (let corner = 0; corner < 3; corner++) {
    const id = indices[i + corner];
    if (Math.hypot(...accumulated.slice(id * 3, id * 3 + 3)) > 1e-12) continue;
    for (let other = 0; other < 3; other++) for (let k = 0; k < 3; k++) normals[id * 3 + k] += accumulated[indices[i + other] * 3 + k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = Math.hypot(...normals.slice(i, i + 3)) > 1e-12 ? unit(normals.slice(i, i + 3)) : [0, 1, 0];
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, indices, uvs, box: bounds(positions) };
  allParts().push(part);
  return part;
}
function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

// Four-sided round-shaded tapered stalk; enough rings to give a soft natural bend.
function stalk(material, path, radius, endRadius = radius * 0.55) {
  const pos = [], uv = [], ids = [], sides = 5;
  path.forEach((p, j) => {
    const dir = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], dir)), v = cross(dir, u);
    const r = radius + (endRadius - radius) * j / (path.length - 1);
    for (let i = 0; i < sides; i++) {
      const a = i / sides * TAU;
      pos.push(...add(p, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); uv.push(i / sides, j / (path.length - 1));
      if (j) { const b = (j - 1) * sides + i, c = (j - 1) * sides + (i + 1) % sides; ids.push(b, c, c + sides, b, c + sides, b + sides); }
    }
  });
  for (const end of [0, 1]) {
    const center = pos.length / 3, off = end ? (path.length - 1) * sides : 0;
    pos.push(...path[end ? path.length - 1 : 0]); uv.push(0.5, end);
    for (let i = 0; i < sides; i++) ids.push(center, off + (end ? i : (i + 1) % sides), off + (end ? (i + 1) % sides : i));
  }
  return mesh(material, pos, ids, uv);
}

// Closed pillow leaf: shared pointed outline, soft camber and opaque underside.
function leaf(material, base, direction, length, width, { rings = 5, blunt = 0.7, arch = 0.06, wave = 0, curl = 0, roll = 0 } = {}) {
  const d = unit(direction), side0 = unit(cross(d, [0, 1, 0]));
  const side = unit(add(mul(side0, Math.cos(roll)), mul(cross(side0, d), Math.sin(roll))));
  const normal = unit(cross(side, d)), pos = [], uv = [], ids = [], per = (rings + 1) * 3;
  for (const face of [1, -1]) for (let j = 0; j <= rings; j++) {
    const t = j / rings, profile = Math.pow(Math.sin(Math.PI * t), blunt);
    const center = add(base, add(mul(d, length * t), mul(normal, length * (arch * Math.sin(Math.PI * t) + curl * t * t))));
    for (let col = 0; col < 3; col++) {
      const s = col - 1, w = width * 0.5 * profile * (1 + wave * Math.sin(t * TAU * 2.5 + s));
      const pillow = width * profile * ((1 - s * s) * (face > 0 ? 0.13 : -0.055) + Math.abs(s) * wave * Math.sin(t * TAU * 3) * 0.22);
      pos.push(...add(center, add(mul(side, s * w), mul(normal, pillow)))); uv.push(col / 2, 1 - t);
    }
  }
  for (let face = 0; face < 2; face++) for (let j = 0; j < rings; j++) for (let c = 0; c < 2; c++) {
    const a = face * per + j * 3 + c, b = a + 3;
    ids.push(...(face ? [a, b + 1, a + 1, a, b, b + 1] : [a, a + 1, b + 1, a, b + 1, b]));
  }
  return mesh(material, pos, ids, uv);
}

// Open lace is actual geometry: five slender longitudinal ribs and cross veins.
function laceLeaf(material, base, direction, length, width, phase) {
  const d = unit(direction), side = unit(cross(d, [0, 1, 0])), n = unit(cross(side, d));
  const at = (t, s) => add(base, add(mul(d, length * t), add(mul(side, s * width * 0.5 * Math.pow(Math.sin(Math.PI * t), 0.7)), mul(n, length * 0.10 * Math.sin(Math.PI * t)))));
  const pos = [], uv = [], ids = [];
  function ribbon(points, radius) {
    const start = pos.length / 3;
    for (let f = 0; f < 2; f++) for (let j = 0; j < points.length; j++) {
      const t = unit(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(j - 1, 0)]));
      const across = mul(unit(cross(t, n)), radius);
      pos.push(...add(points[j], across), ...sub(points[j], across)); uv.push(0.35, j / points.length, 0.65, j / points.length);
    }
    const half = points.length * 2;
    for (let f = 0; f < 2; f++) for (let j = 0; j < points.length - 1; j++) {
      const a = start + f * half + j * 2;
      ids.push(...(f ? [a, a + 3, a + 1, a, a + 2, a + 3] : [a, a + 1, a + 3, a, a + 3, a + 2]));
    }
  }
  for (const s of [-1, -0.52, 0, 0.52, 1]) ribbon(Array.from({ length: 8 }, (_, j) => at(j / 7, s)), width * (s === 0 ? 0.022 : 0.013));
  for (let j = 1; j < 7; j++) {
    const t = j / 7, tilt = Math.sin(j + phase) * 0.025;
    ribbon([at(t - tilt, -1), at(t + 0.04, 0), at(t + tilt, 1)], width * 0.012);
  }
  mesh(material, pos, ids, uv);
}

// A deeply cut frond with real open spaces between paired, rounded pinnae.
function feather(material, base, direction, length, width, pairs = 4) {
  const d = unit(direction), side = unit(cross(d, [0, 1, 0])), n = unit(cross(side, d));
  const rounded = pairs === 4, pinnae = rounded ? 3 : 2, pos = [], uv = [], ids = [], outline = [[0, 0]];
  for (const sign of [-1, 1]) {
    const edge = [];
    for (let j = 0; j < pinnae; j++) {
      const t = (j + 0.6) / (pinnae + 0.35), reach = Math.pow(Math.sin(Math.PI * t), 0.65);
      edge.push([sign * (rounded ? 0.11 : 0.075), t - (rounded ? 0.10 : 0.15)], [sign * reach, t - (rounded ? 0.04 : 0.035)]);
      if (rounded) edge.push([sign * reach * 0.88, t + 0.045]);
      edge.push([sign * (rounded ? 0.11 : 0.075), t + (rounded ? 0.035 : 0.06)]);
    }
    if (sign < 0) outline.push(...edge, [0, 1]); else outline.push(...edge.reverse());
  }
  // Ear clipping preserves the deep concave cuts instead of filling them with a fan.
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const signed = outline.reduce((sum, a, j) => { const b = outline[(j + 1) % outline.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0);
  const polygon = outline.map((_, i) => i); if (signed < 0) polygon.reverse();
  const triangles = [];
  while (polygon.length > 3) {
    let clipped = false;
    for (let j = 0; j < polygon.length; j++) {
      const ia = polygon[(j + polygon.length - 1) % polygon.length], ib = polygon[j], ic = polygon[(j + 1) % polygon.length];
      const a = outline[ia], b = outline[ib], c = outline[ic];
      if (turn(a, b, c) < 1e-9) continue;
      if (polygon.some((i) => i !== ia && i !== ib && i !== ic && turn(a, b, outline[i]) >= -1e-9 && turn(b, c, outline[i]) >= -1e-9 && turn(c, a, outline[i]) >= -1e-9)) continue;
      triangles.push(ia, ib, ic); polygon.splice(j, 1); clipped = true; break;
    }
    if (!clipped) throw new Error('Could not triangulate submerged frond');
  }
  triangles.push(...polygon);
  for (const face of [1, -1]) for (const [s, t] of outline) {
    pos.push(...add(base, add(mul(d, t * length), add(mul(side, s * width * 0.5), mul(n, length * 0.06 * Math.sin(t * Math.PI) + face * width * 0.012 * (1 - Math.abs(s)))))));
    uv.push((s + 1) / 2, 1 - t);
  }
  for (let i = 0; i < triangles.length; i += 3) {
    const [a, b, c] = triangles.slice(i, i + 3); ids.push(a, b, c, a + outline.length, c + outline.length, b + outline.length);
  }
  mesh(material, pos, ids, uv);
}

const SPECIES = [
  { key: 'cryptocoryne-crispatula', match: '크리스파툴라', kind: 'ribbon', hue: tint(P.sage, 0.43, 0.65, 0.35), light: tint(P.sage, 0.62, 0.85, 0.49), spread: 0.37, width: 0.18, count: 16, wave: 0.18 },
  { key: 'aponogeton-ulvaceus', match: '울바세우스', kind: 'ribbon', hue: tint(P.sage, 0.56, 0.77, 0.33), light: tint(P.butter, 0.58, 0.86, 0.43), spread: 0.43, width: 0.29, count: 13, wave: 0.24 },
  { key: 'aponogeton-madagascariensis', match: '레이스플랜트', kind: 'lace', hue: tint(P.sage, 0.38, 0.67, 0.36), light: tint(P.sage, 0.55, 0.82, 0.47) },
  { key: 'hygrophila-polysperma', match: '폴리스페르마', kind: 'paired', hue: tint(P.sage, 0.39, 0.70, 0.39), light: tint(P.sage, 0.60, 0.89, 0.51), width: 0.106, length: 0.27, levels: 6, count: 4, rise: 0.22, blunt: 0.75 },
  { key: 'hygrophila-difformis', match: '워터위스테리아', kind: 'fern', hue: tint(P.sage, 0.36, 0.66, 0.40), light: tint(P.sage, 0.54, 0.85, 0.48), count: 3, levels: 5, width: 0.26, length: 0.34 },
  { key: 'ludwigia-repens', match: '루드위지아', kind: 'paired', hue: tint(mix(P.sage, P.clay, 0.30), 0.44, 0.66, 0.35), light: tint(P.clay, 0.87, 0.58, 0.51), width: 0.123, length: 0.25, levels: 5, count: 4, rise: 0.22, blunt: 0.62, warm: true },
  { key: 'rotala-rotundifolia', match: '로탈라', kind: 'paired', hue: tint(P.sage, 0.45, 0.71, 0.40), light: tint(mix(P.blush, P.clay, 0.35), 0.94, 0.64, 0.66), width: 0.092, length: 0.22, levels: 7, count: 4, rise: 0.40, blunt: 0.65, warm: true },
  { key: 'bacopa-caroliniana', match: '바코파', kind: 'paired', hue: tint(P.sage, 0.41, 0.73, 0.43), light: tint(P.butter, 0.56, 0.85, 0.49), width: 0.145, length: 0.20, levels: 5, count: 4, rise: 0.10, blunt: 0.40 },
  { key: 'limnophila-sessiliflora', match: '리므노필라', kind: 'feathery', hue: tint(P.sage, 0.46, 0.73, 0.29), light: tint(P.butter, 0.58, 0.86, 0.39), count: 3, levels: 6, width: 0.19, length: 0.28, rise: 0.30 },
  { key: 'pogostemon-stellatus', match: '포고스테몬', kind: 'star', hue: tint(P.teal, 0.49, 0.72, 0.39), light: tint(P.sage, 0.60, 0.80, 0.49), count: 3, levels: 6, width: 0.033, length: 0.27 },
  { key: 'hygroryza-aristata', match: '하이그로리자', kind: 'floating', hue: tint(P.sage, 0.40, 0.68, 0.31), light: tint(P.sage, 0.61, 0.86, 0.43) },
];

let texturePromise;
function sharedTextures() {
  return texturePromise ??= Promise.all([
    texture(128, (u, v) => {
      const edge = Math.pow(Math.abs(u - 0.5) * 2, 2), main = Math.exp(-Math.pow((u - 0.5) / 0.022, 2));
      const line = Math.abs(((v * 7 + Math.abs(u - 0.5) * 1.8) % 1) - 0.5);
      const fine = Math.exp(-Math.pow(line / 0.045, 2)) * (1 - edge);
      const grain = Math.sin(u * 283 + v * 461) * Math.sin(v * 277 - u * 157) * 0.009;
      return mul(P.ivory, 0.88 + main * 0.10 + fine * 0.055 - edge * 0.045 + grain);
    }, { png: true }),
    texture(128, (u, v) => mul(P.ivory, 0.88 + Math.sin(u * TAU * 8) * 0.035 + Math.exp(-Math.pow(((v * 7) % 1) / 0.10, 2)) * 0.075), { png: true }),
  ]);
}

function rosette(s, wide, rng) {
  const crowns = wide ? [[-0.22, 0, 0.03], [0.19, 0, -0.06]] : [[-0.09, 0, 0.04], [0.13, 0, -0.08]];
  const count = s.kind === 'lace' ? (wide ? 9 : 8) : s.count + (wide ? 3 : 0);
  for (let i = 0; i < count; i++) {
    const base = crowns[i % crowns.length], a = i * 2.39996 + rng() * 0.42;
    const tall = i < 2, length = tall ? 0.95 + rng() * 0.14 : 0.64 + rng() * 0.28;
    const reach = (s.spread || 0.43) * (tall ? 0.6 : 1 + rng() * 0.55);
    const d = [Math.cos(a) * reach, 0.87, Math.sin(a) * reach];
    const petiole = add(base, mul(unit(d), s.kind === 'lace' ? 0.11 : 0.035));
    stalk(0, [base, petiole], s.kind === 'lace' ? 0.008 : 0.006);
    if (s.kind === 'lace') laceLeaf(i % 3 === 0 ? 3 : 2, petiole, d, length, 0.31 + rng() * 0.045, a);
    else leaf(i % 4 === 0 ? 3 : i % 3 === 0 ? 1 : 2, petiole, d, length, s.width * (0.82 + rng() * 0.30), { rings: 8, blunt: 0.56, arch: 0.10, wave: s.wave, curl: -0.05 - rng() * 0.06, roll: (rng() - 0.5) * 0.35 });
  }
  if (s.kind !== 'lace') for (const base of crowns) leaf(3, base, [0.09, 1, -0.02], 0.49, s.width * 0.50, { rings: 6, curl: 0.07 });
}

function upright(s, wide, rng) {
  const n = s.count + (wide ? 1 : 0), offset = rng() * TAU;
  for (let stem = 0; stem < n; stem++) {
    const a = offset + stem * 2.39996, radius = stem ? (wide ? 0.24 : 0.19) * (0.8 + rng() * 0.35) : 0.025;
    const x = Math.cos(a) * radius, z = Math.sin(a) * radius, height = stem === 0 ? 1 : 0.78 + rng() * 0.19;
    const lean = 0.06 + rng() * 0.08;
    const at = (t) => [x + Math.cos(a) * lean * t * t, height * t, z + Math.sin(a) * lean * t * t];
    stalk(0, [at(0), at(0.35), at(0.7), at(1)], 0.009, 0.004);
    const phase = rng() * TAU;
    const levels = s.levels - (wide && s.kind === 'feathery' ? 1 : 0);
    for (let level = 0; level < levels; level++) {
      const t = 0.12 + level / (levels - 1) * 0.78, atNode = at(t), size = (0.92 + rng() * 0.13) * (1 - Math.max(0, t - 0.58) * 0.72);
      const leaves = s.kind === 'star' ? 5 : s.kind === 'feathery' ? 4 : 2;
      const turn = phase + level * (s.kind === 'paired' ? Math.PI / 2 : 0.70);
      for (let j = 0; j < leaves; j++) {
        const angle = turn + j / leaves * TAU + (rng() - 0.5) * 0.20;
        const direction = [Math.cos(angle), s.rise ?? 0.17, Math.sin(angle)], m = s.warm && level >= s.levels * 0.48 ? (level === s.levels - 1 ? 4 : 3) : (level + stem + j) % 4 === 0 ? 3 : 2;
        if (s.kind === 'fern' || s.kind === 'feathery') feather(m, atNode, direction, s.length * size, s.width * size, s.kind === 'fern' ? 4 : 3);
        else leaf(m, atNode, direction, s.length * size, s.width * size, { rings: s.kind === 'star' ? 2 : 4, blunt: s.blunt ?? 1.0, arch: s.kind === 'star' ? 0.025 : 0.08, curl: -0.04, roll: (rng() - 0.5) * 0.28 });
      }
    }
    // Small paired, upright new leaves soften every shoot's terminal point.
    for (let j = 0; j < 2; j++) leaf(s.warm ? 4 : 3, at(0.91), [Math.cos(phase + j * Math.PI) * 0.4, 1, Math.sin(phase + j * Math.PI) * 0.4], 0.10, s.kind === 'star' ? 0.019 : 0.043, { rings: 2 });
  }
}

function floating(wide, rng) {
  const count = wide ? 4 : 3;
  for (let runner = 0; runner < count; runner++) {
    const z = (runner - (count - 1) / 2) * (wide ? 0.20 : 0.16), phase = rng() * TAU;
    const path = Array.from({ length: 7 }, (_, j) => [-0.49 + j / 6 * 0.98, 0.012 + Math.sin(j * 0.85 + phase) * 0.010, z + Math.sin(j * 0.9 + phase) * 0.050]);
    stalk(0, path, 0.0045, 0.0035);
    path.forEach((p, j) => {
      if (j === 0) return;
      const sign = (j + runner) % 2 ? -1 : 1;
      const base = add(p, [0, 0.007, sign * 0.015]);
      stalk(0, [p, base], 0.005, 0.003);
      leaf((j + runner) % 3 === 0 ? 3 : 2, base, [0.90, 0.17 + rng() * 0.14, sign * 0.70], 0.15 + rng() * 0.045, 0.042, { rings: 5, blunt: 0.65, arch: 0.12, curl: -0.12 });
      // Compact swollen sheath and a few attached rootlets are part of the plant.
      leaf(1, p, [1, 0.10, 0.1], 0.036, 0.014, { rings: 3, blunt: 0.5 });
      if (j === 2 || j === 4) stalk(1, [p, add(p, [-0.014, -0.018, 0.008]), add(p, [-0.033, -0.022, 0.015])], 0.0018, 0.0006);
    });
  }
}

function fit(row, first) {
  const parts = allParts().slice(first), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const target = [Number(row.w), Number(row.h), Number(row.d)], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds 2500`);
}

export default async function make(row) {
  const s = SPECIES.find((entry) => row.name.includes(entry.match) || row.short.includes(entry.key));
  if (!s) throw new Error(`Unrecognised nat023 species: ${row.name}`);
  const wide = row.name.includes('넓게'), rng = random(`${s.key}:${wide ? 'spreading' : 'basic'}`), first = allParts().length;
  if (s.kind === 'ribbon' || s.kind === 'lace') rosette(s, wide, rng);
  else if (s.kind === 'floating') floating(wide, rng);
  else upright(s, wide, rng);
  fit(row, first);
  const young = s.warm ? mix(s.light, P.blush, 0.14) : mix(s.light, tint(P.butter, 0.56, 0.84, 0.37), 0.20);
  return {
    materials: [
      { name: 'Matte tapered green stalks and nodes', color: rgba(mul(s.hue, 0.84)), texture: 1 },
      { name: 'Shaded mature foliage', color: rgba(mul(s.hue, 0.88)), texture: 0 },
      { name: 'Curved veined leaf blades', color: rgba(s.hue), texture: 0 },
      { name: 'Fresh leaf tips', color: rgba(s.light), texture: 0 },
      { name: 'Warm new growth', color: rgba(young), texture: 0 },
    ],
    textures: await sharedTextures(),
    bake: { rays: 24, far: 0.055, strength: 0.23 },
  };
}
