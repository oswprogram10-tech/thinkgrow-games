// 화단 초화: twelve annual flower species, each with a compact and a wide asymmetric form.
// The family is deliberately made from closed, opaque meshes: the game does not display alpha foliage.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const lerp = (a, b, t) => add(mul(a, 1 - t), mul(b, t));

// The palette is pastel by design, so flowers and foliage get a restrained natural-pigment lift.
// Materials receive linear factors because the game's GLTF loader treats them as linear.
function pigment(c, saturation = 2, value = 1) {
  const mean = c.reduce((s, v) => s + v, 0) / 3;
  return c.map(v => Math.max(0, Math.min(255, (mean + (v - mean) * saturation) * value)));
}
function linear(c) {
  return [...c.map(v => {
    const s = Math.max(0, Math.min(255, v)) / 255;
    return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
  }), 1];
}
function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const GREENS = [
  pigment(mix(P.sage, P.teal, .10), 2.55, .78),
  pigment(mix(P.sage, P.teal, .28), 2.35, .82),
  pigment(mix(P.sage, P.teal, .02), 2.45, .88),
];
const FLOWERS = {
  pink: pigment(P.blush, 2.45, .98),
  rose: pigment(mix(P.blush, P.peach, .18), 2.75, .96),
  red: pigment(mix(P.blush, P.clay, .38), 3.05, .90),
  magenta: pigment(mix(P.blush, P.lilac, .30), 2.95, .92),
  purple: pigment(mix(P.lilac, P.navy, .25), 2.65, .98),
  violet: pigment(mix(P.lilac, P.blush, .18), 2.35, .96),
  blue: pigment(mix(P.sky, P.navy, .28), 2.7, 1.02),
  white: pigment(mix(P.ivory, P.cream, .45), 1.12, 1.01),
  orange: pigment(mix(P.peach, P.clay, .32), 2.75, .98),
  yellow: pigment(P.butter, 2.25, 1.02),
};

const SPECIES = [
  { key: 'impatiens-hawkeri', match: '뉴기니봉선화', mode: 'impatiens', flower: 'pink', alt: 'rose', leaves: 'broad', leafTone: 0, stems: 4, tiers: 3, blooms: 5, height: .84, spread: .27, phase: .18, flowerSize: .105 },
  { key: 'impatiens-balsamina', match: '봉선화', mode: 'impatiens', flower: 'rose', alt: 'pink', leaves: 'lance', leafTone: 1, stems: 4, tiers: 4, blooms: 5, height: 1.04, spread: .23, phase: 1.06, flowerSize: .106 },
  { key: 'begonia-semperflorens', match: '사계베고니아', mode: 'begonia', flower: 'rose', alt: 'red', leaves: 'heart', leafTone: 2, stems: 4, tiers: 2, blooms: 6, height: .76, spread: .26, phase: 2.22, flowerSize: .082 },
  { key: 'celosia-cristata', match: '맨드라미 볏형', mode: 'crest', flower: 'magenta', alt: 'rose', leaves: 'lance', leafTone: 1, stems: 3, tiers: 3, blooms: 3, height: 1.02, spread: .25, phase: 2.92, flowerSize: .12 },
  { key: 'celosia-plumosa', match: '깃털맨드라미', mode: 'plume', flower: 'magenta', alt: 'purple', leaves: 'lance', leafTone: 0, stems: 4, tiers: 3, blooms: 4, height: 1.14, spread: .25, phase: 3.66, flowerSize: .07 },
  { key: 'gomphrena-globosa', match: '천일홍', mode: 'globe', flower: 'purple', alt: 'violet', leaves: 'oval', leafTone: 1, stems: 4, tiers: 3, blooms: 5, height: .88, spread: .24, phase: 4.24, flowerSize: .082 },
  { key: 'salvia-splendens', match: '샐비어', mode: 'salvia', flower: 'red', alt: 'rose', leaves: 'lance', leafTone: 0, stems: 4, tiers: 3, blooms: 4, height: 1.12, spread: .23, phase: 4.86, flowerSize: .057 },
  { key: 'verbena-x-hybrida', match: '버베나', mode: 'verbena', flower: 'purple', alt: 'violet', leaves: 'lance', leafTone: 1, stems: 5, tiers: 2, blooms: 7, height: .58, spread: .31, phase: 5.42, flowerSize: .062 },
  { key: 'lobularia-maritima', match: '스위트앨리섬', mode: 'alyssum', flower: 'white', alt: 'white', leaves: 'needle', leafTone: 2, stems: 6, tiers: 2, blooms: 8, height: .40, spread: .29, phase: .78, flowerSize: .035 },
  { key: 'lobelia-erinus', match: '로벨리아', mode: 'lobelia', flower: 'blue', alt: 'violet', leaves: 'needle', leafTone: 0, stems: 6, tiers: 2, blooms: 8, height: .50, spread: .32, phase: 1.74, flowerSize: .047 },
  { key: 'calendula-officinalis', match: '금잔화', mode: 'calendula', flower: 'orange', alt: 'yellow', leaves: 'oval', leafTone: 1, stems: 4, tiers: 3, blooms: 4, height: .88, spread: .26, phase: 2.54, flowerSize: .115 },
  { key: 'centaurea-cyanus', match: '수레국화', mode: 'cornflower', flower: 'blue', alt: 'violet', leaves: 'needle', leafTone: 0, stems: 4, tiers: 3, blooms: 4, height: 1.03, spread: .28, phase: 3.38, flowerSize: .104 },
];

