// Nine distinct grasses/sedges, seventeen catalog forms. All leaf silhouettes are opaque solids.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { TAU, add, mul, random, blade, stem, seedHead, fit } from './_family-nat060-geometry.mjs';

const tint = (c, f) => c.map((v, k) => v * (Array.isArray(f) ? f[k] : f));
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const rgba = c => [...c.map(v => Math.max(0, Math.min(1, v / 255))), 1];
const green = f => tint(PALETTE.sage, f);
const SPECIES = [
  { key: 'festuca-glauca', name: '블루페스큐', color: tint(PALETTE.sky, [.36, .57, .73]), width: .012, reach: .30, droop: .12, height: .92, rolled: true, bend: .10, seed: 'panicle', layout: .17 },
  { key: 'hakonechloa-macra', name: '하코네풀', color: green([.70, .80, .23]), width: .049, reach: .37, droop: .62, height: .94, flow: .59, bend: .28, seed: 'airy', layout: .21 },
  { key: 'carex-morrowii', name: '모로우사초', color: green([.27, .65, .27]), width: .039, reach: .31, droop: .47, height: .98, stripe: 1, bend: .13, seed: 'spike', layout: .21 },
  { key: 'carex-oshimensis', name: '오시멘시스사초', color: tint(PALETTE.butter, [.77, .75, .30]), width: .039, reach: .30, droop: .50, height: 1.01, stripe: 2, bend: .22, seed: 'spike', layout: .20 },
  { key: 'carex-conica', name: '카렉스 코니카', color: green([.29, .64, .28]), width: .018, reach: .225, droop: .20, height: .91, bend: .09, seed: 'none', layout: .17, leaves: [24, 18] },
  { key: 'carex-pensylvanica', name: '펜실베이니아사초', color: green([.43, .71, .28]), width: .024, reach: .345, droop: .43, height: .85, bend: .32, seed: 'single', layout: .27, leaves: [22, 17] },
  { key: 'carex-divulsa', name: '퍼지는사초', color: green([.31, .69, .25]), width: .036, reach: .345, droop: .40, height: 1.04, bend: .19, seed: 'beads', layout: .30 },
  { key: 'carex-flacca', name: '플라카사초', color: tint(PALETTE.teal, [.42, .77, .58]), width: .040, reach: .265, droop: .27, height: .96, bend: .10, seed: 'dark', layout: .23 },
  { key: 'carex-laxiculmis', name: '줄사초', color: tint(PALETTE.teal, [.38, .73, .43]), width: .055, reach: .345, droop: .53, height: .91, bend: .27, seed: 'spike', layout: .23 },
];

// A single identical 128 px RGB atlas is reused across all seventeen GLBs.
// Tiles: parallel ribs; green with fine cream margins; golden centre/green edge; seed glumes.
let sharedAtlas;
function atlas() {
  return sharedAtlas ??= texture(128, (u, v) => {
    const tile = Math.min(3, Math.floor(u * 4)), x = u * 4 % 1;
    const n = noise(x, v, 12, 600), center = Math.abs(x - .5);
    const ribs = Math.sin(x * Math.PI * 24 + Math.sin(v * 14) * .12);
    let k = .94 + ribs * .025 + (n - .5) * .024;
    k *= .83 + .17 * Math.sin(Math.min(1, (1 - v) * 2.3) * Math.PI / 2);
    if (center < .023) k += .055;
    if (tile === 1) {
      const c = center > .398 ? tint(PALETTE.butter, [.72, .79, .42]) : green([.25, .65, .25]);
      return tint(c, k);
    }
    if (tile === 2) {
      const edge = center > .345;
      return tint(edge ? green([.25, .58, .20]) : tint(PALETTE.butter, [.79, .77, .32]), k);
    }
    if (tile === 3) {
      const glume = Math.abs(((v * 13 + x * 3.3) % 1) - .5);
      k = .85 + .12 * Math.sin(x * Math.PI) - (glume < .075 ? .14 : 0) + (n - .5) * .04;
    }
    return tint(PALETTE.white, k);
  }, { png: true });
}

function crowns(s, spread, rng) {
  const turn = rng() * TAU, count = spread ? 4 : 3, out = [];
  for (let i = 0; i < count; i++) {
    const a = turn + i * TAU / count + (rng() - .5) * .29;
    const r = s.layout * (i === 0 ? .66 : 1) * (spread && i === count - 1 ? 1.34 : 1);
    out.push({ root: [Math.sin(a) * r, 0, Math.cos(a) * r], scale: i === 0 ? 1.06 : .84 + rng() * .17, a });
  }
  return out;
}

