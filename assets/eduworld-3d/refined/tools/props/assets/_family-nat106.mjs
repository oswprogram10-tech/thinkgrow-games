// Giant and wetland conifers: one deterministic, low-poly family for five species.
// Closed foliage cushions, rounded root flares, textured bark and opaque needle detail.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const tint = (a, factors) => a.map((v, k) => v * factors[k]);
const normalize = a => { const length = Math.hypot(...a) || 1; return a.map(v => v / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hash = text => { let s = 2166136261; for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619); return s >>> 0; };
function random(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const SPECIES = [
  { key: 'metasequoia-glyptostroboides', label: '메타세쿼이아', kind: 'feather', green: [0.64, 0.85, 0.45], bark: [1.00, 0.89, 0.79], trunk: 0.27, flare: 0.57, base: 0.18, levels: 7, rise: 0.15, flat: 0.27, width: 0.30, phase: 0.12 },
  { key: 'taxodium-distichum', label: '낙우송', kind: 'droop', green: [0.68, 0.79, 0.39], bark: [0.93, 0.88, 0.76], trunk: 0.36, flare: 0.88, base: 0.16, levels: 7, rise: -0.10, flat: 0.37, width: 0.36, phase: 0.79 },
  { key: 'taxodium-ascendens', label: '못낙우송', kind: 'upright', green: [0.54, 0.77, 0.38], bark: [0.95, 0.91, 0.75], trunk: 0.25, flare: 0.61, base: 0.17, levels: 7, rise: 0.33, flat: 0.23, width: 0.24, phase: 1.41 },
  { key: 'sequoia-sempervirens', label: '세쿼이아', kind: 'flat', green: [0.44, 0.70, 0.47], bark: [1.00, 0.77, 0.65], trunk: 0.39, flare: 0.68, base: 0.22, levels: 8, rise: 0.12, flat: 0.32, width: 0.34, phase: 2.24 },
  { key: 'sequoiadendron-giganteum', label: '자이언트세쿼이아', kind: 'scale', green: [0.51, 0.74, 0.42], bark: [1.00, 0.79, 0.65], trunk: 0.70, flare: 1.13, base: 0.21, levels: 8, rise: 0.23, flat: 0.43, width: 0.37, phase: 2.82 },
];

function addMesh(material, positions, normals, uvs, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]); }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// Short rings with smooth analytical normals, rather than faceted icosphere blobs.
function cushion(material, center, radii, angle = 0, bend = 0, pointed = false, phase = 0, segments = 8) {
  const P = [], N = [], U = [], I = [], rows = [], rings = 5, [rx, ry, rz] = radii;
  const co = Math.cos(angle), si = Math.sin(angle);
  for (let j = 0; j <= rings; j++) {
    const lat = -Math.PI / 2 + Math.PI * j / rings, cy = Math.sin(lat), ring = Math.cos(lat);
    const taper = pointed ? 0.82 - cy * 0.22 : 1;
    const pole = j === 0 || j === rings, count = pole ? 1 : segments + 1;
    rows.push(P.length / 3);
    for (let i = 0; i < count; i++) {
      const a = i / segments * TAU, ripple = 1 + 0.055 * Math.sin(a * 3 + phase) * ring;
      const x = Math.cos(a) * ring * rx * taper * ripple, z = Math.sin(a) * ring * rz * taper * ripple;
      const y = cy * ry + x * bend;
      P.push(center[0] + co * x - si * z, center[1] + y, center[2] + si * x + co * z);
      const n = normalize([Math.cos(a) * ring / rx, cy / ry, Math.sin(a) * ring / rz]);
      N.push(co * n[0] - si * n[2], n[1], si * n[0] + co * n[2]);
      U.push(i / segments * 2, j / rings);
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

// A solid, softly pointed needle spray, with eight vertices and no alpha cards.
function needle(material, from, to, width, flat = 0.42) {
  const direction = normalize(to.map((v, k) => v - from[k]));
  const side = normalize(cross(direction, Math.abs(direction[1]) > 0.85 ? [1, 0, 0] : [0, 1, 0]));
  const up = cross(direction, side), P = [...from], N = direction.map(v => -v), U = [0.5, 0], I = [];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * TAU, n = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a) * flat);
    for (let k = 0; k < 3; k++) P.push(from[k] + (to[k] - from[k]) * 0.43 + n[k] * width);
    N.push(...normalize(n)); U.push(i / 6, 0.43);
  }
  P.push(...to); N.push(...direction); U.push(0.5, 1);
  for (let i = 0; i < 6; i++) {
    const a = 1 + i, b = 1 + (i + 1) % 6;
    I.push(0, b, a, a, b, 7);
  }
  return addMesh(material, P, N, U, I);
}

