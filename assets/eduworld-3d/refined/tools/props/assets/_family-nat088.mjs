// Five magnolias, three habits each. Opaque, closed petal/leaf meshes; shared 128px textures.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, n) => a.map(v => v * n);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (color, channels) => color.map((v, i) => v * channels[i]);
const linear = color => [...color.map(v => {
  const s = Math.max(0, Math.min(255, v)) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

function random(seed) {
  let n = 2166136261;
  for (const c of seed) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => {
    n += 0x6d2b79f5;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function part(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const normal = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normals[at + k] += normal[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const shape = { material, positions, normals, uvs, indices };
  bounds(shape);
  allParts().push(shape);
  return shape;
}

function bounds(shape) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < shape.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], shape.positions[i + k]); max[k] = Math.max(max[k], shape.positions[i + k]);
  }
  shape.box = { min, max };
}

// Curved tapered branches, with a closed end rather than the originals' flat-cut poles.
function branch(material, path, radii, segments = 6) {
  const P = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const right = unit(cross(Math.abs(axis[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0], axis));
    const forward = cross(axis, right);
    for (let k = 0; k < segments; k++) {
      const angle = k * TAU / segments;
      P.push(...add(path[j], mul(add(mul(right, Math.cos(angle)), mul(forward, Math.sin(angle))), radii[j])));
      U.push(k / segments, j * 0.55);
      if (j > 0) {
        const a = (j - 1) * segments + k, b = (j - 1) * segments + (k + 1) % segments;
        I.push(a, b, a + segments, b, b + segments, a + segments);
      }
    }
  }
  const base = P.length / 3; P.push(...path[0], ...path.at(-1)); U.push(0.5, 0, 0.5, 1);
  for (let k = 0; k < segments; k++) {
    I.push(base, (k + 1) % segments, k);
    const last = (path.length - 1) * segments;
    I.push(base + 1, last + k, last + (k + 1) % segments);
  }
  return part(material, P, U, I);
}

function ellipsoid(material, center, radii, phase = 0, seg = 10, rings = 6, wobble = 0) {
  const P = [center[0], center[1] + radii[1], center[2]], U = [0.5, 0], I = [];
  for (let j = 1; j < rings; j++) for (let k = 0; k < seg; k++) {
    const theta = j * Math.PI / rings, phi = k * TAU / seg;
    const puff = 1 + wobble * Math.sin(phi * 3 + phase) * Math.sin(theta * 2 + phase);
    P.push(center[0] + radii[0] * Math.sin(theta) * Math.cos(phi) * puff,
      center[1] + radii[1] * Math.cos(theta) * (1 + wobble * 0.25 * Math.sin(phi * 3)),
      center[2] + radii[2] * Math.sin(theta) * Math.sin(phi) * puff);
    U.push(k / seg * 3, j / rings * 2);
  }
  const bottom = P.length / 3; P.push(center[0], center[1] - radii[1], center[2]); U.push(0.5, 1);
  for (let k = 0; k < seg; k++) {
    const next = (k + 1) % seg;
    I.push(0, 1 + next, 1 + k);
    for (let j = 0; j < rings - 2; j++) {
      const a = 1 + j * seg + k, b = 1 + j * seg + next;
      I.push(a, b, a + seg, b, b + seg, a + seg);
    }
    const end = 1 + (rings - 2) * seg;
    I.push(bottom, end + k, end + next);
  }
  return part(material, P, U, I);
}

// Four-point cross sections form a real solid with a softly raised midrib.
// Fourteen vertices per leaf, ten per small petal, including the closed underside.
function blade(material, root, direction, length, width, bend, thickness = 0.012, rotation = 0, compact = false) {
  const axis = unit(direction), reference = Math.abs(axis[1]) < 0.95 ? [0, 1, 0] : [0, 0, 1];
  const side = unit(cross(reference, axis)), up = unit(cross(axis, side));
  const across = add(mul(side, Math.cos(rotation)), mul(up, Math.sin(rotation)));
  const normal = add(mul(up, Math.cos(rotation)), mul(side, -Math.sin(rotation)));
  const at = t => add(root, add(mul(axis, length * t), mul(normal, bend * Math.sin(t * Math.PI * 0.8))));
  const P = [...root], U = [0.5, 0], I = [];
  const stations = compact ? [0.31, 0.73] : [0.25, 0.57, 0.83];
  for (const t of stations) {
    const center = at(t), half = width * 0.5 * Math.sin(Math.PI * t) ** 0.68;
    for (const [s, n, u] of [[-half, 0, 0], [0, thickness, 0.5], [half, 0, 1], [0, -thickness * 0.65, 0.5]]) {
      P.push(...add(center, add(mul(across, s), mul(normal, n)))); U.push(u, t);
    }
  }
  const tip = P.length / 3; P.push(...at(1)); U.push(0.5, 1);
  for (let k = 0; k < 4; k++) {
    const next = (k + 1) % 4;
    I.push(0, 1 + k, 1 + next);
    for (let j = 0; j < stations.length - 1; j++) {
      const a = 1 + j * 4 + k, b = 1 + j * 4 + next;
      I.push(a, a + 4, b, b, a + 4, b + 4);
    }
    const end = 1 + (stations.length - 1) * 4;
    I.push(end + k, tip, end + next);
  }
  return part(material, P, U, I);
}

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const base = mix(WOODS.walnut.base, WOODS.oak.base, 0.26);
      const stripe = Math.sin((u + noise(u, v, 6, 88) * 0.04) * TAU * 18);
      const lenticel = Math.sin(v * TAU * 31 + Math.floor(u * 17) * 3) > 0.97 && Math.sin(u * TAU * 17) > 0.3;
      return mul(base, 0.96 + stripe * 0.035 + (noise(u, v, 48, 23) - 0.5) * 0.07 + (lenticel ? 0.17 : 0));
    }),
    texture(128, (u, v) => {
      const x = Math.abs(u - 0.5), vein = Math.abs(((v + x * 0.9) * 8) % 1 - 0.5);
      const rib = x < 0.014 ? 0.075 : vein < 0.027 ? 0.035 : 0;
      return mul(PALETTE.white, 0.9 + rib + 0.045 * Math.sin(v * Math.PI) - x * 0.08);
    }),
    texture(128, (u, v) => {
      const rib = Math.cos((u - 0.5) * Math.PI * 8) * 0.016;
      const grain = (noise(u, v, 48, 13) - 0.5) * 0.02;
      const heart = 0.94 + 0.05 * Math.sin(v * Math.PI * 0.6);
      return mul(PALETTE.ivory, heart + rib + grain);
    }),
    texture(128, (u, v) => {
      const leaf = Math.sin(u * TAU * 7 + Math.sin(v * TAU * 5)) * Math.sin(v * TAU * 9 + u * 12);
      return mul(PALETTE.white, 0.94 + leaf * 0.012 + (noise(u, v, 12, 31) - 0.5) * 0.035);
    }),
  ]);
  return sharedTextures;
}

