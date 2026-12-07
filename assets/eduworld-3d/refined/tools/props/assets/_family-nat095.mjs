// 암석 군집: twelve source-matched rock gardens, generated without ground plates.
// Ring meshes keep broad, gently weathered forms inexpensive enough to repeat.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
const shade = (a, t) => a.map((v) => v * t);
const multiply = (a, b) => a.map((v, k) => v * b[k] / 255);
const unit = (a) => { const d = Math.hypot(...a) || 1; return a.map((v) => v / d); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((v, k) => v - b[k]);

function hash(text) {
  let value = 2166136261;
  for (const c of text) value = Math.imul(value ^ c.codePointAt(0), 16777619);
  return value >>> 0;
}
function random(seed) {
  let n = seed >>> 0;
  return () => { n += 0x6D2B79F5; let a = Math.imul(n ^ n >>> 15, 1 | n); a ^= a + Math.imul(a ^ a >>> 7, 61 | a); return ((a ^ a >>> 14) >>> 0) / 4294967296; };
}

// Layout entries: centre x/z, footprint width/depth, height (source metres).
// Each whole group is fitted to its own catalog dimensions after detailing.
const FORMS = [
  { type: 'crag', color: mix(mix(P.steel, P.sage, .42), P.warmGrey, .1), rocks: [
    [.7445, .0801, 1.4651, .9317, .6322], [-.7485, .533, 1.4573, .8989, .8483], [-.1075, -.5386, 1.4201, .8876, .6253],
  ] },
  { type: 'crag', color: mix(mix(P.steel, P.charcoal, .18), P.sage, .25), rocks: [
    [-.79, .17, .89, .90, .3777], [-.49, -.22, .96, .84, .6392], [-.21, .06, 1.12, .94, .7497],
    [.27, .22, .9259, .8789, .6262], [.08, -.29, .86, .82, .6658], [.75, -.21, 1.0856, 1.0, .403], [.58, .25, 1.05, .93, .6008],
  ] },
  { type: 'boulder', color: mix(P.sand, P.brass, .42), rocks: [
    [.8677, .0825, 1.1405, .9768, .6794], [-.67, .4796, 1.3566, .84, .6978], [.0347, -.5539, .9999, .9657, .571],
    [.4905, .6159, .79, .66, .31], [-.9126, -.0174, .81, .88, .34], [.7084, -.2389, .74, .65, .28],
  ] },
  { type: 'tier', color: mix(P.sand, P.sage, .35), rocks: [
    [.923, .1147, 1.1296, 1.1126, .6138], [-.7312, .5528, 1.2817, 1.0609, .5768], [.0542, -.5735, 1.1519, 1.0657, .5149],
    [.4968, .6233, .9391, .9663, .3896], [-.9491, -.042, 1.0773, .8458, .6243], [.7361, -.2341, 1.2362, 1.0781, .5983],
  ] },
  { type: 'column', color: mix(mix(P.steel, P.navy, .25), P.teal, .15), rocks: [
    [.8634, .016, .6407, .5493, 1.4507], [-.6658, .4494, .6206, .6384, 1.1085], [.0449, -.62, .6409, .6185, 1.072],
    [.5104, .5152, .6198, .6308, 1.2312], [-.8849, -.1188, .5978, .5917, 1.4047], [.7422, -.3165, .6438, .6246, 1.4729], [-.2747, .6418, .6314, .5751, 1.3564],
  ] },
  { type: 'pebble', color: shade(mix(P.steel, P.sage, .35), .96), rocks: [
    [.8965, .0256, 1.2219, .9996, .5818], [-.6494, .4273, 1.0132, .8367, .3856], [.0836, -.6016, 1.0462, 1.1057, .7304],
    [.5448, .5224, 1.2975, 1.0114, .6912], [-.8685, -.1315, 1.3175, 1.1104, .3807], [.7298, -.3312, 1.2532, .8708, .8207],
    [-.2349, .5968, 1.354, 1.1151, .8006], [-.4132, -.5816, 1.413, .9398, .8327], [.8131, .2637, 1.4487, .7779, .8498], [-.8317, .325, 1.4115, 1.0528, .725],
  ] },
  // Despite its catalog name, the reference is distinctly sage-grey; retain it.
  { type: 'crag', color: mix(mix(P.steel, P.sage, .45), P.teal, .05), rocks: [
    [.8051, -.02, 1.5098, 1.2653, .4972], [-.7606, .4145, 1.2716, .8748, .5863], [-.0042, -.685, 1.2263, .9594, .7639],
    [.4797, .4527, .9088, 1.135, .6268], [-.9659, -.1472, 1.1883, 1.1854, .4851], [.6532, -.3431, .9363, 1.1597, .8065],
    [-.2961, .6283, 1.1939, 1.1501, .4982], [-.4621, -.6334, 1.5155, 1.1399, .736],
  ] },
  { type: 'moss', color: mix(P.sand, P.warmGrey, .4), rocks: [
    [.9738, .0852, 1.2451, .9279, .6351], [-.6055, .5247, .9042, .9262, .3647], [.1567, -.6106, 1.0545, .8431, .5048],
    [.5913, .5827, 1.2022, .8989, .5737], [-.8488, -.0426, 1.4952, .9816, .4111],
  ] },
  { type: 'crag', color: mix(P.sage, P.charcoal, .08), rocks: [
    [.7023, -.019, 1.5623, .9873, .5993], [-.874, .4281, 1.2187, .8824, .5577], [-.1218, -.6652, .9923, .844, .823], [.3513, .5099, 1.1248, 1.1545, .738],
  ] },
  { type: 'boulder', color: mix(P.warmGrey, P.sand, .22), rocks: [
    [.8787, -.0645, 1.4077, .9701, .6435], [-.649, .4371, 1.5105, 1.1641, .5649], [.085, -.7191, 1.1222, .8942, .7327],
    [.5618, .4909, 1.2991, .9354, .8279], [-.8763, -.1494, 1.4124, 1.0832, .514], [.7949, -.446, 1.3679, .8541, .7408], [-.2534, .5519, .81, .82, .3834],
  ] },
  { type: 'slab', color: mix(mix(P.sand, P.warmGrey, .17), P.brass, .1), rocks: [
    [.9049, .054, 1.1281, .8638, .2], [-.6896, .5162, 1.0214, .7832, .2], [.0857, -.5789, 1.1991, .8613, .2],
    [.5237, .5732, 1.147, .8726, .2], [-.9034, -.036, 1.1312, .8777, .2], [.7825, -.2778, 1.1402, .8232, .2],
  ] },
  { type: 'shelf', color: mix(mix(P.sand, P.warmGrey, .2), P.brass, .1), rocks: [
    [.8849, .0836, 1.0418, .7974, .2], [-.6788, .5107, 1.0748, .9164, .2], [.0803, -.5843, 1.0738, .7973, .2],
    [.5725, .5784, 1.1242, .809, .2], [-.8687, -.0577, 1.074, .8272, .2],
  ] },
];

const PROFILES = {
  boulder: [[0, .66], [.07, .84], [.23, .97], [.47, 1], [.70, .90], [.87, .71], [.97, .42], [1, .20]],
  crag: [[0, .72], [.06, .87], [.22, .99], [.48, 1], [.74, .87], [.90, .65], [.98, .40], [1, .27]],
  pebble: [[0, .62], [.07, .83], [.23, .97], [.45, 1], [.69, .91], [.87, .72], [.97, .42], [1, .17]],
  tier: [[0, .77], [.09, .94], [.29, 1], [.48, .97], [.69, .88], [.84, .72], [.96, .54], [1, .31]],
  column: [[0, .79], [.035, .93], [.12, 1], [.35, .98], [.73, .81], [.93, .65], [.985, .57], [1, .51]],
  slab: [[0, .80], [.12, .94], [.32, 1], [.65, .99], [.87, .92], [.98, .78], [1, .50]],
  shelf: [[0, .84], [.13, .97], [.32, 1], [.64, 1], [.86, .95], [.98, .84], [1, .64]],
};

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function part(material, positions, indices, uvs, normals) {
  if (!normals) {
    normals = positions.map(() => 0);
    for (let i = 0; i < indices.length; i += 3) {
      const ids = indices.slice(i, i + 3), ps = ids.map((id) => positions.slice(id * 3, id * 3 + 3));
      const n = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
      for (const id of ids) for (let k = 0; k < 3; k++) normals[id * 3 + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const p = { material, positions, indices, uvs, normals, box: bounds(positions) };
  allParts().push(p);
  return p;
}

function stone(layout, type, material, seed) {
  const [cx, cz, width, depth, height] = layout, rng = random(seed);
  const profile = PROFILES[type === 'moss' ? 'boulder' : type];
  const segments = type === 'pebble' ? 16 : type === 'column' ? 12 : 14;
  const phase = rng() * TAU, phase2 = rng() * TAU, leanX = (rng() - .5) * .22, leanZ = (rng() - .5) * .19;
  const angles = Array.from({ length: segments }, (_, s) => type === 'column' ? (Math.floor(s / 2) + (s % 2 ? .095 : -.095)) / 6 * TAU : s / segments * TAU);
  const raw = [];
  for (const [t, radius] of profile) for (const a of angles) {
    const shape = 1 + (type === 'crag' ? .11 : .066) * Math.sin(a * 3 + phase) + .038 * Math.cos(a * 5 + phase2) + .025 * Math.sin(a * 2 - t * 3 + phase2);
    const r = radius * shape;
    const shoulder = type === 'column' || type === 'slab' || type === 'shelf' ? 0 : Math.sin(a * 2 + phase2) * Math.sin(t * Math.PI) * .055;
    raw.push([Math.cos(a) * r + leanX * t, t + shoulder, Math.sin(a) * r + leanZ * t]);
  }
  const b = bounds(raw.flat()), pos = raw.flatMap((p) => [
    cx + ((p[0] - b.min[0]) / (b.max[0] - b.min[0]) - .5) * width,
    p[1] * height,
    cz + ((p[2] - b.min[2]) / (b.max[2] - b.min[2]) - .5) * depth,
  ]);
  const bottom = pos.length / 3;
  pos.push(cx, 0, cz);
  const top = pos.length / 3, last = pos.length - segments * 3 - 3;
  const capX = Array.from({ length: segments }, (_, s) => pos[last + s * 3]).reduce((a, b) => a + b) / segments;
  const capZ = Array.from({ length: segments }, (_, s) => pos[last + s * 3 + 2]).reduce((a, b) => a + b) / segments;
  pos.push(capX, height, capZ);
  const idx = [];
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < segments; s++) {
    const a = j * segments + s, b = j * segments + (s + 1) % segments, c = b + segments, d = a + segments;
    idx.push(a, d, b, b, d, c);
  }
  for (let s = 0; s < segments; s++) {
    const next = (s + 1) % segments, upper = (profile.length - 1) * segments;
    idx.push(bottom, s, next, top, upper + next, upper + s);
  }
  const uvShift = rng() * 5, uv = [];
  for (let i = 0; i < pos.length; i += 3) uv.push(pos[i] * .72 + pos[i + 2] * .23 + uvShift, pos[i + 2] * .71 - pos[i + 1] * .52 + uvShift);
  const mesh = part(material, pos, idx, uv);
  return { mesh, profile, segments, cx, cz, width, depth, height };
}

// Interpolate the actual triangles, so opaque surface markings never hover.
function surface(rock, angle, t, offset = .0016) {
  const { mesh, profile, segments } = rock;
  const wrapped = ((angle / TAU) % 1 + 1) % 1 * segments;
  const s = Math.floor(wrapped), u = wrapped - s;
  let j = profile.findIndex((p) => p[0] >= t) - 1;
  j = Math.max(0, Math.min(profile.length - 2, j));
  const v = Math.max(0, Math.min(1, (t - profile[j][0]) / (profile[j + 1][0] - profile[j][0])));
  const a = j * segments + s, b = j * segments + (s + 1) % segments, c = b + segments, d = a + segments;
  const ids = u + v <= 1 ? [a, b, d] : [c, d, b];
  const weights = u + v <= 1 ? [1 - u - v, u, v] : [u + v - 1, 1 - u, 1 - v];
  const pos = [0, 1, 2].map((k) => ids.reduce((sum, id, i) => sum + mesh.positions[id * 3 + k] * weights[i], 0));
  const n = unit([0, 1, 2].map((k) => ids.reduce((sum, id, i) => sum + mesh.normals[id * 3 + k] * weights[i], 0)));
  return { p: pos.map((x, k) => x + n[k] * offset), n };
}

function vein(rock, material, angle, span, t0, t1, width, seed) {
  const rng = random(seed), phase = rng() * TAU, steps = 8, strip = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps, a = angle + span * f, t = t0 + (t1 - t0) * f + Math.sin(f * 12 + phase) * .018;
    const half = width / rock.height * (.5 + Math.sin(Math.PI * f) * .5);
    strip.push([[a, Math.max(.03, Math.min(.97, t - half))], [a, Math.max(.03, Math.min(.97, t + half))]]);
  }
  const mesh = { pos: [], normals: [], uv: [], idx: [] };
  for (let i = 0; i < steps; i++) stampPolygon(rock, [strip[i][0], strip[i + 1][0], strip[i + 1][1], strip[i][1]], mesh, .0018);
  registerMarking(rock, material, mesh);
}

function registerMarking(rock, material, mesh) {
  if (!mesh.pos.length) return;
  const marking = part(material, mesh.pos, mesh.idx, mesh.uv, mesh.normals);
  marking.decal = true;
  marking.surfaceParent = rock.mesh;
  marking.box = rock.mesh.box;
}

function stampPolygon(rock, outline, mesh, offset) {
  // Clip opaque markings to the actual triangles rather than bridging creases.
  const { pos, normals, uv, idx } = mesh;
  const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  function clip(triangle) {
    let polygon = triangle;
    for (let edge = 0; edge < outline.length && polygon.length; edge++) {
      const a = outline[edge], b = outline[(edge + 1) % outline.length], clipped = [];
      for (let i = 0; i < polygon.length; i++) {
        const p = polygon[i], q = polygon[(i + 1) % polygon.length], sp = side(a, b, p), sq = side(a, b, q);
        if (sp >= -1e-10) clipped.push(p);
        if ((sp >= 0) !== (sq >= 0)) { const f = sp / (sp - sq); clipped.push(p.map((v, k) => v + (q[k] - v) * f)); }
      }
      polygon = clipped;
    }
    return polygon;
  }
  const minA = Math.min(...outline.map((p) => p[0])), maxA = Math.max(...outline.map((p) => p[0]));
  const minT = Math.min(...outline.map((p) => p[1])), maxT = Math.max(...outline.map((p) => p[1]));
  const s0 = Math.floor(minA / TAU * rock.segments), s1 = Math.ceil(maxA / TAU * rock.segments);
  for (let j = 0; j < rock.profile.length - 1; j++) {
    const low = rock.profile[j][0], high = rock.profile[j + 1][0];
    if (high < minT || low > maxT) continue;
    for (let s = s0; s <= s1; s++) {
      const a = s / rock.segments * TAU, b = (s + 1) / rock.segments * TAU;
      for (const triangle of [[[a, low], [a, high], [b, low]], [[b, low], [a, high], [b, high]]]) {
        const poly = clip(triangle);
        if (poly.length < 3) continue;
        const base = pos.length / 3;
        for (const [aa, tt] of poly) {
          const q = surface(rock, aa, tt, offset);
          pos.push(...q.p); normals.push(...q.n);
          uv.push(q.p[0] * 2.1 + q.p[2] * .3, q.p[2] * 1.7 + q.p[1] * 1.8);
        }
        for (let k = 1; k < poly.length - 1; k++) idx.push(base, base + k, base + k + 1);
      }
    }
  }
}

function patch(rock, material, angle, t, angularRadius, verticalRadius, seed, segments = 18) {
  const rng = random(seed), phase = rng() * TAU;
  const outline = Array.from({ length: segments }, (_, s) => {
    const a = s / segments * TAU, r = 1 + .035 * Math.sin(a * 3 + phase) + .01 * Math.cos(a * 5 + phase);
    return [angle + Math.cos(a) * angularRadius * r, Math.max(.015, Math.min(.975, t + Math.sin(a) * verticalRadius * r))];
  });
  const mesh = { pos: [], normals: [], uv: [], idx: [] };
  stampPolygon(rock, outline, mesh, material === 6 ? .0036 : .0025);
  registerMarking(rock, material, mesh);
}

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(256, (u, v) => {
      const cloud = (fbm(u, v, 5, 9501, 3) - .5) * .07;
      const grain = (noise(u, v, 128, 9509) - .5) * .032;
      const speck = noise(u, v, 96, 9513);
      const fine = speck > .975 ? -.09 : speck < .02 ? .035 : 0;
      return shade(P.white, 1 + cloud + grain + fine);
    }, { quality: 86 }),
    texture(128, (u, v) => {
      const pores = noise(u, v, 48, 9521), mottling = (fbm(u, v, 6, 9523, 3) - .5) * .085;
      return shade(P.white, 1 + mottling - (pores > .85 ? (pores - .85) * .65 : 0));
    }, { quality: 86 }),
  ]);
  return sharedTextures;
}

