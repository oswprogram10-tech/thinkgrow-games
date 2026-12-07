// Five North American pines, each with a young and an expanded crown.
// Everything is opaque geometry; the same three small textures serve the family.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const mul = (a, t) => a.map(v => v * t);
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));

function random(key) {
  let seed = 2166136261;
  for (const c of key) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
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

function mesh(material, positions, indices, uvs, normals) {
  if (!normals) {
    normals = positions.map(() => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3), [a, b, c] = tri.map(n => positions.slice(n * 3, n * 3 + 3));
      const n = cross(sub(b, a), sub(c, a));
      for (const v of tri) for (let k = 0; k < 3; k++) normals[v * 3 + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const part = { material, positions, indices, uvs, normals, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A tapered, curved limb with a tiny number of rings; also used for roots and candles.
function limb(material, centers, radii, sides = 6, repeat = 1) {
  const P = [], N = [], U = [], I = [], stride = sides + 1;
  let distance = 0;
  for (let j = 0; j < centers.length; j++) {
    if (j) distance += Math.hypot(...sub(centers[j], centers[j - 1]));
    const t = unit(sub(centers[Math.min(j + 1, centers.length - 1)], centers[Math.max(0, j - 1)]));
    const u = unit(cross(Math.abs(t[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0], t)), v = cross(t, u);
    for (let s = 0; s <= sides; s++) {
      const angle = s / sides * TAU, n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      P.push(...add(centers[j], mul(n, radii[j])));
      N.push(...n); U.push(s / sides, distance / repeat);
      if (j && s < sides) {
        const a = (j - 1) * stride + s, b = j * stride + s;
        I.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  for (const end of [0, centers.length - 1]) {
    const at = P.length / 3;
    P.push(...centers[end]);
    N.push(...mul(unit(sub(centers[centers.length - 1], centers[0])), end ? 1 : -1));
    U.push(0.5, 0.5);
    for (let s = 0; s < sides; s++) {
      const a = end * stride + s;
      I.push(...(end ? [at, a, a + 1] : [at, a + 1, a]));
    }
  }
  return mesh(material, P, I, U, N);
}

// A soft, lightly scalloped needle cushion, stretched along its branch.
function cushion(material, center, radii, angle, phase, lean = 0, rings = 5, sides = 8) {
  const P = [], N = [], U = [], I = [], ca = Math.cos(angle), sa = Math.sin(angle);
  const vertex = (j, s) => {
    const phi = j / rings * Math.PI, theta = s / sides * TAU;
    const scallop = 1 + (Math.sin(theta * 5 + phase) * 0.115 + Math.sin(theta * 3 - phase) * 0.045) * Math.sin(phi) ** 2;
    const q = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
    const x = q[0] * radii[0] * scallop, z = q[2] * radii[2] * scallop;
    P.push(center[0] + x * ca - z * sa, center[1] + q[1] * radii[1] + x * lean, center[2] + x * sa + z * ca);
    const n = unit([q[0] / radii[0] - q[1] / radii[1] * lean, q[1] / radii[1], q[2] / radii[2]]);
    N.push(n[0] * ca - n[2] * sa, n[1], n[0] * sa + n[2] * ca);
    U.push(s / sides * 2, j / rings);
  };
  vertex(0, 0);
  for (let j = 1; j < rings; j++) for (let s = 0; s <= sides; s++) vertex(j, s);
  const bottom = P.length / 3;
  vertex(rings, 0);
  for (let s = 0; s < sides; s++) {
    I.push(0, 2 + s, 1 + s);
    for (let j = 0; j < rings - 2; j++) {
      const a = 1 + j * (sides + 1) + s, b = a + sides + 1;
      I.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const a = 1 + (rings - 2) * (sides + 1) + s;
    I.push(a, a + 1, bottom);
  }
  return mesh(material, P, I, U, N);
}

// A solid, curved needle, with a triangular cross section and a fine tip (7 points).
function needle(material, start, direction, length, width, bend) {
  const t = unit(direction), u = unit(cross(Math.abs(t[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], t)), v = cross(t, u);
  const P = [], U = [], I = [];
  for (let j = 0; j < 2; j++) {
    const center = add(add(start, mul(t, length * (j ? 0.53 : 0))), [0, j ? bend : 0, 0]);
    for (let k = 0; k < 3; k++) {
      const a = k / 3 * TAU;
      P.push(...add(center, add(mul(u, Math.cos(a) * width * (j ? 1 : 0.24)), mul(v, Math.sin(a) * width * (j ? 1 : 0.24)))));
      U.push(k / 3, j * 0.53);
    }
  }
  P.push(...add(add(start, mul(t, length)), [0, bend * 1.5, 0])); U.push(0.5, 1);
  I.push(0, 2, 1);
  for (let k = 0; k < 3; k++) {
    const n = (k + 1) % 3;
    I.push(k, n, n + 3, k, n + 3, k + 3, k + 3, n + 3, 6);
  }
  mesh(material, P, I, U);
}

const SPECIES = {
  ponderosa: {
    green: [0.44, 0.64, 0.24], bark: [1, 1, 0.92, 1], needle: 0.047, fascicle: 3, lean: 0.13,
    levels: [0.38, 0.52, 0.65, 0.78, 0.89], reach: [1, 0.91, 0.76, 0.53, 0.3],
    counts: [4, 5, 4, 4, 3], grown: [5, 5, 5, 4, 3], thickness: 1, cone: 0.037,
  },
  contorta: {
    green: [0.28, 0.54, 0.29], bark: [0.7, 0.8, 0.82, 1], needle: 0.027, fascicle: 2, lean: 0.3,
    levels: [0.36, 0.43, 0.56, 0.62, 0.75, 0.81], reach: [0.9, 1, 0.8, 0.85, 0.52, 0.44],
    counts: [3, 3, 3, 3, 3, 2], grown: [4, 4, 4, 3, 3, 3], thickness: 0.85, cone: 0.025,
  },
  jeffreyi: {
    green: [0.33, 0.56, 0.26], bark: [1, 0.86, 0.74, 1], needle: 0.052, fascicle: 3, lean: 0.07,
    levels: [0.36, 0.5, 0.64, 0.77, 0.88], reach: [1, 0.98, 0.81, 0.61, 0.34],
    counts: [5, 4, 4, 4, 3], grown: [5, 5, 5, 4, 3], thickness: 1.18, cone: 0.049,
  },
  radiata: {
    green: [0.34, 0.7, 0.23], bark: [0.83, 0.9, 0.83, 1], needle: 0.034, fascicle: 3, lean: 0.16,
    levels: [0.24, 0.35, 0.47, 0.59, 0.71, 0.82, 0.91], reach: [0.83, 0.99, 1, 0.94, 0.8, 0.6, 0.32],
    counts: [4, 4, 4, 4, 4, 3, 2], grown: [5, 5, 4, 5, 4, 4, 3], thickness: 0.86, cone: 0.03,
  },
  lambertiana: {
    green: [0.27, 0.53, 0.34], bark: [0.84, 0.86, 0.8, 1], needle: 0.035, fascicle: 5, lean: -0.13,
    levels: [0.33, 0.47, 0.61, 0.74, 0.85, 0.93], reach: [1, 0.92, 0.8, 0.66, 0.47, 0.26],
    counts: [4, 4, 4, 3, 3, 2], grown: [5, 5, 4, 4, 4, 3], thickness: 0.95, cone: 0.106,
  },
};

let sharedTextures;
function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const wave = Math.sin((u * 19 + v * 3 + Math.sin(v * TAU) * 0.12) * TAU);
      return mul(PALETTE.white, (wave > 0.9 ? 0.935 : wave < -0.94 ? 1 : 0.977) + (fbm(u, v, 6, 109) - 0.5) * 0.025);
    }),
    texture(256, (u, v) => {
      const base = mix(mix(WOODS.walnut.base, PALETTE.clay, 0.38), WOODS.pine.base, 0.16), row = Math.floor(v * 9);
      const fu = (u * 8 + (row % 2) * 0.41 + Math.sin(v * TAU * 2) * 0.08) % 1;
      const fv = (v * 9) % 1, crack = fu < 0.055 || fv < 0.025;
      const ridge = Math.sin(u * TAU * 47 + Math.sin(v * TAU * 3)) * 0.028;
      return mul(base, (crack ? 0.75 : 1 + ridge) + (fbm(u, v, 8, 191) - 0.5) * 0.12);
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 11), fu = ((u * 7 + (row % 2) * 0.5) % 1) - 0.5, fv = (v * 11) % 1;
      const line = Math.abs(fv - (0.72 - Math.abs(fu) * 0.9)) < 0.065;
      return mul(mix(WOODS.walnut.base, WOODS.oak.base, 0.65), line ? 0.7 : 0.92 + fv * 0.16);
    }),
  ]);
  return sharedTextures;
}

// Match actual vertex bounds exactly, with inverse-scaled normals and fresh AO boxes.
function fit(row, first) {
  const parts = allParts().slice(first), boxes = parts.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const offset = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - offset[k]) * scale[k];
        p.normals[i + k] = n[k];
      }
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = Object.keys(SPECIES).find(s => row.short.includes(`pinus-${s}-`));
  if (!species) throw Error(`Unknown nat109 pine: ${row.short}`);
  const look = SPECIES[species], expanded = /002/.test(row.short) || /성장|확장/.test(row.name);
  const rng = random(`${species}:${expanded ? 'spreading' : 'basic'}`), first = allParts().length;
  const W = row.w, D = row.d, H = row.h, phase = rng() * TAU;
  const BARK = 0, LEAF = 1, SHADE = 2, TIP = 3, CONE = 4, BUD = 5;
  const green = PALETTE.sage.map((v, k) => v / 255 * look.green[k]);
  const materials = [
    { name: `${species} fissured bark`, texture: 1, color: look.bark },
    { name: `${species} green needles`, texture: 0, color: [...green, 1] },
    { name: `${species} shaded older needles`, texture: 0, color: [...mul(green, 0.81), 1] },
    { name: `${species} fresh needle tips`, texture: 0, color: [...mul(green, 1.09), 1] },
    { name: `${species} overlapping cone scales`, texture: 2 },
    { name: `${species} tawny growth candles`, texture: 2, color: [...PALETTE.sand.map(v => v / 255), 1] },
  ];
  const bend = [(rng() - 0.5) * W * 0.035, (rng() - 0.5) * D * 0.04];
  const stem = t => [Math.sin(t * 2.6) * bend[0], H * t, Math.sin(t * 3.1) * bend[1]];
  limb(BARK, [0, 0.025, 0.14, 0.34, 0.57, 0.78, 0.94, 0.995].map(stem),
    [0.031, 0.025, 0.02, 0.015, 0.01, 0.0068, 0.0037, 0.0015].map(v => v * H * look.thickness), 8, H * 0.22);
  for (let k = 0; k < 6; k++) {
    const a = phase + k / 6 * TAU + rng() * 0.17, r = H * (0.035 + rng() * 0.018);
    const root = limb(BARK, [[0, H * 0.024, 0], [Math.cos(a) * r * 0.56, H * 0.012, Math.sin(a) * r * 0.56], [Math.cos(a) * r, H * 0.002, Math.sin(a) * r]], [H * 0.012, H * 0.007, H * 0.002], 5, 0.6);
    for (let i = 1; i < root.positions.length; i += 3) root.positions[i] = Math.max(0, root.positions[i]);
    root.box = bounds(root.positions);
  }

  const branches = [];
  for (let tier = 0; tier < look.levels.length; tier++) {
    const n = (expanded ? look.grown : look.counts)[tier];
    const twist = phase + tier * (species === 'radiata' ? 1.37 : 1.93) + (rng() - 0.5) * 0.4;
    for (let b = 0; b < n; b++) {
      const a = twist + b / n * TAU + (rng() - 0.5) * 0.26;
      const envelope = look.reach[tier] * (0.88 + rng() * 0.17) * (expanded ? 1 + Math.cos(a - phase) * 0.1 : 1);
      const y = look.levels[tier] + (rng() - 0.5) * (expanded ? 0.04 : 0.026);
      const radial = [Math.cos(a) * W * 0.38 * envelope, 0, Math.sin(a) * D * 0.38 * envelope];
      const at = add(stem(y), radial);
      at[1] += H * (species === 'lambertiana' ? -0.014 : 0.014);
      const middle = add(stem(y - 0.015), mul(radial, 0.52));
      middle[1] += H * (species === 'contorta' ? 0.016 : species === 'lambertiana' ? -0.034 : species === 'ponderosa' ? -0.018 : -0.009);
      limb(BARK, [stem(y - 0.035), middle, at], [0.0075, 0.0045, 0.0016].map(v => v * H * (1.1 - tier * 0.1)), 6, 0.7);
      const size = [W * (0.058 + 0.095 * envelope), H * (0.029 + 0.026 * envelope), D * (0.05 + 0.074 * envelope)];
      if (species === 'contorta') { size[0] *= 0.85; size[1] *= 1.12; }
      if (species === 'jeffreyi') { size[0] *= 1.12; size[1] *= 0.92; }
      const tone = rng() < 0.24 ? SHADE : LEAF;
      cushion(tone, at, size, a, rng() * TAU, look.lean);
      const side = b % 2 ? 1 : -1;
      const inner = add(mix(stem(y), at, 0.57), [-Math.sin(a) * size[2] * 0.6 * side, size[1] * 0.28, Math.cos(a) * size[2] * 0.6 * side]);
      cushion(rng() < 0.34 ? TIP : LEAF, inner, [size[0] * 0.85, size[1] * 0.88, size[2] * 0.76], a + side * 0.35, rng() * TAU, look.lean, 4);
      const fans = species === 'lambertiana' ? 2 : 3;
      for (let f = 0; f < fans; f++) {
        const fa = a + (f === 1 ? 1.13 * side : f === 2 ? -1.05 * side : 0), start = add(at, [Math.cos(fa) * size[0] * 0.82, size[1] * (f ? 0.6 : 0.35), Math.sin(fa) * size[2] * 0.82]);
        for (let k = 0; k < look.fascicle; k++) {
          const spread = (k - (look.fascicle - 1) / 2) * 0.4, na = fa + spread;
          needle(k % 3 === 0 ? LEAF : TIP, start, [Math.cos(na), 0.6 + rng() * 0.65, Math.sin(na)], H * look.needle * (0.94 + rng() * 0.3), H * 0.003, H * 0.005);
        }
      }
      branches.push({ at, a, size, tier });
    }
  }

  // The leader keeps the upright pine habit above the branch whorls.
  for (let k = 0; k < 3; k++) {
    const t = 0.944 + k * 0.014, a = phase + k * 2.3;
    const at = add(stem(t), [Math.cos(a) * W * 0.027, 0, Math.sin(a) * D * 0.027]);
    cushion(k === 2 ? TIP : LEAF, at, [W * 0.027, H * 0.032, D * 0.025], a, phase + k, 0.1, 4, 7);
    for (let s = 0; s < look.fascicle; s++) {
      const q = a + s / look.fascicle * TAU;
      needle(TIP, add(at, [0, H * 0.022, 0]), [Math.cos(q) * 0.5, 1, Math.sin(q) * 0.5], H * look.needle * 1.15, H * 0.0024, 0);
    }
  }
  for (let k = 0; k < look.fascicle * 2; k++) {
    const a = phase + k / look.fascicle * TAU, t = k < look.fascicle ? 0.956 : 0.985;
    needle(k % 2 ? TIP : LEAF, stem(t), [Math.cos(a) * 0.75, 1.25, Math.sin(a) * 0.75], H * look.needle * 1.45, H * 0.0022, H * 0.003);
  }

  const coneBranches = branches.filter(b => b.tier < (species === 'lambertiana' ? 5 : 3));
  const coneCount = species === 'lambertiana' ? (expanded ? 6 : 5) : (expanded ? 6 : 4);
  for (let k = 0; k < coneCount; k++) {
    const branch = coneBranches[Math.floor((k + 0.35) * coneBranches.length / coneCount)];
    const sugar = species === 'lambertiana';
    const p = add(branch.at, [Math.cos(branch.a) * branch.size[0] * (sugar ? -0.2 : 0.14), -branch.size[1] * (sugar ? 1.05 : 0.65), Math.sin(branch.a) * branch.size[2] * (sugar ? -0.2 : 0.14)]);
    const length = H * look.cone * (0.84 + rng() * 0.24), radius = length * (sugar ? 0.19 : 0.32);
    limb(BARK, [add(p, [0, sugar ? H * 0.016 : 0, 0]), add(p, [0, -H * 0.013, 0])], [H * 0.0018, H * 0.0015], 4, 0.3);
    if (sugar) {
      const profile = [0, 0.12, 0.35, 0.62, 0.86, 1];
      limb(CONE, profile.map(t => add(p, [Math.cos(branch.a) * length * t * 0.1, -H * 0.013 - t * length, Math.sin(branch.a) * length * t * 0.1])),
        [0.32, 0.8, 1, 0.86, 0.53, 0.08].map(v => v * radius), 7, length);
    } else {
      cushion(CONE, add(p, [0, -length * 0.53, 0]), [radius, length * 0.5, radius], branch.a, phase + k, 0.13, 5, 7);
    }
  }
  for (let k = 0; k < 4; k++) {
    const p = k === 0 ? stem(0.995) : add(branches[branches.length - k * 2].at, [0, H * 0.032, 0]);
    limb(BUD, [p, add(p, [0, H * 0.022, 0])], [H * 0.0026, H * 0.0011], 4, 0.12);
  }

  fit(row, first);
  return { materials, textures: await textures(), bake: { far: Math.min(0.38, H * 0.05), strength: 0.28 } };
}
