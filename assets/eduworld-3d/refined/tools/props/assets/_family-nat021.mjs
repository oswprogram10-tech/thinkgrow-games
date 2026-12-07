// Submerged wetland plants: twelve species, each with a compact and a spreading colony.
// Opaque, closed leaf geometry; no billboards, labels, planting mats, or alpha textures.
// All colour recipes grade the shared style palette into natural botanical shades.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const rgba = c => [...c.map(v => v / 255), 1];
function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// Different seeds, foliage grades, phyllotaxy, curvature, and branching per species.
const SPECIES = [
  { name: '편평줄기가래', key: 'potamogeton-zosteriformis', kind: 'ribbon', stems: 5, nodes: 6, whorl: 2, length: .29, width: .022, rise: .17, curl: .027, lean: .13, branch: 1, green: [.43, .72, .32], phase: .38 },
  { name: '빗잎가래', key: 'stuckenia-pectinata', kind: 'needle', stems: 5, nodes: 5, whorl: 3, length: .26, width: .018, rise: .36, curl: .035, lean: .20, branch: 3, green: [.45, .73, .21], phase: 1.12 },
  { name: '큰톱말', key: 'najas-marina', kind: 'toothed', stems: 4, nodes: 4, whorl: 3, length: .235, width: .035, rise: .17, curl: .018, lean: .16, branch: 1, green: [.39, .65, .31], phase: 2.61 },
  { name: '좀나자스', key: 'najas-minor', kind: 'recurved', stems: 6, nodes: 5, whorl: 3, length: .18, width: .024, rise: -.15, curl: .025, lean: .23, branch: 1, green: [.53, .76, .28], phase: .83 },
  { name: '과달루페나자스', key: 'najas-guadalupensis', kind: 'lance', stems: 5, nodes: 6, whorl: 2, length: .23, width: .032, rise: .19, curl: .044, lean: .23, branch: 3, green: [.37, .72, .38], phase: 2.04 },
  { name: '가는잎나자스', key: 'najas-flexilis', kind: 'ribbon', stems: 6, nodes: 5, whorl: 2, length: .29, width: .019, rise: .25, curl: .072, lean: .26, branch: 1, green: [.44, .75, .34], phase: 4.12 },
  { name: '뿔말', key: 'zannichellia-palustris', kind: 'needle', stems: 5, nodes: 6, whorl: 2, length: .29, width: .018, rise: .10, curl: .022, lean: .29, branch: 3, green: [.53, .71, .26], phase: 3.19, fruit: true },
  { name: '줄말', key: 'ruppia-maritima', kind: 'ribbon', stems: 7, nodes: 5, whorl: 2, length: .36, width: .022, rise: .40, curl: .061, lean: .30, branch: 0, green: [.47, .68, .26], phase: 5.12, runner: true, fruit: true },
  { name: '물별이끼', key: 'callitriche-stagnalis', kind: 'oval', stems: 5, nodes: 4, whorl: 2, length: .20, width: .098, rise: .12, curl: .018, lean: .15, branch: 1, green: [.46, .76, .32], phase: 1.69, rosette: true },
  { name: '가을물별이끼형', key: 'callitriche-hermaphroditica', kind: 'lance', stems: 6, nodes: 6, whorl: 2, length: .235, width: .025, rise: .12, curl: .035, lean: .18, branch: 2, green: [.37, .66, .37], phase: 4.86 },
  { name: '물바이올렛', key: 'hottonia-palustris', kind: 'feather', stems: 4, nodes: 4, whorl: 2, length: .255, width: .135, rise: .12, curl: .018, lean: .16, branch: 0, green: [.43, .73, .30], phase: 3.82, flower: 'violet' },
  { name: '매화마름류', key: 'ranunculus-aquatilis', kind: 'divided', stems: 4, nodes: 4, whorl: 2, length: .24, width: .12, rise: .09, curl: .035, lean: .23, branch: 0, green: [.42, .70, .25], phase: 5.64, flower: 'white' },
];

