// Cypress / arborvitae family: solid scalloped sprays, species-specific habits,
// three shared opaque textures, and catalog-exact bounds. No leaf cards or mats.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (a, factors) => a.map((v, i) => v * factors[i]);
const linear = color => [...color.map(v => {
  const s = Math.max(0, Math.min(255, v)) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

function random(seed) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n += 0x6d2b79f5;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normals[at + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, uvs, indices };
  bounds(part);
  allParts().push(part);
  return part;
}

// Curved, tapering wood, including closed ends and a subtly fluted root flare.
function branch(material, path, radii, sides = 6, flute = 0) {
  const P = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const right = unit(cross(Math.abs(axis[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0], axis));
    const forward = cross(axis, right);
    for (let k = 0; k < sides; k++) {
      const a = k * TAU / sides, r = radii[j] * (1 + flute * Math.cos(a * 3 + j * 0.3));
      P.push(...add(path[j], add(mul(right, Math.cos(a) * r), mul(forward, Math.sin(a) * r))));
      U.push(k / sides, path[j][1] * 4);
      if (j) {
        const x = (j - 1) * sides + k, y = (j - 1) * sides + (k + 1) % sides;
        I.push(x, y, x + sides, y, y + sides, x + sides);
      }
    }
  }
  const cap = P.length / 3;
  P.push(...path[0], ...path.at(-1)); U.push(0.5, 0, 0.5, 1);
  const last = (path.length - 1) * sides;
  for (let k = 0; k < sides; k++) {
    I.push(cap, (k + 1) % sides, k);
    I.push(cap + 1, last + k, last + (k + 1) % sides);
  }
  return mesh(material, P, U, I);
}

// A closed, rounded spray with softly scalloped sides and a bent central ridge.
// Local axis follows the twig; roll turns a flat spray into an upright fan.
const FAN_OUTLINES = {
  shell: [[0, 0], [-0.30, 0.12], [-0.49, 0.34], [-0.51, 0.53], [-0.40, 0.65], [-0.32, 0.60], [-0.30, 0.82], [-0.18, 0.94], [-0.09, 0.85], [0.02, 1.04], [0.15, 0.97], [0.20, 0.78], [0.34, 0.88], [0.48, 0.75], [0.50, 0.48], [0.32, 0.18]],
  feather: [[0, 0], [-0.28, 0.18], [-0.50, 0.40], [-0.26, 0.40], [-0.44, 0.64], [-0.16, 0.58], [-0.27, 0.86], [-0.06, 0.72], [0, 1.12], [0.09, 0.78], [0.25, 0.95], [0.22, 0.65], [0.43, 0.74], [0.34, 0.46], [0.50, 0.48], [0.30, 0.20]],
  upright: [[0, 0], [-0.28, 0.18], [-0.48, 0.38], [-0.50, 0.64], [-0.42, 0.78], [-0.31, 0.68], [-0.29, 0.94], [-0.15, 1.04], [-0.04, 0.82], [0.09, 1.08], [0.23, 1.02], [0.27, 0.79], [0.39, 0.91], [0.51, 0.78], [0.48, 0.49], [0.30, 0.19]],
  folded: [[0, 0], [-0.24, 0.15], [-0.43, 0.36], [-0.45, 0.57], [-0.36, 0.71], [-0.26, 0.66], [-0.23, 0.87], [-0.13, 0.97], [-0.04, 0.86], [0.05, 1.06], [0.16, 0.97], [0.21, 0.75], [0.35, 0.88], [0.44, 0.74], [0.45, 0.46], [0.27, 0.17]],
  hatchet: [[0, 0], [-0.28, 0.10], [-0.50, 0.29], [-0.56, 0.48], [-0.50, 0.58], [-0.31, 0.56], [-0.38, 0.78], [-0.27, 0.90], [-0.10, 0.86], [0.04, 1.02], [0.22, 0.97], [0.19, 0.77], [0.43, 0.84], [0.58, 0.70], [0.55, 0.43], [0.31, 0.17]],
};

function spray(material, root, direction, length, width, thickness, { roll = 0, bend = 0, scallop = 0.08, phase = 0, rings = 5, sides = 8, profile = 'shell' } = {}) {
  const axis = unit(direction);
  const side = unit(cross(Math.abs(axis[1]) > 0.96 ? [0, 0, 1] : [0, 1, 0], axis));
  const up = unit(cross(axis, side));
  const across = add(mul(side, Math.cos(roll)), mul(up, Math.sin(roll)));
  const normal = add(mul(up, Math.cos(roll)), mul(side, -Math.sin(roll)));
  const at = t => add(root, add(mul(axis, t * length), mul(normal, bend * Math.sin(Math.PI * t * 0.75))));
  if (rings === 5) {
    // One continuous, fleshy, branched fan rather than an oval broadleaf.
    // The inset crown gives rounded shoulders; the silhouette has three soft forks.
    const outline = FAN_OUTLINES[profile];
    const P = [], U = [], I = [], n = outline.length;
    for (const inset of [false, true]) for (const [x, t] of outline) {
      const w = x * (inset ? 0.70 : 1);
      const f = inset ? 0.51 + (t - 0.51) * 0.70 : t;
      const ripple = 1 + scallop * 0.25 * Math.sin(t * TAU * 2 + phase);
      const fold = profile === 'folded' ? Math.abs(x) * thickness * 0.39 : 0;
      const droop = profile === 'hatchet' ? -Math.max(0, t - 0.60) * thickness * 0.32 : 0;
      P.push(...add(at(f), add(mul(across, w * width * ripple), mul(normal, (inset ? thickness * 0.44 : 0) + fold + droop))));
      U.push(w + 0.5, f * 1.6);
    }
    P.push(...add(at(0.52), mul(normal, thickness * 0.60)), ...add(at(0.51), mul(normal, -thickness * 0.38)));
    U.push(0.5, 0.83, 0.5, 0.82);
    for (let k = 0; k < n; k++) {
      const next = (k + 1) % n;
      I.push(k, next, n + next, k, n + next, n + k);
      I.push(n * 2, n + k, n + next, n * 2 + 1, next, k);
    }
    return mesh(material, P, U, I);
  }
  const P = [...root], U = [0.5, 0], I = [];
  for (let j = 1; j < rings; j++) {
    const theta = j * Math.PI / rings, t = (1 - Math.cos(theta)) * 0.5;
    for (let k = 0; k < sides; k++) {
      const a = k * TAU / sides;
      const lobe = 1 + scallop * Math.cos(t * TAU * 2.7 + phase) * Math.abs(Math.cos(a));
      const w = Math.sin(theta) * width * 0.5 * (0.72 + 0.54 * t) * lobe;
      const h = Math.sin(theta) * thickness * 0.5 * (1 + Math.cos(a * 2) * 0.08);
      P.push(...add(at(t), add(mul(across, Math.cos(a) * w), mul(normal, Math.sin(a) * h))));
      U.push((Math.cos(a) + 1) * 0.5, t * 2);
    }
  }
  const tip = P.length / 3; P.push(...at(1)); U.push(0.5, 2);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides;
    I.push(0, 1 + next, 1 + k);
    for (let j = 0; j < rings - 2; j++) {
      const a = 1 + j * sides + k, b = 1 + j * sides + next;
      I.push(a, b, a + sides, b, b + sides, a + sides);
    }
    const last = 1 + (rings - 2) * sides;
    I.push(tip, last + k, last + next);
  }
  return mesh(material, P, U, I);
}

let shared;
async function sharedTextures() {
  shared ??= Promise.all([
    texture(128, (u, v) => {
      const base = mix(WOODS.walnut.base, PALETTE.clay, 0.27);
      const ridge = Math.sin((u + noise(u, v, 5, 105) * 0.065) * TAU * 13);
      const fissure = Math.max(0, ridge - 0.71) * 0.25;
      return mul(base, 0.97 - fissure + (noise(u, v, 32, 35) - 0.5) * 0.09);
    }),
    texture(256, (u, v) => {
      const row = Math.floor(v * 16), x = ((u * 10 + (row % 2) * 0.5) % 1) - 0.5;
      const y = (v * 16) % 1;
      const edge = Math.abs(y - (0.28 + Math.abs(x) * 0.96));
      const scale = edge < 0.085 ? -0.055 : edge < 0.17 ? 0.028 : 0;
      const rib = Math.abs(u - 0.5) < 0.017 ? 0.035 : 0;
      return mul(PALETTE.ivory, 0.98 + scale + rib + (noise(u, v, 32, 19) - 0.5) * 0.025);
    }),
    texture(128, (u, v) => {
      const veins = Math.sin((u * 18 + Math.abs(((v * 13) % 1) - 0.5) * 0.8) * TAU);
      return mul(PALETTE.ivory, 0.985 + veins * 0.023 + (noise(u, v, 40, 75) - 0.5) * 0.025);
    }),
  ]);
  return shared;
}

const SPECIES = [
  { key: 'chamaecyparis-obtusa', profile: 'shell', label: 'Hinoki rounded shell fans', seed: 'hinoki-shells-105', green: [0.52, 0.78, 0.45], tiers: 7, length: 0.155, width: 0.136, thick: 0.064, lift: 0.09, roll: 0.08, scallop: 0.15, sway: 0.012, tip: 0.035, taper: 0.87 },
  { key: 'chamaecyparis-pisifera', profile: 'feather', label: 'Sawara fine drooping plumes', seed: 'sawara-feather-105', green: [0.47, 0.79, 0.60], tiers: 7, length: 0.172, width: 0.123, thick: 0.055, lift: -0.12, roll: 0.24, scallop: 0.09, sway: 0.025, tip: 0.055, taper: 0.91 },
  { key: 'platycladus-orientalis', profile: 'upright', label: 'Oriental upright golden-green fans', seed: 'oriental-fans-105', green: [0.68, 0.85, 0.43], tiers: 6, length: 0.153, width: 0.139, thick: 0.060, lift: 1.55, roll: 0.08, scallop: 0.13, sway: 0.017, tip: 0.038, taper: 0.68 },
  { key: 'thuja-occidentalis', profile: 'folded', label: 'Western compact folded sprays', seed: 'western-curls-105', green: [0.51, 0.80, 0.45], tiers: 7, length: 0.158, width: 0.126, thick: 0.060, lift: 0.22, roll: 0.39, scallop: 0.11, sway: 0.018, tip: 0.042, taper: 0.83 },
  { key: 'thujopsis-dolabrata', profile: 'hatchet', label: 'Hiba broad drooping hatchet sprays', seed: 'hiba-hatchets-105', green: [0.43, 0.74, 0.50], tiers: 6, length: 0.184, width: 0.153, thick: 0.066, lift: -0.24, roll: 0.10, scallop: 0.18, sway: 0.021, tip: 0.047, taper: 0.72 },
];

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key));
  if (!spec) throw new Error(`Unknown nat105 species: ${row.short}`);
  const grown = /성장|가지 확장/.test(row.name) || /-002-/.test(row.short);
  const rng = random(`${spec.seed}/${grown ? 'expanded' : 'basic'}`);
  const range = (a, b) => a + (b - a) * rng();
  const green = tint(PALETTE.sage, spec.green);
  const leafTexture = spec.key.includes('pisifera') ? 2 : 1;
  const materials = [
    { name: 'Warm fissured cypress bark', texture: 0 },
    { name: spec.label, texture: leafTexture, color: linear(green) },
    { name: 'Sunlit mature green fans', texture: leafTexture, color: linear(mul(green, 1.10)) },
    { name: 'Fresh green growing tips', texture: leafTexture, color: linear(mix(mul(green, 1.15), tint(PALETTE.sage, [0.68, 0.86, 0.40]), 0.22)) },
    { name: 'Shaded green inner sprays', texture: leafTexture, color: linear(mul(green, 0.87)) },
    { name: 'Small woody seed cones', texture: 0, color: linear(mix(PALETTE.sand, WOODS.oak.base, 0.55)) },
  ];

  const phase = range(0, TAU), lean = grown ? 1.45 : 1;
  const trunkAt = y => [Math.sin(y * 4.6 + phase) * spec.sway * y * lean, y, Math.sin(y * 3.3 + phase * 1.3) * spec.sway * y];
  const trunkPath = [0.020, 0.10, 0.27, 0.48, 0.70, 0.88, 0.97].map(trunkAt);
  branch(0, trunkPath, [0.036, 0.024, 0.019, 0.014, 0.009, 0.004, 0.001], 8, 0.12);
  for (let r = 0; r < 5; r++) {
    const a = phase + r * TAU / 5 + range(-0.13, 0.13), radius = range(0.065, 0.092);
    branch(0, [[Math.cos(a) * radius, 0.005, Math.sin(a) * radius], [Math.cos(a) * 0.034, 0.036, Math.sin(a) * 0.034], trunkAt(0.10)], [0.008, 0.019, 0.015], 6);
  }

  const twigEnds = [];
  for (let tier = 0; tier < spec.tiers; tier++) {
    const t = tier / (spec.tiers - 1), level = 0.17 + t * 0.64;
    const count = Math.max(3, Math.round(5 - t * 2 + (grown && tier % 2 === 0 ? 1 : 0)));
    const radius = (0.29 * (1 - t * 0.88) ** spec.taper + 0.005) * (grown ? 1.04 : 1);
    const yaw = phase + tier * (spec.key.includes('orientalis') ? 1.11 : 1.72) + range(-0.22, 0.22);
    for (let arm = 0; arm < count; arm++) {
      const a = yaw + arm * TAU / count + range(-0.13, 0.13);
      const radial = [Math.cos(a), 0, Math.sin(a)], lateral = [-Math.sin(a), 0, Math.cos(a)];
      const y = level + range(-0.023, 0.023), span = radius * range(0.87, 1.08);
      const origin = trunkAt(y - 0.044), center = trunkAt(y);
      const elbow = add(center, add(mul(radial, span * 0.40), [0, -0.025, 0]));
      const twigReach = spec.profile === 'upright' ? 0.68 : 0.87;
      const end = add(center, add(mul(radial, span * twigReach), [0, 0.006 + spec.lift * 0.016, 0]));
      const radiusWood = (0.0085 - t * 0.004) * (grown ? 1.13 : 1);
      branch(0, [origin, elbow, end], [radiusWood * 1.25, radiusWood * 0.74, 0.0017], 6);
      const scale = (1 - t * 0.43) * range(0.92, 1.07);
      for (let s = 0; s < 3; s++) {
        const offset = s === 0 ? 0 : (s === 1 ? -1 : 1);
        const root = add(center, add(mul(radial, span * (s === 0 ? 0.24 : 0.55)), add(mul(lateral, offset * spec.width * 0.22 * scale), [0, (s - 1) * 0.008, 0])));
        const dir = add(radial, add(mul(lateral, offset * 0.50), [0, spec.lift + range(-0.10, 0.14), 0]));
        const mat = (tier + arm + s) % 5 === 0 ? 2 : (s === 0 && arm % 3 === 0 ? 4 : 1);
        const options = { profile: spec.profile, roll: spec.roll + range(-0.26, 0.26), bend: spec.key.includes('occidentalis') ? 0.013 * scale : -0.005 * scale, scallop: spec.scallop, phase: a };
        const length = spec.length * scale * (s === 0 ? 0.93 : 1.04);
        spray(mat, root, dir, length, spec.width * scale, spec.thick * scale, options);
        if (s > 0) {
          const tipRoot = add(root, mul(unit(dir), length * 0.72));
          const tipDirection = add(dir, add(mul(lateral, offset * 0.19), [0, 0.15, 0]));
          spray(3, tipRoot, tipDirection, spec.tip * scale, spec.width * 0.31 * scale, spec.thick * 0.45 * scale, { ...options, sides: 8, rings: 3 });
          if (arm % 2 === 0 && tier > 0 && tier < 5 && s === 2) twigEnds.push(add(root, mul(unit(dir), length * 0.57)));
        }
      }
    }
  }

  // A leafy, tapered leader rather than an exposed cut pole.
  for (let j = 0; j < 7; j++) {
    const a = phase + j * 2.39996, y = 0.825 + j * 0.022;
    const dir = [Math.cos(a) * 0.54, 1, Math.sin(a) * 0.54];
    spray(j % 3 === 0 ? 3 : 2, trunkAt(y), dir, 0.085 - j * 0.006, spec.width * (0.55 - j * 0.047), spec.thick * 0.63, { profile: spec.profile, roll: a, scallop: spec.scallop, bend: 0.003 });
  }
  for (let c = 0; c < Math.min(5, twigEnds.length); c++) {
    const root = twigEnds[Math.floor((c + 0.5) * twigEnds.length / 5)];
    const narrow = spec.key.includes('occidentalis');
    spray(5, add(root, [0, 0.008, 0]), [0.1, 1, 0.05], narrow ? 0.026 : 0.020, narrow ? 0.012 : 0.020, 0.017, { rings: 3, sides: 6, scallop: 0.11 });
  }

  // Scale all visible vertices, including roots and tips, into the exact catalog box.
  const parts = allParts();
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  const scale = target.map((v, k) => v / (hi[k] - lo[k]));
  const middle = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - middle[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    bounds(part);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`nat105 point budget exceeded: ${points}`);
  return { materials, textures: await sharedTextures() };
}
