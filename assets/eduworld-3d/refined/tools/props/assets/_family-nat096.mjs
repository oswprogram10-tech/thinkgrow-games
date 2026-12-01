// Twelve catalog stump forms: one small, opaque, shared woodland material set.
import { allParts, texture, fbm } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const BARK = 0, BARK_LIGHT = 1, CUT = 2, INSIDE = 3, MOSS = 4, LEAF = 5, STEM = 6, KNOT = 7;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (a, t) => a.map(v => v * t);
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
function seedOf(s) { let n = 2166136261; for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; }
function random(seed) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }

function mesh(material, p, uv, indices) {
  const normals = Array(p.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), a = ids.map(j => p.slice(j * 3, j * 3 + 3));
    const n = cross(sub(a[1], a[0]), sub(a[2], a[0]));
    for (const j of ids) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...norm(normals.slice(i, i + 3)));
  const part = { material, positions: p, normals, uvs: uv, indices, box: bounds(p) };
  allParts().push(part);
  return part;
}
function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

// Continuous rings with shared smooth normals, rather than many separate cylinders.
function rings(material, count, levels, point, tex = (a, t) => [a / TAU, t], reverse = false) {
  const p = [], uv = [], indices = [];
  for (let j = 0; j < levels.length; j++) for (let i = 0; i <= count; i++) {
    const a = i / count * TAU;
    p.push(...point(a, levels[j], j)); uv.push(...tex(a, levels[j], j));
  }
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < count; i++) {
    const a = j * (count + 1) + i, b = a + 1, c = a + count + 1, d = c + 1;
    indices.push(...(reverse ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
  }
  const part = mesh(material, p, uv, indices);
  // The texture seam has duplicate vertices; share their normals explicitly.
  for (let j = 0; j < levels.length; j++) {
    const a = j * (count + 1) * 3, b = (j * (count + 1) + count) * 3;
    const n = norm(add(part.normals.slice(a, a + 3), part.normals.slice(b, b + 3)));
    part.normals.splice(a, 3, ...n); part.normals.splice(b, 3, ...n);
  }
  return part;
}

let sharedTextures;
async function surfaces() {
  if (sharedTextures) return sharedTextures;
  const bark = mix(mix(WOODS.walnut.base, WOODS.oak.base, 0.38), PALETTE.clay, 0.13);
  const wood = mix(WOODS.pine.base, WOODS.oak.base, 0.26);
  const green = PALETTE.sage.map((v, i) => v * [0.53, 0.73, 0.40][i]);
  sharedTextures = [
    await texture(256, (u, v) => {
      const warp = 0.007 * Math.sin(v * TAU * 1.3) + 0.0035 * Math.sin(v * TAU * 3 + u * 17);
      const ridge = (Math.sin((u + warp) * TAU * 14) + 1) / 2;
      const thin = (Math.sin((u - warp * 0.4) * TAU * 43) + 1) / 2;
      let k = 1 + 0.055 * Math.sin((u + warp) * TAU * 7) - 0.14 * ridge ** 16 - 0.050 * thin ** 20;
      k += (fbm(u, v, 8, 96) - 0.5) * 0.065;
      // Small stretched eye knots embedded in the bark, with no transparent overlays.
      for (const [x, y] of [[0.18, 0.34], [0.65, 0.69]]) {
        const dx = (u - x) / 0.049, dy = (v - y) / 0.105;
        const r = Math.hypot(dx, dy);
        k -= Math.exp(-(((r - 0.83) / 0.095) ** 2)) * 0.13;
        k -= Math.exp(-((r / 0.24) ** 2)) * 0.16;
      }
      return mul(bark, k);
    }),
    await texture(256, (u, v) => {
      const x = (u - 0.49) * 2, y = (v - 0.51) * 2, a = Math.atan2(y, x);
      const r = Math.hypot(x, y) * (1 + 0.019 * Math.sin(a * 5) + 0.008 * Math.sin(a * 9 + 1.2));
      const wave = (Math.sin(r * (1 + 0.008 * Math.sin(a * 2)) * TAU * 5.3) + 1) / 2;
      let k = 1 - 0.20 * wave ** 18 + (fbm(u, v, 12, 112) - 0.5) * 0.045;
      k -= Math.exp(-((r / 0.047) ** 2)) * 0.22;
      for (const [ang, from, to] of [[0.45, 0.65, 1.1], [2.1, 0.80, 1.1], [-1.37, 0.72, 1.1]]) {
        const delta = Math.atan2(Math.sin(a - ang), Math.cos(a - ang));
        if (r > from && r < to && Math.abs(delta + Math.sin(r * 21) * 0.006) < 0.009) k *= 0.70;
      }
      return mul(wood, k);
    }),
    await texture(128, (u, v) => {
      const n = fbm(u, v, 12, 128), dots = Math.sin(u * TAU * 38) * Math.sin(v * TAU * 35);
      return mul(green, 0.91 + n * 0.24 + Math.max(0, dots) * 0.055);
    }),
    await texture(128, (u, v) => {
      const vein = Math.exp(-(((u - 0.5) / 0.018) ** 2));
      const side = Math.abs(Math.sin((v * 6 - Math.abs(u - 0.5) * 2.8) * Math.PI));
      const k = 0.99 + vein * 0.20 + (side < 0.10 ? 0.055 : 0) + (fbm(u, v, 5, 129) - 0.5) * 0.10;
      return mul(green, k);
    }),
  ];
  return sharedTextures;
}

// A rounded irregular barrel, with a real cut disk or a deep open cavity.
function stump({ cx = 0, cz = 0, radius = 0.32, height = 1, seed = 96, slope = 0, broken = false, hollow = false, lean = 0, old = false }) {
  const rng = random(seed), phase = rng() * TAU;
  const scallop = a => 1 + 0.045 * Math.sin(a * 5 + phase) + 0.022 * Math.cos(a * 9 - phase);
  const top = a => height * (1 + slope * Math.cos(a - 0.5) - (broken ? 0.085 + 0.075 * (0.65 * Math.cos(a * 5 + phase) + 0.35 * Math.sin(a * 3 - phase)) : 0));
  const centre = f => [cx + lean * f * f, cz - lean * 0.28 * f];
  const radAt = f => radius * (f < 0.12 ? 1.14 - f * 0.70 : 1.05 - f * 0.06);
  const edge = (a, f, scale = 1) => {
    const r = radAt(f) * scallop(a) * scale, c = centre(f);
    return [c[0] + Math.cos(a) * r, top(a) * f, c[1] + Math.sin(a) * r];
  };
  const levels = [0, 0.045, 0.16, 0.40, 0.72, 0.965, 0.992, 1];
  rings(BARK, 24, levels, (a, f) => edge(a, f, f === 1 ? 0.94 : f === 0.992 ? 0.98 : 1), (a, f) => [a / TAU + phase / TAU, 1 - f]);
  const cutAt = (a, r) => {
    const c = centre(1), radiusAt = radius * 0.99 * scallop(a) * 0.94;
    const y = broken ? height * 0.78 + (top(a) - height * 0.78) * r ** 2 : height + (top(a) - height) * r - (old ? 0.033 : 0.006) * (1 - r * r);
    return [c[0] + Math.cos(a) * radiusAt * r, y, c[1] + Math.sin(a) * radiusAt * r];
  };
  const cutUV = (a, r) => [0.5 + Math.cos(a) * r * 0.49, 0.5 + Math.sin(a) * r * 0.49];
  if (hollow) {
    rings(CUT, 24, [0.63, 0.67, 0.82, 1], (a, r) => {
      const p = cutAt(a, r); p[1] -= r < 0.67 ? height * 0.032 : 0; return p;
    }, cutUV, true);
    rings(INSIDE, 24, [0.20, 0.30, 0.72, 0.968], (a, f) => {
      const c = centre(1), r = radius * (0.54 + (f - 0.20) / 0.768 * (0.63 * 0.99 * 0.94 - 0.54)) * scallop(a);
      return [c[0] + Math.cos(a) * r, f * top(a), c[1] + Math.sin(a) * r];
    }, (a, f) => [a / TAU, 1 - f], true);
    rings(INSIDE, 24, [0, 0.4, 1], (a, r) => {
      const c = centre(1); return [c[0] + Math.cos(a) * radius * 0.54 * r * scallop(a), height * 0.20, c[1] + Math.sin(a) * radius * 0.54 * r * scallop(a)];
    }, cutUV, true);
  } else {
    rings(CUT, 24, [0, 0.18, 0.48, 0.78, 0.96, 1], cutAt, cutUV, true);
  }
  return { edge, top, cutAt, centre, radius, height, phase };
}

// Broad toes melt into the trunk and taper down to the floor, with rounded sides.
function root(angle, reach, width, height, bend, material = BARK) {
  const levels = [0, 0.18, 0.43, 0.70, 0.90, 0.97, 1];
  rings(material, 8, levels, (a, t) => {
    const r = 0.22 + (reach - 0.22) * t, theta = angle + bend * Math.sin(t * Math.PI / 2);
    const w = width * (1 - t) ** 0.62 + 0.006;
    const y = height * (1 - t) ** 1.35 + 0.005, ry = height * 0.73 * (1 - t) ** 1.1 + 0.005;
    return [r * Math.cos(theta) - Math.sin(theta) * Math.cos(a) * w, Math.max(0, y + Math.sin(a) * ry), r * Math.sin(theta) + Math.cos(theta) * Math.cos(a) * w];
  }, (a, t) => [a / TAU, t]);
}

function frame(start, end) {
  const n = norm(sub(end, start)), u = norm(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n)), v = cross(n, u);
  return { n, u, v, at: (a, r, t) => add(add(start, mul(sub(end, start), t)), add(mul(u, Math.cos(a) * r), mul(v, Math.sin(a) * r))) };
}
function limb(start, end, r0, r1, { material = BARK, cap = true, cutMaterial = CUT, segments = 14 } = {}) {
  const f = frame(start, end);
  const levels = [0, 0.18, 0.72, 0.96, 1];
  rings(material, segments, levels, (a, t) => f.at(a, (r0 * (1 - t) + r1 * t) * (t === 1 ? 0.92 : 1) * (1 + 0.025 * Math.cos(a * 5)), t), (a, t) => [a / TAU, 1 - t], true);
  if (cap) rings(cutMaterial, segments, [0, 0.38, 0.75, 1], (a, r) => add(f.at(a, r1 * 0.92 * r, 1), mul(f.n, -0.002 * (1 - r))), (a, r) => [0.5 + Math.cos(a) * r * 0.49, 0.5 + Math.sin(a) * r * 0.49]);
  return f;
}

