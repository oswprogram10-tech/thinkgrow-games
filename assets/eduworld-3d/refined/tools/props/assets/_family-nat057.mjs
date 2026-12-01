// Flowering shrubs: nine species, seventeen catalog forms. Closed, opaque geometry only.
// Leaf veins, petal stipples and bark are three shared 128px textures; no alpha cards.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, s) => a.map(x => x * s);
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const clamp = x => Math.max(0, Math.min(255, x));

// Botanical chroma is derived from the shared furniture palette, retaining living greens.
function botanical(c, saturation = 1, value = 1) {
  const g = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  return c.map(x => clamp((g + (x - g) * saturation) * value));
}
const green = (s = 3.5, v = 0.76) => botanical(PALETTE.sage, s, v);
const linear = c => [...c.map(x => Math.pow(clamp(x) / 255, 2.2)), 1];
const SPECIES = [
  { key: 'rosa-spp', name: '장미 원예군', kind: 'rose', leaf: 'compound', flower: botanical(PALETTE.blush, 3.2, 0.96), foliage: green(3.8, 0.73), count: 7, leafL: 0.12, leafW: 0.066, bloom: 0.12 },
  { key: 'rosa-rugosa', name: '해당화', kind: 'rugosa', leaf: 'rugose', flower: botanical(PALETTE.blush, 4.5, 0.91), foliage: green(4.1, 0.72), count: 7, leafL: 0.115, leafW: 0.078, bloom: 0.127 },
  { key: 'hydrangea-macrophylla', name: '수국', kind: 'mophead', leaf: 'broad', flower: botanical(mix(PALETTE.lilac, PALETTE.navy, 0.5), 4.1, 0.89), foliage: green(3.7, 0.77), count: 6, leafL: 0.25, leafW: 0.17, bloom: 0.162 },
  { key: 'hydrangea-paniculata', name: '나무수국', kind: 'panicle', leaf: 'pointed', flower: mix(PALETTE.ivory, PALETTE.butter, 0.12), foliage: green(4.2, 0.76), count: 6, leafL: 0.22, leafW: 0.115, bloom: 0.128 },
  { key: 'hydrangea-arborescens', name: '미국수국', kind: 'snowball', leaf: 'heart', flower: mix(PALETTE.white, PALETTE.sage, 0.14), foliage: green(3.3, 0.78), count: 6, leafL: 0.23, leafW: 0.175, bloom: 0.164 },
  { key: 'rhododendron-schlippenbachii', name: '철쭉', kind: 'azalea', leaf: 'obovate', flower: botanical(PALETTE.blush, 3.5, 0.98), foliage: green(3.3, 0.79), count: 7, leafL: 0.163, leafW: 0.095, bloom: 0.093 },
  { key: 'rhododendron-yedoense-var-poukhanense', name: '산철쭉', kind: 'azalea', leaf: 'narrow', flower: botanical(mix(PALETTE.blush, PALETTE.lilac, 0.72), 4.5, 0.86), foliage: green(4, 0.74), count: 7, leafL: 0.17, leafW: 0.064, bloom: 0.098 },
  { key: 'rhododendron-simsii', name: '영산홍류', kind: 'azalea', leaf: 'small', flower: botanical(mix(PALETTE.blush, PALETTE.clay, 0.12), 5.5, 0.95), foliage: green(4.5, 0.69), count: 8, leafL: 0.133, leafW: 0.056, bloom: 0.088 },
  { key: 'syringa-vulgaris', name: '라일락', kind: 'lilac', leaf: 'heart', flower: botanical(PALETTE.lilac, 3.5, 0.84), foliage: green(3.6, 0.74), count: 6, leafL: 0.22, leafW: 0.17, bloom: 0.105 },
];

function rng(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.codePointAt(0), 16777619);
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function frame(n) {
  n = unit(n);
  const u = unit(cross(Math.abs(n[1]) < 0.92 ? [0, 1, 0] : [0, 0, 1], n));
  return { n, u, v: cross(n, u) };
}
const place = (c, f, x, y, z) => add(c, add(mul(f.u, x), add(mul(f.v, y), mul(f.n, z))));

