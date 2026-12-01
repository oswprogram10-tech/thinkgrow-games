// Bulbs and tubers: 19 forms of ten species. Shared opaque maps and matte palette-derived colours.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { TAU, add, mul, mix, unit, random, tube, ribbon, bud, petal, leaf, heart, frame, fit } from './_family-nat042-geometry.mjs';

const tint = (key, factors) => PALETTE[key].map((v, k) => Math.min(255, v * factors[k]));
const rgba = rgb => [...rgb.map(v => v / 255), 1];
const SPECIES = [
  { key: 'zephyranthes-candida', name: '흰꽃나도샤프란', habit: 'rainlily', flower: PALETTE.white, green: [0.40, 0.70, 0.31], leaves: 15, width: 0.033, reach: 0.46, rise: 0.48 },
  { key: 'amaryllis-belladonna', name: '아마릴리스', habit: 'amaryllis', flower: tint('blush', [1.00, 0.53, 0.72]), green: [0.45, 0.72, 0.32], leaves: 11, width: 0.075, reach: 0.52, rise: 0.39 },
  { key: 'hippeastrum-hybrids', name: '히페아스트룸', habit: 'hippeastrum', flower: tint('blush', [0.98, 0.48, 0.70]), green: [0.35, 0.65, 0.31], leaves: 9, width: 0.12, reach: 0.48, rise: 0.46 },
  { key: 'nerine-bowdenii', name: '네리네', habit: 'nerine', flower: tint('blush', [1.00, 0.53, 0.86]), green: [0.42, 0.73, 0.34], leaves: 11, width: 0.052, reach: 0.50, rise: 0.42 },
  { key: 'colchicum-autumnale', name: '콜키쿰', habit: 'colchicum', flower: tint('lilac', [0.78, 0.52, 0.95]), green: [0.44, 0.69, 0.30], leaves: 3, width: 0.08, reach: 0.22, rise: 0.12 },
  { key: 'cyclamen-coum', name: '시클라멘', habit: 'cyclamen', flower: tint('blush', [0.94, 0.39, 0.80]), green: [0.34, 0.59, 0.32] },
  { key: 'leucojum-aestivum', name: '여름눈꽃', habit: 'snowflake', flower: PALETTE.white, green: [0.39, 0.69, 0.28], leaves: 12, width: 0.071, reach: 0.52, rise: 0.47 },
  { key: 'ixia-maculata', name: '익시아', habit: 'ixia', flower: tint('peach', [1.00, 0.76, 0.64]), green: [0.49, 0.73, 0.28], leaves: 10, width: 0.061, reach: 0.52, rise: 0.46 },
  { key: 'sparaxis-tricolor', name: '스파락시스', habit: 'sparaxis', flower: tint('peach', [1.00, 0.72, 0.64]), green: [0.38, 0.68, 0.30], leaves: 10, width: 0.083, reach: 0.49, rise: 0.41 },
  { key: 'tigridia-pavonia', name: '타이거플라워', habit: 'tigridia', flower: tint('butter', [1.04, 0.93, 0.55]), green: [0.42, 0.70, 0.27], leaves: 9, width: 0.090, reach: 0.50, rise: 0.56 }
];

