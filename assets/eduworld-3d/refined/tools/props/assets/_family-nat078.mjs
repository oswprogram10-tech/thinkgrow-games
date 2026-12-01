// Five ashes, three habits each. Opaque, closed leaflets and soft leafy volumes;
// no alpha cards. All geometry is fitted to the individual catalog envelope.
import { allParts } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const rgb = a => `rgb(${a.map(v => Math.round(v)).join(',')})`;
const tint = (a, b) => a.map((v, k) => v * b[k]);
const frame = n => {
  const u = unit(cross(Math.abs(n[1]) < 0.94 ? [0, 1, 0] : [1, 0, 0], n));
  return [u, unit(cross(n, u))];
};
function seedOf(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Species parameters independently control colour, leaf silhouette, branch
// arrangement, crown height and the amount of layering, not just the RNG seed.
const SPECIES = {
  rhynchophylla: { hue: [0.57, 0.76, 0.43], leafWidth: 0.46, belly: 0.62, pairs: 3, lobes: 11, rise: 0.00, spread: 1.00, lift: 0.00, vertical: 1.05, stagger: 0.03, top: 0.84, bark: [1.00, 1.00, 0.97] },
  mandshurica:   { hue: [0.50, 0.70, 0.37], leafWidth: 0.31, belly: 0.49, pairs: 4, lobes: 12, rise: 0.01, spread: 0.94, lift: 0.04, vertical: 1.31, stagger: 0.055, top: 0.90, bark: [0.88, 0.91, 0.88] },
  sieboldiana:   { hue: [0.65, 0.80, 0.42], leafWidth: 0.52, belly: 0.61, pairs: 2, lobes: 13, rise: -0.035, spread: 1.10, lift: -0.055, vertical: 0.87, stagger: 0.02, top: 0.83, bark: [1.00, 0.98, 0.92] },
  excelsior:     { hue: [0.58, 0.75, 0.35], leafWidth: 0.27, belly: 0.48, pairs: 4, lobes: 12, rise: 0.02, spread: 1.06, lift: 0.02, vertical: 1.10, stagger: 0.075, top: 0.86, bark: [0.96, 0.97, 0.91] },
  americana:     { hue: [0.46, 0.70, 0.41], leafWidth: 0.40, belly: 0.55, pairs: 3, lobes: 11, rise: 0.02, spread: 0.96, lift: 0.02, vertical: 1.18, stagger: 0.05, top: 0.90, bark: [0.94, 0.96, 0.98] },
};

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]);
    max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}
function part(material) {
  return { material, positions: [], normals: [], uvs: [], indices: [] };
}
function vertex(p, pos, normal, uv) {
  const index = p.positions.length / 3;
  p.positions.push(...pos); p.normals.push(...unit(normal)); p.uvs.push(...uv);
  return index;
}
function finish(p) {
  p.box = bounds(p.positions);
  allParts().push(p);
  return p;
}

// A tapered curved woody limb, with a modest basal flare on the trunk.
function limb(points, radii, segments = 7, material = 0) {
  const p = part(material);
  let distance = 0;
  for (let j = 0; j < points.length; j++) {
    if (j) distance += Math.hypot(...sub(points[j], points[j - 1]));
    const direction = unit(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(j - 1, 0)]));
    const [u, v] = frame(direction);
    for (let i = 0; i <= segments; i++) {
      const angle = i / segments * TAU;
      const n = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      const r = radii[j] * (1 + 0.045 * Math.sin(angle * 3 + j * 0.6));
      vertex(p, add(points[j], mul(n, r)), n, [i / segments, distance * 7]);
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const [j, sign] of [[0, -1], [points.length - 1, 1]]) {
    const n = mul(unit(sub(points.at(-1), points[0])), sign);
    const cap = vertex(p, points[j], n, [0.5, 0.5]);
    for (let i = 0; i < segments; i++) {
      const a = j * (segments + 1) + i;
      p.indices.push(...(sign < 0 ? [cap, a + 1, a] : [cap, a, a + 1]));
    }
  }
  return finish(p);
}

