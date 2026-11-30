// Submerged aquatic plants: opaque, gently cupped leaves and fine divided foliage.
// All dimensions are fitted from real geometry; no invisible bounds or ground pads.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, s) => a.map(v => v * s);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
function randomFrom(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let z = s; z = Math.imul(z ^ z >>> 15, z | 1); z ^= z + Math.imul(z ^ z >>> 7, z | 61); return ((z ^ z >>> 14) >>> 0) / 4294967296; };
}

// Tint recipes all start with the shared sage/teal/butter palette. Multipliers
// retain a natural green even under the game's warm light and pale floor.
const SPECIES = [
  { name: '검정말', key: 'hydrilla', type: 'broad', stems: 5, tiers: 6, whorl: 5, len: .205, width: .036, lift: .27, curl: .035, hue: .16, warm: .02, tint: [.67, .96, .57], phase: .1 },
  { name: '붕어마름', key: 'demersum', type: 'fork', stems: 4, tiers: 5, whorl: 5, len: .225, width: .008, lift: .38, forks: 2, hue: .28, warm: .05, tint: [.63, .91, .52], phase: .5 },
  { name: '연한붕어마름', key: 'submersum', type: 'fork', stems: 4, tiers: 4, whorl: 5, len: .238, width: .007, lift: .3, forks: 3, hue: .03, warm: .12, tint: [.81, 1, .55], phase: 1.1 },
  { name: '캐나다검정말', key: 'canadensis', type: 'broad', stems: 5, tiers: 7, whorl: 3, len: .178, width: .043, lift: .16, curl: .07, hue: .12, warm: .09, tint: [.75, .98, .59], phase: 1.6 },
  { name: '누탈검정말', key: 'nuttallii', type: 'broad', stems: 5, tiers: 9, whorl: 3, len: .218, width: .029, lift: .41, curl: -.1, hue: .31, warm: .01, tint: [.65, .94, .59], phase: 2.4 },
  { name: '아나카리스', key: 'egeria', type: 'broad', stems: 5, tiers: 7, whorl: 4, len: .214, width: .035, lift: .24, curl: .045, hue: .08, warm: .04, tint: [.69, 1, .5], phase: 2.9 },
  { name: '물수세미', key: 'spicatum', type: 'feather', stems: 4, tiers: 5, spreadTiers: 4, whorl: 4, pairs: 4, len: .235, width: .012, lift: .17, hue: .08, warm: .13, tint: [.75, .95, .52], phase: .3 },
  { name: '북방물수세미', key: 'sibiricum', type: 'feather', stems: 4, tiers: 5, whorl: 4, pairs: 3, len: .21, width: .011, lift: .34, hue: .34, warm: .02, tint: [.62, .93, .6], phase: 1.3 },
  { name: '층층물수세미', key: 'verticillatum', type: 'feather', stems: 4, tiers: 5, spreadTiers: 4, whorl: 4, pairs: 4, crownPairs: 3, len: .235, width: .012, lift: .27, hue: .08, warm: .16, tint: [.82, .98, .51], phase: 2 },
  { name: '이형물수세미', key: 'heterophyllum', type: 'mixed', stems: 4, tiers: 4, whorl: 4, pairs: 3, len: .24, width: .013, lift: .2, hue: .27, warm: .06, tint: [.67, .93, .52], phase: 2.7 },
  { name: '앵무새깃털수초', key: 'aquaticum', type: 'feather', stems: 4, tiers: 5, spreadTiers: 4, whorl: 4, pairs: 4, len: .2, width: .019, lift: .5, hue: .17, warm: .04, tint: [.78, 1, .67], phase: 3.4 },
  { name: '어항마름', key: 'cabomba', type: 'fan', stems: 4, tiers: 5, whorl: 2, rays: 9, len: .23, width: .0085, lift: .19, hue: .21, warm: .1, tint: [.7, .97, .53], phase: 4.2 },
];

function mesh(material) { return { material, positions: [], normals: [], uvs: [], indices: [] }; }
function point(part, p, uv) { const i = part.positions.length / 3; part.positions.push(...p); part.uvs.push(...uv); return i; }
function face(part, a, b, c, normal) {
  const p = i => part.positions.slice(i * 3, i * 3 + 3);
  if (dot(cross(sub(p(b), p(a)), sub(p(c), p(a))), normal) < 0) part.indices.push(a, c, b);
  else part.indices.push(a, b, c);
}

