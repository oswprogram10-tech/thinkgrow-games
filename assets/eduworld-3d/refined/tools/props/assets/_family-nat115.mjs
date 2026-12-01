// Six bamboo habits: opaque, curved leaf blades and jointed culms, without alpha cards.
// All colours are shades of the shared palette. All six reuse the same three images.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const SHAFT = 0, NODE = 1, LEAF = 2, FRESH = 3, SHADE = 4, SHEATH = 5;
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const green = (r, g, b) => mul(PALETTE.sage, [r, g, b]);

const HABITS = [
  {
    match: /왕대/, key: 'phyllostachys-bambusoides', stems: 5, joints: 8, sides: 8,
    radius: 0.017, spread: 0.095, lean: 0.065, layers: 5, leafCount: 6, tipLeaves: 5,
    leafLength: 0.17, leafWidth: 0.24, droop: 0.10, angle: 0.16,
    leaf: green(0.62, 0.84, 0.43), shaft: green(0.44, 0.66, 0.31), node: green(0.64, 0.80, 0.45),
  },
  {
    match: /검은/, key: 'phyllostachys-nigra', stems: 6, joints: 8, sides: 7,
    radius: 0.012, spread: 0.12, lean: 0.08, layers: 5, leafCount: 6, tipLeaves: 5,
    leafLength: 0.15, leafWidth: 0.235, droop: 0.13, angle: 0.71,
    leaf: green(0.50, 0.75, 0.39),
    shaft: mul(mix(PALETTE.charcoal, PALETTE.sage, 0.12), [0.65, 0.75, 0.59]),
    node: mul(mix(PALETTE.charcoal, PALETTE.brass, 0.24), [0.76, 0.84, 0.64]),
  },
  {
    match: /황금/, key: 'phyllostachys-aurea', stems: 5, joints: 8, sides: 8,
    radius: 0.014, spread: 0.105, lean: 0.075, layers: 5, leafCount: 6, tipLeaves: 5,
    leafLength: 0.17, leafWidth: 0.24, droop: 0.09, angle: 1.18,
    leaf: green(0.68, 0.85, 0.38), shaft: mul(PALETTE.brass, [1.08, 1.05, 0.78]),
    node: mul(PALETTE.butter, [0.90, 0.87, 0.52]),
  },
  {
    match: /굵은/, key: 'bambusa-multiplex', stems: 5, joints: 9, sides: 8,
    radius: 0.021, spread: 0.115, lean: 0.09, layers: 5, leafCount: 7, tipLeaves: 4,
    leafLength: 0.17, leafWidth: 0.27, droop: 0.08, angle: 2.13,
    leaf: green(0.51, 0.78, 0.34), shaft: green(0.48, 0.66, 0.32), node: green(0.68, 0.81, 0.44),
    thick: true,
  },
  {
    match: /분수/, key: 'fargesia-rufa', stems: 7, joints: 7, sides: 6,
    radius: 0.009, spread: 0.065, lean: 0.21, layers: 4, leafCount: 6, tipLeaves: 4,
    leafLength: 0.16, leafWidth: 0.23, droop: 0.22, angle: 2.83,
    leaf: green(0.66, 0.88, 0.46), shaft: green(0.55, 0.78, 0.36), node: green(0.73, 0.86, 0.49),
    fountain: true,
  },
  {
    match: /사사/, key: 'sasa-palmata', stems: 9, joints: 4, sides: 6,
    radius: 0.01, spread: 0.23, lean: 0.09, layers: 3, leafCount: 4, tipLeaves: 3,
    leafLength: 0.33, leafWidth: 0.40, droop: 0.12, angle: 0.37,
    leaf: green(0.48, 0.75, 0.37), shaft: green(0.41, 0.61, 0.30), node: green(0.65, 0.77, 0.43),
    sasa: true,
  },
];

