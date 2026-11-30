// Twelve perennial species, each with its own seeded architecture and two catalog habits.
// Solid, closed leaves and flowers: no alpha cards, ground mats, or invisible size markers.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const radial = (a, r, y = 0) => [Math.sin(a) * r, y, Math.cos(a) * r];
const at = (a, b, t) => mix(a, b, t);
const rgb = c => [...c.map(v => {
  const s = Math.max(0, Math.min(255, v)) / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];

// Natural pigments derived only from the house palette; modestly increase chroma
// so foliage and flowers keep their identity under the game's pale room lighting.
function pigment(c, saturation = 1.5, shade = 1) {
  const grey = c.reduce((s, v) => s + v, 0) / 3;
  return c.map(v => Math.max(0, Math.min(255, (grey + (v - grey) * saturation) * shade)));
}
function seeded(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}
function mesh(material, points, faces, uvs) {
  const normals = points.map(() => [0, 0, 0]);
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3), n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    for (const j of [a, b, c]) normals[j] = add(normals[j], n);
  }
  const positions = points.flat();
  allParts().push({ material, positions, normals: normals.flatMap(unit), uvs: uvs.flat(), indices: faces, box: bounds(positions) });
}
function orient(points, faces, centre) {
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3), n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    if (dot(n, sub(mul(add(add(points[a], points[b]), points[c]), 1 / 3), centre)) < 0) [faces[i + 1], faces[i + 2]] = [faces[i + 2], faces[i + 1]];
  }
  return faces;
}
function frame(n) {
  n = unit(n);
  const u = unit(cross(Math.abs(n[2]) < .9 ? [0, 0, 1] : [0, 1, 0], n));
  return { n, u, v: cross(n, u) };
}
function local(c, f, x, y, z) { return add(c, add(mul(f.u, x), add(mul(f.v, y), mul(f.n, z)))); }

// A closed low-segment rounded body (buds, flower eyes, anthers and florets).
function bead(material, c, radii, seg = 6, rings = 2, normal = [0, 1, 0]) {
  const f = frame(normal), p = [local(c, f, 0, 0, -radii[2])], uv = [[.5, 1]], ix = [];
  for (let j = 1; j <= rings; j++) {
    const t = Math.PI * j / (rings + 1);
    for (let i = 0; i < seg; i++) {
      const a = TAU * i / seg;
      p.push(local(c, f, Math.cos(a) * Math.sin(t) * radii[0], Math.sin(a) * Math.sin(t) * radii[1], -Math.cos(t) * radii[2]));
      uv.push([i / seg, j / (rings + 1)]);
    }
  }
  const top = p.length; p.push(local(c, f, 0, 0, radii[2])); uv.push([.5, 0]);
  for (let i = 0; i < seg; i++) {
    const k = (i + 1) % seg; ix.push(0, i + 1, k + 1);
    for (let j = 0; j < rings - 1; j++) {
      const a = 1 + j * seg + i, b = 1 + j * seg + k;
      ix.push(a, a + seg, b + seg, a, b + seg, b);
    }
    ix.push(top, 1 + (rings - 1) * seg + k, 1 + (rings - 1) * seg + i);
  }
  mesh(material, p, orient(p, ix, c), uv);
}
function stem(a, b, radius = .009, material = 0, bend = .018) {
  const axis = unit(sub(b, a)), f = frame(axis), p = [], uv = [], ix = [], seg = 5;
  const mid = add(at(a, b, .52), [bend, 0, -bend * .5]);
  const centres = bend === 0 ? [a, b] : [a, mid, b], last = centres.length - 1;
  for (const [j, c] of centres.entries()) for (let i = 0; i < seg; i++) {
    const angle = i * TAU / seg, r = radius * (1 - j / last * .32);
    p.push(add(c, add(mul(f.u, Math.cos(angle) * r), mul(f.v, Math.sin(angle) * r)))); uv.push([i / seg, j / last]);
  }
  for (let j = 0; j < last; j++) for (let i = 0; i < seg; i++) {
    const a = j * seg + i, b = j * seg + (i + 1) % seg;
    ix.push(a, b, b + seg, a, b + seg, a + seg);
  }
  const bottom = p.length; p.push(a, b); uv.push([.5, .5], [.5, .5]);
  for (let i = 0; i < seg; i++) ix.push(bottom, (i + 1) % seg, i, bottom + 1, last * seg + i, last * seg + (i + 1) % seg);
  mesh(material, p, orient(p, ix, mid), uv);
}

