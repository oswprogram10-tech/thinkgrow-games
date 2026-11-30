// Twelve sedges/rushes, each with a paired and an expanded colony.
// Closed, opaque leaf lenses and culms: no alpha cards, ground mats, or labels.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, s) => a.map(v => v * s);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function hash(s) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
function random(seed) {
  let n = seed >>> 0;
  return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
}

// Colours are darker/saturated botanical shades of the shared palette. Convert
// sRGB pigments to linear material factors to retain their natural green in game.
function pigment(a, b, t, shade = 1, saturation = 1) {
  const c = mix(a, b, t), mean = c.reduce((s, v) => s + v, 0) / 3;
  return c.map(v => {
    const x = clamp((mean + (v - mean) * saturation) * shade / 255, 0, 1);
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  }).concat(1);
}

const SPECIES = {
  'carex-vesicaria':     { type: 'bottle', green: .06, shade: .70, sat: 2.5, blades: 13, width: .028, reach: .31, leafH: .90, arch: .24, stalks: 3, head: .095, gold: .10, phase: .18 },
  'carex-rostrata':      { type: 'bottle', green: .66, shade: .75, sat: 2.2, blades: 12, width: .022, reach: .29, leafH: .96, arch: .16, stalks: 3, head: .112, gold: .42, phase: .74 },
  'carex-scoparia':      { type: 'broom', green: .18, shade: .68, sat: 2.5, blades: 13, width: .021, reach: .34, leafH: .78, arch: .30, stalks: 3, head: .047, gold: .85, phase: 1.17 },
  'carex-cherokeensis':  { type: 'weeping', green: .25, shade: .61, sat: 2.8, blades: 14, width: .026, reach: .33, leafH: .86, arch: .37, stalks: 3, head: .075, gold: .19, phase: 2.02 },
  'carex-appalachica':   { type: 'airy', green: .09, shade: .76, sat: 2.4, blades: 15, width: .013, reach: .39, leafH: .70, arch: .40, stalks: 3, head: .021, gold: .59, phase: 2.65 },
  'carex-eburnea':       { type: 'ivory', green: .55, shade: .83, sat: 2.0, blades: 14, width: .011, reach: .37, leafH: .67, arch: .43, stalks: 3, head: .027, gold: .34, phase: 3.14 },
  'carex-plantaginea':   { type: 'broad', green: .16, shade: .63, sat: 2.7, blades: 9, width: .061, reach: .31, leafH: .90, arch: .27, stalks: 2, head: .022, gold: .49, phase: 3.83 },
  'carex-siderosticta':  { type: 'broad', green: .02, shade: .74, sat: 2.6, blades: 8, width: .075, reach: .34, leafH: .82, arch: .36, stalks: 2, head: .025, gold: .24, phase: 4.56 },
  'juncus-effusus':     { type: 'rush', green: .10, shade: .68, sat: 2.4, blades: 17, width: .012, reach: .17, leafH: 1.08, arch: .04, stalks: 3, head: .025, gold: .68, phase: .44 },
  'juncus-inflexus':    { type: 'rush', green: .72, shade: .72, sat: 2.0, blades: 15, width: .013, reach: .14, leafH: 1.12, arch: .02, stalks: 3, head: .028, gold: .85, phase: 1.93 },
  'juncus-patens':      { type: 'rush', green: .82, shade: .87, sat: 1.6, blades: 16, width: .013, reach: .22, leafH: 1.03, arch: .06, stalks: 3, head: .030, gold: .76, phase: 3.39 },
  'juncus-tenuis':      { type: 'fine-rush', green: .08, shade: .76, sat: 2.7, blades: 13, width: .008, reach: .23, leafH: .87, arch: .09, stalks: 3, head: .019, gold: .56, phase: 5.17 },
};

