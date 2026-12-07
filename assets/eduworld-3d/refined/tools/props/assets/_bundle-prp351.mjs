import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';
import { ORIGINALS, readGlb, sourceParts } from './_bundle-prp351-source.mjs';

// This bundle preserves the original lesson meshes verbatim: every egg, body
// segment, wing, folded hind leg, arrowhead and arrow shaft keeps its own bounds.
// Only the furniture's sharp box edges are rebuilt, from their measured bounds.
const ATLAS_ROWS = ['곤충 한살이', '01  알', '02  애벌레', '03  번데기', '04  나비', '02  약충', '03  성충', '눈으로 관찰해요'];

function colourHex(color) {
  return '#' + color.slice(0, 3).map((v) => Math.round(Math.pow(v, 1 / 2.2) * 255).toString(16).padStart(2, '0')).join('');
}

async function labelAtlas() {
  const cream = colourHex([1, 0.9386857, 0.7379104]);
  const ink = `rgb(${PALETTE.charcoal.join(',')})`;
  const border = `rgb(${PALETTE.brass.join(',')})`;
  const rows = ATLAS_ROWS.map((text, i) => `<g transform="translate(0 ${i * 64})">
    <rect x="0" y="0" width="256" height="64" fill="${cream}"/>
    <rect x="4" y="5" width="248" height="54" rx="9" fill="none" stroke="${border}" stroke-width="2"/>
    <text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 7 ? 26 : i === 0 ? 30 : 31}" fill="${ink}">${text}</text>
  </g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/>${rows}
    <rect x="272" y="16" width="32" height="32" fill="white"/>
    <path d="M281 39L295 25" fill="none" stroke="#0c0c0c" stroke-width="3" stroke-linecap="round"/>
  </svg>`, 512, 512);
}

function atlasDecal(material, row, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  // Inset by one pixel to keep adjacent atlas rows out of mipmapped labels.
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (1 + part.uvs[i] * 254) / 512;
    part.uvs[i + 1] = (row * 64 + 1 + part.uvs[i + 1] * 62) / 512;
  }
  return part;
}

function materialRegistry() {
  const materials = [], map = new Map();
  return { materials, get(color, name, metallic = 0) {
    // The output kit is matte/nonmetallic. Compensate only original metal,
    // leaving painted mint, blue, ivory and lesson colours exactly as read.
    const factor = metallic > 0.3 ? 1 - metallic : 1;
    const rgba = color.map((v, k) => k < 3 ? v * factor : v);
    const key = rgba.map((v) => v.toFixed(7)).join(',');
    if (!map.has(key)) {
      map.set(key, materials.length);
      materials.push({ name, color: rgba, ...(rgba[3] < 1 ? { alpha: 'blend' } : {}) });
    }
    return map.get(key);
  } };
}

function copyLessonPart(part, material) {
  // Original geometry is unindexed triangle soup. Deduplicate only identical
  // position/normal/UV tuples; neither triangles nor hard edges are changed.
  const positions = [], normals = [], uvs = [], indices = [], remap = new Map();
  for (const i of part.indices) {
    const key = [...part.positions[i], ...part.normals[i], ...part.uvs[i]].join(',');
    if (!remap.has(key)) {
      remap.set(key, positions.length / 3);
      positions.push(...part.positions[i]); normals.push(...part.normals[i]); uvs.push(...part.uvs[i]);
    }
    indices.push(remap.get(key));
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [...part.min], max: [...part.max] } });
}

function smoothOrganicNormals(part) {
  // Angle-weighted normals soften the original low-poly insect surfaces.
  // Positions, triangles, silhouettes and each part's measured bounds stay exact.
  const accumulated = new Map(), key = (p) => p.map((v) => v.toFixed(7)).join(',');
  const unit = (v) => { const length = Math.hypot(...v) || 1; return v.map((n) => n / length); };
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let t = 0; t < part.indices.length; t += 3) {
    const P = part.indices.slice(t, t + 3).map((i) => part.positions[i]);
    const normal = unit(cross(sub(P[1], P[0]), sub(P[2], P[0])));
    for (let i = 0; i < 3; i++) {
      const a = unit(sub(P[(i + 1) % 3], P[i])), b = unit(sub(P[(i + 2) % 3], P[i]));
      const angle = Math.acos(Math.max(-1, Math.min(1, a.reduce((sum, v, k) => sum + v * b[k], 0))));
      const id = key(P[i]), sum = accumulated.get(id) || [0, 0, 0];
      accumulated.set(id, sum.map((v, k) => v + normal[k] * angle));
    }
  }
  return { ...part, normals: part.positions.map((p) => unit(accumulated.get(key(p)))) };
}

