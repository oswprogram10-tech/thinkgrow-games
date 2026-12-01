// Five hemlock/umbrella-pine species, two habits each. All foliage is closed,
// opaque geometry: short needle sprays on hemlocks, strap-needle whorls on 금송.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, t) => a.map(v => v * t);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const UP = [0, 1, 0];

const SPECIES = {
  sieboldii: { label: '솔송나무', tiers: 7, branches: 4, phase: 0.53, droop: 0.067, sweep: 0.035, thick: 1.10, wide: 1.12, long: 0.96, feather: 4, lean: 0.020, green: [0.43, 0.69, 0.42], tint: 'mint', blend: 0.14 },
  canadensis: { label: '캐나다솔송나무', tiers: 8, branches: 4, phase: 1.18, droop: 0.082, sweep: 0.075, thick: 0.73, wide: 0.85, long: 1.12, feather: 5, lean: 0.035, green: [0.51, 0.74, 0.37], tint: 'butter', blend: 0.04 },
  heterophylla: { label: '서부솔송나무', tiers: 8, branches: 4, phase: 0.89, droop: 0.100, sweep: 0.110, thick: 0.77, wide: 0.89, long: 1.06, feather: 4, lean: 0.063, green: [0.36, 0.66, 0.42], tint: 'teal', blend: 0.22 },
  mertensiana: { label: '산솔송나무', tiers: 8, branches: 4, phase: 0.36, droop: -0.016, sweep: 0.025, thick: 1.16, wide: 1.02, long: 0.85, feather: 4, lean: 0.012, green: [0.44, 0.73, 0.45], tint: 'teal', blend: 0.40 },
  verticillata: { label: '금송', tiers: 6, branches: 4, phase: 0.68, droop: 0.014, sweep: 0.018, thick: 1.25, wide: 1.04, long: 0.88, feather: 0, lean: 0.008, green: [0.69, 0.82, 0.36], tint: 'butter', blend: 0.24, umbrella: true },
};

function seedOf(s) {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let n = seed;
  return () => {
    n += 0x6d2b79f5;
    let t = n;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

// Smooth shared normals and outward winding, with no duplicated face vertices.
function mesh(material, P, I, U, centre) {
  const N = Array(P.length).fill(0);
  for (let i = 0; i < I.length; i += 3) {
    let [a, b, c] = I.slice(i, i + 3);
    const pa = P.slice(a * 3, a * 3 + 3), pb = P.slice(b * 3, b * 3 + 3), pc = P.slice(c * 3, c * 3 + 3);
    let n = cross(sub(pb, pa), sub(pc, pa));
    if (centre && dot(n, sub(mul(add(add(pa, pb), pc), 1 / 3), centre)) < 0) {
      [b, c] = [c, b]; I[i + 1] = b; I[i + 2] = c; n = mul(n, -1);
    }
    for (const index of [a, b, c]) for (let k = 0; k < 3; k++) N[index * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  const part = { material, positions: P, indices: I, normals: N, uvs: U, box: bounds(P) };
  allParts().push(part);
  return part;
}

function tube(material, path, radii, seg = 6) {
  const P = [], I = [], U = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]));
    const right = unit(cross(tangent, Math.abs(tangent[1]) > 0.93 ? [1, 0, 0] : UP));
    const side = cross(tangent, right);
    for (let k = 0; k <= seg; k++) {
      const a = k / seg * TAU, radial = add(mul(right, Math.cos(a)), mul(side, Math.sin(a)));
      P.push(...add(path[j], mul(radial, radii[j])));
      U.push(k / seg, j / (path.length - 1) * 2);
    }
    if (j) for (let k = 0; k < seg; k++) {
      const a = (j - 1) * (seg + 1) + k, b = j * (seg + 1) + k;
      I.push(a, a + 1, b + 1, a, b + 1, b);
    }
  }
  const bottom = P.length / 3; P.push(...path[0]); U.push(0.5, 0);
  const top = P.length / 3; P.push(...path[path.length - 1]); U.push(0.5, 1);
  for (let k = 0; k < seg; k++) {
    I.push(bottom, k + 1, k);
    const end = (path.length - 1) * (seg + 1);
    I.push(top, end + k, end + k + 1);
  }
  return mesh(material, P, I, U);
}

