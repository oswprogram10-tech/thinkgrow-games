// Five evergreen oaks/chinquapins, each with its own crown, foliage and branch seed.
// Geometry is solid and opaque; the four small textures are shared by all 15 trees.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, s) => a.map((v, i) => v * (Array.isArray(s) ? s[i] : s));
const rgb = a => `rgb(${a.map(Math.round).join(',')})`;
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (a, s) => a.map(v => v * s);
const tint = a => [...a.map(v => v / 255), 1];
function random(seed) {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => { state += 0x6D2B79F5; let t = Math.imul(state ^ state >>> 15, state | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = {
  myrsinifolia: { name: '가시나무', green: [0.35, 0.74, 0.44], ring: 7, upper: 5, phase: 0.18, crownY: 0.675, crownH: 0.224, crownW: 0.225, topY: 0.832, leaf: 0.074, narrow: 0.255, teeth: 0, lean: -0.017, bark: 0.08, fruit: 0.015 },
  salicina: { name: '참가시나무', green: [0.52, 0.85, 0.34], ring: 7, upper: 4, phase: 0.59, crownY: 0.676, crownH: 0.252, crownW: 0.205, topY: 0.844, leaf: 0.090, narrow: 0.22, teeth: 0.035, lean: 0.025, bark: 0.16, fruit: 0.017 },
  acuta: { name: '붉가시나무', green: [0.34, 0.69, 0.28], ring: 6, upper: 5, phase: 0.04, crownY: 0.667, crownH: 0.236, crownW: 0.247, topY: 0.835, leaf: 0.078, narrow: 0.42, teeth: 0, lean: -0.028, bark: 0.36, fruit: 0.021 },
  glauca: { name: '종가시나무', green: [0.39, 0.82, 0.46], ring: 8, upper: 4, phase: 0.31, crownY: 0.682, crownH: 0.223, crownW: 0.224, topY: 0.840, leaf: 0.062, narrow: 0.38, teeth: 0.045, lean: 0.014, bark: 0.05, fruit: 0.016 },
  sieboldii: { name: '구실잣밤나무', green: [0.58, 0.82, 0.30], ring: 8, upper: 5, phase: 0.47, crownY: 0.676, crownH: 0.207, crownW: 0.244, topY: 0.825, leaf: 0.088, narrow: 0.31, teeth: 0.08, lean: 0.035, bark: 0.21, fruit: 0.019 },
};

let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const barkBase = mix(WOODS.oak.base, WOODS.walnut.base, 0.43);
  const bark = await texture(128, (u, v) => {
    const warp = Math.sin(v * TAU * 2) * 0.009 + (fbm(u, v, 4, 701) - 0.5) * 0.025;
    const ridge = Math.sin((u + warp) * TAU * 15);
    const fissure = Math.pow(Math.max(0, ridge), 11);
    const lenticel = Math.abs((v * 19 + Math.floor(u * 13) * 0.37) % 1 - 0.5) < 0.028 && (u * 13) % 1 < 0.40;
    return mul(barkBase, 1 - fissure * 0.22 + (fbm(u, v, 8, 702) - 0.5) * 0.11 + (lenticel ? 0.09 : 0));
  });
  const canopy = await texture(256, (u, v) => {
    const column = Math.floor(u * 8), row = Math.floor(v * 8);
    const x = ((u * 8 + (row % 2) * 0.5) % 1 - 0.5) * 2;
    const y = ((v * 8 + (column % 3) * 0.19) % 1 - 0.5) * 2;
    const leaf = Math.abs(x + y * 0.13) / (0.61 * Math.pow(Math.max(0, Math.sin((y + 1) * Math.PI / 2)), 1.3) + 0.001);
    const edge = leaf < 1 && leaf > 0.82 ? -0.012 : leaf < 0.82 ? 0.018 : 0;
    const vein = leaf < 0.78 && Math.abs(x + y * 0.15) < 0.026 ? 0.025 : 0;
    return mul(PALETTE.sage, 0.99 + (fbm(u, v, 8, 707) - 0.5) * 0.10 + edge + vein);
  });
  const leafBase = PALETTE.sage;
  const veins = [];
  for (let i = 0; i < 6; i++) {
    const y = 26 + i * 14;
    veins.push(`<path d="M64 ${y + 17} Q${48 - i} ${y + 8} ${37 - Math.sin(i) * 7} ${y - 4} M64 ${y + 17} Q${80 + i} ${y + 8} ${91 + Math.sin(i) * 7} ${y - 4}"/>`);
  }
  const leaf = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${rgb(leafBase)}"/><path d="M0 0H64V128H0Z" fill="${rgb(mul(leafBase, 0.96))}"/><g stroke="${rgb(mul(leafBase, 0.84))}" stroke-width="1.25" fill="none">${veins.join('')}</g><path d="M64 126 Q62 68 64 3" fill="none" stroke="${rgb(mix(leafBase, PALETTE.butter, 0.24))}" stroke-width="2.4"/></svg>`, 128, 128);
  const cupBase = mix(WOODS.walnut.base, PALETTE.brass, 0.35);
  const cup = await texture(128, (u, v) => {
    const row = Math.floor(v * 7), x = ((u * 10 + (row % 2) * 0.5) % 1 - 0.5) * 2, y = (v * 7) % 1;
    const arc = Math.abs(Math.hypot(x * 0.78, (y - 0.06) * 1.1) - 0.83);
    const edge = arc < 0.075 ? -0.16 : 0;
    return mul(cupBase, 0.98 + edge + y * 0.075 + (fbm(u, v, 16, 717) - 0.5) * 0.05);
  });
  sharedTextures = [bark, canopy, leaf, cup];
  return sharedTextures;
}

function mesh(material, positions, uvs, indices, normals) {
  const p = { material, positions, normals: normals || Array(positions.length).fill(0), uvs, indices };
  if (!normals) {
    for (let t = 0; t < indices.length; t += 3) {
      const ia = indices[t] * 3, ib = indices[t + 1] * 3, ic = indices[t + 2] * 3;
      const b = [0, 1, 2].map(k => positions[ib + k] - positions[ia + k]);
      const c = [0, 1, 2].map(k => positions[ic + k] - positions[ia + k]);
      const n = cross(b, c);
      for (const j of [ia, ib, ic]) for (let k = 0; k < 3; k++) p.normals[j + k] += n[k];
    }
    for (let i = 0; i < p.normals.length; i += 3) p.normals.splice(i, 3, ...unit(p.normals.slice(i, i + 3)));
  }
  bounds(p); allParts().push(p); return p;
}
function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  p.box = { min, max };
}

// Rounded, softly scalloped foliage volumes, rather than flat alpha cards.
function lobe(material, center, radii, phase, lobing = 0.045, seg = 12, rings = 8) {
  const p = [], uv = [], ids = [], n = [];
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, lat = Math.PI * v, sy = Math.cos(lat), sr = Math.sin(lat);
    for (let i = 0; i <= seg; i++) {
      const u = i / seg, a = TAU * u;
      const f = (0.95 + 0.05 * sy) * (1 + lobing * Math.sin(a * 3 + phase) * sr * sr + 0.025 * Math.sin(a * 5 - phase) * sr);
      const direction = [sr * Math.cos(a), sy, sr * Math.sin(a)];
      p.push(...center.map((c, k) => c + radii[k] * direction[k] * (k === 1 ? 1 : f)));
      n.push(...unit(direction.map((q, k) => q / radii[k])));
      uv.push(u * 2, v);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    if (j > 0) ids.push(a, a + 1, b);
    if (j < rings - 1) ids.push(a + 1, b + 1, b);
  }
  return mesh(material, p, uv, ids, n);
}

// Tapered, gently bending wood with flared bases and eight broad bark ridges.
function branch(material, path, radii, seg = 8, phase = 0) {
  const p = [], uv = [], ids = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(path[Math.min(j + 1, path.length - 1)].map((v, k) => v - path[Math.max(0, j - 1)][k]));
    const right = unit(cross(Math.abs(tangent[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1], tangent));
    const ahead = cross(tangent, right);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, r = radii[j] * (1 + 0.075 * Math.cos(a * 5 + phase));
      p.push(...path[j].map((v, k) => v + r * (right[k] * Math.cos(a) + ahead[k] * Math.sin(a))));
      uv.push(i / seg, j * 0.46);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    ids.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const [j, flip] of [[0, true], [path.length - 1, false]]) {
    const c = p.length / 3; p.push(...path[j]); uv.push(0.5, 0.5);
    for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; ids.push(...(flip ? [c, a + 1, a] : [c, a, a + 1])); }
  }
  return mesh(material, p, uv, ids);
}

