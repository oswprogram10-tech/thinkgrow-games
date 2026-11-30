// Eleven ornamental grasses, each with two or three independently grown tussocks.
// All silhouettes are solid geometry: the shared RGB textures need no alpha.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, t) => a.map(v => v * t);
const glaze = (a, b) => a.map((v, i) => v * b[i] / 255);
const freshen = (a, strength = 1.20, light = 1.10) => {
  const mean = a.reduce((s, v) => s + v, 0) / 3;
  return a.map(v => Math.min(255, (mean + (v - mean) * strength) * light));
};
const green = freshen(glaze(P.sage, P.mint), 1.38, 1.12);
const blue = freshen(mix(glaze(P.teal, P.sky), P.teal, 0.24), 1.10, 1.12);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, t) => a.map(v => v * t);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));

const SPECIES = [
  { key: 'cenchrus-longisetus', name: '페더톱그라스', head: 'brush', phase: 0.18,
    leaf: mix(green, P.sage, 0.12), seed: mix(P.brass, P.butter, 0.37),
    foliage: 0.64, spread: 0.27, width: 0.026, arch: 0.23, headLength: 0.22, headWidth: 0.019, lean: 0.14 },
  { key: 'nassella-tenuissima', name: '멕시칸페더그라스', head: 'silk', phase: 0.79,
    leaf: mix(green, P.butter, 0.16), seed: mix(P.brass, P.butter, 0.37),
    foliage: 0.72, spread: 0.29, width: 0.012, arch: 0.37, headLength: 0.22, headWidth: 0.055, lean: 0.20 },
  { key: 'stipa-gigantea', name: '자이언트페더그라스', head: 'oat', phase: 1.31,
    leaf: shade(mix(green, P.teal, 0.15), 0.88), seed: mix(P.brass, P.butter, 0.20),
    foliage: 0.54, spread: 0.26, width: 0.025, arch: 0.18, headLength: 0.24, headWidth: 0.096, lean: 0.10 },
  { key: 'stipa-capillata', name: '스티파 카필라타', head: 'hair', phase: 2.16,
    leaf: shade(mix(green, P.sage, 0.12), 0.91), seed: mix(P.brass, P.sand, 0.28),
    foliage: 0.55, spread: 0.25, width: 0.017, arch: 0.19, headLength: 0.24, headWidth: 0.014, lean: 0.12 },
  { key: 'stipa-pennata', name: '스티파 페나타', head: 'feather', phase: 2.68,
    leaf: mix(green, P.teal, 0.09), seed: mix(P.sand, P.cream, 0.32),
    foliage: 0.63, spread: 0.25, width: 0.020, arch: 0.23, headLength: 0.30, headWidth: 0.014, lean: 0.16 },
  { key: 'achnatherum-calamagrostis', name: '아크나테룸 칼라마그로스티스', head: 'tuft', phase: 3.12,
    leaf: mix(green, P.mint, 0.07), seed: mix(P.brass, P.peach, 0.24),
    foliage: 0.59, spread: 0.28, width: 0.023, arch: 0.28, headLength: 0.25, headWidth: 0.047, lean: 0.16 },
  { key: 'helictotrichon-sempervirens', name: '블루오트그라스', head: 'blue-oat', phase: 3.73,
    leaf: blue, seed: mix(P.brass, P.sand, 0.36),
    foliage: 0.65, spread: 0.29, width: 0.027, arch: 0.12, headLength: 0.23, headWidth: 0.073, lean: 0.11 },
  { key: 'deschampsia-cespitosa', name: '데샴프시아 세스피토사', head: 'cloud', phase: 4.24,
    leaf: shade(green, 0.88), seed: mix(P.brass, P.butter, 0.30),
    foliage: 0.56, spread: 0.27, width: 0.018, arch: 0.27, headLength: 0.31, headWidth: 0.12, lean: 0.13 },
  { key: 'avenella-flexuosa', name: '웨이비헤어그라스', head: 'wave', phase: 4.88,
    leaf: shade(mix(green, P.sage, 0.08), 0.92), seed: mix(P.brass, P.clay, 0.32),
    foliage: 0.61, spread: 0.29, width: 0.012, arch: 0.34, headLength: 0.29, headWidth: 0.10, lean: 0.21 },
  { key: 'molinia-caerulea', name: '몰리니아 카이룰레아', head: 'moor', phase: 5.39,
    leaf: mix(green, P.teal, 0.19), seed: mix(mix(P.brass, P.lilac, 0.32), P.clay, 0.15),
    foliage: 0.58, spread: 0.26, width: 0.027, arch: 0.26, headLength: 0.31, headWidth: 0.048, lean: 0.065 },
  { key: 'panicum-virgatum', name: '스위치그라스', head: 'switch', phase: 5.93,
    leaf: shade(mix(green, P.teal, 0.23), 0.94), seed: mix(P.brass, P.clay, 0.28),
    foliage: 0.66, spread: 0.25, width: 0.033, arch: 0.14, headLength: 0.30, headWidth: 0.105, lean: 0.08 },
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

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  allParts().push(part);
  return part;
}

