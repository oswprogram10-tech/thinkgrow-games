// nat028: twelve flowering-bed species, each with a compact and spreading form.
// Opaque, softly rounded plant geometry; no ground discs, cards, or alpha textures.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (c, k) => c.map((v, i) => Math.min(255, v * (Array.isArray(k) ? k[i] : k)));
const color = c => [...c.map(v => Math.max(0, Math.min(255, v)) / 255), 1];

const SPECIES = [
  { key: 'zinnia-elegans', ko: '백일홍', form: 'dahlia', leaf: 'oval', phase: .32, petals: 10, blooms: [4, 5], leafN: [11, 13], flower: tint(P.blush, [1.07, .55, .78]), alt: tint(P.blush, [1.02, .39, .66]), disk: tint(P.clay, [.72, .56, .40]), petal: .104, height: .79, leafW: .050 },
  { key: 'cosmos-bipinnatus', ko: '코스모스', form: 'daisy', leaf: 'fern', phase: 1.44, petals: 8, blooms: [4, 6], leafN: [8, 10], flower: tint(P.blush, [1.08, .68, .88]), alt: tint(P.blush, [1.03, .45, .74]), disk: tint(P.butter, [.92, .68, .24]), petal: .103, height: .90, leafW: .022 },
  { key: 'cosmos-sulphureus', ko: '황화코스모스', form: 'sun-daisy', leaf: 'finely-cut', phase: 2.12, petals: 8, blooms: [4, 5], leafN: [9, 11], flower: tint(P.butter, [1.05, .74, .22]), alt: tint(P.peach, [1.02, .70, .28]), disk: tint(P.clay, [.84, .56, .28]), petal: .091, height: .86, leafW: .028 },
  { key: 'tagetes-erecta', ko: '아프리칸메리골드', form: 'pompon', leaf: 'pinnate', phase: 2.86, petals: 16, blooms: [3, 4], leafN: [11, 13], flower: tint(P.butter, [1.03, .69, .18]), alt: tint(P.peach, [1.04, .58, .20]), disk: tint(P.clay, [.78, .47, .24]), petal: .084, height: .75, leafW: .027 },
  { key: 'tagetes-patula', ko: '프렌치메리골드', form: 'bicolor-pompon', leaf: 'pinnate', phase: 3.61, petals: 10, blooms: [4, 5], leafN: [10, 12], flower: tint(P.butter, [1.05, .78, .20]), alt: tint(P.peach, [1.04, .51, .18]), disk: tint(P.clay, [.78, .48, .24]), petal: .071, height: .70, leafW: .026 },
  { key: 'helianthus-annuus', ko: '해바라기', form: 'sunflower', leaf: 'heart', phase: .87, petals: 12, blooms: [3, 3], leafN: [8, 10], flower: tint(P.butter, [1.06, .74, .18]), alt: tint(P.butter, [1.04, .87, .31]), disk: tint(P.clay, [.49, .30, .18]), petal: .152, height: .94, leafW: .087 },
  { key: 'petunia-x-atkinsiana', ko: '페튜니아', form: 'trumpet', leaf: 'broad', phase: 1.18, petals: 5, blooms: [5, 7], leafN: [12, 15], flower: tint(P.lilac, [.78, .42, 1.14]), alt: tint(P.blush, [1.08, .42, .76]), disk: tint(P.navy, [.82, .60, .78]), petal: .098, height: .63, leafW: .073 },
  { key: 'calibrachoa-x-hybrida', ko: '밀리언벨', form: 'mini-trumpet', leaf: 'small-oval', phase: 2.77, petals: 5, blooms: [7, 9], leafN: [15, 18], flower: tint(P.blush, [1.08, .43, .71]), alt: tint(P.peach, [1.04, .70, .31]), disk: tint(P.clay, [.89, .54, .26]), petal: .056, height: .68, leafW: .038 },
  { key: 'viola-x-wittrockiana', ko: '팬지', form: 'pansy', leaf: 'round', phase: 4.02, petals: 5, blooms: [5, 6], leafN: [9, 11], flower: tint(P.lilac, [.78, .40, 1.10]), alt: tint(P.butter, [1.05, .74, .14]), disk: tint(P.clay, [.82, .55, .30]), petal: .084, height: .63, leafW: .067 },
  { key: 'viola-cornuta', ko: '비올라', form: 'small-pansy', leaf: 'small-round', phase: 4.71, petals: 5, blooms: [6, 8], leafN: [12, 14], flower: tint(P.sky, [.52, .42, 1.12]), alt: tint(P.butter, [1.04, .72, .17]), disk: tint(P.clay, [.78, .52, .28]), petal: .064, height: .65, leafW: .049 },
  { key: 'antirrhinum-majus', ko: '금어초', form: 'spike', leaf: 'lance', phase: 5.38, petals: 3, blooms: [12, 15], leafN: [10, 12], flower: tint(P.blush, [1.05, .44, .68]), alt: tint(P.peach, [1.02, .73, .73]), disk: tint(P.butter, [.90, .60, .18]), petal: .049, height: .91, leafW: .042 },
  { key: 'impatiens-walleriana', ko: '아프리칸봉선화', form: 'impatiens', leaf: 'pointed-oval', phase: 6.02, petals: 5, blooms: [6, 8], leafN: [13, 16], flower: tint(P.blush, [1.08, .43, .52]), alt: tint(P.peach, [1.07, .68, .47]), disk: tint(P.butter, [.90, .56, .18]), petal: .071, height: .75, leafW: .065 },
];

