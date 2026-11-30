import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const species = [
  { key: 'utricularia-vulgaris', form: 'branch', tint: [0.52, 0.76, 0.34], shoots: 5, leaves: 15, spread: 0.36, height: 0.94, width: 0.050, bladders: 0 },
  { key: 'utricularia-australis', form: 'branch', tint: [0.44, 0.72, 0.36], shoots: 6, leaves: 18, spread: 0.34, height: 0.92, width: 0.043, bladders: 0 },
  { key: 'utricularia-inflata', form: 'branch', tint: [0.62, 0.79, 0.37], shoots: 4, leaves: 12, spread: 0.29, height: 0.83, width: 0.057, bladders: 7 },
  { key: 'fontinalis-antipyretica', form: 'moss', tint: [0.39, 0.69, 0.31], shoots: 7, leaves: 17, spread: 0.40, height: 0.91, width: 0.052, bladders: 0 },
  { key: 'taxiphyllum-barbieri', form: 'moss', tint: [0.42, 0.72, 0.39], shoots: 8, leaves: 15, spread: 0.43, height: 0.88, width: 0.048, bladders: 0 },
  { key: 'microsorum-pteropus', form: 'lance', tint: [0.39, 0.72, 0.34], shoots: 7, leaves: 9, spread: 0.40, height: 0.93, width: 0.17, bladders: 0 },
  { key: 'anubias-barteri', form: 'oval', tint: [0.36, 0.67, 0.29], shoots: 7, leaves: 9, spread: 0.39, height: 0.84, width: 0.18, bladders: 0 },
  { key: 'anubias-afzelii', form: 'lance', tint: [0.45, 0.74, 0.31], shoots: 8, leaves: 10, spread: 0.42, height: 0.95, width: 0.14, bladders: 0 },
  { key: 'echinodorus-grisebachii', form: 'sword', tint: [0.43, 0.78, 0.31], shoots: 9, leaves: 11, spread: 0.44, height: 0.96, width: 0.13, bladders: 0 },
  { key: 'echinodorus-cordifolius', form: 'heart', tint: [0.47, 0.75, 0.29], shoots: 8, leaves: 10, spread: 0.43, height: 0.95, width: 0.19, bladders: 0 },
  { key: 'cryptocoryne-wendtii', form: 'ripple', tint: [0.48, 0.69, 0.34], shoots: 9, leaves: 12, spread: 0.41, height: 0.88, width: 0.12, bladders: 0 },
  { key: 'cryptocoryne-undulata', form: 'ripple', tint: [0.51, 0.65, 0.31], shoots: 8, leaves: 11, spread: 0.40, height: 0.91, width: 0.11, bladders: 0 },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

function rngFor(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rgbFromSage(tint, factor = 1) {
  return [0, 1, 2].map((i) => clamp(PALETTE.sage[i] * tint[i] * factor / 255, 0, 1));
}

function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function pushPart(material, positions, normals, uvs, indices) {
  if (!positions.length) return;
  allParts().push({ material, positions, normals, uvs, indices, box: boundsOf(positions) });
}

function addTube(points, radius, material, taper = 0.32, sides = 3) {
  const P = [], N = [], U = [], I = [];
  const segments = Math.max(4, (points.length - 1) * 2);
  const at = (t) => {
    const scaled = t * (points.length - 1), i = Math.min(points.length - 2, Math.floor(scaled)), f = scaled - i;
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    return [0, 1, 2].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * f + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * f * f + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * f * f * f));
  };
  for (let j = 0; j <= segments; j++) {
    const t = j / segments, center = at(t), tangent = unit(sub(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01))));
    const ref = Math.abs(tangent[1]) > 0.93 ? [1, 0, 0] : [0, 1, 0];
    const side = unit(cross(tangent, ref)), other = unit(cross(tangent, side));
    const r = radius * (1 - (1 - taper) * t);
    for (let k = 0; k <= sides; k++) {
      const a = (k % sides) * Math.PI * 2 / sides, normal = unit(add(mul(side, Math.cos(a)), mul(other, Math.sin(a))));
      P.push(...add(center, mul(normal, r))); N.push(...normal); U.push(k / sides, t);
      if (j < segments && k < sides) {
        const q = j * (sides + 1) + k;
        I.push(q, q + sides + 1, q + 1, q + 1, q + sides + 1, q + sides + 2);
      }
    }
  }
  pushPart(material, P, N, U, I);
}

