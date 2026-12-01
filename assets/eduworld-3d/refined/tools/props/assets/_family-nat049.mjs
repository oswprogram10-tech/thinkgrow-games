// Wetland family: five Typha, three Sparganium, four Equisetum species, two habits each.
// Every visible surface is opaque geometry. Palette-based tints keep natural greens saturated.
import { texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { stem, blade, capsule, bur, sweep, fit } from './_family-nat049-geometry.mjs';

const TAU = Math.PI * 2;
const blend = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const tint = (a, factors) => a.map((v, k) => Math.min(255, v * factors[k]));
const color = a => [...a.map(v => v / 255), 1];
const greener = (r, g, b) => tint(PALETTE.sage, [r, g, b]);
function hash(s) { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
function random(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SPECIES = {
  'typha-orientalis': { type: 'typha', leaf: greener(0.48, 0.73, 0.35), width: 0.040, head: 0.034, headLength: 0.20, shoots: 4, reach: 0.31, phase: 0.12, seed: blend(WOODS.walnut.base, PALETTE.clay, 0.24) },
  'typha-angustifolia': { type: 'typha', leaf: greener(0.43, 0.70, 0.38), width: 0.024, head: 0.023, headLength: 0.22, shoots: 5, reach: 0.30, phase: 0.65, seed: blend(WOODS.walnut.base, PALETTE.brass, 0.13) },
  'typha-latifolia': { type: 'typha', leaf: greener(0.42, 0.67, 0.28), width: 0.056, head: 0.042, headLength: 0.19, shoots: 4, reach: 0.30, phase: 1.45, seed: tint(WOODS.walnut.base, [0.90, 0.90, 0.83]) },
  'typha-minima': { type: 'typha', leaf: greener(0.57, 0.78, 0.32), width: 0.023, head: 0.039, headLength: 0.12, shoots: 5, reach: 0.30, phase: 2.1, seed: blend(WOODS.walnut.base, PALETTE.brass, 0.32) },
  'typha-laxmannii': { type: 'typha', leaf: greener(0.53, 0.74, 0.29), width: 0.029, head: 0.030, headLength: 0.15, shoots: 4, reach: 0.36, phase: 2.75, seed: blend(WOODS.walnut.base, PALETTE.clay, 0.42) },
  'sparganium-erectum': { type: 'sparganium', leaf: greener(0.49, 0.74, 0.28), width: 0.046, radius: 0.043, shoots: 3, reach: 0.36, phase: 0.4, seed: blend(PALETTE.sand, PALETTE.butter, 0.48) },
  'sparganium-emersum': { type: 'sparganium', leaf: greener(0.44, 0.72, 0.36), width: 0.027, radius: 0.032, shoots: 4, reach: 0.40, phase: 1.6, seed: blend(PALETTE.cream, PALETTE.brass, 0.28) },
  'sparganium-eurycarpum': { type: 'sparganium', leaf: greener(0.44, 0.68, 0.24), width: 0.059, radius: 0.051, shoots: 3, reach: 0.35, phase: 2.7, seed: blend(PALETTE.butter, PALETTE.brass, 0.28) },
  'equisetum-arvense': { type: 'equisetum', leaf: greener(0.56, 0.77, 0.27), shoots: 5, tiers: 7, branches: 6, reach: 0.27, phase: 0.3, stem: 0.0072, plume: 0.85 },
  'equisetum-hyemale': { type: 'equisetum', leaf: greener(0.35, 0.64, 0.30), shoots: 7, tiers: 7, branches: 3, reach: 0.14, phase: 1.4, stem: 0.0110, plume: 0.25 },
  'equisetum-fluviatile': { type: 'equisetum', leaf: greener(0.45, 0.72, 0.38), shoots: 6, tiers: 6, branches: 4, reach: 0.25, phase: 2.2, stem: 0.0084, plume: 0.55 },
  'equisetum-telmateia': { type: 'equisetum', leaf: greener(0.51, 0.71, 0.24), shoots: 5, tiers: 8, branches: 6, reach: 0.30, phase: 3.1, stem: 0.0112, plume: 1 },
};

// Identical pixels are shared by the entire family; only material tints and geometry vary.
let sharedTextures;
async function textures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const ridge = Math.exp(-Math.pow(Math.sin(u * TAU) * 14, 2));
      const fine = Math.cos(u * TAU * 24 + Math.sin(v * TAU) * 0.2) * 0.018;
      const mottled = (noise(u, v, 12, 49) - 0.5) * 0.045;
      return PALETTE.ivory.map(c => c * (0.93 + ridge * 0.07 + fine + mottled));
    }),
    texture(128, (u, v) => {
      const grain = noise(u, v, 96, 149), tufts = noise(u, v, 24, 249);
      return PALETTE.ivory.map(c => c * (0.86 + grain * 0.11 + tufts * 0.05));
    }),
    texture(128, (u, v) => {
      const ribs = Math.pow(0.5 + 0.5 * Math.cos(u * TAU * 12), 4) * 0.075;
      const node = ((v * 7) % 1) < 0.075 ? 0.08 : 0;
      return PALETTE.ivory.map(c => c * (0.98 - ribs - node));
    }),
  ]);
}

