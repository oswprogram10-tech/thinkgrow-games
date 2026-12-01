// Seasonal props: original silhouettes, part placements and independently sampled vertex-color palettes.
// White material factors in these originals are multiplied by COLOR_0; the samples below are linear RGB.
import { allParts, roundedBox, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'seasonal-reward-seasonalvegetation-002': {
    bark: [0.5841, 0.3140, 0.1248], leaves: [[0.8963, 0.5841, 0.1095], [0.8308, 0.3763, 0.1384]],
    trunk: [0, 0.05, 2.6, 0.13],
    crowns: [[-0.6, 2.5, 0.05, 1.5217, 1.3, 1.17586, 0], [0.6, 2.9, 0.15, 1.5217, 1.3, 1.17586, 1], [0, 3.3, -0.15, 1.5217, 1.3, 1.17586, 0]],
    branches: [[-0.6, 2.5, 0.05], [0.6, 2.88, 0.15], [0, 3.26, -0.15]],
    fallen: [[-0.425, 0.3], [0.375, 0.4], [0.675, -0.1]], label: '단풍',
  },
  'seasonal-reward-seasonalvegetation-001': {
    bark: [0.5841, 0.3140, 0.1248], leaves: [[0.3325, 0.5711, 0.2705], [0.1714, 0.3813, 0.2086]],
    petal: [0.7913, 0.3613, 0.4508], pollen: [0.8308, 0.3763, 0.1384],
    trunk: [0.0323, -0.16602, 2.278, 0.14],
    crowns: [[-0.8075, 2.38, -0.16602, 1.42278, 1.496, 1.35314, 0], [0.8075, 2.482, 0.09238, 1.42278, 1.496, 1.35314, 1], [0.0323, 2.958, -0.55362, 1.42278, 1.496, 1.35314, 0], [0.0323, 2.176, 0.47998, 1.42278, 1.496, 1.35314, 1]],
    branches: [[-0.8, 2.39, -0.166], [0.83, 2.49, 0.09], [0.0323, 2.94, -0.56], [0.0323, 2.17, 0.49]],
    flowers: [[-0.5677, 2.45, 0.93398], [0.2323, 2.4, 1.13398], [0.6323, 2.8, 0.73398], [-0.6677, 3.15, 0.23398], [0.1323, 3.65, -0.06602]], label: '새싹',
  },
  'seasonal-reward-snowice-001': { snow: [1, 0.9387, 0.7379], mounds: [[-0.281335, 0, -0.023375, 1.11267, 0.35, 0.93643], [0.38249, 0, 0.0754, 0.91036, 0.25, 0.83238], [0.026315, 0.16, -0.105825, 0.70807, 0.25, 0.72833]] },
  'seasonal-reward-snowice-002': { ice: [0.7379, 0.8148, 0.8148], icicles: [[-0.33, 0], [-0.12, 0.07], [0.1, 0.14], [0.32, 0]] },
  'seasonal-reward-snowice-003': { ice: [0.7379, 0.8148, 0.8148], shards: [[-0.2, 0.024323726, 0.65], [0.2, 0.124323726, 0.45], [0, -0.095676274, 0.9]] },
};

const unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const sub = (a, b) => a.map((v, k) => v - b[k]);
const add = (a, b) => a.map((v, k) => v + b[k]);
const times = (a, k) => a.map(v => v * k);
const white = [255, 255, 255];
const css = c => `rgb(${c.map(Math.round).join(',')})`;

