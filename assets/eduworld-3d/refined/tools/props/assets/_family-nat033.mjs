// 한국 야생화: twelve species and twenty-three exact catalog-sized clumps.
// Opaque rounded leaves/corollas, three byte-identical family texture recipes.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { add, sub, mul, mix, unit, frame, leaf, tube, ellipsoid, bell, floret, fitToRow } from './_family-nat033-geometry.mjs';

const LEAF = 0, YOUNG = 1, STEM = 2, PETAL = 3, LIGHT = 4, GOLD = 5, THROAT = 6, SPOTTED = 7;
const TAU = Math.PI * 2;
const tint = (c, k) => c.map((v, i) => Math.min(255, v * (Array.isArray(k) ? k[i] : k)));
const colour = c => [...c.map(v => v / 255), 1];
const radial = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
function hash(text) { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; }
function random(seed) { let s = seed; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Palette-derived botanical tints compensate for the game's bright sRGB light.
// The library's 구절초 is butter-yellow; retain its existing catalogue colour.
const SPECIES = {
  '은방울꽃': { kind: 'lily', green: [.38, .72, .30], base: 'ivory', flower: [1, 1, .98], phase: .28 },
  '둥굴레': { kind: 'seal', green: [.42, .68, .30], base: 'ivory', flower: [.97, 1, .88], phase: 1.17 },
  '초롱꽃': { kind: 'lantern', green: [.40, .73, .33], base: 'blush', flower: [.99, .51, .69], phase: 2.06, leaf: 'serrate' },
  '섬초롱꽃': { kind: 'island', green: [.32, .65, .32], base: 'lilac', flower: [.84, .58, .94], phase: .66, leaf: 'heart' },
  '벌개미취': { kind: 'aster', green: [.44, .72, .29], base: 'lilac', flower: [.69, .44, .98], phase: 1.49, rays: 15, radius: .22, width: .19 },
  '쑥부쟁이': { kind: 'yomena', green: [.35, .67, .37], base: 'lilac', flower: [.62, .50, 1.06], phase: 2.67, rays: 12, radius: .19, width: .125 },
  '구절초': { kind: 'daisy', green: [.39, .65, .31], base: 'butter', flower: [1.04, .94, .53], phase: .91, rays: 15, radius: .27, width: .24 },
  '감국': { kind: 'indicum', green: [.37, .69, .26], base: 'butter', flower: [1.05, .85, .25], phase: 1.93, rays: 13, radius: .26, width: .27 },
  '산국': { kind: 'boreale', green: [.44, .65, .25], base: 'butter', flower: [1.05, .94, .30], phase: .12, rays: 10, radius: .16, width: .19 },
  '마타리': { kind: 'patrinia', green: [.39, .70, .31], base: 'butter', flower: [1.05, .93, .24], phase: 2.38, width: .080 },
  '뚝갈': { kind: 'villosa', green: [.35, .65, .36], base: 'ivory', flower: [1, 1, .99], phase: 1.06, width: .135 },
  '용담': { kind: 'gentian', green: [.30, .64, .29], base: 'sky', flower: [.30, .40, 1.04], phase: 2.86 },
};

let texturePromise;
function familyTextures() {
  texturePromise ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - .5) / .017, 2));
      const veins = Math.abs(((v + Math.abs(u - .5) * .91) * 7) % 1 - .5) < .045 && Math.abs(u - .5) > .03;
      const k = .94 + midrib * .055 + (veins ? .035 : 0) - Math.pow(Math.abs(u - .5) * 2, 2) * .07 + (noise(u, v, 24, 331) - .5) * .025;
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 88 }),
    texture(128, (u, v) => {
      const rib = Math.pow(Math.cos((u - .5) * Math.PI * 10), 20) * .04;
      const pollen = noise(u, v, 48, 63) > .90 ? .045 : 0;
      const k = .99 - rib - pollen - Math.pow(1 - v, 3) * .075;
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 88 }),
    texture(128, (u, v) => {
      const x = (u * 9) % 1 - .5, y = (v * 11) % 1 - .5;
      const spotted = x * x + y * y < .024 && noise(Math.floor(u * 9) / 9, Math.floor(v * 11) / 11, 16, 59) > .43;
      const rib = Math.pow(Math.cos(u * TAU * 5), 10) * .045;
      const k = .99 - rib - (spotted && v > .3 ? .20 : 0);
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 88 }),
  ]);
  return texturePromise;
}

