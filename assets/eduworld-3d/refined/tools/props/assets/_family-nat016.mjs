// Soft, richly coloured clumps of ornamental grasses for nat016.
// Each model shares the same lightweight meshes and textures, but species
// control the blade, flower, and growth habit; the seed includes both species
// and catalog form so neighbouring models do not repeat their silhouette.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const scale = (a, t) => a.map(v => v * t);
const richer = (a, amount = 1.16, light = 0.96) => {
  const mean = a.reduce((sum, v) => sum + v, 0) / a.length;
  return a.map(v => (mean + (v - mean) * amount) * light);
};
// Keep the foliage on the natural-green side of the palette.  The first pass
// leaned too heavily on teal, which made the tall grasses read blue-grey in
// the room light.  This is a soft leaf green with enough yellow warmth to
// stay legible against the pale ground.
const green = richer(mix(P.sage, P.mint, 0.18), 1.32, 1.0);

const SPECIES = [
  {
    key: 'eragrostis-spectabilis', habit: 'airy', phase: 0.34,
    leaf: mix(green, P.sage, 0.18), flower: richer(mix(P.lilac, P.blush, 0.35), 1.12, 1.0),
    accent: richer(mix(P.blush, P.lilac, 0.35), 1.16, 1.0), foliage: 0.66, reach: 0.25, blade: 0.036,
    arch: 0.43, leaves: 19, wideLeaves: 15, culms: 4, wideCulms: 3, branches: 8,
    head: 'airy', headSize: 0.17, headWidth: 0.14, clumps: 2, wideClumps: 3, flowerScale: 1.0,
  },
  {
    key: 'eragrostis-curvula', habit: 'weeping', phase: 1.21,
    leaf: richer(mix(green, P.butter, 0.13), 1.1, 0.99), flower: richer(mix(P.brass, P.sand, 0.34), 1.12, 0.98),
    accent: mix(P.butter, P.brass, 0.34), foliage: 0.73, reach: 0.31, blade: 0.030,
    arch: 0.77, leaves: 20, wideLeaves: 16, culms: 3, wideCulms: 3, branches: 6,
    head: 'drooping', headSize: 0.13, headWidth: 0.10, clumps: 2, wideClumps: 3, flowerScale: 0.94,
  },
  {
    key: 'eragrostis-trichodes', habit: 'silk', phase: 2.03,
    leaf: mix(green, P.sand, 0.12), flower: richer(mix(P.butter, P.clay, 0.24), 1.24, 0.96),
    accent: mix(P.brass, P.butter, 0.42), foliage: 0.64, reach: 0.28, blade: 0.031,
    arch: 0.48, leaves: 18, wideLeaves: 15, culms: 4, wideCulms: 3, branches: 7,
    head: 'silky', headSize: 0.20, headWidth: 0.17, clumps: 2, wideClumps: 3, flowerScale: 1.05,
  },
  {
    key: 'sporobolus-heterolepis', habit: 'fountain', phase: 2.78,
    leaf: richer(mix(green, P.butter, 0.20), 1.15, 0.98), flower: richer(mix(P.clay, P.brass, 0.38), 1.16, 0.96),
    accent: mix(P.brass, P.clay, 0.24), foliage: 0.78, reach: 0.25, blade: 0.024,
    arch: 0.67, leaves: 20, wideLeaves: 16, culms: 3, wideCulms: 3, branches: 6,
    head: 'dropseed', headSize: 0.15, headWidth: 0.11, clumps: 2, wideClumps: 3, flowerScale: 0.96,
  },
  {
    key: 'sporobolus-airoides', habit: 'upright', phase: 3.39,
    leaf: mix(green, P.sage, 0.12), flower: richer(mix(P.sand, P.butter, 0.30), 1.16, 0.98),
    accent: mix(P.sand, P.brass, 0.27), foliage: 0.70, reach: 0.25, blade: 0.029,
    arch: 0.38, leaves: 18, wideLeaves: 15, culms: 4, wideCulms: 3, branches: 8,
    head: 'open', headSize: 0.19, headWidth: 0.15, clumps: 2, wideClumps: 3, flowerScale: 1.0,
  },
  {
    key: 'sporobolus-wrightii', habit: 'giant', phase: 4.02,
    leaf: richer(mix(green, P.teal, 0.10), 1.15, 0.98), flower: richer(mix(P.brass, P.butter, 0.28), 1.17, 0.96),
    accent: mix(P.sand, P.brass, 0.32), foliage: 0.67, reach: 0.29, blade: 0.037,
    arch: 0.33, leaves: 20, wideLeaves: 16, culms: 4, wideCulms: 3, branches: 9,
    head: 'open', headSize: 0.22, headWidth: 0.18, clumps: 2, wideClumps: 3, flowerScale: 1.03,
  },
  {
    key: 'festuca-glauca', habit: 'blue-cushion', phase: 4.61,
    leaf: richer(mix(P.teal, P.sky, 0.12), 1.22, 0.98), flower: richer(mix(P.brass, P.butter, 0.25), 1.12, 0.98),
    accent: mix(P.teal, P.sage, 0.32), foliage: 0.61, reach: 0.35, blade: 0.044,
    arch: 0.68, leaves: 29, wideLeaves: 21, culms: 2, wideCulms: 2, branches: 4,
    head: 'small-spike', headSize: 0.10, headWidth: 0.065, clumps: 2, wideClumps: 3, flowerScale: 0.74,
  },
  {
    key: 'festuca-gautieri', habit: 'bear-cushion', phase: 5.11,
    leaf: richer(mix(P.sage, P.teal, 0.08), 1.18, 0.98), flower: richer(mix(P.butter, P.brass, 0.35), 1.13, 0.97),
    accent: mix(P.sage, P.butter, 0.16), foliage: 0.57, reach: 0.34, blade: 0.051,
    arch: 0.78, leaves: 34, wideLeaves: 24, culms: 2, wideCulms: 2, branches: 4,
    head: 'small-spike', headSize: 0.10, headWidth: 0.06, clumps: 2, wideClumps: 3, flowerScale: 0.70,
  },
  {
    key: 'festuca-ovina', habit: 'sheep-cushion', phase: 5.74,
    leaf: richer(mix(P.sage, P.mint, 0.13), 1.2, 0.98), flower: richer(mix(P.brass, P.butter, 0.30), 1.1, 0.97),
    accent: mix(P.mint, P.sage, 0.22), foliage: 0.63, reach: 0.33, blade: 0.032,
    arch: 0.64, leaves: 27, wideLeaves: 20, culms: 2, wideCulms: 2, branches: 4,
    head: 'small-spike', headSize: 0.11, headWidth: 0.07, clumps: 2, wideClumps: 3, flowerScale: 0.75,
  },
  {
    key: 'cortaderia-selloana', habit: 'pampas', phase: 0.91,
    leaf: richer(mix(green, P.sage, 0.14), 1.17, 1.0), flower: richer(mix(P.cream, P.butter, 0.42), 1.08, 1.0),
    accent: richer(mix(P.sand, P.butter, 0.34), 1.12, 1.0), foliage: 0.59, reach: 0.32, blade: 0.047,
    arch: 0.70, leaves: 18, wideLeaves: 15, culms: 3, wideCulms: 2, branches: 0,
    head: 'plume', headSize: 0.27, headWidth: 0.18, clumps: 2, wideClumps: 3, flowerScale: 1.04,
  },
  {
    key: 'cortaderia-jubata', habit: 'pink-pampas', phase: 1.78,
    leaf: richer(mix(green, P.sage, 0.18), 1.2, 1.0), flower: richer(mix(P.blush, P.peach, 0.28), 1.12, 1.0),
    accent: richer(mix(P.blush, P.clay, 0.30), 1.16, 1.0), foliage: 0.61, reach: 0.31, blade: 0.044,
    arch: 0.65, leaves: 17, wideLeaves: 14, culms: 3, wideCulms: 2, branches: 0,
    head: 'pink-plume', headSize: 0.28, headWidth: 0.18, clumps: 2, wideClumps: 3, flowerScale: 1.06,
  },
];

