// Eight flowering shrubs, two habits each. Closed, opaque, low-poly foliage and
// flowers; the three small material textures are identical across the family.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (c, factors) => c.map((v, i) => Math.min(255, v * factors[i]));
const rgb = c => [...c.map(v => v / 255), 1];
const green = factors => tint(PALETTE.sage, factors);
const BLOOMS = {
  buddleja: tint(PALETTE.lilac, [.76, .52, .91]),
  kerria: tint(PALETTE.butter, [1.05, .96, .29]),
  camellia: tint(PALETTE.blush, [1, .59, .77]),
  gardenia: PALETTE.ivory,
  daphne: tint(PALETTE.blush, [1, .60, .94]),
  hibiscus: tint(PALETTE.lilac, [1.04, .72, .99]),
  abelia: tint(PALETTE.blush, [1, .88, 1.02]),
  chaenomeles: tint(PALETTE.blush, [1.02, .57, .72]),
};

const SPECIES = {
  'buddleja-davidii': { key: 'buddleja', leaf: green([.42, .71, .41]), length: .25, width: .073, stems: 7, radius: .34, type: 'lance', phase: .12, arch: .04 },
  'kerria-japonica': { key: 'kerria', leaf: green([.54, .78, .33]), length: .16, width: .086, stems: 8, radius: .36, type: 'serrate', phase: .73, arch: .14 },
  'camellia-japonica': { key: 'camellia', leaf: green([.29, .57, .35]), length: .175, width: .10, stems: 7, radius: .32, type: 'oval', phase: 1.35, arch: .015 },
  'gardenia-jasminoides': { key: 'gardenia', leaf: green([.30, .62, .38]), length: .195, width: .086, stems: 7, radius: .33, type: 'oval', phase: 1.93, arch: .035 },
  'daphne-odora': { key: 'daphne', leaf: green([.39, .65, .34]), length: .185, width: .085, stems: 6, radius: .32, type: 'obovate', phase: 2.62, arch: .03 },
  'hibiscus-syriacus': { key: 'hibiscus', leaf: green([.48, .75, .35]), length: .16, width: .13, stems: 8, radius: .35, type: 'lobed', phase: 3.22, arch: .035 },
  'abelia-x-grandiflora': { key: 'abelia', leaf: green([.43, .67, .32]), length: .145, width: .080, stems: 9, radius: .39, type: 'oval', phase: 4.37, arch: .18 },
  'chaenomeles-speciosa': { key: 'chaenomeles', leaf: green([.48, .71, .37]), length: .14, width: .077, stems: 8, radius: .36, type: 'serrate', phase: 5.42, arch: .065 },
};

