// Five tropical species, three catalog habits each. All detail is opaque geometry.
// Four small shared neutral textures are tinted with the established style palette.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, b) => a.map((v, i) => v * (Array.isArray(b) ? b[i] : b));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const rgba = c => [...c.map(v => Math.min(255, Math.max(0, v)) / 255), 1];
function hash(s) { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
function random(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SPECIES = {
  'adansonia-digitata': { ring: 8, phase: 0.2, y: 0.81, radii: [0.175, 0.145, 0.17], reach: 0.35, trunk: 0.125, fork: 0.56, leaf: [0.071, 0.031], green: mul(PALETTE.sage, [0.49, 0.73, 0.37]), bark: mul(mix(WOODS.oak.base, WOODS.walnut.base, 0.25), 0.77) },
  'mangifera-indica': { ring: 10, phase: 1.1, y: 0.72, radii: [0.195, 0.16, 0.19], reach: 0.30, trunk: 0.027, fork: 0.49, leaf: [0.135, 0.034], green: mul(PALETTE.sage, [0.40, 0.67, 0.42]), bark: mul(WOODS.walnut.base, 0.94) },
  'persea-americana': { ring: 8, phase: 2.2, y: 0.75, radii: [0.19, 0.20, 0.18], reach: 0.29, trunk: 0.029, fork: 0.52, leaf: [0.10, 0.052], green: mul(PALETTE.sage, [0.43, 0.76, 0.43]), bark: mul(mix(WOODS.oak.base, WOODS.walnut.base, 0.5), 0.82) },
  'ficus-elastica': { ring: 7, phase: 0.7, y: 0.74, radii: [0.23, 0.20, 0.225], reach: 0.30, trunk: 0.038, fork: 0.50, leaf: [0.16, 0.095], green: mul(PALETTE.sage, [0.31, 0.61, 0.39]), bark: mul(WOODS.oak.base, 0.74) },
  'jacaranda-mimosifolia': { ring: 10, phase: 1.6, y: 0.77, radii: [0.19, 0.105, 0.18], reach: 0.325, trunk: 0.025, fork: 0.53, leaf: [0.045, 0.013], green: mul(PALETTE.sage, [0.43, 0.71, 0.32]), bark: mul(mix(WOODS.oak.base, WOODS.walnut.base, 0.4), 0.81) },
};

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max };
}
function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part); return part;
}