let sharedTextures;
async function surfaceTextures() {
  // Identical texture pixels across the family; material grades carry the species hues.
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - .5) * 48, 2));
      const sideVein = Math.pow(Math.max(0, Math.cos((v * 7 - Math.abs(u - .5) * 2.1) * TAU)), 26);
      const edge = Math.pow(Math.abs(u - .5) * 2, 3);
      const grain = Math.sin(u * 191 + v * 67) * Math.sin(v * 219 - u * 41);
      const k = .92 + midrib * .10 + sideVein * .035 - edge * .065 + grain * .012;
      return PALETTE.sage.map(c => c * k);
    }),
    texture(128, (u, v) => {
      const grain = Math.sin(u * TAU * 12 + Math.sin(v * 22)) * .024;
      const node = Math.pow(Math.max(0, Math.cos(v * TAU * 5)), 30) * .055;
      return PALETTE.sage.map(c => c * (.91 + grain - node));
    }),
    texture(128, (u, v) => {
      const rib = Math.pow(Math.max(0, Math.cos((u - .5) * 21)), 12);
      const fleck = Math.sin(u * 139 + v * 61) * Math.sin(u * 43 - v * 193);
      return PALETTE.ivory.map(c => c * (.95 + .035 * rib + .012 * fleck));
    }),
  ]);
  return sharedTextures;
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}
function mesh(material, vertices, indices, uvs) {
  // Rings run from the lower point along the inside-facing order; turn faces out.
  for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const positions = vertices.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function tube(material, points, radius, endRadius = radius * .48, sides = 5) {
  const P = [], U = [], I = [];
  for (let i = 0; i < points.length; i++) {
    const t = i / (points.length - 1), tangent = unit(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)]));
    const side = unit(cross(tangent, Math.abs(tangent[1]) > .92 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(side, tangent), r = radius * (1 - t) + endRadius * t;
    for (let j = 0; j < sides; j++) {
      const a = j / sides * TAU;
      P.push(add(points[i], add(mul(side, Math.cos(a) * r), mul(up, Math.sin(a) * r))));
      U.push(j / sides, t);
      if (i) {
        const k = i * sides + j, prev = (i - 1) * sides + j, next = i * sides + (j + 1) % sides, pn = (i - 1) * sides + (j + 1) % sides;
        I.push(prev, next, k, prev, pn, next);
      }
    }
  }
  const bottom = P.length; P.push(points[0]); U.push(.5, 0);
  const top = P.length; P.push(points.at(-1)); U.push(.5, 1);
  for (let j = 0; j < sides; j++) {
    I.push(bottom, (j + 1) % sides, j);
    const a = (points.length - 1) * sides;
    I.push(top, a + j, a + (j + 1) % sides);
  }
  return mesh(material, P, I, U);
}

const PROFILES = {
  ribbon: [[.17, .72], [.52, 1], [.82, .58]],
  needle: [[.28, 1], [.72, .54]],
  lance: [[.19, .64], [.48, 1], [.78, .59]],
  recurved: [[.18, .68], [.48, 1], [.80, .53]],
  oval: [[.19, .64], [.45, 1], [.73, .95], [.90, .60]],
  toothed: [[.13, .44], [.24, .92], [.34, .61], [.46, 1], [.57, .65], [.69, .88], [.80, .49]],
  feather: [[.17, .65], [.22, .63], [.29, .05], [.37, 1], [.42, .96], [.49, .05], [.57, .82], [.62, .78], [.69, .05], [.78, .46], [.84, .42]],
  petal: [[.20, .48], [.54, .92], [.83, 1]],
};

// Closed soft leaves: four vertices per cross-section, shared pointed base and tip.
// Actual silhouettes carry all leaf detail, including feather cuts and Najas teeth.
function leaf(material, base, angle, length, width, rise, curl, kind = 'lance', twist = 0) {
  const profile = PROFILES[kind] || PROFILES.lance;
  const forward = [Math.cos(angle), rise, Math.sin(angle)], sideways = [-Math.sin(angle), 0, Math.cos(angle)];
  const at = (t, side, bulge = 0) => add(base, add(mul(forward, t * length), add(mul(sideways, side), [0, Math.sin(t * Math.PI) * curl + bulge + side * twist, 0])));
  const P = [base], U = [.5, 0], I = [];
  const thickness = Math.max(width * .10, .0012);
  for (const [t, shape] of profile) {
    const half = width * .5 * shape, c = at(t, 0);
    P.push(at(t, -half), add(c, [0, thickness, 0]), at(t, half), add(c, [0, -thickness * .48, 0]));
    U.push(.035, t, .5, t, .965, t, .5, t);
  }
  const tip = P.length; P.push(at(1, 0)); U.push(.5, 1);
  for (let j = 0; j < 4; j++) I.push(0, 1 + j, 1 + (j + 1) % 4);
  for (let r = 1; r < profile.length; r++) for (let j = 0; j < 4; j++) {
    const a = 1 + (r - 1) * 4 + j, b = 1 + (r - 1) * 4 + (j + 1) % 4;
    const c = 1 + r * 4 + j, d = 1 + r * 4 + (j + 1) % 4;
    I.push(a, c, b, b, c, d);
  }
  const end = 1 + (profile.length - 1) * 4;
  for (let j = 0; j < 4; j++) I.push(tip, end + (j + 1) % 4, end + j);
  return mesh(material, P, I, U);
}

