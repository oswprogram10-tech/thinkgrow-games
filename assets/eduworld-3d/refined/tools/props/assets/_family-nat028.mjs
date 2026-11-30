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
const color = c => [...c.map(v => {
  const s = Math.max(0, Math.min(255, v)) / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];

const SPECIES = [
  { key: 'zinnia-elegans', ko: '백일홍', form: 'dahlia', leaf: 'oval', phase: .32, petals: 10, blooms: [3, 4], leafN: [11, 13], flower: tint(P.blush, [1.07, .62, .86]), alt: tint(P.blush, [1.02, .49, .74]), disk: tint(P.blush, [.68, .36, .48]), petal: .104, height: .79, leafW: .070 },
  { key: 'cosmos-bipinnatus', ko: '코스모스', form: 'daisy', leaf: 'fern', phase: 1.44, petals: 8, blooms: [3, 4], leafN: [8, 10], flower: tint(P.blush, [1.08, .68, .88]), alt: tint(P.blush, [1.03, .55, .79]), disk: tint(P.butter, [1, .85, .26]), petal: .103, height: .90, leafW: .012 },
  { key: 'cosmos-sulphureus', ko: '황화코스모스', form: 'sun-daisy', leaf: 'finely-cut', phase: 2.12, petals: 8, blooms: [3, 4], leafN: [9, 11], flower: tint(P.butter, [1.05, .88, .27]), alt: tint(P.peach, [1.02, .78, .31]), disk: tint(P.clay, [.94, .70, .30]), petal: .091, height: .86, leafW: .024 },
  { key: 'tagetes-erecta', ko: '아프리칸메리골드', form: 'pompon', leaf: 'pinnate', phase: 2.86, petals: 13, blooms: [3, 4], leafN: [11, 13], flower: tint(P.butter, [1.05, .88, .25]), alt: tint(P.butter, [1.03, .79, .20]), disk: tint(P.clay, [.78, .47, .24]), petal: .084, height: .75, leafW: .027 },
  { key: 'tagetes-patula', ko: '프렌치메리골드', form: 'bicolor-pompon', leaf: 'pinnate', phase: 3.61, petals: 9, blooms: [4, 5], leafN: [10, 12], flower: tint(P.butter, [1.05, .78, .20]), alt: tint(P.peach, [1.04, .51, .18]), disk: tint(P.clay, [.78, .48, .24]), petal: .071, height: .70, leafW: .026 },
  { key: 'helianthus-annuus', ko: '해바라기', form: 'sunflower', leaf: 'heart', phase: .87, petals: 12, blooms: [2, 3], leafN: [8, 10], flower: tint(P.butter, [1.06, .91, .24]), alt: tint(P.butter, [1.04, .84, .18]), disk: tint(P.clay, [.49, .40, .30]), petal: .152, height: .94, leafW: .120 },
  { key: 'petunia-x-atkinsiana', ko: '페튜니아', form: 'trumpet', leaf: 'broad', phase: 1.18, petals: 5, blooms: [5, 7], leafN: [12, 15], flower: tint(P.lilac, [.78, .42, 1.14]), alt: tint(P.lilac, [.88, .57, 1.12]), disk: tint(P.navy, [.82, .60, .78]), petal: .098, height: .63, leafW: .073 },
  { key: 'calibrachoa-x-hybrida', ko: '밀리언벨', form: 'mini-trumpet', leaf: 'small-oval', phase: 2.77, petals: 5, blooms: [7, 9], leafN: [15, 18], flower: tint(P.lilac, [.86, .54, 1.10]), alt: tint(P.lilac, [.92, .64, 1.12]), disk: tint(P.butter, [.96, .75, .24]), petal: .056, height: .68, leafW: .038 },
  { key: 'viola-x-wittrockiana', ko: '팬지', form: 'pansy', leaf: 'round', phase: 4.02, petals: 5, blooms: [3, 5], leafN: [9, 11], flower: tint(P.lilac, [.78, .45, 1.10]), alt: tint(P.lilac, [.91, .64, 1.10]), disk: tint(P.butter, [.96, .84, .30]), petal: .084, height: .63, leafW: .067 },
  { key: 'viola-cornuta', ko: '비올라', form: 'small-pansy', leaf: 'small-round', phase: 4.71, petals: 5, blooms: [4, 6], leafN: [12, 14], flower: tint(P.lilac, [.88, .61, 1.12]), alt: tint(P.lilac, [.97, .76, 1.12]), disk: tint(P.butter, [.95, .84, .25]), petal: .064, height: .65, leafW: .049 },
  { key: 'antirrhinum-majus', ko: '금어초', form: 'spike', leaf: 'lance', phase: 5.38, petals: 3, blooms: [12, 15], leafN: [10, 12], flower: tint(P.blush, [1.05, .44, .68]), alt: tint(P.peach, [1.02, .73, .73]), disk: tint(P.butter, [.90, .60, .18]), petal: .049, height: .91, leafW: .042 },
  { key: 'impatiens-walleriana', ko: '아프리칸봉선화', form: 'impatiens', leaf: 'pointed-oval', phase: 6.02, petals: 5, blooms: [4, 6], leafN: [13, 16], flower: tint(P.blush, [1.08, .57, .73]), alt: tint(P.blush, [1.04, .69, .86]), disk: tint(P.butter, [.96, .84, .28]), petal: .071, height: .75, leafW: .065 },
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

// The kit batches by material after it shades each individual botanical piece.
function batches() {
  return [];
}
function emit(B, material, P, N, U, I) {
  // Keep smooth analytic normals on the thin, closed petal and leaf sections.
  for (let i = 0; i < N.length; i += 3) {
    const n = unit(N.slice(i, i + 3));
    for (let k = 0; k < 3; k++) N[i + k] = n[k];
  }
  B.push({ material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });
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
    I.push(a, c, b, a, d, c);
  }
  for (let s = 1; s < sides - 1; s++) {
    I.push(0, s, s + 1);
    const end = (centers.length - 1) * sides;
    I.push(end, end + s + 1, end + s);
  }
  emit(B, material, P, N, U, I);
}

function stalk(B, material, start, tip, radius, bend = [0, 0, 0]) {
  const centers = [0, .34, .68, 1].map(t => add(add(start, mul(sub(tip, start), t)), [bend[0] * Math.sin(Math.PI * t), 0, bend[2] * Math.sin(Math.PI * t)]));
  sweep(B, material, centers, [radius, radius * .82, radius * .62, radius * .34], [radius, radius * .82, radius * .62, radius * .34], { sides: 5 });
}

function leaf(B, material, root, angle, length, width, style, rng, droop = .13) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], side = [-dir[2], 0, dir[0]];
  const profile = style === 'round' || style === 'small-round' ? [.10, .84, 1, .81, .04]
    : style === 'heart' ? [.12, 1, .90, .54, .015]
      : style === 'lance' || style === 'finely-cut' || style === 'fern' ? [.07, .60, .83, .48, .025]
        : style === 'pinnate' ? [.09, .62, .88, .58, .03]
          : style === 'broad' || style === 'small-oval' ? [.10, .82, 1, .77, .03]
            : [.08, .76, 1, .65, .025];
  const ts = [0, .24, .50, .76, 1], centers = [], widths = [], depths = [];
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i], sway = Math.sin(t * Math.PI) * (rng() - .5) * width * .16;
    centers.push(add(root, add(mul(dir, length * t), add(mul(side, sway), [0, length * (.20 * t + .14 * Math.sin(t * Math.PI) - droop * t * t), 0]))));
    widths.push(width * profile[i] * .5); depths.push(width * profile[i] * .085);
  }
  sweep(B, material, centers, widths, depths, { sides: 4 });
}

