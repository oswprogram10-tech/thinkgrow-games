// Twelve flowering annuals, each with a compact and an asymmetric colony.
// Every colour starts with the shared palette; botanical pigments retain the
// original catalog's clear flower hue instead of becoming pale furniture paint.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { add, sub, mul, mix, unit, frame, leaf, stem, bud, roundLeaf, petal, cup, fit } from './_family-nat030-geometry.mjs';

const tau = Math.PI * 2;
const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const pigment = (c, channels) => c.map((v, k) => clamp(v * channels[k]));
const rgb = (c) => [...c.map((v) => Math.pow(clamp(v / 255, 0, 1), 2.2)), 1];
const species = [
  ['papaver-rhoeas', '개양귀비', 'poppy', pigment(mix(P.blush, P.peach, 0.45), [1, 0.69, 0.72]), [0.88, 1, 0.87]],
  ['eschscholzia-californica', '캘리포니아양귀비', 'california', pigment(P.butter, [1.02, 0.88, 0.4]), [0.88, 0.98, 0.95]],
  ['nigella-damascena', '흑종초', 'nigella', pigment(mix(P.sky, P.lilac, 0.25), [0.65, 0.76, 1.02]), [0.86, 1.01, 0.97]],
  ['consolida-ajacis', '델피니움 일년초', 'larkspur', pigment(P.lilac, [0.64, 0.63, 1.01]), [0.96, 1, 0.82]],
  ['lathyrus-odoratus', '스위트피', 'pea', pigment(P.blush, [1, 0.63, 0.91]), [0.85, 1.03, 0.92]],
  ['tropaeolum-majus', '한련화', 'nasturtium', pigment(P.peach, [1.02, 0.75, 0.32]), [0.84, 0.94, 0.84]],
  ['portulaca-grandiflora', '채송화', 'portulaca', pigment(P.blush, [1.03, 0.6, 0.91]), [0.97, 1.04, 0.76]],
  ['mirabilis-jalapa', '분꽃', 'mirabilis', pigment(P.blush, [0.95, 0.61, 0.94]), [0.89, 0.98, 0.79]],
  ['cleome-hassleriana', '풍접초', 'cleome', pigment(mix(P.blush, P.lilac, 0.15), [1, 0.78, 0.96]), [0.91, 1.02, 0.8]],
  ['ageratum-houstonianum', '아게라툼', 'ageratum', pigment(mix(P.sky, P.lilac, 0.65), [0.65, 0.7, 1.04]), [0.91, 1.02, 0.9]],
  ['nicotiana-alata', '꽃담배', 'nicotiana', P.ivory, [0.98, 0.99, 0.81]],
  ['phlox-drummondii', '드럼몬드플록스', 'phlox', pigment(P.blush, [0.98, 0.67, 0.97]), [0.92, 1.01, 0.9]],
];

