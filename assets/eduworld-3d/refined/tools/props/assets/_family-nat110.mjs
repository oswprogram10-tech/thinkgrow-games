// Cedars and Douglas-fir: closed, rounded needle cushions, never alpha cards.
// Work in a ten-unit botanical sketch, then fit the entire tree to its catalog box.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const unit = a => { const n = Math.hypot(...a) || 1; return a.map(v => v / n); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hash = text => { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n >>> 0; };
function random(n) {
  return () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

const SPECIES = [
  { key: 'cedrus-deodara', korean: '히말라야시다', levels: 7, branches: 5, base: 1.65, top: 8.65, power: 0.85, thickness: 0.43, width: 0.24, rise: -0.08, droop: -0.26, spiral: 0.43, phase: 0.22, needles: 3, shoot: 0.43, green: [0.70, 0.91, 0.73] },
  { key: 'cedrus-libani', korean: '레바논시다', levels: 5, branches: 5, base: 3.5, top: 8.85, power: 0.38, thickness: 0.42, width: 0.29, rise: 0.08, droop: -0.02, spiral: 0.69, phase: 1.31, needles: 4, shoot: 0.25, green: [0.50, 0.77, 0.47] },
  { key: 'cedrus-atlantica', korean: '아틀라스시다', levels: 7, branches: 5, base: 2.0, top: 8.75, power: 0.98, thickness: 0.47, width: 0.21, rise: 0.13, droop: 0.04, spiral: 0.79, phase: 2.12, needles: 4, shoot: 0.32, green: [0.60, 0.85, 0.94] },
  { key: 'cedrus-brevifolia', korean: '키프로스시다', levels: 5, branches: 5, base: 3.15, top: 8.85, power: 0.43, thickness: 0.54, width: 0.31, rise: 0.07, droop: -0.03, spiral: 0.53, phase: 0.94, needles: 3, shoot: 0.18, green: [0.69, 0.84, 0.53] },
  { key: 'pseudotsuga-menziesii', korean: '미송', levels: 8, branches: 4, base: 2.25, top: 9.1, power: 0.80, thickness: 0.48, width: 0.25, rise: 0.03, droop: -0.06, spiral: 0.97, phase: 2.73, needles: 2, shoot: 0.36, green: [0.48, 0.81, 0.55], fir: true },
];

function addMesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  // Keep every solid outward-facing, including the curved and drooping tips.
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3).map(v => v * 3);
    const face = cross([0, 1, 2].map(k => positions[b + k] - positions[a + k]), [0, 1, 2].map(k => positions[c + k] - positions[a + k]));
    if (face.reduce((n, v, k) => n + v * (normals[a + k] + normals[b + k] + normals[c + k]), 0) < 0) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part); return part;
}

