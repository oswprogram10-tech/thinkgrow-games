// Ornamental / meadow grasses: 11 species, each with a compact and spreading colony.
// Every blade and seed head is closed geometry; no cards, alpha, ground, or labels.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map(v => v * k);
const saturate = (a, k) => { const mean = a.reduce((n, v) => n + v, 0) / 3; return a.map(v => Math.max(0, Math.min(255, mean + (v - mean) * k))); };
const green = (t, k) => saturate(shade(mix(P.sage, P.teal, t), k), 2.35);
const TAU = Math.PI * 2;
const SPECIES = [
  { key: 'miscanthus-sinensis', name: '억새', leaf: green(.28, .71), bloom: mix(P.sand, P.blush, .16),
    width: .014, lift: 1.04, reach: .47, droop: .25, length: .25, radius: .025, bend: .085, kind: 'feather', lean: .15, phase: .3, spread: 1.0 },
  { key: 'miscanthus-sacchariflorus', name: '물억새', leaf: green(.42, .68), bloom: mix(P.cream, P.sage, .10),
    width: .012, lift: 1.10, reach: .43, droop: .22, length: .27, radius: .028, bend: .065, kind: 'feather', lean: .12, phase: 1.1, spread: 1.2 },
  { key: 'miscanthus-floridulus', name: '큰억새', leaf: green(.12, .65), bloom: mix(P.sand, P.peach, .20),
    width: .020, lift: 1.10, reach: .46, droop: .18, length: .28, radius: .029, bend: .045, kind: 'feather', lean: .09, phase: 2.4, spread: .9 },
  { key: 'miscanthus-nepalensis', name: '네팔억새', leaf: green(.25, .77), bloom: shade(mix(P.brass, P.butter, .30), .94),
    width: .010, lift: .85, reach: .52, droop: .30, length: .26, radius: .024, bend: .17, kind: 'pendant', lean: .21, phase: 1.7, spread: .85 },
  { key: 'miscanthus-x-giganteus', name: '자이언트미스칸투스', leaf: green(.35, .63), bloom: mix(P.sand, P.cream, .30),
    width: .022, lift: 1.11, reach: .44, droop: .14, length: .23, radius: .023, bend: .055, kind: 'feather', lean: .065, phase: .6, spread: 1.05, culmLeaves: 7 },
  { key: 'calamagrostis-brachytricha', name: '칼라마그로스티스 브라키트리카', leaf: green(.18, .73), bloom: mix(P.blush, P.sand, .20),
    width: .012, lift: .77, reach: .46, droop: .26, length: .29, radius: .040, bend: .045, kind: 'cloud', lean: .11, phase: 2.9, spread: .93 },
  { key: 'calamagrostis-x-acutiflora', name: '칼라마그로스티스 아쿠티플로라', leaf: green(.06, .69), bloom: mix(P.brass, P.sand, .55),
    width: .009, lift: .84, reach: .37, droop: .12, length: .33, radius: .013, bend: .014, kind: 'spire', lean: .045, phase: 1.3, spread: .82 },
  { key: 'calamagrostis-epigejos', name: '칼라마그로스티스 에피게이오스', leaf: green(.46, .69), bloom: mix(P.clay, P.sand, .67),
    width: .014, lift: .83, reach: .51, droop: .23, length: .25, radius: .026, bend: .035, kind: 'open', lean: .14, phase: 2.0, spread: 1.18 },
  { key: 'cenchrus-alopecuroides', name: '수크령', leaf: green(.08, .72), bloom: mix(P.brass, P.sand, .55),
    width: .010, lift: .73, reach: .56, droop: .34, length: .22, radius: .031, bend: .060, kind: 'tail', lean: .25, phase: .8, spread: .95 },
  { key: 'cenchrus-setaceus', name: '퍼플파운틴그라스', leaf: saturate(shade(mix(P.blush, P.navy, .35), .55), 3.2), bloom: saturate(shade(mix(P.lilac, P.blush, .30), .87), 1.5),
    width: .012, lift: .80, reach: .59, droop: .40, length: .27, radius: .026, bend: .13, kind: 'tail', lean: .28, phase: 2.6, spread: 1.13 },
  { key: 'cenchrus-orientalis', name: '오리엔탈파운틴그라스', leaf: green(.35, .78), bloom: mix(P.blush, P.cream, .48),
    width: .008, lift: .68, reach: .57, droop: .35, length: .24, radius: .039, bend: .11, kind: 'tail', lean: .24, phase: 1.9, spread: .88 },
];

