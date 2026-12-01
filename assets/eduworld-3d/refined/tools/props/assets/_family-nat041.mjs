// Bulbs and tuberous perennials: ten botanical habits, nineteen catalog forms.
// All leaves and petals are opaque, softly curved, closed meshes, never alpha cards.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, k) => v + b[k]);
const mul = (a, s) => a.map(v => v * s);
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (name, channels) => PALETTE[name].map((v, k) => Math.min(255, v * channels[k]));
const rgba = rgb => [...rgb.map(v => v / 255), 1];
function random(seed) {
  let n = 2166136261;
  for (const char of seed) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
  return () => { n += 0x6D2B79F5; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function bounds(part) {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k)))
  };
}
function mesh(material, positions, indices, uvs) {
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const ab = [0, 1, 2].map(k => positions[b + k] - positions[a + k]);
    const ac = [0, 1, 2].map(k => positions[c + k] - positions[a + k]);
    const n = cross(ab, ac);
    for (const v of [a, b, c]) for (let k = 0; k < 3; k++) normals[v + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, indices, uvs, normals };
  bounds(part); allParts().push(part); return part;
}

// Shared tip vertices save eight points per ribbon, allowing rounder flower outlines.
function ribbon(material, path, side, normal, width, { steps = 4, round = 0.7, cup = 0.008, lobes = 0, rounded = false } = {}) {
  const P = [], U = [], I = [], rows = [];
  let count = 0;
  for (let j = 0; j <= steps; j++) {
    const columns = j === 0 || j === steps ? [0] : [-1, 0, 1];
    rows.push({ first: count, columns }); count += columns.length;
  }
  for (const shell of [1, -1]) for (let j = 0; j <= steps; j++) {
    const t = rounded ? (1 - Math.cos(j / steps * Math.PI)) / 2 : j / steps;
    const outline = Math.pow(Math.sin(Math.PI * t), round) * (lobes ? 0.76 + 0.24 * Math.cos(t * Math.PI * lobes) : 1);
    for (const s of rows[j].columns) {
      const center = add(path(t), mul(normal, cup * (1 - s * s) * Math.sin(Math.PI * t) + shell * 0.0014));
      P.push(...add(center, mul(side, s * width * outline / 2)));
      U.push(0.5 + s * 0.46, 0.03 + t * 0.94);
    }
  }
  const triangle = (a, b, c) => { I.push(a, b, c, a + count, c + count, b + count); };
  for (let j = 0; j < steps; j++) {
    const a = rows[j].first, b = rows[j + 1].first;
    if (j === 0) { triangle(a, b, b + 1); triangle(a, b + 1, b + 2); }
    else if (j === steps - 1) { triangle(a, b, a + 1); triangle(a + 1, b, a + 2); }
    else for (let c = 0; c < 2; c++) { triangle(a + c, b + c, a + c + 1); triangle(a + c + 1, b + c, b + c + 1); }
  }
  const edge = [0];
  for (let j = 1; j < steps; j++) edge.push(rows[j].first + 2);
  edge.push(rows[steps].first);
  for (let j = steps - 1; j > 0; j--) edge.push(rows[j].first);
  for (let j = 0; j < edge.length; j++) {
    const a = edge[j], b = edge[(j + 1) % edge.length];
    I.push(a, b, b + count, a, b + count, a + count);
  }
  return mesh(material, P, I, U);
}
function tube(material, from, to, radius = 0.009, endRadius = radius * 0.78, segments = 5) {
  const axis = unit(add(to, mul(from, -1)));
  const u = unit(cross(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(axis, u), P = [], U = [], I = [];
  for (let j = 0; j < 2; j++) for (let k = 0; k < segments; k++) {
    const a = k / segments * TAU, r = j ? endRadius : radius;
    P.push(...add(j ? to : from, add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r)))); U.push(k / segments, j);
  }
  for (let k = 0; k < segments; k++) {
    const a = k, b = (k + 1) % segments;
    I.push(a, b, b + segments, a, b + segments, a + segments);
  }
  for (let k = 1; k < segments - 1; k++) I.push(0, k + 1, k, segments, segments + k, segments + k + 1);
  return mesh(material, P, I, U);
}
function bud(material, center, radii, segments = 6) {
  const P = [center[0], center[1] + radii[1], center[2]], I = [], U = [0.5, 0];
  for (let j = 1; j < 4; j++) for (let k = 0; k < segments; k++) {
    const lat = Math.PI * j / 4, a = TAU * k / segments;
    P.push(center[0] + Math.sin(lat) * Math.cos(a) * radii[0], center[1] + Math.cos(lat) * radii[1], center[2] + Math.sin(lat) * Math.sin(a) * radii[2]);
    U.push(k / segments, j / 4);
  }
  const bottom = P.length / 3; P.push(center[0], center[1] - radii[1], center[2]); U.push(0.5, 1);
  for (let k = 0; k < segments; k++) {
    const a = 1 + k, b = 1 + (k + 1) % segments;
    I.push(0, b, a, bottom, a + 2 * segments, b + 2 * segments);
  }
  for (let j = 0; j < 2; j++) for (let k = 0; k < segments; k++) {
    const a = 1 + j * segments + k, b = 1 + j * segments + (k + 1) % segments;
    I.push(a, b, a + segments, b, b + segments, a + segments);
  }
  return mesh(material, P, I, U);
}
function leaf(base, angle, length, width, rise, mat = 0, options = {}) {
  const direction = [Math.cos(angle), 0, Math.sin(angle)], side = cross([0, 1, 0], direction);
  return ribbon(mat, t => add(base, add(mul(direction, length * (t - 0.09 * t * t)), [0, rise * t + length * 0.12 * Math.sin(Math.PI * t), 0])), side, [0, 1, 0], width, { round: 0.85, cup: width * 0.12, ...options });
}
function petal(center, normal, angle, length, width, lift, material = 3, options = {}) {
  const n = unit(normal), u = unit(cross([0, 0, 1], n));
  const basis = Math.hypot(...u) < 0.5 ? [1, 0, 0] : u;
  const v = cross(n, basis), radial = add(mul(basis, Math.cos(angle)), mul(v, Math.sin(angle)));
  const side = cross(n, radial);
  const curl = options.curl || 0;
  return ribbon(material, t => {
    const theta = Math.PI * 0.62 * t;
    const radialDistance = options.rolled ? length * Math.sin(theta) : length * t;
    const height = options.rolled ? lift * (1 - Math.cos(theta)) / (1 - Math.cos(Math.PI * 0.62)) : lift * t * t;
    return add(center, add(mul(radial, radialDistance), mul(n, height + curl * Math.sin(Math.PI * t))));
  }, side, n, width, { steps: 5, rounded: true, round: 0.48, cup: width * 0.09, ...options });
}
function disk(center, radius, material = 5) { return bud(material, center, [radius, radius * 0.36, radius], 7); }
function bloom(center, normal, radius, petals, material = 3, options = {}) {
  for (let j = 0; j < petals; j++) petal(center, normal, j / petals * TAU + (options.phase || 0), radius, radius * (options.width || 0.65), radius * (options.lift || 0.16), material, options);
}
function fit(row, start) {
  const parts = allParts().slice(start);
  const lo = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const mid = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - mid[k]) * scale[k];
      p.normals.splice(i, 3, ...unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    }
    bounds(p);
  }
}

