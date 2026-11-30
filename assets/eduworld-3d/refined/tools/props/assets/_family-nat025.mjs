// Shared soft botanical generator for the paspalum, rye, fescue, wheatgrass,
// lyme grass and marram-grass catalogue family.  The low-poly sweeps keep the
// plants readable in a bed while species-specific palettes and silhouettes
// make neighbouring species visibly different.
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
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Convert a softened PALETTE colour to the linear-ish values expected by the
// GLB writer.  Saturation keeps the foliage green at the small render scale.
function pigment(c, saturation = 1.25, value = 0.92) {
  const mean = c.reduce((s, v) => s + v, 0) / 3;
  return c.map(v => {
    const srgb = clamp((mean + (v - mean) * saturation) * value, 0, 255) / 255;
    return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
  }).concat(1);
}

const SPECIES = {
  'paspalum-notatum': {
    habit: 'fork', leaf: mix(P.sage, P.teal, .34), fresh: mix(P.mint, P.sage, .35), stem: mix(P.sage, P.teal, .48),
    head: mix(P.butter, P.sand, .16), headAlt: mix(P.sage, P.butter, .18), phase: .24,
    leaves: 10, leafLength: .48, leafWidth: .075, culms: 2, height: .82, spread: .20, headSize: .020, forkLength: .22,
  },
  'paspalum-vaginatum': {
    habit: 'paired', leaf: mix(P.sage, P.teal, .48), fresh: mix(P.mint, P.teal, .28), stem: mix(P.sage, P.teal, .62),
    head: mix(P.sand, P.sage, .20), headAlt: mix(P.butter, P.sage, .28), phase: 1.02,
    leaves: 13, leafLength: .34, leafWidth: .038, culms: 2, height: .67, spread: .16, headSize: .013, forkLength: .18,
  },
  'paspalum-dilatatum': {
    habit: 'airy', leaf: mix(P.sage, P.butter, .19), fresh: mix(P.mint, P.sage, .26), stem: mix(P.sage, P.clay, .16),
    head: mix(P.clay, P.sand, .18), headAlt: mix(P.butter, P.clay, .22), phase: 1.86,
    leaves: 11, leafLength: .72, leafWidth: .070, culms: 3, height: 1.06, spread: .28, headSize: .020, forkLength: .29,
  },
  'paspalum-distichum': {
    habit: 'runner', leaf: mix(P.sage, P.teal, .31), fresh: mix(P.mint, P.sage, .27), stem: mix(P.sage, P.teal, .42),
    head: mix(P.butter, P.sage, .18), headAlt: mix(P.sand, P.butter, .16), phase: 2.54,
    leaves: 9, leafLength: .40, leafWidth: .043, culms: 2, height: .73, spread: .22, headSize: .014, forkLength: .20,
  },
  'lolium-arundinaceum': {
    habit: 'spike', leaf: mix(P.sage, P.teal, .16), fresh: mix(P.mint, P.sage, .26), stem: mix(P.sage, P.teal, .28),
    head: mix(P.sand, P.clay, .12), headAlt: mix(P.butter, P.sand, .15), phase: 3.11,
    leaves: 12, leafLength: .69, leafWidth: .064, culms: 3, height: 1.02, spread: .20, headSize: .021, segments: 5,
  },
  'lolium-perenne': {
    habit: 'spike', leaf: mix(P.sage, P.mint, .22), fresh: mix(P.mint, P.sage, .18), stem: mix(P.sage, P.teal, .20),
    head: mix(P.sand, P.butter, .20), headAlt: mix(P.clay, P.sand, .10), phase: 3.72,
    leaves: 11, leafLength: .48, leafWidth: .050, culms: 2, height: .80, spread: .16, headSize: .017, segments: 4,
  },
  'lolium-multiflorum': {
    habit: 'branched', leaf: mix(P.sage, P.butter, .28), fresh: mix(P.mint, P.sage, .30), stem: mix(P.sage, P.clay, .20),
    head: mix(P.butter, P.clay, .16), headAlt: mix(P.sand, P.clay, .14), phase: 4.31,
    leaves: 12, leafLength: .78, leafWidth: .058, culms: 3, height: 1.14, spread: .26, headSize: .018, segments: 4,
  },
  'festuca-rubra': {
    habit: 'fine', leaf: mix(P.sage, P.clay, .13), fresh: mix(P.mint, P.sage, .20), stem: mix(P.sage, P.clay, .32),
    head: mix(P.clay, P.sand, .22), headAlt: mix(P.butter, P.clay, .20), phase: 4.94,
    leaves: 17, leafLength: .40, leafWidth: .020, culms: 2, height: .66, spread: .22, headSize: .012, segments: 3,
  },
  'elymus-canadensis': {
    habit: 'awned', leaf: mix(P.sage, P.sand, .15), fresh: mix(P.mint, P.sage, .22), stem: mix(P.sage, P.clay, .22),
    head: mix(P.sand, P.clay, .20), headAlt: mix(P.butter, P.sand, .13), phase: 5.55,
    leaves: 12, leafLength: .90, leafWidth: .072, culms: 2, height: 1.32, spread: .30, headSize: .026, awn: .20,
  },
  'elymus-magellanicus': {
    habit: 'awned', leaf: mix(P.teal, P.sage, .52), fresh: mix(P.mint, P.sage, .18), stem: mix(P.teal, P.sage, .54),
    head: mix(P.sand, P.teal, .16), headAlt: mix(P.butter, P.sage, .12), phase: .67,
    leaves: 14, leafLength: .51, leafWidth: .052, culms: 2, height: .82, spread: .19, headSize: .019, awn: .12,
  },
  'leymus-arenarius': {
    habit: 'cylinder', leaf: mix(P.teal, P.sage, .30), fresh: mix(P.mint, P.teal, .28), stem: mix(P.teal, P.sage, .42),
    head: mix(P.sand, P.butter, .08), headAlt: mix(P.clay, P.sand, .12), phase: 1.31,
    leaves: 13, leafLength: .78, leafWidth: .066, culms: 2, height: 1.18, spread: .24, headSize: .029, plume: .25,
  },
  'ammophila-arenaria': {
    habit: 'cylinder', leaf: mix(P.sage, P.butter, .34), fresh: mix(P.mint, P.sage, .30), stem: mix(P.sage, P.butter, .28),
    head: mix(P.cream, P.butter, .30), headAlt: mix(P.sand, P.butter, .16), phase: 2.08,
    leaves: 14, leafLength: .86, leafWidth: .060, culms: 3, height: 1.34, spread: .18, headSize: .032, plume: .30,
  },
};

