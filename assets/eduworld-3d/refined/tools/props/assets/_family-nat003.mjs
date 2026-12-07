// Perennial flower family: softly sculpted foliage and opaque low-poly blooms.
// Species and catalog habit both seed the layout; all 24 assets share these maps.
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
const clamp = (v, lo = 0, hi = 255) => Math.max(lo, Math.min(hi, v));

// Colours are palette-derived, then gently chroma-boosted for plant life under the game's bright room light.
function pigment(c, saturation = 2, shade = 1) {
  const grey = c.reduce((s, v) => s + v, 0) / c.length;
  const srgb = c.map(v => clamp((grey + (v - grey) * saturation) * shade));
  return [...srgb.map(v => { const x = v / 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }), 1];
}
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ (h >>> 15), h | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const SPECIES = {
  'salvia-nemorosa': { kr: '숙근샐비어', kind: 'spikes', leaf: mix(P.sage, P.teal, .24), leafSat: 3.0, bloom: mix(P.lilac, P.navy, .44), bloomSat: 2.65, alt: P.sky, height: .98, leaves: 'lance', density: 1.0 },
  'salvia-farinacea': { kr: '블루샐비어', kind: 'spikes', leaf: mix(P.sage, P.teal, .12), leafSat: 3.1, bloom: mix(P.sky, P.navy, .24), bloomSat: 2.75, alt: P.lilac, height: .96, leaves: 'lance', density: .88 },
  'salvia-greggii': { kr: '가을세이지', kind: 'shrub', leaf: mix(P.sage, P.mint, .16), leafSat: 3.05, bloom: mix(mix(P.blush, P.clay, .30), P.lilac, .18), bloomSat: 2.25, alt: P.blush, height: .78, leaves: 'oval', density: 1.08 },
  'nepeta-x-faassenii': { kr: '네페타', kind: 'nepeta', leaf: mix(P.sage, P.teal, .18), leafSat: 3.15, bloom: mix(P.lilac, P.navy, .28), bloomSat: 2.6, alt: P.sky, height: .82, leaves: 'scallop', density: 1.18 },
  'monarda-didyma': { kr: '베르가못', kind: 'monarda', leaf: mix(P.sage, P.teal, .20), leafSat: 3.1, bloom: mix(mix(P.blush, P.clay, .32), P.lilac, .20), bloomSat: 2.15, alt: P.blush, height: .87, leaves: 'oval', density: 1.0 },
  'penstemon-digitalis': { kr: '펜스테몬', kind: 'penstemon', leaf: mix(P.sage, P.teal, .16), leafSat: 3.0, bloom: mix(P.lilac, P.blush, .34), bloomSat: 2.25, alt: P.ivory, height: .96, leaves: 'lance', density: .88 },
  'delphinium-elatum': { kr: '델피니움', kind: 'delphinium', leaf: mix(P.sage, P.teal, .26), leafSat: 3.05, bloom: mix(P.sky, P.navy, .28), bloomSat: 2.8, alt: P.lilac, height: .99, leaves: 'palmate', density: .92 },
  'lupinus-polyphyllus': { kr: '루핀', kind: 'lupine', leaf: mix(P.sage, P.mint, .12), leafSat: 3.1, bloom: mix(P.lilac, P.navy, .35), bloomSat: 2.5, alt: P.blush, height: .97, leaves: 'palmate', density: 1.02 },
  'alcea-rosea': { kr: '접시꽃', kind: 'hollyhock', leaf: mix(P.sage, P.teal, .18), leafSat: 3.0, bloom: mix(P.blush, P.lilac, .25), bloomSat: 2.45, alt: P.peach, height: .98, leaves: 'lobed', density: 1.12 },
  'digitalis-purpurea': { kr: '디기탈리스', kind: 'foxglove', leaf: mix(P.sage, P.teal, .17), leafSat: 3.1, bloom: mix(P.blush, P.lilac, .49), bloomSat: 2.6, alt: P.peach, height: .96, leaves: 'scallop', density: .96 },
  'aquilegia-vulgaris': { kr: '매발톱', kind: 'columbine', leaf: mix(P.sage, P.teal, .23), leafSat: 3.0, bloom: mix(P.lilac, P.navy, .40), bloomSat: 2.65, alt: P.blush, height: .83, leaves: 'lobed', density: .92 },
  'lamprocapnos-spectabilis': { kr: '금낭화', kind: 'bleeding-heart', leaf: mix(P.sage, P.mint, .18), leafSat: 3.0, bloom: mix(P.blush, P.lilac, .16), bloomSat: 2.25, alt: P.ivory, height: .82, leaves: 'fern', density: 1.0 },
};

