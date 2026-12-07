// Five less-common conifers, each in a basic and expanded catalog growth form.
// Rounded opaque foliage, species-seeded branches, and three identical small textures across the family.
import { allParts } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const rgb = a => `rgb(${a.map(Math.round).join(',')})`;
const unit = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((v, i) => v - b[i]);
function hash(text) { let value = 2166136261; for (const c of text) value = Math.imul(value ^ c.charCodeAt(0), 16777619); return value >>> 0; }
function random(seed) { let value = seed; return () => { value += 0x6d2b79f5; let n = Math.imul(value ^ value >>> 15, value | 1); n ^= n + Math.imul(n ^ n >>> 7, n | 61); return ((n ^ n >>> 14) >>> 0) / 4294967296; }; }

// Greens are saturated natural shades of the shared sage/teal palette; never white or grey foliage.
const SPECIES = {
  'cryptomeria-japonica': {
    name: '삼나무', tiers: 7, arms: 5, turn: 0.73, taper: 0.91, thickness: 0.164, fan: 0.30,
    green: shade(PALETTE.sage, [0.47, 0.73, 0.43]), bark: mix(WOODS.walnut.base, PALETTE.clay, 0.38),
    type: 'awl', patch: 0, scallop: 0.075, tipTaper: 0.18, droop: 0.006, rise: 0.018, cone: [0.045, 0.050], cones: 4,
  },
  'taiwania-cryptomerioides': {
    name: '대만삼', tiers: 8, arms: 5, turn: 0.49, taper: 0.84, thickness: 0.192, fan: 0.32,
    green: shade(PALETTE.teal, [0.62, 0.76, 0.46]), bark: mix(WOODS.walnut.base, WOODS.oak.base, 0.17),
    type: 'pendant', patch: 0, scallop: 0.085, tipTaper: 0.30, droop: 0.033, rise: 0.016, cone: [0.031, 0.060], cones: 5,
  },
  'glyptostrobus-pensilis': {
    name: '수송', tiers: 6, arms: 4, turn: 0.94, taper: 0.78, thickness: 0.154, fan: 0.34,
    green: shade(PALETTE.sage, [0.60, 0.82, 0.42]), bark: mix(WOODS.walnut.base, WOODS.oak.base, 0.34),
    type: 'feather', patch: 1, scallop: 0.10, tipTaper: 0.26, droop: 0.007, rise: 0.032, cone: [0.037, 0.055], cones: 4,
  },
  'pseudolarix-amabilis': {
    name: '금전송', tiers: 6, arms: 5, turn: 1.17, taper: 0.0, thickness: 0.142, fan: 0.30,
    green: shade(mix(PALETTE.sage, PALETTE.butter, 0.20), [0.69, 0.87, 0.34]), bark: mix(WOODS.walnut.base, WOODS.oak.base, 0.27),
    type: 'rosette', patch: 2, scallop: 0.045, tipTaper: 0.04, droop: 0.008, rise: 0.011, cone: [0.049, 0.076], cones: 5,
  },
  'fitzroya-cupressoides': {
    name: '칠레측백', tiers: 7, arms: 4, turn: 0.61, taper: 0.86, thickness: 0.166, fan: 0.35,
    green: shade(PALETTE.teal, [0.66, 0.80, 0.59]), bark: mix(WOODS.walnut.base, PALETTE.clay, 0.23),
    type: 'scale', patch: 3, scallop: 0.12, tipTaper: 0.12, droop: 0.005, rise: 0.023, cone: [0.030, 0.031], cones: 5,
  },
};

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

function add(material, positions, normals, uvs, indices) {
  // Keep winding outward for every custom solid: the game uses single-sided opaque materials.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(n => n * 3);
    const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const face = cross(ab, ac), n = [0, 1, 2].map(k => normals[a + k] + normals[b + k] + normals[c + k]);
    if (face.reduce((sum, v, k) => sum + v * n[k], 0) < 0) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const part = { material, positions, normals, uvs, indices };
  bounds(part); allParts().push(part); return part;
}

