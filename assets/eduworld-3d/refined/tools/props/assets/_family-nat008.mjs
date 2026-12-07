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
// Layer the sage pigment to obtain living greens from the shared palette.
// Mixing the pale sage and teal alone made these grasses grey in the room light.
const grass = (cool, gain = 1.2) => shade(mix(P.sage, P.teal, cool).map((v, k) => v * (P.sage[k] / 255) ** 3), gain);
const straw = (warm = .15, gain = .8) => shade(mix(P.brass, P.clay, warm), gain);

const SPECIES = [
  { name: '그레이세지', key: 'grayi', leaf: grass(.13, 1.2), young: grass(.04, 1.43), stem: grass(.16, 1.12), seed: mix(straw(.05, .95), grass(.05, 1.4), .10), alt: straw(.12, .86), profile: 'fine', mode: 'star', clumps: 2, leaves: 32, stems: 7, spread: .16, leafLength: .86, leafWidth: .064, lift: 1.48, height: .92, layout: .25, headSize: .040 },
  { name: '터석세지', key: 'elata', leaf: grass(0, 1.4), young: grass(0, 1.62), stem: grass(.05, 1.25), seed: straw(.04, .84), alt: straw(.16), profile: 'broad', mode: 'upright', clumps: 2, leaves: 36, stems: 5, spread: .18, leafLength: 1.02, leafWidth: .075, lift: 1.82, height: 1.08, layout: .78, headSize: .014 },
  { name: '위핑세지', key: 'pendula', leaf: grass(.24, 1.12), young: grass(.16, 1.38), stem: grass(.25, 1.05), seed: straw(.12), alt: straw(.26, .73), profile: 'fine', mode: 'pendulous', clumps: 2, leaves: 34, stems: 4, spread: .19, leafLength: 1.04, leafWidth: .074, lift: 1.30, height: 1.06, layout: 1.38, headSize: .014 },
  { name: '사이퍼러스세지', key: 'pseudocyperus', leaf: grass(.04, 1.48), young: grass(0, 1.65), stem: grass(.10, 1.28), seed: mix(straw(.05, .86), grass(.03, 1.5), .24), alt: straw(.08), profile: 'fine', mode: 'arching', clumps: 2, leaves: 34, stems: 5, spread: .20, leafLength: .92, leafWidth: .062, lift: 1.55, height: .98, layout: 2.08, headSize: .013 },
  { name: '터석사초', key: 'stricta', leaf: grass(.34, 1.1), young: grass(.20, 1.34), stem: grass(.28, 1.02), seed: straw(.32, .74), alt: straw(.10, .83), profile: 'fine', mode: 'compact', clumps: 3, leaves: 38, stems: 5, spread: .15, leafLength: .94, leafWidth: .058, lift: 2.12, height: .98, layout: 2.74, headSize: .013 },
  { name: '프린지세지', key: 'crinita', leaf: grass(.12, 1.32), young: grass(.07, 1.51), stem: grass(.18, 1.18), seed: straw(.03, .86), alt: straw(.12, .8), profile: 'fine', mode: 'fluffy', clumps: 2, leaves: 34, stems: 4, spread: .18, leafLength: .96, leafWidth: .062, lift: 1.38, height: .96, layout: 3.14, headSize: .012 },
  { name: '폭스세지', key: 'vulpinoidea', leaf: grass(.03, 1.25), young: grass(0, 1.48), stem: grass(.12, 1.12), seed: straw(.28, .82), alt: straw(.08, .88), profile: 'fine', mode: 'fox', clumps: 3, leaves: 36, stems: 5, spread: .17, leafLength: .86, leafWidth: .056, lift: 1.75, height: .91, layout: 3.72, headSize: .017 },
  { name: '홉세지', key: 'lupulina', leaf: grass(.02, 1.4), young: grass(0, 1.6), stem: grass(.10, 1.24), seed: mix(straw(.04, .92), grass(.04, 1.45), .15), alt: straw(.18, .86), profile: 'broad', mode: 'hop', clumps: 2, leaves: 32, stems: 7, spread: .19, leafLength: .87, leafWidth: .078, lift: 1.40, height: .93, layout: 4.25, headSize: .034 },
  { name: '레서폰드세지', key: 'acutiformis', leaf: grass(.27, 1.2), young: grass(.16, 1.43), stem: grass(.28, 1.11), seed: straw(.36, .74), alt: straw(.16, .85), profile: 'broad', mode: 'tall', clumps: 2, leaves: 36, stems: 5, spread: .20, leafLength: 1.10, leafWidth: .083, lift: 1.86, height: 1.16, layout: 4.84, headSize: .014 },
  { name: '그레이터폰드세지', key: 'riparia', leaf: grass(.40, 1.18), young: grass(.24, 1.42), stem: grass(.34, 1.08), seed: straw(.42, .73), alt: straw(.22, .81), profile: 'broad', mode: 'dangling', clumps: 2, leaves: 38, stems: 5, spread: .22, leafLength: 1.16, leafWidth: .090, lift: 1.58, height: 1.22, layout: 5.41, headSize: .015 },
  { name: '블랙세지', key: 'nigra', leaf: grass(.29, .98), young: grass(.18, 1.3), stem: grass(.30, .92), seed: mix(P.charcoal, straw(.2), .18), alt: straw(.18, .65), profile: 'fine', mode: 'dark', clumps: 2, leaves: 32, stems: 4, spread: .13, leafLength: .81, leafWidth: .060, lift: 1.95, height: .87, layout: 5.92, headSize: .012 },
  { name: '카네이션세지', key: 'panicea', leaf: grass(.45, 1.25), young: grass(.27, 1.46), stem: grass(.30, 1.12), seed: straw(.05, .88), alt: straw(.16, .8), profile: 'needle', mode: 'airy', clumps: 2, leaves: 30, stems: 4, spread: .16, leafLength: .73, leafWidth: .057, lift: 1.72, height: .78, layout: 6.46, headSize: .010 },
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
  fine: [.12, .53, .84, 1, .94, .72, .40, .008],
  broad: [.20, .70, .94, 1, .97, .82, .48, .01],
  needle: [.10, .40, .62, .76, .70, .53, .30, .006],
};

