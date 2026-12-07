// Cyperus, rush and spikerush family: opaque, rounded botanical meshes with
// species-specific fans, blades, spikelets, colours, and seeded colony layouts.
// The catalogue has two forms per species; the second form is a wider, looser colony.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const pigment = (c, saturation = 1, value = 1) => {
  const mean = c.reduce((s, v) => s + v, 0) / 3;
  return c.map(v => {
    const srgb = Math.max(0, Math.min(255, mean + (v - mean) * saturation)) * value / 255;
    return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
  }).concat(1);
};

const SPECIES = {
  'cyperus-alternifolius': {
    kind: 'umbrella', leaf: mix(P.sage, P.teal, .18), fresh: mix(P.sage, P.mint, .14), stem: mix(P.sage, P.teal, .20),
    head: mix(P.butter, P.sage, .27), headAlt: mix(P.sand, P.butter, .18), phase: .20,
    stalks: 2, rays: 8, bractLength: .24, bractWidth: .035, lift: .16, drop: .06, spread: .24, headSize: .018,
    leafCount: 5, leafLength: .32, leafWidth: .040, leafLift: .66, leafDrop: .12, habit: 'fan',
  },
  'cyperus-involucratus': {
    kind: 'umbrella', leaf: mix(P.sage, P.teal, .26), fresh: mix(P.sage, P.mint, .24), stem: mix(P.sage, P.teal, .32),
    head: mix(P.butter, P.brass, .14), headAlt: mix(P.sand, P.brass, .18), phase: 1.18,
    stalks: 2, rays: 9, bractLength: .27, bractWidth: .046, lift: .12, drop: .12, spread: .28, headSize: .020,
    leafCount: 6, leafLength: .36, leafWidth: .047, leafLift: .72, leafDrop: .14, habit: 'dense-fan',
  },
  'cyperus-haspan': {
    kind: 'umbrella', leaf: mix(P.sage, P.mint, .12), fresh: mix(P.sage, P.butter, .15), stem: mix(P.sage, P.teal, .16),
    head: mix(P.cream, P.butter, .28), headAlt: mix(P.sand, P.butter, .20), phase: 2.34,
    stalks: 2, rays: 7, bractLength: .17, bractWidth: .020, lift: .17, drop: .08, spread: .17, headSize: .012,
    leafCount: 4, leafLength: .20, leafWidth: .022, leafLift: .58, leafDrop: .13, habit: 'dwarf-fan',
  },
  'cyperus-diffusus': {
    kind: 'umbrella', leaf: mix(P.sage, P.teal, .12), fresh: mix(P.sage, P.butter, .07), stem: mix(P.sage, P.teal, .24),
    head: mix(P.sand, P.sage, .24), headAlt: mix(P.cream, P.sage, .18), phase: 3.06,
    stalks: 2, rays: 10, bractLength: .31, bractWidth: .024, lift: .12, drop: .31, spread: .34, headSize: .014,
    leafCount: 5, leafLength: .30, leafWidth: .025, leafLift: .52, leafDrop: .22, habit: 'airy-fan',
  },
  'cyperus-esculentus': {
    kind: 'grass-head', leaf: mix(P.sage, P.butter, .08), fresh: mix(P.sage, P.mint, .10), stem: mix(P.sage, P.teal, .08),
    head: mix(P.butter, P.clay, .16), headAlt: mix(P.brass, P.sand, .12), phase: 4.12,
    stalks: 2, rays: 7, bractLength: .23, bractWidth: .023, lift: .26, drop: .05, spread: .20, headSize: .013,
    leafCount: 7, leafLength: .27, leafWidth: .024, leafLift: .78, leafDrop: .16, habit: 'nutgrass',
  },
  'cyperus-rotundus': {
    kind: 'grass-head', leaf: mix(P.sage, P.teal, .12), fresh: mix(P.sage, P.butter, .10), stem: mix(P.sage, P.teal, .16),
    head: mix(P.lilac, P.clay, .28), headAlt: mix(P.navy, P.clay, .18), phase: 5.01,
    stalks: 2, rays: 7, bractLength: .22, bractWidth: .025, lift: .22, drop: .08, spread: .22, headSize: .016,
    leafCount: 6, leafLength: .25, leafWidth: .021, leafLift: .70, leafDrop: .20, habit: 'purple-nutgrass',
  },
  'eleocharis-palustris': {
    kind: 'spike', leaf: mix(P.sage, P.butter, .06), fresh: mix(P.sage, P.mint, .12), stem: mix(P.sage, P.teal, .10),
    head: mix(P.cream, P.sage, .24), headAlt: mix(P.cream, P.sage, .34), phase: .64,
    stalks: 9, rays: 0, bractLength: 0, bractWidth: 0, lift: 0, drop: 0, spread: .22, headSize: .0065,
    leafCount: 0, leafLength: .10, leafWidth: .018, leafLift: .45, leafDrop: .18, habit: 'spike', headLength: .060,
  },
  'eleocharis-acicularis': {
    kind: 'low-grass', leaf: mix(P.sage, P.butter, .10), fresh: mix(P.sage, P.mint, .14), stem: mix(P.sage, P.teal, .10),
    head: mix(P.sand, P.sage, .28), headAlt: mix(P.butter, P.sage, .22), phase: 1.71,
    stalks: 0, rays: 0, bractLength: 0, bractWidth: 0, lift: .44, drop: .16, spread: .18, headSize: .008,
    leafCount: 18, leafLength: .19, leafWidth: .020, leafLift: .72, leafDrop: .28, habit: 'needle',
  },
  'eleocharis-parvula': {
    kind: 'low-grass', leaf: mix(P.sage, P.butter, .16), fresh: mix(P.sage, P.mint, .18), stem: mix(P.sage, P.mint, .10),
    head: mix(P.butter, P.sage, .22), headAlt: mix(P.cream, P.sage, .18), phase: 2.58,
    stalks: 0, rays: 0, bractLength: 0, bractWidth: 0, lift: .38, drop: .20, spread: .16, headSize: .006,
    leafCount: 24, leafLength: .15, leafWidth: .016, leafLift: .68, leafDrop: .30, habit: 'hairgrass',
  },
  'eleocharis-dulcis': {
    kind: 'spike', leaf: mix(P.sage, P.teal, .10), fresh: mix(P.sage, P.butter, .09), stem: mix(P.sage, P.teal, .18),
    head: mix(P.cream, P.sage, .18), headAlt: mix(P.cream, P.sage, .28), phase: 3.66,
    stalks: 10, rays: 0, bractLength: 0, bractWidth: 0, lift: 0, drop: 0, spread: .25, headSize: .0075,
    leafCount: 0, leafLength: .11, leafWidth: .022, leafLift: .40, leafDrop: .14, habit: 'tall-spike', headLength: .078,
  },
  'eleocharis-montevidensis': {
    kind: 'spike', leaf: mix(P.sage, P.butter, .14), fresh: mix(P.sage, P.mint, .10), stem: mix(P.sage, P.teal, .06),
    head: mix(P.cream, P.sage, .30), headAlt: mix(P.cream, P.sage, .40), phase: 4.43,
    stalks: 8, rays: 0, bractLength: 0, bractWidth: 0, lift: 0, drop: 0, spread: .19, headSize: .0055,
    leafCount: 0, leafLength: .09, leafWidth: .014, leafLift: .36, leafDrop: .12, habit: 'slender-spike', headLength: .052,
  },
};

