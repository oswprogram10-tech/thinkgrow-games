// 바위: twelve catalog silhouettes, one small, opaque, matte stone family.
// Geometry is rounded at the silhouette, with broad mineral planes rather than tiny polygons.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const mul = (a, k) => a.map(v => v * k);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function mesh(material, decal = false) {
  return { material, positions: [], normals: [], uvs: [], indices: [], ...(decal ? { decal: true } : {}) };
}
function vertex(part, p, n, uv) {
  const index = part.positions.length / 3;
  part.positions.push(...p); part.normals.push(...n); part.uvs.push(...uv);
  return index;
}
function finish(part) {
  if (!part.positions.length) return;
  part.box = bounds(part.positions);
  allParts().push(part);
}

// Exactly the same three 128px RGB images are embedded in every family member.
// Neutral mineral images preserve each stone's tint instead of turning them all tan.
let sharedTextures;
function stoneTextures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const cloud = fbm(u, v, 4, 941, 3), grain = noise(u, v, 96, 942);
      let c = mul(PALETTE.white, 0.94 + cloud * 0.055);
      if (grain > 0.76) c = mix(c, PALETTE.charcoal, clamp((grain - 0.76) * 3.1));
      if (grain < 0.16) c = mix(c, PALETTE.white, 0.50);
      return c;
    }, { quality: 87 }),
    texture(128, (u, v) => {
      const warp = (noise(u, v, 4, 944) - 0.5) * 0.04;
      const stratum = Math.sin((v + warp) * TAU * 10);
      const seam = Math.pow(0.5 + 0.5 * stratum, 13);
      return mul(PALETTE.white, 0.96 - seam * 0.18 + (fbm(u, v, 8, 945, 2) - 0.5) * 0.035);
    }, { quality: 87 }),
    texture(128, (u, v) => {
      const patches = fbm(u, v, 5, 946, 3), tips = noise(u, v, 64, 947);
      // Saturated natural moss from shaded sage and butter; never pale mint.
      const green = PALETTE.sage.map((v, i) => v * [0.54, 0.75, 0.31][i]);
      return mix(mul(green, 0.88 + patches * 0.19), PALETTE.butter, tips > 0.82 ? 0.09 : 0);
    }, { quality: 87 }),
  ]);
}

const DOME = [[0, 0.62], [0.035, 0.80], [0.11, 0.94], [0.24, 0.99], [0.40, 1], [0.54, 0.98], [0.67, 0.91], [0.78, 0.77], [0.88, 0.58], [0.97, 0.20], [1, 0.055]];
const BLOCK = [[0, 0.76], [0.055, 0.92], [0.19, 1], [0.58, 0.97], [0.80, 0.82], [0.95, 0.53], [1, 0.28]];
const PLATE = [[0, 0.73], [0.13, 0.94], [0.34, 1], [0.65, 0.97], [0.88, 0.83], [1, 0.54]];
const COLUMN = [[0, 0.74], [0.045, 0.92], [0.15, 1], [0.57, 0.98], [0.86, 0.72], [0.975, 0.60], [1, 0.51]];
const MOSS_DOME = [[0, 0.62], [0.035, 0.80], [0.11, 0.94], [0.19, 0.98], [0.27, 1], [0.35, 1], [0.43, 0.99], [0.51, 0.98], [0.59, 0.96], [0.67, 0.91], [0.74, 0.85], [0.81, 0.70], [0.88, 0.58], [0.94, 0.36], [0.98, 0.17], [1, 0.055]];

