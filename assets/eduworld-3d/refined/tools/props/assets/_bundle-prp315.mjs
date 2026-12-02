import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, labelTexture } from '../../style.mjs';
import { bounds, readSource } from './_bundle-prp315-source.mjs';

const colorKey = p => `${p.sourceMaterial}:${p.rgb.join(',')}`;
const unit = v => { const length = Math.hypot(...v) || 1; return v.map(x => x / length); };

function originalParts(source, materials) {
  const mapping = new Map();
  for (const component of source.components) {
    const key = colorKey(component);
    if (!mapping.has(key)) {
      const definition = source.json.materials[component.sourceMaterial];
      const pbr = definition.pbrMetallicRoughness, metallic = pbr.metallicFactor || 0;
      const darken = metallic > 0.3 ? 1 - metallic : 1;
      const factor = pbr.baseColorFactor || [1, 1, 1, 1];
      mapping.set(key, materials.length);
      materials.push({ name: `${definition.name} original ${component.rgb.join('-')}`,
        color: [...component.rgb.map((v, k) => v / 255 * factor[k] * darken), 1] });
    }
    component.material = mapping.get(key);
    const { center: c, size: s } = component.box;
    if (component.sourceMaterial === 0) {
      // Both blue slabs, and each other original plinth, keep their own exact bounds.
      roundedBox(component.material, ...c, s[0], s[1], s[2], Math.min(0.009, s[1] * 0.12), { seg: 2, res: 2 });
    } else {
      allParts().push({ material: component.material, positions: component.positions, normals: component.normals,
        indices: component.indices, uvs: new Array(component.positions.length / 3 * 2).fill(0), box: component.box });
    }
  }
}

function surfaceZ(component, x, y) {
  let z = -Infinity;
  for (let i = 0; i < component.indices.length; i += 3) {
    const [a, b, c] = component.indices.slice(i, i + 3).map(index => component.positions.slice(index * 3, index * 3 + 3));
    const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(denominator) < 1e-12) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / denominator;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / denominator;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) z = Math.max(z, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
  }
  return Number.isFinite(z) ? z : component.box.max[2];
}

function triangle(material, vertices) {
  const positions = vertices.flat(), ab = vertices[1].map((v, k) => v - vertices[0][k]), ac = vertices[2].map((v, k) => v - vertices[0][k]);
  const normal = unit([ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]]);
  allParts().push({ material, positions, normals: [...normal, ...normal, ...normal], uvs: [0, 0, 0, 1, 1, 0], indices: [0, 1, 2], box: bounds(positions), decal: true });
}