function ellipsoid(material, center, radii, phase = 0, segments = 10) {
  return rings(material, segments, [0, 0.20, 0.43, 0.68, 0.86, 1], (a, t) => {
    const phi = -Math.PI / 2 + t * Math.PI, wobble = 1 + 0.06 * Math.sin(a * 3 + phase);
    return [center[0] + Math.cos(a) * Math.cos(phi) * radii[0] * wobble, center[1] + Math.sin(phi) * radii[1], center[2] + Math.sin(a) * Math.cos(phi) * radii[2] * wobble];
  }, (a, t) => [a / TAU, 1 - t]);
}

function leaf(start, end, width, twist = 0) {
  const axis = norm(sub(end, start));
  const u = norm(cross([0, 0, 1], axis)), v = cross(axis, u);
  const f = { u, v };
  // A closed, softly pointed leaf: green from both sides, with a raised midrib.
  rings(LEAF, 8, [0, 0.20, 0.46, 0.73, 1], (a, t) => {
    const swell = Math.sin(Math.PI * t) ** 0.85, c = add(start, mul(sub(end, start), t));
    return add(c, add(mul(f.u, Math.cos(a + twist) * width * swell), mul(f.v, Math.sin(a + twist) * width * 0.16 * swell + 0.012 * Math.sin(t * Math.PI))));
  }, (a, t) => [0.5 + Math.cos(a + twist) * 0.48, 1 - t], true);
}

