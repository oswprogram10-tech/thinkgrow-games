// Yews, torreyas, plum-yews, and Buddhist pines. All geometry is solid and opaque.
// Deliberately small meshes: curved tapered wood, rounded foliage pads, real leaf lenses.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const rgb = a => [...a.map(v => v / 255), 1];
// Headroom lives in the textures so every glTF baseColorFactor remains in [0, 1].
const tint = a => [...a.map(v => v / 1.25), 1];

const SPECIES = {
  taxus: { key: 'taxus-cuspidata', tiers: 5, spokes: 4, low: 0.23, high: 0.84,
    radius: 0.30, pad: [0.169, 0.067, 0.119], leaf: [0.047, 0.0065], pairs: 3,
    hue: [0.76, 0.80, 1.20], bark: [1.1, 0.91, 0.91], lean: 0.012, taper: 0.66, padTaper: 0.38, fruit: 'aril' },
  nana: { key: 'taxus-cuspidata-var-nana', tiers: 3, spokes: 5, low: 0.27, high: 0.75,
    radius: 0.36, pad: [0.171, 0.101, 0.125], leaf: [0.048, 0.0075], pairs: 3,
    hue: [0.99, 1.02, 1.20], bark: [1.12, 0.94, 0.88], lean: 0.018, taper: 0.53, padTaper: 0.34, fruit: 'aril' },
  torreya: { key: 'torreya-nucifera', tiers: 6, spokes: 3, low: 0.23, high: 0.85,
    radius: 0.29, pad: [0.162, 0.065, 0.121], leaf: [0.064, 0.0078], pairs: 3,
    hue: [1.15, 1.00, 1.05], bark: [1.04, 1.02, 0.93], lean: 0.018, taper: 0.48, padTaper: 0.28, fruit: 'nut' },
  cephalotaxus: { key: 'cephalotaxus-harringtonia', tiers: 4, spokes: 5, low: 0.20, high: 0.8,
    radius: 0.30, pad: [0.171, 0.093, 0.126], leaf: [0.075, 0.0105], pairs: 3,
    hue: [0.83, 0.94, 1.24], bark: [0.95, 0.98, 0.96], lean: 0.021, taper: 0.42, padTaper: 0.23, fruit: 'olive' },
  podocarpus: { key: 'podocarpus-macrophyllus', tiers: 5, spokes: 3, low: 0.24, high: 0.84,
    radius: 0.285, pad: [0.185, 0.077, 0.136], leaf: [0.092, 0.018], pairs: 2,
    hue: [0.90, 0.82, 1.08], bark: [1.01, 0.96, 0.91], lean: 0.045, taper: 0.40, padTaper: 0.27, fruit: 'podo' },
};

function seeded(text) {
  let state = 2166136261;
  for (const ch of text) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => { state += 0x6D2B79F5; let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices };
  updateBox(part);
  allParts().push(part);
  return part;
}