// A closed sweep with four to six sides; smooth vertex normals keep the small
// profiles soft. Rings share vertices, including the circumference seam.
function sweep(material, points, radii, sides = 5, flatten = 1, frameAngle = 0) {
  const part = mesh(material);
  const direction = unit(sub(points.at(-1), points[0]));
  const ref = Math.abs(direction[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0];
  const a = unit(cross(direction, ref)), b = cross(direction, a);
  const side = add(mul(a, Math.cos(frameAngle)), mul(b, Math.sin(frameAngle)));
  for (let i = 0; i < points.length; i++) {
    const tangent = unit(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)]));
    const across = unit(sub(side, mul(tangent, side.reduce((s, v, k) => s + v * tangent[k], 0))));
    const normal = unit(cross(tangent, across));
    const dr = ((radii[Math.min(i + 1, radii.length - 1)] - radii[Math.max(0, i - 1)]) /
      (Math.hypot(...sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)])) || 1));
    for (let j = 0; j < sides; j++) {
      const angle = j * TAU / sides;
      const offset = add(mul(across, Math.cos(angle) * radii[i]), mul(normal, Math.sin(angle) * radii[i] * flatten));
      part.positions.push(...add(points[i], offset));
      part.normals.push(...unit(add(add(mul(across, Math.cos(angle)), mul(normal, Math.sin(angle) / flatten)), mul(tangent, -dr))));
      part.uvs.push(j / sides, i / (points.length - 1));
    }
    if (i) for (let j = 0; j < sides; j++) {
      const a0 = (i - 1) * sides + j, a1 = (i - 1) * sides + (j + 1) % sides;
      const b0 = i * sides + j, b1 = i * sides + (j + 1) % sides;
      part.indices.push(a0, a1, b0, a1, b1, b0);
    }
  }
  // The ends of leaves and grains have zero radius. Stems use tiny end caps.
  if (radii[0]) for (let j = 1; j < sides - 1; j++) part.indices.push(0, j + 1, j);
  if (radii.at(-1)) {
    const k = (points.length - 1) * sides;
    for (let j = 1; j < sides - 1; j++) part.indices.push(k, k + j, k + j + 1);
  }
  part.box = bounds(part.positions);
  return part;
}

function stalk(material, points, width) {
  return sweep(material, points, points.map((_, i) => width * (1 - 0.44 * i / (points.length - 1))), 4);
}

function grain(material, start, end, width, sides = 5) {
  return sweep(material, [start, lerp(start, end, 0.29), lerp(start, end, 0.71), end],
    [0, width, width * 0.81, 0], sides, 0.72);
}

// A gently folded blade with a real back. The narrow diamond cross section
// supplies a rounded central rib, leaf margins, and a tapered curled tip.
function blade(material, root, angle, height, reach, width, droop, twist = 0) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)];
  const perpendicular = [-dir[2], 0, dir[0]];
  const times = [0, 0.14, 0.30, 0.49, 0.69, 0.87, 1];
  const points = times.map(t => add(root, add(mul(dir, reach * t ** 1.55),
    add([0, height * (Math.sin(t * 1.35) - droop * 0.5 * t ** 3), 0], mul(perpendicular, twist * Math.sin(Math.PI * t))))));
  const widths = [0.14, 0.72, 1, 0.93, 0.73, 0.34, 0].map(v => v * width / 2);
  return sweep(material, points, widths, 5, 0.20);
}