let textureCache;
async function sharedTextures() {
  textureCache ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .018) ** 2));
      const veins = Math.exp(-((Math.sin((v * 5.2 - Math.abs(u - .5) * 2.4) * Math.PI) / .12) ** 2));
      const edge = Math.abs(u - .5) * .035, fleck = Math.sin(u * 191 + v * 127) * .008;
      const k = .94 + midrib * .055 - veins * .027 - edge + fleck;
      return [248 * k, 249 * k, 242 * k];
    }, { quality: 90 }),
    texture(128, (u, v) => {
      const stria = Math.max(0, Math.cos((u - .5) * (32 + 12 * v))) ** 18;
      const soft = Math.sin(u * 79 + v * 103) * Math.sin(v * 137 - u * 43) * .012;
      const k = .96 + .035 * Math.sin(v * Math.PI) - stria * .045 + soft;
      return [249 * k, 245 * k, 238 * k];
    }, { quality: 90 }),
  ]);
  return textureCache;
}

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]); }
  return { min, max };
}
function mesh(material, vertices, indices, uvs) {
  let volume = 0;
  for (let i = 0; i < indices.length; i += 3) volume += dot(vertices[indices[i]], cross(vertices[indices[i + 1]], vertices[indices[i + 2]]));
  if (volume < 0) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const normals = vertices.map(() => [0, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3), n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    for (const j of [a, b, c]) normals[j] = add(normals[j], n);
  }
  const positions = vertices.flat(), normal = normals.flatMap(unit), uv = uvs.flat();
  allParts().push({ material, positions, normals: normal, uvs: uv, indices, box: bounds(positions) });
}

// A softly arched, closed double-sided leaf or petal. Its outline varies by species;
// the subtle raised midrib and mapped veins are visible on either side without alpha.
function ribbon(material, base, tip, width, kind = 'lance', { normal = [0, 1, 0], arch = .025, thickness = null } = {}) {
  const axis = unit(sub(tip, base));
  let side = unit(cross(normal, axis));
  if (Math.hypot(...side) < .1) side = unit(cross([0, 0, 1], axis));
  let n = unit(cross(axis, side));
  if (dot(n, normal) < 0) { side = mul(side, -1); n = mul(n, -1); }
  const count = kind === 'heart' ? 16 : kind === 'palmate' || kind === 'lobed' ? 14 : kind === 'narrow' ? 6 : 12;
  const verts = [], uvs = [], faces = [], edgeTop = [], edgeBottom = [];
  const thick = thickness ?? Math.max(.0022, width * .10);
  const point = (a, top) => {
    const t = .5 - .5 * Math.cos(a), sn = Math.sin(a);
    let x = sn, profile = Math.sin(Math.PI * t) ** (kind === 'narrow' ? .92 : .70);
    if (kind === 'heart') { x *= .94 + .06 * Math.cos(a); profile = Math.sin(Math.PI * t) ** .48; }
    if (kind === 'lobed') { const lobe = .78 + .22 * Math.cos(a * 3); x *= lobe; profile *= lobe; }
    if (kind === 'palmate') { const lobe = .62 + .38 * Math.cos(a * 5); x *= lobe; profile *= lobe; }
    if (kind === 'scallop') { const lobe = .9 + .10 * Math.cos(a * 9); x *= lobe; profile *= lobe; }
    const curve = arch * Math.sin(Math.PI * t) * (1 - Math.abs(x) * .45);
    return add(add(add(base, mul(sub(tip, base), t)), mul(side, x * width * .5 * profile)), mul(n, curve + (top ? thick * .5 : -thick * .5)));
  };
  verts.push(add(mix(base, tip, .48), mul(n, arch + thick * .5))); uvs.push([.5, .52]);
  for (let i = 0; i < count; i++) { verts.push(point(TAU * i / count, true)); const a = TAU * i / count; uvs.push([.5 + Math.sin(a) * .47, .5 + .5 * Math.cos(a)]); edgeTop.push(i + 1); }
  const bottomCenter = verts.length; verts.push(add(mix(base, tip, .48), mul(n, arch - thick * .5))); uvs.push([.5, .52]);
  for (let i = 0; i < count; i++) { verts.push(point(TAU * i / count, false)); const a = TAU * i / count; uvs.push([.5 + Math.sin(a) * .47, .5 + .5 * Math.cos(a)]); edgeBottom.push(bottomCenter + 1 + i); }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    faces.push(0, edgeTop[i], edgeTop[j], bottomCenter, edgeBottom[j], edgeBottom[i]);
    faces.push(edgeTop[i], edgeBottom[i], edgeBottom[j], edgeTop[i], edgeBottom[j], edgeTop[j]);
  }
  mesh(material, verts, faces, uvs);
}

