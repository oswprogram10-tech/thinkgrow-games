// Korean wildflowers: opaque, softly curved botanical meshes, shared 128px textures.
// Coordinates are grown in a unit nursery box and fitted to the exact catalog box.
import { allParts } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const pigment = (base, scales) => base.map((v, k) => Math.min(255, v * scales[k]));
const rgb = c => [...c.map(v => v / 255), 1];
const GREENS = {
  gentian: pigment(PALETTE.sage, [0.36, 0.64, 0.30]),
  day: pigment(PALETTE.sage, [0.38, 0.66, 0.25]),
  goldDay: pigment(PALETTE.sage, [0.46, 0.64, 0.25]),
  iris: pigment(PALETTE.sage, [0.33, 0.59, 0.35]),
  ensata: pigment(PALETTE.sage, [0.31, 0.65, 0.40]),
  yellowIris: pigment(PALETTE.sage, [0.45, 0.64, 0.24]),
  pink: pigment(PALETTE.sage, [0.38, 0.60, 0.32]),
  fringed: pigment(PALETTE.sage, [0.37, 0.66, 0.36]),
  tiger: pigment(PALETTE.sage, [0.34, 0.58, 0.24]),
  skyLily: pigment(PALETTE.sage, [0.39, 0.63, 0.27]),
  nodding: pigment(PALETTE.sage, [0.33, 0.60, 0.29]),
  stonecrop: pigment(PALETTE.sage, [0.48, 0.67, 0.24]),
};
const SPECIES = [
  { name: '큰구슬붕이', key: 'gentian', type: 'gentian', flower: pigment(PALETTE.navy, [0.48, 0.78, 1.68]), count: 3 },
  { name: '원추리', key: 'day', type: 'day', flower: pigment(PALETTE.peach, [1, 0.65, 0.18]), count: 3 },
  { name: '골잎원추리', key: 'goldDay', type: 'day', flower: pigment(PALETTE.butter, [1, 0.91, 0.25]), count: 3 },
  { name: '붓꽃', key: 'iris', type: 'iris', flower: pigment(PALETTE.navy, [0.60, 0.95, 1.65]), count: 3 },
  { name: '꽃창포', key: 'ensata', type: 'iris', flower: pigment(PALETTE.lilac, [0.68, 0.39, 0.88]), count: 3 },
  { name: '노랑붓꽃', key: 'yellowIris', type: 'iris', flower: pigment(PALETTE.butter, [1.02, 0.98, 0.22]), count: 3 },
  { name: '패랭이꽃', key: 'pink', type: 'pink', flower: pigment(PALETTE.blush, [1, 0.36, 0.66]), count: 3 },
  { name: '술패랭이꽃', key: 'fringed', type: 'pink', flower: pigment(PALETTE.blush, [1, 0.49, 0.80]), count: 3 },
  { name: '털중나리', key: 'tiger', type: 'lily', flower: pigment(PALETTE.peach, [1, 0.58, 0.15]), count: 2 },
  { name: '하늘말나리', key: 'skyLily', type: 'lily', flower: pigment(PALETTE.peach, [1, 0.69, 0.23]), count: 2 },
  { name: '솔나리', key: 'nodding', type: 'lily', flower: pigment(PALETTE.blush, [0.96, 0.40, 0.79]), count: 2 },
  { name: '기린초', key: 'stonecrop', type: 'stonecrop', flower: pigment(PALETTE.butter, [1.04, 1, 0.18]), count: 5 },
];

