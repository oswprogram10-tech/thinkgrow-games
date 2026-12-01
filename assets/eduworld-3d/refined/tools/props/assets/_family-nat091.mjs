// Five orchard species, each with a standard, broad-grown and split/asymmetric form.
// Solid closed foliage and leaves: no alpha cards, ground meshes or name labels.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (a, factors) => a.map((v, i) => v * (Array.isArray(factors) ? factors[i] : factors));
const rgba = (a) => [...a.map((v) => Math.min(1, v / 255)), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => add(scale(a, 1 - t), scale(b, t));

const SPECIES = [
  { key: 'malus-domestica', name: '사과나무', green: tint(PALETTE.sage, [0.52, 0.76, 0.36]), fruit: tint(PALETTE.blush, [1.04, 0.51, 0.47]), blush: tint(PALETTE.clay, [1.14, 0.48, 0.46]), leaf: [0.34, 0.18], shape: 'oval', ring: 9, phase: 0.13, upright: 0.01, crown: [1.04, 0.98, 1.00] },
  { key: 'pyrus-pyrifolia', name: '배나무', green: tint(PALETTE.sage, [0.44, 0.70, 0.37]), fruit: tint(PALETTE.butter, [1, 0.88, 0.57]), blush: tint(PALETTE.brass, [1.14, 1.04, 0.78]), leaf: [0.34, 0.235], shape: 'round', ring: 10, phase: 0.48, upright: 0.035, crown: [0.95, 1.08, 0.98] },
  { key: 'prunus-persica', name: '복사나무', green: tint(PALETTE.sage, [0.50, 0.75, 0.34]), fruit: tint(PALETTE.peach, [1.04, 0.90, 0.75]), blush: tint(PALETTE.blush, [1.06, 0.64, 0.68]), leaf: [0.50, 0.108], shape: 'lance', ring: 8, phase: 0.92, upright: -0.015, crown: [1.09, 0.86, 0.90] },
  { key: 'prunus-salicina', name: '자두나무', green: tint(PALETTE.sage, [0.46, 0.67, 0.33]), fruit: tint(PALETTE.lilac, [0.67, 0.43, 0.74]), blush: tint(mix(PALETTE.lilac, PALETTE.blush, 0.45), [0.84, 0.53, 0.79]), leaf: [0.36, 0.14], shape: 'pointed', ring: 9, phase: 1.27, upright: 0.045, crown: [0.94, 1.13, 0.96] },
  { key: 'prunus-armeniaca', name: '살구나무', green: tint(PALETTE.sage, [0.56, 0.77, 0.36]), fruit: tint(mix(PALETTE.peach, PALETTE.butter, 0.35), [1.05, 0.80, 0.42]), blush: tint(PALETTE.clay, [1.18, 0.84, 0.46]), leaf: [0.32, 0.25], shape: 'heart', ring: 8, phase: 1.71, upright: 0.015, crown: [1.04, 1.03, 1.07] },
];

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}

function mesh(material, positions, normals, uvs, indices) {
  const part = bounds({ material, positions, normals, uvs, indices });
  allParts().push(part);
  return part;
}