function oval(material, c, radii, normal = [0, 1, 0], slices = 6, latitudes = 2) {
  const n = unit(normal), ref = Math.abs(n[1]) > .93 ? [0, 0, 1] : [0, 1, 0], x = unit(cross(ref, n)), z = unit(cross(n, x));
  const vertices = [add(c, mul(n, -radii[1]))], uvs = [[.5, 1]], faces = [];
  for (let j = 1; j < latitudes; j++) for (let i = 0; i < slices; i++) {
    const t = Math.PI * j / latitudes, a = TAU * i / slices;
    vertices.push(add(c, add(mul(n, -Math.cos(t) * radii[1]), add(mul(x, Math.sin(t) * Math.cos(a) * radii[0]), mul(z, Math.sin(t) * Math.sin(a) * radii[2])))));
    uvs.push([i / slices, 1 - j / latitudes]);
  }
  const top = vertices.length; vertices.push(add(c, mul(n, radii[1]))); uvs.push([.5, 0]);
  for (let i = 0; i < slices; i++) {
    const q = (i + 1) % slices, last = 1 + (latitudes - 2) * slices;
    faces.push(0, 1 + q, 1 + i, last + i, last + q, top);
    for (let j = 0; j < latitudes - 2; j++) { const a = 1 + j * slices + i, b = 1 + j * slices + q; faces.push(a, b, b + slices, a, b + slices, a + slices); }
  }
  mesh(material, vertices, faces, uvs);
}

