// 화단 초화: twelve species, two seeded catalog habits, one opaque botanical atlas.
// Solid curved leaves, cupped corollas, rounded inflorescences. No alpha cards or ground mats.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const dot = (a, b) => a.reduce((n, v, k) => n + v * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const radial = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
function random(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function pigment(c, saturation = 2, value = 1) {
  const mean = c.reduce((n, v) => n + v, 0) / 3;
  return c.map(v => Math.max(0, Math.min(255, (mean + (v - mean) * saturation) * value)));
}

// Every pigment is derived from the house PALETTE. The texture stores sRGB, so
// the material needs no colour factors that would wash out the original hues.
const COLORS = [
  pigment(mix(P.sage, P.teal, .12), 2.7, .76),
  pigment(mix(P.sage, P.teal, .04), 2.7, .84),
  pigment(mix(P.sage, P.teal, .32), 2.5, .70),
  pigment(mix(P.sage, P.teal, .10), 2.5, .65),
  pigment(P.blush, 2.25, 1.00),                              // New Guinea pink
  pigment(mix(P.blush, P.lilac, .12), 2.45, .99),             // balsam rose pink
  pigment(mix(P.blush, P.lilac, .20), 2.55, .88),             // cockscomb rose
  pigment(mix(P.lilac, P.blush, .25), 2.65, .86),             // globe amaranth purple
  pigment(mix(P.blush, P.clay, .36), 2.75, .94),              // scarlet salvia coral
  pigment(mix(P.lilac, P.blush, .10), 2.35, .95),             // verbena violet
  mix(P.ivory, P.cream, .30),                                // white sweet alyssum
  pigment(mix(P.sky, P.navy, .20), 2.65, 1.01),              // blue lobelia
  pigment(mix(P.butter, P.clay, .45), 2.50, .93),             // calendula golden orange
  pigment(mix(P.sky, P.navy, .14), 2.2, .98),                // cornflower blue
  pigment(mix(P.butter, P.brass, .16), 2.45, .97),            // golden pollen
  pigment(mix(P.peach, P.brass, .26), 2.40, .98),            // warm feather celosia
];
let atlasPromise;
function atlas() {
  return atlasPromise ??= texture(256, (u, v) => {
    const tile = Math.min(3, Math.floor(v * 4)) * 4 + Math.min(3, Math.floor(u * 4));
    const x = u * 4 % 1, y = v * 4 % 1;
    let k = .98 + .012 * Math.sin(x * 93 + y * 29) * Math.sin(y * 67);
    if (tile < 4) {
      const midrib = Math.exp(-(((x - .5) / .018) ** 2));
      const vein = Math.max(0, Math.cos((y * 5.5 - Math.abs(x - .5) * 2.3) * TAU)) ** 16;
      k *= .92 + .07 * Math.sin(x * Math.PI) + .07 * midrib + .04 * vein;
    } else if (tile === 14) {
      const dx = (x * 9 + (Math.floor(y * 9) % 2) * .5) % 1 - .5, dy = y * 9 % 1 - .5;
      k *= dx * dx + dy * dy < .055 ? .82 : 1;
    } else if (tile === 7 || tile === 15 || tile === 6) {
      const scales = Math.max(0, Math.sin(x * TAU * 8 + Math.sin(y * TAU * 4))) ** 12;
      k *= .94 + .06 * y + .04 * scales;
    } else {
      const r = Math.hypot(x - .5, y - .5), a = Math.atan2(y - .5, x - .5);
      const striae = Math.max(0, Math.cos(a * 25 + r * 18)) ** 14;
      const dots = Math.sin(x * 79 + y * 43) * Math.sin(y * 83) > .93 ? .035 : 0;
      k *= .94 + .06 * Math.min(1, r * 2) + .025 * striae - dots;
    }
    return mul(COLORS[tile], k);
  }, { quality: 88 });
}
function uv(tile, u, v) { return [((tile % 4) * 64 + 2 + u * 60) / 256, (Math.floor(tile / 4) * 64 + 2 + v * 60) / 256]; }
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function frame(axis) {
  const n = unit(axis), x = unit(cross(Math.abs(n[1]) > .93 ? [0, 0, 1] : [0, 1, 0], n));
  return { n, x, z: cross(n, x) };
}
function local(c, f, x, z, h) { return add(c, add(mul(f.x, x), add(mul(f.z, z), mul(f.n, h)))); }

// Normal-guided winding is checked per triangle so both sides of every opaque
// shell remain visible. Each botanical piece keeps its own tight box for the bake.
function mesh(vertices, normals, coords, faces, tile) {
  const indices = [];
  for (let i = 0; i < faces.length; i += 3) {
    const [a, b, c] = faces.slice(i, i + 3), n = cross(sub(vertices[b], vertices[a]), sub(vertices[c], vertices[a]));
    indices.push(...(dot(n, add(normals[a], add(normals[b], normals[c]))) < 0 ? [a, c, b] : [a, b, c]));
  }
  const positions = vertices.flat(), part = { material: 0, positions, normals: normals.flatMap(unit), uvs: coords.flatMap(([u, v]) => uv(tile, u, v)), indices, box: bounds(positions) };
  allParts().push(part); return part;
}
function stem(a, b, radius, tile = 3, bend = 0) {
  const f = frame(sub(b, a)), rings = bend ? 3 : 2, sides = 5, vertices = [], normals = [], coords = [], faces = [];
  for (let j = 0; j < rings; j++) {
    const t = j / (rings - 1), c = add(mix(a, b, t), mul(f.x, Math.sin(t * Math.PI) * bend));
    for (let k = 0; k < sides; k++) {
      const angle = TAU * k / sides, n = add(mul(f.x, Math.cos(angle)), mul(f.z, Math.sin(angle)));
      vertices.push(add(c, mul(n, radius * (1 - .30 * t)))); normals.push(n); coords.push([k / sides, t]);
    }
  }
  const bottom = vertices.length, top = bottom + 1;
  vertices.push(a, b); normals.push(mul(f.n, -1), f.n); coords.push([.5, 0], [.5, 1]);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides, last = (rings - 1) * sides;
    faces.push(bottom, k, next, top, last + k, last + next);
    for (let j = 0; j < rings - 1; j++) {
      const a = j * sides + k, b = j * sides + next;
      faces.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  return mesh(vertices, normals, coords, faces, tile);
}
function oval(c, rx, ry, rz, tile, axis = [0, 1, 0], sides = 6, rings = 2) {
  const f = frame(axis), vertices = [add(c, mul(f.n, -ry))], normals = [mul(f.n, -1)], coords = [[.5, 0]], faces = [];
  for (let j = 1; j <= rings; j++) for (let k = 0; k < sides; k++) {
    const t = Math.PI * j / (rings + 1), a = TAU * k / sides, x = Math.sin(t) * Math.cos(a), z = Math.sin(t) * Math.sin(a), y = -Math.cos(t);
    vertices.push(local(c, f, x * rx, z * rz, y * ry)); normals.push(add(mul(f.x, x / rx), add(mul(f.z, z / rz), mul(f.n, y / ry)))); coords.push([k / sides, j / (rings + 1)]);
  }
  const top = vertices.length; vertices.push(add(c, mul(f.n, ry))); normals.push(f.n); coords.push([.5, 1]);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides, last = 1 + (rings - 1) * sides;
    faces.push(0, k + 1, next + 1, top, last + k, last + next);
    for (let j = 0; j < rings - 1; j++) {
      const a = 1 + j * sides + k, b = 1 + j * sides + next;
      faces.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }
  return mesh(vertices, normals, coords, faces, tile);
}

// Closed two-sided lenses: the entire signed outline is sampled, not a half leaf.
function leaf(base, angle, length, width, tile, kind = 'lance', lift = .25) {
  const along = unit(radial(angle, 1, lift)), side = radial(angle + Math.PI / 2, 1), normal = unit(cross(side, along));
  const count = kind === 'serrate' || kind === 'heart' ? 12 : 10, vertices = [], normals = [], coords = [], faces = [];
  const at = (x, t, depth) => add(base, add(mul(along, t * length), add(mul(side, x * width / 2), add(mul(normal, Math.sin(t * Math.PI) * width * .12 + depth), [0, -length * .10 * t * t, 0]))));
  for (const sign of [1, -1]) {
    const offset = vertices.length;
    vertices.push(at(0, .48, width * (sign > 0 ? .09 : -.035))); normals.push(mul(normal, sign)); coords.push([.5, .48]);
    for (let k = 0; k < count; k++) {
      const a = TAU * k / count; let t = (1 - Math.cos(a)) / 2, x = Math.sin(a);
      if (kind === 'lance') x = Math.sign(x) * Math.abs(x) ** 1.45;
      if (kind === 'spoon') x *= .60 + .48 * t;
      if (kind === 'heart') { x *= (1.13 - .35 * t) * (x > 0 ? 1.10 : .88); t += .12 * Math.max(0, Math.cos(a)) ** 7; }
      if (kind === 'serrate') x *= k % 2 ? 1 : .87;
      vertices.push(at(x, t, sign * width * .008)); normals.push(unit(add(mul(normal, sign), add(mul(side, x * .25), mul(along, (t - .5) * .22))))); coords.push([.5 + x * .43, t]);
    }
    for (let k = 0; k < count; k++) faces.push(offset, offset + 1 + k, offset + 1 + (k + 1) % count);
  }
  const back = count + 1;
  for (let k = 0; k < count; k++) { const a = k + 1, b = (k + 1) % count + 1; faces.push(a, b, b + back, a, b + back, a + back); }
  return mesh(vertices, normals, coords, faces, tile);
}

function petal(c, axis, length, width, angle, tile, cup = .12, pointed = false) {
  const f = frame(axis), d = add(mul(f.x, Math.cos(angle)), mul(f.z, Math.sin(angle))), side = add(mul(f.x, -Math.sin(angle)), mul(f.z, Math.cos(angle)));
  const count = 10, vertices = [], normals = [], coords = [], faces = [];
  const at = (x, t, h) => add(c, add(mul(d, t * length), add(mul(side, x * width / 2), mul(f.n, length * cup * t * t + h))));
  for (const sign of [1, -1]) {
    const offset = vertices.length;
    vertices.push(at(0, .50, sign * length * .014)); normals.push(mul(f.n, sign)); coords.push([.5, .5]);
    for (let k = 0; k < count; k++) {
      const a = TAU * k / count, t = (1 - Math.cos(a)) / 2, x = Math.sin(a) * (pointed ? 1.3 - t * .7 : .72 + .40 * t);
      vertices.push(at(x, t, sign * length * .004)); normals.push(unit(add(mul(f.n, sign), mul(d, -.16 * t)))); coords.push([.5 + x * .44, t]);
    }
    for (let k = 0; k < count; k++) faces.push(offset, offset + k + 1, offset + (k + 1) % count + 1);
  }
  const back = count + 1;
  for (let k = 0; k < count; k++) { const a = k + 1, b = (k + 1) % count + 1; faces.push(a, b, b + back, a, b + back, a + back); }
  return mesh(vertices, normals, coords, faces, tile);
}

// A low-cost connected shell, for many tiny opaque florets. Shallow scallops
// preserve petals; a smaller throat and raised rim give every bloom real depth.
function corolla(c, axis, radius, lobes, tile, { phase = 0, cup = .16, inner = .42, style = 'round', tiny = false } = {}) {
  const f = frame(axis), steps = style === 'fringe' || style === 'lobelia' ? 6 : tiny ? 4 : 5, count = lobes * steps;
  const vertices = [], normals = [], coords = [], faces = [];
  for (const sign of [1, -1]) {
    const offset = vertices.length;
    vertices.push(add(c, mul(f.n, sign * radius * .025))); normals.push(mul(f.n, sign)); coords.push([.5, .5]);
    for (let k = 0; k < count; k++) {
      const a = TAU * k / count + phase, petalIndex = Math.floor(k / steps);
      const pattern = style === 'fringe' ? [inner, .83, 1, .87, 1, .83] : steps === 6 ? [inner, .78, .95, 1, .95, .78] : steps === 5 ? [inner, .87, .99, .99, .87] : [inner, .91, 1, .91];
      const r = radius * pattern[k % steps] * (style === 'lobelia' && petalIndex < 2 ? .52 : 1);
      const x = Math.cos(a) * r, z = Math.sin(a) * r, h = radius * cup * (r / radius) ** 2 + sign * radius * .008;
      vertices.push(local(c, f, x, z, h)); normals.push(unit(add(mul(f.n, sign), add(mul(f.x, -x / radius * .18), mul(f.z, -z / radius * .18))))); coords.push([.5 + x / radius * .46, .5 + z / radius * .46]);
    }
    for (let k = 0; k < count; k++) faces.push(offset, offset + k + 1, offset + (k + 1) % count + 1);
  }
  const back = count + 1;
  for (let k = 0; k < count; k++) { const a = k + 1, b = (k + 1) % count + 1; faces.push(a, b, b + back, a, b + back, a + back); }
  return mesh(vertices, normals, coords, faces, tile);
}
function pollen(c, axis, r, tile = 14) { return oval(add(c, mul(unit(axis), r * .07)), r * .18, r * .11, r * .18, tile, axis, 6, 1); }

function crest(c, S, r, phase) {
  const f = frame([Math.sin(phase) * .12, 1, Math.cos(phase) * .12]), sides = 16, vertices = [], normals = [], coords = [], faces = [];
  const profile = [[0, .25], [.24, .52], [.65, .90], [.93, 1], [1, .87]];
  for (let j = 0; j < profile.length; j++) for (let k = 0; k < sides; k++) {
    const a = TAU * k / sides, [h, spread] = profile[j], fold = 1 + .08 * Math.cos(a * 5 + phase);
    const x = Math.cos(a) * r * S * spread * fold, z = Math.sin(a) * r * S * .32 * spread;
    const y = h * .245 + (j > 2 ? .026 * Math.sin(a * 5 + phase) : 0);
    vertices.push(local(c, f, x, z, y)); normals.push(unit(add(mul(f.x, Math.cos(a) * .7), add(mul(f.z, Math.sin(a) * 1.5), mul(f.n, j > 2 ? .55 : -.25))))); coords.push([k / sides, j / (profile.length - 1)]);
  }
  const bottom = vertices.length, top = bottom + 1;
  vertices.push(c, add(c, mul(f.n, .23))); normals.push(mul(f.n, -1), f.n); coords.push([.5, 0], [.5, 1]);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides, last = (profile.length - 1) * sides;
    faces.push(bottom, k, next, top, last + k, last + next);
    for (let j = 0; j < profile.length - 1; j++) { const a = j * sides + k, b = j * sides + next; faces.push(a, b, b + sides, a, b + sides, a + sides); }
  }
  mesh(vertices, normals, coords, faces, 6);
}
function plume(a, b, radius, tile, phase) {
  const f = frame(sub(b, a)), profile = [.10, .82, 1, .76, .39, .025], sides = 7, vertices = [], normals = [], coords = [], faces = [];
  for (let j = 0; j < profile.length; j++) {
    const t = j / (profile.length - 1), c = mix(a, b, t);
    for (let k = 0; k < sides; k++) {
      const angle = TAU * k / sides, radial = add(mul(f.x, Math.cos(angle)), mul(f.z, Math.sin(angle)));
      vertices.push(add(c, mul(radial, radius * profile[j] * (1 + .055 * Math.sin(phase + angle * 3 + t * 11)))));
      normals.push(unit(add(radial, mul(f.n, t * .7 - .24)))); coords.push([k / sides, t]);
    }
  }
  const bottom = vertices.length, top = bottom + 1;
  vertices.push(a, b); normals.push(mul(f.n, -1), f.n); coords.push([.5, 0], [.5, 1]);
  for (let k = 0; k < sides; k++) {
    const next = (k + 1) % sides, last = (profile.length - 1) * sides;
    faces.push(bottom, k, next, top, last + k, last + next);
    for (let j = 0; j < profile.length - 1; j++) { const a = j * sides + k, b = j * sides + next; faces.push(a, b, b + sides, a, b + sides, a + sides); }
  }
  return mesh(vertices, normals, coords, faces, tile);
}

const SPECIES = [
  { name: '뉴기니봉선화', key: 'impatiens-hawkeri', mode: 'hawkeri', tile: 4, green: 2, leaf: 'serrate', width: .14, leafLength: .27, stems: 5, radius: .17, top: .76, reach: .20, phase: .22 },
  { name: '봉선화', key: 'impatiens-balsamina', mode: 'balsam', tile: 5, green: 0, leaf: 'lance', width: .11, leafLength: .27, stems: 3, radius: .205, top: .83, reach: .235, phase: 1.06 },
  { name: '사계베고니아', key: 'begonia', mode: 'begonia', tile: 4, green: 1, leaf: 'heart', width: .22, leafLength: .22, stems: 5, radius: .125, top: .72, reach: .19, phase: 2.23 },
  { name: '맨드라미 볏형', key: 'celosia-cristata', mode: 'crest', tile: 6, green: 0, leaf: 'lance', width: .13, leafLength: .28, stems: 3, radius: .20, top: .70, reach: .24, phase: 2.91 },
  { name: '깃털맨드라미', key: 'celosia-plumosa', mode: 'plume', tile: 15, green: 1, leaf: 'lance', width: .11, leafLength: .28, stems: 3, radius: .125, top: .96, reach: .22, phase: 3.67 },
  { name: '천일홍', key: 'gomphrena-globosa', mode: 'globe', tile: 7, green: 0, leaf: 'oval', width: .15, leafLength: .24, stems: 4, radius: .125, top: .82, reach: .22, phase: 4.21 },
  { name: '샐비어', key: 'salvia-splendens', mode: 'salvia', tile: 8, green: 1, leaf: 'serrate', width: .18, leafLength: .26, stems: 3, radius: .10, top: .94, reach: .18, phase: 4.83 },
  { name: '버베나', key: 'verbena-x-hybrida', mode: 'verbena', tile: 9, green: 0, leaf: 'serrate', width: .12, leafLength: .22, stems: 3, radius: .10, top: .77, reach: .23, phase: 5.43 },
  { name: '스위트앨리섬', key: 'lobularia-maritima', mode: 'alyssum', tile: 10, green: 1, leaf: 'spoon', width: .075, leafLength: .16, stems: 4, radius: .09, top: .68, reach: .20, phase: .76 },
  { name: '로벨리아', key: 'lobelia-erinus', mode: 'lobelia', tile: 11, green: 0, leaf: 'spoon', width: .075, leafLength: .19, stems: 4, radius: .125, top: .73, reach: .24, phase: 1.73 },
  { name: '금잔화', key: 'calendula-officinalis', mode: 'calendula', tile: 12, green: 1, leaf: 'spoon', width: .15, leafLength: .25, stems: 3, radius: .255, top: .83, reach: .22, phase: 2.56 },
  { name: '수레국화', key: 'centaurea-cyanus', mode: 'cornflower', tile: 13, green: 0, leaf: 'lance', width: .11, leafLength: .30, stems: 3, radius: .22, top: .85, reach: .25, phase: 3.39 },
];

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k]))), max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => +v / (max[k] - min[k])), origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = n[k]; }
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const speciesName = row.name.split('·')[0].trim(), s = SPECIES.find(s => s.name === speciesName);
  if (!s) throw Error(`nat029 unknown species: ${row.name}`);
  const wide = /넓게|비대칭/.test(row.name), rng = random(`${s.key}|${row.short}|${wide ? 'spread' : 'compact'}`), rand = (a, b) => a + (b - a) * rng();
  const start = allParts().length, S = Math.min(+row.w, +row.d) / +row.h, phase = s.phase + rand(-.28, .28);
  const low = ['verbena', 'alyssum', 'lobelia', 'begonia', 'hawkeri'].includes(s.mode);
  const count = s.stems + (wide && s.mode !== 'calendula' ? 1 : 0), sites = [];
  const flowerNormal = (angle, tilt = .40) => unit([Math.cos(angle) * tilt, .86, .55 + Math.sin(angle) * tilt]);
  for (let i = 0; i < count; i++) {
    const angle = phase + i * 2.399963 + rand(-.18, .18), reach = S * s.reach * (i === 0 && low ? .14 : rand(.85, 1.12)) * (wide ? 1.22 : 1);
    const root = radial(angle + .6, S * (wide ? .10 : .035) * (i % 2 ? 1 : .55), 0);
    const y = s.top * (i === 0 ? 1.06 : rand(s.mode === 'alyssum' || s.mode === 'verbena' ? .94 : .85, 1.0)) * (wide && i === count - 1 ? (s.mode === 'alyssum' || s.mode === 'verbena' ? .93 : .83) : 1);
    const top = radial(angle, reach, y);
    if (wide && i % 2) { top[0] += S * .055; top[2] -= S * .035; }
    const stemRadius = S * (s.mode === 'crest' || s.mode === 'balsam' ? .010 : .007);
    stem(root, top, stemRadius, 3, S * rand(-.012, .012));
    sites.push({ root, top, angle });
    const tiers = low ? 2 : s.mode === 'salvia' || s.mode === 'plume' ? 2 : 3;
    for (let j = 0; j < tiers; j++) {
      const t = low ? .28 + j * .22 : .13 + j * .17, at = mix(root, top, t), a = angle + j * 1.97;
      const pair = s.mode === 'begonia' || s.mode === 'cornflower' || s.mode === 'crest' ? 1 : 2;
      for (let side = 0; side < pair; side++) {
        const tile = (i + j + side) % 5 === 0 ? 1 : s.green;
        leaf(at, a + side * Math.PI, S * s.leafLength * (1 - j * .12) * rand(.92, 1.06), S * s.width * (1 - j * .08), tile, s.leaf, low ? rand(.25, .50) : rand(.30, .55));
      }
    }
  }
  // A leafy lower skirt supplies the original plant's volume without a backing disc.
  const basalCount = s.mode === 'begonia' ? 9 : s.mode === 'lobelia' || s.mode === 'alyssum' || s.mode === 'cornflower' ? 8 : 6;
  for (let i = 0; i < basalCount; i++) {
    const angle = phase + i * 2.399963, base = add(sites[i % count].root, radial(angle, S * .015, low ? .07 : .025));
    leaf(base, angle, S * s.leafLength * rand(.96, 1.15), S * s.width * (s.mode === 'hawkeri' ? 1.16 : 1), i % 4 === 0 ? 1 : s.green, s.leaf, low ? rand(.32, .65) : rand(.25, .45));
  }

  for (let i = 0; i < sites.length; i++) {
    const { root, top, angle } = sites[i], R = S * s.radius * rand(.94, 1.06), normal = flowerNormal(angle, low ? .23 : .42);
    if (s.mode === 'hawkeri' || s.mode === 'balsam' || s.mode === 'begonia') {
      const petals = s.mode === 'begonia' ? 4 : 5;
      oval(add(top, mul(normal, -R * .07)), R * .24, R * .15, R * .24, s.green, normal, 5, 1);
      for (let k = 0; k < petals; k++) {
        const a = angle + TAU * k / petals, size = s.mode === 'begonia' && k % 2 ? .77 : 1;
        petal(top, normal, R * size, R * (s.mode === 'balsam' ? .94 : 1.10) * size, a, s.tile, s.mode === 'balsam' ? .42 : .16);
      }
      if (s.mode === 'balsam') for (let k = 0; k < 4; k++) petal(add(top, mul(normal, R * .13)), normal, R * .62, R * .65, angle + .5 + k * TAU / 4, 5, .48);
      pollen(add(top, mul(normal, R * (s.mode === 'balsam' ? .18 : .05))), normal, R, 14);
      if (i === 0 || wide && i === 2) {
        const from = mix(root, top, .64), bud = add(from, radial(angle + 1, S * .09, .08));
        stem(from, bud, S * .0038); oval(bud, S * .023, S * .04, S * .023, s.tile, [0, 1, .2], 5, 2);
      }
    } else if (s.mode === 'crest') {
      crest(top, S, s.radius, angle);
      oval(add(top, [0, .035, 0]), S * .048, .07, S * .032, 6, [0, 1, 0], 6, 2);
      for (let j = 0; j < 5; j++) {
        const x = (j - 2) * R * .30, c = add(top, [x, .155 + Math.sin(j * 1.9 + angle) * .012, S * .039]);
        oval(c, R * .095, .070, R * .075, 6, [x * .65, .16, .018], 5, 2);
      }
    } else if (s.mode === 'plume') {
      plume(mix(root, top, .64), add(top, [0, .055, 0]), S * .075, 15, angle);
      for (let j = 0; j < 7; j++) {
        const t = .40 + j * .078, at = mix(root, top, t), a = angle + j * 2.399963, reach = S * .26 * (1 - j * .10);
        const bud = add(at, radial(a, reach, .105));
        stem(at, bud, S * .0038);
        plume(add(bud, [0, -.05, 0]), add(bud, [0, .060 - j * .004, 0]), S * .045 * (1 - j * .07), 15, a);
      }
    } else if (s.mode === 'globe') {
      oval(top, R, R * 1.04, R, 7, [0, 1, 0], 8, 3);
      for (let j = 0; j < 7; j++) {
        const a = angle + j * 2.399963, h = -.55 + j * .16, reach = Math.sqrt(1 - h * h) * R * .91;
        const c = add(top, radial(a, reach, R * h));
        oval(c, R * .16, R * .19, R * .16, 7, unit(sub(c, top)), 5, 1);
        if (j % 2 === 0) corolla(add(c, mul(unit(sub(c, top)), R * .22)), unit(sub(c, top)), R * .23, 3, 7, { tiny: true, inner: .65, phase: a });
      }
      oval(add(top, [0, -R * .82, 0]), R * .34, R * .18, R * .34, s.green, [0, 1, 0], 5, 1);
    } else if (s.mode === 'salvia') {
      for (let j = 0; j < 4; j++) for (let side = 0; side < 2; side++) {
        const t = .52 + j * .125, at = mix(root, top, t), a = angle + side * Math.PI + j * 1.26, n = unit(radial(a, .84, .55));
        const c = add(at, mul(n, R * .56)), mouth = add(c, mul(n, R * .58));
        oval(c, R * .34, R * .68, R * .34, 8, n, 5, 2);
        corolla(mouth, n, R * .65, 3, 8, { tiny: true, cup: .16, inner: .5, phase: a });
      }
      oval(add(top, [0, .005, 0]), R * .23, R * .42, R * .23, 8, [0, 1, 0], 5, 2);
    } else if (s.mode === 'verbena' || s.mode === 'alyssum') {
      const florets = s.mode === 'verbena' ? 6 : 5, petals = s.mode === 'verbena' ? 5 : 4;
      for (let j = 0; j < florets; j++) {
        const a = angle + j * 2.399963, spread = j === 0 ? 0 : S * (s.mode === 'verbena' ? .12 : .095), n = flowerNormal(a, .20);
        const c = add(top, radial(a, spread, j === 0 ? .055 : rand(-.014, .035)));
        stem(mix(root, top, .81), c, S * .0032);
        corolla(c, n, R * rand(.92, 1.05), petals, s.tile, { phase: a, inner: .48, tiny: s.mode === 'alyssum' });
        pollen(c, n, R, 14);
      }
    } else if (s.mode === 'lobelia') {
      for (let j = 0; j < 3; j++) {
        const a = angle + j * 2.399963, n = flowerNormal(a, .38), c = add(top, radial(a, S * .10, j === 0 ? .04 : rand(-.02, .03)));
        stem(mix(root, top, .77), c, S * .0034);
        oval(add(c, mul(n, -R * .35)), R * .34, R * .32, R * .34, 11, n, 5, 2);
        corolla(c, n, R, 5, 11, { phase: a, cup: .30, inner: .48, tiny: true, style: 'lobelia' });
        pollen(c, n, R * .73, 10);
      }
    } else if (s.mode === 'calendula') {
      oval(add(top, mul(normal, -R * .11)), R * .28, R * .18, R * .28, s.green, normal, 6, 2);
      for (let ring = 0; ring < 2; ring++) {
        const petals = ring ? 8 : 12, r = R * (ring ? .72 : 1), c = add(top, mul(normal, R * (ring ? .12 : 0)));
        for (let j = 0; j < petals; j++) petal(c, normal, r, R * (ring ? .42 : .45), angle + (j + ring * .5) * TAU / petals, 12, ring ? .38 : .24);
      }
      pollen(add(top, mul(normal, R * .18)), normal, R * 1.1, 14);
    } else if (s.mode === 'cornflower') {
      oval(add(top, mul(normal, -R * .11)), R * .26, R * .25, R * .26, 0, normal, 6, 2);
      corolla(top, normal, R, 8, 13, { phase: angle, style: 'fringe', cup: .20, inner: .30 });
      corolla(add(top, mul(normal, R * .11)), normal, R * .56, 7, 13, { phase: angle + .23, tiny: true, cup: .35, inner: .48 });
      pollen(add(top, mul(normal, R * .18)), normal, R, 14);
      if (i === 1) {
        const from = mix(root, top, .60), bud = add(from, radial(angle + 1, S * .09, .13));
        stem(from, bud, S * .004); oval(bud, R * .15, R * .26, R * .15, 0, [0, 1, 0], 5, 2);
      }
    }
  }
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`${row.short}: ${points} points exceeds 2500`);
  fit(parts, row);
  return { materials: [{ name: 'nat029 opaque matte botanical atlas', texture: 0 }], textures: [await atlas()], bake: { rays: 24, far: Math.min(.065, +row.h * .11), strength: .24 } };
}
