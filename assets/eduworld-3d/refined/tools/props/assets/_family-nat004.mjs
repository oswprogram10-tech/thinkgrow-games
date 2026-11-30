// A shared, low-poly perennial family. Species colours, foliage silhouettes and inflorescence habits are kept
// distinct, while the two catalog forms share a seeded, reproducible construction recipe.
import { allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c) => [...c.map((v) => v / 255), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const TAU = Math.PI * 2;

const SPECIES = {
  '아스틸베': {
    key: 'astilbe-chinensis', leaves: 13, clumps: 2, stems: 4, mode: 'plume', height: 0.91,
    leafStyle: 'fern', leafWidth: 0.16, leafLength: 0.23, leafLift: 0.19, leafColor: mix(P.sage, P.mint, 0.34),
    bloom: mix(P.blush, P.lilac, 0.20), bloomAlt: mix(P.blush, P.white, 0.18), flowerSize: 0.038, layout: 0.45,
  },
  '비비추': {
    key: 'hosta-sieboldiana', leaves: 14, clumps: 1, stems: 3, mode: 'bell-raceme', height: 0.88,
    leafStyle: 'heart', leafWidth: 0.55, leafLength: 0.34, leafLift: 0.07, leafColor: mix(P.sage, P.mint, 0.42),
    bloom: mix(P.lilac, P.navy, 0.40), bloomAlt: mix(P.lilac, P.sky, 0.25), flowerSize: 0.042, layout: 0.0,
  },
  '붉은바위취·휴케라': {
    key: 'heuchera-sanguinea', leaves: 14, clumps: 1, stems: 5, mode: 'spray', height: 0.92,
    leafStyle: 'round', leafWidth: 0.40, leafLength: 0.25, leafLift: 0.12, leafColor: mix(P.clay, P.sage, 0.40),
    bloom: mix(P.blush, P.clay, 0.42), bloomAlt: mix(P.blush, P.peach, 0.38), flowerSize: 0.033, layout: 0.9,
  },
  '헬레보루스': {
    key: 'helleborus-orientalis', leaves: 12, clumps: 1, stems: 4, mode: 'hellebore', height: 0.82,
    leafStyle: 'lobed', leafWidth: 0.38, leafLength: 0.27, leafLift: 0.10, leafColor: mix(P.teal, P.sage, 0.34),
    bloom: mix(P.ivory, P.blush, 0.18), bloomAlt: mix(P.cream, P.white, 0.30), flowerSize: 0.092, layout: 0.3,
  },
  '프리뮬라': {
    key: 'primula-vulgaris', leaves: 11, clumps: 1, stems: 5, mode: 'open', height: 0.78,
    leafStyle: 'wrinkled', leafWidth: 0.34, leafLength: 0.25, leafLift: 0.10, leafColor: mix(P.sage, P.mint, 0.28),
    bloom: mix(P.blush, P.clay, 0.18), bloomAlt: mix(P.blush, P.peach, 0.25), flowerSize: 0.074, layout: 0.65,
  },
  '일본앵초': {
    key: 'primula-japonica', leaves: 12, clumps: 2, stems: 3, mode: 'whorled', height: 0.94,
    leafStyle: 'wrinkled', leafWidth: 0.37, leafLength: 0.29, leafLift: 0.15, leafColor: mix(P.sage, P.mint, 0.32),
    bloom: mix(P.blush, P.clay, 0.16), bloomAlt: mix(P.blush, P.peach, 0.24), flowerSize: 0.060, layout: 1.15,
  },
  '피빛쥐손이풀': {
    key: 'geranium-sanguineum', leaves: 13, clumps: 2, stems: 5, mode: 'open', height: 0.83,
    leafStyle: 'deep-lobed', leafWidth: 0.32, leafLength: 0.24, leafLift: 0.15, leafColor: mix(P.sage, P.teal, 0.20),
    bloom: mix(P.blush, P.clay, 0.20), bloomAlt: mix(P.blush, P.lilac, 0.20), flowerSize: 0.066, layout: 0.15,
  },
  '게라늄 마크로리줌': {
    key: 'geranium-macrorrhizum', leaves: 16, clumps: 3, stems: 5, mode: 'open', height: 0.79,
    leafStyle: 'deep-lobed', leafWidth: 0.35, leafLength: 0.25, leafLift: 0.11, leafColor: mix(P.sage, P.clay, 0.18),
    bloom: mix(P.blush, P.clay, 0.28), bloomAlt: mix(P.blush, P.peach, 0.24), flowerSize: 0.061, layout: 0.72,
  },
  '복숭아잎초롱꽃': {
    key: 'campanula-persicifolia', leaves: 13, clumps: 2, stems: 4, mode: 'bell-raceme', height: 0.92,
    leafStyle: 'lance', leafWidth: 0.17, leafLength: 0.28, leafLift: 0.18, leafColor: mix(P.sage, P.teal, 0.18),
    bloom: mix(P.lilac, P.navy, 0.40), bloomAlt: mix(P.lilac, P.sky, 0.16), flowerSize: 0.048, layout: 0.35,
  },
  '카르파티아초롱꽃': {
    key: 'campanula-carpatica', leaves: 13, clumps: 1, stems: 4, mode: 'bell', height: 0.79,
    leafStyle: 'round', leafWidth: 0.26, leafLength: 0.18, leafLift: 0.10, leafColor: mix(P.sage, P.mint, 0.24),
    bloom: mix(P.sky, P.navy, 0.22), bloomAlt: mix(P.lilac, P.sky, 0.18), flowerSize: 0.066, layout: 0.98,
  },
  '캄파눌라': {
    key: 'campanula-lactiflora', leaves: 15, clumps: 2, stems: 4, mode: 'star-spray', height: 0.94,
    leafStyle: 'lance', leafWidth: 0.22, leafLength: 0.28, leafLift: 0.18, leafColor: mix(P.sage, P.teal, 0.16),
    bloom: mix(P.lilac, P.navy, 0.28), bloomAlt: mix(P.lilac, P.sky, 0.20), flowerSize: 0.043, layout: 0.55,
  },
  '꼬리풀': {
    key: 'veronica-spicata', leaves: 13, clumps: 2, stems: 5, mode: 'spike', height: 0.93,
    leafStyle: 'narrow', leafWidth: 0.13, leafLength: 0.24, leafLift: 0.17, leafColor: mix(P.sage, P.mint, 0.27),
    bloom: mix(P.lilac, P.navy, 0.38), bloomAlt: mix(P.lilac, P.blush, 0.10), flowerSize: 0.032, layout: 0.12,
  },
};

const PROFILES = {
  fern:       [0, 0.22, 0.48, 0.35, 0, -0.35, -0.48, -0.22],
  heart:      [0, 0.35, 0.67, 0.47, 0, -0.47, -0.67, -0.35],
  round:      [0, 0.40, 0.63, 0.48, 0, -0.48, -0.63, -0.40],
  lobed:      [0, 0.34, 0.48, 0.32, 0, -0.32, -0.48, -0.34],
  wrinkled:   [0, 0.36, 0.58, 0.46, 0, -0.46, -0.58, -0.36],
  'deep-lobed':[0, 0.32, 0.50, 0.30, 0, -0.30, -0.50, -0.32],
  lance:      [0, 0.28, 0.40, 0.24, 0, -0.24, -0.40, -0.28],
  narrow:     [0, 0.22, 0.31, 0.19, 0, -0.19, -0.31, -0.22],
};

function randomFrom(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hex(c) { return '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); }
let sharedTextures;
async function textures() {
  if (sharedTextures) return sharedTextures;
  const vein = mix(P.sage, P.ivory, 0.40), fineVein = mix(P.mint, P.ivory, 0.46);
  const leaves = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(P.white)}"/><path d="M64 0 Q61 62 64 128 M64 24L31 8 M64 40L14 25 M64 58L8 46 M64 77L15 65 M64 96L28 82 M64 24L97 8 M64 40L114 25 M64 58L120 46 M64 77L113 65 M64 96L100 82" fill="none" stroke="${hex(vein)}" stroke-width="2.2" stroke-linecap="round"/><path d="M64 30L48 22 M64 50L40 39 M64 70L37 58 M64 88L45 78 M64 30L80 22 M64 50L88 39 M64 70L91 58 M64 88L83 78" fill="none" stroke="${hex(fineVein)}" stroke-width="1.2" stroke-linecap="round"/></svg>`;
  let petals = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${hex(P.white)}"/>`;
  for (let i = 0; i < 26; i++) {
    const x = (i * 47 + 19) % 128, y = (i * 71 + 11) % 128, r = i % 4 === 0 ? 2.0 : 1.15;
    petals += `<circle cx="${x}" cy="${y}" r="${r}" fill="${hex(i % 3 ? mix(P.blush, P.white, 0.55) : mix(P.butter, P.white, 0.48))}"/>`;
  }
  petals += '</svg>';
  sharedTextures = [await drawing(leaves, 128, 128), await drawing(petals, 128, 128)];
  return sharedTextures;
}

// Every family part is accumulated once per material: low vertex counts stay low even for generous clumps.
let geometry;
function emit(material, vertices, faces, normals, uvs) {
  const g = geometry[material], base = g.positions.length / 3;
  for (const p of vertices) g.positions.push(...p);
  for (const n of normals) g.normals.push(...n);
  for (const uv of uvs) g.uvs.push(...uv);
  for (const f of faces) g.indices.push(...f.map((i) => i + base));
}

function addTube(a, b, radius, material, bend = [0, 0, 0]) {
  const seg = 6, rings = 5, vertices = [], normals = [], uvs = [], faces = [];
  const axis = unit(sub(b, a)), ref = Math.abs(axis[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = unit(cross(axis, u));
  const taper = [0.68, 1, 0.83, 0.62, 0.38];
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), c = add(add(a, mul(sub(b, a), t)), mul(bend, Math.sin(Math.PI * t)));
    for (let i = 0; i <= seg; i++) {
      const angle = TAU * i / seg, radial = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
      vertices.push(add(c, mul(radial, radius * taper[j]))); normals.push(radial); uvs.push([i / seg, t]);
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < seg; i++) {
    const q = j * (seg + 1) + i, n = q + seg + 1;
    faces.push([q, n, n + 1], [q, n + 1, q + 1]);
  }
  emit(material, vertices, faces, normals, uvs);
}

function addLeaf(base, angle, length, width, style, lift, material, phase) {
  const horiz = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
  const axis = unit([horiz[0], lift, horiz[2]]), normal = unit(cross(axis, side));
  const profile = PROFILES[style], outline = [];
  const along = [0, 0.24, 0.52, 0.80, 1, 0.80, 0.52, 0.24];
  for (let i = 0; i < 8; i++) {
    const f = along[i], wave = style === 'deep-lobed' || style === 'lobed' ? (i % 2 ? 0.006 : -0.004) : 0;
    const ridge = Math.sin(Math.PI * f) * (0.020 + (style === 'wrinkled' ? 0.014 : 0));
    outline.push(add(add(add(base, mul(axis, length * f)), mul(side, length * width * profile[i])), add([0, ridge + wave, 0], mul(normal, phase * 0.002))));
  }
  const center = add(add(base, mul(axis, length * 0.53)), add([0, 0.029 + phase * 0.003, 0], mul(normal, 0.010)));
  const top = [center, ...outline], back = top.map((p) => add(p, mul(normal, -0.0015))), verts = [...top, ...back];
  const uvsTop = [[0.5, 0.5], ...outline.map((_, i) => [0.5 + Math.cos(i * TAU / 8) * 0.48, along[i]])];
  const uvs = [...uvsTop, ...uvsTop], normals = [...top.map(() => normal), ...back.map(() => mul(normal, -1))], faces = [];
  for (let i = 0; i < 8; i++) {
    let tri = [0, i + 1, (i + 1) % 8 + 1];
    const a = sub(top[tri[1]], top[tri[0]]), b = sub(top[tri[2]], top[tri[0]]);
    if (dot(cross(a, b), normal) < 0) tri = [tri[0], tri[2], tri[1]];
    faces.push(tri, tri.map((idx) => idx + 9).reverse());
  }
  emit(material, verts, faces, normals, uvs);
}

function frame(normal) {
  const n = unit(normal), seed = Math.abs(n[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
  const a = unit(cross(seed, n)), b = unit(cross(n, a));
  return [a, b, n];
}

function addRosette(center, radius, material, phase, normal = [0, 1, 0], petals = 5, pollen = true) {
  const [a, b, n] = frame(normal), ringCount = petals * 2, verts = [add(center, mul(n, radius * 0.05))], normals = [n], uvs = [[0.5, 0.5]], faces = [];
  for (let i = 0; i < ringCount; i++) {
    const angle = TAU * i / ringCount + phase, lobe = i % 2 === 0 ? 1 : 0.73;
    const r = radius * lobe, cu = Math.cos(angle), sv = Math.sin(angle);
    verts.push(add(add(center, add(mul(a, r * cu), mul(b, r * sv))), mul(n, i % 2 === 0 ? 0 : -radius * 0.045)));
    normals.push(n); uvs.push([0.5 + cu * 0.49, 0.5 + sv * 0.49]);
  }
  for (let i = 0; i < ringCount; i++) faces.push([0, i + 1, (i + 1) % ringCount + 1]);
  const front = verts.map((p) => add(p, mul(n, 0.001))), back = verts.map((p) => add(p, mul(n, -0.001)));
  const all = [...front, ...back], allN = [...normals, ...normals.map((v) => mul(v, -1))], allUv = [...uvs, ...uvs], allF = [];
  for (const face of faces) { allF.push(face, face.map((i) => i + verts.length).reverse()); }
  emit(material, all, allF, allN, allUv);
  if (pollen) {
    const disk = [add(center, mul(n, radius * 0.075))], diskN = [n], diskUv = [[0.5, 0.5]], diskF = [], r = radius * 0.20;
    for (let i = 0; i < 6; i++) {
      const angle = TAU * i / 6;
      disk.push(add(add(center, mul(n, radius * 0.075)), add(mul(a, Math.cos(angle) * r), mul(b, Math.sin(angle) * r))));
      diskN.push(n); diskUv.push([0.5 + Math.cos(angle) * 0.5, 0.5 + Math.sin(angle) * 0.5]);
    }
    for (let i = 0; i < 6; i++) diskF.push([0, i + 1, (i + 1) % 6 + 1]);
    emit(4, disk, diskF, diskN, diskUv);
  }
}

function addBell(anchor, radius, length, material, direction = [0, -1, 0]) {
  const [a, b, axis] = frame(direction), seg = 6, ringSpec = [[0, 0.18], [0.42, 0.44], [0.78, 0.82], [1, 1]], vertices = [], normals = [], uvs = [], faces = [];
  for (let j = 0; j < ringSpec.length; j++) {
    const [t, scale] = ringSpec[j], c = add(anchor, mul(axis, length * t));
    for (let i = 0; i <= seg; i++) {
      const angle = TAU * i / seg, radial = add(mul(a, Math.cos(angle)), mul(b, Math.sin(angle)));
      vertices.push(add(c, mul(radial, radius * scale)));
      normals.push(unit(add(radial, mul(axis, -0.25)))); uvs.push([i / seg, t]);
    }
  }
  for (let j = 0; j < ringSpec.length - 1; j++) for (let i = 0; i < seg; i++) {
    const q = j * (seg + 1) + i, n = q + seg + 1;
    faces.push([q, q + 1, n + 1], [q, n + 1, n]);
  }
  emit(material, vertices, faces, normals, uvs);
}

function addBud(center, radius, material, elongation = 1.2) {
  const vertices = [add(center, [radius, 0, 0]), add(center, [-radius, 0, 0]), add(center, [0, radius * elongation, 0]), add(center, [0, -radius * elongation, 0]), add(center, [0, 0, radius]), add(center, [0, 0, -radius])];
  const normals = vertices.map((p) => unit(sub(p, center))), uvs = [[1, 0.5], [0, 0.5], [0.5, 1], [0.5, 0], [0.5, 0.5], [0.5, 0.5]], faces = [];
  for (const [pole, ring] of [[2, [0, 4, 1, 5]], [3, [0, 5, 1, 4]]]) {
    for (let i = 0; i < 4; i++) {
      let tri = [pole, ring[i], ring[(i + 1) % 4]];
      const e1 = sub(vertices[tri[1]], vertices[tri[0]]), e2 = sub(vertices[tri[2]], vertices[tri[0]]);
      const outward = unit(add(add(normals[tri[0]], normals[tri[1]]), normals[tri[2]]));
      if (dot(cross(e1, e2), outward) < 0) tri = [tri[0], tri[2], tri[1]];
      faces.push(tri);
    }
  }
  emit(material, vertices, faces, normals, uvs);
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function fitToCatalog({ w, d, h }) {
  const parts = allParts(), box = bounds(parts.flatMap((p) => p.positions));
  const spans = [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]];
  const scale = [w / spans[0], h / spans[1], d / spans[2]], center = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map((k) => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
        part.normals[i + k] = n[k];
      }
    }
    part.box = bounds(part.positions);
  }
}

function makeMaterials(species) {
  const leafPrimary = mix(species.leafColor, P.teal, 0.18);
  const leafAlt = mix(leafPrimary, P.mint, 0.14), bloomAlt = species.bloomAlt;
  const stem = mix(P.teal, species.leafColor, 0.43);
  return [
    { name: `${species.key} · foliage`, texture: 0, color: tint(leafPrimary) },
    { name: `${species.key} · young foliage`, texture: 0, color: tint(leafAlt) },
    { name: `${species.key} · flowers`, texture: 1, color: tint(species.bloom) },
    { name: `${species.key} · flower variation`, texture: 1, color: tint(bloomAlt) },
    { name: 'Soft golden pollen', color: tint(mix(P.butter, P.cream, 0.15)) },
    { name: `${species.key} · green stems`, color: tint(stem) },
  ];
}

export default async function make(row) {
  const speciesName = row.name.split(' · ')[0], species = SPECIES[speciesName];
  if (!species) throw new Error(`Unknown perennial in ${row.name}`);
  const wide = /-002(?:-v1)?$/.test(row.short) || /넓게 퍼진/.test(row.name), rand = randomFrom(`${species.key}|${row.short}|${row.name}`);
  const range = (a, b) => a + rand() * (b - a), pick = (a) => a[Math.floor(rand() * a.length)];
  geometry = Array.from({ length: 6 }, () => ({ positions: [], normals: [], uvs: [], indices: [] }));
  const materials = makeMaterials(species), clusterCount = Math.min(4, species.clumps + (wide ? 1 : 0)), spread = wide ? 0.23 : 0.115;
  const centers = [];
  for (let i = 0; i < clusterCount; i++) {
    const angle = species.layout + TAU * i / clusterCount + (wide ? (i % 2 ? 0.13 : -0.09) : 0);
    const r = i === 0 && !wide ? 0.015 : spread * (wide ? (i === 1 ? 1.15 : 0.80) : 0.72);
    centers.push([Math.cos(angle) * r + (wide && i > 0 ? 0.035 : 0), 0, Math.sin(angle) * r]);
  }

  const leafTotal = species.leaves + (wide ? Math.ceil(species.leaves * 0.22) : 0);
  for (let i = 0; i < leafTotal; i++) {
    const center = centers[i % centers.length], angle = (i * 2.399963 + species.layout) + range(-0.22, 0.22);
    const base = [center[0] + range(-0.045, 0.045), range(0.045, 0.13), center[2] + range(-0.045, 0.045)];
    const length = species.leafLength * range(0.79, 1.18) * (wide ? range(0.92, 1.12) : 1);
    const width = species.leafWidth * range(0.88, 1.12), lift = species.leafLift + range(-0.19, 0.14);
    addLeaf(base, angle, length, width, species.leafStyle, lift, rand() < 0.24 ? 1 : 0, range(-1, 1));
  }

  const stemCount = species.stems + (wide ? 1 : 0), rootY = 0.105;
  for (let i = 0; i < stemCount; i++) {
    const rootCenter = centers[(i * 3 + Math.floor(rand() * centers.length)) % centers.length];
    const root = [rootCenter[0] + range(-0.035, 0.035), rootY, rootCenter[2] + range(-0.035, 0.035)];
    const topY = Math.min(0.985, species.height + range(-0.07, 0.045));
    const tip = [root[0] + range(-0.105, 0.105) + (wide && i % 2 ? 0.055 : 0), topY, root[2] + range(-0.105, 0.105)];
    const stemRadius = species.mode === 'plume' ? 0.0065 : 0.0055;
    addTube(root, tip, stemRadius, 5, [range(-0.018, 0.018), 0, range(-0.018, 0.018)]);
    const bloomMat = rand() < 0.31 ? 3 : 2, phase = range(0, TAU);

    if (species.mode === 'plume') {
      const florets = 16 + (wide ? 2 : 0);
      for (let j = 0; j < florets; j++) {
        const t = 0.65 + 0.33 * j / (florets - 1), a = j * 2.399963 + phase;
        const rad = (0.014 + 0.078 * (1 - t)) * range(0.78, 1.18);
        const p = [root[0] * (1 - t) + tip[0] * t + Math.cos(a) * rad, root[1] * (1 - t) + tip[1] * t, root[2] * (1 - t) + tip[2] * t + Math.sin(a) * rad];
        addBud(p, species.flowerSize * range(0.48, 0.74), j % 4 === 0 ? 3 : bloomMat, 1.7);
      }
    } else if (species.mode === 'spike') {
      const florets = 17 + (wide ? 2 : 0);
      for (let j = 0; j < florets; j++) {
        const t = 0.64 + 0.34 * j / (florets - 1), a = j * 2.399963 + phase;
        const rad = (0.008 + 0.028 * (1 - t)) * range(0.82, 1.14);
        const p = [root[0] * (1 - t) + tip[0] * t + Math.cos(a) * rad, root[1] * (1 - t) + tip[1] * t, root[2] * (1 - t) + tip[2] * t + Math.sin(a) * rad];
        addBud(p, species.flowerSize * range(0.46, 0.70), j % 5 === 0 ? 3 : bloomMat, 1.4);
      }
    } else if (species.mode === 'whorled') {
      for (let tier = 0; tier < 3; tier++) {
        const t = 0.60 + tier * 0.125, c = add(root, mul(sub(tip, root), t)), around = tier === 1 ? 3 : 2;
        for (let j = 0; j < around; j++) {
          const a = phase + j * TAU / around + tier * 0.58, reach = 0.042 + range(0, 0.018);
          const flowerAt = [c[0] + Math.cos(a) * reach, c[1] + range(-0.008, 0.012), c[2] + Math.sin(a) * reach];
          addTube(c, flowerAt, 0.0026, 5);
          addRosette(flowerAt, species.flowerSize * range(0.88, 1.12), bloomMat, phase + j, [0.10 * Math.cos(a), 0.88, 0.10 * Math.sin(a)], 5, true);
        }
      }
    } else if (species.mode === 'bell-raceme' || species.mode === 'bell') {
      const flowerCount = species.mode === 'bell-raceme'
        ? (species.key === 'campanula-persicifolia' ? 4 + (wide ? 1 : 0) : 5 + (wide ? 1 : 0))
        : 3 + (wide ? 1 : 0);
      for (let j = 0; j < flowerCount; j++) {
        const t = species.mode === 'bell-raceme' ? 0.56 + j * 0.075 : 0.68 + j * 0.075;
        const a = phase + j * 2.35, c = add(root, mul(sub(tip, root), t));
        const p = [c[0] + Math.cos(a) * 0.048, c[1] + 0.015, c[2] + Math.sin(a) * 0.048];
        addTube(c, p, 0.0028, 5);
        addBell(p, species.flowerSize * range(0.75, 1.04), species.flowerSize * range(1.45, 1.95), j % 3 === 0 ? 3 : bloomMat, unit([Math.cos(a) * 0.18, -1, Math.sin(a) * 0.18]));
      }
    } else if (species.mode === 'spray' || species.mode === 'star-spray') {
      const branches = 4;
      for (let j = 0; j < branches; j++) {
        const t = 0.56 + j * (species.mode === 'spray' ? 0.075 : 0.065), a = phase + j * 2.399963;
        const c = add(root, mul(sub(tip, root), t)), q = [c[0] + Math.cos(a) * 0.082, c[1] + range(0.015, 0.055), c[2] + Math.sin(a) * 0.082];
        addTube(c, q, 0.0029, 5);
        if (species.mode === 'spray') {
          addBell(q, species.flowerSize * 0.72, species.flowerSize * 1.4, j % 2 ? 3 : bloomMat, unit([Math.cos(a) * 0.18, -1, Math.sin(a) * 0.18]));
          if (j % 2 === 0) addBell(add(c, mul(sub(q, c), 0.68)), species.flowerSize * 0.55, species.flowerSize, bloomMat, [0, -1, 0]);
        } else {
          addRosette(q, species.flowerSize * range(0.84, 1.1), j % 3 === 0 ? 3 : bloomMat, phase + j, [0.08 * Math.cos(a), 0.88, 0.08 * Math.sin(a)], 5, false);
          if (j % 2 === 0) {
            const q2 = [q[0] + Math.cos(a + 1.7) * 0.035, q[1] - 0.035, q[2] + Math.sin(a + 1.7) * 0.035];
            addRosette(q2, species.flowerSize * 0.78, bloomMat, phase + j + 0.6, [0, 1, 0], 5, false);
          }
        }
      }
    } else {
      const count = species.mode === 'hellebore' ? 1 + (wide && i % 2 === 0 ? 1 : 0) : (i % 3 === 0 ? 2 : 1);
      for (let j = 0; j < count; j++) {
        const c = [tip[0] + range(-0.055, 0.055), tip[1] - j * 0.055, tip[2] + range(-0.055, 0.055)];
        if (species.mode === 'hellebore') {
          addRosette(c, species.flowerSize * range(0.87, 1.08), bloomMat, phase + j, [0.16, -0.68, 0.72], 5, true);
        } else {
          addRosette(c, species.flowerSize * range(0.88, 1.12), bloomMat, phase + j, [0.06, 0.96, 0.04], species.mode === 'open' ? 5 : 6, true);
        }
      }
    }
  }

  // The small warm centres are most visible on the broad, open flowers; add a few vein-coloured young leaf tips.
  // Final normalization is an affine fit, so every catalog size is exact and the lowest vertex rests on y = 0.
  for (const [i, g] of geometry.entries()) {
    if (!g.positions.length) continue;
    const part = { material: i, ...g, box: bounds(g.positions) };
    allParts().push(part);
  }
  fitToCatalog(row);
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${species.key} exceeds the family point budget: ${points}`);
  return { materials, textures: await textures(), bake: { far: row.h * 0.045, strength: 0.30 } };
}