function tube(material, points, radii, sides = 5) {
  const vertices = [], uvs = [], faces = [], axes = [];
  for (let j = 0; j < points.length; j++) {
    const tangent = unit(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const ref = Math.abs(tangent[1]) > .92 ? [1, 0, 0] : [0, 1, 0], x = unit(cross(ref, tangent)), z = unit(cross(tangent, x));
    axes.push([x, z]);
    for (let i = 0; i < sides; i++) {
      const a = TAU * i / sides;
      vertices.push(add(points[j], add(mul(x, Math.cos(a) * radii[j]), mul(z, Math.sin(a) * radii[j]))));
      uvs.push([i / sides, j / Math.max(1, points.length - 1)]);
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides;
    faces.push(a, b, b + sides, a, b + sides, a + sides);
  }
  const low = vertices.length; vertices.push(points[0]); uvs.push([.5, 0]);
  const high = vertices.length; vertices.push(points.at(-1)); uvs.push([.5, 1]);
  const last = (points.length - 1) * sides;
  for (let i = 0; i < sides; i++) { const q = (i + 1) % sides; faces.push(low, q, i, high, last + i, last + q); }
  mesh(material, vertices, faces, uvs);
}
function stem(a, b, radius = .006, curve = [0, 0, 0], material = 0) {
  const mid = add(mix(a, b, .53), curve);
  tube(material, [a, mid, b], [radius, radius * .78, radius * .48], 5);
}

function radial(a, r = 1, y = 0) { return [Math.cos(a) * r, y, Math.sin(a) * r]; }
function basePoints(count, wide, rng) {
  const points = [];
  for (let i = 0; i < count; i++) {
    const a = i * 2.399963 + rng() * .7;
    const r = wide ? .22 + rng() * .12 : .045 + rng() * .10;
    points.push([Math.cos(a) * r + (wide ? (rng() - .5) * .10 : 0), .018, Math.sin(a) * r + (wide ? (rng() - .5) * .11 : 0)]);
  }
  return points;
}
function rosette(center, count, spec, rng, wide, { length = .30, width = .11, rise = .17, shape = spec.leaves } = {}) {
  for (let i = 0; i < count; i++) {
    const a = rng() * TAU + i * 2.399963, len = length * (.78 + rng() * .42) * (wide ? 1.12 : 1);
    const base = add(center, radial(a, .025 + rng() * .035, .008 + rng() * .025));
    const tip = add(base, radial(a, len, rise * (.72 + rng() * .68)));
    ribbon(rng() < .23 ? 2 : 1, base, tip, width * (.83 + rng() * .32), shape, { arch: .025 + rng() * .035 });
    if (i % 4 === 0) stem(base, mix(base, tip, .32), .0028, [0, 0, 0], 0);
  }
}
function palmLeaf(center, angle, length, width, rng, spec, lobed = false) {
  const joint = add(center, radial(angle, length * .26, length * .18));
  stem(center, joint, .0045, radial(angle + .4, .012, .006), 0);
  const lobes = lobed ? 5 : 5;
  for (let i = 0; i < lobes; i++) {
    const a = angle + (i - (lobes - 1) / 2) * (lobed ? .48 : .60);
    const len = length * (i === Math.floor(lobes / 2) ? .68 : .48 + rng() * .12);
    const base = add(joint, radial(a, .012, 0));
    const tip = add(base, radial(a, len, length * (.15 + rng() * .13)));
    ribbon(rng() < .25 ? 2 : 1, base, tip, width * (i === Math.floor(lobes / 2) ? .72 : .60), lobed ? 'lobed' : 'lance', { arch: .035 });
  }
}
function fernFrond(center, angle, length, rng) {
  const tip = add(center, radial(angle, length, length * .40));
  stem(center, tip, .005, radial(angle + 1.1, .014, 0), 0);
  const along = sub(tip, center);
  for (let j = 0; j < 4; j++) for (const sign of [-1, 1]) {
    const t = .20 + j * .17, at = add(center, mul(along, t)), a = angle + sign * (.72 + j * .04);
    const base = add(at, [0, .008, 0]), end = add(at, radial(a, length * (.23 - j * .025), length * .10));
    ribbon((j + (sign > 0 ? 1 : 0)) % 4 ? 1 : 2, base, end, length * .16, 'lance', { arch: .024 });
  }
}

function frame(normal) {
  const n = unit(normal), ref = Math.abs(n[1]) > .93 ? [0, 0, 1] : [0, 1, 0], x = unit(cross(ref, n));
  return { n, x, z: unit(cross(n, x)) };
}
function burst(c, radius, petals, normal, mainMat, altMat, rng, { width = .72, cup = .12, kind = 'petal', centerMat = 5 } = {}) {
  const f = frame(normal);
  for (let i = 0; i < petals; i++) {
    const a = TAU * i / petals + (rng() - .5) * .12, dir = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)));
    const base = add(c, mul(dir, radius * .06)), tip = add(c, add(mul(dir, radius * (.92 + rng() * .12)), mul(f.n, radius * cup)));
    ribbon(i % 4 === 0 ? altMat : mainMat, base, tip, radius * width, kind, { normal: f.n, arch: radius * .12, thickness: radius * .055 });
  }
  oval(centerMat, add(c, mul(f.n, radius * .12)), [radius * .24, radius * .16, radius * .24], f.n, 6, 2);
}
function beadFloret(c, size, mat, alt, angle, rng, elongate = 1.5) {
  const n = unit([Math.cos(angle) * .38, .74, Math.sin(angle) * .38]);
  oval(rng() < .20 ? alt : mat, c, [size * .63, size * elongate, size * .68], n, 6, 2);
}
function peaFlower(c, size, normal, main, alt, rng) {
  const f = frame(normal), a = rng() * TAU;
  for (const side of [-1, 1]) {
    const dir = add(mul(f.x, Math.cos(a + side * .62)), mul(f.z, Math.sin(a + side * .62)));
    oval(side < 0 ? main : alt, add(c, add(mul(dir, size * .27), mul(f.n, size * .12))),
      [size * .67, size * .33, size * .29], unit(add(f.n, mul(dir, .30))), 6, 2);
  }
  oval(main, add(c, mul(f.n, size * .18)), [size * .28, size * .35, size * .26], f.n, 6, 2);
}
function bell(material, c, direction, length, width, throatMat = 6) {
  const f = frame(direction), count = 7, vertices = [c], uvs = [[.5, 0]], faces = [];
  for (const [t, r] of [[.52, width * .52], [1, width]]) for (let i = 0; i < count; i++) {
    const a = TAU * i / count, q = add(add(c, mul(f.n, length * t)), add(mul(f.x, Math.cos(a) * r), mul(f.z, Math.sin(a) * r)));
    vertices.push(q); uvs.push([.5 + Math.cos(a) * .48, t]);
  }
  const mouth = vertices.length; vertices.push(add(c, mul(f.n, length))); uvs.push([.5, 1]);
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count, a = 1 + i, b = 1 + j, d = 1 + count + i, e = 1 + count + j;
    faces.push(0, a, b, a, d, e, a, e, b, mouth, 1 + count + j, 1 + count + i);
  }
  mesh(material, vertices, faces, uvs);
  oval(throatMat, add(c, mul(f.n, length * .97)), [width * .34, width * .045, width * .34], f.n, 6, 2);
}
function flowerSpur(c, radius, normal, main, rng) {
  const f = frame(normal);
  for (let i = 0; i < 5; i++) {
    const a = TAU * i / 5 + .2, dir = add(mul(f.x, Math.cos(a)), mul(f.z, Math.sin(a)));
    const base = add(c, mul(dir, radius * .13)), tip = add(c, add(mul(dir, radius * .72), mul(f.n, radius * .13)));
    ribbon(i % 3 ? main : 4, base, tip, radius * .58, 'petal', { normal: f.n, arch: radius * .10, thickness: radius * .045 });
    const spurTip = add(c, add(mul(dir, -radius * 1.15), mul(f.n, -radius * .28)));
    ribbon(1, add(c, mul(dir, -radius * .05)), spurTip, radius * .19, 'narrow', { normal: f.n, arch: radius * .035, thickness: radius * .035 });
  }
  oval(5, add(c, mul(f.n, radius * .09)), [radius * .20, radius * .13, radius * .20], f.n, 6, 2);
}
function bleedingFlower(c, size, main, light) {
  const base = add(c, [0, size * .20, 0]), tip = add(c, [0, -size * .78, 0]);
  ribbon(main, base, tip, size * 1.15, 'heart', { normal: [0, 0, 1], arch: size * .08, thickness: size * .06 });
  // Two ivory inner petals hang from the heart's cleft and make the distinctive lantern-like bloom.
  for (const sign of [-1, 1]) {
    const a = [sign * size * .025, -size * .06, size * .040], b = [sign * size * .050, -size * .54, size * .055];
    ribbon(light, add(c, a), add(c, b), size * .52, 'petal', { normal: [0, 0, 1], arch: size * .05, thickness: size * .04 });
  }
}