function bud(material, at, radius, height = radius * 1.7) {
  const P = [add(at, [0, -height / 2, 0])], U = [.5, 0], I = [], sides = 6;
  for (let j = 0; j < sides; j++) {
    const a = j * TAU / sides;
    P.push(add(at, [Math.cos(a) * radius, 0, Math.sin(a) * radius])); U.push(j / sides, .5);
  }
  const top = P.length; P.push(add(at, [0, height / 2, 0])); U.push(.5, 1);
  for (let j = 0; j < sides; j++) I.push(0, 1 + (j + 1) % sides, 1 + j, top, 1 + j, 1 + (j + 1) % sides);
  mesh(material, P, I, U);
}

function flower(at, angle, size, violet) {
  // Five rounded, slightly cupped opaque petals with a warm pollen eye.
  for (let p = 0; p < 5; p++) leaf(4, at, angle + p * TAU / 5, size, size * .77, .10, size * .12, 'petal', .12);
  bud(5, add(at, [0, size * .08, 0]), size * .24, size * .17);
  if (violet) bud(4, add(at, [size * .30, -size * .48, size * .10]), size * .17, size * .54);
}

function dividedLeaf(material, base, angle, length, width, rise, curl) {
  // Five visibly divided thread-leaf fingers: a full submerged buttercup fan.
  for (let f = -2; f <= 2; f++) {
    const a = angle + f * .32, l = length * (1 - Math.abs(f) * .09);
    leaf(material, base, a, l, width * .17, rise + (f ? -.07 : .04), curl, 'needle');
  }
}

