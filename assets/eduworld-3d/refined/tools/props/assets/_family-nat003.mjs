// Perennial flower family: compact, deterministic meshes shared by twelve distinct species.
// Two opaque, small botanical textures are reused by every row; species colour and silhouette stay in materials/geometry.
import { allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map((v) => v * s);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

const SPECIES = {
  '숙근샐비어': { slug: 'salvia-nemorosa', habit: 'spike', bloom: mix(P.lilac, P.navy, 0.27), bloom2: mix(P.lilac, P.sky, 0.22), leaf: mix(P.sage, P.mint, 0.25), leaf2: mix(P.sage, P.mint, 0.08), foliage: 'lance', leaves: 8, stems: 4, rows: 7, buds: 2, flowers: 'small-bell' },
  '블루샐비어': { slug: 'salvia-farinacea', habit: 'spike', bloom: mix(P.sky, P.navy, 0.20), bloom2: mix(P.sky, P.lilac, 0.38), leaf: mix(P.mint, P.sage, 0.28), leaf2: mix(P.mint, P.sage, 0.10), foliage: 'narrow', leaves: 9, stems: 4, rows: 8, buds: 2, flowers: 'small-bell' },
  '가을세이지': { slug: 'salvia-greggii', habit: 'shrub', bloom: mix(P.blush, P.clay, 0.34), bloom2: mix(P.peach, P.clay, 0.32), leaf: mix(P.sage, P.mint, 0.20), leaf2: mix(P.sage, P.teal, 0.15), foliage: 'oval', leaves: 11, stems: 7, rows: 5, buds: 1, flowers: 'tube' },
  '네페타': { slug: 'nepeta-x-faassenii', habit: 'catmint', bloom: mix(P.lilac, P.sky, 0.38), bloom2: mix(P.lilac, P.white, 0.24), leaf: mix(P.sage, P.mint, 0.10), leaf2: mix(P.sage, P.sky, 0.14), foliage: 'oval', leaves: 11, stems: 5, rows: 5, buds: 2, flowers: 'small-bell' },
  '베르가못': { slug: 'monarda-didyma', habit: 'bee', bloom: mix(P.blush, P.clay, 0.26), bloom2: mix(P.blush, P.lilac, 0.20), leaf: mix(P.sage, P.mint, 0.22), leaf2: mix(P.sage, P.teal, 0.15), foliage: 'toothed', leaves: 8, stems: 3, rows: 0, buds: 0, flowers: 'spiky' },
  '펜스테몬': { slug: 'penstemon-digitalis', habit: 'penstemon', bloom: mix(P.white, P.lilac, 0.30), bloom2: mix(P.white, P.sky, 0.24), leaf: mix(P.sage, P.mint, 0.25), leaf2: mix(P.sage, P.mint, 0.05), foliage: 'lance', leaves: 10, stems: 4, rows: 6, buds: 1, flowers: 'bell' },
  '델피니움': { slug: 'delphinium-elatum', habit: 'delphinium', bloom: mix(P.sky, P.navy, 0.25), bloom2: mix(P.lilac, P.sky, 0.24), leaf: mix(P.sage, P.mint, 0.18), leaf2: mix(P.sage, P.teal, 0.13), foliage: 'palm', leaves: 7, stems: 4, rows: 9, buds: 2, flowers: 'small-bell' },
  '루핀': { slug: 'lupinus-polyphyllus', habit: 'lupine', bloom: mix(P.lilac, P.sky, 0.26), bloom2: mix(P.blush, P.lilac, 0.29), leaf: mix(P.sage, P.mint, 0.28), leaf2: mix(P.sage, P.mint, 0.07), foliage: 'palm', leaves: 8, stems: 4, rows: 7, buds: 2, flowers: 'pea' },
  '접시꽃': { slug: 'alcea-rosea', habit: 'hollyhock', bloom: mix(P.blush, P.peach, 0.28), bloom2: mix(P.blush, P.clay, 0.22), leaf: mix(P.sage, P.mint, 0.19), leaf2: mix(P.sage, P.teal, 0.12), foliage: 'round', leaves: 11, stems: 3, rows: 0, buds: 0, flowers: 'open' },
  '디기탈리스': { slug: 'digitalis-purpurea', habit: 'foxglove', bloom: mix(P.blush, P.lilac, 0.43), bloom2: mix(P.blush, P.peach, 0.32), leaf: mix(P.sage, P.mint, 0.15), leaf2: mix(P.sage, P.teal, 0.12), foliage: 'round', leaves: 12, stems: 4, rows: 7, buds: 1, flowers: 'foxglove' },
  '매발톱': { slug: 'aquilegia-vulgaris', habit: 'columbine', bloom: mix(P.lilac, P.navy, 0.19), bloom2: mix(P.blush, P.sky, 0.24), leaf: mix(P.sage, P.mint, 0.24), leaf2: mix(P.sage, P.teal, 0.09), foliage: 'lobed', leaves: 10, stems: 5, rows: 0, buds: 0, flowers: 'spurred' },
  '금낭화': { slug: 'lamprocapnos-spectabilis', habit: 'bleeding-heart', bloom: mix(P.blush, P.clay, 0.33), bloom2: mix(P.white, P.blush, 0.54), leaf: mix(P.sage, P.mint, 0.20), leaf2: mix(P.sage, P.teal, 0.10), foliage: 'fern', leaves: 8, stems: 4, rows: 0, buds: 0, flowers: 'heart' },
};

function randomFrom(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
  return () => {
    seed += 0x6d2b79f5;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function boundsOf(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) };
  allParts().push(part);
  return part;
}

function frame(normal) {
  const n = unit(normal), ref = Math.abs(n[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
  const u = unit(cross(ref, n)), v = unit(cross(n, u));
  return [u, v, n];
}

// A soft, rounded, five-lobed flower seen face-on; the duplicated underside keeps it legible from every side.
function flowerDisc(center, radius, normal, material = 3, lobes = 5, centerMat = 6) {
  const [u, v, n] = frame(normal), steps = lobes * 4, p = [], ns = [], uv = [], ix = [];
  const middle = add(center, mul(n, radius * 0.065));
  const outline = [];
  for (let i = 0; i < steps; i++) {
    const a = TAU * i / steps, lobe = 0.84 + 0.16 * Math.cos(lobes * a);
    const r = radius * lobe, sink = radius * (0.025 + 0.035 * (0.5 - 0.5 * Math.cos(lobes * a)));
    outline.push(add(add(add(center, mul(u, Math.cos(a) * r)), mul(v, Math.sin(a) * r)), mul(n, -sink)));
  }
  for (const side of [1, -1]) {
    const base = p.length / 3;
    p.push(...add(center, mul(n, side * radius * 0.065))); ns.push(...mul(n, side)); uv.push(0.5, 0.5);
    for (let i = 0; i < steps; i++) {
      p.push(...outline[i]); ns.push(...mul(n, side));
      const a = TAU * i / steps; uv.push(0.5 + 0.49 * Math.cos(a), 0.5 + 0.49 * Math.sin(a));
    }
    for (let i = 0; i < steps; i++) {
      const a = base, b = base + 1 + i, c = base + 1 + (i + 1) % steps;
      ix.push(...(side > 0 ? [a, b, c] : [a, c, b]));
    }
  }
  mesh(material, p, ns, uv, ix);
  const cp = add(middle, mul(n, radius * 0.015)), cr = radius * 0.19, count = 7, q = [], qn = [], quv = [], qi = [];
  for (const side of [1, -1]) {
    const base = q.length / 3;
    q.push(...cp); qn.push(...mul(n, side)); quv.push(0.5, 0.5);
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count;
      q.push(...add(cp, add(mul(u, Math.cos(a) * cr), mul(v, Math.sin(a) * cr))));
      qn.push(...mul(n, side)); quv.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }
    for (let i = 0; i < count; i++) qi.push(...(side > 0 ? [base, base + i + 1, base + (i + 1) % count + 1] : [base, base + (i + 1) % count + 1, base + i + 1]));
  }
  mesh(centerMat, q, qn, quv, qi);
}

// A tapered, double-sided leaf with a raised midrib and simple atlas veins.
function leaf(base, direction, length, width, material = 0, kind = 'lance') {
  const dir = unit(direction), side = unit(cross([0, 1, 0], dir).map((v, i) => v + (Math.abs(v) < 1e-7 ? (i === 2 ? 1e-4 : 0) : 0)));
  const normal = unit(cross(dir, side));
  const profiles = {
    narrow: [0.02, 0.39, 0.49, 0.02], lance: [0.02, 0.53, 0.67, 0.02],
    oval: [0.02, 0.84, 0.78, 0.02], round: [0.03, 0.90, 0.82, 0.03],
    toothed: [0.02, 0.72, 0.66, 0.02], lobed: [0.02, 0.63, 0.78, 0.02], fern: [0.01, 0.52, 0.42, 0.01],
  };
  const prof = profiles[kind] || profiles.lance, p = [], ns = [], uv = [], ix = [];
  for (const face of [1, -1]) {
    const baseIndex = p.length / 3;
    for (let j = 0; j < prof.length; j++) {
      const t = j / (prof.length - 1), center = add(base, mul(dir, length * t));
      for (let k = 0; k < 3; k++) {
        const across = k - 1, arch = width * prof[j] * (1 - Math.abs(across)) * 0.11;
        const pos = add(add(center, mul(side, width * prof[j] * across * 0.5)), mul(normal, arch * face));
        p.push(...pos); ns.push(...mul(normal, face)); uv.push((across + 1) * 0.5, t);
      }
    }
    for (let j = 0; j < prof.length - 1; j++) for (let k = 0; k < 2; k++) {
      const a = baseIndex + j * 3 + k, b = a + 1, c = a + 4, d = a + 3;
      ix.push(...(face > 0 ? [a, d, c, a, c, b] : [a, b, c, a, c, d]));
    }
  }
  mesh(material, p, ns, uv, ix);
}

// Short low-poly tubes are enough for stems, curved racemes, and the long columbine spurs.
function tubePath(material, path, segments = 4) {
  const p = [], ns = [], uv = [], ix = [];
  let distance = 0;
  for (let j = 0; j < path.length; j++) {
    const c = path[j].slice(0, 3), prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
    if (j) distance += Math.hypot(...sub(c, prev.slice(0, 3)));
    const axis = unit(sub(next.slice(0, 3), prev.slice(0, 3))), ref = Math.abs(axis[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
    const x = unit(cross(ref, axis)), z = unit(cross(axis, x));
    for (let i = 0; i <= segments; i++) {
      const a = TAU * i / segments, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      p.push(...add(c, mul(radial, path[j][3]))); ns.push(...radial); uv.push(i / segments, distance);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    ix.push(a, a + 1, b, a + 1, b + 1, b);
  }
  for (const end of [0, path.length - 1]) {
    const base = p.length / 3, c = path[end].slice(0, 3), before = path[end ? end - 1 : 1].slice(0, 3);
    const n = unit(sub(c, before)); p.push(...c); ns.push(...n); uv.push(0.5, distance * end);
    for (let i = 0; i < segments; i++) {
      const a = end * (segments + 1) + i;
      ix.push(...(end ? [base, a, a + 1] : [base, a + 1, a]));
    }
  }
  mesh(material, p, ns, uv, ix);
}

// Closed, smooth small buds provide a light-catching surface without a high-poly sphere.
function egg(center, radii, material = 3, seg = 6, rings = 3) {
  const p = [], ns = [], uv = [], ix = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = TAU * i / seg, b = Math.PI * j / rings;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    p.push(center[0] + n[0] * radii[0], center[1] + n[1] * radii[1], center[2] + n[2] * radii[2]);
    ns.push(...unit(n.map((v, k) => v / (radii[k] || 1)))); uv.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1;
    ix.push(a, c, b, b, c, d);
  }
  mesh(material, p, ns, uv, ix);
}

// A two-ring flared corolla; directions point from the stalk toward the flower mouth.
function bell(center, direction, length, radius, material = 3, spotMat = null) {
  const axis = unit(direction), [u, v] = frame(axis), p = [], ns = [], uv = [], ix = [];
  const n = 5;
  for (let ring = 0; ring < 3; ring++) {
    const t = ring / 2, r = radius * [0.20, 0.42, 0.72][ring], at = add(center, mul(axis, length * t));
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n, wobble = 1 + 0.08 * Math.cos(3 * a);
      p.push(...add(at, add(mul(u, Math.cos(a) * r * wobble), mul(v, Math.sin(a) * r * wobble))));
      ns.push(...unit(add(mul(add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), 0.9), mul(axis, 0.18))));
      uv.push(i / n, t);
    }
  }
  for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) {
    const a = ring * n + i, b = ring * n + (i + 1) % n, c = (ring + 1) * n + i, d = (ring + 1) * n + (i + 1) % n;
    ix.push(a, b, c, b, d, c);
  }
  mesh(material, p, ns, uv, ix);
  if (spotMat !== null) {
    const mid = add(center, mul(axis, length * 0.60)), front = add(mid, mul([0, 0, 1], radius * 0.66));
    const s = radius * 0.12, q = [front[0] - s, front[1] - s, front[2], front[0] + s, front[1] - s, front[2], front[0], front[1] + s, front[2]];
    mesh(spotMat, q, [0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0.5, 1], [0, 1, 2]);
  }
}

function heartFlower(center, width, material = 3, whiteMat = 4) {
  const outline = [[0, -0.56], [-0.47, -0.12], [-0.53, 0.10], [-0.42, 0.35], [-0.20, 0.43], [0, 0.22], [0.20, 0.43], [0.42, 0.35], [0.53, 0.10], [0.47, -0.12]];
  const p = [], ns = [], uv = [], ix = [], depth = width * 0.018;
  for (const side of [1, -1]) {
    const base = p.length / 3;
    p.push(center[0], center[1], center[2] + side * depth); ns.push(0, 0, side); uv.push(0.5, 0.5);
    for (const [x, y] of outline) { p.push(center[0] + x * width, center[1] + y * width, center[2] + side * depth); ns.push(0, 0, side); uv.push(x + 0.5, 0.5 - y); }
    for (let i = 0; i < outline.length; i++) {
      const a = base, b = base + 1 + i, c = base + 1 + (i + 1) % outline.length;
      ix.push(...(side > 0 ? [a, b, c] : [a, c, b]));
    }
  }
  mesh(material, p, ns, uv, ix);
  const tip = [center[0], center[1] - width * 0.22, center[2] + depth * 1.25], s = width * 0.075;
  const q = [tip[0] - s, tip[1] + s, tip[2], tip[0] + s, tip[1] + s, tip[2], tip[0], tip[1] - s, tip[2]];
  mesh(whiteMat, q, [0, 0, 1, 0, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0.5, 1], [0, 1, 2]);
}

function fitToCatalog(row) {
  const parts = allParts(), points = parts.flatMap((p) => p.positions), box = boundsOf(points);
  const scale = [row.w / (box.max[0] - box.min[0]), row.h / (box.max[1] - box.min[1]), row.d / (box.max[2] - box.min[2])];
  const centerX = (box.min[0] + box.max[0]) * 0.5, centerZ = (box.min[2] + box.max[2]) * 0.5;
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const old = part.normals.slice(i, i + 3);
      part.positions[i] = (part.positions[i] - centerX) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - box.min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - centerZ) * scale[2];
      const n = unit([old[0] / scale[0], old[1] / scale[1], old[2] / scale[2]]);
      part.normals[i] = n[0]; part.normals[i + 1] = n[1]; part.normals[i + 2] = n[2];
    }
    part.box = boundsOf(part.positions);
  }
}