let texturesCache;
function sharedTextures() {
  texturesCache ??= Promise.all([
    // A warm, very slightly green leaf base with a central vein and soft ribbing.
    texture(128, (u, v) => {
      const vein = Math.exp(-(((u - .5) / .045) ** 2)) * .06;
      const ribs = Math.max(0, Math.cos(v * TAU * 8 + u * 4)) ** 18 * .025;
      const mottling = (Math.sin(u * 31 + v * 17) + Math.sin(u * 71 - v * 23)) * .009;
      const k = .91 + vein + ribs + mottling - Math.abs(u - .5) * .025;
      return mix(P.ivory, P.sage, .12).map(vv => vv * k);
    }, { quality: 88 }),
    // Seed heads and awns: oat-coloured flecks remain visible without labels.
    texture(128, (u, v) => {
      const fleck = Math.max(0, Math.sin(u * 47 + v * 13) * Math.sin(v * 61 - u * 19)) ** 8;
      const stripe = .97 + .025 * Math.sin(u * TAU * 7) + .018 * Math.cos(v * TAU * 11);
      return mix(P.cream, P.sand, .18).map(vv => vv * (stripe + fleck * .035));
    }, { quality: 88 }),
    // Stem bark-like striations keep the culms from reading as bare grey rods.
    texture(128, (u, v) => {
      const stripe = .95 + .035 * Math.sin(u * TAU * 12) + .018 * Math.sin(u * TAU * 29 + v * 5);
      return mix(P.sage, P.cream, .12).map(vv => vv * stripe);
    }, { quality: 88 }),
  ]);
  return texturesCache;
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// A closed, five-sided sweep is inexpensive but gives each grass blade or
// stem a rounded highlight and a readable reverse side.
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
  positions.push(...centers.at(-1)); normals.push(...unit(sub(centers.at(-1), centers.at(-2)))); uvs.push(.5, 1);
  for (let j = 0; j < centers.length - 1; j++) for (let k = 0; k < sides; k++) {
    const a = j * sides + k, b = j * sides + (k + 1) % sides, c = (j + 1) * sides + (k + 1) % sides, d = (j + 1) * sides + k;
    indices.push(a, b, c, a, c, d);
  }
  for (let k = 0; k < sides; k++) {
    const n = (k + 1) % sides;
    indices.push(low, n, k, high, (centers.length - 1) * sides + k, (centers.length - 1) * sides + n);
  }
  mesh(material, positions, normals, uvs, indices);
}

