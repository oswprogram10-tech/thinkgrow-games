// Five poplars, three catalog habits each. Opaque foliage, shared two-image atlas,
// smooth economical crowns, folded species-specific leaves and textured bark.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, b) => a.map((v, i) => v * (Array.isArray(b) ? b[i] : b));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
function random(seed) {
  let a = seed >>> 0;
  return () => { a += 0x6d2b79f5; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// All pigments originate in the house palette. Channel shading gives the sage
// natural chlorophyll saturation rather than whitening it into mint or grey.
const SPECIES = [
  { key: 'davidiana', name: '사시나무', green: mul(PALETTE.sage, [0.62, 0.85, 0.41]), bark: 0, phase: 0.2, crown: 0.60, tiers: [[6, .24, .171, .158], [7, .28, .174, .169], [4, .16, .163, .150]] },
  { key: 'tomentiglandulosa', name: '은사시나무', green: mul(PALETTE.sage, [0.58, 0.80, 0.48]), bark: 0, phase: 1.5, crown: 0.61, tiers: [[5, .21, .170, .174], [6, .25, .173, .180], [4, .14, .155, .160]] },
  { key: 'maximowiczii', name: '황철나무', green: mul(PALETTE.sage, [0.66, 0.82, 0.34]), bark: 1, phase: 2.7, crown: 0.58, tiers: [[5, .25, .188, .149], [7, .27, .189, .163], [3, .15, .188, .145]] },
  { key: 'nigra-var-italica', name: '양버들', green: mul(PALETTE.sage, [0.49, 0.76, 0.34]), bark: 1, phase: 0.8, crown: 0.31, column: true },
  { key: 'deltoides', name: '미루나무', green: mul(PALETTE.sage, [0.48, 0.79, 0.44]), bark: 1, phase: 3.6, crown: 0.57, tiers: [[7, .28, .184, .139], [6, .30, .193, .151], [4, .17, .176, .132]] },
];

let atlasPromise;
function atlases() {
  return atlasPromise ??= Promise.all([
    texture(256, (u, v) => {
      const s = Math.min(4, Math.floor(u * 5)), x = (u * 5) % 1;
      const detail = v >= 0.5, y = (v * 2) % 1;
      const mottling = (noise(x, y, 8, 910 + s) - 0.5) * 0.07;
      let k = 1 + mottling;
      if (detail) {
        // A midrib, pairs of curving veins and a darker rounded blade edge.
        const rib = Math.exp(-Math.pow((x - 0.5) / 0.017, 2));
        const branch = Math.abs(((y + Math.abs(x - 0.5) * 0.95) * 5) % 1 - 0.5);
        k += rib * 0.20 + (branch < 0.035 ? 0.095 : 0);
        k -= Math.pow(Math.abs(x - 0.5) * 2, 3) * 0.12;
      } else {
        // Irregular small patches, never horizontal stripes around the crown.
        k += (noise(x, y, 21, 941 + s) - 0.5) * 0.055;
        k += (noise(x, y, 5, 954 + s) - 0.5) * 0.045;
      }
      return mul(SPECIES[s].green, k);
    }, { quality: 90 }),
    texture(128, (u, v) => {
      const pale = u < 0.5, x = (u * 2) % 1;
      const base = pale ? mix(WOODS.birch.base, PALETTE.sage, 0.24) : mix(WOODS.oak.base, WOODS.walnut.base, 0.48);
      let k = 1 + (noise(x, v, 16, 908) - 0.5) * 0.09;
      if (pale) {
        const row = Math.floor(v * 15), xx = (x + noise(row / 16, 0.2, 16, 913)) % 1;
        if (Math.abs(v * 15 % 1 - 0.46) < 0.04 && xx > 0.25 && xx < 0.58) k *= 0.60;
        const eye = Math.pow((x - 0.70) / 0.115, 2) + Math.pow((v - 0.62) / 0.047, 2);
        if (eye > 0.65 && eye < 1.25) k *= 0.58;
      } else {
        const line = Math.sin((x * 9 + noise(x, v, 5, 920) * 0.38) * TAU);
        k -= Math.pow(Math.max(0, line), 12) * 0.19;
        if (noise(x, v, 32, 916) > 0.76) k *= 0.95;
      }
      return mul(base, k);
    }, { quality: 89 }),
  ]);
}

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  p.box = { min, max }; return p;
}
function mesh(material) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  allParts().push(p); return p;
}
function uvLeaf(species, u, v, detail = false) {
  return [(species + 0.025 + u * 0.95) / 5, (detail ? 0.505 : 0.005) + v * 0.485];
}
function ellipsoid(material, center, radius, species, seed, small = false, bark = false) {
  const p = mesh(material), n = small ? 7 : 9, rings = small ? 4 : 6;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= n; i++) {
    const phi = j / rings * Math.PI, theta = i / n * TAU;
    const ripple = 1 + Math.sin(theta * 3 + seed + Math.sin(phi * 3) * .24) * Math.sin(phi) * 0.065;
    const q = [Math.sin(phi) * Math.cos(theta) * ripple, Math.cos(phi), Math.sin(phi) * Math.sin(theta) * ripple];
    p.positions.push(...add(center, mul(q, radius)));
    p.normals.push(...unit(q.map((a, k) => a / radius[k])));
    p.uvs.push(...(bark ? [(species + i / n * 0.94 + 0.03) / 2, j / rings] : uvLeaf(species, i / n, j / rings)));
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < n; i++) {
    const a = j * (n + 1) + i, b = a + n + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return bounds(p);
}

