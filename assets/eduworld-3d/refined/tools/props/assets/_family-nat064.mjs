// Eleven low woody groundcovers, twenty-one catalog forms. All foliage is solid
// geometry: no alpha cards, ground pads, labels, or hidden bounding-box helpers.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const multiply = (a, k) => a.map(v => v * k);
// Botanical shades retain palette hues, concentrating their chroma so the
// renderer's warm room lighting cannot turn the plants grey or mint-white.
function botanical(color, chroma = 3, value = .68) {
  const mean = color.reduce((s, v) => s + v, 0) / 3;
  return color.map(v => Math.max(0, Math.min(255, (mean + (v - mean) * chroma) * value)));
}
const rgb = color => [...color.map(v => {
  const srgb = v / 255;
  return srgb <= .04045 ? srgb / 12.92 : Math.pow((srgb + .055) / 1.055, 2.4);
}), 1];
function random(seed) {
  let state = 2166136261;
  for (const character of seed) state = Math.imul(state ^ character.codePointAt(0), 16777619);
  return () => {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ state >>> 15, state | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const scale = (a, k) => a.map(v => v * k);
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const along = (a, b, t) => add(scale(a, 1 - t), scale(b, t));

const SPECIES = [
  { key: 'rosemary', name: '포복로즈마리', type: 'needle', stems: 9, leaf: .105, width: .023,
    green: botanical(mix(P.sage, P.teal, .5), 2.7, .62), flower: botanical(mix(P.sky, P.navy, .3), 2.5, .93) },
  { key: 'ceanothus', name: '포복세아노서스', type: 'oval', stems: 7, leaf: .11, width: .068,
    green: botanical(mix(P.sage, P.teal, .25), 3.6, .64), flower: botanical(mix(P.sky, P.lilac, .35), 3.1, .85) },
  { key: 'bearberry', name: '베어베리', type: 'obovate', stems: 8, leaf: .115, width: .085,
    green: botanical(mix(P.sage, P.teal, .1), 3.1, .68), flower: botanical(mix(P.blush, P.lilac, .12), 2.0, .98) },
  { key: 'mahonia', name: '포복마호니아', type: 'holly', stems: 7, leaf: .12, width: .062,
    green: botanical(mix(P.sage, P.teal, .4), 3.3, .62), flower: botanical(P.butter, 2, 1) },
  { key: 'rhus-low', name: '향기옻나무 저성형', type: 'trifoliate', stems: 8, leaf: .115, width: .062,
    green: botanical(mix(P.sage, P.butter, .12), 3, .7), flower: botanical(mix(P.clay, P.blush, .5), 1.7, .9) },
  { key: 'sandcherry', name: '왜성자두', type: 'lance', stems: 8, leaf: .135, width: .054,
    green: botanical(mix(P.sage, P.mint, .25), 3, .68), flower: P.ivory },
  { key: 'pittosporum', name: '포복피토스포룸', type: 'spoon', stems: 7, leaf: .15, width: .085,
    green: botanical(mix(P.sage, P.teal, .45), 3, .64), flower: mix(P.ivory, P.butter, .36) },
  { key: 'thuja', name: '서양측백 저성형', type: 'spray', stems: 8, leaf: .14, width: .075,
    green: botanical(mix(P.sage, P.teal, .16), 3.3, .66), flower: P.brass },
  { key: 'rose', name: '포복장미', type: 'rose', stems: 7, leaf: .115, width: .058,
    green: botanical(mix(P.sage, P.teal, .3), 3, .63), flower: botanical(mix(P.blush, P.lilac, .2), 2.7, .92) },
  { key: 'rubus', name: '루부스 칼리키노이데스', type: 'lobed', stems: 8, leaf: .16, width: .14,
    green: botanical(mix(P.sage, P.brass, .12), 3, .65), flower: P.ivory },
  { key: 'rhus-grolow', name: '향기옻나무 그로로우', type: 'trifoliate', stems: 7, leaf: .125, width: .073,
    green: botanical(mix(P.sage, P.butter, .25), 3.1, .68), flower: botanical(mix(P.blush, P.clay, .4), 1.9, .9) },
];

// The same three opaque 128px images are reused byte-for-byte by every species.
let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-Math.pow((u - .5) / .02, 2));
      const veins = Math.exp(-Math.pow(Math.sin((v - Math.abs(u - .5) * .9) * 24) / .13, 2));
      const edge = Math.pow(Math.abs(u - .5) * 2, 2);
      return multiply(P.white, .91 + rib * .065 + veins * .026 - edge * .028 + Math.sin(u * 70 + v * 63) * .005);
    }),
    texture(128, (u, v) => {
      const stripe = Math.pow(Math.cos((u - .5) * 19), 8) * .027;
      const dots = Math.pow(Math.max(0, Math.sin(u * 67) * Math.sin(v * 53)), 16) * .045;
      return multiply(P.white, .94 + stripe - dots - v * .035);
    }),
    texture(128, (u, v) => {
      const grain = Math.pow(Math.sin(u * 48 + Math.sin(v * 16) * .5), 10);
      return multiply(mix(WOODS.walnut.base, P.clay, .2), .88 + .08 * Math.sin(v * 9) - grain * .1);
    }),
  ]);
  return sharedTextures;
}

