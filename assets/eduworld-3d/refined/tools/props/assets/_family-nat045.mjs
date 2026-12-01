// Sunny rock-garden groundcovers: ten species, nineteen catalog forms, one shared generator.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { TAU, add, mul, mix, random, leaf, stem, bud, flower, fit } from './_family-nat045-geometry.mjs';

const tint = (key, factors) => PALETTE[key].map((v, k) => Math.min(255, v * factors[k]));
const rgba = color => [...color.map(v => v / 255), 1];
const SPECIES = [
  { key: 'sedum-acre', label: '땅채송화', kind: 'sedum', green: [0.47, 0.76, 0.31], flower: tint('butter', [1.04, 0.94, 0.34]), shape: 'triangle', flesh: 0.24, leaves: 9, length: 0.13, width: 0.071, blooms: 3, radius: 0.066, crown: 0.68, petals: 5, layout: 0 },
  { key: 'sedum-album', label: '흰세덤', kind: 'sedum', green: [0.42, 0.69, 0.34], flower: PALETTE.white, shape: 'bead', flesh: 0.37, leaves: 9, length: 0.12, width: 0.065, blooms: 3, radius: 0.058, crown: 0.73, petals: 5, layout: 1, redStem: true },
  { key: 'sedum-sarmentosum', label: '돌나물', kind: 'whorls', green: [0.56, 0.84, 0.26], flower: tint('butter', [1.05, 1.00, 0.34]), shape: 'lance', flesh: 0.19, leaves: 9, length: 0.235, width: 0.062, blooms: 3, radius: 0.071, crown: 0.67, petals: 5, layout: 2 },
  { key: 'phedimus-spurius', label: '바위기린초', kind: 'stonecrop', green: [0.42, 0.70, 0.35], flower: tint('blush', [1.00, 0.55, 0.82]), shape: 'spoon', flesh: 0.16, leaves: 7, length: 0.19, width: 0.125, blooms: 3, radius: 0.076, crown: 0.73, petals: 5, layout: 3, redStem: true },
  { key: 'delosperma-cooperi', label: '송엽국', kind: 'ice', green: [0.37, 0.71, 0.32], flower: tint('lilac', [0.99, 0.39, 0.88]), shape: 'lance', flesh: 0.35, leaves: 12, length: 0.255, width: 0.040, blooms: 1, radius: 0.152, crown: 0.64, petals: 14, layout: 4 },
  { key: 'delosperma-nubigenum', label: '노랑송엽국', kind: 'ice', green: [0.51, 0.78, 0.29], flower: tint('butter', [1.05, 0.99, 0.28]), shape: 'bead', flesh: 0.28, leaves: 11, length: 0.17, width: 0.062, blooms: 1, radius: 0.143, crown: 0.61, petals: 12, layout: 5 },
  { key: 'aurinia-saxatilis', label: '바위알리섬', kind: 'corymb', green: [0.48, 0.69, 0.32], flower: tint('butter', [1.05, 0.91, 0.29]), shape: 'spoon', flesh: 0.065, leaves: 7, length: 0.23, width: 0.084, blooms: 4, radius: 0.065, crown: 0.76, petals: 4, layout: 6 },
  { key: 'alyssum-montanum', label: '산알리섬', kind: 'cushion', green: [0.48, 0.75, 0.29], flower: tint('butter', [1.03, 0.99, 0.40]), shape: 'lance', flesh: 0.075, leaves: 9, length: 0.17, width: 0.053, blooms: 3, radius: 0.058, crown: 0.64, petals: 4, layout: 7 },
  { key: 'arabis-caucasica', label: '아라비스', kind: 'rosette', green: [0.40, 0.70, 0.33], flower: PALETTE.white, shape: 'spoon', flesh: 0.09, leaves: 8, length: 0.22, width: 0.105, blooms: 3, radius: 0.10, crown: 0.73, petals: 4, layout: 8 },
  { key: 'aubrieta-deltoidea', label: '아우브리에타', kind: 'cushion', green: [0.36, 0.67, 0.31], flower: tint('lilac', [0.77, 0.49, 0.96]), shape: 'triangle', flesh: 0.075, leaves: 8, length: 0.16, width: 0.078, blooms: 4, radius: 0.092, crown: 0.64, petals: 4, layout: 9 }
];

