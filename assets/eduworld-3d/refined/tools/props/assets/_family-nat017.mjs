// Eleven ornamental/meadow grasses, each with compact and spreading colonies.
// All foliage and seed heads are closed opaque meshes: no cards, alpha, or bases.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, s) => a.map((x) => x * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c, factors) => c.map((v, i) => Math.min(255, v * factors[i]));
const color = (c) => [...c.map((v) => v / 255), 1];

const SPECIES = {
  'imperata-cylindrica': { leaf: [0.51, 0.74, 0.39], accent: [0.68, 0.83, 0.47], kind: 'silk', blades: 20, width: 0.034, foliage: 0.91, reach: 0.32, droop: 0.07, stems: 4, head: 0.19, radius: 0.015, seed: 'cream', phase: 0.3 },
  'briza-media': { leaf: [0.57, 0.74, 0.36], accent: [0.71, 0.83, 0.43], kind: 'heart', blades: 18, width: 0.024, foliage: 0.74, reach: 0.31, droop: 0.17, stems: 4, head: 0.057, radius: 0.021, seed: 'olive', phase: 1.1 },
  'briza-maxima': { leaf: [0.62, 0.76, 0.34], accent: [0.78, 0.86, 0.42], kind: 'heart', blades: 17, width: 0.033, foliage: 0.73, reach: 0.28, droop: 0.17, stems: 4, head: 0.095, radius: 0.034, seed: 'gold', phase: 2.5 },
  'chasmanthium-latifolium': { leaf: [0.45, 0.68, 0.34], accent: [0.61, 0.81, 0.39], kind: 'oat', blades: 14, width: 0.066, foliage: 0.66, reach: 0.3, droop: 0.16, stems: 3, head: 0.108, radius: 0.032, seed: 'copper', phase: 0.8 },
  'melica-uniflora': { leaf: [0.48, 0.69, 0.35], accent: [0.65, 0.79, 0.44], kind: 'panicle', blades: 20, width: 0.025, foliage: 0.76, reach: 0.32, droop: 0.18, stems: 3, head: 0.031, radius: 0.009, seed: 'woodland', phase: 1.8 },
  'melica-ciliata': { leaf: [0.59, 0.73, 0.35], accent: [0.76, 0.84, 0.47], kind: 'silk', blades: 20, width: 0.023, foliage: 0.82, reach: 0.31, droop: 0.13, stems: 4, head: 0.23, radius: 0.014, seed: 'cream', phase: 2.9 },
  'sesleria-caerulea': { leaf: [0.46, 0.72, 0.46], accent: [0.58, 0.81, 0.51], kind: 'mound', blades: 27, width: 0.04, foliage: 1, reach: 0.48, droop: 0.19, stems: 0, phase: 1.7 },
  'sesleria-autumnalis': { leaf: [0.65, 0.8, 0.34], accent: [0.79, 0.91, 0.42], kind: 'mound', blades: 25, width: 0.039, foliage: 1, reach: 0.43, droop: 0.26, stems: 0, phase: 0.1 },
  'anthoxanthum-odoratum': { leaf: [0.57, 0.76, 0.32], accent: [0.74, 0.87, 0.43], kind: 'sweet', blades: 19, width: 0.033, foliage: 0.79, reach: 0.31, droop: 0.1, stems: 4, head: 0.122, radius: 0.022, seed: 'gold', phase: 1.4 },
  'phleum-pratense': { leaf: [0.46, 0.72, 0.43], accent: [0.64, 0.83, 0.47], kind: 'timothy', blades: 19, width: 0.037, foliage: 0.78, reach: 0.31, droop: 0.1, stems: 4, head: 0.17, radius: 0.022, seed: 'olive', phase: 2.1 },
  'alopecurus-pratensis': { leaf: [0.55, 0.72, 0.31], accent: [0.71, 0.82, 0.43], kind: 'fox', blades: 20, width: 0.035, foliage: 0.81, reach: 0.33, droop: 0.16, stems: 4, head: 0.19, radius: 0.025, seed: 'gold', phase: 3.4 },
};