// A folded, tapering solid blade with an arched midrib, not a rectangular card.
function blade(material, root, angle, length, width, rise, droop = .08, kind = 'lance') {
  const forward = radial(angle, 1), side = radial(angle + Math.PI / 2, 1);
  const ts = [0, .25, .58, .84, 1], p = [], uv = [], rows = [], ix = [];
  const profile = kind === 'strap' ? [0, .76, 1, .66, 0] : [0, .86, 1, .48, 0];
  for (let face = 0; face < 2; face++) {
    const rr = [];
    for (let j = 0; j < ts.length; j++) {
      const t = ts[j], row = [], xs = j === 0 || j === ts.length - 1 ? [0] : [-1, 0, 1];
      for (const s of xs) {
        const lift = rise * t - droop * t * t + Math.sin(t * Math.PI) * width * (face === 0 ? .15 + .12 * (1 - Math.abs(s)) : -.045);
        row.push(p.length); p.push(add(root, add(mul(forward, length * t), add(mul(side, s * width * .5 * profile[j]), [0, lift, 0])))); uv.push([s * .48 + .5, 1 - t]);
      }
      rr.push(row);
    }
    rows.push(rr);
    for (let j = 0; j < rr.length - 1; j++) {
      const a = rr[j], b = rr[j + 1], tris = [];
      if (a.length === 1) tris.push(a[0], b[0], b[1], a[0], b[1], b[2]);
      else if (b.length === 1) tris.push(a[0], b[0], a[1], a[1], b[0], a[2]);
      else tris.push(a[0], b[0], b[1], a[0], b[1], a[1], a[1], b[1], b[2], a[1], b[2], a[2]);
      for (let k = 0; k < tris.length; k += 3) {
        const [a, b, c] = tris.slice(k, k + 3), n = cross(sub(p[b], p[a]), sub(p[c], p[a]));
        ix.push(...((n[1] > 0) === (face === 0) ? [a, b, c] : [a, c, b]));
      }
    }
  }
  for (let j = 0; j < ts.length - 1; j++) for (const side of [0, 1]) {
    const aa = rows[0][j], bb = rows[0][j + 1], cc = rows[1][j], dd = rows[1][j + 1];
    const a = aa[side ? aa.length - 1 : 0], b = bb[side ? bb.length - 1 : 0], c = cc[side ? cc.length - 1 : 0], d = dd[side ? dd.length - 1 : 0];
    ix.push(...(side ? [a, b, d, a, d, c] : [a, d, b, a, c, d]));
  }
  mesh(material, p, ix, uv);
}