// Smooth ellipsoidal foliage with a gently scalloped outline, 20–32 vertices per cushion.
// Local x follows a branch; optional pitch makes Taiwania tips hang and young sprays turn upward.
function clump(material, center, radii, angle, { pitch = 0, segments = 8, rings = 3, patch = 0, lobes = 0.06, tipTaper = 0, phase = 0 } = {}) {
  const P = [], N = [], U = [], I = [], ca = Math.cos(angle), sa = Math.sin(angle), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const rotate = ([x, y, z]) => { const xx = cp * x - sp * y, yy = sp * x + cp * y; return [ca * xx - sa * z, yy, sa * xx + ca * z]; };
  const put = (x, y, z, nx, ny, nz) => {
    const taper = 1 - tipTaper * (1 + x / radii[0]) / 2, derivative = -tipTaper / (2 * radii[0]);
    const v = rotate([x, y * taper, z * taper]);
    const n = rotate(unit([nx - derivative * (y * ny + z * nz) / taper, ny / taper, nz / taper]));
    P.push(...v.map((value, k) => value + center[k])); N.push(...n);
    const u = Math.max(0.025, Math.min(0.975, 0.5 + x / (2.2 * radii[0])));
    const vTex = Math.max(0.025, Math.min(0.975, 0.5 + z / (2.2 * radii[2])));
    U.push((patch % 2 + u) / 2, (Math.floor(patch / 2) + vTex) / 2);
  };
  put(0, -radii[1], 0, 0, -1, 0);
  for (let ring = 1; ring <= rings; ring++) {
    const latitude = -Math.PI / 2 + Math.PI * ring / (rings + 1), rr = Math.cos(latitude), sy = Math.sin(latitude);
    for (let s = 0; s < segments; s++) {
      const a = TAU * s / segments, co = Math.cos(a), sn = Math.sin(a);
      const ripple = 1 + lobes * Math.cos(a * 3 + phase) * rr;
      put(radii[0] * rr * co * ripple, radii[1] * sy, radii[2] * rr * sn * ripple, rr * co / radii[0], sy / radii[1], rr * sn / radii[2]);
    }
  }
  const top = P.length / 3; put(0, radii[1], 0, 0, 1, 0);
  for (let s = 0; s < segments; s++) {
    const next = (s + 1) % segments;
    I.push(0, 1 + s, 1 + next);
    for (let r = 0; r < rings - 1; r++) {
      const a = 1 + r * segments + s, b = 1 + r * segments + next;
      I.push(a, b, a + segments, b, b + segments, a + segments);
    }
    I.push(1 + (rings - 1) * segments + s, 1 + (rings - 1) * segments + next, top);
  }
  return add(material, P, N, U, I);
}

// Curved, tapered bark tubes with a collar at branch junctions and a flared root base.
function stem(material, points, radii, segments = 6) {
  const P = [], N = [], U = [], I = [];
  let length = 0;
  for (let r = 0; r < points.length; r++) {
    if (r) length += Math.hypot(...sub(points[r], points[r - 1]));
    const tangent = unit(sub(points[Math.min(points.length - 1, r + 1)], points[Math.max(0, r - 1)]));
    const side = unit(cross(Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], tangent));
    const up = unit(cross(tangent, side));
    for (let s = 0; s < segments; s++) {
      const angle = TAU * s / segments, n = side.map((v, k) => v * Math.cos(angle) + up[k] * Math.sin(angle));
      const at = points[r].map((v, k) => v + n[k] * radii[r]); at[1] = Math.max(0, at[1]);
      P.push(...at); N.push(...n); U.push(s / segments, length / 0.60);
      if (r) {
        const a = (r - 1) * segments + s, b = (r - 1) * segments + (s + 1) % segments;
        I.push(a, b, a + segments, b, b + segments, a + segments);
      }
    }
  }
  for (const end of [0, points.length - 1]) {
    const index = P.length / 3, n = unit(sub(points[end], points[end ? end - 1 : 1]));
    P.push(...points[end]); N.push(...n); U.push(0.5, 0.5);
    for (let s = 0; s < segments; s++) I.push(index, end * segments + s, end * segments + (s + 1) % segments);
  }
  return add(material, P, N, U, I);
}