let textureCache;
async function sharedTextures() {
  textureCache ??= Promise.all([
    // A white map is intentionally multiplied by the green material factor; the ribs remain visible at distance.
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .025) ** 2));
      const ribs = Math.max(0, Math.cos((v * 5.2 - Math.abs(u - .5) * 2.4) * Math.PI)) ** 14;
      const edge = Math.abs(u - .5) * .055;
      const k = .91 + .065 * Math.sin(Math.PI * v) + .055 * midrib + .028 * ribs - edge;
      return [242 * k, 245 * k, 238 * k];
    }, { quality: 87 }),
    texture(128, (u, v) => {
      const striae = Math.sin((u - .5) * (18 + 22 * v)) ** 12;
      const glow = .94 + .06 * Math.sin(v * Math.PI);
      return [248 * (glow - striae * .035), 246 * (glow - striae * .035), 240 * (glow - striae * .035)];
    }, { quality: 87 }),
    texture(128, (u, v) => {
      let spot = 0;
      for (let i = 0; i < 15; i++) {
        const x = .08 + ((i * .38197) % .84), y = .07 + ((i * .2718) % .84), r = .018 + (i % 3) * .009;
        spot = Math.max(spot, Math.exp(-(((u - x) / r) ** 2 + ((v - y) / (r * 1.4)) ** 2) * 1.8));
      }
      const k = .91 + spot * .07 + .018 * Math.sin(u * 100 + v * 43);
      return [244 * k, 238 * k, 215 * k];
    }, { quality: 85 }),
  ]);
  return textureCache;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, vertices, indices, uvs) {
  // Flip an accidentally reversed closed piece before accumulating smooth normals.
  let volume = 0;
  for (let i = 0; i < indices.length; i += 3) volume += dot(vertices[indices[i]], cross(vertices[indices[i + 1]], vertices[indices[i + 2]]));
  if (volume < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const positions = vertices.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    normals.splice(i, 3, ...n);
  }
  const part = { material, positions, normals, uvs: uvs.flat(), indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function frame(normal) {
  const n = unit(normal), ref = Math.abs(n[1]) < .9 ? [0, 1, 0] : [0, 0, 1];
  const x = unit(cross(ref, n));
  return { n, x, z: cross(n, x) };
}

function stem(a, b, radius, material = 0, bend = .012) {
  const axis = unit(sub(b, a)), f = frame(axis), sides = 5, centres = bend ? [a, lerp(a, b, .52), b] : [a, b];
  const vertices = [], indices = [], uvs = [];
  for (let j = 0; j < centres.length; j++) {
    const t = j / (centres.length - 1), c = add(centres[j], mul(f.x, Math.sin(Math.PI * t) * bend));
    for (let i = 0; i < sides; i++) {
      const q = TAU * i / sides, r = radius * (1 - .28 * t);
      vertices.push(add(c, add(mul(f.x, Math.cos(q) * r), mul(f.z, Math.sin(q) * r))));
      uvs.push([i / sides, t]);
    }
  }
  for (let j = 0; j < centres.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a0 = j * sides + i, b0 = j * sides + (i + 1) % sides, c0 = b0 + sides, d0 = a0 + sides;
    indices.push(a0, b0, c0, a0, c0, d0);
  }
  const lo = vertices.length; vertices.push(a, b); uvs.push([.5, 0], [.5, 1]);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides, top = (centres.length - 1) * sides;
    indices.push(lo, j, i, lo + 1, top + i, top + j);
  }
  return mesh(material, vertices, indices, uvs);
}

function oval(c, radii, material, normal = [0, 1, 0], slices = 6, rings = 2) {
  const f = frame(normal), vertices = [add(c, mul(f.n, -radii[1]))], indices = [], uvs = [[.5, 1]];
  for (let j = 1; j <= rings; j++) {
    const lat = Math.PI * j / (rings + 1);
    for (let i = 0; i < slices; i++) {
      const q = TAU * i / slices;
      vertices.push(add(c, add(mul(f.n, -Math.cos(lat) * radii[1]), add(mul(f.x, Math.cos(q) * Math.sin(lat) * radii[0]), mul(f.z, Math.sin(q) * Math.sin(lat) * radii[2])))));
      uvs.push([i / slices, 1 - j / (rings + 1)]);
    }
  }
  const top = vertices.length; vertices.push(add(c, mul(f.n, radii[1]))); uvs.push([.5, 0]);
  for (let i = 0; i < slices; i++) {
    const next = (i + 1) % slices;
    indices.push(0, next + 1, i + 1);
    for (let j = 0; j < rings - 1; j++) {
      const a = 1 + j * slices + i, b = 1 + j * slices + next;
      indices.push(a, b, b + slices, a, b + slices, a + slices);
    }
    const last = 1 + (rings - 1) * slices;
    indices.push(top, last + i, last + next);
  }
  return mesh(material, vertices, indices, uvs);
}

function leaf(base, angle, length, width, kind, material, lift = .18) {
  const direction = unit([Math.cos(angle), lift, Math.sin(angle)]), side = [-Math.sin(angle), 0, Math.cos(angle)];
  const normal = unit(cross(direction, side));
  const count = kind === 'feathery' ? 12 : kind === 'heart' ? 10 : kind === 'broad' ? 10 : 8;
  const vertices = [], indices = [], uvs = [];
  const profile = kind === 'needle'
    ? [0, .26, .55, .82, 1, .82, .55, .26]
    : kind === 'heart'
      ? [0, .32, .62, .78, 1, .78, .62, .32, 0, 0]
      : [0, .25, .52, .80, 1, .80, .52, .25, 0, 0, 0, 0];
  const place = (x, t, depth) => {
    const droop = kind === 'needle' ? .05 : kind === 'broad' || kind === 'heart' ? .11 : .075;
    const y = length * (lift * t - droop * t * t) + Math.sin(Math.PI * t) * width * (kind === 'broad' ? .18 : .12);
    return add(base, add(mul(direction, length * t), add(mul(side, x * width * .5), add([0, y, 0], mul(normal, depth)))));
  };
  const outline = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), x = Math.sin(Math.PI * t) * (kind === 'needle' ? .43 : kind === 'heart' ? .64 - .16 * t : kind === 'broad' ? .70 : .52);
    outline.push([x, t]);
  }
  // The back half is mirrored; using a small rim thickness keeps the leaves readable edge-on.
  vertices.push(place(0, .48, .004)); uvs.push([.5, .48]);
  for (const [x, t] of outline) { vertices.push(place(x, t, 0)); uvs.push([.5 + x * .48, t]); }
  const backCentre = vertices.length; vertices.push(place(0, .48, -.004)); uvs.push([.5, .48]);
  for (const [x, t] of outline) { vertices.push(place(x, t, -.001)); uvs.push([.5 + x * .48, t]); }
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    indices.push(0, i + 1, j + 1, backCentre, backCentre + j + 1, backCentre + i + 1);
    indices.push(i + 1, backCentre + i + 1, backCentre + j + 1, i + 1, backCentre + j + 1, j + 1);
  }
  // Fine divided leaflets give cornflower foliage its own silhouette without a card texture.
  const part = mesh(material, vertices, indices, uvs);
  if (kind === 'feathery') {
    for (const sideSign of [-1, 1]) for (const t of [.30, .52, .72]) {
      const root = place(0, t, .006), a = angle + sideSign * (.72 + t * .12);
      const tip = add(root, [Math.cos(a) * width * .58, .025, Math.sin(a) * width * .58]);
      // The extra leaflets stay short, keeping the species distinct while retaining a full clump.
      leaf(root, a, width * .58, width * .22, 'needle', material, .12);
      stem(root, tip, .0022, 0, 0);
    }
  }
  return part;
}

