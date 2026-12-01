// Nut-bearing broadleaves: one opaque, low-point family, five species and three habits.
// All colours derive from the shared palette; all four 128px textures are reused.
import { allParts, texture, noise, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const tone = (c, f) => c.map((v, k) => clamp(v * (Array.isArray(f) ? f[k] : f), 0, 255));
const linear = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
function random(text) {
  let seed = 2166136261;
  for (const ch of text) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619);
  return () => { seed += 0x6d2b79f5; let t = seed; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}
function mesh(material, positions, normals, uvs, indices) {
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}

// Smooth, subtly lobed closed ellipsoids, not alpha foliage cards.
function lobe(mat, c, r, phase = 0, seg = 9, rings = 6, lobing = .095) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const t = Math.PI * j / rings, st = Math.sin(t), ct = Math.cos(t);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, ripple = 1 + lobing * (Math.sin(a * 3 + phase) * st * st + .38 * Math.sin(a * 5 + t * 2 + phase) * st);
      const q = [st * Math.cos(a) * ripple, ct + lobing * .30 * Math.sin(a * 3 + phase) * st * st, st * Math.sin(a) * ripple];
      P.push(...q.map((v, k) => c[k] + v * r[k]));
      N.push(...norm(q.map((v, k) => v / r[k]))); U.push(i / seg, j / rings);
      if (j < rings && i < seg) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
    }
  }
  return mesh(mat, P, N, U, I);
}

// Tapered bent wood with an actual connected centreline and rounded-looking normals.
function branch(points, radii, mat = 0, seg = 7) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < points.length; j++) {
    const axis = norm(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const u = norm(cross(axis, Math.abs(axis[2]) < .85 ? [0, 0, 1] : [0, 1, 0])), v = cross(axis, u);
    for (let i = 0; i <= seg; i++) {
      const a = TAU * i / seg, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      P.push(...add(points[j], mul(radial, radii[j]))); N.push(...radial); U.push(i / seg, j * .65);
      if (j < points.length - 1 && i < seg) { const k = j * (seg + 1) + i; I.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
    }
  }
  for (const j of [0, points.length - 1]) {
    const k = P.length / 3, outward = norm(sub(points[j], points[j === 0 ? 1 : j - 1]));
    P.push(...points[j]); N.push(...outward); U.push(.5, .5);
    for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i; I.push(...(j === 0 ? [k, a + 1, a] : [k, a, a + 1])); }
  }
  return mesh(mat, P, N, U, I);
}

// A closed, gently folded leaf with a real shaped outline, a midrib and paired texture veins.
function leaf(c, dir, length, width, mat = 4, serrated = false) {
  const axis = norm(dir), side = norm(cross(axis, [0, 1, .03])), up = norm(cross(side, axis));
  const P = [], N = [], U = [], I = [], count = mat === 5 ? 8 : serrated ? 16 : 12;
  for (let i = 0; i < count; i++) {
    const t = TAU * i / count, edge = serrated && i % 2 ? .88 : 1;
    const x = Math.sin(t) * width * .5 * edge, y = Math.cos(t) * length * .5;
    P.push(...add(c, add(mul(axis, y), mul(side, x)))); N.push(...norm(add(mul(up, .7), mul(side, Math.sin(t) * .3)))); U.push(.5 + x / width, .5 - y / length);
  }
  for (const sign of [1, -1]) {
    const k = P.length / 3;
    P.push(...add(c, mul(up, sign * length * .065))); N.push(...mul(up, sign)); U.push(.5, .5);
    for (let i = 0; i < count; i++) I.push(...(sign > 0 ? [k, (i + 1) % count, i] : [k, i, (i + 1) % count]));
  }
  return mesh(mat, P, N, U, I);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const grain = Math.sin(TAU * (u * 15 + .10 * Math.sin(v * TAU * 2)));
      const groove = Math.max(0, grain - .66) * .23;
      const k = .96 - groove + .045 * (fbm(u, v, 7, 690) - .5);
      return tone(PALETTE.ivory, k);
    }),
    texture(128, (u, v) => {
      const cells = fbm(u, v, 7, 691), small = noise(u, v, 32, 692);
      const row = Math.floor(v * 5), x = (((u * 6 + (row % 2) * .5) % 1) - .5) * 2, y = ((v * 5) % 1 - .5) * 2;
      const blade = (x + y * .27) ** 2 / .34 + y * y / .80;
      const edge = Math.exp(-(((blade - 1) / .15) ** 2));
      const rib = Math.exp(-(((x + y * .27) / .055) ** 2)) * Math.max(0, 1 - y * y * 1.4);
      return tone(PALETTE.white, .96 + .07 * (cells - .5) + .015 * (small - .5) - .065 * edge + .035 * rib);
    }),
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .015) ** 2));
      const diagonal = Math.abs((((v + Math.abs(u - .5) * .64) * 7) % 1) - .5);
      const veins = Math.exp(-((diagonal / .045) ** 2)) * (1 - Math.abs(u - .5) * 1.7);
      const k = .93 + .055 * midrib + .04 * veins + .025 * (noise(u, v, 24, 693) - .5);
      return tone(PALETTE.ivory, k);
    }),
    texture(128, (u, v) => {
      const seam = Math.exp(-((Math.sin(u * TAU * 3) / .09) ** 2));
      return tone(PALETTE.sand, 1.08 - .12 * seam + .045 * (noise(u, v, 32, 694) - .5));
    }),
  ]);
  return sharedTextures;
}