let textureCache;
function sharedTextures() {
  textureCache ??= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-(((u - .5) / .035) ** 2));
      const veins = Math.max(0, Math.cos(v * TAU * 7 - u * 8)) ** 16 * .035;
      const fleck = Math.sin(u * 71 + v * 37) * .012;
      const k = .91 + .075 * rib + veins + fleck - Math.abs(u - .5) * .035;
      return mix(P.ivory, P.sage, .06).map(v => v * k);
    }, { quality: 88 }),
    texture(128, (u, v) => {
      const dots = Math.max(0, Math.sin(u * 37 + v * 9) * Math.sin(v * 49 - u * 13)) ** 8;
      const scales = Math.max(0, Math.cos(v * TAU * 8 + Math.sin(u * TAU * 5) * .8)) ** 8;
      const ribs = .96 + .022 * Math.cos(u * TAU * 5) + .025 * dots - .035 * scales;
      return P.ivory.map(v => v * ribs);
    }, { quality: 88 }),
    texture(128, (u, v) => {
      const striations = .96 + .035 * Math.sin(u * TAU * 13) + .018 * Math.sin(u * TAU * 31 + v * 4);
      return mix(P.ivory, P.sage, .13).map(v => v * striations);
    }, { quality: 88 }),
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

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A low-poly closed sweep is enough for soft stems, culms and seed pods.
function sweep(material, centers, radii, { sides = 5, flat = 1, side = null } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < centers.length; j++) {
    const tangent = unit(sub(centers[Math.min(j + 1, centers.length - 1)], centers[Math.max(0, j - 1)]));
    const axis = side ? unit(sub(side, mul(tangent, dot(side, tangent)))) : unit(cross(Math.abs(tangent[1]) > .9 ? [1, 0, 0] : [0, 1, 0], tangent));
    const up = unit(cross(tangent, axis));
    for (let k = 0; k < sides; k++) {
      const a = TAU * k / sides, ca = Math.cos(a), sa = Math.sin(a);
      positions.push(...add(centers[j], add(mul(axis, ca * radii[j]), mul(up, sa * radii[j] * flat))));
      normals.push(...unit(add(mul(axis, ca), mul(up, sa / Math.max(.08, flat)))));
      uvs.push(k / sides, j / Math.max(1, centers.length - 1));
    }
  }
  const low = positions.length / 3;
  positions.push(...centers[0]); normals.push(...unit(sub(centers[0], centers[1]))); uvs.push(.5, 0);
  const high = positions.length / 3;
  normals.push(...unit(sub(centers.at(-1), centers.at(-2)))); positions.push(...centers.at(-1)); uvs.push(.5, 1);
  for (let j = 0; j < centers.length - 1; j++) for (let k = 0; k < sides; k++) {
    const a = j * sides + k, b = j * sides + (k + 1) % sides, c = (j + 1) * sides + (k + 1) % sides, d = (j + 1) * sides + k;
    indices.push(a, b, c, a, c, d);
  }
  for (let k = 0; k < sides; k++) {
    const n = (k + 1) % sides;
    indices.push(low, n, k, high, (centers.length - 1) * sides + k, (centers.length - 1) * sides + n);
  }
  mesh(material, positions, normals, uvs, indices);
  return centers.at(-1);
}