// Neutral material maps are byte-identical across the family; only palette tints change.
let maps;
async function textures() {
  maps ??= Promise.all([
    texture(128, (u, v) => {
      const central = Math.exp(-Math.pow((u - 0.5) * 65, 2));
      const branch = Math.pow(Math.max(0, Math.cos((v * 8 + Math.abs(u - 0.5) * 3.2) * TAU)), 22);
      const parallel = Math.pow(Math.max(0, Math.cos(u * TAU * 13)), 16);
      const value = 226 + central * 22 + branch * 9 + parallel * 3 + Math.sin(u * 23 + v * 11) * 3;
      return [value, value, value];
    }, { png: true }),
    texture(128, (u, v) => {
      const vein = Math.pow(Math.max(0, Math.cos((u - 0.5) * 35 + v * 3)), 12);
      const value = 234 + 13 * v - vein * 9 + Math.sin(v * 17) * 2;
      return [value, value, value];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u * 7, y = v * 8, dx = x % 1 - 0.5, dy = y % 1 - 0.5;
      const dot = dx * dx + dy * dy < 0.018 && v < 0.7 && v > 0.12 && Math.sin(Math.floor(x) * 12 + Math.floor(y) * 7) > -0.35;
      const value = dot ? 75 : 235 + 16 * v;
      return [value, value, value];
    }, { png: true }),
    texture(128, (u, v) => {
      const blue = tint('sky', [0.46, 0.45, 0.94]);
      const signal = Math.abs(u - 0.5) < 0.085 * Math.sin(v * Math.PI) && v > 0.25 && v < 0.70;
      const vein = Math.pow(Math.max(0, Math.cos((u - 0.5) * 45 + v * 9)), 18);
      const base = signal ? tint('butter', [1, 0.94, 0.5]) : blue;
      return base.map(c => c * (0.94 + v * 0.06 - vein * 0.12));
    }, { png: true })
  ]);
  return maps;
}
const SPECIES = [
  { key: '왕관패모', habit: 'crown', flower: tint('clay', [1.15, 0.93, 0.53]), green: [0.46, 0.74, 0.39] },
  { key: '그물무늬붓꽃', habit: 'iris', flower: tint('sky', [0.46, 0.45, 0.94]), green: [0.42, 0.70, 0.37] },
  { key: '아네모네', habit: 'anemone', flower: tint('lilac', [0.59, 0.51, 0.94]), green: [0.47, 0.76, 0.32] },
  { key: '라넌큘러스', habit: 'ranunculus', flower: tint('blush', [1.08, 0.68, 0.62]), green: [0.43, 0.72, 0.30] },
  { key: '참나리', habit: 'tiger', flower: tint('clay', [1.18, 0.81, 0.39]), green: [0.39, 0.68, 0.30] },
  { key: '아시아틱 백합', habit: 'lily', flower: tint('peach', [1, 0.85, 0.58]), green: [0.47, 0.74, 0.31] },
  { key: '글라디올러스', habit: 'gladiolus', flower: tint('blush', [0.94, 0.60, 0.88]), green: [0.48, 0.73, 0.35] },
  { key: '프리지아', habit: 'freesia', flower: tint('butter', [1.06, 0.95, 0.36]), green: [0.50, 0.76, 0.35] },
  { key: '크로코스미아', habit: 'crocosmia', flower: tint('clay', [1.16, 0.72, 0.31]), green: [0.42, 0.72, 0.30] },
  { key: '칸나', habit: 'canna', flower: tint('peach', [1, 0.66, 0.45]), green: [0.45, 0.72, 0.32] }
];