function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6D2B79F5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}

function mesh(material, P, U, I) {
  const N = P.map(() => 0);
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const n = cross(sub(P.slice(b, b + 3), P.slice(a, a + 3)), sub(P.slice(c, c + 3), P.slice(a, a + 3)));
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) N[at + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  const p = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(p);
  return p;
}

// Closed, softly folded strap. Seven stations capture the arch without tiny triangles.
function blade(material, root, angle, rise, reach, width, droop = 0.1, twist = 0, sections = 6) {
  const P = [], U = [], I = [];
  const sample = (t) => [root[0] + Math.cos(angle + twist * t) * reach * t ** 1.5, root[1] + rise * (1.8 * t - 0.8 * t * t - droop * t ** 4), root[2] + Math.sin(angle + twist * t) * reach * t ** 1.5];
  for (let j = 0; j <= sections; j++) {
    const t = j / sections, a = angle + twist * t, center = sample(t);
    const tangent = unit(sub(sample(Math.min(1, t + 0.01)), sample(Math.max(0, t - 0.01))));
    const side = [-Math.sin(a), 0, Math.cos(a)], normal = unit(cross(tangent, side));
    const profile = (0.16 + 0.84 * Math.sin(Math.PI * t ** 0.72)) * (1 - 0.96 * t ** 5);
    const half = width * profile / 2;
    for (const [s, fold, u] of [[-1, 0, 0], [0, 0.25, 0.5], [1, 0, 1], [0, -0.065, 0.5]]) {
      P.push(...add(center, add(mul(side, s * half), mul(normal, fold * width * profile))));
      U.push(u, 1 - t);
    }
  }
  for (let j = 0; j < sections; j++) for (let s = 0; s < 4; s++) {
    const a = j * 4 + s, b = j * 4 + (s + 1) % 4, c = b + 4, d = a + 4;
    I.push(a, b, c, a, c, d);
  }
  I.push(0, 2, 1, 0, 3, 2);
  const end = sections * 4;
  I.push(end, end + 1, end + 2, end, end + 2, end + 3);
  for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  return mesh(material, P, U, I);
}