// Low-frequency lobes keep the clumps soft without a perfect balloon outline.
function canopy(center, radii, phase, material = 1, small = false) {
  const p = part(material), nx = small ? 9 : 12, ny = small ? 4 : 6;
  for (let j = 0; j <= ny; j++) {
    const lat = Math.PI * j / ny, sy = Math.cos(lat), ring = Math.sin(lat);
    for (let i = 0; i <= nx; i++) {
      const lon = TAU * i / nx;
      const ripple = 1 + ring * (0.035 * Math.sin(3 * lon + phase) + 0.020 * Math.sin(5 * lon - lat * 2 + phase));
      const q = [Math.cos(lon) * ring * ripple, sy, Math.sin(lon) * ring * ripple];
      const pos = add(center, q.map((v, k) => v * radii[k]));
      const normal = unit(q.map((v, k) => v / radii[k]));
      vertex(p, pos, normal, [i / nx * 2, j / ny]);
    }
  }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + nx + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return finish(p);
}

// Eight outline vertices and two softly raised face vertices make a closed,
// opaque, slightly folded leaflet. Its vein image contains no transparency.
function leaflet(base, axis, side, normal, length, width, belly, material) {
  const p = part(material);
  const shape = [[0, 0], [0.24, -0.34], [belly, -0.5], [0.86, -0.27], [1, 0], [0.86, 0.27], [belly, 0.5], [0.24, 0.34]];
  for (const [t, x] of shape) {
    const pos = add(add(base, mul(axis, t * length)), mul(side, x * width));
    vertex(p, pos, add(normal, mul(side, x * 0.4)), [x + 0.5, 1 - t]);
  }
  for (const sign of [1, -1]) {
    const middle = add(add(base, mul(axis, length * 0.53)), mul(normal, width * 0.10 * sign));
    const c = vertex(p, middle, mul(normal, sign), [0.5, 0.47]);
    for (let i = 0; i < 8; i++) p.indices.push(...(sign > 0 ? [c, (i + 1) % 8, i] : [c, i, (i + 1) % 8]));
  }
  return finish(p);
}
function spray(center, normal, angle, length, species, material, anchor) {
  const [u, v] = frame(normal);
  const axis = add(mul(v, Math.cos(angle)), mul(u, Math.sin(angle)));
  const side = unit(cross(axis, normal));
  const start = sub(center, mul(axis, length * 0.46));
  const tip = add(start, mul(axis, length));
  limb([anchor, start, tip], [0.0015, 0.0012, 0.0006], 3, 6);
  for (let j = 0; j < species.pairs; j++) {
    const t = 0.14 + j * (0.64 / species.pairs);
    for (const sign of [-1, 1]) {
      const direction = unit(add(mul(side, sign), mul(axis, 0.45)));
      const leafSide = unit(cross(direction, normal));
      const size = length * (0.31 - j * 0.022);
      leaflet(add(start, mul(axis, t * length)), direction, leafSide, normal, size,
        size * species.leafWidth, species.belly, material);
    }
  }
  leaflet(add(start, mul(axis, length * 0.74)), axis, side, normal, length * 0.32,
    length * 0.32 * species.leafWidth, species.belly, material);
}

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const randomTex = random(78078);
  const green = PALETTE.sage;
  let leaves = '';
  for (let i = 0; i < 125; i++) {
    const x = randomTex() * 256, y = randomTex() * 256;
    const r = 2.5 + randomTex() * 5;
    const c = mul(green, 0.88 + randomTex() * 0.17);
    leaves += `<ellipse cx="${x}" cy="${y}" rx="${r * 0.5}" ry="${r}" fill="${rgb(c)}" transform="rotate(${randomTex() * 180} ${x} ${y})"/>`;
  }
  let fissures = '';
  const bark = mix(WOODS.oak.base, PALETTE.warmGrey, 0.44);
  for (let i = 0; i < 22; i++) {
    const x = i * 6.2, y = randomTex() * 50, bend = 2 + randomTex() * 3;
    fissures += `<path d="M${x} ${y - 64} l${bend} 27 l${-bend * 0.6} 30 l${bend * 0.7} 32 l${-bend} 38 M${x + 1} ${y + 35} l5 15 l-4 19" fill="none" stroke="${rgb(mul(bark, 0.74))}" stroke-width="${0.55 + randomTex() * 0.7}" stroke-linecap="round"/>`;
  }
  let veins = '';
  for (const y of [29, 49, 69, 89, 105]) for (const s of [-1, 1]) {
    veins += `<path d="M64 ${y} Q${64 + s * 12} ${y - 12} ${64 + s * 38} ${y - 18}"/>`;
  }
  sharedTextures = [
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${rgb(green)}"/>${leaves}</svg>`, 256, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(green)}"/><g fill="none" stroke="${rgb(mul(green, 1.10))}" stroke-width="1.6" stroke-linecap="round"><path d="M64 126 Q60 64 64 2"/>${veins}</g></svg>`, 128, 128),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(bark)}"/>${fissures}</svg>`, 128, 128),
  ];
  return sharedTextures;
}

