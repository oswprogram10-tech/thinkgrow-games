// Twelve perennial species, two catalog habits each. All foliage and flowers are
// closed, opaque meshes: the game cannot display cutout/alpha foliage textures.
// Pigments are shaded/saturated PALETTE colours, with three reusable RGB maps.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, k) => x + b[k]);
const sub = (a, b) => a.map((x, k) => x - b[k]);
const mul = (a, s) => a.map(x => x * s);
const mix = (a, b, t) => a.map((x, k) => x * (1 - t) + b[k] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const pigment = (c, saturation = 1, value = 1) => {
  const grey = (c[0] + c[1] + c[2]) / 3;
  const rgb = c.map(v => Math.max(0, grey + (v - grey) * saturation));
  const headroom = Math.max(255, ...rgb);
  // Preserve the palette's hue when increasing chroma, then encode material
  // factors in linear space (the loader treats RGB textures as sRGB).
  return rgb.map(v => (Math.min(1, v / headroom * value)) ** 2.2).concat(1);
};
function seed(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ h >>> 15, h | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function mesh(material, vertices, indices, uvs) {
  // Closed meshes must wind outwards; this also keeps baked shading on the
  // outside of the very thin leaves and gives petals their true pigment.
  let volume = 0;
  for (let i = 0; i < indices.length; i += 3) volume += dot(vertices[indices[i]], cross(vertices[indices[i + 1]], vertices[indices[i + 2]]));
  if (volume < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const positions = vertices.flat(), normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, indices, uvs, box: bounds(positions) };
  allParts().push(part); return part;
}

// Smooth small spheres/ovals, 12-23 points each, rather than expensive stock
// bevelled primitives. The poles and rings form a watertight indexed surface.
function oval(material, c, radii, slices = 6, normal = [0, 1, 0], latitudes = 3) {
  const n = unit(normal), x = unit(cross(Math.abs(n[1]) < .93 ? [0, 1, 0] : [0, 0, 1], n)), z = cross(x, n);
  const vertices = [add(c, mul(n, -radii[1]))], uv = [.5, 1], indices = [];
  for (let j = 1; j < latitudes; j++) for (let i = 0; i < slices; i++) {
    const t = Math.PI * j / latitudes, a = TAU * i / slices;
    vertices.push(add(c, add(mul(n, -Math.cos(t) * radii[1]), add(mul(x, Math.sin(t) * Math.cos(a) * radii[0]), mul(z, Math.sin(t) * Math.sin(a) * radii[2])))));
    uv.push(i / slices, 1 - j / latitudes);
  }
  const top = vertices.length; vertices.push(add(c, mul(n, radii[1]))); uv.push(.5, 0);
  for (let i = 0; i < slices; i++) {
    const q = (i + 1) % slices, a = 1 + i, b = 1 + q, last = 1 + (latitudes - 2) * slices;
    indices.push(0, b, a, last + i, last + q, top);
    for (let j = 0; j < latitudes - 2; j++) {
      const c = a + j * slices, d = b + j * slices;
      indices.push(c, d, d + slices, c, d + slices, c + slices);
    }
  }
  return mesh(material, vertices, indices, uv);
}
function stem(a, b, radius = .009, material = 0, bend = 0) {
  const d = unit(sub(b, a)), side = unit(cross(d, Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0])), face = cross(side, d);
  const vertices = [], uvs = [], indices = [], rings = bend ? 3 : 2, sides = 5;
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), c = add(mix(a, b, t), mul(side, Math.sin(t * Math.PI) * bend));
    for (let i = 0; i < sides; i++) {
      const angle = TAU * i / sides, r = radius * (1 - .28 * t);
      vertices.push(add(c, add(mul(side, Math.cos(angle) * r), mul(face, Math.sin(angle) * r)))); uvs.push(i / sides, t);
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    indices.push(a, b, b + sides, a, b + sides, a + sides);
  }
  const lo = vertices.length; vertices.push(a, b); uvs.push(.5, 0, .5, 1);
  for (let i = 0; i < sides; i++) { const q = (i + 1) % sides, top = (rings - 1) * sides; indices.push(lo, q, i, lo + 1, top + i, top + q); }
  return mesh(material, vertices, indices, uvs);
}

