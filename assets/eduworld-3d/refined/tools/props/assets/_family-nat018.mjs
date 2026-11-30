// 관상·초원 벼과: eleven species, each as a two-crown or spreading four-crown colony.
// Species controls the seed, blade shape, inflorescence, green and crown layout.
import { texture, fbm } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { blade, tube, grain, fit } from './_family-nat018-geometry.mjs';

const blend = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const shade = (a, k) => a.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const add = (a, b) => a.map((v, k) => v + b[k]);
const TAU = Math.PI * 2;
const LEAF = 0, LIGHT = 1, DEEP = 2, STEM = 3, SHEATH = 4, SEED = 5, SEED_LIGHT = 6, ACCENT = 7;

// Chlorophyll shades are channel-shaded PALETTE.sage, not pale mint. Warm seed colours
// also come exclusively from the shared palette. Pheasant-tail keeps predominantly green foliage.
const SPECIES = {
  'dactylis-glomerata': { green: [0.42, 0.67, 0.32], head: 'orchard', leaves: 19, wideLeaves: 14, width: 0.034, leafH: 0.84, reach: 0.38, drop: 0.88, headSize: 0.25, seed: 'brass', seedMix: 0.16, phase: 0.25 },
  'holcus-lanatus': { green: [0.48, 0.73, 0.37], head: 'velvet', leaves: 19, wideLeaves: 14, width: 0.032, leafH: 0.80, reach: 0.35, drop: 0.85, headSize: 0.24, seed: 'sand', seedMix: 0.31, phase: 0.81 },
  'aira-caryophyllea': { green: [0.47, 0.65, 0.27], head: 'airy', leaves: 15, wideLeaves: 11, width: 0.018, leafH: 0.72, reach: 0.36, drop: 0.87, headSize: 0.30, seed: 'brass', seedMix: 0.10, phase: 1.48 },
  'arrhenatherum-elatius': { green: [0.37, 0.65, 0.31], head: 'oat', leaves: 18, wideLeaves: 14, width: 0.028, leafH: 0.86, reach: 0.36, drop: 0.91, headSize: 0.29, seed: 'brass', seedMix: 0.15, phase: 2.05 },
  'koeleria-macrantha': { green: [0.37, 0.66, 0.38], head: 'spike', leaves: 21, wideLeaves: 15, width: 0.022, leafH: 0.82, reach: 0.33, drop: 0.95, headSize: 0.23, seed: 'brass', seedMix: 0.20, phase: 2.62 },
  'hakonechloa-macra': { green: [0.54, 0.81, 0.27], head: null, leaves: 25, wideLeaves: 19, width: 0.068, leafH: 0.83, reach: 0.51, drop: 0.38, phase: 3.18, cascade: true },
  'milium-effusum': { green: [0.43, 0.77, 0.29], head: 'millet', leaves: 18, wideLeaves: 13, width: 0.046, leafH: 0.77, reach: 0.34, drop: 0.87, headSize: 0.29, seed: 'butter', seedMix: 0.14, phase: 3.80 },
  'anemanthele-lessoniana': { green: [0.48, 0.71, 0.27], head: null, leaves: 26, wideLeaves: 19, width: 0.026, leafH: 0.98, reach: 0.47, drop: 0.72, phase: 4.39, bronze: true },
  'cymbopogon-citratus': { green: [0.42, 0.78, 0.34], head: null, leaves: 25, wideLeaves: 19, width: 0.058, leafH: 1.04, reach: 0.39, drop: 0.84, phase: 4.96, broad: true },
  'cymbopogon-nardus': { green: [0.33, 0.65, 0.33], head: null, leaves: 24, wideLeaves: 18, width: 0.042, leafH: 1.06, reach: 0.40, drop: 0.78, phase: 5.52, redBase: true },
  'chrysopogon-zizanioides': { green: [0.34, 0.61, 0.27], head: 'vetiver', leaves: 21, wideLeaves: 15, width: 0.026, leafH: 0.84, reach: 0.30, drop: 0.98, headSize: 0.26, seed: 'brass', seedMix: 0.38, phase: 6.12 },
};

