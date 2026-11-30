// Shared opaque, rounded grass generator. Upright fountain foliage and clearly
// modelled racemes, spikes, nodding ears and open panicles retain the originals'
// habits. Species-seeded crowns, culms, blade folds and colours vary the family.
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

const tint = (color, factors) => color.map((v, k) => v * factors[k]);
const SPECIES = {
  'paspalum-notatum': {
    habit: 'fork', leaf: tint(P.sage, [.53, .82, .49]), head: tint(P.sage, [.78, .86, .57]),
    phase: .24, leaves: 17, leafLength: .85, leafWidth: .024, culms: 2,
    height: .96, spread: .17, headSize: .034, forkLength: .19,
  },
  'paspalum-vaginatum': {
    habit: 'paired', leaf: tint(mix(P.sage, P.teal, .22), [.48, .80, .51]), head: tint(P.sage, [.72, .86, .59]),
    phase: 1.02, leaves: 19, leafLength: .80, leafWidth: .016, culms: 2,
    height: .89, spread: .12, headSize: .026, forkLength: .14,
  },
  'paspalum-dilatatum': {
    habit: 'airy', leaf: tint(P.sage, [.61, .83, .44]), head: tint(P.sage, [.81, .87, .57]),
    phase: 1.86, leaves: 16, leafLength: .89, leafWidth: .027, culms: 2,
    height: 1.02, spread: .23, headSize: .034, forkLength: .22,
  },
  'paspalum-distichum': {
    habit: 'runner', leaf: tint(P.sage, [.49, .81, .56]), head: tint(P.sage, [.75, .89, .59]),
    phase: 2.54, leaves: 17, leafLength: .78, leafWidth: .021, culms: 2,
    height: .91, spread: .17, headSize: .029, forkLength: .16,
  },
  'lolium-arundinaceum': {
    habit: 'panicle', leaf: tint(P.sage, [.52, .77, .43]), head: tint(P.sage, [.80, .85, .55]),
    phase: 3.11, leaves: 17, leafLength: .88, leafWidth: .025, culms: 2,
    height: 1.00, spread: .16, headSize: .037, forkLength: .15,
  },
  'lolium-perenne': {
    habit: 'spike', leaf: tint(P.sage, [.48, .81, .43]), head: tint(P.sage, [.77, .88, .53]),
    phase: 3.72, leaves: 18, leafLength: .84, leafWidth: .020, culms: 2,
    height: .95, spread: .11, headSize: .038, segments: 7,
  },
  'lolium-multiflorum': {
    habit: 'spike', leaf: tint(P.sage, [.61, .86, .46]), head: tint(P.sage, [.86, .92, .55]),
    phase: 4.31, leaves: 17, leafLength: .90, leafWidth: .022, culms: 2,
    height: 1.04, spread: .18, headSize: .041, segments: 8, awn: .047,
  },
  'festuca-rubra': {
    habit: 'fine', leaf: tint(mix(P.teal, P.sage, .12), [.82, .94, .89]), head: tint(P.sage, [.73, .82, .64]),
    phase: 4.94, leaves: 24, leafLength: .93, leafWidth: .011, culms: 1,
    height: .99, spread: .12, headSize: .022, forkLength: .10,
  },
  'elymus-canadensis': {
    habit: 'awned', leaf: tint(mix(P.teal, P.sage, .10), [.83, .96, .92]), head: tint(P.sand, [.86, .93, .73]),
    phase: 5.55, leaves: 17, leafLength: .93, leafWidth: .023, culms: 2,
    height: 1.05, spread: .20, headSize: .046, awn: .105, nod: .13,
  },
  'elymus-magellanicus': {
    habit: 'awned', leaf: tint(P.teal, [.88, .98, .85]), head: tint(P.sage, [.75, .86, .69]),
    phase: .67, leaves: 20, leafLength: .87, leafWidth: .020, culms: 2,
    height: .99, spread: .13, headSize: .031, awn: .058, nod: .045,
  },
  'leymus-arenarius': {
    habit: 'cylinder', leaf: tint(mix(P.teal, P.sage, .30), [.84, .97, .77]), head: tint(P.sand, [.83, .94, .65]),
    phase: 1.31, leaves: 18, leafLength: .91, leafWidth: .028, culms: 2,
    height: 1.07, spread: .15, headSize: .045, segments: 8,
  },
  'ammophila-arenaria': {
    habit: 'panicle', leaf: tint(P.sage, [.65, .86, .43]), head: tint(mix(P.sage, P.butter, .30), [.83, .93, .65]),
    phase: 2.08, leaves: 17, leafLength: .96, leafWidth: .015, culms: 2,
    height: 1.12, spread: .19, headSize: .035, forkLength: .13,
  },
};
for (const spec of Object.values(SPECIES)) {
  spec.fresh = tint(spec.leaf, [1.03, 1.075, 1.015]);
  spec.stem = tint(spec.leaf, [1.08, 1.04, .96]);
  spec.headAlt = mix(spec.head, spec.leaf, .26);
}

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
      return P.ivory.map(vv => vv * stripe);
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
function sweep(material, centers, radii, { sides = 4, flat = 1, side = null, tips = null } = {}) {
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
  positions.push(...(tips ? tips[0] : centers[0])); normals.push(...unit(sub(centers[0], centers[1]))); uvs.push(.5, 0);
  const high = positions.length / 3;
  positions.push(...(tips ? tips[1] : centers.at(-1))); normals.push(...unit(sub(centers.at(-1), centers.at(-2)))); uvs.push(.5, 1);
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
  for (let j = 0; j < 5; j++) {
    const t = j / 4, out = length * (.02 * t + .31 * t ** 1.20);
    const bow = Math.sin(Math.PI * t) * length * (narrow ? .009 : .018);
    centers.push(add(base, add(mul(radial, out), add(mul(lateral, bow), [0, length * (lift * t + .045 * Math.sin(Math.PI * t) - droop * t ** 3), 0]))));
    radii.push(width * ([.19, .86, 1, .69, .025][j]) * .5);
  }
  sweep(material, centers, radii, { sides: 4, flat: narrow ? .27 : .20, side: lateral });
}

