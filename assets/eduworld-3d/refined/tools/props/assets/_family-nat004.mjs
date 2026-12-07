// A shared, low-poly perennial family. Species colours, foliage silhouettes and inflorescence habits are kept
// distinct, while the two catalog forms share a seeded, reproducible construction recipe.
import { allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
// glTF factors are linear. Passing sRGB/255 here made every flower and leaf look ghostly.
const tint = (c) => [...c.map((v) => {
  const s = Math.max(0, Math.min(1, v / 255));
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
// Botanicals use shaded, more chromatic versions of the house palette, never unrelated RGB swatches.
function natural(c, saturation = 2.5, shade = 0.75) {
  const luma = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  return c.map((v) => Math.max(0, Math.min(255, (luma + (v - luma) * saturation) * shade)));
}
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const TAU = Math.PI * 2;

const SPECIES = {
  '아스틸베': {
    key: 'astilbe-chinensis', leaves: 8, clumps: 2, stems: 4, mode: 'plume', height: 0.91,
    leafStyle: 'fern', leafWidth: 0.45, leafLength: 0.29, leafLift: 0.40, leafColor: natural(mix(P.sage, P.teal, 0.15), 2.8, 0.76),
    bloom: natural(mix(P.blush, P.lilac, 0.20), 2.8, 0.86), bloomAlt: natural(P.blush, 2.3, 0.93), flowerSize: 0.040, layout: 0.45,
  },
  '비비추': {
    key: 'hosta-sieboldiana', leaves: 17, clumps: 1, stems: 3, mode: 'bell-raceme', height: 0.88,
    leafStyle: 'heart', leafWidth: 0.96, leafLength: 0.36, leafLift: 0.58, leafColor: natural(mix(P.sage, P.mint, 0.20), 2.9, 0.70),
    bloom: natural(mix(P.lilac, P.navy, 0.28), 2.4, 0.93), bloomAlt: natural(P.lilac, 2.3, 0.90), flowerSize: 0.052, layout: 0.0,
  },
  '붉은바위취·휴케라': {
    key: 'heuchera-sanguinea', leaves: 14, clumps: 1, stems: 5, mode: 'spray', height: 0.92,
    leafStyle: 'round', leafWidth: 1.02, leafLength: 0.29, leafLift: 0.55, leafColor: natural(mix(mix(P.blush, P.lilac, 0.30), P.clay, 0.12), 4.0, 0.49),
    bloom: natural(mix(P.blush, P.clay, 0.18), 3.4, 0.87), bloomAlt: natural(P.blush, 3.0, 0.96), flowerSize: 0.041, layout: 0.9,
  },
  '헬레보루스': {
    key: 'helleborus-orientalis', leaves: 7, clumps: 1, stems: 4, mode: 'hellebore', height: 0.70,
    leafStyle: 'palmate', leafWidth: 0.65, leafLength: 0.26, leafLift: 0.60, leafColor: natural(mix(P.sage, P.teal, 0.12), 3.0, 0.71),
    bloom: mix(P.cream, P.blush, 0.22), bloomAlt: mix(P.ivory, P.blush, 0.10), flowerSize: 0.155, layout: 0.3,
  },
  '프리뮬라': {
    key: 'primula-vulgaris', leaves: 11, clumps: 1, stems: 5, mode: 'open', height: 0.78,
    leafStyle: 'wrinkled', leafWidth: 0.66, leafLength: 0.28, leafLift: 0.40, leafColor: natural(P.sage, 3.0, 0.78),
    bloom: natural(P.blush, 3.3, 0.96), bloomAlt: natural(mix(P.blush, P.lilac, 0.15), 3.0, 0.94), flowerSize: 0.135, layout: 0.65,
  },
  '일본앵초': {
    key: 'primula-japonica', leaves: 10, clumps: 2, stems: 3, mode: 'whorled', height: 0.94,
    leafStyle: 'wrinkled', leafWidth: 0.65, leafLength: 0.30, leafLift: 0.46, leafColor: natural(mix(P.sage, P.mint, 0.08), 3.0, 0.74),
    bloom: natural(mix(P.blush, P.lilac, 0.12), 3.5, 0.91), bloomAlt: natural(P.blush, 3.0, 0.98), flowerSize: 0.060, layout: 1.15,
  },
  '피빛쥐손이풀': {
    key: 'geranium-sanguineum', leaves: 13, clumps: 2, stems: 5, mode: 'open', height: 0.83,
    leafStyle: 'deep-lobed', leafWidth: 0.74, leafLength: 0.26, leafLift: 0.52, leafColor: natural(mix(P.sage, P.teal, 0.18), 3.0, 0.72),
    bloom: natural(mix(P.lilac, P.blush, 0.18), 2.4, 0.95), bloomAlt: natural(mix(P.lilac, P.blush, 0.30), 2.2, 0.96), flowerSize: 0.151, layout: 0.15,
  },
  '게라늄 마크로리줌': {
    key: 'geranium-macrorrhizum', leaves: 16, clumps: 3, stems: 5, mode: 'open', height: 0.79,
    leafStyle: 'lobed', leafWidth: 0.84, leafLength: 0.28, leafLift: 0.36, leafColor: natural(P.sage, 2.6, 0.80),
    bloom: natural(mix(P.lilac, P.blush, 0.30), 2.0, 0.94), bloomAlt: natural(mix(P.lilac, P.blush, 0.12), 2.2, 0.96), flowerSize: 0.143, layout: 0.72,
  },
  '복숭아잎초롱꽃': {
    key: 'campanula-persicifolia', leaves: 13, clumps: 2, stems: 4, mode: 'bell-raceme', height: 0.92,
    leafStyle: 'lance', leafWidth: 0.31, leafLength: 0.31, leafLift: 0.65, leafColor: natural(mix(P.sage, P.teal, 0.18), 2.8, 0.73),
    bloom: natural(mix(P.lilac, P.navy, 0.32), 3.0, 0.86), bloomAlt: natural(mix(P.lilac, P.sky, 0.18), 2.8, 0.89), flowerSize: 0.060, layout: 0.35,
  },
  '카르파티아초롱꽃': {
    key: 'campanula-carpatica', leaves: 13, clumps: 1, stems: 4, mode: 'bell', height: 0.79,
    leafStyle: 'round', leafWidth: 0.74, leafLength: 0.20, leafLift: 0.30, leafColor: natural(mix(P.sage, P.mint, 0.10), 2.9, 0.75),
    bloom: natural(mix(P.lilac, P.navy, 0.20), 2.4, 0.92), bloomAlt: natural(mix(P.lilac, P.sky, 0.12), 2.4, 0.94), flowerSize: 0.100, layout: 0.98,
  },
  '캄파눌라': {
    key: 'campanula-lactiflora', leaves: 15, clumps: 2, stems: 4, mode: 'star-spray', height: 0.94,
    leafStyle: 'lance', leafWidth: 0.48, leafLength: 0.32, leafLift: 1.06, leafColor: natural(mix(P.sage, P.teal, 0.16), 3.0, 0.75),
    bloom: natural(mix(P.lilac, P.navy, 0.30), 3.1, 0.89), bloomAlt: natural(mix(P.lilac, P.sky, 0.16), 2.7, 0.92), flowerSize: 0.058, layout: 0.55,
  },
  '꼬리풀': {
    key: 'veronica-spicata', leaves: 13, clumps: 2, stems: 5, mode: 'spike', height: 0.93,
    leafStyle: 'narrow', leafWidth: 0.25, leafLength: 0.28, leafLift: 0.74, leafColor: natural(P.sage, 3.0, 0.72),
    bloom: natural(mix(P.lilac, P.navy, 0.38), 3.1, 0.82), bloomAlt: natural(mix(P.lilac, P.blush, 0.10), 2.7, 0.85), flowerSize: 0.035, layout: 0.12,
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
  leaflet:    [0, 0.36, 0.29, 0, -0.29, -0.36],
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
  const vein = mix(P.sage, P.ivory, 0.74), fineVein = mix(P.mint, P.ivory, 0.82);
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
  const seg = 5, rings = Math.hypot(...sub(b, a)) > 0.22 ? 4 : 3, vertices = [], normals = [], uvs = [], faces = [];
  const axis = unit(sub(b, a)), ref = Math.abs(axis[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const u = unit(cross(axis, ref)), v = unit(cross(axis, u));
  const taper = rings === 4 ? [0.86, 1, 0.76, 0.40] : [0.84, 0.83, 0.40];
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
  if (style === 'fern') {
    const direction = unit([Math.cos(angle), lift, Math.sin(angle)]);
    const end = add(base, mul(direction, length));
    addTube(base, end, 0.0032, 5);
    for (let pair = 0; pair < 2; pair++) for (const side of [-1, 1]) {
      const t = 0.28 + pair * 0.27, at = add(base, mul(direction, length * t));
      addLeaf(at, angle + side * 0.82, length * (0.49 - pair * 0.08), 0.58, 'leaflet', lift * 0.6, material, phase);
    }
    addLeaf(add(base, mul(direction, length * 0.65)), angle, length * 0.46, 0.54, 'leaflet', lift, material, phase);
    return;
  }
  if (style === 'palmate') {
    for (let i = -1; i <= 1; i++) addLeaf(base, angle + i * 0.62, length * (i ? 0.83 : 1), width, 'lance', lift + (i ? -0.12 : 0.08), material, phase);
    return;
  }
  const horiz = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
  const axis = unit([horiz[0], lift, horiz[2]]), normal = unit(cross(side, axis));
  const broad = ['heart', 'round', 'wrinkled', 'lobed', 'deep-lobed'].includes(style);
  const count = style === 'deep-lobed' || style === 'lobed' ? 20 : broad ? 12 : style === 'leaflet' ? 6 : 8;
  const outline = [], along = [], across = [];
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count;
    const f = broad ? (1 - Math.cos(a)) * 0.5 : style === 'leaflet' ? [0, 0.32, 0.70, 1, 0.70, 0.32][i] : [0, 0.24, 0.52, 0.80, 1, 0.80, 0.52, 0.24][i];
    let s = broad ? Math.sin(a) * 0.65 : PROFILES[style][i];
    if (style === 'heart') s *= 1.10 - 0.33 * f;
    if (style === 'round') s *= 0.91 + 0.09 * Math.cos(a * 6);
    if (style === 'lobed') s *= 0.78 + 0.22 * Math.cos(a * 5);
    if (style === 'deep-lobed') s *= 0.62 + 0.38 * Math.cos(a * 5);
    const ridge = Math.sin(Math.PI * f) * length * (style === 'wrinkled' ? 0.12 : 0.08);
    const droop = -length * 0.22 * f * f;
    along.push(f); across.push(s);
    outline.push(add(add(add(base, mul(axis, length * f)), mul(side, length * width * s)), [0, ridge + droop + Math.abs(s) * length * 0.04, 0]));
  }
  const center = add(add(base, mul(axis, length * 0.50)), mul(normal, length * 0.14));
  const top = [center, ...outline], back = top.map((p) => add(p, mul(normal, -0.0015))), verts = [...top, ...back];
  const uvsTop = [[0.5, 0.5], ...outline.map((_, i) => [0.5 + across[i] * 0.69, along[i]])];
  const topNormals = [normal, ...outline.map((_, i) => unit(add(normal, add(mul(side, across[i] * 0.55), mul(axis, (along[i] - 0.5) * 0.26)))))];
  const uvs = [...uvsTop, ...uvsTop], normals = [...topNormals, ...topNormals.map((n) => mul(n, -1))], faces = [];
  for (let i = 0; i < count; i++) {
    let tri = [0, i + 1, (i + 1) % count + 1];
    const a = sub(top[tri[1]], top[tri[0]]), b = sub(top[tri[2]], top[tri[0]]);
    if (dot(cross(a, b), normal) < 0) tri = [tri[0], tri[2], tri[1]];
    faces.push(tri, tri.map((idx) => idx + count + 1).reverse());
  }
  emit(material, verts, faces, normals, uvs);
}

function frame(normal) {
  const n = unit(normal), seed = Math.abs(n[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0];
  const a = unit(cross(seed, n)), b = unit(cross(n, a));
  return [a, b, n];
}

function addRosette(center, radius, material, phase, normal = [0, 1, 0], petals = 5, pollen = true) {
  const [a, b, n] = frame(normal), steps = radius >= 0.07 ? 4 : 3, ringCount = petals * steps;
  const cup = radius >= 0.10 ? 0.23 : 0.10;
  const verts = [add(center, mul(n, -radius * cup * 0.25))], normals = [n], uvs = [[0.5, 0.5]], faces = [];
  for (let i = 0; i < ringCount; i++) {
    const angle = TAU * i / ringCount + phase, lobe = steps === 4 ? [1, 0.94, 0.68, 0.94][i % 4] : [1, 0.88, 0.72][i % 3];
    const r = radius * lobe, cu = Math.cos(angle), sv = Math.sin(angle);
    verts.push(add(add(center, add(mul(a, r * cu), mul(b, r * sv))), mul(n, radius * cup * (0.65 + 0.35 * lobe))));
    normals.push(unit(add(n, add(mul(a, -cu * cup), mul(b, -sv * cup))))); uvs.push([0.5 + cu * 0.49, 0.5 + sv * 0.49]);
  }
  for (let i = 0; i < ringCount; i++) faces.push([0, i + 1, (i + 1) % ringCount + 1]);
  const front = verts.map((p) => add(p, mul(n, 0.001))), back = verts.map((p) => add(p, mul(n, -0.001)));
  const all = [...front, ...back], allN = [...normals, ...normals.map((v) => mul(v, -1))], allUv = [...uvs, ...uvs], allF = [];
  for (const face of faces) { allF.push(face, face.map((i) => i + verts.length).reverse()); }
  emit(material, all, allF, allN, allUv);
  if (pollen) {
    const disk = [add(center, mul(n, radius * 0.055))], diskN = [n], diskUv = [[0.5, 0.5]], diskF = [], r = radius * 0.20;
    for (let i = 0; i < 6; i++) {
      const angle = TAU * i / 6;
      disk.push(add(add(center, mul(n, radius * 0.055)), add(mul(a, Math.cos(angle) * r), mul(b, Math.sin(angle) * r))));
      diskN.push(n); diskUv.push([0.5 + Math.cos(angle) * 0.5, 0.5 + Math.sin(angle) * 0.5]);
    }
    for (let i = 0; i < 6; i++) diskF.push([0, i + 1, (i + 1) % 6 + 1]);
    emit(4, disk, diskF, diskN, diskUv);
  }
}

function addBell(anchor, radius, length, material, direction = [0, -1, 0]) {
  const [a, b, axis] = frame(direction), seg = radius < 0.035 ? 6 : 8;
  const ringSpec = [[0, 0.24], [0.30, 0.53], [0.70, 0.86], [1, 1]], vertices = [], normals = [], uvs = [], faces = [];
  for (let j = 0; j < ringSpec.length; j++) {
    const [t, scale] = ringSpec[j], c = add(anchor, mul(axis, length * t));
    for (let i = 0; i <= seg; i++) {
      const angle = TAU * i / seg, radial = add(mul(a, Math.cos(angle)), mul(b, Math.sin(angle)));
      const scallop = j === ringSpec.length - 1 ? 0.95 + 0.05 * Math.cos(angle * 5) : 1;
      vertices.push(add(c, mul(radial, radius * scale * scallop)));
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
  const leafPrimary = species.leafColor;
  const leafAlt = mix(leafPrimary, natural(P.sage, 2.6, 0.90), species.key === 'heuchera-sanguinea' ? 0.10 : 0.30), bloomAlt = species.bloomAlt;
  const stem = natural(mix(P.sage, P.teal, 0.12), 2.7, 0.68);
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

  const leafTotal = species.leaves + (wide ? (species.mode === 'plume' ? 1 : Math.ceil(species.leaves * 0.22)) : 0);
  for (let i = 0; i < leafTotal; i++) {
    const center = centers[i % centers.length], angle = (i * 2.399963 + species.layout) + range(-0.22, 0.22);
    const base = [center[0] + range(-0.045, 0.045), range(0.045, 0.15), center[2] + range(-0.045, 0.045)];
    const length = species.leafLength * range(0.79, 1.18) * (wide ? range(0.92, 1.12) : 1);
    const width = species.leafWidth * range(0.88, 1.12), lift = species.leafLift + range(-0.16, 0.55) + (i % 3 === 0 ? 0.32 : 0);
    addTube([center[0], 0.007, center[2]], base, 0.0032, 5);
    addLeaf(base, angle, length, width, species.leafStyle, lift, rand() < 0.24 ? 1 : 0, range(-1, 1));
  }

  const stemCount = species.stems + (wide ? 1 : 0), rootY = 0.005;
  for (let i = 0; i < stemCount; i++) {
    const rootCenter = centers[(i * 3 + Math.floor(rand() * centers.length)) % centers.length];
    const root = [rootCenter[0] + range(-0.035, 0.035), rootY, rootCenter[2] + range(-0.035, 0.035)];
    const topY = Math.min(0.985, species.height + range(-0.12, 0.045));
    const bearing = species.layout + i * 2.399963 + range(-0.28, 0.28);
    const reach = range(0.13, 0.23) * (wide ? 1.16 : 1);
    const tip = [root[0] + Math.cos(bearing) * reach + (wide && i % 2 ? 0.055 : 0), topY, root[2] + Math.sin(bearing) * reach];
    const stemRadius = species.mode === 'plume' ? 0.0065 : 0.0055;
    addTube(root, tip, stemRadius, 5, [range(-0.018, 0.018), 0, range(-0.018, 0.018)]);
    const bloomMat = rand() < 0.31 ? 3 : 2, phase = range(0, TAU);

    if (species.mode === 'plume') {
      const florets = 26 + (wide ? 2 : 0);
      for (let j = 0; j < florets; j++) {
        const t = 0.65 + 0.33 * j / (florets - 1), a = j * 2.399963 + phase;
        const rad = (0.009 + 0.28 * (1 - t)) * range(0.72, 1.12);
        const p = [root[0] * (1 - t) + tip[0] * t + Math.cos(a) * rad, root[1] * (1 - t) + tip[1] * t, root[2] * (1 - t) + tip[2] * t + Math.sin(a) * rad];
        if (j % 6 === 0) addTube(add(root, mul(sub(tip, root), t - 0.05)), p, 0.0028, 5);
        addBud(p, species.flowerSize * range(0.46, 0.70), j % 4 === 0 ? 3 : bloomMat, 1.22);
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
        const t = 0.61 + tier * 0.17, c = add(root, mul(sub(tip, root), t)), around = tier === 2 ? 3 : 4;
        for (let j = 0; j < around; j++) {
          const a = phase + j * TAU / around + tier * 0.58, reach = 0.052 + range(0, 0.016);
          const flowerAt = [c[0] + Math.cos(a) * reach, c[1] + range(-0.008, 0.012), c[2] + Math.sin(a) * reach];
          addRosette(flowerAt, species.flowerSize * range(0.88, 1.12), bloomMat, phase + j, [Math.cos(a) * 0.60, 0.74, Math.sin(a) * 0.60], 5, true);
        }
      }
    } else if (species.mode === 'bell-raceme' || species.mode === 'bell') {
      const flowerCount = species.mode === 'bell-raceme'
        ? (species.key === 'campanula-persicifolia' ? 4 + (wide ? 1 : 0) : 5 + (wide ? 1 : 0))
        : 3 + (wide ? 1 : 0);
      for (let j = 0; j < flowerCount; j++) {
        const t = species.mode === 'bell-raceme' ? 0.56 + j * 0.39 / Math.max(1, flowerCount - 1) : 0.68 + j * 0.25 / Math.max(1, flowerCount - 1);
        const a = phase + j * 2.35, c = add(root, mul(sub(tip, root), t));
        const p = [c[0] + Math.cos(a) * 0.048, c[1] + 0.015, c[2] + Math.sin(a) * 0.048];
        addTube(c, p, 0.0028, 5);
        addBell(p, species.flowerSize * range(0.75, 1.04), species.flowerSize * range(1.45, 1.95), j % 3 === 0 ? 3 : bloomMat, unit([Math.cos(a) * 0.40, species.mode === 'bell' ? 0.65 : -1, Math.sin(a) * 0.40]));
      }
    } else if (species.mode === 'spray' || species.mode === 'star-spray') {
      const branches = 4;
      for (let j = 0; j < branches; j++) {
        const t = 0.60 + j * 0.115, a = phase + j * 2.399963;
        const c = add(root, mul(sub(tip, root), t)), q = [c[0] + Math.cos(a) * 0.082, c[1] + range(0.015, 0.055), c[2] + Math.sin(a) * 0.082];
        addTube(c, q, 0.0029, 5);
        if (species.mode === 'spray') {
          addBell(q, species.flowerSize * 0.72, species.flowerSize * 1.4, j % 2 ? 3 : bloomMat, unit([Math.cos(a) * 0.18, -1, Math.sin(a) * 0.18]));
          if (j % 2 === 0) addBell(add(c, mul(sub(q, c), 0.68)), species.flowerSize * 0.55, species.flowerSize, bloomMat, [0, -1, 0]);
        } else {
          addRosette(q, species.flowerSize * range(0.84, 1.1), j % 3 === 0 ? 3 : bloomMat, phase + j, [0.45 * Math.cos(a), 0.75, 0.45 * Math.sin(a)], 5, false);
          if (j % 2 === 0) {
            const q2 = [q[0] + Math.cos(a + 1.7) * 0.035, q[1] - 0.035, q[2] + Math.sin(a + 1.7) * 0.035];
            addRosette(q2, species.flowerSize * 0.78, bloomMat, phase + j + 0.6, [0.26 * Math.cos(a + 1.7), 0.84, 0.26 * Math.sin(a + 1.7)], 5, false);
          }
        }
      }
    } else {
      const count = species.mode === 'hellebore' ? 1 + (wide && i % 2 === 0 ? 1 : 0) : (i % 3 === 0 ? 2 : 1);
      for (let j = 0; j < count; j++) {
        const c = [tip[0] + range(-0.055, 0.055), tip[1] - j * 0.055, tip[2] + range(-0.055, 0.055)];
        if (species.mode === 'hellebore') {
          addRosette(c, species.flowerSize * range(0.87, 1.08), bloomMat, phase + j, [Math.sin(phase) * 0.30, 0.65, 0.72], 5, true);
        } else {
          addRosette(c, species.flowerSize * range(0.88, 1.12), bloomMat, phase + j, [0.22 * Math.cos(phase), 0.72, 0.65 + 0.12 * Math.sin(phase)], species.mode === 'open' ? 5 : 6, true);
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