function tube(material, path, radius, segments = 5) {
  const P = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]));
    const side = unit(cross(tangent, Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
    const face = unit(cross(tangent, side));
    for (let s = 0; s < segments; s++) {
      const a = TAU * s / segments, r = radius * (1 - 0.24 * j / (path.length - 1));
      P.push(...add(path[j], add(mul(side, r * Math.cos(a)), mul(face, r * Math.sin(a)))));
      U.push(s / segments, 1 - j / (path.length - 1));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let s = 0; s < segments; s++) {
    const a = j * segments + s, b = j * segments + (s + 1) % segments, c = b + segments, d = a + segments;
    I.push(a, b, c, a, c, d);
  }
  for (let s = 1; s < segments - 1; s++) {
    I.push(0, s + 1, s);
    const end = (path.length - 1) * segments;
    I.push(end, end + s, end + s + 1);
  }
  return mesh(material, P, U, I);
}

function awn(material, start, end, radius) {
  const axis = unit(sub(end, start));
  const side = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const face = cross(axis, side), P = [];
  for (let s = 0; s < 3; s++) P.push(...add(start, add(mul(side, Math.cos(TAU * s / 3) * radius), mul(face, Math.sin(TAU * s / 3) * radius))));
  P.push(...end);
  return mesh(material, P, [0, 1, 0.5, 1, 1, 1, 0.5, 0], [0, 1, 3, 1, 2, 3, 2, 0, 3, 0, 2, 1]);
}

// Seed profiles are species-specific: hearts, flat oats, ovoids, and cylindrical ears.
function seedHead(material, center, axis, length, radius, kind, rotation = 0) {
  const profiles = {
    heart: [[0, 0.045], [0.2, 0.45], [0.49, 0.87], [0.74, 1], [0.92, 0.71], [1, 0.1]],
    oat: [[0, 0.04], [0.2, 0.63], [0.5, 1], [0.8, 0.75], [1, 0.04]],
    silk: [[0, 0.12], [0.1, 0.7], [0.3, 1], [0.64, 0.91], [0.88, 0.55], [1, 0.05]],
    sweet: [[0, 0.15], [0.16, 0.68], [0.4, 1], [0.72, 0.9], [0.92, 0.4], [1, 0.05]],
    timothy: [[0, 0.4], [0.06, 0.82], [0.16, 1], [0.28, 0.9], [0.4, 1], [0.53, 0.91], [0.66, 1], [0.81, 0.9], [0.94, 0.86], [1, 0.35]],
    fox: [[0, 0.1], [0.13, 0.72], [0.35, 1], [0.65, 0.92], [0.86, 0.6], [1, 0.05]],
    panicle: [[0, 0.1], [0.2, 0.65], [0.5, 1], [0.8, 0.8], [1, 0.08]],
  };
  const profile = profiles[kind], rings = profile.length, sides = 6, P = [], U = [], I = [];
  const up = unit(axis), right = unit(cross(up, Math.abs(up[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const face = unit(cross(right, up));
  const flat = kind === 'oat' ? 0.14 : kind === 'heart' ? 0.29 : 1;
  for (let j = 0; j < rings; j++) {
    const [t, r] = profile[j];
    for (let s = 0; s < sides; s++) {
      const a = TAU * s / sides + rotation, ripple = kind === 'silk' || kind === 'fox' ? 1 + 0.065 * Math.sin(j * 4.1 + s * 2.7) : 1;
      P.push(...add(center, add(mul(up, (t - 0.5) * length), add(mul(right, Math.cos(a) * radius * r * ripple), mul(face, Math.sin(a) * radius * r * flat * ripple)))));
      U.push(s / sides, 1 - t);
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let s = 0; s < sides; s++) {
    const a = j * sides + s, b = j * sides + (s + 1) % sides, c = b + sides, d = a + sides;
    I.push(a, c, b, a, d, c);
  }
  for (let s = 1; s < sides - 1; s++) {
    I.push(0, s, s + 1);
    const end = (rings - 1) * sides;
    I.push(end, end + s + 1, end + s);
  }
  return mesh(material, P, U, I);
}

async function surfaceTextures() {
  // Identical 128px recipes reused by every species; neutral pigment is tinted per species.
  return [
    await texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - 0.5) / 0.035) ** 2)), edge = Math.abs(u - 0.5) * 2;
      const veins = Math.cos(u * TAU * 11 + Math.sin(v * 6) * 0.15) * 0.018;
      const shade = 0.94 + midrib * 0.045 - edge * 0.035 + veins + (noise(u, v, 32, 17017) - 0.5) * 0.027;
      return PALETTE.ivory.map((c) => c * shade);
    }, { png: true }),
    await texture(128, (u, v) => {
      const row = Math.floor(v * 11), chevron = (v * 11 + Math.abs(((u * 6 + (row % 2) * 0.5) % 1) - 0.5) * 0.7) % 1;
      const seam = chevron < 0.11 ? -0.115 : chevron < 0.2 ? 0.045 : 0;
      return PALETTE.ivory.map((c) => c * (0.94 + seam + (noise(u, v, 40, 17018) - 0.5) * 0.045));
    }, { png: true }),
  ];
}