let textureCache;
function textures() {
  if (!textureCache) {
    const leafBase = hex(mix(P.sage, P.mint, 0.42)), leafVein = hex(mix(P.sage, P.ivory, 0.48));
    const petalBase = hex(P.ivory), petalVein = hex(mix(P.blush, P.cream, 0.38)), pollen = hex(mix(P.butter, P.sand, 0.25));
    const leafSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${leafBase}"/><path d="M64 128 Q57 66 64 0 M63 105L21 77 M62 84L12 58 M62 63L20 40 M63 42L34 20 M66 105L108 73 M65 84L119 55 M65 63L108 38 M65 42L96 16" fill="none" stroke="${leafVein}" stroke-width="3" stroke-linecap="round"/><path d="M7 113l12-8m91 6 10-10M18 20l7 4m84 8 8-6" stroke="${leafVein}" stroke-width="1.5" stroke-linecap="round"/></svg>`;
    let petalSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="${petalBase}"/>`;
    for (let i = 0; i < 24; i++) {
      const x = (i * 47 + 19) % 128, y = (i * 71 + 31) % 128, r = i % 4 === 0 ? 2.1 : 1.1;
      petalSvg += `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 3 === 0 ? pollen : petalVein}"/>`;
    }
    petalSvg += `<path d="M9 66Q32 55 49 64M80 34q23 12 37 5M69 99q17-8 30 2" fill="none" stroke="${petalVein}" stroke-width="1.2"/>`;
    petalSvg += '</svg>';
    textureCache = Promise.all([drawing(leafSvg, 128, 128), drawing(petalSvg, 128, 128)]);
  }
  return textureCache;
}