// Smooth scalloped pads. The long axis points along the twig, and its tip may sag.
function pad(material, center, radii, angle = 0, { droop = 0, phase = 0, fir = false, rings = 5, segments = 8 } = {}) {
  const P = [], N = [], U = [], I = [], rows = [], [rx, ry, rz] = radii;
  const co = Math.cos(angle), si = Math.sin(angle);
  for (let j = 0; j <= rings; j++) {
    const lat = -Math.PI / 2 + Math.PI * j / rings, h = Math.sin(lat), r = Math.cos(lat);
    rows.push(P.length / 3);
    const count = j === 0 || j === rings ? 1 : segments + 1;
    for (let i = 0; i < count; i++) {
      const a = i / segments * TAU;
      const scallop = 1 + Math.sin(a * (fir ? 3 : 5) + phase) * 0.065 * r;
      const taper = fir ? 0.90 - h * 0.16 : 1;
      const x = Math.cos(a) * r * rx * scallop * taper, z = Math.sin(a) * r * rz * scallop * taper;
      const tip = 0.5 + 0.5 * x / rx, y = h * ry + droop * tip * tip;
      P.push(center[0] + co * x - si * z, center[1] + y, center[2] + si * x + co * z);
      const n = unit([Math.cos(a) * r / rx - droop * tip / rx * h / ry, h / ry, Math.sin(a) * r / rz]);
      N.push(co * n[0] - si * n[2], n[1], si * n[0] + co * n[2]);
      U.push(i / segments * 2 + phase / TAU, j / rings);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = rows[j] + i, b = rows[j + 1] + i;
    if (j === 0) I.push(rows[0], b, b + 1);
    else if (j === rings - 1) I.push(a, rows[j + 1], a + 1);
    else I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return addMesh(material, P, N, U, I);
}

// Tapered branches, root toes and the softly fluted trunk share the same cheap rings.
function tube(material, path, radii, segments = 6, flutes = 0) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const before = path[Math.max(0, j - 1)], after = path[Math.min(path.length - 1, j + 1)];
    const dir = unit(after.map((v, k) => v - before[k]));
    const side = unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, dir);
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * TAU, n = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a));
      const r = radii[j] * (1 + flutes * Math.cos(a * 5) * (1 - j / path.length));
      P.push(...path[j].map((v, k) => v + n[k] * r)); N.push(...unit(n.map((v, k) => v + dir[k] * 0.08)));
      U.push(i / segments, path[j][1] / 1.8 + j * 0.09);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  for (const end of [0, path.length - 1]) {
    const index = P.length / 3, n = unit(path[end].map((v, k) => v - path[end === 0 ? 1 : end - 1][k]));
    P.push(...path[end]); N.push(...n); U.push(0.5, 0.5);
    for (let i = 0; i < segments; i++) I.push(index, end * (segments + 1) + i, end * (segments + 1) + i + 1);
  }
  return addMesh(material, P, N, U, I);
}

// Eight-point, solid lenticular shoots give the silhouette real needle ends.
function shoot(material, from, to, width, flat = 0.65) {
  const dir = unit(to.map((v, k) => v - from[k]));
  const side = unit(cross(dir, Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, dir);
  const P = [...from], N = dir.map(v => -v), U = [0.5, 0], I = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, radial = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a) * flat);
    P.push(...from.map((v, k) => v + (to[k] - v) * 0.48 + radial[k] * width)); N.push(...unit(radial)); U.push(i / 6, 0.48);
  }
  P.push(...to); N.push(...dir); U.push(0.5, 1);
  for (let i = 0; i < 6; i++) { const a = 1 + i, b = 1 + (i + 1) % 6; I.push(0, b, a, a, b, 7); }
  return addMesh(material, P, N, U, I);
}

function stem(s, grown, rng) {
  const lean = (rng() - 0.5) * (grown ? 0.50 : 0.32);
  const center = y => [lean * Math.pow(y / 10, 1.3) + Math.sin(y * 0.4) * 0.05, y, Math.sin(y * 0.5 + s.phase) * 0.07];
  const heights = [0, 0.16, 0.45, 1.0, 2.2, 3.8, 5.5, 7.2, 8.6, 9.45];
  const girth = s.fir ? 0.24 : s.key === 'cedrus-libani' ? 0.31 : 0.26;
  const radii = [2.1, 1.6, 1.16, 1, 0.90, 0.73, 0.56, 0.36, 0.15, 0.025].map(v => v * girth);
  const path = heights.map(center); path[0][0] = 0; path[0][2] = 0;
  tube(0, path, radii, 10, 0.11);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU + s.phase, reach = girth * (2.7 + rng() * 0.8);
    pad(0, [Math.cos(a) * reach * 0.47, 0.105, Math.sin(a) * reach * 0.47], [reach * 0.57, 0.105, girth * 0.27], a, { rings: 4, segments: 6 });
  }
  return center;
}