function randomFrom(text) {
  let state = 2166136261;
  for (const ch of text) state = Math.imul(state ^ ch.charCodeAt(0), 16777619);
  return () => {
    state += 0x6D2B79F5;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

function mesh(material, vertices, uvs, indices) {
  const normals = vertices.map(() => [0, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) normals[j] = add(normals[j], n);
  }
  const part = { material, positions: vertices.flat(), normals: normals.flatMap(unit), uvs: uvs.flat(), indices };
  part.box = bounds(part.positions);
  allParts().push(part);
  return part;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function frame(n) {
  n = unit(n);
  const x = unit(cross(Math.abs(n[1]) > .9 ? [0, 0, 1] : [0, 1, 0], n));
  return [x, unit(cross(n, x)), n];
}

function tube(material, points, radii, sides = 6) {
  const vertices = [], uvs = [], indices = [];
  for (let j = 0; j < points.length; j++) {
    const tangent = sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]);
    const [a, b] = frame(tangent);
    for (let k = 0; k < sides; k++) {
      const angle = k / sides * TAU;
      vertices.push(add(points[j], add(mul(a, Math.cos(angle) * radii[j]), mul(b, Math.sin(angle) * radii[j]))));
      uvs.push([k / sides, j / (points.length - 1)]);
      if (j) {
        const p = (j - 1) * sides + k, q = (j - 1) * sides + (k + 1) % sides;
        indices.push(p, q, q + sides, p, q + sides, p + sides);
      }
    }
  }
  const bottom = vertices.length;
  vertices.push(points[0], points[points.length - 1]);
  uvs.push([.5, 0], [.5, 1]);
  for (let k = 0; k < sides; k++) {
    indices.push(bottom, (k + 1) % sides, k);
    const a = (points.length - 1) * sides;
    indices.push(bottom + 1, a + k, a + (k + 1) % sides);
  }
  return mesh(material, vertices, uvs, indices);
}

// A closed twelve-point lens has a rounded upper surface and a real underside.
// Its outline, rather than an alpha card, supplies the leaf/petal silhouette.
function blade(material, base, direction, length, width, normal, shape = 'oval', curl = .035) {
  const x = unit(direction), y = unit(cross(normal, x)), z = unit(cross(x, y));
  let outline;
  if (shape === 'lobed') outline = [[0, 0], [.24, -.50], [.34, -.22], [.48, -.64], [.60, -.29], [.79, -.26], [1, 0], [.79, .26], [.60, .29], [.48, .64], [.34, .22], [.24, .50]];
  else if (shape === 'petal') outline = [[0, 0], [.28, -.33], [.67, -.51], [.91, -.35], [1, 0], [.91, .35], [.67, .51], [.28, .33]];
  else if (shape === 'lance') outline = [[0, 0], [.22, -.27], [.45, -.50], [.72, -.31], [1, 0], [.72, .31], [.45, .50], [.22, .27]];
  else if (shape === 'obovate') outline = [[0, 0], [.25, -.23], [.57, -.48], [.81, -.42], [1, 0], [.81, .42], [.57, .48], [.25, .23]];
  else if (shape === 'serrate') outline = [[0, 0], [.23, -.32], [.43, -.52], [.52, -.42], [.68, -.42], [1, 0], [.68, .42], [.52, .42], [.43, .52], [.23, .32]];
  else outline = [[0, 0], [.21, -.32], [.47, -.50], [.76, -.37], [1, 0], [.76, .37], [.47, .50], [.21, .32]];
  const at = (u, v, h) => add(base, add(mul(x, u * length), add(mul(y, v * width), mul(z, h))));
  const vertices = [at(.49, 0, width * .12 + length * curl * .24)];
  const uvs = [[.49, .5]];
  for (const [u, v] of outline) {
    vertices.push(at(u, v, length * curl * u * u));
    uvs.push([u, .5 + v * .88]);
  }
  const back = vertices.length;
  vertices.push(at(.49, 0, -width * .055));
  uvs.push([.49, .5]);
  const indices = [];
  for (let i = 0; i < outline.length; i++) {
    const a = i + 1, b = (i + 1) % outline.length + 1;
    indices.push(0, a, b, back, b, a);
  }
  const part = mesh(material, vertices, uvs, indices);
  // Broad, upward-facing normals keep the little curved surfaces soft in the
  // game's light; shared rim vertices otherwise give petals a hard, grey edge.
  const soft = [z];
  for (const [u, v] of outline) soft.push(unit(add(mul(z, .82), add(mul(x, (u - .5) * .46), mul(y, v * .70)))));
  soft.push(mul(z, -1));
  part.normals = soft.flat();
  return part;
}

function bead(material, center, radius, elongation = 1) {
  const vertices = [add(center, [0, radius * elongation, 0]), add(center, [0, -radius * elongation, 0])];
  const uvs = [[.5, 0], [.5, 1]], indices = [];
  for (let i = 0; i < 6; i++) {
    const angle = i / 6 * TAU;
    vertices.push(add(center, [Math.cos(angle) * radius, 0, Math.sin(angle) * radius]));
    uvs.push([i / 6, .5]);
  }
  for (let i = 0; i < 6; i++) indices.push(0, 2 + (i + 1) % 6, 2 + i, 1, 2 + i, 2 + (i + 1) % 6);
  return mesh(material, vertices, uvs, indices);
}

function petals(center, normal, radius, count, material = 4, phase = 0, curl = .16, offset = .11) {
  const [x, y, n] = frame(normal);
  for (let k = 0; k < count; k++) {
    const angle = phase + k / count * TAU;
    const direction = add(mul(x, Math.cos(angle)), mul(y, Math.sin(angle)));
    blade(material, add(center, mul(direction, radius * offset)), direction, radius * (1 - offset), radius * (count > 6 ? .63 : 1.02), n, 'petal', curl);
  }
}

function blossom(cfg, center, normal, random, scale = 1) {
  const key = cfg.key, [x, y, n] = frame(normal), phase = random() * TAU;
  if (key === 'buddleja') {
    // Separate round florets make a lumpy tapered panicle, never a plain cone.
    const axis = unit(add(mul(n, .22), [0, 1, 0]));
    const [u, v] = frame(axis);
    tube(5, [center, add(center, mul(axis, .105 * scale)), add(center, mul(axis, .207 * scale))], [.015 * scale, .010 * scale, .002 * scale], 5);
    const counts = [5, 5, 4, 3, 1];
    for (let j = 0; j < counts.length; j++) {
      const t = j / 4, r = .027 * (1 - t) * scale;
      for (let k = 0; k < counts[j]; k++) {
        const a = phase + k / counts[j] * TAU + j * .63;
        const p = add(center, add(mul(axis, (.018 + t * .188) * scale), add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))));
        bead(k % 3 === 0 ? 5 : 4, p, (.023 - t * .010) * scale, .87);
      }
    }
    return;
  }
  if (key === 'daphne') {
    // Small four-lobed pink flowers in compact terminal bouquets.
    for (let j = 0; j < 7; j++) {
      const a = j * 2.399963 + phase, r = j === 0 ? 0 : .052 * scale;
      const p = add(center, add(mul(x, Math.cos(a) * r), add(mul(y, Math.sin(a) * r), mul(n, j === 0 ? .027 : .007))));
      petals(p, n, .037 * scale, 4, j % 3 === 0 ? 5 : 4, a, .10, .06);
      bead(6, add(p, mul(n, .006)), .005 * scale);
    }
    return;
  }
  if (key === 'abelia') {
    // Three flared trumpet bells per airy tip, backed by rosy persistent calyces.
    for (let j = 0; j < 3; j++) {
      const a = phase + j * 2.4, outward = unit(add(mul(x, Math.cos(a) * .6), add(mul(y, Math.sin(a) * .6), mul(n, .9))));
      const root = add(center, mul(outward, .023)), tip = add(root, mul(outward, .045 * scale));
      tube(5, [center, tip], [.008 * scale, .019 * scale], 5);
      petals(tip, outward, .032 * scale, 5, 4, a, .05, .2);
      bead(7, add(tip, mul(outward, .001)), .009 * scale, .5);
    }
    return;
  }
  const radius = ({ kerria: .077, camellia: .092, gardenia: .091, hibiscus: .108, chaenomeles: .074 })[key] * scale;
  if (key === 'camellia' || key === 'gardenia') {
    petals(center, n, radius, key === 'camellia' ? 7 : 5, 4, phase, .21);
    petals(add(center, mul(n, radius * .17)), n, radius * .65, 5, 5, phase + .55, .32, .04);
    bead(6, add(center, mul(n, radius * .31)), radius * .16, .6);
  } else {
    petals(center, n, radius, 5, 4, phase, key === 'hibiscus' ? .11 : .24, .035);
    if (key === 'hibiscus') {
      petals(add(center, mul(n, .005)), n, radius * .37, 5, 7, phase, .06, 0);
      const tip = add(center, mul(n, radius * .62));
      tube(6, [center, tip], [radius * .048, radius * .037], 5);
      for (let i = 0; i < 3; i++) bead(6, add(tip, mul(x, (i - 1) * radius * .055)), radius * .055);
    } else {
      bead(6, add(center, mul(n, radius * .17)), radius * .18, .6);
      for (let j = 0; j < 3; j++) {
        const a = phase + j / 3 * TAU;
        bead(6, add(center, add(mul(n, radius * .19), add(mul(x, Math.cos(a) * radius * .20), mul(y, Math.sin(a) * radius * .20)))), radius * .052);
      }
    }
  }
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((v - .5) / .014, 2));
      const vein = Math.exp(-Math.pow(Math.sin((u - Math.abs(v - .5) * .76) * Math.PI * 9) / .12, 2)) * Math.max(0, 1 - Math.abs(v - .5) * 2.3);
      const light = .93 + .06 * midrib + .025 * vein + (noise(u, v, 22, 59) - .5) * .025;
      return PALETTE.white.map(c => c * light);
    }),
    texture(128, (u, v) => {
      const grain = Math.sin(u * TAU * 14 + Math.sin(v * TAU * 3) * .5);
      return WOODS.walnut.base.map(c => c * (.96 + grain * .055 + (noise(u, v, 32, 159) - .5) * .06));
    }),
    texture(128, (u, v) => {
      const veins = Math.pow(.5 + .5 * Math.sin((u + Math.abs(v - .5) * .25) * TAU * 10), 12);
      const dots = Math.pow(Math.max(0, Math.cos(u * TAU * 8) * Math.cos(v * TAU * 9)), 14);
      return PALETTE.white.map(c => c * (.96 - veins * .045 - dots * .045 + (noise(u, v, 16, 259) - .5) * .025));
    }),
  ]);
  return sharedTextures;
}

