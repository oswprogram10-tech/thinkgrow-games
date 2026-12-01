// Six catalog hedge habits, one evergreen foliage recipe. Closed geometry only.
// Tiny oval leaves, softly clipped crowns, new tips, bark and branching root stems.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = 2 * Math.PI;
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const signed = (v, exponent) => Math.sign(v) * Math.pow(Math.abs(v), exponent);
function random(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let a = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a;
    return ((a ^ (a >>> 14)) >>> 0) / 4294967296;
  };
}
function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}
function mesh(material, positions, uvs, indices) {
  const normals = new Array(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const ids = indices.slice(i, i + 3), p = ids.map(j => positions.slice(j * 3, j * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const j of ids) for (let k = 0; k < 3; k++) normals[j * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const n = unit(normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] = n[k];
  }
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}
const turn = (p, angle) => [p[0] * Math.cos(angle) - p[2] * Math.sin(angle), p[1], p[0] * Math.sin(angle) + p[2] * Math.cos(angle)];

// A rounded clipped crown: broad shoulders and soft ends, with no sharp pyramid top.
function crown(material, center, radius, phase, angle = 0, small = false) {
  const grid = small ? [-1, 0, 1] : [-1, -0.60, 0, 0.60, 1];
  const P = [], U = [], I = [], exponent = small ? 0.88 : 0.69;
  const surface = (polar, theta) => {
    const ripple = 1 + (small ? 0.025 : 0.032) * Math.sin(theta * 3 + phase) * Math.sin(polar * 2.4);
    const local = [signed(Math.cos(theta) * Math.sin(polar), exponent) * radius[0] * ripple,
      signed(Math.cos(polar), exponent) * radius[1],
      signed(Math.sin(theta) * Math.sin(polar), exponent) * radius[2] * ripple];
    return add(center, turn(local, angle));
  };
  // Six local planar projections keep the leaf scale stable on both sides and crown.
  for (const [axis, sign, a, b] of [[0, 1, 1, 2], [0, -1, 1, 2], [1, 1, 2, 0], [1, -1, 2, 0], [2, 1, 0, 1], [2, -1, 0, 1]]) {
    const ga = !small && a === 1 ? [-1, 0, 1] : grid;
    const gb = !small && b === 1 ? [-1, 0, 1] : grid;
    const base = P.length / 3, na = ga.length, nb = gb.length;
    for (const vb of gb) for (const va of ga) {
      const cube = [0, 0, 0]; cube[axis] = sign; cube[a] = va; cube[b] = vb;
      const sphere = unit(cube), p = surface(Math.acos(sphere[1]), Math.atan2(sphere[2], sphere[0]));
      P.push(...p);
      const local = turn(sub(p, center), -angle);
      U.push((local[a] + center[a]) / 0.40 + phase, (local[b] + center[b]) / 0.40 + phase * 0.37);
    }
    for (let j = 0; j < nb - 1; j++) for (let i = 0; i < na - 1; i++) {
      const a = base + j * na + i, b = a + 1, c = b + na, d = a + na;
      I.push(...(sign > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
  }
  const part = mesh(material, P, U, I);
  // Shared analytic normals avoid a seam between the six texture projections.
  for (let i = 0; i < P.length; i += 3) {
    const p = turn(sub(P.slice(i, i + 3), center), -angle);
    const n = turn(unit(p.map((v, k) => signed(v / radius[k], 2 / exponent - 1) / radius[k])), angle);
    for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
  }
  // Anchor detail to the actual low-poly shell, rather than its ideal smooth surface.
  // This keeps even the uppermost new leaves attached at close camera distances.
  const shellSurface = (polar, theta) => {
    const direction = unit(sub(surface(polar, theta), center));
    let nearest = Infinity;
    for (let i = 0; i < I.length; i += 3) {
      const a = P.slice(I[i] * 3, I[i] * 3 + 3), b = P.slice(I[i + 1] * 3, I[i + 1] * 3 + 3);
      const c = P.slice(I[i + 2] * 3, I[i + 2] * 3 + 3), edge1 = sub(b, a), edge2 = sub(c, a);
      const h = cross(direction, edge2), determinant = edge1.reduce((s, v, k) => s + v * h[k], 0);
      if (Math.abs(determinant) < 1e-10) continue;
      const fromA = sub(center, a), inv = 1 / determinant;
      const u = fromA.reduce((s, v, k) => s + v * h[k], 0) * inv;
      if (u < -1e-6 || u > 1.000001) continue;
      const q = cross(fromA, edge1), v = direction.reduce((s, value, k) => s + value * q[k], 0) * inv;
      if (v < -1e-6 || u + v > 1.000001) continue;
      const distance = edge2.reduce((s, value, k) => s + value * q[k], 0) * inv;
      if (distance > 0) nearest = Math.min(nearest, distance);
    }
    if (!Number.isFinite(nearest)) throw Error('nat114: could not anchor a leaf to its crown');
    return add(center, mul(direction, nearest));
  };
  return { part, surface: shellSurface };
}

// Ten vertices form a little solid, softly cupped evergreen leaf, including its back.
function leaf(material, origin, normal, direction, length, width) {
  const n = unit(normal), along = unit(sub(direction, mul(n, direction.reduce((s, v, k) => s + v * n[k], 0))));
  const side = unit(cross(along, n)), P = [], U = [], I = [];
  const mid = add(origin, mul(along, length * 0.49));
  P.push(...add(mid, mul(n, length * 0.085)), ...add(mid, mul(n, -length * 0.028)));
  U.push(0.5, 0.49, 0.5, 0.49);
  for (let j = 0; j < 8; j++) {
    const a = j / 8 * TAU, t = (1 - Math.cos(a)) / 2;
    P.push(...add(origin, add(mul(along, length * t), mul(side, Math.sin(a) * width * 0.5))));
    U.push(0.5 + Math.sin(a) * 0.5, t);
  }
  for (let j = 0; j < 8; j++) {
    const a = 2 + j, b = 2 + (j + 1) % 8;
    I.push(0, a, b, 1, b, a);
  }
  return mesh(material, P, U, I);
}

function twig(material, a, b, radius, endRadius = radius * 0.58, segments = 6) {
  const axis = unit(sub(b, a)), side = unit(cross(axis, Math.abs(axis[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const other = unit(cross(axis, side)), P = [], U = [], I = [];
  for (let end = 0; end < 2; end++) for (let j = 0; j < segments; j++) {
    const t = j / segments * TAU, r = end ? endRadius : radius;
    P.push(...add(end ? b : a, add(mul(side, Math.cos(t) * r), mul(other, Math.sin(t) * r))));
    U.push(j / segments, end * Math.hypot(...sub(b, a)) * 5);
  }
  const bottom = P.length / 3; P.push(...a, ...b); U.push(0.5, 0, 0.5, 1);
  for (let j = 0; j < segments; j++) {
    const next = (j + 1) % segments;
    I.push(j, next, next + segments, j, next + segments, j + segments,
      bottom, next, j, bottom + 1, j + segments, next + segments);
  }
  return mesh(material, P, U, I);
}

let sharedTextures;
async function foliageTextures() {
  if (sharedTextures) return sharedTextures;
  const cells = 7, rand = random(173114);
  const tiles = Array.from({ length: cells * cells }, () => ({
    x: 0.5 + (rand() - 0.5) * 0.35, y: 0.5 + (rand() - 0.5) * 0.35,
    angle: rand() * TAU, color: 0.96 + rand() * 0.11,
  }));
  const green = mul(PALETTE.sage, [0.73, 0.89, 0.55]);
  sharedTextures = Promise.all([
    texture(256, (u, v) => {
      const x = u * cells, y = v * cells, ix = Math.floor(x), iy = Math.floor(y);
      let c = mul(green, 0.90);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const tx = ix + dx, ty = iy + dy, tile = tiles[((ty + cells) % cells) * cells + (tx + cells) % cells];
        const px = x - tx - tile.x, py = y - ty - tile.y;
        const a = (px * Math.cos(tile.angle) + py * Math.sin(tile.angle)) / 0.43;
        const b = (-px * Math.sin(tile.angle) + py * Math.cos(tile.angle)) / 0.70;
        const r = a * a + b * b;
        if (r > 1) continue;
        const rim = r > 0.82 ? 0.97 : 1;
        const vein = Math.abs(a) < 0.035 && Math.abs(b) < 0.82 ? 1.10 : 1;
        const sideVein = Math.abs(Math.abs(a) * 0.6 + b * 0.9 - Math.round((Math.abs(a) * 0.6 + b * 0.9) * 3) / 3) < 0.023 ? 1.035 : 1;
        c = mul(green, tile.color * rim * vein * sideVein * (1 + a * 0.035));
      }
      return mul(c, 1 + (noise(u, v, 64, 114) - 0.5) * 0.025);
    }),
    texture(128, (u, v) => {
      const rib = Math.abs(u - 0.5) < 0.021 ? 1.10 : 1;
      const secondary = Math.abs(Math.abs(u - 0.5) * 0.63 + v - Math.round((Math.abs(u - 0.5) * 0.63 + v) * 5) / 5) < 0.012 ? 1.055 : 1;
      return mul(mul(PALETTE.sage, [0.76, 0.94, 0.61]), rib * secondary * (0.95 + v * 0.07 + (noise(u, v, 32, 115) - 0.5) * 0.025));
    }),
    texture(128, (u, v) => {
      const groove = Math.pow(Math.max(0, Math.sin((u + Math.sin(v * TAU * 3) * 0.015) * TAU * 11)), 14);
      const pore = noise(u, v, 32, 197) > 0.92 ? 0.93 : 1;
      return mul(WOODS.walnut.base, (0.91 - groove * 0.15 + (noise(u, v, 16, 116) - 0.5) * 0.08) * pore);
    }),
  ]);
  return sharedTextures;
}

function fit(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] = normal[k];
      }
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const form = Number(row.short.match(/hedge-(\d+)-/)?.[1]);
  if (!form || !row.name.includes('생울타리')) throw Error(`nat114: unknown hedge ${row.short}`);
  // The catalog does not identify a species: keep one coherent broadleaf evergreen.
  const rand = random(0x1B0C5 + form * 7919), first = allParts().length;
  const FOLIAGE = 0, OLDER = 1, FRESH = 2, LEAF = 3, TIP = 4, BARK = 5;
  const materials = [
    { name: 'Evergreen: small oval leaves and fine veins', texture: 0 },
    { name: 'Evergreen: shaded older clumps', texture: 0, color: [0.90, 0.96, 0.87, 1] },
    { name: 'Evergreen: warm new crowns', texture: 0, color: [1, 1, 0.92, 1] },
    { name: 'Evergreen: softly cupped mature leaves', texture: 1, color: [0.87, 0.94, 0.86, 1] },
    { name: 'Evergreen: yellow-green new leaf pairs', texture: 1 },
    { name: 'Woody forks and fluted root stems', texture: 2 },
  ];
  const sites = [];
  const site = (x, z, angle = 0, y = null) => sites.push({ x, z, angle, y });
  let radius;
  if (form === 1 || form === 2) {
    radius = [0.355, form === 1 ? 0.275 : 0.635, 0.345];
    for (let i = 0; i < 8; i++) site(-1.38 + i * 2.76 / 7, (rand() - 0.5) * 0.025);
  } else if (form === 3) {
    radius = [0.39, 0.42, 0.37];
    for (let i = 0; i < 4; i++) site(-0.63 + i * 0.41, -0.60);
    for (let i = 1; i <= 3; i++) site(0.60, -0.60 + i * 0.40, Math.PI / 2);
  } else if (form === 4) {
    radius = [0.40, 0.42, 0.37];
    for (let i = 0; i < 7; i++) site(-1.20 + i * 0.40, -0.60);
    for (let i = 1; i <= 3; i++) site(0, -0.60 + i * 0.40, Math.PI / 2);
  } else if (form === 5) {
    radius = [0.38, 0.42, 0.35];
    for (let i = 0; i < 9; i++) {
      const x = -1.34 + i * 2.68 / 8;
      site(x, 0.34 - 0.64 * (1 - (x / 1.34) ** 2), Math.atan(1.28 * x / (1.34 ** 2)));
    }
  } else if (form === 6) {
    radius = [0.345, 0.33, 0.355];
    for (const sign of [-1, 1]) for (let i = 0; i < 3; i++) site(sign * 1.15, 0, 0, 0.30 + i * 0.335);
    for (let i = 0; i <= 8; i++) {
      const a = i / 8 * Math.PI;
      site(1.15 * Math.cos(a), 0, 0, 1.30 + 1.08 * Math.sin(a));
    }
  } else throw Error(`nat114: unsupported form ${form}`);

  for (let i = 0; i < sites.length; i++) {
    const s = sites[i], phase = rand() * TAU;
    const r = radius.map((v, k) => v * (1 + (rand() - 0.5) * (k === 1 ? 0.085 : 0.12)));
    if (form === 6 && s.y < 1.10) r[1] *= 1.16;
    const cy = s.y === null ? r[1] + 0.055 : Math.max(s.y, r[1] + 0.025);
    const center = [s.x, cy, s.z];
    const body = crown(i % 5 === 2 ? OLDER : i % 7 === 4 ? FRESH : FOLIAGE, center, r, phase, s.angle);
    // A small off-center flush breaks up the clip line and adds a second scale of leaf mass.
    const offset = turn([(rand() - 0.5) * r[0] * 0.78, r[1] * 0.78, (rand() - 0.5) * r[2] * 0.85], s.angle);
    crown(FRESH, add(center, offset), [r[0] * 0.45, r[1] * 0.22, r[2] * 0.45], phase + 2.7, s.angle, true);
    const pairCount = form === 6 ? 4 : 5;
    for (let j = 0; j < pairCount; j++) {
      const theta = phase + j * 2.399963;
      const polar = j === 0 ? 0.47 + rand() * 0.25 : 1.0 + rand() * 0.95;
      const on = body.surface(polar, theta);
      const n = unit(sub(on, center).map((v, k) => v / (r[k] * r[k])));
      const rawDirection = [Math.cos(theta + 0.8), 1.1, Math.sin(theta + 0.8)];
      const tangent = unit(sub(rawDirection, mul(n, rawDirection.reduce((sum, v, k) => sum + v * n[k], 0))));
      const lateral = unit(cross(tangent, n));
      const base = add(on, mul(n, -0.009));
      const joint = j === 0 ? add(base, add(mul(tangent, 0.022), mul(n, 0.016))) : base;
      if (j === 0) twig(BARK, base, joint, 0.0038, 0.0023, 3);
      for (const sign of [-1, 1]) {
        const direction = unit(add(mul(tangent, 0.63), mul(lateral, sign * 0.78)));
        const size = 0.069 + rand() * 0.035;
        leaf(j === 0 ? TIP : LEAF, joint, n, direction, size, size * 0.56);
      }
    }
    if (s.y === null || s.y < 0.4) {
      const foot = [s.x, 0, s.z], fork = [s.x + 0.016, Math.min(cy * 0.65, 0.26), s.z - 0.008];
      twig(BARK, foot, fork, 0.025, 0.018);
      for (const sign of [-1, 1]) {
        twig(BARK, fork, [s.x + sign * 0.13, Math.min(cy + 0.04, 0.53), s.z + sign * 0.08], 0.013, 0.006);
        // Buried root flare tapers directly into soil, without adding a ground mat.
        twig(BARK, [s.x + sign * 0.048, 0.009, s.z - sign * 0.027], [s.x, 0.069, s.z], 0.014, 0.019);
      }
    }
  }
  const parts = allParts().slice(first);
  fit(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 4000) throw Error(`nat114: ${points} points exceeds hedge budget`);
  return { materials, textures: await foliageTextures() };
}
