import { allParts, box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';
import { bounds, readModel, SOURCE } from './_bundle-prp349-source.mjs';

const normalize = (v) => { const length = Math.hypot(...v) || 1; return v.map((x) => x / length); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const hex = (color) => `#${color.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`;

// Weld only duplicate triangle corners. Every lesson vertex and every triangle stays
// at its own source location; smooth normals soften the original octagonal tubes.
function copyOriginal(part, heightScale, materialFor) {
  const groups = new Map();
  for (let t = 0; t < part.indices.length; t += 3) {
    const sourceIndices = part.indices.slice(t, t + 3), colorVertex = sourceIndices[0];
    const color = part.colors.slice(colorVertex * part.colorWidth, (colorVertex + 1) * part.colorWidth);
    const material = materialFor(part.material, color);
    if (!groups.has(material)) groups.set(material, { material, positions: [], indices: [], map: new Map() });
    const group = groups.get(material);
    for (const index of sourceIndices) {
      const point = part.positions.slice(index * 3, index * 3 + 3); point[1] *= heightScale;
      const key = point.map((v) => Math.round(v * 1e7)).join(',');
      if (!group.map.has(key)) { group.map.set(key, group.positions.length / 3); group.positions.push(...point); }
      group.indices.push(group.map.get(key));
    }
  }
  for (const group of groups.values()) {
    const normals = group.positions.map(() => 0);
    for (let i = 0; i < group.indices.length; i += 3) {
      const [a, b, c] = group.indices.slice(i, i + 3).map((index) => index * 3);
      const ab = [0, 1, 2].map((k) => group.positions[b + k] - group.positions[a + k]);
      const ac = [0, 1, 2].map((k) => group.positions[c + k] - group.positions[a + k]);
      const normal = cross(ab, ac);
      for (const vertex of [a, b, c]) for (let k = 0; k < 3; k++) normals[vertex + k] += normal[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...normalize(normals.slice(i, i + 3)));
    allParts().push({ material: group.material, positions: group.positions, indices: group.indices, normals,
      uvs: Array(group.positions.length / 3 * 2).fill(0), box: bounds(group.positions) });
  }
}

export default async function make(row) {
  const source = readModel(`${SOURCE}/${row.short}.glb`);
  const originalHeight = Math.max(...source.parts.map((part) => part.box.max[1]));
  const heightScale = row.h / originalHeight;
  const materials = [], materialMap = new Map();
  const materialFor = (index, vertexColor) => {
    const pbr = source.gltf.materials[index].pbrMetallicRoughness;
    const base = pbr.baseColorFactor || [1, 1, 1, 1];
    const metallic = pbr.metallicFactor || 0;
    const shade = metallic > 0.3 ? 1 - metallic : 1;
    const rgba = [0, 1, 2, 3].map((k) => (vertexColor[k] ?? 1) * base[k] * (k < 3 ? shade : 1));
    const key = `${index}:${rgba.join(',')}`;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `${source.gltf.materials[index].name} ${hex(rgba)}`, color: rgba });
    }
    return materialMap.get(key);
  };

  const sourceBase = source.parts.find((part) => part.material === 0);
  const baseColor = sourceBase.colors.slice(0, sourceBase.colorWidth);
  const baseMaterial = materialFor(0, baseColor), baseHeight = sourceBase.box.max[1] * heightScale;
  roundedBox(baseMaterial, 0, baseHeight / 2, 0, row.w, baseHeight, row.d, 0.008, { seg: 2, res: 0.25 });

  // Preserve each original support (including variant 002's small brackets) and
  // both colored strands/base pairs, rather than estimating a new helix pattern.
  for (const part of source.parts) if (part !== sourceBase) copyOriginal(part, heightScale, materialFor);

  const sourceMetal = source.parts.find((part) => part.material === 1);
  const steel = materialFor(1, sourceMetal.colors.slice(0, sourceMetal.colorWidth));
  // A short rear-facing socket joins the offset rod to the original bottom post.
  // It is rung-thick; the full-height rod retains its exact original envelope.
  cylinder(steel, 0, 0.1938461538 * heightScale, -0.0376923077, 0.0129230769, 0.0753846154,
    { axis: 'z', seg: 12, res: 1 });

  const slot = materials.length;
  materials.push({ name: 'Recessed screw slots', color: [...PALETTE.charcoal.map((v) => v / 255 * 0.44), 1] });
  const socketSeam = materials.length;
  materials.push({ name: 'Fine machined socket seams', color: materials[steel].color.map((v, k) => k < 3 ? v * 0.83 : v) });
  // Two fine turned seams and a small hexagonal locking screw finish the short
  // bottom socket. They never broaden the long rod or cover a base pair.
  for (const y of [baseHeight + 0.016, 0.182 * heightScale]) {
    cylinder(socketSeam, 0, y, 0, 0.03780, 0.0013, { axis: 'y', seg: 16, res: 1, caps: false });
  }
  cylinder(steel, 0, 0.144 * heightScale, 0.0374, 0.0046, 0.0024, { axis: 'z', seg: 6, res: 1 });
  box(slot, 0, 0.144 * heightScale, 0.03872, 0.0054, 0.0010, 0.00022);
  // Flush corner fasteners with cross recesses, kept inside the colored slab.
  for (const x of [-0.285, 0.285]) for (const z of [-0.218, 0.218]) {
    cylinder(steel, x, baseHeight - 0.0007, z, 0.0085, 0.0024, { axis: 'y', seg: 12, res: 1 });
    box(slot, x, baseHeight + 0.00055, z, 0.010, 0.0002, 0.0014);
    box(slot, x, baseHeight + 0.00055, z, 0.0014, 0.0002, 0.010);
  }

  // A small printed school-equipment plate sits on the base, so neither the
  // footprint nor any of the original colored helix surfaces is changed.
  const ink = hex(materials[steel].color), paper = hex(PALETTE.cream.map((v) => v / 255));
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="200" viewBox="0 0 512 200">
    <rect width="512" height="136" rx="12" fill="${paper}"/>
    <rect x="6" y="6" width="500" height="124" rx="9" fill="none" stroke="${ink}" stroke-width="3"/>
    <text x="256" y="66" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="48" font-weight="bold" fill="${ink}">DNA 이중 나선</text>
    <text x="256" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="26" fill="${ink}">두 가닥의 구조를 관찰해요</text>
    <rect y="136" width="512" height="64" fill="${paper}"/>
    <path d="M8 143H504V193H8Z" fill="none" stroke="${ink}" stroke-width="2"/>
    <text x="256" y="178" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="32" fill="${ink}">과학실 · 관찰 교구</text>
  </svg>`;
  const labelMaterial = materials.length;
  materials.push({ name: 'Korean teaching-equipment plate', texture: 0 });
  const textures = [await drawing(labelSvg, 512, 200)];
  const nameplate = decal(labelMaterial, 0, baseHeight + 0.0008, 0.180, 0.330, 0.08766, 'up');
  nameplate.uvs = [0, 0.68, 1, 0.68, 1, 0, 0, 0];
  const inventory = decal(labelMaterial, 0.167, baseHeight + 0.0008, -0.205, 0.164, 0.0205, 'up');
  inventory.uvs = [0, 1, 1, 1, 1, 0.68, 0, 0.68];
  // Four small round plate rivets are separate from the platform's cross screws.
  for (const x of [-0.156, 0.156]) for (const z of [0.143, 0.217]) {
    cylinder(steel, x, baseHeight + 0.00085, z, 0.0019, 0.0012, { axis: 'y', seg: 8, res: 1 });
  }

  return { materials, textures, bake: { strength: 0.02 } };
}
