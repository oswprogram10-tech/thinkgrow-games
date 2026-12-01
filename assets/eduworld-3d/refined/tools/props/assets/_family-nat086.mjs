// Ornamental fruit trees: five species, each in basic, mature, and split-trunk forms.
// All foliage is closed geometry. The four small RGB textures are shared by every species.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c, factors) => c.map((v, i) => v * (Array.isArray(factors) ? factors[i] : factors));
const rgba = c => [...c.map(v => Math.max(0, Math.min(255, v)) / 255), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map(v => v * s);
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

const SPECIES = [
  { key: 'sorbus-commixta', label: '마가목', seed: 86011, leaf: 'pinnate', ring: 8,
    green: tint(PALETTE.sage, [0.53, 0.76, 0.40]), fruit: tint(PALETTE.clay, [1.06, 0.55, 0.43]),
    bark: mix(WOODS.oak.base, WOODS.walnut.base, 0.55), bottom: 0.66, tall: 0.165, spread: 0.32, berries: 7 },
  { key: 'sorbus-alnifolia', label: '팥배나무', seed: 86029, leaf: 'ovate', ring: 7,
    green: tint(PALETTE.sage, [0.46, 0.69, 0.40]), fruit: tint(mix(PALETTE.clay, PALETTE.blush, 0.4), [1.04, 0.53, 0.40]),
    bark: mix(WOODS.oak.base, PALETTE.warmGrey, 0.36), bottom: 0.685, tall: 0.205, spread: 0.30, berries: 5 },
  { key: 'pourthiaea-villosa', label: '윤노리나무', seed: 86047, leaf: 'obovate', ring: 9,
    green: tint(mix(PALETTE.sage, PALETTE.teal, 0.12), [0.47, 0.71, 0.36]), fruit: tint(PALETTE.blush, [0.92, 0.37, 0.33]),
    bark: mix(WOODS.walnut.base, WOODS.oak.base, 0.28), bottom: 0.65, tall: 0.145, spread: 0.335, berries: 5 },
  { key: 'pseudocydonia-sinensis', label: '모과나무', seed: 86071, leaf: 'oval', ring: 7,
    green: tint(PALETTE.sage, [0.57, 0.73, 0.33]), fruit: tint(PALETTE.butter, [1.06, 0.80, 0.22]),
    bark: mix(WOODS.walnut.base, PALETTE.clay, 0.3), bottom: 0.67, tall: 0.175, spread: 0.315, berries: 1 },
  { key: 'malus-sieboldii', label: '아그배나무', seed: 86093, leaf: 'lobed', ring: 8,
    green: tint(PALETTE.sage, [0.51, 0.75, 0.44]), fruit: tint(mix(PALETTE.butter, PALETTE.clay, 0.54), [1.02, 0.72, 0.36]),
    bark: mix(WOODS.walnut.base, WOODS.oak.base, 0.48), bottom: 0.655, tall: 0.16, spread: 0.33, berries: 3 },
];

function random(seed) {
  let s = seed >>> 0;
  return () => { s += 0x6D2B79F5; let v = Math.imul(s ^ (s >>> 15), s | 1); v ^= v + Math.imul(v ^ (v >>> 7), v | 61); return ((v ^ (v >>> 14)) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function part(material, positions, normals, uvs, indices) {
  const result = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(result);
  return result;
}

// Indexed, smoothly shaded organic ellipsoid; poles are shared instead of repeated.
function ellipsoid(material, c, r, { segments = 12, bands = 6, phase = 0, wobble = 0 } = {}) {
  const P = [], N = [], U = [], I = [];
  const vertex = (theta, phi, u, v) => {
    const x = Math.sin(phi) * Math.cos(theta), y = Math.cos(phi), z = Math.sin(phi) * Math.sin(theta);
    const swell = 1 + wobble * Math.sin(phi) * (0.7 * Math.sin(theta * 3 + phase) + 0.3 * Math.cos(theta * 5 - phi * 3 + phase));
    P.push(c[0] + x * r[0] * swell, c[1] + y * r[1] * swell, c[2] + z * r[2] * swell);
    N.push(...unit([x / r[0], y / r[1], z / r[2]])); U.push(u, v);
  };
  vertex(0, 0, 0.5, 0);
  for (let j = 1; j < bands; j++) for (let i = 0; i < segments; i++) vertex(i * TAU / segments, j * Math.PI / bands, i / segments, j / bands);
  const bottom = P.length / 3; vertex(0, Math.PI, 0.5, 1);
  for (let i = 0; i < segments; i++) I.push(0, 1 + (i + 1) % segments, 1 + i);
  for (let j = 0; j < bands - 2; j++) for (let i = 0; i < segments; i++) {
    const a = 1 + j * segments + i, b = 1 + j * segments + (i + 1) % segments;
    I.push(a, b, b + segments, a, b + segments, a + segments);
  }
  for (let i = 0; i < segments; i++) I.push(bottom, 1 + (bands - 2) * segments + i, 1 + (bands - 2) * segments + (i + 1) % segments);
  return part(material, P, N, U, I);
}

// Bent tapered branches, with smooth ring normals and closed ends.
function tube(material, points, radii, segments = 7) {
  const P = [], N = [], U = [], I = []; let distance = 0;
  points.forEach((p, j) => {
    const tangent = unit(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const bx = unit(cross(tangent, Math.abs(tangent[1]) < 0.93 ? [0, 1, 0] : [0, 0, 1])), bz = cross(tangent, bx);
    if (j) distance += Math.hypot(...sub(p, points[j - 1]));
    for (let i = 0; i < segments; i++) {
      const a = TAU * i / segments, n = add(scale(bx, Math.cos(a)), scale(bz, Math.sin(a)));
      P.push(...add(p, scale(n, radii[j]))); N.push(...n); U.push(i / segments, distance / 0.8);
    }
  });
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * segments + i, b = j * segments + (i + 1) % segments;
    I.push(a, b, b + segments, a, b + segments, a + segments);
  }
  for (const end of [0, points.length - 1]) {
    const at = P.length / 3, normal = unit(sub(points[end], points[end === 0 ? 1 : end - 1]));
    P.push(...points[end]); N.push(...normal); U.push(0.5, 0.5);
    for (let i = 0; i < segments; i++) {
      const a = end * segments + i, b = end * segments + (i + 1) % segments;
      I.push(...(end === 0 ? [at, b, a] : [at, a, b]));
    }
  }
  return part(material, P, N, U, I);
}

const LEAVES = {
  pinnate: [[0, 0], [0.20, 0.65], [0.48, 1], [0.76, 0.65], [1, 0]],
  ovate: [[0, 0], [0.18, 0.71], [0.39, 1], [0.57, 0.87], [0.75, 0.68], [1, 0]],
  obovate: [[0, 0], [0.20, 0.38], [0.48, 0.82], [0.72, 1], [0.9, 0.57], [1, 0]],
  oval: [[0, 0], [0.17, 0.66], [0.40, 1], [0.67, 0.96], [0.87, 0.58], [1, 0]],
  lobed: [[0, 0], [0.18, 0.61], [0.39, 1], [0.53, 0.66], [0.69, 0.92], [0.85, 0.5], [1, 0]],
};

// Folded, closed leaves: the silhouette is geometry, never a transparent rectangle.
function leaf(material, base, length, width, yaw, tilt, shape) {
  const profile = LEAVES[shape], edge = [];
  for (const [t, w] of profile) edge.push([width * w / 2, 0, t * length]);
  for (const [t, w] of profile.slice(1, -1).reverse()) edge.push([-width * w / 2, 0, t * length]);
  const P = [], N = [], U = [], I = [], count = edge.length;
  const turn = ([x, y, z]) => {
    const yy = y * Math.cos(tilt) + z * Math.sin(tilt), zz = -y * Math.sin(tilt) + z * Math.cos(tilt);
    return [x * Math.cos(yaw) + zz * Math.sin(yaw), yy, -x * Math.sin(yaw) + zz * Math.cos(yaw)];
  };
  for (const side of [1, -1]) {
    const start = P.length / 3, local = [[0, side * width * 0.12, length * 0.48], ...edge.map(([x, y, z]) => [x, side * 0.0012, z])];
    for (const p of local) {
      P.push(...add(base, turn(p)));
      N.push(...unit(turn([p[0] / Math.max(width, 0.001) * 0.48, side, (p[2] / length - 0.48) * 0.18])));
      U.push(p[0] / width + 0.5, p[2] / length);
    }
    for (let i = 0; i < count; i++) {
      const a = start + 1 + i, b = start + 1 + (i + 1) % count;
      I.push(...(side > 0 ? [start, b, a] : [start, a, b]));
    }
  }
  for (let i = 0; i < count; i++) {
    const a = 1 + i, b = 1 + (i + 1) % count, a2 = a + count + 1, b2 = b + count + 1;
    I.push(a, b, b2, a, b2, a2);
  }
  return part(material, P, N, U, I);
}

let texturePromise;
function sharedTextures() {
  texturePromise ??= Promise.all([
    // Crown: soft, low-contrast overlapping leaf dapple; tint comes from the species.
    texture(128, (u, v) => {
      const cloudy = (fbm(u, v, 6, 860, 3) - 0.5) * 0.028;
      const row = Math.floor(v * 9), x = ((u * 11 + (row % 2) * 0.5) % 1) - 0.5, y = (v * 9) % 1 - 0.5;
      const xx = x * 0.92 + y * 0.38, yy = y * 0.92 - x * 0.38;
      const blade = xx * xx / 0.078 + yy * yy / 0.19;
      const mark = blade < 1 ? -0.039 + (Math.abs(xx) < 0.021 ? 0.024 : 0) : 0;
      return tint(PALETTE.white, 0.978 + cloudy + mark);
    }),
    // Leaf: a midrib and feather veins, fully opaque, reused on all five outlines.
    texture(128, (u, v) => {
      const midrib = Math.abs(u - 0.5) < 0.013;
      const veins = Math.abs(((v * 6 - Math.abs(u - 0.5) * 2.6) % 1 + 1) % 1 - 0.5) < 0.035;
      return tint(PALETTE.ivory, (midrib ? 0.85 : veins ? 0.91 : 1) * (0.97 + noise(u, v, 32, 861) * 0.025));
    }),
    // Bark: fine longitudinal furrows, short lenticels, and soft exfoliating patches.
    texture(128, (u, v) => {
      const groove = Math.pow(Math.sin((u * 14 + (fbm(u, v, 4, 862, 2) - 0.5) * 0.35) * TAU) * 0.5 + 0.5, 13);
      const cell = noise(u, v, 20, 863), lenticel = cell > 0.83 && Math.sin(v * TAU * 43) > 0.78;
      return tint(PALETTE.cream, 0.99 - groove * 0.13 - (lenticel ? 0.13 : 0) + (fbm(u, v, 6, 864, 2) - 0.5) * 0.09);
    }),
    // Fruit: gentle ripe variation and tiny skin freckles, matte rather than glossy.
    texture(128, (u, v) => {
      const freckle = noise(u, v, 128, 865) > 0.93;
      return tint(PALETTE.white, 0.96 + (fbm(u, v, 4, 866, 2) - 0.5) * 0.055 - (freckle ? 0.11 : 0));
    }),
  ]);
  return texturePromise;
}

// Tiny persistent blossom ends help berries read as fruit without expensive spheres.
function calyx(material, c, radius, direction = [0, -1, 0]) {
  const n = unit(direction), bx = unit(cross(n, Math.abs(n[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0])), bz = cross(n, bx);
  const P = [...c], N = [...n], U = [0.5, 0.5], I = [];
  for (let i = 0; i < 10; i++) {
    const a = i * TAU / 10, r = radius * (i % 2 ? 0.43 : 1);
    P.push(...add(c, add(scale(bx, Math.cos(a) * r), scale(bz, Math.sin(a) * r)))); N.push(...n); U.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  for (let i = 0; i < 10; i++) I.push(0, i + 1, (i + 1) % 10 + 1);
  return part(material, P, N, U, I);
}

// Fit the visible model, rather than adding hidden boundary markers. Recompute normal directions too.
function fitToCatalog(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const target = [row.w, row.h, row.d], factor = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * factor[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / factor[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key) || row.name.startsWith(s.label));
  if (!spec) throw new Error(`nat086: unknown species ${row.short}`);
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1) - 1;
  const rng = random(spec.seed + form * 7919), jitter = amount => (rng() - 0.5) * amount;
  const W = Number(row.w), D = Number(row.d), H = Number(row.h), start = allParts().length;
  const materials = [
    { name: `${spec.label} / bark`, texture: 2, color: rgba(spec.bark) },
    { name: `${spec.label} / shaded leaves`, texture: 0, color: rgba(tint(spec.green, 0.87)) },
    { name: `${spec.label} / green crown`, texture: 0, color: rgba(spec.green) },
    { name: `${spec.label} / sunlit crown`, texture: 0, color: rgba(tint(spec.green, 1.11)) },
    { name: `${spec.label} / veined leaves`, texture: 1, color: rgba(tint(spec.green, 0.93)) },
    { name: `${spec.label} / new leaves`, texture: 1, color: rgba(mix(tint(spec.green, 1.20), PALETTE.butter, 0.10)) },
    { name: `${spec.label} / ripe fruit`, texture: 3, color: rgba(spec.fruit) },
    { name: `${spec.label} / ripening fruit`, texture: 3, color: rgba(mix(spec.fruit, PALETTE.butter, 0.18)) },
    { name: `${spec.label} / calyx and twigs`, color: rgba(tint(WOODS.walnut.base, 0.65)) },
    { name: `${spec.label} / bark patches`, texture: 2, color: rgba(mix(spec.bark, PALETTE.sage, 0.25)) },
  ];
  const BARK = 0, LEAF = 4, YOUNG = 5, FRUIT = 6, RIPE = 7, TWIG = 8, PATCH = 9;
  const phase = rng() * TAU;
  const crooked = spec.leaf === 'oval';
  const trunk = [[0, 0.014 * H, 0], [jitter(0.045) * W, H * 0.23, jitter(0.035) * D],
    [(form === 2 ? 0.065 : crooked ? -0.035 : 0.005) * W, H * 0.47, jitter(0.045) * D],
    [(form === 2 ? 0.09 : 0.015) * W, H * 0.73, jitter(0.045) * D]];
  tube(BARK, trunk, [H * 0.039, H * 0.031, H * 0.021, H * 0.009], 9);
  // Spreading buttress roots stay close to the original trunk footprint.
  for (let i = 0; i < 6; i++) {
    const a = phase + i * TAU / 6, reach = H * (0.075 + rng() * 0.026);
    tube(BARK, [[0, H * 0.085, 0], [Math.cos(a) * reach * 0.55, H * 0.027, Math.sin(a) * reach * 0.55],
      [Math.cos(a) * reach, H * 0.008, Math.sin(a) * reach]], [H * 0.021, H * 0.015, H * 0.004], 5);
  }
  let fork = trunk[2];
  if (form === 2) {
    fork = [-0.13 * W, 0.58 * H, 0.06 * D];
    tube(BARK, [mix(trunk[0], trunk[1], 0.58), [-0.075 * W, H * 0.33, 0.03 * D], fork], [H * 0.030, H * 0.024, H * 0.013], 8);
  }
  // Organic bark scars, and larger exfoliating islands on quince bark.
  for (let i = 0; i < (crooked ? 9 : 4); i++) {
    const y = H * (0.13 + i * (crooked ? 0.044 : 0.077)), a = phase + i * 2.3;
    const k = y / (0.23 * H), axis = k < 1 ? mix(trunk[0], trunk[1], k) : mix(trunk[1], trunk[2], (y / H - 0.23) / 0.24);
    const r = H * (0.037 - 0.019 * y / H);
    ellipsoid(i % 2 ? PATCH : BARK, [axis[0] + Math.cos(a) * r, y, axis[2] + Math.sin(a) * r],
      [H * (crooked ? 0.013 : 0.007), H * (crooked ? 0.026 : 0.009), H * 0.006], { segments: 6, bands: 3 });
  }

  const clumps = [], ring = spec.ring + (form === 1 ? 2 : 0);
  for (let i = 0; i < ring; i++) {
    const a = phase + i * TAU / ring + jitter(0.18), spread = spec.spread + (form === 1 ? 0.015 : 0);
    const asymmetric = form === 2 ? Math.cos(a - 0.5) * 0.05 : 0;
    const c = [(Math.cos(a) * spread + asymmetric) * W, (spec.bottom + jitter(0.075) + (form === 2 ? Math.cos(a) * 0.055 : 0)) * H, Math.sin(a) * spread * D];
    const r = [W * (0.168 + rng() * 0.023), H * (spec.tall + jitter(0.035)), D * (0.163 + rng() * 0.024)];
    clumps.push({ c, r, a, outer: true });
    const anchor = form === 2 && c[0] < 0 ? fork : spec.leaf === 'obovate' ? trunk[1] : trunk[2];
    const midpoint = mix(anchor, c, 0.53); midpoint[1] -= H * (spec.leaf === 'obovate' ? 0.055 : 0.035);
    tube(BARK, [anchor, midpoint, [c[0], c[1] - r[1] * 0.25, c[2]]], [H * 0.016, H * 0.011, H * 0.0045], 6);
  }
  const upperCount = spec.leaf === 'obovate' ? 5 : 6;
  for (let i = 0; i < upperCount; i++) {
    const a = phase + 0.43 + i * TAU / upperCount;
    const c = [Math.cos(a) * W * 0.16, H * (0.825 + jitter(0.055) + (form === 2 ? Math.cos(a) * 0.045 : 0)), Math.sin(a) * D * 0.16];
    const r = [W * (0.171 + jitter(0.02)), H * (spec.leaf === 'obovate' ? 0.15 : 0.175), D * (0.17 + jitter(0.02))];
    clumps.push({ c, r, a, outer: false });
    if (i % 2 === 0) tube(BARK, [trunk[2], c], [H * 0.012, H * 0.004], 5);
  }
  for (let i = 0; i < clumps.length; i++) {
    const { c, r } = clumps[i];
    ellipsoid(1 + (i % 5 === 0 ? 0 : i % 3 === 0 ? 2 : 1), c, r, { phase: phase + i, wobble: 0.082 });
  }

  // Individually shaped leaves break the crown outline and carry readable opaque veins.
  for (let i = 0; i < clumps.length; i++) {
    const { c, r, a } = clumps[i];
    if (spec.leaf === 'pinnate') {
      if (i % 3 === 2) continue;
      const yaw = -a + jitter(0.40), base = [c[0] + Math.cos(a) * r[0] * 0.68, c[1] + r[1] * 0.58, c[2] + Math.sin(a) * r[2] * 0.68];
      const direction = [Math.sin(yaw), 0.12, Math.cos(yaw)], length = H * 0.12;
      tube(TWIG, [base, add(base, scale(direction, length))], [H * 0.0018, H * 0.0007], 4);
      for (let j = 0; j < 3; j++) for (const side of [-1, 1]) {
        leaf(j % 2 ? LEAF : YOUNG, add(base, scale(direction, length * (0.19 + j * 0.25))), H * 0.055, H * 0.024,
          yaw + side * 0.91, 0.30 + jitter(0.18), 'pinnate');
      }
      leaf(LEAF, add(base, scale(direction, length * 0.83)), H * 0.058, H * 0.024, yaw, 0.3, 'pinnate');
    } else {
      for (let j = 0; j < 6; j++) {
        const a1 = a + j * 2.39996, elevation = [-0.16, 0.28, 0.68][j % 3], horizontal = Math.sqrt(1 - elevation * elevation);
        const base = [c[0] + Math.cos(a1) * r[0] * horizontal * 1.035, c[1] + r[1] * elevation, c[2] + Math.sin(a1) * r[2] * horizontal * 1.035];
        leaf(j % 3 === 1 ? YOUNG : LEAF, base, H * (spec.leaf === 'obovate' ? 0.072 : 0.078), H * (spec.leaf === 'ovate' ? 0.049 : spec.leaf === 'lobed' ? 0.047 : 0.040),
          Math.PI * 1.5 - a1 + jitter(0.35), 1.03 + jitter(0.25), spec.leaf);
      }
    }
  }

  // Small fruit bunches sit outside the green volume, each with a supporting stalk.
  const bunchCount = spec.leaf === 'pinnate' ? 8 : spec.leaf === 'oval' ? 9 : 9;
  for (let i = 0; i < bunchCount; i++) {
    const lobe = clumps[Math.floor(i * ring / bunchCount) % ring], a = lobe.a + jitter(0.35);
    const center = [lobe.c[0] + Math.cos(a) * lobe.r[0] * 1.045, lobe.c[1] - lobe.r[1] * 0.27, lobe.c[2] + Math.sin(a) * lobe.r[2] * 1.045];
    const origin = [center[0] - Math.cos(a) * H * 0.025, center[1] + H * 0.07, center[2] - Math.sin(a) * H * 0.025];
    const isQuince = spec.leaf === 'oval', radius = H * (isQuince ? 0.036 : spec.leaf === 'lobed' ? 0.020 : 0.017);
    tube(TWIG, [origin, [center[0], center[1] + radius * 0.6, center[2]]], [H * 0.002, H * 0.0012], 4);
    for (let j = 0; j < spec.berries; j++) {
      const theta = j * 2.39996 + a, spacing = radius * (j === 0 ? 0 : 1.7);
      const c = [center[0] + Math.cos(theta) * spacing, center[1] - (j > 3 ? 1.5 : j === 0 ? 0.8 : 0) * radius, center[2] + Math.sin(theta) * spacing];
      const rr = radius * (0.9 + rng() * 0.2), r = isQuince ? [rr * 0.89, rr * 1.40, rr] : [rr, rr * (spec.leaf === 'lobed' ? 0.88 : 1), rr];
      ellipsoid(j % 4 === 0 ? RIPE : FRUIT, c, r, { segments: isQuince ? 8 : 6, bands: isQuince ? 5 : 4, phase: i, wobble: isQuince ? 0.06 : 0 });
      if (j) tube(TWIG, [[center[0], center[1] + radius * 1.1, center[2]], [c[0], c[1] + r[1] * 0.85, c[2]]], [H * 0.001, H * 0.00065], 3);
      calyx(TWIG, [c[0], c[1] - r[1] * 0.96, c[2]], rr * (isQuince ? 0.25 : 0.19));
      if (isQuince) {
        leaf(YOUNG, origin, H * 0.045, H * 0.024, Math.PI / 2 - a, 0.15, 'oval');
      }
    }
  }
  const made = allParts().slice(start);
  fitToCatalog(made, { w: W, d: D, h: H });
  const points = made.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`nat086 point budget exceeded: ${points}`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.20, far: Math.min(0.25, H * 0.05), rays: 32 } };
}