function randomFrom(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}

// Geometry is batched by material so the family stays light on draw calls.
function batches() {
  return Array.from({ length: 7 }, () => ({ P: [], N: [], U: [], I: [] }));
}
function emit(B, material, P, N, U, I) {
  const b = B[material], base = b.P.length / 3;
  b.P.push(...P); b.N.push(...N); b.U.push(...U); b.I.push(...I.map(i => i + base));
}

// Four-sided, closed-looking sweeps form softly folded petals, stems, and leaves.
function sweep(B, material, centers, widths, depths, { sides = 4, flat = 1 } = {}) {
  const P = [], N = [], U = [], I = [];
  for (let r = 0; r < centers.length; r++) {
    const tangent = unit(sub(centers[Math.min(r + 1, centers.length - 1)], centers[Math.max(0, r - 1)]));
    let lateral = unit(cross(tangent, [0, 1, 0]));
    if (Math.hypot(...lateral) < .1) lateral = [1, 0, 0];
    const normal = unit(cross(lateral, tangent));
    for (let s = 0; s < sides; s++) {
      const a = s * TAU / sides, c = Math.cos(a), sn = Math.sin(a);
      P.push(...add(centers[r], add(mul(lateral, c * widths[r]), mul(normal, sn * depths[r] * flat))));
      N.push(...unit(add(mul(lateral, c), mul(normal, sn / Math.max(.08, flat)))));
      U.push(.5 + c * .5, r / (centers.length - 1));
    }
  }
  for (let r = 0; r < centers.length - 1; r++) for (let s = 0; s < sides; s++) {
    const a = r * sides + s, b = r * sides + (s + 1) % sides, c = (r + 1) * sides + (s + 1) % sides, d = (r + 1) * sides + s;
    I.push(a, b, c, a, c, d);
  }
  emit(B, material, P, N, U, I);
}

function stalk(B, material, start, tip, radius, bend = [0, 0, 0]) {
  const centers = [0, .34, .68, 1].map(t => add(add(start, mul(sub(tip, start), t)), [bend[0] * Math.sin(Math.PI * t), 0, bend[2] * Math.sin(Math.PI * t)]));
  sweep(B, material, centers, [radius, radius * .82, radius * .62, radius * .34], [radius, radius * .82, radius * .62, radius * .34], { sides: 5 });
}

function leaf(B, material, root, angle, length, width, style, rng, droop = .13) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], side = [-dir[2], 0, dir[0]];
  const profile = style === 'round' || style === 'small-round' ? [.10, .75, 1, .74, .04]
    : style === 'heart' ? [.12, .78, 1, .80, .06]
      : style === 'lance' || style === 'finely-cut' || style === 'fern' ? [.07, .60, .83, .48, .025]
        : style === 'pinnate' ? [.09, .62, .88, .58, .03]
          : [.08, .64, 1, .68, .025];
  const ts = [0, .24, .50, .76, 1], centers = [], widths = [], depths = [];
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i], sway = Math.sin(t * Math.PI) * (rng() - .5) * width * .16;
    centers.push(add(root, add(mul(dir, length * t), add(mul(side, sway), [0, length * (.20 * t + .14 * Math.sin(t * Math.PI) - droop * t * t), 0]))));
    widths.push(width * profile[i] * .5); depths.push(width * profile[i] * .085);
  }
  sweep(B, material, centers, widths, depths, { sides: 4 });
}

