// Shared refinement for the twelve Carex catalog species and their compact / spreading forms.
// The family keeps the original grass-and-seed-head read, but gives each sedge a distinct
// blade colour, leaf profile, seed-head habit, and seeded clump silhouette.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, s) => a.map((v) => v * s);
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const tint = (c) => [...c.map((v) => v / 255), 1];

const SPECIES = [
  { name: '그레이세지', key: 'grayi', leaf: mix(P.sage, P.teal, .22), young: mix(P.mint, P.sage, .16), stem: mix(P.teal, P.sage, .30), seed: mix(P.sand, P.brass, .28), alt: mix(P.brass, P.clay, .13), profile: 'fine', mode: 'star', clumps: 2, leaves: 20, stems: 4, spread: .16, leafLength: .28, leafWidth: .045, lift: .52, height: .92, layout: .25, headSize: .045 },
  { name: '터석세지', key: 'elata', leaf: mix(P.sage, P.mint, .16), young: mix(P.mint, P.sage, .08), stem: mix(P.sage, P.teal, .20), seed: mix(P.butter, P.brass, .08), alt: mix(P.sand, P.brass, .18), profile: 'broad', mode: 'upright', clumps: 2, leaves: 22, stems: 5, spread: .18, leafLength: .34, leafWidth: .072, lift: .46, height: 1.08, layout: .78, headSize: .035 },
  { name: '위핑세지', key: 'pendula', leaf: mix(P.sage, P.teal, .37), young: mix(P.mint, P.teal, .12), stem: mix(P.teal, P.sage, .18), seed: mix(P.sand, P.brass, .10), alt: mix(P.brass, P.clay, .25), profile: 'fine', mode: 'pendulous', clumps: 2, leaves: 20, stems: 4, spread: .19, leafLength: .38, leafWidth: .048, lift: .32, height: 1.06, layout: 1.38, headSize: .041 },
  { name: '사이퍼러스세지', key: 'pseudocyperus', leaf: mix(P.mint, P.sage, .28), young: mix(P.mint, P.teal, .08), stem: mix(P.sage, P.teal, .12), seed: mix(P.butter, P.sand, .12), alt: mix(P.brass, P.butter, .14), profile: 'fine', mode: 'arching', clumps: 2, leaves: 21, stems: 5, spread: .20, leafLength: .32, leafWidth: .047, lift: .40, height: .98, layout: 2.08, headSize: .034 },
  { name: '터석사초', key: 'stricta', leaf: mix(P.teal, P.sage, .22), young: mix(P.sage, P.teal, .08), stem: mix(P.teal, P.sage, .08), seed: mix(P.clay, P.brass, .24), alt: mix(P.sand, P.clay, .20), profile: 'fine', mode: 'compact', clumps: 3, leaves: 23, stems: 5, spread: .15, leafLength: .31, leafWidth: .044, lift: .62, height: .98, layout: 2.74, headSize: .038 },
  { name: '프린지세지', key: 'crinita', leaf: mix(P.sage, P.mint, .34), young: mix(P.mint, P.sage, .20), stem: mix(P.sage, P.teal, .26), seed: mix(P.cream, P.sand, .24), alt: mix(P.butter, P.sand, .18), profile: 'fine', mode: 'fluffy', clumps: 2, leaves: 20, stems: 4, spread: .18, leafLength: .36, leafWidth: .042, lift: .36, height: .96, layout: 3.14, headSize: .032 },
  { name: '폭스세지', key: 'vulpinoidea', leaf: mix(P.sage, P.teal, .12), young: mix(P.mint, P.sage, .12), stem: mix(P.teal, P.sage, .20), seed: mix(P.clay, P.brass, .06), alt: mix(P.sand, P.clay, .12), profile: 'broad', mode: 'fox', clumps: 2, leaves: 19, stems: 4, spread: .17, leafLength: .30, leafWidth: .065, lift: .48, height: .91, layout: 3.72, headSize: .052 },
  { name: '홉세지', key: 'lupulina', leaf: mix(P.mint, P.sage, .14), young: mix(P.sage, P.mint, .16), stem: mix(P.sage, P.teal, .17), seed: mix(P.butter, P.sand, .22), alt: mix(P.clay, P.brass, .12), profile: 'broad', mode: 'hop', clumps: 2, leaves: 21, stems: 4, spread: .19, leafLength: .33, leafWidth: .066, lift: .39, height: .93, layout: 4.25, headSize: .057 },
  { name: '레서폰드세지', key: 'acutiformis', leaf: mix(P.teal, P.sage, .33), young: mix(P.sage, P.teal, .12), stem: mix(P.teal, P.sage, .12), seed: mix(P.clay, P.brass, .30), alt: mix(P.navy, P.clay, .06), profile: 'broad', mode: 'tall', clumps: 2, leaves: 22, stems: 5, spread: .20, leafLength: .39, leafWidth: .085, lift: .46, height: 1.16, layout: 4.84, headSize: .034 },
  { name: '그레이터폰드세지', key: 'riparia', leaf: mix(P.teal, P.sage, .16), young: mix(P.sage, P.teal, .14), stem: mix(P.teal, P.sage, .06), seed: mix(P.clay, P.brass, .38), alt: mix(P.navy, P.clay, .12), profile: 'broad', mode: 'dangling', clumps: 2, leaves: 24, stems: 5, spread: .22, leafLength: .44, leafWidth: .092, lift: .35, height: 1.22, layout: 5.41, headSize: .039 },
  { name: '블랙세지', key: 'nigra', leaf: mix(P.teal, P.navy, .12), young: mix(P.teal, P.sage, .16), stem: mix(P.teal, P.navy, .14), seed: mix(P.charcoal, P.clay, .13), alt: mix(P.navy, P.clay, .16), profile: 'fine', mode: 'dark', clumps: 2, leaves: 18, stems: 4, spread: .13, leafLength: .27, leafWidth: .041, lift: .57, height: .87, layout: 5.92, headSize: .035 },
  { name: '카네이션세지', key: 'panicea', leaf: mix(P.teal, P.sky, .12), young: mix(P.mint, P.sky, .08), stem: mix(P.teal, P.sage, .24), seed: mix(P.cream, P.butter, .18), alt: mix(P.sky, P.lilac, .10), profile: 'needle', mode: 'airy', clumps: 2, leaves: 19, stems: 4, spread: .16, leafLength: .25, leafWidth: .035, lift: .50, height: .78, layout: 6.46, headSize: .025 },
];