function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices };
  updateBox(p);
  allParts().push(p);
  return p;
}
function updateBox(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]);
    max[k] = Math.max(max[k], p.positions[i + k]);
  }
  p.box = { min, max };
}

// A low-segment closed ellipsoid, with analytic smooth normals (26 points).
function oval(mat, c, r, f = frame([0, 1, 0]), seg = 8, rings = 3) {
  const P = [], N = [], U = [], I = [];
  const vertex = (x, y, z, u, v) => {
    P.push(...place(c, f, x * r[0], y * r[1], z * r[2]));
    N.push(...unit(place([0, 0, 0], f, x / r[0], y / r[1], z / r[2])));
    U.push(u, v);
  };
  vertex(0, 0, -1, 0.5, 0);
  for (let j = 1; j <= rings; j++) {
    const a = Math.PI * j / (rings + 1);
    for (let i = 0; i < seg; i++) {
      const b = TAU * i / seg;
      vertex(Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), -Math.cos(a), i / seg, j / (rings + 1));
    }
  }
  const top = P.length / 3;
  vertex(0, 0, 1, 0.5, 1);
  for (let i = 0; i < seg; i++) I.push(0, 1 + (i + 1) % seg, 1 + i);
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) {
    const a = 1 + j * seg + i, b = 1 + j * seg + (i + 1) % seg;
    I.push(a, b, b + seg, a, b + seg, a + seg);
  }
  for (let i = 0; i < seg; i++) I.push(top, 1 + (rings - 1) * seg + i, 1 + (rings - 1) * seg + (i + 1) % seg);
  return part(mat, P, N, U, I);
}

// Tapered twig/cane with caps; unlike cards it remains visible from every side.
function twig(mat, a, b, r0, r1 = r0 * 0.58) {
  const f = frame(sub(b, a)), P = [], N = [], U = [], I = [], seg = 5;
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const t = i * TAU / seg, x = Math.cos(t), y = Math.sin(t);
    P.push(...place(j ? b : a, f, x * (j ? r1 : r0), y * (j ? r1 : r0), 0));
    N.push(...unit(place([0, 0, 0], f, x, y, 0.03))); U.push(i / seg, j);
  }
  P.push(...a, ...b); N.push(...mul(f.n, -1), ...f.n); U.push(0.5, 0, 0.5, 1);
  for (let i = 0; i < seg; i++) {
    const k = (i + 1) % seg;
    I.push(i, k, k + seg, i, k + seg, i + seg, 10, k, i, 11, i + seg, k + seg);
  }
  return part(mat, P, N, U, I);
}