// The same four tiny maps are embedded byte-for-byte across all models.
let mapPromise;
function maps() {
  mapPromise ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - 0.5) * 55, 2));
      const parallel = Math.pow(Math.max(0, Math.cos(u * TAU * 11)), 15);
      const fine = Math.sin(u * 27 + v * 17) * 2;
      const shade = 229 + midrib * 19 + parallel * 4 + fine - 8 * (1 - v);
      return [shade, shade, shade];
    }, { png: true }),
    texture(128, (u, v) => {
      const veins = Math.pow(Math.max(0, Math.cos((u - 0.5) * 41 + v * 2)), 14);
      const shade = 242 + 9 * v - veins * 4 - 7 * (1 - v) ** 3;
      return [shade, shade, shade];
    }, { png: true }),
    texture(256, (u, v) => {
      // Atlas: golden eyes; freckled golden throats; green bell tips; cyclamen hearts.
      const quadrant = (u >= 0.5 ? 1 : 0) + (v >= 0.5 ? 2 : 0);
      const x = u * 2 % 1, y = v * 2 % 1;
      let color;
      if (quadrant === 0) {
        color = y < 0.13 ? tint('butter', [0.98, 0.86, 0.32]) : y < 0.30 ? tint('clay', [0.50, 0.32, 0.38]) : PALETTE.white;
      } else if (quadrant === 1) {
        const dx = x * 6 % 1 - 0.5, dy = y * 8 % 1 - 0.5;
        const dotted = dx * dx + dy * dy < 0.027 && y > 0.08 && y < 0.53 && Math.sin(Math.floor(x * 6) * 7 + Math.floor(y * 8) * 13) > -0.5;
        color = dotted ? tint('clay', [0.51, 0.29, 0.39]) : y < 0.48 ? tint('butter', [1.02, 0.97, 0.74]) : PALETTE.white;
      } else if (quadrant === 2) {
        color = Math.abs(x - 0.5) < 0.20 && y > 0.78 ? tint('sage', [0.43, 0.70, 0.25]) : PALETTE.white;
      } else {
        color = y < 0.23 ? tint('blush', [0.75, 0.25, 0.61]) : PALETTE.white;
      }
      return color.map(c => c * (0.98 + 0.02 * y));
    }, { png: true }),
    texture(128, (u, v) => {
      const x = Math.abs(u - 0.5), vein = Math.pow(Math.max(0, Math.cos((v * 5 + x * 3.8) * TAU)), 20);
      const marbled = x > 0.22 && x < 0.35 && v > 0.12 && v < 0.87;
      const base = marbled ? tint('sage', [0.66, 0.78, 0.54]) : tint('sage', [0.32, 0.58, 0.30]);
      return base.map(c => c * (0.96 + vein * 0.16));
    }, { png: true })
  ]);
  return mapPromise;
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key));
  if (!spec || !row.name.includes(spec.name)) throw Error(`Unknown nat042 species: ${row.name}`);
  const spread = /넓게|비대칭/.test(row.name) || row.short.includes('-002-');
  const rng = random(`${spec.key}:${row.short}:${spread ? 'spreading' : 'flowering'}`);
  const start = allParts().length, turn = rng() * TAU;
  const green = tint('sage', spec.green);
  const materials = [
    { name: `${spec.habit} green leaf veins`, texture: 0, color: rgba(green) },
    { name: 'Young green blades', texture: 0, color: rgba(green.map((v, k) => v * [1.11, 1.08, 0.95][k])) },
    { name: 'Living curved stem', texture: 0, color: rgba(mix(green, tint('sage', [0.5, 0.75, 0.33]), 0.3)) },
    { name: `${spec.habit} clear petal colour`, texture: 1, color: rgba(spec.flower) },
    { name: 'Petal tonal variation', texture: 1, color: rgba(spec.flower.map((v, k) => v * [0.96, 0.85, 0.94][k])) },
    { name: 'Golden pollen', color: rgba(tint('butter', [1.02, 0.88, 0.34])) },
    { name: 'Golden eye and dark basal ring', texture: 2, color: rgba(spec.flower) },
    { name: 'Tiger flower spotted throat', texture: 2, color: rgba(spec.flower) },
    { name: 'Snowflake green-tipped white bells', texture: 2 },
    { name: 'Cyclamen patterned green heart leaves', texture: 3 },
    { name: 'Cyclamen deep carmine mouth', texture: 2, color: rgba(spec.flower) }
  ];
  function locations(count, radius, y = 0) {
    return Array.from({ length: count }, (_, i) => {
      const angle = turn + i * TAU / count + (rng() - 0.5) * 0.5;
      const r = radius * (0.68 + rng() * 0.4) * (spread && i === 0 ? 1.5 : 1);
      return [Math.cos(angle) * r + (spread ? 0.035 * i : 0), y, Math.sin(angle) * r];
    });
  }
  function stem(base, top, radius = 0.008, material = 2) {
    const bend = add(mix(base, top, 0.52), [0.018 * Math.sin(turn), 0, -0.018]);
    return tube(material, [base, bend, top], radius, radius * 0.69);
  }
  function basal() {
    for (const [i, base] of locations(spec.leaves + (spread ? 1 : 0), 0.075, 0.013).entries()) {
      const a = turn + i * 2.399963 + rng() * 0.25;
      leaf(base, a, spec.reach * (0.72 + rng() * 0.32), spec.rise * (0.72 + rng() * 0.35), spec.width * (0.85 + rng() * 0.3), i % 4 === 0 ? 1 : 0);
    }
  }
  function pollen(center, normal, radius, count = 3) {
    const [u, v, n] = frame(normal);
    bud(5, add(center, mul(n, 0.008)), [radius * 0.18, radius * 0.10, radius * 0.18], 6);
    for (let j = 0; j < count; j++) {
      const a = j / count * TAU + 0.3;
      const root = add(center, add(mul(u, Math.cos(a) * radius * 0.12), mul(v, Math.sin(a) * radius * 0.12)));
      const end = add(root, add(mul(n, radius * 0.48), mul(v, radius * 0.16)));
      tube(5, [root, end], radius * 0.012, radius * 0.009, 3);
      bud(5, end, [radius * 0.082, radius * 0.053, radius * 0.043], 4);
    }
  }
  function flower(center, normal, radius, options = {}) {
    const { petals = 6, width = 0.70, material = 3, lift = 0.02, curl = -0.01, steps = 5, atlas, stamens = 3, pollenLift = 0 } = options;
    const phase = rng() * 0.3;
    for (let j = 0; j < petals; j++) petal(j % 3 === 0 && material === 3 ? 4 : material, center, normal, j / petals * TAU + phase, radius * (j % 2 ? 0.94 : 1), radius * width, { lift, curl, steps, atlas, profile: 0.52 });
    pollen(add(center, mul(unit(normal), pollenLift)), normal, radius, stamens);
  }

  if (spec.habit === 'rainlily') {
    basal();
    for (const [i, base] of locations(spread ? 5 : 4, spread ? 0.23 : 0.18).entries()) {
      const top = add(base, [0.02 * Math.sin(i), 0.64 + rng() * 0.23, 0.02]);
      stem(base, top, 0.006);
      flower(top, [Math.cos(turn + i) * 0.22, 0.94, 0.32], 0.145 + rng() * 0.025, { width: 0.70, lift: 0.040, curl: -0.012, stamens: 4 });
    }
  } else if (spec.habit === 'amaryllis' || spec.habit === 'hippeastrum') {
    basal();
    const broad = spec.habit === 'hippeastrum';
    for (const [i, base] of locations(2, 0.14).entries()) {
      const crown = [i ? 0.20 : -0.16, 0.70 + i * 0.17, base[2] * 0.6 - 0.015];
      stem(base, crown, broad ? 0.015 : 0.011);
      const count = i ? 1 : 2;
      for (let j = 0; j < count; j++) {
        const n = unit([i ? 0.36 : j ? 0.48 : -0.72, 0.64, 0.73 + rng() * 0.15]);
        const throat = add(add(crown, mul(n, 0.13)), [0, j * 0.13, j ? -0.07 : 0]);
        tube(2, [crown, throat], broad ? 0.019 : 0.013, 0.024, 6);
        flower(throat, n, broad ? 0.19 : 0.17, { width: broad ? 0.76 : 0.65, lift: 0.072, curl: -0.02, steps: 5 });
      }
      leaf(add(crown, [0, -0.015, 0]), turn + i, 0.10, 0.035, 0.026, 1, { steps: 3 });
    }
  } else if (spec.habit === 'nerine') {
    basal();
    for (const [i, base] of locations(2, 0.16).entries()) {
      const crown = add(base, [i ? 0.045 : -0.015, 0.69 + i * 0.14, 0]);
      stem(base, crown, 0.009);
      for (let j = 0; j < 3; j++) {
        const a = turn + i * 0.7 + j * TAU / 3;
        const n = unit([Math.cos(a) * 0.56, 0.78, 0.30 + Math.sin(a) * 0.4]);
        const top = add(crown, [Math.cos(a) * 0.12, 0.055 + j * 0.015, Math.sin(a) * 0.11]);
        tube(2, [crown, top], 0.004, 0.0028, 4);
        for (let p = 0; p < 6; p++) petal(p % 3 === 0 ? 4 : 3, top, n, p / 6 * TAU, 0.135, 0.038, { steps: 5, profile: 0.8, curl: 0.035, lift: -0.025, wave: 0.006 });
        pollen(top, n, 0.13, 3);
      }
    }
  } else if (spec.habit === 'colchicum') {
    basal();
    for (const [i, base] of locations(spread ? 5 : 4, 0.22).entries()) {
      const throat = add(base, [0.02 * Math.cos(i), 0.23 + rng() * 0.10, 0.01]);
      stem(base, throat, 0.009);
      flower(throat, [0.20 * Math.sin(i), 0.97, i === 0 ? 0.35 : 0.14], 0.18, { width: 0.76, lift: 0.16 + (i % 2) * 0.03, curl: 0.014, steps: 5, pollenLift: 0.08 });
    }
  } else if (spec.habit === 'cyclamen') {
    for (const [i, base] of locations(9, 0.105, 0.015).entries()) {
      const a = turn + i * 2.39996, d = [Math.cos(a), 0, Math.sin(a)];
      const root = add(base, mul(d, 0.025));
      stem(base, add(root, [0, 0.08, 0]), 0.004);
      heart(9, add(root, add(mul(d, 0.08), [0, 0.08 + (i % 3) * 0.01, 0])), a, 0.13, 0.23);
    }
    for (const [i, base] of locations(spread ? 6 : 5, 0.15).entries()) {
      const top = add(base, [0.02 * Math.sin(i), 0.42 + rng() * 0.17, 0]);
      const mouth = add(top, [0.025, -0.046, 0.012]);
      tube(2, [base, mix(base, top, 0.62), top, mouth], 0.006, 0.0038);
      bud(4, mouth, [0.028, 0.037, 0.028], 6);
      for (let p = 0; p < 5; p++) {
        const a = turn + p / 5 * TAU + i * 0.4;
        const radial = [Math.cos(a), 0, Math.sin(a)], side = [-radial[2], 0, radial[0]];
        const length = 0.32 * (0.91 + 0.09 * Math.cos(a));
        ribbon(10, t => add(mouth, add(add(mul(radial, 0.036 * Math.sin(Math.PI * 0.84 * t) + 0.018 * t), mul(side, 0.026 * t * t)), [0, length * t - 0.018 * Math.sin(Math.PI * t), 0])), side, radial, 0.087, { steps: 6, profile: 0.48, cup: 0.008, atlas: [0.5, 0.5, 0.5, 0.5] });
      }
    }
  } else if (spec.habit === 'snowflake') {
    basal();
    for (const [i, base] of locations(3, spread ? 0.22 : 0.15).entries()) {
      const crown = add(base, [0.02, 0.72 + 0.075 * i, 0]);
      stem(base, crown, 0.009);
      for (let j = 0; j < 2; j++) {
        const a = turn + i * 1.5 + j * 2.6;
        const neck = add(crown, [Math.cos(a) * 0.09, 0.04, Math.sin(a) * 0.09]);
        const bell = add(neck, [Math.cos(a) * 0.025, -0.055, Math.sin(a) * 0.025]);
        tube(2, [crown, neck, bell], 0.004, 0.003, 4);
        for (let p = 0; p < 6; p++) petal(8, bell, [0, -1, 0], p / 6 * TAU, 0.105, 0.10, { steps: 5, lift: 0.17, curl: 0.015, profile: 0.48, atlas: [0, 0.5, 0.5, 0.5] });
        bud(5, add(bell, [0, -0.093, 0]), [0.018, 0.029, 0.018], 5);
      }
    }
  } else if (spec.habit === 'ixia' || spec.habit === 'sparaxis') {
    basal();
    const spike = spec.habit === 'ixia';
    for (const [i, base] of locations(3, spread ? 0.24 : 0.18).entries()) {
      const top = add(base, [Math.cos(turn + i) * 0.045, 0.79 + rng() * 0.15, 0]);
      stem(base, top, spike ? 0.006 : 0.009);
      const count = spike ? 2 : i ? 1 : 2;
      for (let j = 0; j < count; j++) {
        const n = unit([0.35 * Math.cos(turn + i * 2), spike ? 0.58 : 0.86, 0.70]);
        const throat = add(mix(base, top, 1 - j * 0.21), [j ? 0.055 : -0.015, 0, 0.045]);
        tube(2, [mix(base, top, 1 - j * 0.21), throat], 0.004, 0.003, 4);
        flower(throat, n, spike ? 0.125 : 0.175, { material: 6, width: spike ? 0.65 : 0.83, lift: 0.032, atlas: [0, 0, 0.5, 0.5], stamens: 1 });
      }
      const tip = add(top, [0, 0.09, -0.015]);
      tube(2, [top, tip], 0.003, 0.002, 4);
      bud(4, tip, [0.021, 0.042, 0.021], 5);
    }
  } else if (spec.habit === 'tigridia') {
    basal();
    for (const [i, base] of locations(3, 0.18).entries()) {
      const top = add(base, [0.03 * Math.cos(i + turn), 0.69 + i * 0.09, 0.015]);
      stem(base, top, 0.010);
      const n = unit([0.35 * Math.cos(i + turn), 0.70, 0.64]);
      for (let j = 0; j < 3; j++) {
        const a = j / 3 * TAU + 0.5;
        petal(7, top, n, a, 0.225, 0.225, { steps: 5, lift: 0.045, curl: 0.025, profile: 0.48, atlas: [0.5, 0, 0.5, 0.5] });
        petal(7, add(top, mul(n, 0.004)), n, a + Math.PI / 3, 0.115, 0.135, { steps: 4, lift: 0.01, profile: 0.5, atlas: [0.5, 0, 0.5, 0.5] });
      }
      pollen(top, n, 0.21, 3);
      leaf(mix(base, top, 0.6), turn + i, 0.16, 0.08, 0.048, 1, { steps: 3 });
    }
  }
  fit(row, start);
  return { materials, textures: await maps(), bake: { strength: 0.24, far: Math.min(row.w, row.d, row.h) * 0.22, rays: 32 } };
}