// A solid gently cupped lamina, with a recognisable outline, raised midrib,
// softly varying normals, and a real underside. It has no rectangular cards.
function leaf(material, a, b, width, kind = 'oval', options = {}) {
  const d = sub(b, a), length = Math.hypot(...d), along = unit(d);
  const normal = options.normal ? unit(options.normal) : unit(cross(along, unit(cross([0, 1, 0], along))));
  const side = unit(cross(normal, along)), n = unit(cross(along, side));
  const count = kind === 'palmate' ? 20 : kind === 'scallop' ? 36 : kind === 'heart' ? 24 : ['petal', 'cupPetal', 'fringe'].includes(kind) ? 10 : 12;
  const outline = [];
  for (let i = 0; i < count; i++) {
    const angle = TAU * i / count;
    let t = .5 - .5 * Math.cos(angle), x = Math.sin(angle);
    if (kind === 'heart') { x = Math.sin(angle) ** 3; const y = 13 * Math.cos(angle) - 5 * Math.cos(2 * angle) - 2 * Math.cos(3 * angle) - Math.cos(4 * angle); t = (5 - y) / 22; }
    if (kind === 'palmate') { const r = .70 + .30 * Math.cos(angle * 5); x *= r; t = .5 - .5 * Math.cos(angle) * r; }
    if (kind === 'scallop') { const r = .92 + .08 * Math.cos(angle * 9); x *= r; t = .5 - .5 * Math.cos(angle) * r; }
    if (kind === 'lance' || kind === 'blade') x = Math.sign(x) * Math.abs(x) ** 1.35;
    if (kind === 'petal' || kind === 'fringe') x *= .48 + .52 * t;
    if (kind === 'cupPetal') x *= .84 + .16 * t;
    if (kind === 'fringe' && t > .7) x *= i % 2 ? .83 : 1.07;
    outline.push([x, t]);
  }
  const arch = options.arch ?? (kind === 'blade' ? .19 : .035), ridge = width * (kind === 'blade' ? .09 : .07);
  const place = (x, t, height) => add(a, add(mul(d, t), add(mul(side, x * width * .5), mul(n, Math.sin(t * Math.PI) * length * arch + height))));
  const vertices = [place(0, .48, ridge)], uvs = [.5, .48], indices = [];
  for (const [x, t] of outline) { vertices.push(place(x, t, 0)); uvs.push(.5 + .48 * x, Math.max(.015, Math.min(.985, t))); }
  vertices.push(place(0, .48, -ridge * .45)); uvs.push(.5, .48);
  for (let i = 0; i < count; i++) { const a = 1 + i, b = 1 + (i + 1) % count; indices.push(0, a, b, count + 1, b, a); }
  return mesh(material, vertices, indices, uvs);
}
function flowerFrame(normal) {
  const n = unit(normal), x = unit(cross([0, 0, 1], n));
  return { n, x, z: cross(x, n) };
}
function daisy(c, radius, petals, material = 3, normal = [.1, .94, .34], options = {}) {
  const { n, x, z } = flowerFrame(normal), phase = options.phase || 0;
  for (let i = 0; i < petals; i++) {
    const angle = TAU * i / petals + phase, radial = add(mul(x, Math.cos(angle)), mul(z, Math.sin(angle)));
    leaf(i % 4 === 0 && options.variation !== false ? 4 : material, add(c, mul(radial, radius * (options.broad ? -.035 : .06))), add(c, add(mul(radial, radius), mul(n, radius * (options.cup ?? .13)))), radius * (options.width ?? .72), options.broad ? 'cupPetal' : options.fringe ? 'fringe' : 'petal', { normal: n, arch: .035 });
  }
  oval(6, add(c, mul(n, -radius * .10)), [radius * .25, radius * .18, radius * .25], 5, n);
  oval(5, add(c, mul(n, radius * .09)), [radius * (options.disc ?? .23), radius * .18, radius * (options.disc ?? .23)], 7, n);
  if (options.dots) for (let i = 0; i < options.dots; i++) {
    const angle = i * 2.39996, rr = radius * .19 * Math.sqrt((i + .5) / options.dots);
    oval(4, add(c, add(mul(n, radius * .25), add(mul(x, Math.cos(angle) * rr), mul(z, Math.sin(angle) * rr)))), [radius * .033, radius * .035, radius * .033], 4, n);
  }
}