function orb(B, material, center, rx, ry, rz, segments = 8) {
  const rings = 4, P = [], N = [], U = [], I = [];
  P.push(center[0], center[1] + ry, center[2]); N.push(0, 1, 0); U.push(.5, 0);
  for (let r = 1; r <= rings; r++) {
    const theta = Math.PI * r / (rings + 1), sy = Math.cos(theta), sr = Math.sin(theta);
    for (let s = 0; s < segments; s++) {
      const phi = TAU * s / segments, nx = Math.cos(phi) * sr, nz = Math.sin(phi) * sr;
      P.push(center[0] + nx * rx, center[1] + sy * ry, center[2] + nz * rz);
      N.push(...unit([nx / rx, sy / ry, nz / rz])); U.push(s / segments, r / (rings + 1));
    }
  }
  const bottom = P.length / 3; P.push(center[0], center[1] - ry, center[2]); N.push(0, -1, 0); U.push(.5, 1);
  for (let s = 0; s < segments; s++) I.push(0, 1 + s, 1 + (s + 1) % segments);
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < segments; s++) {
    const a = 1 + r * segments + s, b = 1 + r * segments + (s + 1) % segments;
    I.push(a, a + segments, b + segments, a, b + segments, b);
  }
  const last = 1 + (rings - 1) * segments;
  for (let s = 0; s < segments; s++) I.push(bottom, last + (s + 1) % segments, last + s);
  emit(B, material, P, N, U, I);
}

function petal(B, material, center, angle, length, width, lift = .012, sway = 0) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], side = [-dir[2], 0, dir[0]];
  const ts = [0, .34, .72, 1], profile = [.17, .90, .80, .035], centers = [];
  for (const t of ts) centers.push(add(center, add(mul(dir, length * t), add(mul(side, sway * Math.sin(t * Math.PI)), [0, lift * t + Math.sin(Math.PI * t) * length * .075, 0]))));
  sweep(B, material, centers, profile.map(v => width * v * .5), profile.map(v => width * v * .105), { sides: 4, flat: .9 });
}

