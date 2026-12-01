// East Asian firs: one generator for five species and their two catalog growth forms.
// All foliage is closed, opaque geometry. Three small material textures are shared by the family.
import { allParts } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const rgb = (a) => `rgb(${a.map(Math.round).join(',')})`;
const factor = (a, k = 1) => [...shade(a, k).map((v) => v / 255), 1];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function hash(text) { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
function random(seed) { let n = seed; return () => { n += 0x6d2b79f5; let t = Math.imul(n ^ n >>> 15, n | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SPECIES = {
  holophylla: {
    label: '전나무', tiers: 7, arms: 5, turn: 0.48, taper: 1.02, fan: 0.23, thickness: 0.115,
    green: shade(PALETTE.teal, [0.70, 1.00, 0.65]), cone: shade(WOODS.oak.base, 0.90), cones: 3,
    needle: 1.12, lean: 0.010, rise: 0.022,
  },
  nephrolepis: {
    label: '분비나무', tiers: 7, arms: 5, turn: 0.67, taper: 1.13, fan: 0.255, thickness: 0.125,
    green: shade(PALETTE.teal, [0.80, 0.94, 0.84]), cone: shade(PALETTE.lilac, [0.52, 0.40, 1.00]), cones: 4,
    needle: 0.95, lean: 0.016, rise: 0.030,
  },
  koreana: {
    label: '구상나무', tiers: 6, arms: 6, turn: 0.81, taper: 0.88, fan: 0.285, thickness: 0.135,
    green: shade(PALETTE.sage, [0.47, 0.89, 0.63]), cone: shade(PALETTE.lilac, [0.52, 0.40, 1.10]), cones: 7,
    needle: 0.84, lean: 0.008, rise: 0.040,
  },
  firma: {
    label: '일본전나무', tiers: 7, arms: 5, turn: 0.38, taper: 0.80, fan: 0.30, thickness: 0.145,
    green: shade(PALETTE.sage, [0.65, 1.00, 0.54]), cone: shade(PALETTE.brass, [0.91, 0.95, 0.77]), cones: 3,
    needle: 1.20, lean: 0.018, rise: 0.016,
  },
  sachalinensis: {
    label: '사할린전나무', tiers: 8, arms: 4, turn: 0.93, taper: 1.10, fan: 0.23, thickness: 0.110,
    green: shade(PALETTE.teal, [0.68, 0.88, 0.76]), cone: shade(WOODS.oak.base, [0.90, 0.90, 0.82]), cones: 4,
    needle: 1.18, lean: 0.013, rise: 0.032,
  },
};

function add(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices };
  updateBox(part);
  allParts().push(part);
  return part;
}
function updateBox(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

// A smooth, slightly scalloped needle cushion: only 26 points for the usual eight-sided form.
// The broad opaque upper surface carries paired needle strokes instead of alpha-cutout cards.
function cushion(material, center, radii, angle, { segments = 8, rings = 3, tilt = 0, phase = 0 } = {}) {
  const P = [], N = [], U = [], I = [], ca = Math.cos(angle), sa = Math.sin(angle);
  const put = (x, y, z, nx, ny, nz) => {
    P.push(center[0] + ca * x - sa * z, center[1] + y + x * tilt, center[2] + sa * x + ca * z);
    const n = unit([nx - tilt * ny, ny, nz]);
    N.push(ca * n[0] - sa * n[2], n[1], sa * n[0] + ca * n[2]);
    U.push(0.5 + x / (2 * radii[0]), 0.5 + z / (2 * radii[2]));
  };
  put(0, -radii[1], 0, 0, -1, 0);
  for (let r = 1; r <= rings; r++) {
    const latitude = -Math.PI / 2 + Math.PI * r / (rings + 1), sy = Math.sin(latitude), rr = Math.cos(latitude);
    for (let s = 0; s < segments; s++) {
      const a = TAU * s / segments, co = Math.cos(a), sn = Math.sin(a);
      const scallop = 1 + 0.080 * Math.cos(4 * a + phase * 0.25) * rr;
      put(radii[0] * rr * co * scallop, radii[1] * sy, radii[2] * rr * sn * scallop,
        rr * co / radii[0], sy / radii[1], rr * sn / radii[2]);
    }
  }
  const top = P.length / 3; put(0, radii[1], 0, 0, 1, 0);
  for (let s = 0; s < segments; s++) {
    const next = (s + 1) % segments;
    I.push(0, 1 + s, 1 + next);
    for (let r = 0; r < rings - 1; r++) {
      const a = 1 + r * segments + s, b = 1 + r * segments + next, c = a + segments, d = b + segments;
      I.push(a, c, b, b, c, d);
    }
    I.push(1 + (rings - 1) * segments + s, top, 1 + (rings - 1) * segments + next);
  }
  return add(material, P, N, U, I);
}

// Tapered curved branches, trunk flare and root fingers, with cylindrical bark UVs.
function stem(material, points, radii, segments = 6) {
  const P = [], N = [], U = [], I = [];
  let length = 0;
  for (let r = 0; r < points.length; r++) {
    if (r) length += Math.hypot(...points[r].map((v, k) => v - points[r - 1][k]));
    const prev = points[Math.max(0, r - 1)], next = points[Math.min(points.length - 1, r + 1)];
    const tangent = unit(next.map((v, k) => v - prev[k]));
    const side = unit(cross(Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], tangent));
    const up = unit(cross(tangent, side));
    for (let s = 0; s < segments; s++) {
      const a = TAU * s / segments, normal = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a));
      P.push(...points[r].map((v, k) => Math.max(k === 1 ? 0 : -Infinity, v + normal[k] * radii[r])));
      N.push(...normal); U.push(s / segments, length / 0.65);
    }
    if (r) for (let s = 0; s < segments; s++) {
      const nextS = (s + 1) % segments, a = (r - 1) * segments + s, b = (r - 1) * segments + nextS;
      const c = r * segments + s, d = r * segments + nextS;
      I.push(a, b, c, b, d, c);
    }
  }
  for (const end of [0, points.length - 1]) {
    const index = P.length / 3;
    P.push(...points[end]); N.push(0, end ? 1 : -1, 0); U.push(0.5, 0.5);
    for (let s = 0; s < segments; s++) {
      const a = end * segments + s, b = end * segments + (s + 1) % segments;
      I.push(...(end ? [index, a, b] : [index, b, a]));
    }
  }
  return add(material, P, N, U, I);
}

function cone(center, radius, height, rotation) {
  const P = [], N = [], U = [], I = [], segments = 8;
  const profile = [[0, 0.28], [0.13, 0.82], [0.33, 1], [0.58, 0.96], [0.80, 0.76], [0.96, 0.34], [1, 0.05]];
  for (let r = 0; r < profile.length; r++) {
    const [y, width] = profile[r];
    for (let s = 0; s <= segments; s++) {
      const a = TAU * s / segments + rotation, co = Math.cos(a), sn = Math.sin(a);
      P.push(center[0] + co * radius * width, center[1] + y * height, center[2] + sn * radius * width);
      const normal = unit([co, r === 0 ? -0.7 : r > 4 ? 0.7 : 0.08, sn]); N.push(...normal); U.push(s / segments, 1 - y);
      if (r && s < segments) { const b = (r - 1) * (segments + 1) + s, t = r * (segments + 1) + s; I.push(b, t, b + 1, b + 1, t, t + 1); }
    }
  }
  return add(5, P, N, U, I);
}

// Six-point rounded needle spindles; these small solid silhouettes remain visible without alpha.
function needle(material, from, to, width) {
  const axis = unit(to.map((v, k) => v - from[k]));
  const side = unit(cross(Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], axis));
  const up = unit(cross(axis, side)), P = [...from], N = axis.map((v) => -v), U = [0, 0.5];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, normal = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a));
    P.push(...from.map((v, k) => v * 0.58 + to[k] * 0.42 + normal[k] * width));
    N.push(...normal); U.push(0.42, i / 4);
  }
  P.push(...to); N.push(...axis); U.push(1, 0.5);
  const I = [];
  for (let i = 0; i < 4; i++) { const a = 1 + i, b = 1 + (i + 1) % 4; I.push(0, b, a, a, b, 5); }
  return add(material, P, N, U, I);
}

