// Evergreen ornamentals: five species, each with a basic, spreading and split-stem form.
// Opaque, closed foliage and leaf meshes; the same four small textures serve the whole family.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, k) => a.map(v => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
// Shade and saturate the house palette for living foliage, rather than whitening the greens.
const tint = (base, gain) => base.map((v, i) => v * gain[i] / 255);
const color = (base, k = 1) => [...base.map(v => Math.min(1, v * k)), 1];

const SPECIES = {
  'camellia-japonica': {
    green: tint(PALETTE.sage, [.32, .58, .38]),
    petal: tint(PALETTE.blush, [.91, .36, .40]),
    bark: WOODS.walnut.base, low: .61, high: .80, ry: .17,
    ring: 7, upper: 5, phase: .20, leaf: .084, width: .49, flowers: 9, petals: 7,
  },
  'camellia-sasanqua': {
    green: tint(PALETTE.sage, [.40, .65, .35]),
    petal: tint(PALETTE.blush, [.98, .47, .70]),
    bark: WOODS.oak.base, low: .59, high: .77, ry: .15,
    ring: 8, upper: 4, phase: .70, leaf: .067, width: .38, flowers: 11, petals: 5,
  },
  'euonymus-japonicus': {
    green: tint(PALETTE.sage, [.40, .62, .27]),
    bark: WOODS.walnut.base, low: .59, high: .77, ry: .18,
    ring: 8, upper: 5, phase: .42, leaf: .061, width: .64, paired: true,
  },
  'ilex-rotunda': {
    green: tint(PALETTE.sage, [.29, .56, .37]),
    bark: WOODS.oak.base, low: .67, high: .85, ry: .18,
    ring: 7, upper: 4, phase: .03, leaf: .079, width: .38, berries: 8, bunch: 4,
  },
  'ilex-integra': {
    green: tint(PALETTE.sage, [.35, .51, .30]),
    bark: WOODS.walnut.base, low: .69, high: .85, ry: .205,
    ring: 6, upper: 4, phase: .91, leaf: .088, width: .60, berries: 7, bunch: 3,
  },
};