function needleEnds(s, center, reach, a, rng) {
  for (let j = 0; j < s.needles; j++) {
    const fan = (j - (s.needles - 1) / 2) * (s.fir ? 0.37 : 0.46), direction = a + fan;
    const from = [center[0] + Math.cos(a) * reach * 0.57 - Math.sin(a) * fan * 0.13, center[1] + 0.06, center[2] + Math.sin(a) * reach * 0.57 + Math.cos(a) * fan * 0.13];
    const length = s.shoot * (0.85 + rng() * 0.35);
    const to = [from[0] + Math.cos(direction) * length, from[1] + (s.droop < -0.1 ? -0.23 : s.fir ? 0.04 : 0.13), from[2] + Math.sin(direction) * length];
    shoot(j % 3 === 0 ? 3 : 1, from, to, s.fir ? 0.072 : 0.042, s.fir ? 0.32 : 0.80);
  }
}

function crown(s, grown, center, rng) {
  const levels = s.levels + (grown ? 1 : 0), branches = [];
  for (let level = 0; level < levels; level++) {
    const t = level / (levels - 1), count = s.branches + (s.fir && level % 3 === 0 ? 1 : 0);
    const y = s.base + (s.top - s.base) * t;
    const radius = 3.05 * Math.pow(1 - t * 0.91, s.power) + 0.16;
    for (let i = 0; i < count; i++) {
      const a = i / count * TAU + s.phase + level * s.spiral + (rng() - 0.5) * 0.26 + (grown ? 0.21 : 0);
      const r = radius * (0.88 + rng() * 0.22), by = y + (rng() - 0.5) * 0.28, origin = center(by);
      const endY = by + s.rise * r;
      const end = [origin[0] + Math.cos(a) * r, endY, origin[2] + Math.sin(a) * r];
      const middle = [origin[0] + Math.cos(a) * r * 0.47, by + Math.max(0.08, s.rise * r) * 0.7, origin[2] + Math.sin(a) * r * 0.47];
      const branchRadius = (0.042 + (1 - t) * 0.065) * (s.fir ? 0.77 : 1);
      tube(0, [origin, middle, end], [branchRadius * 1.35, branchRadius * 0.65, 0.018], 5);
      const height = s.thickness * (0.73 + r * 0.18), length = r * 0.34 + 0.16, width = r * s.width + 0.14;
      const outer = [origin[0] + Math.cos(a) * r * 0.87, endY + height * 0.28, origin[2] + Math.sin(a) * r * 0.87];
      const mid = [origin[0] + Math.cos(a) * r * 0.48, middle[1] + height * 0.2, origin[2] + Math.sin(a) * r * 0.48];
      // A visible fork supports the needle fans; the thick base forms its collar.
      if ((i + level) % 3 === 1) {
        const forkAngle = a + (i % 2 ? -0.49 : 0.49), fork = [origin[0] + Math.cos(forkAngle) * r * 0.75, by + s.rise * r + 0.02, origin[2] + Math.sin(forkAngle) * r * 0.75];
        tube(0, [middle, fork], [branchRadius * 0.53, 0.011], 5);
      }
      const options = { droop: s.droop * (0.60 + r * 0.18), phase: rng() * TAU, fir: s.fir };
      pad((i + level) % 5 === 0 ? 2 : 1, mid, [r * 0.27 + 0.12, height * 0.85, width * 0.83], a + 0.10, options);
      pad((i + level) % 7 === 0 ? 3 : 1, outer, [length, height, width], a, options);
      needleEnds(s, outer, length, a, rng);
      branches.push({ a, origin, end, radius: r, y: endY, level });
    }
  }
  if (s.key === 'cedrus-libani') {
    // The Lebanese cedar has a spreading, almost level mature crown.
    for (let i = 0; i < 3; i++) {
      const a = s.phase + i / 3 * TAU, c = center(7.2), end = [Math.cos(a) * 0.97, 9.15 + i * 0.055, Math.sin(a) * 0.97];
      tube(0, [c, [end[0] * 0.7, 8.5, end[2] * 0.7], end], [0.09, 0.055, 0.018], 5);
      pad(1, end, [1.03, 0.49, 0.79], a, { phase: a });
    }
  } else if (s.key === 'cedrus-deodara') {
    // A curved, foliage-bearing leader, rather than a bare pole above the crown.
    const c = center(8.55), tip = [c[0] + 0.70, 9.49, c[2] + 0.12];
    tube(0, [c, [c[0] + 0.12, 9.94, c[2]], tip], [0.055, 0.026, 0.012], 5);
    pad(1, [c[0] + 0.18, 9.66, c[2]], [0.18, 0.38, 0.21], 0, { droop: -0.15, rings: 4 });
    shoot(3, [c[0] + 0.19, 9.84, c[2]], [tip[0] + 0.12, tip[1] - 0.09, tip[2]], 0.12);
    for (let i = 0; i < 3; i++) shoot(1, [tip[0] - 0.11, tip[1] + 0.10, tip[2]], [tip[0] + 0.18, tip[1] - 0.22 - i * 0.04, tip[2] + (i - 1) * 0.15], 0.042);
  } else {
    const c = center(9.48);
    pad(1, c, [s.fir ? 0.24 : 0.45, s.fir ? 0.56 : 0.46, s.fir ? 0.24 : 0.40], s.phase, { fir: s.fir, rings: 6 });
    if (!s.fir) for (let i = 0; i < 3; i++) {
      const a = s.phase + i * TAU / 3;
      shoot(3, [c[0], 9.72, c[2]], [c[0] + Math.cos(a) * 0.25, 9.96, c[2] + Math.sin(a) * 0.25], 0.046);
    }
  }
  return branches;
}