let textureCache;
function sharedTextures() {
  return textureCache ??= Promise.all([
    // Ivory modulation only: the same image serves every species and every leaf.
    texture(128, (u, v) => {
      const ridge = Math.exp(-(((u - .5) / .045) ** 2));
      const pleats = Math.cos(u * TAU * 7) * .016 + Math.cos(u * TAU * 17 + Math.sin(v * 10)) * .008;
      const vein = Math.max(0, Math.cos(v * 105 - Math.abs(u - .5) * 23)) ** 18 * .025;
      const edge = Math.abs(u - .5) > .45 ? -.035 : 0;
      const k = .94 + .045 * ridge + pleats - vein + edge + .018 * v;
      return mul(PALETTE.ivory, k);
    }, { quality: 88 }),
    // Alternating little seed scales and a brighter seam, baked into opaque RGB.
    texture(128, (u, v) => {
      const row = Math.floor(v * 12), x = ((u * 8 + (row % 2) * .5) % 1) - .5;
      const y = ((v * 12) % 1) - .5;
      const seam = Math.abs(x) + Math.abs(y) * .7 > .60;
      const rib = Math.cos(u * TAU * 6) * .018;
      return mul(PALETTE.ivory, (seam ? .76 : .94) + rib + Math.max(0, .28 - Math.hypot(x, y)) * .17);
    }, { quality: 86 }),
  ]);
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

// A smooth closed generalized cylinder, also used for flattened leaf lenses.
// The winding is checked against the normal so back/low views remain solid.
function sweep(material, centers, radii, { sides = 5, flat = 1, side = null, uvLeaf = false } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < centers.length; j++) {
    const tangent = unit(sub(centers[Math.min(j + 1, centers.length - 1)], centers[Math.max(0, j - 1)]));
    const axis = side ? unit(sub(side, mul(tangent, side.reduce((s, v, i) => s + v * tangent[i], 0)))) : unit(cross(Math.abs(tangent[1]) > .9 ? [1, 0, 0] : [0, 1, 0], tangent));
    const up = unit(cross(tangent, axis));
    for (let k = 0; k < sides; k++) {
      const a = TAU * k / sides, ca = Math.cos(a), sa = Math.sin(a);
      positions.push(...add(centers[j], add(mul(axis, ca * radii[j]), mul(up, sa * radii[j] * flat))));
      normals.push(...unit(add(mul(axis, ca), mul(up, sa / flat))));
      uvs.push(uvLeaf ? .5 + ca * .49 : k / sides, j / (centers.length - 1));
    }
  }
  const tri = (a, b, c) => {
    const p = positions.slice(a * 3, a * 3 + 3), q = positions.slice(b * 3, b * 3 + 3), r = positions.slice(c * 3, c * 3 + 3);
    const n = cross(sub(q, p), sub(r, p));
    const normal = add(add(normals.slice(a * 3, a * 3 + 3), normals.slice(b * 3, b * 3 + 3)), normals.slice(c * 3, c * 3 + 3));
    indices.push(...(n.reduce((s, v, i) => s + v * normal[i], 0) < 0 ? [a, c, b] : [a, b, c]));
  };
  for (let j = 0; j < centers.length - 1; j++) for (let k = 0; k < sides; k++) {
    const a = j * sides + k, b = j * sides + (k + 1) % sides;
    tri(a, b, b + sides); tri(a, b + sides, a + sides);
  }
  for (const j of [0, centers.length - 1]) {
    const n = unit(sub(centers[j], centers[j === 0 ? 1 : j - 1]));
    const tip = positions.length / 3;
    positions.push(...centers[j]); normals.push(...n); uvs.push(.5, j === 0 ? 0 : 1);
    for (let k = 0; k < sides; k++) tri(tip, j * sides + k, j * sides + (k + 1) % sides);
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function line(mat, a, b, radius, tipRadius = radius * .6, sides = 5) {
  return sweep(mat, [a, b], [radius, tipRadius], { sides });
}

function seed(mat, center, length, radius, direction = [0, 1, 0], bottle = false) {
  const v = unit(direction), profile = bottle ? [.25, .86, 1, .92, .83, .22] : [.20, 1, .86, .15];
  return sweep(mat, profile.map((_, j) => add(center, mul(v, (j / (profile.length - 1) - .5) * length))), profile.map(r => radius * r), { sides: 6 });
}

function leaf(origin, angle, height, reach, width, arch, light, rng, broad) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-radial[2], 0, radial[0]];
  const lean = (rng() - .5) * .045, centers = [], radii = [];
  const rings = broad ? 9 : 8;
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), r = reach * (.12 * t + .88 * t ** 1.8);
    const y = height * (2.1 * t - (1.10 + arch) * t * t);
    centers.push(add(add(origin, mul(radial, r)), add([0, y, 0], mul(side, lean * Math.sin(t * Math.PI)))));
    const fullness = broad ? Math.sin(Math.PI * t) ** .70 : Math.sin(Math.PI * t) ** .90;
    radii.push(width * .5 * (.035 + fullness * (.95 - .25 * t)));
  }
  return sweep(light ? 1 : 0, centers, radii, { sides: broad ? 6 : 4, flat: broad ? .09 : .18, side, uvLeaf: true });
}