// A closed cupped lamina. Different outlines distinguish leaf families and rounded petals.
function lamina(mat, base, tip, width, kind = 'pointed', roll = 0, preferredNormal = null) {
  const along = sub(tip, base), len = Math.hypot(...along), v = unit(along);
  const u = unit(cross(v, preferredNormal || (Math.abs(v[1]) < 0.94 ? [0, 1, 0] : [0, 0, 1])));
  let n = unit(cross(u, v));
  if (n[1] < 0) n = mul(n, -1);
  const xaxis = add(mul(u, Math.cos(roll)), mul(n, Math.sin(roll)));
  const zaxis = unit(cross(xaxis, v));
  const f = { u: xaxis, v, n: zaxis }, P = [], N = [], U = [], I = [];
  let outline;
  if (kind === 'heart') outline = [[0, 0.09], [-0.26, 0], [-0.48, 0.17], [-0.5, 0.39], [-0.32, 0.69], [0, 1], [0.32, 0.69], [0.5, 0.39], [0.48, 0.17], [0.26, 0]];
  else if (kind === 'petal') outline = [[0, 0], [-0.3, 0.12], [-0.51, 0.42], [-0.44, 0.78], [-0.2, 0.97], [0.2, 0.97], [0.44, 0.78], [0.51, 0.42], [0.3, 0.12]];
  else {
    const obovate = kind === 'obovate', broad = ['broad', 'rugose'].includes(kind);
    outline = [[0, 0], [-0.31, 0.15], [-0.48, obovate ? 0.57 : 0.35], [-0.5, obovate ? 0.72 : 0.55], [-0.29, 0.82], [0, 1], [0.29, 0.82], [0.5, obovate ? 0.72 : 0.55], [0.48, obovate ? 0.57 : 0.35], [0.31, 0.15]];
    if (broad) outline = outline.map(([x, y], i) => [x * (i % 2 ? 0.96 : 1.04), y]);
  }
  const thick = kind === 'petal' ? len * 0.085 : width * 0.09;
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i], lift = kind === 'petal' ? len * 0.17 * y * y : -len * 0.05 * y * y;
    P.push(...place(base, f, x * width, y * len, lift));
    N.push(...unit(place([0, 0, 0], f, x * 0.65, (y - 0.5) * 0.2, 0.5)));
    U.push(x + 0.5, 1 - y);
  }
  const front = outline.length, back = front + 1;
  P.push(...place(base, f, 0, len * 0.51, thick), ...place(base, f, 0, len * 0.51, -thick));
  N.push(...f.n, ...mul(f.n, -1)); U.push(0.5, 0.49, 0.5, 0.49);
  // Outline is clockwise in the local xy frame.
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    I.push(front, j, i, back, i, j);
  }
  return part(mat, P, N, U, I);
}

function floret(mat, c, n, radius, lobes = 4, rotation = 0) {
  const f = frame(n), P = [], N = [], U = [], I = [], count = lobes * 4;
  P.push(...add(c, mul(f.n, radius * 0.12)), ...add(c, mul(f.n, -radius * 0.15)));
  N.push(...f.n, ...mul(f.n, -1)); U.push(0.5, 0.5, 0.5, 0.5);
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count + rotation;
    const r = radius * ([1, 0.94, 0.64, 0.94][i % 4]);
    const x = Math.cos(a), y = Math.sin(a);
    P.push(...place(c, f, x * r, y * r, radius * 0.1));
    N.push(...unit(place([0, 0, 0], f, x * 0.25, y * 0.25, 1)));
    U.push(0.5 + x * r / radius / 2, 0.5 + y * r / radius / 2);
  }
  for (let i = 0; i < count; i++) {
    const a = 2 + i, b = 2 + (i + 1) % count;
    I.push(0, a, b, 1, b, a);
  }
  return part(mat, P, N, U, I);
}

// Four separately domed petals share a recessed throat and a closed underside (22 points).
function mopFloret(mat, c, n, radius, rotation) {
  const f = frame(n), P = [], N = [], U = [], I = [];
  P.push(...add(c, mul(f.n, -radius * 0.08)), ...add(c, mul(f.n, -radius * 0.14)));
  N.push(...f.n, ...mul(f.n, -1)); U.push(0.5, 0.5, 0.5, 0.5);
  for (let i = 0; i < 16; i++) {
    const angle = TAU * i / 16 - Math.PI / 4 + rotation;
    const r = radius * [0.66, 0.94, 1, 0.94][i % 4];
    const petalAngle = Math.floor(i / 4) * Math.PI / 2 + rotation;
    P.push(...place(c, f, Math.cos(angle) * r, Math.sin(angle) * r, radius * 0.04));
    N.push(...unit(place([0, 0, 0], f, (Math.cos(angle) * r / radius - 0.46 * Math.cos(petalAngle)) * 0.85, (Math.sin(angle) * r / radius - 0.46 * Math.sin(petalAngle)) * 0.85, 0.85)));
    U.push(0.5 + Math.cos(angle) * r / radius / 2, 0.5 + Math.sin(angle) * r / radius / 2);
  }
  for (let k = 0; k < 4; k++) {
    const angle = k * Math.PI / 2 + rotation;
    P.push(...place(c, f, Math.cos(angle) * radius * 0.48, Math.sin(angle) * radius * 0.48, radius * 0.28));
    N.push(...f.n); U.push(0.5 + Math.cos(angle) * 0.24, 0.5 + Math.sin(angle) * 0.24);
    const center = 18 + k, boundary = [0, ...[0, 1, 2, 3, 4].map(j => 2 + (k * 4 + j) % 16)];
    for (let j = 0; j < boundary.length; j++) I.push(center, boundary[j], boundary[(j + 1) % boundary.length]);
  }
  for (let i = 0; i < 16; i++) I.push(1, 2 + (i + 1) % 16, 2 + i);
  return part(mat, P, N, U, I);
}