// Smooth, gently scalloped foliage/fruit, using only 63 points at the usual setting.
function blob(material, center, radii, phase = 0, seg = 8, rings = 6, pear = false) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const p = Math.PI * j / rings, sn = Math.sin(p), cy = Math.cos(p);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg;
      const wave = 1 + 0.070 * Math.sin(a * 3 + phase) * sn + 0.035 * Math.cos(a * 5 - phase) * sn;
      const taper = pear ? 1 - 0.28 * cy : 1;
      const q = [Math.cos(a) * sn * wave * taper, cy, Math.sin(a) * sn * wave * taper];
      P.push(...add(center, mul(q, radii))); N.push(...unit(q.map((v, k) => v / radii[k]))); U.push(i / seg, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

// Tapered curved limbs, bottle trunks, and rounded buttress roots.
function tube(material, path, radii, seg = 7) {
  const P = [], N = [], U = [], I = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    const prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
    const tangent = unit(next.map((v, k) => v - prev[k]));
    const side = unit(cross(Math.abs(tangent[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], tangent));
    const other = cross(tangent, side);
    if (j) distance += Math.hypot(...path[j].map((v, k) => v - path[j - 1][k]));
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, n = add(mul(side, Math.cos(a)), mul(other, Math.sin(a)));
      P.push(...add(path[j], mul(n, radii[j]))); N.push(...n); U.push(i / seg, distance * 3);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const end of [0, path.length - 1]) {
    const at = P.length / 3, sign = end ? 1 : -1;
    const tangent = unit(path[path.length - 1].map((v, k) => v - path[0][k]));
    P.push(...path[end]); N.push(...mul(tangent, sign)); U.push(0.5, 0.5);
    for (let i = 0; i < seg; i++) { const a = end * (seg + 1) + i; I.push(...(end ? [at, a, a + 1] : [at, a + 1, a])); }
  }
  return mesh(material, P, N, U, I);
}

// A thick, curved leaf with a raised midrib, fully closed on both sides.
function leaf(material, base, length, width, heading, tilt = -0.2, broad = false) {
  const along = [Math.cos(heading) * Math.cos(tilt), Math.sin(tilt), Math.sin(heading) * Math.cos(tilt)];
  const side = [-Math.sin(heading), 0, Math.cos(heading)], up = unit(cross(side, along));
  const P = [], N = [], U = [], I = [], profile = broad ? [0.06, 0.91, 1, 0.75, 0] : [0, 0.68, 1, 0.65, 0];
  for (const face of [1, -1]) for (let j = 0; j <= 4; j++) for (let k = -1; k <= 1; k++) {
    const t = j / 4, camber = Math.sin(t * Math.PI) * width * (0.22 - Math.abs(k) * 0.16) + face * width * 0.018;
    P.push(...add(base, add(mul(along, length * t), add(mul(side, width * 0.5 * profile[j] * k), mul(up, camber)))));
    N.push(...unit(add(mul(up, face), add(mul(side, k * 0.3), mul(along, (t - 0.5) * 0.2))))); U.push((k + 1) / 2, 1 - t);
  }
  for (let face = 0; face < 2; face++) for (let j = 0; j < 4; j++) for (let k = 0; k < 2; k++) {
    const a = face * 15 + j * 3 + k, b = a + 3;
    I.push(...(face === 0 ? [a, a + 1, b, a + 1, b + 1, b] : [a, b, a + 1, a + 1, b, b + 1]));
  }
  for (let j = 0; j < 4; j++) for (const k of [0, 2]) {
    const a = j * 3 + k, b = a + 3;
    I.push(...(k === 0 ? [a, a + 15, b, b, a + 15, b + 15] : [a, b, a + 15, b, b + 15, a + 15]));
  }
  return mesh(material, P, N, U, I);
}

// Solid five-lobed jacaranda trumpets: scalloped rim, coloured throat, no alpha cards.
function flower(material, center, radius, phase) {
  const P = [center[0], center[1] + radius * 0.36, center[2]], N = [0, 1, 0], U = [0.5, 0.5], I = [];
  for (const lower of [false, true]) for (let i = 0; i < 10; i++) {
    const a = TAU * i / 10 + phase, r = radius * (i % 2 ? 0.8 : 1);
    P.push(center[0] + Math.cos(a) * r * (lower ? 0.4 : 1), center[1] + radius * (lower ? -0.28 : 0.5), center[2] + Math.sin(a) * r * (lower ? 0.4 : 1));
    N.push(...unit([Math.cos(a) * 0.35, lower ? -1 : 1, Math.sin(a) * 0.35])); U.push(0.5 + Math.cos(a) * 0.49, 0.5 + Math.sin(a) * 0.49);
  }
  for (let i = 0; i < 10; i++) { const a = 1 + i, b = 1 + (i + 1) % 10; I.push(0, b, a, a, b, a + 10, b, b + 10, a + 10); }
  P.push(center[0], center[1] - radius * 0.36, center[2]); N.push(0, -1, 0); U.push(0.5, 0.5);
  for (let i = 0; i < 10; i++) I.push(21, 11 + i, 11 + (i + 1) % 10);
  return mesh(material, P, N, U, I);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const grain = Math.sin((u * 14 + Math.sin(v * 12) * 0.15) * TAU);
      const scar = noise(u, v * 0.3, 22, 87) > 0.69 ? 0.93 : 1;
      return mul(PALETTE.ivory, (0.94 + 0.018 * grain + 0.035 * noise(u, v, 8, 17)) * scar);
    }, { png: true }),
    texture(128, (u, v) => {
      const patches = noise(u, v, 7, 32), fine = noise(u, v, 26, 87);
      return mul(PALETTE.ivory, 0.94 + (patches - 0.5) * 0.065 + (fine - 0.5) * 0.025);
    }, { png: true }),
    texture(128, (u, v) => {
      const rib = Math.exp(-Math.pow((u - 0.5) * 65, 2));
      const veins = Math.pow(Math.max(0, Math.cos((v * 8 + Math.abs(u - 0.5) * 2.8) * TAU)), 18);
      return mul(PALETTE.ivory, 0.87 + rib * 0.12 + veins * 0.075 + (noise(u, v, 14, 9) - 0.5) * 0.025);
    }, { png: true }),
    texture(128, (u, v) => {
      const r = Math.hypot(u - 0.5, v - 0.5), a = Math.atan2(v - 0.5, u - 0.5);
      const dots = noise(u, v, 24, 44) > 0.77 ? -0.07 : 0;
      return mul(PALETTE.ivory, 0.91 + 0.07 * Math.cos(a * 5) * Math.min(1, r * 3) + dots - Math.exp(-r * r * 90) * 0.16);
    }, { png: true }),
  ]);
  return sharedTextures;
}

