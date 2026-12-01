// Introduced pines: solid, softly lobed needle cushions, species-seeded whorls,
// tapered branching, root flares, bark fissures, buds, and scaled seed cones.
// Coordinates are fitted from actual vertices, never from invisible size markers.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (a, factors) => a.map((v, i) => v * factors[i] / 255);
const normalize = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (a, b) => a.map((v, i) => v + b[i]);
const scale = (a, k) => a.map(v => v * k);
function random(seed) {
  return () => { seed |= 0; seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = {
  rigida: {
    seed: 12893, color: tint(PALETTE.sage, [.38, .63, .26]),
    bark: tint(WOODS.walnut.base, [.76, .78, .68]), upper: tint(WOODS.walnut.base, [.88, .90, .73]),
    levels: [.34, .48, .62, .76, .88], spread: [.31, .34, .29, .22, .115],
    crown: [.15, .056, .11], needles: 3, needleLength: .046, needleWidth: .0027,
    curve: .012, phase: .35, lobes: 3, cone: [.016, .029, .016],
  },
  taeda: {
    seed: 57331, color: tint(PALETTE.sage, [.31, .57, .23]),
    bark: tint(WOODS.walnut.base, [.68, .73, .61]), upper: tint(mix(WOODS.walnut.base, PALETTE.clay, .2), [.82, .77, .66]),
    levels: [.35, .50, .64, .77, .88], spread: [.33, .29, .23, .17, .09],
    crown: [.125, .085, .10], needles: 3, needleLength: .082, needleWidth: .0025,
    curve: .008, phase: 1.16, lobes: 4, cone: [.017, .043, .017],
  },
  banksiana: {
    seed: 38671, color: tint(PALETTE.sage, [.45, .66, .25]),
    bark: tint(WOODS.walnut.base, [.83, .84, .64]), upper: tint(mix(WOODS.walnut.base, PALETTE.clay, .15), [.93, .88, .65]),
    levels: [.34, .50, .65, .79, .89], spread: [.26, .32, .27, .21, .10],
    crown: [.135, .06, .103], needles: 2, needleLength: .035, needleWidth: .003,
    curve: .083, phase: 2.37, lobes: 3, cone: [.018, .025, .014],
  },
  sylvestris: {
    seed: 79817, color: tint(mix(PALETTE.sage, PALETTE.teal, .18), [.39, .65, .39]),
    bark: tint(WOODS.walnut.base, [.89, .77, .62]), upper: tint(PALETTE.clay, [.98, .49, .25]),
    levels: [.37, .52, .66, .79, .89], spread: [.27, .32, .30, .265, .155],
    crown: [.148, .062, .108], needles: 2, needleLength: .044, needleWidth: .003,
    curve: .036, phase: 3.61, lobes: 3, cone: [.015, .026, .015],
  },
  strobus: {
    seed: 94031, color: tint(mix(PALETTE.sage, PALETTE.teal, .33), [.31, .68, .48]),
    bark: tint(mix(WOODS.walnut.base, PALETTE.warmGrey, .2), [.73, .78, .67]), upper: tint(mix(WOODS.walnut.base, PALETTE.sand, .16), [.77, .84, .72]),
    levels: [.32, .47, .62, .77, .88], spread: [.33, .30, .245, .18, .10],
    crown: [.175, .060, .081], needles: 5, needleLength: .078, needleWidth: .0019,
    curve: .014, phase: 4.73, lobes: 5, cone: [.012, .055, .012],
  },
};

// Three opaque RGB textures, identical across all ten models. Material factors
// supply the species colours, so texture memory is reused across the family.
let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      // Staggered little fans of needle strokes, broad enough to survive the
      // game's mipmaps; they describe needles across the whole solid cushion.
      const row = Math.floor(v * 4), fv = (v * 4) % 1;
      const fu = ((u * 6 + (row % 2) * .5) % 1) - .5;
      let distance = 1;
      for (const spread of [-.38, -.19, 0, .19, .38]) distance = Math.min(distance, Math.abs(fu - spread * (1 - fv)));
      const stroke = fv > .1 && fv < .9 && distance < .029 ? -32 : distance < .060 ? -7 : 0;
      const value = 246 + (fbm(u, v, 5, 1021, 3) - .5) * 19 + stroke;
      return [value, value, value];
    }),
    texture(128, (u, v) => {
      const warp = Math.sin(v * TAU * 2) * .025 + (noise(u, v, 5, 1023) - .5) * .04;
      const crack = Math.abs(Math.sin((u + warp) * TAU * 11));
      const plate = Math.sin((v * 17 + Math.floor(u * 11) * .37) * TAU);
      const value = 227 + (fbm(u, v, 8, 1029, 3) - .5) * 20 - (crack < .14 ? 48 : crack < .28 ? 19 : 0) - (plate > .95 ? 16 : 0);
      return [value, value, value];
    }),
    texture(128, (u, v) => {
      const row = Math.floor(v * 9), fv = (v * 9) % 1, fu = (u * 8 + row * .5) % 1;
      const edge = Math.abs(fu - .5) * 1.25 + fv;
      const value = 217 + Math.sin(fv * Math.PI) * 24 - (edge > 1.1 ? 42 : 0) + (noise(u, v, 32, 1033) - .5) * 8;
      return [value, value, value];
    }),
  ]);
  return sharedTextures;
}