function terminalSprays(s, a, r, by, rise, rng) {
  const count = s.kind === 'upright' ? 5 : s.kind === 'scale' ? 3 : 4;
  for (let j = 0; j < count; j++) {
    const side = (j - (count - 1) / 2) * (s.kind === 'upright' ? 0.13 : 0.16);
    const cr = r * (s.kind === 'upright' ? 0.89 : 1.02) + 0.02;
    const from = [Math.cos(a) * cr - Math.sin(a) * side, by + rise * 0.90 + 0.07, Math.sin(a) * cr + Math.cos(a) * side];
    const spread = a + side * 1.7;
    let to, width, flat;
    if (s.kind === 'upright') {
      const length = 0.42 + rng() * 0.31;
      to = [from[0] + Math.cos(a) * 0.07, from[1] + length, from[2] + Math.sin(a) * 0.07];
      width = 0.082; flat = 0.86;
    } else if (s.kind === 'droop') {
      const length = 0.30 + rng() * 0.19;
      to = [from[0] + Math.cos(spread) * length, from[1] - 0.24 - rng() * 0.13, from[2] + Math.sin(spread) * length];
      width = 0.09; flat = 0.44;
    } else {
      const length = (s.kind === 'scale' ? 0.26 : 0.40) + rng() * 0.12;
      to = [from[0] + Math.cos(spread) * length, from[1] + (s.kind === 'scale' ? 0.31 : 0.08), from[2] + Math.sin(spread) * length];
      width = s.kind === 'scale' ? 0.10 : 0.085; flat = s.kind === 'scale' ? 0.85 : 0.28;
    }
    needle(j % 3 === 0 ? 2 : 1, from, to, width, flat);
  }
}