function hash(text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let v = Math.imul(seed ^ seed >>> 15, seed | 1);
    v ^= v + Math.imul(v ^ v >>> 7, v | 61);
    return ((v ^ v >>> 14) >>> 0) / 4294967296;
  };
}

// Identical bytes and UV conventions across all 22 assets: an opaque leaf-vein map
// and a seed-husk/culm map, both 128px, without embedded labels or alpha.
let maps;
function familyTextures() {
  return maps ??= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-(((u - 0.5) / 0.034) ** 2));
      const parallel = Math.cos(u * TAU * 15 + Math.sin(v * TAU) * 0.14);
      const edge = Math.abs(u - 0.5) > 0.45 ? -0.065 : 0;
      return shade(PALETTE.ivory, 0.95 + rib * 0.04 + parallel * 0.016 + edge + (fbm(u, v, 8, 1801) - 0.5) * 0.025);
    }),
    texture(128, (u, v) => {
      const seam = Math.abs(Math.sin(u * TAU * 2)) < 0.13 ? -0.12 : 0;
      const husk = Math.abs(Math.sin((v * 9 + Math.abs(u - 0.5) * 2.1) * Math.PI)) < 0.15 ? -0.07 : 0;
      const tip = Math.exp(-(((v - 0.08) / 0.06) ** 2)) * 0.04;
      return shade(PALETTE.cream, 0.98 + seam + husk + tip + (fbm(u, v, 12, 1802) - 0.5) * 0.04);
    }),
  ]);
}

function makeMaterials(spec) {
  const green = shade(PALETTE.sage, spec.green);
  let seed = blend(PALETTE[spec.seed || 'brass'], PALETTE.clay, spec.seedMix || 0);
  if (spec.head === 'velvet') seed = blend(seed, PALETTE.blush, 0.22);
  const accent = spec.bronze ? blend(green, PALETTE.brass, 0.48) : blend(green, PALETTE.butter, 0.18);
  const material = (name, color, textureIndex) => ({ name, color: [...color.map((c) => c / 255), 1], texture: textureIndex });
  return [
    material('Green folded blades', green, 0),
    material('Sunlit younger blades', shade(green, [1.08, 1.09, 1.02]), 0),
    material('Shaded older blades', shade(green, [0.83, 0.89, 0.86]), 0),
    material('Jointed green culms', blend(green, PALETTE.butter, 0.11), 1),
    material('Nested basal leaf sheaths', spec.redBase ? blend(PALETTE.clay, green, 0.29) : blend(green, PALETTE.sand, 0.30), 1),
    material('Warm ripening seed husks', shade(seed, 0.87), 1),
    material('Seed husk highlights', seed, 1),
    material(spec.bronze ? 'Pheasant tail copper glints' : 'Soft blade highlights', accent, 0),
  ];
}

function stalk(spec, base, height, angle, drift) {
  const top = [base[0] + Math.cos(angle) * drift, height, base[2] + Math.sin(angle) * drift];
  const mid = [base[0] + Math.cos(angle) * drift * 0.31, height * 0.56, base[2] + Math.sin(angle) * drift * 0.31];
  tube(STEM, [base, mid, top], spec.head === 'airy' ? 0.0028 : 0.0044, { sides: 5, taper: 0.53 });
  // A swollen culm joint and a small flag leaf, both connected to the main stem.
  const joint = [base[0] + (top[0] - base[0]) * 0.20, height * 0.42, base[2] + (top[2] - base[2]) * 0.20];
  tube(SHEATH, [add(joint, [0, -0.006, 0]), add(joint, [0, 0.006, 0])], 0.0055, { taper: 0.92 });
  blade(LIGHT, joint, angle + 0.6, 0.11, 0.14, 0.75, spec.width * 0.62, { fold: 0.19 });
  return top;
}