function spikePlant(spec, rng, wide, mode) {
  const count = mode === 'delphinium' ? (wide ? 5 : 4) : mode === 'nepeta' ? (wide ? 7 : 5) : (wide ? 6 : 4);
  const tiers = mode === 'nepeta' ? 5 : mode === 'farinacea' ? 7 : mode === 'delphinium' ? 5 : 6;
  const roots = basePoints(count, wide, rng), maxHeight = spec.height;
  rosette([0, .015, 0], mode === 'nepeta' ? (wide ? 17 : 14) : (wide ? 15 : 12), spec, rng, wide,
    { length: mode === 'nepeta' ? .34 : .30, width: mode === 'nepeta' ? .12 : .095, rise: mode === 'delphinium' ? .30 : .21, shape: spec.leaves });
  for (let i = 0; i < roots.length; i++) {
    const base = roots[i], height = maxHeight * (.82 + rng() * .16), a = rng() * TAU;
    const top = add(base, radial(a, .075 + rng() * .055, height));
    stem(base, top, mode === 'delphinium' ? .008 : .006, radial(a + 1, .018, 0), 0);
    for (let j = 0; j < tiers; j++) {
      const t = .52 + .45 * j / Math.max(1, tiers - 1), y = height * t, countAt = mode === 'farinacea' ? 2 : mode === 'delphinium' ? 3 : 3;
      for (let k = 0; k < countAt; k++) {
        const theta = a + k * TAU / countAt + (j % 2) * .46 + (rng() - .5) * .23;
        const c = add(base, radial(theta, .018 + rng() * .026, y));
        const size = (mode === 'delphinium' ? .022 : mode === 'nepeta' ? .018 : .019) * (.82 + rng() * .32);
        beadFloret(c, size, 3, 4, theta, rng, mode === 'nepeta' ? 1.25 : 1.7);
      }
    }
    if (mode === 'delphinium') for (let j = 0; j < 1; j++) {
      const y = .22 + j * .15, side = j % 2 ? -1 : 1, c = add(base, [side * .012, y, 0]);
      palmLeaf(c, a + j * 1.2, .19 + rng() * .06, .085, rng, spec, true);
    }
  }
}

