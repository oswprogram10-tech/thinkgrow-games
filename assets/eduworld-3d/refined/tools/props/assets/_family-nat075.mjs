// Zelkova / hackberry family: full, opaque, rounded crowns and species-seeded architecture.
// All botanical pigments are tints of PALETTE.sage, brass, clay and WOODS; no alpha cards.
import { allParts } from '../../kit.mjs';
import { PALETTE, WOODS, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((x, i) => x * (1 - t) + b[i] * t);
const mul = (a, b) => a.map((x, i) => x * (Array.isArray(b) ? b[i] : b));
const rgb = a => `rgb(${a.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',')})`;
const color = a => [...a.map(v => v / 255), 1];
const plus = (a, b) => a.map((x, i) => x + b[i]);
const minus = (a, b) => a.map((x, i) => x - b[i]);
const scale = (a, k) => a.map(x => x * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => scale(a, 1 / (Math.hypot(...a) || 1));
function seeded(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const SPECIES = [
  { key: 'zelkova-serrata', korean: '느티나무', tint: [.54, .80, .38], bark: [1.02, .88, .74],
    arms: 8, phase: .21, lift: .025, spread: 1.05, leafAspect: .47, serration: .12, leafSize: .047, fruit: 'nutlet',
    lobe: [1.13, .82, 1.05], tier: [.655, .798, .884], leafSkew: .98 },
  { key: 'celtis-sinensis', korean: '팽나무', tint: [.38, .70, .36], bark: [.98, 1.01, .94],
    arms: 7, phase: .94, lift: -.005, spread: 1.08, leafAspect: .64, serration: .065, leafSize: .052, fruit: 'amber',
    lobe: [1.06, 1.00, 1.07], tier: [.650, .811, .907], leafSkew: .79 },
  { key: 'aphananthe-aspera', korean: '푸조나무', tint: [.50, .74, .30], bark: [.88, .86, .78],
    arms: 7, phase: 1.72, lift: .066, spread: .90, leafAspect: .39, serration: .16, leafSize: .063, fruit: 'russet',
    lobe: [.90, 1.15, .94], tier: [.704, .852, .947], leafSkew: .93 },
  { key: 'celtis-choseniana', korean: '검팽나무', tint: [.25, .53, .29], bark: [.84, .85, .78],
    arms: 8, phase: 2.48, lift: -.025, spread: 1.03, leafAspect: .69, serration: .08, leafSize: .047, fruit: 'dark',
    lobe: [1.07, .87, 1.02], tier: [.625, .778, .864], leafSkew: .76 },
  { key: 'celtis-jessoensis', korean: '풍게나무', tint: [.44, .76, .44], bark: [.94, .91, .80],
    arms: 6, phase: 3.24, lift: .046, spread: .93, leafAspect: .55, serration: .12, leafSize: .057, fruit: 'russet',
    lobe: [.94, 1.06, .93], tier: [.685, .827, .914], leafSkew: .86 },
];

let textureCache;
async function sharedTextures() {
  if (textureCache) return textureCache;
  textureCache = (async () => {
    const sage = PALETTE.sage, pale = mul(sage, 1.045), shadow = mul(sage, .925);
    const random = seeded('nat075 shared foliage texture');
    let foliage = `<rect width="256" height="256" fill="${rgb(sage)}"/>`;
    for (let y = -1; y < 6; y++) for (let x = -1; x < 6; x++) {
      const px = x * 51 + random() * 19, py = y * 49 + random() * 16;
      const angle = random() * 150 - 75, length = 19 + random() * 12;
      foliage += `<g transform="translate(${px},${py}) rotate(${angle})"><path d="M 0 0 Q -14 -${length * .55} 0 -${length} Q 14 -${length * .55} 0 0Z" fill="${rgb(random() < .6 ? shadow : pale)}"/><path d="M 0 -2L 0 -${length - 3}" stroke="${rgb(mul(sage, 1.07))}" stroke-width="1.3"/></g>`;
    }
    // Five opaque atlas strips share one image: elm-like pinnate veins versus hackberry basal veins.
    let vein = '';
    for (const [index, species] of SPECIES.entries()) {
      const half = 25.6, basal = species.key.startsWith('celtis-');
      const veinColor = rgb(mix(sage, PALETTE.butter, .27));
      vein += `<g transform="translate(${index * half * 2},0)"><rect width="51.2" height="256" fill="${rgb(sage)}"/><path d="M${half} 255Q${half - 3} 128 ${half} 0" fill="none" stroke="${veinColor}" stroke-width="1.8"/>`;
      if (basal) for (const sign of [-1, 1]) {
        vein += `<path d="M${half} 245Q${half + sign * 19} 172 ${half + sign * 13} 64" fill="none" stroke="${veinColor}" stroke-width="1.1"/>`;
      }
      const count = species.key === 'aphananthe-aspera' ? 9 : basal ? 6 : 8;
      for (let i = 1; i < count; i++) for (const sign of [-1, 1]) {
        const y = 20 + i * 218 / count, reach = 18 - Math.abs(y - 130) * .055;
        vein += `<path d="M${half} ${y + 14}Q${half + sign * reach * .55} ${y - 2} ${half + sign * reach} ${y - 18}" fill="none" stroke="${veinColor}" stroke-width="${basal ? .70 : .95}"/>`;
      }
      vein += '</g>';
    }
    const barkBase = mix(mul(WOODS.oak.base, .70), PALETTE.warmGrey, .20);
    let bark = `<rect width="128" height="256" fill="${rgb(barkBase)}"/>`;
    const br = seeded('nat075 bark');
    for (let i = 0; i < 22; i++) {
      const x = br() * 128, y = br() * 256, w = 5 + br() * 13, h = 15 + br() * 40;
      bark += `<path d="M${x} ${y}q${-w} ${h * .2} -${w * .6} ${h * .7}q${w} ${h * .4} ${w * 1.4} -${h * .1}Z" fill="${rgb(mul(barkBase, .91 + br() * .18))}"/>`;
    }
    for (let i = 0; i < 12; i++) {
      const x = i * 11 + br() * 5;
      bark += `<path d="M${x} -4q-5 38 0 65t1 65t-3 65t3 69" fill="none" stroke="${rgb(mul(barkBase, .79))}" stroke-width="${.65 + br()}"/>`;
    }
    for (let i = 0; i < 28; i++) {
      const x = br() * 128, y = br() * 256;
      bark += `<path d="M${x} ${y}l${3 + br() * 6} -.7" stroke="${rgb(mix(barkBase, PALETTE.sand, .35))}" stroke-width="1.4" stroke-linecap="round"/>`;
    }
    const svg = (body, w, h) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`;
    return [await drawing(svg(foliage, 256, 256), 256, 256),
      await drawing(svg(vein, 256, 256), 256, 256), await drawing(svg(bark, 128, 256), 128, 256)];
  })();
  return textureCache;
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}
function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A smooth, lightly scalloped lobe, deliberately not a faceted ball or a transparent billboard.
const puffRipple = (theta, phi, phase) => 1 + .095 * Math.sin(theta * 3 + phase) * Math.sin(phi) ** 2
  + .035 * Math.cos(phi * 4 + phase);
function puff(material, c, radius, phase = 0, segments = 10, rings = 6) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) {
    const phi = Math.PI * j / rings;
    for (let i = 0; i <= segments; i++) {
      const theta = i / segments * TAU;
      const ripple = puffRipple(theta, phi, phase);
      const n = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      P.push(...c.map((v, k) => v + n[k] * radius[k] * ripple));
      N.push(...norm(n.map((v, k) => v / radius[k])));
      U.push(i / segments * 2 + phase / TAU, j / rings);
      if (j < rings && i < segments) {
        const a = j * (segments + 1) + i, b = a + segments + 1;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  return mesh(material, P, N, U, I);
}

// Ring-based tapered limbs with connected, gently bent centre lines and bark grain along their length.
function limb(material, path, radii, segments = 8) {
  const P = [], N = [], U = [], I = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    if (j) distance += Math.hypot(...minus(path[j], path[j - 1]));
    const tangent = norm(minus(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const side = norm(cross(Math.abs(tangent[1]) > .96 ? [1, 0, 0] : [0, 1, 0], tangent));
    const other = cross(tangent, side);
    for (let s = 0; s <= segments; s++) {
      const angle = s / segments * TAU, n = plus(scale(side, Math.cos(angle)), scale(other, Math.sin(angle)));
      const r = radii[j] * (1 + .055 * Math.sin(angle * 3 + j * .5));
      P.push(...plus(path[j], scale(n, r))); N.push(...n); U.push(s / segments, distance * 5);
      if (j < path.length - 1 && s < segments) {
        const a = j * (segments + 1) + s, b = a + segments + 1;
        I.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  for (const end of [0, path.length - 1]) {
    const base = P.length / 3, ring = end * (segments + 1);
    const outward = norm(minus(path[end], path[end ? end - 1 : 1]));
    P.push(...path[end]); N.push(...outward); U.push(.5, .5);
    for (let s = 0; s < segments; s++) I.push(...(end ? [base, ring + s, ring + s + 1] : [base, ring + s + 1, ring + s]));
  }
  return mesh(material, P, N, U, I);
}

// Closed, folded pointed-ovate leaves: unequal bases, subtle serration and a textured midrib.
function leaf(material, at, length, width, direction, roll, species, faceNormal) {
  const along = norm(direction);
  let right = faceNormal ? norm(cross(along, faceNormal))
    : norm(cross(Math.abs(along[1]) > .95 ? [1, 0, 0] : [0, 1, 0], along));
  const up = cross(along, right);
  right = plus(scale(right, Math.cos(roll)), scale(up, Math.sin(roll)));
  const normal = norm(cross(right, along));
  const outline = [[0, -.5], [-.31, -.32], [-.5, -.12], [-.43, -.03], [-.48, .10], [-.33, .27], [-.15, .39],
    [0, .5], [.17, .37], [.35, .24], [.48, .06], [.40, -.04], [.46, -.17], [.25, -.35]];
  const P = [], U = [], I = [];
  outline.forEach(([x, y], i) => {
    const tooth = i % 2 ? 1 + species.serration : 1;
    const asymmetry = x < 0 ? 1 : species.leafSkew;
    const baseSkew = x > 0 && y < -.1 ? (1 - species.leafSkew) * .16 : 0;
    P.push(...plus(at, plus(scale(right, x * width * tooth * asymmetry), scale(along, (y + baseSkew) * length))));
    U.push((SPECIES.indexOf(species) + .5 + x * .86) / SPECIES.length, .5 - y);
  });
  for (const sign of [1, -1]) {
    P.push(...plus(at, scale(normal, length * .050 * sign)));
    U.push((SPECIES.indexOf(species) + .5) / SPECIES.length, .52);
  }
  for (let i = 0; i < outline.length; i++) {
    const next = (i + 1) % outline.length;
    I.push(outline.length, next, i, outline.length + 1, i, next);
  }
  const N = Array(P.length).fill(0);
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3), n = cross(minus(P.slice(b * 3, b * 3 + 3), P.slice(a * 3, a * 3 + 3)), minus(P.slice(c * 3, c * 3 + 3), P.slice(a * 3, a * 3 + 3)));
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...norm(N.slice(i, i + 3)));
  return mesh(material, P, N, U, I);
}

function fitToCatalog(row, parts) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], factor = target.map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - centre[k]) * factor[k];
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / factor[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.short.includes(s.key))
    || SPECIES.find(s => row.name.split(' · ')[0].trim() === s.korean);
  if (!species) throw Error(`Unknown nat075 species: ${row.short}`);
  const form = row.name.includes('갈라진') || /-003-v1$/.test(row.short) ? 2
    : row.name.includes('넓어진') || /-002-v1$/.test(row.short) ? 1 : 0;
  const random = seeded(`${species.key}/${row.short}/${form}`);
  const between = (a, b) => a + (b - a) * random();
  const firstPart = allParts().length;
  const BARK = 0, BARK_LIGHT = 1, LEAF = 2, LEAF_LIGHT = 3, LEAF_SHADE = 4, VEIN = 5, VEIN_LIGHT = 6, FRUIT = 7;
  const crown = [], mainArms = species.arms + (form === 1 ? 1 : 0);
  const trunkLean = form === 2 ? -.046 : between(-.016, .016);
  const root = [trunkLean * .2, .012, .003];
  const forkY = form === 2 ? .185 : form === 1 ? .275 : .300;
  const fork = [trunkLean, forkY, -.009];
  const trunkRadius = form === 1 ? .039 : .035;
  limb(BARK, [root, [trunkLean * .25, .065, .004], [trunkLean * .75, forkY * .66, -.005], fork],
    [trunkRadius * 1.55, trunkRadius, trunkRadius * .83, trunkRadius * .70], 10);
  // Buttressed surface roots, each tapering back into the ground, never a ground disc.
  const rootCount = 5 + (species.arms % 2);
  for (let i = 0; i < rootCount; i++) {
    const a = species.phase + i / rootCount * TAU + between(-.16, .16), reach = between(.072, .112);
    limb(i % 3 ? BARK : BARK_LIGHT, [[root[0], .075, root[2]],
      [root[0] + Math.cos(a) * reach * .48, .022, root[2] + Math.sin(a) * reach * .48],
      [root[0] + Math.cos(a) * reach * .92, .008, root[2] + Math.sin(a) * reach * .92]], [.024, .014, .006], 7);
  }
  const leaders = form === 2
    ? [[-.13, .56, -.045], [.125, .63, .025]]
    : [[trunkLean + .02, .60 + species.lift, -.025]];
  for (const [i, end] of leaders.entries()) limb(i ? BARK_LIGHT : BARK, [fork,
    mix(fork, end, .48), end], [trunkRadius * .76, trunkRadius * .60, .009], 8);
  const addPuff = (c, r, tone, phase) => {
    puff(tone, c, r, phase); crown.push({ c, r, phase });
  };
  for (let i = 0; i < mainArms; i++) {
    const angle = species.phase + i / mainArms * TAU + between(-.15, .15);
    const asymmetry = form === 2 ? Math.cos(angle - .4) * .092 : 0;
    const radial = between(.245, .29) * species.spread * (form === 1 ? 1.10 : 1)
      * (form === 2 ? 1 + Math.cos(angle - .4) * .105 : 1);
    const y = species.tier[0] + between(-.045, .045) + asymmetry
      + (form === 1 ? -.018 : .008 * Math.sin(angle * 2 + species.phase));
    const c = [Math.cos(angle) * radial + (form === 2 ? .040 : 0), y, Math.sin(angle) * radial];
    const r = [between(.137, .165), between(.125, .155), between(.129, .158)].map((v, k) => v * species.lobe[k]);
    const start = leaders.length === 2 ? mix(fork, leaders[Math.cos(angle) > 0 ? 1 : 0], .40) : fork;
    const elbow = [c[0] * .55, y * .69, c[2] * .52];
    const branchEnd = [c[0] * .98, y - r[1] * .17, c[2] * .98];
    limb(i % 4 ? BARK : BARK_LIGHT, [start, elbow, branchEnd], [.018, .014, .005], 7);
    const lateral = [c[0] + Math.cos(angle + .6) * .060, y + .068, c[2] + Math.sin(angle + .6) * .060];
    limb(BARK, [elbow, mix(elbow, lateral, .55), lateral], [.0095, .006, .0025], 6);
    addPuff(c, r, i % 4 === 0 ? LEAF_LIGHT : LEAF, angle);
    addPuff([c[0] * 1.08, y - .060, c[2] * 1.07], [r[0] * .74, r[1] * .80, r[2] * .79],
      i % 3 ? LEAF : LEAF_SHADE, angle + .9);
    addPuff(lateral, [r[0] * .80, r[1] * .86, r[2] * .79], i % 3 === 0 ? LEAF_LIGHT : LEAF, angle + 1.8);
    // A smaller overlapping tuft makes the perimeter read as foliage rather than individual balls.
    const tuft = [c[0] + Math.cos(angle + .9) * r[0] * .70, y - .022,
      c[2] + Math.sin(angle + .9) * r[2] * .70];
    puff(i % 2 ? LEAF : LEAF_LIGHT, tuft, [r[0] * .57, r[1] * .66, r[2] * .58], angle + 4, 8, 4);
    // Two connected, veined blades on each outer shoot expose the species' actual leaf silhouette.
    const shootBase = [c[0] + Math.cos(angle) * r[0] * .74, y + r[1] * .27,
      c[2] + Math.sin(angle) * r[2] * .74];
    const shootDirection = norm([Math.cos(angle), .42, Math.sin(angle)]);
    const shootEnd = plus(shootBase, scale(shootDirection, .067));
    limb(BARK_LIGHT, [shootBase, shootEnd], [.0017, .0011], 6);
    for (const side of [-1, 1]) {
      const bladeDirection = norm([Math.cos(angle + side * .53), .56, Math.sin(angle + side * .53)]);
      const bladeLength = species.leafSize * (side < 0 ? 1.07 : .92);
      const bladeCentre = plus(shootEnd, scale(bladeDirection, bladeLength * .30));
      leaf(i % 3 === 0 ? VEIN_LIGHT : VEIN, bladeCentre, bladeLength,
        bladeLength * species.leafAspect, bladeDirection, side * .27, species);
    }
  }
  // An offset inner tier closes the canopy without hiding its characteristic scaffold forks.
  const innerCount = species.key === 'celtis-jessoensis' ? 5 : 6;
  for (let i = 0; i < innerCount; i++) {
    const angle = species.phase + .5 + i / innerCount * TAU, radial = between(.11, .16);
    const c = [Math.cos(angle) * radial + (form === 2 ? .035 : 0),
      species.tier[1] + between(-.025, .032) + (form === 2 ? .045 * Math.cos(angle - .4) : 0), Math.sin(angle) * radial];
    addPuff(c, [between(.13, .15), between(.125, .15), between(.13, .15)].map((v, k) => v * species.lobe[k]),
      i % 4 === 0 ? LEAF_LIGHT : LEAF, angle + 2.7);
  }
  for (let i = 0; i < 3; i++) {
    const angle = species.phase + i * 2.18;
    const c = [Math.cos(angle) * .074 + (form === 2 ? .080 : -.012),
      species.tier[2] + between(-.027, .012) + (form === 1 ? -.015 : 0), Math.sin(angle) * .071];
    addPuff(c, [.119, .109, .115].map((v, k) => v * species.lobe[k]), i === 1 ? LEAF_LIGHT : LEAF, angle);
  }
  // Real geometric leaves break up the crown outline and carry each species' blade proportions.
  for (let i = 0; i < crown.length; i++) {
    const { c, r, phase } = crown[i];
    for (let j = 0; j < 2; j++) {
      const theta = between(0, TAU), vertical = between(-.25, .82), ring = Math.sqrt(1 - vertical * vertical);
      const outward = [Math.cos(theta) * ring, vertical, Math.sin(theta) * ring];
      const normal = norm(outward.map((v, k) => v / r[k]));
      const ripple = puffRipple(theta, Math.acos(vertical), phase);
      const at = c.map((v, k) => v + outward[k] * r[k] * ripple * 1.015);
      const tangentUp = norm(minus([0, 1, 0], scale(normal, normal[1])));
      const tangentSide = norm(cross(tangentUp, normal));
      const direction = norm(plus(tangentUp, scale(tangentSide, between(-.65, .65))));
      const length = species.leafSize * between(1.12, 1.42);
      leaf(j === 1 ? VEIN_LIGHT : VEIN, at, length, length * species.leafAspect, direction, between(-.13, .13), species, normal);
    }
  }
  // Modest species-appropriate fruit details: green nutlets or a few tiny drupes on fine stems.
  for (let i = 0; i < 5; i++) {
    const c = crown[(i * 5 + 1) % crown.length], angle = species.phase + i * 2.04;
    const at = [c.c[0] + Math.cos(angle) * c.r[0] * .6, c.c[1] - c.r[1] * .72, c.c[2] + Math.sin(angle) * c.r[2] * .6];
    const end = plus(at, [.009, -.024, .008]);
    limb(BARK, [at, end], [.0025, .0015], 5);
    if (species.fruit === 'nutlet') {
      puff(FRUIT, plus(end, [0, -.004, 0]), [.005, .006, .0045], i, 6, 3);
    } else {
      for (let j = 0; j < 2; j++) puff(FRUIT, plus(end, [j * .011, -.008, j * .007]), [.007, .008, .007], j, 6, 3);
    }
  }
  const parts = allParts().slice(firstPart);
  fitToCatalog(row, parts);
  const tint = species.tint;
  const fruitColor = species.fruit === 'nutlet' ? mul(PALETTE.sage, [.48, .66, .34])
    : species.fruit === 'amber' ? mul(PALETTE.brass, [.80, .61, .37])
    : species.fruit === 'dark' ? mix(PALETTE.charcoal, WOODS.walnut.base, .18)
      : mul(mix(WOODS.walnut.base, PALETTE.clay, .28), .61);
  return {
    materials: [
      { name: `${species.korean} textured bark`, texture: 2, color: [...species.bark, 1] },
      { name: 'Bark sunlit ridges', texture: 2, color: [...mul(species.bark, 1.07), 1] },
      { name: `${species.korean} leaf crown`, texture: 0, color: [...tint, 1] },
      { name: 'Crown sunlit growth', texture: 0, color: [...mul(tint, [1.10, 1.045, .96]), 1] },
      { name: 'Crown shaded foliage', texture: 0, color: [...mul(tint, .86), 1] },
      { name: `${species.korean} veined leaf blades`, texture: 1, color: [...tint, 1] },
      { name: 'Tender leaf tips', texture: 1, color: [...mul(tint, [1.12, 1.08, .96]), 1] },
      { name: 'Small seasonal fruit', color: color(fruitColor) },
    ],
    textures: await sharedTextures(),
    bake: { rays: 32, far: Math.min(.42, row.h * .055), strength: .30 },
  };
}
