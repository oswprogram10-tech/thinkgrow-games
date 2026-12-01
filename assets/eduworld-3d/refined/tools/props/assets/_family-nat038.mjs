// Ten floating-plant species, two colony habits, one opaque botanical atlas.
// Closed, gently inflated leaves supply the silhouettes; no alpha cards or bases.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, t) => a.map(v => v * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (base, factors) => base.map((v, k) => Math.min(255, v * factors[k]));
const rgba = c => [...c.map(v => v / 255), 1];
const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);
function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let a = Math.imul(seed ^ seed >>> 15, 1 | seed);
    a ^= a + Math.imul(a ^ a >>> 7, 61 | a);
    return ((a ^ a >>> 14) >>> 0) / 4294967296;
  };
}

const SPECIES = {
  'hydrocharis-morsus-ranae': { habit: 'frogbit', green: [.47, .77, .36], shape: 'heart', aspect: 1.02, flower: [1.02, .76, .86], radius: .225, dome: .013, count: 6 },
  'limnobium-laevigatum': { habit: 'frogbit', green: [.39, .73, .35], shape: 'oval', aspect: 1.15, flower: [1.02, .83, .94], radius: .195, dome: .022, count: 8 },
  'limnobium-spongia': { habit: 'frogbit', green: [.54, .75, .32], shape: 'kidney', aspect: .88, flower: [1.02, .69, .81], radius: .235, dome: .018, count: 6 },
  'salvinia-natans': { habit: 'salvinia', green: [.45, .77, .32], shape: 'oblong', aspect: 1.36, radius: .073, dome: .007, cup: .008, chains: 3, nodes: 5 },
  'salvinia-minima': { habit: 'salvinia', green: [.56, .80, .34], shape: 'round', aspect: .95, radius: .065, dome: .010, cup: .009, chains: 4, nodes: 4 },
  'salvinia-molesta': { habit: 'salvinia', green: [.38, .72, .31], shape: 'folded', aspect: 1.08, radius: .105, dome: .008, cup: .034, chains: 3, nodes: 3 },
  'azolla-pinnata': { habit: 'azolla', green: [.48, .74, .27], shape: 'scale', aspect: 1.36, branches: 4, radius: .032, count: 5, bronze: .13 },
  'azolla-caroliniana': { habit: 'azolla', green: [.38, .69, .34], shape: 'round', aspect: .94, branches: 3, radius: .039, count: 5, bronze: .055 },
  'lemna-minor': { habit: 'duckweed', green: [.57, .82, .34], shape: 'oblong', aspect: 1.24, radius: .086, dome: .007, count: 11, roots: 1 },
  'spirodela-polyrhiza': { habit: 'duckweed', green: [.39, .74, .36], shape: 'round', aspect: 1.04, radius: .095, dome: .014, count: 9, roots: 4 },
};

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]); max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
}

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
    const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    for (const at of [a, b, c]) for (let k = 0; k < 3; k++) normals[at + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, uvs, indices };
  bounds(part); allParts().push(part); return part;
}

function uv(tile, u, v) {
  return [(tile % 2 + .025 + .95 * Math.max(0, Math.min(1, u))) / 2,
    (Math.floor(tile / 2) + .025 + .95 * Math.max(0, Math.min(1, v))) / 2];
}

// A capped, tapered low-sided tube. Four sides suffice for fine submerged roots.
function tube(material, path, radius, tile = 3, tip = .25, sides = 4) {
  const p = [], u = [], ix = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(path.length - 1, j + 1)], path[Math.max(0, j - 1)]));
    const right = unit(cross(tangent, Math.abs(tangent[2]) < .9 ? [0, 0, 1] : [1, 0, 0]));
    const forward = cross(tangent, right), r = radius * (1 - (1 - tip) * j / (path.length - 1));
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides;
      p.push(...add(path[j], add(mul(right, Math.cos(a) * r), mul(forward, Math.sin(a) * r))));
      u.push(...uv(tile, i / sides, j / (path.length - 1)));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    ix.push(a, b, b + sides, a, b + sides, a + sides);
  }
  for (const end of [0, 1]) {
    const center = p.length / 3, offset = end ? (path.length - 1) * sides : 0;
    p.push(...path[end ? path.length - 1 : 0]); u.push(...uv(tile, .5, end));
    for (let i = 0; i < sides; i++) ix.push(...(end ? [center, offset + i, offset + (i + 1) % sides] : [center, offset + (i + 1) % sides, offset + i]));
  }
  return mesh(material, p, u, ix);
}

