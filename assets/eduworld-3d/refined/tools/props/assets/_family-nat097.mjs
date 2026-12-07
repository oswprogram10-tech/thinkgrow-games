// Five spruces, each in its young and branch-expanded catalog form.
// Opaque, sculpted needle fans retain the originals' open, whorled habit.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, s) => a.map(v => v * s);
const multiply = (a, b) => a.map((v, i) => v * b[i] / 255);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map(v => v * s);
const dot = (a, b) => a.reduce((v, x, i) => v + x * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => scale(a, 1 / (Math.hypot(...a) || 1));
const fract = x => x - Math.floor(x);

// Botanical greens are multiply blends of the shared pastel palette. No
// white overlay: even young shoots keep the needle colour of their species.
const green = shade(mix(PALETTE.mint, PALETTE.sage, 0.53), 0.99);
const cool = shade(mix(PALETTE.mint, PALETTE.teal, 0.50), 1.01);
const SPECIES = [
  { key: 'jezoensis', colour: shade(mix(green, cool, 0.20), 0.94), branches: 5, bottom: 0.43, width: 0.65, thick: 0.36, length: 0.85, drop: 0.015, lift: 0.07, power: 0.78, phase: 0.17 },
  { key: 'koraiensis', colour: shade(mix(green, multiply(PALETTE.sage, PALETTE.sage), 0.43), 0.97), branches: 6, bottom: 0.43, width: 0.62, thick: 0.44, length: 0.78, drop: 0.005, lift: 0.10, power: 0.91, phase: 0.72 },
  { key: 'abies', colour: shade(mix(green, cool, 0.35), 0.91), branches: 5, bottom: 0.34, width: 0.55, thick: 0.39, length: 0.90, drop: 0.18, lift: -0.07, power: 0.69, phase: 1.34 },
  { key: 'pungens', colour: shade(mix(PALETTE.sky, PALETTE.teal, 0.38), 0.99), branches: 6, bottom: 0.32, width: 0.66, thick: 0.46, length: 0.78, drop: 0.005, lift: 0.055, power: 0.93, phase: 0.39 },
  { key: 'sitchensis', colour: shade(mix(green, cool, 0.68), 1.00), branches: 5, bottom: 0.62, width: 0.55, thick: 0.35, length: 0.94, drop: 0.04, lift: 0.035, power: 0.70, phase: 2.08 },
];

function seeded(text) {
  let state = 2166136261;
  for (const c of text) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => {
    state += 0x6d2b79f5;
    let x = Math.imul(state ^ state >>> 15, 1 | state);
    x ^= x + Math.imul(x ^ x >>> 7, 61 | x);
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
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

function part(material, positions, normals, uvs, indices) {
  // Orient each triangle against its analytic outward normals, including caps.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const face = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    if (dot(face, add(add(normals.slice(a, a + 3), normals.slice(b, b + 3)), normals.slice(c, c + 3))) < 0) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

function tube(material, path, radii, sides = 7) {
  const P = [], N = [], U = [], I = [];
  let distance = 0;
  for (let i = 0; i < path.length; i++) {
    if (i) distance += Math.hypot(...sub(path[i], path[i - 1]));
    const tangent = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const right = norm(cross(Math.abs(tangent[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], tangent));
    const up = cross(tangent, right);
    for (let j = 0; j <= sides; j++) {
      const a = TAU * j / sides, n = add(scale(right, Math.cos(a)), scale(up, Math.sin(a)));
      P.push(...add(path[i], scale(n, radii[i]))); N.push(...n);
      U.push(j / sides, distance * 1.8);
      if (i && j < sides) {
        const a = (i - 1) * (sides + 1) + j, b = a + sides + 1;
        I.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  for (const end of [0, path.length - 1]) {
    const n = norm(sub(path[end], path[end ? end - 1 : 1]));
    const pole = P.length / 3; P.push(...path[end]); N.push(...n); U.push(0.5, 0.5);
    for (let j = 0; j < sides; j++) I.push(pole, end * (sides + 1) + j, end * (sides + 1) + j + 1);
  }
  return part(material, P, N, U, I);
}

// A softly scalloped solid fan, not an alpha card. Each has just 47 points.
function spray(material, centre, length, width, height, yaw, pitch, droop, species, phase = 0, cone = false) {
  const P = [], N = [], U = [], I = [], sides = 7;
  const axis = [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)];
  const side = [-Math.sin(yaw), 0, Math.cos(yaw)], up = cross(side, axis);
  const profile = t => Math.pow(Math.max(0, Math.sin(Math.PI * t)), cone ? 0.66 : 0.51) * (1.04 - 0.12 * t) * (cone ? 1 : 0.90 + 0.14 * Math.cos(t * TAU * 3));
  const at = t => add(add(centre, scale(axis, length * (t - 0.5))), [0, -droop * (t * t - 0.25), 0]);
  const uv = (u, t) => [u, cone ? t : (species + 0.06 + 0.88 * t) / 5];
  P.push(...at(0)); N.push(...scale(axis, -1)); U.push(...uv(0.5, 0));
  const rings = [0.10, 0.27, 0.49, 0.73, 0.91];
  for (let r = 0; r < rings.length; r++) {
    const t = rings[r], f = profile(t), derivative = (profile(t + 0.001) - profile(t - 0.001)) / 0.002;
    for (let j = 0; j <= sides; j++) {
      const a = TAU * j / sides;
      const ripple = 1 + (cone ? 0.04 : 0.20) * Math.sin(a * 4 + phase + t * 8);
      P.push(...add(at(t), add(scale(side, Math.cos(a) * width / 2 * f * ripple), scale(up, Math.sin(a) * height / 2 * f))));
      N.push(...norm(add(add(scale(side, Math.cos(a) / (width / 2)), scale(up, Math.sin(a) / (height / 2))), scale(axis, -derivative / length))));
      U.push(...uv(j / sides, t));
      if (r && j < sides) {
        const a = 1 + (r - 1) * (sides + 1) + j, b = a + sides + 1;
        I.push(a, a + 1, b + 1, a, b + 1, b);
      }
    }
  }
  const end = P.length / 3; P.push(...at(1)); N.push(...axis); U.push(...uv(0.5, 1));
  for (let j = 0; j < sides; j++) {
    I.push(0, 1 + j, 2 + j);
    const a = 1 + (rings.length - 1) * (sides + 1) + j;
    I.push(end, a, a + 1);
  }
  return part(material, P, N, U, I);
}

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  // Identical three atlas images are embedded and reused throughout the family.
  sharedTextures = [
    await texture(256, (u, v) => {
      const s = Math.min(4, Math.floor(v * 5)), t = fract(v * 5), base = SPECIES[s].colour;
      const rib = Math.abs(fract(u * 4) - 0.5);
      const needles = Math.abs(fract(t * 27 - rib * 4.2) - 0.5);
      const vein = needles < 0.08 ? -0.15 : needles < 0.15 ? 0.065 : 0;
      const k = 0.96 + 0.075 * Math.sin(t * Math.PI) + vein + (fbm(u, t, 8, 97 + s) - 0.5) * 0.07;
      return shade(base, k);
    }, { quality: 88 }),
    await texture(128, (u, v) => {
      const bend = (noise(u, v, 8, 17) - 0.5) * 0.07;
      const seam = Math.abs(Math.sin((u + bend) * TAU * 12));
      const scales = fract(v * 17 + Math.floor(u * 14) * 0.37);
      const base = mix(WOODS.walnut.base, PALETTE.clay, 0.21);
      return shade(base, 0.92 + (fbm(u, v, 7, 27) - 0.5) * 0.19 - (seam < 0.13 ? 0.20 : 0) - (scales < 0.09 ? 0.08 : 0));
    }),
    await texture(128, (u, v) => {
      const row = Math.floor(v * 11), x = fract(u * 7 + (row % 2) * 0.5), y = fract(v * 11);
      const edge = y < 0.12 + 0.25 * Math.pow(Math.abs(x - 0.5) * 2, 1.4);
      return shade(mix(WOODS.walnut.base, WOODS.oak.base, 0.32), (edge ? 0.70 : 0.98) + 0.12 * (1 - y));
    }),
  ];
  return sharedTextures;
}

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  const factors = target.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * factors[k];
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / factors[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.findIndex(s => row.short.includes(`picea-${s.key}-`));
  if (species < 0) throw new Error(`Unrecognised spruce: ${row.short}`);
  const s = SPECIES[species], grown = /성장|확장/.test(row.name) || /-002-/.test(row.short);
  const rng = seeded(`${s.key}/${row.short}/${row.name}`), first = allParts().length;
  const BARK = 3, CONE = 4, tiers = grown ? 8 : 7;
  const lean = (rng() - 0.5) * 0.11, leanZ = (rng() - 0.5) * 0.09;
  const trunkAt = y => [lean * Math.pow(y / 3, 1.4), y, leanZ * Math.pow(y / 3, 1.5)];
  const trunkPath = [], trunkRadii = [];
  for (let i = 0; i <= 10; i++) {
    const y = 2.99 * i / 10;
    trunkPath.push(trunkAt(y));
    trunkRadii.push((grown ? 0.078 : 0.065) * Math.pow(1 - i / 11, 0.94) + (i === 0 ? 0.027 : 0));
  }
  tube(BARK, trunkPath, trunkRadii, 8);
  // Root buttresses meet the trunk and the ground; no added ground geometry.
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + s.phase, length = 0.14 + rng() * 0.10;
    tube(BARK, [[0, 0.105, 0], [Math.cos(a) * length * 0.62, 0.049, Math.sin(a) * length * 0.62], [Math.cos(a) * length, 0.014, Math.sin(a) * length]], [0.046, 0.031, 0.013], 5);
  }

  let coneCount = 0;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1), y = s.bottom + (2.78 - s.bottom) * t;
    const radius = 0.98 * Math.pow(1 - t, s.power) + 0.19;
    const count = Math.max(3, s.branches - (t > 0.64 ? 1 : 0) - (t > 0.89 ? 1 : 0));
    const twist = s.phase + tier * (species === 4 ? 2.14 : 2.39996) + (grown ? 0.36 : 0);
    for (let j = 0; j < count; j++) {
      const yaw = twist + j * TAU / count + (rng() - 0.5) * 0.22;
      const r = radius * (0.88 + rng() * 0.22) * (species === 4 && j % 3 === 0 ? 1.12 : 1);
      const base = trunkAt(y + (rng() - 0.5) * 0.05), c = Math.cos(yaw), z = Math.sin(yaw);
      const tipY = base[1] + s.lift * r - (species === 2 ? 0.08 * r : 0);
      const mid = add(base, [c * r * 0.49, -0.028 * r, z * r * 0.49]);
      const tip = [base[0] + c * r * 0.96, tipY, base[2] + z * r * 0.96];
      tube(BARK, [base, mid, tip], [0.024 * (1 - t * 0.55), 0.012 * (1 - t * 0.4), 0.004], 5);
      const centre = add(base, [c * r * 0.64, s.lift * r * 0.3, z * r * 0.64]);
      const material = (j + tier) % 5 === 0 ? 1 : 0;
      spray(material, centre, r * s.length, r * s.width, r * s.thick, yaw, s.lift * 0.5, r * s.drop, species, rng() * TAU);
      // Offset forked needle fan: separate silhouettes, joined at their bases.
      const handed = (j + tier) % 2 ? 1 : -1;
      const forkYaw = yaw + handed * (species === 1 ? 0.46 : 0.35);
      const fork = add(base, [c * r * 0.78 - z * handed * r * 0.11, (species === 2 ? -0.13 : 0.035) * r, z * r * 0.78 + c * handed * r * 0.11]);
      spray((j + tier) % 4 === 0 ? 2 : material, fork, r * (species === 2 ? 0.53 : 0.49), r * s.width * 0.68, r * s.thick * 0.80, forkYaw, species === 2 ? -0.56 : 0.14, r * s.drop * 0.4, species, rng() * TAU);
      if (j === Math.floor(count / 2) && (tier === 1 || tier === Math.floor(tiers * 0.57))) {
        const tuftYaw = yaw + (species === 2 ? -0.40 : 0.28);
        const tuft = add(base, [c * r * 0.78 - z * r * 0.08, 0.025 * r, z * r * 0.78 + c * r * 0.08]);
        spray(material, tuft, r * 0.48, r * s.width * 0.38, r * s.thick * 0.55, tuftYaw, species === 2 ? -0.24 : 0.22, r * s.drop * 0.55, species, rng() * TAU);
      }
      if (tier > 0 && tier < tiers - 2 && (j + tier + species) % (grown ? 5 : 6) === 0 && coneCount < (grown ? 7 : 5)) {
        const where = add(base, [c * r * 0.80, -r * 0.16 - 0.055, z * r * 0.80]);
        tube(BARK, [add(where, [0, 0.10, 0]), where], [0.005, 0.004], 4);
        spray(CONE, add(where, [0, -0.075, 0]), species === 2 ? 0.22 : 0.16, 0.065, 0.065, yaw, -Math.PI / 2 + 0.1, 0, species, 0, true);
        coneCount++;
      }
    }
  }
  // A radial brush of short shoots and a fine central leader, like the originals.
  for (let i = 0; i < 6; i++) {
    const yaw = s.phase + i * TAU / 6;
    spray(i % 2 ? 0 : 2, [lean + Math.cos(yaw) * 0.040, 2.944, leanZ + Math.sin(yaw) * 0.040], 0.18, 0.035, 0.035, yaw, 0.93, 0, species, i);
  }
  spray(0, [lean, 3.017, leanZ], 0.19, 0.030, 0.030, 0, Math.PI / 2, 0, species);

  fit(allParts().slice(first), row);
  const needleTone = species === 3 ? [0.96, 0.98, 1, 1] : [0.82, 0.91, 0.79, 1];
  const innerTone = species === 3 ? [0.85, 0.94, 1, 1] : [0.73, 0.84, 0.70, 1];
  const shootTone = species === 3 ? [1, 1, 1, 1] : [0.92, 1, 0.83, 1];
  return {
    materials: [
      { name: `${s.key} mature needles`, texture: 0, color: needleTone },
      { name: `${s.key} inner needles`, texture: 0, color: innerTone },
      { name: `${s.key} fresh tips`, texture: 0, color: shootTone },
      { name: 'Warm fissured spruce bark', texture: 1 },
      { name: 'Pendant overlapping cone scales', texture: 2 },
    ],
    textures: await textures(),
    bake: { rays: 32, far: Math.min(0.42, row.h * 0.055), strength: 0.30 },
  };
}