function blade(material, base, yaw, length, width, lift, droop, { narrow = false } = {}) {
  const radial = [Math.cos(yaw), 0, Math.sin(yaw)], lateral = [-radial[2], 0, radial[0]], centers = [], radii = [];
  for (let j = 0; j < 4; j++) {
    const t = j / 3, out = length * (.05 * t + .95 * t ** 1.25);
    const bow = Math.sin(Math.PI * t) * length * (narrow ? .030 : .055);
    centers.push(add(base, add(mul(radial, out), add(mul(lateral, bow), [0, length * (lift * t - droop * t * t), 0]))));
    radii.push(width * (.08 + .92 * Math.sin(Math.PI * t) ** (narrow ? .90 : .72)) * .5);
  }
  sweep(material, centers, radii, { sides: 4, flat: narrow ? .18 : .12, side: lateral });
}

function pod(material, center, direction, length, radius, sides = 5) {
  const axis = unit(direction), path = [add(center, mul(axis, -length * .5)), add(center, mul(axis, -.20 * length)), add(center, mul(axis, .23 * length)), add(center, mul(axis, length * .5))];
  sweep(material, path, [radius * .25, radius, radius * .88, radius * .16], { sides, flat: 1 });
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
  let source;
  if (wide) {
    if (spec.habit === 'runner') source = [[-.34, -.16], [-.12, -.08], [.13, -.16], [.32, .04], [.05, .22]];
    else if (spec.habit === 'fine') source = [[-.29, -.14], [-.06, -.08], [.23, -.14], [-.19, .18], [.20, .20]];
    else if (spec.habit === 'cylinder') source = [[-.30, -.10], [.02, -.18], [.30, -.03], [-.14, .20], [.20, .20]];
    else source = [[-.27, -.12], [.03, -.19], [.28, -.06], [-.16, .20], [.18, .20]];
  } else {
    if (spec.habit === 'runner') source = [[-.17, -.06], [.13, .08], [.02, .15]];
    else if (spec.habit === 'fine') source = [[-.15, -.07], [.13, -.03], [.02, .13]];
    else source = [[-.14, -.06], [.14, .02], [.01, .13]];
  }
  return source.map(([x, z], i) => [x + (rng() - .5) * (wide ? .045 : .030), z + (rng() - .5) * (wide ? .045 : .030), i]);
}

function basalLeaves(spec, root, rng, wide, ri) {
  const count = Math.max(5, Math.round(spec.leaves * (wide ? .57 : .76)) + (ri % 2));
  for (let i = 0; i < count; i++) {
    const a = spec.phase + ri * 1.77 + i * 2.399963 + (rng() - .5) * .33;
    const base = add(root, [(rng() - .5) * .020, .006 + rng() * .010, (rng() - .5) * .020]);
    const length = spec.leafLength * (.86 + rng() * .26) * (wide ? 1.02 : 1);
    const material = rng() < .23 ? 1 : 0;
    const narrow = spec.leafWidth < .035 || spec.habit === 'fine';
    const lift = spec.habit === 'runner' ? .56 : spec.habit === 'cylinder' ? .80 : .70;
    const droop = spec.habit === 'fine' ? .25 : spec.habit === 'runner' ? .18 : .14;
    blade(material, base, a, length, spec.leafWidth * (.88 + rng() * .20), lift + (rng() - .5) * .14, droop + rng() * .07, { narrow });
  }
}

function culm(spec, root, angle, height, lean, material = 2) {
  const top = [root[0] + Math.cos(angle) * lean, height, root[2] + Math.sin(angle) * lean];
  sweep(material, [root, [root[0] + Math.cos(angle) * lean * .32, height * .40, root[2] + Math.sin(angle) * lean * .32], [root[0] + Math.cos(angle) * lean * .72, height * .76, root[2] + Math.sin(angle) * lean * .72], top], [.0062, .0053, .0040, .0022], { sides: 5 });
  return top;
}