function outline(kind, n) {
  return Array.from({ length: n }, (_, i) => {
    const a = i / n * TAU;
    let x = Math.sin(a), z = Math.cos(a);
    if (kind === 'heart' || kind === 'kidney') {
      if (i === n / 2) z = kind === 'heart' ? -.20 : -.05;
      if (Math.cos(a) < -.55 && i !== n / 2) x *= 1.05;
    } else if (kind === 'oval') {
      x *= .91 + .09 * Math.cos(a);
      if (i === n / 2) z = -.75;
    } else if (kind === 'oblong') {
      x *= .90 + .10 * Math.cos(a);
    } else if (kind === 'scale') {
      x *= .65 + .32 * (1 - z) / 2;
    } else if (kind === 'folded') {
      z *= .98 + .045 * Math.cos(a * 4); x *= 1 + .035 * Math.cos(a * 5);
    }
    return [x, z];
  });
}

// Inner and outer top rings round the shoulders; a closed lower rim gives thickness.
function leaf(material, origin, radius, aspect, angle, { shape = 'round', dome = .009, cup = 0, n = 10, tile = 1, phase = 0, tilt = 0, thick = .005, simple = false } = {}) {
  const edge = outline(shape, n), p = [], u = [], ix = [];
  const surface = (x, z, r) => dome * (1 - r * r) + cup * (shape === 'folded' ? .28 * r * r + .72 * Math.abs(x) ** 1.45 : Math.abs(x) ** 1.45)
    + tilt * z + (shape === 'folded' ? .001 * Math.sin(Math.atan2(x, z) * 4 + phase) * r : 0);
  const vertex = (x, z, r, offset = 0) => {
    p.push(origin[0] + radius * (x * Math.cos(angle) + z * aspect * Math.sin(angle)), origin[1] + surface(x, z, r) + offset,
      origin[2] + radius * (z * aspect * Math.cos(angle) - x * Math.sin(angle)));
    u.push(...uv(tile, .5 + x * .47, .5 + z * .47));
  };
  vertex(0, 0, 0);
  if (simple) {
    for (const [x, z] of edge) vertex(x, z, 1);
    vertex(0, 0, 0, -thick - dome);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      ix.push(0, 1 + i, 1 + j, n + 1, 1 + j, 1 + i);
    }
  } else {
    for (const r of [.52, 1]) for (const [x, z] of edge) vertex(x * r, z * r, r);
    for (const [x, z] of edge) vertex(x, z, 1, -thick);
    vertex(0, 0, 0, -thick - dome);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = 1 + i, b = 1 + j, c = a + n, d = b + n, e = c + n, f = d + n;
      ix.push(0, a, b, a, c, d, a, d, b, c, e, f, c, f, d, 3 * n + 1, f, e);
    }
  }
  return mesh(material, p, u, ix);
}

function bead(material, center, radius, height, tile = 2) {
  return leaf(material, center, radius, 1, 0, { n: 8, tile, dome: height, thick: height * .7, simple: true });
}

function root(origin, rng, number = 1, length = .070, color = 3) {
  for (let i = 0; i < number; i++) {
    const a = rng() * TAU, spread = number > 1 ? .010 : .002;
    const start = [origin[0] + Math.sin(a) * spread, origin[1] - .004, origin[2] + Math.cos(a) * spread];
    const end = [start[0] + (rng() - .5) * .025, Math.max(0, origin[1] - length * (.72 + rng() * .28)), start[2] + (rng() - .5) * .026];
    const mid = mix(start, end, .58); mid[0] += .006; mid[2] -= .004;
    tube(color, [start, mid, end], number > 1 ? .0017 : .0021, 3, .08);
  }
}

function spots(count, rng, wide, radius = .34) {
  const spin = rng() * TAU;
  return Array.from({ length: count }, (_, i) => {
    const a = spin + i * 2.399963, r = radius * Math.sqrt((i + .6) / count);
    return [Math.sin(a) * r * (wide ? 1.20 : 1) + (rng() - .5) * .035,
      Math.cos(a) * r * (wide ? .84 : 1.08) + (rng() - .5) * .035];
  });
}