function seedHead(spec, top, angle, rng) {
  const len = spec.headSize;
  const position = (t, a = angle, spread = 0) => [top[0] + Math.cos(a) * spread, top[1] - len * (1 - t), top[2] + Math.sin(a) * spread];
  const kernel = (p, length, width, a, material = SEED, tilt = 0.012) => {
    grain(material, p, add(p, [Math.cos(a) * tilt, length, Math.sin(a) * tilt]), width);
  };
  if (spec.head === 'spike') {
    const bottom = position(0);
    grain(SEED, bottom, add(top, [0, 0.025, 0]), 0.0125, { sides: 6, depth: 0.82 });
    // Overlapping plump glumes break the outline without hundreds of kernels.
    for (let j = 0; j < 6; j++) {
      const a = angle + j * 2.399963;
      kernel(position(0.13 + j * 0.12, a, 0.008), 0.035, 0.0065, a, j % 2 ? SEED_LIGHT : SEED, 0.005);
    }
    return;
  }
  if (spec.head === 'orchard') {
    // Dactylis: coarse, distinctly one-sided, clustered fingers rather than a bottlebrush.
    for (let j = 0; j < 4; j++) {
      const a = angle + (j % 2 ? 0.45 : -0.45), t = 0.08 + j * 0.22;
      const p = position(t), q = position(t + 0.08, a, (1 - j / 5) * 0.065);
      tube(STEM, [p, q], 0.0024);
      for (let k = 0; k < 3; k++) kernel(add(q, [Math.cos(a + k) * k * 0.009, k * 0.014, Math.sin(a + k) * k * 0.009]), 0.050 - j * 0.003, 0.016, a + k * 0.4, k === 1 ? SEED_LIGHT : SEED);
    }
    return;
  }
  if (spec.head === 'velvet') {
    // Holcus: a soft oval blush-buff panicle, tapering at both ends.
    for (let j = 0; j < 5; j++) for (let side = 0; side < 2; side++) {
      const t = 0.04 + j * 0.17, a = angle + j * 1.38 + side * Math.PI;
      const q = position(t + 0.03, a, Math.sin((j + 0.7) / 5.5 * Math.PI) * 0.013);
      grain(side ? SEED_LIGHT : SEED, q, add(q, [Math.cos(a) * 0.008, 0.075, Math.sin(a) * 0.008]), 0.015, { sides: 5 });
    }
    return;
  }
  const tiers = spec.head === 'airy' || spec.head === 'millet' ? 4 : 5;
  for (let j = 0; j < tiers; j++) {
    const t = 0.07 + j / tiers * 0.79;
    const sides = spec.head === 'airy' || spec.head === 'millet' ? 2 : 1;
    for (let s = 0; s < sides; s++) {
      const a = angle + j * (spec.head === 'vetiver' ? 2.6 : 1.93) + s * Math.PI;
      const spread = (1 - j / (tiers + 0.8)) * (spec.head === 'millet' ? 0.115 : spec.head === 'airy' ? 0.080 : spec.head === 'oat' ? 0.090 : 0.054);
      const p = position(t), q = position(t + (spec.head === 'millet' ? -0.02 : 0.05), a, spread);
      tube(STEM, [p, q], spec.head === 'airy' ? 0.0016 : 0.0022);
      if (spec.head === 'airy') {
        kernel(q, 0.026, 0.009, a, j % 2 ? SEED_LIGHT : SEED, 0.004);
      } else if (spec.head === 'millet') {
        // Small rounded millet grains hang from a widely spreading, nodding branch.
        grain(j % 2 ? SEED_LIGHT : SEED, add(q, [0, -0.026, 0]), q, 0.011, { sides: 5, depth: 1 });
      } else {
        for (let k = 0; k < 2; k++) {
          const offset = k ? 0.017 : 0;
          const start = add(q, [Math.cos(a) * offset, k * 0.025, Math.sin(a) * offset]);
          kernel(start, spec.head === 'vetiver' ? 0.041 : 0.054, spec.head === 'vetiver' ? 0.009 : 0.012, a, k ? SEED_LIGHT : SEED, 0.018);
        }
      }
    }
  }
}