function trumpet(mat, c, n, radius, twist) {
  const f = frame(n), P = [], N = [], U = [], I = [], seg = 30;
  P.push(...add(c, mul(f.n, -radius * 0.5)), ...add(c, mul(f.n, -radius * 0.6)));
  N.push(...f.n, ...mul(f.n, -1)); U.push(0.5, 0.1, 0.5, 0.1);
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < seg; i++) {
    const a = i * TAU / seg + twist, r = radius * (ring ? 0.88 + 0.12 * Math.cos(5 * (a - twist)) : 0.32);
    P.push(...place(c, f, Math.cos(a) * r, Math.sin(a) * r, radius * (ring ? 0.13 : -0.22)));
    N.push(...unit(place([0, 0, 0], f, Math.cos(a) * (ring ? 0.2 : -0.45), Math.sin(a) * (ring ? 0.2 : -0.45), 1)));
    U.push(0.5 + Math.cos(a) * r / radius / 2, ring ? 0.95 : 0.3);
  }
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg, a = 2 + i, b = 2 + j, d = a + seg, e = b + seg;
    I.push(0, a, b, a, d, e, a, e, b, 1, e, d);
  }
  return part(mat, P, N, U, I);
}

// A softly tapered interior keeps panicles full between their real projecting florets.
function panicleCore(mat, base, axis, radius, length) {
  const f = frame(axis), P = [], N = [], U = [], I = [], seg = 7;
  const profile = [[0, 0.62], [0.28, 0.58], [0.6, 0.36], [0.87, 0.15]];
  for (let j = 0; j < profile.length; j++) for (let i = 0; i < seg; i++) {
    const a = i * TAU / seg, [t, r] = profile[j];
    P.push(...place(base, f, Math.cos(a) * radius * r, Math.sin(a) * radius * r, length * t));
    N.push(...unit(place([0, 0, 0], f, Math.cos(a), Math.sin(a), radius / length * 0.7)));
    U.push(i / seg, t);
  }
  P.push(...base, ...add(base, mul(axis, length)));
  N.push(...mul(axis, -1), ...axis); U.push(0.5, 0, 0.5, 1);
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg;
    I.push(a, b, b + seg, a, b + seg, a + seg);
  }
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    I.push(28, j, i, 29, 21 + i, 21 + j);
  }
  return part(mat, P, N, U, I);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const x = Math.abs(u - 0.5), vein = Math.abs(((v * 6 - x * 3 + 20) % 1) - 0.5);
      const midrib = x < 0.012 ? 0.78 : 1;
      const side = vein < 0.028 && x < 0.45 ? 0.86 : 1;
      const k = (0.94 + noise(u, v, 12, 57) * 0.055) * midrib * side;
      return PALETTE.white.map(t => t * k);
    }),
    texture(128, (u, v) => {
      const dot = noise(u, v, 28, 570) > 0.87 && v < 0.5 ? 0.86 : 1;
      const fold = 0.96 + 0.035 * Math.cos((u - 0.5) * Math.PI * 5) + noise(u, v, 8, 57) * 0.025;
      return PALETTE.white.map(t => t * dot * fold);
    }),
    woodTexture({ ...WOODS.walnut, grain: 0.055 }, { size: 128, seed: 57, marks: false }),
  ]);
  return sharedTextures;
}

function fit(row, parts) {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], p.box.min[k]); high[k] = Math.max(high[k], p.box.max[k]);
  }
  const size = [row.w, row.h, row.d], scale = size.map((x, k) => x / (high[k] - low[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - low[k]) * scale[k] - (k === 1 ? 0 : size[k] / 2);
        p.normals[i + k] = n[k];
      }
    }
    updateBox(p);
  }
}