function bounds(P) {
  return { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
}
function mesh(material, vertices, triangles, normals, uvs) {
  const P = vertices.flat(), N = normals ? normals.flat() : P.map(() => 0);
  if (!normals) for (let i = 0; i < triangles.length; i += 3) {
    const ids = triangles.slice(i, i + 3), n = unit(cross(sub(vertices[ids[1]], vertices[ids[0]]), sub(vertices[ids[2]], vertices[ids[0]])));
    for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  if (!normals) for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  const p = { material, positions: P, normals: N, uvs: uvs ? uvs.flat() : vertices.flatMap(v => [v[0], v[1]]), indices: triangles, box: bounds(P) };
  allParts().push(p); return p;
}
function rod(mat, a, b, r0, r1 = r0, sides = 9, rings = 3) {
  const direction = unit(sub(b, a)), u = unit(cross(direction, Math.abs(direction[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0])), v = cross(direction, u);
  const V = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const t = j / rings, angle = i / sides * Math.PI * 2, n = add(times(u, Math.cos(angle)), times(v, Math.sin(angle))), r = r0 * (1 - t) + r1 * t;
    V.push(add(add(a, times(sub(b, a), t)), times(n, r))); N.push(unit(add(n, times(direction, (r0 - r1) / Math.hypot(...sub(b, a)))))); U.push([i / sides, t * Math.hypot(...sub(b, a))]);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const k = j * (sides + 1) + i; I.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1);
  }
  for (const [j, sign] of [[0, -1], [rings, 1]]) {
    const index = V.length; V.push(j ? b : a); N.push(times(direction, sign)); U.push([0.5, 0.5]);
    for (let i = 0; i < sides; i++) { const k = j * (sides + 1) + i; I.push(...(sign < 0 ? [index, k + 1, k] : [index, k, k + 1])); }
  }
  return mesh(mat, V, I, N, U);
}
function ellipsoid(mat, c, scale, { sides = 16, rings = 8, seed = 0, lobes = 0.018 } = {}) {
  const V = [], N = [], U = [], I = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= sides; i++) {
    const t = j / rings * Math.PI, a = i / sides * Math.PI * 2;
    const n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    const k = 1 + lobes * Math.sin(a * 5 + seed) * Math.sin(t * 3) * Math.sin(t);
    V.push(c.map((v, axis) => v + n[axis] * scale[axis] / 2 * k)); N.push(unit(n.map((v, axis) => v / scale[axis]))); U.push([i / sides * 2, j / rings]);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < sides; i++) {
    const k = j * (sides + 1) + i; I.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1);
  }
  return mesh(mat, V, I, N, U);
}
function leaf(mat, c, width, length, normal, spin = 0, maple = false) {
  const n = unit(normal), u0 = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), v0 = cross(n, u0);
  const u = add(times(u0, Math.cos(spin)), times(v0, Math.sin(spin))), v = add(times(v0, Math.cos(spin)), times(u0, -Math.sin(spin)));
  const shape = maple ? [[0, -0.5], [-0.15, -0.28], [-0.46, -0.21], [-0.3, -0.04], [-0.5, 0.17], [-0.2, 0.15], [0, 0.5], [0.2, 0.15], [0.5, 0.17], [0.3, -0.04], [0.46, -0.21], [0.15, -0.28]] : [[0, -0.5], [-0.33, -0.26], [-0.5, 0.04], [-0.32, 0.31], [0, 0.5], [0.32, 0.31], [0.5, 0.04], [0.33, -0.26]];
  const V = [add(c, times(n, width * 0.1))], N = [n], U = [[0.5, 0.5]], I = [];
  for (const [x, y] of shape) { V.push(add(c, add(times(u, x * width), times(v, y * length)))); N.push(n); U.push([x + 0.5, 0.5 - y]); }
  for (let i = 0; i < shape.length; i++) I.push(0, (i + 1) % shape.length + 1, i + 1);
  return mesh(mat, V, I, N, U);
}
function line(mat, points, width = 0.007) {
  for (let i = 1; i < points.length; i++) rod(mat, points[i - 1], points[i], width / 2, width / 2, 5, 1);
}
function fit(row) {
  const ps = allParts(), P = ps.flatMap(p => p.positions), b = bounds(P), target = [row.w, row.h, row.d], lo = [-row.w / 2, 0, -row.d / 2], scale = target.map((v, k) => v / (b.max[k] - b.min[k]));
  for (const p of ps) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - b.min[k]) * scale[k] + lo[k];
      p.normals.splice(i, 3, ...unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k])));
    }
    p.box = bounds(p.positions);
  }
}