function mesh(material, positions, normals, uvs, indices) {
  const box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    box.min[k] = Math.min(box.min[k], positions[i + k]);
    box.max[k] = Math.max(box.max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs, indices, box };
  allParts().push(part);
  return part;
}

function twig(a, b, radius = .005, endRadius = radius * .56, material = 0) {
  const direction = unit(sub(b, a));
  const side = unit(cross(direction, Math.abs(direction[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
  const up = cross(side, direction);
  const positions = [], normals = [], uvs = [], indices = [], segments = 5;
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < segments; i++) {
    const angle = TAU * i / segments;
    const normal = add(scale(side, Math.cos(angle)), scale(up, Math.sin(angle)));
    positions.push(...add(ring ? b : a, scale(normal, ring ? endRadius : radius)));
    normals.push(...normal); uvs.push(i / segments, ring);
  }
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    indices.push(i, segments + j, j, i, segments + i, segments + j);
  }
  for (let i = 1; i < segments - 1; i++) indices.push(0, i, i + 1, segments, segments + i + 1, segments + i);
  return mesh(material, positions, normals, uvs, indices);
}

const OUTLINES = {
  needle: [[0, 0], [-.5, .21], [-.43, .78], [0, 1], [.43, .78], [.5, .21]],
  oval: [[0, 0], [-.37, .12], [-.5, .4], [-.39, .78], [0, 1], [.39, .78], [.5, .4], [.37, .12]],
  obovate: [[0, 0], [-.24, .17], [-.44, .5], [-.5, .78], [-.28, .96], [0, 1], [.28, .96], [.5, .78], [.44, .5], [.24, .17]],
  spoon: [[0, 0], [-.18, .15], [-.43, .44], [-.5, .75], [-.33, .96], [0, 1], [.33, .96], [.5, .75], [.43, .44], [.18, .15]],
  lance: [[0, 0], [-.28, .15], [-.44, .37], [-.4, .45], [-.5, .59], [-.26, .78], [0, 1], [.26, .78], [.5, .59], [.4, .45], [.44, .37], [.28, .15]],
  holly: [[0, 0], [-.32, .15], [-.24, .28], [-.55, .4], [-.3, .51], [-.48, .73], [0, 1], [.48, .73], [.3, .51], [.55, .4], [.24, .28], [.32, .15]],
  rose: [[0, 0], [-.32, .16], [-.29, .3], [-.5, .45], [-.38, .55], [-.46, .72], [0, 1], [.46, .72], [.38, .55], [.5, .45], [.29, .3], [.32, .16]],
  lobed: [[0, 0], [-.32, .09], [-.49, .27], [-.32, .4], [-.5, .57], [-.31, .74], [-.16, .73], [0, 1], [.16, .73], [.31, .74], [.5, .57], [.32, .4], [.49, .27], [.32, .09]],
  spray: [[0, 0], [-.35, .22], [-.48, .43], [-.2, .38], [-.38, .67], [-.13, .62], [-.2, .86], [0, 1], [.2, .86], [.13, .62], [.38, .67], [.2, .38], [.48, .43], [.35, .22]],
};

// Closed, gently folded lens with a rounded leaf silhouette and a raised midrib.
function leaf(material, base, length, width, yaw, pitch = .1, shape = 'oval') {
  const outline = OUTLINES[shape] || OUTLINES.oval;
  const direction = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
  const side = [Math.cos(yaw), 0, -Math.sin(yaw)];
  const up = cross(direction, side);
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [x, t] of outline) {
    const curl = Math.sin(t * Math.PI) * length * .022;
    positions.push(...add(add(add(base, scale(direction, length * t)), scale(side, width * x)), scale(up, curl)));
    normals.push(...unit(add(scale(up, .8), scale(side, x * .55))));
    uvs.push(x + .5, 1 - t);
  }
  const count = outline.length;
  positions.push(...add(add(base, scale(direction, length * .48)), scale(up, length * .075)));
  positions.push(...add(add(base, scale(direction, length * .48)), scale(up, -length * .024)));
  normals.push(...up, ...scale(up, -1)); uvs.push(.5, .52, .5, .52);
  for (let i = 0; i < count; i++) indices.push(count, i, (i + 1) % count, count + 1, (i + 1) % count, i);
  return mesh(material, positions, normals, uvs, indices);
}

function pebble(material, center, radii, segments = 6, rings = 2) {
  const positions = [], normals = [], uvs = [], indices = [];
  positions.push(center[0], center[1] + radii[1], center[2]); normals.push(0, 1, 0); uvs.push(.5, 0);
  for (let ring = 1; ring <= rings; ring++) for (let i = 0; i < segments; i++) {
    const phi = Math.PI * ring / (rings + 1), theta = TAU * i / segments;
    const direction = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
    positions.push(...add(center, direction.map((v, k) => v * radii[k])));
    normals.push(...unit(direction.map((v, k) => v / radii[k]))); uvs.push(i / segments, ring / (rings + 1));
  }
  const bottom = positions.length / 3;
  positions.push(center[0], center[1] - radii[1], center[2]); normals.push(0, -1, 0); uvs.push(.5, 1);
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    indices.push(0, 1 + j, 1 + i);
    for (let r = 0; r < rings - 1; r++) {
      const k = 1 + r * segments;
      indices.push(k + i, k + j, k + segments + j, k + i, k + segments + j, k + segments + i);
    }
    indices.push(bottom, 1 + (rings - 1) * segments + i, 1 + (rings - 1) * segments + j);
  }
  return mesh(material, positions, normals, uvs, indices);
}