// Smooth low-resolution lobes; rounded silhouettes without the originals' hard facets.
function lobe(material, center, radii, { sides = 12, rings = 6, phase = 0, wobble = 0.045, fruit = false } = {}) {
  const P = [], N = [], U = [], I = [];
  function vertex(theta, phi, u, v) {
    const st = Math.sin(theta), ct = Math.cos(theta);
    const ripple = 1 + wobble * Math.sin(phi * (fruit ? 5 : 3) + phase) * st * st;
    const shape = [Math.cos(phi) * st * ripple, ct, Math.sin(phi) * st * ripple];
    if (fruit) shape[1] *= 1 - 0.12 * Math.abs(ct) ** 5;
    P.push(...shape.map((a, k) => center[k] + radii[k] * a));
    N.push(...unit(shape.map((a, k) => a / radii[k])));
    U.push(u, v);
  }
  vertex(0, 0, 0.5, 0);
  for (let j = 1; j < rings; j++) for (let i = 0; i <= sides; i++) vertex(Math.PI * j / rings, TAU * i / sides, i / sides, j / rings);
  const bottom = P.length / 3;
  vertex(Math.PI, 0, 0.5, 1);
  for (let i = 0; i < sides; i++) I.push(0, i + 2, i + 1);
  for (let j = 0; j < rings - 2; j++) for (let i = 0; i < sides; i++) {
    const a = 1 + j * (sides + 1) + i, b = a + sides + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const last = 1 + (rings - 2) * (sides + 1);
  for (let i = 0; i < sides; i++) I.push(bottom, last + i, last + i + 1);
  return mesh(material, P, N, U, I);
}

// Tapered, gently bent wood; roots and branch collars share the same bark texture.
function twig(material, path, radii, sides = 7) {
  const P = [], N = [], U = [], I = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    if (j) distance += Math.hypot(...sub(path[j], path[j - 1]));
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const right = unit(cross(tangent, Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const forward = cross(right, tangent);
    for (let i = 0; i <= sides; i++) {
      const angle = TAU * i / sides;
      const n = add(scale(right, Math.cos(angle)), scale(forward, Math.sin(angle)));
      P.push(...add(path[j], scale(n, radii[j]))); N.push(...n); U.push(i / sides, distance / 0.65);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  // Small end caps avoid seeing into cut stems or the ground contact.
  for (const end of [0, path.length - 1]) {
    const c = P.length / 3;
    P.push(...path[end]); N.push(...unit(sub(path[end], path[end ? end - 1 : 1]))); U.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const a = end * (sides + 1) + i;
      I.push(...(end ? [c, a + 1, a] : [c, a, a + 1]));
    }
  }
  return mesh(material, P, N, U, I);
}

// A closed, gently folded leaf with a pointed tip and species-specific outline.
function leaf(material, center, length, width, angle, tilt, shape) {
  const side = shape === 'heart'
    ? [[-0.23, 0.015, -0.46], [-0.45, 0.02, -0.34], [-0.50, 0.02, -0.16], [-0.39, 0.01, 0.12], [-0.23, 0, 0.33]]
    : shape === 'round'
      ? [[-0.26, 0.015, -0.37], [-0.45, 0.02, -0.18], [-0.50, 0.02, 0.04], [-0.40, 0.01, 0.25], [-0.20, 0, 0.39]]
      : [[-0.20, 0.015, -0.37], [-0.40, 0.02, -0.18], [-0.50, 0.02, 0.04], [-0.35, 0.01, 0.25], [-0.16, 0, 0.40]];
  const outline = [[0, 0, shape === 'heart' ? -0.34 : -0.5], ...side, [0, -0.035, 0.5], ...side.slice().reverse().map(([x, y, z]) => [-x, y, z])];
  const perimeter = outline.length;
  outline.push([0, 0.10, -0.02], [0, -0.025, -0.02]);
  const P = [], N = [], U = [], I = [];
  const turn = ([x, y, z]) => {
    const yy = y * Math.cos(tilt) - z * Math.sin(tilt), zz = y * Math.sin(tilt) + z * Math.cos(tilt);
    return [x * Math.cos(angle) + zz * Math.sin(angle), yy, -x * Math.sin(angle) + zz * Math.cos(angle)];
  };
  for (let i = 0; i < outline.length; i++) {
    const [x, y, z] = outline[i];
    P.push(...add(center, turn([x * width, y * length, z * length])));
    N.push(...unit(turn([x * 0.8, i === perimeter + 1 ? -1 : 1, z * 0.13]))); U.push(x + 0.5, z + 0.5);
  }
  for (let i = 0; i < perimeter; i++) { I.push(perimeter, i, (i + 1) % perimeter); I.push(perimeter + 1, (i + 1) % perimeter, i); }
  return mesh(material, P, N, U, I);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => tint(PALETTE.white, 0.93 + fbm(u, v, 6, 91) * 0.065 + noise(u, v, 32, 22) * 0.025)),
    texture(128, (u, v) => {
      const mid = Math.abs(u - 0.5) < 0.012;
      const side = Math.abs((((v + Math.abs(u - 0.5) * 0.85) * 7) % 1) - 0.5) < 0.028;
      return tint(PALETTE.white, mid ? 0.83 : side ? 0.90 : 0.97 + fbm(u, v, 5, 17) * 0.025);
    }),
    texture(128, (u, v) => {
      const grain = Math.sin((u * 14 + fbm(u, v, 5, 77) * 0.35) * TAU);
      const lenticel = noise(u, v, 34, 6) > 0.96 ? 1.12 : 1;
      return tint(mix(WOODS.walnut.base, WOODS.oak.base, 0.24), (0.95 + grain * 0.035 + fbm(u, v, 8, 64) * 0.07) * lenticel);
    }),
    texture(128, (u, v) => {
      const dot = noise(u, v, 57, 44) > 0.975 ? 0.89 : 1;
      return tint(PALETTE.white, (0.96 + fbm(u, v, 7, 87) * 0.035) * dot);
    }),
  ]);
  return sharedTextures;
}