// Neutral atlases are reused byte-for-byte across variants, with the source color kept in the material factor.
async function atlases() {
  const vein = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/><path d="M64 121Q60 65 64 8 M63 91L29 69 M63 74L25 47 M63 54L38 29 M64 91L100 66 M64 71L103 44 M64 50L88 27" fill="none" stroke="#dededb" stroke-width="2" stroke-linecap="round"/></svg>`;
  const bark = await woodTexture({ base: white, grain: WOODS.oak.grain }, { size: 128, marks: false, seed: 103 });
  const leaves = await drawing(vein, 128, 128);
  const frost = await paintTexture(white, { size: 128, chips: 1, seed: 103 });
  return [bark, leaves, frost];
}
function materialSet() {
  const materials = [], textures = [];
  return { materials, textures,
    mat(name, color, texture) { const i = materials.length; materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) }); return i; },
  };
}

async function tree(row, s) {
  const lib = materialSet(), { mat } = lib, [barkTex, veinTex, frostTex] = await atlases();
  lib.textures.push(barkTex, veinTex, frostTex);
  const bark = mat('Original warm brown bark', s.bark, 0), groove = mat('Bark creases and knots', s.bark.map(v => v * 0.73)), cut = mat('Branch collar highlights', s.bark.map(v => v * 1.12));
  const foliage = s.leaves.map((c, i) => mat('Original crown color ' + i, c, 2));
  const leaves = s.leaves.map((c, i) => mat('Veined leaves on matching crown ' + i, c.map(v => Math.min(1, v * 1.075)), 1));
  const [tx, tz, th, radius] = s.trunk;
  rod(bark, [tx, 0, tz], [tx, th, tz], radius, radius * 0.79, 12, 7);
  s.branches.forEach((end, i) => {
    const start = [tx, th * 0.62 + i * 0.012, tz];
    rod(bark, start, end, 0.058, 0.028, 8, 3);
    const collar = add(start, times(sub(end, start), 0.12));
    rod(cut, collar, add(collar, times(unit(sub(end, start)), 0.035)), 0.064, 0.058, 8, 1);
  });
  // Fine raised bark lines follow the cylindrical surface, rather than floating in front of it.
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2, y0 = 0.07 + (i % 3) * 0.13, y1 = 1.45 + (i % 4) * 0.13;
    const pts = Array.from({ length: 5 }, (_, j) => { const y = y0 + (y1 - y0) * j / 4, r = radius * (1 - 0.21 * y / th) + 0.001; return [tx + Math.cos(a + Math.sin(j * 1.7 + i) * 0.05) * r, y, tz + Math.sin(a + Math.sin(j * 1.7 + i) * 0.05) * r]; });
    line(groove, pts, 0.005);
  }
  for (const [y, a] of [[0.49, 1.1], [1.04, 2.1]]) {
    const r = radius * (1 - 0.21 * y / th) + 0.001, c = [tx + Math.cos(a) * r, y, tz + Math.sin(a) * r];
    const tangent = [-Math.sin(a), 0, Math.cos(a)], n = [Math.cos(a), 0, Math.sin(a)];
    const V = [c], U = [[0.5, 0.5]], I = [];
    for (let i = 0; i <= 12; i++) { const b = i / 12 * Math.PI * 2; V.push(add(c, add(times(tangent, Math.cos(b) * 0.025), [0, Math.sin(b) * 0.045, 0]))); U.push([0.5 + Math.cos(b) * 0.5, 0.5 + Math.sin(b) * 0.5]); if (i) I.push(0, i, i + 1); }
    mesh(groove, V, I, V.map(() => n), U);
  }
  s.crowns.forEach(([x, y, z, w, h, d, color], ci) => {
    ellipsoid(foliage[color], [x, y, z], [w, h, d], { seed: ci + 1, lobes: 0.045 });
    for (let i = 0; i < 30; i++) {
      const a = i * 2.39996 + ci * 0.8, ny = -0.52 + (i % 9) / 8 * 1.39, rr = Math.sqrt(1 - ny * ny), n = [Math.cos(a) * rr, ny, Math.sin(a) * rr];
      const t = Math.acos(ny), r = 0.5 * (1 + 0.045 * Math.sin(a * 5 + ci + 1) * Math.sin(t * 3) * Math.sin(t));
      const c = [x + n[0] * (w * r + 0.009), y + n[1] * (h * r + 0.009), z + n[2] * (d * r + 0.009)];
      leaf(leaves[color], c, 0.12, 0.19, n, i * 1.4, !!s.fallen);
      const tangent = unit(cross(n, [0.12, 1, 0.3]));
      const companion = add(c, add(times(tangent, 0.074), times(n, -0.004)));
      leaf(leaves[color], companion, 0.085, 0.14, n, i * 1.4 + 0.8, !!s.fallen);
      // Both leaves are attached by short petioles, including the tufts on the silhouette.
      const root = add(c, times(n, -0.045)), side = times(tangent, 0.0035);
      mesh(foliage[color], [sub(root, side), add(c, times(n, 0.012)), add(root, side), sub(root, side), add(companion, times(n, 0.008)), add(root, side)], [0, 1, 2, 3, 4, 5]);
    }
  });
  if (s.flowers) {
    const pink = mat('Original pink flower petals', s.petal, 2), pollen = mat('Original orange flower centers', s.pollen, 2);
    for (const [x, y, z] of s.flowers) {
      rod(foliage[1], [x, y - 0.026, z], [x, y + 0.113, z], 0.012, 0.009, 6, 2);
      leaf(leaves[1], [x + 0.06, y + 0.045, z], 0.072, 0.14, [0, 1, 0], 1.57);
      for (let j = 0; j < 5; j++) { const a = j / 5 * Math.PI * 2; ellipsoid(pink, [x + Math.cos(a) * 0.055, y + 0.104, z + Math.sin(a) * 0.055], [0.085, 0.035, 0.085], { sides: 6, rings: 3, lobes: 0 }); }
      ellipsoid(pollen, [x, y + 0.121, z], [0.06, 0.045, 0.06], { sides: 8, rings: 4, lobes: 0 });
    }
  }
  if (s.fallen) for (let i = 0; i < s.fallen.length; i++) { const [x, z] = s.fallen[i]; leaf(leaves[1], [x, 0.015, z], 0.12, 0.18, [0, 1, 0], i * 1.1, true); rod(bark, [x, 0.017, z + 0.05], [x + 0.02, 0.018, z + 0.115], 0.003, 0.002, 5, 1); }
  const tagBack = mat('Ivory botanical tag', PALETTE.ivory.map(v => v / 255));
  const tagIndex = lib.textures.length;
  lib.textures.push(await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="96"><rect width="160" height="96" rx="8" fill="${css(PALETTE.ivory)}"/><rect x="5" y="5" width="150" height="86" rx="7" fill="none" stroke="#bc966b" stroke-width="3"/><text x="80" y="44" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#68492d">${s.label}</text><text x="80" y="75" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#83704f">계절 관찰</text></svg>`, 160, 96));
  const label = mat('Korean seasonal observation label', [1, 1, 1], tagIndex);
  const tagZ = tz + radius + 0.013;
  roundedBox(tagBack, tx + 0.065, 1.10, tagZ, 0.21, 0.126, 0.014, 0.012, { seg: 1, res: 1 });
  decal(label, tx + 0.065, 1.10, tagZ + 0.008, 0.204, 0.12, '+z');
  rod(cut, [tx - 0.015, 1.17, tagZ], [tx - 0.035, 1.25, tz + radius * 0.9], 0.004, 0.004, 5, 1);
  fit(row); return { ...lib, bake: { strength: 0.17, far: 0.12 } };
}