function rng(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let sharedTextures;
async function botanicalTextures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const center = Math.exp(-Math.pow((u - 0.5) / 0.023, 2));
      const branches = Math.exp(-Math.pow(Math.sin((v * 7.5 - Math.abs(u - 0.5) * 2.7) * Math.PI) / 0.12, 2));
      const edge = Math.pow(Math.abs(u - 0.5) * 2, 2), grain = Math.sin(u * 63 + v * 39) * 1.4;
      const value = 239 + center * 13 - branches * 6 - edge * 7 + grain;
      return [value, value + 3, value - 2];
    }),
    texture(128, (u, v) => {
      const vein = Math.sin((u - 0.5) * (18 - v * 6) * Math.PI + v * 3);
      const dots = Math.sin(u * 110 + v * 37) * Math.sin(v * 87 - u * 19) > 0.87 ? 7 : 0;
      const value = 248 - Math.pow(Math.max(0, vein), 10) * 7 - dots + Math.sin(v * 8) * 2;
      return [value + 2, value, value + 1];
    }),
    texture(128, (u, v) => {
      const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x);
      const veins = Math.pow(Math.max(0, Math.cos(a * 9)), 30), center = Math.exp(-r * r * 600);
      const value = 239 + veins * 12 + center * 10 - r * 8;
      return [value, value + 3, value - 1];
    }),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const short = String(row.short || ''), name = String(row.name || '');
  const spec = species.find((s) => short.includes(s[0])) || species.find((s) => name.split(' · ')[0] === s[1]);
  if (!spec) throw new Error(`Unknown nat030 plant ${row.short}: ${row.name}`);
  const [key, korean, habit, flowerColor, greenShift] = spec;
  const wide = /-002-v\d+$/.test(short) || name.includes('넓게 퍼진 비대칭');
  const random = rng(`${key}:${wide ? 2 : 1}:garden`), between = (a, b) => a + random() * (b - a);
  const textures = await botanicalTextures(), materials = [];
  const color = (name, c, tex) => (materials.push({ name, color: rgb(c), ...(tex === undefined ? {} : { texture: tex }) }), materials.length - 1);
  const green = pigment(pigment(P.sage, [0.56, 0.8, 0.45]), greenShift);
  const LEAF = color(`${korean} vein leaves`, green, 0);
  const LIGHT = color(`${korean} young leaves`, mix(green, pigment(P.sage, [0.65, 0.88, 0.48]), 0.45), 0);
  const STEM = color('Green stems and nodes', pigment(green, [0.78, 0.88, 0.7]));
  const PETAL = color(`${korean} flower`, flowerColor, 1);
  const TINT = color(`${korean} petal variation`, mix(flowerColor, habit === 'nicotiana' ? P.cream : P.ivory, 0.085), 1);
  const POLLEN = color('Warm pollen', pigment(P.butter, [1, 0.85, 0.43]));
  const HEART = color('Flower throat and seeds', habit === 'poppy' ? mix(P.charcoal, P.clay, 0.12) : habit === 'phlox' ? pigment(P.blush, [0.74, 0.47, 0.74]) : pigment(P.brass, [0.8, 0.74, 0.56]));
  const ROUND = color('Radial nasturtium veins', green, 2);
  const firstPart = allParts().length;

  // The second colony has its own deterministic layout: an off-centre leader,
  // a lower outer branch and unequal gaps, rather than a uniformly enlarged copy.
  const phase = between(0, tau), phaseBias = wide ? between(-0.35, 0.35) : 0;
  const angle = (i, n) => phase + i * (wide ? 2.399963 : tau / n) + between(-0.11, 0.11);
  const radial = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const line = (from, to, r = 0.009, bend = 0.025, mat = STEM, sides = 5) => {
    const middle = mix(from, to, 0.5);
    middle[0] += between(-bend, bend); middle[2] += between(-bend, bend);
    return stem(mat, [from, middle, to], r, sides);
  };
  const smallNode = (at, r = 0.011) => bud(LIGHT, at, [r, r, r], [0, 1, 0], 4);
  const leafyRosette = (count, style, length, width, rise, y = 0.06) => {
    for (let i = 0; i < count; i++) {
      const a = angle(i, count), start = radial(a, between(0.015, 0.055), y + between(0, 0.025));
      const end = radial(a + phaseBias * 0.25, length * between(0.86, 1.04), y + rise * between(0.7, 1.15));
      leaf(i % 4 === 0 ? LIGHT : LEAF, start, end, width * between(0.85, 1.1), style, 0.075);
    }
  };
  const shoot = (a, y, spread, radius = 0.012) => {
    const root = radial(a, between(0.015, 0.065), 0.012), top = radial(a + phaseBias, spread, y);
    line(root, top, radius, wide ? 0.045 : 0.025);
    return { root, top, a };
  };
  const oppositeLeaves = (s, levels, length, width, style = 'oval') => {
    for (let j = 0; j < levels; j++) {
      const node = mix(s.root, s.top, 0.2 + j * (0.42 / Math.max(1, levels - 1)));
      for (const sign of [-1, 1]) {
        const a = s.a + sign * 1.3 + j * 0.3, end = add(node, radial(a, length * between(0.85, 1.1), between(0.03, 0.08)));
        const petiole = mix(node, end, 0.16);
        line(node, petiole, 0.0035, 0.005, STEM, 4);
        leaf(j % 3 === 0 ? LIGHT : LEAF, petiole, end, width, style, 0.08);
      }
    }
  };
  const fern = (count, pairs, length, width, type = 'tiny', rise = 0.25) => {
    for (let i = 0; i < count; i++) {
      const a = angle(i, count), root = radial(a, 0.035, 0.035), end = radial(a + between(-0.1, 0.1), length, rise * between(0.8, 1.2));
      line(root, end, 0.0038, 0.01, STEM, 4);
      for (let j = 0; j < pairs; j++) {
        const t = 0.16 + j * (0.7 / Math.max(1, pairs - 1)), at = mix(root, end, t), size = (1 - t * 0.5) * between(0.1, 0.145);
        for (const sign of [-1, 1]) {
          const aa = a + sign * between(0.85, 1.12), tip = add(at, radial(aa, size, 0.025));
          leaf(i % 3 === 0 ? LIGHT : LEAF, at, tip, width * (1 - t * 0.4), type, 0.05);
        }
      }
      leaf(LEAF, mix(root, end, 0.83), add(end, radial(a, 0.055, 0.02)), width * 0.65, 'tiny');
    }
  };
  const flowerNormal = (a, upward = 0.7) => unit([Math.sin(a) * 0.32, upward, 0.8 + Math.cos(a) * 0.22]);
  const pollenCrown = (at, normal, radius, count = 5) => {
    const f = frame(normal);
    for (let j = 0; j < count; j++) {
      const a = j * tau / count, p = add(at, add(mul(f.x, Math.cos(a) * radius * 0.64), mul(f.y, Math.sin(a) * radius * 0.64)));
      bud(POLLEN, p, [radius * 0.15, radius * 0.15, radius * 0.2], normal, 4);
    }
  };
  const bloom = (at, normal, radius, petals, options = {}) => {
    const rotation = options.phase ?? between(0, tau), center = options.center ?? POLLEN;
    for (let j = 0; j < petals; j++) {
      petal(j % 4 === 1 ? TINT : PETAL, at, normal, rotation + j * tau / petals, radius * between(0.96, 1.035), radius * (options.width ?? 1.05), options.cup ?? 0.3, options.pointed ?? false);
    }
    const heartAt = add(at, mul(normal, radius * 0.08));
    bud(center, heartAt, [radius * (options.eye ?? 0.15), radius * (options.eye ?? 0.15), radius * 0.09], normal, 7);
    if (options.pollen) pollenCrown(add(at, mul(normal, radius * 0.18)), normal, radius * 0.25, 5);
  };
  const closedBud = (s, a, level = 0.7, size = 0.032) => {
    const from = mix(s.root, s.top, level), end = add(from, radial(a, 0.1, 0.08));
    line(from, end, 0.0038, 0.012, STEM, 4);
    bud(LEAF, end, [size * 0.65, size * 0.7, size], [0.15, 0.95, 0.15], 5);
  };

  if (habit === 'poppy' || habit === 'california' || habit === 'nigella') {
    const poppy = habit === 'poppy', blue = habit === 'nigella';
    fern(wide ? 6 : 5, blue ? 6 : 5, 0.43, poppy ? 0.035 : blue ? 0.014 : 0.023, 'tiny', blue ? 0.31 : 0.24);
    leafyRosette(poppy ? 5 : 4, poppy ? 'cut' : 'lance', 0.36, poppy ? 0.09 : 0.035, 0.16);
    const count = 3;
    for (let i = 0; i < count; i++) {
      const a = angle(i, count), height = i === 0 ? 0.82 : between(wide ? 0.58 : 0.66, 0.79);
      const s = shoot(a, height, wide ? between(0.18, 0.3) : 0.2, poppy ? 0.011 : 0.009);
      const n = flowerNormal(a, habit === 'california' ? 0.95 : 0.72), radius = poppy ? 0.26 : blue ? 0.235 : 0.25;
      bloom(s.top, n, radius, blue ? 5 : 4, { center: poppy ? HEART : POLLEN, eye: poppy ? 0.18 : 0.12, width: blue ? 0.75 : 1.17, cup: habit === 'california' ? 0.67 : poppy ? 0.26 : 0.12, pointed: !poppy && !blue, pollen: true, phase: a });
      if (blue) {
        for (let q = 0; q < 5; q++) {
          const aa = a + q * tau / 5, base = add(s.top, [0, -0.025, 0]);
          leaf(LEAF, base, add(base, radial(aa, 0.27, between(0.04, 0.11))), 0.014, 'tiny');
        }
      }
      if (i === 1) closedBud(s, a + 1.3, 0.53, blue ? 0.035 : 0.027);
    }
  } else if (habit === 'larkspur') {
    for (let i = 0; i < 5; i++) {
      const a = angle(i, 5), origin = radial(a, 0.04, 0.025);
      for (let q = 0; q < 5; q++) {
        const aa = a + (q - 2) * 0.25, len = 0.37 + (2 - Math.abs(q - 2)) * 0.04;
        leaf(q % 3 === 0 ? LIGHT : LEAF, origin, radial(aa, len, between(0.1, 0.21)), 0.095, 'lance');
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = angle(i, 3), s = shoot(a, i === 0 ? 1 : between(0.82, 0.95), wide ? 0.22 : 0.16, 0.012);
      for (let j = 0; j < 4; j++) {
        const t = 0.55 + j * 0.125, node = mix(s.root, s.top, t), aa = a + j * 2.4;
        const at = add(node, radial(aa, 0.08 * (1 - j * 0.08), 0.012));
        line(node, at, 0.003, 0, STEM, 4);
        bloom(at, flowerNormal(aa, 0.3), 0.086 * (1 - j * 0.055), 4, { eye: 0.17, width: 0.91, cup: 0.2, phase: aa });
        // The small backwards spur separates annual larkspur from phlox.
        const n = flowerNormal(aa, 0.3);
        stem(PETAL, [at, add(at, mul(n, -0.04))], 0.009, 4, 0.1);
      }
      bud(TINT, s.top, [0.024, 0.024, 0.04], [0, 1, 0], 5);
      oppositeLeaves(s, 1, 0.12, 0.035, 'cut');
    }
  } else if (habit === 'pea') {
    leafyRosette(6, 'oval', 0.38, 0.12, 0.19);
    const count = wide ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = angle(i, count), s = shoot(a, i === 0 ? 0.87 : between(0.68, 0.82), wide ? 0.27 : 0.22, 0.01);
      oppositeLeaves(s, 3, 0.22, 0.1, 'oval');
      for (let q = 0; q < 2; q++) {
        const n = flowerNormal(a, 0.3), at = add(mix(s.root, s.top, 0.72 + q * 0.23), mul(n, 0.04)), f = frame(n);
        line(mix(s.root, s.top, 0.72 + q * 0.23), at, 0.004, 0, STEM, 4);
        petal(PETAL, at, n, Math.PI / 2, 0.21, 0.27, 0.18);
        petal(TINT, at, n, 0.15, 0.15, 0.15, 0.25);
        petal(PETAL, at, n, Math.PI - 0.15, 0.15, 0.15, 0.25);
        bud(TINT, add(at, mul(f.y, -0.035)), [0.052, 0.025, 0.035], n, 6);
      }
      const node = mix(s.root, s.top, 0.68), t1 = add(node, radial(a + 1, 0.13, 0.1)), t2 = add(t1, radial(a + 2, 0.075, 0.02)), t3 = add(t2, radial(a + 3.2, 0.04, -0.035));
      stem(LIGHT, [node, t1, t2, t3], 0.003, 4, 0.45);
      if (i === 0) closedBud(s, a - 1.2, 0.54, 0.026);
    }
  } else if (habit === 'nasturtium') {
    const leaves = wide ? 9 : 8;
    for (let i = 0; i < leaves; i++) {
      const a = angle(i, leaves), root = radial(a, 0.035, 0.025), at = radial(a, between(0.21, 0.35), between(0.12, 0.28));
      line(root, at, 0.006, 0.025);
      roundLeaf(ROUND, at, between(0.115, 0.15), unit([Math.cos(a) * 0.28, 1, Math.sin(a) * 0.28]), a);
    }
    for (let i = 0; i < 4; i++) {
      const a = angle(i, 4), s = shoot(a, between(0.47, 0.69), wide ? 0.28 : 0.23, 0.011), n = flowerNormal(a, 0.62);
      bloom(s.top, n, 0.23, 5, { width: 0.98, cup: 0.47, eye: 0.13, center: HEART, pollen: true });
      stem(PETAL, [s.top, add(s.top, mul(n, -0.12))], 0.015, 5, 0.12);
    }
  } else if (habit === 'portulaca') {
    const runners = wide ? 7 : 6;
    for (let i = 0; i < runners; i++) {
      const a = angle(i, runners), root = radial(a, 0.025, 0.015), tip = radial(a, 0.42, between(0.12, 0.23));
      line(root, tip, 0.012, 0.025);
      for (let j = 0; j < 4; j++) {
        const at = mix(root, tip, 0.16 + j * 0.22);
        for (const sign of [-1, 1]) {
          const aa = a + sign * 1.1;
          leaf(j % 3 === 0 ? LIGHT : LEAF, at, add(at, radial(aa, 0.095, 0.035)), 0.034, 'needle', 0.16);
        }
      }
      if (i < 3) {
        const at = radial(a, wide ? 0.22 : 0.18, 0.38 + i * 0.045), n = flowerNormal(a, 1.25);
        line(mix(root, tip, 0.5), at, 0.009, 0.012);
        bloom(at, n, 0.22, 6, { eye: 0.13, width: 0.88, cup: 0.12, pollen: true });
      }
    }
  } else if (habit === 'mirabilis' || habit === 'nicotiana') {
    const white = habit === 'nicotiana';
    leafyRosette(white ? 7 : 6, white ? 'lance' : 'heart', 0.41, white ? 0.17 : 0.19, white ? 0.22 : 0.18);
    const count = wide ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = angle(i, count), s = shoot(a, i === 0 ? 0.8 : between(0.62, 0.78), wide ? 0.27 : 0.22, 0.013);
      oppositeLeaves(s, white ? 3 : 2, white ? 0.28 : 0.25, white ? 0.14 : 0.15, white ? 'lance' : 'heart');
      const n = flowerNormal(a, white ? 0.65 : 0.48), length = white ? 0.24 : 0.21, radius = white ? 0.18 : 0.215;
      cup(PETAL, s.top, n, radius, length, white ? 'star' : 'trumpet', a);
      const throat = add(s.top, mul(n, length * 0.79));
      bud(white ? POLLEN : HEART, throat, [radius * 0.12, radius * 0.12, radius * 0.04], n, 6);
      smallNode(mix(s.root, s.top, 0.2));
      if (i === 0) closedBud(s, a - 0.8, 0.6, 0.033);
    }
  } else if (habit === 'cleome') {
    leafyRosette(5, 'lance', 0.34, 0.09, 0.17);
    for (let i = 0; i < 3; i++) {
      const a = angle(i, 3), s = shoot(a, i === 0 ? 0.85 : between(0.7, 0.81), wide ? 0.25 : 0.19, 0.013);
      for (let j = 0; j < 2; j++) {
        const at = mix(s.root, s.top, 0.22 + j * 0.29), stalk = add(at, radial(a, 0.09, 0.035));
        line(at, stalk, 0.0045, 0, STEM, 4);
        for (let q = 0; q < 5; q++) {
          const aa = a + (q - 2) * 0.45, len = 0.16 + (2 - Math.abs(q - 2)) * 0.025;
          leaf(q === 2 ? LIGHT : LEAF, stalk, add(stalk, radial(aa, len, 0.035)), 0.05, 'lance');
        }
      }
      for (let j = 0; j < 3; j++) {
        const aa = a + j * 2.4, at = add(s.top, radial(aa, j ? 0.1 : 0, j ? -0.035 : 0.055));
        if (j) line(s.top, at, 0.004, 0, STEM, 4);
        bloom(at, flowerNormal(aa, 0.8), 0.105, 4, { width: 0.7, cup: 0.15, eye: 0.1, phase: aa });
      }
      for (let q = 0; q < 6; q++) {
        const aa = a + q * tau / 6, base = add(s.top, [0, 0.035, 0.015]), tip = add(base, radial(aa, between(0.14, 0.19), between(0.09, 0.16)));
        const middle = add(mix(base, tip, 0.5), [0, 0.035, 0]);
        stem(TINT, [base, middle, tip], 0.003, 4);
        bud(HEART, tip, [0.006, 0.006, 0.011], [0, 1, 0], 4);
      }
      const pod = add(mix(s.root, s.top, 0.64), radial(a + 1.4, 0.09, -0.015));
      bud(LEAF, pod, [0.008, 0.008, 0.07], [Math.cos(a), -0.7, Math.sin(a)], 5);
    }
  } else if (habit === 'ageratum') {
    leafyRosette(10, 'serrate', 0.4, 0.15, 0.22);
    const heads = wide ? 6 : 5;
    for (let i = 0; i < heads; i++) {
      const a = angle(i, heads), s = shoot(a, between(0.47, 0.65), wide ? 0.23 : 0.2, 0.01);
      oppositeLeaves(s, 1, 0.2, 0.12, 'serrate');
      for (let j = 0; j < 5; j++) {
        const aa = a + j * tau / 5, at = add(s.top, radial(aa, 0.075, 0.04 + (j % 2) * 0.025));
        bud(j % 3 === 0 ? TINT : PETAL, at, [0.095, 0.095, 0.085], [0, 1, 0], 7);
      }
      // A few raised threads read as floss at close range without a dense mesh.
      for (let q = 0; q < 4; q++) {
        const aa = a + q * 1.57, at = add(s.top, radial(aa, 0.075, 0.1));
        stem(TINT, [at, add(at, [Math.cos(aa) * 0.018, 0.045, Math.sin(aa) * 0.018])], 0.0028, 3);
      }
    }
  } else if (habit === 'phlox') {
    leafyRosette(7, 'lance', 0.39, 0.085, 0.18);
    for (let i = 0; i < 3; i++) {
      const a = angle(i, 3), s = shoot(a, i === 0 ? 0.8 : between(0.64, 0.76), wide ? 0.26 : 0.21, 0.011);
      oppositeLeaves(s, 2, 0.23, 0.075, 'lance');
      for (let j = 0; j < 4; j++) {
        const aa = a + j * tau / 4, at = add(s.top, radial(aa, j ? 0.135 : 0, j ? -0.015 : 0.06));
        if (j) line(s.top, at, 0.004, 0, STEM, 4);
        bloom(at, flowerNormal(aa, 1.1), 0.115, 5, { width: 0.98, cup: 0.03, eye: 0.16, center: HEART, phase: aa });
      }
      closedBud(s, a + 0.9, 0.75, 0.022);
    }
  }

  fit(allParts().slice(firstPart), row);
  return { materials, textures, bake: { rays: 24, strength: 0.23, far: Math.max(0.025, Math.min(0.14, row.h * 0.16)) } };
}