function addLeaf(start, end, width, form, material, ridgeMaterial, wave = 0, rng = Math.random) {
  const direction = sub(end, start);
  let side = unit([-direction[2], 0, direction[0]]);
  if (Math.hypot(...side) < 0.1) side = [1, 0, 0];
  let normal = unit(cross(side, direction));
  if (normal[1] < 0) normal = mul(normal, -1);
  const along = 5, across = 3, P = [], N = [], U = [], I = [];
  const wavePhase = rng() * Math.PI * 2;
  const shape = (t) => {
    if (form === 'oval') return Math.pow(Math.sin(Math.PI * t), 0.72);
    if (form === 'heart') return Math.pow(Math.sin(Math.PI * t), 0.56) * (0.44 + 0.56 * t);
    if (form === 'strap') return Math.pow(Math.sin(Math.PI * t), 0.35) * (0.75 + 0.25 * t);
    if (form === 'ripple') return Math.pow(Math.sin(Math.PI * t), 0.62) * (0.72 + 0.28 * t);
    if (form === 'tiny') return Math.pow(Math.sin(Math.PI * t), 0.48) * (0.75 + 0.25 * t);
    return Math.pow(Math.sin(Math.PI * t), 0.72) * (0.78 + 0.22 * t);
  };
  const centerAt = (t) => {
    const bow = Math.sin(Math.PI * t) * 0.015;
    return add(add(start, mul(direction, t)), [0, bow, 0]);
  };
  const surf = (t, s, face) => {
    const waviness = form === 'ripple' ? Math.sin(t * Math.PI * 13 + wavePhase) * wave : 0;
    const half = width * shape(t) * 0.5 * (1 + waviness * Math.abs(s));
    const camber = 0.012 * Math.sin(Math.PI * t) * (1 - s * s);
    return add(add(centerAt(t), mul(side, s * half)), mul(normal, face * (camber + 0.006 * (1 - s * s))));
  };
  for (const face of [1, -1]) {
    const base = P.length / 3;
    for (let j = 0; j <= along; j++) for (let k = 0; k <= across; k++) {
      const t = j / along, s = (k / across) * 2 - 1, p = surf(t, s, face), n = face > 0 ? normal : mul(normal, -1);
      P.push(...p); N.push(...n); U.push(k / across, t);
    }
    for (let j = 0; j < along; j++) for (let k = 0; k < across; k++) {
      const q = base + j * (across + 1) + k;
      if (face > 0) I.push(q, q + 1, q + across + 2, q, q + across + 2, q + across + 1);
      else I.push(q, q + across + 2, q + 1, q, q + across + 1, q + across + 2);
    }
  }
  pushPart(material, P, N, U, I);
  const ribEnd = add(start, mul(direction, 0.94));
  addTube([start, centerAt(0.27), centerAt(0.58), ribEnd], Math.max(0.0021, width * 0.025), ridgeMaterial, 0.35);
}

function addBladder(center, radius, material) {
  const P = [], N = [], U = [], I = [], lat = 5, lon = 7;
  for (let y = 0; y <= lat; y++) {
    const v = y / lat, phi = v * Math.PI;
    for (let x = 0; x <= lon; x++) {
      const u = x / lon, theta = u * Math.PI * 2, n = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      P.push(center[0] + n[0] * radius * 0.78, center[1] + n[1] * radius, center[2] + n[2] * radius * 0.78);
      N.push(...unit([n[0] / 0.78, n[1], n[2] / 0.78])); U.push(u, v);
      if (y < lat && x < lon) {
        const q = y * (lon + 1) + x;
        I.push(q, q + lon + 1, q + 1, q + 1, q + lon + 1, q + lon + 2);
      }
    }
  }
  pushPart(material, P, N, U, I);
}