function bloom(B, spec, center, radius, rng, index) {
  const kind = spec.form;
  if (kind === 'pansy' || kind === 'small-pansy') {
    for (let i = 0; i < 5; i++) {
      const a = spec.phase + i * TAU / 5 + .12;
      const wide = i === 0 ? 1.10 : i > 2 ? .88 : .75;
      petal(B, (i === 0 || (index + i) % 4 === 0) ? 4 : 3, center, a, radius * (i === 0 ? 1.02 : .86), radius * wide, .008, (rng() - .5) * radius * .08);
    }
    orb(B, 5, add(center, [0, .012, 0]), radius * .20, radius * .095, radius * .20, 7);
    // Short dark nectar rays on the lower lobe are visible as a pansy face.
    for (const s of [-1, 0, 1]) {
      const a = spec.phase + Math.PI / 2 + s * .18, tip = add(center, [Math.cos(a) * radius * .48, .016, Math.sin(a) * radius * .48]);
      stalk(B, 6, add(center, [0, .014, 0]), tip, radius * .024);
    }
    return;
  }

  if (kind === 'spike') {
    // Snapdragon's two-lipped blossoms sit close along an upright raceme.
    for (let l = 0; l < 3; l++) {
      const a = spec.phase + l * TAU / 3, side = [Math.cos(a), 0, Math.sin(a)];
      petal(B, l % 2 ? 4 : 3, center, a - .50, radius * .72, radius * .65, .014, radius * .13);
      petal(B, l % 2 ? 3 : 4, center, a + .50, radius * .70, radius * .63, .018, -radius * .12);
      petal(B, 3, center, a + Math.PI / 2, radius * .58, radius * .70, .020, 0);
      orb(B, 5, add(center, mul(side, radius * .08)), radius * .19, radius * .20, radius * .19, 6);
    }
    return;
  }

  if (kind === 'trumpet' || kind === 'mini-trumpet') {
    const n = spec.petals;
    for (let i = 0; i < n; i++) {
      const a = spec.phase + i * TAU / n + index * .21;
      petal(B, i % 3 === 0 ? 4 : 3, center, a, radius * (kind === 'mini-trumpet' ? .88 : 1.0), radius * (kind === 'mini-trumpet' ? .72 : .78), .018, (rng() - .5) * radius * .06);
    }
    orb(B, 5, add(center, [0, .020, 0]), radius * .25, radius * .12, radius * .25, 7);
    const spur = add(center, [Math.cos(spec.phase) * radius * .17, -.04 * radius, Math.sin(spec.phase) * radius * .17]);
    stalk(B, 2, add(center, [0, -.004, 0]), spur, radius * .07);
    return;
  }

  if (kind === 'impatiens') {
    for (let i = 0; i < 5; i++) {
      const a = spec.phase + i * TAU / 5 + .24;
      petal(B, i === 2 ? 4 : 3, center, a, radius * (i === 2 ? .95 : .78), radius * (i === 2 ? .88 : .70), .022, (rng() - .5) * radius * .07);
    }
    orb(B, 5, add(center, [0, .016, 0]), radius * .18, radius * .12, radius * .18, 7);
    const spurEnd = add(center, [Math.cos(spec.phase + Math.PI) * radius * .58, .005, Math.sin(spec.phase + Math.PI) * radius * .58]);
    stalk(B, 2, add(center, [0, -.005, 0]), spurEnd, radius * .035);
    return;
  }

  const pompon = kind === 'pompon' || kind === 'bicolor-pompon';
  const daisy = kind === 'daisy' || kind === 'sun-daisy' || kind === 'sunflower';
  if (pompon) {
    const n = spec.petals, layers = kind === 'pompon' ? 2 : 2;
    for (let layer = 0; layer < layers; layer++) {
      const count = layer ? Math.max(7, Math.round(n * .58)) : n;
      for (let i = 0; i < count; i++) {
        const a = spec.phase + i * TAU / count + layer * .21 + index * .17;
        const mat = kind === 'bicolor-pompon' ? ((i + layer) % 2 ? 4 : 3) : (layer ? 4 : (i % 4 ? 3 : 4));
        petal(B, mat, add(center, [0, layer * radius * .12, 0]), a, radius * (layer ? .60 : .78), radius * (kind === 'pompon' ? .28 : .35), .009 + layer * .008, (rng() - .5) * radius * .10);
      }
    }
    orb(B, 5, add(center, [0, .018, 0]), radius * .22, radius * .13, radius * .22, 7);
    return;
  }

  const n = spec.petals;
  const layered = kind === 'dahlia' || kind === 'sunflower';
  const layers = layered ? 2 : 1;
  for (let layer = 0; layer < layers; layer++) {
    const count = layer ? Math.max(6, Math.round(n * .66)) : n;
    for (let i = 0; i < count; i++) {
      const a = spec.phase + i * TAU / count + layer * .24 + index * .19;
      const colorMat = (i + layer + index) % 4 === 0 ? 4 : 3;
      const len = radius * (layer ? .66 : 1.0), width = radius * (kind === 'sunflower' ? .37 : kind === 'dahlia' ? .35 : kind === 'sun-daisy' ? .41 : .34);
      petal(B, colorMat, add(center, [0, layer * radius * .11, 0]), a, len, width, .012 + layer * .008, (rng() - .5) * radius * .055);
    }
  }
  const diskScale = kind === 'sunflower' ? .40 : kind === 'dahlia' ? .27 : .20;
  orb(B, 5, add(center, [0, radius * .08, 0]), radius * diskScale, radius * .17, radius * diskScale, kind === 'sunflower' ? 10 : 8);
  // Tiny, opaque flecks of pollen on the larger sunflower and zinnia centres.
  if (kind === 'sunflower' || kind === 'dahlia') for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + rng() * .2, r = radius * diskScale * (.38 + rng() * .35);
    orb(B, 6, add(center, [Math.cos(a) * r, radius * .23, Math.sin(a) * r]), radius * .045, radius * .03, radius * .045, 5);
  }
}

function roots(spec, wide, W, D, rng) {
  const count = wide ? 5 : 3, out = [];
  for (let i = 0; i < count; i++) {
    const angle = spec.phase + i * (wide ? 2.34 : 2.40) + (rng() - .5) * .55;
    const radius = (wide ? .27 : .15) * (.70 + rng() * .55);
    out.push([Math.cos(angle) * W * radius + (rng() - .5) * W * .035, .012,
      Math.sin(angle) * D * radius + (rng() - .5) * D * .035]);
  }
  return out;
}