// A closed tapered branch with softly blended ring normals, six sides at this scale.
function branch(material, from, to, radius, tipRadius = radius * 0.24, segments = 6) {
  const direction = normalize(to.map((v, k) => v - from[k]));
  const side = normalize(cross(direction, Math.abs(direction[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const up = cross(side, direction), length = Math.hypot(...to.map((v, k) => v - from[k]));
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < 3; j++) {
    const t = j / 2, r = radius * (1 - t) + tipRadius * t;
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * TAU, n = side.map((v, k) => v * Math.cos(a) + up[k] * Math.sin(a));
      const normal = normalize(n.map((v, k) => v + direction[k] * (radius - tipRadius) / length));
      for (let k = 0; k < 3; k++) P.push(from[k] + (to[k] - from[k]) * t + n[k] * r);
      N.push(...normal); U.push(i / segments, t * length / 1.8);
    }
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  // Both ends are hidden inside roots, trunk or solid foliage; no visible open ends.
  return addMesh(material, P, N, U, I);
}

function trunk(s, rng) {
  const P = [], N = [], U = [], I = [], segments = 12;
  const heights = [0, 0.20, 0.62, 1.25, 3.15, 5.5, 7.5, 9.15, 9.92];
  const radii = [s.flare, s.trunk * 1.45, s.trunk * 1.09, s.trunk, s.trunk * 0.82, s.trunk * 0.60, s.trunk * 0.35, s.trunk * 0.11, 0.012];
  const lean = (rng() - 0.5) * 0.20;
  const center = y => [lean * Math.sin(y / 10 * Math.PI * 0.75), y, Math.sin(y * 0.45 + s.phase) * 0.035];
  for (let j = 0; j < heights.length; j++) {
    const y = heights[j], c = center(y);
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * TAU, flute = 1 + 0.13 * Math.cos(a * 6 + s.phase) * (1 - y / 12), r = radii[j] * flute;
      P.push(c[0] + Math.cos(a) * r, y, c[2] + Math.sin(a) * r);
      N.push(...normalize([Math.cos(a), 0.07, Math.sin(a)])); U.push(i / segments * 3, y / 2.5);
    }
  }
  for (let j = 0; j < heights.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    I.push(a, b, a + 1, a + 1, b, b + 1);
  }
  addMesh(0, P, N, U, I);
  // Rounded buttress toes radiate from the flare and meet the ground naturally.
  const count = s.kind === 'scale' ? 8 : s.kind === 'droop' ? 7 : 6;
  for (let i = 0; i < count; i++) {
    const a = i / count * TAU + s.phase, reach = s.flare * (1.10 + rng() * 0.35);
    cushion(0, [Math.cos(a) * reach * 0.53, 0.14, Math.sin(a) * reach * 0.53], [reach * 0.65, 0.14, s.trunk * 0.30], a, 0.08, false, a, 6);
  }
  return center;
}

async function surfaces() {
  const feather = await texture(128, (u, v) => {
    const vein = Math.exp(-Math.pow(Math.sin(u * Math.PI * 4) * 22, 2));
    const needles = Math.pow(Math.max(0, Math.cos((v * 19 + Math.abs(Math.sin(u * Math.PI * 4)) * 1.8) * TAU)), 12);
    const k = 0.97 + 0.055 * noise(u, v, 8, 106) - 0.065 * vein + 0.060 * needles;
    return PALETTE.sage.map(c => c * k);
  });
  const scale = await texture(128, (u, v) => {
    const row = Math.floor(v * 15), x = (u * 12 + (row % 2) * 0.5) % 1, y = (v * 15) % 1;
    const seam = Math.exp(-Math.pow((y - 0.20 - Math.abs(x - 0.5) * 0.75) * 22, 2));
    return PALETTE.sage.map(c => c * (1 + (noise(u, v, 8, 107) - 0.5) * 0.055 - seam * 0.06));
  });
  const bark = await texture(128, (u, v) => {
    const warp = 0.035 * Math.sin(v * TAU * 2) + 0.02 * Math.sin(v * TAU * 5 + u * TAU);
    const groove = Math.pow(0.5 + Math.sin((u + warp) * TAU * 14) * 0.5, 12);
    const fine = noise(u, v, 32, 108), k = 1.04 - 0.20 * groove + (fine - 0.5) * 0.08;
    return mix(WOODS.walnut.base, PALETTE.clay, 0.65).map(c => c * k);
  });
  const cones = await texture(128, (u, v) => {
    const row = Math.floor(v * 7), x = (u * 7 + (row % 2) / 2) % 1, y = v * 7 % 1;
    const edge = Math.abs(y - 0.25 - Math.abs(x - 0.5) * 0.6) < 0.06;
    return mix(PALETTE.brass, WOODS.walnut.base, 0.40).map(c => c * (edge ? 0.77 : 1));
  });
  return [bark, feather, scale, cones];
}

function fitToCatalog(row, parts) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]); }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      const normal = normalize([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
        p.normals[i + k] = normal[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]); p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
    }
  }
}