function limb(material, points, radii, bark, sides = 8) {
  const p = mesh(material);
  for (let j = 0; j < points.length; j++) {
    const tangent = unit(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const u = unit(cross(Math.abs(tangent[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0], tangent)), v = cross(tangent, u);
    const taper = j < radii.length - 1 ? (radii[j] - radii[j + 1]) / Math.hypot(...sub(points[j + 1], points[j])) : 0;
    for (let i = 0; i <= sides; i++) {
      const t = i / sides * TAU, radial = add(mul(u, Math.cos(t)), mul(v, Math.sin(t)));
      p.positions.push(...add(points[j], mul(radial, radii[j])));
      p.normals.push(...unit(add(radial, mul(tangent, taper))));
      p.uvs.push((bark + 0.025 + i / sides * 0.95) / 2, points[j][1] / 2.3);
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const end of [0, points.length - 1]) {
    const at = p.positions.length / 3;
    p.positions.push(...points[end]); p.normals.push(0, end === 0 ? -1 : 1, 0); p.uvs.push((bark + 0.5) / 2, 0.5);
    const base = end * (sides + 1);
    for (let i = 0; i < sides; i++) p.indices.push(...(end === 0 ? [at, base + i + 1, base + i] : [at, base + i, base + i + 1]));
  }
  return bounds(p);
}

const BLADES = [
  [[0, .55], [-.31, .44], [-.49, .18], [-.50, -.12], [-.33, -.40], [0, -.52], [.33, -.40], [.50, -.12], [.49, .18], [.31, .44]],
  [[0, .57], [-.23, .38], [-.48, .30], [-.37, -.03], [-.42, -.24], [0, -.51], [.42, -.24], [.37, -.03], [.48, .30], [.23, .38]],
  [[0, .65], [-.26, .41], [-.39, .16], [-.40, -.14], [-.27, -.38], [0, -.52], [.27, -.38], [.40, -.14], [.39, .16], [.26, .41]],
  [[0, .60], [-.20, .36], [-.39, .09], [-.47, -.21], [-.26, -.39], [0, -.47], [.26, -.39], [.47, -.21], [.39, .09], [.20, .36]],
  [[0, .65], [-.17, .36], [-.33, .05], [-.52, -.31], [-.30, -.43], [0, -.40], [.30, -.43], [.52, -.31], [.33, .05], [.17, .36]],
];
function leaf(center, normal, length, species, twist) {
  const n = unit(normal), ref = Math.abs(n[1]) < 0.88 ? [0, 1, 0] : [0, 0, 1];
  const v0 = unit(sub(ref, mul(n, dot(ref, n)))), u0 = unit(cross(v0, n));
  const u = add(mul(u0, Math.cos(twist)), mul(v0, Math.sin(twist))), v = add(mul(v0, Math.cos(twist)), mul(u0, -Math.sin(twist)));
  for (const side of [1, -1]) {
    const p = mesh(side === 1 ? 5 : 6), shape = BLADES[species];
    p.positions.push(...add(center, mul(n, length * 0.055 * side))); p.normals.push(...mul(n, side)); p.uvs.push(...uvLeaf(species, 0.5, 0.5, true));
    for (const [x, y] of shape) {
      const position = add(add(center, mul(u, x * length)), add(mul(v, y * length), mul(n, side * length * 0.008)));
      p.positions.push(...position); p.normals.push(...unit(add(mul(n, side), add(mul(u, x * 0.4), mul(v, y * 0.24)))));
      p.uvs.push(...uvLeaf(species, x * 0.91 + 0.5, 0.55 - y * 0.72, true));
    }
    for (let i = 0; i < shape.length; i++) p.indices.push(...(side === 1 ? [0, i + 1, (i + 1) % shape.length + 1] : [0, (i + 1) % shape.length + 1, i + 1]));
    bounds(p);
  }
}

function fit(parts, W, D, H) {
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [W, H, D].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = normal[k]; }
    }
    bounds(p);
  }
}