function shrubPlant(spec, rng, wide) {
  const count = wide ? 5 : 4, roots = basePoints(count, wide, rng);
  rosette([0, .018, 0], wide ? 16 : 14, spec, rng, wide, { length: .32, width: .115, rise: .15, shape: 'oval' });
  let flowerCount = 0;
  for (let i = 0; i < roots.length; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .07 + rng() * .07, .52 + rng() * .21));
    stem(base, tip, .007, radial(a + 1, .018, .025), 0);
    for (let j = 0; j < 2; j++) {
      const t = .28 + j * .32, at = mix(base, tip, t), side = a + (j % 2 ? 1 : -1) * (.68 + rng() * .27);
      const end = add(at, radial(side, .16 + rng() * .06, .05 + rng() * .05));
      stem(at, end, .0042, radial(side + .9, .012, .005), 0);
      const leafBase = mix(at, end, .52), leafTip = add(leafBase, radial(side + (j ? 1 : -1) * 1.15, .16 + rng() * .04, .025));
      ribbon(rng() < .25 ? 2 : 1, leafBase, leafTip, .072, 'oval', { arch: .018 });
      if (flowerCount < (wide ? 10 : 8) && (j === 1 || i % 2 === 0)) {
        const n = unit([.12 * Math.cos(side), .82, .55]);
        burst(end, .068 + rng() * .010, 5, n, 3, 4, rng, { width: .88, cup: .17, centerMat: 5 });
        flowerCount++;
      }
    }
  }
}

function monardaPlant(spec, rng, wide) {
  const count = wide ? 6 : 4, roots = basePoints(count, wide, rng);
  rosette([0, .02, 0], wide ? 16 : 13, spec, rng, wide, { length: .34, width: .135, rise: .20, shape: 'oval' });
  for (let i = 0; i < roots.length; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .09, .76 + rng() * .12));
    stem(base, tip, .007, radial(a + .5, .02, .01), 0);
    for (let j = 0; j < 2; j++) {
      const at = mix(base, tip, .30 + j * .22), side = a + j * 2.25 + 1.1;
      const end = add(at, radial(side, .16, .02));
      ribbon(1 + (j % 2), at, end, .10, 'oval', { arch: .02 });
    }
    const c = add(tip, [0, .01, 0]);
    const petals = wide ? 9 : 8;
    for (let j = 0; j < petals; j++) {
      const angle = TAU * j / petals + rng() * .2, dir = radial(angle, 1, (rng() - .5) * .45);
      const root = add(c, mul(dir, .018)), end = add(c, mul(dir, .13 + rng() * .025));
      ribbon(j % 4 ? 3 : 4, root, end, .042 + rng() * .010, 'narrow', { normal: [0, 1, .20], arch: .014, thickness: .0035 });
    }
    oval(3, c, [.034, .028, .034], [0, 1, .12], 7, 2);
    if (i % 2 === 0) {
      const bud = add(mix(base, tip, .75), radial(a + 1.7, .11, .015));
      stem(mix(base, tip, .70), bud, .0035, [0, 0, 0], 0);
      oval(3, bud, [.018, .025, .018], unit([0, 1, .2]), 6, 2);
    }
  }
}

function penstemonPlant(spec, rng, wide) {
  const count = wide ? 6 : 4, roots = basePoints(count, wide, rng);
  rosette([0, .018, 0], wide ? 15 : 12, spec, rng, wide, { length: .32, width: .09, rise: .22, shape: 'lance' });
  for (let i = 0; i < roots.length; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .06, .90 + rng() * .06));
    stem(base, tip, .0065, radial(a + .8, .015, 0), 0);
    const flowers = wide ? 6 : 5;
    for (let j = 0; j < flowers; j++) {
      const t = .54 + j * .075, side = a + (j % 2 ? 1 : -1) * (.38 + rng() * .20);
      const at = add(base, radial(side, .035 + rng() * .025, tip[1] * t));
      const dir = unit([Math.cos(side) * .22, -.82, .54 + Math.sin(side) * .18]);
      const start = add(at, [0, .006, 0]);
      bell(j % 4 ? 3 : 4, start, dir, .083 + rng() * .018, .034 + rng() * .006, 6);
      // The digitalis-like open lip is not shared: these are smooth, pale tubular penstemon bells.
      oval(4, add(start, mul(dir, .083)), [.012, .008, .012], dir, 5, 2);
    }
  }
}

function delphiniumPlant(spec, rng, wide) { spikePlant(spec, rng, wide, 'delphinium'); }

