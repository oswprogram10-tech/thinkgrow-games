// Shade groundcovers: opaque, closed botanical silhouettes, one shared RGB atlas.
// All geometry is authored here; final fitting uses actual vertices, never a box or ground mat.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mul = (c, s) => c.map((x, i) => x * (Array.isArray(s) ? s[i] : s));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgb = c => [...c.map(v => Math.min(1, Math.max(0, v / 255))), 1];
const green = s => mul(PALETTE.sage, s);
const SPECIES = {
  lamiastrum: { match: '노랑꽃', leaf: 'toothed', green: [0.47, 0.72, 0.32], bloom: mul(PALETTE.butter, [1, 0.87, 0.36]) },
  galium: { match: '스위트우드', leaf: 'lance', green: [0.43, 0.71, 0.35], bloom: PALETTE.ivory },
  glechoma: { match: '그라운드아이비', leaf: 'kidney', green: [0.39, 0.67, 0.29], bloom: mul(PALETTE.lilac, [0.64, 0.60, 1]) },
  sieboldii: { match: '족도리풀', leaf: 'heart', green: [0.35, 0.64, 0.28], bloom: mul(PALETTE.clay, [0.48, 0.35, 0.46]) },
  canadense: { match: '북미족도리풀', leaf: 'broadheart', green: [0.49, 0.65, 0.23], bloom: mul(PALETTE.clay, [0.55, 0.39, 0.43]) },
  tiarella: { match: '티아렐라', leaf: 'lobed', green: [0.43, 0.68, 0.29], bloom: mix(PALETTE.ivory, PALETTE.blush, 0.12) },
  viola: { match: '비올라', leaf: 'heart', green: [0.44, 0.60, 0.30], bloom: mul(PALETTE.lilac, [0.76, 0.51, 1]) },
  vesca: { match: '유럽산딸기', leaf: 'toothed', green: [0.40, 0.72, 0.27], bloom: PALETTE.ivory },
  chiloensis: { match: '칠레딸기', leaf: 'rounded', green: [0.32, 0.62, 0.30], bloom: PALETTE.white },
  waldsteinia: { match: '발트슈타이니아', leaf: 'toothed', green: [0.50, 0.73, 0.27], bloom: mul(PALETTE.butter, [1.03, 0.91, 0.32]) },
};
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function random(seed) { let s = seed; return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const d = Math.hypot(...v) || 1; return v.map(x => x / d); };
const plus = (a, b) => a.map((x, k) => x + b[k]);
const scale = (v, s) => v.map(x => x * s);

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]); }
  return { min, max };
}
function part(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(n => n * 3);
    const n = cross([0, 1, 2].map(k => positions[b + k] - positions[a + k]), [0, 1, 2].map(k => positions[c + k] - positions[a + k]));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) { const n = unit(normals.slice(i, i + 3)); normals.splice(i, 3, ...n); }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p); return p;
}
// An atlas texel never provides the silhouette: every leaf, petal and fruit has a closed mesh.
const atlasUV = (tile, u, v) => [(tile % 2) * 0.5 + 0.018 + Math.max(0, Math.min(1, u)) * 0.464, Math.floor(tile / 2) * 0.5 + 0.018 + Math.max(0, Math.min(1, v)) * 0.464];
let sharedAtlas, silverLeafAtlas;
function atlas() {
  return sharedAtlas ??= texture(256, (u, v) => {
    const tile = (u >= 0.5 ? 1 : 0) + (v >= 0.5 ? 2 : 0);
    const x = (u * 2 % 1 - 0.036) / 0.928, y = (v * 2 % 1 - 0.036) / 0.928;
    let k = 0.97;
    if (tile < 2) {
      const rib = Math.abs(x - 0.5), branch = Math.abs(((y + Math.abs(x - 0.5) * 0.85) * 5.5) % 1 - 0.5);
      k = 0.86 + 0.10 * (1 - Math.abs(x - 0.5) * 1.5);
      if (rib < 0.012 || (branch < 0.025 && rib > 0.04 && rib < 0.43)) k += 0.12;
      if (tile === 1) {
        const palmate = Math.min(...[-1.25, -0.62, 0, 0.62, 1.25].map(a => Math.abs(x - 0.5 - a * (y - 0.08))));
        if (palmate < 0.013) k += 0.12;
      }
      k += Math.sin(x * 45 + y * 19) * Math.sin(y * 37) * 0.012;
    } else if (tile === 2) {
      const dx = x - 0.5, dy = y - 0.5, r = Math.hypot(dx, dy);
      k = 0.91 + Math.min(0.08, r * 0.15);
      if (r < 0.24 && Math.abs(Math.sin(Math.atan2(dx, dy) * 7)) < 0.16) k -= 0.075;
      if (r < 0.14) k *= 0.87;
    } else {
      const row = Math.floor(y * 6), xx = ((x * 7 + row * 0.5) % 1) - 0.5, yy = (y * 6 % 1) - 0.5;
      const seed = xx * xx / 0.016 + yy * yy / 0.04;
      k = seed < 1 ? 1.16 : seed < 2 ? 0.73 : 0.96 + 0.025 * Math.cos(x * 30);
    }
    return mul(PALETTE.white, k);
  }, { png: true });
}
function variegatedAtlas() {
  return silverLeafAtlas ??= texture(128, (u, v) => {
    const x = (u * 2 % 1 - 0.036) / 0.928, y = (v * 2 % 1 - 0.036) / 0.928;
    const band = Math.abs(x - 0.5) - (0.15 + Math.sin(y * 8) * 0.025);
    const patch = Math.exp(-band * band * 210) * Math.max(0, Math.sin(Math.PI * Math.max(0, Math.min(1, y))));
    const base = mix(green(SPECIES.lamiastrum.green), PALETTE.sage, patch * 0.58);
    const rib = Math.abs(x - 0.5) < 0.014;
    return mul(base, rib ? 1.12 : 0.96 + Math.sin(y * 39 + x * 19) * 0.015);
  }, { png: true });
}

