// Korean oaks: shared opaque, low-poly crown / bark / leaf / acorn construction.
// Shape and colour vary by species; catalog forms control branching and crown habit.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mul = (c, k) => c.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((x, i) => x + b[i]);
const scale = (a, n) => a.map((x) => x * n);
const color = (c) => [...c.map((v) => v / 255), 1];
function seeded(key) {
  let state = 2166136261;
  for (const c of key) state = Math.imul(state ^ c.charCodeAt(0), 16777619);
  return () => { state += 0x6d2b79f5; let t = Math.imul(state ^ (state >>> 15), state | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const SPECIES = {
  acutissima: { leaf: 'lance', lobes: 7, leafLength: .094, leafWidth: .028, green: [.63, .83, .43], tiers: [7, 5, 2], tall: 1.06, spread: .94, phase: .13, bark: .94, acorn: .022 },
  variabilis: { leaf: 'tooth', lobes: 6, leafLength: .085, leafWidth: .039, green: [.53, .73, .40], tiers: [6, 5, 3], tall: 1.02, spread: 1, phase: .82, bark: .83, acorn: .024 },
  mongolica: { leaf: 'lobe', lobes: 4, leafLength: .096, leafWidth: .060, green: [.69, .81, .40], tiers: [7, 4, 2], tall: .89, spread: 1.03, phase: 1.6, bark: .93, acorn: .023 },
  dentata: { leaf: 'lobe', lobes: 3, leafLength: .116, leafWidth: .081, green: [.72, .84, .39], tiers: [8, 5, 2], tall: .77, spread: 1.09, phase: 2.2, bark: .98, acorn: .026 },
  serrata: { leaf: 'tooth', lobes: 5, leafLength: .076, leafWidth: .038, green: [.49, .72, .38], tiers: [7, 5, 2], tall: 1.08, spread: .94, phase: 2.86, bark: .88, acorn: .019 },
};

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max };
}
function mesh(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

// Smooth, slightly lobed rounded clusters rather than flat polygon balloons.
function ellipsoid(material, center, radii, phase = 0, seg = 10, rings = 6, roughness = .055) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings, sp = Math.sin(phi), cp = Math.cos(phi);
    for (let i = 0; i <= seg; i++) {
      const theta = TAU * i / seg;
      const wave = 1 + roughness * Math.sin(theta * 3 + phase + phi * 2) * sp;
      const q = [Math.cos(theta) * sp * wave, cp, Math.sin(theta) * sp * wave];
      P.push(...q.map((v, k) => center[k] + v * radii[k]));
      N.push(...unit(q.map((v, k) => v / radii[k])));
      U.push(i / seg * 2 + phase, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

// Continuous tapered rings give root flares, gentle bends, forks and rounded tips.
function branch(material, centers, radii, seg = 8, phase = 0, cork = false) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < centers.length; j++) {
    const a = centers[Math.max(0, j - 1)], b = centers[Math.min(centers.length - 1, j + 1)];
    const axis = unit(b.map((v, k) => v - a[k]));
    const right = unit(cross(Math.abs(axis[1]) > .9 ? [1, 0, 0] : [0, 1, 0], axis));
    const side = cross(axis, right);
    for (let i = 0; i <= seg; i++) {
      const theta = TAU * i / seg + phase;
      const radial = add(scale(right, Math.cos(theta)), scale(side, Math.sin(theta)));
      const ridge = 1 + (cork ? .13 : .045) * Math.cos(theta * (cork ? 4 : 3) + j * .35);
      P.push(...add(centers[j], scale(radial, radii[j] * ridge)));
      N.push(...unit(add(radial, scale(axis, .09))));
      U.push(i / seg * 1.6, centers[j][1] * 6);
    }
  }
  for (let j = 0; j < centers.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Fan caps are useful on exposed little twigs and keep every part opaque.
  for (const end of [0, centers.length - 1]) {
    const a = P.length / 3, off = end * (seg + 1), n = end ? [0, 1, 0] : [0, -1, 0];
    P.push(...centers[end]); N.push(...n); U.push(.5, .5);
    for (let i = 0; i < seg; i++) I.push(...(end ? [a, off + i, off + i + 1] : [a, off + i + 1, off + i]));
  }
  return mesh(material, P, N, U, I);
}

// An actual closed leaf silhouette: no rectangular alpha cards anywhere.
function leaf(material, base, direction, length, width, spec, roll) {
  const along = unit(direction), across0 = unit(cross(along, [0, 1, 0]));
  const up0 = unit(cross(across0, along));
  const across = add(scale(across0, Math.cos(roll)), scale(up0, Math.sin(roll)));
  const up = unit(cross(across, along));
  const contour = [[0, 0]];
  const levels = spec.lobes * (spec.leaf === 'lobe' ? 4 : 2);
  for (let j = 1; j < levels; j++) {
    const t = j / levels;
    const envelope = Math.pow(Math.sin(Math.PI * t), spec.leaf === 'lance' ? .78 : .58) * (spec.leaf === 'lobe' ? .68 + t * .5 : 1);
    const tooth = spec.leaf === 'lobe' ? .87 - .13 * Math.cos(t * TAU * spec.lobes) : j % 2 ? 1 : .86;
    contour.push([envelope * tooth / 2, t]);
  }
  contour.push([0, 1]);
  for (let j = levels - 1; j >= 1; j--) { const [x, t] = contour[j]; contour.push([-x, t]); }
  const P = [], N = [], U = [], I = [];
  for (let face = 0; face < 2; face++) {
    const sign = face ? -1 : 1, center = P.length / 3;
    const place = (x, t, lift) => add(base, add(scale(along, t * length), add(scale(across, x * width), scale(up, lift))));
    P.push(...place(0, .48, sign * length * .045)); N.push(...scale(up, sign)); U.push(.5, .52);
    for (const [x, t] of contour) {
      P.push(...place(x, t, Math.sin(t * Math.PI) * length * .008 + sign * .00065));
      N.push(...unit(add(scale(up, sign), scale(across, x * .35)))); U.push(.5 + x, 1 - t);
    }
    for (let j = 0; j < contour.length; j++) {
      const a = center + 1 + j, b = center + 1 + (j + 1) % contour.length;
      I.push(...(face ? [center, b, a] : [center, a, b]));
    }
  }
  return mesh(material, P, N, U, I);
}

let textureCache;
function sharedTextures() {
  textureCache ??= Promise.all([
    texture(128, (u, v) => {
      const grain = (fbm(u, v, 8, 79) - .5) * .055;
      const a = Math.sin(TAU * (u * 7 + Math.sin(v * TAU * 5) * .13));
      const b = Math.cos(TAU * (v * 9 - u * 2));
      const fleck = a > .74 && b > .34 ? .025 : 0;
      return mul(PALETTE.sage, .97 + grain + fleck);
    }),
    texture(128, (u, v) => {
      const bend = Math.sin(v * TAU * 2) * .02;
      const furrow = Math.pow(.5 + .5 * Math.sin((u + bend) * TAU * 12 + fbm(u, v, 5, 73) * 3), 12);
      const notch = noise(u, v * .45, 32, 77) > .78 ? .09 : 0;
      return mul(WOODS.walnut.base, 1.1 - furrow * .18 - notch + (fbm(u, v, 7, 71) - .5) * .09);
    }),
    texture(128, (u, v) => {
      const x = Math.abs(u - .5), y = 1 - v;
      const midrib = x < .013;
      const veins = Math.abs(((y - x * .64) * 8) % 1) < .042 && x < .46;
      const k = 1.0 + (midrib ? .17 : veins ? .10 : 0) - x * .065 + (fbm(u, v, 7, 97) - .5) * .04;
      return mul(PALETTE.sage, k);
    }),
    texture(128, (u, v) => {
      const rows = Math.floor(v * 9), x = (u * 13 + (rows % 2) * .5) % 1, y = (v * 9) % 1;
      const rim = y < .11 || x < .10 ? .80 : 1 + y * .06;
      return mul(mix(WOODS.oak.base, PALETTE.brass, .2), rim);
    }),
  ]);
  return textureCache;
}

function exactFit(parts, row) {
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const factors = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * factors[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / factors[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find((s) => row.short.includes(`quercus-${s}-`));
  if (!key) throw new Error(`Unknown nat079 oak: ${row.short}`);
  const spec = SPECIES[key], random = seeded(key + ':' + row.name + ':' + row.short);
  const form = /갈라진|비대칭/.test(row.name) ? 2 : /넓어진|성장/.test(row.name) ? 1 : Number(row.short.match(/-(\d{3})-v\d+$/)?.[1] ?? 1) - 1;
  const firstPart = allParts().length, BARK = 0, SHADE = 1, GREEN = 2, LIGHT = 3, LEAF = 4, NUT = 5, CAP = 6, LEAFSHADE = 7;
  const green = spec.green, light = mul(green, [1.055, 1.035, 1.035]);
  const materials = [
    { name: `${key} / ridged bark`, texture: 1, color: color(mul(PALETTE.white, spec.bark)) },
    { name: `${key} / inner foliage`, texture: 0, color: [...mul(green, .90), 1] },
    { name: `${key} / crown green`, texture: 0, color: [...green, 1] },
    { name: `${key} / sunward leaves`, texture: 0, color: [...light, 1] },
    { name: `${key} / veined ${spec.leaf} leaves`, texture: 2, color: [...mul(green, 1.08), 1] },
    { name: `${key} / honey acorns`, color: color(mix(WOODS.oak.base, PALETTE.brass, .3)) },
    { name: `${key} / scaled acorn cup`, texture: 3, color: color(mul(PALETTE.white, .85)) },
    { name: `${key} / shaded veined leaves`, texture: 2, color: [...mul(green, .87), 1] },
  ];

  const split = form === 2, grown = form === 1;
  const lean = split ? .035 : (random() - .5) * .025;
  const fork = [lean, split ? .16 : .25, -.009];
  branch(BARK, [[0, .008, 0], [.004, .045, .003], [lean * .3, fork[1] * .65, -.004], fork], [.036, .025, .021, .017], 10, spec.phase, key === 'variabilis');
  for (let i = 0; i < 6; i++) {
    const a = spec.phase + TAU * i / 6 + random() * .24, reach = .055 + random() * .029;
    branch(BARK, [[Math.cos(a) * reach, .004, Math.sin(a) * reach], [Math.cos(a) * .034, .019, Math.sin(a) * .034], [0, .07, 0]], [.004, .011, .020], 6, a);
  }
  const leaders = split ? [
    [lean - .20, .61, -.025], [lean + .18, .69, .078], [lean + .03, .72, -.12],
  ] : [[lean - .12, .64, -.04], [lean + .13, .67, .075], [lean - .015, .77, -.025]];
  for (const [i, end] of leaders.entries()) {
    const mid = fork.map((v, k) => v * .48 + end[k] * .52);
    branch(BARK, [fork, mid, end], [.016 * (i === 2 ? .8 : 1), .012, .005], 8, spec.phase + i, key === 'variabilis');
  }

  const clusters = [], shift = split ? .044 : 0;
  const phase = spec.phase + (grown ? .3 : split ? .9 : 0);
  for (let tier = 0; tier < 3; tier++) {
    const count = spec.tiers[tier] + (grown && tier === 0 ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const a = phase + TAU * i / count + tier * .57 + (random() - .5) * .22;
      const radial = [grown ? .340 : .318, .217, .082][tier] * spec.spread * (.91 + random() * .15);
      const y = [.652, .802, .902][tier] + (random() - .5) * .075 + (split ? Math.cos(a) * .072 : 0);
      const c = [Math.cos(a) * radial + shift * (tier ? .6 : 1), y, Math.sin(a) * radial * (.91 + random() * .12)];
      const size = .93 + random() * .14;
      const r = [[.169, .148, .164], [.167, .152, .161], [.149, .131, .145]][tier].map((v, k) => v * size * (k === 1 ? spec.tall * (grown ? .95 : 1) : grown ? 1.05 : 1));
      if (split && Math.cos(a) < -.3) { c[0] -= .025; c[1] -= .018; }
      const mat = tier === 0 && i % 4 === 1 ? SHADE : i % 3 === 0 ? LIGHT : GREEN;
      ellipsoid(mat, c, r, a + i * .3, 10, 6, .085);
      // A partly merged bud breaks up the repeated oval outline without tiny foliage meshes.
      const bud = [c[0] + Math.cos(a + .55) * r[0] * .48, c[1] + r[1] * .43, c[2] + Math.sin(a + .55) * r[2] * .48];
      ellipsoid(mat, bud, r.map((v, k) => v * [ .64, .65, .63 ][k]), a + .9, 8, 4, .055);
      clusters.push({ c, r, a, tier });
      if (tier === 0) {
        const root = leaders[i % leaders.length];
        const end = [c[0] * .98, c[1] + .01, c[2] * .98];
        const middle = [root[0] * .55 + end[0] * .45, root[1] * .52 + end[1] * .48 - .035, root[2] * .55 + end[2] * .45];
        branch(BARK, [root, middle, end], [.0085, .006, .002], 7, a);
      }
    }
  }

  for (const [i, cl] of clusters.entries()) {
    for (let j = 0; j < 3; j++) {
      const a = cl.a + (j - 1) * 1.15 + random() * .4;
      const phi = .62 + random() * .94;
      const base = [cl.c[0] + Math.cos(a) * Math.sin(phi) * cl.r[0] * 1.08, cl.c[1] + Math.cos(phi) * cl.r[1] * 1.08, cl.c[2] + Math.sin(a) * Math.sin(phi) * cl.r[2] * 1.08];
      const dir = [Math.cos(a), .22 + random() * .55, Math.sin(a)];
      leaf(j === 1 ? LEAFSHADE : LEAF, base, dir, spec.leafLength * (.82 + random() * .30), spec.leafWidth * (.86 + random() * .25), spec, (random() - .5) * .9);
    }
    if ((cl.tier === 0 || cl.tier === 1) && i % 2 === 0) {
      const a = cl.a + .25, size = spec.acorn;
      const nut = [cl.c[0] + Math.cos(a) * cl.r[0] * 1.035, cl.c[1] - cl.r[1] * .25, cl.c[2] + Math.sin(a) * cl.r[2] * 1.035];
      branch(BARK, [add(nut, [-Math.cos(a) * size * .7, size * 1.8, -Math.sin(a) * size * .7]), add(nut, [.003, size * .7, 0])], [.0018, .0015], 5);
      ellipsoid(NUT, nut, [size * .60, size, size * .60], a, 8, 4, 0);
      ellipsoid(CAP, add(nut, [0, size * .64, 0]), [size * .71, size * .40, size * .71], a, 8, 3, .02);
    }
  }
  exactFit(allParts().slice(firstPart), row);
  return { materials, textures: await sharedTextures(), bake: { rays: 24, far: .40, strength: .23 } };
}