let geometry;
let sharedTextures;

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

async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - .5) / .018, 2));
      const veins = Math.pow(Math.max(0, Math.cos((v * 5 + u * 1.4) * TAU)), 18) * .045;
      const edge = Math.pow(Math.abs(u - .5) * 2, 2);
      const k = .91 + .075 * Math.sin(Math.PI * v) + .09 * midrib + veins - .025 * edge;
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 86 }),
    texture(128, (u, v) => {
      const dots = Math.pow(Math.max(0, Math.sin(u * 17 * Math.PI) * Math.sin(v * 23 * Math.PI)), 7);
      const grain = Math.sin(u * 61 + v * 47) * .022;
      const k = .90 + .08 * v + .10 * dots + grain;
      return [255 * k, 255 * k, 255 * k];
    }, { quality: 86 }),
  ]);
  return sharedTextures;
}

function bounds(Ps) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < Ps.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], Ps[i + k]);
    max[k] = Math.max(max[k], Ps[i + k]);
  }
  return { min, max };
}

function emit(material, vertices, faces, normals, uvs) {
  const g = geometry[material], base = g.positions.length / 3;
  for (const p of vertices) g.positions.push(...p);
  for (const n of normals) g.normals.push(...n);
  for (const uv of uvs) g.uvs.push(...uv);
  for (const face of faces) g.indices.push(...face.map((i) => i + base));
}

function frame(axis) {
  const n = unit(axis), ref = Math.abs(n[1]) > .92 ? [0, 0, 1] : [0, 1, 0];
  const x = unit(cross(ref, n)), z = unit(cross(n, x));
  return { n, x, z };
}

const PROFILES = {
  fine: [0, .22, .46, .34, 0, -.34, -.46, -.22],
  broad: [0, .35, .55, .43, 0, -.43, -.55, -.35],
  needle: [0, .13, .22, .16, 0, -.16, -.22, -.13],
};

