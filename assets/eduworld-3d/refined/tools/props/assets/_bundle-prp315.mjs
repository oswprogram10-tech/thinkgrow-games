import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, labelTexture, paintTexture } from '../../style.mjs';
import { bounds, readSource } from './_bundle-prp315-source.mjs';
import sharp from 'sharp';

const colorKey = p => `${p.sourceMaterial}:${p.rgb.join(',')}`;
const unit = v => { const length = Math.hypot(...v) || 1; return v.map(x => x / length); };
const linear = value => { const c = value / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };

function originalParts(source, materials, finishMean) {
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
        // Compensate the neutral finish texture so the source hue and value are retained.
        color: [...component.rgb.map((v, k) => v / 255 * factor[k] * darken / finishMean[k]), 1], texture: 1 });
    }
    component.material = mapping.get(key);
    const { center: c, size: s } = component.box;
    if (component.sourceMaterial === 0) {
      // Both blue slabs, and each other original plinth, keep their own exact bounds.
      component.cornerRadius = Math.min(0.009, s[1] * 0.12);
      component.part = roundedBox(component.material, ...c, s[0], s[1], s[2], component.cornerRadius, { seg: 2, res: 2 });
    } else {
      const uvs = [];
      for (let i = 0; i < component.positions.length; i += 3) {
        const normal = component.normals.slice(i, i + 3).map(Math.abs);
        const axes = normal[1] > Math.max(normal[0], normal[2]) ? [0, 2] : normal[0] > normal[2] ? [2, 1] : [0, 1];
        uvs.push(component.positions[i + axes[0]] / 0.18, component.positions[i + axes[1]] / 0.18);
      }
      allParts().push({ material: component.material, positions: component.positions, normals: component.normals,
        indices: component.indices, uvs, box: component.box });
    }
  }
}

function recessedBadge(base, material, s) {
  const part = base.part, z = base.box.max[2], r = base.cornerRadius;
  const [cx, cy] = base.box.center, width = 0.235 * s, height = 0.043 * s;
  const retained = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3);
    if (!tri.every(index => part.normals[index * 3 + 2] > 0.99999 && Math.abs(part.positions[index * 3 + 2] - z) < 1e-7)) retained.push(...tri);
  }
  part.indices = retained;
  const x0 = base.box.min[0] + r, x1 = base.box.max[0] - r;
  const y0 = base.box.min[1] + r, y1 = base.box.max[1] - r;
  const left = cx - width / 2, right = cx + width / 2, bottom = cy - height / 2, top = cy + height / 2;
  // Four flush strips surround a shallow recess; no sticker projects past the catalog depth.
  decal(base.material, (x0 + x1) / 2, (y0 + bottom) / 2, z, x1 - x0, bottom - y0, '+z');
  decal(base.material, (x0 + x1) / 2, (top + y1) / 2, z, x1 - x0, y1 - top, '+z');
  decal(base.material, (x0 + left) / 2, cy, z, left - x0, height, '+z');
  decal(base.material, (right + x1) / 2, cy, z, x1 - right, height, '+z');
  decal(material, cx, cy, z - 0.0002, width, height, '+z');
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
  recessedBadge(base, label, s);

  // Bolts, post sleeve, lock collar and scale remain within the original dimensions.
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    cylinder(steel, bx + dx * base.box.size[0] * 0.36, baseY + 0.001 * s, bz + dz * base.box.size[2] * 0.34,
      0.006 * s, 0.002 * s, { seg: 8, res: 2 });
  }
  const postBottom = pole.box.min[1];
  cylinder(steel, px, (baseY + postBottom) / 2, pz, pr, postBottom - baseY + 0.001 * s, { seg: 12, res: 2 });
  cylinder(steel, px, baseY + 0.009 * s, pz, pr * 1.4, 0.018 * s, { seg: 12, res: 2 });
  roundedBox(steel, px, baseY + 0.0032 * s, (pz + socket.box.center[2]) / 2,
    pr * 1.7, 0.0064 * s, Math.abs(pz - socket.box.center[2]) + pr * 1.5, 0.0025 * s, { seg: 1, res: 2 });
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
  materials.push({ name: 'Fine warm resin seams', color: [...skull.rgb.map(v => v / 255 * 0.72), 1] });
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

  // A narrow molding seam follows the source skull surface rather than changing its shape.
  const seamBottom = skull.box.center[1] + 0.027 * s, seamTop = skull.box.max[1] - 0.008 * s;
  for (let i = 0; i < 10; i++) {
    const y0 = seamBottom + (seamTop - seamBottom) * i / 10, y1 = seamBottom + (seamTop - seamBottom) * (i + 1) / 10;
    const vertices = [[nx - 0.0005 * s, y0], [nx + 0.0005 * s, y0], [nx + 0.0005 * s, y1], [nx - 0.0005 * s, y1]]
      .map(([x, y]) => [x, y, surfaceZ(skull, x, y) + 0.0002]);
    triangle(seam, [vertices[0], vertices[1], vertices[2]]);
    triangle(seam, [vertices[0], vertices[2], vertices[3]]);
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
    cylinder(bone, center[0], center[1], joint.box.max[2] - 0.0025 * s, radius, 0.006 * s, { axis: 'z', seg: 10, res: 2 });
    decal(seam, center[0], center[1], joint.box.max[2] + 0.0006 * s, radius * 1.12, 0.0014 * s, '+z');
  }

  const kneePin = components.find(p => p.sourceMaterial === 1 && p.rgb[0] === 179);
  if (kneePin) {
    // The separate demonstration knee retains its own original bronze joint and position.
    const [x, y, z] = kneePin.box.center;
    const inset = materials.length;
    materials.push({ name: 'Bronze knee-pin engraving', color: [...kneePin.rgb.map(v => v / 255 * 0.52 * 0.7), 1] });
    cylinder(kneePin.material, kneePin.box.max[0] - 0.0016 * s, y, z, 0.017 * s, 0.0044 * s,
      { axis: 'x', seg: 12, res: 2 });
    decal(inset, kneePin.box.max[0] + 0.0007 * s, y, z, 0.019 * s, 0.0025 * s, '+x');
    void x;
  }
  return { base, pole, socket, ring, skull, eyes, bone, steel, label, seam, s };
}

export default async function make(row) {
  const source = readSource(row), materials = [];
  const finish = await paintTexture(PALETTE.white, { seed: 3153, size: 128, chips: 1 });
  const { data, info } = await sharp(finish.data).raw().toBuffer({ resolveWithObject: true });
  const finishMean = [0, 0, 0];
  for (let i = 0; i < data.length; i += info.channels) for (let k = 0; k < 3; k++) {
    finishMean[k] += linear(data[i + k]) / (info.width * info.height);
  }
  originalParts(source, materials, finishMean);
  details(row, source, materials);
  const hex = rgb => `#${rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  const label = await labelTexture([
    { text: '인체 골격', size: 44, color: hex(PALETTE.charcoal) },
    { text: '과학실 · 교육용 모형', size: 25, color: hex(PALETTE.navy) },
  ], { width: 420, height: 140, paper: hex(PALETTE.cream), border: hex(PALETTE.brass), radius: 12, out: [256, 96] });
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`Skeleton point budget exceeded: ${points}`);
  return { materials, textures: [label, finish], bake: { strength: 0.04 } };
}