function petal(c, normal, length, width, angle, material, cup = .16, profile = 'round') {
  const f = frame(normal), vertices = [], indices = [], uvs = [];
  const count = profile === 'narrow' ? 6 : profile === 'fringe' ? 8 : 7;
  const place = (x, t, depth) => {
    const edge = profile === 'narrow' ? .46 : profile === 'fringe' ? (.34 + .25 * t) : (.55 + .15 * t);
    const y = cup * length * Math.sin(Math.PI * t) + (profile === 'fringe' && t > .72 ? Math.sin(t * 45) * length * .035 : 0);
    const radial = add(mul(f.x, Math.cos(angle)), mul(f.z, Math.sin(angle)));
    const across = add(mul(f.x, -Math.sin(angle)), mul(f.z, Math.cos(angle)));
    return add(c, add(mul(radial, length * t), add(mul(across, x * width * edge), add(mul(f.n, y), mul(f.n, depth)))));
  };
  const outline = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1), x = Math.sin(Math.PI * t) * (profile === 'narrow' ? .9 : profile === 'fringe' ? .82 : 1);
    outline.push([x, t]);
  }
  vertices.push(place(0, .48, .004)); uvs.push([.5, .5]);
  for (const [x, t] of outline) { vertices.push(place(x, t, 0)); uvs.push([.5 + x * .47, t]); }
  const back = vertices.length; vertices.push(place(0, .48, -.004)); uvs.push([.5, .5]);
  for (const [x, t] of outline) { vertices.push(place(x, t, 0)); uvs.push([.5 + x * .47, t]); }
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    indices.push(0, i + 1, j + 1, back, back + j + 1, back + i + 1);
    indices.push(i + 1, back + i + 1, back + j + 1, i + 1, back + j + 1, j + 1);
  }
  return mesh(material, vertices, indices, uvs);
}