function factor(color) {
  const linear = (v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
  return color.map((v, k) => Math.min(1, linear(v) / linear(P.white[k]))).concat(1);
}

function fitToCatalog(row, parts) {
  const b = bounds(parts.filter((p) => !p.decal).flatMap((p) => p.positions)), size = [row.w, row.h, row.d];
  const scale = size.map((v, k) => v / (b.max[k] - b.min[k]));
  const center = [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        let value = (p.positions[i + k] - center[k]) * scale[k];
        if (p.decal) value = Math.max(k === 1 ? .00005 : -size[k] / 2 + .00005, Math.min(k === 1 ? size[k] - .00005 : size[k] / 2 - .00005, value));
        p.positions[i + k] = value;
      }
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
  for (const p of parts) if (p.surfaceParent) p.box = p.surfaceParent.box;
}

export default async function make(row) {
  const index = Number(row.short.match(/rock-cluster-(\d+)-/)?.[1]) - 1;
  const form = FORMS[index];
  if (!form) throw new Error(`Unknown nat095 rock: ${row.short}`);
  const start = allParts().length, seed = hash(`${row.name}/${row.short}`), rng = random(seed);
  const base = form.color;
  const materials = [
    { name: 'Natural stone · mineral grain', color: factor(base), texture: form.type === 'column' ? 1 : 0 },
    { name: 'Natural stone · warmer face', color: factor(mix(base, P.sand, .16)), texture: 0 },
    { name: 'Natural stone · shaded variation', color: factor(shade(base, .94)), texture: 0 },
    { name: 'Worn mineral seams', color: factor(mix(base, P.cream, .39)), texture: 0 },
    { name: 'Fine weathering creases', color: factor(shade(base, .72)), texture: 1 },
    { name: 'Soft olive moss', color: factor(multiply(P.sage, P.sage)), texture: 1 },
    { name: 'Young moss tips', color: factor(mix(multiply(P.sage, P.sage), P.sage, .31)), texture: 1 },
  ];
  form.rocks.forEach((layout, i) => {
    const rockSeed = hash(`${seed}/stone/${i}`), rock = stone(layout, form.type, i % 3, rockSeed);
    const angle = .35 + rng() * 1.9;
    const flat = form.type === 'slab' || form.type === 'shelf';
    vein(rock, 3, angle, .8 + rng() * .65, .38 + rng() * .15, .77 + rng() * .10, flat ? .0035 : .006, rockSeed + 1);
    if (i % 2 === 0) vein(rock, 4, angle + 2.3, .35 + rng() * .5, .69, .85, .003, rockSeed + 7);
    if (form.type === 'tier' || form.type === 'column') {
      vein(rock, 4, -.8 + rng() * .3, 2.3, .34 + rng() * .1, .38 + rng() * .1, .004, rockSeed + 11);
    }
    if (form.type === 'moss') {
      const mossAngle = angle - .1 + rng() * .3, mossT = .75 + rng() * .065;
      patch(rock, 5, mossAngle, mossT, .53 + rng() * .20, .12 + rng() * .045, rockSeed + 17);
      patch(rock, 6, mossAngle + .22, mossT + .055, .27 + rng() * .12, .055 + rng() * .02, rockSeed + 21);
      patch(rock, 5, mossAngle + 1.04, mossT - .11, .16 + rng() * .08, .065, rockSeed + 25);
    }
    if (form.type === 'tier') {
      vein(rock, 3, -.45, 1.5 + rng() * .4, .65, .71, .003, rockSeed + 33);
    }
    if (form.type === 'shelf') {
      vein(rock, 4, -.45, 1.6, .40, .45, .0018, rockSeed + 35);
    }
    if (form.type === 'column') for (let j = 0; j < 4; j++) {
      patch(rock, 4, .3 + rng() * 2.2, .25 + rng() * .56, .025 + rng() * .018, .006 + rng() * .004, rockSeed + j + 29, 6);
    }
  });
  fitToCatalog(row, allParts().slice(start));
  return { materials, textures: await textures(), bake: { strength: .36, far: Math.max(.14, Math.min(.3, row.h * .24)), rays: 40 } };
}