function pod(material, center, direction, length, radius) {
  const axis = unit(direction), path = [add(center, mul(axis, -.22 * length)), add(center, mul(axis, .22 * length))];
  sweep(material, path, [radius, radius * .80], { sides: 4, tips: [add(center, mul(axis, -.5 * length)), add(center, mul(axis, .5 * length))] });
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
  const source = wide ? [[-.35, -.15], [.31, -.09], [.025, .26]] : [[-.26, -.07], [.24, .075]];
  const turn = Math.sin(spec.phase * 2.1) * .26;
  return source.map(([x, z], i) => [
    x * Math.cos(turn) - z * Math.sin(turn) + (rng() - .5) * .035,
    x * Math.sin(turn) + z * Math.cos(turn) + (rng() - .5) * .035,
    i,
  ]);
}

function basalLeaves(spec, root, rng, wide, ri) {
  const count = spec.leaves - (wide ? 2 : 0);
  for (let i = 0; i < count; i++) {
    const a = spec.phase + ri * 1.77 + i * 2.399963 + (rng() - .5) * .33;
    const base = add(root, [(rng() - .5) * .020, .006 + rng() * .010, (rng() - .5) * .020]);
    const young = i % 5 === 0;
    const length = spec.leafLength * (.80 + rng() * .21) * (young ? .96 : 1);
    const material = rng() < .23 ? 1 : 0;
    const narrow = spec.leafWidth < .035 || spec.habit === 'fine';
    const lift = young ? 1.20 : 1.12;
    const droop = young ? .025 : .065;
    blade(material, base, a, length, spec.leafWidth * (.83 + rng() * .28), lift + (rng() - .5) * .10, droop + rng() * .05, { narrow });
  }
}

function culm(spec, root, angle, height, lean, material = 2) {
  const top = [root[0] + Math.cos(angle) * lean, height, root[2] + Math.sin(angle) * lean];
  sweep(material, [root, [root[0] + Math.cos(angle) * lean * .32, height * .40, root[2] + Math.sin(angle) * lean * .32], [root[0] + Math.cos(angle) * lean * .72, height * .76, root[2] + Math.sin(angle) * lean * .72], top], [.0042, .0034, .0026, .0018]);
  return top;
}

function twig(material, from, to, radius = .0022) {
  sweep(material, [from, to], [radius, radius * .50]);
}