function random(seed) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n += 0x6D2B79F5;
    let t = Math.imul(n ^ n >>> 15, 1 | n);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, t) => a.map(v => v * t);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
let batches;

function mesh(material) {
  if (!batches[material]) {
    const part = { material, positions: [], normals: [], uvs: [], indices: [] };
    batches[material] = part;
    allParts().push(part);
  }
  return batches[material];
}

// Every blade and floret is a closed, rounded low-sided sweep. Sweeps are
// batched by finish so even the fullest pampas models remain inexpensive.
function sweep(material, points, radii, sides = 4, flatten = 0.42, phase = 0) {
  const part = mesh(material), base = part.positions.length / 3;
  const direction = unit(sub(points.at(-1), points[0]));
  const ref = Math.abs(direction[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0];
  const a = unit(cross(direction, ref)), b = cross(direction, a);
  const side = add(mul(a, Math.cos(phase)), mul(b, Math.sin(phase)));
  for (let i = 0; i < points.length; i++) {
    const tangent = unit(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)]));
    const across = unit(sub(side, mul(tangent, dot(side, tangent))));
    const normal = unit(cross(tangent, across));
    const before = Math.max(0, i - 1), after = Math.min(points.length - 1, i + 1);
    const dr = (radii[after] - radii[before]) / (Math.hypot(...sub(points[after], points[before])) || 1);
    for (let j = 0; j < sides; j++) {
      const angle = j * TAU / sides;
      const offset = add(mul(across, Math.cos(angle) * radii[i]), mul(normal, Math.sin(angle) * radii[i] * flatten));
      part.positions.push(...add(points[i], offset));
      part.normals.push(...unit(add(add(mul(across, Math.cos(angle)), mul(normal, Math.sin(angle) / flatten)), mul(tangent, -dr))));
      part.uvs.push(j / sides, i / (points.length - 1));
    }
    if (i) for (let j = 0; j < sides; j++) {
      const a0 = base + (i - 1) * sides + j, a1 = base + (i - 1) * sides + (j + 1) % sides;
      const b0 = base + i * sides + j, b1 = base + i * sides + (j + 1) % sides;
      part.indices.push(a0, a1, b0, a1, b1, b0);
    }
  }
  if (radii[0] > 0) for (let j = 1; j < sides - 1; j++) part.indices.push(base, base + j + 1, base + j);
  if (radii.at(-1) > 0) {
    const k = base + (points.length - 1) * sides;
    for (let j = 1; j < sides - 1; j++) part.indices.push(k, k + j, k + j + 1);
  }
}