function makeBranchPlant(spec, wide, rng, mats) {
  const clusters = spec.shoots + (wide ? 2 : 0), leaves = spec.leaves + (wide ? 4 : 0);
  const stalkEnds = [];
  for (let i = 0; i < clusters; i++) {
    const a = (Math.PI * 2 * i / clusters) + (rng() - 0.5) * 0.75;
    const radial = spec.spread * (wide ? 1.18 : 0.88) * (0.42 + rng() * 0.55);
    const root = [Math.cos(a) * radial * 0.30, 0.035 + rng() * 0.035, Math.sin(a) * radial * 0.30];
    const topY = spec.height * (0.66 + rng() * 0.29);
    const top = [Math.cos(a) * radial, topY, Math.sin(a) * radial];
    const bend = [Math.cos(a + 0.7) * radial * 0.34, topY * 0.54, Math.sin(a + 0.7) * radial * 0.34];
    addTube([root, [root[0] * 0.55, topY * 0.28, root[2] * 0.55], bend, top], 0.010 + rng() * 0.003, mats.stem, 0.23);
    stalkEnds.push({ root, top, a, radial });
    const branchCount = spec.form === 'moss' ? 2 + (i % 2) : 1 + (i % 2);
    for (let b = 0; b < branchCount; b++) {
      const t = 0.27 + 0.56 * ((b + 1) / (branchCount + 1)), sign = b % 2 ? -1 : 1;
      const start = [root[0] * (1 - t) + top[0] * t, topY * t, root[2] * (1 - t) + top[2] * t];
      const ba = a + sign * (0.75 + rng() * 0.42), len = radial * (0.40 + rng() * 0.32);
      const end = [start[0] + Math.cos(ba) * len, start[1] + 0.10 + rng() * 0.12, start[2] + Math.sin(ba) * len];
      const mid = add(start, mul(sub(end, start), 0.54)); mid[1] += 0.035;
      addTube([start, mid, end], 0.0068, mats.stem, 0.18);
    }
  }

  for (let i = 0; i < leaves; i++) {
    const shoot = stalkEnds[i % stalkEnds.length], t = 0.19 + 0.72 * ((i / leaves + rng() * 0.12) % 1), sign = i % 2 ? -1 : 1;
    const start = add(shoot.root, mul(sub(shoot.top, shoot.root), t));
    const a = shoot.a + sign * (0.52 + rng() * 0.72), length = spec.form === 'moss' ? 0.14 + rng() * 0.10 : 0.18 + rng() * 0.20;
    const end = [start[0] + Math.cos(a) * length, start[1] + 0.035 + rng() * 0.09, start[2] + Math.sin(a) * length];
    const form = spec.form === 'moss' ? 'tiny' : 'lance';
    addLeaf(start, end, spec.width * (spec.form === 'moss' ? 0.68 : 0.82) * (0.75 + rng() * 0.42), form, i % 4 === 0 ? mats.young : mats.leaf, mats.rib, 0.006, rng);
  }

  if (spec.bladder > 0) {
    for (let i = 0; i < spec.bladder; i++) {
      const shoot = stalkEnds[i % stalkEnds.length], t = 0.28 + rng() * 0.59;
      const c = add(shoot.root, mul(sub(shoot.top, shoot.root), t));
      const off = (rng() - 0.5) * 0.10;
      addBladder([c[0] + off, c[1] + (rng() - 0.5) * 0.045, c[2] - off], 0.048 + rng() * 0.014, mats.bladder);
    }
  }
}