// A pointed, folded, thick leaf with an actual outline; both sides are opaque.
function leaf(material, origin, direction, normal, length, width, teeth) {
  const axis = unit(direction), side = unit(cross(axis, normal)), face = unit(cross(side, axis));
  const outline = [[0, 0], [-0.65, 0.20], [-1, 0.46], ...(teeth ? [[-0.78, 0.57]] : []), [-0.92, 0.70], [-0.53, 0.88], [0, 1], [0.53, 0.88], [0.92, 0.70], ...(teeth ? [[0.78, 0.57]] : []), [1, 0.46], [0.65, 0.20]];
  const p = [], uv = [], ids = [];
  for (const back of [false, true]) {
    const center = add(origin, add(scale(axis, length * 0.48), scale(face, back ? -length * 0.015 : length * 0.085)));
    p.push(...center); uv.push(0.5, 0.52);
    for (let i = 0; i < outline.length; i++) {
      const [x, y] = outline[i], tooth = i % 2 ? 1 + teeth : 1 - teeth;
      const bend = length * (0.045 * Math.sin(y * Math.PI) - 0.028 * y * y + (back ? -0.014 : 0));
      p.push(...origin.map((v, k) => v + axis[k] * y * length + side[k] * x * width * 0.5 * tooth + face[k] * bend));
      uv.push((x + 1) * 0.5, 1 - y);
    }
  }
  const stride = outline.length + 1;
  for (let i = 0; i < outline.length; i++) {
    const a = 1 + i, b = 1 + (i + 1) % outline.length;
    ids.push(0, b, a, stride, stride + a, stride + b, a, b, stride + b, a, stride + b, stride + a);
  }
  return mesh(material, p, uv, ids);
}

