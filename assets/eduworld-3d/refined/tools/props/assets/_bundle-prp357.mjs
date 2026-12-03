// Both catalogue variants share construction, while every main colour and lesson mesh
// comes from that variant's own original GLB. No educational pattern is redrawn.
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { drawing, paintTexture, PALETTE } from '../../style.mjs';
import { originalParts } from './_bundle-prp357-source.mjs';

const EPS = 1e-5;
const near = (a, b) => Math.abs(a - b) < EPS;
const colourKey = c => c.map(v => v.toFixed(6)).join(',');
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function ellipsoid(material, center, radii, rings = 4, sides = 8) {
  const P = [], N = [], U = [], I = [];
  const vertex = (unit, u, v) => {
    P.push(...unit.map((value, i) => center[i] + radii[i] * value));
    const normal = unit.map((value, i) => value / radii[i]), length = Math.hypot(...normal);
    N.push(...normal.map(value => value / length)); U.push(u, v);
  };
  vertex([0, 1, 0], 0.5, 0);
  for (let j = 1; j < rings; j++) for (let k = 0; k < sides; k++) {
    const t = Math.PI * j / rings, a = 2 * Math.PI * k / sides;
    const unit = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    vertex(unit, k / sides, j / rings);
  }
  const bottom = P.length / 3;
  vertex([0, -1, 0], 0.5, 1);
  for (let k = 0; k < sides; k++) {
    const a = 1 + k, next = 1 + (k + 1) % sides;
    I.push(0, next, a);
    for (let j = 0; j < rings - 2; j++) {
      const b = a + j * sides, c = next + j * sides;
      I.push(b, c, c + sides, b, c + sides, b + sides);
    }
    I.push(bottom, a + (rings - 2) * sides, next + (rings - 2) * sides);
  }
  return mesh(material, P, N, U, I);
}

// Original GLBs duplicate each triangle's vertices. Weld only within one physical
// part; smoothing ellipsoids changes normals while retaining every source position.
function copyPart(source, material, smooth = false, ceramic = false) {
  const P = [], N = [], U = [], I = [], vertices = new Map();
  for (const i of source.indices) {
    const position = source.P[i];
    let normal = source.N[i];
    if (smooth) {
      normal = position.map((v, k) => (v - source.center[k]) / Math.max(EPS, source.size[k] ** 2));
      const len = Math.hypot(...normal) || 1;
      normal = normal.map(v => v / len);
    }
    const key = [...position, ...normal].map(v => v.toFixed(6)).join(',');
    if (!vertices.has(key)) {
      vertices.set(key, P.length / 3);
      P.push(...position); N.push(...normal);
      U.push(ceramic ? Math.atan2(position[2] - source.center[2], position[0] - source.center[0]) / (Math.PI * 2) + 0.5 : 0,
        ceramic ? (position[1] - source.min[1]) / source.size[1] : 0);
    }
    I.push(vertices.get(key));
  }
  return mesh(material, P, N, U, I);
}

