// Five juniper species, each with its own branching habit and basic / expanded form.
// Opaque, closed foliage volumes; three identical small RGB textures across the family.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const multiply = (colour, factors) => colour.map((value, k) => value * (Array.isArray(factors) ? factors[k] : factors));
const mix = (a, b, t) => a.map((value, k) => value * (1 - t) + b[k] * t);
const rgba = colour => [...colour.map(value => Math.max(0, Math.min(1, value / 255))), 1];
const add = (a, b) => a.map((value, k) => value + b[k]);
const sub = (a, b) => a.map((value, k) => value - b[k]);
const scale = (a, factor) => a.map(value => value * factor);
const normalize = a => scale(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

function hash(text) {
  let value = 2166136261;
  for (const character of text) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return value >>> 0;
}

function random(seed) {
  let state = seed;
  return () => {
    state += 0x6D2B79F5;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const SPECIES = {
  chinensis: { korean: '향나무', colour: multiply(PALETTE.sage, [0.48, 0.70, 0.42]), levels: 5, arms: 4, bottom: 0.20, spread: 0.69, puff: [0.27, 0.063, 0.25], texture: 0, habit: 'cloud', bark: 'oak' },
  rigida: { korean: '노간주나무', colour: multiply(PALETTE.sage, [0.66, 0.75, 0.35]), levels: 6, arms: 3, bottom: 0.19, spread: 0.70, puff: [0.26, 0.075, 0.22], texture: 1, habit: 'needle', bark: 'walnut' },
  communis: { korean: '두송', colour: multiply(PALETTE.sage, [0.39, 0.68, 0.46]), levels: 4, arms: 4, bottom: 0.16, spread: 0.79, puff: [0.28, 0.105, 0.25], texture: 1, habit: 'spreading', bark: 'oak' },
  virginiana: { korean: '연필향나무', colour: multiply(PALETTE.teal, [0.53, 0.72, 0.41]), levels: 7, arms: 3, bottom: 0.15, spread: 0.76, puff: [0.29, 0.064, 0.26], texture: 0, habit: 'spire', bark: 'walnut' },
  scopulorum: { korean: '록키산향나무', colour: multiply(PALETTE.teal, [0.49, 0.80, 0.55]), levels: 7, arms: 3, bottom: 0.17, spread: 0.74, puff: [0.27, 0.069, 0.26], texture: 0, habit: 'upright', bark: 'oak' },
};

function bounds(part) {
  part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
    part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
  }
  return part;
}

function register(material, positions, normals, uvs, indices) {
  const part = bounds({ material, positions, normals, uvs, indices });
  allParts().push(part);
  return part;
}

// Smooth scalloped ellipsoids. Distinct aspect ratios and tip tufts distinguish scales from needles.
function foliage(material, centre, radii, phase = 0, detail = 1, tilt = 0) {
  const segments = detail === 0 ? 8 : 10, rings = detail === 0 ? 4 : 6;
  const P = [], N = [], U = [], I = [];
  const cosine = Math.cos(tilt), sine = Math.sin(tilt);
  const place = (p, normal, u, v) => {
    const turn = vector => [vector[0], vector[1] * cosine - vector[2] * sine, vector[1] * sine + vector[2] * cosine];
    P.push(...add(centre, turn(p))); N.push(...normalize(turn(normal))); U.push(u, v);
  };
  place([0, radii[1], 0], [0, 1, 0], 0.5, 0);
  for (let j = 1; j < rings; j++) {
    const theta = Math.PI * j / rings, y = Math.cos(theta), radial = Math.sin(theta);
    for (let i = 0; i <= segments; i++) {
      const angle = TAU * i / segments;
      const ripple = 1 + 0.065 * Math.cos(angle * 3 + phase) * radial + 0.025 * Math.sin(theta * 3 + angle * 2 + phase);
      const q = [Math.cos(angle) * radial * ripple, y, Math.sin(angle) * radial * ripple];
      place(q.map((value, k) => value * radii[k]), q.map((value, k) => value / radii[k]), i / segments, j / rings);
    }
  }
  const bottom = P.length / 3;
  place([0, -radii[1], 0], [0, -1, 0], 0.5, 1);
  for (let i = 0; i < segments; i++) I.push(0, 1 + i + 1, 1 + i);
  for (let j = 0; j < rings - 2; j++) for (let i = 0; i < segments; i++) {
    const a = 1 + j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const last = 1 + (rings - 2) * (segments + 1);
  for (let i = 0; i < segments; i++) I.push(last + i, last + i + 1, bottom);
  return register(material, P, N, U, I);
}

// A tapering bent branch, with continuous smooth normals and a closed base and tip.
function branch(material, path, radii, segments = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const direction = normalize(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const first = normalize(cross(direction, Math.abs(direction[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const second = normalize(cross(direction, first));
    for (let i = 0; i <= segments; i++) {
      const angle = TAU * i / segments, n = add(scale(first, Math.cos(angle)), scale(second, Math.sin(angle)));
      P.push(...add(path[j], scale(n, radii[j]))); N.push(...n); U.push(i / segments, j / (path.length - 1) * 3);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const end of [0, path.length - 1]) {
    const at = P.length / 3;
    P.push(...path[end]); N.push(...normalize(sub(path[end], path[end ? end - 1 : 1]))); U.push(0.5, end ? 1 : 0);
    for (let i = 0; i < segments; i++) {
      const a = end * (segments + 1) + i;
      I.push(...(end ? [at, a, a + 1] : [at, a + 1, a]));
    }
  }
  return register(material, P, N, U, I);
}

// A closed, soft lance / scale fan, only sixteen points, never an alpha card.
function shoot(material, start, end, width, thickness) {
  const direction = normalize(sub(end, start));
  const right = normalize(cross(direction, Math.abs(direction[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0]));
  const front = normalize(cross(right, direction));
  const P = [...start], N = scale(direction, -1), U = [0.5, 0], I = [];
  for (const t of [0.29, 0.64]) for (let i = 0; i <= 6; i++) {
    const angle = TAU * i / 6, radius = t < 0.5 ? 0.87 : 0.70;
    const offset = add(scale(right, Math.cos(angle) * width * radius), scale(front, Math.sin(angle) * thickness * radius));
    P.push(...add(mix(start, end, t), offset));
    N.push(...normalize(add(add(scale(right, Math.cos(angle) / width), scale(front, Math.sin(angle) / thickness)), scale(direction, (t - 0.47) / width))));
    U.push(i / 6, t);
  }
  const tip = P.length / 3;
  P.push(...end); N.push(...direction); U.push(0.5, 1);
  for (let i = 0; i < 6; i++) {
    I.push(0, i + 1, i + 2);
    const a = 1 + i, b = a + 7;
    I.push(a, b, a + 1, a + 1, b, b + 1);
    I.push(b, tip, b + 1);
  }
  return register(material, P, N, U, I);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const columns = u * 11, stagger = Math.floor(v * 12) % 2 * 0.5;
      const x = ((columns + stagger) % 1) - 0.5, y = (v * 12) % 1;
      const scaleVein = Math.max(0, 1 - Math.abs(Math.abs(x) - (1 - y) * 0.34) * 21) * 0.065;
      const edge = Math.pow(Math.abs(x) * 2, 6) * 0.045;
      return multiply(PALETTE.white, 0.89 + scaleVein - edge + (fbm(u, v, 8, 107) - 0.5) * 0.055);
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 10), offset = ((u * 10 + row * 0.47) % 1) - 0.5;
      const tip = (v * 10) % 1, slant = Math.abs(offset - (tip - 0.5) * 0.55);
      const vein = Math.max(0, 1 - slant * 23) * 0.10;
      return multiply(PALETTE.white, 0.90 + vein - Math.max(0, 1 - Math.abs(offset + 0.13) * 18) * 0.065 + (noise(u, v, 56, 71) - 0.5) * 0.025);
    }),
    texture(128, (u, v) => {
      const warp = (fbm(u, v, 4, 117) - 0.5) * 0.065;
      const ridge = Math.sin((u + warp) * TAU * 14 + Math.sin(v * TAU * 2) * 0.35) * 0.5 + 0.5;
      const bark = mix(WOODS.walnut.base, WOODS.oak.base, 0.38);
      return multiply(bark, 0.94 - Math.pow(ridge, 9) * 0.24 + (fbm(u, v, 12, 18) - 0.5) * 0.10);
    }),
  ]);
  return sharedTextures;
}

function fit(row, firstPart) {
  const parts = allParts().slice(firstPart);
  const low = [0, 1, 2].map(k => Math.min(...parts.map(part => part.box.min[k])));
  const high = [0, 1, 2].map(k => Math.max(...parts.map(part => part.box.max[k])));
  const ratio = [row.w, row.h, row.d].map((extent, k) => extent / (high[k] - low[k]));
  const centre = [(high[0] + low[0]) / 2, low[1], (high[2] + low[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = normalize([0, 1, 2].map(k => part.normals[i + k] / ratio[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - centre[k]) * ratio[k];
        part.normals[i + k] = n[k];
      }
    }
    bounds(part);
  }
  const points = parts.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds family budget`);
}

export default async function make(row) {
  const species = Object.keys(SPECIES).find(key => row.short.includes(`juniperus-${key}-`)) || Object.keys(SPECIES).find(key => row.name.startsWith(SPECIES[key].korean));
  if (!species) throw new Error(`Unknown juniper: ${row.name} / ${row.short}`);
  const look = SPECIES[species], mature = /성장|확장|002/.test(row.name + row.short);
  const rng = random(hash(species) ^ hash(row.short)), firstPart = allParts().length;
  const H = row.h, W = row.w / 2, D = row.d / 2;
  const BARK = 0, LEAF = 1, LIGHT = 2, DEEP = 3, TIP = 4, BERRY = 5;
  const chooseLeaf = () => rng() < 0.22 ? LIGHT : rng() < 0.20 ? DEEP : LEAF;
  const at = (x, y, z) => [x * W, y * H, z * D];
  const phase = rng() * TAU;
  const bend = species === 'communis' ? 0.10 : species === 'chinensis' ? 0.065 : 0.035;
  const trunkAt = t => at(Math.sin(t * 3.7 + phase) * bend * t, t, Math.sin(t * 4.4 + phase + 1) * bend * t);
  const trunkPath = [at(0, 0, 0), trunkAt(0.12), trunkAt(0.34), trunkAt(0.59), trunkAt(0.82), trunkAt(0.98)];
  branch(BARK, trunkPath, [0.028, 0.021, 0.016, 0.010, 0.005, 0.0014].map(radius => radius * H), 8);
  for (let i = 0; i < 5; i++) {
    const angle = phase + i * TAU / 5 + rng() * 0.25;
    branch(BARK, [at(Math.cos(angle) * 0.13, 0.012, Math.sin(angle) * 0.13), at(Math.cos(angle) * 0.06, 0.023, Math.sin(angle) * 0.06), trunkAt(0.065)], [0.0035, 0.012, 0.015].map(radius => radius * H), 5);
  }

  if (look.habit === 'spreading') {
    for (const side of [-1, 1]) {
      const a = at(side * 0.13, 0.49, side * 0.09), b = at(side * 0.22, 0.69, side * 0.13);
      branch(BARK, [trunkAt(0.11), a, b], [0.015, 0.008, 0.002].map(radius => radius * H), 6);
    }
  }

  const levels = look.levels + (mature ? 1 : 0);
  const armCount = look.arms;
  for (let level = 0; level < levels; level++) {
    const t = level / levels, y = look.bottom + t * (0.91 - look.bottom);
    const crownProfile = look.habit === 'cloud' ? 0.94 - t * 0.19 + Math.sin(t * Math.PI) * 0.12
      : look.habit === 'needle' ? 0.92 - t * 0.27 + Math.sin(t * Math.PI) * 0.12
      : Math.pow(1 - t, look.habit === 'spreading' ? 0.49 : look.habit === 'spire' ? 0.67 : 0.80);
    const radius = look.spread * crownProfile;
    const size = 1 - t * (look.habit === 'cloud' ? 0.36 : look.habit === 'needle' ? 0.43 : look.habit === 'spire' ? 0.52 : 0.57);
    const origin = trunkAt(y - 0.045);
    const core = add(trunkAt(y + 0.018), at(0.01, 0, -0.015));
    const cushionAspect = look.habit === 'cloud' ? 0.59 : look.habit === 'needle' ? 0.78 : look.habit === 'spreading' ? 0.67 : look.habit === 'spire' ? 0.56 : 0.70;
    const puffHeight = Math.min(H * look.puff[1], W * look.puff[0] * cushionAspect);
    const coreWidth = look.habit === 'spire' || look.habit === 'upright' ? 1.13 : 0.99;
    foliage(level % 2 ? DEEP : LEAF, core, [W * look.puff[0] * size * coreWidth, puffHeight * size, D * look.puff[2] * size * coreWidth], phase + level, 1);
    const extraArm = species === 'rigida' ? level % 2 === 0 : species === 'virginiana' ? level < 3 : species === 'scopulorum' ? level % 3 === 0 : false;
    const arms = armCount + (extraArm ? 1 : 0);
    const turn = { chinensis: 2.399963, rigida: 1.91, communis: 2.17, virginiana: 2.67, scopulorum: 1.73 }[species];
    for (let arm = 0; arm < arms; arm++) {
      const angle = phase + arm * TAU / arms + level * turn + (rng() - 0.5) * 0.35;
      const stretch = radius * (0.89 + rng() * 0.20), lift = (rng() - 0.35) * 0.035;
      const dy = look.habit === 'needle' ? -0.017 : look.habit === 'upright' ? 0.025 : 0.002;
      const end = at(Math.cos(angle) * stretch, y + lift + dy, Math.sin(angle) * stretch);
      const middle = mix(origin, end, 0.56); middle[1] -= H * (look.habit === 'cloud' ? 0.015 : 0.027);
      branch(BARK, [origin, middle, end], [H * 0.0085 * size, H * 0.0048 * size, H * 0.0016], 5);
      const puffSize = size * (0.88 + rng() * 0.24);
      const radii = [W * look.puff[0] * puffSize, puffHeight * puffSize, D * look.puff[2] * puffSize];
      foliage(chooseLeaf(), end, radii, phase + level + arm * 2.1, 1, look.habit === 'needle' ? 0.14 : 0);
      for (const sign of [-1, 1]) {
        const sideAngle = angle + sign * 1.30;
        const shoulder = add(mix(middle, end, 0.91), at(Math.cos(sideAngle) * look.puff[0] * puffSize * 0.77, 0.020 * size, Math.sin(sideAngle) * look.puff[2] * puffSize * 0.77));
        foliage(chooseLeaf(), shoulder, [radii[0] * 0.66, radii[1] * (look.habit === 'needle' ? 1.13 : 0.84), radii[2] * 0.67], phase + arm + sign, 0, sign * 0.16);
        if (sign > 0) branch(BARK, [middle, shoulder], [H * 0.0038 * size, H * 0.0013], 5);
      }
      const shootCount = look.habit === 'cloud' ? ((arm + level) % 2 === 0 ? 1 : 0) : 2;
      for (let tip = 0; tip < shootCount; tip++) {
        const needle = look.habit === 'needle', spire = look.habit === 'spire';
        const tipAngle = angle + (tip ? 0.42 : -0.36);
        const start = add(end, at(Math.cos(tipAngle) * 0.07 * size, (needle ? -0.010 : 0.018) * size, Math.sin(tipAngle) * 0.07 * size));
        const finish = add(start, at(Math.cos(tipAngle) * (needle ? 0.13 : 0.065) * size, (needle ? -0.075 : spire ? 0.067 : 0.048) * size, Math.sin(tipAngle) * (needle ? 0.13 : 0.065) * size));
        const width = H * (needle ? 0.010 : spire ? 0.011 : look.habit === 'upright' ? 0.014 : 0.012) * size;
        shoot(tip ? LIGHT : TIP, start, finish, width, width * (needle ? 0.72 : 0.34));
      }
      if (level < 2 && arm === 1) {
        const fruitPosition = add(end, at(0.04, -0.025, 0.13));
        for (let fruit = 0; fruit < 3; fruit++) foliage(BERRY, add(fruitPosition, at((fruit - 1) * 0.023, fruit % 2 * -0.011, 0)), [H * 0.0075, H * 0.008, H * 0.0075], fruit, 0);
      }
    }
  }
  const broadTop = look.habit === 'cloud' || look.habit === 'needle' || look.habit === 'spreading';
  const leader = trunkAt(broadTop ? 0.93 : 0.955);
  foliage(LIGHT, leader, [W * (broadTop ? 0.24 : 0.10), H * (broadTop ? 0.045 : 0.046), D * (broadTop ? 0.21 : 0.10)], phase, 1, 0.06);
  if (broadTop) for (const side of [-1, 1]) {
    const tipAt = add(leader, at(side * 0.14, 0.020, side * 0.025));
    foliage(side > 0 ? TIP : LEAF, tipAt, [W * 0.13, H * 0.038, D * 0.13], phase, 0, side * -0.17);
  } else for (let tip = 0; tip < 3; tip++) {
    const angle = phase + tip * TAU / 3;
    const start = add(leader, at(Math.cos(angle) * 0.045, 0.010, Math.sin(angle) * 0.045));
    const finish = add(start, at(Math.cos(angle) * 0.037, tip === 0 ? 0.069 : 0.047, Math.sin(angle) * 0.037));
    shoot(tip ? LEAF : TIP, start, finish, H * 0.010, H * 0.004);
  }

  fit(row, firstPart);
  const leaf = look.colour;
  return {
    materials: [
      { name: `${look.korean} · fibrous bark`, texture: 2, color: rgba(look.bark === 'walnut' ? multiply(PALETTE.white, 0.88) : PALETTE.white) },
      { name: `${look.korean} · ${look.texture ? 'needle' : 'scale'} foliage`, texture: look.texture, color: rgba(leaf) },
      { name: 'sunlit green sprays', texture: look.texture, color: rgba(multiply(leaf, [1.10, 1.08, 1.015])) },
      { name: 'inner green sprays', texture: look.texture, color: rgba(multiply(leaf, 0.85)) },
      { name: 'fresh green tips', texture: look.texture, color: rgba(multiply(leaf, [1.15, 1.12, 0.96])) },
      { name: 'small juniper seed cones', color: rgba(multiply(mix(PALETTE.navy, PALETTE.lilac, 0.13), [0.63, 0.67, 0.79])) },
    ],
    textures: await textures(),
    bake: { rays: 24, far: Math.min(0.34, H * 0.07), strength: 0.30 },
  };
}