function shoots(tree, rng) {
  const starts = [[-0.09, 0.02], [0.045, -0.025], [0.10, 0.045]];
  starts.forEach(([x, z], i) => {
    const start = [x, tree.height - 0.005, z], end = [x + [-0.12, 0.035, 0.13][i], [0.94, 1.00, 0.91][i], z + [0.025, -0.07, 0.035][i]];
    limb(start, end, 0.009, 0.003, { material: STEM, cap: false, segments: 6 });
    for (let j = 0; j < 2; j++) {
      const t = 0.64 + j * 0.30, at = add(start, mul(sub(end, start), t));
      const side = (i + j) % 2 ? -1 : 1;
      leaf(at, add(at, [side * (0.09 + rng() * 0.04), 0.095 + j * 0.015, (i - 1) * 0.025 + 0.025]), 0.061 + rng() * 0.014, i * 0.18);
    }
  });
}

function moss(tree, rng) {
  ellipsoid(MOSS, [0.015, tree.height + 0.009, 0.095], [0.18, 0.033, 0.155], 0.7, 16);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU + 0.7, radius = 0.095 + rng() * 0.025;
    const size = 0.048 + rng() * 0.021;
    const x = 0.015 + Math.cos(a) * radius, z = 0.095 + Math.sin(a) * radius;
    ellipsoid(MOSS, [x, tree.height + 0.012, z], [size, 0.022 + rng() * 0.013, size * 0.86], a, 8);
  }
  ellipsoid(MOSS, [Math.cos(1.22) * 0.275, tree.height + 0.009, Math.sin(1.22) * 0.275], [0.075, 0.026, 0.078], 1.22, 12);
  // A single soft, irregular cushion conforms to the bark and joins the top patch.
  rings(MOSS, 12, [0, 0.15, 0.34, 0.55, 0.75, 0.90, 1], (a, t) => {
    const width = Math.sin(t * Math.PI / 2);
    const f = 0.78 + t * 0.23;
    const theta = 1.22 + Math.cos(a) * width * 0.20 * (1 + 0.09 * Math.sin(a * 3));
    const bevel = 1 - 0.06 * clamp((f - 0.965) / 0.035);
    const p = tree.edge(theta, Math.min(1, f), bevel);
    if (f > 1) p[1] = tree.height * f;
    const offset = Math.sin(a) * width * 0.014 + 0.008;
    p[0] += Math.cos(theta) * offset; p[2] += Math.sin(theta) * offset;
    return p;
  }, (a, t) => [a / TAU, t], true);
}