// Domed outline leaves: softly lobed hibiscus/anemone, kidney ligularia,
// and the thick, round, slightly crimped winter foliage of bergenia.
function broad(material, root, angle, length, width, rise, shape = 'oval') {
  const fwd = radial(angle, 1), side = radial(angle + Math.PI / 2, 1), p = [], uv = [], ix = [], count = shape === 'palmate' ? 20 : 16;
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count, t = (1 - Math.cos(a)) / 2;
    let x = Math.sin(a) * width / 2, z = t * length;
    if (shape === 'kidney' || shape === 'heart') {
      x *= .98 + .22 * Math.cos(a);
      z += .24 * length * Math.pow(Math.max(0, Math.cos(a)), 12) - .07 * length * Math.max(0, Math.cos(a)) * Math.sin(a) ** 2;
    } else if (shape === 'lobed' || shape === 'palmate') {
      const lobes = shape === 'palmate' ? 5 : 3, depth = shape === 'palmate' ? .32 : .22, factor = 1 - depth + depth * Math.cos(a * lobes);
      x *= factor; z = length * .46 + (z - length * .46) * factor;
    }
    const y = rise * t + .022 * Math.sin(a) ** 2;
    p.push(add(root, add(mul(side, x), add(mul(fwd, z), [0, y, 0])))); uv.push([.5 + x / width * .92, 1 - t * .95]);
  }
  const c = add(root, add(mul(fwd, length * .46), [0, rise * .46 + width * .07, 0]));
  p.push(c, add(c, [0, -width * .11, 0])); uv.push([.5, .54], [.5, .54]);
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const n = cross(sub(p[i], p[count]), sub(p[j], p[count]));
    ix.push(...(n[1] > 0 ? [count, i, j, count + 1, j, i] : [count, j, i, count + 1, i, j]));
  }
  mesh(material, p, ix, uv);
}
function petal(material, c, normal, radius, width, angle, cup = .15, pointed = false) {
  const f = frame(normal), p = [], uv = [], ix = [], count = 10;
  const position = (r, s, height) => local(c, f, Math.cos(angle) * r - Math.sin(angle) * s, Math.sin(angle) * r + Math.cos(angle) * s, height);
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count, t = .52 - .48 * Math.cos(a), w = Math.sin(a) * width * .5 * (pointed ? 1.25 - t * .65 : 1);
    p.push(position(radius * t, w, radius * cup * t * t)); uv.push([.5 + w / width * .9, 1 - t]);
  }
  p.push(position(radius * .52, 0, radius * (cup * .28 + .022))); uv.push([.5, .5]);
  // Separate coincident rims keep front and back normals smooth independently.
  // They enclose a thin lens instead of producing a swollen, dark-edged cushion.
  for (let i = 0; i < count; i++) { p.push([...p[i]]); uv.push([...uv[i]]); }
  const back = p.length; p.push(position(radius * .52, 0, radius * (cup * .28 - .012))); uv.push([.5, .5]);
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count, facing = dot(cross(sub(p[i], p[count]), sub(p[j], p[count])), normal) > 0;
    const a = count + 1 + i, b = count + 1 + j;
    ix.push(...(facing ? [count, i, j, back, b, a] : [count, j, i, back, a, b]));
  }
  mesh(material, p, ix, uv);
}
function rosette(material, c, normal, radius, lobes = 5, cup = .1, rotate = 0) {
  const f = frame(normal), p = [], uv = [], ix = [], count = lobes * 4;
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count + rotate, r = radius * ([.55, .92, 1, .92][i % 4]);
    p.push(local(c, f, Math.cos(a) * r, Math.sin(a) * r, radius * cup * (r / radius) ** 2));
    uv.push([.5 + Math.cos(a) * r / radius * .47, .5 + Math.sin(a) * r / radius * .47]);
  }
  p.push(add(c, mul(f.n, radius * .075)), add(c, mul(f.n, -radius * .07))); uv.push([.5, .5], [.5, .5]);
  for (let i = 0; i < count; i++) ix.push(count, i, (i + 1) % count, count + 1, (i + 1) % count, i);
  mesh(material, p, orient(p, ix, c), uv);
}
function flower(c, normal, radius, petals, type, rotation = 0) {
  const cup = type === 'bell' ? .44 : type === 'globe' ? .64 : type === 'hibiscus' ? .2 : .12;
  const layers = type === 'globe' ? 2 : 1;
  for (let layer = 0; layer < layers; layer++) for (let i = 0; i < petals; i++) {
    const r = radius * (layer ? .7 : 1), mat = type === 'spotted' ? 7 : (i % 4 === 0 ? 4 : 3);
    petal(mat, add(c, mul(normal, layer * radius * .16)), normal, r, r * (type === 'spotted' ? .44 : type === 'daisy' ? .36 : type === 'bell' ? .85 : type === 'three' ? 1.15 : .95), rotation + TAU * (i + layer * .5) / petals, cup, type === 'spotted' || type === 'bell');
  }
  if (type === 'hibiscus') {
    bead(6, add(c, mul(normal, .008)), [radius * .25, radius * .25, radius * .04], 8, 2, normal);
    const tip = add(c, mul(normal, radius * .7));
    stem(c, tip, radius * .042, 5, 0);
    bead(5, tip, [radius * .095, radius * .095, radius * .075], 6, 2, normal);
  } else {
    bead(5, add(c, mul(normal, radius * .07)), [radius * .18, radius * .18, radius * .12], 8, 2, normal);
    if (type === 'anemone' || type === 'globe' || type === 'three' || type === 'spotted') {
      const f = frame(normal), count = type === 'spotted' ? 3 : 5;
      for (let i = 0; i < count; i++) {
        const a = TAU * i / count, end = local(c, f, Math.cos(a) * radius * .16, Math.sin(a) * radius * .16, radius * (type === 'globe' ? .49 : .24));
        stem(add(c, mul(normal, radius * .06)), end, radius * .012, type === 'spotted' ? 6 : 5, 0);
        bead(type === 'spotted' ? 6 : 5, end, [radius * .035, radius * .035, radius * .04], 5, 1, normal);
      }
    }
  }
  bead(0, sub(c, mul(normal, radius * .075)), [radius * .17, radius * .17, radius * .1], 5, 1, normal);
}

