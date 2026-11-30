import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const clamp = (v, a = 0, b = 255) => Math.max(a, Math.min(b, v));
const tint = (c, k) => c.map((v) => clamp(Math.round(v * k)));
const rgb = (c, k = 1) => [...c.map((v) => Math.pow(clamp((v / 255) * k, 0, 1), 2.2)), 1];
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const SPECIES = {
  'papaver-rhoeas': { petals: [PALETTE.blush, PALETTE.peach], center: PALETTE.charcoal, leaf: 'cut', habit: 'poppy' },
  'eschscholzia-californica': { petals: [PALETTE.butter, PALETTE.peach], center: PALETTE.clay, leaf: 'thread', habit: 'california' },
  'nigella-damascena': { petals: [PALETTE.sky, PALETTE.lilac], center: PALETTE.butter, leaf: 'fine', habit: 'nigella' },
  'consolida-ajacis': { petals: [PALETTE.sky, PALETTE.lilac], center: PALETTE.butter, leaf: 'lobed', habit: 'larkspur' },
  'lathyrus-odoratus': { petals: [PALETTE.blush, PALETTE.lilac], center: PALETTE.butter, leaf: 'oval', habit: 'pea' },
  'tropaeolum-majus': { petals: [PALETTE.peach, PALETTE.butter], center: PALETTE.clay, leaf: 'round', habit: 'nasturtium' },
  'portulaca-grandiflora': { petals: [PALETTE.blush, PALETTE.peach], center: PALETTE.butter, leaf: 'needle', habit: 'portulaca' },
  'mirabilis-jalapa': { petals: [PALETTE.blush, PALETTE.lilac], center: PALETTE.peach, leaf: 'heart', habit: 'mirabilis' },
  'cleome-hassleriana': { petals: [PALETTE.ivory, PALETTE.blush], center: PALETTE.lilac, leaf: 'palmate', habit: 'cleome' },
  'ageratum-houstonianum': { petals: [PALETTE.sky, PALETTE.lilac], center: PALETTE.navy, leaf: 'serrate', habit: 'ageratum' },
  'nicotiana-alata': { petals: [PALETTE.ivory, PALETTE.white], center: PALETTE.peach, leaf: 'lance', habit: 'nicotiana' },
  'phlox-drummondii': { petals: [PALETTE.blush, PALETTE.peach], center: PALETTE.lilac, leaf: 'lance', habit: 'phlox' },
};
const KOREAN_SPECIES = {
  '개양귀비': 'papaver-rhoeas', '캘리포니아양귀비': 'eschscholzia-californica', '흑종초': 'nigella-damascena',
  '델피니움 일년초': 'consolida-ajacis', '스위트피': 'lathyrus-odoratus', '한련화': 'tropaeolum-majus',
  '채송화': 'portulaca-grandiflora', '분꽃': 'mirabilis-jalapa', '풍접초': 'cleome-hassleriana',
  '아게라툼': 'ageratum-houstonianum', '꽃담배': 'nicotiana-alata', '드럼몬드플록스': 'phlox-drummondii',
};

const LEAF_PROFILES = {
  lance: [0.02, 0.62, 1, 0.72, 0.02], oval: [0.03, 0.72, 1, 0.83, 0.03],
  heart: [0.02, 0.55, 1, 0.92, 0.02], round: [0.03, 0.86, 1, 0.83, 0.04],
  needle: [0.02, 0.3, 0.34, 0.22, 0.01], thread: [0.01, 0.26, 0.3, 0.18, 0.01],
  cut: [0.02, 0.7, 0.2, 0.72, 0.18, 0.64, 0.02], fine: [0.01, 0.56, 0.08, 0.48, 0.07, 0.4, 0.01],
  lobed: [0.02, 0.9, 0.58, 0.96, 0.55, 0.78, 0.02], serrate: [0.02, 0.67, 0.86, 0.62, 0.02],
  palmate: [0.02, 0.56, 0.9, 0.62, 0.02], petal: [0.16, 0.85, 1, 0.76, 0.03],
  pointed: [0.08, 0.48, 1, 0.46, 0.01], roundPetal: [0.13, 0.9, 1, 0.87, 0.04],
};

