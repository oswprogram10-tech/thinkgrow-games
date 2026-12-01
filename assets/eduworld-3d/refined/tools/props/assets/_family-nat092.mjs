// Five leguminous tree species, with catalog-sized standard, spreading, and split forms.
// All leaves, flowers, and pods are opaque solid meshes; three identical family textures.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (a, b) => a.map((v, i) => v * b[i]);
const linear = (rgb) => [...rgb.map((v) => {
  const x = Math.min(255, Math.max(0, v)) / 255;
  return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
}), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map((v) => v * k);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function random(seed) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => { n += 0x6d2b79f5; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = [
  { key: 'styphnolobium-japonicum', green: [0.60, 0.77, 0.43], lobes: 12, crown: [0.215, 0.19, 0.215], stem: 0.39, pairs: 4, leaf: [0.17, 0.073], habit: 'round', bark: 0.22 },
  { key: 'robinia-pseudoacacia', green: [0.66, 0.80, 0.40], lobes: 11, crown: [0.19, 0.22, 0.19], stem: 0.37, pairs: 4, leaf: [0.15, 0.088], habit: 'upright', bark: 0.40 },
  { key: 'albizia-julibrissin', green: [0.54, 0.75, 0.43], lobes: 13, crown: [0.205, 0.10, 0.20], stem: 0.43, pairs: 5, leaf: [0.10, 0.034], habit: 'umbrella', bark: 0.15 },
  { key: 'gleditsia-japonica', green: [0.68, 0.79, 0.34], lobes: 10, crown: [0.18, 0.22, 0.17], stem: 0.39, pairs: 5, leaf: [0.145, 0.054], habit: 'open', bark: 0.50 },
  { key: 'gleditsia-sinensis', green: [0.52, 0.69, 0.34], lobes: 12, crown: [0.215, 0.16, 0.20], stem: 0.36, pairs: 3, leaf: [0.19, 0.080], habit: 'vase', bark: 0.62 },
];

function bounds(p) {
  p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
    p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
  }
  return p;
}
function mesh(material) { return { material, positions: [], normals: [], uvs: [], indices: [] }; }
function finish(p) { bounds(p); allParts().push(p); return p; }
function vertex(p, at, normal, uv) { p.positions.push(...at); p.normals.push(...normal); p.uvs.push(...uv); }

// Smooth, gently lobed crowns rather than faceted polygon balls.
function ellipsoid(material, center, radius, phase = 0, segments = 10, rings = 6, lobing = 0.075, dest = null) {
  const p = dest || mesh(material), base = p.positions.length / 3;
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, lat = Math.PI * v;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments, a = TAU * u;
      const d = [Math.sin(lat) * Math.cos(a), Math.cos(lat), Math.sin(lat) * Math.sin(a)];
      const swell = 1 + lobing * Math.sin(a * 3 + phase) * Math.sin(lat) ** 2 + lobing * 0.4 * Math.sin(a * 5 + lat * 3 + phase);
      vertex(p, center.map((c, k) => c + radius[k] * d[k] * swell), norm(d.map((x, k) => x / radius[k])), [u * 2, v]);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = base + j * (segments + 1) + i, b = a + segments + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return dest ? p : finish(p);
}

// Tapered branch with a continuous smooth bend; native bark grain follows its length.
function branch(material, points, radii, sides = 7, dest = null) {
  const p = dest || mesh(material), base = p.positions.length / 3;
  let length = 0;
  for (let j = 0; j < points.length; j++) {
    if (j) length += Math.hypot(...sub(points[j], points[j - 1]));
    const axis = norm(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const e = norm(cross(Math.abs(axis[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1], axis)), f = cross(axis, e);
    for (let i = 0; i <= sides; i++) {
      const a = i / sides * TAU, n = add(mul(e, Math.cos(a)), mul(f, Math.sin(a)));
      vertex(p, add(points[j], mul(n, radii[j])), n, [i / sides, length / 0.65]);
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = base + j * (sides + 1) + i, b = a + sides + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const j of [0, points.length - 1]) {
    const c = p.positions.length / 3, n = norm(sub(points[j], points[j ? j - 1 : 1]));
    vertex(p, points[j], n, [0.5, 0.5]);
    for (let i = 0; i < sides; i++) {
      const a = base + j * (sides + 1) + i;
      p.indices.push(...(j ? [c, a, a + 1] : [c, a + 1, a]));
    }
  }
  return dest ? p : finish(p);
}

// A thick, cupped, oval leaflet with an actual closed underside, never an alpha card.
function leaflet(p, start, direction, length, width, rounded = false) {
  const forward = norm(direction), right = norm(cross([0, 1, 0], forward));
  const up = norm(cross(forward, right)), base = p.positions.length / 3;
  const outline = [[0, 0], [0.26, -0.85], [0.64, -1], [1, 0], [0.64, 1], [0.26, 0.85]];
  for (let side = 0; side < 2; side++) {
    for (const [t, q] of [[0.48, 0], ...outline]) {
      const arch = q === 0 && t === 0.48 ? 0.095 * length : -0.014 * length;
      const at = add(start, add(mul(forward, (rounded && t > 0.86 ? 0.86 + (t - 0.86) * 0.7 : t) * length), add(mul(right, q * width / 2), mul(up, arch - side * 0.023 * length))));
      vertex(p, at, side ? mul(up, -1) : norm(add(up, mul(right, q * 0.25))), [q * 0.47 + 0.5, 1 - t]);
    }
  }
  for (let i = 0; i < outline.length; i++) {
    const a = base + 1 + i, b = base + 1 + (i + 1) % outline.length, offset = outline.length + 1;
    p.indices.push(base, a, b, base + offset, b + offset, a + offset, a, b + offset, b, a, a + offset, b + offset);
  }
}

function compound(material, anchor, angle, scale, species, rand) {
  const p = mesh(material), dir = [Math.cos(angle), -0.14 + rand() * 0.22, Math.sin(angle)], side = [-dir[2], 0, dir[0]];
  const len = (species.habit === 'umbrella' ? 0.45 : 0.42) * scale;
  const end = add(anchor, mul(dir, len));
  branch(6, [anchor, end], [0.006 * scale, 0.002 * scale], 4);
  if (species.habit === 'umbrella') {
    // Four pinnae, each with two opposite leaflet pairs: a bipinnate silk-tree frond.
    const rachis = mesh(6);
    for (let i = 0; i < 4; i++) {
      const sign = i % 2 ? -1 : 1, t = 0.22 + i * 0.18;
      const root = add(anchor, mul(dir, len * t)), out = norm(add(mul(side, sign), mul(dir, 0.26)));
      const length = 0.18 * scale, across = norm(cross([0, 1, 0], out));
      branch(6, [root, add(root, mul(out, length))], [0.003 * scale, 0.001 * scale], 3, rachis);
      for (let j = 0; j < 2; j++) for (const s of [-1, 1]) {
        const at = add(root, mul(out, length * (0.28 + j * 0.44)));
        leaflet(p, at, norm(add(mul(across, s), mul(out, 0.28))), species.leaf[0] * scale * 0.68, species.leaf[1] * scale * 0.72);
      }
    }
    leaflet(p, add(anchor, mul(dir, len * 0.93)), dir, species.leaf[0] * scale * 0.75, species.leaf[1] * scale * 0.65);
    finish(rachis);
    return finish(p);
  }
  for (let i = 0; i < species.pairs; i++) for (const sign of [-1, 1]) {
    const t = 0.13 + 0.73 * i / Math.max(1, species.pairs - 1), root = add(anchor, mul(dir, len * t));
    const out = norm(add(mul(side, sign), mul(dir, 0.30)));
    out[1] = 0.10 + rand() * 0.14;
    const k = Math.sin(t * Math.PI) * 0.35 + 0.70;
    leaflet(p, root, out, species.leaf[0] * scale * k, species.leaf[1] * scale * k, species.habit === 'upright');
  }
  leaflet(p, add(anchor, mul(dir, len * 0.91)), dir, species.leaf[0] * scale * 0.85, species.leaf[1] * scale * 0.85, species.habit === 'upright');
  return finish(p);
}

function silkFlower(at, phase) {
  const fan = mesh(5);
  // Each narrow filament is a closed triangular prism, not a transparent card.
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * TAU + phase, b = fan.positions.length / 3;
    const start = add(at, [Math.cos(a) * 0.004, -0.003, Math.sin(a) * 0.004]);
    const end = add(at, [Math.cos(a) * 0.044, 0.021 + (i % 3) * 0.006, Math.sin(a) * 0.044]);
    const axis = norm(sub(end, start)), e = norm(cross(axis, [0, 1, 0])), f = cross(axis, e);
    for (const [center, r] of [[start, 0.0027], [end, 0.0023]]) for (let j = 0; j < 3; j++) {
      const t = j / 3 * TAU, n = add(mul(e, Math.cos(t)), mul(f, Math.sin(t)));
      vertex(fan, add(center, mul(n, r)), n, [j / 3, center === start ? 0 : 1]);
    }
    for (let j = 0; j < 3; j++) {
      const next = (j + 1) % 3;
      fan.indices.push(b + j, b + next, b + j + 3, b + next, b + next + 3, b + j + 3);
    }
    fan.indices.push(b, b + 2, b + 1, b + 3, b + 4, b + 5);
  }
  finish(fan);
  ellipsoid(5, add(at, [0, 0.008, 0]), [0.025, 0.018, 0.025], 0, 6, 3, 0);
}

let sharedTextures;
async function textures() {
  sharedTextures ||= Promise.all([
    texture(128, (u, v) => {
      const cloud = noise(u, v, 7, 101), fine = noise(u, v, 38, 103);
      const k = 0.91 + cloud * 0.07 + fine * 0.025;
      return mul(PALETTE.white, k);
    }),
    texture(128, (u, v) => {
      const mid = Math.abs(u - 0.5), vein = Math.abs(((v + mid * 1.9) * 6) % 1 - 0.5);
      const k = mid < 0.019 ? 0.86 : vein < 0.033 && mid < 0.44 ? 0.91 : 0.98 - mid * 0.10;
      return mul(PALETTE.white, k);
    }),
    texture(128, (u, v) => {
      const warp = u + (noise(u, v, 8, 61) - 0.5) * 0.085;
      const groove = Math.sin(warp * TAU * 13 + Math.sin(v * TAU * 2) * 0.45);
      return mul(mix(WOODS.oak.base, WOODS.walnut.base, 0.23), 0.90 + 0.08 * groove + 0.055 * noise(u, v, 30, 67));
    }),
  ]);
  return sharedTextures;
}

function fitToCatalog(row, parts) {
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const size = [row.w, row.h, row.d], factor = size.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * factor[k] - (k === 1 ? 0 : size[k] / 2);
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / factor[k]));
      p.normals.splice(i, 3, ...n);
    }
    bounds(p);
  }
}