function raceme(spec, start, angle, length, material = 3) {
  const end = add(start, [Math.cos(angle) * length, .025, Math.sin(angle) * length]);
  twig(material, start, end, .0030);
  for (let k = 0; k < 5; k++) {
    const t = .14 + k * .18;
    const center = add(mix(start, end, t), [0, spec.headSize * .16, 0]);
    pod(k % 2 ? 4 : material, center, [Math.cos(angle) * .26, 1, Math.sin(angle) * .26], spec.headSize * (1.12 - t * .20), spec.headSize * .22);
  }
}

function makeFork(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms;
    for (let j = 0; j < count; j++) {
      const angle = spec.phase + ri * 1.4 + j * 2.42 + (rng() - .5) * .35;
      const top = culm(spec, root, angle, spec.height * (.87 + rng() * .12), spec.spread * (.50 + rng() * .65), 2);
      const crown = add(top, [0, .004, 0]);
      for (let k = 0; k < 2; k++) {
        const branchAngle = angle + (k ? 1 : -1) * (spec.habit === 'paired' ? .63 : .99);
        const length = spec.forkLength * (.84 + rng() * .24);
        raceme(spec, crown, branchAngle, length, k ? 4 : 3);
      }
    }
  }
}

function makeRunner(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    for (let j = 0; j < spec.culms; j++) {
      const angle = spec.phase + ri * 1.32 + j * 2.36 + (rng() - .5) * .22;
      const top = culm(spec, root, angle, spec.height * (.88 + rng() * .12), spec.spread * (.40 + rng() * .50), 2);
      for (const side of [-1, 1]) raceme(spec, top, angle + side * .82, spec.forkLength * (.88 + rng() * .18));
    }
    // A low rhizome gives the water paspalum its spreading, mat-forming habit.
    if (ri < roots.length - 1) {
      const next = roots[ri + 1], end = [next[0], .025, next[1]];
      sweep(2, [[rx, .024, rz], [rx * .45 + next[0] * .55, .028, rz * .45 + next[1] * .55], end], [.0038, .0032, .0025]);
    }
  }
}

function makeSpike(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms;
    for (let j = 0; j < count; j++) {
      const angle = spec.phase + ri * 1.13 + j * 2.399963 + (rng() - .5) * .28;
      const height = spec.height * (.83 + rng() * .13), top = culm(spec, root, angle, height, spec.spread * (.35 + rng() * .65), 2);
      const headLength = spec.headSize * 4.7, end = add(top, [Math.cos(angle) * .025, headLength, Math.sin(angle) * .025]);
      twig(3, top, end, .0028);
      const segments = spec.segments;
      for (let k = 0; k < segments; k++) {
        const t = (k + .5) / segments, a = angle + (k % 2) * Math.PI;
        const center = add(mix(top, end, t), [Math.cos(a) * .0055, 0, Math.sin(a) * .0055]);
        pod(k % 2 ? 4 : 3, center, [Math.cos(a) * .40, 1, Math.sin(a) * .40], spec.headSize * (1.04 - t * .23), spec.headSize * .17);
        if (spec.awn) twig(3, center, add(center, [Math.cos(a) * spec.awn * .42, spec.awn, Math.sin(a) * spec.awn * .42]), .0011);
      }
    }
  }
}

function makeBranched(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms;
    for (let j = 0; j < count; j++) {
      const angle = spec.phase + ri * 1.22 + j * 2.31 + (rng() - .5) * .26;
      const top = culm(spec, root, angle, spec.height * (.85 + rng() * .13), spec.spread * (.50 + rng() * .55), 2);
      const levels = spec.habit === 'fine' ? 2 : 3;
      for (let k = 0; k < levels; k++) {
        const hub = add(top, [0, .065 * k, 0]);
        if (k) twig(2, add(top, [0, .065 * (k - 1), 0]), hub, .0019);
        if (spec.habit === 'airy') {
          raceme(spec, hub, angle + k * 1.9, spec.forkLength * (1 - k * .19));
        } else for (let s = 0; s < 2; s++) {
          const a = angle + k * 1.6 + s * Math.PI;
          const len = spec.forkLength * (1 - k * .24) * (.85 + rng() * .22);
          const end = add(hub, [Math.cos(a) * len, .035 + rng() * .025, Math.sin(a) * len]);
          twig(2, hub, end, .0018);
          for (const t of [.62, 1]) pod(s ? 4 : 3, mix(hub, end, t), [Math.cos(a) * .30, 1, Math.sin(a) * .30], spec.headSize * .85, spec.headSize * .19);
        }
      }
      pod(3, add(top, [0, .065 * (levels - 1) + .025, 0]), [0, 1, 0], spec.headSize, spec.headSize * .18);
    }
  }
}