function updateBox(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

// Scalloped ellipsoids with smooth normals: 38 points for a main foliage pad.
function cushion(material, center, radii, yaw, phase, { segments = 8, rings = 5, scallop = 0.065 } = {}) {
  const P = [], N = [], U = [], I = [];
  const turn = p => [p[0] * Math.cos(yaw) - p[2] * Math.sin(yaw), p[1], p[0] * Math.sin(yaw) + p[2] * Math.cos(yaw)];
  const point = (theta, angle, u, v) => {
    const s = Math.sin(theta), c = Math.cos(theta);
    const wave = 1 + scallop * Math.sin(angle * 3 + phase) * s * s;
    const unit = [s * Math.cos(angle), c, s * Math.sin(angle)];
    const local = unit.map((q, k) => q * radii[k] * (k === 1 ? 1 : wave));
    P.push(...add(center, turn(local)));
    N.push(...norm(turn(unit.map((q, k) => q / radii[k]))));
    U.push(u, v);
  };
  point(0, 0, 0.5, 0);
  for (let i = 1; i < rings; i++) for (let j = 0; j <= segments; j++) {
    point(Math.PI * i / rings, TAU * j / segments, j / segments, i / rings);
  }
  const bottom = P.length / 3;
  point(Math.PI, 0, 0.5, 1);
  for (let j = 0; j < segments; j++) I.push(0, j + 2, j + 1);
  for (let i = 0; i < rings - 2; i++) for (let j = 0; j < segments; j++) {
    const a = 1 + i * (segments + 1) + j, b = a + 1, d = a + segments + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  const last = 1 + (rings - 2) * (segments + 1);
  for (let j = 0; j < segments; j++) I.push(last + j, last + j + 1, bottom);
  return mesh(material, P, N, U, I);
}

// A softly tapered bent branch, including actual end caps; no high-poly cylinders.
function branch(material, path, radii, segments = 6) {
  const P = [], N = [], U = [], I = [], tangents = [];
  for (let i = 0; i < path.length; i++) {
    const tangent = norm(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    tangents.push(tangent);
    const side = norm(cross(Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], tangent));
    const other = cross(tangent, side);
    for (let j = 0; j <= segments; j++) {
      const angle = TAU * j / segments;
      const normal = add(mul(side, Math.cos(angle)), mul(other, Math.sin(angle)));
      P.push(...add(path[i], mul(normal, radii[i])));
      N.push(...normal); U.push(j / segments, i / Math.max(1, path.length - 1) * 2);
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < segments; j++) {
    const a = i * (segments + 1) + j, b = a + 1, c = b + segments + 1, d = c - 1;
    I.push(a, b, c, a, c, d);
  }
  for (const end of [0, path.length - 1]) {
    const pole = P.length / 3, start = end * (segments + 1);
    P.push(...path[end]); N.push(...mul(tangents[end], end === 0 ? -1 : 1)); U.push(0.5, 0.5);
    for (let j = 0; j < segments; j++) {
      if (end === 0) I.push(pole, start + j + 1, start + j);
      else I.push(pole, start + j, start + j + 1);
    }
  }
  return mesh(material, P, N, U, I);
}

// Eight-point, closed, gently folded lanceolate leaves. A painted midrib follows v.
function leaf(material, base, direction, length, width, roll = 0) {
  const forward = norm(direction);
  let across = norm(cross(forward, [0, 1, 0]));
  let up = norm(cross(across, forward));
  const rotated = add(mul(across, Math.cos(roll)), mul(up, Math.sin(roll)));
  up = norm(cross(rotated, forward)); across = rotated;
  const outline = [[0, 0], [0.25, -0.8], [0.66, -1], [1, 0], [0.66, 1], [0.25, 0.8]];
  const P = [], N = [], U = [], I = [];
  for (const [t, s] of outline) {
    const p = add(add(base, mul(forward, length * t)), mul(across, s * width * 0.5));
    P.push(...p); N.push(...norm(add(mul(up, 0.86), mul(across, s * 0.3))));
    U.push(0.5 + s * 0.48, t);
  }
  const center = add(base, mul(forward, length * 0.48));
  P.push(...add(center, mul(up, width * 0.13)), ...add(center, mul(up, -width * 0.10)));
  N.push(...up, ...mul(up, -1)); U.push(0.5, 0.48, 0.5, 0.48);
  for (let j = 0; j < 6; j++) { const next = (j + 1) % 6; I.push(6, next, j, 7, j, next); }
  return mesh(material, P, N, U, I);
}

let sharedTextures;
function getTextures() {
  sharedTextures ??= (async () => {
    const green = PALETTE.sage.map((v, k) => v * [0.45, 0.66, 0.32][k] * 1.25);
    const canopy = await texture(128, (u, v) => {
      const row = Math.floor(v * 6), fu = (u * 8 + row * 0.51) % 1, fv = (v * 6) % 1;
      const q = Math.abs(fu - 0.5) / 0.37;
      const needle = q < 1 && [0.18, 0.40, 0.62].some(t => Math.abs(fv - t - q * 0.18) < 0.031);
      const twig = Math.abs(fu - 0.5) < 0.022 && fv > 0.10 && fv < 0.88;
      const shade = 1 + (fbm(u, v, 7, 981) - 0.5) * 0.10 + (needle ? 0.115 : 0) - (twig ? 0.09 : 0);
      return green.map(c => c * shade);
    }, { png: true });
    const needles = await texture(128, (u, v) => {
      const rib = Math.exp(-Math.pow((u - 0.5) * 36, 2));
      const edge = Math.pow(Math.abs(u - 0.5) * 2, 4);
      const shade = 1 + rib * 0.18 - edge * 0.1 + (noise(u, v, 16, 983) - 0.5) * 0.035;
      return green.map(c => c * shade);
    }, { png: true });
    const bark = await texture(128, (u, v) => {
      const wobble = Math.sin(v * TAU * 2) * 0.023 + (noise(u, v, 8, 988) - 0.5) * 0.04;
      const groove = Math.pow(0.5 + Math.sin((u + wobble) * TAU * 11) * 0.5, 12);
      const flake = noise(u, v * 0.35, 24, 989) > 0.72 ? -0.035 : 0;
      const shade = 1.12 - groove * 0.19 + flake + (fbm(u, v, 8, 986) - 0.5) * 0.07;
      return WOODS.walnut.base.map(c => c * shade * 1.25);
    }, { png: true });
    return [canopy, needles, bark];
  })();
  return sharedTextures;
}

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((size, k) => size / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = norm([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    updateBox(p);
  }
}

export default async function make(row) {
  const firstPart = allParts().length;
  const key = /var-nana/.test(row.short) || /눈주목/.test(row.name) ? 'nana'
    : /cephalotaxus/.test(row.short) ? 'cephalotaxus'
    : /podocarpus/.test(row.short) ? 'podocarpus'
    : /torreya/.test(row.short) ? 'torreya' : 'taxus';
  const s = SPECIES[key];
  const grown = /002-v1$/.test(row.short) || /성장|확장/.test(row.name);
  const random = seeded(`${s.key}/${grown ? 'wide-grown' : 'basic'}`);
  const phase = random() * TAU;
  const vary = (a, b) => a + random() * (b - a);
  const trunk = t => [Math.sin(t * 3.7 + phase) * s.lean * t, t, Math.sin(t * 4.3 + phase * 1.7) * s.lean * t * 0.7];
  const BARK = 0, FOLIAGE = 1, SHADOW = 2, GROWTH = 3, LEAF = 4, TIP = 5, FRUIT = 6, SEED = 7;
  const trunkPath = [0, 0.055, 0.19, 0.39, 0.62, 0.81, 0.97].map(trunk);
  branch(BARK, trunkPath, [0.037, 0.025, 0.020, 0.016, 0.011, 0.0065, 0.0025], 8);
  for (let i = 0; i < 5; i++) {
    const a = phase + TAU * i / 5 + vary(-0.2, 0.2);
    const end = [Math.cos(a) * vary(0.06, 0.10), 0.008, Math.sin(a) * vary(0.06, 0.10)];
    branch(BARK, [[0, 0.085, 0], mul(add([0, 0.05, 0], end), 0.5), end], [0.017, 0.014, 0.0025], 5);
  }
  if (key === 'nana' || key === 'cephalotaxus' || key === 'podocarpus') {
    for (let i = 0; i < (key === 'nana' ? 3 : 2); i++) {
      const a = phase + i * 2.45;
      branch(BARK, [trunk(0.08), [Math.cos(a) * 0.07, 0.24, Math.sin(a) * 0.07],
        [Math.cos(a) * 0.12, 0.48, Math.sin(a) * 0.12]], [0.017, 0.012, 0.0035], 6);
    }
  }

  const sprays = [];
  for (let tier = 0; tier < s.tiers; tier++) {
    const t = tier / Math.max(1, s.tiers - 1);
    const count = s.spokes + (grown ? 1 : 0) - (tier === s.tiers - 1 ? 1 : 0);
    const y = s.low + (s.high - s.low) * t;
    const spread = s.radius * (1 - t * s.taper) * (grown ? 1.07 : 1);
    for (let j = 0; j < count; j++) {
      const a = phase + tier * (key === 'cephalotaxus' ? 1.64 : 2.37) + TAU * j / count + vary(-0.22, 0.22);
      const outward = [Math.cos(a), 0, Math.sin(a)], sideways = [-Math.sin(a), 0, Math.cos(a)];
      const r = spread * vary(0.88, 1.13);
      const endY = y + vary(-0.034, 0.027) - (key === 'cephalotaxus' ? 0.025 : 0);
      const end = [outward[0] * r, endY, outward[2] * r];
      const start = trunk(y - (key === 'nana' ? 0.15 : 0.11));
      const elbow = add(mix(start, end, 0.53), [0, -0.025, 0]);
      branch(BARK, [start, elbow, add(end, mul(outward, 0.06))], [0.011 * (1 - t * 0.45), 0.0065, 0.002], 6);
      const size = (1 - t * s.padTaper) * vary(0.89, 1.12);
      const pad = s.pad.map(v => v * size);
      cushion((j + tier) % 4 === 0 ? GROWTH : FOLIAGE, add(end, [0, 0.018, 0]), pad, a, random() * TAU,
        { segments: 10, scallop: 0.09 });
      const side = (j + tier) % 2 ? 1 : -1;
      const companion = add(add(end, mul(sideways, pad[2] * 0.70 * side)), mul(outward, -pad[0] * 0.32));
      companion[1] += pad[1] * 0.18;
      cushion((j + 2 * tier) % 5 === 0 ? GROWTH : FOLIAGE, companion,
        [pad[0] * 0.76, pad[1] * 0.84, pad[2] * 0.88], a + side * 0.42, random() * TAU,
        { rings: 4, scallop: 0.09 });
      branch(BARK, [elbow, add(companion, [0, -pad[1] * 0.34, 0])], [0.005, 0.002], 5);
      if (j % 2 === 0 && tier < s.tiers - 1) {
        const inside = mix(elbow, end, 0.43); inside[1] += 0.016;
        cushion(SHADOW, inside, [pad[0] * 0.76, pad[1] * 0.86, pad[2] * 0.83], a, random() * TAU,
          { segments: 7, rings: 4 });
      }
      sprays.push({ end, outward, sideways, pad, tier, j, a });
    }
    // A leafy interior joins the outer pads into a real crown rather than a bare rack.
    const interior = add(trunk(y + 0.025), [Math.cos(phase + tier) * 0.032, 0, Math.sin(phase + tier) * 0.032]);
    cushion(FOLIAGE, interior, [0.125 * (1 - t * 0.5), s.pad[1] * 1.17, 0.123 * (1 - t * 0.5)],
      phase + tier, random() * TAU, { segments: 8, rings: 4, scallop: 0.11 });
  }

  // Paired flat needles for yews/torreyas; longer drooping combs for plum-yews;
  // wider, individually splayed strap leaves for Podocarpus.
  for (const spray of sprays) {
    const { end, outward, sideways, pad, tier, j, a } = spray;
    for (const side of key === 'podocarpus' ? [-1, 1] : [(j + tier) % 2 ? 1 : -1]) {
      const origin = add(add(end, mul(sideways, pad[2] * 0.62 * side)), mul(outward, pad[0] * 0.15));
      origin[1] += pad[1] * 0.52;
      const tip = add(origin, mul(outward, s.leaf[0] * 1.7));
      branch(BARK, [origin, tip], [0.0016, 0.0006], 4);
      for (let pair = 0; pair < s.pairs; pair++) {
        const at = mix(origin, tip, 0.18 + pair * (s.pairs === 2 ? 0.48 : 0.27));
        for (const sign of [-1, 1]) {
          const dir = add(mul(outward, key === 'podocarpus' ? 0.76 : 0.46), mul(sideways, sign * 0.90));
          dir[1] = key === 'cephalotaxus' ? -0.29 : key === 'podocarpus' ? vary(-0.08, 0.45) : 0.14;
          leaf(pair === s.pairs - 1 && (j + tier) % 3 === 0 ? TIP : LEAF, at, dir,
            s.leaf[0] * vary(0.83, 1.14), s.leaf[1], sign * vary(-0.25, 0.25));
        }
      }
    }
    if ((j + tier * 2) % 7 === 1 && tier < s.tiers - 1) {
      const at = add(end, [Math.cos(a) * pad[0] * 0.77, -pad[1] * 0.60, Math.sin(a) * pad[0] * 0.77]);
      branch(BARK, [add(at, [0, 0.033, 0]), at], [0.0012, 0.0008], 4);
      if (s.fruit === 'aril') {
        cushion(FRUIT, at, [0.0105, 0.012, 0.0105], 0, 0, { segments: 6, rings: 3, scallop: 0 });
        cushion(SEED, add(at, [0.001, 0.010, 0.003]), [0.0044, 0.0032, 0.0044], 0, 0, { segments: 5, rings: 3, scallop: 0 });
      } else {
        cushion(FRUIT, at, [0.011, 0.018, 0.011], a, 0, { segments: 6, rings: 3, scallop: 0 });
        if (s.fruit === 'podo') cushion(SEED, add(at, [0, 0.019, 0]), [0.009, 0.012, 0.008], a, 0,
          { segments: 5, rings: 3, scallop: 0 });
      }
    }
  }
  const top = trunk(0.925);
  cushion(FOLIAGE, top, [0.087, 0.049, 0.075], phase, 0.4, { scallop: 0.11 });
  cushion(GROWTH, add(top, [0.029, 0.028, -0.009]), [0.049, 0.036, 0.043], phase + 0.6, 1.2,
    { segments: 7, rings: 4, scallop: 0.09 });
  for (let j = 0; j < 5; j++) {
    const a = phase + TAU * j / 5;
    leaf(TIP, add(top, [0, 0.025, 0]), [Math.cos(a), 0.66, Math.sin(a)], s.leaf[0] * 0.92, s.leaf[1]);
  }

  fit(allParts().slice(firstPart), row);
  const aril = PALETTE.clay.map((v, k) => v * [1.02, 0.32, 0.29][k]);
  const nut = PALETTE.sage.map((v, k) => v * [0.69, 0.72, 0.32][k]);
  const fruitColor = s.fruit === 'aril' ? aril : s.fruit === 'podo'
    ? PALETTE.clay.map((v, k) => v * [0.82, 0.40, 0.39][k]) : nut;
  return {
    materials: [
      { name: `${s.key} / grooved warm bark`, texture: 2, color: tint(s.bark) },
      { name: `${s.key} / evergreen needles`, texture: 0, color: tint(s.hue) },
      { name: `${s.key} / inner foliage`, texture: 0, color: tint(s.hue.map(v => v * 0.87)) },
      { name: `${s.key} / young foliage`, texture: 0, color: tint(s.hue.map((v, k) => v * [1.05, 1.07, 0.96][k])) },
      { name: `${s.key} / solid midrib leaves`, texture: 1, color: tint(s.hue) },
      { name: `${s.key} / fresh shoot tips`, texture: 1, color: tint(s.hue.map((v, k) => v * [1.08, 1.10, 0.97][k])) },
      { name: `${s.key} / small seasonal fruit`, color: rgb(fruitColor) },
      { name: `${s.key} / seed`, color: rgb(s.fruit === 'podo' ? nut : WOODS.walnut.base.map(v => v * 0.45)) },
    ],
    textures: await getTextures(),
    bake: { rays: 24, far: Math.min(row.w, row.d, row.h) * 0.065, strength: 0.31 },
  };
}
