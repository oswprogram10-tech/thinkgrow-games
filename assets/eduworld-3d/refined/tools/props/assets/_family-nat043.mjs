// Bulbs and tubers: nine botanical habits, one small opaque botanical atlas.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6D2B79F5; let t = Math.imul(h ^ h >>> 15, 1 | h); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function pigment(c, saturation = 1, brightness = 1) {
  const mean = (Math.max(...c) + Math.min(...c)) / 2;
  return c.map(v => Math.max(0, Math.min(255, (mean + (v - mean) * saturation) * brightness)));
}
const COLORS = [
  pigment(PALETTE.sage, 3.5, .55), pigment(PALETTE.sage, 3.1, .70),
  pigment(PALETTE.sage, 3.8, .78), pigment(PALETTE.sage, 3.3, .60),
  pigment(PALETTE.lilac, 3.7, .75), pigment(PALETTE.navy, 2.7, 1.07),
  pigment(PALETTE.butter, 2.5, .98), PALETTE.ivory,
  pigment(mix(PALETTE.butter, PALETTE.clay, .48), 2.2, .96),
  pigment(PALETTE.butter, 1.6, 1.02), pigment(PALETTE.lilac, 4.6, .49),
  pigment(PALETTE.brass, 2.6, 1.12), mix(PALETTE.ivory, PALETTE.sage, .27),
  PALETTE.white, pigment(mix(PALETTE.lilac, PALETTE.blush, .42), 4.2, .82),
  pigment(PALETTE.sage, 3.6, .46),
];
let atlas;
async function botanicalAtlas() {
  atlas ??= texture(128, (u, v) => {
    const col = Math.min(3, Math.floor(u * 4)), row = Math.min(3, Math.floor(v * 4));
    const tile = row * 4 + col, x = (u * 4) % 1, y = (v * 4) % 1;
    const midrib = Math.exp(-Math.pow((x - .5) / .019, 2));
    const sideVeins = Math.pow(Math.max(0, Math.cos((y * 7 + Math.abs(x - .5) * 2.9) * TAU)), 20);
    let c = COLORS[tile];
    let shade = .95 + .065 * Math.sin(Math.PI * x) + .027 * (noise(x, y, 17, 43) - .5);
    if (tile < 4 || tile === 15) {
      shade += midrib * (tile === 0 ? .28 : .14) + sideVeins * (tile === 0 ? .18 : .055);
      shade -= .075 * Math.pow(Math.abs(x - .5) * 2, 3);
      if (tile === 3) shade *= noise(x, y, 7, 151) > .57 ? .77 : 1.06;
      if (tile === 0 && Math.abs(x - .5) < .022) c = mix(c, PALETTE.sage, .32);
    } else {
      shade += .035 * Math.cos(x * 10 * Math.PI) - .12 * Math.pow(1 - y, 3);
      if (tile === 9) {
        const spot = noise(x, y, 11, 149) > .65;
        if (spot) c = pigment(PALETTE.clay, 2.9, .46);
      }
      if (tile === 12) shade += midrib * .07 + sideVeins * .025;
    }
    return mul(c, shade);
  }, { png: true });
  return atlas;
}
function uv(tile, u, v) { return [(tile % 4 + .045 + .91 * u) / 4, (Math.floor(tile / 4) + .045 + .91 * v) / 4]; }
function mesh(P, U, I) {
  const N = Array(P.length).fill(0), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let j = 0; j < I.length; j += 3) {
    const ids = I.slice(j, j + 3), p = ids.map(i => P.slice(i * 3, i * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const i of ids) for (let k = 0; k < 3; k++) N[i * 3 + k] += n[k];
  }
  for (let j = 0; j < P.length; j += 3) {
    const n = unit(N.slice(j, j + 3));
    for (let k = 0; k < 3; k++) { N[j + k] = n[k]; min[k] = Math.min(min[k], P[j + k]); max[k] = Math.max(max[k], P[j + k]); }
  }
  const part = { material: 0, positions: P, normals: N, uvs: U, indices: I, box: { min, max } };
  allParts().push(part); return part;
}
function frame(n) {
  n = unit(n); const u = unit(cross(Math.abs(n[1]) > .9 ? [0, 0, 1] : [0, 1, 0], n));
  return [u, unit(cross(n, u)), n];
}
function tube(points, radius, tile = 15, segments = 5, radii) {
  const P = [], U = [], I = [], rings = points.length;
  for (let j = 0; j < rings; j++) {
    const axis = sub(points[Math.min(rings - 1, j + 1)], points[Math.max(0, j - 1)]), [u, v] = frame(axis);
    const r = radius * (radii ? radii[j] : 1 - .30 * j / (rings - 1));
    for (let k = 0; k < segments; k++) {
      const a = k / segments * TAU; P.push(...add(points[j], add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))));
      U.push(...uv(tile, k / segments, j / (rings - 1)));
      if (j) { const a0 = (j - 1) * segments + k, b = (j - 1) * segments + (k + 1) % segments, c = j * segments + k, d = j * segments + (k + 1) % segments; I.push(a0, b, d, a0, d, c); }
    }
  }
  for (const j of [0, rings - 1]) {
    const c = P.length / 3; P.push(...points[j]); U.push(...uv(tile, .5, .5));
    for (let k = 0; k < segments; k++) { const a = j * segments + k, b = j * segments + (k + 1) % segments; I.push(...(j ? [c, a, b] : [c, b, a])); }
  }
  return mesh(P, U, I);
}
function bud(center, radius, tile, elongation = 1) {
  const P = [], U = [], I = [], seg = 6;
  for (let j = 0; j < 3; j++) for (let i = 0; i < seg; i++) {
    const a = i * TAU / seg, r = radius * (j === 1 ? 1 : .36);
    P.push(center[0] + Math.cos(a) * r, center[1] + (j - 1) * radius * elongation, center[2] + Math.sin(a) * r);
    U.push(...uv(tile, i / seg, j / 2));
    if (j) { const a0 = (j - 1) * seg + i, b = (j - 1) * seg + (i + 1) % seg, c = j * seg + i, d = j * seg + (i + 1) % seg; I.push(a0, c, d, a0, d, b); }
  }
  I.push(0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4, 12, 13, 14, 12, 14, 15, 12, 15, 16, 12, 16, 17);
  return mesh(P, U, I);
}
function pollen(center, radius, tile = 11) {
  const offsets = [[radius, 0, 0], [-radius, 0, 0], [0, radius * .60, 0], [0, -radius * .40, 0], [0, 0, radius], [0, 0, -radius]];
  return mesh(offsets.flatMap(p => add(center, p)), offsets.flatMap((p, i) => uv(tile, i % 2 ? .35 : .65, .65)), [0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0, 3]);
}
// A closed, softly ridged blade; the silhouette, rather than transparency, cuts its outline.
function blade(origin, a, length, width, lift, arch, tile = 1, kind = 'strap', rows = 6) {
  const P = [], U = [], I = [], side = [Math.cos(a), 0, -Math.sin(a)];
  const count = rows * 3, thickness = Math.min(width * .045, .004);
  for (let face = 0; face < 2; face++) for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1);
    let breadth = Math.pow(Math.sin(Math.PI * t), kind === 'strap' ? .74 : .65);
    if (kind === 'arrow') breadth *= 1.50 - t;
    if (kind === 'lobed') breadth *= .80 + .20 * Math.cos(t * Math.PI * 6);
    if (kind === 'petal') breadth = Math.max(.055, Math.pow(Math.sin(Math.PI * t), .40));
    for (let k = 0; k < 3; k++) {
      const s = k - 1;
      const notch = kind === 'arrow' ? .22 * Math.abs(s) * Math.exp(-Math.pow((t - .22) / .20, 2)) : 0;
      const reach = length * (t - notch), half = width * .5 * breadth;
      const ridge = (1 - Math.abs(s)) * width * .10 * Math.sin(Math.PI * t);
      P.push(origin[0] + Math.sin(a) * reach + side[0] * half * s,
        origin[1] + lift * t + arch * Math.sin(Math.PI * t) + ridge + (face ? -1 : 1) * thickness * Math.sin(Math.PI * t),
        origin[2] + Math.cos(a) * reach + side[2] * half * s);
      U.push(...uv(tile, k / 2, t));
      if (j && k) { const b = face * count + j * 3 + k, q = [b - 4, b - 1, b, b - 3]; I.push(...(face ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]])); }
    }
  }
  // Close both long edges, including the tiny raised central ridge at the ends.
  for (let j = 0; j < rows - 1; j++) for (const k of [0, 2]) {
    const a0 = j * 3 + k, b = a0 + 3, c = a0 + count, d = b + count;
    I.push(...(k ? [a0, b, d, a0, d, c] : [a0, d, b, a0, c, d]));
  }
  return mesh(P, U, I);
}
function flower(center, radius, petals, tile, cup = .22, normal = [0, .9, .43], turn = 0) {
  const rounded = petals === 3 || petals === 7;
  const shape = rounded ? [[0, .22], [.17, .74], [.33, .97], [.50, 1], [.67, .97], [.83, .74]] : [[0, .27], [.22, .83], [.50, 1], [.78, .83]];
  const [u, v, n] = frame(normal), P = [], U = [], I = [], seg = petals * shape.length;
  for (let face = 0; face < 2; face++) {
    const base = P.length / 3;
    P.push(...add(center, mul(n, face ? -radius * .06 : 0))); U.push(...uv(tile, .5, .5));
    for (let k = 0; k < seg; k++) {
      const petal = Math.floor(k / shape.length), [t, breadth] = shape[k % shape.length];
      const a = turn + (petal + t) / petals * TAU, r = radius * breadth, x = Math.cos(a) * r, y = Math.sin(a) * r;
      P.push(...add(center, add(add(mul(u, x), mul(v, y)), mul(n, r * cup - face * radius * .055))));
      U.push(...uv(tile, .5 + x / radius * .48, .5 + y / radius * .48));
      if (k) I.push(...(face ? [base, base + k + 1, base + k] : [base, base + k, base + k + 1]));
    }
    I.push(...(face ? [base, base + 1, base + seg] : [base, base + seg, base + 1]));
  }
  for (let k = 0; k < seg; k++) {
    const a = 1 + k, b = 1 + (k + 1) % seg, c = a + seg + 1, d = b + seg + 1;
    I.push(a, c, d, a, d, b);
  }
  return mesh(P, U, I);
}
function cupFlower(center, radius, normal, turn) {
  const [u, v, n] = frame(normal), rows = 6, count = rows * 3;
  const profile = [.045, .65, .97, 1, .71, .14];
  for (let petal = 0; petal < 6; petal++) {
    const a = turn + petal * TAU / 6, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), side = add(mul(u, -Math.sin(a)), mul(v, Math.cos(a)));
    const P = [], U = [], I = [];
    for (let face = 0; face < 2; face++) for (let j = 0; j < rows; j++) for (let k = 0; k < 3; k++) {
      const t = j / (rows - 1), s = k - 1;
      const reach = radius * (.07 + .93 * t), width = radius * .47 * profile[j] * s;
      const rise = radius * (.72 * t * t + .14 * (1 - s * s) * Math.sin(t * Math.PI) - face * .025);
      P.push(...add(center, add(add(mul(radial, reach), mul(side, width)), mul(n, rise))));
      U.push(...uv(6, k / 2, t));
      if (j && k) { const b = face * count + j * 3 + k, q = [b - 4, b - 1, b, b - 3]; I.push(...(face ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]])); }
    }
    for (let j = 0; j < rows - 1; j++) for (const k of [0, 2]) {
      const a0 = j * 3 + k, b = a0 + 3;
      I.push(a0, b, b + count, a0, b + count, a0 + count);
    }
    for (const j of [0, rows - 1]) for (let k = 0; k < 2; k++) {
      const a0 = j * 3 + k, b = a0 + 1;
      I.push(a0, b, b + count, a0, b + count, a0 + count);
    }
    mesh(P, U, I);
  }
}
function bell(center, length, radius, a) {
  const n = unit([Math.sin(a) * .55, -.93, Math.cos(a) * .55]), [u, v] = frame(n);
  const P = [], U = [], I = [], seg = 7, rs = [.29, .69, .73, 1.02, .82];
  for (let j = 0; j < 5; j++) for (let k = 0; k < seg; k++) {
    const ang = k / seg * TAU, t = j === 4 ? .91 : j / 3;
    P.push(...add(center, add(mul(n, length * t), add(mul(u, radius * rs[j] * Math.cos(ang)), mul(v, radius * rs[j] * Math.sin(ang))))));
    U.push(...uv(j === 4 ? 10 : 5, k / seg, j / 4));
    if (j) { const a0 = (j - 1) * seg + k, b = (j - 1) * seg + (k + 1) % seg, c = j * seg + k, d = j * seg + (k + 1) % seg; I.push(a0, b, d, a0, d, c); }
  }
  const c = P.length / 3; P.push(...add(center, mul(n, length * .72))); U.push(...uv(10, .5, .5));
  for (let k = 0; k < seg; k++) I.push(c, 4 * seg + k, 4 * seg + (k + 1) % seg);
  return mesh(P, U, I);
}
function spathe(base, a, length, width, calla) {
  const P = [], U = [], I = [], rows = 5, seg = 13, count = rows * seg;
  for (let face = 0; face < 2; face++) for (let j = 0; j < rows; j++) {
    const t = j / (rows - 1), r = width * (.10 + .53 * Math.sin(t * Math.PI * .67));
    for (let k = 0; k < seg; k++) {
      const theta = a + (-.78 + k / (seg - 1) * 1.67) * Math.PI;
      const highBack = Math.pow((1 - Math.cos(theta - a)) / 2, 2.5);
      const y = base[1] + length * (t * .68 + Math.pow(t, 3) * .32 * highBack);
      const rr = r * (1 - (calla ? .48 : .75) * highBack * Math.pow(t, 3)) + (face ? -.003 : .003);
      P.push(base[0] + Math.sin(theta) * rr, y, base[2] + Math.cos(theta) * rr);
      U.push(...uv(calla ? 13 : 12, k / (seg - 1), t));
      if (j && k) { const b = face * count + j * seg + k, q = [b - seg - 1, b - seg, b, b - 1]; I.push(...(face ? [q[0], q[2], q[1], q[0], q[3], q[2]] : [q[0], q[1], q[2], q[0], q[2], q[3]])); }
    }
  }
  for (let k = 0; k < seg - 1; k++) { const a0 = (rows - 1) * seg + k, b = a0 + 1; I.push(a0, b, b + count, a0, b + count, a0 + count); }
  for (const k of [0, seg - 1]) for (let j = 0; j < rows - 1; j++) { const a0 = j * seg + k, b = a0 + seg; I.push(a0, b, b + count, a0, b + count, a0 + count); }
  return mesh(P, U, I);
}
function fit(row, start) {
  const parts = allParts().slice(start), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let j = 0; j < p.positions.length; j += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[j + k]); max[k] = Math.max(max[k], p.positions[j + k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let j = 0; j < p.positions.length; j += 3) {
      const n = unit(p.normals.slice(j, j + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) { const v = (p.positions[j + k] - center[k]) * scale[k]; p.positions[j + k] = v; p.normals[j + k] = n[k]; p.box.min[k] = Math.min(p.box.min[k], v); p.box.max[k] = Math.max(p.box.max[k], v); }
    }
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds the family budget`);
}
export default async function make(row) {
  const species = row.name.split(' · ')[0];
  const wide = /넓게|비대칭/.test(row.name), rand = random(species + (wide ? ':wide' : ':base'));
  const start = allParts().length;
  const jitter = (lo, hi) => lo + (hi - lo) * rand();
  const phase = rand() * TAU, count = wide ? 4 : 3;
  function clumpLeaves(number, width, reach, rise, tile = 1, kind = 'strap') {
    for (let i = 0; i < number; i++) {
      const a = phase + i * 2.399963 + jitter(-.14, .14), l = reach * jitter(.76, 1.08);
      blade([jitter(-.075, .075), .004, jitter(-.06, .06)], a, l, width * jitter(.83, 1.1), rise * jitter(.65, 1.1), .17 * jitter(.8, 1.2), tile + (tile === 1 && i % 4 === 0 ? 1 : 0), kind);
    }
  }
  function stalk(i, total, height = 1, spread = .19) {
    const a = phase + i / total * TAU + jitter(-.2, .2), r = i === 0 ? .035 : spread * jitter(.7, 1.12);
    const top = [Math.sin(a) * r * 1.40, height, Math.cos(a) * r];
    tube([[Math.sin(a) * r * .3, 0, Math.cos(a) * r * .3], [top[0] * .65, height * .48, top[2] * .65], top], .011);
    return { a, top };
  }
  if (species === '타이거플라워') {
    clumpLeaves(13, .085, .55, .51, 1);
    for (let i = 0; i < 5; i++) {
      const { a, top } = stalk(i, 5, jitter(.66, .88), .21);
      flower(top, .20 * jitter(.88, 1.08), 3, 8, .18, [Math.sin(a) * .24, .7, .68], a);
      flower(add(top, [0, .013, .016]), .087, 3, 9, .22, [Math.sin(a) * .24, .7, .68], a + Math.PI / 3);
      tube([add(top, [0, 0, .01]), add(top, [0, .08, .037])], .007, 11, 5);
      bud(add(top, [0, .081, .037]), .016, 11, .60);
    }
  } else if (species === '오니소갈룸') {
    clumpLeaves(wide ? 12 : 10, .065, .52, .30, 0);
    for (let i = 0; i < (wide ? 10 : 8); i++) {
      const { a, top } = stalk(i, wide ? 10 : 8, jitter(.57, .85), .25);
      flower(top, .12, 6, 13, .15, [Math.sin(a) * .30, .76, .50 + Math.cos(a) * .25], a);
      bud(add(top, [0, .014, 0]), .026, 11, .46);
    }
  } else if (species === '얼레지') {
    for (let i = 0; i < count; i++) {
      const { a, top } = stalk(i, count, jitter(.65, .77), .18);
      const root = [top[0] * .4, .026, top[2] * .4];
      for (const side of [-1, 1]) blade(root, a + side * 1.13, jitter(.32, .42), .21, .10, .08, 3, 'oval');
      const bloom = add(top, [Math.sin(a) * .09, -.07, Math.cos(a) * .09]);
      tube([top, add(top, [Math.sin(a) * .07, .025, Math.cos(a) * .07]), bloom], .008);
      for (let k = 0; k < 6; k++) blade(bloom, k * TAU / 6 + a, .22, .143, .23, -.105, k % 2 ? 14 : 4, 'petal', 7);
      for (let k = 0; k < 3; k++) {
        const p = add(bloom, [Math.sin(a + k * TAU / 3) * .028, -.095, Math.cos(a + k * TAU / 3) * .028]);
        tube([bloom, p], .0045, 7, 4); bud(p, .012, 10, 1.3);
      }
    }
  } else if (species === '카마시아') {
    clumpLeaves(11, .071, .58, .38, 1);
    for (let i = 0; i < 4; i++) {
      const height = i === 0 ? 1 : jitter(.83, .96), { a, top } = stalk(i, 4, height, wide ? .23 : .18);
      const flowers = wide && i % 2 === 0 ? 7 : 6;
      for (let j = 0; j < flowers; j++) {
        const t = j / flowers, b = a + j * 2.399963, r = .074 * (1 - .35 * t);
        const p = [top[0] + Math.sin(b) * r, height * (.52 + t * .43), top[2] + Math.cos(b) * r];
        tube([[top[0] * .86, p[1] - .025, top[2] * .86], p], .0043, 15, 4);
        flower(p, .094 * (1 - .32 * t), 6, j % 3 === 0 ? 4 : 5, .16, [Math.sin(b) * .65, .7, Math.cos(b) * .65], b);
        pollen(add(p, [0, .012, 0]), .011);
      }
      bud(add(top, [0, .017, 0]), .021, 5, 1.5);
    }
  } else if (species === '블루벨') {
    clumpLeaves(11, .11, .46, .33, 1);
    for (let i = 0; i < 4; i++) {
      const a = phase + i * 2.3, h = jitter(.77, 1), x = Math.sin(a) * .15, z = Math.cos(a) * .15;
      const stemAt = t => [x * (.5 + .5 * t) + Math.sin(a) * .14 * Math.pow(t, 4), h * t, z * (.5 + .5 * t) + Math.cos(a) * .14 * Math.pow(t, 4)];
      tube([[x * .3, 0, z * .3], stemAt(.5), stemAt(.8), stemAt(1)], .010);
      const bells = i % 2 ? 6 : 5;
      for (let j = 0; j < bells; j++) {
        const t = .48 + j / (bells - 1) * .46 + jitter(-.012, .012), anchor = stemAt(t);
        const b = a + jitter(-.47, .47), p = add(anchor, [Math.sin(b) * jitter(.060, .085), -.025, Math.cos(b) * jitter(.060, .085)]);
        tube([anchor, add(p, [0, .019, 0]), p], .004, 15, 4);
        bell(p, (.115 - j * .007) * jitter(.94, 1.1), .054 - j * .003, b);
      }
      bud([x + .10 * Math.sin(a), h + .02, z + .10 * Math.cos(a)], .020, 5, 1.3);
    }
  } else if (species === '코리달리스') {
    for (let i = 0; i < count; i++) {
      const { a, top } = stalk(i, count, jitter(.84, 1), .14);
      for (let j = 0; j < 5; j++) {
        const b = a + j * 2.399963, p = [top[0] + Math.sin(b) * .075, top[1] * (.50 + j * .095), top[2] + Math.cos(b) * .075];
        const dir = [Math.sin(b), .10, Math.cos(b)], end = add(p, mul(dir, .11));
        tube([add(p, mul(dir, -.075)), p, add(p, mul(dir, .055)), end], .038, j % 2 ? 14 : 4, 6, [.12, .65, 1, .68]);
        flower(end, .046, 4, 14, .23, dir, b);
      }
      bud(add(top, [0, .02, 0]), .026, 14, 1.4);
    }
    for (let i = 0; i < 7; i++) {
      const a = phase + i * 2.399963, y = .10 + (i % 3) * .095, base = [0, y, 0];
      const tip = [Math.sin(a) * .24, y + .09, Math.cos(a) * .24];
      tube([base, tip], .0055, 15, 4);
      for (let j = 0; j < 5; j++) {
        const t = .35 + Math.floor(j / 2) * .25, p = mix(base, tip, t);
        blade(p, a + (j === 4 ? 0 : (j % 2 ? 1 : -1) * .82), .12, .079, .026, .016, i % 3 === 0 ? 2 : 1, 'lobed', 4);
      }
    }
  } else if (species === '복수초류') {
    const n = wide ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const { a, top } = stalk(i, n, jitter(.40, .58), .23);
      for (let k = 0; k < 5; k++) blade(add(top, [0, -.11, 0]), a + k * TAU / 5, .20, .087, -.033, .025, k % 2 ? 1 : 2, 'lobed', 5);
      const normal = unit([.13 * Math.sin(a), .76, .65]);
      cupFlower(top, .28, normal, a);
      const [u, v] = frame(normal);
      for (let k = 0; k < 7; k++) {
        const b = k * TAU / 7, p = add(top, add(mul(normal, .028), add(mul(u, .060 * Math.cos(b)), mul(v, .060 * Math.sin(b)))));
        pollen(p, .018);
      }
      bud(add(top, mul(normal, .024)), .036, 11, .50);
    }
    clumpLeaves(4, .14, .38, .12, 1, 'arrow');
  } else if (species === '아룸' || species === '칼라') {
    const calla = species === '칼라';
    for (let i = 0; i < (wide ? 8 : 7); i++) {
      const a = phase + i * 2.399963, h = jitter(.17, .39), p = [Math.sin(a) * .08, h, Math.cos(a) * .08];
      tube([[p[0] * .2, 0, p[2] * .2], p], .009);
      blade(p, a, jitter(.32, .47), calla ? .30 : .33, jitter(.10, .24), .075, calla ? 1 : 0, 'arrow', 7);
    }
    for (let i = 0; i < 3; i++) {
      const { a, top } = stalk(i, 3, jitter(.54, .69), .17), p = add(top, [0, -.025, 0]);
      spathe(p, a, calla ? .36 : .41, calla ? .24 : .20, calla);
      tube([add(p, [0, .015, 0]), add(p, [0, .258, 0])], .018, 11, 7, [.75, .92]);
      bud(add(p, [0, .263, 0]), .016, 11, .85);
    }
  } else throw new Error('Unknown nat043 species: ' + row.name + ' / ' + row.short);
  fit(row, start);
  return {
    materials: [{ name: 'nat043 • opaque matte botanical atlas', texture: 0 }],
    textures: [await botanicalAtlas()],
    bake: { rays: 24, far: Math.min(row.h * .12, .09), strength: .24 },
  };
}
