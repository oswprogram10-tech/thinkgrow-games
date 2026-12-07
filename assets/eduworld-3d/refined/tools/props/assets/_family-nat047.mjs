// 양지·암석 지피: nine recognisable species, seventeen exact catalog envelopes.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { TAU, add, mul, mix, random, leaf, stem, bud, flower, kidney, fit } from './_family-nat047-geometry.mjs';

const tint = (key, factors) => PALETTE[key].map((v, k) => Math.min(255, v * factors[k]));
const rgba = color => [...color.map(v => Math.min(255, v) / 255), 1];
const SPECIES = [
  { key: 'veronica-prostrata', label: '포복꼬리풀', kind: 'spikes', green: [0.40, 0.68, 0.31], bloom: tint('sky', [0.40, 0.55, 0.96]), layout: 0.31 },
  { key: 'mazus-reptans', label: '마주스', kind: 'lips', green: [0.37, 0.66, 0.28], bloom: tint('lilac', [0.70, 0.43, 0.94]), layout: 1.07 },
  { key: 'isotoma-fluviatilis', label: '별꽃잔디', kind: 'stars', green: [0.39, 0.72, 0.32], bloom: tint('sky', [0.48, 0.72, 1.00]), layout: 2.19 },
  { key: 'leptinella-squalida', label: '레프티넬라', kind: 'ferns', green: [0.41, 0.63, 0.29], layout: 3.06 },
  { key: 'dymondia-margaretae', label: '디몬디아', kind: 'daisies', green: [0.50, 0.76, 0.45], bloom: tint('butter', [1.05, 0.90, 0.24]), layout: 4.27 },
  { key: 'dichondra-repens', label: '디콘드라', kind: 'kidneys', green: [0.36, 0.69, 0.33], layout: 5.13 },
  { key: 'sagina-subulata', label: '사기나', kind: 'moss', green: [0.44, 0.80, 0.23], bloom: PALETTE.ivory, layout: 0.78 },
  { key: 'gypsophila-repens', label: '포복안개초', kind: 'sprays', green: [0.42, 0.68, 0.30], bloom: PALETTE.ivory, layout: 3.71 },
  { key: 'scleranthus-biflorus', label: '스클레란투스 비플로루스', kind: 'cushions', green: [0.49, 0.74, 0.21], layout: 5.92 }
];