function frogbit(c, rng, wide) {
  const sites = spots(c.count + (wide ? 2 : 0), rng, wide, .35);
  for (let i = 0; i < sites.length; i++) {
    const [x, z] = sites[i], y = .067 + (i % 3) * .008 + rng() * .004;
    const radius = c.radius * (.86 + rng() * .18), angle = Math.atan2(x, z) + (rng() - .5) * .9;
    leaf(i % 4 === 1 ? 1 : 0, [x, y, z], radius, c.aspect, angle, { shape: c.shape, n: 18, tile: 0, dome: c.dome, thick: .008, tilt: (rng() - .5) * .010 });
    const base = [x - Math.sin(angle) * radius * .18, y - .013, z - Math.cos(angle) * radius * .18];
    tube(2, [[x * .87, .028, z * .87], mix([x * .87, .028, z * .87], base, .50), base], .004, 3, .62);
    root(base, rng, c.shape === 'oval' ? 2 : 1, .065);
    if (i) {
      const [px, pz] = sites[i - 1];
      tube(2, [[px, .047, pz], [(px + x) / 2, .044, (pz + z) / 2], [x, .051, z]], .0037, 3, .75);
    }
  }
  // Retain the originals' blush flowers: two in basic colonies, three when spread.
  const blooms = wide ? [[-.15, .065], [.13, -.12], [.23, .15]] : [[-.10, .10], [.13, -.09]];
  for (let bloom = 0; bloom < blooms.length; bloom++) {
    const [x, z] = blooms[bloom], y = .123 + (bloom % 2) * .011;
    tube(2, [[x * .8, .033, z * .8], [x - .008, .086, z], [x, y, z]], .003, 3, .70);
    const spin = rng() * TAU, length = c.shape === 'oval' ? .056 : .067;
    for (let petal = 0; petal < 3; petal++) {
      const a = spin + petal * TAU / 3;
      leaf(4, [x + Math.sin(a) * length * .48, y + .003, z + Math.cos(a) * length * .48], length * .42, 1.42, a,
        { shape: 'oval', n: 10, dome: .008, tile: 2, tilt: .004, thick: .003 });
    }
    bead(5, [x, y + .009, z], .013, .006);
    for (let i = 0; i < 3; i++) {
      const a = spin + i * TAU / 3;
      bead(5, [x + Math.sin(a) * .009, y + .014, z + Math.cos(a) * .009], .0033, .003);
    }
  }
  const [jx, jz] = sites[0], angle = rng() * TAU;
  leaf(1, [jx + .10, .080, jz + .055], c.radius * .43, c.aspect, angle, { shape: c.shape, tile: 0, n: 12, dome: c.dome * .65, thick: .006 });
  tube(2, [[jx, .055, jz], [jx + .045, .057, jz + .03], [jx + .10, .076, jz + .055]], .0025);
  bead(4, [-.018, .114, -.045], .010, .013);
  tube(2, [[-.018, .040, -.045], [-.025, .083, -.041], [-.018, .108, -.045]], .0025);
}

function salvinia(c, rng, wide) {
  const chainCount = c.chains + (wide ? 1 : 0), nodes = c.nodes;
  const spin = rng() * .75 - .35, rotate = (x, z) => [x * Math.cos(spin) + z * Math.sin(spin), z * Math.cos(spin) - x * Math.sin(spin)];
  for (let chain = 0; chain < chainCount; chain++) {
    let previous;
    const offset = (chain - (chainCount - 1) / 2) * (c.shape === 'folded' ? .205 : .155);
    for (let node = 0; node < nodes; node++) {
      const along = (node - (nodes - 1) / 2) * (c.shape === 'folded' ? .19 : .145);
      const [x, z] = rotate(offset + Math.sin(node * 1.3 + chain * 1.5) * .036, along + (chain % 2) * .046 + (rng() - .5) * .028);
      const y = .080 + .008 * Math.sin(node * 1.7 + chain) + rng() * .006;
      const direction = spin + Math.PI / 2 + .46 * Math.sin(node * .92 + chain * 1.86) + (rng() - .5) * .56;
      const center = [x, y - .010, z];
      if (previous) tube(2, [previous, mix(previous, center, .5), center], .0028);
      previous = center;
      for (const side of [-1, 1]) {
        const a = direction + (side < 0 ? Math.PI : 0), r = c.radius * (.85 + rng() * .23);
        const leafCenter = [x + Math.sin(a) * r * .78, y + (side > 0 ? .003 : 0), z + Math.cos(a) * r * .78];
        leaf((chain + node) % 5 === 0 ? 1 : 0, leafCenter, r, c.aspect, a,
          { shape: c.shape, n: c.shape === 'folded' ? 16 : 12, dome: c.dome, cup: c.cup, phase: rng() * TAU, tilt: .002, thick: .0045 });
      }
      root(center, rng, 1, .073);
      if (node === nodes - 1) {
        leaf(1, [x + .02, y + .010, z + .025], c.radius * .39, 1.13, direction + .45, { shape: 'oval', n: 8, dome: .009, tile: 1 });
      }
    }
  }
}