function randomFrom(key) {
  let seed = 2166136261;
  for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return () => {
    seed |= 0; seed = seed + 0x6d2b79f5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}

function mesh(material, positions, normals, uvs, indices) {
  const part = bounds({ material, positions, normals, uvs, indices });
  allParts().push(part);
  return part;
}

// A smooth, subtly lobed ellipsoid, with cardinal samples for predictable bounds.
function cloud(material, center, radius, phase = 0, seg = 10, rings = 5, organic = .04) {
  const P = [center[0], center[1] + radius[1], center[2]], N = [0, 1, 0], U = [.5, 0], I = [];
  for (let j = 1; j < rings; j++) {
    const t = Math.PI * j / rings, sy = Math.cos(t), sr = Math.sin(t);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, c = Math.cos(a), s = Math.sin(a);
      const ripple = 1 + organic * Math.cos(a * 3 + phase) * sr * sr;
      const q = [sr * c * ripple, sy, sr * s * ripple];
      P.push(...q.map((v, k) => center[k] + v * radius[k]));
      N.push(...unit(q.map((v, k) => v / radius[k])));
      U.push(i / seg * 2, j / rings);
    }
  }
  const bottom = P.length / 3;
  P.push(center[0], center[1] - radius[1], center[2]); N.push(0, -1, 0); U.push(.5, 1);
  for (let i = 0; i < seg; i++) {
    I.push(0, 1 + i + 1, 1 + i);
    const a = 1 + (rings - 2) * (seg + 1) + i;
    I.push(bottom, a, a + 1);
  }
  for (let j = 0; j < rings - 2; j++) for (let i = 0; i < seg; i++) {
    const a = 1 + j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

function branch(material, points, seg = 6) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < points.length; j++) {
    const [p, r] = points[j], prev = points[Math.max(0, j - 1)][0], next = points[Math.min(points.length - 1, j + 1)][0];
    const n = unit(next.map((v, k) => v - prev[k]));
    const x = unit(cross(n, Math.abs(n[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), z = cross(n, x);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      P.push(...add(p, mul(radial, r))); N.push(...radial); U.push(i / seg, j / (points.length - 1) * 2);
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const end of [0, points.length - 1]) {
    const base = P.length / 3, start = end * (seg + 1);
    P.push(...points[end][0]); N.push(0, end ? 1 : -1, 0); U.push(.5, .5);
    for (let i = 0; i < seg; i++) I.push(...(end ? [base, start + i, start + i + 1] : [base, start + i + 1, start + i]));
  }
  return mesh(material, P, N, U, I);
}

function frame(normal) {
  const n = unit(normal), x = unit(cross(Math.abs(n[1]) > .92 ? [0, 0, 1] : [0, 1, 0], n));
  return { n, x, y: cross(n, x) };
}

// A closed, softly folded oval. Geometry supplies the silhouette; the texture supplies veins.
function leaf(material, at, direction, normal, length, width, obovate = false) {
  const along = unit(direction), projection = along.reduce((sum, v, i) => sum + v * normal[i], 0);
  const n = unit(normal.map((v, i) => v - along[i] * projection)), side = unit(cross(along, n));
  const P = [], N = [], U = [], I = [];
  const shape = obovate
    ? [[0, -.5], [.34, -.30], [.50, .10], [.33, .40], [0, .5], [-.33, .40], [-.50, .10], [-.34, -.30]]
    : [[0, -.5], [.34, -.32], [.5, -.04], [.34, .28], [0, .5], [-.34, .28], [-.5, -.04], [-.34, -.32]];
  for (const sign of [1, -1]) {
    const start = P.length / 3;
    P.push(...add(at, mul(n, length * .07 * sign))); N.push(...mul(n, sign)); U.push(.5, .5);
    for (const [u, v] of shape) {
      P.push(...add(add(at, mul(side, u * width)), mul(along, v * length)));
      N.push(...unit(add(mul(n, sign), mul(side, u * .6)))); U.push(u + .5, v + .5);
    }
    for (let i = 0; i < shape.length; i++) {
      const a = start + 1 + i, b = start + 1 + (i + 1) % shape.length;
      I.push(...(sign > 0 ? [start, a, b] : [start, b, a]));
    }
  }
  return mesh(material, P, N, U, I);
}

// One watertight scalloped corolla. No transparent quads and no individual high-poly petals.
function flower(at, normal, radius, petals, double, phase) {
  const { n, x, y } = frame(normal), P = [], N = [], U = [], I = [], seg = petals * 4;
  P.push(...add(at, mul(n, radius * .07))); N.push(...n); U.push(.5, .5);
  for (const ring of [0, 1]) for (let i = 0; i < seg; i++) {
    const a = TAU * i / seg + phase, scallop = petals === 7 ? .09 : .16;
    const wave = 1 - scallop + scallop * Math.cos(petals * (a - phase));
    const r = radius * (ring ? wave : .44), rise = radius * (ring ? .16 + .10 * wave : -.03);
    const radial = add(mul(x, Math.cos(a)), mul(y, Math.sin(a)));
    P.push(...add(add(at, mul(radial, r)), mul(n, rise)));
    N.push(...unit(add(n, mul(radial, ring ? -.20 : .14))));
    U.push(.5 + Math.cos(a) * r / radius * .49, .5 + Math.sin(a) * r / radius * .49);
  }
  for (let i = 0; i < seg; i++) {
    const a = 1 + i, b = 1 + (i + 1) % seg, c = 1 + seg + i, d = 1 + seg + (i + 1) % seg;
    I.push(0, a, b, a, c, d, a, d, b);
  }
  const back = P.length / 3;
  P.push(...add(at, mul(n, -radius * .08))); N.push(...mul(n, -1)); U.push(.5, .5);
  for (let i = 0; i < seg; i++) I.push(back, 1 + seg + (i + 1) % seg, 1 + seg + i);
  mesh(5, P, N, U, I);
  if (double) {
    for (let i = 0; i < 5; i++) {
      const a = TAU * i / 5 + phase + .34, radial = add(mul(x, Math.cos(a)), mul(y, Math.sin(a)));
      leaf(6, add(add(at, mul(radial, radius * .28)), mul(n, radius * .20)), radial, n, radius * .85, radius * .56, true);
    }
  }
  cloud(7, add(at, mul(n, radius * .29)), [radius * .30, radius * .30, radius * .30], 0, 6, 3, 0);
}

let textureSet;
async function textures() {
  // Neutral value textures are tinted by species materials. Seeds and bytes are shared by all 15 assets.
  return textureSet ??= Promise.all([
    texture(128, (u, v) => {
      const row = Math.floor(v * 10), fu = ((u * 12 + (row % 2) * .5) % 1) - .5, fv = ((v * 10) % 1) - .5;
      const oval = fu * fu * 4 + fv * fv * 2.5, vein = Math.abs(fu + fv * .18) < .026 && oval < .8;
      const k = 241 + (fbm(u, v, 6, 720) - .5) * 7 - (oval > .78 && oval < 1 ? 8 : 0) - (vein ? 6 : 0);
      return [k, k, k];
    }),
    texture(128, (u, v) => {
      const mid = Math.abs(u - .5), venule = Math.abs(((v * 6 - Math.abs(u - .5) * 3.3) % 1 + 1) % 1 - .5);
      const k = 242 - mid * 16 - (mid < .014 ? 26 : 0) - (venule < .022 && mid > .025 ? 13 : 0) + (fbm(u, v, 8, 721) - .5) * 7;
      return [k, k, k];
    }),
    texture(128, (u, v) => {
      const w = u + .014 * Math.sin(v * TAU * 3), groove = Math.pow(.5 + .5 * Math.cos(w * TAU * 12), 12);
      const k = .91 - groove * .18 + (fbm(u, v, 8, 722) - .5) * .09;
      return WOODS.oak.base.map(x => x * k);
    }),
    texture(128, (u, v) => {
      const r = Math.hypot(u - .5, v - .5), a = Math.atan2(v - .5, u - .5);
      const k = 244 - 15 * r + Math.sin(a * 31 + r * 20) * 3 - (fbm(u, v, 12, 723) > .76 ? 10 : 0);
      return [k, k, k];
    }),
  ]);
}

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
        p.normals[i + k] = n[k];
      }
    }
    bounds(p);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(s => row.short.includes(s));
  if (!key) throw Error('nat072: unrecognized species ' + row.short);
  const s = SPECIES[key], broad = /넓어진/.test(row.name) || /-002-v1$/.test(row.short);
  const split = /갈라진/.test(row.name) || /-003-v1$/.test(row.short), tall = key.startsWith('ilex');
  const rng = randomFrom(key + ':' + (broad ? 'spreading' : split ? 'split' : 'basic'));
  const start = allParts().length, clumps = [], phase = s.phase + rng() * .35;
  const trunkTop = tall ? .57 : .45, root = [.006, .012, -.006];
  const bend = [(rng() - .5) * .04, trunkTop, (rng() - .5) * .03];
  const barkFactor = s.bark.map((v, i) => v / WOODS.oak.base[i]);
  const pink = s.petal || tint(PALETTE.clay, [1, .43, .30]);
  const materials = [
    { name: key + ' mature foliage', texture: 0, color: color(s.green) },
    { name: key + ' sunlit foliage', texture: 0, color: color(s.green, 1.13) },
    { name: key + ' leaf veins', texture: 1, color: color(s.green, 1.10) },
    { name: key + ' young leaves', texture: 1, color: color(s.green, 1.38) },
    { name: 'warm ridged bark', texture: 2, color: [...barkFactor, 1] },
    { name: key + ' corolla or ripe fruit', texture: 3, color: color(pink) },
    { name: key + ' petal folds', texture: 3, color: color(pink, .88) },
    { name: 'golden pollen', texture: 3, color: color(tint(PALETTE.butter, [1, .86, .37])) },
  ];
  const forkBase = split ? [.005, tall ? .22 : .15, 0] : bend;
  branch(4, [[root, .032], [[-.003, .10, 0], .023], [forkBase, split ? .025 : .014]], 7);
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5 + phase, extent = .058 + rng() * .015;
    branch(4, [[[root[0], .055, root[2]], .014], [[Math.cos(a) * extent * .6, .021, Math.sin(a) * extent * .6], .009], [[Math.cos(a) * extent, .009, Math.sin(a) * extent], .0025]], 5);
  }
  if (split) {
    for (const side of [-1, 1]) {
      branch(4, [[forkBase, .023], [[side * .085, trunkTop - .04, side * .025], .018], [[side * .19, trunkTop + .12 + side * .04, .015], .011]], 7);
    }
  }
  const makeClump = (x, y, z, rx, ry, rz, i) => {
    if (split) { x += x > 0 ? .055 : -.045; y += x > 0 ? .065 : -.03; }
    const c = [x, y, z], r = [rx, ry, rz], material = i % 4 === 1 ? 1 : 0;
    cloud(material, c, r, rng() * TAU, 10, 5, .075);
    clumps.push({ c, r });
    const anchor = split ? [x > 0 ? .19 : -.19, trunkTop + .12 + (x > 0 ? .04 : -.04), .015] : bend;
    const tip = [x * .95, y - ry * .12, z * .95];
    branch(4, [[anchor, tall ? .012 : .010], [mix(anchor, tip, .56).map((v, k) => k === 1 ? v + .02 : v), .008], [tip, .0035]], 5);
  };
  const count = s.ring + (broad ? 2 : 0);
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count + phase + (rng() - .5) * .16;
    const reach = (broad ? .37 : .33) * (.91 + rng() * .18), y = s.low + Math.sin(a * 2 + phase) * .028 + (rng() - .5) * .055;
    const radius = key === 'ilex-integra' ? .183 : key === 'euonymus-japonicus' ? .17 : .166;
    makeClump(Math.cos(a) * reach, y, Math.sin(a) * reach, radius * (.93 + rng() * .15), s.ry * (.88 + rng() * .22), radius * (1.02 + rng() * .13), i);
  }
  const upperCount = s.upper + (broad ? 1 : 0);
  for (let i = 0; i < upperCount; i++) {
    const a = TAU * i / upperCount + phase + .43, spread = broad ? .255 : .215;
    const radius = .148 + rng() * .025;
    makeClump(Math.cos(a) * spread, s.high + (rng() - .5) * .075, Math.sin(a) * spread, radius, tall ? .165 : .16, radius * 1.03, i + count);
  }
  makeClump(split ? .065 : -.025, s.high + .015, -.065, .168, .165, .17, count + upperCount);

  // Leaf sprays sit in the outer clump skin. Leaves always remain a real green.
  const leavesPerClump = 4;
  for (let i = 0; i < clumps.length; i++) {
    const { c, r } = clumps[i], a0 = Math.atan2(c[2], c[0]);
    for (let j = 0; j < leavesPerClump; j++) {
      const a = a0 + (j - 1) * .94 + (rng() - .5) * .4, yy = .2 + rng() * .65, rr = Math.sqrt(1 - yy * yy);
      const n = [Math.cos(a) * rr, yy, Math.sin(a) * rr];
      const len = s.leaf * (1.05 + rng() * .34), wide = len * s.width;
      const side = j % 2 === 0
        ? unit([Math.cos(a) - Math.sin(a) * .30, .25 + rng() * .35, Math.sin(a) + Math.cos(a) * .30])
        : unit([-Math.sin(a), .22 + rng() * .35, Math.cos(a)]);
      const leafNormal = j % 2 === 0 ? unit([Math.cos(a) * .18, 1, Math.sin(a) * .18]) : n;
      const at = add(c.map((v, k) => v + n[k] * r[k] * .98), mul(side, len * .20));
      leaf(j % 3 === 0 ? 3 : 2, at, side, leafNormal, len, wide, key === 'ilex-integra' || s.paired);
      if (s.paired && j % 2 === 0) leaf(2, add(at, mul(side, len * .56)), mul(side, -1), leafNormal, len * .83, wide * .83, true);
    }
  }

  if (s.flowers) {
    const flowers = s.flowers + (broad ? 2 : 0);
    for (let i = 0; i < flowers; i++) {
      const a = TAU * i / flowers + phase;
      const idx = i % 3 === 2 ? count + (i % upperCount) : i % count, { c, r } = clumps[idx];
      const direction = Math.atan2(c[2], c[0]);
      const n = unit([Math.cos(direction), .40 + rng() * .46, Math.sin(direction)]);
      const at = c.map((v, k) => v + n[k] * r[k] * 1.055);
      flower(at, n, key === 'camellia-japonica' ? .039 : .032, s.petals, key === 'camellia-japonica' && i % 3 === 0, a);
    }
    for (let i = 0; i < 4; i++) {
      const { c, r } = clumps[(i * 3 + 1) % count], a = Math.atan2(c[2], c[0]);
      const at = add(c, [Math.cos(a) * r[0] * .91, r[1] * .45, Math.sin(a) * r[2] * .91]);
      cloud(6, at, [.010, .014, .010], a, 6, 3, 0);
    }
  }
  if (s.berries) {
    for (let i = 0; i < s.berries; i++) {
      const { c, r } = clumps[i % count], a = Math.atan2(c[2], c[0]), at = add(c, [Math.cos(a) * r[0] * .94, -.008, Math.sin(a) * r[2] * .94]);
      branch(4, [[add(at, [0, .025, 0]), .002], [at, .001]], 4);
      for (let j = 0; j < s.bunch; j++) {
        const t = TAU * j / s.bunch + phase, p = add(at, [Math.cos(t) * .012, Math.sin(t) * .011, j % 2 * .008]);
        cloud(5, p, [.010, .010, .010], t, 6, 3, 0);
      }
    }
  }
  const made = allParts().slice(start);
  fit(made, row);
  const points = made.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 4000) throw Error('nat072 point budget exceeded: ' + points);
  return { materials, textures: await textures(), bake: { strength: .30, far: Math.min(.28, row.h * .075) } };
}