function inflorescence(s, root, size, angle, material = 4) {
  if (s.seed === 'none') return;
  const h = size * (s.seed === 'beads' ? 1.03 : .99), radial = .09;
  const top = add(root, [Math.sin(angle) * radial, h, Math.cos(angle) * radial]);
  const at = t => add(root, [Math.sin(angle) * radial * t * t, h * t, Math.cos(angle) * radial * t * t]);
  stem([root, at(.46), at(.78), top], .0041, 5);
  if (s.seed === 'panicle' || s.seed === 'airy') {
    for (let j = 0; j < 3; j++) {
      const b = angle + j * 2.4, start = at(.75 + j * .055);
      const end = add(start, [Math.sin(b) * .067, .12 - j * .021, Math.cos(b) * .067]);
      stem([start, end], .0021, 5, 3);
      seedHead(add(end, [0, -.018, 0]), add(end, [0, .028, 0]), .0072, material);
    }
  } else if (s.seed === 'beads') {
    for (let j = 0; j < 3; j++) {
      const start = at(.70 + j * .105), b = angle + j * 2.1;
      const end = add(start, [Math.sin(b) * .018, .043, Math.cos(b) * .018]);
      seedHead(start, end, .0125, material);
    }
  } else {
    seedHead(at(.84), add(top, [0, .025, 0]), s.seed === 'dark' ? .011 : .009, material);
    if (s.seed !== 'single') {
      const start = at(.70), end = add(at(.80), [.018 * Math.sin(angle + 1), 0, .018 * Math.cos(angle + 1)]);
      seedHead(start, end, .008, material);
    }
  }
}

export default async function make(row) {
  const s = SPECIES.find(s => row.short.includes(s.key) || row.name.startsWith(s.name));
  if (!s) throw Error(`Unknown nat060 species: ${row.short}`);
  const spread = /넓게|비대칭/.test(row.name) || /-002-/.test(row.short), first = allParts().length;
  const rng = random(`${s.key}:${row.short}:${spread ? 'asymmetric' : 'basic'}`);
  const rnd = (a, b) => a + (b - a) * rng();
  const clumps = crowns(s, spread, rng), phase = rng() * TAU;
  for (let c = 0; c < clumps.length; c++) {
    const { root, scale, a } = clumps[c];
    const count = s.leaves ? s.leaves[spread ? 1 : 0] : s.rolled ? spread ? 20 : 25 : spread ? 15 : 18;
    for (let j = 0; j < count; j++) {
      const young = j >= count - 2, inner = j % 4 === 0 || young;
      let angle = phase + a * .37 + j * 2.399963 + rnd(-.16, .16);
      if (s.flow && !young) {
        const flowAngle = phase + c * .20;
        angle = Math.atan2(Math.sin(angle) * (1 - s.flow) + Math.sin(flowAngle) * s.flow, Math.cos(angle) * (1 - s.flow) + Math.cos(flowAngle) * s.flow);
      }
      const height = s.height * scale * (young ? rnd(.42, .76) : inner ? rnd(.84, 1.03) : rnd(.48, .88));
      const reach = s.reach * scale * (young ? rnd(.12, .30) : inner ? rnd(.38, .70) : rnd(.84, 1.13));
      const width = s.width * (young ? .64 : rnd(.84, 1.15));
      const origin = add(root, [Math.sin(angle) * .010, 0, Math.cos(angle) * .010]);
      const striped = s.stripe && !young && j % 5 !== 0;
      blade(origin, angle, height, reach, width, striped ? 3 : young ? 2 : j % 4 === 0 ? 1 : 0, {
        droop: young ? .06 : inner ? s.droop * .32 : s.droop,
        bend: s.bend * rnd(-1, 1), twist: s.rolled ? .05 : rnd(-.25, .25), rolled: s.rolled,
        tile: striped ? s.stripe : 0, young,
      });
    }
    // Short overlapping basal sheaths meet the soil; there is no ground mat or disc.
    for (let j = 0; j < 3; j++) {
      const b = a + j * TAU / 3, base = add(root, [Math.sin(b) * .008, 0, Math.cos(b) * .008]);
      stem([base, add(base, [Math.sin(b) * .012, .11 * scale, Math.cos(b) * .012])], .008, 5, 4, .30);
    }
    if (s.seed !== 'single' || c === 0) inflorescence(s, root, scale * .94, a + .6);
  }
  fit(row, first);
  const seed = s.seed === 'dark' ? tint(PALETTE.brass, [.58, .52, .36]) : tint(PALETTE.brass, [.79, .80, .54]);
  return {
    materials: [
      { name: `${s.key} mature foliage`, color: rgba(s.color), texture: 0 },
      { name: `${s.key} sunlit blades`, color: rgba(tint(s.color, 1.10)), texture: 0 },
      { name: `${s.key} folded young shoots`, color: rgba(mix(s.color, green([.58, .78, .32]), .20)), texture: 0 },
      { name: `${s.key} longitudinal variegation`, texture: 0 },
      { name: `${s.key} seed glumes`, color: rgba(seed), texture: 0 },
      { name: `${s.key} basal sheaths and culms`, color: rgba(mix(s.color, tint(PALETTE.brass, .65), .25)), texture: 0 },
    ],
    textures: [await atlas()],
    bake: { rays: 32, far: Math.min(row.h * .23, .075), strength: .20 },
  };
}