let sharedTextures;
function surfaces() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-(((u - 0.5) / 0.055) ** 2));
      const veins = Math.cos(u * TAU * 12 + Math.sin(v * TAU) * 0.16);
      const edge = Math.abs(u - 0.5) * 0.13;
      const mottling = (noise(u, v, 8, 1401) - 0.5) * 0.055;
      return shade(P.ivory, 0.93 + rib * 0.055 + veins * 0.012 - edge * 0.6 + mottling + v * 0.012);
    }),
    texture(128, (u, v) => {
      const husk = Math.sin(u * TAU * 8 + Math.sin(v * TAU * 3) * 0.6);
      const flecks = noise(u, v, 32, 1417) > 0.8 ? -0.07 : 0;
      return shade(P.ivory, 0.91 + husk * 0.035 + flecks + (noise(u, v, 7, 1429) - 0.5) * 0.05);
    }),
  ]);
  return sharedTextures;
}

function plume(species, origin, axis, length, index, rng) {
  const tip = add(origin, mul(axis, length));
  const side = unit(cross(axis, [0, 0, 1]));
  const depth = unit(cross(axis, side));
  const offset = (p, a, r) => add(p, add(mul(side, Math.cos(a) * r), mul(depth, Math.sin(a) * r)));
  const headMaterial = index % 3 ? 4 : 5;
  const w = species.headWidth;
  if (species.head === 'brush') {
    const points = [0, 0.05, 0.17, 0.45, 0.75, 0.94, 1].map(t => add(lerp(origin, tip, t), mul(side, Math.sin(t * Math.PI) * length * 0.08)));
    sweep(headMaterial, points, [0, w * 0.55, w * 0.95, w, w * 0.94, w * 0.50, 0], 6, 0.88);
    // A cylindrical brush, with small floret seams and short soft hairs rather
    // than large projecting kernels. Every hair has a solid triangular section.
    const centerAt = t => add(lerp(origin, tip, t), mul(side, Math.sin(t * Math.PI) * length * 0.08));
    for (let j = 0; j < 3; j++) {
      const t = 0.19 + j * 0.23, a = j * 2.39996 + index;
      const p = offset(centerAt(t), a, w * 0.84);
      grain(j % 2 ? 4 : 5, p, add(p, mul(axis, length * 0.18)), w * 0.18, 4);
    }
    for (let j = 0; j < 16; j++) {
      const t = 0.08 + j * 0.051, a = j * 2.39996 + index;
      const q = offset(centerAt(t), a, w * 0.84);
      const end = offset(add(q, mul(axis, length * 0.10)), a, w * 0.62);
      const middle = offset(lerp(q, end, 0.52), a, w * 0.10);
      sweep(5, [q, middle, end], [w * 0.055, w * 0.045, 0], 3);
    }
    return;
  }
  if (species.head === 'feather' || species.head === 'hair') {
    const feather = species.head === 'feather';
    const times = [0, 0.22, 0.48, 0.73, 1];
    const curve = t => add(lerp(origin, tip, t), mul(side, length * (feather ? 0.18 : 0.10) * Math.sin(t * Math.PI * 0.8)));
    const path = times.map(curve);
    sweep(headMaterial, path, feather ? [0, w * 0.75, w, w * 0.59, 0] : [0, w * 0.76, w * 0.57, w * 0.28, 0], 5, feather ? 0.46 : 0.70);
    for (let j = 0; j < (feather ? 7 : 5); j++) {
      const t = 0.12 + j * (feather ? 0.10 : 0.14);
      const a = j % 2 ? 0.23 : Math.PI + 0.23;
      const p = offset(curve(t), a, w * 0.18);
      const end = offset(add(p, mul(axis, length * (feather ? 0.30 : 0.47))), a,
        w * (feather ? 1.25 : 0.75));
      sweep(j % 3 ? 4 : 5, [p, lerp(p, end, 0.33), lerp(p, end, 0.70), end],
        [w * 0.09, w * (feather ? 0.20 : 0.065), w * 0.065, 0], 3, feather ? 0.35 : 1);
    }
    return;
  }

  // Open, species-specific panicles: golden oats, tiny airy grains, wavy red
  // branchlets, narrow moor-grass spikes, and the switchgrass's open crown.
  const oat = species.head === 'oat' || species.head === 'blue-oat';
  const compact = species.head === 'moor' || species.head === 'tuft';
  const silk = species.head === 'silk';
  const branches = oat ? 6 : compact ? 6 : silk ? 5 : 7;
  const central = [origin, lerp(origin, tip, 0.46), tip];
  stalk(3, central, 0.0018);
  for (let j = 0; j < branches; j++) {
    const t = 0.11 + j * 0.112;
    const angle = j * 2.399963 + index * 0.8;
    const start = lerp(origin, tip, t);
    const radius = w * (0.55 + Math.sin(t * Math.PI) * 0.55) * (1 - t * 0.30) * (0.84 + rng() * 0.27);
    const rise = length * (compact ? 0.24 : silk ? 0.38 : 0.21);
    const end = offset(add(start, mul(axis, rise)), angle, radius);
    const mid = offset(lerp(start, end, 0.53), angle + (species.head === 'wave' ? 0.65 : 0.1), radius * 0.11);
    stalk(3, [start, mid, end], silk ? 0.00095 : 0.0013);
    const seedLength = length * (oat ? 0.19 : compact ? 0.21 : silk ? 0.13 : 0.10);
    const grainAxis = unit(add(mul(axis, oat ? -0.20 : 0.90), mul(unit(sub(end, start)), 0.5)));
    const endSeed = add(end, mul(grainAxis, seedLength));
    grain((index + j) % 4 ? 4 : 5, end, endSeed, oat ? 0.008 : compact ? 0.007 : silk ? 0.004 : 0.0052, 4);
    if (compact && j % 2 === 0) {
      const extra = offset(add(end, mul(axis, seedLength * 0.5)), angle + 2.0, radius * 0.22);
      grain(5, lerp(mid, end, 0.62), extra, 0.0045, 4);
    }
    if (oat || silk) {
      const awn = add(endSeed, mul(axis, length * (silk ? 0.34 : 0.10)));
      const middle = offset(lerp(endSeed, awn, 0.52), angle, silk ? 0.006 : 0);
      sweep(5, [endSeed, middle, awn], [0.0007, 0.00045, 0], 3);
    }
  }
}