// A six-point folded lacinia for the fine secondary divisions of cosmos foliage.
function lacinia(B, material, root, angle, length, width) {
  const d = [Math.cos(angle), .14, Math.sin(angle)], s = [-d[2], 0, d[0]], up = [0, 1, 0];
  const mid = add(root, mul(d, length * .55)), tip = add(root, mul(d, length));
  const P = [...root], N = [...unit(add(mul(d, -.5), up))], U = [.5, 0];
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    P.push(...add(mid, add(mul(s, Math.cos(a) * width / 2), mul(up, Math.sin(a) * width * .12))));
    N.push(...unit(add(mul(s, Math.cos(a) * .55), mul(up, Math.sin(a) * .85)))); U.push(.5 + Math.cos(a) * .5, .55);
  }
  P.push(...tip); N.push(...unit(add(d, up))); U.push(.5, 1);
  const I = [];
  for (let i = 0; i < 4; i++) { const next = (i + 1) % 4; I.push(0, 1 + i, 1 + next, 5, 1 + next, 1 + i); }
  emit(B, material, P, N, U, I);
}

function orb(B, material, center, rx, ry, rz, segments = 8, rings = 3) {
  const P = [], N = [], U = [], I = [];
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
  for (let s = 0; s < segments; s++) I.push(0, 1 + (s + 1) % segments, 1 + s);
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < segments; s++) {
    const a = 1 + r * segments + s, b = 1 + r * segments + (s + 1) % segments;
    I.push(a, b + segments, a + segments, a, b, b + segments);
  }
  const last = 1 + (rings - 1) * segments;
  for (let s = 0; s < segments; s++) I.push(bottom, last + s, last + (s + 1) % segments);
  emit(B, material, P, N, U, I);
}