function blade(material, root, angle, height, reach, width, arch, twist = 0) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], across = [-dir[2], 0, dir[0]];
  const ts = [0, 0.17, 0.39, 0.65, 0.86, 1];
  const points = ts.map(t => add(root, add(mul(dir, reach * t ** 1.45), add(
    [0, height * (Math.sin(t * 1.42) - arch * t * t), 0],
    mul(across, twist * Math.sin(Math.PI * t)),
  ))));
  const profile = [0, 0.64, 1, 0.82, 0.42, 0].map(v => v * width / 2);
  sweep(material, points, profile, 5, 0.24, angle * 0.37);
}

function stem(material, points, width) {
  sweep(material, points, points.map((_, i) => width * (1 - 0.35 * i / (points.length - 1))), 4, 0.88);
}

function grain(material, start, end, width, seed = 0) {
  const axis = sub(end, start), side = unit(cross(axis, [0, 0, 1]));
  const points = [start, add(lerp(start, end, 0.34), mul(side, width * 0.10)), lerp(start, end, 0.72), end];
  sweep(material, points, [0, width, width * 0.72, 0], 4, 0.63, seed * 0.37);
}

function bladeTexture() {
  return texture(128, (u, v) => {
    const rib = Math.exp(-(((u - 0.5) / 0.075) ** 2));
    const fineVein = Math.cos(u * TAU * 10 + Math.sin(v * TAU * 2) * 0.25);
    const speckle = (noise(u, v, 18, 1607) - 0.5) * 0.055;
    const value = 0.88 + rib * 0.065 + fineVein * 0.018 + speckle + v * 0.018;
    return [255 * value, 255 * value, 255 * value];
  });
}

function stemTexture() {
  return texture(128, (u, v) => {
    const grooves = Math.sin(u * TAU * 6 + Math.sin(v * TAU * 2) * 0.32) * 0.025;
    const freckles = noise(u, v, 24, 1621) > 0.82 ? -0.045 : 0;
    const value = 0.92 + grooves + freckles + (noise(u, v, 7, 1627) - 0.5) * 0.04;
    return [255 * value, 255 * value, 255 * value];
  });
}

function seedTexture() {
  return texture(128, (u, v) => {
    const ribs = Math.cos(u * TAU * 8 + Math.sin(v * TAU * 3) * 0.38) * 0.035;
    const flecks = noise(u, v, 28, 1637) > 0.80 ? -0.10 : 0;
    const warmth = (noise(u, v, 6, 1643) - 0.5) * 0.055;
    const value = 0.90 + ribs + flecks + warmth;
    return [255 * value, 255 * value, 255 * value];
  });
}