function flowerDirection(yaw, pitch = 0) {
  const cp = Math.cos(pitch);
  return unit([Math.cos(yaw) * cp, Math.sin(pitch), Math.sin(yaw) * cp]);
}

function makeRoots(count, wide, rand) {
  const roots = [];
  const broad = [[-0.28, -0.15], [-0.16, 0.18], [0.06, -0.22], [0.27, 0.08], [0.18, 0.28], [-0.34, 0.25], [0.02, 0.12], [0.33, -0.19]];
  for (let i = 0; i < count; i++) {
    if (wide) {
      const q = broad[i % broad.length];
      roots.push([q[0] + (rand() - 0.5) * 0.075, q[1] + (rand() - 0.5) * 0.08]);
    } else {
      const a = TAU * i / count + (rand() - 0.5) * 0.5, r = 0.035 + rand() * 0.13;
      roots.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
  }
  return roots;
}

function stemPoints(root, height, leanX, leanZ, radius) {
  return [
    [root[0], 0.008, root[1], radius * 1.24],
    [root[0] + leanX * 0.20, height * 0.34, root[1] + leanZ * 0.18, radius],
    [root[0] + leanX * 0.66, height * 0.72, root[1] + leanZ * 0.62, radius * 0.70],
    [root[0] + leanX, height, root[1] + leanZ, radius * 0.44],
  ];
}

function atStem(path, t) {
  const y = path[0][1] + (path[path.length - 1][1] - path[0][1]) * t;
  let hi = path.findIndex((v) => v[1] >= y); if (hi < 1) hi = 1;
  const a = path[hi - 1], b = path[hi], q = (y - a[1]) / (b[1] - a[1] || 1);
  return [a[0] * (1 - q) + b[0] * q, y, a[2] * (1 - q) + b[2] * q];
}

function basalFoliage(roots, cfg, count, rand, form, point, minDim) {
  for (let i = 0; i < count; i++) {
    const root = roots[i % roots.length], a = rand() * TAU, y = 0.025 + rand() * 0.13;
    const base = point(root[0] + (rand() - 0.5) * 0.075, y, root[1] + (rand() - 0.5) * 0.075);
    const length = (cfg.foliage === 'fern' ? 0.21 : cfg.foliage === 'palm' ? 0.23 : cfg.foliage === 'round' ? 0.30 : 0.24) * (form === 2 ? 1.12 : 0.94) * (0.82 + rand() * 0.32);
    const widthRatio = cfg.foliage === 'narrow' ? 0.20 : cfg.foliage === 'lance' ? 0.28 : cfg.foliage === 'oval' ? 0.47 : cfg.foliage === 'round' ? 0.63 : cfg.foliage === 'toothed' ? 0.47 : cfg.foliage === 'palm' ? 0.22 : cfg.foliage === 'lobed' ? 0.45 : 0.30;
    const pitch = 0.17 + rand() * 0.50, dir = flowerDirection(a, pitch);
    const material = rand() < 0.28 ? 1 : 0;
    leaf(base, dir, length, length * widthRatio, material, cfg.foliage);
    if (cfg.foliage === 'palm' && i % 2 === 0) {
      // Lupines and delphiniums keep their unmistakable hand-like basal leaves.
      for (let j = -2; j <= 2; j++) {
        const ray = flowerDirection(a + j * 0.24, 0.22 + rand() * 0.12);
        leaf(base, ray, length * (0.78 + 0.12 * rand()), length * 0.13, material, 'narrow');
      }
    } else if (cfg.foliage === 'fern' && i % 2 === 0) {
      // Finely divided, arching dicentra foliage built from a short rachis and paired leaflets.
      const tip = add(base, point(Math.cos(a) * length * 0.65, 0.20 * length, Math.sin(a) * length * 0.65));
      const start = add(base, point(0, 0.012, 0));
      tubePath(2, [[...start, minDim * 0.004], [...add(start, mul(sub(tip, start), 0.52)), minDim * 0.003], [...tip, minDim * 0.0015]], 4);
      for (let j = 1; j <= 4; j++) {
        const t = j / 5, c = add(start, mul(sub(tip, start), t));
        for (const sign of [-1, 1]) leaf(c, flowerDirection(a + sign * (0.65 + t * 0.26), 0.15), length * 0.24, length * 0.09, material, 'narrow');
      }
    }
  }
}

function caulineLeaves(path, cfg, count, rand, point, minDim) {
  for (let i = 0; i < count; i++) {
    const t = 0.16 + (0.58 * (i + 0.5)) / count, c = atStem(path, t), yaw = rand() * TAU;
    const len = (cfg.foliage === 'round' || cfg.foliage === 'toothed' ? 0.18 : 0.145) * (1 - t * 0.30) * (0.85 + rand() * 0.25);
    const dir = flowerDirection(yaw, 0.12 + rand() * 0.22), start = point(c[0] + dir[0] * minDim * 0.018, c[1], c[2] + dir[2] * minDim * 0.018);
    leaf(start, dir, len, len * (cfg.foliage === 'narrow' ? 0.2 : 0.36), rand() < 0.25 ? 1 : 0, cfg.foliage);
  }
}

function addBellSpike(path, cfg, rand, point, minDim, options = {}) {
  const rows = options.rows ?? cfg.rows, paired = options.paired ?? cfg.buds;
  const top = options.top ?? 0.95, bottom = options.bottom ?? 0.45;
  for (let j = 0; j < rows; j++) {
    const t = rows === 1 ? 0.75 : bottom + (top - bottom) * j / (rows - 1);
    const c = atStem(path, t), count = paired ? 2 : 1;
    for (let k = 0; k < count; k++) {
      const side = k === 0 ? -1 : 1, yaw = j * 2.37 + side * (0.72 + rand() * 0.35), pitch = (cfg.habit === 'foxglove' ? -0.53 : -0.05) + (rand() - 0.5) * 0.25;
      const dir = flowerDirection(yaw, pitch), start = add(c, point(dir[0] * minDim * (cfg.habit === 'foxglove' ? 0.014 : 0.010), 0, dir[2] * minDim * 0.014));
      const size = minDim * (options.bellScale ?? (cfg.habit === 'penstemon' || cfg.habit === 'foxglove' ? 0.046 : 0.031)) * (0.84 + rand() * 0.34);
      const material = rand() < 0.30 ? 4 : 3, spot = cfg.habit === 'foxglove' && rand() < 0.72 ? 7 : null;
      bell(start, dir, size * (cfg.habit === 'foxglove' ? 1.3 : 1.0), size, material, spot);
    }
  }
}

function buildSpike(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = (cfg.habit === 'catmint' ? 0.72 : 0.94) - rand() * (form === 2 ? 0.19 : 0.12);
    const leanX = (rand() - 0.5) * (form === 2 ? 0.18 : 0.11), leanZ = (rand() - 0.5) * (form === 2 ? 0.15 : 0.10);
    const radius = minDim * (cfg.habit === 'delphinium' ? 0.006 : 0.0046), path = stemPoints(root, top, leanX, leanZ, radius);
    tubePath(2, path, 4);
    caulineLeaves(path, cfg, cfg.habit === 'delphinium' ? 2 : 1, rand, point, minDim);
    const bellScale = cfg.habit === 'delphinium' ? 0.050 : cfg.habit === 'catmint' ? 0.026 : 0.040;
    addBellSpike(path, cfg, rand, point, minDim, { rows: Math.min(cfg.rows, 7) + (form === 2 ? 1 : 0), paired: cfg.buds, bellScale });
  }
}