function lupinePlant(spec, rng, wide) {
  const stems = wide ? 4 : 3, roots = basePoints(stems, wide, rng);
  const fans = wide ? 5 : 4;
  for (let i = 0; i < fans; i++) palmLeaf(add([0, .018, 0], radial(rng() * TAU, .08 + rng() * .08, 0)), rng() * TAU, .34 + rng() * .12, .075, rng, spec, false);
  for (let i = 0; i < stems; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .055, .94 + rng() * .03));
    stem(base, tip, .007, radial(a + .4, .012, .01), 0);
    const tiers = wide ? 5 : 6;
    for (let j = 0; j < tiers; j++) for (let k = 0; k < 2; k++) {
      const t = .55 + j * .057, angle = a + (k ? 1 : -1) * (.48 + rng() * .16);
      const c = add(base, radial(angle, .025 + rng() * .018, tip[1] * t));
      peaFlower(c, .043, unit([.12 * Math.cos(angle), .84, .42 + .12 * Math.sin(angle)]), 3, 4, rng);
    }
  }
}

function hollyhockPlant(spec, rng, wide) {
  const stems = wide ? 3 : 2, roots = basePoints(stems, wide, rng);
  rosette([0, .02, 0], wide ? 12 : 10, spec, rng, wide, { length: .39, width: .19, rise: .14, shape: 'lobed' });
  for (let i = 0; i < stems; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .055, .96 + rng() * .02));
    stem(base, tip, .009, radial(a + .5, .014, 0), 0);
    for (let j = 0; j < 3; j++) {
      const at = add(base, radial(a, .018, .34 + j * .19)), side = a + (j % 2 ? 1 : -1) * (.28 + rng() * .12);
      const end = add(at, radial(side, .13 + rng() * .04, .04));
      if (j < 2) ribbon(1 + (j % 2), at, end, .16, 'lobed', { arch: .025 });
      const n = unit([.20 * Math.cos(side), .82, .55 + .12 * Math.sin(side)]), c = add(at, radial(side, .045, .035));
      burst(c, .095 + rng() * .015, 5, n, 3, 4, rng, { width: .92, cup: .08, centerMat: 5 });
    }
  }
}

function foxglovePlant(spec, rng, wide) {
  const stems = wide ? 5 : 4, roots = basePoints(stems, wide, rng);
  rosette([0, .016, 0], wide ? 17 : 14, spec, rng, wide, { length: .36, width: .145, rise: .25, shape: 'scallop' });
  for (let i = 0; i < stems; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .055, .93 + rng() * .04));
    stem(base, tip, .006, radial(a + .8, .012, .01), 0);
    const bells = wide ? 6 : 5;
    for (let j = 0; j < bells; j++) {
      const t = .55 + j * .071, side = a + (j % 2 ? 1 : -1) * (.37 + rng() * .18), at = add(base, radial(side, .038, tip[1] * t));
      const dir = unit([Math.cos(side) * .30, -.80, .50 + Math.sin(side) * .18]), start = add(at, [0, .004, 0]);
      bell(j % 4 ? 3 : 4, start, dir, .093 + rng() * .012, .039 + rng() * .005, 6);
      // A few raised wine-pink freckles on each visible face identify the foxglove's spotted throat.
      const face = unit([.22, .35, 1]);
      for (let k = 0; k < 3; k++) {
        const spot = add(start, add(mul(dir, .034 + k * .016), mul(face, .027)));
        oval(6, spot, [.0065, .0048, .0045], face, 5, 2);
      }
    }
  }
}

function columbinePlant(spec, rng, wide) {
  const stems = wide ? 5 : 4, roots = basePoints(stems, wide, rng);
  rosette([0, .018, 0], 6, spec, rng, wide, { length: .25, width: .105, rise: .13, shape: 'lobed' });
  for (let i = 0; i < (wide ? 4 : 4); i++) palmLeaf(add([0, .018, 0], radial(rng() * TAU, .055 + rng() * .07, 0)), rng() * TAU, .30 + rng() * .08, .095, rng, spec, true);
  for (let i = 0; i < stems; i++) {
    const base = roots[i], a = rng() * TAU, tip = add(base, radial(a, .08, .70 + rng() * .12));
    stem(base, tip, .0054, radial(a + .7, .012, .01), 0);
    const normal = unit([Math.cos(a) * .18, .72, .68 + Math.sin(a) * .16]);
    flowerSpur(tip, .098 + rng() * .008, normal, 3, rng);
    for (let j = 0; j < 2; j++) {
      const b = add(mix(base, tip, .35 + j * .16), radial(a + j * 1.4, .10, .04));
      ribbon(1, mix(base, tip, .31 + j * .14), b, .055, 'lobed', { arch: .015 });
    }
  }
}