function part(material) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [], box: null };
  allParts().push(p);
  return p;
}
function vertex(p, at, normal, u, v) {
  const index = p.positions.length / 3;
  p.positions.push(...at); p.normals.push(...normalize(normal)); p.uvs.push(u, v);
  return index;
}
function bounds(p) {
  p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < p.positions.length; i++) {
    p.box.min[i % 3] = Math.min(p.box.min[i % 3], p.positions[i]);
    p.box.max[i % 3] = Math.max(p.box.max[i % 3], p.positions[i]);
  }
  return p;
}

// A rounded cushion with a lightly scalloped contour, smooth normals, and a
// proper closed underside. Its top remains soft rather than faceted or spiky.
function cushion(material, center, radii, angle, phase, lobes = 3, segments = 10, rings = 6) {
  const p = part(material), ca = Math.cos(angle), sa = Math.sin(angle);
  const rotate = a => [a[0] * ca - a[2] * sa, a[1], a[0] * sa + a[2] * ca];
  vertex(p, add(center, [0, radii[1], 0]), [0, 1, 0], .5, 0);
  for (let r = 1; r < rings; r++) {
    const theta = r * Math.PI / rings, sr = Math.sin(theta), y = Math.cos(theta);
    for (let j = 0; j <= segments; j++) {
      const a = j * TAU / segments;
      const lobe = 1 + .14 * Math.cos(lobes * a + phase) * sr + .032 * Math.sin(5 * a + phase * 2);
      const local = [sr * Math.cos(a) * radii[0] * lobe, (y + .09 * Math.cos(lobes * a + phase) * sr * sr) * radii[1], sr * Math.sin(a) * radii[2] * lobe];
      const n = rotate([sr * Math.cos(a) / radii[0], y / radii[1], sr * Math.sin(a) / radii[2]]);
      vertex(p, add(center, rotate(local)), n, j / segments, r / rings);
    }
  }
  const bottom = vertex(p, add(center, [0, -radii[1], 0]), [0, -1, 0], .5, 1);
  for (let j = 0; j < segments; j++) p.indices.push(0, j + 2, j + 1);
  for (let r = 0; r < rings - 2; r++) for (let j = 0; j < segments; j++) {
    const a = 1 + r * (segments + 1) + j, b = a + segments + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const last = 1 + (rings - 2) * (segments + 1);
  for (let j = 0; j < segments; j++) p.indices.push(last + j, last + j + 1, bottom);
  return bounds(p);
}

// Small closed swept tubes keep the branch network and individual needles
// readable from both sides without alpha cards or unnecessarily dense meshes.
function stem(material, path, radii, segments = 7, uvScale = 3) {
  const p = part(material);
  for (let r = 0; r < path.length; r++) {
    const before = path[Math.max(0, r - 1)], after = path[Math.min(path.length - 1, r + 1)];
    const tangent = normalize(after.map((v, i) => v - before[i]));
    const side = normalize(cross(Math.abs(tangent[1]) > .85 ? [1, 0, 0] : [0, 1, 0], tangent));
    const up = cross(tangent, side);
    for (let j = 0; j <= segments; j++) {
      const a = j * TAU / segments, n = side.map((v, i) => v * Math.cos(a) + up[i] * Math.sin(a));
      vertex(p, add(path[r], scale(n, radii[r])), n, j / segments, path[r][1] * uvScale);
    }
  }
  for (let r = 0; r < path.length - 1; r++) for (let j = 0; j < segments; j++) {
    const a = r * (segments + 1) + j, b = a + segments + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const normal0 = normalize(path[0].map((v, i) => v - path[1][i]));
  const normal1 = normalize(path.at(-1).map((v, i) => v - path.at(-2)[i]));
  const start = vertex(p, path[0], normal0, .5, 0), end = vertex(p, path.at(-1), normal1, .5, 1);
  const last = (path.length - 1) * (segments + 1);
  for (let j = 0; j < segments; j++) p.indices.push(start, j + 1, j, end, last + j, last + j + 1);
  return bounds(p);
}

// Eight shared vertices per needle: two triangular rounded cross sections and
// two tips. These are closed volumes, not single-sided or transparent blades.
function needle(material, center, middle, end, width) {
  const p = part(material), axis = normalize(end.map((v, i) => v - center[i]));
  const side = normalize(cross(Math.abs(axis[1]) > .9 ? [1, 0, 0] : [0, 1, 0], axis)), up = cross(axis, side);
  vertex(p, center, scale(axis, -1), .5, 0);
  for (let ring = 0; ring < 2; ring++) {
    const t = ring ? .77 : .36;
    const c = center.map((v, i) => v * (1 - t) * (1 - t) + 2 * middle[i] * t * (1 - t) + end[i] * t * t);
    for (let j = 0; j < 3; j++) {
      const a = j * TAU / 3, n = side.map((v, i) => v * Math.cos(a) + up[i] * Math.sin(a));
      vertex(p, add(c, scale(n, width * (ring ? .64 : 1))), add(n, scale(axis, ring ? .13 : -.05)), j / 3, t);
    }
  }
  const tip = vertex(p, end, axis, .5, 1);
  for (let j = 0; j < 3; j++) {
    const a = 1 + j, next = 1 + (j + 1) % 3, b = a + 3, bn = next + 3;
    p.indices.push(0, next, a, a, next, b, next, bn, b, tip, b, bn);
  }
  return bounds(p);
}

function fascicle(center, direction, species, rng, fresh = false) {
  const axis = normalize(direction), side = normalize(cross(Math.abs(axis[1]) > .9 ? [1, 0, 0] : [0, 1, 0], axis));
  const up = cross(axis, side), length = species.needleLength * (.8 + rng() * .35);
  for (let j = 0; j < species.needles; j++) {
    const a = (j / species.needles) * TAU + .4, spread = species.needles === 5 ? .48 : .38;
    const aim = normalize(axis.map((v, i) => v + spread * (side[i] * Math.cos(a) + up[i] * Math.sin(a))));
    const bend = scale(up, species.needles === 5 ? -length * .13 : length * .06);
    const middle = add(add(center, scale(aim, length * .55)), bend);
    const end = add(add(center, scale(aim, length)), scale(bend, .75));
    needle(fresh ? 1 : 0, center, middle, end, species.needleWidth);
  }
}

function fit(row, start) {
  const ps = allParts().slice(start), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of ps) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const factor = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = normalize([0, 1, 2].map(k => p.normals[i + k] / factor[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * factor[k]; p.normals[i + k] = n[k]; }
    }
    bounds(p);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(name => row.short.includes(`pinus-${name}-`));
  if (!key) throw Error(`nat102: unrecognised pine ${row.short}`);
  const species = SPECIES[key], expanded = /성장|확장|넓어진/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(species.seed + (expanded ? 1907 : 0)), start = allParts().length;
  const trunkAt = y => [Math.sin(y * 5.7 + species.phase) * species.curve * y, y, Math.sin(y * 4.8 + species.phase * .6) * species.curve * .45 * y];
  const trunkPath = [0, .085, .25, .46, .65, .82, .975].map(trunkAt);
  if (key === 'sylvestris') {
    stem(2, trunkPath.slice(0, 2), [.046, .031], 9, 6);
    stem(3, trunkPath.slice(1, 4), [.031, .024, .019], 9, 6);
  } else stem(2, trunkPath.slice(0, 4), [.046, .031, .024, .019], 9, 6);
  stem(3, trunkPath.slice(3), [.019, .014, .008, .0025], 8, 6);

  // Flared root toes are part of the tree, not a ground disc.
  for (let j = 0; j < 5; j++) {
    const a = species.phase + j * TAU / 5 + rng() * .25, len = .075 + rng() * .035;
    const p = stem(2, [[Math.cos(a) * .012, .055, Math.sin(a) * .012], [Math.cos(a) * len * .55, .017, Math.sin(a) * len * .55], [Math.cos(a) * len, .005, Math.sin(a) * len]], [.019, .013, .0035], 5, 4);
    for (let i = 1; i < p.positions.length; i += 3) p.positions[i] = Math.max(0, p.positions[i]);
    bounds(p);
  }

  // Pitch pine's little trunk-borne needle sprout, and jack pine's crooked
  // secondary leader, make their branching habits distinct in a planted row.
  if (key === 'rigida') {
    const c = add(trunkAt(.255), [.032, 0, .020]);
    stem(3, [trunkAt(.225), c], [.0055, .002], 5, 4);
    cushion(0, c, [.037, .032, .030], .6, .8, 3, 8, 4);
    fascicle(add(c, [.018, .015, .014]), [.5, 1, .3], species, rng, true);
  }
  if (key === 'banksiana') {
    const c = add(trunkAt(.88), [.105, -.013, -.025]);
    stem(3, [trunkAt(.59), add(trunkAt(.76), [.075, 0, -.016]), c], [.012, .007, .0022], 6, 5);
    cushion(0, c, [.065, .044, .052], -.4, 1.3, 3, 8, 5);
    fascicle(add(c, [.018, .025, 0]), [.35, 1, 0], species, rng, false);
  }

  const levels = expanded ? [.30, .415, .535, .655, .775, .89] : species.levels;
  const spreadAt = t => {
    const at = t * (species.spread.length - 1), i = Math.min(species.spread.length - 2, Math.floor(at));
    return species.spread[i] * (1 - (at - i)) + species.spread[i + 1] * (at - i);
  };
  for (let tier = 0; tier < levels.length; tier++) {
    const t = tier / (levels.length - 1), y = levels[tier];
    const count = tier === levels.length - 1 ? 2 : tier < (expanded ? 3 : 2) ? 4 : 3;
    const phase = species.phase + tier * (key === 'strobus' ? 1.73 : 2.39996) + (expanded ? .43 : 0);
    for (let j = 0; j < count; j++) {
      const angle = phase + j * TAU / count + (rng() - .5) * .40;
      const radial = spreadAt(t) * (.80 + rng() * .20), attachY = y - .040;
      const origin = trunkAt(attachY), tipY = y + (rng() - .5) * (key === 'banksiana' ? .065 : .028);
      const center = [Math.cos(angle) * radial + origin[0], tipY, Math.sin(angle) * radial + origin[2]];
      const elbow = [origin[0] + Math.cos(angle) * radial * .50, y - .014, origin[2] + Math.sin(angle) * radial * .50];
      stem(tier < 1 ? 2 : 3, [origin, elbow, center], [.0105 * (1 - t * .4), .007, .0028], 6, 5);
      const crownScale = (1 - t * .38) * (.91 + rng() * .16);
      const radii = species.crown.map((v, k) => v * crownScale * (key === 'taeda' ? (k === 1 ? 1.14 : 1.12) : (k === 1 ? 1.21 : key === 'strobus' ? 1.22 : 1.27)));
      cushion(0, center, radii, angle, rng() * TAU, species.lobes);

      // A second offset lobe softens the outline and records the forked twigs.
      if ((j + tier) % 2 === 0 || key === 'strobus' || (expanded && (key === 'rigida' || key === 'banksiana'))) {
        // The mature pitch/jack pines carry additional inward-facing lobes:
        // fill their full crown volume rather than only widening the outer tips.
        const inward = (j + tier) % 2 !== 0 && key !== 'strobus';
        const offsetAngle = angle + (inward ? 1.85 : j % 2 ? -.55 : .55);
        const secondary = [center[0] + Math.cos(offsetAngle) * radii[0] * .45, center[1] + radii[1] * .43, center[2] + Math.sin(offsetAngle) * radii[0] * .45];
        if (key !== 'strobus') stem(3, [elbow, secondary], [.0055, .0019], 5, 4);
        cushion((j + tier) % 3 === 0 ? 1 : 0, secondary, radii.map((v, k) => v * (k === 1 ? .83 : .72)), offsetAngle, rng() * TAU, species.lobes, 9, 5);
      }

      // Needle pairs / triplets / five-needle fascicles stay solid at distance.
      for (let f = 0; f < 3; f++) {
        const localAngle = (f - 1) * .90, a = angle + localAngle;
        const lx = Math.cos(localAngle) * radii[0] * .83, lz = Math.sin(localAngle) * radii[2] * .83;
        const anchor = [center[0] + lx * Math.cos(angle) - lz * Math.sin(angle), center[1] + radii[1] * .43, center[2] + lx * Math.sin(angle) + lz * Math.cos(angle)];
        fascicle(anchor, [Math.cos(a), key === 'taeda' ? 1.4 : key === 'strobus' ? .40 : .72, Math.sin(a)], species, rng, f === 1 && (j + tier) % 3 === 0);
      }
      if ((j + tier * 2) % 7 === 0 && tier < levels.length - 1) {
        const c = [center[0] - Math.cos(angle) * .045, center[1] - radii[1] * .88 - species.cone[1] * .45, center[2] - Math.sin(angle) * .045];
        stem(3, [add(c, [0, species.cone[1] * .8, 0]), add(c, [0, species.cone[1] * 1.8, 0])], [.0025, .002], 4, 3);
        cushion(4, c, species.cone, angle + .6, .3, 3, 7, 5);
      }
    }
  }

  const leader = trunkAt(.96);
  cushion(1, leader, key === 'taeda' ? [.037, .057, .037] : [.050, .038, .045], species.phase, 1.4, species.lobes, 9, 5);
  if (key === 'taeda' || key === 'strobus') for (let j = 0; j < 3; j++) {
    const a = species.phase + j * TAU / 3;
    const c = add(leader, [Math.cos(a) * .030, -.018 + j * .010, Math.sin(a) * .030]);
    cushion(0, c, [.025, .047, .026], a, .7, 3, 7, 4);
    fascicle(add(c, [Math.cos(a) * .012, .020, Math.sin(a) * .012]), [Math.cos(a) * .38, 1, Math.sin(a) * .38], species, rng, true);
  }
  fascicle(add(leader, [0, .026, 0]), [0, 1, 0], species, rng, true);
  // Small rounded terminal buds and a branch collar, not detached ornaments.
  cushion(5, add(leader, [0, .047, 0]), [.007, .016, .007], .2, 0, 2, 6, 4);
  for (let j = 0; j < 3; j++) {
    const y = .30 + j * .17, c = trunkAt(y);
    cushion(3, add(c, [.016, 0, .006]), [.009, .013, .009], .5, .7, 2, 6, 4);
  }
  fit(row, start);

  const fresh = mix(species.color, tint(PALETTE.butter, [.43, .66, .24]), .20);
  return {
    materials: [
      { name: `${key} green needles`, color: [...species.color, 1], texture: 0 },
      { name: `${key} young needle tips`, color: [...fresh.map(v => v * 1.08), 1], texture: 0 },
      { name: `${key} lower fissured bark`, color: [...species.bark, 1], texture: 1 },
      { name: `${key} upper bark and twigs`, color: [...species.upper, 1], texture: 1 },
      { name: `${key} overlapping cone scales`, color: [...tint(mix(WOODS.walnut.base, PALETTE.clay, .35), [.78, .70, .48]), 1], texture: 2 },
      { name: `${key} warm resin buds`, color: [...tint(PALETTE.brass, [.88, .74, .42]), 1], texture: 1 },
    ],
    textures: await textures(),
    bake: { rays: 32, far: Math.min(row.w, row.d) * .09, strength: .32 },
  };
}