export default async function make(row) {
  const species = SPECIES.find((s) => row.short.includes(s.key));
  if (!species) throw Error(`Unknown nat092 species: ${row.short}`);
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rand = random(`${species.key}:${form}`), before = allParts().length;
  const green = tint(PALETTE.sage, species.green);
  const materials = [
    { name: `${species.key} · living green crown`, color: linear(green), texture: 0 },
    { name: 'Sunlit foliage', color: linear(mul(green, 1.10)), texture: 0 },
    { name: 'Inner foliage', color: linear(mul(green, 0.90)), texture: 0 },
    { name: 'Compound leaflet veins', color: linear(mul(green, 1.12)), texture: 1 },
    { name: 'Rounded furrowed bark', texture: 2, color: linear(mix(PALETTE.white, PALETTE.sand, species.bark * 0.25)) },
    { name: species.habit === 'umbrella' ? 'Silk flower rose' : 'Ivory pea flowers', color: linear(species.habit === 'umbrella' ? tint(PALETTE.blush, [1, 0.57, 0.83]) : PALETTE.ivory) },
    { name: 'Green leaf stems', color: linear(mul(green, 0.84)) },
    { name: 'Seed pods', color: linear(mix(WOODS.walnut.base, PALETTE.brass, 0.22)) },
    { name: 'Pollen and silk tips', color: linear(species.habit === 'umbrella' ? PALETTE.blush : PALETTE.butter) },
  ];
  const BARK = 4, stem = species.stem;
  const lean = form === 2 ? -0.060 : (rand() - 0.5) * 0.030;
  const trunk = [[0, 0, 0], [lean * 0.35, 0.15, 0.006], [lean, stem * 0.77, -0.012], [lean * 1.05, stem + 0.10, -0.010]];
  const radius = species.habit === 'umbrella' ? 0.028 : 0.033;
  branch(BARK, trunk, [radius * 1.55, radius, radius * 0.77, radius * 0.53], 9);
  // Rounded buttress roots meet y=0 without adding a ground disc.
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU + rand() * 0.25, r = 0.060 + rand() * 0.018;
    branch(BARK, [[0, 0.065, 0], [Math.cos(a) * r * 0.65, 0.024, Math.sin(a) * r * 0.65], [Math.cos(a) * r, 0.010, Math.sin(a) * r]], [radius * 0.65, radius * 0.30, 0.006], 5);
  }
  const split = [lean, form === 2 ? stem * 0.63 : stem, -0.010];
  if (form === 2) {
    branch(BARK, [trunk[1], split, [0.105, 0.57, 0.025], [0.17, 0.70, 0.045]], [radius * 0.91, radius * 0.78, radius * 0.55, radius * 0.24], 8);
  }
  const lobes = [];
  const phase = rand() * TAU;
  const crownCount = species.lobes + (form === 1 ? 2 : 0);
  for (let i = 0; i < crownCount; i++) {
    const a = i / crownCount * TAU + phase + (rand() - 0.5) * 0.22;
    const umbrella = species.habit === 'umbrella';
    const tier = i % 3, spread = (0.285 + rand() * 0.055) * (form === 1 ? 1.06 : 1);
    let c = [Math.cos(a) * spread, umbrella ? 0.72 + (tier === 0 ? 0.10 : -0.015) + rand() * 0.055 : 0.68 + (tier === 0 ? 0.14 : 0) + rand() * 0.065, Math.sin(a) * spread * (0.92 + rand() * 0.10)];
    if (species.habit === 'upright') c[1] += Math.cos(a * 2 + 1) * 0.055;
    if (species.habit === 'open') c[1] += Math.sin(a * 3) * 0.055;
    if (species.habit === 'vase') c[1] += c[0] * 0.14;
    if (form === 2) { c[0] += c[0] > 0 ? 0.045 : -0.018; c[1] += c[0] > 0 ? 0.035 : -0.065; }
    const r = species.crown.map((v, k) => v * (0.85 + rand() * 0.23) * (k === 1 && form === 1 ? 0.94 : 1));
    const knee = [c[0] * 0.48 + lean * 0.4, stem + (c[1] - stem) * 0.52, c[2] * 0.48];
    const branchStart = form === 2 && c[0] > 0 ? [0.10, 0.53, 0.02] : split;
    branch(BARK, [branchStart, knee, [c[0], c[1] - r[1] * 0.25, c[2]]], [radius * (0.53 + rand() * 0.15), radius * 0.31, radius * 0.09], 6);
    ellipsoid(i % 5 === 0 ? 1 : i % 4 === 0 ? 2 : 0, c, r, rand() * TAU);
    lobes.push({ c, r, a });
  }
  // Fill the heart of the crown, retaining a full readable silhouette at game distance.
  for (let i = 0; i < 3; i++) {
    const c = [(i - 1) * 0.115 + lean, species.habit === 'umbrella' ? 0.83 : 0.84 + (i === 1 ? 0.04 : 0), (rand() - 0.5) * 0.16];
    ellipsoid(i === 1 ? 1 : 0, c, species.crown.map((v, k) => v * (k === 1 ? 1 : 1.02)), rand() * TAU);
  }
  // Species-specific compound leaves along the visible crown perimeter.
  const feathery = species.habit === 'umbrella', shootCount = feathery ? 9 : lobes.length;
  for (let j = 0; j < shootCount; j++) {
    const i = feathery ? Math.floor(j * lobes.length / shootCount) : j;
    const { c, r, a } = lobes[i];
    const anchor = [c[0] + Math.cos(a) * r[0] * 0.91, c[1] + r[1] * 0.12, c[2] + Math.sin(a) * r[2] * 0.91];
    compound(3, anchor, a + 0.8, 0.37 + rand() * 0.045, species, rand);
    if (j % (feathery ? 5 : 4) === 0) compound(3, [c[0], c[1] + r[1] * 0.97, c[2]], a - 0.8, 0.27, species, rand);
  }
  if (species.habit === 'upright') {
    // White pendulous pea-flower racemes, clustered under the crown edge.
    for (let i = 0; i < 12; i++) {
      const { c, r, a } = lobes[i % lobes.length];
      const top = [c[0] + Math.cos(a) * r[0] * 1.025, c[1] + r[1] * 0.04, c[2] + Math.sin(a) * r[2] * 1.025];
      const length = 0.13 + rand() * 0.035, flowers = mesh(5);
      branch(6, [top, add(top, [0.012, -length, 0.007])], [0.003, 0.0015], 4);
      for (let j = 0; j < 5; j++) {
        const a = j * 2.5, t = j / 5, at = add(top, [Math.cos(a) * 0.015 * (1 - t * 0.5), -t * length, Math.sin(a) * 0.015]);
        ellipsoid(5, at, [0.018 * (1 - t * 0.35), 0.012, 0.014], 0, 6, 3, 0, flowers);
      }
      finish(flowers);
    }
  } else if (species.habit === 'umbrella') {
    // Rose silk puffs and thick enough radiating filaments to read at game distance.
    for (let i = 0; i < 11; i++) {
      const { c, r, a } = lobes[i % lobes.length];
      const at = [c[0] + Math.cos(a) * r[0] * 0.25, c[1] + r[1] + 0.012, c[2] + Math.sin(a) * r[2] * 0.25];
      silkFlower(at, i * 0.53);
    }
  } else if (species.habit === 'round') {
    // A few characteristic bead-constricted green seed pods.
    for (let i = 0; i < 4; i++) {
      const { c, r, a } = lobes[i * 2];
      const top = [c[0] + Math.cos(a) * r[0] * 0.85, c[1] - r[1] * 0.20, c[2] + Math.sin(a) * r[2] * 0.85];
      const pod = mesh(6);
      for (let j = 0; j < 4; j++) ellipsoid(6, add(top, [Math.sin(j * 0.6) * 0.008, -j * 0.022, 0]), [0.010, 0.015, 0.009], 0, 5, 3, 0, pod);
      finish(pod);
    }
  } else {
    // Long warm brown seed pods distinguish the two honey-locust species.
    for (let i = 0; i < (species.habit === 'vase' ? 7 : 5); i++) {
      const { c, r, a } = lobes[i];
      const top = [c[0] + Math.cos(a) * r[0] * 0.84, c[1] - r[1] * 0.10, c[2] + Math.sin(a) * r[2] * 0.84];
      const len = species.habit === 'vase' ? 0.16 : 0.13;
      branch(7, [top, add(top, [0.016, -len * 0.42, 0.006]), add(top, [0.007, -len * 0.84, 0.012]), add(top, [-0.008, -len, 0.015])], [0.007, 0.013, 0.011, 0.003], 5);
    }
  }
  fitToCatalog(row, allParts().slice(before));
  const points = allParts().slice(before).reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the family budget`);
  return { materials, textures: await textures(), bake: { rays: 24, far: Math.min(0.42, row.h * 0.08), strength: 0.29 } };
}