const SPECIES = [
  { key: 'brunnera', name: '브루네라', green: mix(P.teal, P.sage, .65), leafSat: 2.0, flower: P.sky, sat: 2.5, shade: .93 },
  { key: 'pulmonaria', name: '풀모나리아', green: mix(P.teal, P.sage, .35), leafSat: 2.1, flower: P.lilac, sat: 2.3, shade: .89 },
  { key: 'geum', name: '칠레뱀무', green: mix(P.sage, P.mint, .23), leafSat: 2.7, flower: mix(P.peach, P.clay, .30), sat: 2.0, shade: 1 },
  { key: 'astrantia', name: '아스트란티아', green: mix(P.teal, P.sage, .73), leafSat: 2.7, flower: P.blush, sat: 1.8, shade: .96 },
  { key: 'alchemilla', name: '알케밀라', green: P.sage, leafSat: 2.0, flower: mix(P.butter, P.sage, .42), sat: 2.9, shade: 1 },
  { key: 'filipendula', name: '메도스위트', green: mix(P.teal, P.sage, .55), leafSat: 2.0, flower: P.cream, sat: 1.2, shade: 1 },
  { key: 'eryngium', name: '에린지움', green: mix(P.teal, P.sage, .17), leafSat: 1.8, flower: mix(P.sky, P.navy, .25), sat: 2.1, shade: 1 },
  { key: 'kniphofia', name: '트리토마', green: mix(P.teal, P.sage, .85), leafSat: 2.8, flower: P.peach, sat: 2.5, shade: .98 },
  { key: 'lobelia', name: '붉은로벨리아', green: mix(P.teal, P.sage, .65), leafSat: 2.4, flower: mix(P.blush, P.clay, .3), sat: 3.7, shade: .82 },
  { key: 'stokesia', name: '스토크시아', green: mix(P.mint, P.sage, .65), leafSat: 2.6, flower: mix(P.lilac, P.sky, .15), sat: 2.3, shade: .93 },
  { key: 'doronicum', name: '도로니쿰', green: mix(P.teal, P.sage, .8), leafSat: 2.5, flower: P.butter, sat: 3.0, shade: 1.04 },
  { key: 'oenothera', name: '큰달맞이꽃', green: mix(P.teal, P.sage, .7), leafSat: 2.0, flower: P.butter, sat: 2.6, shade: 1.04 },
];
async function maps() {
  const leafMap = await texture(128, (u, v) => {
    const midrib = Math.exp(-(((u - .5) / .014) ** 2)), ribs = Math.exp(-((Math.sin((v * 5.5 - Math.abs(u - .5) * 2.1) * Math.PI) / .13) ** 2));
    const edge = Math.abs(u - .5) * .035, grain = Math.sin(u * 173 + v * 261) * .008;
    const value = 231 + 14 * midrib + ribs * 6 - 255 * edge + grain * 255;
    return [value, value, value];
  });
  const spotted = await texture(128, (u, v) => {
    let spot = 0;
    for (let i = 0; i < 17; i++) {
      const x = .1 + ((i * .38197) % .8), y = .06 + ((i * .2793) % .88), r = .024 + (i % 3) * .008;
      spot = Math.max(spot, Math.exp(-(((u - x) / r) ** 2 + ((v - y) / (r * 1.7)) ** 2) * 1.8));
    }
    const value = 172 + spot * 81 + Math.exp(-(((u - .5) / .016) ** 2)) * 19;
    return [value, value, value];
  });
  const petal = await texture(128, (u, v) => {
    const striae = Math.sin((u - .5) * (19 + 18 * v)) ** 12;
    const dust = Math.sin(u * 239 + v * 97) * Math.sin(v * 167 - u * 113);
    const value = 234 + 13 * Math.sin(v * Math.PI * .8) - striae * 8 + dust * 2;
    return [value, value, value];
  });
  return [leafMap, spotted, petal];
}
function makeMaterials(spec) {
  const green = pigment(spec.green, spec.leafSat, .91), fresh = pigment(spec.green, spec.leafSat * .88, 1.02);
  const flower = pigment(spec.flower, spec.sat, spec.shade), alternate = pigment(spec.flower, spec.sat * .78, Math.min(1.05, spec.shade * 1.06));
  if (spec.key === 'pulmonaria') alternate.splice(0, 4, ...pigment(P.blush, 2.2, .93));
  if (spec.key === 'kniphofia') alternate.splice(0, 4, ...pigment(P.butter, 2.6, 1.04));
  const materials = [
    { name: spec.key + ': living stems', color: pigment(spec.green, spec.leafSat, .79), texture: 0 },
    { name: spec.key + ': veined mature leaves', color: green, texture: 0 },
    { name: spec.key + ': young leaves', color: fresh, texture: spec.key === 'pulmonaria' ? 1 : 0 },
    { name: spec.key + ': petals', color: flower, texture: 2 },
    { name: spec.key + ': petal variation', color: alternate, texture: 2 },
    { name: spec.key + ': pollen', color: pigment(spec.key === 'eryngium' ? mix(P.sky, P.navy, .43) : spec.key === 'astrantia' ? mix(P.blush, P.clay, .2) : P.butter, spec.key === 'eryngium' ? 2.0 : 2.6, .91), texture: 2 },
    { name: spec.key + ': sepals', color: pigment(spec.green, spec.leafSat, .84), texture: 0 },
  ];
  if (spec.key === 'kniphofia') materials.push({ name: 'kniphofia: warm transition florets', color: pigment(mix(P.butter, P.peach, .5), 2.6, 1.02), texture: 2 });
  return materials;
}
function rosette(random, count, kind, options = {}) {
  const { length = .43, width = .22, lift = .25, centre = [0, .025, 0], phase = 0, material = 1, petiole = .18 } = options;
  for (let i = 0; i < count; i++) {
    const angle = i * 2.399963 + phase + (random() - .5) * .32, r = length * (.78 + random() * .3), high = lift * (.55 + random() * .6);
    const tip = add(centre, [Math.cos(angle) * r, high, Math.sin(angle) * r]);
    const base = add(centre, [Math.cos(angle) * r * petiole, high * .30, Math.sin(angle) * r * petiole]);
    if (kind !== 'blade') stem(centre, base, .006);
    leaf(material === 2 || i % 3 === 0 ? 2 : 1, base, tip, width * (.82 + random() * .28), kind);
  }
}
function stalks(random, wide, count = 3) {
  const phase = random() * TAU;
  return Array.from({ length: count + (wide ? 1 : 0) }, (_, i) => {
    const angle = phase + i * 2.399963 + (random() - .5) * .28, radius = (wide ? .29 : .245) * (.87 + random() * .25);
    const base = [wide && i % 2 ? .13 : -.025, 0, wide && i % 2 ? -.09 : .018];
    const tip = [Math.cos(angle) * radius + (wide ? .05 : 0), i === 0 ? 1 : .76 + random() * .19, Math.sin(angle) * radius];
    stem(base, tip, .009 + random() * .002, 0, .018);
    return { base, tip, angle };
  });
}
function compound(a, b, pairs, width, phase = 0) {
  stem(a, b, .0045);
  const d = sub(b, a), horizontal = unit([d[0], 0, d[2]]), side = [-horizontal[2], 0, horizontal[0]];
  for (let j = 0; j < pairs; j++) for (const sign of [-1, 1]) {
    const t = .24 + j * .58 / pairs, at = mix(a, b, t), size = width * (1 - t * .48);
    const end = add(at, add(mul(side, size * sign), add(mul(horizontal, size * .32), [0, size * .19, 0])));
    leaf((j + phase) % 3 ? 1 : 2, at, end, size * .63, 'oval');
  }
  leaf(2, mix(a, b, .77), add(b, mul(horizontal, width * .35)), width * .56, 'oval');
}