const SPECIES = [
  { key: 'liatris', match: '리아트리스', green: .16, shade: .82, hue: 'purple' },
  { key: 'platycodon', match: '도라지', green: .12, shade: .83, hue: 'blue' },
  { key: 'hibiscus', match: '미국부용', green: .06, shade: .79, hue: 'pink' },
  { key: 'anemone', match: '가을바람꽃', green: .24, shade: .83, hue: 'palePink' },
  { key: 'tradescantia', match: '자주달개비', green: .4, shade: .8, hue: 'violetBlue' },
  { key: 'baptisia', match: '인디고', green: .45, shade: .82, hue: 'indigo' },
  { key: 'asclepias', match: '나비꽃', green: .05, shade: .8, hue: 'orange' },
  { key: 'eupatorium', match: '자주등골나물', green: .21, shade: .75, hue: 'rose' },
  { key: 'ligularia', match: '리구라리아', green: .12, shade: .72, hue: 'gold' },
  { key: 'tricyrtis', match: '트리키르티스', green: .1, shade: .79, hue: 'lilac' },
  { key: 'trollius', match: '트롤리우스', green: .18, shade: .8, hue: 'gold' },
  { key: 'bergenia', match: '베르게니아', green: .28, shade: .73, hue: 'pink' },
];
const FLOWERS = {
  purple: pigment(mix(PALETTE.lilac, PALETTE.blush, .13), 2.15, .87),
  blue: pigment(mix(PALETTE.lilac, PALETTE.sky, .18), 2.5, .96),
  violetBlue: pigment(mix(PALETTE.lilac, PALETTE.navy, .16), 2.5, .94),
  pink: pigment(mix(PALETTE.blush, PALETTE.lilac, .12), 1.9, 1.02),
  palePink: pigment(mix(mix(PALETTE.blush, PALETTE.lilac, .2), PALETTE.ivory, .48), 1.4, 1.05),
  indigo: pigment(mix(PALETTE.lilac, PALETTE.sky, .7), 2.4, .96),
  orange: pigment(mix(PALETTE.peach, PALETTE.brass, .16), 3, .96),
  rose: pigment(mix(PALETTE.blush, PALETTE.lilac, .36), 1.8, .88),
  gold: pigment(PALETTE.butter, 1.85, .98),
  lilac: pigment(PALETTE.lilac, 1.8, .95),
};

// All models share the same three opaque 128px texture recipes (no species atlases).
let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .015) ** 2)), branch = Math.exp(-((Math.sin((v + Math.abs(u - .5) * .7) * 34) / .12) ** 2));
      const k = .91 + .065 * Math.sin(Math.PI * u) - .045 * branch + .035 * midrib + .008 * Math.sin(u * 180 + v * 94);
      return mul(PALETTE.white, k);
    }),
    texture(128, (u, v) => {
      const lines = Math.sin((u - .5) * 44 / (.8 + v * .2)) ** 12;
      return mul(PALETTE.white, .9 + v * .075 - lines * .025);
    }),
    texture(128, (u, v) => {
      const x = u * 8, y = v * 9, row = Math.floor(y), dx = (x + (row % 2) * .47) % 1 - .5, dy = y % 1 - .5;
      const spot = Math.exp(-(dx * dx / .022 + dy * dy / .012));
      return mix(mul(PALETTE.white, .98), pigment(mix(PALETTE.navy, PALETTE.blush, .3), 1.5, .68), spot * .92);
    }),
  ]);
  return sharedTextures;
}