// Identical opaque 128 px maps in every member of the family.
let mapPromise;
function maps() {
  mapPromise ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - 0.5) * 50, 2));
      const veins = Math.pow(Math.max(0, Math.cos((v * 5.4 + Math.abs(u - 0.5) * 3.3) * TAU)), 18);
      const shade = 232 + midrib * 16 + veins * 6 - Math.abs(u - 0.5) * 9 + Math.sin(u * 37 + v * 23) * 1.7;
      return [shade, shade, shade];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x);
      const veins = Math.pow(Math.max(0, Math.cos(a * 42 + r * 3)), 12) * 8;
      const shade = 241 + Math.min(1, r * 2) * 12 - veins - Math.exp(-r * 11) * 15;
      return [shade, shade, shade];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u * 13 % 1 - 0.5, y = v * 13 % 1 - 0.5;
      const shade = x * x + y * y < 0.075 ? 204 : 246;
      return [shade, shade, shade];
    }, { png: true })
  ]);
  return mapPromise;
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key));
  if (!spec || !row.name.includes(spec.label)) throw Error(`Unknown nat045 species: ${row.short} / ${row.name}`);
  const spread = /넓게|비대칭/.test(row.name) || row.short.includes('-002-');
  const rng = random(`${spec.key}:${spread ? 'asymmetric runners' : 'flowering colony'}`);
  const start = allParts().length, W = row.w, D = row.d, H = row.h, S = Math.min(W, D);
  const green = tint('sage', spec.green), pollen = tint('butter', [1.01, 0.83, 0.28]);
  const materials = [
    { name: `${spec.key} green veined leaves`, texture: 0, color: rgba(green) },
    { name: 'Fresh green growing tips', texture: 0, color: rgba(green.map((v, k) => v * [1.08, 1.10, 0.95][k])) },
    { name: 'Living runner and branched stem', texture: 0, color: rgba(spec.redStem ? mix(green, tint('clay', [0.73, 0.57, 0.52]), 0.46) : green.map(v => v * 0.86)) },
    { name: `${spec.key} clear flower colour`, texture: 1, color: rgba(spec.flower) },
    { name: 'Flower colour variation', texture: 1, color: rgba(spec.flower.map((v, k) => v * [0.96, 0.89, 0.97][k])) },
    { name: 'Dotted golden pollen', texture: 2, color: rgba(pollen) },
    { name: 'Unopened coloured flower buds', texture: 1, color: rgba(mix(spec.flower, green, 0.22)) }
  ];
  const count = spread ? 6 : 5, phase = rng() * TAU;
  // Species have different colony axes, offsets, and flower/leaf arrangements.
  const centers = Array.from({ length: count }, (_, i) => {
    const a = phase + i * 2.399963 + spec.layout * 0.21;
    const r = i === 0 ? 0.035 : 0.23 + rng() * 0.075;
    const tail = spread && i >= count - 2;
    return [Math.cos(a) * W * r + (tail ? W * 0.10 : 0), 0, Math.sin(a) * D * r + (tail ? D * (i % 2 ? 0.10 : -0.06) : 0)];
  });
  for (const [i, c] of centers.entries()) {
    const root = add(c, [0, H * 0.025, 0]);
    const a = phase + i * 1.7, high = H * (0.33 + rng() * 0.13);
    const crown = add(c, [Math.cos(a) * S * 0.035, high, Math.sin(a) * S * 0.035]);
    const runnerRoot = i ? mix(centers[Math.max(0, i - 2)], c, 0.2) : add(c, [-S * 0.06, 0, -D * 0.05]);
    stem(2, [add(runnerRoot, [0, H * 0.025, 0]), root, crown], S * 0.009, S * 0.006);
    for (let j = 0; j < spec.leaves; j++) {
      const whorls = spec.kind === 'whorls';
      const level = whorls ? Math.floor(j / 3) / 3 : j / spec.leaves;
      const angle = whorls ? phase + (j % 3) * TAU / 3 + Math.floor(j / 3) * 0.82 : phase + i * 0.81 + j * 2.399963 + rng() * 0.25;
      const basal = spec.kind === 'rosette' || spec.kind === 'cushion';
      const base = mix(root, crown, basal ? 0.10 + (j % 3) * 0.12 : 0.14 + level * 0.75);
      const reach = S * spec.length * (0.82 + rng() * 0.35);
      const rise = H * (spec.kind === 'ice' ? 0.14 + rng() * 0.24 : basal ? 0.07 + rng() * 0.14 : 0.05 + rng() * 0.12);
      leaf(j % 4 === 0 ? 1 : 0, base, angle, reach, rise, S * spec.width * (0.82 + rng() * 0.30), { shape: spec.shape, flesh: spec.flesh, arch: H * (basal ? 0.08 : 0.045) });
    }
    const top = add(crown, [Math.cos(a) * S * 0.025, H * (spec.crown - 0.33) * (0.80 + rng() * 0.30), Math.sin(a) * S * 0.025]);
    stem(2, [crown, mix(crown, top, 0.6), top], S * 0.006, S * 0.004);
    for (let j = 0; j < spec.blooms; j++) {
      const angle = phase + i * 0.87 + j * TAU / spec.blooms;
      const radius = S * spec.radius * (0.90 + rng() * 0.20);
      const reach = spec.blooms === 1 ? 0 : S * (spec.kind === 'corymb' ? 0.095 : 0.070);
      const at = add(top, [Math.cos(angle) * reach, H * (0.035 + rng() * 0.11), Math.sin(angle) * reach]);
      const normal = [Math.cos(angle) * 0.20, 1, Math.sin(angle) * 0.20];
      stem(2, [top, at], S * 0.0038, S * 0.0028);
      flower((i + j) % 4 === 0 ? 4 : 3, at, normal, radius, spec.petals, { star: spec.petals === 5, daisy: spec.kind === 'ice', phase: angle, cup: spec.kind === 'ice' ? 0.15 : 0.10 });
      bud(5, add(at, mul(normal, radius * 0.10)), radius * (spec.kind === 'ice' ? 0.19 : 0.16), radius * 0.075, normal);
    }
    if (i % 2 === 0) {
      const budAt = add(top, [Math.cos(a + 0.7) * S * 0.045, H * 0.055, Math.sin(a + 0.7) * S * 0.045]);
      stem(2, [top, budAt], S * 0.0026);
      bud(6, budAt, S * 0.013, H * 0.027);
    }
  }
  fit(row, start);
  return { materials, textures: await maps(), bake: { rays: 32, strength: 0.22, far: H * 0.22 } };
}