const SPECIES = {
  'castanea-crenata': { green: [.74, .90, .53], bark: .62, ring: 8, rx: .189, ry: .158, rz: .185, lift: .005, top: 4, leaf: .100, width: .027, pairs: 0, phase: .32, fruit: 'burr' },
  'juglans-regia': { green: [.63, .85, .59], bark: .77, ring: 7, rx: .195, ry: .165, rz: .193, lift: .018, top: 4, leaf: .068, width: .036, pairs: 2, phase: 1.12, fruit: 'walnut' },
  'juglans-mandshurica': { green: [.72, .89, .59], bark: .51, ring: 6, rx: .182, ry: .184, rz: .177, lift: .035, top: 3, leaf: .074, width: .027, pairs: 3, phase: 2.03, fruit: 'longnut' },
  'platycarya-strobilacea': { green: [.79, .87, .49], bark: .46, ring: 9, rx: .162, ry: .148, rz: .163, lift: -.015, top: 4, leaf: .062, width: .025, pairs: 2, phase: 2.76, fruit: 'cone' },
  'pterocarya-stenoptera': { green: [.63, .90, .63], bark: .66, ring: 8, rx: .192, ry: .148, rz: .193, lift: -.028, top: 5, leaf: .066, width: .023, pairs: 3, phase: 3.57, fruit: 'wings' },
};

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(k));
  if (!key) throw Error(`Unknown nat069 species: ${row.short}`);
  const s = SPECIES[key], mature = /넓어진/.test(row.name), split = /갈라진|비대칭/.test(row.name);
  const rng = random(`${key}:${row.short}:${row.name}`), rand = (a, b) => a + (b - a) * rng();
  const start = allParts().length, green = tone(PALETTE.sage, s.green);
  const wood = mix(WOODS.walnut.base, WOODS.oak.base, s.bark);
  const gold = s.fruit === 'burr' ? mix(PALETTE.brass, green, .46) : s.fruit === 'cone' ? mix(WOODS.walnut.base, PALETTE.brass, .3) : mix(green, PALETTE.brass, .57);
  const materials = [
    { name: `${key} warm furrowed bark`, color: linear(wood), texture: 0 },
    { name: `${key} shaded foliage`, color: linear(tone(green, .91)), texture: 1 },
    { name: `${key} foliage`, color: linear(green), texture: 1 },
    { name: `${key} fresh sunlit foliage`, color: linear(tone(green, [1.10, 1.06, 1.08])), texture: 1 },
    { name: `${key} veined leaves`, color: linear(tone(green, [1.04, 1.04, .98])), texture: 2 },
    { name: `${key} fruit`, color: linear(gold), texture: 3 },
    { name: `${key} fruit seams and buds`, color: linear(mix(wood, PALETTE.brass, .25)), texture: 3 },
  ];

  // The trunk and five buttress roots have no base disc or planting mat.
  const lean = split ? -.043 : rand(-.012, .012), stem = [[0, .008, 0], [.004, .08, -.002], [lean * .4, .21, .005], [lean, split ? .285 : .43, .002]];
  branch(stem, [.038, mature ? .029 : .026, .023, split ? .022 : .016], 0, 9);
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + s.phase, r = rand(.060, .079);
    branch([[Math.cos(a) * r, .007, Math.sin(a) * r], [Math.cos(a) * .034, .029, Math.sin(a) * .034], [0, .095, 0]], [.005, .012, .019], 0, 6);
  }
  const fork = stem.at(-1);
  const heads = split ? [[-.18, .51, -.055], [.17, .49, .045]] : [[lean * .6, .58, 0]];
  heads.forEach((p, i) => branch([fork, mix(fork, p, .5), p], [.019 - i * .002, .014, .008], 0, 8));
  // Small healed bark knot; flush with the trunk, no floating annotation.
  lobe(6, [.007, .204, .024], [.012, .018, .004], 0, 8, 4, 0);

  const clumps = [], ringCount = s.ring + (mature ? 2 : 0), offset = s.phase + rand(-.16, .16);
  for (let i = 0; i < ringCount; i++) {
    const a = offset + i * TAU / ringCount + rand(-.11, .11), uneven = split ? Math.cos(a + .5) * .053 : 0;
    const radius = rand(.276, .314) * (mature ? 1.07 : 1), x = Math.cos(a) * radius + (split ? (Math.cos(a) < 0 ? -.027 : .045) : 0), z = Math.sin(a) * radius;
    const y = .665 + s.lift + rand(-.045, .045) + uneven - (mature ? .020 : 0) + (split ? .025 : 0);
    const c = [x, y, z], r = [s.rx * rand(.9, 1.09), s.ry * rand(.92, 1.08) * (split ? .94 : 1), s.rz * rand(.92, 1.08)];
    clumps.push({ c, r, a });
    const anchor = heads[split && x > 0 ? 1 : 0];
    const elbow = mix(anchor, c, .55); elbow[1] -= .025;
    branch([mix(fork, anchor, .48), anchor, elbow, [x, y + .012, z]], [.011, .009, .0055, .0025], 0, 6);
    lobe(i % 4 === 0 ? 1 : 2, c, r, a);
    if (i % 2 === 0) {
      const shoulder = add(c, [Math.cos(a + .9) * r[0] * .67, r[1] * .27, Math.sin(a + .9) * r[2] * .67]);
      lobe(3, shoulder, mul(r, .59), a + .8, 7, 4, .07);
    }
  }
  // Overlapping central/top lobes make a full crown with a scalloped, rounded silhouette.
  lobe(2, [split ? -.095 : 0, (split ? .788 : .723) + s.lift, split ? -.085 : -.015], split ? [.152, .128, .153] : [.243, .173, .228], offset);
  const topCount = s.top - (split ? 1 : 0);
  for (let i = 0; i < topCount; i++) {
    const a = offset + i * TAU / topCount + .36, c = [Math.cos(a) * (split ? .196 : .145), .835 + rand(-.025, .020), Math.sin(a) * (split ? .175 : .139)];
    if (split) { c[0] += .027; c[1] += c[0] < 0 ? .033 : -.032; }
    const r = [s.rx * .90, s.ry * .88, s.rz * .90];
    lobe(i % 3 === 0 ? 2 : 3, c, r, a); clumps.push({ c, r, a });
  }

  function spray(c, direction, scale = 1) {
    const d = norm(direction), side = norm(cross(d, [0, 1, 0])), len = (s.pairs ? .117 : .068) * scale;
    const base = add(c, mul(d, -.012)), tip = add(base, mul(d, len));
    branch([base, mix(base, tip, .52), tip], [.0016, .0011, .0004], 0, 4);
    if (!s.pairs) {
      for (let j = -1; j <= 1; j++) {
        const axis = norm(add(d, mul(side, j * .62)));
        leaf(add(base, mul(axis, len * .80)), axis, s.leaf * scale, s.width * scale, 4, true);
      }
    } else {
      for (let j = 0; j < s.pairs; j++) for (const sign of [-1, 1]) {
        const t = .24 + j * .245, axis = norm(add(mul(d, .40), mul(side, sign)));
        const at = add(mix(base, tip, t), mul(axis, s.leaf * scale * .37));
        leaf(at, add(axis, [0, .13, 0]), s.leaf * scale * (1 - j * .08), s.width * scale, 4, s.fruit === 'longnut');
      }
      leaf(add(tip, mul(d, s.leaf * scale * .3)), d, s.leaf * scale, s.width * scale, 4);
    }
  }
  // Veined leaf sprays sit on the outer skin, with species-specific simple/compound silhouettes.
  for (let i = 0; i < clumps.length; i++) {
    const { c, r, a } = clumps[i], radial = norm([Math.cos(a), rand(.1, .35), Math.sin(a)]);
    const at = add(c, [radial[0] * r[0] * .77, r[1] * .36, radial[2] * r[2] * .77]);
    spray(at, [Math.cos(a + 1.18), .36, Math.sin(a + 1.18)], rand(.93, 1.08));
    if (i % 3 === 0) spray(add(c, [r[0] * .26, r[1] * .91, -.025]), [Math.cos(a + 1), .16, Math.sin(a + 1)], .82);
  }

  function fruit(c, a) {
    const top = add(c, [0, .043, 0]);
    if (s.fruit === 'cone') branch([add(c, [0, -.029, 0]), add(c, [0, .010, 0])], [.0016, .0012], 0, 4);
    else branch([top, add(c, [.002, .008, .002])], [.0014, .001], 0, 4);
    if (s.fruit === 'burr') {
      lobe(5, c, [.030, .031, .030], a, 9, 6, .04);
      // Short blunt bracts suggest a chestnut burr without a costly spiky sphere.
      for (let k = 0; k < 9; k++) {
        const t = a + k * TAU / 9, v = norm([Math.cos(t), k % 2 ? .55 : -.17, Math.sin(t)]);
        branch([add(c, mul(v, .026)), add(c, mul(v, .037))], [.0030, .0011], 5, 3);
      }
      lobe(6, add(c, [0, -.005, .022]), [.009, .012, .006], 0, 7, 4, 0);
    } else if (s.fruit === 'walnut' || s.fruit === 'longnut') {
      for (let k = 0; k < 2; k++) {
        const p = add(c, [(k - .5) * .025, k * .009, .002 * k]);
        lobe(k === 0 ? 5 : 6, p, [.021, s.fruit === 'longnut' ? .030 : .024, .021], a, 8, 6, .025);
      }
    } else if (s.fruit === 'cone') {
      lobe(6, add(c, [0, .008, 0]), [.017, .033, .017], a, 8, 6, .07);
      for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) {
        const t = a + k * TAU / 4 + j * .7;
        lobe(5, add(c, [Math.cos(t) * .013, -.009 + j * .026, Math.sin(t) * .013]), [.007, .007, .007], t, 5, 3, 0);
      }
    } else {
      const end = add(c, [.012 * Math.sin(a), -.119, .014 * Math.cos(a)]);
      branch([top, c, end], [.0015, .0011, .0006], 5, 4);
      for (let j = 0; j < 5; j++) {
        const p = mix(c, end, (j + .3) / 5), t = a + j * 1.3;
        lobe(5, p, [.004, .005, .004], 0, 5, 3, 0);
        for (const sign of [-1, 1]) leaf(add(p, [Math.cos(t) * sign * .009, .001, Math.sin(t) * sign * .009]), [Math.cos(t) * sign, .12, Math.sin(t) * sign], .023, .010, 5);
      }
    }
  }
  // Fruit is attached to peripheral foliage, distributed around front and rear.
  for (let i = 0; i < Math.min(ringCount, s.fruit === 'wings' ? 6 : 7); i++) {
    const { c, r, a } = clumps[i], outside = s.fruit === 'cone' ? 1.01 : .87;
    const point = add(c, [Math.cos(a) * r[0] * outside, -r[1] * (s.fruit === 'cone' ? .15 : .69), Math.sin(a) * r[2] * outside]);
    fruit(point, a);
  }

  // Exact catalogue envelope, centred in x/z and grounded at zero; inverse-transpose normals.
  const built = allParts().slice(start), limits = built.map(p => p.box);
  const lo = [0, 1, 2].map(k => Math.min(...limits.map(b => b.min[k]))), hi = [0, 1, 2].map(k => Math.max(...limits.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const centre = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of built) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
      const n = norm(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  return { materials, textures: await textures() };
}