function foliage(B, spec, root, wide, W, H, rng, clump) {
  const count = spec.leafN[wide ? 1 : 0] / (wide ? 5 : 3);
  const leaves = Math.max(3, Math.round(count));
  const phase = spec.phase + clump * 1.18 + rng() * .5;
  if (spec.leaf === 'fern' || spec.leaf === 'finely-cut' || spec.leaf === 'pinnate') {
    const fronds = spec.leaf === 'fern' ? 2 : 1;
    for (let f = 0; f < fronds; f++) {
      const a = phase + f * 2.9, dir = [Math.cos(a), 0, Math.sin(a)], top = add(root, mul(dir, W * .13));
      const rachisTip = add(top, [0, H * .18, 0]);
      stalk(B, 2, add(root, [0, .02, 0]), rachisTip, .0035 * W / .4);
      for (let j = 0; j < 4; j++) for (const sign of [-1, 1]) {
        const t = .20 + j * .18, at = add(root, [dir[0] * W * (.035 + .095 * t), H * (.035 + .15 * t), dir[2] * W * (.035 + .095 * t)]);
        const side = a + sign * (1.12 + j * .045), len = W * (.13 - j * .012) * (.88 + rng() * .22);
        leaf(B, (j + sign + clump) % 4 === 0 ? 1 : 0, at, side, len, spec.leafW * (.75 + rng() * .3), 'lance', rng, .22);
      }
    }
    return;
  }
  for (let i = 0; i < leaves; i++) {
    const a = phase + i * 2.39996 + (rng() - .5) * .34;
    const upper = i % 3 === 0;
    const length = W * (spec.form === 'sunflower' ? .31 : spec.form === 'spike' ? .24 : wide ? .27 : .23) * (.82 + rng() * .36);
    const width = spec.leafW * (.78 + rng() * .45) * Math.max(.56, W / .4);
    const baseY = .018 + (upper ? H * .08 : 0);
    const material = i % 4 === 0 ? 1 : 0;
    leaf(B, material, add(root, [0, baseY, 0]), a, length, width,
      spec.leaf === 'heart' ? 'heart' : spec.leaf === 'round' || spec.leaf === 'small-round' ? 'round' : spec.leaf, rng,
      spec.form === 'sunflower' ? .28 : spec.leaf === 'pointed-oval' ? .12 : .18);
  }
}

function makePlant(B, spec, wide, row, rng) {
  const W = Number(row.w), D = Number(row.d), H = Number(row.h), rootList = roots(spec, wide, W, D, rng);
  rootList.forEach((root, c) => foliage(B, spec, root, wide, W, H, rng, c));

  if (spec.form === 'spike') {
    const stemCount = wide ? 3 : 2;
    for (let s = 0; s < stemCount; s++) {
      const root = rootList[s % rootList.length], lean = spec.phase + s * 2.1;
      const top = add(root, [Math.cos(lean) * W * .035, H * .86, Math.sin(lean) * D * .035]);
      stalk(B, 2, root, top, W * .018, [Math.cos(lean) * W * .018, 0, Math.sin(lean) * D * .018]);
      for (let j = 0; j < 6; j++) {
        const t = .24 + j * .115, at = add(root, [Math.cos(lean) * W * .035 * t, H * .86 * t, Math.sin(lean) * D * .035 * t]);
        bloom(B, spec, at, Math.min(W, D) * (.055 - j * .003) * (.90 + rng() * .2), rng, s * 6 + j);
        if (j % 2 === 0) {
          const a = lean + Math.PI * (j % 3 ? .62 : 1.30), br = add(at, [Math.cos(a) * W * .05, -H * .035, Math.sin(a) * D * .05]);
          stalk(B, 2, at, br, W * .005);
          leaf(B, j % 4 ? 0 : 1, at, a, W * .12, spec.leafW * .60, 'lance', rng, .22);
        }
      }
    }
    return;
  }

  const n = spec.blooms[wide ? 1 : 0];
  for (let i = 0; i < n; i++) {
    const root = rootList[i % rootList.length], angle = spec.phase + i * 2.39996 + (rng() - .5) * .40;
    const headH = H * spec.height * (.84 + rng() * .14);
    const reach = W * (wide ? .12 : .085), tip = add(root, [Math.cos(angle) * reach, headH, Math.sin(angle) * D * (wide ? .10 : .07)]);
    stalk(B, 2, root, tip, W * (spec.form === 'sunflower' ? .028 : .015), [Math.cos(angle) * W * .018, 0, Math.sin(angle) * D * .014]);
    // Small opposite leaves on the stems finish the branching silhouette.
    if (['dahlia', 'sunflower', 'trumpet', 'spike', 'impatiens'].includes(spec.form) && i % 2 === 0) {
      const t = .38 + rng() * .16, node = add(root, [Math.cos(angle) * reach * t, headH * t, Math.sin(angle) * D * .07 * t]);
      leaf(B, i % 4 ? 0 : 1, node, angle + (i % 3 ? 2.25 : -1.0), W * .14, spec.leafW * .78, spec.leaf, rng, .15);
    }
    const flower = add(tip, [0, Math.min(H * .025, .018), 0]);
    const size = Math.min(W, D) * (spec.form === 'sunflower' ? .23 : spec.form === 'pompon' || spec.form === 'bicolor-pompon' ? .17 : spec.form === 'dahlia' ? .19 : spec.form === 'trumpet' ? .16 : spec.form === 'mini-trumpet' ? .12 : spec.form === 'pansy' ? .19 : spec.form === 'small-pansy' ? .15 : spec.form === 'impatiens' ? .15 : .17);
    bloom(B, spec, flower, size * (.85 + rng() * .22), rng, i);
  }
}