function rosette(c, normal, radius, petals, material, centreMaterial, { style = 'round', phase = 0 } = {}) {
  for (let i = 0; i < petals; i++) {
    const a = phase + TAU * i / petals;
    const length = radius * (style === 'narrow' ? .92 : style === 'tiny' ? .82 : 1);
    const width = radius * (style === 'narrow' ? .52 : style === 'lobelia' ? .90 : style === 'tiny' ? .70 : .78);
    const petalMaterial = i % 4 === 0 ? (material === 3 ? 4 : material === 4 ? 3 : material) : material;
    petal(c, normal, length, width, a, petalMaterial, style === 'lobelia' ? .12 : .15, style === 'narrow' ? 'narrow' : style === 'fringe' ? 'fringe' : 'round');
  }
  oval(add(c, mul(unit(normal), radius * .10)), [radius * .18, radius * .13, radius * .18], centreMaterial, normal, 6, 2);
}

function crest(c, width, height, depth, material, phase = 0) {
  const front = [], back = [], lobes = 9;
  front.push([-width / 2, -height / 2]);
  for (let i = 0; i <= lobes; i++) {
    const x = -width / 2 + width * i / lobes;
    const y = height * (.35 + .15 * Math.sin(phase + i * 1.7) + .10 * Math.sin(phase * 1.3 + i * 2.9));
    front.push([x, y]);
  }
  front.push([width / 2, -height / 2]);
  for (const [x, y] of front) { back.push([x, y]); }
  const vertices = [];
  for (const [x, y] of front) vertices.push([c[0] + x, c[1] + y, c[2] + depth / 2]);
  for (const [x, y] of back) vertices.push([c[0] + x, c[1] + y, c[2] - depth / 2]);
  const n = front.length, indices = [], uvs = [];
  for (let i = 0; i < n; i++) uvs.push([i / (n - 1), (front[i][1] + height / 2) / height]);
  for (let i = 0; i < n; i++) uvs.push([i / (n - 1), (front[i][1] + height / 2) / height]);
  for (let i = 1; i < n - 1; i++) { indices.push(0, i, i + 1, n, n + i + 1, n + i); }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; indices.push(i, n + i, n + j, i, n + j, j); }
  return mesh(material, vertices, indices, uvs);
}