function tube(material, points, radii, sides = 5) {
  return sweep(material, points, radii, { sides, flat: 1 });
}

function pod(material, center, direction, length, radius, sides = 6) {
  const axis = unit(direction), path = [add(center, mul(axis, -length * .5)), add(center, mul(axis, -.22 * length)), add(center, mul(axis, .22 * length)), add(center, mul(axis, length * .5))];
  return sweep(material, path, [radius * .28, radius, radius * .88, radius * .18], { sides, flat: 1 });
}

// A solid, gently ridged leaf lens. Unlike a card, it has thickness and a readable reverse side.
function blade(material, base, yaw, length, width, lift, droop, { narrow = false, sides = 4 } = {}) {
  const radial = [Math.cos(yaw), 0, Math.sin(yaw)], lateral = [-radial[2], 0, radial[0]], centers = [], radii = [];
  const rings = 5;
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), out = length * (.06 * t + .94 * t ** 1.28);
    const y = length * (lift * t - droop * t * t);
    centers.push(add(base, add(mul(radial, out), [0, y, 0])));
    radii.push(width * (.08 + .92 * Math.sin(Math.PI * t) ** (narrow ? .86 : .72)) * .5);
  }
  return sweep(material, centers, radii, { sides, flat: narrow ? .16 : .11, side: lateral });
}