function frame(yaw, tilt = 0) {
  return { right: [Math.cos(yaw), 0, -Math.sin(yaw)], forward: [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)], up: [-Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), -Math.cos(yaw) * Math.sin(tilt)] };
}
function place(p, f, x, y, z) { return p.map((v, k) => v + x * f.right[k] + y * f.up[k] + z * f.forward[k]); }

// Softly convex upper and lower fans, with distinct normals across a paper-thin rounded rim.
function cushion(mat, p, f, outline, tile, bulge, thickness, uvBounds = [-0.5, 0, 0.5, 1]) {
  const P = [], U = [], I = [], n = outline.length;
  const cz = (uvBounds[1] + uvBounds[3]) / 2;
  const uv = (x, z) => atlasUV(tile, (x - uvBounds[0]) / (uvBounds[2] - uvBounds[0]), (z - uvBounds[1]) / (uvBounds[3] - uvBounds[1]));
  for (const side of [1, -1]) {
    P.push(...place(p, f, 0, side === 1 ? bulge : -thickness, cz)); U.push(...uv(0, cz));
    for (const [x, z] of outline) {
      const curl = Math.max(0, z - cz) * 0.065;
      P.push(...place(p, f, x, curl + side * thickness * 0.18, z)); U.push(...uv(x, z));
    }
  }
  for (let i = 0; i < n; i++) {
    const a = 1 + i, b = 1 + (i + 1) % n, c = n + 1;
    I.push(0, a, b, c, c + b, c + a, a, c + a, c + b, a, c + b, b);
  }
  return part(mat, P, U, I);
}
function leaf(mat, p, length, width, yaw, tilt, kind, segments = 16) {
  const n = kind === 'lance' ? 8 : kind === 'lobed' ? 20 : segments, outline = [];
  const hearts = [[0, 1], [0.18, 0.83], [0.34, 0.66], [0.46, 0.46], [0.5, 0.23], [0.44, 0.04], [0.26, -0.025], [0.10, 0.045], [0, 0.15], [-0.10, 0.045], [-0.26, -0.025], [-0.44, 0.04], [-0.5, 0.23], [-0.46, 0.46], [-0.34, 0.66], [-0.18, 0.83]];
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU; let x, z;
    if (['heart', 'broadheart', 'kidney'].includes(kind)) {
      [x, z] = hearts[i];
      if (kind === 'kidney') { z = z * 0.76; x *= 1 + 0.035 * Math.cos(8 * a); }
      if (kind === 'broadheart') z = z * 0.91;
      x *= width; z *= length;
    } else {
      let r = 1;
      if (kind === 'lobed') r = 0.91 + 0.09 * Math.cos(5 * a);
      if (kind === 'toothed') r = i % 2 ? 0.92 : 1.045;
      x = Math.sin(a) * width / 2 * r;
      z = (1 + Math.cos(a) * r) / 2 * length;
      if (kind === 'lance') x *= 0.8 + 0.2 * Math.sin(a / 2);
    }
    outline.push([x, z]);
  }
  return cushion(mat, p, frame(yaw, tilt), outline, ['heart', 'broadheart', 'kidney', 'lobed'].includes(kind) ? 1 : 0, width * 0.12, length * 0.012, [-width / 2, 0, width / 2, length]);
}
function stem(p, q, r = 0.006, mat = 2) {
  const axis = unit(q.map((v, i) => v - p[i]));
  const right = unit(cross(Math.abs(axis[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], axis)), up = cross(axis, right);
  const P = [], U = [], I = [], n = 5;
  for (const [j, center] of [p, q].entries()) for (let i = 0; i < n; i++) {
    const a = i / n * TAU, rr = r * (j ? 0.72 : 1);
    P.push(...center.map((x, k) => x + rr * (right[k] * Math.cos(a) + up[k] * Math.sin(a)))); U.push(...atlasUV(0, i / n, j));
  }
  for (let i = 0; i < n; i++) { const k = (i + 1) % n; I.push(i, k, n + k, i, n + k, n + i); }
  I.push(0, 2, 1, 0, 3, 2, 0, 4, 3, 5, 6, 7, 5, 7, 8, 5, 8, 9);
  return part(mat, P, U, I);
}
function flower(p, radius, petals = 5, yaw = 0, tilt = -0.32, mat = 3, depth = 0.12, samples = 6) {
  const outline = [], n = petals * samples;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, local = ((a + Math.PI / petals) % (TAU / petals)) - Math.PI / petals;
    const c = petals === 3 ? 0.52 : 0.60, petal = 1 - c;
    const r = radius * (c * Math.cos(local) + Math.sqrt(Math.max(0.008, petal * petal - c * c * Math.sin(local) ** 2)));
    outline.push([Math.sin(a) * r, Math.cos(a) * r]);
  }
  const f = frame(yaw, tilt);
  cushion(mat, p, f, outline, 2, radius * depth, radius * 0.055, [-radius, -radius, radius, radius]);
  bead(4, plus(p, scale(f.up, radius * (depth + 0.09))), [radius * 0.16, radius * 0.08, radius * 0.16], 5, 2, 1);
}
function bead(mat, p, radii, segments = 6, tile = 3, rings = 3) {
  const P = [p[0], p[1] - radii[1], p[2]], U = [...atlasUV(tile, 0.5, 0)], I = [];
  for (let j = 1; j <= rings; j++) for (let i = 0; i < segments; i++) {
    const a = i / segments * TAU, t = Math.PI * j / (rings + 1);
    P.push(p[0] + radii[0] * Math.sin(t) * Math.cos(a), p[1] - radii[1] * Math.cos(t), p[2] + radii[2] * Math.sin(t) * Math.sin(a)); U.push(...atlasUV(tile, i / segments, j / 4));
  }
  const top = P.length / 3; P.push(p[0], p[1] + radii[1], p[2]); U.push(...atlasUV(tile, 0.5, 1));
  for (let i = 0; i < segments; i++) {
    const k = (i + 1) % segments;
    I.push(0, 1 + k, 1 + i, top, 1 + (rings - 1) * segments + i, 1 + (rings - 1) * segments + k);
    for (let j = 0; j < rings - 1; j++) { const a = 1 + j * segments + i, b = 1 + j * segments + k; I.push(a, b, b + segments, a, b + segments, a + segments); }
  }
  for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  return part(mat, P, U, I);
}