function budCluster(c, normal, radius, material, alternate = null) {
  for (let i = 0; i < 7; i++) {
    const a = i * 2.399963, r = radius * (.28 + .55 * Math.sqrt((i + .5) / 7));
    const q = add(c, [Math.cos(a) * r, (i % 3 - 1) * radius * .14, Math.sin(a) * r]);
    oval(q, [radius * .30, radius * .43, radius * .30], alternate !== null && i % 4 === 0 ? alternate : material, unit(add(normal, [Math.cos(a) * .18, 0, Math.sin(a) * .18])), 5, 2);
  }
  oval(add(c, mul(normal, radius * .12)), [radius * .34, radius * .36, radius * .34], material, normal, 6, 2);
}

function addBasalLeaves(spec, roots, rand, wide) {
  const count = spec.mode === 'alyssum' || spec.mode === 'lobelia' ? (wide ? 15 : 12) : spec.mode === 'celosia' ? 7 : 6;
  for (let i = 0; i < count; i++) {
    const root = roots[i % roots.length], a = spec.phase + i * 2.399963 + (rand() - .5) * .24;
    const len = (spec.leaves === 'needle' ? .22 : spec.leaves === 'feathery' ? .30 : .25) * (.86 + rand() * .25) * (wide ? 1.05 : 1);
    const width = spec.leaves === 'needle' ? .035 : spec.leaves === 'lance' ? .075 : spec.leaves === 'heart' ? .16 : spec.leaves === 'broad' ? .14 : spec.leaves === 'oval' ? .11 : .052;
    const base = add(root, [Math.cos(a) * .012, .018 + rand() * .018, Math.sin(a) * .012]);
    leaf(base, a, len, width, spec.leaves, i % 5 === 0 ? 2 : 1, .08 + rand() * .10);
  }
}