function bloom(center, radius, { material = 4, petals = 5, rotate = 0, cup = .2, eye = true } = {}) {
  const positions = [], normals = [], uvs = [], indices = [], segments = petals * 3;
  for (let i = 0; i < segments; i++) {
    const angle = TAU * i / segments + rotate;
    const lobe = .9 + .1 * Math.cos(i / 3 * TAU);
    const r = radius * lobe;
    positions.push(center[0] + Math.sin(angle) * r, center[1] + radius * cup * lobe, center[2] + Math.cos(angle) * r);
    normals.push(...unit([Math.sin(angle) * .2, 1, Math.cos(angle) * .2]));
    uvs.push(.5 + Math.sin(angle) * r / radius * .5, .5 + Math.cos(angle) * r / radius * .5);
  }
  positions.push(...center, center[0], center[1] - radius * .18, center[2]);
  normals.push(0, 1, 0, 0, -1, 0); uvs.push(.5, .5, .5, .5);
  for (let i = 0; i < segments; i++) indices.push(segments, i, (i + 1) % segments, segments + 1, (i + 1) % segments, i);
  mesh(material, positions, normals, uvs, indices);
  if (eye) pebble(6, add(center, [0, radius * .09, 0]), [radius * .2, radius * .13, radius * .2], 5, 1);
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  const factors = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const offset = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - offset[k]) * factors[k];
      const normal = unit(part.normals.slice(i, i + 3).map((v, k) => v / factors[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k];
    }
    part.box = { min: [0, 1, 2].map(k => (part.box.min[k] - offset[k]) * factors[k]), max: [0, 1, 2].map(k => (part.box.max[k] - offset[k]) * factors[k]) };
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.startsWith(s.name));
  if (!species) throw new Error(`Unknown nat064 species: ${row.name}`);
  const broad = row.name.includes('비대칭');
  const rand = random(`${species.key}:${row.name}:${row.short}`);
  const chooseGreen = () => 1 + (rand() < .2 ? 0 : rand() < .78 ? 1 : 2);
  const start = allParts().length, H = .27;
  const materials = [
    { name: 'Fine warm woody runners', texture: 2 },
    { name: `${species.key} shaded green`, texture: 0, color: rgb(multiply(species.green, .85)) },
    { name: `${species.key} natural green`, texture: 0, color: rgb(species.green) },
    { name: `${species.key} new green`, texture: 0, color: rgb(multiply(species.green, 1.1)) },
    { name: `${species.key} petals`, texture: 1, color: rgb(species.flower) },
    { name: `${species.key} petal folds`, texture: 1, color: rgb(multiply(species.flower, .88)) },
    { name: 'Warm pollen', texture: 1, color: rgb(botanical(P.butter, 2.1, .95)) },
    { name: 'Ripening fruit', texture: 1, color: rgb(botanical(mix(P.clay, P.blush, .5), 1.7, .92)) },
    { name: 'Dark ripe fruit', texture: 1, color: rgb(botanical(mix(P.navy, P.lilac, .25), 1.7, .58)) },
  ];
  const stems = species.stems + (broad ? 1 : 0);
  const phase = rand() * TAU;
  const tips = [];
  const matHabit = ['bearberry', 'rubus'].includes(species.key);
  const archHabit = ['rose', 'pittosporum', 'ceanothus', 'thuja'].includes(species.key);
  const patches = matHabit
    ? [[-.15, -.08], [.13, .08], [-.02, .15]]
    : species.key === 'rosemary' ? [[-.12, -.09], [.12, .03]]
    : species.key === 'rhus-grolow' ? [[-.13, .02], [.1, -.08]]
    : [[-.055, -.035], [.07, .04], [0, .02]];
  // Several rooting points and uneven curved runners, rather than one starburst.
  for (let i = 0; i < stems; i++) {
    const yaw = phase + i / stems * TAU + (rand() - .5) * (matHabit ? .65 : .42);
    const reach = .34 + rand() * .12 + (broad && i % 3 === 0 ? .07 : 0);
    const patch = patches[i % patches.length];
    const root = [patch[0], .007, patch[1]];
    const bend = [root[0] * .5 + Math.sin(yaw - .13) * reach * .48, H * ((archHabit ? .45 : .28) + rand() * .16), root[2] * .5 + Math.cos(yaw - .13) * reach * .48];
    const tip = [Math.sin(yaw) * reach, H * ((matHabit ? .36 : archHabit ? .5 : .55) + rand() * .22), Math.cos(yaw) * reach];
    twig(root, bend, .0063, .0044);
    const flowerSupport = species.key === 'thuja' || species.key.startsWith('rhus-') ? tip : add(tip, [0, .052, 0]);
    twig(bend, flowerSupport, .0044, .0017);
    if (i < 3) twig([0, .005, 0], root, .005, .004);
    tips.push({ tip, bend, yaw, index: i });
    const levels = species.type === 'lobed' ? 3 : species.type === 'needle' ? 6 : 4;
    for (let n = 0; n < levels; n++) {
      const t = .16 + .79 * n / (levels - 1);
      const anchor = t < .5 ? along(root, bend, t * 2) : along(bend, tip, (t - .5) * 2);
      const size = .83 + rand() * .28;
      const pitch = (matHabit ? .02 : .08) + rand() * (species.type === 'spray' ? .42 : .25);
      if (species.type === 'trifoliate') {
        if (n === 3) continue;
        for (const offset of [-.88, 0, .88]) leaf(chooseGreen(), anchor, species.leaf * size * (offset ? .82 : 1), species.width * size, yaw + offset, pitch, 'oval');
      } else if (species.type === 'holly') {
        for (const side of [-1, 1]) leaf(chooseGreen(), anchor, species.leaf * size, species.width * size, yaw + side * 1.08, pitch, 'holly');
      } else if (species.type === 'spoon') {
        if (n % 2) continue;
        for (let j = 0; j < 4; j++) leaf(chooseGreen(), anchor, species.leaf * size, species.width * size, yaw + j * TAU / 4, pitch + .13, 'spoon');
      } else if (species.type === 'lobed') {
        for (const side of [-1, 1]) leaf(chooseGreen(), anchor, species.leaf * size, species.width * size, yaw + side * .96, pitch, 'lobed');
      } else {
        for (const side of [-1, 1]) {
          const shape = species.type === 'rose' ? 'rose' : species.type;
          leaf(chooseGreen(), anchor, species.leaf * size, species.width * size, yaw + side * (species.type === 'needle' ? 1.1 : .96), pitch, shape);
        }
      }
    }
    if (!['lobed', 'spoon'].includes(species.type)) leaf(chooseGreen(), tip, species.leaf * .85, species.width * .86, yaw, .2, species.type === 'trifoliate' ? 'oval' : species.type);
    // A short fork fills the interior with the plant's characteristic leaf form.
    if (i % 2 === 0 && species.type !== 'lobed') {
      const fork = add(bend, [Math.sin(yaw + .9) * .12, .045, Math.cos(yaw + .9) * .12]);
      twig(bend, fork, .003, .0016);
      for (let j = 0; j < (species.type === 'needle' ? 5 : 3); j++) leaf(chooseGreen(), fork, species.leaf * .85, species.width, yaw + j * TAU / (species.type === 'needle' ? 5 : 3), .15, species.type === 'trifoliate' ? 'oval' : species.type);
    }
  }

  // Small rooted shoots close the canopy's interior. Their leaves, not a ground
  // disc or generic blob, supply the low rounded volume of a groundcover bed.
  for (let i = 0; i < (matHabit ? 4 : 3); i++) {
    const yaw = phase + i * 2.4 + .7;
    const r = matHabit ? .14 : .105;
    const p = [Math.sin(yaw) * r, H * (matHabit ? .31 : .38), Math.cos(yaw) * r];
    const patch = patches[i % patches.length];
    twig([patch[0], .006, patch[1]], p, .0036, .0016);
    const count = species.type === 'needle' ? 4 : 3;
    for (let j = 0; j < count; j++) {
      const shape = species.type === 'trifoliate' ? 'oval' : species.type;
      leaf(chooseGreen(), p, species.leaf * .9, species.width * 1.03, yaw + j * TAU / count, .1 + rand() * .13, shape);
    }
  }

  for (const { tip, bend, yaw, index: i } of tips) {
    const center = add(tip, [0, .052, 0]);
    if (species.key === 'rosemary') {
      for (let j = 0; j < 2; j++) {
        const p = add(along(bend, tip, .62 + j * .3), [0, .045, 0]);
        // A hood, broad lower lip, and two little side lobes, all softly solid.
        pebble(4, p, [.03, .014, .035], 6, 1);
        pebble(5, add(p, [Math.sin(yaw) * .012, .026, Math.cos(yaw) * .012]), [.02, .019, .022], 6, 1);
        for (const side of [-1, 1]) pebble(4, add(p, [Math.cos(yaw) * side * .026, .008, -Math.sin(yaw) * side * .026]), [.021, .012, .025], 6, 1);
      }
    } else if (species.key === 'ceanothus') {
      for (let j = 0; j < 6; j++) {
        const angle = j * 2.4 + i;
        const p = add(center, [Math.sin(angle) * .036, .018 + (j % 3) * .009, Math.cos(angle) * .036]);
        for (let petal = 0; petal < 3; petal++) {
          const a = angle + petal * TAU / 3;
          const at = add(p, [Math.sin(a) * .011, petal * .0015, Math.cos(a) * .011]);
          pebble(j % 3 ? 4 : 5, at, [.014, .01, .014], 5, 1);
        }
      }
    } else if (species.key === 'bearberry') {
      for (let j = 0; j < 3; j++) {
        const p = add(center, [Math.sin(yaw + j * 1.7) * .032, -.005 + j * .004, Math.cos(yaw + j * 1.7) * .032]);
        twig(center, add(p, [0, -.025, 0]), .0018, .0012);
        pebble(j % 2 ? 5 : 4, add(p, [0, -.035, 0]), [.023, .028, .023], 6, 2);
      }
      if (i % 2 === 0) pebble(7, add(along(bend, tip, .62), [0, .017, 0]), [.019, .017, .019]);
    } else if (species.key === 'mahonia') {
      const top = add(center, [0, .067, 0]);
      twig(center, top, .002, .0013, 2);
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4, p = add(center, [Math.sin(a) * .021, j * .012, Math.cos(a) * .021]);
        const r = .03 - j * .002;
        pebble(j % 3 ? 4 : 6, p, [r, .016, r], 6, 1);
      }
      if (i % 2 === 0) pebble(8, add(bend, [0, .019, 0]), [.019, .018, .019]);
    } else if (species.key.startsWith('rhus-')) {
      if (i % 2 === 0) for (let j = 0; j < 3; j++) {
        const p = add(along(bend, tip, .75), [Math.sin(j * 2.4) * .017, .022, Math.cos(j * 2.4) * .017]);
        pebble(7, p, [.014, .014, .014], 5, 1);
      }
    } else if (species.key === 'sandcherry') {
      for (let j = 0; j < 2; j++) {
        const p = add(center, [Math.sin(yaw + j * 2) * .035, .004 + j * .01, Math.cos(yaw + j * 2) * .035]);
        bloom(p, .048, { rotate: yaw + j, cup: .13 });
      }
      if (i % 3 === 0) pebble(7, add(bend, [0, .023, 0]), [.014, .019, .014]);
    } else if (species.key === 'pittosporum') {
      for (let j = 0; j < 3; j++) bloom(add(center, [Math.sin(j * 2.4) * .033, j * .003, Math.cos(j * 2.4) * .033]), .036, { rotate: j + yaw });
    } else if (species.key === 'rose') {
      for (let j = 0; j < 2; j++) {
        const p = add(center, [Math.sin(yaw + j * 2) * .045, j * .015, Math.cos(yaw + j * 2) * .045]);
        for (let petal = 0; petal < 5; petal++) {
          const a = yaw + j + petal * TAU / 5;
          const at = add(p, [Math.sin(a) * .029, (petal % 2) * .003, Math.cos(a) * .029]);
          pebble(4, at, [.044, .019, .044], 6, 1);
        }
        pebble(5, add(p, [0, .019, 0]), [.029, .022, .029], 6, 1);
      }
      pebble(5, add(along(bend, tip, .54), [0, .025, 0]), [.018, .027, .018], 6, 1);
    } else if (species.key === 'rubus') {
      for (let j = 0; j < 2; j++) bloom(add(center, [Math.sin(yaw + j * 2) * .038, j * .008, Math.cos(yaw + j * 2) * .038]), .04, { rotate: yaw + j });
      const fruit = add(along(bend, tip, .65), [0, .025, 0]);
      pebble(7, fruit, [.024, .025, .024], 7, 2);
    }
  }
  const parts = allParts().slice(start);
  fit(parts, row);
  const points = parts.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds nat064 budget`);
  return { materials, textures: await textures(), bake: { strength: .22, far: Math.max(.045, row.h * .32), rays: 32 } };
}
