// Nine flowering shrub species, seventeen catalog forms, one shared opaque detail atlas.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';
import { TAU, add, sub, mul, mix, unit, random, pathPoint, cane, leaf, blossom, puff, trumpet, fit } from './_family-nat058-geometry.mjs';

const tint = (c, factors) => c.map((v, k) => v * (Array.isArray(factors) ? factors[k] : factors));
const color = c => [...c.map(v => Math.max(0, Math.min(1, v / 255))), 1];
const S = PALETTE.sage;
const SPECIES = [
  { key: 'syringa-vulgaris', name: '라일락', leaf: 'heart', green: tint(S, [.38, .67, .30]), flower: tint(PALETTE.lilac, [.70, .44, .96]), habit: 'panicle', canes: 7, length: .205, width: .155, arch: .03 },
  { key: 'forsythia-koreana', name: '개나리', leaf: 'lance', green: tint(S, [.46, .75, .27]), flower: tint(PALETTE.butter, [1.03, .86, .20]), habit: 'gold', canes: 8, length: .135, width: .046, arch: .09 },
  { key: 'spiraea-prunifolia', name: '조팝나무', leaf: 'oval', green: tint(S, [.43, .71, .31]), flower: PALETTE.ivory, habit: 'bridal', canes: 7, length: .18, width: .095, arch: .12 },
  { key: 'spiraea-japonica', name: '일본조팝나무', leaf: 'lance', green: tint(S, [.44, .65, .25]), flower: tint(PALETTE.blush, [.99, .39, .65]), habit: 'corymb', canes: 7, length: .155, width: .064, arch: -.015 },
  { key: 'weigela-florida', name: '병꽃나무', leaf: 'toothed', green: tint(S, [.32, .64, .29]), flower: tint(PALETTE.blush, [1.01, .36, .55]), habit: 'trumpet', canes: 7, length: .205, width: .105, arch: .04 },
  { key: 'deutzia-crenata', name: '빈도리', leaf: 'toothed', green: tint(S, [.42, .69, .29]), flower: PALETTE.white, habit: 'star', canes: 7, length: .18, width: .088, arch: .075 },
  { key: 'philadelphus-schrenkii', name: '고광나무', leaf: 'oval', green: tint(S, [.29, .59, .25]), flower: PALETTE.ivory, habit: 'mock-orange', canes: 7, length: .19, width: .12, arch: .025 },
  { key: 'viburnum-carlesii', name: '분꽃나무', leaf: 'oval', green: tint(S, [.36, .61, .30]), flower: tint(mix(PALETTE.blush, PALETTE.ivory, .18), [1, .87, .94]), habit: 'pink-dome', canes: 6, length: .20, width: .135, arch: -.005 },
  { key: 'viburnum-opulus', name: '유럽불두화', leaf: 'lobed', green: tint(S, [.39, .73, .26]), flower: mix(PALETTE.white, PALETTE.sage, .055), habit: 'snowball', canes: 6, length: .19, width: .16, arch: .02 },
];

