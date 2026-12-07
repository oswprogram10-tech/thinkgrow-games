// nat027: twelve cereal / lawn-grass species, basic and denser spreading two-crown forms.
// All leaves, grains and fine awns are opaque solid geometry; no cards, mats or alpha textures.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const LEAF = 0, LIGHT = 1, CULM = 2, GRAIN = 3, GOLD = 4, AWN = 5, JOINT = 6;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const direction = angle => [Math.sin(angle), 0, Math.cos(angle)];
const tint = (base, channels) => base.map((v, i) => v * channels[i]);
const colour = c => [...c.map(v => Math.min(1, Math.max(0, v / 255))), 1];

const SPECIES = [
  { key: 'triticum-aestivum', name: '밀', kind: 'wheat', green: [.46, .72, .31], warm: .16, blade: .024, ear: .145, grain: .0110 },
  { key: 'hordeum-vulgare', name: '보리', kind: 'barley', green: [.42, .70, .39], warm: .08, blade: .021, ear: .125, grain: .0090 },
  { key: 'avena-sativa', name: '귀리', kind: 'oat', green: [.44, .68, .27], warm: .23, blade: .027, ear: .22, grain: .0085 },
  { key: 'secale-cereale', name: '호밀', kind: 'rye', green: [.36, .64, .37], warm: .09, blade: .019, ear: .185, grain: .0082 },
  { key: 'sorghum-bicolor', name: '수수', kind: 'sorghum', green: [.49, .73, .28], warm: .15, blade: .050, ear: .19, grain: .018 },
  { key: 'zea-mays', name: '옥수수', kind: 'maize', green: [.48, .75, .25], warm: .17, blade: .078, ear: .14, grain: .012 },
  { key: 'saccharum-officinarum', name: '사탕수수', kind: 'cane', green: [.43, .71, .31], warm: .12, blade: .047, ear: .18, grain: .006 },
  { key: 'eragrostis-tef', name: '테프', kind: 'teff', green: [.48, .67, .25], warm: .29, blade: .018, ear: .25, grain: .005 },
  { key: 'echinochloa-crus-galli', name: '돌피', kind: 'barnyard', green: [.39, .68, .28], warm: .12, blade: .032, ear: .20, grain: .008 },
  { key: 'echinochloa-esculenta', name: '피', kind: 'millet', green: [.53, .74, .28], warm: .24, blade: .036, ear: .21, grain: .009 },
  { key: 'digitaria-ciliaris', name: '바랭이', kind: 'crabgrass', green: [.35, .65, .30], warm: .09, blade: .028, ear: .23, grain: .005 },
  { key: 'eleusine-indica', name: '왕바랭이', kind: 'goosegrass', green: [.45, .72, .24], warm: .20, blade: .039, ear: .24, grain: .007 },
];

function randomFrom(text) {
  let seed = 2166136261;
  for (const char of text) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let value = Math.imul(seed ^ seed >>> 15, 1 | seed);
    value ^= value + Math.imul(value ^ value >>> 7, 61 | value);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  };
}

function mesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// A continuous capped sweep. Four/five-sided rings have interpolated rounded normals.
function tube(material, path, radii, sides = 5) {
  const P = [], N = [], U = [], I = [];
  const radius = Array.isArray(radii) ? radii : path.map(() => radii);
  const axis = unit(sub(path.at(-1), path[0]));
  const side = unit(cross(axis, Math.abs(axis[1]) < .85 ? [0, 1, 0] : [0, 0, 1]));
  for (let i = 0; i < path.length; i++) {
    const tangent = unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(0, i - 1)]));
    const up = unit(cross(tangent, side));
    for (let j = 0; j < sides; j++) {
      const a = j / sides * TAU, normal = add(mul(side, Math.cos(a)), mul(up, Math.sin(a)));
      P.push(...add(path[i], mul(normal, radius[i])));
      N.push(...normal); U.push(j / sides, i / (path.length - 1));
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, d, a, d, c);
  }
  const bottom = P.length / 3;
  P.push(...path[0], ...path.at(-1)); N.push(...mul(axis, -1), ...axis); U.push(.5, 0, .5, 1);
  for (let j = 0; j < sides; j++) {
    I.push(bottom, (j + 1) % sides, j);
    const a = (path.length - 1) * sides;
    I.push(bottom + 1, a + j, a + (j + 1) % sides);
  }
  return mesh(material, P, N, U, I);
}