function addLeaf(base, angle, length, width, lift, profileName, material, curl, phase) {
  const horiz = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
  const along = [0, .10, .23, .39, .57, .73, .88, 1], profile = PROFILES[profileName], denom = Math.hypot(1, lift);
  const vertices = [], normals = [], uvs = [], faces = [];
  // A closed, folded blade: eight curved stations with a shallow triangular section.
  // It uses the same 24 points as the earlier six-station blade, with a softer arc.
  // Both faces are geometry; there are no alpha cards or paper-thin gaps from behind.
  for (let j = 0; j < along.length; j++) {
    const t = along[j], reach = length * t * (.64 + .36 * t) / denom;
    const y = length * (lift * t + curl * Math.sin(Math.PI * t)) / denom;
    const center = add(add(base, mul(horiz, reach)), [0, y, 0]);
    center[0] += side[0] * phase * length * .025 * Math.sin(Math.PI * t);
    center[2] += side[2] * phase * length * .025 * Math.sin(Math.PI * t);
    const tangent = add(mul(horiz, .64 + .72 * t), [0, lift + curl * Math.PI * Math.cos(Math.PI * t), 0]);
    const normal = unit(cross(side, tangent)), half = length * width * profile[j] / 2;
    const ridge = Math.max(.0003, half * .16);
    vertices.push(add(center, mul(side, -half)), add(center, mul(normal, ridge)), add(center, mul(side, half)));
    normals.push(unit(add(mul(side, -.94), mul(normal, -.25))), normal, unit(add(mul(side, .94), mul(normal, -.25))));
    uvs.push([0, t], [.5, t], [1, t]);
  }
  const face = (a, b, c) => {
    const n = add(add(normals[a], normals[b]), normals[c]);
    const geometric = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    faces.push(geometric.reduce((sum, v, k) => sum + v * n[k], 0) < 0 ? [a, c, b] : [a, b, c]);
  };
  for (let j = 0; j < along.length - 1; j++) for (let k = 0; k < 3; k++) {
    const a = j * 3 + k, b = j * 3 + (k + 1) % 3;
    face(a, b, b + 3); face(a, b + 3, a + 3);
  }
  const tip = (along.length - 1) * 3;
  faces.push([0, 2, 1], [tip, tip + 1, tip + 2]);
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
  addTube([from, to], radius * .24, 2);
  for (let i = 0; i < count; i++) {
    const t = (i + .35) / count, p = lerp(from, to, t), a = rng() * TAU;
    const wobble = [Math.cos(a) * radius * .28, (rng() - .5) * radius * .3, Math.sin(a) * radius * .28];
    const step = Math.hypot(...sub(to, from)) / count;
    addPod(add(p, wobble), unit(sub(to, from)), radius * (1.05 - .28 * t), step * (droop ? .95 : .9), material, 5);
  }
}