function roots(cfg, wide, rng) {
  const count = cfg.shoots + (wide ? 1 : 0), out = [];
  for (let i = 0; i < count; i++) {
    const a = cfg.phase + i * 2.399963 + (rng() - 0.5) * 0.45;
    const r = (i === 0 ? 0.045 : 0.12 + rng() * 0.10) * (wide ? 1.30 : 1);
    out.push({ base: [Math.cos(a) * r, 0, Math.sin(a) * r * (wide ? 0.94 : 0.78)],
      a, h: i === 0 ? 1 : 0.76 + rng() * 0.20 });
  }
  return out;
}

function cattails(cfg, wide, rng) {
  for (const [i, shoot] of roots(cfg, wide, rng).entries()) {
    const { base, a, h } = shoot, lean = 0.018 + rng() * 0.030;
    const at = y => [base[0] + Math.cos(a) * lean * y, y, base[2] + Math.sin(a) * lean * y];
    const headTop = h - 0.033, headBottom = headTop - cfg.headLength * (0.90 + rng() * 0.15);
    stem(2, base, at(headTop + 0.027), 0.0065, 0.0035, 7);
    capsule(3, at(headBottom), at(headTop), cfg.head * (0.91 + rng() * 0.15), { sides: 10, round: cfg.headLength < 0.16 ? 0.26 : 0.15 });
    // Fine male spike above the velvety female head; angustifolia has a visible gap.
    const gap = cfg.head < 0.025 ? 0.026 : 0.006;
    capsule(4, at(headTop + gap), at(headTop + gap + 0.028), cfg.head * 0.17, { sides: 6, round: 0.25 });
    for (let j = 0; j < 5; j++) {
      const la = a + j * 2.35 + (rng() - 0.5) * 0.5;
      const reach = cfg.reach * (0.63 + rng() * 0.48) * (wide ? 1.13 : 1);
      const height = h * (0.63 + rng() * 0.27);
      blade((i + j) % 4 === 0 ? 1 : 0, [base[0], 0.007, base[2]], la, height, reach, cfg.width * (0.85 + rng() * 0.30), 0.08 + rng() * 0.09, (rng() - 0.5) * 0.26);
    }
    // Young central blade and a warmer folded basal sheath.
    blade(1, base, a + 0.5, h * 0.72, 0.07, cfg.width * 0.66, 0.03);
    blade(5, base, a - 0.6, 0.12, 0.035, cfg.width * 0.8, 0.10);
  }
}

function burReeds(cfg, wide, rng) {
  for (const [i, shoot] of roots(cfg, wide, rng).entries()) {
    const { base, a, h } = shoot;
    const at = y => [base[0] + Math.cos(a) * y * 0.045, y, base[2] + Math.sin(a) * y * 0.045];
    stem(2, base, at(h * 0.92), 0.009, 0.004, 7);
    // Rounded fertile burs, spaced along an asymmetric zigzag upper flower stalk.
    for (let b = 0; b < 3; b++) {
      const y = h * (0.63 + b * 0.115), ba = a + b * 2.25;
      const len = (b === 2 ? 0.035 : 0.08 + rng() * 0.055) * (wide ? 1.1 : 1);
      const start = at(y), center = [start[0] + Math.cos(ba) * len, y + h * 0.050, start[2] + Math.sin(ba) * len];
      stem(2, start, center, 0.005, 0.0035, 5);
      const radius = cfg.radius * (b === 2 ? 0.72 : 1) * (0.9 + rng() * 0.18);
      bur(b === 2 ? 4 : 3, center, radius, ba);
    }
    for (let j = 0; j < 4; j++) {
      const y = j < 2 ? 0.008 : h * (0.20 + (j - 2) * 0.19), la = a + j * 2.15;
      blade((j + i) % 3 === 0 ? 1 : 0, at(y), la, h * (j < 2 ? 0.66 : 0.24), cfg.reach * (0.72 + rng() * 0.3), cfg.width, 0.24, 0.12);
    }
    blade(5, base, a + 1.2, 0.13, 0.04, cfg.width * 0.72, 0.1);
  }
}