function addStemLeaves(spec, stalk, rand, wide) {
  const tiers = spec.tiers + (wide && spec.tiers > 2 ? 1 : 0);
  for (let j = 0; j < tiers; j++) {
    const t = .17 + j * (.58 / Math.max(1, tiers - 1)), base = lerp(stalk.base, stalk.top, t);
    const angle = stalk.angle + j * 2.18 + (rand() - .5) * .22;
    const sides = spec.mode === 'begonia' ? 1 : 2;
    for (let side = 0; side < sides; side++) {
      const a = angle + side * Math.PI, scale = 1 - j * .08;
      const length = (spec.leaves === 'needle' ? .19 : spec.leaves === 'broad' || spec.leaves === 'heart' ? .22 : .24) * scale * (.88 + rand() * .22) * (wide ? 1.05 : 1);
      const width = spec.leaves === 'needle' ? .031 : spec.leaves === 'lance' ? .067 : spec.leaves === 'heart' ? .14 : spec.leaves === 'broad' ? .135 : spec.leaves === 'oval' ? .105 : .05;
      leaf(base, a, length, width, spec.leaves, (j + side) % 4 === 0 ? 2 : 1, .20 + j * .035 + rand() * .08);
    }
  }
}

function makeStalks(spec, wide, rand) {
  const rootCount = wide ? (spec.mode === 'alyssum' || spec.mode === 'lobelia' ? 3 : 2) : 1;
  const roots = [];
  for (let i = 0; i < rootCount; i++) {
    const a = spec.phase + i * TAU / rootCount + (rand() - .5) * .2, r = wide ? (i ? spec.spread * .72 : spec.spread * .20) : spec.spread * .12;
    roots.push([Math.cos(a) * r + (wide && i === 1 ? .045 : 0), .002, Math.sin(a) * r]);
  }
  const stalks = [], count = spec.stems + (wide ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const root = roots[i % roots.length], a = spec.phase + i * 2.399963 + (rand() - .5) * .42;
    const r = spec.spread * (wide ? (.62 + rand() * .42) : (.42 + rand() * .35));
    const h = spec.height * (i === 0 ? .98 : .73 + rand() * .19) * (wide && i === count - 1 ? .86 : 1);
    const top = [root[0] + Math.cos(a) * r, h, root[2] + Math.sin(a) * r * (wide ? .85 : .72)];
    stem(root, top, spec.mode === 'crest' ? .009 : .006, 0, .012 + rand() * .012);
    stalks.push({ base: root, top, angle: a });
  }
  return { roots, stalks };
}

function bloomNormal(angle, tilt = .22) { return unit([Math.cos(angle) * tilt, .82, Math.sin(angle) * tilt + .18]); }