function makeFork(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms + (wide && ri === 1 ? 1 : 0);
    for (let j = 0; j < count; j++) {
      const angle = spec.phase + ri * 1.4 + j * 2.42 + (rng() - .5) * .35;
      const top = culm(spec, root, angle, spec.height * (.88 + rng() * .16), spec.spread * (.45 + rng() * .40), 2);
      const crown = add(top, [0, .004, 0]);
      const arms = spec.habit === 'paired' ? 2 : 2;
      for (let k = 0; k < arms; k++) {
        const branchAngle = angle + (k ? 1 : -1) * (.25 + rng() * .16);
        const length = spec.forkLength * (.84 + rng() * .24);
        const end = add(crown, [Math.cos(branchAngle) * length, .008 + rng() * .015, Math.sin(branchAngle) * length]);
        sweep(2, [crown, add(crown, mul(sub(end, crown), .52)), end], [.0035, .0027, .0010], { sides: 5 });
        pod(k ? 4 : 3, end, [Math.cos(branchAngle) * .5, 1, Math.sin(branchAngle) * .5], spec.headSize * (.92 + rng() * .18), spec.headSize * .34, 5);
      }
    }
  }
}

function makeRunner(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const angle = spec.phase + ri * 1.32 + (rng() - .5) * .22;
    const top = culm(spec, root, angle, spec.height * (.90 + rng() * .12), spec.spread * (.40 + rng() * .50), 2);
    for (const side of [-1, 1]) {
      const a = angle + side * (.35 + rng() * .10), end = add(top, [Math.cos(a) * spec.forkLength, .004, Math.sin(a) * spec.forkLength]);
      sweep(2, [top, add(top, mul(sub(end, top), .55)), end], [.0032, .0023, .0008], { sides: 5 });
      pod(side > 0 ? 4 : 3, end, [Math.cos(a), .25, Math.sin(a)], spec.headSize * .95, spec.headSize * .32, 5);
    }
    // A low rhizome gives the water paspalum its spreading, mat-forming habit.
    if (ri < roots.length - 1) {
      const next = roots[ri + 1], end = [next[0], .025, next[1]];
      sweep(2, [[rx, .024, rz], [rx * .45 + next[0] * .55, .028, rz * .45 + next[1] * .55], end], [.0045, .0038, .0025], { sides: 5 });
    }
  }
}

function makeSpike(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = Math.max(1, spec.culms - (wide && ri % 2 ? 1 : 0));
    for (let j = 0; j < count; j++) {
      const angle = spec.phase + ri * 1.13 + j * 2.399963 + (rng() - .5) * .28;
      const height = spec.height * (.88 + rng() * .15), top = culm(spec, root, angle, height, spec.spread * (.35 + rng() * .44), 2);
      const lean = [Math.cos(angle) * .016, 0, Math.sin(angle) * .016];
      const segments = spec.segments;
      for (let k = 0; k < segments; k++) {
        const t = (k + .5) / segments, center = add(top, add([0, (t - .5) * spec.headSize * 2.7, 0], mul(lean, (t - .5) * 2)));
        pod(k % 2 ? 4 : 3, center, [Math.cos(angle) * .18, 1, Math.sin(angle) * .18], spec.headSize * (.72 + rng() * .20), spec.headSize * .30, 5);
      }
    }
  }
}

function makeBranched(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms + (wide && ri === 2 ? 1 : 0);
    for (let j = 0; j < count; j++) {
      const angle = spec.phase + ri * 1.22 + j * 2.31 + (rng() - .5) * .26;
      const top = culm(spec, root, angle, spec.height * (.86 + rng() * .17), spec.spread * (.40 + rng() * .42), 2);
      const branches = 2;
      for (let k = 0; k < branches; k++) {
        const a = angle + (k - 1) * .52 + (rng() - .5) * .16, len = spec.headSize * 8.2 * (.76 + rng() * .25);
        const end = add(top, [Math.cos(a) * len, (.03 + rng() * .04) * (k === 1 ? 1 : .7), Math.sin(a) * len]);
        sweep(2, [top, add(top, mul(sub(end, top), .52)), end], [.0033, .0024, .0008], { sides: 5 });
        pod(k === 1 ? 3 : 4, end, [Math.cos(a) * .4, 1, Math.sin(a) * .4], spec.headSize * (.72 + rng() * .22), spec.headSize * .28, 5);
      }
    }
  }
}