function azolla(c, rng, wide) {
  const sites = spots(c.count + (wide ? 1 : 0), rng, wide, .175);
  for (let colony = 0; colony < sites.length; colony++) {
    const [x, z] = sites[colony], y = .087 + rng() * .017, spin = rng() * TAU;
    root([x, y - .008, z], rng, 1, .085);
    if (colony) {
      const [px, pz] = sites[colony - 1];
      tube(2, [[px, .074, pz], [(px + x) / 2, .072, (pz + z) / 2], [x, .077, z]], .0023);
      // Small floating daughter shoots fill the live runners between fern fans.
      const angle = Math.atan2(x - px, z - pz);
      for (let shoot = 0; shoot < 3; shoot++) {
        const t = .30 + shoot * .20, side = shoot % 2 ? -1 : 1;
        const center = [px + (x - px) * t + Math.cos(angle) * side * .018, .087 + shoot * .002,
          pz + (z - pz) * t - Math.sin(angle) * side * .018];
        leaf(shoot === 1 ? 1 : 0, center, c.radius * 1.05, c.aspect, angle + side * .9,
          { shape: c.shape, n: 8, dome: .0045, thick: .003, simple: true, tile: 1 });
      }
    }
    for (let branch = 0; branch < c.branches; branch++) {
      const a = spin + (branch - (c.branches - 1) / 2) * (c.shape === 'scale' ? .78 : 1.39);
      const length = (branch % 2 ? .148 : .182) * (.89 + rng() * .18);
      const end = [x + Math.sin(a) * length, y + .010, z + Math.cos(a) * length];
      tube(2, [[x, y - .005, z], mix([x, y - .005, z], end, .5), end], .0024);
      for (let lobe = 0; lobe < 7; lobe++) {
        const t = lobe === 6 ? .94 : .20 + Math.floor(lobe / 2) * .245, side = lobe === 6 ? 0 : lobe % 2 ? -1 : 1;
        const r = c.radius * (1.15 - t * .35), along = length * t;
        const origin = [x + Math.sin(a) * along + Math.cos(a) * side * r * .64, y + .005 + .011 * t,
          z + Math.cos(a) * along - Math.sin(a) * side * r * .64];
        const material = t > .75 && rng() < c.bronze ? 6 : (lobe + branch + colony) % 7 === 0 ? 1 : 0;
        leaf(material, origin, r, c.aspect, a + side * .62, { shape: c.shape, n: 8, dome: .0045, thick: .003, simple: true, tile: 1 });
      }
    }
  }
}

function duckweed(c, rng, wide) {
  const sites = spots(c.count + (wide ? 2 : 0), rng, wide, .29);
  for (let i = 0; i < sites.length; i++) {
    const [x, z] = sites[i], y = .085 + (i % 3) * .006 + rng() * .005, a = rng() * TAU;
    const radius = c.radius * (.88 + rng() * .18);
    leaf(i % 5 === 0 ? 1 : 0, [x, y, z], radius, c.aspect, a, { shape: c.shape, n: 12, dome: c.dome, tile: 0, thick: .006 });
    root([x, y, z], rng, c.roots, .084);
    if (c.roots > 1) leaf(7, [x, y - .006, z], radius * .83, c.aspect, a, { n: 8, dome: .002, thick: .004, simple: true, tile: 0 });
    for (let daughter = 0; daughter < 2; daughter++) {
      const angle = a + (daughter ? -.76 : .64), r = radius * (daughter ? .37 : .70);
      const point = [x + Math.sin(angle) * radius * .94, y + .002 + daughter * .001, z + Math.cos(angle) * radius * .94];
      tube(2, [[x, y - .002, z], mix([x, y - .002, z], point, .5), point], .0017);
      leaf(1, point, r, c.aspect * .97, angle, { shape: c.shape, n: 10, dome: c.dome * .65, thick: .004, tile: 0 });
    }
  }
}

