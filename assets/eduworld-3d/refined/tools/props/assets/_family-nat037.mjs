// Floating-leaved wetland plants. All silhouettes are closed opaque geometry.
// Palette-derived pigments and two identical shared atlases are reused by all 19 assets.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const pigment = (name, factors) => PALETTE[name].map((v, k) => v * factors[k]);
const linear = c => [...c.map(v => Math.pow(Math.max(0, Math.min(255, v)) / 255, 2.2)), 1];
const normalize = v => { const m = Math.hypot(...v) || 1; return v.map(n => n / m); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((n, k) => n - b[k]);

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h += 0x6d2b79f5; let t = Math.imul(h ^ h >>> 15, h | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, uvs, indices) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(n => n * 3);
    const face = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += face[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...normalize(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

// Compact closed ellipsoid, 26 points at the usual 8 segments.
function pebble(material, c, r, angle = 0, segments = 8) {
  const P = [c[0], c[1] + r[1], c[2]], U = [0.5, 0], I = [];
  for (let j = 1; j <= 3; j++) for (let i = 0; i < segments; i++) {
    const a = TAU * i / segments, lat = Math.PI * j / 4;
    const x = Math.sin(a) * Math.sin(lat) * r[0], z = Math.cos(a) * Math.sin(lat) * r[2];
    P.push(c[0] + x * Math.cos(angle) + z * Math.sin(angle), c[1] + Math.cos(lat) * r[1], c[2] - x * Math.sin(angle) + z * Math.cos(angle));
    U.push(i / segments, j / 4);
  }
  const bottom = P.length / 3;
  P.push(c[0], c[1] - r[1], c[2]); U.push(0.5, 1);
  for (let i = 0; i < segments; i++) {
    const next = (i + 1) % segments;
    I.push(0, 1 + i, 1 + next);
    for (let j = 0; j < 2; j++) {
      const a = 1 + j * segments + i, b = 1 + j * segments + next;
      I.push(a, a + segments, b, b, a + segments, b + segments);
    }
    I.push(bottom, 1 + 2 * segments + next, 1 + 2 * segments + i);
  }
  return mesh(material, P, U, I);
}

function stem(a, b, radius = 0.004, material = 2, swelling = 1) {
  const direction = normalize(sub(b, a));
  const u = normalize(cross(direction, Math.abs(direction[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const v = cross(direction, u), count = 6, P = [], U = [], I = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < count; i++) {
    const at = j ? b : a, angle = TAU * i / count, r = radius * (j ? swelling : 1);
    P.push(...at.map((n, k) => n + r * (u[k] * Math.cos(angle) + v[k] * Math.sin(angle))));
    U.push(i / count, j);
  }
  P.push(...a, ...b); U.push(0.5, 0, 0.5, 1);
  for (let i = 0; i < count; i++) {
    const n = (i + 1) % count;
    I.push(i, n, count + i, n, count + n, count + i, 2 * count, n, i, 2 * count + 1, count + i, count + n);
  }
  return mesh(material, P, U, I);
}

function atlasUV(x, z, tile = 0) {
  return [(tile % 2 + 0.045 + (x + 1) * 0.455) / 2, (Math.floor(tile / 2) + 0.045 + (z + 1) * 0.455) / 2];
}

// A gently domed, thick leaf with an actual open sinus or an actual raised tray rim.
function pad(c, rx, rz, angle, { material = 0, notch = 0, heart = false, rim = 0, quilt = 0, scallop = 0, tile = 0, tilt = 0, segments = 24 } = {}) {
  const boundary = [];
  const opening = notch * 0.60;
  if (notch && !heart) boundary.push([0, 0.035], [Math.sin(opening) * 0.24, 0.18], [Math.sin(opening) * 0.56, 0.62]);
  for (let i = 0; i < segments; i++) {
    const a = notch && !heart ? opening + (TAU - opening * 2) * i / (segments - 1) : TAU * i / segments;
    const r = 1 + scallop * Math.cos(a * (quilt ? 14 : 7));
    if (heart) {
      const x = Math.sin(a) * (0.30 + 0.70 * Math.sin(a) ** 2);
      const z = 0.20 * Math.cos(a) + 0.80 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17;
      boundary.push([x * r, z * r]);
    } else boundary.push([Math.sin(a) * r, Math.cos(a) * r]);
  }
  if (notch && !heart) boundary.push([-Math.sin(opening) * 0.56, 0.62], [-Math.sin(opening) * 0.24, 0.18]);
  const pivot = [0, notch ? -0.14 : 0], n = boundary.length;
  const rings = rim ? [[0.5, 0.014], [0.92, 0], [0.98, rim], [1, rim * 0.87], [1, -0.025]] : [[0.52, 0.026], [1, 0], [1, -0.026]];
  const P = [], U = [], I = [];
  function vertex(x, z, y) {
    P.push(c[0] + Math.cos(angle) * x * rx + Math.sin(angle) * z * rz, c[1] + y + tilt * z, c[2] - Math.sin(angle) * x * rx + Math.cos(angle) * z * rz);
    U.push(...atlasUV(x, z, tile));
  }
  vertex(...pivot, 0.018);
  for (let j = 0; j < rings.length; j++) {
    const [t, y] = rings[j];
    for (const [bx, bz] of boundary) {
      const x = pivot[0] + (bx - pivot[0]) * t, z = pivot[1] + (bz - pivot[1]) * t;
      const wave = j === rings.length - 1 ? 0 : 0.008 * Math.sin(Math.atan2(x, z) * 3 + angle);
      const ribs = quilt && j < rings.length - 1 ? quilt * (0.5 + 0.5 * Math.cos(Math.atan2(x, z) * 7)) * Math.sin(Math.PI * t * 0.85) : 0;
      vertex(x, z, y + wave + ribs);
    }
  }
  const bottom = P.length / 3;
  vertex(...pivot, -0.03);
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    I.push(0, 1 + i, 1 + next);
    for (let j = 0; j < rings.length - 1; j++) {
      const a = 1 + j * n + i, b = 1 + j * n + next;
      I.push(a, a + n, b, b, a + n, b + n);
    }
    I.push(bottom, 1 + (rings.length - 1) * n + next, 1 + (rings.length - 1) * n + i);
  }
  mesh(material, P, U, I);
  return { c, rx, rz, angle };
}

// Cupped petals have rounded shoulders/tips and closed, shaded undersides (24 points).
function petal(c, angle, length, width, rise, material, frill = 0) {
  const P = [], U = [], I = [], rows = [0, 0.36, 0.76, 1];
  for (const row of rows) for (const side of [-1, 0, 1]) {
    const t = row === 1 && side !== 0 ? 0.96 : row;
    const w = width * (row === 0 ? 0.16 : row < 0.5 ? 0.94 : row < 0.9 ? 0.73 : 0.23);
    const x = side * w * 0.5, z = length * t;
    P.push(c[0] + Math.cos(angle) * x + Math.sin(angle) * z,
      c[1] + rise * t + Math.sin(t * Math.PI) * length * 0.24 + side * side * width * 0.22 + frill * side * Math.sin(t * 13),
      c[2] - Math.sin(angle) * x + Math.cos(angle) * z);
    U.push((side + 1) / 2, t);
  }
  const top = P.length / 3;
  for (let i = 0; i < top; i++) { P.push(P[i * 3], P[i * 3 + 1] - 0.012, P[i * 3 + 2]); U.push(U[i * 2], U[i * 2 + 1]); }
  for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
    const a = j * 3 + i, b = a + 1, d = a + 3;
    I.push(a, d, b, b, d, d + 1, a + top, b + top, d + top, b + top, d + 1 + top, d + top);
  }
  const outline = [0, 1, 2, 5, 8, 11, 10, 9, 6, 3];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    I.push(a, b, a + top, b, b + top, a + top);
  }
  return mesh(material, P, U, I);
}

const LOOKS = {
  'nuphar-lutea': { green: pigment('sage', [0.53, 0.79, 0.37]), flower: pigment('butter', [1.04, 0.93, 0.35]), type: 'cup', notch: 0.36, tile: 0 },
  'nuphar-japonica': { green: pigment('sage', [0.43, 0.72, 0.40]), flower: pigment('butter', [1.03, 0.86, 0.32]), type: 'cup', notch: 0.44, tile: 0 },
  'victoria-amazonica': { green: pigment('sage', [0.47, 0.77, 0.40]), flower: pigment('blush', [1.03, 0.69, 0.96]), type: 'lily', rim: 0.07, tile: 1 },
  'victoria-cruziana': { green: pigment('sage', [0.39, 0.71, 0.39]), flower: pigment('blush', [1.03, 0.63, 0.90]), type: 'lily', rim: 0.20, tile: 1 },
  'euryale-ferox': { green: pigment('sage', [0.53, 0.69, 0.31]), flower: pigment('blush', [1.02, 0.57, 0.91]), type: 'prickly', quilt: 0.05, tile: 2 },
  'nymphoides-peltata': { green: pigment('sage', [0.51, 0.83, 0.30]), flower: pigment('butter', [1.06, 0.98, 0.32]), type: 'star', notch: 0.35, tile: 0 },
  'nymphoides-indica': { green: pigment('sage', [0.40, 0.74, 0.40]), flower: mix(PALETTE.ivory, PALETTE.butter, 0.62), type: 'fringe', notch: 0.25, tile: 1 },
  'nymphoides-aquatica': { green: pigment('sage', [0.46, 0.71, 0.32]), flower: PALETTE.ivory, type: 'banana', notch: 0.29, tile: 2 },
  'nymphoides-cristata': { green: pigment('sage', [0.55, 0.77, 0.37]), flower: mix(PALETTE.ivory, PALETTE.butter, 0.38), type: 'crest', notch: 0.40, tile: 0 },
  'trapa-natans': { green: pigment('sage', [0.45, 0.75, 0.28]), flower: PALETTE.ivory, type: 'rosette', tile: 3 },
};

async function atlases() {
  const leaf = await texture(256, (u, v) => {
    const tx = Math.floor(u * 2), ty = Math.floor(v * 2), tile = ty * 2 + tx;
    const x = (u * 2 % 1 - 0.5) * 2, z = (v * 2 % 1 - 0.5) * 2;
    const a = Math.atan2(x, z + 0.15), r = Math.hypot(x, z + 0.15);
    let k = 0.955 + 0.014 * Math.sin(x * 11 + Math.sin(z * 8)) + 0.01 * Math.cos(z * 19 + x * 9);
    if (tile === 3) {
      const vein = Math.min(Math.abs(x), Math.abs((Math.abs(x) * 1.25 - z * 1.8 + 3) % 0.29 - 0.145));
      if (vein < 0.017) k += 0.075;
      if (vein > 0.022 && vein < 0.036) k -= 0.065;
    } else {
      const ribs = Math.abs(Math.sin(a * (tile === 1 ? 8 : 7))) * Math.max(0.12, r);
      if (ribs < 0.022) k += 0.085;
      if (ribs > 0.026 && ribs < 0.054) k -= tile === 2 ? 0.17 : 0.11;
      const veins = Math.abs(Math.sin(r * 30 + a * 7));
      if (tile !== 0 && veins < 0.11) k -= tile === 2 ? 0.055 : 0.035;
      if (tile === 2) k -= 0.025 * (0.5 + 0.5 * Math.sin(x * 39) * Math.cos(z * 31));
    }
    return PALETTE.white.map(c => Math.min(255, c * k));
  }, { quality: 86 });
  const petalMap = await texture(128, (u, v) => {
    const rib = Math.pow(Math.abs(Math.cos((u - 0.5) * Math.PI * 6 + Math.sin(v * 4) * 0.3)), 12);
    const dot = Math.sin(u * 141) * Math.cos(v * 127) > 0.93 && v < 0.42;
    const k = 0.95 + 0.035 * v - 0.045 * rib - (dot ? 0.075 : 0);
    return PALETTE.white.map(c => c * k);
  }, { png: true });
  return [leaf, petalMap];
}

function flower(c, look, rng, scale = 1) {
  const phase = rng() * TAU, type = look.type;
  stem([c[0] - 0.016, 0, c[2] + 0.013], c, 0.0045);
  if (type === 'cup') {
    for (let i = 0; i < 5; i++) petal(c, phase + i * TAU / 5, 0.055 * scale, 0.048 * scale, 0.16, 3);
    for (let i = 0; i < 5; i++) petal([c[0], c[1] + 0.045, c[2]], phase + (i + 0.5) * TAU / 5, 0.032 * scale, 0.026 * scale, 0.14, 4);
    pebble(5, [c[0], c[1] + 0.15, c[2]], [0.023 * scale, 0.035, 0.023 * scale]);
    for (let i = 0; i < 5; i++) {
      const a = phase + i * TAU / 5;
      pebble(4, [c[0] + Math.sin(a) * 0.014 * scale, c[1] + 0.179, c[2] + Math.cos(a) * 0.014 * scale], [0.0045, 0.012, 0.0045], a, 6);
    }
  } else if (type === 'lily' || type === 'prickly') {
    const lily = type === 'lily';
    for (let i = 0; i < 3; i++) petal([c[0], c[1] - 0.045, c[2]], phase + i * TAU / 3, 0.046 * scale, 0.019 * scale, 0.06, 6);
    const count = lily ? 10 : 7;
    for (let i = 0; i < count; i++) petal(c, phase + i * TAU / count, (lily ? 0.084 : 0.055) * scale, (lily ? 0.048 : 0.034) * scale, lily ? 0.25 : 0.27, 3);
    for (let i = 0; i < (lily ? 7 : 5); i++) petal([c[0], c[1] + 0.045, c[2]], phase + (i + 0.45) * TAU / (lily ? 7 : 5), (lily ? 0.055 : 0.034) * scale, (lily ? 0.032 : 0.026) * scale, lily ? 0.32 : 0.27, 4);
    pebble(5, [c[0], c[1] + 0.15, c[2]], [0.021 * scale, 0.075, 0.021 * scale]);
  } else {
    for (let i = 0; i < 5; i++) {
      const a = phase + i * TAU / 5;
      petal(c, a, (type === 'fringe' ? 0.052 : 0.055) * scale, (type === 'fringe' ? 0.025 : 0.038) * scale, 0.065, 3, type === 'star' ? 0.006 : 0.011);
      if (type === 'fringe' || type === 'crest') petal([c[0], c[1] + 0.013, c[2]], a, 0.026 * scale, 0.010 * scale, 0.09, 4);
    }
    pebble(5, [c[0], c[1] + 0.035, c[2]], [0.019 * scale, 0.035, 0.019 * scale]);
  }
}

function diamond(c, angle, length, width, material, lift) {
  const outline = [[0, 0], [-0.30, 0.20], [-0.52, 0.48], [-0.43, 0.56], [-0.53, 0.73], [-0.32, 0.78], [0, 1], [0.32, 0.78], [0.53, 0.73], [0.43, 0.56], [0.52, 0.48], [0.30, 0.20]];
  const P = [], U = [], I = [], n = outline.length;
  function vertex(x, z, down = 0) {
    P.push(c[0] + Math.cos(angle) * x * width + Math.sin(angle) * z * length,
      c[1] + z * lift + Math.sin(Math.PI * z) * 0.04 - Math.abs(x) * 0.018 - down,
      c[2] - Math.sin(angle) * x * width + Math.cos(angle) * z * length);
    U.push(...atlasUV(x * 1.7, z * 2 - 1, 3));
  }
  vertex(0, 0.52);
  for (const [x, z] of outline) vertex(x, z);
  for (const [x, z] of outline) vertex(x, z, 0.024);
  vertex(0, 0.52, 0.026);
  const bottom = P.length / 3 - 1;
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    I.push(0, i + 1, next + 1, i + 1, i + 1 + n, next + 1, next + 1, i + 1 + n, next + 1 + n, bottom, next + 1 + n, i + 1 + n);
  }
  mesh(material, P, U, I);
}

function rosettes(spread, rng) {
  const centers = spread ? [[-0.26, -0.12], [0.23, -0.16], [0.04, 0.28]] : [[-0.17, 0.23], [0.18, -0.06], [-0.13, -0.30]];
  for (let j = 0; j < centers.length; j++) {
    const [cx, cz] = centers[j], phase = rng() * TAU, count = spread ? 8 : j === 2 ? 6 : 8;
    const size = j === 2 && !spread ? 0.86 : 1;
    const hub = [cx, 0.20 + rng() * 0.025, cz];
    stem([cx, 0, cz], hub, 0.008);
    pebble(1, hub, [0.042, 0.045, 0.042]);
    for (let i = 0; i < count; i++) {
      const a = phase + i * TAU / count + (rng() - 0.5) * 0.11;
      const start = [cx + Math.sin(a) * 0.047, 0.24 + rng() * 0.025, cz + Math.cos(a) * 0.047];
      stem(hub, start, 0.004, 2, 1.15);
      if (i % 2 === 0) pebble(1, [cx + Math.sin(a) * 0.046, 0.24, cz + Math.cos(a) * 0.046], [0.014, 0.028, 0.028], a);
      diamond(start, a, (0.20 + rng() * 0.035) * size, 0.21 * size, i % 4 === 0 ? 1 : 0, 0.055 + rng() * 0.045);
    }
    for (let i = 0; i < 3; i++) {
      const a = phase + (i + 0.35) * TAU / 3;
      diamond([cx, 0.30, cz], a, 0.105 * size, 0.115 * size, 1, 0.105);
    }
  }
}

// Catalog dimensions are enforced on the actual final vertices, not on invisible anchors.
function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((n, k) => n / (max[k] - min[k]));
  const center = [(max[0] + min[0]) / 2, min[1], (max[2] + min[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = normalize(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const firstPart = allParts().length;
  const species = row.short.replace(/^nature-landscape-plus-/, '').replace(/-\d{3}-v\d+$/, '');
  const look = LOOKS[species];
  if (!look) throw Error(`Unknown nat037 species: ${row.name} (${row.short})`);
  const spread = /넓게|퍼진/.test(row.name) || /-002-v\d+$/.test(row.short);
  const rng = random(`nat037:${species}:${spread ? 'spread' : 'basic'}`);
  if (look.type === 'rosette') {
    rosettes(spread, rng);
  } else {
    const big = ['lily', 'prickly'].includes(look.type);
    const base = spread ? [[-0.30, 0.06], [0.04, 0.29], [0.31, 0.06], [0.14, -0.27], [-0.22, -0.25]] : [[-0.22, 0.06], [0.04, 0.32], [0.24, -0.05], [-0.08, -0.31]];
    for (let i = 0; i < base.length; i++) {
      const [bx, bz] = base[i], x = bx + (rng() - 0.5) * 0.07, z = bz + (rng() - 0.5) * 0.075;
      const banana = look.type === 'banana';
      const y = banana ? 0.25 + i * 0.05 : 0.16 + i * 0.023;
      const radius = 0.268 * (0.89 + rng() * 0.18);
      const narrow = species === 'nuphar-japonica' ? 0.79 : banana ? 0.86 : 1;
      const angle = Math.atan2(x, z) + (rng() - 0.5) * 0.8;
      const options = { material: i % 4 === 3 ? 1 : 0, notch: look.notch, heart: species.startsWith('nymphoides-'), rim: look.rim, quilt: look.quilt, scallop: look.type === 'prickly' ? 0.028 : 0.012, tile: look.tile, tilt: banana ? 0.045 : 0.015 * (rng() - 0.5), segments: big ? 28 : 24 };
      pad([x, y, z], radius * narrow, radius * (species === 'nuphar-japonica' ? 1.10 : 0.94), angle, options);
      stem([x * 0.55, 0, z * 0.55], [x, y, z], big ? 0.0042 : 0.0036);
      if (look.type === 'prickly') {
        for (let k = 0; k < 7; k++) {
          const a = k * 2.39996 + angle, r = radius * (0.37 + 0.47 * rng());
          pebble(2, [x + Math.sin(a) * r, y + 0.07, z + Math.cos(a) * r * 0.94], [0.0045, 0.045, 0.0045], a, 4);
        }
      }
    }
    // A younger central pad closes the crown while the large outer leaves keep their full catalog spread.
    if (look.type === 'prickly') {
      pad([0.005, 0.14, 0.015], 0.15, 0.15, 0.45, { material: 1, tile: 2, quilt: 0.035, scallop: 0.024, segments: 24 });
    } else if (species.startsWith('nymphoides-') && look.type !== 'banana') {
      pad([0, 0.20, 0.015], 0.15, 0.16, rng() * TAU, { material: 1, notch: 0.25, heart: true, tile: look.tile, segments: 24 });
    }
    if (look.type === 'banana') {
      for (let i = 0; i < 6; i++) {
        const a = i * TAU / 6 + 0.4;
        pebble(7, [Math.sin(a) * 0.045, 0.12, Math.cos(a) * 0.045], [0.017, 0.11, 0.023], a);
      }
      pad([0.015, 0.58, 0.005], 0.095, 0.12, 0.7, { material: 1, notch: 0.24, heart: true, tile: 2, tilt: 0.12, segments: 20 });
      stem([0, 0, 0], [0.015, 0.58, 0.005], 0.004);
    } else {
      const centers = spread && !big ? [[-0.18, 0.58, 0.025], [0.06, 0.64, 0.13], [0.23, 0.54, -0.10]] : [[-0.11, 0.56, 0.025], [0.09, 0.61, 0.11]];
      for (let i = 0; i < centers.length; i++) flower(centers[i], look, rng, i === 0 ? 1 : 0.87);
      const bud = [0.16, 0.42, -0.12];
      stem([0.14, 0, -0.10], bud, 0.0038);
      pebble(6, bud, [0.018, 0.09, 0.018]);
      pebble(3, [bud[0], bud[1] + 0.055, bud[2]], [0.010, 0.045, 0.010]);
    }
  }
  fit(allParts().slice(firstPart), row);
  return {
    materials: [
      { name: `${species} mature green veined leaf`, texture: 0, color: linear(look.green) },
      { name: `${species} young green leaf`, texture: 0, color: linear(mix(look.green, pigment('sage', [0.75, 0.90, 0.41]), 0.28)) },
      { name: 'Green petioles and rounded prickles', color: linear(look.green.map(v => v * 0.71)) },
      { name: `${species} outer petals`, texture: 1, color: linear(look.flower) },
      { name: `${species} petal folds`, texture: 1, color: linear(['fringe', 'crest'].includes(look.type) ? pigment('butter', [1.03, 0.95, 0.58]) : look.type === 'lily' || look.type === 'prickly' ? mix(look.flower, PALETTE.blush, 0.20) : mix(look.flower, PALETTE.butter, 0.15)) },
      { name: 'Warm golden pollen and stigma', texture: 1, color: linear(pigment('butter', [1.02, 0.83, 0.28])) },
      { name: 'Green bud sepals', texture: 0, color: linear(look.green.map(v => v * 0.83)) },
      { name: 'Banana plant soft olive tubers', texture: 1, color: linear(mix(PALETTE.brass, look.green, 0.45)) },
    ],
    textures: await atlases(),
    bake: { strength: 0.28, far: 0.075, floor: false },
  };
}
