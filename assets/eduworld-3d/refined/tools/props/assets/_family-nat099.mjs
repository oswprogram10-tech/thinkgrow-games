// Five spruces, two catalog habits each. All foliage is solid, softly rounded geometry.
// Detail: ribbed needle sprays, contrasting new tips, hanging cones, scaly bark,
// tapered whorled branches, root flares, and an individually crooked leader.
import { allParts, texture, noise, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, b) => a.map((v, i) => v * (Array.isArray(b) ? b[i] : b));
const add = (a, b) => a.map((v, i) => v + b[i]);
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function random(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => { state += 0x6d2b79f5; let n = Math.imul(state ^ state >>> 15, 1 | state); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}
const SPECIES = {
  glauca: { name: 'white spruce', tiers: 8, base: 0.14, fullness: 0.88, spread: 0.29, droop: 0.06, lift: 0.09, tint: mul(mix(PALETTE.sage, PALETTE.teal, 0.28), [0.58, 0.78, 0.58]), bark: [1, 1, 1], cone: 0.15 },
  mariana: { name: 'black spruce', tiers: 9, base: 0.20, fullness: 0.86, spread: 0.24, droop: 0.16, lift: 0.02, tint: mul(mix(PALETTE.teal, PALETTE.sage, 0.26), [0.43, 0.66, 0.49]), bark: [0.76, 0.79, 0.74], cone: 0.10 },
  omorika: { name: 'Serbian spruce', tiers: 9, base: 0.16, fullness: 0.82, spread: 0.23, droop: 0.09, lift: 0.19, tint: mul(mix(PALETTE.sage, PALETTE.teal, 0.66), [0.49, 0.78, 0.64]), bark: [0.90, 0.91, 0.87], cone: 0.14 },
  rubens: { name: 'red spruce', tiers: 8, base: 0.15, fullness: 0.82, spread: 0.32, droop: 0.07, lift: 0.09, tint: mul(PALETTE.sage, [0.64, 0.82, 0.44]), bark: [1.10, 0.91, 0.79], cone: 0.17 },
  orientalis: { name: 'Oriental spruce', tiers: 8, base: 0.12, fullness: 0.77, spread: 0.34, droop: 0.08, lift: 0.07, tint: mul(mix(PALETTE.sage, PALETTE.teal, 0.20), [0.43, 0.72, 0.43]), bark: [0.94, 0.92, 0.82], cone: 0.19 },
};

function mesh(material, P, N, U, I) {
  const part = { material, positions: P, normals: N, uvs: U, indices: I };
  updateBounds(part); allParts().push(part); return part;
}
function updateBounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

// Closed, shared-vertex swept rings, with rounded cross-sections and smooth normals.
function sweep(material, centers, radii, { sides = 7, flatten = 1, phase = 0, uvLength = 1, scallop = 0 } = {}) {
  const P = [], N = [], U = [], I = [];
  const tangent = unit(centers.at(-1).map((v, k) => v - centers[0][k]));
  const sideways = unit(cross(Math.abs(tangent[1]) < 0.93 ? [0, 1, 0] : [0, 0, 1], tangent));
  const up = unit(cross(tangent, sideways));
  for (let r = 0; r < centers.length; r++) {
    const prev = Math.max(0, r - 1), next = Math.min(centers.length - 1, r + 1);
    const distance = Math.hypot(...centers[next].map((v, k) => v - centers[prev][k]));
    const slope = (radii[next] - radii[prev]) / (distance || 1);
    for (let j = 0; j <= sides; j++) {
      const angle = j / sides * TAU + phase, c = Math.cos(angle), s = Math.sin(angle);
      const lobe = 1 + scallop * Math.cos(angle * 3 + r * 0.8);
      const radial = add(mul(sideways, c), mul(up, s * flatten));
      P.push(...add(centers[r], mul(radial, radii[r] * lobe)));
      N.push(...unit(add(add(mul(sideways, c), mul(up, s / flatten)), mul(tangent, -slope))));
      U.push(j / sides, r / (centers.length - 1) * uvLength);
    }
  }
  for (let r = 0; r < centers.length - 1; r++) for (let j = 0; j < sides; j++) {
    const a = r * (sides + 1) + j, b = a + sides + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const end of [0, centers.length - 1]) {
    const cap = P.length / 3, start = end * (sides + 1), sign = end === 0 ? -1 : 1;
    P.push(...centers[end]); N.push(...mul(tangent, sign)); U.push(0.5, end ? uvLength : 0);
    for (let j = 0; j < sides; j++) I.push(...(end === 0 ? [cap, start + j + 1, start + j] : [cap, start + j, start + j + 1]));
  }
  return mesh(material, P, N, U, I);
}
function branch(material, a, b, radius, sides = 6) {
  return sweep(material, [a, b], [radius, radius * 0.38], { sides, uvLength: Math.hypot(...b.map((v, k) => v - a[k])) / 0.6 });
}
function spray(material, start, angle, length, width, droop, lift, { small = false, phase = 0, height = 0.54 } = {}) {
  const ts = small ? [0, 0.29, 0.70, 1] : [0, 0.14, 0.35, 0.66, 0.88, 1];
  const rs = small ? [0.22, 0.95, 1, 0.24] : [0.22, 0.78, 1, 1, 0.76, 0.22];
  const centers = ts.map(t => [start[0] + Math.cos(angle) * length * t, start[1] - Math.sin(Math.PI * t) * droop * length + lift * length * t * t, start[2] + Math.sin(angle) * length * t]);
  return sweep(material, centers, rs.map(r => r * width), { sides: small ? 6 : 7, flatten: height, uvLength: small ? 0.8 : 1.6, scallop: 0.10, phase });
}

let sharedTextures;
function getTextures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      // A solid needle fabric: fine paired needles around repeated twig lines.
      const x = (u * 4) % 1, y = (v * 5) % 1;
      const spine = Math.abs(x - 0.5) < 0.022;
      const needle = Math.abs(((y + Math.abs(x - 0.5) * 1.6) * 5) % 1 - 0.5) < 0.11;
      const shade = 0.94 + (fbm(u, v, 12, 991) - 0.5) * 0.06 - (spine ? 0.15 : needle ? 0.09 : 0);
      return mul(PALETTE.ivory, shade);
    }),
    texture(128, (u, v) => {
      const grain = fbm(u * 0.35, v, 12, 992);
      const furrow = Math.pow(0.5 + 0.5 * Math.sin((u * 14 + noise(u, v, 8, 993) * 0.35) * TAU), 12);
      const scales = Math.abs(((v * 13 + Math.floor(u * 14) * 0.31) % 1) - 0.5) < 0.055;
      return mul(WOODS.walnut.base, 1.03 + (grain - 0.5) * 0.20 - furrow * 0.18 - (scales ? 0.08 : 0));
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 7), x = (u * 9 + (row % 2) * 0.5) % 1, y = (v * 7) % 1;
      const edge = Math.abs(y - (0.24 + 0.50 * Math.sin(x * Math.PI))) < 0.065;
      return mul(mix(WOODS.walnut.base, PALETTE.clay, 0.3), 1.04 - y * 0.18 - (edge ? 0.22 : 0));
    }),
  ]);
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(`picea-${k}-`) || row.name.includes({ glauca: '흰가문비', mariana: '검은가문비', omorika: '세르비아', rubens: '붉은가문비', orientalis: '동양가문비' }[k]));
  if (!key) throw new Error(`Unknown spruce: ${row.name}`);
  const species = SPECIES[key], grown = /002|성장|확장/.test(row.short + row.name);
  const rng = random(`${key}:${grown ? 'expanded' : 'basic'}:spruce-B`);
  const firstPart = allParts().length;
  const leafColor = (scale, pigment = species.tint) => [...mul(pigment, scale).map(v => Math.pow(Math.min(240, v) / 255, 1.62)), 1];
  const materials = [
    { name: `${species.name} mature needles`, texture: 0, color: leafColor(1) },
    { name: `${species.name} shaded needles`, texture: 0, color: leafColor(0.88) },
    { name: `${species.name} spring shoots`, texture: 0, color: leafColor(1.12) },
    { name: `${species.name} scaly bark`, texture: 1, color: [...species.bark, 1] },
    { name: `${species.name} pendulous cones`, texture: 2 },
  ];
  const H = row.h, radius = row.w / 2;
  const lean = [Math.cos(rng() * TAU) * H * 0.018, Math.sin(rng() * TAU) * H * 0.013];
  const trunkAt = t => [lean[0] * t * t + Math.sin(t * 8) * H * 0.004 * t, t * H, lean[1] * t * t + Math.cos(t * 9) * H * 0.003 * t];
  const trunkRadius = H * (key === 'mariana' ? 0.017 : 0.019);
  const trunkTs = [0, 0.04, 0.16, 0.34, 0.56, 0.77, 0.95, 0.997];
  sweep(3, trunkTs.map(trunkAt), trunkTs.map(t => trunkRadius * (0.99 - t * 0.91) * (t === 0 ? 1.44 : 1)), { sides: 8, uvLength: H / 0.8 });
  // Six short buttresses spread into the soil; no separate ground geometry.
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + rng() * 0.32, len = trunkRadius * (2.0 + rng() * 1.2);
    sweep(3, [[0, trunkRadius * 1.7, 0], [Math.cos(a) * len * 0.58, trunkRadius * 0.65, Math.sin(a) * len * 0.58], [Math.cos(a) * len, trunkRadius * 0.16, Math.sin(a) * len]], [trunkRadius * 0.56, trunkRadius * 0.42, trunkRadius * 0.10], { sides: 5, flatten: 0.7, uvLength: 0.8 });
  }
  const phase = rng() * TAU, tiers = species.tiers;
  for (let tier = 0; tier < tiers; tier++) {
    const t = tier / (tiers - 1), y = species.base + t * (0.925 - species.base);
    const branches = tier >= tiers - 2 || (key === 'mariana' && tier % 3 === 1) ? 4 : 5;
    const envelope = Math.pow(1 - t * 0.86, species.fullness);
    const tierRadius = radius * envelope * (grown ? 0.96 + rng() * 0.09 : 0.95 + rng() * 0.07);
    const angleOffset = phase + tier * (key === 'mariana' ? 1.91 : key === 'omorika' ? 2.51 : 2.39996) + (rng() - 0.5) * 0.4;
    for (let b = 0; b < branches; b++) {
      const angle = angleOffset + b * TAU / branches + (rng() - 0.5) * (grown ? 0.42 : 0.28);
      const len = tierRadius * (0.78 + rng() * (grown ? 0.42 : 0.31)) * (grown && b === tier % branches ? 1.13 : 1);
      const center = trunkAt(y + (rng() - 0.5) * (grown ? 0.045 : 0.032));
      const origin = [center[0] + Math.cos(angle) * len * 0.22, center[1] - H * 0.010, center[2] + Math.sin(angle) * len * 0.22];
      const woodEnd = [center[0] + Math.cos(angle) * len * 0.79, center[1] - len * species.droop * 0.32, center[2] + Math.sin(angle) * len * 0.79];
      branch(3, center, woodEnd, trunkRadius * (0.43 - t * 0.25), 5);
      const width = len * species.spread * (0.94 + rng() * 0.15);
      const material = (b + tier) % 6 === 0 ? 1 : 0;
      spray(material, origin, angle, len * 0.80, width, species.droop, species.lift * 0.72, { phase: rng() * 0.4, height: key === 'orientalis' ? 0.85 : key === 'omorika' ? 0.63 : 0.72 });
      // Secondary sprays splay from the main stem, giving a spruce comb silhouette.
      for (const side of [-1, 1]) {
        const s = side === -1 ? 0.34 : 0.47;
        const start = [origin[0] + Math.cos(angle) * len * s, origin[1] - len * species.droop * Math.sin(Math.PI * s), origin[2] + Math.sin(angle) * len * s];
        spray((b + tier + (side > 0 ? 1 : 0)) % 5 === 0 ? 2 : material, start, angle + side * (0.63 + rng() * 0.16), len * (0.44 + rng() * 0.10), width * 0.62, species.droop * 0.8, species.lift * 0.80, { small: true, height: 0.80 });
      }
      if (tier > 1 && tier < tiers - 2 && (b + tier * 2) % (key === 'mariana' ? 4 : 6) === 0) {
        const x = origin[0] + Math.cos(angle) * len * 0.72, z = origin[2] + Math.sin(angle) * len * 0.72;
        const coneH = H * (species.cone / 6) * (0.82 + rng() * 0.30), cy = origin[1] - len * species.droop * 0.80 - width * 0.77;
        sweep(4, [[x, cy, z], [x, cy - coneH * 0.20, z], [x, cy - coneH * 0.72, z], [x, cy - coneH, z]], [coneH * 0.10, coneH * 0.25, coneH * 0.24, coneH * 0.04], { sides: 6, uvLength: 1 });
      }
    }
  }
  // Narrow top shoot, with a small upward bouquet rather than a bare stick.
  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5;
    spray(i % 2 ? 2 : 0, trunkAt(0.955), a, H * 0.024, H * 0.0038, 0.015, 1.22, { small: true, height: 0.85 });
  }
  const top = trunkAt(0.96);
  sweep(2, [top, add(top, [0, H * 0.024, 0]), add(top, [0, H * 0.044, 0])], [H * 0.004, H * 0.006, H * 0.0008], { sides: 6, uvLength: 0.8 });

  // Exact catalog bounds, centered in X/Z, root at Y=0. Correct normals after scaling.
  const parts = allParts().slice(firstPart), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    updateBounds(p);
  }
  const pointCount = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (pointCount > 6000) throw new Error(`Spruce point budget exceeded: ${pointCount}`);
  return { materials, textures: await getTextures(), bake: { rays: 32, far: H * 0.065, strength: 0.32 } };
}