let sharedTexture;
async function atlas() {
  sharedTexture ??= texture(128, (u, v) => {
    const tile = Math.floor(u * 2) + Math.floor(v * 2) * 2, s = u * 2 % 1, t = v * 2 % 1;
    const x = (s - .5) * 2, z = (t - .5) * 2, r = Math.hypot(x, z);
    const grain = noise(s, t, 29, 38) - .5;
    let value;
    if (tile === 0) {
      const angle = Math.atan2(x, z + .23), spoke = Math.abs(Math.sin(angle * 5.0 + .05 * Math.sin(r * 9)));
      const vein = spoke < .028 / Math.max(.22, r) && r > .07 ? .10 : 0;
      const small = Math.abs(Math.sin(r * 35 + Math.sin(angle * 5) * 1.6)) < .11 && spoke < .55 ? .032 : 0;
      value = .97 - vein - small - .045 * Math.min(1, r) + grain * .025;
    } else if (tile === 1) {
      const midrib = Math.abs(x) < .028 ? .085 : 0;
      const vein = Math.abs(Math.sin(t * 24 - Math.abs(x) * 7)) < .10 ? .045 : 0;
      const dots = Math.hypot(((s * 13 + .4) % 1) - .5, ((t * 13 + .4) % 1) - .5) < .13 ? .065 : 0;
      value = .96 - midrib - vein - dots - .05 * r ** 2 + grain * .025;
    } else if (tile === 2) {
      const dots = noise(s, t, 16, 182) > .90 && t < .42 ? .085 : 0;
      value = .92 + .055 * t - .055 * Math.abs(x) ** 3 + .017 * Math.cos(x * 18) - dots + grain * .024;
    } else {
      value = .91 + .025 * Math.cos(s * 32) + .027 * Math.sin(t * 21) + grain * .035;
    }
    const grey = PALETTE.white[0] * value;
    return [grey, grey, grey];
  }, { png: true });
  return sharedTexture;
}

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : size[k] / 2);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    bounds(part);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(key => row.short.includes(key));
  if (!key) throw Error(`Unknown nat038 plant: ${row.name} / ${row.short}`);
  const c = SPECIES[key], wide = /넓게|넓어진/.test(row.name) || /-002-/.test(row.short);
  const rng = random(hash(key) ^ (wide ? 0x329cfa : 0xa6c153));
  const green = tint(PALETTE.sage, c.green), begin = allParts().length;
  const materials = [
    { name: `${key} mature leaf green and veins`, color: rgba(green), texture: 0 },
    { name: `${key} young golden green`, color: rgba(tint(green, [1.16, 1.08, .94])), texture: 0 },
    { name: `${key} living stolons and petioles`, color: rgba(tint(green, [.73, .81, .62])), texture: 0 },
    { name: `${key} fine warm olive roots`, color: rgba(tint(PALETTE.clay, [.43, .52, .30])), texture: 0 },
    { name: `${key} original blush flowers`, color: rgba(tint(PALETTE.blush, c.flower || [1.02, .76, .86])), texture: 0 },
    { name: `${key} butter yellow pollen`, color: rgba(tint(PALETTE.butter, [1.02, .86, .31])), texture: 0 },
    { name: `${key} copper green fern tips`, color: rgba(mix(green, tint(PALETTE.clay, [.75, .64, .42]), .42)), texture: 0 },
    { name: `${key} burgundy leaf underside`, color: rgba(tint(PALETTE.blush, [.43, .36, .35])), texture: 0 },
  ];
  ({ frogbit, salvinia, azolla, duckweed })[c.habit](c, rng, wide);
  const parts = allParts().slice(begin);
  fit(parts, row);
  const points = parts.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 2500) throw Error(`${row.short}: ${points} points exceeds the 2500-point family budget`);
  return { materials, textures: [await atlas()], bake: { rays: 48, far: .065, strength: .30, floor: false } };
}