function fit(row) {
  const parts = allParts(), B = bounds(parts.flatMap(p => p.positions));
  const target = [row.w, row.h, row.d], s = target.map((v, k) => v / (B.max[k] - B.min[k]));
  const center = [(B.max[0] + B.min[0]) / 2, B.min[1], (B.max[2] + B.min[2]) / 2];
  let count = 0;
  for (const p of parts) {
    count += p.positions.length / 3;
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / s[k]));
      for (let k = 0; k < 3; k++) { p.positions[i + k] = (p.positions[i + k] - center[k]) * s[k]; p.normals[i + k] = n[k]; }
    }
    p.box = bounds(p.positions);
  }
  if (count > 2500) throw Error(`Family budget exceeded: ${count} points for ${row.short}`);
}

export default async function make(row) {
  // The hash id has no species in its short name; names are authoritative for it too.
  const entry = Object.entries(SPECIES).find(([key, s]) => key !== 'sieboldii' && (row.name.includes(s.match) || row.short.includes(key))) || ['sieboldii', SPECIES.sieboldii];
  const [species, s] = entry;
  const spread = /비대칭|넓게/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(hash(species + (spread ? ':spreading' : ':basic'))), rnd = (a, b) => a + (b - a) * rng();
  const pickLeaf = i => i % 4 === 0 ? 1 : 0;
  const cluster = (i, count) => {
    const angle = i / count * TAU + rnd(-0.25, 0.25) + (hash(species) % 41) * 0.1;
    const radius = (i === 0 ? 0.03 : rnd(0.18, spread ? 0.38 : 0.31));
    return [Math.sin(angle) * radius + (spread && i > count / 2 ? 0.085 : 0), 0.008, Math.cos(angle) * radius];
  };
  if (species === 'sieboldii' || species === 'canadense') {
    const broad = species === 'canadense', count = spread ? 16 : 13;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + rnd(-0.28, 0.28), r = i < 4 ? 0.04 : rnd(0.08, 0.31);
      const root = [Math.sin(a) * r * 0.7, 0.006, Math.cos(a) * r * 0.7];
      const p = [root[0] + Math.sin(a) * 0.05, rnd(0.11, 0.23), root[2] + Math.cos(a) * 0.05];
      stem(root, p, 0.0055);
      leaf(pickLeaf(i), p, rnd(broad ? 0.28 : 0.31, broad ? 0.36 : 0.40), rnd(broad ? 0.36 : 0.30, broad ? 0.44 : 0.36), a, rnd(-0.30, 0.38), s.leaf);
    }
    for (let i = 0; i < 2; i++) {
      const p = [rnd(-0.18, 0.18), 0.044, rnd(0.08, 0.22)];
      bead(5, p, [0.029, 0.026, 0.029], 6, 2);
      flower(plus(p, [0, 0.023, 0]), 0.029, 3, rng() * TAU, -0.15, 5, -0.12);
    }
  } else if (species === 'galium') {
    const count = spread ? 5 : 4;
    for (let i = 0; i < count; i++) {
      const root = cluster(i, count), top = plus(root, [rnd(-0.035, 0.035), rnd(0.34, 0.53), rnd(-0.04, 0.04)]);
      stem(root, top, 0.005);
      for (const level of [0.29, 0.59]) {
        const p = mix(root, top, level);
        for (let j = 0; j < 6; j++) leaf(pickLeaf(i + j), p, rnd(0.16, 0.20), 0.060, j / 6 * TAU + i * 0.7, rnd(-0.08, 0.12), 'lance');
      }
      for (let j = 0; j < 3; j++) {
        const a = j / 3 * TAU + i, p = plus(top, [Math.sin(a) * 0.060, j === 0 ? 0.034 : 0, Math.cos(a) * 0.060]);
        stem(plus(top, [0, -0.06, 0]), p, 0.0033); flower(p, 0.051, 4, a, -0.18);
      }
    }
  } else if (species === 'lamiastrum' || species === 'glechoma') {
    const ivy = species === 'glechoma', count = spread ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const root = cluster(i, count), a = rng() * TAU;
      const top = plus(root, [Math.sin(a) * 0.075, rnd(ivy ? 0.27 : 0.35, ivy ? 0.42 : 0.52), Math.cos(a) * 0.075]);
      stem(root, top, ivy ? 0.005 : 0.007);
      if (i) stem([0, 0.009, 0], root, 0.0055);
      for (let j = 0; j < 2; j++) for (let side = 0; side < 2; side++) {
        const p = mix(root, top, 0.21 + j * 0.35), yaw = a + side * Math.PI + j * 0.65;
        leaf(pickLeaf(i + j + side), p, ivy ? 0.18 : 0.24, ivy ? 0.19 : 0.15, yaw, rnd(-0.12, 0.27), s.leaf, ivy ? 16 : 14);
      }
      for (let j = 0; j < 3; j++) {
        const p = plus(top, [Math.sin(a + j * 2) * 0.056, j * -0.047, Math.cos(a + j * 2) * 0.056]);
        const f = frame(a + j * 2, -0.65);
        // A plump hood and open lower lip keep these blooms distinct from radial violets.
        if (j === 0) cushion(3, p, f, [[0, 0.09], [0.06, 0.058], [0.067, 0], [0.032, -0.028], [0, -0.009], [-0.032, -0.028], [-0.067, 0], [-0.06, 0.058]], 2, 0.027, 0.008, [-0.07, -0.03, 0.07, 0.09]);
        flower(plus(p, scale(f.forward, -0.022)), ivy ? 0.055 : 0.067, 3, a + j * 2, -0.70, 3, 0.07);
      }
    }
  } else if (species === 'tiarella') {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const root = cluster(i, count);
      for (let j = 0; j < 3; j++) {
        const a = i * 1.3 + j / 3 * TAU, p = plus(root, [0, rnd(0.07, 0.12), 0]);
        stem(root, p, 0.006); leaf(pickLeaf(i + j), p, 0.22, 0.24, a, rnd(-0.1, 0.28), 'lobed');
      }
      const top = plus(root, [rnd(-0.12, 0.12), rnd(0.65, 0.86), rnd(-0.08, 0.08)]);
      stem(root, top, 0.006);
      for (let j = 0; j < 5; j++) {
        const a = j * 2.399 + i, p = mix(root, top, 0.59 + j * 0.087), rr = (1 - j * 0.11) * 0.060;
        p[0] += Math.sin(a) * 0.032; p[2] += Math.cos(a) * 0.032;
        flower(p, rr, 4, a, -0.4, j < 2 ? 6 : 3, 0.2, 4);
      }
      bead(3, plus(top, [0, 0.018, 0]), [0.014, 0.025, 0.014], 5, 2);
    }
  } else if (species === 'viola') {
    const count = spread ? 6 : 5;
    for (let i = 0; i < (spread ? 12 : 10); i++) {
      const a = i * 2.399 + rnd(-0.2, 0.2), root = [Math.sin(a) * rnd(0.04, 0.15), 0.005, Math.cos(a) * rnd(0.04, 0.15)];
      const p = plus(root, [Math.sin(a) * 0.03, rnd(0.08, 0.17), Math.cos(a) * 0.03]);
      stem(root, p, 0.005); leaf(pickLeaf(i), p, rnd(0.17, 0.24), rnd(0.15, 0.20), a, rnd(-0.15, 0.4), 'heart');
    }
    for (let i = 0; i < count; i++) {
      const a = i / count * TAU + 0.4, root = [Math.sin(a) * 0.10, 0.005, Math.cos(a) * 0.10];
      const p = [Math.sin(a) * 0.15, rnd(0.38, 0.56), Math.cos(a) * 0.15];
      stem(root, p, 0.007);
      flower(p, rnd(0.14, 0.17), 5, a * 0.3, -0.88, 3, 0.13);
    }
  } else {
    const strawberry = species !== 'waldsteinia', coastal = species === 'chiloensis', count = spread ? 7 : 6;
    for (let i = 0; i < count; i++) {
      const root = cluster(i, count), a = i * 2.399 + rnd(-0.3, 0.3), crown = plus(root, [0, rnd(0.13, 0.22), 0]);
      stem(root, crown, 0.006);
      if (i > 0 && i < 4) stem([0, 0.008, 0], root, 0.005, 5);
      for (let j = -1; j <= 1; j++) {
        const yaw = a + j * 0.95, p = plus(crown, [Math.sin(yaw) * 0.02, j === 0 ? 0.01 : -0.01, Math.cos(yaw) * 0.02]);
        leaf(pickLeaf(i + j), p, coastal ? 0.19 : 0.20, coastal ? 0.17 : 0.14, yaw, rnd(-0.05, 0.22), s.leaf, 12);
      }
      const p = plus(root, [Math.sin(a + 1) * 0.10, rnd(0.29, 0.43), Math.cos(a + 1) * 0.10]);
      for (let j = 0; j < 2; j++) {
        const bloom = plus(p, [Math.sin(a + j * 2.5) * 0.06, j ? -0.06 : 0, Math.cos(a + j * 2.5) * 0.06]);
        stem(root, bloom, 0.005); flower(bloom, strawberry ? 0.071 : 0.098, 5, a + j, -0.3);
      }
      if (strawberry) {
        const berry = plus(root, [Math.sin(a) * 0.20, rnd(0.16, 0.27), Math.cos(a) * 0.20]);
        stem(mix(root, p, 0.67), plus(berry, [0, 0.043, 0]), 0.0045);
        bead(5, berry, [coastal ? 0.052 : 0.045, 0.058, coastal ? 0.052 : 0.045], 7);
        const sepals = [];
        for (let j = 0; j < 10; j++) { const a = j / 10 * TAU, r = j % 2 ? 0.012 : 0.036; sepals.push([Math.sin(a) * r, Math.cos(a) * r]); }
        cushion(1, plus(berry, [0, 0.047, 0]), frame(0, 0), sepals, 0, 0.005, 0.002, [-0.04, -0.04, 0.04, 0.04]);
      }
    }
  }
  fit(row);
  const base = green(s.green);
  return {
    materials: [
      { name: `${species} mature veined leaves`, color: rgb(species === 'lamiastrum' ? PALETTE.white : base), texture: species === 'lamiastrum' ? 1 : 0 },
      { name: `${species} young leaf variation`, color: rgb(species === 'lamiastrum' ? PALETTE.ivory : mul(base, [1.09, 1.08, 0.96])), texture: species === 'lamiastrum' ? 1 : 0 },
      { name: 'Supple green petioles and runners', color: rgb(mul(base, [0.80, 0.88, 0.72])), texture: 0 },
      { name: `${species} petals`, color: rgb(s.bloom), texture: 0 },
      { name: 'Warm pollen centres', color: rgb(mul(PALETTE.butter, [0.95, 0.78, 0.32])), texture: 0 },
      { name: strawberryColorName(species), color: rgb(species === 'vesca' ? mul(PALETTE.clay, [1.10, 0.42, 0.42]) : species === 'chiloensis' ? mul(PALETTE.blush, [0.96, 0.48, 0.44]) : mul(PALETTE.clay, [0.49, 0.40, 0.40])), texture: 0 },
      { name: 'Blush tinted basal florets', color: rgb(mix(PALETTE.blush, PALETTE.ivory, 0.50)), texture: 0 },
    ],
    textures: species === 'lamiastrum' ? [await atlas(), await variegatedAtlas()] : [await atlas()],
    bake: { strength: 0.27, far: Math.max(0.025, row.h * 0.22) },
  };
}
function strawberryColorName(species) { return ['vesca', 'chiloensis'].includes(species) ? 'Rounded seed flecked ripe strawberry' : 'Earth coloured crowns and hidden flowers'; }
