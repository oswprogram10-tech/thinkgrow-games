// Six palms: curved coconut, Canary date, tall fan, windmill, royal, and dwarf clump.
// All leaf outlines are closed opaque geometry. Three small images are shared by
// every species; color, phyllotaxy, blade proportions and bark differ by species.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const rgba = (c) => [...c.map((v) => v / 255), 1];
const BARK = 0, LEAF = 1, FRESH = 2, SHADE = 3, RIB = 4, FIBER = 5, FRUIT = 6;

const SPECIES = [
  { word: '코코넛', key: 'cocos-nucifera', feather: true, tint: [0.64, 0.98, 0.48], trunk: 0.047, bark: [0.84, 0.80, 0.69], crown: 0.83, bend: 0.075, outer: 10, upper: 4, pairs: 9, pinna: 0.28, width: 0.044, rise: 0.14, droop: 0.105 },
  { word: '대추', key: 'phoenix-canariensis', feather: true, tint: [0.71, 0.94, 0.42], trunk: 0.108, bark: [0.79, 0.72, 0.62], crown: 0.76, bend: 0.009, outer: 10, upper: 5, pairs: 9, pinna: 0.24, width: 0.032, rise: 0.19, droop: 0.068 },
  { word: '키 큰', key: 'washingtonia-robusta', tint: [0.53, 0.94, 0.59], trunk: 0.045, bark: [0.86, 0.82, 0.73], crown: 0.82, bend: 0.006, outer: 9, upper: 4, fan: 0.59, lobes: 8, spread: 1.02, petiole: 0.39 },
  { word: '털줄기', key: 'trachycarpus-fortunei', tint: [0.45, 0.85, 0.41], trunk: 0.083, bark: [0.85, 0.77, 0.66], crown: 0.73, bend: 0.013, outer: 8, upper: 4, fan: 0.65, lobes: 7, spread: 1.16, petiole: 0.39, hairy: true },
  { word: '왕야자', key: 'roystonea-regia', feather: true, tint: [0.43, 0.99, 0.47], trunk: 0.065, bark: [0.99, 1.00, 0.99], crown: 0.84, bend: 0.004, outer: 10, upper: 4, pairs: 9, pinna: 0.30, width: 0.039, rise: 0.115, droop: 0.10, shaft: true },
  { word: '난쟁이', key: 'chamaerops-humilis', tint: [0.72, 0.98, 0.46], trunk: 0.071, bark: [0.85, 0.75, 0.61], crown: 0.70, bend: 0.025, outer: 6, upper: 3, fan: 0.66, lobes: 6, spread: 1.10, petiole: 0.34, clump: true },
];

function random(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ h >>> 15, 1 | h);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