function fit(parts, row) {
  const lo = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  const factors = target.map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map((k) => part.normals[i + k] / factors[k]));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - origin[k]) * factors[k]; part.normals[i + k] = n[k]; }
    }
    bounds(part);
  }
}

export default async function make(row) {
  const species = SPECIES.find((s) => row.short.includes(s.key) || row.name.includes(s.name));
  if (!species) throw new Error(`Unknown orchard tree: ${row.short}`);
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rng = random(`${species.key}:${form}`);
  const W = row.w, D = row.d, H = row.h;
  const start = allParts().length;
  const BARK = 0, GREEN = 1, LIGHT = 2, DARK = 3, LEAF = 4, YOUNG = 5, FRUIT = 6, BLUSH = 7, SCAR = 8;
  const materials = [
    { name: 'Warm matte bark, grain and lenticels', texture: 2 },
    { name: `${species.key} green crown`, texture: 0, color: rgba(species.green) },
    { name: `${species.key} sunlit crown`, texture: 0, color: rgba(tint(species.green, [1.10, 1.05, 1.04])) },
    { name: `${species.key} inner crown`, texture: 0, color: rgba(tint(species.green, 0.91)) },
    { name: `${species.shape} veined mature leaves`, texture: 1, color: rgba(tint(species.green, [0.95, 1.02, 0.91])) },
    { name: `${species.shape} veined young leaves`, texture: 1, color: rgba(tint(species.green, [1.12, 1.08, 0.98])) },
    { name: `${species.key} ripe fruit`, texture: 3, color: rgba(species.fruit) },
    { name: `${species.key} fruit sun blush`, texture: 3, color: rgba(species.blush) },
    { name: 'Fruit calyx and bud scars', color: rgba(tint(WOODS.walnut.base, 0.75)) },
  ];

  const lean = form === 2 ? W * 0.035 : W * (rng() - 0.5) * 0.018;
  const junction = [lean, H * (form === 2 ? 0.30 : 0.43), -D * 0.012];
  twig(BARK, [[0, 0, 0], [W * 0.009, H * 0.15, 0], [lean * 0.6, H * 0.28, D * 0.008], junction], [H * 0.043, H * 0.033, H * 0.027, H * 0.022], 10);
  for (let i = 0; i < 5; i++) {
    const a = species.phase + i * TAU / 5 + rng() * 0.24;
    twig(BARK, [[0, H * 0.13, 0], [Math.cos(a) * H * 0.052, H * 0.035, Math.sin(a) * H * 0.052], [Math.cos(a) * H * 0.105, H * 0.008, Math.sin(a) * H * 0.095]], [H * 0.022, H * 0.019, H * 0.006], 6);
  }
  for (const a of [species.phase + 0.7, species.phase + 3.9]) {
    const location = [Math.cos(a) * H * 0.030 + W * 0.006, H * (0.19 + rng() * 0.10), Math.sin(a) * H * 0.030];
    lobe(BARK, location, [H * 0.014, H * 0.023, H * 0.013], { sides: 7, rings: 4, wobble: 0 });
    lobe(SCAR, add(location, [Math.cos(a) * H * 0.010, 0, Math.sin(a) * H * 0.010]), [H * 0.006, H * 0.012, H * 0.005], { sides: 6, rings: 4, wobble: 0 });
  }

  const leaders = form === 2 ? [
    [W * -0.12, H * 0.56, D * -0.035],
    [W * 0.145, H * 0.63, D * 0.048],
  ] : [[lean, H * 0.57, D * -0.012]];
  for (const end of leaders) twig(BARK, [junction, lerp(junction, end, 0.48), end], [H * 0.023, H * 0.018, H * 0.010], 8);

  const clumps = [];
  const count = species.ring + (form === 1 ? 2 : 0);
  for (let i = 0; i < count; i++) {
    const a = i * TAU / count + species.phase + (rng() - 0.5) * 0.18;
    const asymmetric = form === 2 ? (Math.cos(a) > 0 ? 1.08 : 0.88) : 1;
    const center = [Math.cos(a) * W * (0.300 + rng() * 0.035) * asymmetric, H * (0.73 + species.upright + Math.sin(a * 2 + species.phase) * 0.052 + (rng() - 0.5) * 0.065 + (form === 2 ? Math.cos(a) * 0.085 : 0)), Math.sin(a) * D * (0.30 + rng() * 0.035)];
    const radii = [W * (0.124 + rng() * 0.016) * species.crown[0], H * (0.148 + rng() * 0.018) * species.crown[1], D * (0.124 + rng() * 0.016) * species.crown[2]];
    clumps.push({ center, radii, a });
    const from = leaders[form === 2 && Math.cos(a) > 0 ? 1 : 0];
    const middle = lerp(from, center, 0.55); middle[1] -= H * 0.04;
    twig(BARK, [lerp(junction, from, 0.65), middle, center], [H * 0.016, H * 0.011, H * 0.0045], 7);
    const secondary = add(middle, [Math.cos(a + 0.4) * W * 0.065, H * 0.11, Math.sin(a + 0.4) * D * 0.065]);
    twig(BARK, [middle, secondary], [H * 0.008, H * 0.0025], 6);
    lobe(i % 5 === 0 ? DARK : i % 3 === 0 ? LIGHT : GREEN, center, radii, { phase: a });
    if (i % 3 === 1) {
      const shoulder = add(center, [Math.cos(a + 0.75) * radii[0] * 0.65, radii[1] * 0.22, Math.sin(a + 0.75) * radii[2] * 0.65]);
      lobe(i % 2 ? LIGHT : GREEN, shoulder, [radii[0] * 0.58, radii[1] * 0.68, radii[2] * 0.58], { sides: 10, rings: 5, phase: a + 0.9 });
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = species.phase + i * TAU / 3;
    const center = [Math.cos(a) * W * 0.13 + (form === 2 ? W * 0.045 : 0), H * (0.86 + species.upright + (rng() - 0.5) * 0.065), Math.sin(a) * D * 0.12];
    const radii = [W * 0.143 * species.crown[0], H * (0.13 + rng() * 0.025) * species.crown[1], D * 0.142 * species.crown[2]];
    lobe(i % 2 ? LIGHT : GREEN, center, radii, { phase: a + 0.5 });
    clumps.push({ center, radii, a });
  }

  function fruitAt(location, r, a) {
    const isPear = species.shape === 'round', isPlum = species.shape === 'pointed';
    const fruitRadii = [r, r * (isPear ? 0.90 : isPlum ? 1.12 : 0.97), r * 0.96];
    const fruit = lobe(FRUIT, location, fruitRadii, { sides: 9, rings: 5, wobble: 0.035, fruit: true });
    // A few longitudinal fruit sectors carry a warm cheek, with no transparent overlay.
    const blushIndices = [], mainIndices = [];
    for (let k = 0; k < fruit.indices.length; k += 3) {
      const indices = fruit.indices.slice(k, k + 3);
      const cheek = indices.reduce((sum, idx) => sum + fruit.positions[idx * 3], 0) / 3 > location[0] + r * 0.35;
      (cheek ? blushIndices : mainIndices).push(...indices);
    }
    // Keep shared positions separate from each material's index buffer to stay inside the point budget.
    fruit.indices = mainIndices;
    if (blushIndices.length) {
      const mapping = new Map(), P = [], N = [], U = [], I = [];
      for (const old of blushIndices) {
        if (!mapping.has(old)) { mapping.set(old, P.length / 3); P.push(...fruit.positions.slice(old * 3, old * 3 + 3)); N.push(...fruit.normals.slice(old * 3, old * 3 + 3)); U.push(...fruit.uvs.slice(old * 2, old * 2 + 2)); }
        I.push(mapping.get(old));
      }
      mesh(BLUSH, P, N, U, I);
    }
    twig(BARK, [add(location, [0, r * 0.75, 0]), add(location, [r * 0.10, r * 1.70, 0])], [r * 0.09, r * 0.065], 5);
    lobe(SCAR, add(location, [0, -fruitRadii[1] * 0.85, 0]), [r * 0.16, r * 0.06, r * 0.16], { sides: 5, rings: 3, wobble: 0 });
    leaf(YOUNG, add(location, [r * 0.65, r * 1.55, 0]), species.leaf[0] * 0.52, species.leaf[1] * 0.55, a + 1.1, -0.4, species.shape);
  }

  for (let i = 0; i < clumps.length; i++) {
    const { center, radii, a } = clumps[i];
    // Leaves follow the crown's surface and stand clear enough to read their outline.
    for (let j = 0; j < 9; j++) {
      const phi = a + j * 2.39996 + rng() * 0.28;
      const elevation = j < 3 ? 0.65 + rng() * 0.25 : -0.05 + rng() * 0.38;
      const horizontal = Math.sqrt(1 - elevation * elevation);
      const location = add(center, [Math.cos(phi) * (radii[0] + 0.04) * horizontal, (radii[1] + 0.04) * elevation, Math.sin(phi) * (radii[2] + 0.04) * horizontal]);
      const size = 0.86 + rng() * 0.35;
      leaf(j % 3 ? LEAF : YOUNG, location, species.leaf[0] * size, species.leaf[1] * size, Math.PI / 2 - phi, Math.acos(elevation) * 0.72 + (rng() - 0.5) * 0.35, species.shape);
    }
    if (i >= count) continue;
    const r = H * (species.key === 'prunus-salicina' ? 0.031 : 0.036) * (0.92 + rng() * 0.17);
    const drop = 0.48 + rng() * 0.25;
    const outside = Math.sqrt(1.15 - drop * drop);
    const location = add(center, [Math.cos(a) * radii[0] * outside, -radii[1] * drop, Math.sin(a) * radii[2] * outside]);
    fruitAt(location, r, a);
    if (i % 4 === 1) {
      const paired = add(location, [-Math.sin(a) * r * 2.0, r * 0.62, Math.cos(a) * r * 2.0]);
      fruitAt(paired, r * 0.85, a + 0.3);
    }
  }

  fit(allParts().slice(start), row);
  return { materials, textures: await textures(), bake: { far: 0.25, strength: 0.32 } };
}