export default async function make(row) {
  const species = SPECIES.findIndex(s => row.short.includes(s.key));
  if (species < 0) throw new Error(`nat090: unknown species ${row.short}`);
  const s = SPECIES[species], W = Number(row.w), D = Number(row.d), H = Number(row.h);
  const wide = row.name.includes('넓어진'), split = row.name.includes('갈라진');
  const rnd = random(hash(s.key) ^ hash(row.short)), first = allParts().length;
  const C = (x, y, z) => [x * W, y * H, z * D];
  const R = Math.min(W, D) * (s.column ? 0.039 : 0.030);
  const lean = split ? 0.115 : 0.012, phase = s.phase + (wide ? 0.3 : split ? -0.25 : 0);
  const trunk = [C(0, 0, 0), C(-0.006, .055, .003), C(lean * .18, .24, -.008), C(lean * .45, .43, .005), C(lean, .66, -.017), C(lean * .9, .86, 0)];
  limb(0, trunk, [R * 1.5, R * 1.06, R * .90, R * .72, R * .39, R * .10], s.bark, 10);
  // Root buttresses taper into the floor; no disc, turf, label or opaque card.
  for (let i = 0; i < 5; i++) {
    const a = phase + i * TAU / 5, reach = .075 + rnd() * .026;
    limb(1, [C(Math.cos(a) * .006, .08, Math.sin(a) * .006), C(Math.cos(a) * reach * .57, .022, Math.sin(a) * reach * .57), C(Math.cos(a) * reach, .006, Math.sin(a) * reach)], [R * .62, R * .35, R * .06], s.bark, 6);
  }
  if (split) {
    limb(0, [C(.010, .21, 0), C(-.110, .42, .035), C(-.18, .65, .018), C(-.21, .84, .025)], [R * .82, R * .62, R * .35, R * .09], s.bark, 8);
  }

  const crowns = [];
  if (s.column) {
    for (let tier = 0; tier < 6; tier++) {
      const y = .30 + tier * .112, radial = [0.15, 0.24, 0.265, 0.23, 0.17, 0.085][tier];
      for (let k = 0; k < 3; k++) {
        const a = phase + k * TAU / 3 + tier * .84;
        crowns.push({ center: C(Math.cos(a) * radial + (split ? (tier % 2 ? -.045 : .055) : 0), y + rnd() * .026, Math.sin(a) * radial), radius: C(.19 + rnd() * .025, .105 + rnd() * .014, .19 + rnd() * .025), angle: a, tier });
      }
    }
    crowns.push({ center: C(split ? -.025 : 0, .935, 0), radius: C(.16, .084, .16), angle: phase, tier: 6 });
  } else {
    const levels = [
      { n: s.tiers[0][0], y: s.crown, r: s.tiers[0][1], rx: s.tiers[0][2], ry: s.tiers[0][3] },
      { n: s.tiers[1][0], y: .733, r: s.tiers[1][1], rx: s.tiers[1][2], ry: s.tiers[1][3] },
      { n: s.tiers[2][0], y: .854, r: s.tiers[2][1], rx: s.tiers[2][2], ry: s.tiers[2][3] },
    ];
    for (let tier = 0; tier < levels.length; tier++) {
      const t = levels[tier];
      for (let k = 0; k < t.n; k++) {
        const a = phase + k * TAU / t.n + tier * .73 + (rnd() - .5) * .25;
        const asym = split ? (Math.cos(a) > 0 ? 1.10 : .85) : 1;
        const radial = t.r * asym * (wide ? 1.08 : 1) * (0.91 + rnd() * .17);
        const yy = t.y + (rnd() - .5) * .041 + (split ? Math.cos(a) * .032 : 0);
        crowns.push({ center: C(Math.cos(a) * radial, yy, Math.sin(a) * radial), radius: C(t.rx * (0.9 + rnd() * .17), t.ry * (0.93 + rnd() * .15), t.rx * (0.91 + rnd() * .18)), angle: a, tier });
      }
    }
    crowns.push({ center: C(-.025, .90, -.018), radius: C(.195, .117, .19), angle: phase, tier: 3 });
    crowns.push({ center: C(.015, .72, 0), radius: C(.225, .20, .23), angle: phase + 1, tier: 1 });
  }

  for (let i = 0; i < crowns.length; i++) {
    const c = crowns[i], [x, y, z] = c.center, a = c.angle;
    const branchBase = C(split && Math.cos(a) < 0 ? -.07 : lean * .4, s.column ? Math.max(.16, y / H - .19) : .35 + c.tier * .11, .005);
    const elbow = mix(branchBase, c.center, s.column ? .39 : .53); elbow[1] -= H * .025;
    limb(0, [branchBase, elbow, [x, y - H * .025, z]], [R * (c.tier === 0 ? .46 : .37), R * .23, R * .055], s.bark, 6);
    ellipsoid(i % 5 === 0 ? 2 : i % 4 === 0 ? 4 : 3, c.center, mul(c.radius, .91), species, i + phase);
    // Small joined lobes break the outline and conceal the big primitive joins.
    if (i % 3 !== 1) {
      const delta = [Math.cos(a) * c.radius[0] * .60, c.radius[1] * .16, Math.sin(a) * c.radius[2] * .60];
      ellipsoid(i % 2 ? 3 : 4, add(c.center, delta), mul(c.radius, [0.67, 0.60, 0.67]), species, i + 3, true);
    }
    for (const side of [-1, 1]) {
      const aa = a + side * .98, q = unit([Math.cos(aa), .45 + (i % 3) * .14, Math.sin(aa)]);
      const at = add(c.center, mul(mul(q, c.radius), .72));
      ellipsoid((i + (side > 0 ? 1 : 0)) % 4 === 0 ? 4 : 3, at, mul(c.radius, [.51, .56, .51]), species, i * 2 + side, true);
    }
    for (let j = 0; j < 3; j++) {
      const la = a + (j - 1) * .78, up = j === 2 ? .78 : -.1 + rnd() * .58;
      const n = unit([Math.cos(la), up, Math.sin(la)]);
      const pos = add(c.center, mul(mul(n, c.radius), 1.01));
      leaf(pos, n, H * (s.column ? .055 : .071) * (.86 + rnd() * .30), species, (rnd() - .5) * .75);
    }
    if (i % 2 === 0) {
      // Attached outer shoots carry two readable leaves, with an actual twig
      // joining them to the crown instead of stray floating leaf cards.
      const outward = unit([Math.cos(a), .22, Math.sin(a)]);
      const root = add(c.center, mul(outward, c.radius[0] * .70));
      const tip = add(c.center, mul(mul(outward, c.radius), 1.17));
      limb(0, [root, tip], [R * .052, R * .021], s.bark, 5);
      for (const sign of [-1, 1]) {
        const n = unit(add(mul(outward, .35), [Math.sin(a) * sign * .65, .72, -Math.cos(a) * sign * .65]));
        leaf(add(tip, [Math.sin(a) * sign * H * .015, H * .006, -Math.cos(a) * sign * H * .015]), n, H * (s.column ? .051 : .068), species, sign * .48);
      }
    }
  }

  fit(allParts().slice(first), W, D, H);
  const materials = [
    { name: `${s.name} smooth bark and lenticels`, texture: 1 },
    { name: 'Shaded root flares', texture: 1, color: [.86, .84, .78, 1] },
    { name: 'Canopy inner green', texture: 0, color: [.82, .88, .78, 1] },
    { name: `${s.name} living green`, texture: 0 },
    { name: 'Sunlit growing foliage', texture: 0, color: [1.06, 1.04, .95, 1] },
    { name: `${s.name} folded veined blades`, texture: 0, color: [1.16, 1.10, .97, 1] },
    { name: 'Soft green leaf undersides', texture: 0, color: species === 1 ? [1.23, 1.16, 1.06, 1] : [1.10, 1.06, .97, 1] },
  ];
  return { materials, textures: await atlases(), bake: { strength: .30, far: .34, rays: 32 } };
}