function makeAwned(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms;
    for (let j = 0; j < count; j++) {
      const a = spec.phase + ri * 1.31 + j * 2.38 + (rng() - .5) * .28;
      const top = culm(spec, root, a, spec.height * (.81 + rng() * .13), spec.spread * (.45 + rng() * .55), 2);
      const nodding = spec.nod > .10;
      const path = [top,
        add(top, [Math.cos(a) * spec.nod * .20, .115, Math.sin(a) * spec.nod * .20]),
        add(top, [Math.cos(a) * spec.nod * .75, .195, Math.sin(a) * spec.nod * .75]),
        add(top, [Math.cos(a) * spec.nod * 1.25, nodding ? .155 : .235, Math.sin(a) * spec.nod * 1.25]),
      ];
      sweep(3, path, [.0030, .0027, .0021, .0012]);
      for (let k = 0; k < 8; k++) {
        const t = (k + .5) / 8, aa = a + (k % 2 ? 1 : -1) * 1.12;
        const segment = Math.min(2, Math.floor(t * 3));
        const center = mix(path[segment], path[segment + 1], t * 3 - segment);
        const axis = [Math.cos(aa) * (.42 + t * .30), .85 - t * .25, Math.sin(aa) * (.42 + t * .30)];
        pod(k % 2 ? 4 : 3, center, axis, spec.headSize * 1.45, spec.headSize * .29);
        if (nodding && k % 2 === 0) pod(4, center, [-axis[0], axis[1], -axis[2]], spec.headSize * 1.32, spec.headSize * .25);
        const base = add(center, mul(unit(axis), spec.headSize * .42));
        twig(k % 2 ? 4 : 3, base, add(base, [Math.cos(aa) * spec.awn * .75, spec.awn * (.75 - t * .20), Math.sin(aa) * spec.awn * .75]), .0012);
      }
    }
  }
}

function makeCylinder(spec, roots, rng, wide) {
  for (const [rx, rz, ri] of roots) {
    const root = [rx, .006, rz]; basalLeaves(spec, root, rng, wide, ri);
    const count = spec.culms;
    for (let j = 0; j < count; j++) {
      const a = spec.phase + ri * 1.27 + j * 2.4 + (rng() - .5) * .24;
      const top = culm(spec, root, a, spec.height * (.81 + rng() * .12), spec.spread * (.45 + rng() * .50), 2);
      const end = add(top, [Math.cos(a) * .035, .22, Math.sin(a) * .035]);
      twig(3, top, end, .0038);
      for (let k = 0; k < 8; k++) {
        const aa = a + k * 2.399963, t = (k + .5) / 8;
        const center = add(mix(top, end, t), [Math.cos(aa) * .007, 0, Math.sin(aa) * .007]);
        pod(k % 2 ? 4 : 3, center, [Math.cos(aa) * .35, 1, Math.sin(aa) * .35], spec.headSize, spec.headSize * .24);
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
  else if (spec.habit === 'panicle' || spec.habit === 'airy' || spec.habit === 'fine') makeBranched(spec, roots, rng, wide);
  else if (spec.habit === 'awned') makeAwned(spec, roots, rng, wide);
  else makeCylinder(spec, roots, rng, wide);
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds 2500`);
  fitToCatalog(row, parts);
  return {
    materials: [
      { name: `${key} mature blades`, texture: 0, color: pigment(spec.leaf, 1.13, 1.02) },
      { name: `${key} fresh blade variation`, texture: 0, color: pigment(spec.fresh, 1.12, 1.02) },
      { name: `${key} rounded stems`, texture: 2, color: pigment(spec.stem, 1.10, 1.02) },
      { name: `${key} seed heads`, texture: 1, color: pigment(spec.head, 1.15, 1.04) },
      { name: `${key} seed head variation`, texture: 1, color: pigment(spec.headAlt, 1.14, 1.04) },
    ],
    textures: await sharedTextures(),
    bake: { rays: 24, far: Math.max(.008, Math.min(.055, Number(row.h) * .08)), strength: .19 },
  };
}