function rod(material, a, b, radius, sides = 6) {
  const delta = b.map((v, k) => v - a[k]), length = Math.hypot(...delta);
  const center = a.map((v, k) => (v + b[k]) / 2);
  const part = cylinder(material, ...center, radius, length, { seg: sides, res: 1 });
  transform(part, { about: center, rotX: Math.atan2(delta[2], delta[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(delta[0], Math.hypot(delta[1], delta[2])) * 180 / Math.PI });
  return part;
}

function atlasDecal(material, x, y, z, width, height, tile, facing = 'up') {
  const part = decal(material, x, y, z, width, height, facing);
  const [u, v, w, h] = tile;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = u + part.uvs[i] * w; part.uvs[i + 1] = v + part.uvs[i + 1] * h;
  }
  return part;
}

async function sharedTextures() {
  const paper = hex(PALETTE.ivory), ink = hex(PALETTE.navy), border = hex(PALETTE.sand);
  const text = (x, y, size, value) => `<text x="${x}" y="${y}" font-family="Noto Sans CJK KR, WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${ink}">${value}</text>`;
  return [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${paper}"/>
    <rect x="4" y="4" width="504" height="104" rx="12" fill="none" stroke="${border}" stroke-width="3"/>
    ${text(256, 73, 48, '꽃가루받이')}
    <path d="M8 126H504 M256 132V248" stroke="${border}" stroke-width="2"/>
    ${text(128, 184, 30, '관찰 꽃')}${text(128, 222, 20, 'SCIENCE')}
    ${text(384, 184, 30, '관찰 모형')}${text(384, 222, 20, 'SCIENCE')}
  </svg>`, 512, 256), await paintTexture([255, 255, 255], { size: 128, seed: 357, chips: 1 })];
}

export default async function make(row) {
  const source = originalParts(row.short), beeVariant = row.short.endsWith('003');
  const materials = [], materialIndices = new Map();
  function materialOf(part) {
    const key = `${part.material}:${colourKey(part.color)}`;
    if (!materialIndices.has(key)) {
      // Metallic source paints need a darker diffuse equivalent in the matte writer.
      const factor = part.metal > 0.3 ? 1 - part.metal : 1;
      const color = part.color.map((v, i) => i < 3 ? v * factor : v);
      const ceramic = part.material === 'EduPaintWood' && near(part.color[0], 0.584078);
      materialIndices.set(key, materials.length);
      materials.push({ name: `${part.material} source ${colourKey(part.color)}`, color, ...(ceramic ? { texture: 1 } : {}) });
    }
    return materialIndices.get(key);
  }

  const first = predicate => {
    const value = source.find(predicate); if (!value) throw Error(`Missing original part for ${row.short}`); return value;
  };
  const ivory = first(p => near(p.color[0], 1));
  const terra = first(p => p.material === 'EduPaintWood' && near(p.size[1], 0.12));
  const leaf = first(p => p.material === 'EduLearningDetails' && near(p.color[0], 0.21586));
  const stem = first(p => p.material === 'EduLearningDetails' && near(p.size[1], 0.25042));
  const pollen = first(p => near(p.color[0], 0.896269));
  const soil = first(p => near(p.size[1], 0.003));
  const dark = first(p => p.material === 'EduPaintWood' && near(p.size[1], 0.055));
  const petal = first(p => near(p.size[0], 0.18));
  const mIvory = materialOf(ivory), mTerra = materialOf(terra), mLeaf = materialOf(leaf), mStem = materialOf(stem);
  const mPollen = materialOf(pollen), mSoil = materialOf(soil), mDark = materialOf(dark), mPetal = materialOf(petal);

  for (const part of source) {
    const material = materialOf(part);
    const boxPart = part.material === 'EduPaintWood' && (near(part.size[1], 0.055) || near(part.size[1], 0.065) || near(part.size[1], 0.012));
    const leg = part.material === 'EduMetal' && near(part.size[1], 0.18);
    const stripe = part.material === 'EduLearningDetails' && near(part.size[0], 0.012) && near(part.size[1], 0.065);
    if (boxPart && near(part.size[1], 0.065)) {
      // The source apron gains a shallow inset for its identification plate. Its
      // outer x/z extents and original frame colour remain exactly unchanged.
      roundedBox(material, 0, part.center[1], -0.002, part.size[0], part.size[1], part.size[2] - 0.004, 0.004, { seg: 1, res: 2 });
      for (const side of [-1, 1]) box(material, side * 0.345, 0.25, 0.348, 0.31, 0.065, 0.004);
      for (const y of [0.2225, 0.2775]) box(material, 0, y, 0.348, 0.38, 0.010, 0.004);
    } else if (boxPart || leg || stripe) {
      const radius = leg ? 0.003 : stripe ? 0.0035 : near(part.size[1], 0.012) ? 0.003 : 0.004;
      roundedBox(material, ...part.center, ...part.size, radius, { seg: 1, res: 2 });
    } else {
      const organic = part.material === 'EduLearningDetails' && (part.indices.length / 3 === 120 || part.indices.length / 3 === 48 || part.indices.length / 3 === 36);
      copyPart(part, material, organic, part.material === 'EduPaintWood');
    }
  }

  const label = materials.push({ name: 'Shared Korean science labels', texture: 0 }) - 1;
  box(mIvory, 0, 0.25, 0.347, 0.35, 0.040, 0.0015);
  atlasDecal(label, 0, 0.25, 0.3485, 0.35, 0.040, [0, 0, 1, 112 / 256], '+z');

  // Flush corner fasteners and moulded rubber sleeves stay inside the source bounds.
  const screws = [[-0.46, -0.31], [-0.46, 0.31], [0.46, -0.31], [0.46, 0.31]];
  for (const [x, z] of screws) {
    cylinder(mDark, x, 0.2957, z, 0.006, 0.0014, { seg: 8, res: 1 });
    box(mIvory, x, 0.2965, z, 0.007, 0.0008, 0.0012);
  }
  for (const foot of source.filter(p => p.material === 'EduPaintWood' && near(p.size[1], 0.055))) {
    // A thin mould seam across each front face of the original block foot.
    box(mDark, foot.center[0], 0.014, foot.max[2] - 0.0003, 0.068, 0.002, 0.001);
  }

  for (const planter of source.filter(p => p.material === 'EduPaintWood' && near(p.size[1], 0.12))) {
    const [x, , z] = planter.center;
    // Turned clay foot ring and lip line, without changing the pot's source outline.
    cylinder(mTerra, x, 0.310, z, 0.055, 0.005, { seg: 10, res: 1 });
    roundedBox(mTerra, x, 0.358, z + 0.0715, 0.066, 0.034, 0.013, 0.002, { seg: 1, res: 1 });
    atlasDecal(label, x, 0.358, z + 0.079, 0.062, 0.030, [0, 0.5, 0.5, 0.5], '+z');
    for (const [dx, dz, radius] of [[-0.031, 0.024, 0.006], [0.034, 0.017, 0.005], [-0.013, -0.041, 0.0045], [0.017, -0.025, 0.005]]) {
      ellipsoid(mSoil, [x + dx, 0.434, z + dz], [radius, radius * 0.45, radius * 0.8], 3, 6);
    }
    // Bridge the small original gap below the calyx using the original stalk radius.
    rod(mStem, [x + 0.015, 0.671, z], [x, 0.717, z], 0.0065, 7);
  }

  // Raised midribs follow, rather than replace, all of the source leaves.
  for (const p of source.filter(p => p.material === 'EduLearningDetails' && p.size[0] > 0.08 && p.size[0] < 0.11 && near(p.color[0], leaf.color[0]))) {
    const outward = p.center[0] < (beeVariant ? Math.round(p.center[0] / 0.25) * 0.25 : 0) ? -1 : 1;
    const a = [p.center[0] - outward * p.size[0] * 0.35, p.center[1] + 0.004, p.center[2] + 0.007];
    const b = [p.center[0] + outward * p.size[0] * 0.35, p.center[1] + 0.014, p.center[2] + 0.002];
    rod(mStem, a, b, 0.001, 5);
  }

  // Anthers retain the original six positions per flower. Tiny pollen dimples are
  // shallow additions on the front surface, all within the original cap bounds.
  for (const cap of source.filter(p => near(p.size[0], 0.034) && near(p.size[1], 0.034))) {
    for (const side of [-1, 1]) ellipsoid(mPollen,
      [cap.center[0] + side * 0.0045, cap.center[1] + 0.002, cap.center[2] + 0.0152], [0.0025, 0.0045, 0.0014], 3, 6);
  }

  if (beeVariant) {
    const support = first(p => p.material === 'EduMetal' && near(p.size[1], 0.53));
    const mMetal = materialOf(support);
    cylinder(mMetal, 0, 0.299, 0.1, 0.014, 0.007, { seg: 10, res: 1 });
    // Side eyes sit on the original horizontal yellow body; wings and stripes keep
    // exactly their original sizes, colours, and orientation.
    for (const side of [-1, 1]) ellipsoid(mDark, [0.044, 0.836, 0.1 + side * 0.020], [0.003, 0.004, 0.003], 3, 6);
    for (const side of [-1, 1]) rod(mDark, [0.041, 0.846, 0.1 + side * 0.012], [0.055, 0.856, 0.1 + side * 0.015], 0.0012, 5);
  } else {
    // The separate enlarged green ovary and its three cream ovules retain the
    // original positions. A small base label identifies this removable lesson piece.
    atlasDecal(label, 0.25, 0.2965, 0.253, 0.115, 0.045, [0.5, 0.5, 0.5, 0.5]);
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: point budget exceeded: ${points}`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.08 } };
}