let sharedTextures;
function textures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .027) ** 2)) * .085;
      const sideVeins = Math.cos((u * 9 + Math.sin(v * TAU * 2) * .11) * TAU) * .018;
      const mottling = Math.sin(u * 43 + v * 29) * Math.sin(v * 51 - u * 19) * .012;
      return P.ivory.map(c => c * (.91 + midrib + sideVeins + mottling));
    }, { quality: 86 }),
    texture(128, (u, v) => {
      const veins = Math.cos((u - .5) * TAU * 8) * Math.exp(-v * 1.4) * .035;
      const petalRibs = Math.cos((u - .5) * TAU * 5 + v * 2.0) * .012;
      const specks = Math.sin(u * 151 + v * 83) * Math.sin(u * 47 - v * 191) > .93 ? -.045 : 0;
      return P.ivory.map(c => c * (.95 + veins + petalRibs + specks));
    }, { quality: 86 }),
  ]);
}

function fitCatalog(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [Number(row.w), Number(row.h), Number(row.d)];
  const scale = target.map((v, k) => v / Math.max(max[k] - min[k], 1e-5));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key) || row.name.includes(s.ko));
  if (!spec) throw new Error(`nat028: unknown flowering species ${row.short} (${row.name})`);
  const wide = row.name.includes('넓게 퍼진') || /-002-v1$/.test(row.short);
  const rng = randomFrom(`${spec.key}:${wide ? 'spreading' : 'basic'}`);
  const B = batches(), first = allParts().length;
  makePlant(B, spec, wide, row, rng);
  for (let material = 0; material < B.length; material++) {
    const b = B[material]; if (!b.P.length) continue;
    const part = { material, positions: b.P, normals: b.N, uvs: b.U, indices: b.I, box: bounds(b.P) };
    allParts().push(part);
  }
  const parts = allParts().slice(first), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat028 point budget: ${row.short}, ${points} points`);
  fitCatalog(parts, row);
  const green = tint(P.sage, [.70, .93, .55]);
  const fresh = tint(mix(P.sage, P.mint, .38), [.82, .93, .70]);
  const stem = tint(P.sage, [.56, .78, .45]);
  return {
    materials: [
      { name: `${spec.key} deep green leaves`, texture: 0, color: color(green) },
      { name: `${spec.key} sunlit new leaves`, texture: 0, color: color(fresh) },
      { name: `${spec.key} green branching stems`, texture: 0, color: color(stem) },
      { name: `${spec.key} species flower`, texture: 1, color: color(spec.flower) },
      { name: `${spec.key} petal highlights`, texture: 1, color: color(spec.alt) },
      { name: `${spec.key} pollen and flower face`, texture: 1, color: color(spec.disk) },
      { name: `${spec.key} pollen flecks and face marks`, texture: 1, color: color(tint(spec.disk, [.72, .72, .74])) },
    ],
    textures: await textures(),
    bake: { rays: 28, far: Math.max(.012, Math.min(.09, Number(row.h) * .12)), strength: .28 },
  };
}