function boundsOf(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]); }
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: boundsOf(positions) };
  allParts().push(part);
  return part;
}

function blade(material, start, end, width, profile = LEAF_PROFILES.lance, sideHint = null, curve = 0.015) {
  const direction = unit(sub(end, start));
  let side = sideHint ? unit(sideHint) : unit(cross([0, 1, 0], direction));
  if (Math.hypot(...side) < 0.01 || Math.abs(dot(direction, side)) > 0.95) side = unit(cross(direction, [0, 0, 1]));
  const normal = unit(cross(direction, side));
  const positions = [], normals = [], uvs = [], indices = [];
  const stations = profile.length;
  for (let back = 0; back < 2; back++) {
    const offset = positions.length / 3, n = back ? mul(normal, -1) : normal;
    for (let i = 0; i < stations; i++) {
      const t = i / (stations - 1), center = add(lerp(start, end, t), mul(normal, Math.sin(Math.PI * t) * width * curve));
      for (let j = 0; j < 3; j++) {
        const across = j - 1, p = add(center, mul(side, across * width * profile[i] * 0.5));
        positions.push(...p); normals.push(...n); uvs.push(j * 0.5, t);
      }
    }
    for (let i = 0; i < stations - 1; i++) for (let j = 0; j < 2; j++) {
      const a = offset + i * 3 + j, b = a + 3, c = b + 1, d = a + 1;
      indices.push(...(back ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    }
  }
  return mesh(material, positions, normals, uvs, indices);
}

function tube(material, start, end, radius, bend = [0, 0, 0], segments = 5) {
  const direction = unit(sub(end, start));
  const helper = Math.abs(direction[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0];
  const u = unit(cross(direction, helper)), v = unit(cross(direction, u));
  const positions = [], normals = [], uvs = [], indices = [], rings = [0, 0.52, 1];
  for (let ri = 0; ri < rings.length; ri++) {
    const t = rings[ri], center = add(lerp(start, end, t), mul(bend, Math.sin(Math.PI * t))), r = radius * (1 - 0.38 * t);
    for (let s = 0; s < segments; s++) {
      const a = (s / segments) * Math.PI * 2, n = add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), p = add(center, mul(n, r));
      positions.push(...p); normals.push(...n); uvs.push(s / segments, t);
    }
  }
  for (let ri = 0; ri < rings.length - 1; ri++) for (let s = 0; s < segments; s++) {
    const a = ri * segments + s, b = ri * segments + (s + 1) % segments, c = (ri + 1) * segments + (s + 1) % segments, d = (ri + 1) * segments + s;
    indices.push(a, b, c, a, c, d);
  }
  return mesh(material, positions, normals, uvs, indices);
}

function disc(material, center, radius, sides = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let back = 0; back < 2; back++) {
    const offset = positions.length / 3, normal = [0, 0, back ? -1 : 1];
    positions.push(...center); normals.push(...normal); uvs.push(0.5, 0.5);
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      positions.push(center[0] + Math.cos(a) * radius, center[1] + Math.sin(a) * radius, center[2]);
      normals.push(...normal); uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    }
    for (let i = 0; i < sides; i++) {
      const a = offset, b = offset + 1 + i, c = offset + 1 + ((i + 1) % sides);
      indices.push(...(back ? [a, c, b] : [a, b, c]));
    }
  }
  return mesh(material, positions, normals, uvs, indices);
}

function orb(material, center, scale, latitudes = 3, longitudes = 6) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= latitudes; i++) {
    const phi = (i / latitudes) * Math.PI;
    for (let j = 0; j <= longitudes; j++) {
      const theta = (j / longitudes) * Math.PI * 2;
      const n = [Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)];
      positions.push(center[0] + n[0] * scale[0], center[1] + n[1] * scale[1], center[2] + n[2] * scale[2]);
      normals.push(...unit([n[0] / (scale[0] || 1), n[1] / (scale[1] || 1), n[2] / (scale[2] || 1)]));
      uvs.push(j / longitudes, i / latitudes);
    }
  }
  for (let i = 0; i < latitudes; i++) for (let j = 0; j < longitudes; j++) {
    const a = i * (longitudes + 1) + j, b = a + 1, c = a + longitudes + 2, d = a + longitudes + 1;
    indices.push(a, b, c, a, c, d);
  }
  return mesh(material, positions, normals, uvs, indices);
}