function fitCatalog(row, from) {
  const parts = allParts().slice(from);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((n, k) => n / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] = n[k];
      }
    }
    p.box = bounds(p.positions);
  }
  const count = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`nat078 point budget: ${row.short}: ${count}`);
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(key => row.short.includes(`-${key}-`));
  if (!key) throw Error(`Unknown nat078 ash: ${row.short}`);
  const species = SPECIES[key];
  const form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rng = random(seedOf(`${key}/${row.short}/${form}`));
  const from = allParts().length;
  const phase = seedOf(key) / 4294967296 * TAU;
  const forkY = form === 2 ? 0.22 : 0.38;
  const lean = form === 2 ? [0.025, 0, -0.015] : [0.006, 0, 0.004];
  const fork = [lean[0], forkY, lean[2]];
  if (form === 2) {
    limb([[0, 0.006, 0], [0.002, 0.07, 0], [0.012, 0.17, -0.007], fork],
      [0.047, 0.028, 0.025, 0.024], 9);
  } else {
    limb([[0, 0.006, 0], [0.002, 0.07, 0], [0.004, 0.22, 0], fork,
      [lean[0] + 0.006, 0.65, lean[2] - 0.006]], [0.047, 0.028, 0.023, 0.020, 0.007], 9);
  }
  // Radial buttresses taper into the ground; there is no added ground mat.
  for (let i = 0; i < 6; i++) {
    const a = phase + i * TAU / 6 + (rng() - 0.5) * 0.24;
    const r = 0.076 + rng() * 0.015;
    limb([[Math.cos(a) * 0.014, 0.085, Math.sin(a) * 0.014],
      [Math.cos(a) * 0.048, 0.027, Math.sin(a) * 0.048],
      [Math.cos(a) * r, 0.003, Math.sin(a) * r]], [0.020, 0.013, 0.002], 5);
  }
  const leaders = form === 2
    ? [[-0.14, 0.57, 0.045], [0.13, 0.64, -0.06]]
    : [[-0.062, 0.62, 0.025], [0.072, 0.66, -0.02]];
  for (const end of leaders) limb([fork, mix(fork, end, 0.47), end], [form === 2 ? 0.023 : 0.016, 0.015, 0.007], 7);

  const count = species.lobes + (form === 1 ? 3 : form === 2 ? 1 : 0);
  const clusters = [];
  for (let i = 0; i < count; i++) {
    const upper = i >= count - 4;
    const ringCount = count - 4;
    const a = phase + (upper ? (i - ringCount) / 4 : i / ringCount) * TAU + (rng() - 0.5) * 0.28;
    const radius = upper ? 0.13 : (0.29 + rng() * 0.025) * species.spread;
    let x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    let y = (upper ? species.top : 0.68) + species.rise + (rng() - 0.5) * 0.055
      + Math.sin(a * 2 + phase) * species.stagger;
    if (form === 1) { x *= 1.12; z *= 1.12; y -= upper ? 0.025 : 0.015; }
    if (form === 2) { x += upper ? 0.05 : -0.018; y += Math.cos(a) * 0.060; }
    const clump = {
      center: [x, y, z],
      radii: [(0.145 + rng() * 0.030) * (form === 1 ? 1.08 : 1),
        (upper ? 0.15 : 0.145) * species.vertical * (0.92 + rng() * 0.15),
        0.145 + rng() * 0.032],
      phase: rng() * TAU,
    };
    clusters.push(clump);
    const leader = leaders[(Math.cos(a) > 0 ? 1 : 0)];
    const branchY = 0.44 + species.lift + (upper ? 0.045 : 0);
    const origin = mix(fork, leader, (branchY - forkY) / (leader[1] - forkY));
    const elbow = [x * 0.55, origin[1] + (y - origin[1]) * 0.25, z * 0.55];
    limb([origin, elbow, clump.center], [0.012 + rng() * 0.003, 0.008, 0.003], 6);
    canopy(clump.center, clump.radii, clump.phase, 1 + (i % 3));
    // Two offset leaf cushions scallop each main clump instead of introducing
    // sharp radial noise. Their silhouette stays substantial from both sides.
    const outward = [Math.cos(a), 0, Math.sin(a)];
    const across = [-Math.sin(a), 0, Math.cos(a)];
    const lowLobe = add(add(clump.center, mul(outward, 0.076)), add(mul(across, -0.042), [0, -0.025, 0]));
    const highLobe = add(add(clump.center, mul(outward, 0.048)), add(mul(across, 0.080), [0, 0.048, 0]));
    canopy(lowLobe, clump.radii.map(v => v * 0.67), clump.phase + 0.8, 1 + ((i + 1) % 3), true);
    canopy(highLobe, clump.radii.map(v => v * 0.58), clump.phase - 0.7, 1 + (i % 3), true);
  }

  // Compound sprays lie just above the crown surface, also facing the back.
  // They carry the species-specific broad, oval or narrow ash leaf silhouette.
  const sprayCount = 24;
  for (let i = 0; i < sprayCount; i++) {
    const c = clusters[i % clusters.length];
    const a = phase + i * 2.399963;
    const n = unit([Math.cos(a), 0.3 + rng() * 0.65, Math.sin(a)]);
    const at = add(c.center, n.map((v, k) => v * c.radii[k] * 1.19));
    const anchor = add(c.center, n.map((v, k) => v * c.radii[k] * 0.78));
    spray(at, n, (rng() - 0.5) * 1.8, 0.145 + rng() * 0.025, species, i % 3 === 0 ? 5 : 4, anchor);
  }
  fitCatalog(row, from);
  const green = species.hue;
  const color = (factor, g = green) => [...g.map(v => Math.min(1, v * factor)), 1];
  return {
    materials: [
      { name: `${key}-ash-bark`, texture: 2, color: [...species.bark, 1] },
      { name: `${key}-foliage`, texture: 0, color: color(1) },
      { name: `${key}-fresh-foliage`, texture: 0, color: color(1.07) },
      { name: `${key}-inner-foliage`, texture: 0, color: color(0.94) },
      { name: `${key}-compound-leaf`, texture: 1, color: color(1.08) },
      { name: `${key}-young-leaf`, texture: 1, color: color(1.14) },
      { name: `${key}-leaf-rachis`, texture: 1, color: color(0.72) },
    ],
    textures: await textures(),
    bake: { rays: 32, far: 0.14, strength: 0.22 },
  };
}