// All seventeen GLBs reuse these three opaque 128 px images byte for byte.
let mapPromise;
function maps() {
  mapPromise ??= Promise.all([
    texture(128, (u, v) => {
      const x = Math.abs(u - 0.5), rib = Math.exp(-Math.pow(x * 62, 2));
      const veins = Math.pow(Math.max(0, Math.cos((v * 5.2 + x * 3.1) * TAU)), 18);
      const shade = 236 + rib * 15 + veins * 6 - x * 8 + Math.sin(u * 63 + v * 17) * 1.3;
      return [shade, shade, shade];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y), a = Math.atan2(y, x);
      const lines = Math.pow(Math.max(0, Math.cos(a * 36 + r * 7)), 16);
      const shade = 246 - Math.exp(-r * 12) * 14 - lines * 7 + Math.min(1, r * 2) * 8;
      return [shade, shade, shade];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u * 11 % 1 - 0.5, y = v * 11 % 1 - 0.5;
      const shade = x * x + y * y < 0.055 ? 202 : 248;
      return [shade, shade, shade];
    }, { png: true })
  ]);
  return mapPromise;
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key));
  if (!spec || !row.name.includes(spec.label)) throw Error(`Unknown nat047 catalog row: ${row.short} / ${row.name}`);
  const spread = /넓게|비대칭/.test(row.name) || row.short.includes('-002-');
  const rng = random(`${spec.key}:${spread ? 'wandering colony' : 'flowering colony'}`);
  const start = allParts().length, W = row.w, D = row.d, H = row.h, S = Math.min(W, D);
  const green = tint('sage', spec.green), bloom = spec.bloom || tint('butter', [0.73, 0.79, 0.25]);
  const pollen = tint('butter', [1.02, 0.78, 0.24]);
  const materials = [
    { name: `${spec.key} living green leaf veins`, texture: 0, color: rgba(green) },
    { name: 'Fresh green tips', texture: 0, color: rgba(green.map((v, k) => v * [1.10, 1.09, 0.94][k])) },
    { name: 'Creeping runners and branching petioles', texture: 0, color: rgba(green.map(v => v * 0.81)) },
    { name: `${spec.key} natural petal colour`, texture: 1, color: rgba(bloom) },
    { name: 'Deeper petal variation', texture: 1, color: rgba(bloom.map((v, k) => v * [0.94, 0.88, 0.97][k])) },
    { name: 'Dotted warm golden pollen', texture: 2, color: rgba(pollen) },
    { name: 'Closed flower buds', texture: 1, color: rgba(mix(bloom, green, spec.bloom ? 0.18 : 0.65)) },
    { name: 'Soft shade inside living foliage', texture: 0, color: rgba(green.map(v => v * 0.87)) }
  ];
  const phase = spec.layout + rng() * TAU;
  const dense = spec.kind === 'moss' || spec.kind === 'cushions';
  const count = spec.kind === 'spikes' ? 10 : dense ? (spread ? 9 : 7) : spread ? 6 : 5;
  const centers = Array.from({ length: count }, (_, i) => {
    const a = phase + i * 2.399963 + Math.sin(i * 1.31 + spec.layout) * 0.24;
    const r = i === 0 ? 0.025 : 0.20 + rng() * 0.11;
    const offset = spread && i >= count - 2 ? [W * 0.10, 0, D * (i % 2 ? 0.10 : -0.05)] : [0, 0, 0];
    return add([Math.cos(a) * W * r, H * 0.025, Math.sin(a) * D * r], offset);
  });
  for (const [i, root] of centers.entries()) {
    const angle = phase + i * 1.41, high = H * (0.29 + rng() * 0.12);
    const crown = add(root, [Math.cos(angle) * S * 0.025, high, Math.sin(angle) * S * 0.025]);
    if (i) stem(2, [centers[Math.max(0, i - 2)], mix(centers[Math.max(0, i - 2)], root, 0.55), root], S * 0.006);

    if (spec.kind === 'spikes') {
      const top = add(root, [Math.cos(angle) * S * 0.06, H * (0.78 + rng() * 0.18), Math.sin(angle) * S * 0.06]);
      const elbow = add(mix(root, top, 0.45), [Math.cos(angle + 0.7) * S * 0.018, 0, Math.sin(angle + 0.7) * S * 0.018]);
      stem(2, [root, elbow, top], S * 0.007, S * 0.003);
      if (i % 2 === 0 && i > 0) stem(2, [mix(centers[i - 1], top, 0.25), elbow], S * 0.0034);
      for (let j = 0; j < 4; j++) {
        const at = mix(root, top, 0.08 + Math.floor(j / 2) * 0.23);
        leaf(j % 3 === 0 ? 1 : 0, at, angle + (j % 2) * Math.PI + Math.floor(j / 2) * 0.88, S * (0.155 - Math.floor(j / 2) * 0.025), H * 0.033, S * 0.055, { shape: 'oval', arch: H * 0.018, small: true });
      }
      for (let j = 0; j < 6; j++) {
        const a = angle + j * 2.399963;
        const at = add(mix(root, top, 0.44 + j * 0.095), [Math.cos(a) * S * 0.022, 0, Math.sin(a) * S * 0.022]);
        const normal = [Math.cos(a) * 0.50, 0.9, Math.sin(a) * 0.50], radius = S * (0.047 - j * 0.0028);
        flower((i + j) % 4 ? 3 : 4, at, normal, radius, 4, { phase: a, cup: 0.08 });
      }
      bud(6, top, S * 0.010, H * 0.021);
    } else if (spec.kind === 'ferns') {
      for (let j = 0; j < 4; j++) {
        const a = angle + j * TAU / 4 + rng() * 0.22, reach = S * (0.22 + rng() * 0.05);
        const tip = add(root, [Math.cos(a) * reach, H * (0.45 + rng() * 0.32), Math.sin(a) * reach]);
        const middle = add(mix(root, tip, 0.55), [0, H * 0.15, 0]);
        stem(2, [root, middle, tip], S * 0.0038, S * 0.0015);
        for (let k = 0; k < 4; k++) for (const side of [-1, 1]) {
          const t = 0.17 + k * 0.18, at = add(mix(root, tip, t), [0, H * 0.15 * Math.sin(Math.PI * t), 0]);
          leaf((k + j) % 4 ? 0 : 1, at, a + side * 1.0, S * (0.082 - k * 0.010), H * 0.055, S * (0.036 - k * 0.004), { shape: 'oval', small: true, arch: H * 0.035 });
        }
        leaf(1, mix(root, tip, 0.86), a, S * 0.053, H * 0.08, S * 0.021, { shape: 'oval', small: true, arch: H * 0.02 });
      }
    } else if (spec.kind === 'kidneys') {
      for (let j = 0; j < 8; j++) {
        const a = angle + j * 2.399963, reach = S * (0.035 + rng() * 0.065);
        const at = add(root, [Math.cos(a) * reach, H * (0.28 + rng() * 0.40), Math.sin(a) * reach]);
        stem(2, [root, at], S * 0.0038, S * 0.0028);
        kidney(j % 4 ? 0 : 1, at, a, S * (0.13 + rng() * 0.045), S * (0.19 + rng() * 0.035), H * (0.025 + rng() * 0.055));
      }
      const young = add(root, [Math.cos(angle) * S * 0.025, H * 0.22, Math.sin(angle) * S * 0.025]);
      kidney(1, young, angle + 1.3, S * 0.075, S * 0.09, H * 0.15);
    } else if (dense) {
      const moss = spec.kind === 'moss', radius = S * (moss ? 0.085 : 0.105);
      bud(7, add(root, [0, H * 0.26, 0]), radius, H * 0.29, [0, 1, 0], { cushion: true, aspect: 1.08 + rng() * 0.20 });
      const blades = moss ? 19 : 22;
      for (let j = 0; j < blades; j++) {
        const a = angle + j * 2.399963, ring = j % 3, t = ring / 3;
        const at = add(root, [Math.cos(a) * radius * t * 0.62, H * (0.18 + (2 - ring) * 0.065), Math.sin(a) * radius * t * 0.62]);
        leaf(j % 4 ? 0 : 1, at, a, S * (moss ? 0.11 : 0.13) * (0.8 + rng() * 0.4), H * (0.29 + rng() * 0.27), S * (moss ? 0.026 : 0.035), { shape: 'needle', small: true, arch: H * 0.055 });
      }
      if (moss && (i % 2 === 0 || i === 3)) {
        const at = add(root, [Math.cos(angle) * S * 0.025, H * (0.76 + rng() * 0.17), Math.sin(angle) * S * 0.025]);
        stem(2, [root, at], S * 0.0025);
        flower(3, at, [0.10, 1, 0.15], S * 0.023, 5, { phase: angle });
        bud(5, at, S * 0.0045, S * 0.0024);
      } else if (!moss && i % 3 === 0) {
        for (const side of [-1, 1]) bud(1, add(root, [side * S * 0.018, H * 0.58, 0]), S * 0.007, H * 0.055);
      }
    } else {
      const daisies = spec.kind === 'daisies', sprays = spec.kind === 'sprays', lips = spec.kind === 'lips', stars = spec.kind === 'stars';
      const leaves = sprays ? 6 : daisies ? 7 : 9;
      stem(2, [root, crown], S * 0.005);
      for (let j = 0; j < leaves; j++) {
        const a = angle + j * 2.399963 + rng() * 0.18;
        const at = stars ? add(mix(root, crown, 0.18 + (j % 3) * 0.16), [Math.cos(angle) * S * (j % 3) * 0.018, 0, Math.sin(angle) * S * (j % 3) * 0.018]) : mix(root, crown, sprays ? 0.20 + Math.floor(j / 2) * 0.23 : 0.12 + (j % 3) * 0.12);
        leaf(j % 4 ? 0 : 1, at, a, S * (daisies ? 0.20 : sprays ? 0.15 : lips ? 0.145 : 0.13) * (0.85 + rng() * 0.28), H * (0.06 + rng() * 0.12), S * (daisies ? 0.046 : sprays ? 0.026 : lips ? 0.078 : 0.037), { shape: daisies ? 'strap' : sprays || stars ? 'lance' : 'spoon', arch: H * 0.055, roll: (rng() - 0.5) * 0.20 });
      }
      const blooms = sprays ? 5 : daisies ? 3 : spec.kind === 'stars' ? 4 : 3;
      const branch = add(crown, [Math.cos(angle) * S * 0.018, H * (sprays ? 0.28 : 0.17), Math.sin(angle) * S * 0.018]);
      stem(2, [crown, branch], S * 0.0037);
      for (let j = 0; j < blooms; j++) {
        const a = angle + j * TAU / blooms + rng() * 0.18;
        const reach = S * (sprays ? 0.095 : daisies ? 0.057 : 0.067);
        const at = add(branch, [Math.cos(a) * reach, H * (0.06 + rng() * 0.15), Math.sin(a) * reach]);
        stem(2, [branch, at], S * 0.0032, S * 0.0021);
        const normal = [Math.cos(a) * 0.20, 1, Math.sin(a) * 0.20];
        const radius = S * (daisies ? 0.097 : sprays ? 0.045 : lips ? 0.083 : 0.066) * (0.90 + rng() * 0.20);
        flower((i + j) % 4 ? 3 : 4, at, normal, radius, daisies ? 10 : 5, { star: spec.kind === 'stars', daisy: daisies, lip: lips, phase: a, cup: lips ? 0.21 : 0.12 });
        bud(5, add(at, mul(normal, radius * (lips ? 0.04 : 0.08))), radius * (daisies ? 0.24 : lips ? 0.11 : 0.13), radius * 0.07, normal);
        if (lips) bud(3, add(at, [radius * 0.17, radius * 0.07, radius * 0.18]), radius * 0.050, radius * 0.035);
      }
      if (i % 2 === 0) {
        const at = add(branch, [Math.cos(angle + 0.8) * S * 0.04, H * 0.11, Math.sin(angle + 0.8) * S * 0.04]);
        stem(2, [branch, at], S * 0.0022);
        bud(6, at, S * 0.009, H * 0.025);
      }
    }
  }
  fit(row, start);
  return { materials, textures: await maps(), bake: { rays: 32, strength: 0.23, far: Math.max(0.006, H * 0.22) } };
}