// Five-point closed lentils on divided leaves, ten-point plump lanceolate blades.
// A real reverse face means every leaf stays opaque and visible from either side.
function blade(part, root, angle, length, width, lift = .2, curl = 0, broad = false) {
  const d = unit([Math.cos(angle), lift, Math.sin(angle)]), side = [Math.sin(angle), 0, -Math.cos(angle)], n = unit(cross(d, side));
  const at = (t, s, z = 0) => add(root, add(mul(d, t * length), add(mul(side, s * width), mul(n, curl * length * t * t + z))));
  const outline = broad ? [[0, 0], [.21, -.68], [.53, -1], [.82, -.57], [1, 0], [.82, .57], [.53, 1], [.21, .68]] : [[0, 0], [.5, -1], [1, 0], [.5, 1]];
  const ring = outline.map(([t, s]) => point(part, at(t, s), [.5 + s * .47, 1 - t]));
  const top = point(part, at(.48, 0, Math.min(width * .15, .004)), [.5, .52]);
  // Fine leaflets need only one ridge; the underside is two actual triangles.
  if (!broad) {
    for (let i = 0; i < ring.length; i++) face(part, top, ring[i], ring[(i + 1) % ring.length], n);
    face(part, ring[0], ring[2], ring[1], mul(n, -1));
    face(part, ring[0], ring[3], ring[2], mul(n, -1));
  } else {
    const bottom = point(part, at(.48, 0, -width * .065), [.5, .52]);
    for (let i = 0; i < ring.length; i++) {
      face(part, top, ring[i], ring[(i + 1) % ring.length], n);
      face(part, bottom, ring[i], ring[(i + 1) % ring.length], mul(n, -1));
    }
  }
}

function tube(part, path, radius, sides = 5) {
  const rings = [];
  for (let j = 0; j < path.length; j++) {
    const t = j / (path.length - 1), tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(tangent, [0, 0, 1])), v = cross(tangent, u), r = radius * (1 - t * .56) * (j % 2 ? 1.13 : 1);
    const ring = [];
    for (let k = 0; k < sides; k++) {
      const a = k / sides * TAU;
      ring.push(point(part, add(path[j], add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))), [k / sides, t]));
    }
    rings.push(ring);
    if (j) for (let k = 0; k < sides; k++) {
      const next = (k + 1) % sides, normal = sub(part.positions.slice(ring[k] * 3, ring[k] * 3 + 3), path[j]);
      face(part, rings[j - 1][k], ring[k], ring[next], normal);
      face(part, rings[j - 1][k], ring[next], rings[j - 1][next], normal);
    }
  }
  for (const j of [0, path.length - 1]) {
    const center = point(part, path[j], [.5, j ? 1 : 0]);
    const n = unit(sub(path[j], path[j ? j - 1 : 1]));
    for (let k = 0; k < sides; k++) face(part, center, rings[j][k], rings[j][(k + 1) % sides], n);
  }
}