function makeRosette(spec, wide, rng, mats) {
  const count = spec.leaves + (wide ? 2 : 0), rootCount = spec.shoots + (wide ? 1 : 0);
  const roots = [];
  for (let i = 0; i < rootCount; i++) {
    const a = (i / rootCount) * Math.PI * 2 + (rng() - 0.5) * 0.52;
    const r = 0.035 + rng() * 0.055;
    const root = [Math.cos(a) * r, 0.025 + rng() * 0.025, Math.sin(a) * r];
    const stemEnd = [Math.cos(a) * (0.12 + rng() * 0.08), 0.24 + rng() * 0.12, Math.sin(a) * (0.12 + rng() * 0.08)];
    addTube([root, [root[0] * 0.6, 0.10, root[2] * 0.6], stemEnd], 0.011, mats.stem, 0.44);
    roots.push({ a, root, stemEnd });
  }
  for (let i = 0; i < count; i++) {
    const group = roots[i % roots.length], fraction = i / count;
    const a = group.a + fraction * Math.PI * 2 + (rng() - 0.5) * 0.62;
    const length = spec.spread * (wide ? 1.2 : 0.98) * (0.60 + rng() * 0.38);
    const rise = spec.height * (0.45 + rng() * 0.48);
    const start = [group.root[0] * 0.3, 0.12 + rng() * 0.16, group.root[2] * 0.3];
    let end = [Math.cos(a) * length, rise, Math.sin(a) * length];
    if (spec.form === 'lance' || spec.form === 'sword' || spec.form === 'heart') {
      end[0] *= spec.form === 'sword' ? 0.86 : 0.93;
      end[2] *= spec.form === 'sword' ? 0.86 : 0.92;
    }
    const shape = spec.form === 'oval' ? 'oval' : spec.form === 'heart' ? 'heart' : spec.form === 'sword' ? 'strap' : spec.form === 'ripple' ? 'ripple' : 'lance';
    const wf = spec.width * (0.78 + rng() * 0.40) * (wide ? 1.06 : 1);
    addLeaf(start, end, wf, shape, i % 4 === 0 ? mats.young : mats.leaf, mats.rib, spec.form === 'ripple' ? 0.055 : 0.012, rng);
  }
}

function fitToCatalog(row) {
  const parts = allParts();
  const all = parts.flatMap((p) => p.positions);
  const bounds = boundsOf(all), span = bounds.max.map((v, i) => v - bounds.min[i]);
  const dims = [row.w, row.h, row.d], targetMin = [-row.w / 2, 0, -row.d / 2], targetMax = [row.w / 2, row.h, row.d / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      const f = (part.positions[i + k] - bounds.min[k]) / (span[k] || 1);
      part.positions[i + k] = targetMin[k] + f * (targetMax[k] - targetMin[k]);
      part.normals[i + k] /= dims[k];
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = unit(part.normals.slice(i, i + 3));
      part.normals.splice(i, 3, ...n);
    }
    part.box = boundsOf(part.positions);
  }
}

let leafTexturePromise;
function getLeafTexture() {
  leafTexturePromise ??= texture(128, (u, v) => {
    const wave = Math.sin(2 * Math.PI * (u * 31 + v * 2.4));
    const veins = Math.exp(-Math.abs(u - 0.5) * 115) * 0.09;
    const lateralU = 0.5 + (u < 0.5 ? -1 : 1) * ((v * 7) % 1) * 0.34;
    const sideVein = Math.exp(-Math.abs(u - lateralU) * 105) * (Math.sin(v * Math.PI * 14) > 0.93 ? 0.07 : 0);
    const k = 238 + wave * 2 - (veins + sideVein) * 170;
    return [k * 0.96, k, k * 0.90];
  }, { quality: 88 });
  return leafTexturePromise;
}

export default async function make(row) {
  const key = row.short.replace(/-\d{3}-v1$/, '');
  const spec = species.find((s) => key.includes(s.key));
  if (!spec) throw new Error(`nat022 has no species entry for ${row.short}`);
  const wide = /넓게|002/.test(`${row.name} ${row.short}`);
  const seed = rngFor(`${spec.key}:${wide ? 'wide' : 'basic'}`), rng = seed;
  const base = rgbFromSage(spec.tint);
  const materials = [
    { name: 'soft botanical leaf', color: base, texture: 0 },
    { name: 'sunlit new leaf', color: rgbFromSage(spec.tint, 1.20), texture: 0 },
    { name: 'leaf midrib and stems', color: rgbFromSage(spec.tint, 0.87) },
    { name: 'inflated bladder', color: rgbFromSage(spec.tint, 1.22) },
  ];
  const mats = { leaf: 0, young: 1, rib: 2, stem: 2, bladder: 3 };
  const textures = [await getLeafTexture()];
  if (spec.form === 'branch' || spec.form === 'moss') makeBranchPlant(spec, wide, rng, mats);
  else makeRosette(spec, wide, rng, mats);
  fitToCatalog(row);
  return { materials, textures, bake: { far: Math.max(0.12, Math.min(0.34, row.h * 0.8)), strength: 0.42 } };
}