function acorn(origin, size, phase, chestnut = false) {
  // Main nut, scalloped cup rim and short woody stalk.
  lobe(6, origin, [size * 0.73, size, size * 0.73], phase, 0, 8, 5);
  const cup = add(origin, [0, size * 0.45, 0]);
  lobe(7, cup, [size * 0.86, size * 0.42, size * 0.86], phase, chestnut ? 0.12 : 0.065, 10, 4);
  branch(0, [add(cup, [0, size * 0.3, 0]), add(cup, [size * 0.26, size * 1.0, -size * 0.16])], [size * 0.16, size * 0.12], 5);
}

function fit(row, firstPart) {
  const parts = allParts().slice(firstPart), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const s = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * s[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / s[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    bounds(p);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(k)) || Object.keys(SPECIES).find(k => row.name.split('·')[0].trim() === SPECIES[k].name);
  if (!key) throw Error(`Unknown nat070 tree: ${row.short}`);
  const s = SPECIES[key], form = /갈라진|비대칭/.test(row.name) ? 2 : /넓어진|성장/.test(row.name) ? 1 : Math.max(0, Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1) - 1);
  const rand = random(`${key}:${form}:evergreen-070`), first = allParts().length;
  const chestnut = key === 'sieboldii', broad = form === 1, split = form === 2;
  const green = mul(PALETTE.sage, s.green);
  const newLeaf = key === 'acuta' ? mix(PALETTE.clay, mul(PALETTE.sage, [0.65, 0.80, 0.34]), 0.28) : mul(green, chestnut ? [1.27, 1.09, 0.96] : [1.18, 1.10, 0.97]);
  const barkTint = mix(PALETTE.cream, PALETTE.clay, s.bark);
  const materials = [
    { name: `${s.name} / fine fluted bark`, texture: 0, color: tint(barkTint) },
    { name: `${s.name} / evergreen crown`, texture: 1, color: tint(green) },
    { name: `${s.name} / sunward crown`, texture: 1, color: tint(mul(green, [1.11, 1.07, 1.01])) },
    { name: `${s.name} / shaded crown`, texture: 1, color: tint(mul(green, [0.88, 0.92, 0.90])) },
    { name: `${s.name} / folded veined leaves`, texture: 2, color: tint(mul(green, [1.08, 1.04, 1.02])) },
    { name: `${s.name} / young tips`, texture: 2, color: tint(newLeaf) },
    { name: 'Warm acorn kernel', color: tint(mul(mix(PALETTE.brass, PALETTE.clay, chestnut ? 0.58 : 0.28), 0.65)) },
    { name: 'Overlapping woody cup scales', texture: 3, color: tint(mul(PALETTE.sand, 0.76)) },
  ];

  const trunkR = broad ? 0.041 : split ? 0.033 : 0.032;
  const lean = s.lean + (split ? -0.044 : 0);
  const forkY = split ? 0.167 : 0.392;
  const hub = [lean, forkY, split ? 0.075 : -0.006];
  branch(0, [[0, 0.006, 0], [lean * 0.16, 0.075, 0], [lean * 0.50, forkY * 0.65, 0.008], hub], [trunkR * 1.6, trunkR, trunkR * 0.85, trunkR * 0.70], 10, s.phase);
  // Low buttress roots stop at the floor, with no decorative ground geometry.
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + s.phase + rand() * 0.18, reach = trunkR * (2.0 + rand() * 0.85);
    branch(0, [[0, 0.070, 0], [Math.cos(a) * reach * 0.52, 0.025, Math.sin(a) * reach * 0.52], [Math.cos(a) * reach, 0.009, Math.sin(a) * reach]], [trunkR * 0.52, trunkR * 0.31, 0.006], 6, a);
  }

  const crowns = [], arms = split ? [[-0.184, 0.53, 0.10], [0.16, 0.70, 0.06]] : [[lean * 0.6, 0.62, 0]], stems = [];
  for (let i = 0; i < arms.length; i++) {
    const arm = arms[i];
    const path = [hub, [hub[0] * 0.44 + arm[0] * 0.56, forkY + 0.11, split ? 0.11 : arm[2] * 0.55], arm];
    stems.push(path);
    branch(0, path, [trunkR * (i ? 0.68 : 0.82), trunkR * 0.58, trunkR * 0.25], 8, i);
  }
  for (let i = 0; i < s.ring; i++) {
    const a = (i + (rand() - 0.5) * 0.24) * TAU / s.ring + s.phase;
    const radial = 0.313 + rand() * 0.035 + (broad ? 0.038 : 0);
    const weight = split ? (Math.cos(a) < 0 ? 1.09 : 0.91) : 1;
    const x = Math.cos(a) * radial * weight + (split ? -0.026 : 0), z = Math.sin(a) * radial;
    const y = s.crownY + (rand() - 0.5) * 0.083 + (split ? Math.cos(a) * 0.103 : Math.sin(a * 2) * 0.029);
    const radius = s.crownW * (0.73 + rand() * 0.23);
    const ry = s.crownH * (0.72 + rand() * 0.15) * (broad ? 0.94 : 1);
    const rx = radius * (chestnut ? 1.08 : 1), rz = radius * (key === 'salicina' ? 0.89 : 1);
    const center = [x, y, z], radii = [rx, ry, rz];
    crowns.push({ center, radii, phase: a, mat: i % 5 === 0 ? 3 : i % 3 === 0 ? 2 : 1 });
    const stem = stems[split && Math.cos(a) > 0 ? 1 : 0];
    const attachY = split ? 0.33 + (i % 3) * 0.028 : 0.425 + (i % 3) * 0.022;
    const segment = attachY < stem[1][1] ? 0 : 1;
    const junction = mix(stem[segment], stem[segment + 1], (attachY - stem[segment][1]) / (stem[segment + 1][1] - stem[segment][1]));
    const elbow = [x * 0.56, y - ry * 0.68, z * 0.56];
    const end = [x, y - ry * 0.12, z];
    branch(0, [junction, elbow, end], [trunkR * (0.49 + rand() * 0.08), trunkR * 0.29, trunkR * 0.11], 7, a);
    // Secondary bifurcation remains visible below each foliage skirt.
    const twigEnd = [x + Math.cos(a + 0.9) * rx * 0.6, y - ry * 0.10, z + Math.sin(a + 0.9) * rz * 0.6];
    branch(0, [elbow, twigEnd], [trunkR * 0.23, trunkR * 0.065], 6, a + 1);
  }
  // Staggered, overlapping upper lobes fill the crown without a central hole.
  for (let i = 0; i < s.upper; i++) {
    const a = TAU * i / s.upper + s.phase + 0.36;
    const r = 0.155 + rand() * 0.035;
    const center = [Math.cos(a) * r + (split ? 0.026 : 0), s.topY + (rand() - 0.5) * 0.047 + (split ? Math.cos(a) * 0.047 : 0), Math.sin(a) * r];
    const radii = [s.crownW * 0.75, s.crownH * 0.77, s.crownW * 0.76];
    crowns.push({ center, radii, phase: a + 0.7, mat: i % 3 === 0 ? 2 : 1 });
  }
  crowns.push({ center: [split ? 0.14 : 0, s.topY + (split ? 0.039 : 0.006), split ? -0.065 : 0], radii: [0.163, 0.158, 0.166], phase: 0.8, mat: 2 });
  // A few attached secondary puffs break up the large, regular crown surfaces.
  for (let i = 0; i < 3; i++) {
    const parent = crowns[(i * 3 + 1) % s.ring], a = parent.phase - 0.65;
    crowns.push({ center: add(parent.center, [Math.cos(a) * 0.09, -0.025 + i * 0.016, Math.sin(a) * 0.09]), radii: [0.115, 0.124, 0.112], phase: a, mat: i % 2 ? 1 : 2 });
  }
  for (const c of crowns) lobe(c.mat, c.center, c.radii, c.phase, key === 'salicina' ? 0.06 : 0.045);

  // Larger silhouette sprays plus smaller face leaves create readable species cues.
  for (let i = 0; i < crowns.length; i++) {
    const c = crowns[i], outer = i < s.ring, count = outer ? 5 : 4;
    for (let j = 0; j < count; j++) {
      const a = outer ? c.phase + (j - 2) * 0.47 : TAU * (j / count) + c.phase;
      const ny = j === 0 ? 0.55 : j === 1 ? 0.12 : 0.23 + rand() * 0.55;
      const n = unit([Math.cos(a), ny, Math.sin(a)]);
      const origin = c.center.map((v, k) => v + c.radii[k] * n[k] * 0.965);
      const direction = unit([Math.cos(a) * 0.15 - Math.sin(a) * 0.58, 0.55 + rand() * 0.25, Math.sin(a) * 0.15 + Math.cos(a) * 0.58]);
      const len = s.leaf * (0.95 + rand() * 0.38);
      const young = key === 'acuta' ? j === 0 || (i >= s.ring && j === 2) : j === 0 && i % 3 === 0;
      leaf(young ? 5 : 4, origin, direction, n, len, len * s.narrow, s.teeth);
    }
  }

  const fruitCount = broad ? 7 : 6;
  for (let i = 0; i < fruitCount; i++) {
    const c = crowns[Math.floor(i * s.ring / fruitCount)];
    const a = c.phase + 0.32, loc = add(c.center, [Math.cos(a) * c.radii[0] * 0.95, -c.radii[1] * 0.46, Math.sin(a) * c.radii[2] * 0.95]);
    const stalkTop = add(loc, [0, 0.038, 0]);
    branch(0, [stalkTop, loc], [0.0035, 0.0024], 5, a);
    acorn(add(loc, [0, -s.fruit * 1.3, 0]), s.fruit * 1.3, a, chestnut);
    if (chestnut && i % 3 === 0) acorn(add(loc, [s.fruit * 1.4, -s.fruit * 1.04, 0]), s.fruit, a + 1, true);
  }

  fit(row, first);
  return { materials, textures: await textures(), bake: { rays: 32, far: Math.min(row.h * 0.055, 0.36), strength: 0.30 } };
}