function fit(row, start) {
  const parts = allParts().slice(start), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.box.min[k]);
    max[k] = Math.max(max[k], part.box.max[k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const entry = Object.entries(SPECIES).find(([name]) => row.short.includes(name));
  if (!entry) throw new Error(`nat059: unknown shrub ${row.short}`);
  const [species, cfg] = entry;
  const spreading = /002-v1$/.test(row.short) || /비대칭|넓게/.test(row.name);
  const random = randomFrom(species + (spreading ? ':spreading' : ':basic'));
  const start = allParts().length, foliage = [];
  const count = cfg.stems + (spreading ? 1 : 0), flowerTips = [];
  tube(0, [[0, 0, 0], [.003, .07, 0], [-.008, .18, .003]], [.027, .024, .018], 7);
  for (let i = 0; i < count; i++) {
    const angle = cfg.phase + i / count * TAU + (random() - .5) * .27;
    const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-radial[2], 0, radial[0]];
    const leader = i === 0;
    const reach = leader ? .055 : cfg.radius * (.88 + random() * .20) * (spreading ? 1 + .19 * Math.cos(angle - .35) : 1);
    const height = leader ? .89 : .60 + random() * .18 + (spreading ? Math.sin(angle + .8) * .10 : 0);
    const root = [radial[0] * .014, .055, radial[2] * .014];
    const points = [root, add(mul(radial, reach * .30), [0, height * .45, 0]), add(mul(radial, reach * .72), [0, height * .84 + cfg.arch, 0]), add(mul(radial, reach), [0, height, 0])];
    tube(cfg.key === 'kerria' ? 3 : 0, points, [.014, .012, .008, .0048], 6);
    const onBranch = t => {
      const j = Math.min(2, Math.floor(t * 3));
      return mix(points[j], points[j + 1], t * 3 - j);
    };
    const tiers = cfg.key === 'abelia' ? 5 : 4;
    for (let tier = 0; tier < tiers; tier++) {
      const t = .32 + tier * (tiers === 5 ? .135 : .17) + (random() - .5) * .045, p = onBranch(t);
      for (const sign of [-1, 1]) {
        const stagger = cfg.key === 'daphne' ? .26 : .45;
        const direction = unit(add(mul(radial, stagger + random() * .24), add(mul(side, sign * (.76 + random() * .22)), [0, .11 + random() * .31, 0])));
        const length = cfg.length * (.84 + random() * .24), width = cfg.width * (.86 + random() * .20);
        foliage.push([1 + (random() > .70 ? 1 : 0), add(p, mul(direction, .006)), direction, length, width, unit(add([0, 1, 0], mul(radial, .24))), cfg.type]);
      }
    }
    const end = points[3];
    const flowerBase = add(end, [0, cfg.key === 'daphne' ? .075 : .012, 0]);
    if (cfg.key === 'daphne') tube(0, [end, flowerBase], [.0035, .0028], 5);
    flowerTips.push([flowerBase, unit(add(mul(radial, .56), [0, .85, 0])), (.90 + random() * .16) * (cfg.key === 'daphne' ? 1.20 : 1), true]);
    // Lateral shoots fill the canopy with connected foliage, not floating blobs.
    const t = .63 + random() * .11, rootTwig = onBranch(t);
    const direction = unit(add(mul(radial, .36), add(mul(side, i % 2 ? -.8 : .8), [0, .38, 0])));
    const tip = add(rootTwig, mul(direction, cfg.key === 'abelia' ? .17 : .135));
    tube(cfg.key === 'abelia' ? 8 : 0, [rootTwig, tip], [.006, .0028], 5);
    for (const sign of [-1, 1]) {
      const leafDir = unit(add(mul(direction, .45), add(mul(radial, sign * .66), [0, .22, sign * .22])));
      foliage.push([2, mix(rootTwig, tip, .63), leafDir, cfg.length * .79, cfg.width * .85, [0, 1, 0], cfg.type]);
    }
    if (i % 2 === 0 || cfg.key === 'chaenomeles') flowerTips.push([tip, unit(add(direction, [0, .70, 0])), .77, false]);
    for (let j = 0; j < (cfg.key === 'daphne' ? 4 : 2); j++) {
      const a = angle + j * TAU / (cfg.key === 'daphne' ? 4 : 2) + .65;
      foliage.push([2, add(end, [0, -.045, 0]), unit([Math.cos(a), .24, Math.sin(a)]), cfg.length * .75, cfg.width * .86, [0, 1, 0], cfg.type]);
    }
    if (i % 3 === 1) bead(5, add(end, [.012, .044, -.015]), .016, 1.45);
  }
  for (const args of foliage) blade(...args);
  for (let i = 0; i < flowerTips.length; i++) {
    if ((cfg.key === 'daphne' || cfg.key === 'abelia') && !flowerTips[i][3]) continue;
    blossom(cfg, ...flowerTips[i].slice(0, 2), random, flowerTips[i][2]);
  }
  fit(row, start);
  const flower = BLOOMS[cfg.key];
  return {
    materials: [
      { name: `${cfg.key} bark`, texture: 1 },
      { name: `${cfg.key} green veined foliage`, color: rgb(cfg.leaf), texture: 0 },
      { name: `${cfg.key} younger foliage`, color: rgb(tint(cfg.leaf, [1.09, 1.07, 1.03])), texture: 0 },
      { name: 'Kerria living green canes', color: rgb(green([.53, .65, .30])), texture: 0 },
      { name: `${cfg.key} coloured petals`, color: rgb(flower), texture: 2 },
      { name: `${cfg.key} buds and inner petals`, color: rgb(tint(flower, cfg.key === 'gardenia' ? [.97, .97, .92] : [.96, .83, .93])), texture: 2 },
      { name: 'Warm golden pollen', color: rgb(tint(PALETTE.butter, [1.02, .89, .39])), texture: 2 },
      { name: 'Rose flower throat', color: rgb(tint(PALETTE.blush, [.63, .31, .47])), texture: 2 },
      { name: 'Copper new twigs', color: rgb(tint(PALETTE.clay, [.67, .61, .55])), texture: 1 },
    ],
    textures: await textures(),
    bake: { strength: .28, far: Math.min(.14, row.h * .16), rays: 32 },
  };
}
