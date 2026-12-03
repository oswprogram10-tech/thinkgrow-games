// Biology microscope: preserve the original U-foot, inclined arm, optics and objective layout.
// All original colours and component measurements come from this asset's own GLB.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { paintTexture, metalTexture, drawing } from '../../style.mjs';
import { readGlb, splitComponents, boundsOf } from './_bundle-prp371-source.mjs';

export default async function make(row) {
  const source = readGlb(), components = source.pieces.flatMap(splitComponents);
  const materials = [], materialIds = new Map();
  function originalMaterial(piece, vertex = 0) {
    const sourceMaterial = source.json.materials[piece.material], pbr = sourceMaterial.pbrMetallicRoughness || {};
    const metallic = pbr.metallicFactor ?? 1, correction = metallic > 0.3 ? 1 - metallic : 1;
    const color = piece.colors.slice(vertex * 3, vertex * 3 + 3).map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1) * correction);
    const key = `${piece.material}:${color.join(',')}`;
    if (!materialIds.has(key)) {
      materialIds.set(key, materials.length);
      materials.push({ name: `${sourceMaterial.name}-${materials.length}`, color: [...color, 1],
        ...(piece.material < 2 ? { texture: piece.material === 1 ? 1 : 0 } : {}) });
    }
    return materialIds.get(key);
  }
  function copyOriginal(piece) {
    const groups = new Map();
    for (let i = 0; i < piece.indices.length; i += 3) {
      const triangle = piece.indices.slice(i, i + 3), material = originalMaterial(piece, triangle[0]);
      if (!groups.has(material)) groups.set(material, { material, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
      const group = groups.get(material);
      for (const vertex of triangle) {
        if (!group.vertices.has(vertex)) {
          group.vertices.set(vertex, group.positions.length / 3);
          group.positions.push(...piece.positions.slice(vertex * 3, vertex * 3 + 3));
          group.normals.push(...piece.normals.slice(vertex * 3, vertex * 3 + 3));
          group.uvs.push(...piece.uvs.slice(vertex * 2, vertex * 2 + 2));
        }
        group.indices.push(group.vertices.get(vertex));
      }
    }
    for (const group of groups.values()) {
      delete group.vertices;
      group.box = boundsOf(group.positions);
      allParts().push(group);
    }
  }
  const rb = (material, x, y, z, w, h, d, radius = 0.003) => roundedBox(material, x, y, z, w, h, d, radius, { seg: 1, res: 1, uv: 0.2 });
  const cy = (material, x, y, z, radius, length, axis = 'y', seg = 12) => cylinder(material, x, y, z, radius, length, { axis, seg, res: 1, uv: 0.15 });

  // Soften the original rectangular castings; preserve every component's own dimensions.
  // The two long round tubes retain their measured endpoints and original 12-sided section.
  for (let i = 0; i < components.length; i++) {
    const piece = components[i], material = originalMaterial(piece), [x, y, z] = piece.box.center, [w, h, d] = piece.box.size;
    if ([4, 5, 6, 7, 8, 19, 20, 27].includes(i)) {
      rb(material, x, y, z, w, h, d, Math.min(i === 8 ? 0.004 : 0.006, h * 0.24, w * 0.15));
    } else if (i === 9 || i === 15) {
      const ends = i === 9 ? [[0, 0.30, -0.16], [0, 0.74, 0.02]] : [[0, 0.74, 0.02], [0, 0.835, 0.115]];
      const delta = ends[1].map((v, k) => v - ends[0][k]);
      const part = cy(material, x, y, z, w / 2, Math.hypot(...delta));
      transform(part, { rotX: Math.atan2(delta[2], delta[1]) * 180 / Math.PI, about: [x, y, z] });
    } else copyOriginal(piece);
  }

  const CAST = originalMaterial(components[4]), BLACK = originalMaterial(components[8]);
  const SILVER = originalMaterial(components[19]), BRASS = originalMaterial(components[18]);
  const RUBBER = originalMaterial(components[0]);

  // Small mechanical links connect the source condenser, mirror yoke, slide and clips.
  cy(BRASS, 0, 0.39, 0.02, 0.028, 0.064, 'y', 12);
  rb(BRASS, 0, 0.145, -0.061, 0.026, 0.016, 0.16, 0.003);
  for (const side of [-1, 1]) {
    rb(BLACK, side * 0.08, 0.4515, 0.02, 0.02, 0.009, 0.067, 0.002);
    cy(SILVER, side * 0.125, 0.455, -0.006, 0.011, 0.018, 'y', 10);
    rb(SILVER, side * 0.108, 0.466, 0.08, 0.06, 0.008, 0.018, 0.002);
    cy(BLACK, side * 0.125, 0.473, -0.006, 0.0058, 0.002, 'y', 10);
  }

  // Focus wheels: inset hubs, a fine adjustment centre, and coarse grip flutes.
  for (const side of [-1, 1]) {
    cy(BLACK, side * 0.1708, 0.58, -0.07, 0.026, 0.0024, 'x', 16);
    cy(SILVER, side * 0.1725, 0.58, -0.07, 0.018, 0.002, 'x', 16);
    cy(BLACK, side * 0.174, 0.58, -0.07, 0.005, 0.002, 'x', 10);
    for (let j = 0; j < 10; j++) {
      const angle = j * Math.PI / 5;
      const grip = box(BLACK, side * 0.114, 0.58 + Math.cos(angle) * 0.039, -0.07 + Math.sin(angle) * 0.039, 0.062, 0.0022, 0.0034);
      transform(grip, { rotX: angle * 180 / Math.PI, about: [side * 0.114, 0.58 + Math.cos(angle) * 0.039, -0.07 + Math.sin(angle) * 0.039] });
    }
    // Chrome screw heads sit in the rear casting and the stage's front corners.
    cy(SILVER, side * 0.049, 0.175, -0.201, 0.0075, 0.002, 'z', 10);
    cy(SILVER, side * 0.164, 0.449, 0.171, 0.006, 0.002, 'y', 10);
  }

  // A raised iris lever and retaining collar, both within the original condenser envelope.
  cy(BLACK, 0, 0.286, 0.02, 0.052, 0.004, 'y', 12);
  rb(BRASS, 0.042, 0.29, 0.055, 0.035, 0.006, 0.012, 0.0015);
  transform(cy(SILVER, 0, 0.741, 0.021, 0.041, 0.007, 'y', 12), { rotX: 45, about: [0, 0.741, 0.021] });

  const PRINT = materials.length;
  materials.push({ name: 'Microscope-Korean-inventory-and-calibrations', texture: 2, alpha: 'mask' });
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <g fill="#dce4e6" font-family="Noto Sans CJK KR, WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <text x="128" y="43" font-size="34" font-weight="700">현미경</text>
      <text x="128" y="75" font-size="19">과학실 · 01</text>
      <text x="334" y="38" font-size="25" font-weight="700">10×</text>
      <text x="425" y="38" font-size="20">초점</text>
      <text x="306" y="92" font-size="22">4×</text><text x="386" y="92" font-size="22">10×</text><text x="470" y="92" font-size="22">40×</text>
      <g stroke="#b5c0c6" stroke-width="2">
        ${Array.from({ length: 25 }, (_, i) => `<path d="M${14 + i * 20} 151v${i % 5 ? 9 : 18}"/>`).join('')}
      </g>
      <text x="14" y="189" font-size="16">0</text><text x="214" y="189" font-size="16">10</text><text x="414" y="189" font-size="16">20</text>
      <g stroke="#28333c" stroke-width="5"><path d="M30 226h30M86 226h30M150 226h30"/></g>
    </g></svg>`, 512, 256);
  function print(x, y, z, w, h, facing, rect, rotation) {
    const part = decal(PRINT, x, y, z, w, h, facing);
    const [rx, ry, rw, rh] = rect;
    part.uvs = part.uvs.map((v, i) => i % 2 ? (ry + v * rh) / 256 : (rx + v * rw) / 512);
    if (rotation) transform(part, { ...rotation, about: [x, y, z] });
    return part;
  }
  print(0.245, 0.0764, 0.139, 0.116, 0.043, 'up', [0, 0, 256, 90]);
  print(0, 0.435, 0.2014, 0.252, 0.022, '+z', [0, 143, 512, 54]);
  print(0, 0.766, 0.106, 0.044, 0.024, '+z', [282, 4, 104, 43], { rotX: 45 });
  print(0, 0.51, 0.0444, 0.025, 0.012, '+z', [270, 64, 72, 34]);
  print(-0.045, 0.515, 0.0404, 0.024, 0.011, '+z', [350, 64, 72, 34]);
  print(0.045, 0.515, 0.0404, 0.024, 0.011, '+z', [434, 64, 72, 34]);
  for (const side of [-1, 1]) {
    print(side * 0.1738, 0.58, -0.07, 0.027, 0.011, side > 0 ? '+x' : '-x', [390, 9, 76, 35]);
    print(side * 0.125, 0.4745, -0.006, 0.009, 0.006, 'up', [20, 213, 48, 25]);
    print(side * 0.049, 0.175, -0.2025, 0.009, 0.006, '-z', [20, 213, 48, 25]);
  }

  // Exact catalogue bounds, centred on x/z, with the original four pads on the floor.
  const built = boundsOf(allParts().filter(p => !p.decal).flatMap(p => p.positions));
  const scale = [row.w / built.size[0], row.h / built.size[1], row.d / built.size[2]];
  const center = [built.center[0], built.min[1], built.center[2]];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const normal = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]);
      const length = Math.hypot(...normal) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = normal[k] / length;
    }
    part.box = boundsOf(part.positions);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`Microscope point budget exceeded: ${points}`);
  console.log(`Microscope geometry: ${points} points, 3 textures; original steel/brass metallic compensation 0.32.`);
  return { materials, textures: [await paintTexture([255, 255, 255], { size: 128, chips: 1, seed: 371 }),
    await metalTexture([255, 255, 255], { size: 128, seed: 371 }), atlas], bake: { strength: 0.12 } };
}