function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : size[k] / 2);
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      part.normals.splice(i, 3, ...n);
    }
    part.box = bounds(part.positions);
  }
}

export default async function make(row) {
  const name = row.name || '', number = Number(row.short.match(/stump-(\d+)/)?.[1]);
  if (!(number >= 1 && number <= 12)) throw new Error(`Unknown nat096 form: ${row.short}`);
  const seed = seedOf(`${row.short}|${name}`), rng = random(seed);
  const hollow = /속 빈/.test(name), broken = /부러진|고목/.test(name), old = /오래된/.test(name);
  const sprout = /새순/.test(name), mossy = /이끼/.test(name), twins = /쌍줄기/.test(name), branch = /곁가지/.test(name);
  const tree = stump({ radius: number === 2 || number === 7 || number === 11 ? 0.32 : 0.345,
    height: sprout ? 0.57 : twins ? 0.94 : 1, seed, hollow, broken, old,
    cx: twins ? -0.055 : 0, slope: /비스듬/.test(name) ? -0.17 : 0, lean: /고목/.test(name) ? 0.095 : /비스듬/.test(name) ? 0.040 : 0 });
  const count = /뿌리 넓은/.test(name) ? 7 : old ? 5 : 4 + number % 2;
  const phase = 0.16 + rng() * 0.36;
  for (let i = 0; i < count; i++) {
    const angle = phase + i / count * TAU + (rng() - 0.5) * 0.16;
    root(angle, 0.51 + rng() * (count === 7 ? 0.09 : 0.055), 0.080 + rng() * 0.025, 0.085 + rng() * 0.045, (rng() - 0.5) * 0.22, i % 3 === 0 ? BARK_LIGHT : BARK);
  }
  if (twins) limb([0.045, 0.32, 0.025], [0.38, 1.02, 0.065], 0.15, 0.165, { segments: 18 });
  if (branch) limb([0.24, 0.53, 0.12], [0.49, 0.61, 0.18], 0.11, 0.095, { segments: 14 });
  // A pair of old occluded branch collars gives readable, scale-appropriate knots.
  for (const [a, h] of [[1.2 + rng() * 0.25, 0.43], [3.8 + rng() * 0.3, 0.64]]) {
    const p = tree.edge(a, h), n = [Math.cos(a), 0.10, Math.sin(a)];
    limb(add(p, mul(n, -0.014)), add(p, mul(n, 0.014)), 0.040, 0.026, { segments: 10, cutMaterial: KNOT });
  }
  if (sprout) shoots(tree, rng);
  if (mossy) moss(tree, rng);
  fit(row);
  const tint = number === 11 ? [0.94, 0.95, 0.95, 1] : number === 12 ? [1, 0.98, 0.95, 1] : [1, 1, 1, 1];
  return {
    materials: [
      { name: 'Warm matte bark', texture: 0, color: tint },
      { name: 'Root ridge variation', texture: 0, color: [1, 0.98, 0.94, 1] },
      { name: 'Honey end grain and growth rings', texture: 1 },
      { name: 'Shaded inner heartwood', texture: 0, color: [0.54, 0.46, 0.37, 1] },
      { name: 'Living olive moss', texture: 2 },
      { name: 'Fresh green leaf veins', texture: 3 },
      { name: 'Young green shoots', color: [...PALETTE.sage.map((v, i) => v / 255 * [0.47, 0.66, 0.34][i]), 1] },
      { name: 'Weathered branch scars', texture: 1, color: [0.73, 0.64, 0.52, 1] },
    ],
    textures: await surfaces(),
    bake: { strength: 0.30, far: 0.12 },
  };
}