function randomFrom(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rootsFor(spec, wide, rng) {
  if (spec.kind === 'low-grass') {
    const source = wide ? [[-.28, -.18], [.26, -.16], [-.18, .21], [.24, .20], [.01, .01]] : [[-.24, -.18], [.23, -.17], [-.22, .21], [.24, .20]];
    return source.map(([x, z], i) => [x + (rng() - .5) * .055, z + (rng() - .5) * .055, i]);
  }
  const compact = [[-.15, -.025], [.15, .035]];
  const broad = [[-.24, -.10], [.20, -.08], [.02, .18]];
  const source = wide ? broad : compact;
  return source.map(([x, z], i) => [x + (rng() - .5) * (wide ? .055 : .035), z + (rng() - .5) * (wide ? .055 : .035), i]);
}

function basalLeaves(spec, root, count, rng, wide) {
  for (let i = 0; i < count; i++) {
    const a = spec.phase + i * 2.399963 + (rng() - .5) * .30;
    const base = add(root, [(rng() - .5) * .018, .006 + rng() * .012, (rng() - .5) * .018]);
    const len = spec.leafLength * (.84 + rng() * .28) * (wide ? 1.06 : 1) * .60;
    blade(rng() < .22 ? 1 : 0, base, a, len, spec.leafWidth * (.86 + rng() * .25) * .48, spec.leafLift * 4 + (rng() - .5) * .12, spec.leafDrop + rng() * .08, { narrow: true });
  }
}

function makeUmbrella(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz], stalks = spec.stalks + (!wide || ri === 1 ? 1 : 0);
    basalLeaves(spec, root, spec.leafCount, rng, wide);
    for (let j = 0; j < stalks; j++) {
      const a = spec.phase + ri * 1.71 + j * 2.399963 + (rng() - .5) * .35;
      const height = (.88 + rng() * .18) * (wide && j % 3 === 1 ? .91 : 1);
      const lean = spec.spread * (.42 + rng() * .40), top = [root[0] + Math.cos(a) * lean, height, root[2] + Math.sin(a) * lean];
      tube(2, [root, [root[0] + Math.cos(a) * lean * .24, height * .36, root[2] + Math.sin(a) * lean * .24], [root[0] + Math.cos(a) * lean * .68, height * .73, root[2] + Math.sin(a) * lean * .68], top], [.009, .008, .006, .0032], 5);
      const crown = add(top, [0, .004, 0]);
      pod(j % 2 ? 4 : 3, crown, [0, 1, 0], spec.headSize * 1.1, spec.headSize * .40, 5);
      const rays = wide ? Math.max(5, spec.rays - 2 + (j === 0 ? 1 : 0)) : spec.rays;
      for (let k = 0; k < rays; k++) {
        const ray = spec.phase + k * TAU / rays + (rng() - .5) * .15;
        const start = add(crown, [Math.cos(ray) * .003, .004 + rng() * .004, Math.sin(ray) * .003]);
        const tip = blade(k % 4 === 0 ? 1 : 0, start, ray, spec.bractLength * (.84 + rng() * .28), spec.bractWidth * (.84 + rng() * .23), spec.lift + (rng() - .5) * .06, spec.drop + rng() * .08, { narrow: spec.bractWidth < .042 || wide });
        if (k % (spec.habit === 'dwarf-fan' ? 3 : 4) === 0) {
          const seed = spec.habit === 'dwarf-fan' ? add(tip, [0, .002, 0]) : add(crown, [Math.cos(ray) * spec.bractLength * .22, .012, Math.sin(ray) * spec.bractLength * .22]);
          pod(k % 2 ? 4 : 3, seed, [0, 1, 0], spec.headSize * (.82 + rng() * .28), spec.headSize * .27, 5);
        }
      }
    }
  }
}

function makeGrassHead(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz];
    basalLeaves(spec, root, spec.leafCount, rng, wide);
    const stems = spec.stalks + (wide && ri === 0 ? 1 : 0);
    for (let j = 0; j < stems; j++) {
      const a = spec.phase + ri * .9 + j * 2.399963 + (rng() - .5) * .36, height = (.72 + rng() * .22) * (wide ? .96 : 1);
      const lean = spec.spread * (.55 + rng() * .50), top = [root[0] + Math.cos(a) * lean, height, root[2] + Math.sin(a) * lean];
      tube(2, [root, [root[0] + Math.cos(a) * lean * .42, height * .48, root[2] + Math.sin(a) * lean * .42], top], [.006, .0045, .0024], 5);
      const crown = add(top, [0, .002, 0]);
      pod(j % 2 ? 4 : 3, crown, [0, 1, 0], spec.headSize * 1.5, spec.headSize * .55, 5);
      for (let k = 0; k < spec.rays; k++) {
        const ray = a + k * TAU / spec.rays + rng() * .12;
        const tip = blade(k % 3 ? 0 : 1, crown, ray, spec.bractLength * (.82 + rng() * .24), spec.bractWidth, spec.lift, spec.drop, { narrow: true });
        if (k % 3 === 0) pod(4, tip, [0, 1, 0], spec.headSize * .55, spec.headSize * .18, 5);
      }
    }
  }
}

function makeLowGrass(spec, roots, rng, wide) {
  for (const [rx, rz] of roots) {
    const root = [rx, .004, rz];
    const count = spec.leafCount + (wide ? 1 : 0);
    for (let i = 0; i < count; i++) {
      const a = spec.phase + i * 2.399963 + (rng() - .5) * .36, base = add(root, [(rng() - .5) * .024, .004, (rng() - .5) * .024]);
      const height = spec.leafLength * (.64 + rng() * .54), lean = height * (.18 + rng() * .55);
      const offset = [Math.cos(a) * lean, 0, Math.sin(a) * lean], radius = spec.habit === 'needle' ? .0015 : .0013;
      sweep(i % 5 === 0 ? 1 : 0, [base, add(base, add(mul(offset, .18), [0, height * .37, 0])), add(base, add(mul(offset, .60), [0, height * .76, 0])), add(base, add(offset, [0, height, 0]))], [radius, radius * .94, radius * .66, radius * .12], { sides: 4 });
    }
    if (spec.headSize > .007) {
      const a = spec.phase + rng() * TAU, tip = add(root, [Math.cos(a) * .04, spec.leafLength * 1.05, Math.sin(a) * .04]);
      tube(2, [root, add(root, [Math.cos(a) * .025, spec.leafLength * .54, Math.sin(a) * .025]), tip], [.0025, .0018, .001], 4);
      pod(3, tip, [0, 1, 0], spec.headSize * 1.4, spec.headSize * .33, 5);
    }
  }
}