function bleedingHeartPlant(spec, rng, wide) {
  const branches = wide ? 4 : 3, roots = basePoints(branches, wide, rng);
  for (let i = 0; i < 4; i++) fernFrond(add([0, .02, 0], radial(rng() * TAU, .07 + rng() * .06, 0)), rng() * TAU, .32 + rng() * .10, rng);
  for (let i = 0; i < branches; i++) {
    const base = roots[i], a = rng() * TAU;
    const p1 = add(base, radial(a, .11, .48)), p2 = add(base, radial(a + .26, .29, .74 + rng() * .07)), p3 = add(base, radial(a + .58, .42, .55));
    stem(base, p1, .006, radial(a + 1, .016, .04), 0);
    stem(p1, p2, .005, radial(a + 1.2, .012, -.025), 0);
    stem(p2, p3, .0042, radial(a + .7, .01, -.05), 0);
    const flowerN = 3;
    for (let j = 0; j < flowerN; j++) {
      const t = .20 + j * (.60 / Math.max(1, flowerN - 1)), c = t < .5 ? mix(p1, p2, t * 2) : mix(p2, p3, (t - .5) * 2);
      const drop = .085 + rng() * .025, flowerBase = add(c, [0, -.005, .012]);
      stem(c, add(flowerBase, [0, -drop * .45, .01]), .0025, [0, 0, 0], 0);
      bleedingFlower(add(flowerBase, [0, -drop * .44, .012]), .092 + rng() * .008, j % 3 ? 3 : 4, 4);
    }
  }
}

function fitToCatalog(row, parts) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [Number(row.w), Number(row.h), Number(row.d)], scale = target.map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = unit(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

function materialsFor(spec, key) {
  const green = pigment(spec.leaf, spec.leafSat, .94), fresh = pigment(mix(spec.leaf, P.mint, .20), spec.leafSat * .84, 1.0);
  const stemGreen = pigment(mix(spec.leaf, P.teal, .25), spec.leafSat * .86, .74);
  const flower = pigment(spec.bloom, spec.bloomSat, 1.04);
  const alternate = pigment(mix(spec.bloom, spec.alt, .28), Math.max(1.8, spec.bloomSat * .86), 1.02);
  const pollen = pigment(mix(P.butter, P.brass, .22), 2.35, .94);
  const throat = pigment(mix(P.navy, P.clay, .30), 1.8, .65);
  const ivory = pigment(mix(P.blush, P.ivory, .45), 1.65, 1.02);
  return [
    { name: `${key} supple stems`, color: stemGreen, texture: 0 },
    { name: `${key} mature green leaves`, color: green, texture: 0 },
    { name: `${key} fresh leaf variation`, color: fresh, texture: 0 },
    { name: `${key} signature flowers`, color: flower, texture: 1 },
    { name: `${key} petal variation`, color: alternate, texture: 1 },
    { name: `${key} pollen centres`, color: pollen, texture: 1 },
    { name: `${key} flower throats and markings`, color: throat, texture: 1 },
    { name: `${key} pale inner petals`, color: ivory, texture: 1 },
  ];
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(k) || row.name.includes(SPECIES[k].kr));
  if (!key) throw new Error(`nat003: unknown species in ${row.short}`);
  const spec = SPECIES[key], wide = /넓게 퍼진 비대칭/.test(row.name);
  const rng = seeded(`${key}:${row.name}:${row.short}`), start = allParts().length;
  switch (spec.kind) {
    case 'spikes': spikePlant(spec, rng, wide, key === 'salvia-farinacea' ? 'farinacea' : 'nemorosa'); break;
    case 'shrub': shrubPlant(spec, rng, wide); break;
    case 'nepeta': spikePlant(spec, rng, wide, 'nepeta'); break;
    case 'monarda': monardaPlant(spec, rng, wide); break;
    case 'penstemon': penstemonPlant(spec, rng, wide); break;
    case 'delphinium': delphiniumPlant(spec, rng, wide); break;
    case 'lupine': lupinePlant(spec, rng, wide); break;
    case 'hollyhock': hollyhockPlant(spec, rng, wide); break;
    case 'foxglove': foxglovePlant(spec, rng, wide); break;
    case 'columbine': columbinePlant(spec, rng, wide); break;
    case 'bleeding-heart': bleedingHeartPlant(spec, rng, wide); break;
  }
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} POSITION points exceeds 2500`);
  fitToCatalog(row, parts);
  return {
    materials: materialsFor(spec, key),
    textures: await sharedTextures(),
    bake: { rays: 28, far: Math.max(.025, Math.min(.12, Number(row.h) * .12)), strength: .27 },
  };
}