let sharedTextures;
function surfaces() {
  sharedTextures ??= Promise.all([bladeTexture(), stemTexture(), seedTexture()]);
  return sharedTextures;
}

function headBranch(species, origin, axis, headLength, index, rng, row) {
  const headWidth = Math.min(row.w, row.d) * species.headWidth * (species.head === 'small-spike' ? 1.05 : 1.82);
  const across = unit(cross(axis, [0, 0, 1]));
  const depth = unit(cross(axis, across));
  const start = origin;
  const top = add(start, mul(axis, headLength));
  const branchN = Math.min(species.branches, 4);
  const path = [start, lerp(start, top, 0.46), top];
  stem(3, path, Math.min(0.0048, Math.max(0.0012, row.h * 0.0026)));

  for (let j = 0; j < branchN; j++) {
    const t = 0.13 + (j / Math.max(1, branchN - 1)) * 0.70;
    const at = lerp(start, top, t);
    const angle = j * 2.399963 + index * 1.17 + species.phase;
    const radial = add(mul(across, Math.cos(angle)), mul(depth, Math.sin(angle)));
    const taper = 0.62 + Math.sin(Math.PI * t) * 0.55;
    let reach = headWidth * taper * (0.76 + rng() * 0.40);
    let lift = headLength * (species.head === 'drooping' ? -0.12 : 0.12 + rng() * 0.14);
    if (species.head === 'small-spike') { reach *= 0.45; lift = headLength * (0.08 + rng() * 0.05); }
    if (species.head === 'drooping') reach *= 1.12;
    const end = add(at, add(mul(radial, reach), mul(axis, lift)));
    const mid = add(lerp(at, end, 0.52), mul(radial, reach * (species.head === 'drooping' ? -0.10 : 0.08)));
    stem(3, [at, mid, end], Math.max(0.0009, row.h * 0.00135));
    const seeds = 1;
    for (let k = 0; k < seeds; k++) {
      const along = 0.50 + k * (seeds === 1 ? 0 : 0.21);
      const base = lerp(mid, end, along);
      const outward = (k % 2 ? 1 : -1) * (0.24 + rng() * 0.16);
      const seedStart = add(base, mul(radial, reach * outward));
      const seedEnd = add(seedStart, add(mul(axis, headLength * (species.head === 'dropseed' ? 0.14 : 0.12)), mul(radial, headWidth * 0.12)));
      grain(k % 3 === 1 ? 6 : 4, seedStart, seedEnd, Math.max(0.004, Math.min(0.018, headWidth * 0.105)), angle + k);
      if ((species.head === 'airy' || species.head === 'silky' || species.head === 'open') && j === 0) {
        const twigStart = lerp(base, end, 0.45);
        const twigEnd = add(twigStart, add(mul(radial, headWidth * 0.11), mul(axis, headLength * 0.10)));
        stem(3, [twigStart, lerp(twigStart, twigEnd, 0.53), twigEnd], Math.max(0.0008, row.h * 0.0010));
        grain(5, twigEnd, add(twigEnd, mul(axis, headLength * 0.09)), Math.max(0.0032, headWidth * 0.065), angle + 2 + k);
      }
    }
  }
  // A few coloured, rounded spikelets make the species' panicle hue readable
  // even at the game's usual planting distance.
  for (let j = 0; j < 2; j++) {
    const t = 0.34 + j * 0.27;
    const p = lerp(start, top, t);
    const angle = j * 2.399963 + index;
    const radial = add(mul(across, Math.cos(angle)), mul(depth, Math.sin(angle)));
    grain(j % 2 ? 5 : 4, p, add(p, add(mul(axis, headLength * 0.065), mul(radial, headWidth * 0.045))),
      Math.max(0.004, Math.min(0.016, headWidth * 0.095)), angle);
  }

  // Purple lovegrass is identified by a light cloud of pink-purple sprays,
  // rather than by a few isolated seed dots.  Add a handful of short,
  // rounded side sprays around each panicle so the colour survives the
  // game's planting-distance camera without turning the clump into a solid
  // ball.
  if (species.head === 'airy') {
    const sprays = 2;
    for (let j = 0; j < sprays; j++) {
      const t = 0.18 + (j / (sprays - 1)) * 0.66;
      const p = lerp(start, top, t);
      const angle = j * 2.399963 + index * 0.67 + species.phase;
      const radial = add(mul(across, Math.cos(angle)), mul(depth, Math.sin(angle)));
      const reach = headWidth * (0.34 + rng() * 0.26);
      const q = add(p, add(mul(radial, reach), mul(axis, headLength * (0.04 + rng() * 0.07))));
      const mid = add(lerp(p, q, 0.55), mul(depth, (rng() - 0.5) * headWidth * 0.12));
      sweep(5, [p, mid, q], [0, Math.max(0.0045, headWidth * 0.13), 0], 3, 0.52, angle);
    }
  }
}