function randomFrom(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.codePointAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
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

function part(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

// A swept low-sided tube. Its circular normals make even the six-sided twigs soft.
function tube(material, rings, sides, { caps = false, vScale = 1 } = {}) {
  const P = [], N = [], U = [], I = [];
  rings.forEach(({ p, r, v = 0 }, j) => {
    const tangent = norm(sub(rings[Math.min(j + 1, rings.length - 1)].p, rings[Math.max(0, j - 1)].p));
    const x = norm(cross(Math.abs(tangent[1]) > 0.85 ? [0, 0, 1] : [0, 1, 0], tangent));
    const z = norm(cross(tangent, x));
    for (let s = 0; s <= sides; s++) {
      const a = s / sides * TAU, n = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      P.push(...add(p, mul(n, r))); N.push(...n); U.push(s / sides, v * vScale);
    }
  });
  for (let j = 0; j < rings.length - 1; j++) for (let s = 0; s < sides; s++) {
    const a = j * (sides + 1) + s, b = a + sides + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  if (caps) for (const end of [0, rings.length - 1]) {
    const p = rings[end].p, direction = norm(sub(rings[end ? end : 0].p, rings[end ? end - 1 : 1].p));
    const center = P.length / 3, base = end * (sides + 1);
    P.push(...p); N.push(...direction); U.push(0.5, 0.5);
    for (let s = 0; s < sides; s++) I.push(...(end ? [center, base + s, base + s + 1] : [center, base + s + 1, base + s]));
  }
  return part(material, P, N, U, I);
}

// A closed, gently folded lanceolate blade, real green on both sides.
// The central ridge, rolled edges, bowed tip and continuous UV vein remain visible up close.
function blade(material, origin, direction, length, width, roll, droop, thickness) {
  const e = norm(direction), side = norm(cross(e, [0, 1, 0]));
  const up = norm(cross(side, e));
  const lateral = add(mul(side, Math.cos(roll)), mul(up, Math.sin(roll)));
  const normal = norm(cross(lateral, e));
  const P = [], U = [], I = [], N = [];
  const stations = width / length > 0.30
    ? [[0.17, 0.59], [0.39, 1], [0.65, 0.92], [0.86, 0.50]]
    : [[0.31, 1], [0.68, 0.82]];
  const layout = [[0, 0]], top = [0, 2, 1, 0, 3, 2];
  for (const [t, breadth] of stations) layout.push([t, -breadth], [t, 0], [t, breadth]);
  layout.push([1, 0]);
  for (let j = 0; j < stations.length - 1; j++) {
    const a = 1 + j * 3, b = a + 3;
    top.push(a, a + 1, b + 1, a, b + 1, b, a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
  }
  const tip = layout.length - 1, last = tip - 3;
  top.push(last, last + 1, tip, last + 1, last + 2, tip);
  for (const face of [1, -1]) for (const [t, lateralWidth] of layout) {
    const arch = length * (0.075 * Math.sin(Math.PI * t) - droop * t * t);
    const fold = (1 - Math.abs(lateralWidth)) * width * 0.10 * Math.sin(Math.PI * t);
    const point = add(add(add(origin, mul(e, length * t)), mul(lateral, width * lateralWidth / 2)), mul(normal, arch + fold + face * thickness / 2));
    P.push(...point); U.push(0.5 + lateralWidth * 0.5, 1 - t);
    const n = norm(add(add(mul(normal, face), mul(lateral, lateralWidth * 0.24 * face)), mul(e, (droop * 2 * t - 0.075 * Math.PI * Math.cos(Math.PI * t)) * face)));
    N.push(...n);
  }
  I.push(...top);
  const faceSize = layout.length;
  for (let i = 0; i < top.length; i += 3) I.push(top[i] + faceSize, top[i + 2] + faceSize, top[i + 1] + faceSize);
  const left = stations.map((_, j) => 1 + j * 3), right = stations.map((_, j) => 3 + j * 3).reverse();
  const edge = [0, ...left, tip, ...right];
  for (let i = 0; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length];
    I.push(a, b, b + faceSize, a, b + faceSize, a + faceSize);
  }
  return part(material, P, N, U, I);
}

function sheath(origin, radius, angle, h) {
  const out = [Math.cos(angle), 0, Math.sin(angle)], side = [-out[2], 0, out[0]];
  const c = add(origin, mul(out, radius * 0.99));
  const points = [
    add(c, mul(side, -radius * 0.63)), add(c, mul(side, radius * 0.63)),
    add(add(c, mul(out, radius * 0.36)), [0, h * 0.56, 0]),
    add(add(c, mul(out, radius * 0.64)), [0, h, 0]),
  ];
  const P = [], N = [], U = [];
  for (const sign of [1, -1]) points.forEach((p, i) => {
    P.push(...add(p, mul(out, sign * 0.0008))); N.push(...mul(out, sign));
    U.push(i === 0 ? 0 : i === 1 ? 1 : 0.5, i < 2 ? 1 : i === 2 ? 0.5 : 0);
  });
  return part(SHEATH, P, N, U, [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
}

// Tint in linear space so a palette shade has its intended sRGB colour after texture sampling.
const linear = (v) => v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4;
const tint = (color, base) => [...color.map((v, k) => Math.max(0, Math.min(1, linear(v) / linear(base[k])))), 1];

let sharedTextures;
function familyTextures() {
  sharedTextures ??= (async () => {
    const leaves = await texture(256, (u, v) => {
      const x = Math.abs(u - 0.5), edge = 1 - 0.11 * (x * 2) ** 2;
      const midrib = x < 0.013 ? 1.11 : x < 0.027 ? 0.96 : 1;
      const veins = Math.cos((v * 19 + x * 2.4) * TAU) > 0.94 ? 0.955 : 1;
      const fine = Math.cos(u * TAU * 32) * 0.012;
      return mul(PALETTE.sage, edge * midrib * veins * (0.985 + 0.035 * fbm(u, v, 5, 115)) + fine);
    }, { quality: 90 });
    const culm = await texture(128, (u, v) => {
      const grain = 0.022 * Math.cos((u * 27 + noise(u, v, 5, 211) * 0.12) * TAU);
      const soft = (fbm(u * 0.08, v, 6, 317) - 0.5) * 0.035;
      return mul(PALETTE.ivory, 0.97 + grain + soft);
    });
    const paper = await texture(128, (u, v) => {
      const fibres = Math.cos((u * 41 + v * 0.7) * TAU) * 0.035;
      return mul(PALETTE.sand, 0.96 + fibres + (fbm(u, v, 8, 419) - 0.5) * 0.045);
    });
    return [leaves, culm, paper];
  })();
  return sharedTextures;
}

function fitToCatalog(row, first) {
  const parts = allParts().slice(first), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds the family budget`);
}

export default async function make(row) {
  const look = HABITS.find((habit) => habit.match.test(row.name));
  if (!look) throw Error(`Unknown bamboo habit: ${row.name}`);
  const first = allParts().length, random = randomFrom(`${look.key}/${row.name}/${row.short}`);
  const W = row.w, D = row.d, H = row.h;
  const tone = () => { const n = random(); return n < 0.20 ? FRESH : n < 0.42 ? SHADE : LEAF; };

  function spray(start, angle, layer, terminal = false) {
    const outward = [Math.cos(angle), 0, Math.sin(angle)];
    const length = (look.sasa ? W * 0.12 : W * (0.22 + random() * 0.035)) * (terminal ? 0.46 : 1 - layer * 0.14);
    const rise = H * (terminal ? 0.10 : look.sasa ? 0.035 : 0.06 + random() * 0.015);
    const sag = H * (look.fountain ? 0.065 : look.sasa ? 0.015 : 0.022);
    const at = (t) => add(add(start, mul(outward, length * t)), [0, rise * t - sag * t * t, 0]);
    tube(SHAFT, [0, 0.52, 1].map((t) => ({ p: at(t), r: H * (look.sasa ? 0.003 : 0.0024) * (1 - t * 0.72), v: t })), 5);
    const count = terminal ? look.tipLeaves : look.leafCount;
    for (let i = 0; i < count; i++) {
      const t = 0.19 + (i / Math.max(1, count - 1)) * 0.81;
      const side = i % 2 ? 1 : -1;
      const theta = angle + (i === count - 1 ? 0.10 : side * (0.60 + random() * 0.40));
      const elevation = (terminal ? 0.32 : 0.13) - t * (look.fountain ? 0.42 : 0.22) + (random() - 0.5) * 0.22;
      const dir = [Math.cos(theta), elevation, Math.sin(theta)];
      const leafLength = H * look.leafLength * (0.79 + random() * 0.30) * (terminal ? 0.83 : 1);
      blade(tone(), at(t), dir, leafLength, leafLength * look.leafWidth * (0.9 + random() * 0.18),
        side * (0.28 + random() * 0.55), look.droop, H * 0.00065);
    }
  }

  for (let i = 0; i < look.stems; i++) {
    const a = look.angle + i * 2.399963 + (random() - 0.5) * 0.36;
    const distance = i === 0 ? 0.18 : 0.62 + random() * 0.38;
    const base = [Math.cos(a) * W * look.spread * distance, 0, Math.sin(a) * D * look.spread * distance];
    const height = H * (look.sasa ? (i === 0 ? 0.87 : 0.54 + random() * 0.34) : i === 0 ? 0.93 : 0.72 + random() * 0.20);
    const outward = a + (random() - 0.5) * 0.5;
    const lean = [(Math.cos(outward) * W * look.lean), 0, (Math.sin(outward) * D * look.lean)];
    const wobble = (random() - 0.5) * H * 0.035;
    const centerAt = (t) => add(add(base, mul(lean, t * t * (look.fountain ? 1.15 : 1))),
      [Math.sin(t * Math.PI) * wobble, height * (t - (look.fountain ? 0.13 * t ** 4 : 0)), Math.sin(t * Math.PI) * wobble * 0.45]);
    const radius = H * look.radius * (0.85 + random() * 0.20);
    const radiusAt = (t) => radius * (1 - t * 0.64);
    const rings = [];
    for (let j = 0; j <= look.joints * 2; j++) {
      const t = j / (look.joints * 2);
      rings.push({ p: centerAt(t), r: radiusAt(t) * (j % 2 ? 0.965 : 1), v: t * look.joints });
    }
    tube(SHAFT, rings, look.sides, { caps: true });
    for (let j = 1; j < look.joints; j++) {
      const t = j / look.joints, half = H * (look.thick ? 0.0048 : 0.0031) / height;
      tube(NODE, [-1, 0, 1].map((s) => ({
        p: centerAt(t + half * s), r: radiusAt(t) * (s === 0 ? (look.thick ? 1.27 : 1.17) : 1.03), v: (s + 1) / 2,
      })), look.sides);
      if (j <= 2) sheath(centerAt(t), radiusAt(t), a + j * 0.83, H * (look.sasa ? 0.05 : 0.032));
    }
    for (let layer = 0; layer < look.layers; layer++) {
      const progress = layer / Math.max(1, look.layers - 1);
      // Real bamboo branches emerge at a node, not halfway along an internode.
      const t = (look.joints - look.layers + layer) / look.joints;
      const angle = a + (look.fountain ? (layer % 2 ? 0.7 : -0.7) : layer * (look.sasa ? 2.4 : 2.18)) + (random() - 0.5) * 0.65;
      spray(centerAt(t), angle, progress);
    }
    spray(centerAt(0.955), a + 1.3 + random() * 0.5, 1, true);
  }

  fitToCatalog(row, first);
  return {
    materials: [
      { name: `${look.key} · satin-matte striated culm`, texture: 1, color: tint(look.shaft, PALETTE.ivory) },
      { name: 'Rounded bamboo node collars', texture: 1, color: tint(look.node, PALETTE.ivory) },
      { name: 'Green folded blades with parallel veins', texture: 0, color: tint(look.leaf, PALETTE.sage) },
      { name: 'Fresh leaf tips', texture: 0, color: tint(mul(look.leaf, [1.08, 1.055, 1.07]), PALETTE.sage) },
      { name: 'Mature shaded leaves', texture: 0, color: tint(mul(look.leaf, [0.86, 0.91, 0.85]), PALETTE.sage) },
      { name: 'Small papery culm sheaths', texture: 2, color: tint(mul(PALETTE.sand, [0.78, 0.75, 0.54]), PALETTE.sand) },
    ],
    textures: await familyTextures(),
    bake: { rays: 32, far: Math.min(0.36, H * 0.09), strength: 0.25 },
  };
}