function petal(B, material, center, angle, length, width, lift = .012, sway = 0) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], side = [-dir[2], 0, dir[0]];
  const P = [...center], N = [0, 1, 0], U = [.5, 0], I = [];
  const at = t => add(center, add(mul(dir, length * t), add(mul(side, sway * Math.sin(t * Math.PI)), [0, lift * t + Math.sin(Math.PI * t) * length * .12, 0])));
  const ts = [.18, .50, .78, .94], widths = [.36, .85, 1, .65];
  for (let r = 0; r < ts.length; r++) {
    const t = ts[r], w = width * widths[r] * .5, c = at(t);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2, lateral = Math.cos(a), y = Math.sin(a);
      P.push(...add(c, add(mul(side, lateral * w), [0, y * width * .07 * widths[r], 0])));
      N.push(...unit(add(mul(side, lateral * .65), add([0, y * .85, 0], mul(dir, t > .8 ? .20 : -.08)))));
      U.push(.5 + lateral * .5, t);
    }
  }
  const tip = P.length / 3;
  P.push(...at(1)); N.push(...unit(add(dir, [0, .4, 0]))); U.push(.5, 1);
  for (let k = 0; k < 4; k++) {
    const next = (k + 1) % 4;
    I.push(0, 1 + k, 1 + next);
    for (let r = 0; r < ts.length - 1; r++) {
      const a = 1 + r * 4 + k, b = 1 + r * 4 + next;
      I.push(a, b + 4, b, a, a + 4, b + 4);
    }
    const last = 1 + (ts.length - 1) * 4;
    I.push(tip, last + next, last + k);
  }
  emit(B, material, P, N, U, I);
}

function trumpet(B, material, radius, phase) {
  const segments = 20, P = [], N = [], U = [], I = [];
  for (const back of [false, true]) {
    const base = P.length / 3, offset = back ? -.045 * radius : 0;
    P.push(0, -radius * .34 + offset, 0); N.push(0, back ? -1 : 1, 0); U.push(.5, .5);
    for (let r = 0; r < 2; r++) for (let s = 0; s < segments; s++) {
      const a = phase + s * TAU / segments, wave = Math.cos((a - phase) * 5);
      const reach = radius * (r ? .92 + .08 * wave : .28), y = radius * (r ? .05 + wave * .035 : -.17) + offset;
      P.push(Math.cos(a) * reach, y, Math.sin(a) * reach);
      const normal = unit([Math.cos(a) * (r ? -.07 : -.44), 1, Math.sin(a) * (r ? -.07 : -.44)]);
      N.push(...mul(normal, back ? -1 : 1)); U.push(.5 + Math.cos(a) * reach / radius / 2, .5 + Math.sin(a) * reach / radius / 2);
    }
    for (let s = 0; s < segments; s++) {
      const n = (s + 1) % segments, a = base + 1 + s, b = base + 1 + n, c = b + segments, d = a + segments;
      const order = [base, b, a, a, c, d, a, b, c];
      for (let k = 0; k < order.length; k += 3) I.push(order[k], order[k + (back ? 2 : 1)], order[k + (back ? 1 : 2)]);
    }
  }
  for (let s = 0; s < segments; s++) {
    const a = 1 + segments + s, b = 1 + segments + (s + 1) % segments, c = b + 41, d = a + 41;
    I.push(a, b, c, a, c, d);
  }
  emit(B, material, P, N, U, I);
}