function culm(origin, angle, height, reach, radius, mat = 0) {
  const dir = [Math.cos(angle), 0, Math.sin(angle)], centers = [];
  for (let j = 0; j < 4; j++) {
    const t = j / 3;
    centers.push(add(origin, add(mul(dir, reach * t ** 1.45), [0, height * t, 0])));
  }
  sweep(mat, centers, [radius, radius * .95, radius * .80, radius * .10], { sides: 5 });
  return t => add(origin, add(mul(dir, reach * t ** 1.45), [0, height * t, 0]));
}

function inflorescence(s, origin, angle, scale, rng, species) {
  const rush = s.type.includes('rush'), bottle = s.type === 'bottle';
  const height = (.94 + rng() * .22) * scale;
  const lean = (rush ? .08 : .15) * (.65 + rng() * .7);
  const path = culm(origin, angle, height, lean, rush ? s.width * .42 : .0030, 2);
  const dir = [Math.cos(angle), 0, Math.sin(angle)];
  if (bottle) {
    for (let k = 0; k < 2; k++) {
      const base = path(.61 + k * .18), sign = k % 2 ? -1 : 1;
      const c = add(base, add(mul(dir, sign * .025), [0, .013, 0]));
      line(2, base, c, .0021);
      seed(k ? 3 : 4, c, s.head * scale * (k ? .85 : 1), species === 'carex-vesicaria' ? .020 : .015, [sign * .18, 1, .06], true);
    }
    seed(3, path(.96), .105 * scale, .0085, add(mul(dir, .12), [0, 1, 0]));
  } else if (s.type === 'broom') {
    for (let k = 0; k < 3; k++) {
      const a = angle + k * 2.2, base = path(.83 + k * .045);
      const top = add(base, [Math.cos(a) * .025, .025 + rng() * .022, Math.sin(a) * .025]);
      line(2, base, top, .0019);
      seed(k === 1 ? 4 : 3, top, s.head * scale, .011, [Math.cos(a) * .25, 1, Math.sin(a) * .25]);
    }
  } else if (s.type === 'weeping') {
    for (let k = 0; k < 2; k++) {
      const base = path(.74 + k * .15), a = angle + k * 2.5;
      const end = add(base, [Math.cos(a) * .050, -.014 - k * .006, Math.sin(a) * .050]);
      sweep(2, [base, add(mix(base, end, .5), [0, .025, 0]), end], [.002, .0016, .0013], { sides: 4 });
      seed(4, add(end, [0, -.023, 0]), s.head * scale, .009, [Math.cos(a) * .25, -1, Math.sin(a) * .25]);
    }
    seed(3, path(.97), .042 * scale, .005);
  } else if (rush) {
    const fine = s.type === 'fine-rush', hard = species === 'juncus-inflexus';
    const california = species === 'juncus-patens';
    const node = path(fine ? .79 : california ? .76 : hard ? .86 : .82);
    const heads = 3;
    for (let k = 0; k < heads; k++) {
      const a = angle + k * 2.39996;
      const r = (hard ? .012 : fine ? .029 : california ? .030 : .019) + rng() * (hard ? .010 : .022);
      const joint = california ? path(.73 + k * .055) : node;
      const end = add(joint, [Math.cos(a) * r, (rng() - .05) * (fine ? .055 : .037), Math.sin(a) * r]);
      line(2, joint, end, .0015, .0010, 4);
      seed(k % 3 ? 3 : 4, end, s.head * scale * 1.30, s.type === 'fine-rush' ? .0080 : .0110, [Math.cos(a) * .28, 1, Math.sin(a) * .28]);
    }
    // A continuous pointed culm projects beyond the lateral rush seedhead.
    if (s.type === 'fine-rush') {
      line(1, node, add(node, mul(dir, .10)), .0018, .0003, 4);
    }
  } else {
    const broad = s.type === 'broad';
    for (let k = 0; k < 3; k++) {
      const a = angle + k * 2.2, base = path(.69 + k * .11);
      const end = add(base, [Math.cos(a) * (broad ? .026 : .040), .012, Math.sin(a) * (broad ? .026 : .040)]);
      line(2, base, end, .0014, .0009, 4);
      seed(s.type === 'ivory' ? 4 : 3, end, s.head * scale, broad ? .0045 : .0055);
    }
  }
}