const add = (a, b) => a.map((v, i) => v + b[i]);
const mul = (a, n) => a.map(v => v * n);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const polar = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function random(seed) { return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// Elliptical sweeps give blades real, gently folded thickness and soft round seed heads.
// UV seams are duplicated, caps are closed, and normals account for taper.
function sweep(material, centers, widths, depths = widths, sides = 6, hint = [1, 0, 0], leafUV = false) {
  const positions = [], normals = [], uvs = [], indices = [], stride = sides + (leafUV ? 0 : 1);
  const tangents = [];
  for (let i = 0; i < centers.length; i++) {
    const prev = Math.max(0, i - 1), next = Math.min(centers.length - 1, i + 1);
    const tangent = unit(sub(centers[next], centers[prev])); tangents.push(tangent);
    const projected = sub(hint, mul(tangent, dot(hint, tangent)));
    const side = Math.hypot(...projected) > .001 ? unit(projected) : unit(cross(tangent, [0, 0, 1]));
    const depth = unit(cross(tangent, side));
    const length = Math.max(.0001, Math.hypot(...sub(centers[next], centers[prev])));
    const dw = (widths[next] - widths[prev]) / length, dd = (depths[next] - depths[prev]) / length;
    for (let j = 0; j < stride; j++) {
      const a = j / sides * TAU, c = Math.cos(a), s = Math.sin(a);
      const rw = Math.max(.00001, widths[i]), rd = Math.max(.00001, depths[i]);
      positions.push(...add(centers[i], add(mul(side, rw * c), mul(depth, rd * s))));
      normals.push(...unit(add(add(mul(side, c / rw), mul(depth, s / rd)), mul(tangent, -dw * c * c / rw - dd * s * s / rd))));
      uvs.push(leafUV ? (j === 0 ? 1 : j === 2 ? 0 : .5) : j / sides, i / (centers.length - 1));
    }
  }
  for (let i = 0; i < centers.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * stride + j, next = i * stride + (j + 1) % stride, b = a + stride, bn = next + stride;
    indices.push(a, next, bn, a, bn, b);
  }
  for (const top of [false, true]) {
    const ring = top ? centers.length - 1 : 0, center = positions.length / 3;
    positions.push(...centers[ring]); normals.push(...mul(tangents[ring], top ? 1 : -1)); uvs.push(.5, top ? 1 : 0);
    for (let j = 0; j < sides; j++) {
      const a = ring * stride + j, next = ring * stride + (j + 1) % stride;
      indices.push(...(top ? [center, a, next] : [center, next, a]));
    }
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function blade(material, root, angle, reach, lift, droop, width, twist = 0) {
  const centers = [], widths = [], depths = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12, a = angle + twist * t * t;
    const profile = i === 12 ? .002 : (.18 + .82 * Math.pow(Math.sin(Math.PI * t), .7)) * (1 - .18 * t);
    centers.push(add(root, polar(a, reach * (.46 * t + .54 * t * t), lift * (2 * t - t * t) - droop * t * t * t)));
    widths.push(width * profile); depths.push(Math.max(.00004, width * profile * .095));
  }
  return sweep(material, centers, widths, depths, 4, polar(angle + Math.PI / 2, 1), true);
}

// A rounded silk tuft shares its poles and ring vertices: 14 points for a closed form.
// That saving lets a panicle carry ten overlapping tufts rather than a few large spikes.
function silkTuft(material, path, radius, angle) {
  const positions = [...path[0]], normals = mul(unit(sub(path[1], path[0])), -1), uvs = [.5, 0], indices = [];
  const hint = polar(angle + Math.PI / 2, 1), length = Math.hypot(...sub(path[3], path[0]));
  for (let ring = 1; ring <= 2; ring++) {
    const tangent = unit(sub(path[ring + 1], path[ring - 1]));
    const side = unit(sub(hint, mul(tangent, dot(hint, tangent)))), depth = unit(cross(tangent, side));
    const rw = radius * (ring === 1 ? .89 : .78), rd = rw * .82;
    for (let j = 0; j < 6; j++) {
      const a = j / 6 * TAU, c = Math.cos(a), s = Math.sin(a);
      positions.push(...add(path[ring], add(mul(side, c * rw), mul(depth, s * rd))));
      normals.push(...unit(add(add(mul(side, c), mul(depth, s / .82)), mul(tangent, (ring === 1 ? -1 : 1) * radius / Math.max(.001, length * .45)))));
      uvs.push(j / 6, ring === 1 ? .28 : .72);
    }
  }
  positions.push(...path[3]); normals.push(...unit(sub(path[3], path[2]))); uvs.push(.5, 1);
  for (let j = 0; j < 6; j++) {
    const next = (j + 1) % 6, a = 1 + j, an = 1 + next, b = 7 + j, bn = 7 + next;
    indices.push(0, an, a, a, an, bn, a, bn, b, 13, b, bn);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function head(start, angle, spec, scale, rng, index) {
  const length = spec.length * scale, radius = spec.radius * scale;
  const tail = spec.kind === 'tail', pendant = spec.kind === 'pendant', spire = spec.kind === 'spire';
  const profile = tail ? [.24, .80, 1, 1, .98, .76, .12] : [.16, .65, 1, .82, .52, .24, .008];
  const point = t => add(start, polar(angle, spec.bend * t * t * scale,
    length * (t - (pendant ? .75 : tail ? .20 : .05) * t * t)));
  const centers = profile.map((_, i) => point(i / 6));
  const core = tail ? 1 : .32;
  sweep(3 + index % 2, centers, profile.map(v => v * radius * core), profile.map(v => v * radius * core * (tail ? .93 : .75)), tail ? 8 : 5, polar(angle + Math.PI / 2, 1));
  // Small overlapping tuft volumes keep feather heads airy and readable at room distance.
  // Bottlebrush species instead have compact upward bristle clusters around their core.
  const branches = tail ? 5 : 10;
  for (let j = 0; j < branches; j++) {
    const t = .12 + j / (branches - 1) * .65, side = j % 2 ? 1 : -1;
    const a = angle + (pendant ? side * 1.35 : j * 2.399963) + (rng() - .5) * .55;
    const base = point(t), extent = radius * (tail ? 1.55 : spire ? 1.05 : pendant ? 1.10 : spec.kind === 'open' ? 2.5 : 2.05) * (1 - t * .55);
    const up = length * (tail ? .19 : pendant ? -.40 : .44) * (1 - .3 * t);
    const path = [base, add(base, polar(a, extent * .48, up * .24)), add(base, polar(a, extent * .83, up * .51)), add(base, polar(a, extent, up * .78)), add(base, polar(a, extent * 1.05, up))];
    const thick = radius * (tail ? .15 : pendant ? .30 : .40);
    if (tail) {
      const shape = [.08, .86, 1, .63, .012];
      sweep(j % 3 ? 3 : 4, path, shape.map(v => v * thick), shape.map(v => v * thick * .75), 4, polar(a + Math.PI / 2, 1));
    } else {
      silkTuft(j % 3 ? 3 : 4, [path[0], path[1], path[3], path[4]], thick, a);
    }
  }
}

let textureCache;
function sharedTextures() {
  return textureCache ??= Promise.all([
    texture(128, (u, v) => {
      const edge = Math.sin(u * Math.PI), vein = Math.exp(-Math.pow(u - .5, 2) * 850);
      const stria = Math.sin(u * TAU * 41 + Math.sin(v * 7) * .35) * .018;
      const base = mix(P.ivory, P.sand, Math.max(0, (v - .81) / .19) * .20);
      return shade(base, .86 + .065 * edge + .055 * vein + stria + .025 * noise(u, v, 24, 913));
    }),
    texture(128, (u, v) => {
      const silk = Math.sin((u * 23 + .11 * Math.sin(v * 35)) * TAU) * .035;
      const pairedSeeds = Math.pow(Math.max(0, Math.cos((v * 28 + Math.abs(u - .5) * 4) * TAU)), 8) * .10;
      return shade(P.ivory, .85 + silk + pairedSeeds + noise(u, v, 52, 131) * .05);
    }),
    texture(128, (u, v) => shade(P.ivory, .89 + .055 * Math.cos(u * TAU) + .025 * noise(u * .15, v, 32, 713))),
  ]);
}

function fit(row, parts) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], part.box.min[k]); hi[k] = Math.max(hi[k], part.box.max[k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const center = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => part.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) { part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k]; part.normals[i + k] = n[k]; }
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.name?.split(' · ')[0] === s.name || row.short?.includes(s.key));
  if (!spec) throw new Error(`nat013: unknown species ${row.name} / ${row.short}`);
  const wide = /넓게|002-v1/.test(`${row.name} ${row.short}`);
  const rng = random(hash(`${spec.key}:${row.short}:${wide}`));
  const tail = spec.kind === 'tail';
  const first = allParts().length, crownCount = wide ? 3 : 2;
  const crownAngle = spec.phase * .09 - .10;
  const crownLayout = wide ? [[-.29, .075], [.285, .11], [.035, -.23]] : [[-.20, -.025], [.20, .025]];
  const crowns = crownLayout.map(([x, z], i) => {
    const a = crownAngle, jitter = (rng() - .5) * .025;
    return [(x * Math.cos(a) - z * Math.sin(a)) * spec.spread + jitter, 0, (x * Math.sin(a) + z * Math.cos(a)) * spec.spread + (i % 2 ? .015 : -.015)];
  });
  for (let c = 0; c < crownCount; c++) {
    const root = crowns[c], count = wide ? (tail ? 10 : 9) : 13;
    // Short overlapping leaf sheaths, not an artificial base or soil pad.
    sweep(5, [root, add(root, [0, .015, 0]), add(root, [.002, .040, .001]), add(root, [.003, .058, .002])], [.013, .016, .011, .004], [.012, .014, .010, .004], 6);
    for (let i = 0; i < count; i++) {
      const a = spec.phase + c * 1.13 + i * 2.399963 + (rng() - .5) * .29;
      const outer = .68 + .32 * rng(), lift = spec.lift * (i % 4 === 0 ? .58 + rng() * .16 : .76 + rng() * .27);
      const base = add(root, polar(a, rng() * .013, .008 + rng() * .012));
      blade(i % 4 === 0 ? 1 : 0, base, a, spec.reach * outer * (wide ? .94 : 1), lift,
        spec.droop * (.75 + rng() * .50), spec.width * (.69 + rng() * .36), (rng() - .5) * .35);
    }
  }
  const stems = tail ? (wide ? 8 : 6) : spec.culmLeaves ? (wide ? 9 : 7) : (wide ? 10 : 8);
  for (let i = 0; i < stems; i++) {
    const c = i % crownCount, root = add(crowns[c], polar(rng() * TAU, .018, .008));
    const angle = spec.phase + i * 2.399963 + (rng() - .5) * .6;
    const tall = i === 0 ? .88 : .67 + rng() * .18;
    const lean = spec.lean * (.64 + .5 * rng());
    const path = [root, add(root, polar(angle, lean * .12, tall * .35)), add(root, polar(angle, lean * .52, tall * .72)), add(root, polar(angle, lean, tall))];
    sweep(2, path, [.0040, .0036, .0028, .0020], [.0040, .0036, .0028, .0020], 5);
    const joint = path[1];
    if (tail || i < 4) sweep(1, [add(joint, [0, -.003, 0]), add(joint, [0, .002, 0]), add(joint, [0, .007, 0])], [.0044, .0049, .0040], [.0044, .0049, .0040], 4);
    // Alternate culm leaves are particularly conspicuous on the giant Miscanthus.
    if (i < (spec.culmLeaves || 4)) {
      blade(i % 3 ? 0 : 1, path[1], angle + (i % 2 ? .8 : -.8), spec.reach * .51, spec.lift * .36,
        spec.droop * .45, spec.width * .65, (rng() - .5) * .25);
    }
    head(path[3], angle, spec, .85 + rng() * .20, rng, i);
  }
  const made = allParts().slice(first);
  fit(row, made);
  const points = made.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 4000) throw new Error(`nat013: ${row.short} has ${points} points`);
  const color = c => [...c.map(v => v / 255), 1];
  return {
    materials: [
      { name: `${spec.key} / folded leaf`, texture: 0, color: color(spec.leaf) },
      { name: `${spec.key} / young leaf and node`, texture: 0, color: color(mix(spec.leaf, shade(P.sage, .85), .16)) },
      { name: `${spec.key} / striated culm`, texture: 2, color: color(mix(spec.leaf, P.brass, .17)) },
      { name: `${spec.key} / silk and paired seeds`, texture: 1, color: color(saturate(spec.bloom, 1.35)) },
      { name: `${spec.key} / sunlit seed tips`, texture: 1, color: color(mix(saturate(spec.bloom, 1.35), P.cream, .18)) },
      { name: `${spec.key} / overlapping basal sheaths`, texture: 0, color: color(mix(spec.leaf, P.brass, .21)) },
    ],
    textures: await sharedTextures(),
    bake: { rays: 24, strength: .27, far: Math.min(.095, row.h * .065) },
  };
}