function flower(B, spec, center, radius, rng, index, normal) {
  const first = B.length;
  bloom(B, spec, [0, 0, 0], radius, rng, index);
  const n = unit(normal), x = unit(cross(n, [0, 0, 1])), z = cross(x, n);
  const turn = p => add(mul(x, p[0]), add(mul(n, p[1]), mul(z, p[2])));
  for (const part of B.slice(first)) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const p = add(center, turn(part.positions.slice(i, i + 3))), q = unit(turn(part.normals.slice(i, i + 3)));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = p[k]; part.normals[i + k] = q[k]; }
    }
    part.box = bounds(part.positions);
  }
}

function bloom(B, spec, center, radius, rng, index) {
  const kind = spec.form;
  if (kind === 'pansy' || kind === 'small-pansy') {
    for (let i = 0; i < 5; i++) {
      const a = spec.phase + i * TAU / 5 + .12;
      const wide = i === 0 ? 1.10 : i > 2 ? .88 : .75;
      petal(B, (i === 0 || (index + i) % 4 === 0) ? 4 : 3, center, a, radius * (i === 0 ? 1.02 : .86), radius * wide, .008, (rng() - .5) * radius * .08);
    }
    orb(B, 5, add(center, [0, radius * .10, 0]), radius * .13, radius * .065, radius * .13, 7);
    // Short dark nectar rays on the lower lobe are visible as a pansy face.
    for (const s of [-1, 0, 1]) {
      const a = spec.phase + Math.PI / 2 + s * .18, tip = add(center, [Math.cos(a) * radius * .48, radius * .13, Math.sin(a) * radius * .48]);
      stalk(B, 6, add(center, [0, radius * .13, 0]), tip, radius * .019);
    }
    return;
  }

  if (kind === 'spike') {
    // Snapdragon's two-lipped blossoms sit close along an upright raceme.
    const a = Math.PI / 2, side = [Math.cos(a), 0, Math.sin(a)];
    orb(B, 3, add(center, [0, radius * .18, -radius * .22]), radius * .59, radius * .35, radius * .53, 7, 2);
    petal(B, 4, center, a - .50, radius * .72, radius * .70, radius * .16, radius * .13);
    petal(B, 3, center, a + .50, radius * .70, radius * .70, radius * .18, -radius * .12);
    orb(B, 5, add(center, mul(side, radius * .08)), radius * .16, radius * .12, radius * .16, 5, 1);
    return;
  }

  if (kind === 'trumpet' || kind === 'mini-trumpet') {
    trumpet(B, index % 3 === 0 ? 4 : 3, radius, spec.phase + index * .25);
    orb(B, 5, add(center, [0, -radius * .18, 0]), radius * .13, radius * .045, radius * .13, 6);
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
  if (pompon) {
    const n = spec.petals, layers = 2;
    // A plump cushion beneath the curled tiers gives marigolds a pompon silhouette.
    orb(B, 3, add(center, [0, radius * .24, 0]), radius * .72, radius * .40, radius * .72, 12);
    for (let layer = 0; layer < layers; layer++) {
      const count = layer ? 5 : n;
      for (let i = 0; i < count; i++) {
        const a = spec.phase + i * TAU / count + layer * .21 + index * .17;
        const mat = kind === 'bicolor-pompon' ? ((i + layer) % 2 ? 4 : 3) : (layer ? 4 : (i % 4 ? 3 : 4));
        petal(B, mat, add(center, [0, layer ? radius * .37 : 0, 0]), a, radius * (layer ? .60 : .94), radius * (layer ? .65 : kind === 'pompon' ? .54 : .64), radius * (layer ? .24 : .33), (rng() - .5) * radius * .10);
      }
    }
    return;
  }

  const n = spec.petals;
  const layers = kind === 'dahlia' ? 3 : 1;
  for (let layer = 0; layer < layers; layer++) {
    const count = layer === 2 ? 4 : layer ? 7 : n;
    for (let i = 0; i < count; i++) {
      const a = spec.phase + i * TAU / count + layer * .24 + index * .19;
      const colorMat = (i + layer + index) % 4 === 0 ? 4 : 3;
      const len = radius * (layer === 2 ? .40 : layer ? .70 : 1), width = radius * (kind === 'sunflower' ? .30 : kind === 'dahlia' ? layer === 2 ? .31 : .54 : kind === 'sun-daisy' ? .59 : .63);
      petal(B, colorMat, add(center, [0, layer * radius * .14, 0]), a, len, width, radius * (kind === 'dahlia' ? .13 + layer * .10 : .045), (rng() - .5) * radius * .055);
    }
  }
  const diskScale = kind === 'sunflower' ? .40 : kind === 'dahlia' ? .27 : .20;
  const diskY = kind === 'dahlia' ? .40 : kind === 'sunflower' ? .13 : .08;
  orb(B, 5, add(center, [0, radius * diskY, 0]), radius * diskScale, radius * (kind === 'dahlia' ? .10 : .17), radius * diskScale, kind === 'sunflower' ? 10 : 8);
  // Tiny, opaque flecks of pollen on the larger sunflower and zinnia centres.
  if (kind === 'sunflower' || kind === 'dahlia') for (let i = 0; i < 3; i++) {
    const a = i * TAU / 6 + rng() * .2, r = radius * diskScale * (.38 + rng() * .35);
    orb(B, 6, add(center, [Math.cos(a) * r, radius * (diskY + .14), Math.sin(a) * r]), radius * .035, radius * .025, radius * .035, 5, 2);
  }
}

function roots(spec, wide, W, D, rng) {
  const count = spec.form === 'spike' ? wide ? 3 : 2 : Math.min(wide ? 5 : 3, spec.blooms[wide ? 1 : 0]), out = [];
  for (let i = 0; i < count; i++) {
    const angle = spec.phase + i * (wide ? 2.34 : 2.40) + (rng() - .5) * .55;
    const radius = (wide ? .27 : .15) * (.70 + rng() * .55);
    out.push([Math.cos(angle) * W * radius + (rng() - .5) * W * .035, .012,
      Math.sin(angle) * D * radius + (rng() - .5) * D * .035]);
  }
  return out;
}

function foliage(B, spec, root, wide, W, H, rng, clump) {
  const crowns = spec.form === 'spike' ? wide ? 3 : 2 : Math.min(wide ? 5 : 3, spec.blooms[wide ? 1 : 0]);
  const count = spec.leafN[wide ? 1 : 0] / crowns;
  const leaves = Math.max(3, Math.round(count));
  const phase = spec.phase + clump * 1.18 + rng() * .5;
  if (spec.leaf === 'fern' || spec.leaf === 'finely-cut' || spec.leaf === 'pinnate') {
    const fronds = 1;
    for (let f = 0; f < fronds; f++) {
      const a = phase + f * 2.9, dir = [Math.cos(a), 0, Math.sin(a)], top = add(root, mul(dir, W * (spec.leaf === 'fern' ? .37 : .30)));
      const rachisTip = add(top, [0, H * .32, 0]), base = add(root, [0, H * .09, 0]);
      stalk(B, 2, base, rachisTip, .0035 * W / .4);
      const pairs = spec.leaf === 'pinnate' ? 3 : 4;
      for (let j = 0; j < pairs; j++) for (const sign of [-1, 1]) {
        const t = .20 + j * .18, at = mix(base, rachisTip, t);
        const side = a + sign * (1.12 + j * .045), len = W * (.16 - j * .015) * (.88 + rng() * .22);
        leaf(B, (j + sign + clump) % 4 === 0 ? 1 : 0, at, side, len, spec.leafW * (.75 + rng() * .3), 'lance', rng, .22);
        if (spec.leaf === 'fern') {
          const node = add(at, [Math.cos(side) * len * .55, len * .13, Math.sin(side) * len * .55]);
          for (const s of [-1, 1]) lacinia(B, j % 3 ? 0 : 1, node, side + s * .70, len * .42, spec.leafW * .34);
        }
      }
    }
    return;
  }
  for (let i = 0; i < leaves; i++) {
    const a = phase + i * 2.39996 + (rng() - .5) * .34;
    const upper = i % 3 === 0;
    const length = W * (spec.form === 'sunflower' ? .34 : spec.form === 'spike' ? .24 : wide ? .26 : .25) * (.82 + rng() * .36);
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
      const height = H * (.94 - s * .045), top = add(root, [Math.cos(lean) * W * .10, height, Math.sin(lean) * D * .07]);
      stalk(B, 2, root, top, W * .018, [Math.cos(lean) * W * .018, 0, Math.sin(lean) * D * .018]);
      for (let j = 0; j < 6; j++) {
        const t = .39 + j * .102, node = mix(root, top, t), a = spec.phase + s * 1.2 + j * 2.3;
        const at = add(node, [Math.cos(a) * W * .075, 0, Math.sin(a) * D * .075]);
        stalk(B, 2, node, at, W * .006);
        flower(B, spec, at, Math.min(W, D) * (.205 - j * .013) * (.90 + rng() * .2), rng, s * 6 + j, [Math.cos(a) * .5, .48, .85]);
        if (j % 2 === 0) {
          const a = lean + Math.PI * (j % 3 ? .62 : 1.30), br = add(node, [Math.cos(a) * W * .05, -H * .035, Math.sin(a) * D * .05]);
          stalk(B, 2, at, br, W * .005);
          leaf(B, j % 4 ? 0 : 1, node, a, W * .16, spec.leafW * .85, 'lance', rng, .22);
        }
      }
      orb(B, 1, top, W * .022, H * .018, W * .022, 5);
    }
    return;
  }

  const n = spec.blooms[wide ? 1 : 0];
  for (let i = 0; i < n; i++) {
    const root = rootList[i % rootList.length], angle = spec.phase + i * 2.39996 + (rng() - .5) * .40;
    let headH = H * spec.height * (.72 + rng() * .26);
    const reach = W * (wide ? .12 : .085);
    let tip = add(root, [Math.cos(angle) * reach, headH, Math.sin(angle) * D * (wide ? .10 : .07)]);
    if (['dahlia', 'daisy', 'sun-daisy', 'pompon', 'bicolor-pompon'].includes(spec.form)) {
      const xs = [-.27, .25, .01, .36, -.31], zs = [.12, .06, -.21, -.12, -.16], ys = [.79, .84, .98, .70, .91];
      const fan = wide ? 1.16 : 1;
      headH = H * spec.height * ys[i] * (.96 + rng() * .07);
      tip = [W * (xs[i] * fan + Math.cos(spec.phase) * .035 + (rng() - .5) * .035), root[1] + headH,
        D * (zs[i] + Math.sin(spec.phase) * .045 + (rng() - .5) * .04)];
    } else if (spec.form === 'sunflower') {
      headH = H * (i === 0 ? .97 : i === 1 ? .77 : .89);
      tip = [W * (i === 0 ? -.28 : i === 1 ? .28 : .04), root[1] + headH, D * (i === 0 ? -.12 : i === 1 ? .08 : -.23)];
    }
    const head = add(tip, [0, Math.min(H * .012, .008), 0]);
    const size = Math.min(W, D) * (spec.form === 'sunflower' ? .31 : spec.form === 'pompon' || spec.form === 'bicolor-pompon' ? .29 : spec.form === 'dahlia' ? .32 : spec.form === 'trumpet' ? .30 : spec.form === 'mini-trumpet' ? .22 : spec.form === 'pansy' ? .32 : spec.form === 'small-pansy' ? .26 : spec.form === 'impatiens' ? .29 : .29);
    const radius = size * (.85 + rng() * .22);
    const normal = unit([Math.cos(angle) * .23, spec.form === 'sunflower' ? .56 : .77, .52 + Math.sin(angle) * .16]);
    const funnel = spec.form === 'trumpet' || spec.form === 'mini-trumpet';
    // A trumpet's pedicel ends under the closed throat, below the petal bowl.
    const support = funnel ? add(head, mul(normal, -radius * .36)) : tip;
    stalk(B, 2, root, support, W * (spec.form === 'sunflower' ? .028 : .015), [Math.cos(angle) * W * .018, 0, Math.sin(angle) * D * .014]);
    // Small opposite leaves on the stems finish the branching silhouette.
    if (['dahlia', 'sunflower', 'trumpet', 'spike', 'impatiens'].includes(spec.form) && (i % 2 === 0 || spec.form === 'sunflower')) {
      const t = .38 + rng() * .16, node = mix(root, support, t);
      leaf(B, i % 4 ? 0 : 1, node, angle + (i % 3 ? 2.25 : -1.0), W * (spec.form === 'sunflower' ? .29 : .23), spec.leafW * .95, spec.leaf, rng, .15);
    }
    const calyx = funnel ? add(support, mul(normal, -radius * .02)) : add(head, mul(normal, -radius * .10));
    orb(B, 2, calyx, radius * .14, radius * .09, radius * .14, 6, 2);
    flower(B, spec, head, radius, rng, i, normal);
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
  const spec = SPECIES.find(s => row.short.includes(s.key))
    || SPECIES.find(s => row.name.split(' · ')[0] === s.ko || (s.ko === '밀리언벨' && row.name.includes('칼리브라코아')));
  if (!spec) throw new Error(`nat028: unknown flowering species ${row.short} (${row.name})`);
  const wide = row.name.includes('넓게 퍼진') || /-002-v1$/.test(row.short);
  const rng = randomFrom(`${spec.key}:${wide ? 'spreading' : 'basic'}`);
  const B = batches(), first = allParts().length;
  makePlant(B, spec, wide, row, rng);
  allParts().push(...B);
  const parts = allParts().slice(first), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat028 point budget: ${row.short}, ${points} points`);
  fitCatalog(parts, row);
  const leafTints = [[.58, .82, .48], [.47, .77, .46], [.54, .78, .39], [.48, .75, .34], [.55, .80, .38], [.55, .79, .38], [.48, .76, .40], [.61, .84, .46], [.46, .73, .39], [.56, .81, .44], [.51, .77, .45], [.43, .73, .39]];
  const green = tint(P.sage, leafTints[SPECIES.indexOf(spec)]);
  const fresh = mix(green, tint(P.sage, [.80, .96, .57]), .36);
  const stem = tint(mix(green, P.sage, .14), .91);
  return {
    materials: [
      { name: `${spec.key} deep green leaves`, texture: 0, color: color(green) },
      { name: `${spec.key} sunlit new leaves`, texture: 0, color: color(fresh) },
      { name: `${spec.key} green branching stems`, texture: 0, color: color(stem) },
      { name: `${spec.key} species flower`, texture: 1, color: color(spec.flower) },
      { name: `${spec.key} petal highlights`, texture: 1, color: color(spec.alt) },
      { name: `${spec.key} pollen and flower face`, texture: 1, color: color(spec.disk) },
      { name: `${spec.key} pollen flecks and face marks`, texture: 1, color: color(spec.form.includes('pansy') ? tint(P.lilac, [.40, .20, .60]) : mix(spec.disk, P.butter, .35)) },
    ],
    textures: await textures(),
    bake: { rays: 24, far: Math.max(.012, Math.min(.065, Number(row.h) * .10)), strength: .20 },
  };
}