// A softly shaded closed triangular section gives each tiny pinna real volume
// in four vertices, leaving enough budget for the species' fine feathery outline.
function pinna(part, root, angle, length, width, lift) {
  const d = unit([Math.cos(angle), lift, Math.sin(angle)]), side = [Math.sin(angle), 0, -Math.cos(angle)], n = unit(cross(d, side));
  const shoulder = add(root, mul(d, length * .43));
  const p = [root, add(root, mul(d, length)), add(shoulder, add(mul(side, width), mul(n, width * .22))), add(shoulder, add(mul(side, -width), mul(n, width * .22)))];
  const ids = p.map((q, i) => point(part, q, i === 0 ? [.5, 1] : i === 1 ? [.5, 0] : [i === 2 ? .03 : .97, .57]));
  const center = mul(p.reduce(add, [0, 0, 0]), .25);
  for (const tri of [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]) {
    const centroid = mul(tri.map(i => p[i]).reduce(add, [0, 0, 0]), 1 / 3);
    face(part, ...tri.map(i => ids[i]), sub(centroid, center));
  }
}
function triangulate(poly) {
  const area = poly.reduce((n, p, i) => n + p[0] * poly[(i + 1) % poly.length][1] - p[1] * poly[(i + 1) % poly.length][0], 0);
  const left = poly.map((_, i) => i), triangles = [], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if (area < 0) left.reverse();
  while (left.length > 3) {
    let clipped = false;
    for (let k = 0; k < left.length; k++) {
      const a = left[(k + left.length - 1) % left.length], b = left[k], c = left[(k + 1) % left.length];
      if (turn(poly[a], poly[b], poly[c]) <= 1e-12) continue;
      const inside = left.some(i => i !== a && i !== b && i !== c && turn(poly[a], poly[b], poly[i]) >= -1e-12 && turn(poly[b], poly[c], poly[i]) >= -1e-12 && turn(poly[c], poly[a], poly[i]) >= -1e-12);
      if (inside) continue;
      triangles.push([a, b, c]); left.splice(k, 1); clipped = true; break;
    }
    if (!clipped) throw new Error('nat019: invalid feather outline');
  }
  triangles.push(left);
  return triangles;
}
function feather(part, root, angle, length, look, lift, rand) {
  const dir = unit([Math.cos(angle), lift, Math.sin(angle)]), side = [Math.sin(angle), 0, -Math.cos(angle)], n = unit(cross(dir, side));
  const edge = [[0, 0]];
  const fullness = clamp(look.width / .012, .92, 1.3);
  for (let j = 0; j < look.pairs; j++) {
    const progress = j / Math.max(1, look.pairs - 1), t = .085 + progress * .68, span = length * (.37 - progress * .18) * fullness * (.96 + rand() * .08);
    edge.push([(t + .01) * length, -.009 * length], [(t + .1) * length, -span], [(t + .125) * length, -span * .965]);
  }
  const contour = [...edge, [length, 0], ...edge.slice(1).reverse().map(([x, y]) => [x, -y])];
  part.normalHints ??= new Map();
  const ids = contour.map(([x, y]) => {
    const q = add(root, add(mul(dir, x), add(mul(side, y), mul(n, .045 * length * (x / length) ** 2))));
    const i = point(part, q, [clamp(.5 + y / length, .02, .98), 1 - x / length]);
    part.normalHints.set(i, unit(add(n, mul(side, -y / length * .45))));
    return i;
  });
  // Both windings are real, opaque faces. Deep geometric notches supply the
  // feathery silhouette; the texture only supplies veins and soft material shade.
  for (const tri of triangulate(contour)) {
    face(part, ...tri.map(i => ids[i]), n);
    face(part, ...tri.map(i => ids[i]), mul(n, -1));
  }
}
function fork(part, root, angle, length, look, lift) {
  blade(part, root, angle, length * .43, look.width * .7, lift);
  const base = add(root, mul(unit([Math.cos(angle), lift, Math.sin(angle)]), length * .38));
  for (let j = 0; j < look.forks; j++) {
    const delta = (j / (look.forks - 1) - .5) * .8;
    blade(part, base, angle + delta, length * .68, look.width, lift + .12 + Math.cos(delta) * .06, .025);
  }
}
function fan(part, root, angle, length, look, lift) {
  const d = unit([Math.cos(angle), lift, Math.sin(angle)]), tip = add(root, mul(d, length * .19));
  blade(part, root, angle, length * .23, .004, lift);
  for (let j = 0; j < look.rays; j++) {
    const delta = (j / (look.rays - 1) - .5) * 1.9;
    pinna(part, tip, angle + delta, length * (.91 - Math.abs(delta) * .13), look.width, lift + .045 * Math.cos(delta));
  }
}

function finish(part) {
  if (!part.positions.length) return;
  part.normals = Array(part.positions.length).fill(0);
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), ps = ids.map(j => part.positions.slice(j * 3, j * 3 + 3));
    const n = cross(sub(ps[1], ps[0]), sub(ps[2], ps[0]));
    for (const j of ids) for (let k = 0; k < 3; k++) part.normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < part.normals.length; i += 3) part.normals.splice(i, 3, ...(part.normalHints?.get(i / 3) || unit(part.normals.slice(i, i + 3))));
  allParts().push(part);
}
function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  const scale = [row.w, row.h, row.d].map((x, k) => x / (max[k] - min[k]));
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
        lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
      }
      const n = unit(p.normals.slice(i, i + 3).map((x, k) => x / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = { min: lo, max: hi };
  }
}

let textureCache;
async function sharedTextures() {
  return textureCache ??= Promise.all([
    texture(128, (u, v) => {
      const edge = Math.abs(u - .5) * 2;
      const midrib = Math.exp(-Math.pow((u - .5) / .018, 2));
      const sideVein = Math.exp(-Math.pow(Math.sin((v * 6.5 + Math.abs(u - .5) * 1.8) * Math.PI) / .16, 2)) * clamp(edge * 3, 0, 1);
      const shade = .9 + .075 * Math.sin(v * Math.PI) - .075 * edge * edge + .065 * midrib - .032 * sideVein;
      return mul(PALETTE.sage, shade);
    }, { quality: 86 }),
    texture(128, (u, v) => {
      const grain = .035 * Math.cos(u * TAU * 5), node = Math.exp(-Math.pow(Math.sin(v * Math.PI * 6) / .15, 2));
      return mul(mix(PALETTE.sage, PALETTE.butter, .12), .79 + grain - .075 * node);
    }, { quality: 84 }),
  ]);
}