function plume(species, origin, axis, length, index, rng, row) {
  const across = unit(cross(axis, [0, 0, 1]));
  const depth = unit(cross(axis, across));
  const width = Math.min(row.w, row.d) * species.headWidth * 1.95 * (0.86 + rng() * 0.18);
  const featherAxis = species.key === 'cortaderia-jubata' ? 5 : 4;
  const centerline = [0, 0.14, 0.34, 0.58, 0.79, 0.94, 1].map(t => {
    const p = add(origin, mul(axis, length * 1.12 * t));
    return add(p, mul(across, Math.sin(t * Math.PI) * length * 0.055));
  });
  // A full central body gives pampas its unmistakable soft plume at a glance;
  // the filaments below keep the edge feathery instead of boxy.
  const radii = [0, width * 0.30, width * 0.50, width * 0.58, width * 0.45, width * 0.27, 0];
  sweep(4, centerline, radii, 6, 0.56, index * 0.23);

  const filaments = species.key === 'cortaderia-jubata' ? 16 : 14;
  for (let j = 0; j < filaments; j++) {
    const t = 0.10 + (j / (filaments - 1)) * 0.80;
    const center = centerline[Math.min(5, Math.round(t * 6))];
    const angle = j * 2.399963 + index * 0.81;
    const radial = add(mul(across, Math.cos(angle)), mul(depth, Math.sin(angle)));
    const side = (j % 2 ? 1 : -1) * (0.30 + rng() * 0.24);
    const start = add(center, mul(radial, width * 0.12));
    const end = add(center, add(mul(radial, width * side), mul(axis, length * (0.065 + rng() * 0.08))));
    const middle = add(lerp(start, end, 0.56), mul(depth, Math.sin(angle) * width * 0.06));
    sweep(j % 4 === 0 ? 5 : 4, [start, middle, end], [0, width * 0.085, 0], 4, 0.50, angle);
    if (j % 3 === 0) {
      const floret = add(end, mul(axis, length * 0.018));
      grain(5, end, floret, Math.max(0.004, width * 0.08), angle);
    }
  }
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function fit(row, parts) {
  const all = parts.flatMap(part => part.positions);
  const box = bounds(all), size = box.max.map((v, k) => v - box.min[k]);
  const factors = [row.w / size[0], row.h / size[1], row.d / size[2]];
  const center = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / factors[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - center[k]) * factors[k];
        part.normals[i + k] = n[k];
      }
    }
    part.box = bounds(part.positions);
  }
}

function color(c, gain = 0.74) { return [...c.map(v => Math.min(1, (v / 255) * gain)), 1]; }