function buildLupine(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = 0.92 - rand() * (form === 2 ? 0.21 : 0.13), leanX = (rand() - 0.5) * 0.12, leanZ = (rand() - 0.5) * 0.10;
    const path = stemPoints(root, top, leanX, leanZ, minDim * 0.0048); tubePath(2, path, 4);
    for (let j = 0; j < 6; j++) {
      const t = 0.49 + j * 0.075, c = atStem(path, t), countFlowers = j % 3 === 0 ? 1 : 2;
      for (let k = 0; k < countFlowers; k++) {
        const yaw = TAU * k / countFlowers + j * 1.4 + rand() * 0.3, dir = flowerDirection(yaw, -0.10);
        const at = add(c, point(dir[0] * minDim * 0.014, 0, dir[2] * minDim * 0.014));
        const size = minDim * (0.019 + rand() * 0.009);
        egg(at, [size * 0.82, size * 1.2, size * 0.75], rand() < 0.23 ? 4 : 3, 5, 3);
      }
    }
  }
}

function buildShrub(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], yaw = rand() * TAU, reach = 0.11 + rand() * 0.13;
    const endX = root[0] + Math.cos(yaw) * reach, endZ = root[1] + Math.sin(yaw) * reach, h = 0.54 + rand() * 0.20;
    const nodes = [[root[0], 0.02, root[1], minDim * 0.007], [root[0] * 0.6 + endX * 0.4, h * 0.40, root[1] * 0.6 + endZ * 0.4, minDim * 0.005], [endX, h, endZ, minDim * 0.0028]];
    tubePath(2, nodes, 4);
    const t = 0.37, c = [nodes[0][0] * (1 - t) + endX * t, h * t, nodes[0][2] * (1 - t) + endZ * t];
    const a = yaw + (i % 2 ? 0.85 : -0.85), dir = flowerDirection(a, 0.30);
    leaf(point(c[0], c[1], c[2]), dir, 0.16 + rand() * 0.06, 0.078, rand() < 0.25 ? 1 : 0, 'oval');
    const cFlower = [endX + (rand() - 0.5) * 0.055, h + (rand() - 0.5) * 0.04, endZ + (rand() - 0.5) * 0.055];
    const normal = unit([Math.cos(yaw), 0.38, Math.sin(yaw)]);
    const flowerAt = point(cFlower[0], cFlower[1], cFlower[2]);
    const corolla = minDim * (0.035 + rand() * 0.010);
    // Autumn sage keeps its characteristic outward-facing, two-lipped tubular flowers.
    bell(flowerAt, normal, corolla * 1.65, corolla * 0.72, rand() < 0.27 ? 4 : 3);
    const budAt = add(flowerAt, point(-Math.sin(yaw) * corolla * 1.4, -corolla * 0.6, Math.cos(yaw) * corolla * 1.4));
    egg(budAt, [corolla * 0.28, corolla * 0.42, corolla * 0.28], 4, 5, 2);
  }
}