export default async function make(row) {
  const speciesName = row.name.split('·')[0].trim();
  const species = SPECIES.find(s => s.name === speciesName);
  if (!species) throw new Error(`nat019: unknown species ${row.name} (${row.short})`);
  const spread = /넓게/.test(row.name), look = { ...species, tiers: spread && species.spreadTiers ? species.spreadTiers : species.tiers };
  const rand = randomFrom(`${look.key}:${row.short}:${spread}`);
  const first = allParts().length, count = look.stems + (spread && !look.fixedStems ? 1 : 0);
  const phase = look.phase + rand() * .5;
  for (let s = 0; s < count; s++) {
    const stem = mesh(2), leaves = mesh(s % 3 === 0 ? 1 : 0);
    const angle = phase + s * 2.399963 + rand() * .24;
    const radius = s === 0 ? .04 : (spread ? .24 : .16) * (.72 + rand() * .35);
    const base = [Math.cos(angle) * radius, 0, Math.sin(angle) * radius * (.83 + rand() * .2)];
    const height = s === 0 ? 1 : .67 + rand() * .27;
    const lean = (spread ? .15 : .085) * (.65 + rand() * .65);
    const sway = (rand() - .5) * .07;
    const at = t => [base[0] + Math.cos(angle) * lean * t * t + Math.sin(t * Math.PI) * sway, height * t, base[2] + Math.sin(angle) * lean * t * t + Math.sin(t * Math.PI * 1.3) * sway * .7];
    const path = Array.from({ length: look.tiers + 5 }, (_, j) => at(j / (look.tiers + 4)));
    tube(stem, path, look.type === 'broad' ? .008 : .0065, /feather|mixed/.test(look.type) ? 4 : 5);
    for (let tier = 0; tier < look.tiers; tier++) {
      const t = .16 + tier * (look.type === 'mixed' ? .51 : .7) / Math.max(1, look.tiers - 1);
      const whorlPhase = phase + s * .87 + tier * (look.type === 'fan' ? 1.35 : .64);
      const envelope = .7 + .3 * Math.sin(Math.PI * (tier + .65) / (look.tiers + .6));
      for (let k = 0; k < look.whorl; k++) {
        const a = whorlPhase + k * TAU / look.whorl + (rand() - .5) * .16;
        const leafNode = at(clamp(t + Math.sin(k * 2.7 + s + look.phase) * .009, .08, .93));
        const len = look.len * envelope * (.88 + rand() * .22), lift = look.lift + (rand() - .5) * .18;
        if (look.type === 'broad') blade(leaves, leafNode, a, len, look.width * (.87 + rand() * .2), lift, look.curl * (.75 + rand() * .5), true);
        else if (look.type === 'fork') fork(leaves, leafNode, a, len, look, lift);
        else if (look.type === 'fan') fan(leaves, leafNode, a, len, look, lift);
        else feather(leaves, leafNode, a, len, tier === look.tiers - 1 && look.crownPairs ? { ...look, pairs: look.crownPairs } : look, lift, rand);
      }
    }
    if (look.type === 'mixed') for (let tier = 0; tier < 2; tier++) {
      const node = at(.79 + tier * .095);
      for (let k = 0; k < 3; k++) blade(leaves, node, phase + k * TAU / 3 + tier * .55, .11 - tier * .02, .026, .48, .04, true);
    }
    // Paired pale-green, folded new growth closes each stem's apex.
    for (const k of [-1, 1]) blade(leaves, at(.955), angle + k * Math.PI * .5, .058, look.type === 'broad' ? look.width * .36 : .007, 2.45, .025, false);
    finish(stem); finish(leaves);
  }
  const made = allParts().slice(first);
  fit(made, row);
  const points = made.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat019: ${row.short} exceeds point budget: ${points}`);
  const palette = mix(mix(PALETTE.sage, PALETTE.teal, look.hue), PALETTE.butter, look.warm);
  const tint = look.tint.map((v, k) => v * palette[k] / PALETTE.sage[k]);
  return {
    materials: [
      { name: `${look.name} mature leaf and midrib`, texture: 0, color: [...tint, 1] },
      { name: `${look.name} fresh leaf variation`, texture: 0, color: [...tint.map((v, k) => v * (k === 1 ? 1.035 : 1.08)), 1] },
      { name: `${look.name} supple nodal stems`, texture: 1, color: [...tint.map((v, k) => v * (k === 0 ? .93 : .85)), 1] },
    ],
    textures: await sharedTextures(),
    bake: { strength: .22, far: Math.min(row.w, row.d, row.h) * .11 },
  };
}