function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = normal[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = Object.keys(SPECIES).find(key => row.short.includes(key));
  if (!species) throw new Error(`Unknown nat087 species: ${row.short}`);
  const cfg = SPECIES[species], rng = random(hash(species + ':' + row.name + ':' + row.short));
  const grown = row.name.includes('넓어진'), split = row.name.includes('갈라진');
  const baobab = species === 'adansonia-digitata', mango = species === 'mangifera-indica', avocado = species === 'persea-americana', rubber = species === 'ficus-elastica', jac = species === 'jacaranda-mimosifolia';
  const phase = cfg.phase + rng() * 0.5, lean = split ? 0.075 : (rng() - 0.5) * 0.035;
  const bark = cfg.bark, green = cfg.green, purple = mul(PALETTE.lilac, [0.72, 0.43, 0.94]);
  const materials = [
    { name: `${species} warm bark`, texture: 0, color: rgba(bark) },
    { name: `${species} shaded foliage`, texture: 1, color: rgba(mul(green, 0.85)) },
    { name: `${species} living foliage`, texture: 1, color: rgba(green) },
    { name: `${species} sunward foliage`, texture: 1, color: rgba(mul(green, 1.12)) },
    { name: `${species} veined leaves`, texture: 2, color: rgba(mul(green, 1.1)) },
    { name: `${species} new leaves`, texture: 2, color: rgba(mul(green, [1.2, 1.07, 0.9])) },
    { name: mango ? 'Golden ripe mango' : 'Deep green avocado', texture: 1, color: rgba(mango ? mul(mix(PALETTE.butter, PALETTE.clay, 0.24), [1, 0.91, 0.65]) : mul(PALETTE.sage, [0.38, 0.53, 0.22])) },
    { name: 'Copper red growing leaf sheath', texture: 2, color: rgba(mul(mix(PALETTE.clay, PALETTE.blush, 0.35), [0.88, 0.63, 0.62])) },
    { name: 'Jacaranda violet blossoms', texture: 3, color: rgba(purple) },
    { name: 'Jacaranda light purple tips', texture: 3, color: rgba(mul(purple, [1.08, 1.08, 1.04])) },
    { name: 'Jacaranda purple throats', texture: 3, color: rgba(mul(purple, [0.81, 0.72, 0.94])) },
    { name: 'Rounded bark scars', texture: 0, color: rgba(mul(bark, 0.87)) },
  ];

  const trunk = cfg.trunk * (grown ? 1.15 : 1), fork = cfg.fork - (grown ? 0.025 : 0);
  if (baobab) {
    const path = [[0, 0.012, 0], [0, 0.07, 0], [-0.012, 0.23, 0.007], [lean * 0.6, split ? 0.36 : 0.40, 0]];
    const radii = [trunk * 1.02, trunk * 1.26, trunk * 1.08, trunk * 0.85];
    if (!split) { path.push([lean, fork, 0.012]); radii.push(trunk * 0.66); }
    tube(0, path, radii, 12);
  } else {
    tube(0, [[0, 0.005, 0], [-0.008, 0.07, 0.008], [lean * 0.25, 0.24, 0], [lean, fork, -0.015]], [trunk * 1.6, trunk * 1.06, trunk * 0.85, trunk * 0.58], rubber ? 10 : 8);
  }
  const roots = baobab ? 5 : rubber ? 7 : 5;
  for (let i = 0; i < roots; i++) {
    const a = phase + i * TAU / roots + (rng() - 0.5) * 0.2, reach = (baobab ? 0.225 : rubber ? 0.155 : 0.105) * (0.85 + rng() * 0.25);
    tube(0, [[Math.cos(a) * trunk * 0.45, baobab ? 0.095 : 0.05, Math.sin(a) * trunk * 0.45], [Math.cos(a) * reach * 0.65, 0.018, Math.sin(a) * reach * 0.65], [Math.cos(a) * reach, 0.004, Math.sin(a) * reach]], [trunk * (baobab ? 0.42 : 0.56), trunk * 0.29, 0.004], 6);
  }
  if (split) {
    for (const sign of [-1, 1]) tube(0, [[lean * 0.25, baobab ? 0.31 : 0.23, 0], [lean + sign * (baobab ? 0.15 : 0.09), 0.48, sign * 0.025], [lean + sign * (sign > 0 ? 0.25 : 0.20), 0.69, sign * 0.07]], [trunk * 0.72, trunk * 0.55, trunk * 0.25], 8);
    if (rubber) {
      // The catalog's split rubber tree has a long outer aerial root.
      tube(0, [[-0.30, 0.69, 0.18], [-0.34, 0.38, 0.21], [-0.355, 0.006, 0.23]], [0.0065, 0.004, 0.003], 5);
    }
  }
  // Small healed branch collars and bark eyes remain on the visible trunk.
  for (let i = 0; i < (baobab ? 4 : 2); i++) {
    const y = 0.18 + i * 0.073, x = lean * y / fork + (i % 2 ? -1 : 1) * trunk * 0.35;
    blob(11, [x, y, trunk * 0.88], [trunk * 0.11, trunk * 0.18, 0.002], phase, 6, 4);
  }

  const clusters = [], count = cfg.ring + (grown ? 2 : 0);
  for (let i = 0; i < count; i++) {
    const a = phase + TAU * i / count + (rng() - 0.5) * 0.18, r = cfg.reach * (0.88 + rng() * 0.22);
    const y = cfg.y + (rng() - 0.5) * (jac ? 0.06 : 0.11) + (split ? Math.cos(a) * 0.055 : 0);
    const center = [Math.cos(a) * r + lean * 0.55, y, Math.sin(a) * r];
    const radii = cfg.radii.map((v, k) => v * (0.87 + rng() * 0.23) * (grown && k !== 1 ? 1.05 : 1));
    if (i % 2 === 0 || baobab) {
      const branchSide = center[0] >= lean ? 1 : -1;
      const start = [split ? lean + branchSide * (baobab ? 0.15 : 0.09) : lean * 0.6, fork - 0.055 + rng() * 0.055, split ? branchSide * 0.025 : 0];
      tube(0, [start, [center[0] * 0.55, y - 0.12, center[2] * 0.5], [center[0], y - 0.018, center[2]]], [trunk * (baobab ? 0.58 : 0.67), trunk * 0.38, 0.006], 7);
    }
    clusters.push({ center, radii, a });
  }
  for (let i = 0; i < (jac ? 4 : 3); i++) {
    const a = phase + i * TAU / 3, r = jac ? 0.12 : 0.105;
    clusters.push({ center: [Math.cos(a) * r + lean, cfg.y + (jac ? 0.085 : baobab ? 0.105 : avocado ? 0.17 : 0.14) + rng() * 0.035, Math.sin(a) * r], radii: mul(cfg.radii, [1.06, 0.96, 1.08]), a });
  }
  if (mango || avocado) for (let i = 0; i < 3; i++) {
    const a = phase + i * TAU / 3;
    clusters.push({ center: [Math.cos(a) * 0.18, cfg.y - 0.07, Math.sin(a) * 0.18], radii: mul(cfg.radii, [1.05, 0.9, 1.05]), a });
  }

  clusters.forEach(({ center, radii, a }, index) => {
    const blossom = jac && index < count + 4;
    blob(blossom ? 8 + index % 3 : 1 + index % 3, center, radii, phase + index * 0.7, jac ? 10 : 8, 6);
    if (jac) {
      for (let j = 0; j < 4; j++) {
        const angle = a + j * 1.6, base = add(center, [Math.cos(angle) * radii[0] * 0.45, radii[1] * 0.98, Math.sin(angle) * radii[2] * 0.45]);
        flower(8 + (index + j) % 3, base, 0.035 + rng() * 0.01, angle);
      }
      if (index % 2 === 0) {
        const heading = a + 0.4, base = add(center, [Math.cos(a) * radii[0] * 0.25, radii[1] * 0.82, Math.sin(a) * radii[2] * 0.25]);
        // Keep the fine fronds over the crown so they cannot set an oversized
        // bounding box and shrink the actual flower mass during catalog fitting.
        const tip = add(base, [Math.cos(heading) * 0.13, 0.015, Math.sin(heading) * 0.13]);
        tube(4, [base, tip], [0.0025, 0.001], 4);
        for (let j = 0; j < 5; j++) for (const side of [-1, 1]) {
          const t = 0.18 + j * 0.145, p = mix(base, tip, t);
          leaf(4 + j % 2, p, 0.034 - j * 0.002, 0.011, heading + side * 0.9, 0.04);
        }
      }
    } else if (baobab) {
      if (index % 2 === 0) {
        const base = add(center, [Math.cos(a) * radii[0] * 0.64, radii[1] * 0.88, Math.sin(a) * radii[2] * 0.64]);
        for (let j = 0; j < 5; j++) leaf(4 + j % 2, base, cfg.leaf[0] * (0.8 + rng() * 0.35), cfg.leaf[1], a - 1.1 + j * 0.55, 0.04);
      }
    } else {
      const leaves = rubber ? 5 : mango ? 5 : 4;
      for (let j = 0; j < leaves; j++) {
        const angle = a + j * 1.9 + rng() * 0.4;
        const edge = mango && j % 2 === 0, spread = rubber ? 0.25 : edge ? 0.65 : 0.40;
        const base = add(center, [Math.cos(angle) * radii[0] * spread, radii[1] * (edge ? 0.77 : j % 2 ? 0.94 : 0.86), Math.sin(angle) * radii[2] * spread]);
        leaf(4 + j % 2, base, cfg.leaf[0] * (0.83 + rng() * 0.32), cfg.leaf[1], angle, edge ? -0.70 : rubber ? 0.10 : -0.06, avocado || rubber);
      }
      if (rubber && index % 3 === 0) {
        const base = add(center, [0, radii[1] * 0.98, 0]);
        leaf(7, base, 0.084, 0.018, a + 0.6, 0.85);
      }
    }
    if ((mango || avocado) && index < count && index % 2 === 0) {
      const pos = add(center, [Math.cos(a) * radii[0] * 0.7, -radii[1] * 0.65, Math.sin(a) * radii[2] * 0.7]);
      tube(0, [add(pos, [0, 0.045, 0]), pos], [0.0025, 0.0018], 5);
      blob(6, add(pos, [mango ? 0.006 : 0, -0.035, 0]), mango ? [0.025, 0.041, 0.021] : [0.026, 0.037, 0.023], index, 8, 5, true);
    }
  });
  fit(row);
  return { materials, textures: await textures() };
}