// All models embed exactly the same 256 px RGB atlas, tinted by species materials.
// Four tiles carry fine pinnate veins, palmate veins, longitudinal bark, and petal ribs/pollen.
let sharedAtlas;
function atlas() {
  return sharedAtlas ??= texture(256, (u, v) => {
    const tile = (u >= .5 ? 1 : 0) + (v >= .5 ? 2 : 0);
    const x = (u * 2 % 1 - .04) / .92, y = (v * 2 % 1 - .04) / .92;
    let k = .96 + (noise(x, y, 42, 580) - .5) * .035;
    if (tile < 2) {
      const center = Math.abs(x - .5), branch = Math.abs(((y * 5 - center * 1.8 + 10) % 1) - .5);
      k *= .93 + .07 * (1 - center * 2);
      if (center < .012 || (branch < .025 && center > .035)) k += .10;
      if (tile === 1 && [-1.25, -.65, .65, 1.25].some(a => Math.abs(x - .5 - a * (y - .12)) < .012)) k += .075;
    } else if (tile === 2) {
      const bark = .5 + .5 * Math.sin(x * 65 + Math.sin(y * 19) * .65);
      k *= 1 - .17 * Math.pow(bark, 7);
      if (Math.abs(Math.sin(x * 19 + y * 24)) < .05) k += .055;
    } else {
      const dx = x - .5, dy = y - .5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      k *= .95 + .05 * Math.min(1, r * 2);
      if (Math.abs(Math.sin(a * 10)) < .12) k *= .94;
      if (r < .095) return tint(PALETTE.butter, [.98, .83, .39]);
      if (r < .21 && noise(x, y, 30, 588) > .84) k *= .83;
    }
    return tint(PALETTE.white, k);
  }, { png: true });
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.startsWith(s.name) || row.short.includes(s.key));
  if (!species) throw Error(`Unknown nat058 shrub: ${row.name}`);
  const spread = /넓게|비대칭/.test(row.name), first = allParts().length;
  const rng = random(`${species.key}:${spread ? 'spreading' : 'basic'}:${row.short}`);
  const rnd = (lo, hi) => lo + (hi - lo) * rng(), phase = rnd(0, TAU);
  const count = species.canes + (spread ? 1 : 0), habit = species.habit;
  const flower = (p, axis, r, lobes = 5, mat = 3, roundness = .52) => blossom(p, axis, r, lobes, mat, rng() * TAU, roundness);
  const leaves = (path, a, i) => {
    const tiers = habit === 'gold' ? [.70, .88] : habit === 'bridal' ? [.35, .50, .69, .86] : [.39, .61, .81];
    for (let j = 0; j < tiers.length; j++) for (let side = 0; side < 2; side++) {
      if (habit === 'gold' && (i + j + side) % 2) continue;
      const p = pathPoint(path, tiers[j] + rnd(-.025, .025));
      const angle = a + (side ? -.92 : .92) + j * .25 + rnd(-.18, .18);
      const length = species.length * rnd(.88, 1.11), width = species.width * rnd(.90, 1.10);
      leaf(p, length, width, angle, rnd(-.18, .28), species.leaf, (i + j + side) % 5 === 0 ? 1 : 0);
    }
  };

  for (let i = 0; i < count; i++) {
    const a = phase + i * TAU / count + rnd(-.16, .16);
    const inward = i % 4 === 0;
    const radial = inward ? rnd(.13, .22) : rnd(.29, .40) * (spread && i > count / 2 ? 1.17 : 1);
    const height = inward ? rnd(.79, .91) : rnd(.61, .79) * (spread && i > count / 2 ? .90 : 1);
    const root = [Math.sin(a + .3) * rnd(.018, .055), 0, Math.cos(a + .3) * rnd(.018, .055)];
    const bend = rnd(-.035, .035), bias = spread ? Math.sin(a) * .035 : 0;
    const arching = habit === 'gold' || habit === 'bridal';
    const middleHeight = arching ? height * (habit === 'gold' ? 1.08 : 1.035) : height * .70 + species.arch;
    const middleSpread = arching ? .76 : .57;
    const path = [root,
      [root[0] + Math.sin(a) * .055, height * .27, root[2] + Math.cos(a) * .055],
      [Math.sin(a + bend) * radial * middleSpread + bias, middleHeight, Math.cos(a + bend) * radial * middleSpread],
      [Math.sin(a) * radial + bias, height, Math.cos(a) * radial]];
    cane(path, habit === 'gold' ? .010 : .015, 2, .28);
    leaves(path, a, i);
    const tip = path[3], top = pathPoint(path, .82);

    if (habit === 'gold') {
      // Spring forsythia flowers all along the arching canes, before most leaves open.
      for (let j = 0; j < 9; j++) {
        const t = .32 + j * .079, node = pathPoint(path, t), b = a + j * 2.40;
        const axis = unit([Math.sin(b), rnd(.45, .90), Math.cos(b)]);
        const p = add(node, mul(axis, .018));
        cane([node, p], .0034, 5);
        flower(p, axis, rnd(.042, .050), 4, j % 4 === 0 ? 4 : 3, .40);
      }
      const side = add(pathPoint(path, .57), [Math.sin(a + .65) * .13, .11, Math.cos(a + .65) * .13]);
      cane([pathPoint(path, .40), side], .0052);
      flower(side, [Math.sin(a), .7, Math.cos(a)], .045, 4);
      flower(mix(pathPoint(path, .40), side, .65), [Math.sin(a + 1), .8, Math.cos(a + 1)], .041, 4);
    } else if (habit === 'panicle') {
      // Tapering lilac panicles, made of rounded lilac cushions and four-lobed florets.
      const base = add(tip, [0, -.015, 0]), r = rnd(.065, .077), h = rnd(.17, .205);
      cane([top, add(base, [0, h * .84, 0])], .0055, 5);
      puff(add(base, [0, h * .36, 0]), [r * .46, h * .43, r * .46], 4);
      for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) {
        const b = a + k / 3 * TAU + j * 1.13, radialFlower = r * (1 - j * .19);
        const p = add(base, [Math.sin(b) * radialFlower, h * (.12 + j * .245), Math.cos(b) * radialFlower]);
        flower(p, [Math.sin(b) * .65, .70, Math.cos(b) * .65], .034 - j * .0028, 4, (j + k) % 4 ? 3 : 4);
      }
      puff(add(base, [0, h * .98, 0]), [.013, .018, .013], 3, 5);
    } else if (habit === 'bridal') {
      // Small white double-flower knots follow the arch instead of a single terminal ball.
      for (let j = 0; j < 8; j++) {
        const t = .59 + j * .056, node = pathPoint(path, t), b = a + j * 2.39996;
        const p = add(node, [Math.sin(b) * .037, .017, Math.cos(b) * .037]);
        flower(p, [Math.sin(b) * .45, .90, Math.cos(b) * .45], rnd(.032, .039), 5, j % 3 ? 3 : 4, .58);
      }
    } else if (habit === 'corymb') {
      // Japanese spiraea has flat pink corymbs, held just above narrow warm-green leaves.
      const c = add(tip, [0, .025, 0]), r = rnd(.081, .095);
      puff(c, [r, .022, r], 4);
      for (let j = 0; j < 9; j++) {
        const b = j * 2.39996 + a, rr = j ? r * Math.sqrt(j / 9) : 0;
        const p = add(c, [Math.sin(b) * rr, .022 + (1 - rr / r) * .015, Math.cos(b) * rr]);
        flower(p, [Math.sin(b) * .18, 1, Math.cos(b) * .18], .028, 5, j % 4 ? 3 : 4);
      }
    } else if (habit === 'trumpet') {
      // Three opposite pairs of rose trumpets. Their long throats remain visible from the side.
      for (let j = 0; j < 3; j++) {
        const node = pathPoint(path, .66 + j * .145);
        for (let side = 0; side < 2; side++) {
          const b = a + (side ? -1.02 : .92) + j * .30;
          const axis = unit([Math.sin(b), .48 + j * .10, Math.cos(b)]);
          const p = add(node, mul(axis, .014));
          trumpet(p, axis, rnd(.036, .043), rnd(.070, .085), (i + j + side) % 5 === 0 ? 4 : 3);
        }
      }
    } else if (habit === 'star') {
      // Deutzia's pointed five-petal flowers cluster on little side sprays.
      for (let j = 0; j < 2; j++) {
        const node = pathPoint(path, .79 + j * .19), b = a + (j ? .65 : -.65);
        const c = add(node, [Math.sin(b) * .040, .028, Math.cos(b) * .040]);
        cane([node, c], .004, 5);
        for (let k = 0; k < 3; k++) {
          const angle = b + k / 3 * TAU, p = add(c, [Math.sin(angle) * .034, k === 0 ? .025 : 0, Math.cos(angle) * .034]);
          flower(p, [Math.sin(angle) * .5, .8, Math.cos(angle) * .5], .038, 5, (i + k) % 4 ? 3 : 4, .32);
        }
      }
    } else if (habit === 'mock-orange') {
      // Broad, four-petal mock-orange cups and separate golden pollen cushions.
      for (let j = 0; j < 3; j++) {
        const b = a + (j - 1) * .86, node = pathPoint(path, .73 + j * .12);
        const axis = unit([Math.sin(b) * .6, .86, Math.cos(b) * .6]);
        const p = add(node, mul(axis, .032));
        cane([node, p], .0045, 5);
        flower(p, axis, .062, 4, j === 0 ? 4 : 3, .62);
        puff(add(p, mul(axis, .006)), [.012, .008, .012], 6, 5);
      }
    } else if (habit === 'pink-dome') {
      // Korean spice viburnum: white-blush flowers with a collar of clearly rose-pink buds.
      const c = add(tip, [0, .050, 0]), r = rnd(.080, .092);
      puff(c, [r * .65, r * .48, r * .65], 4);
      for (let j = 0; j < 9; j++) {
        const b = a + j * 2.39996, y = .23 + j / 9 * .75, rr = Math.sqrt(1 - y * y) * r;
        const axis = [Math.sin(b) * rr / r, y, Math.cos(b) * rr / r];
        flower(add(c, [axis[0] * r, axis[1] * r * .66, axis[2] * r]), axis, .035, 5, 3);
      }
      for (let j = 0; j < 3; j++) {
        const b = a + j / 3 * TAU;
        puff(add(c, [Math.sin(b) * r * .88, -.01, Math.cos(b) * r * .88]), [.015, .020, .015], 7, 5);
      }
    } else if (habit === 'snowball') {
      // Snowball viburnum's spherical white heads contrast with broad three-lobed leaves.
      const c = add(tip, [0, .075, 0]), r = rnd(.093, .110);
      puff(c, [r * .60, r * .60, r * .60], 4);
      for (let j = 0; j < 16; j++) {
        const y = 1 - 2 * (j + .5) / 16, b = j * 2.39996 + a, rr = Math.sqrt(1 - y * y);
        const axis = [Math.sin(b) * rr, y, Math.cos(b) * rr];
        flower(add(c, mul(axis, r * .84)), axis, .048, 4, (i + j) % 4 ? 3 : 4, .62);
      }
    }

    // Bud-bearing lateral forks make the woody structure legible below the leaves.
    if (habit !== 'gold' && i % 2 === 0) {
      const node = pathPoint(path, .55), b = a + .78;
      const end = add(node, [Math.sin(b) * .125, .105, Math.cos(b) * .125]);
      cane([node, mix(node, end, .55), end], .0065, 2, .32);
      leaf(mix(node, end, .52), species.length * .72, species.width * .72, b + .65, .13, species.leaf, 1);
      puff(end, [.012, .018, .012], habit === 'pink-dome' ? 7 : 4, 5);
    }
  }

  fit(row, first);
  return {
    materials: [
      { name: `${species.key} mature green veined leaves`, texture: 0, color: color(species.green) },
      { name: `${species.key} new green leaves`, texture: 0, color: color(tint(species.green, [1.10, 1.07, .93])) },
      { name: 'Soft warm textured woody canes', texture: 0, color: color(tint(WOODS.walnut.base, [1.02, 1.07, .95])) },
      { name: `${species.key} opaque petals`, texture: 0, color: color(species.flower) },
      { name: `${species.key} petal shade and unopened blooms`, texture: 0, color: color(tint(species.flower, habit === 'snowball' || habit === 'bridal' || habit === 'star' || habit === 'mock-orange' ? [.95, .96, .91] : [.90, .85, .96])) },
      { name: 'Living green flower stalks', texture: 0, color: color(tint(species.green, [.90, .91, .77])) },
      { name: 'Golden pollen', texture: 0, color: color(tint(PALETTE.butter, [1, .84, .26])) },
      { name: 'Rose pink flower buds', texture: 0, color: color(tint(PALETTE.blush, [1, .52, .64])) },
    ],
    textures: [await atlas()],
    bake: { strength: .22, far: row.h * .13, rays: 32 },
  };
}