// A solid rounded needle or scale, six vertices; never a transparent billboard.
function blade(material, from, to, width, patch) {
  const axis = unit(sub(to, from)), side = unit(cross(Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], axis));
  const up = unit(cross(axis, side)), P = [...from], N = axis.map(v => -v), U = [(patch % 2 + 0.1) / 2, (Math.floor(patch / 2) + 0.5) / 2], I = [];
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2, normal = side.map((v, k) => v * Math.cos(angle) + up[k] * Math.sin(angle));
    P.push(...from.map((v, k) => v * 0.55 + to[k] * 0.45 + normal[k] * width)); N.push(...normal);
    U.push((patch % 2 + 0.5) / 2, (Math.floor(patch / 2) + 0.45 + i * 0.015) / 2);
  }
  P.push(...to); N.push(...axis); U.push((patch % 2 + 0.9) / 2, (Math.floor(patch / 2) + 0.5) / 2);
  for (let i = 0; i < 4; i++) { const a = 1 + i, b = 1 + (i + 1) % 4; I.push(0, a, b, a, 5, b); }
  return add(material, P, N, U, I);
}

function spray(p, center, angle, size, material = 3) {
  const ca = Math.cos(angle), sa = Math.sin(angle);
  const at = (x, y, z) => [center[0] + ca * x - sa * z, center[1] + y, center[2] + sa * x + ca * z];
  if (p.type === 'rosette') {
    for (let i = 0; i < 7; i++) {
      const a = TAU * i / 7, reach = size * (0.85 + 0.15 * Math.cos(a));
      blade(i % 3 ? material : 0, center, at(Math.cos(a) * reach, size * 0.20, Math.sin(a) * reach), size * 0.049, p.patch);
    }
  } else if (p.type === 'awl') {
    for (let i = 0; i < 6; i++) {
      const a = i * 2.39996, t = i / 6;
      blade(i % 3 ? material : 0, at(size * t * 0.40, 0, 0), at(size * (0.55 + t * 0.50), Math.sin(a) * size * 0.32, Math.cos(a) * size * 0.37), size * 0.052, p.patch);
    }
  } else {
    for (let i = 0; i < 3; i++) for (const sign of [-1, 1]) {
      const t = i / 3, spread = p.type === 'scale' ? 0.29 : 0.48;
      blade(i % 2 ? 0 : material, at(size * t * 0.55, 0, 0), at(size * (0.35 + t * 0.75), size * (p.type === 'pendant' ? -0.25 : 0.10), sign * size * spread * (1 - t * 0.40)), size * (p.type === 'scale' ? 0.10 : 0.046), p.patch);
    }
  }
}

function cone(center, radius, halfHeight, phase, rosette = false) {
  clump(5, center, [radius, halfHeight, radius], phase, { segments: 6, rings: 4, lobes: rosette ? 0.13 : 0.045 });
  const part = allParts().at(-1);
  // Cone scales use a cylindrical texture rather than the foliage atlas.
  for (let i = 0; i < part.positions.length; i += 3) {
    part.uvs[i / 3 * 2] = 0.5 + Math.atan2(part.positions[i + 2] - center[2], part.positions[i] - center[0]) / TAU;
    part.uvs[i / 3 * 2 + 1] = 0.5 + (part.positions[i + 1] - center[1]) / (2 * halfHeight);
  }
}