function fit(row, parts) {
  const boxes = parts.map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
        p.normals[i + k] = n[k];
      }
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.includes(s.name) || row.short.includes(s.key));
  if (!species) throw new Error(`Unknown nat014 species: ${row.name} (${row.short})`);
  const wide = row.name.includes('넓게');
  // Both the species and catalog form affect growth, including hashed short IDs.
  const rng = random(`${species.key}:${row.name}:${row.short}`);
  const first = allParts().length;
  const count = wide ? 3 : 2;
  const rotation = species.phase + (rng() - 0.5) * 0.28;
  const centers = [];
  for (let c = 0; c < count; c++) {
    const radius = wide ? 0.236 + rng() * 0.025 : 0.208 + rng() * 0.025;
    if (wide) {
      const [x, z] = [[-0.25, 0.11], [0.24, 0.10], [-0.10, -0.23]][c];
      const angle = Math.sin(rotation) * 0.15;
      centers.push([(x * Math.cos(angle) - z * Math.sin(angle)) * radius / 0.245,
        0, (x * Math.sin(angle) + z * Math.cos(angle)) * radius / 0.245]);
    } else {
      centers.push([(c ? 1 : -1) * radius, 0,
        (c ? 1 : -1) * (0.035 + Math.sin(rotation) * 0.028)]);
    }
  }
  for (let c = 0; c < count; c++) {
    const center = centers[c];
    const growth = 0.86 + rng() * 0.15;
    const leaves = wide ? 12 : 18;
    const spin = species.phase + c * 0.83 + rng() * 0.48;
    // Basal leaf sheaths are narrow living bundles, not ground covers or discs.
    for (let j = 0; j < 3; j++) {
      const a = spin + j * TAU / 3;
      const root = add(center, [Math.cos(a) * 0.009, 0, Math.sin(a) * 0.009]);
      sweep(2, [root, add(root, [Math.cos(a) * 0.008, 0.045, Math.sin(a) * 0.008]),
        add(root, [Math.cos(a) * 0.017, 0.095 * growth, Math.sin(a) * 0.017])], [0.007, 0.009, 0], 5, 0.60);
    }
    for (let j = 0; j < leaves; j++) {
      const angle = spin + j * 2.399963 + (rng() - 0.5) * 0.27;
      const outer = j % 3 === 0;
      const height = species.foliage * growth * (outer ? 0.80 + rng() * 0.17 : 0.88 + rng() * 0.23);
      const reach = species.spread * (outer ? 0.90 + rng() * 0.25 : 0.38 + rng() * 0.50);
      const root = add(center, [Math.cos(angle) * 0.008, 0.008 + rng() * 0.022, Math.sin(angle) * 0.008]);
      blade(j % 7 === 0 ? 1 : j % 4 === 0 ? 2 : 0, root, angle, height, reach,
        species.width * (0.72 + rng() * 0.39), species.arch * (outer ? 1.15 : 0.55), (rng() - 0.5) * 0.035);
    }

    const culms = wide ? 3 : 4;
    for (let j = 0; j < culms; j++) {
      const angle = spin + j * TAU / culms + rng() * 0.32;
      const height = growth * (0.90 + rng() * 0.10);
      const reach = species.lean * (0.40 + rng() * 0.67);
      const root = add(center, [Math.cos(angle) * 0.012, 0.014, Math.sin(angle) * 0.012]);
      const top = add(center, [Math.cos(angle) * reach, height, Math.sin(angle) * reach]);
      const axis = unit(sub(top, root));
      const headBase = sub(top, mul(axis, species.headLength));
      const middle = lerp(root, headBase, 0.58);
      if (species.head === 'wave') {
        middle[0] += Math.sin(angle * 2) * 0.038;
        middle[2] += Math.cos(angle * 3) * 0.022;
      }
      stalk(3, [root, middle, headBase], species.head === 'silk' || species.head === 'wave' ? 0.0022 : 0.0030);
      // A small swollen node and an attached flag leaf on alternating culms.
      const node = lerp(root, headBase, 0.37 + (j % 2) * 0.13);
      grain(2, add(node, [0, -0.005, 0]), add(node, [0, 0.007, 0]), 0.0046, 4);
      if (j % 2 === 0 || species.head === 'switch') {
        blade(j % 3 ? 0 : 1, node, angle + 0.7, species.foliage * 0.39,
          species.spread * 0.46, species.width * (species.head === 'switch' ? 1.12 : 0.65), species.arch * 0.8);
      }
      plume(species, headBase, axis, species.headLength, c * culms + j, rng);
    }
  }
  const parts = allParts().slice(first);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 4000) throw new Error(`nat014 geometry budget exceeded: ${points}`);
  fit(row, parts);
  const color = a => [...a.map(v => v / 255), 1];
  const sunlitLeaf = species.head === 'silk' ? mix(species.leaf, species.seed, 0.64) :
    species.head === 'hair' ? mix(species.leaf, species.seed, 0.28) : mix(species.leaf, P.sage, 0.22);
  return {
    materials: [
      { name: `${species.key} living blades`, texture: 0, color: color(species.leaf) },
      { name: `${species.key} sunlit young blades`, texture: 0, color: color(sunlitLeaf) },
      { name: `${species.key} sheaths and nodes`, texture: 0, color: color(shade(species.leaf, 0.78)) },
      { name: `${species.key} ribbed culms`, texture: 0, color: color(mix(species.leaf, P.brass, 0.23)) },
      { name: `${species.key} ripe florets`, texture: 1, color: color(freshen(species.seed, 1.34, 1.05)) },
      { name: `${species.key} soft awns`, texture: 1, color: color(freshen(mix(species.seed, P.butter, 0.24), 1.20, 1.05)) },
    ],
    textures: await surfaces(),
    bake: { rays: 24, far: Math.min(0.10, row.h * 0.14), strength: 0.19 },
  };
}