function seedFrom(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

function fitBox(parts, row) {
  let min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p.positions[i + k]); max[k] = Math.max(max[k], p.positions[i + k]);
  }
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const middle = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - middle[0]) * scale[0];
      p.positions[i + 1] = (p.positions[i + 1] - middle[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - middle[2]) * scale[2];
      const n = unit([p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]]);
      p.normals.splice(i, 3, ...n);
    }
    p.box = boundsOf(p.positions);
  }
}

function mergeParts(parts) {
  const grouped = new Map();
  for (const p of parts) {
    let g = grouped.get(p.material);
    if (!g) { g = { material: p.material, positions: [], normals: [], uvs: [], indices: [] }; grouped.set(p.material, g); }
    const base = g.positions.length / 3;
    g.positions.push(...p.positions); g.normals.push(...p.normals); g.uvs.push(...p.uvs); g.indices.push(...p.indices.map((i) => i + base));
  }
  return [...grouped.values()].map((p) => ({ ...p, box: boundsOf(p.positions) }));
}

export default async function make(row) {
  const short = String(row.short || ''), fromShort = short.replace(/^nature-flower-groundcover-/, '').replace(/-\d{3}-v\d+$/, '');
  const species = SPECIES[fromShort] ? fromShort : KOREAN_SPECIES[String(row.name || '').split(' · ')[0]];
  const spec = SPECIES[species];
  if (!spec) throw new Error(`No nat030 flower recipe for ${species || row.name}`);
  const wide = /-002-v\d+$/.test(short) || String(row.name || '').includes('넓게 퍼진 비대칭 군락'), variant = wide ? 2 : 1;
  const label = String(row.name || species).split(' · ')[0];
  let seed = seedFrom(`${species}:${variant}:nat030`);
  const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const leafBase = PALETTE.sage.map((v, i) => v * [0.64, 0.82, 0.5][i]);
  const leafLight = PALETTE.mint.map((v, i) => v * [0.68, 0.84, 0.58][i]);
  const leafTexture = await texture(128, (u, v) => {
    const row = (v * 10) % 1, side = Math.abs(u - 0.5), centerVein = Math.exp(-Math.pow(side / 0.023, 2));
    const branchVein = Math.abs(side - row * 0.42) < 0.018 && row > 0.08 ? 1 : 0;
    const mottling = Math.sin(u * 45 + v * 17) * 2.2 + Math.sin(v * 71 + u * 9) * 1.3;
    return leafBase.map((c, i) => clamp(c + (leafLight[i] - c) * (0.11 + centerVein * 0.36) - branchVein * 7 + mottling));
  });
  const petalTexture = await texture(128, (u, v) => {
    const vein = Math.exp(-Math.pow((u - 0.5) / 0.035, 2));
    const fleck = (Math.sin(u * 74 + v * 29) * Math.sin(v * 53 - u * 13) > 0.88) ? 9 : 0;
    const shade = clamp(246 + vein * 6 - fleck + Math.sin(v * 16) * 1.5, 226, 255);
    return [shade, clamp(shade + 1), clamp(shade - 3)];
  });
  const textures = [leafTexture, petalTexture], materials = [];
  const leafMat = materials.length; materials.push({ name: `${label} green foliage`, texture: 0 });
  const stemMat = materials.length; materials.push({ name: 'Soft green stems', color: rgb([
    PALETTE.sage[0] * 0.59, PALETTE.sage[1] * 0.86, PALETTE.sage[2] * 0.46,
  ]) });
  const stemLight = materials.length; materials.push({ name: 'Fresh stem tips', color: rgb(tint(PALETTE.mint, 0.67)) });
  const petalMats = spec.petals.map((c, i) => {
    const id = materials.length;
    materials.push({ name: `${label} ${i ? 'petal tint' : 'flower'}`, texture: 1, color: rgb(tint(c, i ? 1.02 : 1.07)) });
    return id;
  });
  const centerMat = materials.length; materials.push({ name: 'Flower centre', color: rgb(spec.center) });
  const goldMat = materials.length; materials.push({ name: 'Pollen details', color: rgb(PALETTE.brass) });
  const darkMat = materials.length; materials.push({ name: 'Seed and throat', color: rgb(PALETTE.clay, 0.9) });

  const startIndex = allParts().length;
  const baseLeaves = (count, options = {}) => {
    const profile = LEAF_PROFILES[options.style || spec.leaf] || LEAF_PROFILES.lance;
    const radius = options.radius ?? 0.47, baseR = options.baseRadius ?? 0.035, y = options.y ?? 0.055;
    const rise = options.rise ?? 0.18, width = options.width ?? 0.095, phase = options.phase ?? random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = phase + (wide ? i * 2.399963 : i * (Math.PI * 2 / count)) + (random() - 0.5) * (wide ? 0.42 : 0.16);
      const r = radius * (0.86 + random() * 0.14), h = y + rise * (0.72 + random() * 0.58);
      const from = [Math.cos(a) * baseR, y + random() * 0.025, Math.sin(a) * baseR];
      const to = [Math.cos(a) * r, h, Math.sin(a) * r];
      const side = [-Math.sin(a) * 0.82, 0.32, Math.cos(a) * 0.82];
      blade(leafMat, from, to, width * (0.83 + random() * 0.35), profile, side, 0.025);
    }
  };
  const fernLeaves = (count, pairs, options = {}) => {
    const radius = options.radius ?? 0.45, y = options.y ?? 0.045, rise = options.rise ?? 0.2;
    const leafletLength = options.leafletLength ?? 0.1, leafletWidth = options.leafletWidth ?? 0.042;
    const phase = options.phase ?? random() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const a = phase + i * (wide ? 2.399963 : Math.PI * 2 / count) + (random() - 0.5) * 0.28;
      const from = [Math.cos(a) * 0.025, y, Math.sin(a) * 0.025];
      const to = [Math.cos(a) * radius, y + rise * (0.72 + random() * 0.5), Math.sin(a) * radius];
      tube(stemMat, from, to, 0.0034, [Math.sin(a) * 0.015, 0, -Math.cos(a) * 0.015], 4);
      for (let j = 0; j < pairs; j++) {
        const t = 0.2 + (j / Math.max(1, pairs - 1)) * 0.63, node = lerp(from, to, t);
        for (const sideSign of [-1, 1]) {
          const aa = a + sideSign * (0.76 + random() * 0.28), len = leafletLength * (1 - t * 0.2) * (0.8 + random() * 0.4);
          const end = [node[0] + Math.cos(aa) * len, node[1] + 0.025 + random() * 0.035, node[2] + Math.sin(aa) * len];
          const side = [-Math.sin(aa), 0.18, Math.cos(aa)];
          blade(leafMat, node, end, leafletWidth, LEAF_PROFILES[options.style || 'lance'], side, 0.02);
        }
      }
    }
  };
  const stemShoot = (start, end, radius = 0.008, bend = null) => {
    const b = bend || [(random() - 0.5) * 0.055, 0, (random() - 0.5) * 0.055];
    return tube(stemMat, start, end, radius, b, 5);
  };
  const stemLeaves = (root, top, levels, options = {}) => {
    for (let j = 0; j < levels; j++) {
      const t = (j + 1) / (levels + 1), node = lerp(root, top, t), len = options.length ?? 0.15;
      for (const sign of [-1, 1]) {
        const a = options.phase + sign * 1.25 + j * 0.37 + (random() - 0.5) * 0.5;
        const end = [node[0] + Math.cos(a) * len * (0.8 + random() * 0.35), node[1] + 0.025 + random() * 0.05, node[2] + Math.sin(a) * len * (0.8 + random() * 0.35)];
        tube(stemMat, node, lerp(node, end, 0.25), 0.0026, [0, 0.006, 0], 4);
        blade(leafMat, node, end, options.width ?? 0.055, LEAF_PROFILES[options.style || 'lance'], [-Math.sin(a), 0.24, Math.cos(a)], 0.025);
      }
    }
  };
  const flowerHead = (center, radius, count = 5, shape = 'petal', options = {}) => {
    const profile = LEAF_PROFILES[shape === 'round' ? 'roundPetal' : shape === 'pointed' ? 'pointed' : 'petal'];
    const rotation = options.rotation ?? random() * Math.PI * 2;
    const baseZ = center[2] + (options.front ?? 0.009);
    for (let i = 0; i < count; i++) {
      const a = rotation + (i / count) * Math.PI * 2, dir = [Math.cos(a), Math.sin(a), 0], side = [-Math.sin(a), Math.cos(a), 0];
      const inner = options.inner ?? 0.16, length = radius * (options.lengthScale ?? (shape === 'round' ? 0.84 : 1));
      const from = [center[0] + dir[0] * radius * inner, center[1] + dir[1] * radius * inner, baseZ];
      const end = [center[0] + dir[0] * length, center[1] + dir[1] * length, baseZ + 0.002];
      blade(petalMats[(i + (options.tintOffset || 0)) % petalMats.length], from, end, radius * (options.widthScale ?? (shape === 'round' ? 0.78 : 0.7)), profile, side, 0.055);
    }
    disc(options.centerMat ?? centerMat, [center[0], center[1], baseZ + radius * 0.13], radius * (options.centerScale ?? 0.18), 8);
    if (options.pollen) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + rotation;
        disc(goldMat, [center[0] + Math.cos(a) * radius * 0.11, center[1] + Math.sin(a) * radius * 0.11, baseZ + radius * 0.22], radius * 0.034, 5);
      }
    }
  };
  const trumpet = (center, radius, length, count = 5) => {
    const ring = [[-length * 0.72, radius * 0.24], [-length * 0.38, radius * 0.31], [-length * 0.08, radius * 0.57], [length * 0.12, radius * 0.78]];
    const positions = [], normals = [], uvs = [], indices = [], seg = 8;
    for (let ri = 0; ri < ring.length; ri++) for (let s = 0; s < seg; s++) {
      const a = (s / seg) * Math.PI * 2, n = unit([Math.cos(a), Math.sin(a), 0.16]);
      positions.push(center[0] + Math.cos(a) * ring[ri][1], center[1] + Math.sin(a) * ring[ri][1], center[2] + ring[ri][0]);
      normals.push(...n); uvs.push(s / seg, ri / (ring.length - 1));
    }
    for (let ri = 0; ri < ring.length - 1; ri++) for (let s = 0; s < seg; s++) {
      const a = ri * seg + s, b = ri * seg + (s + 1) % seg, c = (ri + 1) * seg + (s + 1) % seg, d = (ri + 1) * seg + s;
      indices.push(a, b, c, a, c, d);
    }
    mesh(petalMats[0], positions, normals, uvs, indices);
    flowerHead([center[0], center[1], center[2] + length * 0.12], radius * 0.77, count, 'pointed', { centerMat: optionsThroat(), widthScale: 0.6, centerScale: 0.12 });
    disc(darkMat, [center[0], center[1], center[2] + length * 0.2], radius * 0.12, 7);
  };
  const optionsThroat = () => spec.habit === 'nicotiana' ? goldMat : centerMat;
  const puff = (center, radius) => {
    const count = 7;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2, c = [center[0] + Math.cos(a) * radius * 0.4, center[1] + Math.sin(a) * radius * 0.37, center[2] + Math.sin(a) * radius * 0.08];
      orb(petalMats[i % petalMats.length], c, [radius * 0.31, radius * 0.32, radius * 0.27]);
    }
    orb(petalMats[0], center, [radius * 0.32, radius * 0.32, radius * 0.29]);
  };

  const trunk = (angle, topY, spread, radius = 0.008) => {
    const root = [Math.cos(angle) * spread * 0.35, 0.018, Math.sin(angle) * spread * 0.35];
    const top = [Math.cos(angle) * spread, topY, Math.sin(angle) * spread];
    stemShoot(root, top, radius);
    return { root, top, angle };
  };

  if (spec.habit === 'poppy') {
    fernLeaves(wide ? 5 : 4, 3, { style: 'cut', radius: 0.42, rise: 0.16, leafletLength: 0.11, leafletWidth: 0.036 });
    baseLeaves(wide ? 7 : 6, { style: 'cut', radius: 0.44, rise: 0.17, width: 0.105, phase: 0.25 });
    const shoots = wide ? 5 : 3;
    for (let i = 0; i < shoots; i++) {
      const a = i * Math.PI * 2 / shoots + 0.27, s = trunk(a, 0.76 + random() * 0.18, wide ? 0.25 : 0.19, 0.009);
      stemLeaves(s.root, s.top, 1, { style: 'cut', length: 0.11, width: 0.042, phase: a });
      flowerHead([s.top[0], s.top[1] + 0.015, s.top[2] + 0.018], 0.12 + random() * 0.018, 4, 'round', { centerScale: 0.21, centerMat: darkMat, pollen: true, tintOffset: i });
    }
  } else if (spec.habit === 'california') {
    fernLeaves(wide ? 7 : 6, 3, { style: 'thread', radius: 0.46, rise: 0.12, leafletLength: 0.105, leafletWidth: 0.026 });
    baseLeaves(wide ? 6 : 5, { style: 'thread', radius: 0.44, rise: 0.12, width: 0.06, phase: 0.38 });
    const shoots = wide ? 5 : 3;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.3, s = trunk(a, 0.77 + random() * 0.17, wide ? 0.27 : 0.2, 0.008);
      flowerHead([s.top[0], s.top[1], s.top[2] + 0.02], 0.128 + random() * 0.018, 4, 'pointed', { centerScale: 0.2, centerMat: darkMat, tintOffset: i });
    }
  } else if (spec.habit === 'nigella') {
    fernLeaves(wide ? 7 : 6, 4, { style: 'fine', radius: 0.43, rise: 0.18, leafletLength: 0.085, leafletWidth: 0.026 });
    baseLeaves(wide ? 7 : 5, { style: 'fine', radius: 0.42, rise: 0.17, width: 0.065, phase: 0.55 });
    const shoots = wide ? 4 : 3;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.6, s = trunk(a, 0.73 + random() * 0.18, wide ? 0.23 : 0.16, 0.007);
      flowerHead([s.top[0], s.top[1], s.top[2] + 0.018], 0.095, 5, 'round', { centerScale: 0.2, tintOffset: i });
      for (let j = 0; j < 5; j++) {
        const aa = a + j * 1.257, start = [s.top[0], s.top[1] - 0.015, s.top[2]];
        const end = [start[0] + Math.cos(aa) * 0.13, start[1] + 0.04 + random() * 0.04, start[2] + Math.sin(aa) * 0.13];
        blade(leafMat, start, end, 0.022, LEAF_PROFILES.fine, [-Math.sin(aa), 0.4, Math.cos(aa)], 0.02);
      }
      if (i === 0 || wide) orb(stemLight, [s.top[0] - 0.045, s.top[1] - 0.12, s.top[2] - 0.01], [0.025, 0.045, 0.025], 3, 6);
    }
  } else if (spec.habit === 'larkspur') {
    baseLeaves(wide ? 10 : 8, { style: 'lobed', radius: 0.47, rise: 0.2, width: 0.12, phase: 0.2 });
    const shoots = wide ? 4 : 3, nodes = wide ? 4 : 5;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.3, s = trunk(a, 0.94 - random() * 0.06, wide ? 0.19 : 0.13, 0.010);
      stemLeaves(s.root, s.top, 1, { style: 'lobed', length: 0.115, width: 0.06, phase: a });
      for (let j = 0; j < nodes; j++) {
        const t = 0.51 + (j / Math.max(1, nodes - 1)) * 0.4, node = lerp(s.root, s.top, t), side = (j % 2 ? -1 : 1) * 0.065;
        const flower = [node[0] + Math.cos(a + side) * 0.04, node[1], node[2] + Math.sin(a + side) * 0.04 + 0.012];
        flowerHead(flower, 0.052 + (1 - j / nodes) * 0.008, 4, 'pointed', { centerScale: 0.16, tintOffset: i + j });
      }
      flowerHead([s.top[0], s.top[1] + 0.012, s.top[2] + 0.015], 0.055, 4, 'pointed', { centerScale: 0.16, tintOffset: i });
    }
  } else if (spec.habit === 'pea') {
    baseLeaves(wide ? 9 : 7, { style: 'oval', radius: 0.43, rise: 0.24, width: 0.075, phase: 0.3 });
    const vines = wide ? 5 : 3, blooms = wide ? 2 : 2;
    for (let i = 0; i < vines; i++) {
      const a = i * 2.4 + 0.4, s = trunk(a, 0.89 - random() * 0.08, wide ? 0.29 : 0.2, 0.0075);
      stemLeaves(s.root, s.top, 3, { style: 'oval', length: 0.14, width: 0.075, phase: a });
      const tendrilStart = lerp(s.root, s.top, 0.72), tendrilEnd = [s.top[0] + Math.cos(a + 1) * 0.09, s.top[1] + 0.05, s.top[2] + Math.sin(a + 1) * 0.09];
      tube(stemLight, tendrilStart, tendrilEnd, 0.0025, [0.02, 0.025, -0.016], 4);
      for (let j = 0; j < blooms; j++) {
        const t = blooms === 1 ? 0.88 : 0.68 + j * 0.21, node = lerp(s.root, s.top, t);
        flowerHead([node[0], node[1], node[2] + 0.022], 0.092, 3, 'round', { centerScale: 0.15, tintOffset: i + j, widthScale: 0.9 });
        blade(petalMats[(i + j + 1) % 2], [node[0] - 0.01, node[1] + 0.025, node[2] + 0.02], [node[0] + 0.008, node[1] + 0.09, node[2] + 0.023], 0.064, LEAF_PROFILES.roundPetal, [-1, 0, 0], 0.06);
      }
    }
  } else if (spec.habit === 'nasturtium') {
    baseLeaves(wide ? 10 : 8, { style: 'round', radius: 0.48, rise: 0.22, width: 0.15, phase: 0.35 });
    const shoots = wide ? 6 : 4;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.2, root = [Math.cos(a) * 0.05, 0.035, Math.sin(a) * 0.05], top = [Math.cos(a) * 0.37, 0.28 + random() * 0.16, Math.sin(a) * 0.36];
      stemShoot(root, top, 0.009, [Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07]);
      tube(stemMat, [0, 0.04, 0], top, 0.0035, [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04], 4);
      if (i < (wide ? 5 : 4)) {
        const bloom = [top[0] * 0.78, 0.57 + random() * 0.23, top[2] * 0.78 + 0.02];
        flowerHead(bloom, 0.105, 5, 'round', { centerScale: 0.17, centerMat: darkMat, pollen: true, tintOffset: i });
      }
    }
  } else if (spec.habit === 'portulaca') {
    baseLeaves(wide ? 13 : 10, { style: 'needle', radius: 0.46, rise: 0.11, width: 0.055, phase: 0.42 });
    const shoots = wide ? 7 : 5;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.55, root = [Math.cos(a) * 0.025, 0.025, Math.sin(a) * 0.025], tip = [Math.cos(a) * 0.44, 0.22 + random() * 0.16, Math.sin(a) * 0.43];
      stemShoot(root, tip, 0.009, [Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04]);
      for (let j = 0; j < 3; j++) {
        const node = lerp(root, tip, 0.25 + j * 0.22);
        for (const sign of [-1, 1]) {
          const aa = a + sign * 1.15, end = [node[0] + Math.cos(aa) * 0.095, node[1] + 0.02, node[2] + Math.sin(aa) * 0.095];
          blade(leafMat, node, end, 0.038, LEAF_PROFILES.needle, [-Math.sin(aa), 0.25, Math.cos(aa)], 0.04);
        }
      }
      if (i % 2 === 0 || wide) flowerHead([tip[0] * 0.72, tip[1] + 0.03, tip[2] * 0.72 + 0.018], 0.12, 6, 'round', { centerScale: 0.16, pollen: true, tintOffset: i });
    }
  } else if (spec.habit === 'mirabilis') {
    baseLeaves(wide ? 10 : 8, { style: 'heart', radius: 0.44, rise: 0.23, width: 0.11, phase: 0.18 });
    const shoots = wide ? 6 : 4;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.22, s = trunk(a, 0.8 + random() * 0.13, wide ? 0.25 : 0.18, 0.009);
      stemLeaves(s.root, s.top, 2, { style: 'heart', length: 0.12, width: 0.07, phase: a });
      const flowers = i % 2 === 0 ? 2 : 1;
      for (let j = 0; j < flowers; j++) {
        const node = lerp(s.root, s.top, 0.76 + j * 0.16);
        trumpet([node[0], node[1], node[2] + 0.01], 0.074, 0.11, 5);
      }
    }
  } else if (spec.habit === 'cleome') {
    const shoots = wide ? 4 : 3, leafLevels = 2;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.48, s = trunk(a, 0.94 - random() * 0.05, wide ? 0.21 : 0.16, 0.010);
      stemShoot([0, 0.02, 0], s.root, 0.008);
      for (let level = 0; level < leafLevels; level++) {
        const t = 0.24 + level * 0.25, node = lerp(s.root, s.top, t);
        for (let q = 0; q < 5; q++) {
          const aa = a + (q - 2) * 0.42 + (random() - 0.5) * 0.16, len = 0.13 + (2 - Math.abs(q - 2)) * 0.018;
          const end = [node[0] + Math.cos(aa) * len, node[1] + 0.025 + random() * 0.03, node[2] + Math.sin(aa) * len];
          blade(leafMat, node, end, 0.035, LEAF_PROFILES.lance, [-Math.sin(aa), 0.28, Math.cos(aa)], 0.02);
        }
      }
      const bloom = [s.top[0], s.top[1], s.top[2] + 0.02];
      flowerHead(bloom, 0.092, 4, 'round', { centerScale: 0.16, tintOffset: i });
      for (let j = 0; j < 7; j++) {
        const a2 = (j / 7) * Math.PI * 2 + a, end = [bloom[0] + Math.cos(a2) * 0.13, bloom[1] + 0.08 + random() * 0.04, bloom[2] + Math.sin(a2) * 0.075];
        tube(stemLight, [bloom[0], bloom[1] + 0.012, bloom[2] + 0.012], end, 0.0028, [0, 0.018, 0], 4);
        orb(goldMat, end, [0.009, 0.009, 0.009], 2, 5);
      }
    }
  } else if (spec.habit === 'ageratum') {
    baseLeaves(wide ? 18 : 15, { style: 'serrate', radius: 0.46, rise: 0.21, width: 0.085, phase: 0.3 });
    const heads = wide ? 7 : 5;
    for (let i = 0; i < heads; i++) {
      const a = i * 2.4 + 0.25, root = [Math.cos(a) * 0.055, 0.03, Math.sin(a) * 0.055], top = [Math.cos(a) * (wide ? 0.25 : 0.18), 0.7 + random() * 0.18, Math.sin(a) * (wide ? 0.23 : 0.17)];
      stemShoot(root, top, 0.007);
      puff([top[0], top[1] + 0.025, top[2] + 0.018], 0.085 + random() * 0.012);
    }
  } else if (spec.habit === 'nicotiana') {
    baseLeaves(wide ? 10 : 8, { style: 'lance', radius: 0.44, rise: 0.25, width: 0.105, phase: 0.3 });
    const shoots = wide ? 5 : 4;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.3, s = trunk(a, 0.9 - random() * 0.06, wide ? 0.26 : 0.19, 0.010);
      stemLeaves(s.root, s.top, 3, { style: 'lance', length: 0.16, width: 0.08, phase: a });
      if (i < (wide ? 2 : 1)) {
        const node = lerp(s.root, s.top, 0.75);
        trumpet([node[0], node[1], node[2] + 0.018], 0.085, 0.18, 5);
      }
      trumpet([s.top[0], s.top[1] + 0.01, s.top[2] + 0.018], 0.092, 0.2, 5);
    }
  } else if (spec.habit === 'phlox') {
    baseLeaves(wide ? 10 : 8, { style: 'lance', radius: 0.43, rise: 0.2, width: 0.075, phase: 0.25 });
    const shoots = wide ? 7 : 5;
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + 0.22, s = trunk(a, 0.78 + random() * 0.12, wide ? 0.27 : 0.2, 0.008);
      stemLeaves(s.root, s.top, 2, { style: 'lance', length: 0.12, width: 0.055, phase: a });
      flowerHead([s.top[0], s.top[1] + 0.012, s.top[2] + 0.022], 0.092, 5, 'round', { centerScale: 0.14, centerMat: centerMat, tintOffset: i });
    }
  }

  const made = allParts().splice(startIndex);
  fitBox(made, row);
  const merged = mergeParts(made);
  allParts().push(...merged);
  return { materials, textures };
}