function buildBee(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = 0.86 + rand() * 0.08, leanX = (rand() - 0.5) * 0.11, leanZ = (rand() - 0.5) * 0.10;
    const path = stemPoints(root, top, leanX, leanZ, minDim * 0.0052); tubePath(2, path, 4);
    caulineLeaves(path, cfg, 2, rand, point, minDim);
    const c = point(...atStem(path, 0.93)), radius = minDim * 0.066, tips = 6;
    egg(c, [radius * 0.28, radius * 0.28, radius * 0.28], 6, 5, 3);
    for (let j = 0; j < tips; j++) {
      const a = TAU * j / tips + rand() * 0.2, up = 0.18 + rand() * 0.20;
      const dir = flowerDirection(a, up), start = add(c, point(dir[0] * radius * 0.10, dir[1] * radius * 0.10, dir[2] * radius * 0.10));
      const end = add(start, point(dir[0] * radius * (0.75 + rand() * 0.35), dir[1] * radius * 0.75, dir[2] * radius * (0.75 + rand() * 0.35)));
      tubePath(rand() < 0.25 ? 4 : 3, [[...start, minDim * 0.006], [...add(start, mul(sub(end, start), 0.55)), minDim * 0.004], [...end, minDim * 0.0018]], 4);
      egg(end, [minDim * 0.008, minDim * 0.012, minDim * 0.008], 3, 5, 2);
    }
  }
}

