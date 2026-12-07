// Five pine species, two growth habits each. Closed opaque meshes only; all
// dimensions are fitted from the actual vertices, not from invisible markers.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const rgb = (a) => `rgb(${a.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(',')})`;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const scale = (a, s) => a.map((v) => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => scale(a, 1 / (Math.hypot(...a) || 1));
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ h >>> 15, 1 | h);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const BARK = 0, LEAF = 1, SHADE = 2, LIGHT = 3, TIP = 4, CONE = 5, HEARTWOOD = 6;
const SPECIES = {
  pinea: { word: '스톤파인', tint: [0.46, 0.77, 0.30], bark: [0.86, 0.70, 0.53], seed: 'stone-umbrella', needle: 0.09 },
  halepensis: { word: '알레포', tint: [0.76, 0.88, 0.30], bark: [0.90, 0.80, 0.65], seed: 'aleppo-open-whorls', needle: 0.12 },
  canariensis: { word: '카나리아', tint: [0.38, 0.72, 0.32], bark: [0.81, 0.64, 0.45], seed: 'canary-drooping-triples', needle: 0.14 },
  longaeva: { word: '브리슬콘', tint: [0.56, 0.72, 0.26], bark: [1.00, 0.80, 0.55], seed: 'bristlecone-twisted-forks', needle: 0.065 },
  mugo: { word: '무고', tint: [0.30, 0.57, 0.23], bark: [0.80, 0.65, 0.49], seed: 'mugo-low-sweeping-stems', needle: 0.075 },
};

// Identical, reused image recipes across all ten GLBs: needles, bark and scales.
let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const r = seeded('nat112-opaque-needle-atlas');
  const foliage = [];
  for (let j = 0; j < 95; j++) {
    const x = r() * 256, y = r() * 256, angle = r() * TAU;
    const len = 9 + r() * 17;
    const color = rgb(mul(PALETTE.sage, j % 4 === 0 ? 1.035 : 0.90));
    for (let k = -1; k <= 1; k++) {
      const a = angle + k * 0.29;
      foliage.push(`<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(Math.cos(a) * len * 0.6).toFixed(1)} ${(Math.sin(a) * len * 0.35).toFixed(1)} ${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}" stroke="${color}" stroke-width="${j % 3 === 0 ? 1.1 : 0.7}" fill="none" stroke-linecap="round"/>`);
    }
  }
  const leaf = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${rgb(PALETTE.sage)}"/>${foliage.join('')}</svg>`, 256, 256);
  const bark = await texture(128, (u, v) => {
    const wobble = Math.sin(v * TAU * 2 + u * 15) * 0.022;
    const seam = Math.abs(Math.sin((u + wobble) * TAU * 9));
    const broken = Math.sin(v * TAU * 8 + Math.floor(u * 18) * 1.9);
    const k = (seam < 0.11 ? 0.68 : seam < 0.21 ? 0.88 : 1) * (broken > 0.96 ? 0.83 : 1)
      + (fbm(u, v, 8, 112) - 0.5) * 0.09;
    return mul(WOODS.oak.base, k);
  });
  const scales = [];
  for (let y = -12, row = 0; y < 145; y += 19, row++) for (let x = -16; x < 145; x += 26) {
    const xx = x + (row % 2) * 13;
    scales.push(`<path d="M${xx} ${y}q13 -10 25 0q-3 12 -13 16q-10 -3 -12 -16" fill="${rgb(mix(WOODS.walnut.base, PALETTE.clay, (row % 3) * 0.17))}" stroke="${rgb(mul(WOODS.walnut.base, 0.76))}" stroke-width="1.5"/><path d="M${xx + 7} ${y + 5}q6 3 12 -1" fill="none" stroke="${rgb(WOODS.oak.base)}" stroke-width="1.5"/>`);
  }
  const cone = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(WOODS.walnut.base)}"/>${scales.join('')}</svg>`, 128, 128);
  sharedTextures = [leaf, bark, cone];
  return sharedTextures;
}

function mesh(material, positions, uvs, indices) {
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const n = cross(sub(positions.slice(b * 3, b * 3 + 3), positions.slice(a * 3, a * 3 + 3)), sub(positions.slice(c * 3, c * 3 + 3), positions.slice(a * 3, a * 3 + 3)));
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices };
  setBounds(part);
  allParts().push(part);
  return part;
}

function setBounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

// Gently scalloped solid needle masses. Smooth normals soften the low-poly shell;
// the upper/lower profiles differ so foliage reads as boughs rather than balls.
function cushion(material, center, radii, phase, { seg = 14, rings = 6, lobes = 5, droop = 0, lean = 0, turn = 0 } = {}) {
  const p = [], uv = [], ind = [];
  for (let j = 0; j <= rings; j++) {
    const t = Math.PI * j / rings, sn = Math.sin(t), cy = Math.cos(t);
    for (let i = 0; i <= seg; i++) {
      const a = i * TAU / seg;
      const scallop = 1 + 0.045 * Math.cos(lobes * a + phase) * sn + 0.025 * Math.sin(a * 3 + phase * 2);
      const rr = sn * scallop;
      const x = Math.cos(a) * radii[0] * rr + lean * cy;
      const z = Math.sin(a) * radii[2] * rr;
      p.push(center[0] + x * Math.cos(turn) - z * Math.sin(turn),
        center[1] + radii[1] * (cy >= 0 ? cy : cy * 0.85) - droop * sn * sn * (0.65 + 0.35 * Math.sin(a + phase)),
        center[2] + x * Math.sin(turn) + z * Math.cos(turn));
      uv.push(i / seg * 1.5, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    ind.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  const part = mesh(material, p, uv, ind);
  // Merge normals at the UV seam and poles for a continuous rounded surface.
  for (let j = 0; j <= rings; j++) {
    const a = j * (seg + 1), b = a + seg;
    const n = unit(add(part.normals.slice(a * 3, a * 3 + 3), part.normals.slice(b * 3, b * 3 + 3)));
    for (const v of [a, b]) for (let k = 0; k < 3; k++) part.normals[v * 3 + k] = n[k];
  }
  for (const j of [0, rings]) for (let i = 0; i <= seg; i++) {
    const k = (j * (seg + 1) + i) * 3;
    part.normals[k] = 0; part.normals[k + 1] = j ? -1 : 1; part.normals[k + 2] = 0;
  }
  return part;
}

// A continuous tapered curved branch, with rounded closed ends and bark UVs.
function branch(path, radii, material = BARK, seg = 7, twist = 0) {
  const p = [], uv = [], ind = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    if (j) distance += Math.hypot(...sub(path[j], path[j - 1]));
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const right = unit(cross(tangent, Math.abs(tangent[1]) < 0.94 ? [0, 1, 0] : [1, 0, 0]));
    const up = cross(tangent, right);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg + twist * j;
      const radius = radii[j] * (1 + 0.07 * Math.sin(a * 3 + j));
      p.push(...add(path[j], add(scale(right, Math.cos(a) * radius), scale(up, Math.sin(a) * radius))));
      uv.push(i / seg, distance * 2.4);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    ind.push(k, k + 1, k + seg + 1, k + 1, k + seg + 2, k + seg + 1);
  }
  for (const j of [0, path.length - 1]) {
    const c = p.length / 3;
    p.push(...path[j]); uv.push(0.5, 0.5);
    for (let i = 0; i < seg; i++) {
      const a = j * (seg + 1) + i;
      ind.push(...(j ? [c, a, a + 1] : [c, a + 1, a]));
    }
  }
  return mesh(material, p, uv, ind);
}

// Closed tapered diamond needles: genuine geometry with no alpha cards.
function needle(a, b, width, material) {
  const tangent = unit(sub(b, a));
  const side = scale(unit(cross(tangent, Math.abs(tangent[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0])), width);
  const up = scale(unit(cross(tangent, side)), width * 0.46);
  const shoulder = mix(a, b, 0.27);
  const p = [a, add(shoulder, side), add(shoulder, up), sub(shoulder, side), sub(shoulder, up), b].flat();
  return mesh(material, p, [0.5, 1, 0, 0.72, 0.5, 0.72, 1, 0.72, 0.5, 0.72, 0.5, 0], [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 1, 4, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 1]);
}

function fit(parts, row) {
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  const s = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * s[k] - (k === 1 ? 0 : target[k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / s[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    setBounds(p);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find((s) => row.short.includes(`pinus-${s}-`) || row.name.includes(SPECIES[s].word));
  if (!key) throw new Error(`nat112: unknown species ${row.short}`);
  const look = SPECIES[key];
  const grown = /002|확장|성장/.test(`${row.short} ${row.name}`);
  const r = seeded(`${look.seed}:${grown ? 'spreading-mature' : 'basic-young'}`);
  const before = allParts().length;
  const pads = [];
  const phase = r() * TAU;
  const trunkRadius = key === 'mugo' ? 0.037 : key === 'longaeva' ? 0.046 : 0.032;
  const trunkAt = (t) => [Math.sin(t * 3.4 + phase) * (key === 'longaeva' ? 0.13 : 0.034) * t, t, Math.cos(t * 4.5 + phase) * 0.023 * t];

  const path = [0, 0.08, 0.26, 0.47, 0.66, 0.83, key === 'pinea' ? 0.88 : 0.96].map(trunkAt);
  branch(path, [trunkRadius * 1.65, trunkRadius, trunkRadius * 0.83, trunkRadius * 0.65, trunkRadius * 0.47, trunkRadius * 0.28, 0.006], BARK, 9, key === 'longaeva' ? 0.22 : 0.06);
  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5;
    branch([[Math.cos(a) * 0.105, 0.006, Math.sin(a) * 0.105], [Math.cos(a) * 0.045, 0.035, Math.sin(a) * 0.045], [0, 0.105, 0]], [0.005, 0.015, trunkRadius * 0.7], BARK, 5);
  }

  function pad(x, y, z, radius, thick, angle, material = LEAF, extra = {}) {
    pads.push({ center: [x, y, z], radius, thick, angle, material, ...extra });
  }

  if (key === 'pinea') {
    // Raised, spreading umbrella: large outer cushions with a connected crown.
    for (let ring = 0; ring < 3; ring++) {
      const n = ring === 0 ? (grown ? 9 : 7) : ring === 1 ? 6 : 3;
      for (let i = 0; i < n; i++) {
        const a = phase + i * TAU / n + ring * 0.43 + (r() - 0.5) * 0.16;
        const rr = [grown ? 0.67 : 0.62, 0.39, 0.13][ring] * (0.91 + r() * 0.15);
        pad(Math.cos(a) * rr, (grown ? 0.76 : 0.70) + ring * (grown ? 0.075 : 0.12) + (r() - 0.5) * 0.05, Math.sin(a) * rr,
          [0.27, 0.25, 0.22][ring] * (0.9 + r() * 0.18), [0.075, 0.085, 0.105][ring], a, i % 5 === 0 ? LIGHT : LEAF);
      }
    }
  } else if (key === 'halepensis') {
    // Open, irregular whorls with visible ascending twig forks.
    if (grown) branch([trunkAt(0.38), [0.12, 0.58, -0.05], [0.16, 0.83, -0.10]], [0.019, 0.013, 0.004], BARK, 6);
    for (let level = 0; level < 5; level++) {
      const n = level === 4 ? 3 : grown ? 4 : 3;
      for (let i = 0; i < n; i++) {
        const a = phase + i * TAU / n + level * 1.28 + (r() - 0.5) * 0.48;
        const rr = [0.46, 0.49, 0.36, 0.25, 0.10][level] * (0.84 + r() * 0.22);
        pad(Math.cos(a) * rr, 0.31 + level * 0.145 + (r() - 0.5) * 0.045, Math.sin(a) * rr,
          (0.235 - level * 0.022) * (0.90 + r() * 0.18), 0.075 + r() * 0.018, a, i % 4 === 0 ? LIGHT : LEAF);
      }
    }
  } else if (key === 'canariensis') {
    // Tall leader, long hanging needle bunches and large tiered lower boughs.
    for (let level = 0; level < 4; level++) {
      const n = level === 3 ? 3 : grown ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const a = phase + i * TAU / n + level * 1.10 + (r() - 0.5) * 0.20;
        const rr = [0.46, 0.36, 0.24, 0.085][level] * (0.9 + r() * 0.15);
        pad(Math.cos(a) * rr, 0.35 + level * 0.18 + (r() - 0.5) * 0.035, Math.sin(a) * rr,
          [0.26, 0.23, 0.19, 0.12][level], [0.085, 0.090, 0.085, 0.075][level], a,
          i % 4 === 0 ? LIGHT : LEAF, { droop: 0.020 });
      }
    }
    pad(0, 0.96, 0, 0.085, 0.075, phase, LIGHT, { droop: 0.012 });
  } else if (key === 'longaeva') {
    // A stocky wind-shaped forked tree, compact bottlebrush terminal foliage.
    for (let fork = 0; fork < 3; fork++) {
      const a = phase + fork * 2.2;
      const base = trunkAt(0.17 + fork * 0.03);
      const end = [Math.cos(a) * 0.27, 0.70 + fork * 0.075, Math.sin(a) * 0.20];
      branch([base, [end[0] * 0.8, 0.40, end[2] * 0.7], end], [0.038, 0.026, 0.010], BARK, 8, 0.20);
    }
    for (let level = 0; level < 4; level++) {
      const n = level === 3 ? 3 : grown ? 5 : 4;
      for (let i = 0; i < n; i++) {
        const a = phase + i * TAU / n + level * 1.34 + (r() - 0.5) * 0.3;
        const rr = [0.45, 0.38, 0.25, 0.11][level] * (0.88 + r() * 0.20);
        const wind = level * (grown ? 0.032 : 0.018);
        pad(Math.cos(a) * rr + Math.cos(phase) * wind, 0.25 + level * 0.20 + (r() - 0.5) * 0.055, Math.sin(a) * rr + Math.sin(phase) * wind,
          [0.26, 0.24, 0.20, 0.145][level], 0.085, a, i % 3 === 0 ? LIGHT : LEAF);
      }
    }
    // Warm exposed heartwood follows the old winding stem.
    branch([trunkAt(0.08), add(trunkAt(0.25), [0.026, 0, 0.013]), add(trunkAt(0.47), [0.020, 0, 0.01]), trunkAt(0.63)], [0.014, 0.015, 0.009, 0.004], HEARTWOOD, 5, 0.25);
  } else {
    // Mugo is a many-stemmed shrub; the lower branches sweep sideways first.
    for (let arm = 0; arm < (grown ? 7 : 6); arm++) {
      const a = phase + arm * TAU / (grown ? 7 : 6) + (r() - 0.5) * 0.15;
      branch([[0, 0.025, 0], [Math.cos(a) * 0.18, 0.10, Math.sin(a) * 0.18], [Math.cos(a) * 0.42, 0.26, Math.sin(a) * 0.42], [Math.cos(a) * 0.53, 0.45, Math.sin(a) * 0.53]], [0.024, 0.021, 0.013, 0.005], BARK, 7);
      pad(Math.cos(a) * 0.51, 0.37 + r() * 0.075, Math.sin(a) * 0.51, 0.27, 0.16, a, LEAF);
      pad(Math.cos(a + 0.24) * 0.30, 0.63 + r() * 0.045, Math.sin(a + 0.24) * 0.30, 0.24, 0.15, a + 0.24, arm % 3 === 0 ? LIGHT : LEAF);
    }
    for (let i = 0; i < 3; i++) {
      const a = phase + i * TAU / 3;
      pad(Math.cos(a) * 0.11, 0.85 + r() * 0.05, Math.sin(a) * 0.11, 0.18, 0.12, a, LIGHT);
    }
  }

  pads.forEach((pad, i) => {
    const { center: c, radius: rr, thick, angle: a } = pad;
    const start = trunkAt(Math.max(key === 'pinea' ? 0.52 : 0.13, c[1] - (key === 'pinea' ? 0.20 : 0.13)));
    const elbow = mix(start, c, 0.61); elbow[1] -= key === 'pinea' ? 0.055 : 0.015;
    const tip = [c[0], c[1] - thick * 0.35, c[2]];
    branch([start, elbow, tip], [key === 'pinea' ? 0.017 : 0.012, 0.010, 0.004], BARK, 6);
    const side = [Math.cos(a + 1.0) * rr * 0.52, thick * 0.16, Math.sin(a + 1.0) * rr * 0.52];
    branch([elbow, add(c, scale(side, 0.7))], [0.007, 0.003], BARK, 5);
    const profile = { pinea: [1.08, 0.82, 4], halepensis: [1.20, 0.74, 6], canariensis: [1.06, 0.84, 5], longaeva: [1.14, 0.73, 3], mugo: [0.97, 0.94, 6] }[key];
    cushion(i % 6 === 4 ? SHADE : pad.material, c, [rr * profile[0], thick, rr * profile[1]], r() * TAU,
      { droop: pad.droop || 0, lean: key === 'longaeva' ? 0.022 : 0, turn: a, lobes: profile[2] });
    const satellite = add(c, side);
    cushion(i % 4 === 0 ? LIGHT : LEAF, satellite, [rr * 0.62, thick * 0.82, rr * 0.57], r() * TAU,
      { seg: 10, rings: 5, droop: pad.droop || 0, turn: a + 0.4, lobes: profile[2] });

    // Silhouette needle tufts are long and hanging for Canary pine, paired and
    // upright for the shorter-needled species. Never sharp alpha triangles.
    for (let spray = 0; spray < (key === 'canariensis' ? 4 : 3); spray++) {
      const aa = a + (spray - 1) * 1.0;
      const origin = add(c, [Math.cos(aa) * rr * 0.76, thick * (spray === 1 ? 0.58 : 0.10), Math.sin(aa) * rr * 0.65]);
      for (let k = 0; k < 3; k++) {
        const az = aa + (k - 1) * 0.40;
        const length = look.needle * (0.65 + r() * 0.30);
        const end = add(origin, [Math.cos(az) * length * 0.67, key === 'canariensis' ? -length * (0.60 + k * 0.12) : length * (0.25 + k * 0.24), Math.sin(az) * length * 0.67]);
        needle(origin, end, key === 'canariensis' ? 0.0055 : 0.0045, k === 1 ? LIGHT : LEAF);
      }
    }

    // Small warm buds and occasional solid scaled cones under the bough ends.
    if (i % 3 === 1) {
      const bud = add(c, [Math.cos(a) * rr * 0.2, thick * 0.85, Math.sin(a) * rr * 0.2]);
      cushion(TIP, bud, [0.015, key === 'mugo' ? 0.040 : 0.032, 0.015], i, { seg: 5, rings: 4, lobes: 3 });
    }
    if (i % 5 === 2) {
      const cone = add(c, [Math.cos(a) * rr * 0.32, -thick * 0.75 - 0.022, Math.sin(a) * rr * 0.32]);
      branch([add(cone, [0, 0.07, 0]), add(cone, [0, 0.02, 0])], [0.003, 0.004], BARK, 4);
      const coneSize = key === 'pinea' ? 0.042 : key === 'longaeva' ? 0.036 : 0.029;
      cushion(CONE, cone, [coneSize, coneSize * 1.40, coneSize], i, { seg: 8, rings: 5, lobes: 5 });
    }
  });

  const made = allParts().slice(before);
  fit(made, row);
  const points = made.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`nat112: ${row.short} exceeds point budget (${points})`);
  const leafTint = mul(PALETTE.sage.map((v) => v / 255), look.tint);
  const shadeTint = mul(leafTint, 0.84);
  const lightTint = mix(leafTint, mul(PALETTE.sage.map((v) => v / 255), [0.74, 0.88, 0.42]), 0.24);
  return {
    materials: [
      { name: `${key} warm fissured bark`, texture: 1, color: [...look.bark, 1] },
      { name: `${key} green paired needles`, texture: 0, color: [...leafTint, 1] },
      { name: `${key} inner bough green`, texture: 0, color: [...shadeTint, 1] },
      { name: `${key} fresh needle green`, texture: 0, color: [...lightTint, 1] },
      { name: 'ochre spring candles', color: [...mul(PALETTE.butter, [0.62, 0.51, 0.28]).map((v) => v / 255), 1] },
      { name: 'closed chestnut pinecone scales', texture: 2 },
      { name: 'old golden heartwood', texture: 1, color: [...WOODS.pine.base.map((v) => v / 255), 1] },
    ],
    textures: await textures(),
    bake: { far: Math.min(row.w, row.d, row.h) * 0.075, strength: 0.27 },
  };
}