function fitToCatalog(parts, row) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.box.min[k]); hi[k] = Math.max(hi[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((s, k) => s / (hi[k] - lo[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - lo[k]) * scale[k] - (k === 1 ? 0 : [row.w, row.h, row.d][k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.startsWith(s.name));
  if (!species) throw new Error(`nat021: unknown species ${row.name}`);
  const wide = row.name.includes('넓게'), s = species;
  const rng = random(hash(`${s.key}:${wide ? 'spreading' : 'compact'}:${row.short}`));
  const firstPart = allParts().length, count = s.stems + (wide ? 1 : 0);
  const shoots = [], bases = [];
  const foliage = (at, angle, length, width, rise, curl, young = false) => {
    const material = young ? 1 : 0;
    if (s.kind === 'divided') dividedLeaf(material, at, angle, length, width, rise, curl);
    else leaf(material, at, angle, length, width, rise, curl, s.kind, (rng() - .5) * .6);
  };
  for (let i = 0; i < count; i++) {
    const a = s.phase + i * 2.399963 + (rng() - .5) * .40;
    const r = i === 0 ? .045 : (.14 + rng() * .14) * (wide ? 1.30 : 1);
    const base = [Math.cos(a) * r, .007, Math.sin(a) * r * (s.runner ? .45 : .89)];
    bases.push(base);
    const height = (i === 0 ? .95 : .64 + rng() * .26) * (s.flower ? .83 : 1);
    const lean = s.lean * (.6 + rng() * .8), phase = a + (rng() - .5) * 1.2;
    const path = t => add(base, [Math.cos(phase) * lean * (t * t + .2 * Math.sin(t * Math.PI)), height * t, Math.sin(phase) * lean * t * t]);
    const stalk = [0, .27, .53, .78, 1].map(path);
    tube(2, stalk, s.kind === 'toothed' ? .0053 : .0038, .0018);
    shoots.push({ path, height, a, index: i });
    if (s.runner && i) tube(3, [bases[i - 1], mix(bases[i - 1], base, .5), base], .0033, .0033);
  }
  // A few unequal lateral shoots, rooted on their parent rather than floating.
  for (let i = 0; i < s.branch; i++) {
    const parent = shoots[(i * 2 + 1) % count], join = .24 + .13 * rng(), start = parent.path(join);
    const a = parent.a + (i % 2 ? -1.2 : 1.1), height = parent.height * (.39 + rng() * .13);
    const path = t => add(start, [Math.cos(a) * .17 * t, height * t, Math.sin(a) * .17 * t]);
    tube(2, [0, .35, .7, 1].map(path), .0028, .0011);
    shoots.push({ path, height, a, index: count + i, branch: true });
  }
  for (const shoot of shoots) {
    const nodes = shoot.branch ? 3 : s.nodes;
    for (let j = 0; j < nodes; j++) {
      const t = .16 + j / Math.max(nodes - 1, 1) * (s.rosette ? .62 : .73);
      const at = shoot.path(t), taper = .66 + .34 * Math.sin(t * Math.PI);
      const phase = shoot.a + j * (s.whorl === 3 ? .72 : 1.47) + rng() * .20;
      for (let k = 0; k < s.whorl; k++) {
        const a = phase + k * TAU / s.whorl;
        const l = s.length * taper * (.80 + rng() * .31) * (shoot.branch ? .70 : 1);
        const w = s.width * (.85 + rng() * .26) * (shoot.branch ? .80 : 1);
        foliage(at, a, l, w, s.rise + (rng() - .5) * .18, s.curl, j === nodes - 1 || (shoot.index + j + k) % 7 === 0);
      }
      if (s.fruit && !shoot.branch && j === 1 && shoot.index % 2 === 0) {
        const fruitAt = add(at, [Math.cos(phase) * .026, .012, Math.sin(phase) * .026]);
        tube(2, [at, fruitAt], .0018, .0012, 4);
        bud(3, fruitAt, .007, .013);
      }
    }
    if (s.rosette && !shoot.branch) for (let k = 0; k < 4; k++) {
      leaf(1, shoot.path(.93), shoot.a + k * TAU / 4, .12 + rng() * .025, .070, .04, .015, 'oval');
    }
    if (s.flower && !shoot.branch && shoot.index < 3) {
      const from = shoot.path(.92), top = add(shoot.path(1), [0, .13 + rng() * .045, 0]);
      tube(2, [from, mix(from, top, .55), top], .0027, .0014);
      flower(top, shoot.a, s.flower === 'violet' ? .052 : .058, s.flower === 'violet');
    }
    // Small folded tips make the top finish naturally rather than end as a cut stick.
    if (!s.flower && !s.rosette) leaf(1, shoot.path(.96), shoot.a + .8, s.length * .40, s.width * .56, .84, .01, s.kind === 'toothed' ? 'lance' : 'needle');
  }

  const parts = allParts().slice(firstPart);
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat021: ${row.name} has ${points} points (limit 2500)`);
  fitToCatalog(parts, row);

  const leafColor = s.green;
  const youngColor = leafColor.map((c, k) => Math.min(1, c * (k === 1 ? 1.075 : 1.12)));
  const stemColor = leafColor.map((c, k) => c * (k === 1 ? .85 : .88));
  const petal = s.flower === 'violet' ? mix(PALETTE.lilac, PALETTE.ivory, .72) : PALETTE.ivory;
  return {
    materials: [
      { name: `${s.key}: mature veined leaves`, texture: 0, color: [...leafColor, 1] },
      { name: `${s.key}: fresh leaf tips`, texture: 0, color: [...youngColor, 1] },
      { name: 'Soft green jointed stems', texture: 1, color: [...stemColor, 1] },
      { name: 'Olive seed cases and living runners', color: rgba(mix(PALETTE.brass, PALETTE.sage, .64).map((c, k) => c * [.53, .63, .32][k])) },
      { name: s.flower === 'violet' ? 'Creamy lilac water-violet petals' : 'Ivory water-buttercup petals', texture: 2, color: [...petal.map((c, k) => c / PALETTE.ivory[k]), 1] },
      { name: 'Warm butter-yellow pollen eye', color: rgba(PALETTE.butter.map((c, k) => c * [1, .83, .35][k])) },
    ],
    textures: await surfaceTextures(),
    bake: { rays: 24, far: Math.min(.075, row.h * .16), strength: .24 },
  };
}