function buildPenstemon(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = 0.91 - rand() * (form === 2 ? 0.20 : 0.12), path = stemPoints(root, top, (rand() - 0.5) * 0.12, (rand() - 0.5) * 0.10, minDim * 0.005);
    tubePath(2, path, 4); caulineLeaves(path, cfg, 3, rand, point, minDim);
    addBellSpike(path, cfg, rand, point, minDim, { rows: 5 + (form === 2 ? 1 : 0), paired: true, bottom: 0.48, top: 0.91, bellScale: 0.053 });
  }
}

function buildHollyhock(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = 0.96 - rand() * (form === 2 ? 0.16 : 0.09), path = stemPoints(root, top, (rand() - 0.5) * 0.09, (rand() - 0.5) * 0.08, minDim * 0.007);
    tubePath(2, path, 6);
    for (let j = 0; j < 3; j++) {
      const t = 0.22 + j * 0.16, c = atStem(path, t), a = rand() * TAU, dir = flowerDirection(a, 0.28);
      leaf(point(c[0] + dir[0] * minDim * 0.012, c[1], c[2] + dir[2] * minDim * 0.012), dir, 0.28 - j * 0.04, 0.17 - j * 0.02, rand() < 0.3 ? 1 : 0, 'round');
    }
    const blooms = 3 + (form === 2 ? 1 : 0);
    for (let j = 0; j < blooms; j++) {
      const t = 0.52 + j * (0.35 / blooms), c = atStem(path, t), a = (i + j) * 2.2 + rand() * 0.5, dir = flowerDirection(a, 0.24);
      const center = add(point(c[0], c[1], c[2]), point(dir[0] * minDim * 0.035, 0, dir[2] * minDim * 0.035));
      const size = minDim * (0.052 + rand() * 0.018);
      flowerDisc(center, size, unit([dir[0] * 0.55, 0.78, dir[2] * 0.55]), rand() < 0.25 ? 4 : 3, 5, 6);
    }
  }
}