function brunnera(random, wide) {
  rosette(random, wide ? 9 : 7, 'heart', { length: .48, width: .37, lift: .22, petiole: .40 });
  for (const { tip, base, angle } of stalks(random, wide)) {
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 2.1, end = add(tip, [Math.cos(a) * .12, -.025 - j * .028, Math.sin(a) * .12]);
      stem(mix(base, tip, .74), end, .004);
      daisy(end, .063, 5, 3, [.12, .88, .45], { width: .8, disc: .15, phase: a });
    }
  }
}
function pulmonaria(random, wide) {
  rosette(random, wide ? 12 : 10, 'lance', { length: .47, width: .26, lift: .35, material: 2, phase: .8 });
  for (const { tip, base, angle } of stalks(random, wide)) {
    for (let j = 0; j < 3; j++) {
      const a = angle + j * 2.3, c = add(tip, [Math.cos(a) * .11, -.04 * j, Math.sin(a) * .11]);
      stem(mix(base, tip, .77), c, .004);
      const normal = unit([Math.cos(a) * .65, .52, .55 + Math.sin(a) * .25]);
      oval(j % 2 ? 4 : 3, sub(c, mul(normal, .035)), [.035, .055, .035], 5, normal);
      daisy(c, .078, 5, j % 2 ? 4 : 3, normal, { width: .77, disc: .14, phase: a });
    }
  }
}
function geum(random, wide) {
  for (let i = 0; i < (wide ? 5 : 4); i++) {
    const angle = i * 2.4 + random(), base = [0, .035, 0], tip = [Math.cos(angle) * .42, .18 + random() * .1, Math.sin(angle) * .42];
    compound(base, tip, 3, .12, i);
    leaf(2, mix(base, tip, .72), add(tip, [0, .025, 0]), .15, 'scallop');
  }
  for (const { tip, base, angle } of stalks(random, wide)) {
    const attach = mix(base, tip, .42), end = add(attach, [Math.cos(angle + 1) * .15, .08, Math.sin(angle + 1) * .15]);
    leaf(1, attach, end, .075, 'scallop');
    daisy(tip, .18, 5, 3, [.14 * Math.cos(angle), .87, .42], { width: 1.07, broad: true, cup: .14, dots: 7, phase: angle });
  }
}
function astrantia(random, wide) {
  rosette(random, wide ? 9 : 7, 'palmate', { length: .4, width: .31, lift: .21, phase: 1.4 });
  for (const { tip, base, angle } of stalks(random, wide)) {
    leaf(2, mix(base, tip, .38), add(mix(base, tip, .48), [Math.cos(angle) * .15, .015, Math.sin(angle) * .15]), .13, 'palmate');
    daisy(tip, .14, 11, 3, [.12, .91, .38], { width: .37, cup: .10, disc: .40, dots: 9, phase: angle });
  }
}
function alchemilla(random, wide) {
  rosette(random, wide ? 11 : 9, 'scallop', { length: .37, width: .37, lift: .28, phase: 2.7 });
  for (const { tip, base, angle } of stalks(random, wide)) for (let j = 0; j < 3; j++) {
    const a = angle + j * 2.1, c = add(tip, [Math.cos(a) * .13, -.03 - j * .03, Math.sin(a) * .13]);
    stem(mix(base, tip, .63), c, .004);
    for (let k = 0; k < 5; k++) {
      const b = k * 2.4, p = add(c, [Math.cos(b) * .038, .015 * (k % 2), Math.sin(b) * .038]);
      oval(k % 3 ? 3 : 4, p, [.025, .018, .025], 5);
    }
  }
}
function filipendula(random, wide) {
  for (const { tip, base, angle } of stalks(random, wide)) {
    for (let j = 0; j < 2; j++) {
      const a = angle + j * 2.5, at = mix(base, tip, .15 + j * .17), end = add(at, [Math.cos(a) * .39, .06, Math.sin(a) * .39]);
      compound(at, end, 3, .105, j);
    }
    for (let j = 0; j < 5; j++) {
      const a = angle + j * 2.4, h = .69 + j * .061, at = mix(base, tip, h), spread = .15 * (1.25 - j * .16), c = add(at, [Math.cos(a) * spread, .09, Math.sin(a) * spread]);
      stem(at, c, .0045);
      for (let k = 0; k < 4; k++) {
        const b = k * 2.4 + a, r = .047 + random() * .014;
        oval(k % 3 ? 3 : 4, add(c, [Math.cos(b) * .043, .028 * (k % 2), Math.sin(b) * .043]), [r, r * .76, r], 5);
      }
    }
  }
}
function eryngium(random, wide) {
  rosette(random, wide ? 9 : 7, 'palmate', { length: .46, width: .24, lift: .31, phase: .15 });
  for (const { tip, base, angle } of stalks(random, wide)) {
    leaf(2, mix(base, tip, .42), add(mix(base, tip, .49), [Math.cos(angle) * .16, .01, Math.sin(angle) * .16]), .15, 'palmate');
    for (let i = 0; i < 8; i++) {
      const a = angle + i * TAU / 8, radial = [Math.cos(a), 0, Math.sin(a)];
      leaf(i % 3 ? 3 : 4, add(tip, mul(radial, .022)), add(tip, add(mul(radial, .14), [0, -.025, 0])), .048, 'lance');
    }
    oval(3, add(tip, [0, .057, 0]), [.063, .087, .063], 8, [0, 1, 0], 4);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.39996, h = .013 + j * .011, rr = .056 * Math.sin((h + .02) / .16 * Math.PI);
      oval(5, add(tip, [Math.cos(a) * rr, h, Math.sin(a) * rr]), [.014, .019, .014], 4);
    }
  }
}
function kniphofia(random, wide) {
  rosette(random, wide ? 19 : 15, 'blade', { length: .61, width: .075, lift: .47, phase: 2.1 });
  for (const { tip, base, angle } of stalks(random, false, wide ? 4 : 3)) {
    const lower = sub(tip, [0, .30, 0]);
    for (let j = 0; j < 7; j++) for (let k = 0; k < 5; k++) {
      const a = angle + k * TAU / 5 + j * .72, centre = add(lower, [Math.cos(a) * .041, j * .041, Math.sin(a) * .041]);
      const axis = unit([Math.cos(a) * .30, -.9, Math.sin(a) * .30]);
      oval(j < 2 ? 4 : j < 4 ? 7 : 3, centre, [.033 * (1 - j * .025), .047, .033 * (1 - j * .025)], 5, axis);
    }
    oval(3, add(tip, [0, .012, 0]), [.035, .048, .035], 6);
  }
}
function lobelia(random, wide) {
  for (const { tip, base, angle } of stalks(random, wide)) {
    for (let j = 0; j < 6; j++) {
      const a = angle + j * 2.4, at = mix(base, tip, .12 + j * .078), r = .32 * (1 - j * .09);
      leaf(j % 3 ? 1 : 2, at, add(at, [Math.cos(a) * r, .095, Math.sin(a) * r]), .10 - j * .008, 'lance');
    }
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 2.4, at = mix(base, tip, .63 + j * .105), n = unit([Math.cos(a) * .72, .36, .5 + Math.sin(a) * .28]), c = add(at, mul(n, .075));
      stem(at, c, .004); oval(3, mix(at, c, .74), [.023, .059, .023], 5, n);
      const x = unit(cross([0, 1, 0], n)), up = unit(cross(n, x));
      for (const [sx, sy, w] of [[-.67, -.70, .069], [0, -1, .077], [.67, -.70, .069], [-.25, .66, .032], [.25, .66, .032]]) {
        const radial = add(mul(x, sx * .087), mul(up, sy * .087));
        leaf(j % 3 ? 3 : 4, c, add(c, radial), w, 'petal', { normal: n, arch: .08 });
      }
    }
    oval(3, tip, [.016, .039, .016], 5);
  }
}
function stokesia(random, wide) {
  rosette(random, wide ? 12 : 9, 'lance', { length: .45, width: .12, lift: .34, phase: .4 });
  for (const { tip, base, angle } of stalks(random, wide)) {
    leaf(2, mix(base, tip, .42), add(mix(base, tip, .53), [Math.cos(angle) * .19, .01, Math.sin(angle) * .19]), .10, 'lance');
    daisy(tip, .18, 15, 3, [.14, .92, .35], { width: .25, fringe: true, disc: .28, phase: angle });
    const n = unit([.14, .92, .35]), { x, z } = flowerFrame(n);
    for (let j = 0; j < 7; j++) {
      const a = angle + j * TAU / 7, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      leaf(4, add(tip, mul(n, .021)), add(tip, add(mul(radial, .097), mul(n, .044))), .032, 'fringe', { normal: n });
    }
  }
}
function doronicum(random, wide) {
  rosette(random, wide ? 11 : 8, 'scallop', { length: .36, width: .28, lift: .25, phase: 2.2 });
  for (const { tip, base, angle } of stalks(random, wide)) {
    leaf(2, mix(base, tip, .46), add(mix(base, tip, .49), [Math.cos(angle) * .20, .04, Math.sin(angle) * .20]), .12, 'oval');
    daisy(tip, .18, 16, 3, [.13, .91, .39], { width: .26, disc: .28, dots: 7, phase: angle });
  }
}
function oenothera(random, wide) {
  for (const { tip, base, angle } of stalks(random, wide)) {
    for (let j = 0; j < 5; j++) {
      const a = angle + j * 2.4, at = mix(base, tip, .11 + j * .09), r = .36 - j * .035;
      leaf(j % 3 ? 1 : 2, at, add(at, [Math.cos(a) * r, .06 + j * .014, Math.sin(a) * r]), .125 - j * .008, 'lance');
    }
    const normal = unit([.10 * Math.cos(angle), .72, .70]), { x, z, n } = flowerFrame(normal);
    daisy(tip, .20, 4, 3, n, { width: 1.34, broad: true, cup: .23, disc: .12, phase: angle });
    for (let j = 0; j < 5; j++) {
      const a = j * TAU / 5, end = add(tip, add(mul(n, .079), add(mul(x, Math.cos(a) * .041), mul(z, Math.sin(a) * .041))));
      stem(add(tip, mul(n, .01)), end, .0025, 5); oval(5, end, [.009, .012, .009], 4, n);
    }
    const budAt = mix(base, tip, .70), bud = add(budAt, [Math.cos(angle + 1) * .11, .10, Math.sin(angle + 1) * .11]);
    stem(budAt, bud, .004); oval(6, bud, [.020, .048, .020], 5);
  }
}
const GENERATORS = { brunnera, pulmonaria, geum, astrantia, alchemilla, filipendula, eryngium, kniphofia, lobelia, stokesia, doronicum, oenothera };
function fit(row, parts) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((s, k) => s / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : size[k] * .5);
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}
export default async function make(row) {
  const spec = SPECIES.find(s => row.name.includes(s.name) || row.short.includes(s.key));
  if (!spec) throw new Error('Unknown nat006 species: ' + row.name);
  const start = allParts().length, wide = row.name.includes('비대칭') || row.short.includes('-002-');
  // Both species and catalog form influence the seed, even for hashed shorts.
  const random = seed(spec.key + ':' + row.name + ':' + row.short);
  GENERATORS[spec.key](random, wide);
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(row.short + ': ' + points + ' points exceeds 2500');
  fit(row, parts);
  return { materials: makeMaterials(spec), textures: await maps() };
}
