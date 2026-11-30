// Eleven meadow grasses, each in a two-crown and a spreading three-crown habit.
// All foliage and inflorescences are closed opaque meshes; no alpha cards.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, k) => a.map(x => x * k);
const mix = (a, b, k) => a.map((x, i) => x * (1 - k) + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
// Increase pigment chroma before darkening the house palette into living greens.
function pigment(c, saturation = 1, light = 1) {
  const grey = (c[0] + c[1] + c[2]) / 3;
  return c.map(v => Math.max(0, Math.min(255, (grey + (v - grey) * saturation) * light)));
}
const green = (teal, light, saturation = 3.4) => pigment(mix(PALETTE.sage, PALETTE.teal, teal), saturation, light);
const gold = (clay, light = 0.92) => pigment(mix(PALETTE.brass, PALETTE.clay, clay), 1.35, light);
const SPECIES = [
  { key: 'panicum-amarum', korean: '비치패니컴', type: 'open', leaf: green(.40, .68), seed: gold(.05), width: .047, reach: .37, rise: .71, droop: .10, leaves: 24, head: .21, turn: .16 },
  { key: 'panicum-coloratum', korean: '패니컴 콜로라툼', type: 'open', leaf: green(.02, .67), seed: gold(.37, .91), width: .043, reach: .33, rise: .76, droop: .05, leaves: 23, head: .25, turn: -.28 },
  { key: 'schizachyrium-scoparium', korean: '리틀블루스템', type: 'little', leaf: green(.28, .59), seed: gold(.74, .83), width: .031, reach: .26, rise: .79, droop: .025, leaves: 25, head: .22, turn: .34, dry: true },
  { key: 'andropogon-gerardii', korean: '빅블루스템', type: 'turkey', leaf: green(.10, .61), seed: gold(.29, .85), width: .049, reach: .40, rise: .69, droop: .08, leaves: 23, head: .17, turn: -.12 },
  { key: 'andropogon-virginicus', korean: '브룸세지', type: 'broom', leaf: green(.00, .66), seed: gold(.82, .89), width: .032, reach: .28, rise: .76, droop: .04, leaves: 25, head: .23, turn: -.42, dry: true },
  { key: 'sorghastrum-nutans', korean: '인디언그라스', type: 'golden', leaf: green(.17, .64), seed: pigment(PALETTE.brass, 1.8, .96), width: .044, reach: .34, rise: .72, droop: .05, leaves: 22, head: .28, turn: .29 },
  { key: 'bouteloua-gracilis', korean: '블루그라마', type: 'comb', leaf: green(.22, .66), seed: gold(.08, .86), width: .036, reach: .43, rise: .60, droop: .13, leaves: 23, head: .16, turn: .48 },
  { key: 'bouteloua-curtipendula', korean: '사이드오츠그라마', type: 'oats', leaf: green(.04, .63), seed: gold(.48), width: .041, reach: .40, rise: .65, droop: .08, leaves: 23, head: .22, turn: -.33 },
  { key: 'muhlenbergia-capillaris', korean: '핑크뮬리', type: 'pink', leaf: green(.08, .64), seed: pigment(mix(PALETTE.blush, PALETTE.lilac, .20), 3.1, .82), width: .030, reach: .35, rise: .62, droop: .08, leaves: 21, head: .27, turn: .03 },
  { key: 'muhlenbergia-rigens', korean: '디어그라스', type: 'spike', leaf: green(.09, .61), seed: gold(.02, .94), width: .035, reach: .40, rise: .70, droop: .14, leaves: 26, head: .24, turn: -.20 },
  { key: 'muhlenbergia-dubia', korean: '파인뮬리', type: 'fine', leaf: green(.29, .64), seed: gold(.19, .90), width: .025, reach: .31, rise: .74, droop: .06, leaves: 26, head: .21, turn: .39 },
];
function seeded(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => { seed += 0x6d2b79f5; let n = Math.imul(seed ^ seed >>> 15, 1 | seed); n ^= n + Math.imul(n ^ n >>> 7, 61 | n); return ((n ^ n >>> 14) >>> 0) / 4294967296; };
}
const tileUV = (tile, u, v) => [(tile % 4 + .025 + u * .95) / 4, (Math.floor(tile / 4) + .025 + v * .95) / 4];
let atlases;
async function sharedTextures() {
  atlases ??= Promise.all([
    texture(256, (u, v) => {
      const tile = Math.floor(v * 4) * 4 + Math.floor(u * 4), s = SPECIES[tile % SPECIES.length];
      const x = u * 4 % 1, y = v * 4 % 1;
      const vein = Math.exp(-(((x - .5) / .035) ** 2)) * .16;
      const ribs = Math.cos(x * TAU * 7 + Math.sin(y * TAU) * .4) * .025;
      const basalShade = .77 + .21 * Math.sin(y * Math.PI * .6);
      return mul(s.leaf, basalShade + vein + ribs + Math.sin((x * 21 + y * 7) * TAU) * .009);
    }, { quality: 88 }),
    texture(256, (u, v) => {
      const tile = Math.floor(v * 4) * 4 + Math.floor(u * 4), s = SPECIES[tile % SPECIES.length];
      const x = u * 4 % 1, y = v * 4 % 1;
      const stripe = Math.cos(x * TAU * 5) * .035;
      const speck = Math.sin(x * 81 + Math.sin(y * 62) * 3) * Math.cos(y * 93) > .74 ? -.10 : 0;
      return mul(s.seed, .90 + .10 * Math.sin(y * Math.PI) + stripe + speck);
    }, { quality: 87 }),
  ]);
  return atlases;
}
function mesh(material) { return { material, positions: [], normals: [], uvs: [], indices: [] }; }
function vertex(m, p, n, uv) {
  const i = m.positions.length / 3; m.positions.push(...p); m.normals.push(...n); m.uvs.push(...uv); return i;
}
function bounds(m) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < m.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], m.positions[i + k]); max[k] = Math.max(max[k], m.positions[i + k]);
  }
  return { min, max };
}
function finish(m) { if (m.positions.length) { m.box = bounds(m); allParts().push(m); } }
function frame(tangent) {
  const t = unit(tangent), side = unit(cross(Math.abs(t[1]) < .96 ? [0, 1, 0] : [0, 0, 1], t));
  return [side, unit(cross(t, side)), t];
}
function tube(m, points, radius, tile, taper = .7, segments = 4) {
  const start = m.positions.length / 3;
  for (let j = 0; j < points.length; j++) {
    const [side, up] = frame(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const r = radius * (1 - (1 - taper) * j / (points.length - 1));
    for (let k = 0; k < segments; k++) {
      const a = k * TAU / segments, normal = add(mul(side, Math.cos(a)), mul(up, Math.sin(a)));
      vertex(m, add(points[j], mul(normal, r)), normal, tileUV(tile, k / segments, j / (points.length - 1)));
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let k = 0; k < segments; k++) {
    const a = start + j * segments + k, b = start + j * segments + (k + 1) % segments, c = b + segments, d = a + segments;
    m.indices.push(a, b, c, a, c, d);
  }
  for (const top of [false, true]) {
    const j = top ? points.length - 1 : 0;
    const n = unit(sub(points[top ? j : 0], points[top ? j - 1 : 1]));
    const c = vertex(m, points[j], n, tileUV(tile, .5, top ? 1 : 0));
    for (let k = 0; k < segments; k++) {
      const a = start + j * segments + k, b = start + j * segments + (k + 1) % segments;
      m.indices.push(...(top ? [c, a, b] : [c, b, a]));
    }
  }
}
// Smooth-normal spindles, with five sides for rounded grains and four for florets.
function grain(m, p, direction, length, width, tile) {
  const [side, up, axis] = frame(direction), start = m.positions.length / 3;
  const segments = SPECIES[tile].type === 'pink' ? 4 : 5;
  const bottom = vertex(m, add(p, mul(axis, -length * .5)), mul(axis, -1), tileUV(tile, .5, 0));
  for (let ring = 0; ring < 2; ring++) for (let k = 0; k < segments; k++) {
    const a = k * TAU / segments, radial = add(mul(side, Math.cos(a)), mul(up, Math.sin(a)));
    const point = add(add(p, mul(axis, (ring ? .22 : -.22) * length)), mul(radial, width * (ring ? .42 : .5)));
    vertex(m, point, unit(add(radial, mul(axis, ring ? .32 : -.32))), tileUV(tile, k / segments, ring ? .73 : .27));
  }
  const top = vertex(m, add(p, mul(axis, length * .5)), axis, tileUV(tile, .5, 1));
  for (let k = 0; k < segments; k++) {
    const a = start + 1 + k, b = start + 1 + (k + 1) % segments, c = b + segments, d = a + segments;
    m.indices.push(bottom, b, a, a, b, c, a, c, d, top, d, c);
  }
}
function blade(root, angle, reach, height, width, droop, material, tile, twist = 0) {
  const m = mesh(material), side = [-Math.sin(angle), 0, Math.cos(angle)];
  const path = t => [root[0] + Math.cos(angle + twist * t) * reach * t ** 1.4,
    .005 + height * Math.sin(t * 1.43) - droop * t ** 4,
    root[2] + Math.sin(angle + twist * t) * reach * t ** 1.4];
  const samples = SPECIES[tile].type === 'pink' ? [0, .16, .36, .58, .80, 1] : [0, .14, .30, .48, .66, .84, 1];
  for (let j = 0; j < samples.length; j++) {
    const t = samples[j], p = path(t), tangent = unit(sub(path(Math.min(1, t + .01)), path(Math.max(0, t - .01))));
    const up = unit(cross(tangent, side)), w = width * (.34 + .85 * Math.sin(Math.PI * t) ** .8) * (1 - .96 * t * t);
    for (let k = 0; k < 4; k++) {
      const a = k * TAU / 4, offset = add(mul(side, Math.cos(a) * w * .5), mul(up, Math.sin(a) * width * .075 * (1 - t * .95)));
      const n = unit(add(mul(side, Math.cos(a) * .22), mul(up, Math.sin(a))));
      vertex(m, add(p, offset), n, tileUV(tile, (Math.cos(a) + 1) / 2, t));
    }
    if (j) for (let k = 0; k < 4; k++) {
      const a = (j - 1) * 4 + k, b = (j - 1) * 4 + (k + 1) % 4;
      m.indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  const end = (samples.length - 1) * 4;
  m.indices.push(0, 3, 2, 0, 2, 1, end, end + 1, end + 2, end, end + 2, end + 3);
  finish(m);
}
function seedhead(s, tile, at, angle, rng) {
  const stem = mesh(s.type === 'pink' ? 3 : 2), seeds = mesh(3), accent = mesh(4);
  const L = s.head, dir = [Math.cos(angle), 0, Math.sin(angle)];
  const point = (along, y, sideways = 0) => add(at, [dir[0] * along - dir[2] * sideways, y, dir[2] * along + dir[0] * sideways]);
  const kernel = (p, d, l, w, i = 0) => grain(i % 4 === 0 ? accent : seeds, p, d, l, w, tile);
  if (s.type === 'comb' || s.type === 'oats') {
    const points = [point(0, 0), point(L * .35, .016), point(L * .70, .022), point(L, .009)];
    tube(stem, points, .0035, tile, .45);
    const count = s.type === 'comb' ? 10 : 8;
    for (let i = 0; i < count; i++) {
      const t = (i + .4) / count, y = .019 * Math.sin(t * Math.PI * .85);
      const p = point(L * t, y + (s.type === 'comb' ? .019 : -.022));
      kernel(p, s.type === 'comb' ? add(mul(dir, .25), [0, 1, 0]) : add(mul(dir, .35), [0, -1, 0]),
        s.type === 'comb' ? .038 : .048, s.type === 'comb' ? .010 : .018, i);
    }
  } else if (s.type === 'turkey') {
    for (let arm = 0; arm < 3; arm++) {
      const a = angle + (arm - 1) * .9, d = [Math.cos(a), .23 + .16 * (arm === 1), Math.sin(a)];
      const end = add(at, mul(d, L));
      tube(stem, [at, mix(at, end, .48), end], .0034, tile, .40);
      for (let i = 0; i < 5; i++) kernel(add(mix(at, end, .2 + i * .16), [0, .018, 0]),
        add(mul(d, .30), [0, 1, 0]), .036, .012, i + arm);
    }
  } else if (s.type === 'pink') {
    for (let i = 0; i < 6; i++) {
      const a = angle + i * 2.39996, r = L * (.48 + rng() * .43);
      const end = add(at, [Math.cos(a) * r, L * (.56 + rng() * .54), Math.sin(a) * r]);
      const bend = add(mix(at, end, .53), [0, .018, 0]);
      tube(stem, [at, bend, end], .0026, tile, .24, 3);
      kernel(end, sub(end, at), .037, .015, i);
      const fork = mix(bend, end, .47);
      const side = add(fork, [Math.cos(a + 1.1) * .031, .026, Math.sin(a + 1.1) * .031]);
      tube(stem, [fork, side], .0015, tile, .23, 3);
      kernel(side, sub(side, bend), .033, .013, i + 1);
    }
  } else if (s.type === 'golden' || s.type === 'spike') {
    const tip = point(L * .12, L);
    tube(stem, [at, point(0, L * .5), tip], .0038, tile, .30);
    const count = s.type === 'golden' ? 15 : 11;
    for (let i = 0; i < count; i++) {
      const t = (i + .5) / count, a = i * 2.39996 + angle;
      const spread = (s.type === 'golden' ? .033 : .012) * Math.sin(t * Math.PI) + .004;
      const p = add(mix(at, tip, t), [Math.cos(a) * spread, .008, Math.sin(a) * spread]);
      tube(stem, [mix(at, tip, Math.max(0, t - .06)), p], s.type === 'golden' ? .0025 : .0018, tile, .40, 3);
      kernel(p, [Math.cos(a) * .25, 1, Math.sin(a) * .25], s.type === 'golden' ? .051 : .033,
        s.type === 'golden' ? .019 : .011, i);
    }
  } else {
    tube(stem, [at, point(.009, L * .5), point(.018, L)], .0033, tile, .27);
    const levels = s.type === 'little' ? 4 : 3;
    for (let level = 0; level < levels; level++) for (const side of [-1, 1]) {
      const t = .18 + level * (.68 / levels), a = angle + level * .94 + (side < 0 ? Math.PI : 0);
      const reach = (s.type === 'little' ? .026 : s.type === 'broom' ? .040 : s.type === 'fine' ? .048 : .083) * (1.12 - t * .7);
      const base = point(.018 * t, L * t), end = add(base, [Math.cos(a) * reach, .027 + level * .007, Math.sin(a) * reach]);
      tube(stem, [base, end], .0022, tile, .25);
      kernel(end, [Math.cos(a) * .4, 1, Math.sin(a) * .4], s.type === 'little' ? .041 : .027,
        s.type === 'little' ? .010 : .014, level + (side > 0 ? 1 : 0));
      if (s.type === 'open' || s.type === 'broom') kernel(mix(base, end, .60), [0, 1, 0], .021, .012, level + 2);
    }
  }
  finish(stem); finish(seeds); finish(accent);
}
function fit(parts, row) {
  const boxes = parts.map(bounds), lo = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [row.w, row.h, row.d].map((size, k) => size / (hi[k] - lo[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - (k === 1 ? lo[k] : (lo[k] + hi[k]) / 2)) * scale[k];
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p);
  }
}
export default async function make(row) {
  const tile = SPECIES.findIndex(s => row.short.includes(s.key) || row.name.includes(s.korean));
  if (tile < 0) throw Error(`Unknown nat015 species: ${row.short}`);
  const s = SPECIES[tile], wide = row.name.includes('넓게') || /-002-v1$/.test(row.short);
  const rng = seeded(`${s.key}/${wide ? 'spreading' : 'basic'}`), initial = allParts().length;
  const crowns = wide ? [[-.24, 0, -.13], [.24, 0, -.10], [.035, 0, .20]] : [[-.205, 0, .075], [.205, 0, -.065]];
  const phase = s.turn + (rng() - .5) * .35;
  for (let crown = 0; crown < crowns.length; crown++) {
    const raw = crowns[crown], root = [raw[0] * Math.cos(phase) + raw[2] * Math.sin(phase), 0,
      raw[2] * Math.cos(phase) - raw[0] * Math.sin(phase)];
    const vigour = .94 + rng() * .12, count = (wide ? s.leaves - 3 : s.leaves) - (s.type === 'pink' ? 1 : 0);
    const sheath = mesh(2);
    tube(sheath, [root, add(root, [.004, .075, -.003])], .015, tile, .56); finish(sheath);
    for (let i = 0; i < count; i++) {
      const a = phase + crown * .79 + i * 2.39996 + (rng() - .5) * .35;
      const outer = i % 3 === 0, reach = s.reach * (outer ? .85 + rng() * .2 : .35 + rng() * .55);
      const rise = s.rise * vigour * (outer ? .82 + rng() * .16 : 1.04 + rng() * .20);
      blade(root, a, reach, rise, s.width * (1.16 + rng() * .42), s.droop * (outer ? .76 : .29),
        i % 4 === 0 ? 1 : 0, tile, (rng() - .5) * .18);
    }
    if (s.dry) for (let i = 0; i < 2; i++) blade(root, phase + i * 2.7 + crown, .20, .30 + i * .08, .019, .03, 4, tile);
    const stems = s.type === 'pink' ? (wide ? 3 : 4) : (wide ? 2 : 3);
    for (let i = 0; i < stems; i++) {
      const a = phase + i * 2.1 + crown * .93 + (rng() - .5) * .50;
      const length = (.76 + rng() * .17) * vigour, lean = .07 + rng() * .09;
      const top = add(root, [Math.cos(a) * lean, length, Math.sin(a) * lean]);
      const culm = mesh(2);
      tube(culm, [root, mix(root, top, .42), mix(root, top, .77), top], .0053, tile, .53);
      // Slightly swollen grass nodes, plus a short clasping flag leaf.
      for (const t of [.37, .65]) {
        const node = mix(root, top, t);
        grain(culm, node, sub(top, root), .011, .014, tile);
      }
      finish(culm);
      const flagRoot = mix(root, top, .57);
      // Blade roots are expressed at floor level by the helper; move this one up.
      const before = allParts().length;
      blade(flagRoot, a + .7, .115, .17, s.width * .56, .035, 1, tile);
      const flag = allParts()[before];
      for (let j = 1; j < flag.positions.length; j += 3) flag.positions[j] += flagRoot[1];
      flag.box = bounds(flag);
      seedhead(s, tile, top, a + .38, rng);
    }
  }
  const parts = allParts().slice(initial);
  fit(parts, row);
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 4000) throw Error(`nat015 point budget: ${row.short}: ${points}`);
  return {
    materials: [
      { name: `${s.key} / veined green blade`, texture: 0 },
      { name: `${s.key} / young blade`, texture: 0, color: [.87, 1, .81, 1] },
      { name: `${s.key} / culm and nodes`, texture: 0, color: [.77, .85, .70, 1] },
      { name: `${s.key} / seed and flower`, texture: 1 },
      { name: `${s.key} / warm seed accents`, texture: 1, color: [.85, .80, .75, 1] },
    ],
    textures: await sharedTextures(),
    bake: { rays: 20, strength: .19, far: Math.min(row.w, row.d, row.h) * .11 },
  };
}