function makeAwned(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms + (wide && ri === 1 ? 1 : 0);
    for (let j = 0; j < count; j++) {
      const a = spec.phase + ri * 1.31 + j * 2.38 + (rng() - .5) * .28;
      const top = culm(spec, root, a, spec.height * (.88 + rng() * .14), spec.spread * (.30 + rng() * .38), 2);
      const head = add(top, [0, spec.headSize * .45, 0]);
      pod(j % 2 ? 4 : 3, head, [0, 1, 0], spec.headSize * 1.9, spec.headSize * .64, 5);
      const awns = spec.awn ? 6 : 4;
      for (let k = 0; k < awns; k++) {
        const aa = a + (k - (awns - 1) / 2) * .18 + (rng() - .5) * .06;
        const end = add(head, [Math.cos(aa) * spec.awn * (.70 + rng() * .35), spec.awn * (.76 + rng() * .26), Math.sin(aa) * spec.awn * (.70 + rng() * .35)]);
        blade(k % 4 === 0 ? 1 : 0, head, aa, Math.hypot(end[0] - head[0], end[1] - head[1], end[2] - head[2]), spec.headSize * .45, .80, .08, { narrow: true });
      }
    }
  }
}

function makeCylinder(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms + (wide && ri === 0 ? 1 : 0);
    for (let j = 0; j < count; j++) {
      const a = spec.phase + ri * 1.27 + j * 2.4 + (rng() - .5) * .24;
      const top = culm(spec, root, a, spec.height * (.88 + rng() * .14), spec.spread * (.28 + rng() * .35), 2);
      const start = add(top, [0, spec.headSize * .10, 0]), end = add(top, [0, spec.headSize * 1.18, 0]);
      sweep(j % 2 ? 4 : 3, [start, add(start, [0, spec.headSize * .36, 0]), add(start, [0, spec.headSize * .75, 0]), end], [spec.headSize * .42, spec.headSize * .56, spec.headSize * .48, spec.headSize * .18], { sides: 6 });
      const awns = 3;
      for (let k = 0; k < awns; k++) {
        const aa = spec.phase + k * TAU / awns + rng() * .13, base = add(start, [Math.cos(aa) * spec.headSize * .28, spec.headSize * (.20 + rng() * .72), Math.sin(aa) * spec.headSize * .28]);
        blade(k % 3 === 0 ? 1 : 0, base, aa, spec.plume * (.46 + rng() * .32), spec.headSize * .26, .48, .10, { narrow: true });
      }
    }
  }
}

function fitToCatalog(row, parts) {
  const positions = parts.flatMap(p => p.positions), box = bounds(positions);
  const span = [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]];
  const target = [Number(row.w), Number(row.h), Number(row.d)], scale = target.map((v, k) => v / Math.max(span[k], 1e-5));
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
  if (!key) throw new Error(`nat025: unknown species ${row.short}`);
  const spec = SPECIES[key], wide = /넓게|퍼진|002-v1$/.test(`${row.name} ${row.short}`);
  const rng = randomFrom(`${key}:${wide ? 'wide' : 'compact'}`), start = allParts().length;
  const roots = rootsFor(spec, wide, rng);
  if (spec.habit === 'fork' || spec.habit === 'paired') makeFork(spec, roots, rng, wide);
  else if (spec.habit === 'runner') makeRunner(spec, roots, rng, wide);
  else if (spec.habit === 'spike') makeSpike(spec, roots, rng, wide);
  else if (spec.habit === 'branched' || spec.habit === 'airy' || spec.habit === 'fine') makeBranched(spec, roots, rng, wide);
  else if (spec.habit === 'awned') makeAwned(spec, roots, rng, wide);
  else makeCylinder(spec, roots, rng, wide);
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds 2500`);
  fitToCatalog(row, parts);
  return {
    materials: [
      { name: `${key} mature blades`, texture: 0, color: pigment(spec.leaf, 1.46, .99) },
      { name: `${key} fresh blade variation`, texture: 0, color: pigment(spec.fresh, 1.34, 1.02) },
      { name: `${key} rounded stems`, texture: 2, color: pigment(spec.stem, 1.32, .91) },
      { name: `${key} seed heads`, texture: 1, color: pigment(spec.head, 1.28, .99) },
      { name: `${key} seed head variation`, texture: 1, color: pigment(spec.headAlt, 1.24, .97) },
    ],
    textures: await sharedTextures(),
    bake: { rays: 28, far: Math.max(.012, Math.min(.10, Number(row.h) * .13)), strength: .30 },
  };
}