// Three gently scalloped rings, not faceted balls: 26 vertices per foliage mass.
function cushion(material, c, rx, ry, rz, angle, slope, phase, segments = 8) {
  const P = [], I = [], U = [], f = [Math.sin(angle), 0, Math.cos(angle)], s = [Math.cos(angle), 0, -Math.sin(angle)];
  P.push(...add(c, [0, -ry, 0])); U.push(0.5, 0.5);
  const rings = [[-0.64, 0.64], [0, 1], [0.65, 0.74]];
  for (let j = 0; j < rings.length; j++) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU;
    const lobe = 1 + 0.065 * Math.sin(3 * a + phase) + 0.035 * Math.cos(5 * a - phase);
    const x = Math.cos(a) * rx * rings[j][1] * lobe, z = Math.sin(a) * rz * rings[j][1] * lobe;
    P.push(...add(c, add(add(mul(f, x), mul(s, z)), [0, rings[j][0] * ry + x * slope, 0])));
    U.push(0.5 + x / rx * 0.5, 0.5 + z / rz * 0.5);
  }
  const top = P.length / 3; P.push(...add(c, [0, ry, 0])); U.push(0.5, 0.5);
  for (let k = 0; k < segments; k++) {
    const next = (k + 1) % segments;
    I.push(0, 1 + k, 1 + next);
    for (let j = 0; j < 2; j++) {
      const a = 1 + j * segments + k, b = 1 + j * segments + next;
      I.push(a, b, b + segments, a, b + segments, a + segments);
    }
    I.push(top, 1 + 2 * segments + next, 1 + 2 * segments + k);
  }
  return mesh(material, P, I, U, c);
}

// A closed, softly ridged needle: six outline vertices plus the two vein ridges.
function needle(material, start, end, width) {
  const dir = sub(end, start), length = Math.hypot(...dir), along = unit(dir);
  const side = unit(cross(along, Math.abs(along[1]) > 0.94 ? [1, 0, 0] : UP)), up = unit(cross(side, along));
  const P = [], I = [], U = [];
  const at = (t, w, ridge = 0) => add(add(start, mul(dir, t)), add(mul(side, width * w), mul(up, Math.sin(Math.PI * t) * length * 0.085 + ridge)));
  for (const [t, w] of [[0, 0.12], [0.28, 1], [0.76, 0.65], [1, 0], [0.76, -0.65], [0.28, -1]]) {
    P.push(...at(t, w)); U.push(t, (w + 1) / 2);
  }
  P.push(...at(0.5, 0, width * 0.24), ...at(0.5, 0, -width * 0.24));
  U.push(0.5, 0.5, 0.5, 0.5);
  for (let k = 0; k < 6; k++) I.push(6, k, (k + 1) % 6, 7, (k + 1) % 6, k);
  return mesh(material, P, I, U, at(0.5, 0));
}