function fitExactly(row, parts) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [Number(row.w), Number(row.h), Number(row.d)];
  const scale = target.map((v, k) => v / (max[k] - min[k]));
  const offset = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - offset[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = Object.keys(SPECIES).find(key => row.short.includes(key));
  if (!species) throw Error(`nat009: unknown species ${row.short}`);
  const s = SPECIES[species], expanded = /넓게|퍼진/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(hash(species) ^ (expanded ? 0x82b5847 : 0x2391b9));
  const start = allParts().length, rush = s.type.includes('rush'), broad = s.type === 'broad';
  const roots = expanded
    ? [[-.235, 0, -.070], [.195, 0, .085], [-.010, 0, .205]]
    : [[-.205, 0, -.025], [.205, 0, .045]];
  for (let c = 0; c < roots.length; c++) {
    const root = add(roots[c], [(rng() - .5) * .035, 0, (rng() - .5) * .040]);
    const vigor = .84 + rng() * .15, phase = s.phase + c * 1.83 + (expanded ? .37 : 0);
    const blades = s.blades - (expanded ? 1 : 0);
    for (let j = 0; j < blades; j++) {
      const angle = phase + j * 2.399963 + (rng() - .5) * .32;
      const outer = j < blades * .65, r = .006 + rng() * .017;
      const base = add(root, [Math.cos(angle) * r, .002, Math.sin(angle) * r]);
      const h = s.leafH * vigor * (outer ? .76 + rng() * .21 : .92 + rng() * .21);
      const reach = s.reach * (outer ? .80 + rng() * .38 : .22 + rng() * .41);
      if (rush) {
        culm(base, angle, h, reach, s.width * (.30 + rng() * .12), j % 5 === 0 ? 1 : 0);
      } else {
        leaf(base, angle, h, reach, s.width * (.76 + rng() * .37), s.arch + (outer ? .07 : -.14), j % 4 === 0, rng, broad);
      }
    }
    // Two small individual sheaths bind the living fan, without a ground disc.
    for (let k = 0; k < 2; k++) {
      const a = phase + k * 2.7;
      line(5, add(root, [Math.cos(a) * .005, 0, Math.sin(a) * .005]), add(root, [Math.cos(a) * .017, .095, Math.sin(a) * .017]), broad ? .007 : .005, .0018, 5);
    }
    const stalks = expanded ? 2 : s.stalks;
    for (let j = 0; j < stalks; j++) {
      const angle = phase + j * 2.17 + (rng() - .5) * .6;
      inflorescence(s, add(root, [Math.cos(angle) * .011, .004, Math.sin(angle) * .011]), angle, vigor * (.90 + rng() * .16), rng, species);
    }
  }
  fitExactly(row, allParts().slice(start));
  const green = pigment(PALETTE.sage, PALETTE.teal, s.green, s.shade, s.sat);
  const light = pigment(PALETTE.sage, PALETTE.teal, s.green * .8, s.shade * 1.11, s.sat * .91);
  const stems = pigment(PALETTE.sage, PALETTE.teal, s.green * .65, s.shade * .89, s.sat * .85);
  const seeds = pigment(PALETTE.brass, PALETTE.clay, .16 + s.gold * .32, .91, 1.12);
  const seedTips = s.type === 'ivory'
    ? pigment(PALETTE.sand, PALETTE.cream, .40, .89, 1.15)
    : pigment(PALETTE.sage, PALETTE.butter, s.gold * .48 + .28, .98, 1.55);
  return {
    materials: [
      { name: 'Leaf / culm', texture: 0, color: green },
      { name: 'Fresh growth', texture: 0, color: light },
      { name: 'Seed stalk', texture: 0, color: stems },
      { name: 'Seed scales', texture: 1, color: seeds },
      { name: 'Seed tips', texture: 1, color: seedTips },
      { name: 'Basal sheath', texture: 0, color: pigment(PALETTE.clay, PALETTE.brass, .40, .57, 1.1) },
    ],
    textures: await sharedTextures(),
    bake: { rays: 32, far: Math.min(.070, Number(row.h) * .20), strength: .28 },
  };
}