export default async function make(row) {
  const species = row.name.split('·')[0].trim(), look = SPECIES[species];
  if (!look) throw Error(`Unknown nat033 species: ${row.name}`);
  const first = allParts().length, spread = /넓게|비대칭/.test(row.name);
  const rng = random(hash(species) ^ hash(row.short)), phase = look.phase + (spread ? .32 : 0);
  const green = tint(PALETTE.sage, look.green), flower = tint(PALETTE[look.base], look.flower), white = look.base === 'ivory';
  const materials = [
    { name: `${species} mature veined leaves`, color: colour(green), texture: 0 },
    { name: `${species} fresh green leaves`, color: colour(tint(green, [1.12, 1.09, .96])), texture: 0 },
    { name: `${species} tapered green stems`, color: colour(tint(green, [.76, .82, .72])), texture: 0 },
    { name: `${species} matte petals`, color: colour(flower), texture: 1 },
    { name: `${species} petal highlights`, color: colour(tint(flower, white ? [.98, .99, .95] : [1.06, 1.04, 1.04])), texture: 1 },
    { name: 'Warm gold pollen', color: colour(tint(PALETTE.brass, [1.16, .95, .29])), texture: 1 },
    { name: `${species} flower throat`, color: colour(white ? tint(PALETTE.sage, [.69, .88, .50]) : tint(flower, [.70, .63, .82])), texture: 1 },
    { name: `${species} dotted bell petals`, color: colour(flower), texture: 2 },
  ];
  const crowns = spread ? [[-.16, 0, .06], [.17, .005, -.10]] : [[-.055, 0, .015], [.05, 0, -.025]];
  const root = i => crowns[i % crowns.length];
  const stem = (a, b, r = .012) => {
    const c = mix(a, b, .52); c[0] += (rng() - .5) * .035; c[2] += (rng() - .5) * .035;
    tube(STEM, [a, c, b], [r, r * .78, r * .45]);
  };
  function basal(count, reach, height, width, shape = 'lance') {
    for (let i = 0; i < count; i++) {
      const a = phase + i * TAU / count + (rng() - .5) * .24, b = root(i);
      const start = add(b, radial(a, .025, .035));
      const end = add(b, radial(a, reach * (.86 + rng() * .24), height * (.80 + rng() * .40)));
      leaf(i % 3 ? LEAF : YOUNG, start, end, width * (.85 + rng() * .28), { shape, arch: .035, thickness: .009 });
    }
  }
  function stemLeaves(a, b, count, width, shape = 'lance', reach = .24) {
    for (let j = 0; j < count; j++) {
      const t = .25 + j * .14, at = mix(a, b, t), angle = phase + j * 2.35;
      const end = add(at, radial(angle, reach * (1 - j * .09), .09));
      leaf(j % 3 ? LEAF : YOUNG, at, end, width * (1 - j * .10), { shape, arch: .023, thickness: .007 });
    }
  }
  function bud(at, i = 0, size = .037) {
    stem(root(i), at, .008);
    ellipsoid(LIGHT, at, [size * .72, size * 1.2, size * .72]);
    for (let j = 0; j < 3; j++) {
      const a = phase + j * TAU / 3;
      leaf(YOUNG, add(at, [0, -size, 0]), add(at, radial(a, size * .62, size * .15)), size * .5, { arch: .004, thickness: .003 });
    }
  }
  function calyx(c, n, r) {
    const { u, v } = frame(n);
    for (let j = 0; j < 3; j++) {
      const a = phase + j * TAU / 3;
      leaf(YOUNG, add(c, mul(n, -.015)), add(c, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))), r * .55, { normal: n, arch: -.008, thickness: .004 });
    }
  }
  function daisy(c, n, radius, rays, double = false) {
    const { u, v } = frame(n);
    calyx(c, n, radius * .50);
    const ring = (count, r, rotation, inner) => {
      for (let j = 0; j < count; j++) {
        const a = j * TAU / count + phase + rotation, axis = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
        const start = add(c, mul(axis, r * .13)), end = add(c, add(mul(axis, r * (.96 + rng() * .06)), mul(n, r * (inner ? .35 : .08))));
        leaf(j % 4 === 0 ? LIGHT : PETAL, start, end, r * (double ? .49 : look.kind === 'boreale' ? .51 : .33), { shape: 'petal', normal: n, arch: r * (inner ? .09 : .10), thickness: r * .025 });
      }
    };
    ring(rays, radius, 0, false);
    if (double) ring(8, radius * .64, .19, true);
    const eye = add(c, mul(n, radius * .075));
    ellipsoid(GOLD, eye, [radius * .26, radius * (look.kind === 'boreale' ? .22 : .14), radius * .26], 10, 3, n);
    for (let j = 0; j < (look.kind === 'boreale' ? 2 : 3); j++) {
      const a = phase + j * TAU / 4;
      ellipsoid(LIGHT, add(eye, add(mul(u, Math.cos(a) * radius * .13), add(mul(v, Math.sin(a) * radius * .13), mul(n, radius * .13)))), [radius * .035, radius * .035, radius * .035], 5, 2);
    }
  }
  function compound(base, a, length, width, pairs = 3) {
    const end = add(base, radial(a, length, .16));
    tube(STEM, [base, mix(base, end, .55), end], [.008, .005, .0028], 4);
    const side = radial(a + Math.PI / 2, 1);
    for (let j = 0; j < pairs; j++) for (const sign of [-1, 1]) {
      const at = mix(base, end, .21 + j * .22), taper = 1 - j * .15;
      const tip = add(at, add(mul(side, sign * .14 * taper), radial(a, .045, .025)));
      leaf(j % 2 ? YOUNG : LEAF, at, tip, width * taper, { shape: look.kind === 'villosa' ? 'serrate' : 'lance', arch: .012, thickness: .005 });
    }
    leaf(YOUNG, mix(base, end, .79), add(end, radial(a, .06, .015)), width * .75, { arch: .012, thickness: .005 });
  }

  if (look.kind === 'lily') {
    basal(spread ? 9 : 7, .42, .37, .31, 'round');
    for (let i = 0; i < 3; i++) {
      const b = root(i), a = phase + i * .30 - .7, reach = .42 + rng() * .12, height = .84 + i * .065;
      const at = t => add(b, radial(a, reach * t, height * (.72 + .29 * Math.sin(Math.PI * t * .74))));
      tube(STEM, [b, add(b, radial(a, .025, .46)), at(.12), at(.48), at(.78), at(1)], [.012, .010, .008, .006, .004, .0028], 5);
      for (let j = 0; j < 5; j++) {
        const t = .22 + j * .17, joint = at(t), drop = .055 + (j % 2) * .016;
        const top = add(joint, radial(a + Math.PI / 2, (i % 2 ? -1 : 1) * .015, -drop));
        tube(STEM, [joint, top], [.0035, .002], 4);
        bell(j % 3 ? PETAL : LIGHT, THROAT, top, [.05, -1, .10], .046 * (1 - j * .045), .082, 6);
      }
    }
  } else if (look.kind === 'seal') {
    basal(5, .32, .17, .17, 'round');
    for (let i = 0; i < 3; i++) {
      const b = root(i), a = phase + (i - 1) * .85, h = .87 + i * .06;
      const at = t => add(b, radial(a, .06 * t + .45 * t * t, h * Math.sin(t * Math.PI * .68)));
      tube(STEM, [at(0), at(.25), at(.5), at(.75), at(1)], [.014, .012, .009, .006, .0035], 5);
      for (let j = 0; j < 6; j++) {
        const t = .30 + j * .12, p = at(t), side = a + (j % 2 ? 1 : -1) * 1.13;
        leaf(j % 3 ? LEAF : YOUNG, p, add(p, radial(side, .24 - j * .017, .05 - j * .007)), .17 - j * .012, { shape: 'round', arch: .024, thickness: .007 });
        if (j > 0 && j < 5) {
          const top = add(p, radial(a, .01, -.055));
          tube(STEM, [p, top], [.0035, .0025], 4);
          bell(PETAL, THROAT, top, [.05, -1, .06], .033, .11, 5, true);
        }
      }
    }
  } else if (look.kind === 'lantern' || look.kind === 'island') {
    const island = look.kind === 'island', count = spread ? 4 : 3;
    basal(island ? 9 : 7, island ? .40 : .36, island ? .20 : .26, island ? .25 : .18, look.leaf);
    for (let i = 0; i < count; i++) {
      const a = phase + i * TAU / count, b = root(i), top = add(b, radial(a, .19 + rng() * .08, .83 + (i === 0 ? .17 : rng() * .11)));
      const hook = add(top, radial(a, -.055, .035));
      tube(STEM, [b, mix(b, hook, .56), hook, top], [.014, .011, .007, .006], 5);
      stemLeaves(b, hook, 3, island ? .15 : .12, look.leaf, .20);
      bell(SPOTTED, THROAT, top, unit(radial(a, .24, -.94)), island ? .23 : .205, island ? .34 : .37, 5);
      calyx(top, [0, 1, 0], .065);
    }
    bud(add(root(1), radial(phase + 2.1, .17, .68)), 1, .040);
  } else if (['aster', 'yomena', 'daisy', 'indicum', 'boreale'].includes(look.kind)) {
    const lobed = ['daisy', 'indicum', 'boreale'].includes(look.kind), small = look.kind === 'boreale';
    const count = small ? (spread ? 7 : 6) : spread ? 4 : 3;
    basal(lobed ? 7 : look.kind === 'yomena' ? 11 : 9, .39, lobed ? .23 : .31, look.width, lobed ? 'lobed' : 'lance');
    for (let i = 0; i < count; i++) {
      const a = phase + i * TAU / count, b = root(i), c = add(b, radial(a, small ? .26 : .25, .72 + (i === 0 ? .24 : i === 1 ? .02 : .14) + rng() * .035));
      stem(b, c, small ? .011 : .014);
      stemLeaves(b, c, small ? 2 : 3, look.width * .68, lobed ? 'lobed' : 'lance', lobed ? .18 : .23);
      const n = unit([Math.cos(a) * .16, .82 + (i % 2) * .12, .48]);
      daisy(c, n, look.radius * (.90 + rng() * .15), look.rays, look.kind === 'daisy' || look.kind === 'indicum');
    }
    bud(add(root(1), radial(phase + .4, .19, .62)), 1, small ? .026 : .038);
  } else if (look.kind === 'patrinia' || look.kind === 'villosa') {
    const whiteClusters = look.kind === 'villosa';
    for (let i = 0; i < 6; i++) compound(add(root(i), [0, .025 + (i % 2) * .10, 0]), phase + i * TAU / 6, .36 + rng() * .09, look.width);
    for (let i = 0; i < 3; i++) {
      const a = phase + i * TAU / 3, b = root(i), top = add(b, radial(a, .22 + rng() * .10, .88 + (i === 0 ? .17 : rng() * .10)));
      stem(b, top, .018);
      compound(mix(b, top, .42), a + .7, .25, look.width * .75, 2);
      for (let branch = 0; branch < 5; branch++) {
        const angle = a + branch * TAU / 5, hub = add(top, radial(angle, .125, -.025 + rng() * .035));
        tube(STEM, [add(top, [0, -.09, 0]), hub], [.0045, .0023], 4);
        for (let j = 0; j < 7; j++) {
          const p = j === 0 ? hub : add(hub, radial(j * TAU / 6 + phase, .040, (j % 2) * .006));
          floret((branch + j) % 4 ? PETAL : LIGHT, p, whiteClusters ? .037 : .035, unit([.10, 1, .14]), phase + j * .18);
        }
      }
    }
  } else if (look.kind === 'gentian') {
    basal(7, .28, .19, .115, 'lance');
    const count = spread ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const a = phase + i * TAU / count, b = root(i), top = add(b, radial(a, .14, .56 + (i === 0 ? .13 : rng() * .08)));
      stem(b, top, .014);
      for (let j = 0; j < 3; j++) for (const sign of [-1, 1]) {
        const at = mix(b, top, .22 + j * .22), angle = a + sign * Math.PI / 2;
        leaf(j % 2 ? YOUNG : LEAF, at, add(at, radial(angle, .22 - j * .03, .075)), .105 - j * .015, { arch: .022, thickness: .007 });
      }
      const n = unit(radial(a, .12, 1));
      bell(PETAL, THROAT, top, n, .205, .39, 5, true);
      calyx(top, mul(n, -1), .08);
      const { u, v } = frame(n);
      for (let j = 0; j < 5; j++) {
        const angle = j * TAU / 5;
        const base = add(top, add(mul(n, .35), add(mul(u, Math.cos(angle) * .15), mul(v, Math.sin(angle) * .15))));
        const tip = add(top, add(mul(n, .43), add(mul(u, Math.cos(angle) * .24), mul(v, Math.sin(angle) * .24))));
        leaf(j % 2 ? PETAL : LIGHT, base, tip, .135, { shape: 'petal', normal: n, arch: .012, thickness: .004 });
      }
    }
    bud(add(root(0), radial(phase + .5, .18, .55)), 0, .035);
  }
  fitToRow(first, row);
  const points = allParts().slice(first).reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat033 point budget: ${row.name}: ${points}`);
  return { materials, textures: await familyTextures() };
}