export default async function make(row) {
  const spec = SPECIES.find(s => row.name.includes(s.key));
  if (!spec) throw Error(`Unknown nat041 species: ${row.name}`);
  const spread = /넓게|비대칭/.test(row.name);
  const rng = random(`${spec.habit}:${row.short}:${spread}`), start = allParts().length;
  const green = tint('sage', spec.green);
  const materials = [
    { name: `${spec.habit} veined green leaf`, texture: 0, color: rgba(green) },
    { name: 'Young green leaf', texture: 0, color: rgba(green.map((v, k) => v * [1.12, 1.10, 0.98][k])) },
    { name: 'Living stem', texture: 0, color: rgba(mix(green, PALETTE.sage, 0.14)) },
    { name: `${spec.habit} petals`, texture: 1, color: rgba(spec.flower) },
    { name: 'Petal tonal variation', texture: 1, color: rgba(spec.flower.map((v, k) => v * (spec.habit === 'ranunculus' ? [0.99, 0.96, 0.96] : [0.95, 0.87, 0.90])[k])) },
    { name: 'Golden pollen', texture: 1, color: rgba(tint('butter', [1.02, 0.89, 0.38])) },
    { name: 'Tiger lily freckled tepals', texture: 2, color: rgba(spec.flower) },
    { name: 'Iris yellow signals and blue veins', texture: 3 },
    { name: 'Warm anther', color: rgba(tint('clay', [0.65, 0.48, 0.35])) }
  ];
  const turn = rng() * TAU;
  function positions(count, radius, y = 0) {
    return Array.from({ length: count }, (_, i) => {
      const a = turn + i * TAU / count + (rng() - 0.5) * 0.48;
      const r = radius * (0.7 + rng() * 0.45) * (spread && i === 0 ? 1.32 : 1);
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    });
  }
  function stem(base, top, radius = 0.008) {
    const middle = mix(base, top, 0.52); middle[0] -= 0.025;
    tube(2, base, middle, radius, radius * 0.88);
    tube(2, middle, top, radius * 0.88, radius * 0.67);
  }
  function basal(count, length, width, rise, radius = 0.09) {
    for (const [i, base] of positions(count, radius, 0.018).entries()) {
      const angle = turn + i * 2.39996 + rng() * 0.35;
      leaf(base, angle, length * (0.8 + rng() * 0.35), width, rise * (0.8 + rng() * 0.3), i % 4 === 0 ? 1 : 0);
    }
  }

  if (spec.habit === 'crown') {
    for (const [i, base] of positions(3, 0.19).entries()) {
      const height = [0.85, 0.71, 0.94][i], top = add(base, [(i - 1) * 0.045, height, 0.018]);
      stem(base, top, 0.011);
      for (let j = 0; j < 9; j++) {
        const t = 0.12 + j * 0.063;
        leaf(mix(base, top, t), turn + j * 2.4 + i, 0.29 * (1 - t * 0.4), 0.105, 0.025, j % 4 === 0 ? 1 : 0);
      }
      for (let j = 0; j < 4; j++) leaf(add(top, [0, -0.035, 0]), turn + j * TAU / 4, 0.12, 0.058, 0.17, 1);
      // A pendant ring of three six-lobed orange bells beneath the green crown.
      for (let b = 0; b < 3; b++) {
        const angle = turn + b * TAU / 3, center = add(top, [Math.cos(angle) * 0.065, -0.085, Math.sin(angle) * 0.065]);
        tube(2, add(top, [0, -0.02, 0]), center, 0.005);
        const P = [], U = [], I = [], seg = 12;
        for (let j = 0; j < 4; j++) for (let k = 0; k < seg; k++) {
          const t = j / 3, a = k / seg * TAU;
          const r = [0.018, 0.059, 0.066, 0.057][j] * (1 + 0.055 * Math.cos(a * 6));
          P.push(center[0] + Math.cos(a) * r, center[1] - t * 0.125 + (j === 3 ? Math.cos(a * 6) * 0.006 : 0), center[2] + Math.sin(a) * r);
          U.push(k / seg, t);
        }
        for (let j = 0; j < 3; j++) for (let k = 0; k < seg; k++) {
          const a = j * seg + k, b = j * seg + (k + 1) % seg;
          I.push(a, b, a + seg, b, b + seg, a + seg);
        }
        mesh(b % 2 ? 4 : 3, P, I, U);
        bud(5, add(center, [0, -0.112, 0]), [0.020, 0.012, 0.020], 5);
      }
    }
  } else if (spec.habit === 'iris') {
    basal(12, 0.24, 0.040, 0.48, 0.11);
    for (const [i, base] of positions(3, spread ? 0.23 : 0.16).entries()) {
      const center = add(base, [0.03 * (i - 1), [0.43, 0.59, 0.51][i], 0]); stem(base, center, 0.009);
      for (let j = 0; j < 3; j++) {
        const a = turn + j * TAU / 3;
        petal(center, [0, 1, 0], a, 0.245, 0.205, -0.19, 7, { curl: 0.07 });
        petal(add(center, [0, 0.012, 0]), [0, 1, 0], a + 0.35, 0.13, 0.12, 0.23, j % 2 ? 4 : 3, { curl: 0.035 });
      }
      leaf(add(center, [0, -0.17, 0]), turn + i, 0.11, 0.031, 0.23, 1);
    }
  } else if (spec.habit === 'anemone' || spec.habit === 'ranunculus') {
    const ranunculus = spec.habit === 'ranunculus';
    for (let j = 0; j < 6; j++) {
      const angle = turn + j * 2.39996;
      const root = [Math.cos(angle) * 0.10, 0.025 + (j % 3) * (ranunculus ? 0.075 : 0.05), Math.sin(angle) * 0.10];
      tube(2, [root[0] * 0.35, 0, root[2] * 0.35], root, 0.005, 0.0035);
      for (let lobe = -1; lobe <= 1; lobe++) leaf(root, angle + lobe * 0.68, (lobe ? 0.20 : 0.28), ranunculus ? 0.125 : 0.12, ranunculus ? 0.15 : 0.11, j % 3 === 0 ? 1 : 0, { steps: 3, lobes: ranunculus ? 4 : 6 });
    }
    for (const [i, base] of positions(3, spread ? 0.21 : 0.16).entries()) {
      const center = add(base, [0, (ranunculus ? [0.42, 0.62, 0.48] : [0.50, 0.67, 0.57])[i], 0]);
      stem(base, center, 0.009);
      if (ranunculus) {
        for (let j = 0; j < 2; j++) leaf(mix(base, center, 0.25 + j * 0.28), turn + i * 2.4 + j * Math.PI, 0.20, 0.11, 0.05, j ? 1 : 0, { steps: 3 });
        bud(3, add(center, [0, 0.12, 0]), [0.15, 0.12, 0.15], 8);
        for (let ring = 0; ring < 4; ring++) {
          const radius = [0.225, 0.18, 0.125, 0.065][ring];
          const lift = [0.21, 0.18, 0.145, 0.10][ring];
          bloom(add(center, [0, [0, 0.05, 0.095, 0.14][ring], 0]), [0.08, 1, 0.15], radius, [7, 6, 5, 3][ring], ring % 2 ? 4 : 3, { rolled: true, steps: ring >= 2 ? 4 : 5, width: 1.35, lift: lift / radius, curl: 0.008, phase: ring * 0.48 });
        }
        disk(add(center, [0, 0.237, 0]), 0.023, 3);
      } else {
        bloom(center, [0.1, 1, 0.2], 0.205, 11, i === 0 ? 4 : 3, { width: 0.43, lift: 0.09, phase: i * 0.3 });
        disk(add(center, [0, 0.012, 0]), 0.044);
        for (let j = 0; j < 5; j++) bud(5, add(center, [Math.cos(j * TAU / 5) * 0.036, 0.025, Math.sin(j * TAU / 5) * 0.036]), [0.008, 0.009, 0.008], 4);
      }
    }
  } else if (spec.habit === 'tiger' || spec.habit === 'lily') {
    const tiger = spec.habit === 'tiger', count = spread ? 3 : 2;
    basal(6, 0.31, tiger ? 0.082 : 0.10, 0.13, 0.07);
    for (const [i, base] of positions(count, 0.18).entries()) {
      const center = add(base, [(i - 0.7) * 0.06, [0.89, 1.02, 0.79][i], 0.025]); stem(base, center, 0.012);
      for (let j = 0; j < 10; j++) leaf(mix(base, center, 0.1 + j * 0.061), turn + j * 2.4 + i, 0.29 - j * 0.008, tiger ? 0.074 : 0.09, 0.035, j % 4 === 1 ? 1 : 0);
      const normal = tiger ? [0.16, 0.35, 0.92] : [0.07, 0.9, 0.4];
      for (let j = 0; j < 6; j++) petal(center, normal, j * TAU / 6 + turn, 0.24, tiger ? 0.115 : 0.16, tiger ? -0.15 : 0.10, tiger ? 6 : (j % 2 ? 4 : 3), { curl: tiger ? 0.095 : 0.018 });
      for (let j = 0; j < 5; j++) {
        const a = j * TAU / 5, tip = add(center, [Math.cos(a) * 0.067, tiger ? 0.055 : 0.12, 0.06 + Math.sin(a) * 0.052]);
        tube(5, center, tip, 0.0035, 0.0025, 4);
        bud(8, tip, [0.017, 0.009, 0.009], 4);
      }
      const branch = add(center, [0.095, -0.08, -0.06]);
      tube(2, add(center, [0, -0.15, 0]), branch, 0.005);
      bud(1, branch, [0.025, 0.055, 0.025], 5);
    }
  } else if (spec.habit === 'gladiolus') {
    basal(spread ? 12 : 10, 0.36, 0.048, 0.82, 0.13);
    for (const [i, base] of positions(spread ? 3 : 2, 0.23).entries()) {
      const height = [1.12, 0.94, 1.03][i], top = add(base, [i === 1 ? 0.11 : -0.045, height, -0.025]);
      stem(base, top, 0.011);
      const count = spread ? 4 : 5;
      for (let j = 0; j < count; j++) {
        const t = 0.45 + j * (0.40 / (count - 1)), origin = mix(base, top, t);
        const side = (j % 2 ? -1 : 1), c = add(origin, [side * 0.065, 0.005, 0.065]);
        tube(2, origin, c, 0.006);
        bloom(c, [side * 0.35, 0.50, 1], 0.13 - j * 0.006, 6, j % 3 === 0 ? 4 : 3, { steps: j >= 2 ? 3 : 4, width: 0.88, lift: 0.38, phase: j * 0.14 });
        bud(5, add(c, [0, 0.006, 0.018]), [0.014, 0.009, 0.012], 4);
      }
      for (let j = 0; j < 2; j++) bud(1, mix(base, top, 0.91 + j * 0.07), [0.022, 0.042 - j * 0.012, 0.022], 5);
    }
  } else if (spec.habit === 'freesia' || spec.habit === 'crocosmia') {
    const crocosmia = spec.habit === 'crocosmia';
    basal(crocosmia ? 12 : 10, crocosmia ? 0.45 : 0.36, crocosmia ? 0.041 : 0.038, 0.64, 0.08);
    for (const [i, base] of positions(3, spread ? 0.13 : 0.085).entries()) {
      const angle = turn * 0.28 + (i - 1) * 0.53;
      const direction = [Math.cos(angle), 0, Math.sin(angle)];
      const elbow = add(base, add(mul(direction, 0.10), [0, 0.69 - i * 0.065, 0]));
      stem(base, elbow, 0.009);
      let previous = elbow;
      for (let j = 0; j < 4; j++) {
        const node = add(elbow, add(mul(direction, 0.12 + j * 0.115), [0, 0.025 - j * j * 0.009, 0]));
        tube(2, previous, node, 0.0065, 0.005); previous = node;
        const center = add(node, [0, -0.045, j % 2 ? -0.035 : 0.035]);
        tube(2, node, center, 0.0045);
        bloom(center, crocosmia ? [0.65, 0.05, 0.75] : [0.05, 0.55, 1], crocosmia ? 0.085 : 0.096, 6, j % 3 === 0 ? 4 : 3, { steps: j % 2 ? 3 : 4, width: crocosmia ? 0.54 : 0.84, lift: 0.42, phase: i * 0.8 });
        bud(5, add(center, [0, 0.003, 0.013]), [0.013, 0.012, 0.012], 4);
      }
      const tip = add(previous, mul(direction, 0.06)); tube(2, previous, tip, 0.004); bud(4, tip, [0.017, 0.028, 0.017], 5);
    }
  } else if (spec.habit === 'canna') {
    basal(4, 0.36, 0.25, 0.15, 0.09);
    for (const [i, base] of positions(spread ? 3 : 2, 0.15).entries()) {
      const top = add(base, [i * 0.02, [0.86, 1.04, 0.77][i], -i * 0.025]); stem(base, top, 0.018);
      for (let j = 0; j < 4; j++) leaf(mix(base, top, 0.04 + j * 0.125), turn + j * 2.7 + i * 1.1, 0.38 - j * 0.024, 0.26 - j * 0.015, 0.14, j % 3 === 0 ? 1 : 0, { round: 0.65, cup: 0.035 });
      for (let j = 0; j < 3; j++) {
        const center = add(top, [(j - 1) * 0.075, j * 0.04 - 0.06, j % 2 ? -0.035 : 0.045]);
        tube(2, add(top, [0, -0.11, 0]), center, 0.007);
        bloom(center, [0.1, 0.65, 0.9], 0.145, 4, j % 2 ? 4 : 3, { width: 0.9, lift: 0.19, phase: j * 1.1 });
        petal(center, [0, 0.8, 0.6], 0.6, 0.15, 0.035, 0.09, 5);
      }
      bud(4, add(top, [0, 0.12, -0.025]), [0.026, 0.065, 0.027], 5);
    }
  }
  fit(row, start);
  const points = allParts().slice(start).reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat041 point budget: ${row.short} has ${points}`);
  // Omit unused atlas maps and material definitions from each exported plant.
  const used = [...new Set(allParts().slice(start).map(p => p.material))].sort((a, b) => a - b);
  const compact = used.map(i => ({ ...materials[i] }));
  const usedMaps = [...new Set(compact.filter(m => m.texture !== undefined).map(m => m.texture))].sort((a, b) => a - b);
  for (const p of allParts().slice(start)) p.material = used.indexOf(p.material);
  for (const m of compact) if (m.texture !== undefined) m.texture = usedMaps.indexOf(m.texture);
  const sharedMaps = await textures();
  return { materials: compact, textures: usedMaps.map(i => sharedMaps[i]), bake: { strength: spec.habit === 'ranunculus' ? 0.10 : 0.16, far: Math.min(0.10, row.h * 0.15), rays: 24 } };
}