function addLeaf(base, angle, length, width, lift, profileName, material, curl, phase) {
  const horiz = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
  const axis = unit([horiz[0], lift, horiz[2]]), normal = unit(cross(axis, side)), profile = PROFILES[profileName];
  const along = [0, .24, .52, .80, 1, .80, .52, .24], outline = [];
  for (let i = 0; i < 8; i++) {
    const t = along[i], wave = Math.sin((t + phase * .08) * Math.PI) * curl;
    outline.push(add(add(add(base, mul(axis, length * t)), mul(side, length * width * profile[i])), mul(normal, wave)));
  }
  const center = add(add(base, mul(axis, length * .52)), mul(normal, curl * .75));
  const top = [center, ...outline], back = top.map((p) => add(p, mul(normal, -.0035))), vertices = [...top, ...back];
  const normals = [...top.map(() => normal), ...back.map(() => mul(normal, -1))];
  const uvsTop = [[.5, .5], ...outline.map((_, i) => [.5 + Math.cos(i * TAU / 8) * .48, along[i]])];
  const uvs = [...uvsTop, ...uvsTop], faces = [];
  for (let i = 0; i < 8; i++) {
    let tri = [0, i + 1, (i + 1) % 8 + 1];
    if (cross(sub(top[tri[1]], top[tri[0]]), sub(top[tri[2]], top[tri[0]])).reduce((n, v, k) => n + v * normal[k], 0) < 0) tri = [tri[0], tri[2], tri[1]];
    faces.push(tri, tri.map((i) => i + 9).reverse());
  }
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; faces.push([i + 1, j + 1, j + 10], [i + 1, j + 10, i + 9]); }
  emit(material, vertices, faces, normals, uvs);
}

function addTube(points, radius, material, bend = [0, 0, 0]) {
  const sides = 5, rings = points.length, vertices = [], normals = [], uvs = [];
  for (let j = 0; j < rings; j++) {
    const tangent = unit(sub(points[Math.min(rings - 1, j + 1)], points[Math.max(0, j - 1)])), f = frame(tangent);
    const c = add(points[j], mul(bend, Math.sin(Math.PI * j / Math.max(1, rings - 1)))), r = radius * (1 - .24 * j / Math.max(1, rings - 1));
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides, radial = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)));
      vertices.push(add(c, mul(radial, r))); normals.push(radial); uvs.push([i / sides, j / Math.max(1, rings - 1)]);
    }
  }
  const bottom = vertices.length; vertices.push(points[0]); normals.push(mul(unit(sub(points[0], points[1])), -1)); uvs.push([.5, 0]);
  const top = vertices.length; vertices.push(points[rings - 1]); normals.push(unit(sub(points[rings - 1], points[rings - 2]))); uvs.push([.5, 1]);
  const faces = [];
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < sides; i++) { const a = j * sides + i, b = j * sides + (i + 1) % sides; faces.push([a, b, b + sides], [a, b + sides, a + sides]); }
  for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; faces.push([bottom, j, i], [top, (rings - 1) * sides + i, (rings - 1) * sides + j]); }
  emit(material, vertices, faces, normals, uvs);
}

function addPod(center, axis, radius, length, material, sides = 6) {
  const f = frame(axis), vertices = [], normals = [], uvs = [], faces = [];
  const bottom = vertices.length; vertices.push(add(center, mul(f.n, -length / 2))); normals.push(mul(f.n, -1)); uvs.push([.5, 0]);
  for (const t of [-.34, .34]) for (let i = 0; i < sides; i++) {
    const a = TAU * i / sides, radial = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)));
    vertices.push(add(add(center, mul(f.n, t * length)), mul(radial, radius * (1 - .22 * Math.abs(t) / .34))));
    normals.push(unit(add(mul(f.n, t * .6), mul(radial, .8)))); uvs.push([i / sides, t + .5]);
  }
  const top = vertices.length; vertices.push(add(center, mul(f.n, length / 2))); normals.push(f.n); uvs.push([.5, 1]);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, lo = 1 + i, ln = 1 + j, hi = 1 + sides + i, hn = 1 + sides + j;
    faces.push([bottom, ln, lo], [lo, ln, hn], [lo, hn, hi], [top, hi, hn]);
  }
  emit(material, vertices, faces, normals, uvs);
}

