// Five overseas fir species, with species-seeded branches and separate mature habits.
// All foliage is closed geometry; the same three opaque textures serve the family.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const times = (a, b) => a.map((v, i) => v * (Array.isArray(b) ? b[i] : b));
const rgba = (c) => [...c.map((v) => v / 255), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => times(v, 1 / (Math.hypot(...v) || 1));
const LOOKS = {
  nordmanniana: { tiers: 8, branches: 6, cool: 0.10, tint: [0.37, 0.70, 0.39], taper: 0.88, width: 0.30, thick: 0.100, lift: 0.035, forks: 0.55, seed: 2639, cones: 3 },
  fraseri:      { tiers: 9, branches: 5, cool: 0.27, tint: [0.36, 0.76, 0.48], taper: 0.94, width: 0.25, thick: 0.120, lift: 0.17,  forks: 0.67, seed: 7283, cones: 4 },
  balsamea:     { tiers: 10, branches: 5, cool: 0.04, tint: [0.44, 0.73, 0.32], taper: 1.03, width: 0.22, thick: 0.090, lift: 0.10, forks: 0.62, seed: 1201, cones: 4 },
  concolor:     { tiers: 8, branches: 6, cool: 0.42, tint: [0.51, 0.85, 0.77], taper: 0.83, width: 0.26, thick: 0.115, lift: 0.25, forks: 0.82, seed: 9839, cones: 3 },
  procera:      { tiers: 9, branches: 5, cool: 0.56, tint: [0.41, 0.77, 0.72], taper: 0.91, width: 0.29, thick: 0.125, lift: 0.13, forks: 0.74, seed: 5479, cones: 6 },
};

function random(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mesh(material, positions, uvs, indices) {
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map((j) => positions.slice(j * 3, j * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const j of ids) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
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

// A rounded, feathery fir spray: a closed flattened loft, gently scalloped in plan.
function spray(material, origin, angle, length, width, thickness, rise, phase, small = false) {
  const sections = small ? [0.22, 0.50, 0.78] : [0.10, 0.23, 0.36, 0.49, 0.62, 0.76, 0.90];
  const seg = small ? 6 : 8, P = [], U = [], I = [];
  const forward = [Math.sin(angle), 0, Math.cos(angle)], side = [Math.cos(angle), 0, -Math.sin(angle)];
  const point = (t, theta = 0, radius = 0) => {
    const scallop = 1 + (small ? 0.12 : 0.24) * Math.sin(t * Math.PI * 7 + phase * 0.20);
    const p = add(origin, times(forward, t * length));
    const lateral = Math.cos(theta) * width * radius * scallop;
    p[0] += side[0] * lateral; p[2] += side[2] * lateral;
    p[1] += rise * t + Math.sin(t * Math.PI) * thickness * 0.24 + Math.sin(theta) * thickness * radius;
    return p;
  };
  P.push(...point(0)); U.push(0.5, 0);
  for (const t of sections) {
      const r = Math.pow(Math.sin(t * Math.PI), 0.56) * (0.87 + t * 0.12);
    for (let j = 0; j < seg; j++) {
      const a = j / seg * TAU;
      P.push(...point(t, a, r));
      U.push(0.5 + Math.cos(a) * r * 0.48, t);
    }
  }
  const end = P.length / 3; P.push(...point(1)); U.push(0.5, 1);
  for (let j = 0; j < seg; j++) I.push(0, 1 + (j + 1) % seg, 1 + j);
  for (let s = 0; s < sections.length - 1; s++) for (let j = 0; j < seg; j++) {
    const a = 1 + s * seg + j, b = 1 + s * seg + (j + 1) % seg, c = b + seg, d = a + seg;
    I.push(a, b, c, a, c, d);
  }
  for (let j = 0; j < seg; j++) I.push(end, end - seg + j, end - seg + (j + 1) % seg);
  return mesh(material, P, U, I);
}

// Low-segment tapered timber with a slight bend; real tubes, never alpha cards.
function stem(material, path, radii, seg = 7) {
  const P = [], U = [], I = [];
  for (let s = 0; s < path.length; s++) {
    const axis = unit(sub(path[Math.min(s + 1, path.length - 1)], path[Math.max(0, s - 1)]));
    const side = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const other = unit(cross(axis, side));
    for (let j = 0; j <= seg; j++) {
      const a = TAU * j / seg;
      P.push(...add(path[s], add(times(side, Math.cos(a) * radii[s]), times(other, Math.sin(a) * radii[s]))));
      U.push(j / seg, path[s][1] * 1.6 + s * 0.17);
    }
  }
  for (let s = 0; s < path.length - 1; s++) for (let j = 0; j < seg; j++) {
    const a = s * (seg + 1) + j, b = a + 1, d = a + seg + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  // Caps retain a solid silhouette, including the trunk's flat ground contact.
  const bottom = P.length / 3; P.push(...path[0]); U.push(0.5, 0.5);
  const top = P.length / 3; P.push(...path.at(-1)); U.push(0.5, 0.5);
  for (let j = 0; j < seg; j++) {
    I.push(bottom, j + 1, j);
    const k = (path.length - 1) * (seg + 1) + j;
    I.push(top, k, k + 1);
  }
  return mesh(material, P, U, I);
}

function cone(material, center, radius, height, phase) {
  const P = [], U = [], I = [], seg = 7;
  // Scalloped scales are both modeled and drawn, so cones read from either side.
  const profile = [[0, 0.36], [0.12, 0.85], [0.34, 1], [0.57, 0.94], [0.79, 0.73], [1, 0.1]];
  for (let s = 0; s < profile.length; s++) for (let j = 0; j <= seg; j++) {
    const [t, r] = profile[s], a = j / seg * TAU, scallop = 1 + 0.07 * Math.cos(j * 2.3 + s * 2.1 + phase);
    P.push(center[0] + Math.cos(a) * radius * r * scallop, center[1] + t * height, center[2] + Math.sin(a) * radius * r * scallop);
    U.push(j / seg, t * 2);
  }
  for (let s = 0; s < profile.length - 1; s++) for (let j = 0; j < seg; j++) {
    const a = s * (seg + 1) + j, b = a + 1, c = b + seg + 1, d = a + seg + 1;
    I.push(a, c, b, a, d, c);
  }
  const bottom = P.length / 3; P.push(...center); U.push(0.5, 0);
  const top = P.length / 3; P.push(center[0], center[1] + height, center[2]); U.push(0.5, 1);
  for (let j = 0; j < seg; j++) {
    I.push(bottom, j, j + 1);
    const k = (profile.length - 1) * (seg + 1) + j; I.push(top, k + 1, k);
  }
  return mesh(material, P, U, I);
}

function needleTuft(material, center, length, phase, species) {
  const P = [], U = [], I = [];
  // Seven rounded diamond-section needles make the leader read as a conifer.
  for (let j = 0; j < 7; j++) {
    const a = phase + j / 7 * TAU, lift = species === 'concolor' ? 1.0 : 0.76;
    const direction = unit([Math.sin(a), lift + (j % 2) * 0.30, Math.cos(a)]);
    const side = unit(cross(direction, [0, 1, 0])), other = unit(cross(direction, side));
    const tip = add(center, times(direction, length * (0.83 + (j % 3) * 0.10)));
    const middle = add(center, times(direction, length * 0.43)), r = length * 0.075;
    const base = P.length / 3;
    P.push(...center, ...add(middle, times(side, r)), ...add(middle, times(other, r * 0.60)),
      ...add(middle, times(side, -r)), ...add(middle, times(other, -r * 0.60)), ...tip);
    U.push(0.5, 0, 0, 0.4, 0.5, 0.4, 1, 0.4, 0.5, 0.4, 0.5, 1);
    for (let k = 0; k < 4; k++) {
      const a = base + 1 + k, b = base + 1 + (k + 1) % 4;
      I.push(base, b, a, base + 5, a, b);
    }
  }
  return mesh(material, P, U, I);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(256, (u, v) => {
      const side = u < 0.5 ? -1 : 1, x = Math.abs(u - 0.5);
      const needle = Math.abs(Math.sin((v - x * 0.72) * TAU * 12));
      const rib = Math.abs(u - 0.5) < 0.005 ? 0.87 : 1;
      const k = rib * (0.78 + 0.23 * Math.pow(needle, 0.36) + (noise(u, v, 32, 108) - 0.5) * 0.04 + side * 0.012);
      return times(PALETTE.sage, k);
    }),
    texture(128, (u, v) => {
      const warp = Math.sin(v * TAU * 3) * 0.016;
      const crack = Math.pow(Math.max(0, Math.sin((u + warp) * TAU * 14)), 20);
      const blister = noise(u, v * 0.6, 16, 271) > 0.84 && Math.abs(Math.sin(v * TAU * 19)) < 0.22;
      return times(mix(WOODS.walnut.base, PALETTE.sand, 0.20), 0.91 - crack * 0.18 + (blister ? 0.12 : 0) + (noise(u, v, 24, 27) - 0.5) * 0.06);
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 9), x = ((u * 7 + (row % 2) * 0.5) % 1) - 0.5, y = (v * 9) % 1;
      const line = Math.abs(y - (0.62 + 0.9 * x * x)) < 0.055;
      return times(PALETTE.ivory, (line ? 0.66 : 0.89 + y * 0.08));
    }),
  ]);
  return sharedTextures;
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = Object.keys(LOOKS).find((key) => row.short.includes(`abies-${key}-`));
  if (!species) throw new Error(`nat108: unknown fir ${row.short}`);
  const look = LOOKS[species], grown = /002-v1$/.test(row.short) || /성장|확장/.test(row.name);
  const rand = random(look.seed + (grown ? 10391 : 0));
  const first = allParts().length;
  const FOLIAGE = 0, SHADE = 1, FRESH = 2, BARK = 3, CONE = 4, BUD = 5;
  const base = times(mix(PALETTE.sage, PALETTE.teal, look.cool), look.tint);
  const coneColor = species === 'procera' || species === 'balsamea'
    ? times(PALETTE.lilac, species === 'procera' ? [0.54, 0.37, 0.62] : [0.39, 0.28, 0.40])
    : times(mix(WOODS.walnut.base, PALETTE.brass, 0.26), 0.72);
  const materials = [
    { name: `${species}: combed evergreen needles`, texture: 0, color: rgba(base) },
    { name: `${species}: shaded older sprays`, texture: 0, color: rgba(times(base, 0.79)) },
    { name: `${species}: warm fresh tips`, texture: 0, color: rgba(times(base, [1.12, 1.07, 0.91])) },
    { name: 'Fir bark with resin blisters', texture: 1 },
    { name: `${species}: upright scaled cones`, texture: 2, color: rgba(coneColor) },
    { name: 'Small ochre shoot buds', color: rgba(times(PALETTE.brass, 0.70)) },
  ];

  const tall = species === 'balsamea' ? 3.5 : species === 'procera' ? 3.7 : 3.2;
  const trunkAt = (y) => [Math.sin(y * 1.7 + look.seed) * 0.018 * y / tall, y, Math.sin(y * 2.1 + look.seed * 0.3) * 0.012];
  stem(BARK, [0, 0.06, 0.24, 0.49, 0.74, 0.96].map((t) => trunkAt(t * tall)), [0.088, 0.073, 0.053, 0.039, 0.024, 0.008], 8);
  // Root flare remains part of the tree, with no ground disc or mat.
  for (let j = 0; j < 5; j++) {
    const a = j / 5 * TAU + look.seed, r = 0.16 + rand() * 0.055;
    stem(BARK, [[Math.sin(a) * r, 0.015, Math.cos(a) * r], [Math.sin(a) * 0.09, 0.045, Math.cos(a) * 0.09], [0, 0.19, 0]], [0.014, 0.035, 0.042], 5);
  }

  const coneSites = [];
  const twist = rand() * TAU, tiers = look.tiers;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1), y = tall * (0.15 + t * 0.70);
    const storey = species === 'procera' && tier % 2 === 1 ? 0.87 : 1;
    const middleFill = species === 'balsamea' ? 0.25 : 0.16;
    const envelope = Math.pow(1 - t * 0.87, look.taper) * (1 + Math.sin(t * Math.PI) * middleFill) * storey * (grown ? 1.07 : 1);
    const count = Math.max(3, look.branches - Math.floor(t * 2.1)) + (grown && tier < 3 ? 1 : 0);
    const rotation = twist + tier * (species === 'balsamea' ? 1.39 : species === 'concolor' ? 0.81 : 1.07);
    for (let j = 0; j < count; j++) {
      const angle = rotation + j / count * TAU + (rand() - 0.5) * 0.27;
      const radius = envelope * (0.87 + rand() * 0.20) * (grown ? 1 + 0.085 * Math.sin(angle * 2.1 + 1) : 1);
      const center = trunkAt(y + (rand() - 0.5) * tall * 0.018);
      const forward = [Math.sin(angle), 0, Math.cos(angle)];
      const joint = add(center, times(forward, radius * 0.49));
      joint[1] -= radius * 0.035;
      const tip = add(center, times(forward, radius * 0.91)); tip[1] += radius * look.lift;
      stem(BARK, [center, joint, tip], [0.022 * (1 - t * 0.62), 0.014 * (1 - t * 0.5), 0.0045], 5);
      const start = add(center, times(forward, radius * 0.16)); start[1] -= radius * 0.005;
      const mat = (j + tier) % 6 === 0 ? SHADE : (j + tier * 2) % 7 === 0 ? FRESH : FOLIAGE;
      const thick = look.thick * (0.40 + radius * 0.60) * 1.24;
      spray(mat, start, angle, radius * 0.92, radius * look.width, thick, radius * look.lift, rand() * TAU);
      // Opposite ranks of side shoots distinguish fir fans from broadleaf balls.
      if (tier < tiers - 3) for (const side of [-1, 1]) {
        const offset = 0.34 + (side > 0 ? 0.18 : 0), origin = add(center, times(forward, radius * offset));
        origin[1] += thick * 0.09;
        spray((j + tier + side) % 5 === 0 ? FRESH : mat, origin, angle + side * look.forks,
          radius * 0.52, radius * look.width * 0.57, thick * 0.73, radius * (look.lift + 0.035), rand() * TAU, true);
      }
      if (tier >= tiers - 3 && tier < tiers - 1 && j % 2 === 0) {
        const origin = add(center, times(forward, radius * 0.33));
        spray(FRESH, origin, angle + 0.76, radius * 0.48, radius * look.width * 0.63, thick * 0.62, radius * 0.20, j, true);
      }
      if (tier > 2 && tier < tiers - 2) coneSites.push({ tip: add(center, times(forward, radius * 0.66)), y: center[1] + radius * look.lift * 0.54 + thick * 1.12, angle });
    }
  }

  // A living, feathered leader, rather than a bare stick above the crown.
  for (let k = 0; k < 3; k++) {
    const y = tall * (0.877 + k * 0.045), length = 0.19 - k * 0.037;
    needleTuft(k === 2 ? FRESH : FOLIAGE, trunkAt(y), length, twist + k * 0.74, species);
  }
  cone(BUD, trunkAt(tall * 0.972), 0.017, tall * 0.028, 0);
  for (let i = 0; i < look.cones; i++) {
    const site = coneSites[Math.floor((i + 0.35) / look.cones * coneSites.length)];
    if (!site) continue;
    const c = [...site.tip]; c[1] = site.y;
    if (species === 'procera' && i === look.cones - 1) {
      const top = trunkAt(tall * 0.866); c[0] = top[0] + 0.072; c[1] = top[1]; c[2] = top[2] - 0.025;
    }
    const h = species === 'procera' ? 0.24 : species === 'balsamea' ? 0.18 : 0.17;
    stem(BARK, [[c[0], c[1] - 0.08, c[2]], c], [0.008, 0.006], 4);
    cone(CONE, c, h * (species === 'balsamea' ? 0.23 : 0.28), h, i);
  }

  fit(allParts().slice(first), row);
  return { materials, textures: await textures(), bake: { rays: 32, far: 0.28, strength: 0.34 } };
}