function furniturePart(part, material) {
  const [x, y, z] = part.center, [w, h, d] = part.size;
  const isFoot = part.max[1] < 0.06, isLeg = part.material === 1;
  const radius = isFoot ? 0.006 : isLeg ? 0.003 : Math.min(0.009, h * 0.18);
  roundedBox(material, x, y, z, w, h, d, radius, { seg: 1, res: 1 });
}

function screw(material, x, y, z, radius = 0.003, facing = '+z', groove = null) {
  const axis = facing === 'up' ? 'y' : 'z';
  cylinder(material, x, y, z, radius, 0.0012, { axis, seg: 8, res: 1 });
  if (groove !== null) {
    const slot = decal(groove, x, y + (axis === 'y' ? 0.0008 : 0), z + (axis === 'z' ? 0.0008 : 0), radius * 1.15, radius * 1.15, facing);
    for (let i = 0; i < slot.uvs.length; i += 2) {
      slot.uvs[i] = (272 + slot.uvs[i] * 32) / 512;
      slot.uvs[i + 1] = (16 + slot.uvs[i + 1] * 32) / 512;
    }
  }
}

function stagePlaque(part, row, atlas, ivory, metal, groove) {
  const [x, y, z] = part.center, [w, h, d] = part.size;
  const height = Math.min(0.026, h * 0.57), width = 0.132;
  roundedBox(ivory, x, y, z + d / 2 + 0.0018, width, height, 0.0036, 0.002, { seg: 1, res: 1 });
  atlasDecal(atlas, row, x, y, z + d / 2 + 0.004, width - 0.012, height - 0.004);
  for (const side of [-1, 1]) screw(metal, x + side * 0.059, y, z + d / 2 + 0.0048, 0.0022, '+z', groove);
}

function smallDetails(parts, { frame, ivory, metal, atlas, groove }) {
  const plinths = parts.filter((p) => p.material === 0 && p.min[1] > 0.32 && p.size[0] > 0.2);
  const tall = plinths.length === 3;
  for (const p of plinths) {
    const row = tall ? (p.center[0] < -0.2 ? 1 : p.center[0] < 0.2 ? 5 : 6)
      : p.center[2] < 0 ? (p.center[0] < 0 ? 1 : 2) : (p.center[0] < 0 ? 4 : 3);
    stagePlaque(p, row, atlas, ivory, metal, groove);
    // A shallow lower panel joint on both sides reads as a removable exhibit
    // casing, while leaving its full original colour and dimensions intact.
    for (const side of [-1, 1]) box(frame, p.center[0] + side * (p.size[0] / 2 - 0.0006),
      p.min[1] + 0.006, p.center[2], 0.0018, 0.0018, p.size[2] - 0.012);
  }

  // A tabletop identification strip fits inside the existing cream margin.
  roundedBox(ivory, 0, 0.3258, 0.313, 0.40, 0.0016, 0.035, 0.0005, { seg: 1, res: 1 });
  atlasDecal(atlas, 0, -0.06, 0.3268, 0.313, 0.26, 0.031, 'up');
  atlasDecal(atlas, 7, 0.138, 0.3268, 0.313, 0.112, 0.028, 'up');
  // The same short title is readable from the reverse of the exhibit.
  roundedBox(ivory, 0, 0.3258, -0.313, 0.25, 0.0016, 0.029, 0.0005, { seg: 1, res: 1 });
  const rearTitle = atlasDecal(atlas, 0, 0, 0.3268, -0.313, 0.24, 0.026, 'up');
  transform(rearTitle, { rotY: 180, about: [0, 0.3268, -0.313] });

  // Flush top fixings, compact leg sockets, and the feet's molded sole seam.
  for (const x of [-0.493, 0.493]) for (const side of [-1, 1]) {
    cylinder(metal, x, 0.32525, side * 0.302, 0.0047, 0.0005, { seg: 8, res: 1 });
    screw(metal, x, 0.3257, side * 0.302, 0.003, 'up', groove);
    for (const z of [-0.295, 0.295]) {
      box(metal, x, 0.012, z + side * 0.0421, 0.066, 0.0015, 0.0014);
    }
  }
  for (const x of [-0.495, 0.495]) for (const z of [-0.295, 0.295]) {
    box(metal, x, 0.24, z, 0.052, 0.015, 0.052);
  }

  // Two screw heads on each stand's top retain a believable removable mount.
  for (const p of plinths) for (const side of [-1, 1]) {
    screw(metal, p.center[0] + side * (p.size[0] / 2 - 0.016), p.max[1] + 0.0002,
      p.center[2] - p.size[2] / 2 + 0.016, 0.0024, 'up', groove);
  }

  // Preserve the lesson pieces' original elevations with small specimen
  // mounting pins beneath them, rather than lowering or shrinking the lesson.
  const stem = (mat, x, z, bottom, top, radius = 0.003) => cylinder(mat, x, (bottom + top) / 2, z,
    radius, top - bottom, { seg: 6, res: 1 });
  const leaf = parts.find((p) => p.material === 2 && p.size[1] < 0.007 && p.size[0] > 0.17);
  const eggStand = plinths.find((p) => Math.abs(p.center[0] - leaf.center[0]) < 0.01 && Math.abs(p.center[2] - leaf.center[2]) < 0.01);
  for (const dx of [-0.05, 0.05]) stem(frame, leaf.center[0] + dx, leaf.center[2], eggStand.max[1], leaf.min[1] + 0.001);

  const larvae = parts.filter((p) => p.material === 2 && Math.abs(p.size[0] - 0.05) < 1e-5);
  for (const p of larvae.filter((_, i) => i % 2 === 0)) {
    const stand = plinths.find((s) => Math.abs(s.center[0] - p.center[0]) < 0.12 && Math.abs(s.center[2] - p.center[2]) < 0.01);
    stem(frame, p.center[0], p.center[2], stand.max[1], p.min[1] + 0.001);
  }
  if (tall) {
    stem(metal, 0.35, 0, 0.595, 0.641, 0.004);
  } else {
    stem(metal, -0.28, 0.17, 0.365, 0.405, 0.003);
    stem(frame, 0.24, 0.17, 0.365, 0.374, 0.003);
  }
}