function addInflorescence(s, tip, stem, material, altMaterial, rng, index) {
  const axis = unit(sub(tip, stem));
  const head = s.headSize;
  if (s.mode === 'star') {
    const c = add(tip, [0, .012, 0]);
    addPod(c, [0, 1, 0], head * .65, head * 1.7, material, 5);
    for (let j = 0; j < 5; j++) {
      const a = index * .7 + j * TAU / 5, n = unit([Math.cos(a), j % 2 ? .2 : .55, Math.sin(a)]);
      addPod(add(c, mul(n, head * .86)), n, head * .32, head * 1.65, j % 3 ? material : altMaterial, 5);
    }
  } else if (s.mode === 'upright' || s.mode === 'tall' || s.mode === 'dark') {
    const from = add(tip, [0, -.10, 0]), to = add(tip, [axis[0] * .025, .075, axis[2] * .025]);
    addRaceme(from, to, s.mode === 'tall' ? 8 : 7, head, material, rng);
    addPod(to, [0, 1, 0], head * .72, head * 1.5, altMaterial, 5);
  } else if (s.mode === 'dangling') {
    addRaceme(add(tip, [0, -.08, 0]), add(tip, [0, .105, 0]), 7, head * .86, material, rng);
    const offset = [Math.cos(index * 2.4) * .035, 0, Math.sin(index * 2.4) * .035];
    const from = add(add(tip, offset), [0, -.15, 0]), to = add(add(tip, mul(offset, 1.5)), [0, -.045, 0]);
    addTube([add(tip, [0, -.18, 0]), from], head * .18, 2);
    addRaceme(from, to, 4, head * .70, altMaterial, rng);
  } else if (s.mode === 'pendulous') {
    const branch = add(tip, [0, -.02, 0]);
    for (let j = 0; j < 2; j++) {
      const a = index * 1.7 + j * 2.5, shoulder = add(branch, [Math.cos(a) * .055, .015, Math.sin(a) * .055]);
      const start = add(shoulder, [Math.cos(a) * .02, -.035, Math.sin(a) * .02]);
      const end = add(start, [Math.cos(a) * .035, -.16 - rng() * .04, Math.sin(a) * .035]);
      addTube([branch, shoulder, start], head * .18, 2);
      addRaceme(start, end, 6, head * .80, j % 2 ? material : altMaterial, rng, true);
    }
  } else if (s.mode === 'arching' || s.mode === 'compact') {
    const bend = s.mode === 'arching' ? [axis[0] * .18, .03, axis[2] * .18] : [0, 0, 0];
    const from = add(tip, [0, -.11, 0]), to = add(tip, [bend[0], .06 + bend[1], bend[2]]);
    addRaceme(from, to, s.mode === 'arching' ? 8 : 6, head * .83, material, rng);
    if (s.mode === 'compact') addPod(add(tip, [0, .04, 0]), [0, 1, 0], head * .72, head * 1.55, altMaterial, 5);
  } else if (s.mode === 'fluffy') {
    for (let j = 0; j < 2; j++) {
      const a = index * .8 + j * 2.4, start = add(tip, [Math.cos(a) * .045, -.025, Math.sin(a) * .045]);
      const end = add(start, [Math.cos(a) * .04, -.16, Math.sin(a) * .04]);
      addTube([tip, start], head * .19, 2);
      addRaceme(start, end, 6, head * .72, j ? altMaterial : material, rng, true);
    }
  } else if (s.mode === 'hop') {
    for (let j = 0; j < 4; j++) {
      const a = index * .7 + j * TAU / 4, n = unit([Math.cos(a) * .75, j % 2 ? .75 : .25, Math.sin(a) * .75]);
      addPod(add(tip, mul(n, head * .62)), n, head * .50, head * 1.9, j === 0 ? altMaterial : material, 5);
    }
    addPod(add(tip, [0, head * .65, 0]), [0, 1, 0], head * .43, head * 1.55, material, 5);
  } else if (s.mode === 'fox') {
    const number = 4;
    for (let j = 0; j < number; j++) {
      const a = index * .4 + j * TAU / number, p = add(tip, [Math.cos(a) * head * .55, (j - 1) * head * 1.2, Math.sin(a) * head * .55]);
      addPod(p, [Math.cos(a) * .12, 1, Math.sin(a) * .12], head * .6, head * 2.0, j === 0 ? altMaterial : material, 6);
    }
  } else if (s.mode === 'airy') {
    addRaceme(add(tip, [0, -.075, 0]), add(tip, [.015 * Math.cos(index), .04, .015 * Math.sin(index)]), 5, head * .7, material, rng);
    addPod(add(tip, [0, -.11, 0]), axis, head * .78, head * 2.8, altMaterial, 5);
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
  const clumpCount = Math.min(4, species.clumps + (wide ? 1 : 0)), reach = species.spread * (wide ? 1.55 : 1.3), centers = [];
  for (let i = 0; i < clumpCount; i++) {
    const a = .28 * Math.sin(species.layout * 1.7) + TAU * i / clumpCount + (rng() - .5) * .18, r = reach * (.88 + rng() * .12);
    centers.push([Math.cos(a) * r + (wide && i === 1 ? .035 : 0), 0, Math.sin(a) * r]);
  }
  const leafTotal = species.leaves + (wide ? Math.ceil(species.leaves * .24) : 0);
  for (let i = 0; i < leafTotal; i++) {
    const center = centers[i % centers.length], angle = species.layout + i * 2.399963 + (rng() - .5) * .34;
    const base = [center[0] + (rng() - .5) * .020, .004 + rng() * .003, center[2] + (rng() - .5) * .020];
    const length = species.leafLength * (.74 + rng() * .34) * (wide ? .95 + rng() * .12 : 1), width = species.leafWidth * (.74 + rng() * .20);
    const lift = species.lift * (.62 + rng() * .65), mat = rng() < .22 ? 1 : 0;
    const curl = (species.mode === 'pendulous' || species.mode === 'fluffy' ? .36 : species.mode === 'dangling' ? .24 : .17) + rng() * .10;
    addLeaf(base, angle, length, width, lift, species.profile, mat, curl, rng() * 2 - 1);
  }
  for (const center of centers) addTube([center, add(center, [.004, .07, -.003]), add(center, [.008, .14, -.005])], .013, 2);
  const stemCount = species.stems + (wide ? 1 : 0);
  for (let i = 0; i < stemCount; i++) {
    const center = centers[i % centers.length], a = species.layout + i * 2.399963 + (rng() - .5) * .35;
    const root = [center[0] + (rng() - .5) * .020, .004, center[2] + (rng() - .5) * .020];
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
    { name: `${species.key} slender stems`, color: tint(species.stem) },
    { name: `${species.key} seed heads`, texture: 1, color: tint(shade(species.seed, .96)) },
    { name: `${species.key} seed head variation`, texture: 1, color: tint(shade(species.alt, .96)) },
  ];
  return { materials, textures: await textures(), bake: { rays: 28, far: Math.max(.018, Math.min(.11, row.h * .12)), strength: .30 } };
}