function buildFoxglove(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = 0.96 - rand() * (form === 2 ? 0.21 : 0.12), path = stemPoints(root, top, (rand() - 0.5) * 0.14, (rand() - 0.5) * 0.11, minDim * 0.0058);
    tubePath(2, path, 4); caulineLeaves(path, cfg, 2, rand, point, minDim);
    addBellSpike(path, cfg, rand, point, minDim, { rows: 6 + (form === 2 ? 1 : 0), paired: false, bottom: 0.42, top: 0.91, bellScale: 0.062 });
  }
}

function buildColumbine(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = 0.78 + rand() * 0.16, leanX = (rand() - 0.5) * 0.22, leanZ = (rand() - 0.5) * 0.19;
    const path = stemPoints(root, top, leanX, leanZ, minDim * 0.0045); tubePath(2, path, 4);
    const c = add(point(...atStem(path, 0.95)), point((rand() - 0.5) * minDim * 0.035, 0, (rand() - 0.5) * minDim * 0.035));
    const normal = unit([leanX * 2 + (rand() - 0.5) * 0.5, 0.75, leanZ * 2 + 0.18]);
    flowerDisc(c, minDim * (0.047 + rand() * 0.015), normal, rand() < 0.35 ? 4 : 3, 5, 6);
    const [u, v] = frame(normal);
    for (let j = 0; j < 5; j++) {
      const a = TAU * j / 5, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), start = add(c, mul(radial, minDim * 0.019));
      const end = add(start, add(mul(radial, minDim * 0.085), point(0, -minDim * 0.012, 0)));
      tubePath(4, [[...start, minDim * 0.006], [...add(start, mul(sub(end, start), 0.55)), minDim * 0.0035], [...end, minDim * 0.0008]], 4);
    }
  }
}