const SPECIES = {
  kobus: { key: '목련', seed: 'kobus-white-stars', crown: false, arms: 8, flowers: 6, petals: 6, open: 0.93, petalWidth: 0.082, radius: 0.142, fork: 0.69 },
  denudata: { key: '백목련', seed: 'denudata-ivory-cups', crown: false, arms: 7, flowers: 5, petals: 9, open: 0.64, petalWidth: 0.108, radius: 0.163, fork: 0.73 },
  liliiflora: { key: '자목련', seed: 'liliiflora-purple-vases', crown: false, arms: 8, flowers: 5, petals: 9, open: 0.59, petalWidth: 0.079, radius: 0.166, fork: 0.32 },
  obovata: { key: '일본목련', seed: 'obovata-leaf-whorls', crown: true, arms: 8, petals: 8, open: 0.86, petalWidth: 0.09, radius: 0.145, fork: 0.87 },
  grandiflora: { key: '태산목', seed: 'grandiflora-evergreen', crown: true, arms: 9, petals: 9, open: 0.82, petalWidth: 0.11, radius: 0.15, fork: 0.8 },
};

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(`magnolia-${k}-`));
  if (!key) throw Error(`Unsupported nat088 species: ${row.short}`);
  const spec = SPECIES[key], purple = key === 'liliiflora', evergreen = key === 'grandiflora';
  const variant = row.name.includes('비대칭') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rng = random(`${spec.seed}/${variant}`), range = (a, b) => a + (b - a) * rng();
  const leafColor = tint(PALETTE.sage, evergreen ? [0.42, 0.66, 0.44] : key === 'obovata' ? [0.57, 0.77, 0.43] : [0.45, 0.72, 0.36]);
  const petalColor = purple ? tint(PALETTE.blush, [0.8, 0.36, 0.84]) : PALETTE.ivory;
  const materials = [
    { name: 'Warm lenticel bark', texture: 0 },
    { name: `${spec.key} green canopy`, texture: 3, color: linear(leafColor) },
    { name: `${spec.key} young green canopy`, texture: 3, color: linear(mul(leafColor, 1.1)) },
    { name: `${spec.key} veined leaf`, texture: 1, color: linear(mul(leafColor, 1.13)) },
    { name: evergreen ? 'Cinnamon leaf reverse' : 'Leaf reverse and sepals', texture: 1, color: linear(evergreen ? tint(PALETTE.clay, [0.71, 0.75, 0.57]) : mul(leafColor, 0.9)) },
    { name: `${spec.key} outer tepals`, texture: 2, color: linear(petalColor) },
    { name: `${spec.key} inner tepals`, texture: 2, color: linear(purple ? tint(PALETTE.lilac, [0.97, 0.59, 0.94]) : PALETTE.white) },
    { name: 'Golden magnolia stamen cone', color: linear(tint(PALETTE.butter, [0.93, 0.78, 0.52])) },
    { name: 'Velvet flower buds', texture: 2, color: linear(purple ? tint(PALETTE.blush, [0.61, 0.29, 0.66]) : mix(PALETTE.sand, PALETTE.sage, 0.35)) },
  ];

  function bloom(base, scale, angle, openness = spec.open) {
    const tilt = [Math.sin(angle) * 0.19, 1, Math.cos(angle) * 0.19];
    const size = spec.radius * scale;
    if (spec.crown) branch(0, [add(base, [0, -0.055, 0]), base], [0.009, 0.006], 5);
    for (let p = 0; p < spec.petals; p++) {
      const inner = p >= 6, turn = angle + p * TAU / (inner ? 3 : Math.min(6, spec.petals)) + (inner ? 0.5 : 0);
      const open = openness * (inner ? 0.72 : 1) * range(0.9, 1.06);
      const dir = unit(add([Math.cos(turn) * open, 1.04 - open * 0.72, Math.sin(turn) * open], mul(tilt, 0.07)));
      const origin = add(base, [Math.cos(turn) * size * 0.04, inner ? size * 0.09 : 0, Math.sin(turn) * size * 0.04]);
      blade(inner || p % 5 === 0 ? 6 : 5, origin, dir, size * (inner ? 0.85 : 1), spec.petalWidth * scale * (inner ? 0.78 : 1), size * 0.15, size * 0.055, 0, !spec.crown);
    }
    ellipsoid(7, add(base, [0, size * 0.19, 0]), [size * 0.105, size * 0.26, size * 0.105], angle, 6, 3);
    ellipsoid(4, add(base, [0, -0.004, 0]), [size * 0.13, size * 0.09, size * 0.13], angle, 5, 2);
  }

  // Root flare stays part of the tree: no extra ground mat, disc, label or planter.
  const split = variant === 2;
  const forkHeight = spec.fork * (split ? 0.68 : 1);
  for (let k = 0; k < 5; k++) {
    const a = k * TAU / 5 + range(-0.12, 0.12);
    branch(0, [[Math.cos(a) * 0.17, 0.018, Math.sin(a) * 0.17], [Math.cos(a) * 0.07, 0.075, Math.sin(a) * 0.07], [0, 0.17, 0]], [0.012, 0.031, 0.044], 6);
  }
  const trunk = [[0, 0, 0], [0.012, 0.23, -0.009], [-0.018, forkHeight * 0.79, 0.015], [0, forkHeight + 0.26, 0.015], [split ? -0.15 : 0.015, 1.55, -0.05], [split ? -0.21 : 0.05, 1.92, 0.015]];
  branch(0, trunk, [0.081, 0.064, 0.052, 0.034, 0.014, 0.0025], 8);
  if (split) branch(0, [trunk[2], [0.14, forkHeight + 0.15, -0.07], [0.27, 1.22, -0.11], [0.36, 1.75, -0.09]], [0.036, 0.028, 0.017, 0.003], 7);

  const phase = range(0, TAU), canopyCenters = [];
  for (let a = 0; a < spec.arms; a++) {
    const angle = phase + a * TAU / spec.arms + range(-0.15, 0.15);
    const reach = range(0.78, 1.05) * (variant === 1 ? 1.12 : 1) * (split && Math.cos(angle) > 0 ? 1.13 : 1);
    const y = range(1.29, 1.69) + (key === 'obovata' ? 0.14 : 0);
    const root = [split ? 0.025 : 0, forkHeight + a % 3 * 0.075, 0];
    const mid = [Math.cos(angle) * reach * 0.45, mix([root[1]], [y], 0.53)[0], Math.sin(angle) * reach * 0.45];
    const end = [Math.cos(angle) * reach, y, Math.sin(angle) * reach];
    branch(0, [root, mid, end, add(end, [Math.cos(angle) * 0.04, 0.12, Math.sin(angle) * 0.04])], [purple ? 0.027 : 0.032, 0.02, 0.009, 0.0028], 6);
    if (spec.crown) {
      const main = add(end, [0, 0.12, 0]); canopyCenters.push(main);
      const near = mix(mid, end, 0.52); near[1] += range(0.23, 0.4); canopyCenters.push(near);
      for (const center of [main, near]) {
        const size = range(0.31, 0.43), index = canopyCenters.indexOf(center);
        ellipsoid(index % 3 === 0 ? 2 : 1, center, [size, size * (evergreen ? 1.02 : 0.9), size * range(0.88, 1.07)], angle, 10, 6, 0.10);
      }
      for (let j = 0; j < 7; j++) {
        const turn = angle + (j - 3) * (evergreen ? 0.65 : TAU / 5);
        const base = add(j < 5 ? main : near, [Math.cos(turn) * 0.24, range(0.05, 0.25), Math.sin(turn) * 0.24]);
        blade(j === 4 && evergreen ? 4 : 3, base, [Math.cos(turn), range(-0.12, 0.42), Math.sin(turn)], evergreen ? range(0.24, 0.31) : range(0.32, 0.42), evergreen ? 0.12 : 0.21, -0.045, 0.007, range(-0.4, 0.4));
      }
      const front = add(main, [Math.cos(angle) * 0.24, 0.33, Math.sin(angle) * 0.24]);
      bloom(front, range(1.2, 1.43), angle);
    } else {
      for (let j = 0; j < spec.flowers; j++) {
        const turn = angle + (j - (spec.flowers - 1) / 2) * range(0.31, 0.47);
        const fraction = 0.07 + j / (spec.flowers - 1) * 0.9;
        const start = mix(mid, end, fraction);
        const tip = add(start, [Math.cos(turn) * range(0.16, 0.30), range(0.15, 0.47) + (j < 2 ? 0.12 : 0), Math.sin(turn) * range(0.16, 0.30)]);
        const elbow = add(mix(start, tip, 0.55), [Math.cos(turn + 0.4) * 0.025, -0.025, Math.sin(turn + 0.4) * 0.025]);
        branch(0, [start, elbow, tip], [0.0105, 0.0065, 0.0026], 5);
        bloom(tip, range(0.84, 1.12), turn);
        if (j === 1) {
          const bud = add(mix(start, tip, 0.58), [0.05, 0.03, -0.035]);
          ellipsoid(8, bud, [0.022, 0.059, 0.022], angle, 6, 4);
        }
      }
    }
  }
  if (spec.crown) {
    for (let j = 0; j < 3; j++) {
      const a = phase + j * TAU / 3;
      const c = [Math.cos(a) * 0.31, 1.89 + j % 2 * 0.12, Math.sin(a) * 0.31];
      ellipsoid(j === 1 ? 2 : 1, c, [0.34, evergreen ? 0.39 : 0.32, 0.34], a, 10, 6, 0.08);
      blade(3, add(c, [0.09, 0.29, 0.02]), [Math.cos(a), 0.35, Math.sin(a)], evergreen ? 0.22 : 0.3, evergreen ? 0.1 : 0.16, -0.028, 0.007);
    }
  } else {
    bloom(trunk.at(-1), 1.0, phase);
    // A few short central shoots break up the radial scaffold and fill the crown's heart.
    const leaders = purple ? 1 : 3;
    for (let j = 0; j < leaders; j++) {
      const angle = phase + 0.8 + j * TAU / 3;
      const start = [0.01, 1.19 + j * 0.08, 0];
      const tip = [Math.cos(angle) * range(0.27, 0.39), range(1.75, 1.98), Math.sin(angle) * range(0.27, 0.39)];
      branch(0, [start, add(mix(start, tip, 0.53), [0.015, -0.04, 0.02]), tip], [0.015, 0.009, 0.0026], 5);
      bloom(tip, range(0.9, 1.1), angle);
    }
  }

  // Fit actual solid geometry, never an invisible bounding prop. Inverse-transpose normals
  // preserve smooth shading after the catalog's differing width/depth/height are applied.
  const shapes = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const shape of shapes) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], shape.box.min[k]); hi[k] = Math.max(hi[k], shape.box.max[k]);
  }
  const factor = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  for (const shape of shapes) {
    for (let i = 0; i < shape.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) shape.positions[i + k] = (shape.positions[i + k] - (k === 1 ? lo[k] : (lo[k] + hi[k]) / 2)) * factor[k];
      const n = unit(shape.normals.slice(i, i + 3).map((v, k) => v / factor[k]));
      for (let k = 0; k < 3; k++) shape.normals[i + k] = n[k];
    }
    bounds(shape);
  }
  const points = shapes.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures: await textures(), bake: { strength: 0.22, far: 0.17 } };
}