let sharedTextures;
async function images() {
  if (!sharedTextures) sharedTextures = Promise.all([
    // Full, opaque leaf surface: folded midrib, fine veins and soft mottling.
    texture(256, (u, v) => {
      const local = u < 0.5 ? u * 2 : (u - 0.5) * 2;
      const x = Math.abs(local - 0.5);
      const radial = Math.atan2((local - 0.5) * 1.45, v + 0.12);
      const vein = u < 0.5
        ? Math.pow(Math.max(0, Math.cos((v - x * 0.77) * TAU * 17)), 24)
        : Math.pow(Math.max(0, Math.cos(radial * 24)), 34);
      const rib = u < 0.5 ? Math.exp(-x * x * 3900) : 0;
      const fold = u < 0.5 ? 0.96 + 0.04 * Math.cos(local * TAU * 2) : 0.97 + 0.025 * Math.cos(radial * 24);
      const k = fold + rib * 0.075 - vein * 0.075 + (fbm(local, v, 8, 116) - 0.5) * 0.045;
      return mul(PALETTE.sage, k);
    }),
    // Sandy palm bark, shallow horizontal leaf scars and fine vertical fibers.
    texture(128, (u, v) => {
      const ring = ((v * 3 + Math.sin(u * TAU * 2) * 0.018) % 1 + 1) % 1;
      const seam = ring < 0.045 ? (u < 0.5 ? 0.78 : 0.94) : ring < 0.10 ? (u < 0.5 ? 0.92 : 0.985) : 1;
      const fiber = Math.pow(Math.max(0, Math.sin(u * TAU * 41 + Math.sin(v * TAU * 2))), 16);
      return mul(WOODS.oak.base, seam - fiber * (u < 0.5 ? 0.035 : 0.012) + (fbm(u, v, 8, 359) - 0.5) * (u < 0.5 ? 0.065 : 0.035));
    }),
    // Crossed rough fibers: windmill bark, old leaf sheaths, and coconut husks.
    texture(128, (u, v) => {
      const a = Math.pow(Math.abs(Math.sin((u * 23 + v * 5) * TAU)), 12);
      const b = Math.pow(Math.abs(Math.sin((u * 19 - v * 7) * TAU)), 20);
      const k = 0.85 + a * 0.16 - b * 0.15 + (noise(u, v, 48, 361) - 0.5) * 0.09;
      return mul(mix(WOODS.walnut.base, WOODS.oak.base, 0.28), k);
    }),
  ]);
  return sharedTextures;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map((j) => positions.slice(j * 3, j * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const j of ids) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A continuous low-segment tube with capped ends, smooth radial normals and a
// stable horizontal first ring, so every trunk really meets the floor at y=0.
function tube(material, path, radii, seg = 7, repeat = 0.75) {
  const P = [], U = [], I = [];
  let distance = 0;
  for (let s = 0; s < path.length; s++) {
    if (s) distance += Math.hypot(...sub(path[s], path[s - 1]));
    const tangent = s === 0 && path[0][1] === 0 ? [0, 1, 0] : unit(sub(path[Math.min(s + 1, path.length - 1)], path[Math.max(s - 1, 0)]));
    const side = unit(cross(tangent, Math.abs(tangent[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0]));
    const other = cross(tangent, side);
    for (let j = 0; j <= seg; j++) {
      const a = j / seg * TAU;
      P.push(...add(path[s], add(mul(side, Math.cos(a) * radii[s]), mul(other, Math.sin(a) * radii[s]))));
      U.push(j / seg, distance / repeat);
    }
  }
  for (let s = 0; s < path.length - 1; s++) for (let j = 0; j < seg; j++) {
    const a = s * (seg + 1) + j, b = a + 1, d = a + seg + 1, c = d + 1;
    I.push(a, b, c, a, c, d);
  }
  for (const s of [0, path.length - 1]) {
    const cap = P.length / 3; P.push(...path[s]); U.push(0.5, 0.5);
    for (let j = 0; j < seg; j++) {
      const a = s * (seg + 1) + j;
      I.push(...(s ? [cap, a, a + 1] : [cap, a + 1, a]));
    }
  }
  const part = mesh(material, P, U, I);
  for (let s = 0; s < path.length; s++) {
    const a = s * (seg + 1), b = a + seg;
    const n = unit(add(part.normals.slice(a * 3, a * 3 + 3), part.normals.slice(b * 3, b * 3 + 3)));
    for (const j of [a, b]) for (let k = 0; k < 3; k++) part.normals[j * 3 + k] = n[k];
  }
  return part;
}

// Fourteen vertices make a softly bowed, solid lanceolate leaflet. Tapered ends
// and three broad shoulders read as ribbons at distance, with a folded midrib.
function blade(material, a, b, width, bow = 0, thickness = 0.008, normalHint = null) {
  const axis = unit(sub(b, a));
  const side = unit(cross(axis, normalHint || (Math.abs(axis[1]) > 0.93 ? [0, 0, 1] : [0, 1, 0])));
  const up = unit(cross(side, axis));
  const P = [...a], U = [0.5, 0], I = [];
  for (const t of [0.18, 0.50, 0.80]) {
    const c = mix(a, b, t); c[1] += Math.sin(t * Math.PI) * bow;
    const r = Math.pow(Math.sin(t * Math.PI), 0.56);
    for (let j = 0; j < 4; j++) {
      const q = j / 4 * TAU;
      P.push(...add(c, add(mul(side, Math.cos(q) * width * r), mul(up, Math.sin(q) * thickness * r))));
      U.push(0.5 + Math.cos(q) * 0.49, t);
    }
  }
  const end = P.length / 3; P.push(...b); U.push(0.5, 1);
  for (let j = 0; j < 4; j++) {
    I.push(0, 1 + j, 1 + (j + 1) % 4);
    for (let s = 0; s < 2; s++) {
      const a = 1 + s * 4 + j, b = 1 + s * 4 + (j + 1) % 4;
      I.push(a, b + 4, b, a, a + 4, b + 4);
    }
    I.push(end, 9 + (j + 1) % 4, 9 + j);
  }
  const part = mesh(material, P, U, I);
  for (let i = 0; i < U.length; i += 2) U[i] *= 0.5;
  return part;
}

function oval(material, center, radii, seg = 7, rings = 4) {
  const P = [], U = [], I = [];
  for (let s = 0; s <= rings; s++) for (let j = 0; j <= seg; j++) {
    const t = s / rings * Math.PI, a = j / seg * TAU;
    P.push(center[0] + Math.cos(a) * Math.sin(t) * radii[0], center[1] + Math.cos(t) * radii[1], center[2] + Math.sin(a) * Math.sin(t) * radii[2]);
    U.push(j / seg, s / rings);
  }
  for (let s = 0; s < rings; s++) for (let j = 0; j < seg; j++) {
    const a = s * (seg + 1) + j;
    I.push(a, a + 1, a + seg + 2, a, a + seg + 2, a + seg + 1);
  }
  const part = mesh(material, P, U, I);
  for (let j = 0; j <= seg; j++) for (const s of [0, rings]) {
    const k = (s * (seg + 1) + j) * 3;
    part.normals[k] = 0; part.normals[k + 1] = s ? -1 : 1; part.normals[k + 2] = 0;
  }
  return part;
}

// A closed, pleated palmate leaf with deep geometric notches. A crown of three
// vertices rounds each finger tip while keeping the silhouette inexpensive.
function fan(material, base, angle, pitch, radius, look) {
  const side = [-Math.sin(angle), 0, Math.cos(angle)];
  const forward = [Math.cos(angle) * Math.cos(pitch), Math.sin(pitch), Math.sin(angle) * Math.cos(pitch)];
  const normal = unit(cross(side, forward));
  const steps = look.lobes * 4, across = steps + 1, P = [], U = [], I = [];
  const sections = [0.28, 0.61, 1];
  const curl = look.key === 'washingtonia-robusta' ? 0.22 : look.hairy ? 0.13 : 0.16;
  for (const face of [1, -1]) {
    P.push(...add(base, mul(normal, face * radius * 0.008))); U.push(0.75, 0);
    for (const t of sections) for (let j = 0; j <= steps; j++) {
      const theta = -look.spread + 2 * look.spread * j / steps;
      const notch = [0.65, 0.965, 1, 0.965][j % 4];
      const r = radius * t * (1 - (1 - notch) * Math.pow(t, 3));
      const fold = (0.037 * Math.cos(j / 4 * TAU) + 0.032 * Math.sin(t * Math.PI) - curl * Math.pow(t, 2)) * r + face * radius * 0.009;
      const c = add(base, add(mul(forward, Math.cos(theta) * r), add(mul(side, Math.sin(theta) * r), mul(normal, fold))));
      P.push(...c); U.push(0.75 + Math.sin(theta) * t * 0.235, t);
    }
  }
  const stride = 1 + sections.length * across;
  function tri(face, a, b, c) { I.push(...(face > 0 ? [a, c, b] : [a, b, c])); }
  for (let face = 0; face < 2; face++) {
    const off = face * stride, sign = face ? -1 : 1;
    for (let j = 0; j < steps; j++) tri(sign, off, off + 1 + j, off + 2 + j);
    for (let s = 0; s < sections.length - 1; s++) for (let j = 0; j < steps; j++) {
      const a = off + 1 + s * across + j, b = a + 1, d = a + across, c = d + 1;
      tri(sign, a, d, c); tri(sign, a, c, b);
    }
  }
  const rim = [0];
  for (let s = 0; s < sections.length; s++) rim.push(1 + s * across);
  for (let j = 1; j <= steps; j++) rim.push(1 + (sections.length - 1) * across + j);
  for (let s = sections.length - 2; s >= 0; s--) rim.push(1 + s * across + steps);
  for (let j = 0; j < rim.length; j++) {
    const a = rim[j], b = rim[(j + 1) % rim.length];
    I.push(a, b, b + stride, a, b + stride, a + stride);
  }
  const part = mesh(material, P, U, I);
  const spineStart = add(base, mul(normal, radius * 0.019));
  const spineEnd = add(base, add(mul(forward, radius * 0.56), mul(normal, radius * (0.037 * Math.cos(look.lobes * Math.PI) * 0.56 + 0.049 - curl * 0.56 ** 3))));
  blade(RIB, spineStart, spineEnd, radius * 0.007, radius * 0.002, radius * 0.0025, normal);
  return part;
}

function fit(parts, row) {
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const size = [row.w, row.h, row.d];
  const scale = size.map((v, k) => v / (max[k] - min[k]));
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
}

export default async function make(row) {
  const index = Number(row.short.match(/palm-(\d+)-/)?.[1]) - 1;
  const look = SPECIES.find((s) => row.name.includes(s.word)) || SPECIES[index];
  if (!look) throw new Error(`nat116: unknown palm ${row.name} (${row.short})`);
  const rand = random(`nat116:${look.key}`), phase = rand() * TAU;
  const first = allParts().length, H = row.h, R = row.w / 2;
  const green = mul(PALETTE.sage, look.tint);
  const fruitColor = look.key === 'phoenix-canariensis' ? mix(PALETTE.brass, PALETTE.clay, 0.42) : mul(mix(PALETTE.sage, PALETTE.brass, 0.34), [0.77, 0.81, 0.51]);
  const materials = [
    { name: `${look.key}: rounded ring-scarred trunk`, texture: 1, color: [...look.bark, 1] },
    { name: `${look.key}: living green leaf blades`, texture: 0, color: rgba(green) },
    { name: `${look.key}: fresh warm green fronds`, texture: 0, color: rgba(mul(green, [1.11, 1.06, 0.96])) },
    { name: `${look.key}: older shaded green fronds`, texture: 0, color: rgba(mul(green, [0.88, 0.91, 0.85])) },
    { name: 'Green petioles, midribs and folded leaf spears', texture: 0, color: rgba(mix(green, PALETTE.brass, 0.19)) },
    { name: 'Warm fibrous leaf bases and old leaf skirts', texture: 2 },
    { name: look.key === 'phoenix-canariensis' ? 'Small golden date fruits' : 'Green-gold coconut husks', texture: look.key === 'phoenix-canariensis' ? 1 : 0, color: rgba(fruitColor) },
  ];

  const stems = look.clump ? [
    { x: -R * 0.34, z: -R * 0.08, height: H * 0.88, radius: R * 0.49, turn: 0.2 },
    { x: R * 0.30, z: R * 0.06, height: H, radius: R * 0.53, turn: 1.9 },
    { x: -R * 0.01, z: R * 0.20, height: H * 0.77, radius: R * 0.45, turn: 3.6 },
  ] : [{ x: 0, z: 0, height: H, radius: R, turn: phase }];

  for (const [stemIndex, stem] of stems.entries()) {
    const h = stem.height, radius = stem.radius, trunkRadius = radius * (look.clump ? 0.105 : look.trunk);
    const crownY = h * look.crown, trunkTop = look.shaft ? h * 0.69 : crownY;
    const trunkAt = (t) => [stem.x + h * look.bend * t * t, trunkTop * t, stem.z + Math.sin(t * Math.PI) * h * (look.clump ? 0.012 : 0.004)];
    const scars = look.clump ? 8 : look.shaft ? 10 : 13, path = [], radii = [];
    const sections = [0, 0.025, 0.07];
    for (let j = 1; j < scars; j++) sections.push(j / scars - 0.007, j / scars, j / scars + 0.009);
    sections.push(0.98, 1);
    for (const t of sections) {
      path.push(trunkAt(t));
      const ring = Math.abs(t * scars - Math.round(t * scars)) < 0.001 ? (look.shaft ? 1.010 : 1.045) : 1;
      const swelling = look.shaft ? 1 + Math.sin(t * Math.PI) * 0.11 : 1 - t * 0.19;
      radii.push(trunkRadius * swelling * (t < 0.07 ? 1.30 - t / 0.07 * 0.30 : ring));
    }
    const trunk = tube(look.hairy ? FIBER : BARK, path, radii, look.clump ? 7 : 9, h * 0.20);
    if (!look.hairy) for (let i = 0; i < trunk.uvs.length; i += 2) trunk.uvs[i] = trunk.uvs[i] * 0.48 + (look.shaft ? 0.51 : 0);
    const crown = [trunkAt(1)[0], crownY, trunkAt(1)[2]];

    if (look.shaft) {
      const shaftBottom = trunkAt(1), shaftTop = [...crown];
      tube(RIB, [shaftBottom, mix(shaftBottom, shaftTop, 0.12), mix(shaftBottom, shaftTop, 0.78), shaftTop], [trunkRadius * 1.07, trunkRadius * 1.03, trunkRadius * 0.85, trunkRadius * 0.69], 10, h * 0.18);
    }

    // Attached leaf-base diamonds distinguish the stout date trunk. Windmill
    // fibers are distributed along its stem rather than forming a separate lump.
    if (look.key === 'phoenix-canariensis') for (let j = 0; j < 24; j++) {
      const t = 0.14 + Math.floor(j / 6) * 0.20, a = j / 6 * TAU + Math.floor(j / 6) * 0.50;
      const c = trunkAt(t), radial = [Math.cos(a), 0, Math.sin(a)];
      const p = add(c, mul(radial, trunkRadius * 0.98));
      blade(BARK, add(p, [0, -h * 0.024, 0]), add(p, [radial[0] * trunkRadius * 0.10, h * 0.026, radial[2] * trunkRadius * 0.10]), trunkRadius * 0.39, trunkRadius * 0.04, trunkRadius * 0.055, radial);
    }
    if (look.hairy) for (let j = 0; j < 24; j++) {
      const t = 0.20 + rand() * 0.75, a = phase + j * 2.399963, c = trunkAt(t);
      const radial = [Math.cos(a), 0, Math.sin(a)];
      const p = add(c, mul(radial, trunkRadius * (1.02 - t * 0.17)));
      blade(FIBER, p, add(p, [radial[0] * trunkRadius * 0.35, -h * (0.045 + rand() * 0.025), radial[2] * trunkRadius * 0.35]), trunkRadius * 0.17, -h * 0.008, trunkRadius * 0.045);
    }

    if (look.feather) {
      for (let tier = 0; tier < 2; tier++) {
        const count = tier ? look.upper : look.outer;
        for (let j = 0; j < count; j++) {
          const angle = stem.turn + j / count * TAU + tier * 0.73 + (rand() - 0.5) * 0.14;
          const forward = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
          const length = radius * (tier ? 0.66 : 0.98) * (0.93 + rand() * 0.13);
          const rise = h * look.rise * (tier ? 1.12 : 0.79 + rand() * 0.17);
          const drop = h * look.droop * (tier ? 0.18 : 0.87 + rand() * 0.25);
          const origin = add(crown, [0, tier * h * 0.014 - (j % 3) * h * 0.004, 0]);
          const at = (t) => {
            const p = add(origin, add(mul(forward, length * t), mul(side, Math.sin(t * Math.PI) * length * 0.025)));
            p[1] += Math.sin(t * Math.PI) * rise - drop * t * t;
            return p;
          };
          const midrib = Array.from({ length: 7 }, (_, k) => at(k / 6));
          tube(RIB, midrib, midrib.map((_, k) => radius * (0.014 - k / 6 * 0.011)), 5, 0.70);
          const mat = tier ? FRESH : j % 6 === 2 ? SHADE : LEAF;
          for (let k = 0; k < look.pairs; k++) for (const sign of [-1, 1]) {
            const t = 0.14 + k / (look.pairs - 1) * 0.77 + (sign > 0 ? 0.015 : 0);
            const p = at(t);
            const leafLength = length * look.pinna * Math.pow(Math.sin(t * Math.PI), 0.64) * (0.91 + rand() * 0.18);
            const tip = add(p, add(mul(side, sign * leafLength), mul(forward, leafLength * (look.shaft ? 0.55 : 0.40))));
            tip[1] -= leafLength * (look.shaft ? 0.42 : 0.30) + drop * 0.07;
            blade(k % 6 === 2 ? FRESH : mat, p, tip, length * look.width * (0.60 + 0.40 * Math.sin(t * Math.PI)), leafLength * 0.10, Math.max(0.004, radius * 0.003));
          }
          // A short terminal blade hides the spine's needle-like ending.
          blade(mat, at(0.88), at(1.035), length * 0.023, length * 0.018, radius * 0.003);
        }
      }
    } else {
      for (let tier = 0; tier < 2; tier++) {
        const count = tier ? look.upper : look.outer;
        for (let j = 0; j < count; j++) {
          const angle = stem.turn + j / count * TAU + tier * 0.88 + stemIndex * 0.47 + (rand() - 0.5) * 0.22;
          const pitch = tier ? 0.28 + rand() * 0.58 : -0.40 + rand() * 0.94;
          const leafRadius = radius * look.fan * (tier ? 0.85 + rand() * 0.13 : 0.86 + rand() * 0.19);
          const origin = add(crown, [0, (tier ? 0.004 : -0.008 - rand() * 0.018) * h, 0]);
          const distance = radius * look.petiole * (tier ? 0.85 : 0.86 + rand() * 0.17);
          const end = add(origin, [Math.cos(angle) * distance * Math.cos(pitch), distance * Math.sin(pitch), Math.sin(angle) * distance * Math.cos(pitch)]);
          const elbow = mix(origin, end, 0.53); elbow[1] += radius * 0.025;
          tube(RIB, [origin, elbow, end], [radius * 0.018, radius * 0.013, radius * 0.007], 5, 0.60);
          fan(tier ? FRESH : j % 5 === 2 ? SHADE : LEAF, end, angle, pitch, leafRadius, look);
        }
      }
      if (!look.clump) for (let j = 0; j < (look.hairy ? 6 : 7); j++) {
        const angle = phase + j / 7 * TAU, outward = [Math.cos(angle), 0, Math.sin(angle)];
        const p = add(crown, mul(outward, trunkRadius * 0.65)); p[1] -= h * 0.01;
        const end = add(p, mul(outward, radius * 0.16)); end[1] -= h * (look.hairy ? 0.07 : 0.09);
        blade(FIBER, p, end, radius * 0.055, radius * 0.045, radius * 0.009);
      }
    }

    // Overlapping sheaths at the crown join leaves to the trunk; a few upright
    // rolled spears provide new growth, not a bare point above the canopy.
    for (let j = 0; j < (look.clump ? 5 : 8); j++) {
      const a = stem.turn + j / 8 * TAU;
      const p = add(crown, [Math.cos(a) * trunkRadius * 0.70, -h * 0.045, Math.sin(a) * trunkRadius * 0.70]);
      const q = add(crown, [Math.cos(a) * trunkRadius * 1.18, h * 0.014, Math.sin(a) * trunkRadius * 1.18]);
      blade(look.shaft ? RIB : FIBER, p, q, trunkRadius * 0.36, trunkRadius * 0.15, trunkRadius * 0.12);
    }
    for (let j = 0; j < 2; j++) {
      const a = stem.turn + j * 2.4, end = add(crown, [Math.cos(a) * radius * 0.09, h * (look.clump ? 0.10 : 0.12), Math.sin(a) * radius * 0.09]);
      blade(FRESH, crown, end, radius * 0.022, radius * 0.018, radius * 0.006);
    }

    if (look.key === 'cocos-nucifera') for (let j = 0; j < 3; j++) {
      const a = phase + 0.5 + j * 1.8;
      const c = add(crown, [Math.cos(a) * radius * 0.10, -h * 0.040 - (j % 2) * h * 0.012, Math.sin(a) * radius * 0.10]);
      tube(RIB, [crown, add(c, [0, h * 0.016, 0])], [radius * 0.009, radius * 0.006], 4);
      oval(FRUIT, c, [radius * 0.065, h * 0.029, radius * 0.061]);
    }
    if (look.key === 'phoenix-canariensis') for (let cluster = 0; cluster < 2; cluster++) {
      const a = phase + cluster * 2.8, radial = [Math.cos(a), 0, Math.sin(a)];
      const top = add(crown, mul(radial, radius * 0.12));
      const bottom = add(top, mul(radial, radius * 0.035)); bottom[1] -= h * 0.095;
      tube(FIBER, [top, mix(top, bottom, 0.5), bottom], [radius * 0.009, radius * 0.007, radius * 0.003], 4);
      for (let j = 0; j < 5; j++) {
        const c = mix(top, bottom, 0.30 + j * 0.13);
        c[0] += Math.sin(j * 2.4) * radius * 0.026; c[2] += Math.cos(j * 2.4) * radius * 0.026;
        oval(FRUIT, c, [radius * 0.020, h * 0.013, radius * 0.020], 5, 3);
      }
    }
  }

  const made = allParts().slice(first);
  fit(made, row);
  const points = made.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`nat116: ${row.short} has ${points} points (limit 6000)`);
  return { materials, textures: await images(), bake: { rays: 24, far: Math.min(row.w, row.d) * 0.055, strength: 0.26 } };
}