let sharedTextures;
function textures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const warp = fbm(u, v, 4, 103) * 0.05;
      const furrow = Math.pow((1 + Math.sin((u + warp) * TAU * 13)) / 2, 12);
      const grain = 0.98 - 0.16 * furrow + (fbm(u, v, 8, 203) - 0.5) * 0.07;
      return mul(mix(WOODS.oak.base, WOODS.walnut.base, 0.67), grain);
    }),
    texture(128, (u, v) => {
      const distance = Math.abs(v - 0.5 - Math.sin(u * TAU) * 0.025);
      const rachis = Math.exp(-Math.pow(distance * 70, 2));
      const needles = Math.pow(Math.max(0, Math.cos((u * 13 - distance * 5) * TAU)), 12) * Math.min(1, distance * 12);
      return mul(PALETTE.white, 0.975 - rachis * 0.10 - needles * 0.095 + (fbm(u, v, 8, 303) - 0.5) * 0.035);
    }),
    texture(128, (u, v) => {
      const vein = Math.exp(-Math.pow((v - 0.5) * 35, 2));
      const paired = Math.max(0, Math.cos((u * 13 + Math.abs(v - 0.5) * 4) * TAU));
      return mul(PALETTE.white, 0.94 + vein * 0.035 - paired * 0.028);
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 9), x = (u * 7 + (row % 2) * 0.5) % 1, y = (v * 9) % 1;
      const seam = Math.exp(-Math.pow((y - 0.65 + Math.cos(x * TAU) * 0.18) * 15, 2));
      return mul(mix(WOODS.walnut.base, PALETTE.clay, 0.22), 0.98 - seam * 0.20 + (fbm(u, v, 12, 403) - 0.5) * 0.04);
    }),
  ]);
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...normal);
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const speciesKey = Object.keys(SPECIES).find(key => row.short.includes(key));
  if (!speciesKey) throw new Error(`Unknown nat103 species: ${row.short}`);
  const cfg = SPECIES[speciesKey];
  const grown = /성장|확장/.test(row.name) || /-002-/.test(row.short);
  const rng = random(seedOf(`nat103:${speciesKey}`) ^ (grown ? 0x261063 : 0x103001));
  const firstPart = allParts().length;
  const phase = rng() * TAU;
  const base = mix(PALETTE.sage, PALETTE[cfg.tint], cfg.blend).map((v, i) => v * cfg.green[i]);
  const colour = (c, t = 1) => [...c.map(v => Math.min(1, v * t / 255)), 1];
  const materials = [
    { name: 'Warm furrowed bark', texture: 0 },
    { name: `${cfg.label} sheltered needles`, color: colour(base, 0.81), texture: 1 },
    { name: `${cfg.label} living green`, color: colour(base), texture: 1 },
    { name: `${cfg.label} sunlit sprays`, color: colour(base, 1.10), texture: 1 },
    { name: `${cfg.label} fresh needle veins`, color: colour(mix(base, PALETTE.butter, 0.13), 1.03), texture: 2 },
    { name: 'Small overlapping cone scales', texture: 3 },
  ];

  const trunkAt = y => [Math.sin(y * 2.3 + phase) * cfg.lean * y, y, Math.cos(y * 2.7 + phase) * cfg.lean * y * 0.65];
  const trunkY = [0.018, 0.075, 0.20, 0.38, 0.57, 0.73, 0.87, 0.95, 0.995];
  const trunk = trunkY.map(trunkAt);
  // A visibly flexible leader is characteristic of western/eastern hemlocks.
  trunk[8][0] += cfg.lean * 0.9;
  trunk[8][1] -= cfg.droop > 0.07 ? 0.028 : 0;
  const rootRadius = grown ? 0.026 : 0.024;
  tube(0, trunk, trunkY.map(y => rootRadius * Math.pow(1.03 - y, 0.94) + 0.0015), 8);
  for (let k = 0; k < 5; k++) {
    const a = phase + k * TAU / 5 + (rng() - 0.5) * 0.25, r = 0.057 + rng() * 0.022;
    tube(0, [[0, 0.060, 0], [Math.sin(a) * r * 0.50, 0.021, Math.cos(a) * r * 0.50], [Math.sin(a) * r, 0.003, Math.cos(a) * r]], [rootRadius * 0.73, 0.011, 0.003], 5);
  }

  function rosette(c, size, count, spin, fresh = false) {
    for (let k = 0; k < count; k++) {
      const a = spin + k * TAU / count, reach = size * (0.88 + rng() * 0.22);
      const root = add(c, [Math.sin(a) * size * 0.08, 0, Math.cos(a) * size * 0.08]);
      const tip = add(c, [Math.sin(a) * reach, size * (0.28 + rng() * 0.34), Math.cos(a) * reach]);
      needle(fresh || k % 3 === 0 ? 4 : 3, root, tip, size * 0.063);
    }
  }

  const tierCount = cfg.tiers + (grown ? 1 : 0);
  const coneAnchors = [];
  for (let tier = 0; tier < tierCount; tier++) {
    const bottomY = cfg.umbrella ? 0.15 : cfg.droop < 0 ? 0.14 : 0.18;
    const t = tier / (tierCount - 1), y = bottomY + t * (0.85 - bottomY);
    const crown = Math.pow(1 - t * 0.86, cfg.umbrella ? 0.80 : 0.94);
    const reach = (0.39 + (grown ? 0.035 : 0)) * crown;
    const count = cfg.branches + (grown && tier < 3 ? 1 : 0) - (tier === tierCount - 1 ? 1 : 0);
    const spin = phase + tier * cfg.phase + (rng() - 0.5) * 0.18;
    for (let branch = 0; branch < count; branch++) {
      const a = spin + branch * TAU / count + (rng() - 0.5) * 0.20;
      const r = reach * (0.87 + rng() * 0.23), startY = y + (rng() - 0.5) * 0.022;
      const drop = cfg.droop * (1 - t * 0.65), sweep = cfg.sweep * (rng() - 0.5);
      const root = trunkAt(startY), dir = [Math.sin(a), 0, Math.cos(a)], side = [Math.cos(a), 0, -Math.sin(a)];
      const at = f => add(root, add(mul(dir, r * f), add(mul(side, sweep * f * f), [0, Math.sin(f * Math.PI) * 0.018 - drop * f * f, 0])));
      tube(0, [root, at(0.36), at(0.72), at(1.06)], [0.0085 * (1 - t * 0.7), 0.006, 0.0035, 0.0012].map(v => v * (grown ? 1.12 : 1)), 5);
      const volume = (0.98 - t * 0.52) * (0.94 + rng() * 0.13);
      const fullness = cfg.umbrella ? 1.14 : 1;
      const length = 0.142 * volume * cfg.long * fullness, width = 0.093 * volume * cfg.wide * fullness, height = 0.044 * volume * cfg.thick;
      const topMat = rng() < 0.28 ? 3 : 2;
      const inner = add(at(0.34), [0, 0.010, 0]);
      const outer = add(at(0.78), [0, 0.011, 0]);
      cushion(tier % 3 === 0 ? 1 : 2, inner, length, height * 0.92, width * 0.95, a, -drop * 0.5, spin + branch);
      cushion(topMat, outer, length, height, width, a + (rng() - 0.5) * 0.16, -drop * 0.6, phase + tier + branch);
      if (!cfg.umbrella) {
        const flank = add(at(0.59), add(mul(side, width * (branch % 2 ? 0.65 : -0.65)), [0, height * 0.30, 0]));
        cushion(topMat, flank, length * 0.74, height * 0.87, width * 0.76, a + (branch % 2 ? 0.38 : -0.38), -drop, spin);
        for (let n = 0; n < cfg.feather; n++) {
          const sign = n % 2 ? 1 : -1;
          const leafRoot = add(outer, add(mul(dir, length * (n < 2 ? 0.4 : -0.12)), mul(side, sign * width * 0.72)));
          const tuft = cfg.droop < 0;
          if (tuft) leafRoot[1] += height * 0.50;
          const leafTip = add(leafRoot, add(mul(dir, length * (tuft ? 0.26 : 0.53)), add(mul(side, sign * width * (tuft ? 0.40 : 0.56)), [0, tuft ? 0.042 * volume : -0.020 * volume, 0])));
          needle(n === 0 && tier % 2 ? 4 : 3, leafRoot, leafTip, 0.0044 * volume);
        }
      } else {
        rosette(add(outer, [0, height * 0.82, 0]), 0.175 * volume, 12, spin + branch * 0.27);
      }
      if (branch === 0 && tier > 0 && tier < 4) coneAnchors.push(add(at(0.79), [0, -height - 0.016, 0]));
    }
  }

  if (cfg.umbrella) {
    rosette(trunkAt(0.945), 0.090, 10, phase, true);
    rosette(trunkAt(0.875), 0.070, 8, phase + 0.4);
  } else {
    // Small upper sprays finish the tip without a bare stick or a giant cone.
    for (let k = 0; k < 3; k++) {
      const a = phase + k * TAU / 3, y = 0.922 + k * 0.016;
      const c = add(trunkAt(y), [Math.sin(a) * 0.022, -0.009, Math.cos(a) * 0.022]);
      cushion(k % 2 ? 3 : 2, c, 0.035, 0.013 * cfg.thick, 0.022 * cfg.wide, a, -0.15, phase);
      needle(4, c, add(c, [Math.sin(a) * 0.040, 0.009, Math.cos(a) * 0.040]), 0.0035);
    }
  }
  for (const c of coneAnchors) {
    tube(0, [add(c, [0, 0.020, 0]), c], [0.0014, 0.0010], 4);
    tube(5, [add(c, [0, -0.029, 0]), add(c, [0, -0.023, 0]), add(c, [0, -0.011, 0]), c], [0.003, 0.008, 0.009, 0.003], 6);
  }

  const parts = allParts().slice(firstPart);
  fit(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} vertices exceeds nat103 budget`);
  return { materials, textures: await textures(), bake: { rays: 24, far: Math.min(0.24, row.h * 0.035), strength: 0.28 } };
}