// A sampled, asymmetric loft. Surface details use the *same triangles* as the body,
// preventing floating veins and avoiding transparent decals entirely.
function rock({ material = 0, topMaterial = material, profile = DOME, cx = 0, cy = 0, cz = 0,
  w = 1, h = 1, d = 1, seed = 1, segments = 20, rough = 0.055, facet = 0.06,
  polygon = 0, lean = 0, turn = 0, materialAt = null, pits = [] } = {}) {
  const phase = random(seed)() * TAU;
  const count = profile.length;
  const angleDelta = TAU / segments;
  function raw(t, a) {
    t = clamp(t);
    let j = 0;
    while (j < count - 2 && t > profile[j + 1][0]) j++;
    const t0 = profile[j][0], t1 = profile[j + 1][0];
    const f = clamp((t - t0) / (t1 - t0));
    const radius = profile[j][1] + (profile[j + 1][1] - profile[j][1]) * f;
    let shape = 1 + rough * (0.68 * Math.sin(3 * a + phase) + 0.4 * Math.cos(5 * a - phase) + 0.2 * Math.sin(2 * a + t * 3));
    if (polygon) {
      const aa = ((a + Math.PI / polygon) % (TAU / polygon) + TAU / polygon) % (TAU / polygon) - Math.PI / polygon;
      shape *= 0.12 + 0.88 * Math.cos(Math.PI / polygon) / Math.cos(aa);
    }
    for (const pit of pits) {
      const da = Math.atan2(Math.sin(a - pit.a), Math.cos(a - pit.a));
      shape -= pit.depth * Math.exp(-2 * ((da / pit.ra) ** 2 + ((t - pit.t) / pit.rt) ** 2));
    }
    const xx = w * 0.5 * (Math.cos(a) * radius * shape + lean * t);
    const zz = d * 0.5 * (Math.sin(a) * radius * shape + rough * 0.5 * Math.sin(phase) * t);
    const yy = h * (t + rough * Math.sin(Math.PI * t) * (0.45 * Math.sin(a + phase) + 0.2 * Math.cos(3 * a)));
    return [cx + xx * Math.cos(turn) + zz * Math.sin(turn), cy + yy, cz - xx * Math.sin(turn) + zz * Math.cos(turn)];
  }
  function rawNormal(t, a) {
    return norm(cross(sub(raw(t + 0.0001, a), raw(t - 0.0001, a)), sub(raw(t, a + 0.0001), raw(t, a - 0.0001))));
  }
  const grid = profile.map(([t]) => Array.from({ length: segments }, (_, i) => {
    const a = i * angleDelta + 0.013;
    return { p: raw(t, a), n: rawNormal(t, a) };
  }));
  const parts = new Map();
  function partFor(mat) {
    if (!parts.has(mat)) parts.set(mat, mesh(mat));
    return parts.get(mat);
  }
  for (let j = 0; j < count - 1; j++) for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    const q = [grid[j][i], grid[j + 1][i], grid[j + 1][next], grid[j][next]];
    const faceN = norm(cross(sub(q[1].p, q[0].p), sub(q[3].p, q[0].p)));
    const t = (profile[j][0] + profile[j + 1][0]) / 2, a = (i + 0.5) * angleDelta;
    const mat = materialAt ? materialAt(t, a, faceN) : faceN[1] > 0.68 ? topMaterial : material;
    const p = partFor(mat), base = p.positions.length / 3;
    q.forEach((v, k) => {
      const uv = Math.abs(faceN[1]) > 0.70 ? [v.p[0] * 1.1, v.p[2] * 1.1] : [(i + (k > 1 ? 1 : 0)) / segments * 2, v.p[1] * 1.7];
      vertex(p, v.p, norm(mix(v.n, faceN, facet)), uv);
    });
    p.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (const j of [0, count - 1]) {
    const ring = grid[j], up = j > 0;
    const center = mul(ring.reduce((sum, v) => add(sum, v.p), [0, 0, 0]), 1 / segments);
    const n = [0, up ? 1 : -1, 0], t = up ? 1 : 0;
    const mat = materialAt ? materialAt(t, 0, n) : up ? topMaterial : material;
    const p = partFor(mat), base = vertex(p, center, n, [center[0], center[2]]);
    for (const v of ring) vertex(p, v.p, norm(mix(v.n, n, 0.3)), [v.p[0], v.p[2]]);
    for (let i = 0; i < segments; i++) {
      const a = base + 1 + i, b = base + 1 + (i + 1) % segments;
      p.indices.push(...(up ? [base, b, a] : [base, a, b]));
    }
  }
  for (const p of parts.values()) finish(p);
  return {
    sample(t, angle, lift = 0) {
      t = clamp(t, 0.00001, 0.99999);
      const a = ((angle - 0.013) % TAU + TAU) % TAU;
      const i = Math.floor(a / angleDelta), af = a / angleDelta - i, ni = (i + 1) % segments;
      let j = 0;
      while (j < count - 2 && t > profile[j + 1][0]) j++;
      const f = (t - profile[j][0]) / (profile[j + 1][0] - profile[j][0]);
      const q = f >= af ? [grid[j][i], grid[j + 1][i], grid[j + 1][ni]] : [grid[j][i], grid[j + 1][ni], grid[j][ni]];
      const weights = f >= af ? [1 - f, f - af, af] : [1 - af, f, af - f];
      const p = q.reduce((sum, v, k) => add(sum, mul(v.p, weights[k])), [0, 0, 0]);
      const n = norm(q.reduce((sum, v, k) => add(sum, mul(v.n, weights[k])), [0, 0, 0]));
      return { p: add(p, mul(n, lift)), n };
    },
  };
}