function cones(s, branches, rng) {
  const count = s.fir ? 4 : 2;
  for (let i = 0; i < count; i++) {
    const level = s.fir ? [1, 3, 5, 7][i] : 1 + i * 2;
    const candidates = branches.filter(b => b.level === Math.min(level, s.levels - (s.fir ? 1 : 2)));
    const b = candidates.reduce((best, x) => Math.sin(x.a) > Math.sin(best.a) ? x : best, candidates[0]);
    const r = b.radius * (s.fir ? 0.86 : 0.61 + rng() * 0.13), x = b.origin[0] + Math.cos(b.a) * r, z = b.origin[2] + Math.sin(b.a) * r;
    const length = s.fir ? 0.95 : s.key === 'cedrus-brevifolia' ? 0.30 : 0.38;
    const padHeight = s.thickness * (0.73 + b.radius * 0.18);
    const cy = b.y + (s.fir ? -padHeight * 0.90 - length * 0.60 : 0.51);
    tube(0, [[x, b.y, z], [x, cy, z]], [0.022, 0.018], 5);
    pad(4, [x, cy, z], [length * (s.fir ? 0.34 : 0.40), length * 0.63, length * (s.fir ? 0.34 : 0.40)], 0, { rings: 6, segments: 8 });
    if (s.fir) {
      // Douglas-fir's distinctive three-fingered bracts protrude between scales.
      for (let row = 0; row < 2; row++) for (let j = 0; j < 3; j++) {
        const a = j * TAU / 3 + row * 0.55, y = cy + length * (0.23 - row * 0.24);
        const from = [x + Math.cos(a) * length * 0.22, y, z + Math.sin(a) * length * 0.22];
        for (let finger = -1; finger <= 1; finger++) {
          const angle = a + finger * 0.30, out = length * (finger === 0 ? 0.32 : 0.23);
          shoot(5, from, [from[0] + Math.cos(angle) * out, y - length * 0.23, from[2] + Math.sin(angle) * out], 0.025, 0.35);
        }
      }
    }
  }
}