// Twelve-point plump grain: two five-sided latitude rings and the rounded end poles.
function pod(material, start, end, radius, flatten = 1) {
  const axis = unit(sub(end, start)), length = Math.hypot(...sub(end, start));
  const side = unit(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [0, 0, 1]));
  const up = unit(cross(axis, side)), P = [...start], N = [...mul(axis, -1)], U = [.5, 0], I = [];
  for (const t of [.28, .72]) for (let j = 0; j < 5; j++) {
    const a = j / 5 * TAU, radial = add(mul(side, Math.cos(a)), mul(up, Math.sin(a) * flatten));
    P.push(...add(mix(start, end, t), mul(radial, radius * .90)));
    N.push(...unit(add(mul(radial, 1 / radius), mul(axis, (t - .5) * 4 / length))));
    U.push(j / 5, t);
  }
  P.push(...end); N.push(...axis); U.push(.5, 1);
  for (let j = 0; j < 5; j++) {
    const k = (j + 1) % 5;
    I.push(0, 1 + k, 1 + j, 1 + j, 1 + k, 6 + k, 1 + j, 6 + k, 6 + j, 11, 6 + j, 6 + k);
  }
  return mesh(material, P, N, U, I);
}

// Fine opaque triangular awns and branchlets: four points, closed on every side.
function needle(material, start, end, radius = .0014) {
  const axis = unit(sub(end, start));
  const u = unit(cross(axis, Math.abs(axis[1]) < .85 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(axis, u), P = [], N = [], U = [];
  for (let j = 0; j < 3; j++) {
    const a = j / 3 * TAU, n = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
    P.push(...add(start, mul(n, radius))); N.push(...n); U.push(j / 3, 0);
  }
  P.push(...end); N.push(...axis); U.push(.5, 1);
  return mesh(material, P, N, U, [0, 1, 3, 1, 2, 3, 2, 0, 3, 2, 1, 0]);
}

// A closed lens-section leaf, softly folded around its midrib, with a curved/drooping tip.
function blade(material, root, angle, reach, rise, droop, width, broad = false, sway = 0) {
  const forward = direction(angle), side = direction(angle + Math.PI / 2);
  const at = t => add(root, add(mul(forward, reach * t), add(mul(side, sway * Math.sin(t * Math.PI)), [0, rise * Math.sin(t * Math.PI / 2) - droop * t ** 3, 0])));
  const P = [...root], N = [0, -.2, 1], U = [.5, 0], I = [];
  const stations = broad ? [.17, .39, .64, .84] : [.18, .40, .65, .85];
  for (const t of stations) {
    const tangent = unit(sub(at(Math.min(1, t + .002)), at(Math.max(0, t - .002))));
    const up = unit(cross(tangent, side));
    const w = width * Math.sin(t * Math.PI) ** .72 / 2;
    const radial = [mul(side, 1), mul(up, .19), mul(side, -1), mul(up, -.13)];
    for (let j = 0; j < 4; j++) {
      P.push(...add(at(t), mul(radial[j], w)));
      N.push(...unit(add(mul(up, j === 3 ? -.84 : .84), mul(side, j === 0 ? .42 : j === 2 ? -.42 : 0))));
      U.push(j === 0 ? 0 : j === 2 ? 1 : .5, t);
    }
  }
  const tip = P.length / 3;
  P.push(...at(1)); N.push(0, .7, 0); U.push(.5, 1);
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4;
    I.push(0, 1 + k, 1 + j);
    for (let i = 0; i < stations.length - 1; i++) {
      const a = 1 + i * 4 + j, b = 1 + i * 4 + k;
      I.push(a, b, b + 4, a, b + 4, a + 4);
    }
    const last = 1 + (stations.length - 1) * 4;
    I.push(tip, last + j, last + k);
  }
  return mesh(material, P, N, U, I);
}

function joint(point, radius, height = .014) {
  tube(JOINT, [add(point, [0, -height / 2, 0]), add(point, [0, height / 2, 0])], radius, 5);
}

function cerealHead(species, base, angle, scale, wide) {
  const rows = species.kind === 'rye' && !wide ? 6 : 5, axis = direction(angle);
  const length = species.ear * scale;
  const centre = t => add(base, add(mul(axis, .024 * t * t), [0, length * t, 0]));
  needle(CULM, base, centre(1.03), .003);
  for (let i = 0; i < rows; i++) for (const sign of [-1, 1]) {
    const t = .10 + i / rows * .78, a = angle + sign * Math.PI / 2 + (i % 2) * .25;
    const d = direction(a), root = centre(t);
    const end = add(root, add(mul(d, species.grain * 1.50 * scale), [0, length / rows * 1.45, 0]));
    pod((i + (sign > 0 ? 1 : 0)) % 3 ? GRAIN : GOLD, root, end, species.grain * scale);
    const awn = species.kind === 'barley' ? .10 : species.kind === 'rye' ? .064 : .026;
    needle(AWN, end, add(end, add(mul(d, awn * .38 * scale), [0, awn * scale, 0])), .0009 * scale);
  }
}

function openPanicle(species, base, angle, scale, wide = false) {
  const cane = species.kind === 'cane', oats = species.kind === 'oat';
  const length = species.ear * scale, lean = direction(angle);
  const axis = t => add(base, add(mul(lean, .035 * t * t), [0, length * t, 0]));
  tube(CULM, [base, axis(.5), axis(1)], [.0028, .0022, .0009], 4);
  for (let tier = 0; tier < 3; tier++) for (let branch = 0; branch < (cane ? 3 : 2); branch++) {
    const t = .19 + tier * .25, a = angle + tier * 1.9 + branch * (cane ? TAU / 3 : Math.PI);
    const d = direction(a), root = axis(t), reach = (oats ? .075 : cane ? .057 : .083) * (1 - tier * .19) * scale;
    const shoulder = add(root, add(mul(d, reach * .7), [0, length * .13, 0]));
    const end = add(root, add(mul(d, reach * (cane ? 1.28 : 1)), [0, length * (oats ? .045 : .21), 0]));
    needle(CULM, root, shoulder, .0015);
    needle(CULM, shoulder, end, .0012);
    const tail = add(end, [d[0] * .006, -(oats ? .042 : .022) * scale, d[2] * .006]);
    pod(tier % 2 ? GOLD : GRAIN, end, tail, species.grain * scale, oats ? .63 : .82);
    if (!oats && !cane && !wide) {
      const p = mix(shoulder, end, .36);
      pod(GOLD, p, add(p, [d[0] * .009, -.025 * scale, d[2] * .009]), species.grain * .8 * scale);
    }
  }
  pod(GRAIN, axis(.94), axis(1.06), species.grain * .65 * scale);
}

function sorghumHead(base, angle, scale) {
  const axis = direction(angle), at = t => add(base, add(mul(axis, .025 * t), [0, .18 * scale * t, 0]));
  tube(GRAIN, [at(0), at(.25), at(.65), at(.97)], [.014, .038, .031, .008].map(v => v * scale), 5);
  for (let level = 0; level < 4; level++) for (let j = 0; j < 3; j++) {
    const t = .12 + level * .21, d = direction(angle + j * TAU / 3 + level * .9);
    const p = add(at(t), mul(d, (.022 - level * .002) * scale));
    pod((level + j) % 3 ? GRAIN : GOLD, p, add(p, [d[0] * .011, .052 * scale, d[2] * .011]), .017 * scale);
  }
}

function raceme(material, start, end, radius, broad = false) {
  const times = [0, .24, .5, .76, 1];
  const shape = broad ? [.28, .90, 1, .72, .10] : [.38, .90, .78, .60, .07];
  tube(material, times.map(t => add(mix(start, end, t), [0, Math.sin(t * Math.PI) * radius * .8, 0])), shape.map(r => r * radius), 4);
}

function milletHead(species, base, angle, scale, wide) {
  const domestic = species.kind === 'millet', length = species.ear * scale;
  const lean = direction(angle), at = t => add(base, add(mul(lean, (domestic ? .065 : .026) * t * t), [0, length * t, 0]));
  raceme(GRAIN, base, at(1), .012 * scale, true);
  for (let level = 0; level < 4; level++) {
    const t = .16 + level * .18, d = direction(angle + level * 2.35);
    const start = at(t), end = add(start, add(mul(d, (domestic ? .043 : .062) * (1 - level * .1) * scale), [0, .080 * scale, 0]));
    raceme(level % 2 ? GOLD : GRAIN, start, end, (domestic ? .015 : .011) * scale, domestic);
    for (let j = 0; j < (wide ? 1 : 2); j++) {
      const p = mix(start, end, .35 + j * .28);
      pod(j ? GRAIN : GOLD, p, add(p, [d[2] * .009, .027 * scale, -d[0] * .009]), .0068 * scale);
    }
    if (!domestic && (!wide || level === 3)) needle(AWN, end, add(end, add(mul(d, .02), [0, .032, 0])), .0009);
  }
}

function fingerHead(species, base, angle, scale, wide) {
  const goose = species.kind === 'goosegrass', fingers = goose ? 5 : 4;
  for (let j = 0; j < fingers; j++) {
    const a = angle + (goose ? (j - 2) * .51 : j * TAU / fingers + .17), d = direction(a);
    const reach = species.ear * (1 - Math.abs(j - (fingers - 1) / 2) * .08) * scale;
    const root = add(base, [0, (j % 2) * .008, 0]);
    const end = add(root, add(mul(d, reach), [0, (goose ? .095 : .038) * scale, 0]));
    // Alternating plump/tight rings give a readable double row of spikelets, rather than a plain spoke.
    const profile = [.30, .95, .54, 1, .55, .88, .45, .70, .03];
    const points = profile.map((_, k) => {
      const t = k / (profile.length - 1);
      return add(mix(root, end, t), [0, Math.sin(t * Math.PI) * .005 * scale, 0]);
    });
    tube(j % 2 ? GOLD : GRAIN, points, profile.map(r => r * (goose ? .010 : .0075) * scale), 3);
    if (!goose && !wide) {
      const p = mix(root, end, .57);
      pod(GRAIN, p, add(p, [d[0] * .017, .015 * scale, d[2] * .017]), .006 * scale, .64);
    }
  }
}

function grassClumps(species, wide, rng) {
  const small = ['crabgrass', 'goosegrass'].includes(species.kind);
  const sorghum = species.kind === 'sorghum';
  const layout = wide ? [[-.28, .065], [.28, -.065]] : [[-.23, .03], [.23, -.03]];
  for (let c = 0; c < layout.length; c++) {
    const [x, z] = layout[c], root = [x + (rng() - .5) * .035, 0, z + (rng() - .5) * .035];
    const phase = rng() * TAU;
    const leaves = sorghum ? wide ? 11 : 8 : wide ? 17 : 14;
    for (let i = 0; i < leaves; i++) {
      const a = phase + i * 2.399963 + (rng() - .5) * .36;
      const inner = i % 2 !== 0;
      const reach = (inner ? .20 : .32) + rng() * (inner ? .12 : .13);
      const rise = (small ? .48 : sorghum ? .56 : .59) + rng() * (inner ? .24 : .13);
      blade(i % 4 === 0 ? LIGHT : LEAF, add(root, [0, .005, 0]), a, reach, rise, .035 + rng() * .055,
        species.blade * (.75 + rng() * .6), sorghum, (rng() - .5) * .035);
    }
    const heads = wide ? sorghum ? c === 0 ? 4 : 3 : 4 : sorghum || small ? 2 : 3;
    for (let j = 0; j < heads; j++) {
      const a = phase + j * TAU / heads + rng() * .35;
      const d = direction(a), offset = .005 + rng() * .012;
      const foot = add(root, mul(d, offset));
      const height = (small ? .69 : .70) + rng() * .13;
      const lean = .055 + rng() * (wide ? .095 : .070);
      const top = add(foot, add(mul(d, lean), [0, height, 0]));
      const mid = mix(foot, top, .48);
      const r = sorghum ? .007 : small ? .0045 : .004;
      tube(CULM, [foot, add(mid, mul(d, -.012)), top], [r, r * .88, r * .6]);
      joint(mix(foot, top, .30), r * 1.28, .011);
      joint(mix(foot, top, .60), r * 1.23, .010);
      const flags = sorghum ? 3 : 1;
      for (let k = 0; k < flags; k++) {
        const node = mix(foot, top, .42 + k * .17);
        blade((j + k) % 4 ? LEAF : LIGHT, node, a + (k % 2 ? 2.6 : -.8), sorghum ? .26 : .17,
          sorghum ? .15 : .14, sorghum ? .15 : .07, species.blade * (sorghum ? 1.1 : .9), sorghum);
      }
      const scale = .90 + rng() * .14;
      if (['wheat', 'barley', 'rye'].includes(species.kind)) cerealHead(species, top, a, scale, wide);
      else if (['oat', 'teff'].includes(species.kind)) openPanicle(species, top, a, scale, wide);
      else if (sorghum) sorghumHead(top, a, scale);
      else if (small) fingerHead(species, top, a, scale, wide);
      else milletHead(species, top, a, scale, wide);
    }
  }
}

function tallCrops(species, wide, rng) {
  const maize = species.kind === 'maize', count = maize ? wide ? 5 : 4 : wide ? 5 : 4;
  for (let c = 0; c < count; c++) {
    const a = c * 2.399963 + .3, radius = (wide ? .25 : .21) * (c === 0 ? .2 : .9 + rng() * .2);
    const root = [Math.sin(a) * radius, 0, Math.cos(a) * radius], height = .76 + rng() * .13;
    const tilt = direction(a + .4), top = add(root, add(mul(tilt, .035), [0, height, 0]));
    const at = t => mix(root, top, t), stalkRadius = maize ? .019 : .021;
    tube(CULM, [root, at(.34), at(.69), top], [stalkRadius, stalkRadius * .97, stalkRadius * .81, stalkRadius * .52], 6);
    const leaves = 7;
    for (let j = 0; j < leaves; j++) {
      const t = .17 + j * (maize ? .12 : .105), p = at(t);
      joint(p, stalkRadius * 1.18, maize ? .014 : .019);
      const angle = a + j * (maize ? Math.PI * .94 : 2.6) + rng() * .18;
      const reach = (maize ? .33 : .42) * (1 - Math.abs(j - 2.6) * .045);
      blade(j % 4 === 0 ? LIGHT : LEAF, p, angle, reach, maize ? .17 : .20,
        (maize ? .18 : .23) + rng() * .035, species.blade * (.83 + rng() * .30), true, (rng() - .5) * .035);
    }
    const head = at(1);
    if (maize) {
      // Golden tassel with four splayed anther-bearing branchlets.
      needle(GRAIN, head, add(head, [0, .19, 0]), .0027);
      for (let j = 0; j < 4; j++) {
        const d = direction(a + j * TAU / 4), base = add(head, [0, .025 + (j % 2) * .016, 0]);
        const end = add(base, add(mul(d, .068), [0, .095 + rng() * .025, 0]));
        raceme(GOLD, base, end, .0040);
        const grain = mix(base, end, .63);
        pod(GOLD, grain, add(grain, [d[0] * .012, .021, d[2] * .012]), .0043);
      }
      // Visible husked ear, its green bracts curling away from the warm kernels.
      const p = at(.56), earAngle = c % 2 === 0 ? .15 + rng() * .55 : Math.PI + rng() * .55;
      const out = direction(earAngle);
      const earRoot = add(p, mul(out, .065)), earTip = add(earRoot, add(mul(out, .075), [0, .17, 0]));
      needle(CULM, p, earRoot, .004);
      tube(7, [earRoot, mix(earRoot, earTip, .22), mix(earRoot, earTip, .52), mix(earRoot, earTip, .80), earTip], [.010, .031, .031, .022, .006], 6);
      for (const sign of [-1, 1]) {
        blade(LIGHT, earRoot, earAngle + sign * 1.05, .065, .110, .020, .029, true);
      }
      needle(AWN, earTip, add(earTip, [out[0] * .013, .024, out[2] * .013]), .003);
      for (const sign of [-1, 1]) needle(AWN, earTip, add(earTip, [out[0] * .018 + sign * .008, .019, out[2] * .018]), .0012);
    } else openPanicle(species, head, a, .95 + rng() * .12);
  }
}

// Byte-identical 128px opaque textures shared by every species; colour comes from palette-derived tints.
let familyTextures;
function textures() {
  return familyTextures ||= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-(((u - .5) / .022) ** 2)) * .060;
      const veins = Math.cos(u * TAU * 12 + Math.sin(v * TAU * 2) * .25) * .014;
      const fleck = Math.sin(u * 741 + v * 389) * Math.sin(v * 253 - u * 97) * .009;
      return PALETTE.white.map(c => c * (.955 + rib + veins + fleck));
    }, { quality: 84 }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 8), du = ((u * 5 + row % 2 * .5) % 1) - .5, dv = ((v * 8) % 1) - .5;
      const seam = Math.exp(-(du * du * 150 + dv * dv * 18));
      const ribs = Math.sin(v * TAU * 28 + u * 8) * .012;
      return PALETTE.white.map(c => c * (.965 - seam * .075 + ribs));
    }, { quality: 84 }),
  ]);
}