function makeSpike(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz], count = spec.stalks + (wide && ri === 1 ? 1 : 0);
    basalLeaves(spec, root, spec.leafCount, rng, wide);
    // Short sterile culms fill the lower fan without adding broad basal leaves.
    for (let j = 0; j < 7; j++) {
      const a = spec.phase + ri * 1.37 + j * 2.399963 + rng() * .16;
      const height = .40 + rng() * .35, lean = spec.spread * (.24 + rng() * .44);
      tube(j % 3 === 0 ? 1 : 2, [root, add(root, [Math.cos(a) * lean * .38, height * .52, Math.sin(a) * lean * .38]), add(root, [Math.cos(a) * lean, height, Math.sin(a) * lean])], [.0028, .0025, .0008], 5);
    }
    for (let i = 0; i < count; i++) {
      const a = spec.phase + ri * 1.2 + i * 2.399963 + (rng() - .5) * .30, height = (.88 + rng() * .18) * (wide && i % 3 === 1 ? .92 : 1);
      const lean = spec.spread * (.25 + rng() * .48), top = [root[0] + Math.cos(a) * lean, height, root[2] + Math.sin(a) * lean];
      tube(i % 4 === 0 ? 1 : 2, [root, [root[0] + Math.cos(a) * lean * .32, height * .34, root[2] + Math.sin(a) * lean * .32], [root[0] + Math.cos(a) * lean * .70, height * .73, root[2] + Math.sin(a) * lean * .70], top], [.0044, .0042, .0037, .0029], 5);
      const head = add(top, [0, spec.headLength * .48, 0]);
      pod(i % 3 === 0 ? 4 : 3, head, [0, 1, 0], spec.headLength * (.86 + rng() * .20), spec.headSize * (.84 + rng() * .18), 5);
    }
  }
}

function fitToCatalog(row, parts) {
  const positions = parts.flatMap(p => p.positions), box = bounds(positions);
  const span = [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]];
  const target = [Number(row.w), Number(row.h), Number(row.d)], scale = target.map((v, k) => v / span[k]);
  const center = [(box.min[0] + box.max[0]) * .5, box.min[1], (box.min[2] + box.max[2]) * .5];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const old = part.normals.slice(i, i + 3);
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      part.normals.splice(i, 3, ...unit(old.map((v, k) => v / scale[k])));
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(s => row.short.includes(s));
  if (!key) throw new Error(`nat012: unknown species ${row.short}`);
  const spec = SPECIES[key], wide = /넓게|퍼진|002-v1$/.test(`${row.name} ${row.short}`);
  const rng = randomFrom(`${key}:${wide ? 'wide' : 'compact'}:${row.short}`), start = allParts().length;
  const roots = rootsFor(spec, wide, rng);
  if (spec.kind === 'umbrella') makeUmbrella(spec, roots, rng, wide);
  else if (spec.kind === 'grass-head') makeGrassHead(spec, roots, rng, wide);
  else if (spec.kind === 'low-grass') makeLowGrass(spec, roots, rng, wide);
  else makeSpike(spec, roots, rng, wide);
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds 2500`);
  fitToCatalog(row, parts);
  const foliage = pigment(spec.leaf, 1.48, 1.02), fresh = pigment(spec.fresh, 1.35, 1.05), stem = pigment(spec.stem, 1.38, .94);
  const head = pigment(spec.head, 1.28, spec.kind === 'spike' ? 1.04 : .92), headAlt = pigment(spec.headAlt, 1.24, spec.kind === 'spike' ? 1.04 : .90);
  return {
    materials: [
      { name: `${key} mature leaves`, texture: 0, color: foliage },
      { name: `${key} fresh leaf variation`, texture: 0, color: fresh },
      { name: `${key} round culms`, texture: 2, color: stem },
      { name: `${key} seed heads`, texture: 1, color: head },
      { name: `${key} seed head variation`, texture: 1, color: headAlt },
    ],
    textures: await sharedTextures(),
    bake: { rays: 28, far: Math.max(.012, Math.min(.10, Number(row.h) * .13)), strength: .30 },
  };
}