let sharedSurfaces;
async function surfaces() {
  sharedSurfaces ??= (async () => {
    const bark = await texture(128, (u, v) => {
      const warp = 0.022 * Math.sin(v * TAU * 2) + (noise(u, v, 4, 110) - 0.5) * 0.055;
      const groove = Math.pow(0.5 + Math.sin((u + warp) * TAU * 13) * 0.5, 13);
      const knot = Math.exp(-Math.pow((Math.hypot((u - 0.32) * 2, (v - 0.57) * 0.8) - 0.12) * 58, 2));
      return mul(mix(WOODS.walnut.base, WOODS.oak.base, 0.25), 1.08 - groove * 0.25 - knot * 0.15 + (noise(u, v, 48, 111) - 0.5) * 0.06);
    });
    const cedar = await texture(128, (u, v) => {
      const x = (u * 4 % 1) - 0.5, y = (v * 4 % 1) - 0.5, r = Math.hypot(x, y);
      const needles = Math.pow(0.5 + Math.cos(Math.atan2(y, x) * 9 + 0.4) * 0.5, 15) * Math.exp(-r * 2.4);
      const heart = Math.exp(-r * r * 150), mottling = (noise(u, v, 9, 112) - 0.5) * 0.08;
      return mul(PALETTE.sage, 0.99 + mottling + needles * 0.14 - heart * 0.12);
    });
    const fir = await texture(128, (u, v) => {
      const x = u * 3 % 1, rib = Math.exp(-Math.pow((x - 0.5) * 60, 2));
      const needles = Math.pow(Math.max(0, Math.cos((v * 12 + Math.abs(x - 0.5) * 4) * TAU)), 13);
      return mul(PALETTE.sage, 1.0 + (noise(u, v, 8, 113) - 0.5) * 0.07 - rib * 0.13 + needles * 0.11);
    });
    const cone = await texture(128, (u, v) => {
      const row = Math.floor(v * 9), x = (u * 8 + row % 2 * 0.5) % 1, y = v * 9 % 1;
      const seam = Math.exp(-Math.pow((y - 0.21 - Math.abs(x - 0.5) * 0.70) * 27, 2));
      return mul(mix(PALETTE.brass, WOODS.walnut.base, 0.30), 1.06 - seam * 0.25 - y * 0.08);
    });
    return { bark, cedar, fir, cone };
  })();
  return sharedSurfaces;
}

function fit(row, parts) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = unit([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k]; p.normals[i + k] = n[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]); p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
    }
  }
}

export default async function make(row) {
  const s = SPECIES.find(s => row.short.includes(s.key) || row.name.includes(s.korean));
  if (!s) throw Error(`Unknown nat110 species: ${row.name}`);
  const grown = /성장|확장/.test(row.name) || /-002-v1$/.test(row.short);
  const rng = random(hash(s.key) ^ hash(row.short) ^ (grown ? 0x110202 : 0x110101)), start = allParts().length;
  const center = stem(s, grown, rng), branches = crown(s, grown, center, rng);
  cones(s, branches, rng);
  const parts = allParts().slice(start), points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`nat110 point budget: ${points} for ${row.short}`);
  fit(row, parts);
  const maps = await surfaces();
  const green = s.green;
  return {
    materials: [
      { name: `${s.key} · warm furrowed bark`, texture: 0 },
      { name: `${s.key} · ${s.fir ? 'flat needle fans' : 'radial needle rosettes'}`, texture: 1, color: [...green, 1] },
      { name: `${s.key} · shaded older needles`, texture: 1, color: [...mul(green, 0.86), 1] },
      { name: `${s.key} · fresh terminal needles`, texture: 1, color: [...mul(green, [1.04, 1.08, 0.88]), 1] },
      { name: `${s.key} · overlapping cone scales`, texture: 2 },
      { name: 'Douglas-fir · three-fingered bracts', color: [...mix(PALETTE.brass, WOODS.oak.base, 0.5).map(v => v / 255), 1] },
    ],
    textures: [maps.bark, s.fir ? maps.fir : maps.cedar, maps.cone],
  };
}