const LEAF_BASE = PALETTE.sage;
// An oak-valued shared texture lets every species tint use legal glTF factors in [0, 1].
const BARK_BASE = WOODS.oak.base;
let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const dark = rgb(shade(LEAF_BASE, 0.82)), light = rgb(mix(LEAF_BASE, PALETTE.butter, 0.25));
  const path = (d, colour, width) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`;
  let awl = '', feather = '', rosettes = '', scales = '', bark = '', coneScales = '';
  for (let i = 0; i < 13; i++) {
    const x = 5 + i * 10, reach = 22 + 15 * Math.sin(x / 128 * Math.PI);
    awl += path(`M${x} 64 Q${x - 9} 48 ${x - 16} ${64 - reach}`, dark, 1.6);
    awl += path(`M${x + 2} 64 Q${x + 7} 82 ${x - 6} ${64 + reach}`, light, 1.3);
    for (const sign of [-1, 1]) {
      feather += path(`M${x} 64 Q${x - 5} ${64 + sign * reach * 0.6} ${x - 18} ${64 + sign * reach}`, dark, 1.5);
      feather += path(`M${x + 2} 64 Q${x - 3} ${64 + sign * reach * 0.6} ${x - 16} ${64 + sign * reach}`, light, 1.0);
    }
  }
  awl += path('M0 64 Q64 61 128 64', dark, 1.4);
  feather += path('M0 64 L128 64', dark, 1.7);
  for (let cy = 24; cy < 128; cy += 42) for (let cx = 22; cx < 128; cx += 42) for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10;
    rosettes += path(`M${cx} ${cy} Q${cx + Math.cos(a + 0.20) * 11} ${cy + Math.sin(a + 0.20) * 11} ${cx + Math.cos(a) * 19} ${cy + Math.sin(a) * 19}`, i % 2 ? light : dark, 1.5);
  }
  for (let y = -10; y < 140; y += 15) for (let x = -10; x < 140; x += 18) {
    const sx = x + (Math.floor(y / 15) % 2) * 9;
    scales += path(`M${sx} ${y} Q${sx + 9} ${y + 9} ${sx + 18} ${y}`, dark, 1.7);
    scales += path(`M${sx + 2} ${y + 1} Q${sx + 9} ${y + 7} ${sx + 15} ${y + 1}`, light, 1.1);
  }
  for (let i = 0; i < 15; i++) {
    const x = i * 9;
    bark += path(`M${x} -8 Q${x - 4} 18 ${x + 2} 42 T${x - 2} 92 L${x} 136`, rgb(shade(BARK_BASE, 0.72)), 1.5 + i % 2 * 0.4);
    bark += path(`M${x + 2} -8 Q${x - 1} 18 ${x + 4} 42 T${x} 92 L${x + 2} 136`, rgb(mix(BARK_BASE, WOODS.oak.base, 0.35)), 1.1);
    if (i % 3 === 0) bark += `<ellipse cx="${x + 5}" cy="${18 + i * 7}" rx="2.5" ry="5.5" fill="none" stroke="${rgb(shade(BARK_BASE, 0.68))}" stroke-width="1.4"/>`;
  }
  for (let y = -12; y < 140; y += 16) for (let x = -12; x < 140; x += 24) {
    const sx = x + (Math.floor(y / 16) % 2) * 12;
    coneScales += `<path d="M${sx} ${y} Q${sx + 12} ${y + 16} ${sx + 24} ${y}" fill="${rgb(mix(PALETTE.sand, PALETTE.brass, 0.22))}" stroke="${rgb(shade(PALETTE.sand, 0.65))}" stroke-width="1.8"/>`;
  }
  const svg = (size, base, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" fill="${rgb(base)}"/>${body}</svg>`;
  sharedTextures = [
    await drawing(svg(256, LEAF_BASE, `<g>${awl}</g><g transform="translate(128 0)">${feather}</g><g transform="translate(0 128)">${rosettes}</g><g transform="translate(128 128)">${scales}</g>`), 256, 256),
    await drawing(svg(128, BARK_BASE, bark), 128, 128),
    await drawing(svg(128, PALETTE.sand, coneScales), 128, 128),
  ];
  return sharedTextures;
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], part.box.min[k]); max[k] = Math.max(max[k], part.box.max[k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k]; part.normals[i + k] = n[k]; }
    }
    bounds(part);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(key => row.short.includes(key)) || Object.keys(SPECIES).find(key => row.name.startsWith(SPECIES[key].name));
  if (!key) throw new Error(`Unknown nat104 tree: ${row.name} (${row.short})`);
  const p = SPECIES[key], expanded = /성장|확장/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(hash(`nat104:${key}:${expanded ? 'expanded' : 'basic'}`)), start = allParts().length;
  const H = row.h / (Math.max(row.w, row.d) / 2), phase = rng() * TAU, tiers = p.tiers + (expanded ? 1 : 0), candidates = [];
  const lean = expanded ? 0.038 : 0.017;
  const trunk = t => [Math.sin(t * 3.7 + phase) * lean * t, t * H, Math.sin(t * 4.9) * lean * t];
  const trunkRadii = p.type === 'feather' ? [0.155, 0.105, 0.065, 0.040, 0.027, 0.014, 0.0035] : [0.093, 0.070, 0.046, 0.034, 0.022, 0.012, 0.0035];
  stem(4, [0, 0.035, 0.12, 0.33, 0.60, 0.83, 0.98].map(trunk), trunkRadii, 9);
  // Grounded, rounded root fingers preserve the visible root flare in the originals.
  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5 + rng() * 0.22, reach = (p.type === 'feather' ? 0.25 : 0.17) * (0.90 + rng() * 0.24);
    const rootRadius = p.type === 'feather' ? 0.062 : 0.047;
    stem(4, [[0, p.type === 'feather' ? 0.16 : 0.12, 0], [Math.cos(a) * reach * 0.55, 0.033, Math.sin(a) * reach * 0.55], [Math.cos(a) * reach, 0.009, Math.sin(a) * reach]], [rootRadius, 0.026, 0.008], 5);
  }
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1), ht = 0.17 + t * 0.70, origin = trunk(ht);
    const envelope = p.type === 'rosette' ? 0.70 + 0.26 * Math.sin(t * Math.PI) - 0.17 * t : 0.98 * Math.pow(1 - 0.87 * t, p.taper);
    const arms = p.arms + (p.type === 'feather' && tier % 2 ? 1 : 0) + (expanded && tier < 2 ? 1 : 0);
    for (let arm = 0; arm < arms; arm++) {
      const a = phase + tier * p.turn + arm * TAU / arms + (rng() - 0.5) * 0.22;
      const ca = Math.cos(a), sa = Math.sin(a), reach = envelope * (0.88 + rng() * 0.23);
      const y = origin[1] + (rng() - 0.5) * H * (p.type === 'rosette' ? 0.038 : 0.018);
      const rise = H * p.rise, droop = H * p.droop * (1 - t * 0.65), thick = p.thickness * (0.50 + 0.50 * (1 - t));
      const at = (r, side = 0, lift = 0) => [origin[0] + ca * r - sa * side, y + lift, origin[2] + sa * r + ca * side];
      stem(4, [at(0), at(reach * 0.44, 0, rise - droop * 0.15), at(reach * 0.94, 0, rise - droop)], [0.023 * (1 - t * 0.50), 0.012, 0.003], 5);
      const mat = rng() < 0.20 ? 1 : rng() < 0.22 ? 2 : 0, fan = reach * p.fan;
      const pitch = Math.atan2(rise - droop, Math.max(0.1, reach)) * 0.65;
      const flat = p.type === 'feather' ? 0.89 : p.type === 'scale' ? 0.83 : p.type === 'rosette' ? 0.80 : 1.08;
      const mainLength = p.type === 'rosette' ? 0.28 : p.type === 'feather' ? 0.43 : 0.40;
      const mainWidth = p.type === 'rosette' ? 0.74 : p.type === 'feather' ? 0.95 : 1.0;
      clump(mat, at(reach * (p.type === 'rosette' ? 0.56 : 0.64), 0, rise * 0.70 - droop * 0.35), [reach * mainLength, thick * flat, fan * mainWidth], a, { segments: 8, patch: p.patch, pitch, lobes: p.scallop, tipTaper: p.tipTaper, phase: rng() * TAU });
      for (const sign of [-1, 1]) {
        const offset = p.type === 'rosette' ? sign < 0 ? 0.72 : 0.93 : sign < 0 ? 0.51 : 0.74;
        const sideCenter = at(reach * offset, sign * fan * (p.type === 'rosette' ? 0.92 : 0.65), rise * 0.66 - droop * (sign < 0 ? 0.2 : 0.7));
        if (p.type !== 'pendant' && (arm + tier) % 2 === 0 && tier < tiers - 1) {
          // Fine woody forks connect the separated rosettes and feather/scale sprays.
          stem(4, [at(reach * (offset - 0.22), 0, rise * 0.62 - droop * 0.35), sideCenter], [0.0075 * (1 - t * 0.40), 0.0025], 4);
        }
        clump(sign < 0 ? mat : 0, sideCenter, [reach * (p.type === 'rosette' ? 0.18 : 0.24), thick * flat * 0.77, fan * (p.type === 'scale' ? 0.60 : 0.70)], a + sign * 0.54, { segments: 6, patch: p.patch, pitch: pitch + sign * 0.06, lobes: p.scallop, tipTaper: p.tipTaper * 0.70, phase: rng() * TAU });
        if (p.type === 'rosette' && sign > 0) spray(p, [sideCenter[0], sideCenter[1] + thick * 0.52, sideCenter[2]], a + 0.5, Math.max(0.055, reach * 0.23));
      }
      if (p.type === 'pendant' && (arm + tier) % 2 === 0) {
        clump(2, at(reach * 0.88, fan * 0.15, rise - droop * 0.7 - thick * 0.25), [reach * 0.23 + 0.018, thick * 0.59, fan * 0.35], a, { segments: 6, rings: 3, pitch: -0.82, patch: p.patch, lobes: p.scallop, tipTaper: 0.34 });
      }
      if ((arm + tier) % 2 === 0 && p.type !== 'rosette') spray(p, at(reach * 0.87, 0, rise - droop + thick * flat * 0.55), a, Math.max(0.058, reach * (p.type === 'feather' ? 0.34 : p.type === 'scale' ? 0.28 : 0.25)));
      if (tier < tiers - 2 && (arm + tier) % 3 === 0) candidates.push({ at: at(reach * 0.73, fan * 0.45, rise - droop * 0.3 + thick * 0.63), rank: rng() });
    }
  }
  // Overlapping upright shoots make a soft continuous leader rather than a stack of foliage beads.
  const terminalCount = p.type === 'rosette' ? 5 : 4;
  for (let i = 0; i < terminalCount; i++) {
    const a = phase + i * 2.39996, center = trunk(0.90 + i * (p.type === 'rosette' ? 0.012 : 0.022));
    const offset = p.type === 'rosette' ? 0.10 : 0.018 * (1 - i / terminalCount);
    center[0] += Math.cos(a) * offset; center[2] += Math.sin(a) * offset;
    clump(i % 2 ? 0 : 3, center, [p.type === 'rosette' ? 0.15 : 0.105 - i * 0.020, p.type === 'rosette' ? 0.09 : H * (0.031 - i * 0.002), p.type === 'rosette' ? 0.065 : 0.074 - i * 0.013], a, { segments: 8, rings: 3, patch: p.patch, pitch: p.type === 'pendant' ? -0.10 : 0.12 });
    spray(p, center, a, p.type === 'rosette' ? 0.10 : 0.095 - i * 0.012);
  }
  clump(3, trunk(0.981), [0.027, H * 0.019, 0.025], phase, { segments: 6, rings: 3, patch: p.patch });
  candidates.sort((a, b) => a.rank - b.rank);
  for (const [i, candidate] of candidates.slice(0, p.cones + (expanded ? 1 : 0)).entries()) cone(candidate.at, p.cone[0], p.cone[1], phase + i, p.type === 'rosette');
  fit(allParts().slice(start), row);
  const green = (base, multiplier = 1) => [...shade(base, multiplier).map((v, i) => v / LEAF_BASE[i]), 1];
  return {
    materials: [
      { name: `${p.name} mature green needles`, texture: 0, color: green(p.green) },
      { name: `${p.name} shaded green sprays`, texture: 0, color: green(p.green, 0.88) },
      { name: `${p.name} sunlit green sprays`, texture: 0, color: green(p.green, 1.10) },
      { name: `${p.name} fresh green growth`, texture: 0, color: green(mix(p.green, shade(PALETTE.sage, [0.72, 0.94, 0.40]), 0.32)) },
      { name: `${p.name} fibrous bark and root flare`, texture: 1, color: [...p.bark.map((v, i) => v / BARK_BASE[i]), 1] },
      { name: `${p.name} small woody seed cones`, texture: 2, color: [...shade(PALETTE.brass, 0.89).map((v, i) => v / PALETTE.sand[i]), 1] },
    ],
    textures: await textures(),
    bake: { strength: 0.38, far: 0.25 },
  };
}