function mound(mat, x, floor, z, w, h, d, seed = 0) {
  // A rounded drift has a thin melted lip, a full shoulder and a gently flattened cap.
  const profile = [[0, 1], [0.045, 0.99], [0.15, 0.96], [0.32, 0.88], [0.51, 0.77], [0.68, 0.62], [0.82, 0.44], [0.93, 0.25], [1, 0.018]];
  const V = [], N = [], U = [], I = [], sides = 20;
  profile.forEach(([yy, rr], j) => {
    for (let i = 0; i <= sides; i++) { const a = i / sides * Math.PI * 2, ripple = 1 + 0.024 * Math.sin(a * 5 + seed) * Math.sin(j / 6 * Math.PI);
      const px = x + Math.cos(a) * w / 2 * rr * ripple, pz = z + Math.sin(a) * d / 2 * rr * ripple;
      const drift = Math.sin(a * 3 + seed) * 0.011 * Math.sin(yy * Math.PI);
      // Drape the high mound's lower rim onto its two supporting drifts, including the rear.
      const support = seed === 2 ? Math.max(...[[-0.281335, -0.023375, 1.11267, 0.35, 0.93643], [0.38249, 0.0754, 0.91036, 0.25, 0.83238]].map(([sx, sz, sw, sh, sd]) => {
        const radius = ((px - sx) * 2 / sw) ** 2 + ((pz - sz) * 2 / sd) ** 2;
        return radius < 1 ? sh * Math.pow(1 - radius, 0.72) : 0;
      })) : floor;
      const dimples = seed === 1 ? [[0.28, 0.19], [0.46, 0.12]].reduce((sum, [dx, dz]) => sum + 0.018 * Math.exp(-((px - dx) ** 2 / 0.003 + (pz - dz) ** 2 / 0.006)), 0) : 0;
      V.push([px, floor + yy * h + drift - dimples * Math.sin(yy * Math.PI) - Math.max(0, floor - support) * (1 - yy) ** 2, pz]);
      const dr = j === 0 ? 0 : profile[j - 1][1] - rr;
      N.push(unit([Math.cos(a) / w, j ? dr / (yy - profile[j - 1][0]) / h * 0.5 : -1, Math.sin(a) / d])); U.push([i / sides, yy]);
    }
  });
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < sides; i++) { const k = j * (sides + 1) + i; I.push(k, k + sides + 2, k + 1, k, k + sides + 1, k + sides + 2); }
  const top = V.length; V.push([x, floor + h, z]); N.push([0, 1, 0]); U.push([0.5, 0.5]);
  for (let i = 0; i < sides; i++) I.push(top, (profile.length - 1) * (sides + 1) + i + 1, (profile.length - 1) * (sides + 1) + i);
  return mesh(mat, V, I, N, U);
}
async function snow(row, s) {
  const lib = materialSet(), { mat } = lib, [, , frost] = await atlases(); lib.textures.push(frost);
  const base = mat('Original warm ivory snow', s.snow, 0), fresh = mat('Snow cap highlights', s.snow.map(v => Math.min(1, v * 1.025)), 0), seam = mat('Compressed snow edge', s.snow.map(v => v * 0.91)), crystal = mat('Snow grains', s.snow.map(v => Math.min(1, v * 1.045)));
  s.mounds.forEach(([x, y, z, w, h, d], i) => mound(base, x, y, z, w, h, d, i));
  // Wind-rippled shoulders, icy lip, small packed snowballs, dimples, granular crystals and tiny snowflakes.
  for (let i = 0; i < 3; i++) {
    const [x, y, z, w, h, d] = s.mounds[i];
    for (let j = 0; j < 2; j++) {
      const yy = 0.12 + j * 0.16, radius = 0.967 - j * 0.09;
      const pts = Array.from({ length: 9 }, (_, k) => { const a = 0.20 + k / 8 * 1.95; return [x + Math.cos(a) * w / 2 * radius, y + h * yy, z + Math.sin(a) * d / 2 * radius]; });
      line(j ? fresh : seam, pts, j ? 0.007 : 0.004);
    }
  }
  for (const [x, y, z, r] of [[-0.54, 0.064, 0.37, 0.052], [-0.45, 0.05, 0.405, 0.037], [0.57, 0.047, 0.37, 0.042], [0.64, 0.034, 0.325, 0.031]]) ellipsoid(fresh, [x, y, z], [r * 2, r * 1.5, r * 2], { sides: 8, rings: 4, lobes: 0.04 });
  for (let i = 0; i < 24; i++) {
    const a = i * 2.399, r = 0.10 + (i % 5) * 0.028, x = -0.33 + Math.cos(a) * r, z = -0.03 + Math.sin(a) * r;
    ellipsoid(crystal, [x, 0.342 - r * 0.30, z], [0.012, 0.009, 0.012], { sides: 5, rings: 2, lobes: 0 });
  }
  fit(row); return { ...lib, bake: { strength: 0.18, far: 0.075 } };
}
const iceProfile = inverted => inverted ? [[0, 0.035], [0.06, 0.11], [0.28, 0.30], [0.58, 0.60], [0.9, 0.92], [1, 1]] : [[0, 0.96], [0.035, 1], [0.12, 0.90], [0.64, 0.445], [0.97, 0.16], [1, 0.1333333]];
function iceRadius(t, inverted) {
  const profile = iceProfile(inverted);
  for (let i = 1; i < profile.length; i++) if (t <= profile[i][0]) {
    const [a, r] = profile[i - 1], [b, s] = profile[i]; return r + (s - r) * (t - a) / (b - a);
  }
  return profile.at(-1)[1];
}
function iceForm(mat, c, h, rx, rz, inverted, seed = 0) {
  const profile = iceProfile(inverted);
  const V = [], N = [], U = [], I = [], corners = inverted ? 6 : 5, sides = corners * 2;
  const outline = i => {
    const vertex = Math.floor((i % sides) / 2), neighbor = vertex + (i % 2 ? 1 : -1), phase = inverted ? Math.PI / 2 : -Math.PI / 2;
    const angle = phase + vertex / corners * Math.PI * 2, next = phase + neighbor / corners * Math.PI * 2;
    return [Math.cos(angle) * 0.94 + Math.cos(next) * 0.06, Math.sin(angle) * 0.94 + Math.sin(next) * 0.06];
  };
  for (let j = 0; j < profile.length; j++) for (let i = 0; i <= sides; i++) {
    const [yy, rr] = profile[j], [ox, oz] = outline(i);
    const lean = inverted ? (1 - yy) * rx * 0.035 * Math.sin(seed) : 0;
    V.push([c[0] + ox * rx * rr + lean, c[1] + yy * h, c[2] + oz * rz * rr]); U.push([i / sides, yy]);
    const next = profile[Math.min(j + 1, profile.length - 1)], prev = profile[Math.max(0, j - 1)], slope = (prev[1] - next[1]) / ((next[0] - prev[0]) * h);
    N.push(unit([ox / rx, slope, oz / rz]));
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < sides; i++) { const k = j * (sides + 1) + i; I.push(k, k + sides + 2, k + 1, k, k + sides + 1, k + sides + 2); }
  for (const [j, sign] of [[0, -1], [profile.length - 1, 1]]) {
    const index = V.length; V.push([c[0], c[1] + profile[j][0] * h, c[2]]); N.push([0, sign, 0]); U.push([0.5, 0.5]);
    for (let i = 0; i < sides; i++) { const k = j * (sides + 1) + i; I.push(...(sign > 0 ? [index, k + 1, k] : [index, k, k + 1])); }
  }
  const flatV = [], flatN = [], flatU = [], flatI = [];
  for (let i = 0; i < I.length; i += 3) {
    const ids = I.slice(i, i + 3), face = unit(cross(sub(V[ids[1]], V[ids[0]]), sub(V[ids[2]], V[ids[0]])));
    for (const id of ids) { flatI.push(flatV.length); flatV.push(V[id]); flatU.push(U[id]); flatN.push(unit(add(times(face, 0.7), times(N[id], 0.3)))); }
  }
  return mesh(mat, flatV, flatI, flatN, flatU);
}
async function ice(row, s) {
  const lib = materialSet(), { mat } = lib, [, , frost] = await atlases(); lib.textures.push(frost);
  const base = mat('Original pale blue grey ice', s.ice, 0), ridge = mat('Ice ridge highlights', s.ice.map(v => Math.min(1, v * 1.07))), crevice = mat('Ice growth bands', s.ice.map(v => v * 0.92)), core = mat('Frosted ice cores', s.ice.map(v => Math.min(1, v * 1.035)), 0);
  if (s.icicles) {
    roundedBox(base, 0, 0.46, 0, 0.9, 0.1, 0.12, 0.018, { seg: 2, res: 0.25 });
    roundedBox(core, 0, 0.495, 0, 0.878, 0.03, 0.116, 0.012, { seg: 1, res: 0.3 });
    s.icicles.forEach(([x, bottom], i) => {
      iceForm(base, [x, bottom, 0], 0.42 - bottom, 0.07, 0.07, true, i + 1);
      for (let j = 0; j < 3; j++) {
        const t = 0.39 + j * 0.18, y = bottom + (0.42 - bottom) * t, r = iceRadius(t, true), z = 0.07 * r * 0.97 + 0.0007, dx = 0.0333 * r;
        line(j === 1 ? ridge : crevice, [[x - dx, y + 0.001, z - dx * 0.577], [x, y, z], [x + dx, y + 0.001, z - dx * 0.577]], 0.003);
      }
      const flute = (sign, side) => [0.16, 0.55, 0.92].map(t => {
        const r = iceRadius(t, true), dx = side * 0.023 * r, lean = (1 - t) * 0.07 * 0.035 * Math.sin(i + 1);
        return [x + dx + lean, bottom + (0.42 - bottom) * t, sign * (0.07 * r * 0.97 - Math.abs(dx) * 0.577 + 0.0008)];
      });
      line(ridge, flute(1, -1), 0.003);
      line(core, flute(-1, 1), 0.003);
    });
    line(core, Array.from({ length: 19 }, (_, i) => [-0.43 + i * 0.0475, 0.425 + Math.sin(i * 2.1) * 0.006, 0.0605]), 0.005);
    line(core, Array.from({ length: 16 }, (_, i) => [-0.42 + i * 0.056, 0.428 + Math.sin(i * 1.8) * 0.005, -0.0605]), 0.004);
    for (const [x, y, z] of [[-0.39, 0.474, 0.06], [-0.16, 0.456, 0.061], [0.07, 0.469, 0.061], [0.29, 0.452, 0.061]]) {
      line(ridge, [[x - 0.015, y + 0.007, z], [x, y, z], [x + 0.012, y + 0.003, z]], 0.0028);
    }
  } else {
    s.shards.forEach(([x, z, h], i) => {
      iceForm(base, [x, 0, z], h, 0.15, 0.15, false, i + 1);
      // Tapering frosted facet, short branching internal fracture and a softened snow-dusted foot.
      const frontZ = y => z + 0.15 * Math.cos(Math.PI / 5) * iceRadius(y / h, false) + 0.0008;
      const frontLine = (material, points, width) => line(material, points.map(([dx, y]) => [x + dx, y, frontZ(y)]), width);
      const backLine = (material, points, width) => line(material, points.map(([dx, y]) => [x + dx, y, z - 0.15 * iceRadius(y / h, false) + Math.abs(dx) * 0.72654 - 0.0007]), width);
      const V = [[x - 0.066, 0.07], [x - 0.034, h * 0.56], [x + 0.003, h * 0.88], [x - 0.008, h * 0.46], [x + 0.006, 0.06]].map(([px, y]) => [px, y, frontZ(y)]);
      mesh(core, V, [0, 4, 3, 0, 3, 1, 1, 3, 2], V.map(() => [0, 0.18, 0.98]));
      frontLine(ridge, [[-0.062, 0.08], [-0.036, h * 0.5], [-0.007, h * 0.87]], 0.004);
      frontLine(crevice, [[0.025, h * 0.27], [-0.002, h * 0.36], [0.018, h * 0.44]], 0.003);
      frontLine(crevice, [[-0.002, h * 0.36], [-0.032, h * 0.37]], 0.0025);
      backLine(core, [[0.065, 0.06], [0.047, h * 0.38], [0.021, h * 0.76]], 0.004);
      backLine(crevice, [[-0.029, h * 0.24], [-0.043, h * 0.29], [-0.022, h * 0.34]], 0.0027);
      for (let j = 0; j < 4; j++) ellipsoid(core, [x - 0.074 + j * 0.047, 0.018 + (j % 2) * 0.003, z + 0.112], [0.053, 0.025, 0.033], { sides: 6, rings: 3, lobes: 0 });
      for (let j = 0; j < 3; j++) { const y = 0.105 + j * h * 0.10; ellipsoid(ridge, [x + 0.026, y, frontZ(y) - 0.001], [0.009, 0.015, 0.008], { sides: 5, rings: 2, lobes: 0 }); }
    });
  }
  fit(row); return { ...lib, bake: { strength: 0.18, far: 0.05 } };
}
export default async function make(row) {
  const s = SOURCE[row.short];
  if (!s) throw new Error('Unexpected asset for prp103: ' + row.short);
  return s.crowns ? tree(row, s) : s.mounds ? snow(row, s) : ice(row, s);
}