function compactParts() {
  for (const p of allParts()) {
    const P = [], N = [], U = [], map = new Map(), remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const position = p.positions.slice(i * 3, i * 3 + 3), normal = p.normals.slice(i * 3, i * 3 + 3), uv = p.uvs.slice(i * 2, i * 2 + 2);
      const key = [...position, ...normal, ...uv].map((v) => v.toFixed(9)).join(',');
      if (!map.has(key)) { map.set(key, P.length / 3); P.push(...position); N.push(...normal); U.push(...uv); }
      remap[i] = map.get(key);
    }
    p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map((i) => remap[i]);
  }
}

export default async function make(row) {
  const source = readGlb(`${ORIGINALS}/${row.short}.glb`), parts = sourceParts(source);
  const registry = materialRegistry();
  for (const part of parts) {
    const metallic = part.sourceMaterial.pbrMetallicRoughness?.metallicFactor || 0;
    const mat = registry.get(part.color, `${part.sourceMaterial.name} ${part.color.slice(0, 3).map((v) => v.toFixed(5)).join('/')}`, metallic);
    // Only the fourteen/thirteen original furniture boxes are softened.
    // Dark nymph appendages (also metal) remain part of the exact source lesson.
    if (part.material === 0 || (part.material === 1 && part.max[1] < 0.26)) furniturePart(part, mat);
    else {
      const isGoldArrow = part.color[0] > 0.65 && part.color[1] > 0.4 && part.color[2] < 0.2;
      const organic = part.material === 2 && part.size[1] > 0.01 && !isGoldArrow;
      copyLessonPart(organic ? smoothOrganicNormals(part) : part, mat);
    }
  }
  const getPartMat = (predicate, name) => {
    const p = parts.find(predicate);
    return registry.get(p.color, name, p.sourceMaterial.pbrMetallicRoughness?.metallicFactor || 0);
  };
  const details = {
    frame: getPartMat((p) => p.size[0] > 1.09, 'Original display paint'),
    ivory: getPartMat((p) => p.size[0] > 1 && p.size[1] < 0.02, 'Original warm ivory'),
    metal: getPartMat((p) => p.material === 1, 'Original dark steel'),
    rubber: getPartMat((p) => p.max[1] < 0.06, 'Original rubber feet'),
    atlas: registry.materials.length,
  };
  const textures = [await labelAtlas()];
  registry.materials.push({ name: 'Shared Korean exhibit label atlas', texture: 0 });
  details.groove = registry.materials.length;
  registry.materials.push({ name: 'Recessed screw slots', color: registry.materials[details.metal].color, texture: 0 });
  smallDetails(parts, details);
  compactParts();
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials: registry.materials, textures, bake: { strength: 0.045 } };
}