function fitCatalog(parts, row) {
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = row.short.replace(/^nature-landscape-plus-/, '').replace(/-00[12]-v1$/, '');
  const p = SPECIES[species];
  if (!p) throw new Error(`Unknown nat017 species: ${row.short}`);
  const wide = /넓게|퍼진/.test(row.name) || /-002-/.test(row.short);
  const rng = random(`${species}:${wide ? 'spreading' : 'compact'}`);
  const first = allParts().length;
  const leaf = tint(PALETTE.sage, p.leaf), fresh = tint(PALETTE.sage, p.accent);
  const seedColors = {
    cream: mix(PALETTE.butter, PALETTE.sand, 0.25),
    olive: tint(mix(PALETTE.sage, PALETTE.brass, 0.48), [0.81, 0.86, 0.57]),
    gold: tint(mix(PALETTE.brass, PALETTE.butter, 0.24), [0.92, 0.89, 0.66]),
    copper: tint(mix(PALETTE.clay, PALETTE.brass, 0.48), [0.94, 0.96, 0.77]),
    woodland: tint(mix(PALETTE.clay, PALETTE.sage, 0.62), [0.68, 0.72, 0.53]),
  };
  let seed = seedColors[p.seed] || fresh;
  if (species === 'briza-maxima') seed = mix(seed, PALETTE.clay, 0.25);
  if (species === 'melica-ciliata') seed = mix(seed, PALETTE.ivory, 0.32);
  const materials = [
    { name: `${species} mature folded leaves`, color: color(leaf), texture: 0 },
    { name: `${species} fresh green midribs`, color: color(fresh), texture: 0 },
    { name: `${species} shaded basal sheaths`, color: color(tint(leaf, [0.82, 0.89, 0.83])), texture: 0 },
    { name: `${species} flowering culms`, color: color(mix(leaf, fresh, 0.56)), texture: 0 },
    { name: `${species} ripe seed scales`, color: color(seed), texture: 1 },
    { name: `${species} young seed scales`, color: color(mix(seed, fresh, 0.36)), texture: 1 },
  ];
  const count = wide ? 3 : 2;
  const clumps = [];
  for (let c = 0; c < count; c++) {
    const x = count === 2 ? (c - 0.5) * 0.42 : (c - 1) * 0.36;
    const z = (c % 2 ? 0.07 : -0.06) + (rng() - 0.5) * 0.05;
    const root = [x + (rng() - 0.5) * 0.04, 0, z];
    const vigor = 0.87 + rng() * 0.13;
    clumps.push({ root, vigor });
    const blades = p.blades - (wide ? 3 : 0);
    for (let j = 0; j < blades; j++) {
      const angle = j * 2.399963 + p.phase + c * 0.79 + (rng() - 0.5) * 0.4;
      const tier = j % 4, outer = tier === 0 || tier === 1;
      const rise = p.foliage * vigor * (outer ? 0.55 + rng() * 0.24 : 0.8 + rng() * 0.2);
      const reach = p.reach * (outer ? 0.8 + rng() * 0.27 : 0.18 + rng() * 0.51);
      const base = add(root, [Math.cos(angle) * 0.012 * rng(), 0, Math.sin(angle) * 0.012 * rng()]);
      blade(j % 5 === 0 ? 1 : 0, base, angle, rise, reach, p.width * (0.78 + rng() * 0.4), outer ? p.droop : p.droop * 0.15, (rng() - 0.5) * 0.34, p.kind === 'mound' ? 8 : 6);
    }
    // Overlapping, upright basal leaf sheaths, rather than a ground disk.
    for (let j = 0; j < 3; j++) blade(2, root, p.phase + j * TAU / 3 + c, p.foliage * 0.2, 0.032, p.width * 0.66, 0.02);
  }

  for (let c = 0; c < clumps.length; c++) {
    const { root, vigor } = clumps[c];
    for (let j = 0; j < p.stems; j++) {
      const a = p.phase + j * 2.399963 + c * 1.6 + rng() * 0.5;
      const ht = (0.82 + rng() * 0.18) * vigor;
      const lean = p.kind === 'fox' ? 0.12 : p.kind === 'heart' || p.kind === 'oat' ? 0.14 : 0.065;
      const tip = [root[0] + Math.cos(a) * lean, ht, root[2] + Math.sin(a) * lean];
      const mid = mix(root, tip, 0.58);
      mid[0] -= Math.cos(a) * 0.018;
      tube(3, [root, mid, tip], 0.0038, 5);
      const node = mix(root, tip, 0.46), stemAxis = unit(sub(tip, root));
      tube(1, [add(node, mul(stemAxis, -0.004)), add(node, mul(stemAxis, 0.004))], 0.0048, 4);
      if (j % 2 === 0 || p.kind === 'oat') {
        const joint = mix(root, tip, 0.46);
        blade(1, joint, a + 0.7, p.kind === 'oat' ? 0.21 : 0.15, p.kind === 'oat' ? 0.2 : 0.12, p.width * (p.kind === 'oat' ? 1.1 : 0.8), 0.24, 0.2);
      }
      if (p.kind === 'heart' || p.kind === 'oat') {
        const heads = 3;
        for (let q = 0; q < heads; q++) {
          const side = a + (q % 2 ? -1 : 1) * (0.8 + q * 0.28);
          const stemAt = add(tip, [0, -q * 0.075 - 0.018, 0]);
          const reach = 0.065 + q * 0.021;
          const end = add(stemAt, [Math.cos(side) * reach, -0.035 - q * 0.009, Math.sin(side) * reach]);
          const bend = mix(stemAt, end, 0.6); bend[1] += 0.036;
          tube(3, [stemAt, bend, end], 0.0018, 4);
          const length = p.head * (0.83 + rng() * 0.23);
          seedHead((q + j) % 3 === 0 ? 5 : 4, add(end, [0, -length * 0.42, 0]), [Math.cos(side) * 0.25, 1, Math.sin(side) * 0.25], length, p.radius * (0.86 + rng() * 0.2), p.kind, side);
        }
      } else if (p.kind === 'panicle') {
        for (let q = 0; q < 3; q++) {
          const side = a + q * 2.2, base = add(tip, [0, -0.045 - q * 0.045, 0]);
          const end = add(base, [Math.cos(side) * (0.06 + q * 0.018), 0.025 + rng() * 0.025, Math.sin(side) * 0.068]);
          tube(3, [base, end], 0.0014, 4);
          seedHead(q % 2 ? 4 : 5, end, [0.3 * Math.cos(side), 1, 0.3 * Math.sin(side)], p.head, p.radius, 'panicle', side);
        }
        seedHead(5, tip, [0, 1, 0], p.head, p.radius * 0.8, 'panicle', a);
      } else {
        const axis = unit(sub(tip, mid));
        seedHead(j % 3 ? 4 : 5, add(tip, mul(axis, p.head * 0.25)), axis, p.head, p.radius * (0.87 + rng() * 0.22), p.kind, a);
        // Opaque, tapered awns break up the silhouette without alpha textures.
        if (p.kind === 'silk' || p.kind === 'fox') for (let q = 0; q < 5; q++) for (let s = 0; s < 4; s++) {
          const side = a + s * TAU / 4 + q * 0.61;
          const radial = [Math.cos(side), 0, Math.sin(side)];
          const taper = 0.7 + 0.3 * Math.sin(q / 4 * Math.PI);
          const at = add(tip, add(mul(axis, p.head * (q / 5 - 0.17)), mul(radial, p.radius * 0.64)));
          const end = add(at, add(mul(radial, p.radius * taper * 0.83), mul(axis, p.head * 0.14)));
          awn(q % 2 ? 4 : 5, at, end, p.radius * 0.095);
        }
      }
    }
  }
  const parts = allParts().slice(first);
  fitCatalog(parts, row);
  const points = parts.reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 4000) throw new Error(`${row.short}: ${points} points exceeds 4000`);
  return { materials, textures: await surfaceTextures(), bake: { rays: 24, strength: 0.19, far: Math.min(0.055, row.h * 0.13) } };
}