function addRaceme(from, to, count, radius, material, rng, droop = false) {
  for (let i = 0; i < count; i++) {
    const t = (i + .35) / count, p = lerp(from, to, t), a = rng() * TAU;
    const wobble = [Math.cos(a) * radius * .7, (rng() - .5) * radius, Math.sin(a) * radius * .7];
    addPod(add(p, wobble), unit(sub(to, from)), radius * (1.05 - .25 * t), radius * (droop ? 2.2 : 1.7), material, 5);
  }
}

function addInflorescence(s, tip, stem, material, altMaterial, rng, index) {
  const axis = unit(sub(tip, stem));
  const headScale = s.mode === 'dangling' ? .64 : s.mode === 'pendulous' ? .70 : s.mode === 'fluffy' ? .84 : 1;
  const head = s.headSize * headScale;
  if (s.mode === 'star') {
    const c = add(tip, [0, .012, 0]);
    addPod(c, [0, 1, 0], head * .65, head * 1.8, material, 5);
    for (let j = 0; j < 5; j++) {
      const a = index * .7 + j * TAU / 5, n = [Math.cos(a) * .72, .32, Math.sin(a) * .72];
      addPod(add(c, mul(n, head * .58)), n, head * .42, head * 1.35, j % 3 ? material : altMaterial, 5);
    }
  } else if (s.mode === 'upright' || s.mode === 'tall' || s.mode === 'dark') {
    const from = add(tip, [0, -.16, 0]), to = add(tip, [axis[0] * .025, .13, axis[2] * .025]);
    addRaceme(from, to, s.mode === 'tall' ? 8 : 7, head, material, rng);
    addPod(to, [0, 1, 0], head * .72, head * 1.5, altMaterial, 5);
  } else if (s.mode === 'pendulous' || s.mode === 'dangling') {
    const branch = add(tip, [0, -.02, 0]);
    for (let j = 0; j < (s.mode === 'dangling' ? 3 : 2); j++) {
      const a = index * 1.7 + j * 2.5, end = add(branch, [Math.cos(a) * (.10 + rng() * .035), -.20 - rng() * .04, Math.sin(a) * (.10 + rng() * .035)]);
      addTube([add(stem, mul(sub(tip, stem), .82)), branch], head * .10, 2, [0, 0, 0]);
      addRaceme(branch, end, s.mode === 'dangling' ? 7 : 6, head * .9, j % 2 ? material : altMaterial, rng, true);
    }
  } else if (s.mode === 'arching' || s.mode === 'compact') {
    const bend = s.mode === 'arching' ? [axis[0] * .18, .03, axis[2] * .18] : [0, 0, 0];
    const from = add(tip, [0, -.11, 0]), to = add(tip, [bend[0], .06 + bend[1], bend[2]]);
    addRaceme(from, to, s.mode === 'arching' ? 8 : 6, head * .83, material, rng);
    if (s.mode === 'compact') addPod(add(tip, [0, .04, 0]), [0, 1, 0], head * .72, head * 1.55, altMaterial, 5);
  } else if (s.mode === 'fluffy') {
    for (let j = 0; j < 8; j++) {
      const a = index * .8 + j * TAU / 8, t = .03 + rng() * .06;
      const p = add(tip, [Math.cos(a) * t, (rng() - .3) * .06, Math.sin(a) * t]);
      addPod(p, unit([Math.cos(a) * .30, .55, Math.sin(a) * .30]), head * .53, head * 1.55, j % 4 === 0 ? altMaterial : material, 5);
    }
  } else if (s.mode === 'fox' || s.mode === 'hop') {
    const number = s.mode === 'hop' ? 4 : 3;
    for (let j = 0; j < number; j++) {
      const a = index * .4 + j * TAU / number, p = add(tip, [Math.cos(a) * head * .74, (j - 1) * head * .62, Math.sin(a) * head * .74]);
      addPod(p, [Math.cos(a) * .12, 1, Math.sin(a) * .12], head * (s.mode === 'hop' ? 1.10 : .88), head * (s.mode === 'hop' ? 2.1 : 1.8), j === 0 ? altMaterial : material, 6);
    }
  } else if (s.mode === 'airy') {
    for (let j = 0; j < 7; j++) {
      const a = index * .9 + j * 2.399963, p = add(tip, [Math.cos(a) * (.035 + rng() * .08), (rng() - .1) * .12, Math.sin(a) * (.035 + rng() * .08)]);
      addPod(p, [Math.cos(a) * .18, .92, Math.sin(a) * .18], head * .54, head * 1.25, j % 3 ? material : altMaterial, 5);
    }
  }
}