export default async function make(row) {
  const species = row.short.replace(/^nature-landscape-plus-/, '').replace(/-\d{3}-v\d+$/, '');
  const spec = SPECIES[species];
  if (!spec) throw Error(`nat018: unknown species ${row.short} (${row.name})`);
  const wide = /넓게/.test(row.name) || /-002-v\d+$/.test(row.short);
  const rng = random(hash(`${species}:${wide ? 'spreading' : 'basic'}`));
  const crowns = wide ? 4 : 2;
  for (let c = 0; c < crowns; c++) {
    const a = spec.phase + c * 2.399963;
    const x = wide ? Math.cos(a) * (0.20 + rng() * 0.03) : (c ? 0.18 : -0.18) + (rng() - 0.5) * 0.025;
    const z = wide ? Math.sin(a) * (0.18 + rng() * 0.035) : (c ? 0.065 : -0.065) + Math.sin(spec.phase) * 0.024;
    const root = [x, 0.012, z], vigour = 0.88 + rng() * 0.16;
    // Nested sheaths are slender plant bases, never ground mats or planting discs.
    for (let j = 0; j < 3; j++) {
      const aa = a + j * TAU / 3, r = 0.009;
      tube(SHEATH, [[x + Math.cos(aa) * r, 0, z + Math.sin(aa) * r], [x + Math.cos(aa) * r * 0.7, 0.10, z + Math.sin(aa) * r * 0.7]], spec.broad ? 0.010 : 0.007, { taper: 0.56 });
    }
    const count = wide ? spec.wideLeaves : spec.leaves;
    for (let j = 0; j < count; j++) {
      // Alternate a radial outer fan with upright, rolled inner spears.
      const radial = a + j * 2.399963 + (rng() - 0.5) * 0.30;
      const angle = spec.cascade && j % 3 !== 0 ? spec.phase + Math.sin(radial) * 1.20 : radial;
      const outer = j % 4 !== 0, reach = spec.reach * (outer ? 0.68 + rng() * 0.46 : 0.18 + rng() * 0.24);
      const height = spec.leafH * vigour * (outer ? 0.80 + rng() * 0.24 : 0.98 + rng() * 0.13);
      const material = spec.bronze && j % 8 === 1 ? ACCENT : j % 5 === 0 ? DEEP : j % 3 === 0 ? LIGHT : LEAF;
      blade(material, add(root, [(rng() - 0.5) * 0.027, rng() * 0.018, (rng() - 0.5) * 0.027]), angle, reach, height, outer ? spec.drop * (0.85 + rng() * 0.27) : 0.94, spec.width * (0.80 + rng() * 0.32), { bend: (rng() - 0.5) * 0.075, fold: spec.broad ? 0.22 : 0.15 });
    }
    if (spec.head) {
      const heads = wide ? 2 : 3;
      for (let j = 0; j < heads; j++) {
        const angle = a + j * 2.1 + rng() * 0.5;
        const base = add(root, [Math.cos(angle) * 0.020, 0, Math.sin(angle) * 0.020]);
        const top = stalk(spec, base, (0.90 + rng() * 0.13) * vigour, angle, 0.065 + rng() * 0.060);
        seedHead(spec, top, angle, rng);
      }
    }
  }
  fit(row);
  return {
    materials: makeMaterials(spec),
    textures: await familyTextures(),
    // Short rays give contact shade inside crowns without treating each arched blade's
    // large bounding box as a solid object and desaturating the entire plant.
    bake: { rays: 24, far: Math.max(0.035, row.h * 0.085), strength: 0.24 },
  };
}