function random(seed) {
  let a = 2166136261;
  for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => { a += 0x6D2B79F5; let t = Math.imul(a ^ a >>> 15, 1 | a); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  return { min, max };
}
function mesh(material, positions, indices, uvs) {
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const n = cross(ab, ac);
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...norm(normals.slice(i, i + 3)));
  const part = { material, positions, indices, uvs, normals, box: bounds(positions) };
  allParts().push(part);
  return part;
}
// A closed, thin curved blade: actual front/back and edge geometry, never alpha cards.
function sheet(material, nr, nc, at, thickness = 0.0016) {
  const P = [], U = [], I = [];
  for (let r = 0; r < nr; r++) for (let c = 0; c < nc; c++) { P.push(...at(r / (nr - 1), c / (nc - 1) * 2 - 1, c)); U.push(c / (nc - 1), r / (nr - 1)); }
  for (let r = 0; r < nr - 1; r++) for (let c = 0; c < nc - 1; c++) { const a = r * nc + c; I.push(a, a + 1, a + nc, a + 1, a + nc + 1, a + nc); }
  const n = nr * nc;
  const part = mesh(material, P, I, U);
  for (let i = 0; i < n; i++) { P.push(...P.slice(i * 3, i * 3 + 3).map((v, k) => v - part.normals[i * 3 + k] * thickness)); U.push(...U.slice(i * 2, i * 2 + 2)); }
  const front = I.slice();
  for (let i = 0; i < front.length; i += 3) I.push(front[i] + n, front[i + 2] + n, front[i + 1] + n);
  const edge = [...Array(nc).keys(), ...Array.from({ length: nr - 1 }, (_, r) => (r + 1) * nc + nc - 1), ...Array.from({ length: nc - 1 }, (_, c) => n - 2 - c), ...Array.from({ length: nr - 2 }, (_, r) => (nr - 2 - r) * nc)];
  for (let i = 0; i < edge.length; i++) { const a = edge[i], b = edge[(i + 1) % edge.length]; I.push(a, a + n, b, b, a + n, b + n); }
  part.normals.push(...part.normals.map(v => -v));
  part.box = bounds(P);
  return part;
}
function frame(axis) {
  axis = norm(axis);
  const e = norm(cross(axis, Math.abs(axis[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0]));
  return [e, cross(e, axis), axis];
}
function tube(material, path, radius, seg = 5, taper = 0.65) {
  const P = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const axis = mix(path[Math.min(j + 1, path.length - 1)], mul(path[Math.max(j - 1, 0)], -1), 0.5);
    const [e, t] = frame(axis);
    for (let s = 0; s < seg; s++) { const a = s / seg * TAU; const r = radius * (1 - j / (path.length - 1) * (1 - taper)); P.push(...add(path[j], add(mul(e, Math.cos(a) * r), mul(t, Math.sin(a) * r)))); U.push(s / seg, j / (path.length - 1)); }
  }
  for (let j = 0; j < path.length - 1; j++) for (let s = 0; s < seg; s++) { const a = j * seg + s, b = j * seg + (s + 1) % seg; I.push(a, a + seg, b, b, a + seg, b + seg); }
  for (let end = 0; end < 2; end++) { const ix = P.length / 3, base = end ? (path.length - 1) * seg : 0; P.push(...path[end ? path.length - 1 : 0]); U.push(0.5, 0.5); for (let s = 0; s < seg; s++) I.push(ix, base + (end ? (s + 1) % seg : s), base + (end ? s : (s + 1) % seg)); }
  return mesh(material, P, I, U);
}
function oval(material, center, radius, axis = [0, 1, 0], seg = 6) {
  const [e, t, up] = frame(axis), P = [], U = [], I = [];
  for (let j = 0; j < 3; j++) {
    const a = (j + 1) * Math.PI / 4;
    for (let s = 0; s < seg; s++) { const q = s / seg * TAU; P.push(...add(center, add(mul(up, Math.cos(a) * radius[1]), add(mul(e, Math.cos(q) * Math.sin(a) * radius[0]), mul(t, Math.sin(q) * Math.sin(a) * radius[2]))))); U.push(s / seg, j / 2); }
  }
  for (let j = 0; j < 2; j++) for (let s = 0; s < seg; s++) { const a = j * seg + s, b = j * seg + (s + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
  for (let end = 0; end < 2; end++) { const a = P.length / 3; P.push(...add(center, mul(up, radius[1] * (end ? -1 : 1)))); U.push(0.5, end); for (let s = 0; s < seg; s++) { const b = end ? seg * 2 : 0; I.push(a, b + (end ? s : (s + 1) % seg), b + (end ? (s + 1) % seg : s)); } }
  return mesh(material, P, I, U);
}
function leaf(base, angle, reach, rise, width, material = 0, arch = 0.07, nr = 5) {
  const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
  return sheet(material, nr, 3, (t, s) => add(base, add(mul(radial, reach * t), add(mul(side, width * 0.5 * s * (0.035 + 0.965 * Math.pow(Math.sin(Math.PI * t), 0.72))), [0, rise * t + arch * Math.sin(Math.PI * t) + width * 0.17 * (1 - s * s) * Math.sin(Math.PI * t), 0]))));
}
function petal(center, axis, angle, length, width, height, material = 2, shape = 'round') {
  const [e, tangent, up] = frame(axis);
  const radial = add(mul(e, Math.cos(angle)), mul(tangent, Math.sin(angle)));
  const side = add(mul(e, -Math.sin(angle)), mul(tangent, Math.cos(angle)));
  const frill = shape === 'fringe', pink = shape === 'pink' || frill;
  return sheet(material, pink ? 4 : 6, frill ? 7 : pink ? 5 : 3, (t, s, col) => {
    let tt = t;
    if (pink && t === 1) tt -= (col % 2 ? (frill ? 0.29 : 0.09) : 0) + Math.abs(s) * 0.07;
    const r = length * (tt - (pink ? 0 : 0.14 * Math.pow(t, 4) * s * s));
    const profile = pink ? Math.pow(Math.sin(Math.PI * (0.04 + t * 0.72)), 0.7) : Math.pow(Math.sin(Math.PI * t * 0.86), 0.67) * 0.96 + 0.025;
    const lift = shape === 'recurve' ? height * Math.sin(tt * Math.PI * 0.65) - length * 0.16 * Math.pow(tt, 4) : height * tt + length * 0.08 * Math.sin(tt * Math.PI);
    return add(center, add(mul(radial, r), add(mul(side, s * width * profile / 2), mul(up, lift + length * 0.09 * s * s * Math.sin(t * Math.PI)))));
  });
}
function gentianCup(center, angle) {
  const P = [], U = [], I = [], sides = 25;
  const radii = [0.025, 0.10, 0.18, 0.205];
  const heights = [0, 0.12, 0.245, 0.305];
  for (let inside = 0; inside < 2; inside++) for (let j = 0; j < 4; j++) for (let s = 0; s < sides; s++) {
    const a = angle + s * TAU / sides, lobe = Math.cos(s * TAU / sides * 5);
    const r = radii[j] + (j === 3 ? 0.009 * lobe : 0) - inside * 0.005;
    P.push(center[0] + Math.cos(a) * r, center[1] + heights[j] + (j === 3 ? 0.018 * lobe : 0) + inside * 0.003, center[2] + Math.sin(a) * r);
    U.push(s / sides * 5, j / 3);
  }
  for (let inside = 0; inside < 2; inside++) for (let j = 0; j < 3; j++) for (let s = 0; s < sides; s++) {
    const a = inside * 100 + j * sides + s, b = inside * 100 + j * sides + (s + 1) % sides;
    I.push(...(inside ? [a, b, a + sides, b, b + sides, a + sides] : [a, a + sides, b, b, a + sides, b + sides]));
  }
  for (let s = 0; s < sides; s++) { const a = 75 + s, b = 75 + (s + 1) % sides; I.push(a, b, a + 100, b, b + 100, a + 100); }
  mesh(2, P, I, U);
}
function stamens(center, axis, radius, length, count = 6) {
  const [e, t, up] = frame(axis);
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count, radial = add(mul(e, Math.cos(a)), mul(t, Math.sin(a)));
    const start = add(center, mul(radial, radius * 0.12));
    const end = add(center, add(mul(radial, radius), mul(up, length * (0.91 + (i % 2) * 0.09))));
    tube(4, [start, end], 0.0028, 4, 0.7);
    oval(5, end, [0.008, 0.012, 0.006], up, 4);
  }
}
let textureCache;
function sharedTextures() {
  if (!textureCache) {
    const c = color => `rgb(${color.join(',')})`;
    const svg = content => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${c(PALETTE.white)}"/>${content}</svg>`;
    const veins = Array.from({ length: 6 }, (_, i) => { const y = 18 + i * 17; return `<path d="M64 ${y + 12} Q43 ${y + 5} 10 ${y - 8} M64 ${y + 12} Q85 ${y + 5} 118 ${y - 8}"/>`; }).join('');
    textureCache = Promise.all([
      drawing(svg(`<g fill="none" stroke="${c(PALETTE.sand)}" stroke-width="1.5" opacity=".29">${veins}</g><path d="M64 0 Q60 64 64 128" fill="none" stroke="${c(PALETTE.ivory)}" stroke-width="4"/><path d="M68 0 Q64 64 68 128" fill="none" stroke="${c(PALETTE.warmGrey)}" stroke-width="1" opacity=".3"/>`), 128, 128),
      drawing(svg(`<g fill="none" stroke="${c(PALETTE.warmGrey)}" stroke-width="1" opacity=".28"><path d="M64 0 Q18 64 18 128 M64 0 Q42 64 43 128 M64 0 Q86 64 85 128 M64 0 Q110 64 110 128"/></g><path d="M52 0 Q64 32 76 0" fill="${c(PALETTE.sand)}"/>`), 128, 128),
      drawing(svg(Array.from({ length: 18 }, (_, i) => { const rng = random(`lily-dot-${i}`); return `<ellipse cx="${15 + rng() * 98}" cy="${8 + rng() * 86}" rx="${1 + rng()}" ry="${1.7 + rng() * 1.3}" fill="${c(PALETTE.charcoal)}"/>`; }).join('') + `<path d="M64 0 Q48 52 64 128" fill="none" stroke="${c(PALETTE.sand)}" stroke-width="1.5" opacity=".45"/>`), 128, 128),
    ]);
  }
  return textureCache;
}

function fit(row, parts) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
      p.normals.splice(i, 3, ...norm(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.startsWith(`${s.name} ·`) || row.name === s.name);
  if (!species || !row.short) throw new Error(`Unknown nat034 plant: ${row.name}`);
  const { key, type, count } = species;
  const wide = /비대칭|넓게/.test(row.name);
  const rng = random(`${key}:${wide ? 'spreading' : 'basic'}:${row.short.slice(-6)}`);
  const startPart = allParts().length;
  const phase = rng() * TAU;
  const stems = [];
  const n = count + (wide && type !== 'stonecrop' ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const a = phase + TAU * i / n + (rng() - 0.5) * 0.7;
    const spread = (type === 'gentian' ? 0.12 : type === 'stonecrop' ? 0.25 : 0.22) * (wide ? 1.28 : 1);
    const base = [Math.cos(a) * 0.075, 0, Math.sin(a) * 0.065];
    const top = [Math.cos(a) * spread * (0.8 + rng() * 0.3), (type === 'gentian' ? 0.57 : type === 'stonecrop' ? 0.70 : 0.76) + rng() * (type === 'stonecrop' ? 0.08 : 0.17) - (wide && i === n - 1 ? 0.16 : 0), Math.sin(a) * spread * (0.78 + rng() * 0.3)];
    const middle = mix(base, top, 0.52); middle[0] += (rng() - 0.5) * 0.07;
    tube(0, [base, middle, top], type === 'stonecrop' ? 0.014 : type === 'gentian' ? 0.011 : 0.009, 5);
    stems.push({ base, top, a });
  }

  if (type === 'day' || type === 'iris') {
    const blades = type === 'day' ? (key === 'goldDay' ? 13 : 15) : key === 'yellowIris' ? 11 : 13;
    for (let i = 0; i < blades; i++) {
      const a = phase + i * 2.39996 + (rng() - 0.5) * 0.35;
      const outer = i % 3 === 0;
      const reach = (outer ? 0.46 : 0.19 + rng() * 0.19) * (wide ? 1.12 : 1);
      leaf([Math.cos(a) * 0.045, 0.005, Math.sin(a) * 0.045], a, reach, type === 'day' ? 0.13 + rng() * 0.25 : 0.28 + rng() * 0.4, type === 'day' ? (key === 'goldDay' ? 0.042 : 0.062) : (key === 'ensata' ? 0.078 : 0.056), i % 4 === 0 ? 1 : 0, type === 'day' ? 0.19 : 0.035, type === 'day' ? 7 : 5);
    }
    for (const [i, { top, a }] of stems.entries()) {
      if (type === 'day') {
        const axis = norm([Math.cos(a) * 0.3, 1, Math.sin(a) * 0.3]);
        for (let p = 0; p < 6; p++) petal(top, axis, a + p * TAU / 6, key === 'goldDay' ? 0.19 : 0.215, p % 2 ? 0.105 : 0.12, 0.105, p % 2 ? 3 : 2, 'recurve');
        stamens(add(top, mul(axis, 0.012)), axis, 0.055, 0.09, 6);
        const budBase = add(top, [0.025, -0.13, -0.012]), bud = add(top, [0.085 * Math.cos(a), 0.045, 0.085 * Math.sin(a)]);
        if (i === 0 || wide && i === 2) { tube(0, [budBase, bud], 0.005, 4); oval(1, bud, [0.024, 0.06, 0.024]); }
      } else {
        for (let p = 0; p < 3; p++) {
          const angle = a + p * TAU / 3;
          petal(top, [0, 1, 0], angle, key === 'ensata' ? 0.24 : 0.205, key === 'ensata' ? 0.18 : 0.145, -0.16, 2);
          petal(add(top, [0, 0.005, 0]), [0, 1, 0], angle + Math.PI / 3, 0.105, 0.075, key === 'ensata' ? 0.13 : 0.17, 3);
          petal(add(top, [0, 0.006, 0]), [0, 1, 0], angle, 0.1, 0.032, -0.025, 4);
        }
        oval(1, add(top, [0, -0.045, 0]), [0.025, 0.065, 0.022]);
      }
    }
  } else if (type === 'gentian') {
    for (const [i, { base, top, a }] of stems.entries()) {
      for (let j = 0; j < 4; j++) {
        const b = mix(base, top, 0.13 + j * 0.12);
        leaf(b, a + j * 2.2, 0.18 - j * 0.015, 0.035, 0.105 - j * 0.009, j % 2, 0.03, 4);
        leaf(b, a + j * 2.2 + Math.PI, 0.15 - j * 0.012, 0.03, 0.09 - j * 0.008, j % 2, 0.025, 4);
      }
      gentianCup(add(top, [0, -0.13, 0]), a);
      oval(6, add(top, [0, -0.07, 0]), [0.072, 0.025, 0.072]);
      stamens(add(top, [0, 0.015, 0]), [0, 1, 0], 0.04, 0.08, 5);
    }
  } else if (type === 'pink') {
    for (const [i, { base, top, a }] of stems.entries()) {
      for (let j = 0; j < 4; j++) {
        const b = mix(base, top, 0.13 + j * 0.14);
        leaf(b, a + j * 2.5, key === 'fringed' ? 0.21 : 0.19, 0.03, key === 'fringed' ? 0.062 : 0.06, j % 3 ? 0 : 1, 0.028, 4);
        if (j % 2 === 0) leaf(b, a + j * 2.5 + Math.PI, 0.17, 0.035, key === 'fringed' ? 0.04 : 0.065, 1, 0.025, 4);
      }
      tube(1, [add(top, [0, -0.08, 0]), top], 0.025, 5, 0.72);
      const axis = norm([Math.cos(a) * 0.28, 0.88, 0.40 + Math.sin(a) * 0.20]);
      for (let p = 0; p < 5; p++) petal(top, axis, a + TAU * p / 5, key === 'fringed' ? 0.225 : 0.21, key === 'fringed' ? 0.15 : 0.175, 0.025, p % 2 ? 3 : 2, key === 'fringed' ? 'fringe' : 'pink');
      oval(6, add(top, mul(axis, 0.009)), [0.036, 0.012, 0.036], axis);
      stamens(top, axis, 0.026, 0.038, 3);
      if (i === 0) { const bud = add(top, [0.1 * Math.cos(a), -0.12, 0.1 * Math.sin(a)]); tube(0, [mix(base, top, 0.58), bud], 0.005, 4); oval(1, bud, [0.025, 0.047, 0.025]); }
    }
    for (let i = 0; i < 2; i++) leaf([0, 0.025, 0], phase + i * Math.PI, 0.24, 0.08, key === 'fringed' ? 0.065 : 0.08, i, 0.025, 4);
  } else if (type === 'lily') {
    for (const [i, { base, top, a }] of stems.entries()) {
      const whorl = key === 'skyLily';
      const levels = whorl ? 2 : key === 'nodding' ? 6 : 5;
      for (let j = 0; j < levels; j++) {
        const b = mix(base, top, (whorl ? 0.29 : key === 'nodding' ? 0.10 : 0.15) + j * (whorl ? 0.18 : key === 'nodding' ? 0.1 : 0.115));
        const blades = whorl ? 5 : key === 'nodding' && j < 4 && j % 2 === 0 ? 3 : 2;
        for (let q = 0; q < blades; q++) leaf(b, a + j * 1.5 + q * TAU / blades, (whorl ? 0.27 : key === 'nodding' ? 0.30 : 0.31) - j * 0.016, 0.035, key === 'nodding' ? 0.055 : 0.13, (j + q) % 4 === 0 ? 1 : 0, 0.028, 4);
      }
      const axis = key === 'skyLily' ? norm([Math.cos(a) * 0.18, 1, Math.sin(a) * 0.18]) : norm([Math.cos(a) * 0.32, -1, Math.sin(a) * 0.32]);
      const center = key === 'skyLily' ? top : add(top, [0.035 * Math.cos(a), -0.035, 0.035 * Math.sin(a)]);
      if (key !== 'skyLily') tube(0, [add(top, [0, -0.14, 0]), add(top, [0, 0.025, 0]), center], 0.007, 5);
      for (let p = 0; p < 6; p++) petal(center, axis, a + p * TAU / 6, key === 'nodding' ? 0.205 : 0.235, key === 'nodding' ? 0.10 : 0.13, key === 'skyLily' ? 0.09 : 0.14, p % 2 ? 3 : 2, 'recurve');
      oval(4, center, [0.027, 0.018, 0.027], axis);
      stamens(center, axis, 0.055, key === 'nodding' ? 0.16 : 0.135, 6);
    }
  } else {
    for (const [i, { base, top, a }] of stems.entries()) {
      for (let j = 0; j < 4; j++) {
        const b = mix(base, top, 0.17 + j * 0.13), angle = a + j * 2.1;
        const radial = [Math.cos(angle), 0, Math.sin(angle)], side = [-Math.sin(angle), 0, Math.cos(angle)];
        sheet(j % 3 ? 0 : 1, 5, 3, (t, s) => add(b, add(mul(radial, 0.17 * (t - 0.11 * Math.pow(t, 4) * s * s)), add(mul(side, 0.068 * s * (0.04 + Math.pow(Math.sin(Math.PI * t * 0.87), 0.65))), [0, 0.035 * t + 0.015 * Math.sin(Math.PI * t) * (1 - s * s), 0]))), 0.007);
      }
      for (let f = 0; f < 7; f++) {
        const angle = a + f * 2.39996, radius = f ? 0.12 : 0;
        const center = add(top, [Math.cos(angle) * radius, f ? -0.025 - rng() * 0.04 : 0.08, Math.sin(angle) * radius]);
        tube(1, [add(top, [0, -0.065, 0]), center], 0.004, 4);
        const P = [...center], U = [0.5, 0.5], I = [];
        for (let p = 0; p < 10; p++) { const q = angle + p * TAU / 10, r = p % 2 ? 0.055 : 0.11; P.push(center[0] + Math.cos(q) * r, center[1] + (p % 2 ? 0.014 : 0.034), center[2] + Math.sin(q) * r); U.push(0.5 + Math.cos(q) * 0.5, 0.5 + Math.sin(q) * 0.5); }
        for (let p = 0; p < 10; p++) I.push(0, (p + 1) % 10 + 1, p + 1);
        const first = P.length / 3; P.push(...P.map((v, k) => k % 3 === 1 ? v - 0.002 : v)); U.push(...U);
        for (let p = 0; p < 10; p++) I.push(first, first + p + 1, first + (p + 1) % 10 + 1);
        mesh(2, P, I, U);
        oval(4, add(center, [0, 0.014, 0]), [0.021, 0.015, 0.021], [0, 1, 0], 4);
      }
    }
  }
  const parts = allParts().slice(startPart);
  fit(row, parts);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`${row.short}: ${points} points exceeds 2500`);
  const green = GREENS[key], flower = species.flower;
  return {
    materials: [
      { name: `${species.name} leaf and stem`, color: rgb(green), texture: 0 },
      { name: 'young leaf and sepal', color: rgb(green.map((v, k) => v * (k === 1 ? 1.12 : 1.08))), texture: 0 },
      { name: `${species.name} petals`, color: rgb(flower), texture: type === 'lily' ? 2 : 1 },
      { name: 'petal colour variation', color: rgb(mix(flower, PALETTE.blush, key === 'yellowIris' || type === 'day' ? 0.035 : 0.1)), texture: type === 'lily' ? 2 : 1 },
      { name: 'golden throat and filament', color: rgb(pigment(PALETTE.butter, [0.98, 0.88, 0.32])) },
      { name: 'pollen anther', color: rgb(pigment(PALETTE.brass, [0.85, 0.58, 0.28])) },
      { name: 'flower eye', color: rgb(pigment(flower, [0.62, 0.57, 0.72])), texture: 1 },
    ],
    textures: await sharedTextures(),
    bake: { rays: 24, far: Math.min(row.h * 0.14, 0.065), strength: 0.22 },
  };
}
