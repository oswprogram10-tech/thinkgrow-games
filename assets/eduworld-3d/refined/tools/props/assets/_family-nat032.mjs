// Korean woodland wildflowers: twelve species, twenty-three catalog clumps.
// Shared opaque RGB textures, rounded closed leaves, distinct botanical silhouettes.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { add, sub, mul, mix, unit, frame, leaf, tube, ellipsoid, bell, fitToRow } from './_family-nat032-geometry.mjs';

const LEAF = 0, NEW_LEAF = 1, STEM = 2, PETAL = 3, PETAL_LIGHT = 4, POLLEN = 5, EYE = 6;
const TAU = Math.PI * 2;
const tint = (colour, factors) => colour.map((v, k) => Math.min(255, v * (Array.isArray(factors) ? factors[k] : factors)));
const colour = c => [...c.map(v => v / 255), 1];
const radial = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
function hash(text) { let s = 2166136261; for (const c of text) s = Math.imul(s ^ c.codePointAt(0), 16777619); return s >>> 0; }
function random(seed) { let s = seed; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Natural saturated tints are derived from the shared palette. In the game's
// sRGB lighting, unmodified pastel sage/lilac would turn nearly grey-white.
const SPECIES = {
  '깽깽이풀': { type: 'open', shape: 'kidney', green: [.47, .77, .39], base: 'lilac', flower: [.73, .51, .94], r: .35, count: 8, leaves: 7, width: .34, leafY: .31, phase: .15 },
  '복수초': { type: 'adonis', green: [.45, .76, .29], base: 'butter', flower: [1.02, .9, .24], r: .36, phase: 1.2 },
  '노루귀': { type: 'open', shape: 'trilobe', green: [.35, .64, .34], base: 'lilac', flower: [.64, .46, .95], r: .35, count: 7, leaves: 6, width: .39, leafY: .23, phase: 2.2 },
  '할미꽃': { type: 'pulsatilla', green: [.43, .70, .37], base: 'lilac', flower: [.62, .33, .68], r: .27, phase: .7 },
  '매발톱': { type: 'aquilegia', green: [.38, .68, .46], base: 'lilac', flower: [.64, .39, .90], r: .32, phase: 1.8 },
  '꿩의바람꽃': { type: 'anemone', shape: 'trilobe', green: [.43, .74, .32], base: 'ivory', flower: [1, 1, .98], r: .36, count: 10, leaves: 5, width: .28, leafY: .21, phase: 2.7 },
  // The library's 산괴불주머니 is lavender: preserve that existing catalog colour.
  '산괴불주머니': { type: 'corydalis', green: [.46, .75, .36], base: 'lilac', flower: [.76, .47, .94], warm: true, phase: .25 },
  '현호색': { type: 'corydalis', green: [.37, .70, .44], base: 'lilac', flower: [.43, .45, .95], warm: false, phase: 1.5 },
  '제비꽃': { type: 'viola', shape: 'narrow', green: [.37, .67, .32], base: 'lilac', flower: [.58, .30, .91], r: .34, leaves: 9, width: .16, leafY: .40, phase: .9 },
  '고깔제비꽃': { type: 'viola', shape: 'heart', green: [.46, .73, .35], base: 'lilac', flower: [.73, .35, .86], r: .32, leaves: 7, width: .37, leafY: .45, phase: 2.4 },
  '앵초': { type: 'primula', shape: 'ruffled', green: [.47, .79, .29], base: 'blush', flower: [.94, .40, .78], r: .22, leaves: 8, width: .27, leafY: .26, phase: .45 },
  '은방울꽃': { type: 'convallaria', green: [.36, .69, .35], base: 'ivory', flower: [1, 1, .98], phase: 1.1 },
};

let sharedTextures;
async function textures() {
  // Byte-identical 128px maps across the whole family; no cut-outs or alpha.
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const centre = Math.exp(-Math.pow((u - .5) / .018, 2));
      const branch = Math.abs(((v + Math.abs(u - .5) * .82) * 6.5) % 1 - .5) < .045 && Math.abs(u - .5) > .025;
      const k = .91 + centre * .075 + (branch ? .05 : 0) - Math.pow(Math.abs(u - .5) * 2, 2) * .07 + (noise(u, v, 16, 32) - .5) * .025;
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 87 }),
    texture(128, (u, v) => {
      const line = Math.pow(Math.cos((u - .5) * 36 + Math.sin(v * 8) * .25), 16) * .035;
      const fleck = noise(u, v, 64, 329) > .89 ? .035 : 0;
      const k = .98 - Math.pow(v, 3) * .15 - line - fleck + (noise(u, v, 12, 88) - .5) * .018;
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 87 }),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const species = row.name.split('·')[0].trim(), look = SPECIES[species];
  if (!look) throw Error(`Unknown Korean wildflower: ${row.name}`);
  const first = allParts().length, spread = /넓게|비대칭/.test(row.name);
  const rng = random(hash(species) ^ hash(row.short));
  const green = tint(PALETTE.sage, look.green), petal = tint(PALETTE[look.base], look.flower);
  const white = look.base === 'ivory';
  const materials = [
    { name: `${species} / veined mature leaves`, color: colour(green), texture: 0 },
    { name: `${species} / young green leaves`, color: colour(tint(green, [1.07, 1.08, .98])), texture: 0 },
    { name: `${species} / tapered green stems`, color: colour(tint(green, [.72, .81, .66])), texture: 0 },
    { name: `${species} / matte coloured petals`, color: colour(petal), texture: 1 },
    { name: `${species} / petal variation`, color: colour(mix(petal, white ? PALETTE.cream : PALETTE[look.base], .12)), texture: 1 },
    { name: 'Ochre-gold pollen', color: colour(tint(PALETTE.brass, [1.13, .97, .38])), texture: 1 },
    { name: 'Warm ivory flower eye', color: colour(tint(PALETTE.ivory, [1, .98, .88])), texture: 1 },
  ];
  const crowns = spread ? [[-.19, 0, .07], [.18, .012, -.10]] : [[0, 0, 0]];
  const root = i => crowns[i % crowns.length];
  const stem = (end, i = 0, radius = .012) => {
    const start = root(i), middle = mix(start, end, .54);
    middle[0] += (rng() - .5) * .055; middle[2] += (rng() - .5) * .04;
    tube(STEM, [start, middle, end], [radius, radius * .78, radius * .48]);
  };
  const smallBud = (position, i = 0, radius = .035) => {
    stem(position, i, .009);
    ellipsoid(PETAL, position, [radius, radius * 1.4, radius * .86]);
    for (let k = 0; k < 3; k++) {
      const a = k * TAU / 3;
      leaf(NEW_LEAF, add(position, [0, -radius, 0]), add(position, radial(a, radius * .8, radius * .15)), radius * .7, { shape: 'narrow', arch: .004 });
    }
  };

  function rosette() {
    const count = look.leaves + (spread ? 2 : 0);
    for (let i = 0; i < count; i++) {
      const a = look.phase + i * TAU / count + (rng() - .5) * .31;
      const b = root(i), start = add(b, radial(a, .10, .08 + rng() * .045));
      const end = add(b, radial(a, .43 + rng() * .085, look.leafY * (.78 + rng() * .4)));
      tube(STEM, [b, start], [.009, .005], 4);
      leaf(i % 3 === 0 ? NEW_LEAF : LEAF, start, end, look.width * (.88 + rng() * .22), {
        shape: look.shape, arch: look.shape === 'heart' ? .065 : .035, thickness: .009,
      });
    }
  }
  function compound(base, a, length = .49, pairs = 4, broad = false) {
    const end = add(base, radial(a, length, .16 + rng() * .09));
    tube(STEM, [base, mix(base, end, .5), end], [.009, .006, .003], 4);
    const side = radial(a + Math.PI / 2, 1);
    for (let j = 0; j < pairs; j++) for (const sign of [-1, 1]) {
      const t = .25 + j * .16, at = mix(base, end, t), taper = 1 - j * .14;
      const tip = add(at, add(mul(side, sign * (broad ? .12 : .105) * taper), radial(a, .05, .025)));
      leaf((j + (sign > 0 ? 1 : 0)) % 3 ? LEAF : NEW_LEAF, at, tip, (broad ? .105 : look.type === 'pulsatilla' ? .055 : .042) * taper,
        { shape: broad ? (look.warm ? 'divided' : 'lobule') : 'narrow', arch: .008, thickness: .004 });
    }
    leaf(NEW_LEAF, mix(base, end, .82), add(end, radial(a, .055, .012)), broad ? .07 : .035, { shape: broad ? (look.warm ? 'divided' : 'lobule') : 'narrow', arch: .006 });
  }
  function fernClump(broad = false) {
    const count = spread ? 7 : 6;
    for (let i = 0; i < count; i++) compound(add(root(i), [0, .025 + (i % 2) * .08, 0]), look.phase + i * TAU / count + rng() * .20, .46 + rng() * .10, broad ? 3 : 4, broad);
  }
  function trefoil(base, a, scale = 1) {
    const joint = add(base, radial(a, .17 * scale, .055 * scale));
    tube(STEM, [base, joint], [.007 * scale, .004 * scale], 4);
    for (let k = -1; k <= 1; k++) {
      const direction = a + k * .78;
      leaf(k ? LEAF : NEW_LEAF, joint, add(joint, radial(direction, (k ? .19 : .235) * scale, .025 * scale)), .22 * scale,
        { shape: 'scallop', arch: .027 * scale, thickness: .007 * scale });
    }
  }
  function heads(count, low = .73) {
    return Array.from({ length: count }, (_, i) => {
      const a = look.phase + i * TAU / count + (rng() - .5) * .24;
      const reach = spread ? .21 + (i % 2) * .035 : .18;
      return add(root(i), radial(a, reach, low + (i === 0 ? .20 : rng() * .14) - (spread && i === count - 1 ? .07 : 0)));
    });
  }
  function calyx(c, normal, r) {
    const { n, u, v } = frame(normal);
    for (let j = 0; j < 3; j++) {
      const a = j * TAU / 3;
      leaf(NEW_LEAF, add(c, mul(n, -.015)), add(c, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))), r * .65,
        { shape: 'narrow', normal: n, arch: -.012, thickness: .003 });
    }
  }
  function pollen(c, n, r, dots = 5, pale = false) {
    const { u, v } = frame(n), centre = add(c, mul(n, .009));
    ellipsoid(pale ? EYE : POLLEN, centre, [r * .19, r * .11, r * .19]);
    for (let j = 0; j < dots; j++) {
      const a = j * TAU / dots;
      ellipsoid(POLLEN, add(centre, add(mul(u, Math.cos(a) * r * .18), add(mul(v, Math.sin(a) * r * .18), mul(n, r * .08)))), [r * .038, r * .047, r * .038], 6, 2);
    }
  }
  function openFlower(c, normal, r, count, kind = 'petal', gold = false) {
    const { n, u, v } = frame(normal);
    calyx(c, n, r * .4);
    const ring = (amount, radius, phase, material) => {
      for (let j = 0; j < amount; j++) {
        const a = j * TAU / amount + phase, axis = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
        leaf((j % 4 === 1) ? PETAL_LIGHT : material, add(c, mul(axis, radius * .025)), add(c, add(mul(axis, radius * (.96 + rng() * .08)), mul(n, radius * (gold ? .44 : .06)))), radius * (gold ? .5 : .76),
          { shape: kind, normal: n, arch: radius * (gold ? -.025 : .07), thickness: radius * .026 });
      }
    };
    ring(count, r, .1, PETAL);
    if (gold) ring(8, r * .72, .32, PETAL_LIGHT);
    pollen(c, n, r, gold ? 8 : 5, look.type === 'anemone');
  }

  if (look.type === 'open' || look.type === 'anemone' || look.type === 'adonis') {
    if (look.type === 'adonis') fernClump(); else rosette();
    heads(spread ? 4 : 3).forEach((c, i) => {
      stem(c, i);
      const n = unit([Math.cos(look.phase + i * 1.7) * .17, .66, .74]);
      openFlower(c, n, look.r * (i === 0 ? 1.04 : .94 + rng() * .10), look.type === 'adonis' ? 12 : look.count,
        look.type === 'anemone' ? 'narrow' : 'petal', look.type === 'adonis');
      if (look.type === 'anemone') for (let j = 0; j < 3; j++) {
        const at = mix(root(i), c, .52), a = i * 1.4 + j * TAU / 3;
        leaf(j === 0 ? NEW_LEAF : LEAF, at, add(at, radial(a, .21, .018)), .17, { shape: 'trilobe', arch: .017, thickness: .006 });
      }
    });
    smallBud(add(root(1), [.07, .58, -.22]), 1);
  } else if (look.type === 'pulsatilla') {
    fernClump();
    heads(spread ? 4 : 3, .76).forEach((top, i) => {
      const c = add(top, [.03, .015, .02]), direction = unit([.22 + (i % 2) * .2, -.8, .62]);
      const start = root(i);
      tube(STEM, [start, mix(start, top, .64), add(top, [-.025, .055, -.045]), c], [.014, .011, .008, .007]);
      bell(PETAL, POLLEN, c, direction, look.r * (i ? .94 : 1.06), .29, 6);
      calyx(c, mul(direction, -1), .10);
      const { u, v } = frame(direction), mouth = add(c, mul(direction, .28));
      for (let j = 0; j < 4; j++) {
        const a = j * TAU / 4, p = add(mouth, add(mul(u, Math.cos(a) * .038), mul(v, Math.sin(a) * .038)));
        const end = add(p, mul(direction, .042));
        tube(POLLEN, [add(p, mul(direction, -.055)), end], [.004, .003], 4);
        ellipsoid(POLLEN, end, [.009, .012, .009], 6, 2);
      }
    });
    smallBud([-.22, .55, -.18], 1, .045);
  } else if (look.type === 'aquilegia') {
    for (let i = 0; i < (spread ? 7 : 6); i++) trefoil(add(root(i), [0, .10 + (i % 3) * .17, 0]), look.phase + i * 2.399 + rng() * .15, .94);
    heads(spread ? 4 : 3, .83).forEach((c, i) => {
      stem(c, i, .014);
      if (i < 2) trefoil(mix(root(i), c, .42), look.phase + i * 2.1, .65);
      const { n, u, v } = frame([.1 + i * .03, .42, .90]), r = look.r * (i === 0 ? 1 : .94);
      calyx(c, n, r * .34);
      for (let j = 0; j < 5; j++) {
        const a = j * TAU / 5 + .3, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
        leaf(j % 2 ? PETAL_LIGHT : PETAL, c, add(c, add(mul(radial, r), mul(n, -.025))), r * .78,
          { shape: 'narrow', normal: n, arch: .022, thickness: .006 });
        const base = add(c, mul(radial, r * .23));
        leaf(j % 2 ? PETAL_LIGHT : EYE, base, add(c, add(mul(radial, r * .63), mul(n, .065))), r * .39,
          { shape: 'petal', normal: n, arch: -.014, thickness: .005 });
        const back = add(base, mul(n, -.14));
        tube(PETAL, [base, back, add(back, add(mul(radial, -.025), mul(n, -.07))), add(back, add(mul(radial, -.067), mul(n, -.09)))], [.016, .012, .007, .0025], 5);
      }
      pollen(add(c, mul(n, .045)), n, r * .7, 5);
    });
    smallBud([-.08, .68, -.18], 0, .036);
  } else if (look.type === 'corydalis') {
    fernClump(true);
    const count = spread ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const a = look.phase + i * 2.55, start = root(i);
      const branch = (look.warm ? [[-.32, 1, .08], [.33, .88, .02], [.12, .76, -.23]] : [[-.30, 1, .06], [.31, .86, -.08], [.04, .73, .23]])[i];
      const top = add(mul(start, .35), branch);
      const bend = add(mix(start, top, .45), radial(a, .035));
      tube(STEM, [start, bend, mix(bend, top, .65), top], [.018, .013, .009, .005]);
      const blossoms = i === 0 ? 8 : i === 1 ? 7 : 6;
      for (let j = 0; j < blossoms; j++) {
        const t = .43 + j * .065, at = mix(start, top, t);
        const angle = a + j * (look.warm ? 2.40 : 2.76);
        const direction = radial(angle, 1, .025 - j * .018), size = 1 - j * .045;
        const attach = add(at, mul(direction, .085));
        tube(STEM, [at, attach], [.005, .003], 4);
        const back = add(attach, mul(direction, -.085 * size));
        const mouth = add(attach, add(mul(direction, .33 * size), [0, -.025, 0]));
        tube(j % 4 === 0 ? PETAL_LIGHT : PETAL, [back, attach, add(attach, mul(direction, .21 * size)), mouth], [.008, .050 * size, .082 * size, .065 * size], 6);
        const face = unit(add(direction, [0, .2, 0]));
        leaf(PETAL_LIGHT, add(mouth, mul(direction, -.045)), add(mouth, add(mul(direction, .095 * size), [0, -.03, 0])), .16 * size,
          { normal: [0, 1, 0], shape: 'notch', arch: -.01, thickness: .007 });
        ellipsoid(look.warm ? EYE : PETAL_LIGHT, add(mouth, mul(face, .012)), [.022 * size, .021 * size, .022 * size], 6, 2);
        leaf(NEW_LEAF, at, add(at, radial(angle + .7, .07, .03)), .035, { shape: 'narrow', arch: .005 });
      }
      for (let j = 0; j < 3; j++) {
        const p = add(mix(start, top, .91 + j * .035), radial(a + j * 2.4, .035, 0));
        ellipsoid(j === 2 ? NEW_LEAF : PETAL, p, [.025 - j * .004, .04 - j * .006, .023 - j * .004], 6, 3);
      }
      if (look.warm && i === 0) compound(mix(start, top, .35), a + 1.4, .29, 3, true);
    }
  } else if (look.type === 'viola') {
    rosette();
    heads(spread ? 4 : 3, .71).forEach((c, i) => {
      stem(c, i, .012);
      const { n, u, v } = frame([Math.sin(i * 1.7) * .30, .38, .95]);
      calyx(c, n, .075);
      const angles = [Math.PI * .32, Math.PI * .68, Math.PI * 1.07, Math.PI * 1.93, Math.PI * 1.5];
      angles.forEach((a, j) => {
        const axis = add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), lower = j === 4;
        leaf(j === 1 || j === 3 ? PETAL_LIGHT : PETAL, add(c, mul(axis, .012)), add(c, add(mul(axis, look.r * (lower ? 1.10 : .96)), mul(n, lower ? .035 : .005))), look.r * (lower ? 1.06 : .86),
          { shape: lower ? 'notch' : 'petal', normal: n, arch: .022, thickness: .006 });
      });
      const lip = add(c, mul(v, -.085));
      leaf(EYE, add(c, mul(n, .012)), add(lip, mul(n, .023)), .078, { shape: 'petal', normal: n, arch: .003, thickness: .003 });
      for (let j = -1; j <= 1; j++) {
        const from = add(c, add(mul(u, j * .012), mul(n, .028)));
        leaf(PETAL, from, add(from, add(mul(v, -.064), mul(u, j * .008))), .006, { shape: 'narrow', normal: n, arch: .002, thickness: .001 });
      }
      ellipsoid(POLLEN, add(c, mul(n, .029)), [.016, .014, .016], 6, 2);
      tube(PETAL, [c, add(c, add(mul(n, -.08), mul(v, -.025))), add(c, add(mul(n, -.12), mul(v, -.014)))], [.02, .014, .003], 5);
    });
    smallBud(add(root(1), [.17, .53, -.19]), 1, .034);
  } else if (look.type === 'primula') {
    rosette();
    const umbels = spread ? [[-.28, .85, .08], [.26, .76, -.05], [.09, .94, .22]]
      : [[-.21, .85, .02], [.20, .78, -.05]];
    umbels.forEach((joint, i) => {
      stem(joint, i, .014);
      const count = i === 0 ? 4 : 3;
      for (let j = 0; j < count; j++) {
        const a = look.phase + j * TAU / count + i * .4;
        const c = add(joint, radial(a, .145, .025 + (j % 2) * .045));
        tube(STEM, [joint, c], [.005, .0035], 4);
        openFlower(c, unit([Math.cos(a) * .3, .65, .65 + Math.sin(a) * .23]), look.r * (1 + rng() * .07), 5, 'notch');
        const { n } = frame([0, .7, .7]);
        ellipsoid(EYE, add(c, mul(n, .012)), [.026, .012, .026], 6, 2);
      }
    });
    smallBud([.13, .52, -.23], 0, .031);
  } else if (look.type === 'convallaria') {
    // Two wide, longitudinally veined leaf pairs; one-sided arching racemes.
    for (let i = 0; i < 4; i++) {
      const a = [2.9, -.22, 2.1, -1.2][i], b = [(i % 2) * .14 - .13, 0, (i < 2 ? .04 : -.1)];
      const start = add(b, radial(a, .04, .10));
      const end = add(b, radial(a, .46 + (i % 2) * .08, .60 + (i % 2) * .15));
      tube(STEM, [b, start], [.018, .012], 5);
      leaf(i % 2 ? NEW_LEAF : LEAF, start, end, .30 + (i % 2) * .035,
        { shape: 'oval', normal: [0, .7, 1], arch: .07, thickness: .012 });
    }
    for (let i = 0; i < 2; i++) {
      const base = [-.13 + i * .14, 0, -.045 + i * .13];
      const path = [base, add(base, [.015, .50, 0]), add(base, [.13, .80 - i * .06, .015]), add(base, [.37, .83 - i * .07, .02]), add(base, [.65, .64 - i * .08, .025])];
      tube(STEM, path, [.015, .012, .009, .007, .0035], 5);
      for (let j = 0; j < 6; j++) {
        const t = j / 5, p = t < .5 ? mix(path[2], path[3], t * 2) : mix(path[3], path[4], (t - .5) * 2);
        const top = add(p, [.012, -.065 - (j % 2) * .012, .014]);
        tube(STEM, [p, top], [.0045, .0025], 4);
        bell(j % 3 === 0 ? PETAL_LIGHT : PETAL, EYE, top, [.06, -1, .04], .052 - j * .002, .11 - j * .004, 5);
        ellipsoid(NEW_LEAF, top, [.019, .012, .019], 6, 2);
      }
    }
  }

  fitToRow(row, first);
  return { materials, textures: await textures(), bake: { rays: 32, far: Math.max(row.w, row.d) * .40, strength: .26 } };
}
