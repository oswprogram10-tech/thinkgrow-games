// Five overseas oaks, each with an ordinary, mature, and split-trunk form.
// Geometry is opaque, smooth shaded, species seeded, and fitted to the catalog.
import { allParts, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, WOODS } from '../../style.mjs';

const TAU = Math.PI * 2;
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const mul = (a, b) => a.map((v, k) => v * (Array.isArray(b) ? b[k] : b));
const add = (a, b) => a.map((v, k) => v + b[k]);
const sub = (a, b) => a.map((v, k) => v - b[k]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
function random(seed) {
  let n = 2166136261;
  for (const ch of seed) n = Math.imul(n ^ ch.charCodeAt(0), 16777619);
  return () => {
    n += 0x6d2b79f5;
    let t = Math.imul(n ^ (n >>> 15), n | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SPECIES = {
  alba: { name: 'White oak', tint: [1.00, 1.00, 0.96], leaf: 'round', thick: 0.033, layers: [7, 5, 3], depth: 0.83, seed: 'white-oak-old-limbs' },
  rubra: { name: 'Red oak', tint: [0.53, 0.78, 0.58], leaf: 'point', thick: 0.032, layers: [6, 6, 3], depth: 1.04, seed: 'red-oak-rising-forks' },
  palustris: { name: 'Pin oak', tint: [0.60, 0.89, 0.57], leaf: 'pin', thick: 0.028, layers: [7, 5, 3], depth: 0.95, seed: 'pin-oak-drooping-tiers' },
  coccinea: { name: 'Scarlet oak', tint: [0.93, 0.96, 0.48], leaf: 'scarlet', thick: 0.030, layers: [6, 5, 4], depth: 0.81, seed: 'scarlet-oak-swept-boughs' },
  suber: { name: 'Cork oak', tint: [0.36, 0.64, 0.98], leaf: 'oval', thick: 0.049, layers: [8, 5, 2], depth: 0.69, seed: 'cork-oak-crooked-umbrella' },
};

function bounds(part) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  part.box = { min, max };
  return part;
}
function mesh(material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  allParts().push(part);
  return part;
}

// Small indexed ellipsoids replace the original hard, stacked polygon barrels.
function puff(material, center, radii, seed = 0, segments = 12, rings = 7, ruffle = 0.035) {
  const p = mesh(material);
  for (let j = 0; j <= rings; j++) {
    const v = j / rings, phi = Math.PI * v;
    for (let i = 0; i <= segments; i++) {
      const u = i / segments, a = TAU * u;
      const n = [Math.sin(phi) * Math.cos(a), Math.cos(phi), Math.sin(phi) * Math.sin(a)];
      const undulate = 1 + ruffle * Math.sin(a * 3 + seed) * Math.sin(phi) ** 2 + ruffle * 0.45 * Math.sin(phi * 4 + seed);
      p.positions.push(...center.map((c, k) => c + n[k] * radii[k] * undulate));
      p.normals.push(...norm(n.map((x, k) => x / radii[k])));
      p.uvs.push(u, v);
    }
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  return bounds(p);
}

// A continuous tapered bark tube: no cylinder joints or conspicuous cut ends.
function limb(material, points, radii, segments = 8, cork = false) {
  const p = mesh(material);
  for (let j = 0; j < points.length; j++) {
    const tangent = norm(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const side = norm(cross(Math.abs(tangent[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], tangent));
    const front = norm(cross(tangent, side));
    for (let i = 0; i <= segments; i++) {
      const a = i / segments * TAU;
      const n = add(mul(side, Math.cos(a)), mul(front, Math.sin(a)));
      const r = radii[j] * (1 + (cork ? 0.13 : 0.045) * Math.cos(a * 5 + j * 0.4));
      p.positions.push(...add(points[j], mul(n, r)));
      p.normals.push(...n);
      p.uvs.push(i / segments * (cork ? 2 : 1), j / (points.length - 1) * 2.5);
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < segments; i++) {
    const a = j * (segments + 1) + i, b = a + segments + 1;
    p.indices.push(a, a + 1, b, a + 1, b + 1, b);
  }
  // Bottom and tip fan caps use the existing end ring.
  for (let i = 1; i < segments - 1; i++) {
    p.indices.push(0, i + 1, i);
    const top = (points.length - 1) * (segments + 1);
    p.indices.push(top, top + i, top + i + 1);
  }
  return bounds(p);
}

// Real closed leaf silhouettes, with a gently folded midrib and veined texture.
// Pointed leaves use 36 vertices; white oak adds rounded lobe shoulders.
function leaf(material, center, length, width, yaw, tilt, kind, phase) {
  const p = mesh(material), edge = [];
  const round = kind === 'round', oval = kind === 'oval';
  const widths = oval ? [0.13, 0.61, 0.83, 0.98, 1, 0.97, 0.79, 0.48, 0.0]
    : round ? [0.12, 0.65, 0.37, 1.0, 0.48, 0.94, 0.40, 0.67, 0]
      : kind === 'pin' ? [0.08, 0.72, 0.20, 1, 0.25, 0.84, 0.17, 0.58, 0]
        : kind === 'scarlet' ? [0.1, 0.82, 0.21, 1, 0.24, 0.9, 0.29, 0.72, 0]
          : [0.1, 0.70, 0.4, 1, 0.38, 0.95, 0.35, 0.64, 0];
  const outline = [];
  for (let i = 0; i < (round ? 17 : 9); i++) {
    const t = i / (round ? 16 : 8), f = t * 8, k = Math.min(7, Math.floor(f)), q = f - k;
    if (!round) outline.push([widths[i], t]);
    else {
      const p0 = widths[Math.max(0, k - 1)], p1 = widths[k], p2 = widths[k + 1], p3 = widths[Math.min(8, k + 2)];
      const w = 0.5 * (2 * p1 + (-p0 + p2) * q + (2 * p0 - 5 * p1 + 4 * p2 - p3) * q * q + (-p0 + 3 * p1 - 3 * p2 + p3) * q * q * q);
      outline.push([Math.max(0, w), t]);
    }
  }
  for (const [w, t] of outline) edge.push([-w, t]);
  for (let i = outline.length - 2; i >= 0; i--) edge.push([outline[i][0], outline[i][1]]);
  function place(x, t, back = 0) {
    const yy = Math.sin(t * Math.PI) * length * 0.09 - Math.abs(x) * width * 0.09 + back;
    const xx = x * width * 0.5, zz = (t - 0.40) * length;
    const y = yy * Math.cos(tilt) - zz * Math.sin(tilt), z = yy * Math.sin(tilt) + zz * Math.cos(tilt);
    return add(center, [xx * Math.cos(yaw) + z * Math.sin(yaw), y, -xx * Math.sin(yaw) + z * Math.cos(yaw)]);
  }
  for (let side = 0; side < 2; side++) {
    const start = p.positions.length / 3, n = [Math.sin(yaw) * Math.sin(tilt), Math.cos(tilt), Math.cos(yaw) * Math.sin(tilt)];
    const addVertex = (x, t) => {
      p.positions.push(...place(x, t, side ? -0.0007 : 0));
      p.normals.push(...mul(n, side ? -1 : 1));
      p.uvs.push(0.5 + x * 0.45, 1 - t);
    };
    addVertex(0, 0.46);
    for (const [x, t] of edge) addVertex(x * (1 + Math.sin(t * 8 + phase) * 0.035), t);
    for (let i = 0; i < edge.length; i++) {
      const a = start + 1 + i, b = start + 1 + (i + 1) % edge.length;
      p.indices.push(...(side ? [start, b, a] : [start, a, b]));
    }
  }
  return bounds(p);
}

// These three small RGB textures are reused unchanged by all fifteen models.
async function textures() {
  const foliage = mul(PALETTE.sage, [0.69, 0.83, 0.53]);
  const barkBase = mix(WOODS.oak.base, WOODS.walnut.base, 0.53);
  const crown = await texture(256, (u, v) => {
    const fine = fbm(u, v, 12, 85, 3), broad = fbm(u, v, 5, 184, 2);
    const row = Math.floor(v * 7), x = (u * 10 + (row % 2) * 0.5) % 1, t = (v * 7) % 1;
    const axis = x - 0.5 + (t - 0.5) * (row % 2 ? 0.30 : -0.30);
    const width = Math.sin(Math.PI * t) * (0.28 + 0.055 * Math.cos(t * Math.PI * 6));
    const inside = Math.abs(axis) < width;
    const midrib = Math.abs(axis) < 0.008 && t > 0.13 && t < 0.9;
    const leafMark = inside ? 0.035 + (1 - t) * 0.035 : -0.024;
    return mul(foliage, 0.965 + broad * 0.03 + fine * 0.025 + leafMark + (midrib ? 0.025 : 0));
  }, { quality: 88 });
  const bark = await texture(128, (u, v) => {
    const warp = Math.sin(v * TAU * 2) * 0.035 + fbm(u, v, 5, 34, 2) * 0.09;
    const groove = Math.abs(Math.sin((u + warp) * Math.PI * 12));
    const crossCrack = Math.abs(Math.sin(v * Math.PI * 13 + Math.floor(u * 12) * 1.7));
    const k = 0.90 + fbm(u, v, 8, 93, 2) * 0.16 - (groove < 0.12 ? 0.14 : 0) - (crossCrack < 0.06 && groove < 0.6 ? 0.08 : 0);
    return mul(barkBase, k);
  }, { quality: 88 });
  const veins = await texture(128, (u, v) => {
    const x = Math.abs(u - 0.5), t = 1 - v;
    const branch = Math.abs(((t - x * 0.53) * 4.5 + 0.08) % 1 - 0.5);
    const midrib = x < 0.011, vein = branch < 0.021 && x < 0.44;
    const c = mul(foliage, 1.035 + (fbm(u, v, 7, 58, 2) - 0.5) * 0.08);
    return midrib || vein ? mix(c, PALETTE.butter, midrib ? 0.26 : 0.15) : c;
  }, { quality: 90 });
  return [crown, bark, veins];
}

function fit(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const n = norm([0, 1, 2].map(k => p.normals[i + k] / scale[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k];
    }
    bounds(p);
  }
}

export default async function make(row) {
  const key = Object.keys(SPECIES).find(k => row.short.includes(`quercus-${k}-`));
  if (!key) throw new Error(`Unknown nat085 oak: ${row.short}`);
  const s = SPECIES[key], form = row.name.includes('갈라진') ? 2 : row.name.includes('넓어진') ? 1 : 0;
  const rng = random(`${s.seed}/${form}`), speciesRng = random(s.seed);
  const cork = key === 'suber', pin = key === 'palustris';
  const BARK = 0, CROWN = 1, SUN = 2, SHADE = 3, LEAF = 4, BUD = 5, NUT = 6, CAP = 7;
  const materials = [
    { name: `${s.name} / fissured matte bark`, texture: 1, color: cork ? [0.82, 0.80, 0.76, 1] : [1, 0.96, 0.91, 1] },
    { name: `${s.name} / green crown`, texture: 0, color: [...s.tint, 1] },
    { name: `${s.name} / sunlit green`, texture: 0, color: [...mul(s.tint, 1.10), 1] },
    { name: `${s.name} / inner foliage`, texture: 0, color: [...mul(s.tint, 0.84), 1] },
    { name: `${s.name} / sculpted veined leaves`, texture: 2, color: [...mul(s.tint, 1.04), 1] },
    { name: `${s.name} / spring tips`, texture: 2, color: [...mul(s.tint, [1.18, 1.10, 0.91]), 1] },
    { name: 'Warm ripe acorns', color: [...mul(WOODS.oak.base, 1 / 255), 1] },
    { name: 'Scaly acorn cups', texture: 1, color: [...mul(PALETTE.brass, 1 / 255), 1] },
  ];
  for (const m of materials) if (m.color) m.color = m.color.map(v => Math.max(0, Math.min(1, v)));

  // Species-seeded rotations and crookedness remain different even in matching forms.
  const rotation = speciesRng() * TAU, lean = form === 2 ? 0.045 : (speciesRng() - 0.5) * 0.03;
  const forkY = form === 2 ? 0.23 : cork ? 0.32 : pin ? 0.40 : 0.33;
  const trunk = [[0, 0.012, 0], [-0.012, 0.11, 0.009], [lean, forkY, -0.008], [lean + 0.014, 0.64, 0.008]];
  limb(BARK, form === 2 ? trunk.slice(0, 3) : trunk, form === 2 ? [s.thick * 1.43, s.thick, s.thick * 0.78] : [s.thick * 1.43, s.thick, s.thick * 0.78, s.thick * 0.27], 10, cork);
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + rotation, r = (cork ? 0.095 : 0.077) * (0.85 + rng() * 0.28);
    limb(BARK, [[0, 0.07, 0], [Math.cos(a) * r * 0.49, 0.026, Math.sin(a) * r * 0.49], [Math.cos(a) * r, 0.007, Math.sin(a) * r]], [s.thick * 0.58, s.thick * 0.35, 0.002], 6, cork);
  }

  const leaders = form === 2 ? [
    [[lean, 0.21, 0], [-0.11, 0.44, 0.012], [-0.16, 0.70, 0.025]],
    [[lean, 0.22, 0], [0.11, 0.44, -0.055], [0.19, 0.75, -0.12]],
  ] : cork ? [
    [[lean, 0.28, 0], [-0.10, 0.43, 0.01], [-0.23, 0.63, 0.08]],
    [[lean, 0.30, 0], [0.12, 0.42, -0.03], [0.23, 0.66, -0.08]],
  ] : [[[lean, forkY - 0.03, 0], [0.01, 0.58, 0.015], [-0.01, 0.81, 0]]];
  for (const path of leaders) limb(BARK, path, [s.thick * (form === 2 ? 0.87 : 0.72), s.thick * 0.59, 0.008], 8, cork);

  const clusters = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = s.layers[layer] + (form === 1 && layer === 0 ? 2 : 0);
    let orbit = [0.285, 0.205, 0.105][layer];
    let cy = [0.665, 0.785, 0.885][layer];
    let radius = [0.173, 0.172, 0.155][layer];
    if (pin) { orbit *= [1.04, 0.77, 0.40][layer]; cy = [0.59, 0.78, 0.94][layer]; radius *= [0.93, 0.83, 0.67][layer]; }
    if (cork) { cy = [0.66, 0.79, 0.87][layer]; orbit *= [1.10, 1.07, 0.9][layer]; radius *= [1.06, 1.06, 0.96][layer]; }
    if (form === 1) { orbit *= 1.10; radius *= 1.03; cy -= layer === 0 ? 0.012 : 0; }
    for (let i = 0; i < count; i++) {
      const a = rotation + i * TAU / count + layer * 0.68 + (rng() - 0.5) * 0.26;
      let x = Math.cos(a) * orbit, z = Math.sin(a) * orbit;
      let y = cy + (rng() - 0.5) * 0.045;
      if (key === 'rubra') y += Math.cos(a * 2) * 0.018;
      if (key === 'coccinea') { x += Math.sin(a * 2 + layer) * 0.032; y += Math.sin(a + layer) * 0.032; }
      if (form === 2) { x += x > 0 ? 0.075 : -0.025; z += x > 0 ? -0.048 : 0.018; y += x > 0 ? 0.052 : -0.028; }
      const r = radius * (0.90 + rng() * 0.17);
      const radii = [r * (cork ? 1.13 : pin && layer === 0 ? 1.07 : 1.0), r * s.depth * (form === 1 ? 0.92 : 1), r * (0.90 + rng() * 0.10)];
      const c = [x, y, z];
      puff(layer === 0 && i % 3 === 0 ? SHADE : i % 4 === 0 ? SUN : CROWN, c, radii, rng() * TAU);
      clusters.push({ c, radii, angle: a, layer });
      if (layer === 0 || layer === 1 && i % 2 === 0) {
        const origin = form === 2 ? [x > 0 ? 0.09 : -0.07, 0.41, x > 0 ? -0.045 : 0.01] : [lean, forkY, 0];
        const elbow = [x * 0.63, pin && layer === 0 ? y + 0.006 : y - (cork ? 0.16 : 0.19), z * 0.63];
        limb(BARK, [origin, elbow, [x, y + 0.025, z]], [s.thick * 0.55, 0.013, 0.0045], 7, cork);
      }
    }
  }

  // Subordinate buds interrupt the perfect oval outline without excessive pieces.
  for (let i = 0; i < 7; i++) {
    const { c, radii, angle } = clusters[(i * 3 + form) % clusters.length];
    puff(i % 3 === 0 ? SUN : CROWN, [c[0] + Math.cos(angle) * radii[0] * 0.62, c[1] + radii[1] * 0.48, c[2] + Math.sin(angle) * radii[2] * 0.62], mul(radii, [0.46, 0.42, 0.46]), rng() * TAU, 8, 5);
  }

  // Attached sprays follow the canopy surface, with room for rounded white-oak lobes.
  for (let i = 0; i < (key === 'alba' ? 16 : 18); i++) {
    const cluster = clusters[(i * 7 + form * 3) % clusters.length];
    const { c, radii, angle } = cluster, a = angle + (rng() - 0.5) * 1.25;
    const elevation = 0.06 + rng() * 0.60;
    const base = [c[0] + Math.cos(a) * radii[0] * Math.cos(elevation) * 0.91, c[1] + Math.sin(elevation) * radii[1], c[2] + Math.sin(a) * radii[2] * Math.cos(elevation) * 0.91];
    const tip = add(base, [Math.cos(a) * 0.032, 0.025, Math.sin(a) * 0.032]);
    limb(BARK, [base, tip], [0.0028, 0.0012], 5);
    for (let j = 0; j < (key === 'alba' ? 2 : 3); j++) {
      const yaw = Math.PI / 2 - a + (j - 1) * 0.83;
      const pos = add(tip, [Math.sin(yaw) * j * 0.006, j * 0.003, Math.cos(yaw) * j * 0.006]);
      const len = (cork ? 0.052 : pin ? 0.064 : key === 'alba' ? 0.079 : 0.074) * (0.92 + rng() * 0.18);
      leaf(i % 4 === 0 && j === 2 ? BUD : LEAF, pos, len, len * (cork ? 0.56 : pin ? 0.61 : 0.70), yaw, -0.23 + rng() * 0.7, s.leaf, rng());
    }
  }

  // Ovoid nuts, scaly cups, and peduncles: small visible accents like the originals.
  for (let i = 0; i < 7; i++) {
    const { c, radii, angle } = clusters[(i * 5 + 2) % clusters.length];
    const a = angle + (i % 2 ? 0.32 : -0.3);
    const pos = [c[0] + Math.cos(a) * radii[0] * 0.91, c[1] - radii[1] * 0.28, c[2] + Math.sin(a) * radii[2] * 0.91];
    limb(BARK, [add(pos, [0, 0.034, 0]), add(pos, [0, 0.01, 0])], [0.0023, 0.0019], 5);
    puff(NUT, add(pos, [0, -0.006, 0]), [0.011, 0.019, 0.011], 0, 8, 5, 0);
    puff(CAP, add(pos, [0, 0.007, 0]), [0.013, 0.008, 0.013], 0, 8, 4, 0);
  }

  // Rounded branch scars and a subtle old knot, never a label or a ground pad.
  const knotY = forkY * 0.64, knotT = (knotY - trunk[1][1]) / (forkY - trunk[1][1]);
  const knot = add(mix(trunk[1], trunk[2], knotT), [0, 0, s.thick * 0.82]);
  puff(BARK, knot, [s.thick * 0.53, 0.021, s.thick * 0.18], 0, 8, 4, 0);
  fit(row);
  return { materials, textures: await textures(), bake: { rays: 32, far: 0.40, strength: 0.27 } };
}