export default async function make(row) {
  const s = SPECIES.find(x => row.name.split(' · ')[0] === x.name || row.short.includes(x.key));
  if (!s) throw Error(`nat057: unknown shrub ${row.name}`);
  const spread = /비대칭|넓게/.test(row.name), rand = rng(`${s.key}:${spread ? 'spreading' : 'upright'}`);
  const start = allParts().length;
  const LEAF = 0, FRESH = 1, DARK = 2, BARK = 3, FLOWER = 4, LIGHT = 5, DEEP = 6, GOLD = 7, BUD = 8;
  const materials = [
    { name: `${s.key}:veined-green`, color: linear(s.foliage), texture: 0 },
    { name: `${s.key}:new-leaf`, color: linear(botanical(s.foliage, 0.95, 1.09)), texture: 0 },
    { name: `${s.key}:inner-leaf`, color: linear(botanical(s.foliage, 1.04, 0.85)), texture: 0 },
    { name: 'shared:matte-bark', texture: 2 },
    { name: `${s.key}:petal`, color: linear(s.flower), texture: 1 },
    { name: `${s.key}:petal-light`, color: linear(botanical(s.flower, 0.98, 1.14)), texture: 1 },
    { name: `${s.key}:petal-fold`, color: linear(botanical(s.flower, 1.08, 0.84)), texture: 1 },
    { name: 'shared:pollen', color: linear(botanical(PALETTE.butter, 2.1, 0.94)) },
    { name: `${s.key}:calyx`, color: linear(botanical(s.foliage, 1.08, 0.86)) },
  ];
  const pale = ['snowball', 'panicle'].includes(s.kind), flowerMat = () => rand() < 0.26 ? LIGHT : FLOWER;
  const leafMat = () => rand() < 0.24 ? FRESH : LEAF;
  const arms = s.count + (spread ? 1 : 0), phase = rand() * TAU;
  const flowerHeads = [];

  // Several basal canes, then bent branch forks: a shrub, rather than a single trunk.
  for (let i = 0; i < arms; i++) {
    const a = phase + i * TAU / arms + (rand() - 0.5) * 0.27;
    const reach = (i === 0 ? 0.09 : 0.25 + rand() * 0.11) * (spread && Math.cos(a) > 0 ? 1.15 : 1);
    const end = [Math.cos(a) * reach + (spread ? 0.035 : 0), 0.64 + rand() * 0.15 + (i === 0 ? 0.08 : 0), Math.sin(a) * reach];
    const base = [Math.cos(a) * 0.035, 0, Math.sin(a) * 0.035];
    const elbow = [end[0] * 0.47, 0.32 + rand() * 0.06, end[2] * 0.47];
    twig(BARK, base, elbow, 0.013, 0.01);
    twig(BARK, elbow, end, 0.01, 0.005);
    const n = unit([Math.cos(a) * 0.55, 0.88, Math.sin(a) * 0.55]);
    flowerHeads.push({ c: end, n, a, radius: s.bloom * (0.91 + rand() * 0.17) });

    // Azalea leaf whorls fill the terminal crown underneath the open flowers.
    if (s.kind === 'azalea') for (let k = 0; k < 3; k++) {
      const turn = a + k * TAU / 3, node = add(end, mul(n, -0.065));
      const length = s.leafL * 0.83;
      lamina((i + k) % 3 === 0 ? FRESH : LEAF, node, add(node, [Math.cos(turn) * length, 0.025, Math.sin(turn) * length]), s.leafW * 0.93, s.leaf, (k - 1) * 0.22);
    }

    const leafLevels = ['compound', 'rugose'].includes(s.leaf) ? 2 : 3;
    for (let level = 0; level < leafLevels; level++) {
      const t = 0.22 + level * 0.185;
      const anchor = mix(elbow, end, t), yaw = a + (level % 2 ? 0.7 : -0.7);
      for (const side of [-1, 1]) {
        const q = yaw + side * 1.15, length = s.leafL * (0.87 + rand() * 0.23);
        const direction = [Math.cos(q), 0.18 + rand() * 0.29, Math.sin(q)];
        if (['compound', 'rugose'].includes(s.leaf)) {
          const rachis = add(anchor, mul(direction, 0.17));
          twig(BUD, anchor, rachis, 0.0025, 0.0013);
          const leaflets = level === 0 ? 5 : 3;
          for (let k = 0; k < leaflets; k++) {
            const terminal = k === leaflets - 1;
            const node = mix(anchor, rachis, terminal ? 0.84 : 0.3 + Math.floor(k / 2) * 0.32);
            const turn = q + (terminal ? 0 : (k % 2 ? 1 : -1) * 0.83);
            const tip = add(node, [Math.cos(turn) * length * 0.68, length * (0.15 + rand() * 0.13), Math.sin(turn) * length * 0.68]);
            lamina(leafMat(), node, tip, s.leafW * 0.76, s.leaf, (rand() - 0.5) * 0.45);
          }
        } else {
          const petiole = level === 0 ? add(anchor, mul(direction, 0.027)) : anchor;
          if (level === 0) twig(BUD, anchor, petiole, 0.0025, 0.0015);
          lamina(leafMat(), petiole, add(petiole, mul(direction, length)), s.leafW * (0.9 + rand() * 0.2), s.leaf, (rand() - 0.5) * 0.5);
        }
      }
    }

    // A crossed pair of real leaves fills the branch fork without spherical foliage blobs.
    const cushion = mix(elbow, end, 0.5);
    if (!['mophead', 'snowball'].includes(s.kind)) for (const side of [-1, 1]) {
      const turn = a + side * 1.8, length = s.leafL * 0.86;
      lamina(DARK, cushion, add(cushion, [Math.cos(turn) * length, 0.034, Math.sin(turn) * length]), s.leafW * 0.98, s.leaf, side * 0.2);
    }
    if (s.kind === 'azalea') {
      const c = add(end, [Math.cos(a + 1.1) * 0.10, -0.07, Math.sin(a + 1.1) * 0.10]);
      twig(BARK, mix(elbow, end, 0.7), c, 0.004, 0.002);
      flowerHeads.push({ c, n: unit([Math.cos(a + 0.7), 0.65, Math.sin(a + 0.7)]), a: a + 0.6, radius: s.bloom * 0.88 });
    }
  }

  for (const [headIndex, head] of flowerHeads.entries()) {
    const { c, n, a, radius: r } = head, f = frame(n);
    if (s.kind === 'rose' || s.kind === 'rugosa') {
      // A closed five-point calyx beneath every flower.
      floret(BUD, add(c, mul(n, -0.022)), n, r * 0.56, 5, a);
      const whorls = s.kind === 'rose' ? [1, 0.66, 0.35] : [1];
      for (const [layer, size] of whorls.entries()) for (let k = 0; k < (layer === 2 ? 3 : 5); k++) {
        const angle = a + k * TAU / (layer === 2 ? 3 : 5) + layer * 0.63;
        const base = place(c, f, Math.cos(angle) * r * 0.08, Math.sin(angle) * r * 0.08, layer * r * 0.15);
        const tip = place(c, f, Math.cos(angle) * r * size, Math.sin(angle) * r * size, r * (0.1 + layer * 0.23));
        lamina(layer === 2 ? DEEP : flowerMat(), base, tip, r * size * 1.02, 'petal', 0, n);
      }
      if (s.kind === 'rugosa') {
        oval(GOLD, add(c, mul(n, r * 0.1)), [r * 0.23, r * 0.23, r * 0.08], f, 6, 1);
        for (let k = 0; k < 7; k++) {
          const t = k * TAU / 7;
          oval(GOLD, place(c, f, Math.cos(t) * r * 0.28, Math.sin(t) * r * 0.28, r * 0.15), [r * 0.052, r * 0.052, r * 0.07], f, 5, 1);
        }
      } else oval(DEEP, add(c, mul(n, r * 0.51)), [r * 0.16, r * 0.13, r * 0.16], f, 7, 2);
      if (headIndex % 2 === 0) {
        const bud = add(c, [Math.cos(a + 0.8) * 0.09, -0.07, Math.sin(a + 0.8) * 0.09]);
        twig(BUD, add(c, mul(n, -0.09)), bud, 0.003, 0.002);
        oval(BUD, bud, [0.018, 0.018, 0.028], f, 6, 2);
        oval(DEEP, add(bud, mul(n, 0.017)), [0.016, 0.016, 0.024], f, 6, 2);
      }
    } else if (s.kind === 'mophead' || s.kind === 'snowball') {
      const center = add(c, mul(n, r * 0.3));
      oval(pale ? FLOWER : DEEP, center, [r * 0.63, r * 0.63, r * 0.59], f);
      const count = s.kind === 'snowball' ? 15 : 16;
      for (let k = 0; k < count; k++) {
        const y = 1 - (k + 0.5) / count * 1.73, theta = k * 2.399963 + a;
        const rr = Math.sqrt(1 - y * y), normal = unit(place([0, 0, 0], f, Math.cos(theta) * rr, Math.sin(theta) * rr, y));
        const fc = add(center, mul(normal, r * 0.88));
        mopFloret(k % 5 === 0 ? LIGHT : flowerMat(), fc, normal, r * (s.kind === 'snowball' ? 0.39 : 0.44), rand() * TAU);
        if (k % 2 === 0) oval(pale ? BUD : GOLD, add(fc, mul(normal, r * 0.072)), [r * 0.045, r * 0.045, r * 0.043], frame(normal), 4, 1);
      }
    } else if (s.kind === 'panicle' || s.kind === 'lilac') {
      const axis = unit([n[0] * 0.35, 1, n[2] * 0.35]), pf = frame(axis);
      const length = s.kind === 'lilac' ? 0.255 : 0.31;
      twig(BUD, add(c, mul(axis, -0.035)), add(c, mul(axis, length)), 0.005, 0.001);
      panicleCore(s.kind === 'lilac' ? DEEP : FLOWER, c, axis, r, length);
      const rings = [6, 5, 4, 3, 1];
      for (let level = 0; level < rings.length; level++) {
        const t = level / (rings.length - 1), radius = r * (1 - t * 0.84);
        const mid = add(c, mul(axis, length * t));
        for (let k = 0; k < rings[level]; k++) {
          const angle = k * TAU / rings[level] + a + level * 0.8;
          const normal = unit(place([0, 0, 0], pf, Math.cos(angle) * 0.8, Math.sin(angle) * 0.8, 0.65));
          const fc = place(mid, pf, Math.cos(angle) * radius * 0.7, Math.sin(angle) * radius * 0.7, 0);
          floret(flowerMat(), fc, normal, r * (s.kind === 'lilac' ? 0.49 : 0.56) * (1 - t * 0.38), 4, angle);
        }
      }
    } else {
      trumpet(flowerMat(), c, n, r, a);
      oval(DEEP, add(c, mul(n, -r * 0.34)), [r * 0.2, r * 0.2, r * 0.06], f, 5, 1);
      // Projecting stamens and pollen distinguish open azalea flowers from rose petals.
      for (let k = 0; k < 3; k++) {
        const t = a + k * 0.48, at = place(c, f, Math.cos(t) * r * 0.18, Math.sin(t) * r * 0.18, r * 0.28);
        twig(GOLD, add(c, mul(n, -r * 0.24)), at, r * 0.009, r * 0.008);
        oval(GOLD, at, [r * 0.025, r * 0.025, r * 0.035], f, 4, 1);
      }
    }
  }

  const made = allParts().slice(start);
  fit(row, made);
  const points = made.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 4000) throw Error(`nat057: ${row.short} exceeds point budget (${points})`);
  return { materials, textures: await textures(), bake: { strength: 0.30, far: Math.max(0.07, Math.min(0.16, row.h * 0.12)) } };
}