function horsetails(cfg, wide, rng) {
  const shoots = roots(cfg, wide, rng);
  for (const [i, shoot] of shoots.entries()) {
    const { base, h, a } = shoot, lean = 0.028 + rng() * 0.035;
    const at = y => [base[0] + Math.cos(a) * lean * y ** 1.4, y, base[2] + Math.sin(a) * lean * y ** 1.4];
    const path = [], radii = [];
    for (let n = 0; n <= cfg.tiers + 1; n++) {
      const t = n / (cfg.tiers + 1);
      path.push(at(h * t)); radii.push(cfg.stem * (1 - t * 0.40));
    }
    sweep(2, path, radii, { sides: 7, repeat: cfg.tiers / 7 });
    for (let n = 1; n <= cfg.tiers; n++) {
      const t = n / (cfg.tiers + 1), y = h * t, r = cfg.stem * (1 - t * 0.40);
      // Dark sheaths and lighter lips make the jointed stems readable at game distance.
      capsule(5, at(y - 0.006), at(y + 0.005), r * 1.30, { sides: 7, round: 0.18 });
      const length = cfg.reach * Math.sin(t * Math.PI) ** 0.65 * (0.84 + rng() * 0.25);
      const number = cfg.branches;
      // Keep some sparse lateral sprays on hyemale to retain the source model's silhouette.
      if (cfg.plume < 0.3 && n % 2 === 0) continue;
      for (let k = 0; k < number; k++) {
        const angle = a + k * TAU / number + n * 0.27, lift = length * (0.48 + cfg.plume * 0.15);
        const start = at(y), bend = [start[0] + Math.cos(angle) * length * 0.68, y + lift * 0.55, start[2] + Math.sin(angle) * length * 0.68];
        const end = [start[0] + Math.cos(angle) * length, y + lift, start[2] + Math.sin(angle) * length];
        sweep((i + k + n) % 4 === 0 ? 1 : 0, [start, bend, end], [cfg.stem * 0.40, cfg.stem * 0.27, cfg.stem * 0.055], { sides: 4, repeat: 1 });
      }
    }
    capsule(i % 3 === 0 ? 4 : 1, at(h - 0.010), at(h + 0.029), cfg.stem * 0.93, { sides: 7, round: 0.35 });
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(s => row.short.includes(s));
  if (!key) throw new Error(`Unsupported wetland species: ${row.short}`);
  const cfg = SPECIES[key], wide = /넓게|퍼진/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(hash(key) ^ (wide ? 0x29a4b : 0x14c31));
  if (cfg.type === 'typha') cattails(cfg, wide, rng);
  else if (cfg.type === 'sparganium') burReeds(cfg, wide, rng);
  else horsetails(cfg, wide, rng);
  fit(row);
  const seed = cfg.seed || blend(PALETTE.brass, WOODS.walnut.base, 0.45);
  const sheath = cfg.type === 'equisetum' ? tint(cfg.leaf, [0.63, 0.62, 0.58]) : blend(cfg.leaf, PALETTE.brass, 0.32);
  return {
    materials: [
      { name: `${key} mature green leaf`, color: color(cfg.leaf), texture: 0 },
      { name: `${key} young green leaf`, color: color(tint(cfg.leaf, [1.11, 1.08, 1.04])), texture: 0 },
      { name: `${key} ribbed stem`, color: color(tint(cfg.leaf, [0.92, 0.95, 0.87])), texture: 2 },
      { name: `${key} seed head`, color: color(seed), texture: 1 },
      { name: `${key} pollen and growing tip`, color: color(blend(seed, PALETTE.butter, cfg.type === 'typha' ? 0.30 : 0.20)), texture: 1 },
      { name: `${key} basal sheath`, color: color(sheath), texture: 2 },
    ],
    textures: await textures(),
    bake: { rays: 24, far: Math.max(0.04, row.h * 0.08), strength: 0.25 },
  };
}