function grow(spec, wide, rand) {
  const { roots, stalks } = makeStalks(spec, wide, rand);
  addBasalLeaves(spec, roots, rand, wide);
  for (const stalk of stalks) addStemLeaves(spec, stalk, rand, wide);
  const addOpen = (stalk, i, style = 'round', petals = 5, scale = 1) => {
    const c = stalk.top, n = bloomNormal(stalk.angle, style === 'narrow' ? .16 : .28);
    rosette(c, n, spec.flowerSize * scale, petals, 3, 5, { style, phase: stalk.angle + i * .43 });
  };

  if (spec.mode === 'impatiens') {
    for (const [i, stalk] of stalks.entries()) {
      addOpen(stalk, i, 'round', 5, .92 + rand() * .16);
      if (i % 2 === 0) {
        const budAt = lerp(stalk.base, stalk.top, .72), bud = add(budAt, [Math.cos(stalk.angle + 1.2) * .08, .08, Math.sin(stalk.angle + 1.2) * .08]);
        stem(budAt, bud, .003, 0, .008); oval(bud, [.027, .044, .027], 4, bloomNormal(stalk.angle, .1), 5, 2);
      }
    }
  } else if (spec.mode === 'begonia') {
    for (const [i, stalk] of stalks.entries()) {
      addOpen(stalk, i, i % 2 ? 'round' : 'lobelia', 4, .82 + rand() * .15);
      if (i % 2 === 0) addOpen({ ...stalk, top: add(stalk.top, [Math.cos(stalk.angle + 1) * .07, -.08, Math.sin(stalk.angle + 1) * .07]) }, i + 1, 'round', 4, .67);
    }
  } else if (spec.mode === 'crest') {
    for (const [i, stalk] of stalks.entries()) {
      const c = add(stalk.top, [0, -.02, 0]);
      crest(c, spec.flowerSize * 1.72, spec.flowerSize * 1.46, spec.flowerSize * .48, i % 3 ? 3 : 4, stalk.angle + i);
      stem(lerp(stalk.base, stalk.top, .82), c, .004, 0, .006);
      oval(add(c, [0, -spec.flowerSize * .28, 0]), [spec.flowerSize * .22, spec.flowerSize * .24, spec.flowerSize * .18], 5, [0, 1, 0], 5, 2);
    }
  } else if (spec.mode === 'plume') {
    for (const [i, stalk] of stalks.entries()) {
      const count = 6 + (wide ? 1 : 0);
      for (let j = 0; j < count; j++) {
        const t = .56 + j * .065, a = stalk.angle + j * 2.399963, at = lerp(stalk.base, stalk.top, t);
        const q = add(at, [Math.cos(a) * spec.flowerSize * (.42 - j * .035), .012, Math.sin(a) * spec.flowerSize * (.42 - j * .035)]);
        oval(q, [spec.flowerSize * .34, spec.flowerSize * (.47 - j * .025), spec.flowerSize * .28], j % 4 === 0 ? 4 : 3, unit([Math.cos(a) * .25, 1, Math.sin(a) * .25]), 5, 2);
      }
      oval(stalk.top, [spec.flowerSize * .24, spec.flowerSize * .55, spec.flowerSize * .24], 4, [0, 1, 0], 5, 2);
    }
  } else if (spec.mode === 'globe') {
    for (const [i, stalk] of stalks.entries()) budCluster(stalk.top, [0, 1, 0], spec.flowerSize * (1 + rand() * .12), i % 3 ? 3 : 4, i % 3 ? 4 : 3);
  } else if (spec.mode === 'salvia') {
    for (const [i, stalk] of stalks.entries()) {
      const count = 5 + (wide ? 1 : 0);
      for (let j = 0; j < count; j++) {
        const t = .58 + j * .07, at = lerp(stalk.base, stalk.top, t), a = stalk.angle + (j % 2 ? Math.PI : 0) + .18;
        const q = add(at, [Math.cos(a) * .035, .005, Math.sin(a) * .035]);
        rosette(q, bloomNormal(a, .11), spec.flowerSize * (.88 - j * .035), 2, j % 3 === 0 ? 4 : 3, 5, { style: 'lobelia', phase: a });
      }
    }
  } else if (spec.mode === 'verbena') {
    for (const [i, stalk] of stalks.entries()) {
      const branchCount = wide ? 2 : 3;
      for (let j = 0; j < branchCount; j++) {
        const a = stalk.angle + j * 2.399963, at = lerp(stalk.base, stalk.top, .67 + j * .075), c = add(at, [Math.cos(a) * .075, .035 + j * .008, Math.sin(a) * .075]);
        stem(at, c, .0028, 0, .006); rosette(c, bloomNormal(a, .18), spec.flowerSize * (.84 + rand() * .16), 5, 3, 5, { phase: a + j });
      }
    }
  } else if (spec.mode === 'alyssum') {
    for (const [i, stalk] of stalks.entries()) {
      for (let j = 0; j < 2; j++) {
        const a = stalk.angle + j * 2.1, at = lerp(stalk.base, stalk.top, .50 + j * .12), c = add(at, [Math.cos(a) * .045, .035 + rand() * .025, Math.sin(a) * .045]);
        stem(at, c, .0024, 0, .004); rosette(c, bloomNormal(a, .12), spec.flowerSize * (.85 + rand() * .18), 4, 3, 5, { style: 'tiny', phase: a });
      }
    }
  } else if (spec.mode === 'lobelia') {
    for (const [i, stalk] of stalks.entries()) {
      const branchCount = wide ? 2 : 3;
      for (let j = 0; j < branchCount; j++) {
        const a = stalk.angle + j * 2.1, at = lerp(stalk.base, stalk.top, .52 + j * .12), c = add(at, [Math.cos(a) * .065, .04 + rand() * .02, Math.sin(a) * .065]);
        stem(at, c, .0024, 0, .005); rosette(c, bloomNormal(a, .24), spec.flowerSize * (.92 + rand() * .14), 3, 3, 5, { style: 'lobelia', phase: a });
      }
    }
  } else if (spec.mode === 'calendula') {
    for (const [i, stalk] of stalks.entries()) {
      rosette(stalk.top, bloomNormal(stalk.angle, .34), spec.flowerSize * (1 + rand() * .14), 10, i % 3 ? 3 : 4, 6, { phase: stalk.angle, style: 'round' });
    }
  } else if (spec.mode === 'cornflower') {
    for (const [i, stalk] of stalks.entries()) {
      rosette(stalk.top, bloomNormal(stalk.angle, .28), spec.flowerSize * (1 + rand() * .12), 10, i % 3 ? 3 : 4, 6, { phase: stalk.angle, style: 'fringe' });
      const lower = lerp(stalk.base, stalk.top, .70), bud = add(lower, [Math.cos(stalk.angle + 1.1) * .07, .055, Math.sin(stalk.angle + 1.1) * .07]);
      stem(lower, bud, .0028, 0, .008); oval(bud, [.024, .036, .024], 4, bloomNormal(stalk.angle, .18), 5, 2);
    }
  }
}