function details(row, source, materials) {
  const components = source.components;
  const base = components.find(p => p.sourceMaterial === 0 && p.box.min[1] < 0.001);
  const pole = components.find(p => p.sourceMaterial === 1 && p.box.size[1] > row.h * 0.7);
  const socket = components.find(p => p.sourceMaterial === 1 && p.box.min[1] < 0.08);
  const ring = components.find(p => p.sourceMaterial === 1 && p.box.size[0] > 0.2 && p.box.size[1] < 0.05);
  const skull = components.find(p => p.sourceMaterial === 2 && p.box.max[1] > row.h - 0.001);
  const eyes = components.filter(p => p.sourceMaterial === 2 && p.rgb[0] < 40);
  const s = row.h / 1.6, steel = pole.material, bone = skull.material;
  const [bx, , bz] = base.box.center, baseY = base.box.max[1];
  const [px, , pz] = pole.box.center, pr = pole.box.size[0] / 2;

  const label = materials.length;
  materials.push({ name: 'Shared Korean classroom identification', texture: 0 });
  decal(label, bx, base.box.center[1], base.box.max[2] + 0.0003, 0.235 * s, 0.043 * s, '+z');

  // Bolts, post sleeve, lock collar and scale remain within the original dimensions.
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    cylinder(steel, bx + dx * base.box.size[0] * 0.36, baseY + 0.001 * s, bz + dz * base.box.size[2] * 0.34,
      0.006 * s, 0.002 * s, { seg: 8, res: 2 });
  }
  const postBottom = pole.box.min[1];
  cylinder(steel, px, (baseY + postBottom) / 2, pz, pr, postBottom - baseY + 0.001 * s, { seg: 12, res: 2 });
  cylinder(steel, px, baseY + 0.009 * s, pz, pr * 1.4, 0.018 * s, { seg: 12, res: 2 });
  const collarY = ring.box.center[1] - 0.105 * s;
  cylinder(steel, px, collarY, pz, pr * 1.34, 0.022 * s, { seg: 12, res: 2 });
  cylinder(steel, px + pr * 1.8, collarY, pz, 0.007 * s, pr * 1.8, { axis: 'x', seg: 8, res: 2 });
  const scaleTop = ring.box.min[1] - 0.04 * s;
  for (let i = 0; i < 7; i++) {
    decal(bone, px, scaleTop - i * 0.032 * s, pole.box.max[2] + 0.0002, (i % 3 === 0 ? 0.013 : 0.008) * s, 0.002 * s, '+z');
  }
  cylinder(ring.material, ring.box.max[0] + 0.004 * s, ring.box.center[1], ring.box.center[2],
    0.007 * s, 0.01 * s, { axis: 'x', seg: 8, res: 2 });

  // Embed a small nasal recess in the original face, following its actual triangles.
  const nx = skull.box.center[0], ny = eyes[0].box.center[1] - 0.038 * s;
  triangle(eyes[0].material, [[nx - 0.007 * s, ny - 0.007 * s], [nx + 0.007 * s, ny - 0.007 * s], [nx, ny + 0.007 * s]]
    .map(([x, y]) => [x, y, surfaceZ(skull, x, y) + 0.0004]));
  const seam = materials.length;
  materials.push({ name: 'Fine warm resin seams', color: [...materials[bone].color.slice(0, 3).map(v => v * 0.72), 1] });
  const paper = materials.length;
  materials.push({ name: 'Ivory identification plate', color: [...PALETTE.cream.map(v => v / 255), 1] });

  // A readable top plate uses the same Korean label texture in every variant.
  const plateZ = base.box.max[2] - 0.071 * s;
  roundedBox(paper, bx, baseY + 0.0012 * s, plateZ, 0.27 * s, 0.0024 * s, 0.094 * s, 0.001,
    { seg: 1, res: 2 });
  decal(label, bx, baseY + 0.0025 * s, plateZ, 0.249 * s, 0.083 * s, 'up');
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    decal(eyes[0].material, bx + dx * base.box.size[0] * 0.36, baseY + 0.0021 * s,
      bz + dz * base.box.size[2] * 0.34, 0.007 * s, 0.0013 * s, 'up');
  }

  // Keep the source skull and torso sizes; fill only the original cervical gap.
  const spine = components.find(p => p.sourceMaterial === 2 && p.box.size[1] > 0.4 * s && p.box.size[0] < 0.05 * s);
  const neckBottom = spine.box.max[1] - 0.006 * s, neckTop = skull.box.min[1] + 0.017 * s;
  const neckZ = spine.box.center[2];
  cylinder(bone, nx, (neckBottom + neckTop) / 2, neckZ, 0.0115 * s, neckTop - neckBottom, { seg: 10, res: 2 });
  for (let i = 0; i < 7; i++) {
    cylinder(bone, nx, neckBottom + (neckTop - neckBottom) * (i + 0.5) / 7, neckZ,
      0.0168 * s, 0.009 * s, { seg: 10, res: 2 });
  }

  // Fine tooth divisions stay on the existing jaw's front plane.
  const jaw = components.find(p => p.sourceMaterial === 2 && p.positions.length === 24 && p.box.min[1] > row.h - 0.22 * s);
  const jawY = jaw.box.center[1] + 0.004 * s, jawZ = jaw.box.max[2] + 0.0003;
  decal(seam, nx, jawY, jawZ, jaw.box.size[0] * 0.78, 0.0013 * s, '+z');
  for (const offset of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) {
    decal(seam, nx + offset * 0.011 * s, jawY, jawZ + 0.00005, 0.001 * s, 0.011 * s, '+z');
  }

  // Resin joint caps fit inside the original joint silhouettes, with shallow pin slots.
  const usedJoints = new Set();
  for (const joint of components) {
    const size = joint.box.size, center = joint.box.center;
    if (joint.sourceMaterial !== 2 || size[0] < 0.049 * s || size[0] > 0.081 * s || Math.max(...size) - Math.min(...size) > 0.0002) continue;
    const key = center.map(v => v.toFixed(4)).join(',');
    if (usedJoints.has(key)) continue;
    usedJoints.add(key);
    const radius = size[0] * 0.18;
    cylinder(bone, center[0], center[1], joint.box.max[2] - 0.0002, radius, 0.002 * s, { axis: 'z', seg: 10, res: 2 });
    decal(seam, center[0], center[1], joint.box.max[2] + 0.0009, radius * 1.12, 0.0014 * s, '+z');
  }
  return { base, pole, socket, ring, skull, eyes, bone, steel, label, seam, s };
}

export default async function make(row) {
  const source = readSource(row), materials = [];
  originalParts(source, materials);
  details(row, source, materials);
  const hex = rgb => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const label = await labelTexture([
    { text: '인체 골격', size: 44, color: hex(PALETTE.charcoal) },
    { text: '과학실 · 교육용 모형', size: 25, color: hex(PALETTE.navy) },
  ], { width: 420, height: 140, paper: hex(PALETTE.cream), border: hex(PALETTE.brass), radius: 12, out: [256, 96] });
  return { materials, textures: [label], bake: { strength: 0.07 } };
}