export default async function make(row) {
  const s = SPECIES.find(species => row.short.includes(species.key) || row.name.startsWith(species.label));
  if (!s) throw new Error(`Unknown nat106 species: ${row.short}`);
  const grown = row.name.includes('확장') || row.short.includes('-002-');
  const rng = random(hash(s.key) ^ hash(grown ? 'expanded-crown' : 'basic-crown'));
  const firstPart = allParts().length, center = trunk(s, rng);
  const levels = s.levels + (grown ? 1 : 0), bottom = s.base * 10;
  for (let level = 0; level < levels; level++) {
    const t = level / (levels - 1), y = bottom + (8.90 - bottom) * t;
    const radius = s.kind === 'flat'
      ? 2.58 * (t < 0.48 ? 0.89 + Math.sin(t / 0.48 * Math.PI) * 0.09 : Math.pow(1 - (t - 0.48) * 1.78, 0.84))
      : 2.62 * Math.pow(1 - t * 0.93, 0.80) * (0.92 + Math.sin(t * Math.PI) * 0.14);
    const arms = grown && level < 2 ? 5 : 4;
    const phase = s.phase + level * (s.kind === 'feather' ? 0.75 : 0.57) + (rng() - 0.5) * 0.35;
    for (let arm = 0; arm < arms; arm++) {
      const a = phase + arm * TAU / arms + (rng() - 0.5) * 0.19;
      const r = radius * (0.90 + rng() * 0.20), by = y + (rng() - 0.5) * 0.22;
      const c = center(by), rise = s.rise * r;
      const end = [Math.cos(a) * r, by + rise, Math.sin(a) * r];
      branch(0, c, end, (0.065 + (1 - t) * 0.035) * (s.kind === 'scale' ? 1.30 : 1), 0.018);
      for (let lobe = 0; lobe < 2; lobe++) {
        const f = lobe ? 0.89 : 0.53, cr = r * f, ry = (s.flat + r * 0.055) * (lobe ? 0.82 : 1);
        const p = [Math.cos(a) * cr, by + rise * f + ry * 0.12, Math.sin(a) * cr];
        const rx = s.kind === 'upright' ? 0.17 + r * 0.23 : 0.16 + r * (lobe ? 0.28 : 0.30);
        const rz = 0.13 + r * s.width * (lobe ? 0.83 : 1);
        cushion(lobe && (arm + level) % 3 === 0 ? 2 : 1, p, [rx, ry, rz], a, s.kind === 'droop' ? -0.16 : 0.10, false, rng() * TAU);
      }
      terminalSprays(s, a, r, by, rise, rng);
      // A restrained scattering of textured woody seed cones close to branch tips.
      if ((arm + 2 * level) % 11 === 0 && level < levels - 2) {
        const f = 0.67, p = [Math.cos(a) * r * f, by + rise * f - 0.27, Math.sin(a) * r * f];
        cushion(3, p, s.kind === 'scale' ? [0.10, 0.17, 0.10] : [0.105, 0.11, 0.105], a, 0, false, a, 6);
      }
    }
  }
  // The leader stays leafy right to the top, preserving the pointed conifer habit.
  for (let i = 0; i < 3; i++) {
    const a = s.phase + i * TAU / 3, y = 9.24 + i * 0.14;
    cushion(i === 2 ? 2 : 1, [Math.cos(a) * 0.10, y, Math.sin(a) * 0.10], [0.25 - i * 0.04, 0.43 - i * 0.035, 0.22 - i * 0.03], a, 0.25, true, a);
  }
  for (let i = 0; i < 7; i++) {
    const a = s.phase + i * 2.40, r = i === 6 ? 0 : 0.18;
    needle(2, [0, 9.42, 0], [Math.cos(a) * r, 9.80 + (i === 6 ? 0.30 : rng() * 0.16), Math.sin(a) * r], 0.045, 0.65);
  }
  if (s.kind === 'droop') {
    // Low rounded pneumatophores are part of the original bald-cypress form.
    for (let i = 0; i < 3; i++) {
      const a = 1.10 + i * 2.20, r = 1.58 + rng() * 0.26;
      branch(0, [Math.cos(a) * 0.65, 0.14, Math.sin(a) * 0.65], [Math.cos(a) * r, 0.08, Math.sin(a) * r], 0.09, 0.04);
      cushion(0, [Math.cos(a) * r, 0.30, Math.sin(a) * r], [0.105, 0.30, 0.105], a, 0, true, a, 6);
    }
  }
  fitToCatalog(row, allParts().slice(firstPart));
  return {
    materials: [
      { name: `${s.key}: warm furrowed bark`, texture: 0, color: [...s.bark, 1] },
      { name: `${s.key}: ${s.kind} green foliage`, texture: s.kind === 'scale' || s.kind === 'upright' ? 2 : 1, color: [...s.green, 1] },
      { name: `${s.key}: fresh needle tips`, texture: s.kind === 'scale' || s.kind === 'upright' ? 2 : 1, color: [...s.green.map((v, k) => Math.min(1, v * (k === 1 ? 1.04 : 1.05))), 1] },
      { name: `${s.key}: woody seed cones`, texture: 3 },
    ],
    textures: await surfaces(),
    bake: { rays: 32, far: Math.min(0.58, row.h * 0.055), strength: 0.30 },
  };
}