function fitToCatalog(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [Number(row.w), Number(row.h), Number(row.d)];
  const scale = target.map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - centre[k]) * scale[k];
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.name.includes(s.match) || row.short.includes(s.key));
  if (!spec) throw new Error(`nat029: unknown species ${row.name} (${row.short})`);
  const wide = /넓게 퍼진|비대칭/.test(row.name) || /-002-v1$/.test(row.short);
  const rand = random(hash(`${spec.key}|${row.short}|${wide ? 'wide' : 'compact'}`));
  const start = allParts().length;
  grow(spec, wide, rand);
  const parts = allParts().slice(start);
  fitToCatalog(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat029 ${row.short}: ${points} points exceeds 2500`);
  const leaf = GREENS[spec.leafTone], young = mix(leaf, GREENS[(spec.leafTone + 1) % GREENS.length], .32), stemColor = pigment(mix(P.sage, P.teal, .08), 2.2, .68);
  const bloom = FLOWERS[spec.flower], bloomAlt = FLOWERS[spec.alt];
  return {
    materials: [
      { name: `${spec.key} soft green stems`, texture: 0, color: linear(stemColor) },
      { name: `${spec.key} veined foliage`, texture: 0, color: linear(leaf) },
      { name: `${spec.key} young leaf tips`, texture: 0, color: linear(young) },
      { name: `${spec.key} clear flower colour`, texture: 1, color: linear(bloom) },
      { name: `${spec.key} flower variation`, texture: 1, color: linear(bloomAlt) },
      { name: `${spec.key} warm flower centres`, texture: 2, color: linear(pigment(mix(P.butter, P.brass, .18), 2.35, .88)) },
      { name: `${spec.key} deep flower detail`, texture: 2, color: linear(pigment(mix(P.clay, P.navy, .18), 2.0, .62)) },
    ],
    textures: await sharedTextures(),
    bake: { rays: 32, far: Math.min(.12, Number(row.h) * .16), strength: .28 },
  };
}