function fit(row, firstPart) {
  const parts = allParts().slice(firstPart);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = {
      min: p.box.min.map((v, k) => (v - centre[k]) * scale[k]),
      max: p.box.max.map((v, k) => (v - centre[k]) * scale[k]),
    };
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat027 ${row.short}: ${points} points exceeds 2500`);
}

export default async function make(row) {
  const species = SPECIES.find(s => row.short.includes(s.key) || row.name.split(' · ')[0] === s.name);
  if (!species) throw Error(`Unknown nat027 species: ${row.name}`);
  const wide = row.name.includes('넓게') || /-002-v1$/.test(row.short);
  const rng = randomFrom(`${species.key}:${wide ? 'spreading' : 'basic'}`);
  const firstPart = allParts().length;
  const green = tint(PALETTE.sage, species.green);
  const young = mix(green, tint(PALETTE.butter, [.49, .69, .27]), .24);
  const straw = mix(PALETTE.brass, PALETTE.butter, species.warm);
  const grain = species.kind === 'sorghum' ? mix(straw, PALETTE.clay, .12)
    : species.kind === 'barnyard' ? mix(straw, PALETTE.sage, .16)
      : ['crabgrass', 'goosegrass'].includes(species.kind) ? mix(straw, green, .48) : straw;
  const culm = mix(green, tint(PALETTE.sage, [.64, .77, .40]), species.kind === 'cane' ? .65 : .25);
  if (species.kind === 'maize' || species.kind === 'cane') tallCrops(species, wide, rng);
  else grassClumps(species, wide, rng);
  fit(row, firstPart);
  return {
    materials: [
      { name: `${species.key}-green-veined-leaf`, color: colour(green), texture: 0 },
      { name: `${species.key}-new-leaf-fold`, color: colour(young), texture: 0 },
      { name: `${species.key}-jointed-green-culm`, color: colour(culm), texture: 0 },
      { name: `${species.key}-seed-husk`, color: colour(grain), texture: 1 },
      { name: `${species.key}-sunny-grain`, color: colour(mix(grain, PALETTE.butter, .20)), texture: 1 },
      { name: `${species.key}-golden-awn`, color: colour(mix(grain, PALETTE.butter, .10)) },
      { name: `${species.key}-collar-node`, color: colour(mix(culm, PALETTE.brass, .20)), texture: 0 },
      ...(species.kind === 'maize' ? [{ name: 'maize-golden-kernels', color: colour(tint(PALETTE.brass, [.98, .83, .48])), texture: 1 }] : []),
    ],
    textures: await textures(),
    bake: { rays: 24, far: Math.min(.16, row.h * .14), strength: .22 },
  };
}