function fitToCatalog(row) {
  const parts = allParts(), positions = parts.flatMap((p) => p.positions), box = bounds(positions);
  const span = [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]];
  const scale = [row.w / span[0], row.h / span[1], row.d / span[2]], center = [(box.min[0] + box.max[0]) / 2, box.min[1], (box.min[2] + box.max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit([0, 1, 2].map((k) => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find((s) => row.name.includes(s.name));
  if (!species) throw new Error(`nat008: unknown species ${row.name}`);
  const wide = /넓게 퍼진|002-v1$/.test(`${row.name} ${row.short}`);
  const rng = randomFrom(`${species.key}|${row.short}|${row.name}`);
  geometry = Array.from({ length: 5 }, () => ({ positions: [], normals: [], uvs: [], indices: [] }));
  const clumpCount = Math.min(4, species.clumps + (wide ? 1 : 0)), reach = species.spread * (wide ? 1.20 : .76), centers = [];
  for (let i = 0; i < clumpCount; i++) {
    const a = species.layout + TAU * i / clumpCount + (rng() - .5) * .18, r = i === 0 && !wide ? .012 : reach * (i % 2 ? 1 : .76);
    centers.push([Math.cos(a) * r + (wide && i === 1 ? .035 : 0), 0, Math.sin(a) * r]);
  }
  const leafTotal = species.leaves + (wide ? Math.ceil(species.leaves * .24) : 0);
  for (let i = 0; i < leafTotal; i++) {
    const center = centers[i % centers.length], angle = species.layout + i * 2.399963 + (rng() - .5) * .34;
    const base = [center[0] + (rng() - .5) * .055, .018 + rng() * .065, center[2] + (rng() - .5) * .055];
    const length = species.leafLength * (.84 + rng() * .28) * (wide ? .95 + rng() * .12 : 1), width = species.leafWidth * (.88 + rng() * .22);
    const lift = species.lift + (rng() - .5) * .26, mat = rng() < .18 ? 1 : 0;
    addLeaf(base, angle, length, width, lift, species.profile, mat, .006 + rng() * .006, rng() * 2 - 1);
  }
  const stemCount = species.stems + (wide ? 1 : 0);
  for (let i = 0; i < stemCount; i++) {
    const center = centers[(i * 3 + Math.floor(rng() * centers.length)) % centers.length], a = species.layout + i * 2.399963 + (rng() - .5) * .35;
    const root = [center[0] + (rng() - .5) * .035, .018, center[2] + (rng() - .5) * .035];
    const height = species.height * (.91 + rng() * .14) * (wide && i % 3 === 1 ? .91 : 1), radial = .11 + rng() * .10;
    const tip = [root[0] + Math.cos(a) * radial, height, root[2] + Math.sin(a) * radial];
    const middle = lerp(root, tip, .52); middle[0] += Math.sin(a * 1.7) * .035; middle[2] += Math.cos(a * 1.3) * .035;
    addTube([root, middle, tip], .0062, 2, [Math.sin(a) * .008, 0, Math.cos(a) * .008]);
    addInflorescence(species, tip, middle, 3, 4, rng, i);
  }
  for (const [i, g] of geometry.entries()) {
    if (!g.positions.length) continue;
    allParts().push({ material: i, ...g, box: bounds(g.positions) });
  }
  fitToCatalog(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat008 ${row.short}: ${points} points exceeds 2500`);
  const materials = [
    { name: `${species.key} soft foliage`, texture: 0, color: tint(species.leaf) },
    { name: `${species.key} young leaf tips`, texture: 0, color: tint(species.young) },
    { name: `${species.key} slender stems`, color: tint(shade(species.stem, .78)) },
    { name: `${species.key} seed heads`, texture: 1, color: tint(shade(species.seed, .96)) },
    { name: `${species.key} seed head variation`, texture: 1, color: tint(shade(species.alt, .96)) },
  ];
  return { materials, textures: await textures(), bake: { rays: 28, far: Math.max(.018, Math.min(.11, row.h * .12)), strength: .30 } };
}