function needleBrush(center, angle, length, fan, material = 3) {
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const at = (x, y, z) => [center[0] + ca * x - sa * z, center[1] + y, center[2] + sa * x + ca * z];
  for (let pair = 0; pair < 3; pair++) for (const sign of [-1, 1]) {
    needle(pair === 1 ? material : 0, at(length * (0.10 + pair * 0.18), 0, 0),
      at(length * (0.40 + pair * 0.22), length * 0.20, sign * fan * (1 - pair * 0.17)), length * 0.052);
  }
}

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const leafBase = PALETTE.sage, leafDark = shade(leafBase, 0.79), leafLight = mix(leafBase, PALETTE.butter, 0.24);
  let needles = '';
  for (let x = 16; x < 253; x += 11) {
    const reach = 35 + 35 * Math.sin(Math.PI * x / 270), backwards = 18 + 6 * Math.cos(x * 0.24);
    for (const sign of [-1, 1]) {
      needles += `<path d="M${x} 128 Q${x - 8} ${128 + sign * reach * 0.6} ${x - backwards} ${128 + sign * reach}" fill="none" stroke="${rgb(leafDark)}" stroke-width="2.2" stroke-linecap="round"/>`;
      needles += `<path d="M${x + 2} 128 Q${x - 6} ${128 + sign * reach * 0.6} ${x - backwards + 2} ${128 + sign * reach}" fill="none" stroke="${rgb(leafLight)}" stroke-width="1.7" stroke-linecap="round"/>`;
    }
  }
  let bark = '', scales = '';
  for (let i = 0; i < 16; i++) {
    const x = i * 8 + 2;
    bark += `<path d="M${x} -4 Q${x - 3} 28 ${x + 1} 49 T${x - 1} 98 L${x} 132" fill="none" stroke="${rgb(shade(WOODS.walnut.base, 0.72))}" stroke-width="1.5"/>`;
    if (i % 3 === 0) bark += `<ellipse cx="${x + 3}" cy="${20 + (i * 17) % 89}" rx="3.4" ry="1.8" fill="${rgb(shade(WOODS.oak.base, 0.85))}"/>`;
  }
  for (let y = -8; y < 140; y += 16) for (let x = -10; x < 140; x += 24) {
    const sx = x + ((y + 8) / 16 % 2) * 12;
    scales += `<path d="M${sx} ${y} Q${sx + 12} ${y + 14} ${sx + 24} ${y}" fill="none" stroke="${rgb(shade(PALETTE.sand, 0.68))}" stroke-width="2"/>`;
    scales += `<path d="M${sx + 3} ${y + 1} Q${sx + 12} ${y + 10} ${sx + 21} ${y + 1}" fill="none" stroke="${rgb(mix(PALETTE.sand, PALETTE.butter, 0.35))}" stroke-width="1.2"/>`;
  }
  sharedTextures = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${rgb(leafBase)}"/>${needles}<path d="M0 128 Q128 125 256 128" fill="none" stroke="${rgb(shade(leafBase, 0.87))}" stroke-width="2"/></svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(WOODS.walnut.base)}"/>${bark}</svg>`, 128, 128),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(PALETTE.sand)}"/>${scales}</svg>`, 128, 128),
  ];
  return sharedTextures;
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const scales = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(scales.map((s, k) => p.normals[i + k] / s));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - center[k]) * scales[k]; p.normals[i + k] = n[k]; }
    }
    updateBox(p);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find((key) => row.short.includes(`abies-${key}-`))
    || Object.keys(SPECIES).find((key) => row.name.split(' · ')[0] === SPECIES[key].label);
  if (!key) throw new Error(`Unknown nat101 fir: ${row.name} (${row.short})`);
  const p = SPECIES[key], expanded = /성장|확장/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(hash(`nat101:${key}:${expanded ? 'expanded' : 'basic'}`));
  const start = allParts().length, H = row.h / (Math.max(row.w, row.d) / 2), spin = rng() * TAU;
  const tiers = p.tiers + (expanded ? 1 : 0), candidates = [];
  const trunk = (t) => [Math.sin(t * 2.8) * p.lean, t * H, Math.sin(t * 4.5 + spin) * p.lean * t];
  stem(4, [0, 0.025, 0.12, 0.36, 0.65, 0.88, 0.985].map(trunk), [0.070, 0.052, 0.036, 0.027, 0.019, 0.010, 0.003], 8);
  // The original root flare is retained, with no ground plate or planting mat.
  for (let i = 0; i < 5; i++) {
    const a = spin + i * TAU / 5 + rng() * 0.3, r = 0.13 + rng() * 0.04;
    stem(4, [[0, 0.10, 0], [Math.cos(a) * r * 0.5, 0.034, Math.sin(a) * r * 0.5], [Math.cos(a) * r, 0.006, Math.sin(a) * r]], [0.030, 0.021, 0.006], 5);
  }
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1), height = 0.155 + 0.72 * t;
    const origin = trunk(height), envelope = 0.96 * Math.pow(1 - 0.86 * t, p.taper);
    const arms = p.arms + (expanded && tier < 2 ? 1 : 0) + (key === 'sachalinensis' && tier % 2 === 0 ? 1 : 0);
    const phase = spin + tier * p.turn + (rng() - 0.5) * 0.17;
    for (let arm = 0; arm < arms; arm++) {
      const a = phase + arm * TAU / arms + (rng() - 0.5) * 0.15;
      const ca = Math.cos(a), sa = Math.sin(a), reach = envelope * (0.90 + rng() * 0.17);
      const y = origin[1] + (rng() - 0.5) * H * 0.018;
      const at = (r, side = 0, lift = 0) => [origin[0] + ca * r - sa * side, y + lift, origin[2] + sa * r + ca * side];
      const rise = H * p.rise * (0.5 + t * 0.5), droop = H * 0.016 * (1 - t);
      stem(4, [at(0), at(reach * 0.48, 0, -droop), at(reach * 0.93, 0, rise)], [0.015 * (1 - 0.6 * t), 0.010, 0.0035], 5);
      const mat = rng() < 0.20 ? 1 : rng() < 0.20 ? 2 : 0;
      const thick = p.thickness * (0.52 + 0.48 * (1 - t)), fan = reach * p.fan;
      cushion(mat, at(reach * 0.66, 0, rise * 0.36), [reach * 0.39, thick, fan * 0.86], a,
        { tilt: rise / Math.max(reach, 0.1), phase: rng() * TAU });
      for (const side of [-1, 1]) {
        cushion(side < 0 ? mat : (arm + tier) % 4 === 0 ? 1 : 0,
          at(reach * (side < 0 ? 0.48 : 0.70), side * fan * 0.62, rise * 0.22 + thick * 0.12),
          [reach * 0.235 * p.needle, thick * 0.85, fan * 0.76], a + side * 0.65,
          { phase: rng() * TAU, tilt: rise / Math.max(reach, 0.1) });
      }
      if ((tier + arm) % 2 === 0) needleBrush(at(reach * 0.88, 0, rise + thick * 0.50), a,
        Math.max(0.065, reach * 0.22), Math.max(0.035, fan * 0.47));
      if (t > 0.40 && t < 0.90) candidates.push({ at: at(reach * (0.63 + rng() * 0.12), 0, rise * 0.42 + thick * 0.90), order: rng() });
    }
  }
  // A leafy terminal leader avoids leaving the very top as a bare trunk spike.
  for (let i = 0; i < 3; i++) {
    const a = spin + i * 2.39996, cy = H * (0.915 + i * 0.026), c = trunk(cy / H);
    c[0] += Math.cos(a) * 0.018; c[2] += Math.sin(a) * 0.018;
    cushion(i % 2 ? 0 : 3, c, [0.058 - i * 0.009, 0.062 - i * 0.008, 0.037 - i * 0.005], a,
      { segments: 6, rings: 2, tilt: 0.42 });
    needleBrush(c, a, 0.105 - i * 0.012, 0.050 - i * 0.006, i % 2 ? 0 : 3);
  }
  cushion(6, trunk(0.985), [0.016, H * 0.015, 0.016], spin, { segments: 6, rings: 2 });
  candidates.sort((a, b) => a.order - b.order);
  for (const [i, c] of candidates.slice(0, p.cones + (expanded ? 1 : 0)).entries()) {
    cone(c.at, key === 'koreana' ? 0.050 : 0.038, key === 'koreana' ? 0.19 : 0.16, i * 0.51);
  }
  fit(allParts().slice(start), row);
  return {
    materials: [
      { name: `${p.label} · mature needles`, texture: 0, color: factor(p.green) },
      { name: `${p.label} · sunny needle fans`, texture: 0, color: factor(p.green, 1.09) },
      { name: `${p.label} · inner needle fans`, texture: 0, color: factor(p.green, 0.90) },
      { name: `${p.label} · new shoots`, texture: 0, color: factor(mix(p.green, PALETTE.sage, 0.22)) },
      { name: 'Fir bark · fissures and resin blisters', texture: 1 },
      { name: `${p.label} · upright scaled cones`, texture: 2, color: factor(p.cone) },
      { name: 'Fir terminal bud', color: factor(shade(WOODS.oak.base, 0.84)) },
    ],
    textures: await textures(),
    bake: { rays: 32, far: 0.35, strength: 0.32 },
  };
}