function ribbon(surface, path, width, material, lift = 0.0023) {
  const part = mesh(material, true);
  const samples = path.map(([t, a]) => surface.sample(t, a, lift));
  samples.forEach(({ p, n }, i) => {
    const tangent = norm(sub(samples[Math.min(i + 1, samples.length - 1)].p, samples[Math.max(0, i - 1)].p));
    const side = norm(cross(n, tangent));
    const taper = 0.35 + 0.65 * Math.sin(Math.PI * (i + 0.6) / (samples.length + 0.2));
    vertex(part, add(p, mul(side, -width * taper / 2)), n, [0, i / 10]);
    vertex(part, add(p, mul(side, width * taper / 2)), n, [1, i / 10]);
    if (i) {
      const b = i * 2;
      part.indices.push(b - 2, b - 1, b + 1, b - 2, b + 1, b);
    }
  });
  // Orient against the sampled surface normal (a path may go either direction).
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), p = ids.map(v => part.positions.slice(v * 3, v * 3 + 3));
    const nn = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    const n = part.normals.slice(ids[0] * 3, ids[0] * 3 + 3);
    if (nn.reduce((s, v, k) => s + v * n[k], 0) < 0) [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  finish(part);
}
function patch(surface, t, a, rt, ra, material, phase, segments = 10) {
  const part = mesh(material, true), center = surface.sample(t, a, 0.0026);
  vertex(part, center.p, center.n, [0.5, 0.5]);
  for (let i = 0; i < segments; i++) {
    const ang = i / segments * TAU, edge = 1 + 0.15 * Math.sin(ang * 3 + phase);
    const sample = surface.sample(t + Math.sin(ang) * rt * edge, a + Math.cos(ang) * ra * edge, 0.0026);
    vertex(part, sample.p, sample.n, [0.5 + Math.cos(ang) * 0.5, 0.5 + Math.sin(ang) * 0.5]);
  }
  for (let i = 0; i < segments; i++) part.indices.push(0, 1 + (i + 1) % segments, 1 + i);
  finish(part);
}
// Conforming concentric rings give moss curved, irregular edges and a tiny cushion.
// These are opaque green surfaces, never square material cells or alpha decals.
function mossPatch(surface, { t, a, rt, ra }, material, phase) {
  const part = mesh(material, true), segments = 20, radii = [0.34, 0.68, 1];
  const center = surface.sample(t, a, 0.011);
  vertex(part, center.p, center.n, [0.5, 0.5]);
  for (const radius of radii) for (let i = 0; i < segments; i++) {
    const angle = i / segments * TAU;
    const edge = 1 + 0.11 * Math.sin(angle * 3 + phase) + 0.07 * Math.cos(angle * 5 - phase);
    const r = radius * edge;
    const sample = surface.sample(t + Math.sin(angle) * rt * r, a + Math.cos(angle) * ra * r,
      0.0028 + 0.0082 * (1 - radius * radius));
    vertex(part, sample.p, sample.n, [0.5 + Math.cos(angle) * radius * 0.5, 0.5 + Math.sin(angle) * radius * 0.5]);
  }
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    part.indices.push(0, 1 + next, 1 + i);
    for (let ring = 0; ring < radii.length - 1; ring++) {
      const lo = 1 + ring * segments, hi = lo + segments;
      part.indices.push(lo + i, lo + next, hi + next, lo + i, hi + next, hi + i);
    }
  }
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), p = ids.map(v => part.positions.slice(v * 3, v * 3 + 3));
    const n = part.normals.slice(ids[0] * 3, ids[0] * 3 + 3);
    if (cross(sub(p[1], p[0]), sub(p[2], p[0])).reduce((s, v, k) => s + v * n[k], 0) < 0) {
      [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
    }
  }
  finish(part);
}
function smallFracture(surface, rand, material, { t = 0.4, a = 1, span = 0.65, width = 0.005 } = {}) {
  const path = Array.from({ length: 12 }, (_, i) => [t + Math.sin(i * 0.6) * 0.014 + i * 0.001,
    a + (i / 11 - 0.5) * span]);
  ribbon(surface, path, width, material);
  if (rand() > 0.35) ribbon(surface, [[t + 0.005, a], [t - 0.045, a + 0.04], [t - 0.075, a + 0.10]], width * 0.65, material);
}
function fit(row, firstPart) {
  const parts = allParts().slice(firstPart);
  const boxes = parts.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const kind = Number(row.short.match(/rock-(\d+)/)?.[1]);
  if (!kind || kind > 12) throw Error(`Unknown rock: ${row.short}`);
  const firstPart = allParts().length;
  const seed = hash(`${row.name}:${row.short}`), rand = random(seed);
  const base = [null,
    mix(PALETTE.steel, PALETTE.warmGrey, 0.08),
    mix(PALETTE.charcoal, PALETTE.navy, 0.28),
    mix(PALETTE.sand, PALETTE.brass, 0.12),
    mix(PALETTE.cream, PALETTE.butter, 0.08),
    mix(PALETTE.steel, PALETTE.navy, 0.38),
    mix(PALETTE.charcoal, PALETTE.navy, 0.32),
    mix(PALETTE.steel, PALETTE.sage, 0.15),
    mix(PALETTE.cream, PALETTE.sand, 0.15),
    mix(PALETTE.steel, PALETTE.warmGrey, 0.20),
    mix(PALETTE.warmGrey, PALETTE.steel, 0.40),
    mix(PALETTE.sand, PALETTE.brass, 0.16),
    mix(PALETTE.sand, PALETTE.clay, 0.12),
  ][kind];
  const tint = (color, amount = 1) => [...color.map(v => clamp(v / 255 * amount)), 1];
  const materials = [
    { name: `${row.name} · mineral grain`, texture: 0, color: tint(base, 0.98) },
    { name: 'Sedimentary laminae', texture: 1, color: tint(base, 0.94) },
    { name: 'Worn mineral edge', texture: 0, color: tint(mix(base, PALETTE.ivory, 0.10), 1.02) },
    { name: 'Soft mineral fissure', texture: 0, color: tint(base, 0.64) },
    { name: 'Opaque quartz', texture: 0, color: tint(PALETTE.ivory, 0.98) },
    { name: 'Living olive moss', texture: 2, color: tint(PALETTE.white, 0.98) },
    { name: 'Moss cushion tips', texture: 2, color: tint(PALETTE.butter, 1.02) },
    { name: 'Milky quartz vein · opaque', color: tint(PALETTE.white, 0.98) },
  ];
  const options = { w: row.w, d: row.d, h: row.h, seed };

  if ([3, 5, 11].includes(kind)) {
    const slate = kind === 5;
    const layers = slate ? [
      [-0.025, 0, 0.015, 0.99, 0.29, 0.94], [0.025, 0.20, -0.02, 0.94, 0.31, 1],
      [-0.035, 0.43, 0.01, 0.97, 0.31, 0.96], [0.005, 0.66, -0.015, 0.91, 0.34, 0.90],
    ] : kind === 11 ? [
      [-0.055, 0, 0.035, 0.85, 0.38, 0.90], [0.025, 0.27, -0.015, 0.95, 0.35, 0.97],
      [0.01, 0.53, -0.035, 1, 0.47, 1],
    ] : [
      [0.005, 0, 0.015, 0.98, 0.38, 1], [-0.025, 0.27, -0.015, 1, 0.38, 0.97],
      [0.015, 0.56, 0, 0.89, 0.44, 0.91],
    ];
    layers.forEach(([cx, cy, cz, w, h, d], i) => {
      const s = rock({ ...options, profile: PLATE, cx: cx * row.w, cy: cy * row.h, cz: cz * row.d,
        w: w * row.w, h: h * row.h, d: d * row.d, segments: 18, rough: slate ? 0.055 : 0.08,
        facet: slate ? 0.13 : 0.04, material: i % 2 ? 1 : 0, topMaterial: 2, seed: seed + i * 173,
        turn: (rand() - 0.5) * 0.10,
      });
      smallFracture(s, rand, 3, { t: 0.47, a: 0.9 + i * 0.24, span: 1.6, width: slate ? 0.0035 : 0.0045 });
      if (!slate) ribbon(s, Array.from({ length: 17 }, (_, k) => [0.68 + Math.sin(k * 0.45) * 0.018, k / 16 * 3.7]), 0.007, 2);
    });
  } else if (kind === 6) {
    const columns = [
      [-0.26, 0.15, 0.42, 0.77, 0.43], [0.22, 0.18, 0.43, 0.86, 0.45],
      [-0.005, -0.19, 0.46, 1, 0.48], [-0.24, -0.20, 0.35, 0.64, 0.39],
      [0.02, 0.33, 0.39, 0.70, 0.39],
    ];
    columns.forEach(([x, z, w, h, d], i) => {
      const s = rock({ ...options, cx: x * row.w, cz: z * row.d, w: w * row.w, h: h * row.h, d: d * row.d,
        profile: COLUMN, segments: 12, polygon: 6, facet: 0.86, rough: 0.018, seed: seed + i * 307,
        material: i % 3 === 1 ? 2 : 0, topMaterial: 2, lean: (rand() - 0.5) * 0.035,
      });
      smallFracture(s, rand, 3, { t: 0.43 + rand() * 0.16, a: 0.8, span: 2.3, width: 0.005 });
    });
  } else if (kind === 10) {
    const left = rock({ ...options, cx: -row.w * 0.235, cz: -row.d * 0.09, w: row.w * 0.54, d: row.d * 0.87,
      h: row.h, profile: BLOCK, segments: 16, rough: 0.047, lean: 0.07, facet: 0.10 });
    const right = rock({ ...options, cx: row.w * 0.235, cz: row.d * 0.08, w: row.w * 0.51, d: row.d * 0.90,
      h: row.h * 0.89, profile: BLOCK, segments: 16, rough: 0.04, lean: -0.07, facet: 0.10, seed: seed + 811, material: 2 });
    smallFracture(left, rand, 3, { t: 0.58, a: 0.9, span: 0.8 });
    smallFracture(right, rand, 3, { t: 0.35, a: 1.1, span: 0.8 });
  } else {
    const pits = kind === 12 ? [
      { t: 0.52, a: 0.45, rt: 0.14, ra: 0.18, depth: 0.11 },
      { t: 0.37, a: 1.05, rt: 0.10, ra: 0.16, depth: 0.08 },
      { t: 0.72, a: 1.60, rt: 0.11, ra: 0.20, depth: 0.09 },
      { t: 0.50, a: 3.80, rt: 0.14, ra: 0.20, depth: 0.10 },
      { t: 0.32, a: 4.70, rt: 0.10, ra: 0.17, depth: 0.075 },
    ] : [];
    const mossSpots = kind === 9 ? Array.from({ length: 14 }, (_, i) => ({
      t: i < 8 ? 0.65 + rand() * 0.13 : 0.36 + rand() * 0.20,
      a: (i < 8 ? i / 8 : (i - 8 + 0.45) / 6) * TAU,
      rt: 0.12 + rand() * 0.08, ra: 0.46 + rand() * 0.22,
    })) : [];
    const river = kind === 7;
    const s = rock({ ...options, profile: kind === 2 ? BLOCK : [9, 12].includes(kind) ? MOSS_DOME : DOME,
      segments: kind === 12 ? 24 : kind === 2 ? 12 : kind === 9 ? 24 : 20,
      rough: river ? 0.025 : kind === 2 ? 0.065 : 0.065,
      facet: river ? 0.025 : kind === 2 ? 0.72 : kind === 8 ? 0.18 : 0.08,
      polygon: kind === 2 ? 5 : 0, lean: river ? 0.11 : -0.045,
      pits,
    });
    if (kind === 8) {
      const path = Array.from({ length: 24 }, (_, i) => {
        const t = 0.16 + i / 23 * 0.79;
        return [t, 0.66 + 0.44 * (t - 0.5) + 0.035 * Math.sin(i * 0.9)];
      });
      ribbon(s, path, 0.072, 2, 0.0025);
      ribbon(s, path, 0.046, 7, 0.0040);
      ribbon(s, [[0.52, 0.67], [0.58, 0.79], [0.65, 0.94], [0.73, 1.10]], 0.018, 7, 0.003);
      ribbon(s, Array.from({ length: 18 }, (_, i) => [0.20 + i / 17 * 0.65, 3.8 + i * 0.018]), 0.030, 7);
    } else if (kind === 9) {
      for (const [i, spot] of mossSpots.entries()) mossPatch(s, spot, i % 4 === 0 ? 6 : 5, rand() * TAU);
      smallFracture(s, rand, 3, { t: 0.42, a: 2.3, span: 0.72, width: 0.0035 });
    } else if (kind === 12) {
      for (const pit of pits) patch(s, pit.t, pit.a, pit.rt * 0.30, pit.ra * 0.38, 3, rand() * TAU);
      for (let i = 0; i < 9; i++) patch(s, 0.26 + rand() * 0.51, rand() * TAU, 0.010, 0.024, 2, rand() * TAU, 7);
      smallFracture(s, rand, 3, { t: 0.24, a: 1.1, span: 1.8, width: 0.004 });
    } else {
      smallFracture(s, rand, 3, { t: river ? 0.34 : 0.47, a: 0.8, span: river ? 1.15 : 0.75, width: river ? 0.0035 : 0.0045 });
      smallFracture(s, rand, 3, { t: 0.61, a: 3.7, span: 0.65, width: 0.0035 });
      const grains = kind === 1 ? 18 : kind === 4 ? 10 : 8;
      for (let i = 0; i < grains; i++) patch(s, 0.21 + rand() * 0.66, rand() * TAU,
        0.006 + rand() * 0.008, 0.012 + rand() * 0.016, kind === 1 && i % 3 === 0 ? 3 : i % 4 ? 2 : 4, rand() * TAU, 6);
    }
  }
  fit(row, firstPart);
  return { materials, textures: await stoneTextures(), bake: { far: 0.16, strength: 0.28 } };
}