export default async function make(row) {
  const species = SPECIES.find(s => row.short.includes(s.key));
  if (!species) throw new Error(`Unknown nat016 species: ${row.name} (${row.short})`);
  const wide = row.name.includes('넓게 퍼진');
  const rng = random(`${species.key}:${row.short}:${row.name}`);
  const first = allParts().length;
  batches = [];

  const clumpCount = wide ? species.wideClumps : species.clumps;
  const leafCount = wide ? species.wideLeaves : species.leaves;
  const culmCount = wide ? species.wideCulms : species.culms;
  const smaller = Math.min(row.w, row.d);
  const bladeWidth = Math.max(0.006, Math.min(0.045, row.h * species.blade));
  const culmWidth = Math.max(0.0014, Math.min(0.007, row.h * 0.0042));
  const headLength = row.h * species.headSize * species.flowerScale;
  const centers = [];

  for (let c = 0; c < clumpCount; c++) {
    const angle = species.phase + c * TAU / clumpCount + (rng() - 0.5) * 0.32;
    const radius = wide ? 0.18 : 0.15;
    const center = [Math.cos(angle) * row.w * radius, 0, Math.sin(angle) * row.d * radius];
    centers.push(center);
    const spin = angle + rng() * 0.65;
    const growth = 0.86 + rng() * 0.20;
    const cushion = species.habit.includes('cushion');
    const localLeaves = leafCount + Math.floor(rng() * 4);

    // Dense inner blades and longer outer blades give each plant a soft,
    // substantial tuft rather than a bundle of isolated spikes.
    for (let j = 0; j < localLeaves; j++) {
      const a = spin + j * 2.399963 + (rng() - 0.5) * 0.23;
      const outer = j % 3 === 0;
      const root = add(center, [Math.cos(a) * 0.009, 0.008 + rng() * 0.012, Math.sin(a) * 0.009]);
      let reach = smaller * species.reach * (outer ? 0.86 + rng() * 0.20 : 0.45 + rng() * 0.38);
      let height = row.h * species.foliage * growth * (outer ? 0.74 + rng() * 0.18 : 0.88 + rng() * 0.16);
      let arch = species.arch * (outer ? 1.15 : 0.68);
      let width = bladeWidth * (0.82 + rng() * 0.36);
      if (cushion) {
        reach *= species.habit === 'bear-cushion' ? 0.92 : 0.82;
        height *= species.habit === 'bear-cushion' ? 0.90 : 0.98;
        arch *= 1.08;
        width *= species.habit === 'bear-cushion' ? 1.08 : 0.91;
      }
      blade(j % 6 === 0 ? 1 : j % 5 === 0 ? 2 : 0, root, a, height, reach, width, arch, (rng() - 0.5) * 0.035);
    }

    for (let j = 0; j < culmCount; j++) {
      const a = spin + j * TAU / culmCount + (rng() - 0.5) * 0.38;
      const root = add(center, [Math.cos(a) * 0.014, 0.012, Math.sin(a) * 0.014]);
      const lean = species.head === 'drooping' ? 0.11 : cushion ? 0.08 : 0.035;
      const topHeight = row.h * (cushion ? 0.88 + rng() * 0.06 : 0.88 + rng() * 0.075);
      const top = add(center, [Math.cos(a) * smaller * lean, topHeight, Math.sin(a) * smaller * lean]);
      const headBase = sub(top, [0, headLength * 0.62, 0]);
      const midway = lerp(root, headBase, 0.54);
      stem(3, [root, midway, headBase], culmWidth * (0.82 + rng() * 0.22));

      // A narrow flag leaf and a raised collar at each culm joint add readable
      // botanical structure between the basal blades and the flowers.
      const node = lerp(root, headBase, 0.37 + (j % 2) * 0.13);
      const flagAngle = a + (j % 2 ? -0.72 : 0.78);
      const flagRoot = add(node, [0, -row.h * 0.014, 0]);
      blade(j % 2 ? 1 : 0, flagRoot, flagAngle, row.h * (cushion ? 0.17 : 0.23), smaller * (cushion ? 0.14 : 0.17), bladeWidth * 0.62,
        species.arch * 0.78, (rng() - 0.5) * 0.02);
      grain(2, add(node, [0, -row.h * 0.008, 0]), add(node, [0, row.h * 0.010, 0]), Math.max(0.0022, culmWidth * 0.80), j);

      const axis = unit(sub(top, headBase));
      if (species.head === 'plume' || species.head === 'pink-plume') {
        plume(species, headBase, axis, headLength * 0.92, c * culmCount + j, rng, row);
      } else {
        headBranch(species, headBase, axis, headLength, c * culmCount + j, rng, row);
      }
    }
  }

  const parts = allParts().slice(first);
  const points = parts.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 4000) throw new Error(`nat016 geometry budget exceeded: ${points} (${row.short})`);
  fit(row, parts);

  return {
    materials: [
      { name: `${species.key} mature blades`, texture: 0, color: color(species.leaf, 0.84) },
      { name: `${species.key} sunlit blade ribs`, texture: 0, color: color(richer(mix(species.leaf, P.mint, 0.09), 1.08, 0.98), 0.84) },
      { name: `${species.key} sheaths and collars`, texture: 1, color: color(scale(species.leaf, 0.82), 0.80) },
      { name: `${species.key} stems`, texture: 1, color: color(richer(mix(species.leaf, P.brass, 0.14), 1.08, 0.94), 0.78) },
      { name: `${species.key} flowers and seeds`, texture: 2, color: color(species.flower, 0.91) },
      { name: `${species.key} flower highlights`, texture: 2, color: color(richer(species.accent, 1.08, 0.97), 0.93) },
      { name: `${species.key} shaded spikelets`, texture: 2, color: color(scale(species.flower, 0.88), 0.86) },
    ],
    textures: await surfaces(),
    bake: { rays: 24, far: Math.min(0.10, row.h * 0.13), strength: 0.20 },
  };
}