function fit(row, start) {
  const parts = allParts().slice(start), b = parts.map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...b.map(v => v.min[k]))), max = [0, 1, 2].map(k => Math.max(...b.map(v => v.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - centre[k]) * scale[k];
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((s, p) => s + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds family budget`);
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.name.includes(s.match));
  if (!spec) throw new Error(`Unknown perennial: ${row.name}`);
  const wide = row.name.includes('비대칭'), random = seeded(`${spec.key}:${wide ? 'spread' : 'upright'}:${row.short}`);
  const rand = (lo, hi) => lo + (hi - lo) * random(), phase = random() * TAU;
  const start = allParts().length, key = spec.key;
  const green = pigment(mix(PALETTE.sage, PALETTE.teal, spec.green), 2.05, spec.shade), bloom = FLOWERS[spec.hue];
  const materials = [
    { name: `${key} supple green stems`, color: rgb(mul(green, .85)) },
    { name: `${key} veined mature leaves`, color: rgb(green), texture: 0 },
    { name: `${key} young leaf variation`, color: rgb(mix(green, pigment(PALETTE.sage, 1.8), .18)), texture: 0 },
    { name: `${key} soft petals`, color: rgb(bloom), texture: 1 },
    { name: `${key} petal highlights`, color: rgb(mix(bloom, FLOWERS[spec.hue === 'gold' || spec.hue === 'orange' ? 'gold' : 'palePink'], .16)), texture: 1 },
    { name: 'warm pollen', color: rgb(pigment(PALETTE.butter, 2.5, .86)), texture: 1 },
    { name: 'wine coloured flower throat', color: rgb(pigment(mix(PALETTE.blush, PALETTE.navy, .5), 1.8, .54)) },
    { name: 'toad lily speckled tepals', color: rgb(mix(FLOWERS.lilac, PALETTE.cream, .14)), texture: 2 },
  ];
  const normal = i => unit([Math.sin(phase + i * 2.1) * .32, .78 + .1 * Math.cos(i), .55 + Math.cos(phase + i) * .2]);
  function layout(count, spread = .27, low = .74) {
    return Array.from({ length: count + (wide ? 1 : 0) }, (_, i) => {
      const angle = phase + i * 2.399963 + rand(-.24, .24), radius = spread * (i === 0 ? .12 : rand(.64, 1.1)) * (wide ? 1.14 : 1);
      const end = radial(angle, radius, i === 0 ? .94 : rand(low, .93)), base = radial(angle + .5, rand(.018, .075), 0);
      if (wide && i === count) { end[0] += .13; end[1] *= .82; }
      // Broad blooms need a loose triangle instead of hiding behind one another.
      if (key === 'hibiscus' || key === 'platycodon') {
        const heads = [[-.27, .8, .12], [.26, .77, .08], [.015, .97, -.14], [.38, .67, -.16]];
        const h = heads[i];
        end[0] = h[0] + rand(-.025, .025); end[1] = h[1] + rand(-.015, .015); end[2] = h[2] + rand(-.025, .025);
      }
      stem(base, end, key === 'hibiscus' ? .012 : .009, 0, rand(-.025, .025));
      return { end, base, angle };
    });
  }
  function stemLeaves(stalks, kind = 'lance', tiers = 3, length = .23, width = .09) {
    for (const [i, s] of stalks.entries()) for (let j = 0; j < tiers; j++) {
      const t = .17 + j * .17, root = at(s.base, s.end, t), angle = s.angle + j * 2.35 + (i % 2) * .8;
      for (const side of [0, 1]) {
        const a = angle + side * Math.PI, len = length * rand(.83, 1.16), mat = (i + j + side) % 4 ? 1 : 2;
        if (kind === 'lance' || kind === 'strap') blade(mat, root, a, len, width, .09, .045, kind);
        else broad(mat, root, a, len, width, .09, kind);
      }
    }
  }
  function cluster(c, radius, count, style, n = [0, 1, .22]) {
    const f = frame(n);
    for (let j = 0; j < count; j++) {
      const a = phase + j * 2.399963, r = j ? radius * Math.sqrt(j / (count - 1)) : 0;
      const q = local(c, f, Math.sin(a) * r, Math.cos(a) * r, radius * (.3 - (r / radius) ** 2 * .2));
      stem(sub(c, mul(f.n, .055)), q, .0035, 0, 0);
      if (style === 'frothy') {
        bead(j % 3 ? 3 : 4, q, [.036, .036, .017], 7, 2, n);
        rosette(4, add(q, mul(f.n, .015)), n, .05, 5, .2, a);
      } else {
        rosette(j % 3 ? 3 : 4, q, n, style === 'orange' ? .044 : .057, 5, .22, a);
        bead(5, add(q, mul(f.n, .009)), [.009, .009, .008], 5, 1, n);
      }
    }
  }

  if (key === 'liatris') {
    const stalks = layout(5, .24, .68);
    for (let i = 0; i < (wide ? 17 : 14); i++) {
      const a = phase + i * 2.399963, len = rand(.34, .55);
      blade(i % 4 ? 1 : 2, radial(a, .035, .025), a, len, rand(.025, .047), rand(.46, .76), rand(.12, .23), 'strap');
    }
    for (const [i, s] of stalks.entries()) {
      const lo = sub(s.end, [0, rand(.28, .36), 0]);
      for (let j = 0; j < 5; j++) {
        const t = .08 + j * .215, a = phase + j * 2.4 + i, size = .045 * (1 - j * .075);
        for (let k = 0; k < 2; k++) {
          const angle = a + k * Math.PI, c = add(at(lo, s.end, t + k * .025), radial(angle, .021));
          rosette((i + j + k) % 3 ? 3 : 4, c, radial(angle, .8, .6), size, 5, .12, j + k);
        }
      }
      for (let j = 0; j < 2; j++) blade(1, at(s.base, s.end, .3 + j * .16), s.angle + j * 2.1, .14, .024, .12, .04);
    }
  } else if (key === 'platycodon') {
    const stalks = layout(3, .25, .73); stemLeaves(stalks, 'lance', 3, .21, .075);
    for (const [i, s] of stalks.entries()) {
      flower(s.end, normal(i), .17, 5, 'bell', phase + i);
      if (i === 0 || (wide && i === 2)) {
        const bud = add(at(s.base, s.end, .76), radial(s.angle + 1.1, .12, .1));
        stem(at(s.base, s.end, .69), bud, .006, 0, .01);
        bead(4, bud, [.047, .047, .072], 5, 3, unit([.2, 1, .1]));
      }
    }
  } else if (key === 'hibiscus') {
    const stalks = layout(3, .31, .7); stemLeaves(stalks, 'lobed', 3, .23, .2);
    for (const [i, s] of stalks.entries()) flower(s.end, normal(i), .24 * rand(.91, 1.07), 5, 'hibiscus', phase + i * .8);
    const bud = add(at(stalks[0].base, stalks[0].end, .65), [.13, .1, -.06]);
    stem(at(stalks[0].base, stalks[0].end, .54), bud, .008);
    bead(0, bud, [.033, .033, .06], 6, 2); bead(3, add(bud, [0, .045, 0]), [.026, .026, .04], 6, 2);
  } else if (key === 'anemone') {
    const stalks = layout(3, .27, .76);
    for (let i = 0; i < 9; i++) broad(i % 3 ? 1 : 2, radial(phase + i, .04, .035 + (i % 3) * .08), phase + i * 2.4, rand(.25, .37), .22, .1, 'lobed');
    for (const [i, s] of stalks.entries()) {
      broad(1, at(s.base, s.end, .46), s.angle, .16, .16, .04, 'lobed');
      flower(s.end, normal(i), .17, 5, 'anemone', phase + i);
    }
    const tip = add(stalks[1].end, [.12, -.07, -.06]); stem(at(stalks[1].base, stalks[1].end, .65), tip, .005); bead(0, tip, [.027, .027, .036], 6, 2);
  } else if (key === 'tradescantia') {
    const stalks = layout(3, .24, .75);
    for (let i = 0; i < (wide ? 18 : 15); i++) {
      const a = phase + i * 2.399963;
      blade(i % 4 ? 1 : 2, radial(a, .04, .015), a, rand(.32, .6), rand(.03, .055), rand(.7, 1), rand(.1, .28), 'strap');
    }
    for (const [i, s] of stalks.entries()) {
      flower(s.end, normal(i), .125, 3, 'three', phase + i);
      bead(3, add(s.end, radial(s.angle, .065, -.06)), [.031, .028, .036], 6, 2);
    }
  } else if (key === 'baptisia') {
    const stalks = layout(4, .24, .77);
    for (let i = 0; i < 3; i++) {
      const a = phase + i * TAU / 3, joint = radial(a, .075, .06);
      stem([0, 0, 0], joint, .006, 0, 0);
      for (let k = 0; k < 3; k++) blade((i + k) % 3 ? 1 : 2, joint, a + (k - 1) * .83, .2, .105, .06, .025);
    }
    for (const [i, s] of stalks.entries()) {
      for (let j = 0; j < 2; j++) {
        const root = at(s.base, s.end, .1 + j * .17), a = phase + i * 2.1 + j * 1.7, joint = add(root, radial(a, .12, .025));
        stem(root, joint, .004, 0, 0);
        for (let k = 0; k < 3; k++) blade((i + j + k) % 4 ? 1 : 2, joint, a + (k - 1) * .83, .18, .095, .05, .025);
      }
      for (let j = 0; j < 5; j++) {
        const t = .61 + j * .087, angle = phase + j * 2.6 + i, r = .055 * (1 - j * .055), c = add(at(s.base, s.end, t), radial(angle, r));
        const n = radial(angle, .85, .4), size = .048 * (1 - j * .045);
        stem(at(s.base, s.end, t - .02), c, .003, 0, 0);
        petal(j % 3 ? 3 : 4, c, n, size * 1.65, size * 1.6, .9, .22);
        bead(3, add(c, mul(unit(n), size * .2)), [size * .4, size * .27, size * .35], 6, 2, n);
      }
      bead(2, add(s.end, [0, .018, 0]), [.012, .012, .028], 5, 2);
    }
  } else if (key === 'asclepias') {
    const stalks = layout(3, .25, .73); stemLeaves(stalks, 'lance', 3, .24, .075);
    for (const [i, s] of stalks.entries()) cluster(s.end, .135, 7, 'orange', unit([.15 * Math.sin(i), 1, .25]));
  } else if (key === 'eupatorium') {
    const stalks = layout(3, .28, .76);
    for (const [i, s] of stalks.entries()) {
      for (let j = 0; j < 2; j++) for (let k = 0; k < 4; k++) blade((i + j + k) % 5 ? 1 : 2, at(s.base, s.end, .2 + j * .22), phase + i + j * .65 + k * Math.PI / 2, .29 * rand(.85, 1.12), .115, .11, .06);
      cluster(s.end, .15, 7, 'frothy', unit([Math.sin(i) * .12, 1, .2]));
    }
  } else if (key === 'ligularia') {
    for (let i = 0; i < (wide ? 9 : 7); i++) {
      const a = phase + i * 2.399963, root = radial(a, .08, .1 + (i % 3) * .045);
      stem([0, 0, 0], root, .009, 0, .01);
      broad(i % 3 ? 1 : 2, root, a, rand(.3, .41), rand(.28, .37), .04 + (i % 2) * .08, 'kidney');
    }
    const stalks = layout(3, .26, .76);
    for (const [i, s] of stalks.entries()) flower(s.end, normal(i), .145, 9, 'daisy', phase + i);
  } else if (key === 'tricyrtis') {
    const stalks = layout(3, .25, .74); stemLeaves(stalks, 'lance', 3, .25, .125);
    for (const [i, s] of stalks.entries()) {
      flower(s.end, normal(i), .16, 6, 'spotted', phase + i * .8);
      if (i < 2) {
        const end = add(at(s.base, s.end, .77), radial(s.angle + 1.2, .16, .08));
        stem(at(s.base, s.end, .65), end, .005, 0, .012); flower(end, normal(i + 2), .125, 6, 'spotted', phase + i);
      }
    }
  } else if (key === 'trollius') {
    const stalks = layout(3, .25, .75); stemLeaves(stalks, 'palmate', 2, .26, .24);
    for (const [i, s] of stalks.entries()) flower(s.end, unit([Math.sin(phase + i) * .25, 1, .32]), .16, 8, 'globe', phase + i);
  } else if (key === 'bergenia') {
    for (let i = 0; i < (wide ? 9 : 7); i++) {
      const a = phase + i * 2.399963;
      broad(i % 3 ? 1 : 2, radial(a, .025, .03 + (i % 3) * .035), a, rand(.29, .4), rand(.24, .31), rand(.04, .14), 'heart');
    }
    const stalks = layout(3, .23, .72);
    for (const [i, s] of stalks.entries()) cluster(s.end, .16, 9, 'pink', unit([Math.sin(i + phase) * .15, 1, .25]));
  }
  fit(row, start);
  return { materials, textures: await textures(), bake: { strength: .25, far: Math.min(.12, row.h * .16) } };
}