function buildBleedingHeart(cfg, form, rand, point, minDim) {
  const count = cfg.stems + (form === 2 ? 1 : 0), roots = makeRoots(count, form === 2, rand);
  basalFoliage(roots, cfg, cfg.leaves + (form === 2 ? 2 : 0), rand, form, point, minDim);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], sign = i % 2 ? -1 : 1, reach = 0.21 + rand() * 0.10;
    const x0 = root[0], z0 = root[1], x1 = x0 + sign * reach, z1 = z0 + (rand() - 0.5) * 0.12;
    const path = [[x0, 0.28, z0, minDim * 0.0055], [x0 + sign * reach * 0.26, 0.60 + rand() * 0.08, z0, minDim * 0.0044], [x0 + sign * reach * 0.70, 0.68 + rand() * 0.07, z0 + (z1 - z0) * 0.55, minDim * 0.0032], [x1, 0.58 + rand() * 0.09, z1, minDim * 0.0018]];
    tubePath(2, path, 4);
    const blooms = 5 + (form === 2 ? 1 : 0);
    for (let j = 0; j < blooms; j++) {
      const t = 0.18 + j * (0.68 / Math.max(1, blooms - 1)), c = atStem(path, t);
      const x = c[0] + sign * minDim * 0.018, y = c[1] - minDim * (0.038 + 0.008 * (j % 2)), z = c[2] + minDim * 0.015;
      heartFlower(point(x, y, z), minDim * (0.057 + rand() * 0.015), rand() < 0.24 ? 4 : 3, 4);
    }
  }
}

export default async function make(row) {
  const speciesName = row.name.split(' · ')[0], cfg = SPECIES[speciesName];
  if (!cfg) throw new Error(`Unknown nat003 species: ${row.name}`);
  const form = /넓게 퍼진 비대칭|002-v1/.test(row.name + ' ' + row.short) ? 2 : 1;
  const rand = randomFrom(`nat003:${cfg.slug}:form-${form}`), { w: W, d: D, h: H } = row;
  // All botanical parts use one local coordinate space; the final fit maps the clump to catalog bounds.
  const point = (x, y, z) => [x, y, z], minDim = 1;
  const materials = [
    { name: 'Soft veined foliage', texture: 0, color: rgba(cfg.leaf) },
    { name: 'Sunlit leaf variation', texture: 0, color: rgba(cfg.leaf2) },
    { name: 'Matte green stems', color: rgba(mix(P.sage, P.teal, 0.12)) },
    { name: `${speciesName} flowers`, texture: 1, color: rgba(cfg.bloom) },
    { name: `${speciesName} flower variation`, texture: 1, color: rgba(cfg.bloom2) },
    { name: 'Calyx green', color: rgba(mix(P.sage, P.mint, 0.16)) },
    { name: 'Warm pollen centres', color: rgba(mix(P.butter, P.cream, 0.30)) },
    { name: 'Foxglove throat flecks', color: rgba(mix(mix(cfg.bloom, P.charcoal, 0.28), P.clay, 0.12)) },
  ];

  if (cfg.habit === 'shrub') buildShrub(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'bee') buildBee(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'penstemon') buildPenstemon(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'delphinium' || cfg.habit === 'spike' || cfg.habit === 'catmint') buildSpike(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'lupine') buildLupine(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'hollyhock') buildHollyhock(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'foxglove') buildFoxglove(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'columbine') buildColumbine(cfg, form, rand, point, minDim);
  else if (cfg.habit === 'bleeding-heart') buildBleedingHeart(cfg, form, rand, point, minDim);

  fitToCatalog(row);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat003 point budget exceeded: ${points} for ${row.short}`);
  return { materials, textures: await textures(), bake: { far: H * 0.045, strength: 0.22 } };
}
