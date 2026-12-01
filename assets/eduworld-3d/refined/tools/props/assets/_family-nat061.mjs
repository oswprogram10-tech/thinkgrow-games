// Nine related groundcovers, seventeen catalog silhouettes. All foliage is closed,
// opaque geometry; the same three small pigment/vein textures serve the whole family.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
const mul = (a, b) => a.map((x, i) => x * (Array.isArray(b) ? b[i] : b));
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

function random(seed) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n += 0x6d2b79f5;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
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

function part(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map((v) => v * 3);
    const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

// A thin, gently folded lenticular solid, with a real underside and softly curved tip.
// Four points around each section make its outline readable from either direction.
function leaf(material, root, direction, reach, rise, width, arch = 0.13, twist = 0, short = false) {
  const ts = short ? [0, 0.24, 0.55, 0.81, 1] : [0, 0.14, 0.34, 0.57, 0.78, 0.92, 1];
  const P = [...root], U = [0.5, 1], I = [];
  const radial = [Math.cos(direction), 0, Math.sin(direction)];
  const center = (t) => add(root, [radial[0] * reach * t ** 1.32, rise * t + arch * Math.sin(Math.PI * t), radial[2] * reach * t ** 1.32]);
  const rings = [];
  for (const t of ts.slice(1, -1)) {
    const c = center(t), taper = Math.sin(Math.PI * t) ** 0.64;
    const half = width * 0.5 * taper;
    const tangent = unit([radial[0] * reach * 1.32 * t ** 0.32, rise + arch * Math.PI * Math.cos(Math.PI * t), radial[2] * reach * 1.32 * t ** 0.32]);
    const side0 = [radial[2], 0, -radial[0]], up0 = unit(cross(tangent, side0));
    const a = twist * t, side = add(mul(side0, Math.cos(a)), mul(up0, Math.sin(a)));
    const up = unit(cross(tangent, side));
    const ring = [];
    // Clockwise around the growth direction: left edge, ridge, right edge, underside.
    for (const [s, h, u] of [[-1, 0, 0.012], [0, 0.20, 0.5], [1, 0, 0.988], [0, -0.095, 0.5]]) {
      ring.push(P.length / 3);
      P.push(...add(c, add(mul(side, s * half), mul(up, h * width * taper))));
      U.push(u, 1 - t);
    }
    rings.push(ring);
  }
  const tip = P.length / 3;
  P.push(...center(1)); U.push(0.5, 0);
  for (let k = 0; k < 4; k++) {
    const q = (k + 1) % 4;
    I.push(0, rings[0][k], rings[0][q]);
    for (let j = 0; j < rings.length - 1; j++) {
      const a = rings[j], b = rings[j + 1];
      I.push(a[k], b[k], b[q], a[k], b[q], a[q]);
    }
    const end = rings.at(-1);
    I.push(end[k], tip, end[q]);
  }
  return part(material, P, U, I);
}

function tube(material, path, radii, sides = 5) {
  const P = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const t = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const x = unit(cross(t, Math.abs(t[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0])), z = cross(t, x);
    for (let s = 0; s < sides; s++) {
      const a = TAU * s / sides;
      P.push(...add(path[j], add(mul(x, Math.cos(a) * radii[j]), mul(z, Math.sin(a) * radii[j]))));
      U.push(s / sides, j / (path.length - 1));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let s = 0; s < sides; s++) {
    const q = (s + 1) % sides, a = j * sides + s, b = j * sides + q, c = (j + 1) * sides + q, d = (j + 1) * sides + s;
    I.push(a, b, c, a, c, d);
  }
  const bottom = P.length / 3, top = bottom + 1;
  P.push(...path[0], ...path.at(-1)); U.push(0.5, 0, 0.5, 1);
  for (let s = 0; s < sides; s++) {
    const q = (s + 1) % sides;
    I.push(bottom, q, s, top, (path.length - 1) * sides + s, (path.length - 1) * sides + q);
  }
  return part(material, P, U, I);
}

// Palette sage is the pigment source; channel absorption makes genuine plant greens
// instead of the near-white mint of furniture paint. All species share these images.
let textureCache;
async function sharedTextures() {
  if (!textureCache) {
    const green = mul(PALETTE.sage, [0.60, 0.89, 0.46]);
    const leafImage = (margin) => texture(128, (u, v) => {
      const rootShade = 0.79 + 0.22 * (1 - v);
      const midrib = Math.exp(-(((u - 0.5) / 0.027) ** 2)) * 0.10;
      const veins = Math.cos(u * TAU * 7) * 0.022;
      const mottling = (noise(u, v, 12, 61) - 0.5) * 0.045;
      let c = mul(green, rootShade + midrib + veins + mottling);
      if (margin) {
        const edge = Math.min(u, 1 - u), waviness = 0.004 * Math.sin(v * TAU * 4);
        const fleck = Math.hypot((u - 0.18) * 1.8, (v - 0.35) * 1.2) < 0.019 || Math.hypot((u - 0.81) * 1.8, (v - 0.68) * 1.2) < 0.018;
        if (edge < 0.085 + waviness || fleck) c = mix(c, mul(PALETTE.butter, 0.93), 0.86);
      }
      return c;
    }, { png: true });
    textureCache = Promise.all([
      leafImage(false), leafImage(true),
      texture(128, (u, v) => {
        const node = (v * 5) % 1;
        const c = mix(PALETTE.sage, PALETTE.brass, 0.22);
        return mul(c, [0.50, 0.70, 0.33]).map((x) => x * (node < 0.05 ? 0.78 : 1 + Math.cos(u * TAU * 6) * 0.045));
      }, { png: true }),
    ]);
  }
  return textureCache;
}

const SPECIES = [
  { key: 'carex-laxiculmis', test: /줄사초|carex-laxiculmis/, tint: [0.80, 0.96, 1.00], width: 0.031, reach: 0.37, arch: 0.17, blades: 18, phase: 0.2 },
  { key: 'acorus-gramineus', test: /석창포|acorus-gramineus/, tint: [0.82, 1.00, 0.70], width: 0.040, reach: 0.32, arch: 0.12, blades: 18, phase: 1.5, fan: true },
  { key: 'juncus-low-species', test: /골풀|juncus-low-species/, tint: [0.80, 0.91, 0.82], rush: true, phase: 2.5 },
  { key: 'luzula-sylvatica', test: /루줄라|luzula-sylvatica/, tint: [1.00, 0.94, 0.62], width: 0.056, reach: 0.36, arch: 0.20, blades: 16, phase: 3.0 },
  { key: 'agrostis-stolonifera', test: /벤트그래스|agrostis-stolonifera/, tint: [0.75, 1.00, 0.80], width: 0.024, reach: 0.32, arch: 0.19, blades: 18, phase: 4.0, turf: true },
  { key: 'zoysia-japonica', test: /들잔디|zoysia-japonica/, tint: [1.00, 0.98, 0.60], width: 0.041, reach: 0.23, arch: 0.09, blades: 17, phase: 5.0, turf: true },
  { key: 'zoysia-tenuifolia', test: /비단잔디|zoysia-tenuifolia/, tint: [0.87, 1.00, 0.68], width: 0.024, reach: 0.24, arch: 0.14, blades: 14, phase: 5.8, turf: true, cushion: true },
  { key: 'pleioblastus-pygmaeus', test: /왜성대나무|pleioblastus-pygmaeus|a594ebfff|281bb8c/, tint: [0.80, 0.97, 0.76], bamboo: true, width: 0.069, reach: 0.29, phase: 0.7 },
  { key: 'sasa-veitchii', test: /사사|sasa-veitchii/, tint: [0.74, 0.89, 0.88], bamboo: true, margin: true, width: 0.110, reach: 0.32, phase: 2.0 },
];

function clumpLayout(s, wide, rng) {
  const base = wide ? [[-0.28, 0.19], [0.24, 0.25], [-0.09, -0.25], [0.32, -0.14]] : [[-0.24, 0.12], [0.23, 0.15], [0.02, -0.26]];
  const angle = s.phase * 0.19, c = Math.cos(angle), n = Math.sin(angle);
  return base.map(([x, z], i) => ({
    x: x * c - z * n + (rng() - 0.5) * 0.065,
    z: x * n + z * c + (rng() - 0.5) * 0.065,
    height: 0.76 + rng() * 0.23 - (wide && i === 1 ? 0.14 : 0),
  }));
}

function grasses(s, wide, rng) {
  const clumps = clumpLayout(s, wide, rng);
  if (s.cushion) {
    const low = wide ? [[0, 0.06], [-0.30, -0.13], [0.16, -0.08]] : [[0, 0.02], [-0.13, -0.15]];
    for (const [x, z] of low) clumps.push({ x, z, height: 0.43 + rng() * 0.12 });
  }
  for (const [ci, c] of clumps.entries()) {
    const fanAngle = s.phase + ci * 1.37;
    for (let j = 0; j < s.blades; j++) {
      const f = j / s.blades, angle = s.fan ? fanAngle + (j % 2 ? Math.PI : 0) + (rng() - 0.5) * 0.70 : f * TAU + ci * 0.71 + (rng() - 0.5) * 0.22;
      const inner = j % 5 === 0, spread = s.reach * (inner ? 0.22 : 0.70 + rng() * 0.44);
      const height = c.height * (inner ? 0.92 : 0.49 + rng() * 0.34);
      const root = [c.x + (rng() - 0.5) * 0.026, 0, c.z + (rng() - 0.5) * 0.026];
      leaf(j % 5 === 1 ? 1 : 0, root, angle, spread, height, s.width * (0.78 + rng() * 0.38), s.arch, (rng() - 0.5) * 0.65, Boolean(s.cushion));
    }
    // Nested young shoots and a darker, folded sheath give the tuft a rooted centre.
    for (let j = 0; j < 2; j++) leaf(2, [c.x, 0, c.z], fanAngle + j * 2.7, 0.025, c.height * 0.30, s.width * 0.46, 0.045, 0, true);
    if (s.turf) {
      // Low secondary tufts fill the bed while preserving its scalloped outline.
      const angle = ci * 2.4 + s.phase, x = c.x + Math.cos(angle) * 0.12, z = c.z + Math.sin(angle) * 0.12;
      for (let j = 0; j < 6; j++) leaf(j % 3 ? 0 : 1, [x, 0, z], j * 1.15 + angle, s.reach * 0.55, c.height * (0.29 + rng() * 0.15), s.width * 0.80, s.arch * 0.45, 0, true);
    }
    if (s.key === 'acorus-gramineus' && ci === 1) {
      const p = [c.x + 0.015, c.height * 0.42, c.z - 0.015];
      tube(2, [[c.x, 0, c.z], p], [0.006, 0.004]);
      tube(3, [p, add(p, [0.018, 0.11, 0.008])], [0.013, 0.008]);
    }
    if (s.key === 'luzula-sylvatica' && ci === 2) {
      const p = [c.x - 0.04, c.height * 0.88, c.z];
      tube(2, [[c.x, 0, c.z], p], [0.005, 0.003]);
      for (let j = 0; j < 3; j++) {
        const q = add(p, [Math.cos(j * 2.1) * 0.05, 0.045 + rng() * 0.025, Math.sin(j * 2.1) * 0.05]);
        tube(2, [p, q], [0.0025, 0.0018]);
        tube(3, [q, add(q, [0, 0.025, 0])], [0.011, 0.006]);
      }
    }
  }
}

function rushes(s, wide, rng) {
  for (const [ci, c] of clumpLayout(s, wide, rng).entries()) {
    for (let j = 0; j < 12; j++) {
      const a = TAU * j / 12 + s.phase + ci, reach = 0.055 + rng() * 0.15, h = c.height * (0.64 + rng() * 0.35);
      const x = c.x + (rng() - 0.5) * 0.045, z = c.z + (rng() - 0.5) * 0.045;
      const path = [[x, 0, z], [x + Math.cos(a) * reach * 0.28, h * 0.44, z + Math.sin(a) * reach * 0.28], [x + Math.cos(a) * reach * 0.77, h * 0.84, z + Math.sin(a) * reach * 0.77], [x + Math.cos(a) * reach, h, z + Math.sin(a) * reach]];
      tube(j % 4 ? 0 : 1, path, [0.009, 0.009, 0.006, 0.0014]);
      if (j === ci + 3) {
        const p = path[2];
        for (let k = 0; k < 2; k++) {
          const q = add(p, [0.018 * (k ? -1 : 1), 0.025, 0.012]);
          tube(3, [q, add(q, [0, 0.024, 0])], [0.013, 0.006]);
        }
      }
    }
    for (let j = 0; j < 3; j++) leaf(2, [c.x, 0, c.z], s.phase + j * 2.1, 0.085, 0.26 + rng() * 0.1, 0.024, 0.015, 0, true);
  }
}

function bamboos(s, wide, rng) {
  const count = wide ? 8 : 7;
  const clusters = clumpLayout(s, wide, rng);
  for (let j = 0; j < count; j++) {
    const c = clusters[j % clusters.length];
    const x = c.x + (rng() - 0.5) * 0.13, z = c.z + (rng() - 0.5) * 0.13;
    const height = (0.72 + rng() * 0.28) * c.height, angle = s.phase + j * 2.39996;
    const lean = [Math.cos(angle) * (0.025 + rng() * 0.065), 0, Math.sin(angle) * (0.025 + rng() * 0.065)];
    const at = (t) => [x + lean[0] * t, height * t, z + lean[2] * t];
    tube(2, [at(0), at(0.40), at(0.73), at(1)], [0.010, 0.009, 0.0065, 0.0035]);
    for (let n = 0; n < 3; n++) {
      const t = 0.31 + n * 0.23, p = at(t), branchAngle = angle + n * 2.25;
      const q = add(p, [Math.cos(branchAngle) * 0.07, 0.035, Math.sin(branchAngle) * 0.07]);
      tube(2, [add(p, [0, -0.006, 0]), add(p, [0, 0.006, 0])], [0.012 - n * 0.0015, 0.011 - n * 0.0015]);
      tube(2, [p, q], [0.0045, 0.0025]);
      for (let k = 0; k < 2; k++) {
        const a = branchAngle + (k ? 1.16 : -0.45), reach = s.reach * (0.72 + rng() * 0.35);
        leaf((j + n + k) % 5 === 0 ? 1 : 0, q, a, reach, 0.035 + rng() * 0.10, s.width * (0.82 + rng() * 0.29), 0.065, (rng() - 0.5) * 0.50);
      }
    }
    leaf(0, at(0.57), angle + 1.2, s.reach * 0.74, 0.06, s.width * 0.73, 0.045, -0.18, true);
    leaf(1, at(0.90), angle + 0.5, s.reach * 0.61, height * 0.15, s.width * 0.60, 0.04, 0.22, true);
    leaf(2, at(0.05), angle + 2.7, 0.023, height * 0.18, 0.024, 0.025, 0, true);
  }
}

function fit(row) {
  const parts = allParts(), box = bounds(parts.flatMap((p) => p.positions));
  const target = [Number(row.w), Number(row.h), Number(row.d)];
  const scale = target.map((v, k) => v / (box.max[k] - box.min[k]));
  const center = box.min.map((v, k) => k === 1 ? v : (v + box.max[k]) / 2);
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const identity = `${row.name} ${row.short}`;
  const species = SPECIES.find((s) => s.test.test(identity));
  if (!species) throw new Error(`nat061: unrecognised species: ${identity}`);
  const wide = /비대칭|넓게|002-v1/.test(identity);
  const rng = random(`${species.key}/${wide ? 'spreading-colony' : 'compact-colony'}`);
  if (species.bamboo) bamboos(species, wide, rng);
  else if (species.rush) rushes(species, wide, rng);
  else grasses(species, wide, rng);
  fit(row);
  const tint = species.tint;
  return {
    materials: [
      { name: `${species.key}: veined mature foliage`, texture: species.margin ? 1 : 0, color: [...tint, 1] },
      { name: `${species.key}: young leaf variation`, texture: species.margin ? 1 : 0, color: [...mix(tint, [1, 1, 0.75], 0.16), 1] },
      { name: 'Root sheaths and ringed green culms', texture: 2, color: [...mix(tint, [0.82, 0.92, 0.72], 0.30), 1] },
      { name: 'Small natural seed clusters', color: [...mul(mix(PALETTE.brass, PALETTE.clay, 0.38), 1 / 255), 1] },
    ],
    textures: await sharedTextures(),
    bake: { rays: 32, far: Math.max(0.009, Math.min(0.07, Number(row.h) * 0.19)), strength: 0.25 },
  };
}
