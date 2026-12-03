import { allParts, box, decal, roundedBox, svgTexture } from '../../kit.mjs';

const IVORY = [1.00000, 0.93869, 0.73791, 1];
const MINT = [0.21586, 0.47353, 0.31399, 1];
const BLUE = [0.08900, 0.34700, 0.63100, 1];
const NAVY = [0.03434 * 0.52, 0.07036 * 0.52, 0.12477 * 0.52, 1];
const CHARCOAL = [0.03955, 0.05448, 0.06848, 1];
const ORANGE = [0.83077, 0.37626, 0.13843, 1];
const DEEP_GREEN = [0.13000, 0.35600, 0.19800, 1];
const AMBER = [0.70100, 0.46800, 0.15000, 1];

const addPart = (material, positions, normals, uvs, indices) => {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
};

function ellipsoid(material, x, y, z, w, h, d, rings = 8, sides = 12) {
  const P = [], N = [], U = [], I = [];
  for (let r = 0; r <= rings; r++) {
    const phi = -Math.PI / 2 + (Math.PI * r) / rings;
    const cp = Math.cos(phi), sp = Math.sin(phi);
    for (let s = 0; s <= sides; s++) {
      const theta = (Math.PI * 2 * s) / sides, ct = Math.cos(theta), st = Math.sin(theta);
      const nx = cp * ct, ny = sp, nz = cp * st;
      P.push(x + nx * w / 2, y + ny * h / 2, z + nz * d / 2);
      const n = [nx / w, ny / h, nz / d], len = Math.hypot(...n) || 1;
      N.push(...n.map((v) => v / len)); U.push(s / sides, r / rings);
    }
  }
  for (let r = 0; r < rings; r++) for (let s = 0; s < sides; s++) {
    const a = r * (sides + 1) + s, b = a + sides + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  addPart(material, P, N, U, I);
}

function rod(material, a, b, radius = 0.008, sides = 7) {
  const axis = b.map((v, i) => v - a[i]), length = Math.hypot(...axis);
  if (length < 1e-5) return;
  const t = axis.map((v) => v / length), ref = Math.abs(t[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const unit = (v) => { const n = Math.hypot(...v) || 1; return v.map((q) => q / n); };
  const u = unit(cross(t, ref)), v = unit(cross(t, u)), P = [], N = [], U = [], I = [];
  for (let end = 0; end < 2; end++) for (let s = 0; s <= sides; s++) {
    const angle = (2 * Math.PI * s) / sides, n = u.map((q, i) => q * Math.cos(angle) + v[i] * Math.sin(angle));
    P.push(...a.map((q, i) => q + axis[i] * end + n[i] * radius)); N.push(...n); U.push(s / sides, end);
  }
  for (let s = 0; s < sides; s++) {
    const a0 = s, a1 = s + 1, b0 = sides + 1 + s, b1 = b0 + 1;
    I.push(a0, b0, b1, a0, b1, a1);
  }
  addPart(material, P, N, U, I);
}

function flatArrow(x, z, length, direction, y = 0.369) {
  const angle = direction * Math.PI / 180, dx = Math.cos(angle), dz = Math.sin(angle);
  const side = [-dz, dx], head = Math.min(0.046, length * 0.32), half = 0.006;
  const start = [-length / 2, 0], tip = [length / 2, 0], shoulder = [length / 2 - head, 0];
  const local = [
    [start[0], -half], [shoulder[0], -half], [shoulder[0], -0.015], [tip[0], 0],
    [shoulder[0], 0.015], [shoulder[0], half], [start[0], half],
  ];
  const P = local.map(([u, v]) => [x + dx * u + side[0] * v, y, z + dz * u + side[1] * v]).flat();
  const N = Array.from({ length: 7 }, () => [0, 1, 0]).flat(), U = local.flatMap(([u, v]) => [u, v]);
  const I = [0, 1, 5, 0, 5, 6, 1, 2, 4, 1, 4, 5, 2, 3, 4];
  addPart(6, P, N, U, I);
}

function labelSvg(text, width = 256, height = 64) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect x="2" y="2" width="${width - 4}" height="${height - 4}" rx="8" fill="#fff0cc"/><rect x="4" y="4" width="${width - 8}" height="${height - 8}" rx="7" fill="none" stroke="#2b6040" stroke-width="3"/><text x="${width / 2}" y="${height * 0.70}" text-anchor="middle" font-family="sans-serif" font-size="${height * 0.50}" font-weight="bold" fill="#28583d">${text}</text></svg>`;
}

async function makeTextures() {
  return [
    await svgTexture(labelSvg('곤충 한살이'), 256, 64),
    await svgTexture(labelSvg('알', 128, 40), 128, 40),
    await svgTexture(labelSvg('애벌레', 128, 40), 128, 40),
    await svgTexture(labelSvg('번데기', 128, 40), 128, 40),
    await svgTexture(labelSvg('나비', 128, 40), 128, 40),
  ];
}

function buildTable(frameMaterial) {
  // The inset cream top, green rounded rim and deep metal corner legs keep the original table profile.
  roundedBox(frameMaterial, 0, 0.2985, 0, 1.10, 0.101, 0.70, 0.016, { seg: 1, res: 0.52 });
  roundedBox(0, 0, 0.354, 0, 1.064, 0.022, 0.664, 0.008, { seg: 1, res: 0.55 });
  // Green edge band, and four short apron rails below the tabletop.
  roundedBox(frameMaterial, 0, 0.342, 0.337, 1.08, 0.028, 0.026, 0.008, { seg: 1, res: 0.55 });
  roundedBox(frameMaterial, 0, 0.342, -0.337, 1.08, 0.028, 0.026, 0.008, { seg: 1, res: 0.55 });
  roundedBox(frameMaterial, -0.537, 0.342, 0, 0.026, 0.028, 0.64, 0.008, { seg: 1, res: 0.55 });
  roundedBox(frameMaterial, 0.537, 0.342, 0, 0.026, 0.028, 0.64, 0.008, { seg: 1, res: 0.55 });

  for (const x of [-0.493, 0.493]) for (const z of [-0.293, 0.293]) {
    roundedBox(2, x, 0.145, z, 0.048, 0.210, 0.048, 0.007, { seg: 1, res: 0.7 });
    roundedBox(3, x + (x < 0 ? -0.002 : 0.002), 0.0275, z + (z < 0 ? -0.002 : 0.002), 0.086, 0.055, 0.086, 0.010, { seg: 1, res: 0.6 });
  }

  // The front name plate, discreet fasteners and the shallow lower trim are shared by both sizes.
  roundedBox(frameMaterial, 0, 0.301, 0.345, 0.318, 0.046, 0.006, 0.006, { seg: 1, res: 0.7 });
  decal(12, 0, 0.301, 0.3483, 0.292, 0.035, '+z');
  for (const x of [-0.49, 0.49]) {
    ellipsoid(2, x, 0.302, 0.347, 0.014, 0.014, 0.006, 5, 8);
    box(2, x, 0.302, 0.3495, 0.008, 0.0015, 0.001, { res: 0 });
  }
}

function displayBlock(x, z, top, width, depth, material, tagMaterial, tagY = null) {
  const h = top - 0.365, y = 0.365 + h / 2;
  roundedBox(material, x, y, z, width, h, depth, Math.min(0.012, h * 0.15), { seg: 1, res: 0.48 });
  const front = z + depth / 2 + 0.0015;
  const cy = tagY ?? (0.365 + Math.min(h * 0.55, h - 0.018));
  decal(tagMaterial, x, cy, front, Math.min(width * 0.68, 0.118), Math.min(0.027, h * 0.48), '+z');
  // Round-backed display feet and two tiny cap screws along the side edge.
  for (const side of [-1, 1]) {
    ellipsoid(2, x + side * width * 0.35, 0.369, z + depth * 0.25, 0.018, 0.007, 0.012, 4, 8);
  }
}

function eggs(x, y, z, scale = 1) {
  const positions = [[-0.024, 0], [-0.008, 0.010], [0.009, 0], [0.025, 0.010], [0.041, 0]];
  for (const [dx, dz] of positions) {
    ellipsoid(0, x + dx * scale, y + (Math.abs(dz) > 0 ? 0.006 : 0), z + dz * scale,
      0.022 * scale, 0.026 * scale, 0.018 * scale, 7, 10);
    ellipsoid(6, x + dx * scale, y + 0.010 * scale, z + dz * scale + 0.002 * scale,
      0.004 * scale, 0.003 * scale, 0.003 * scale, 4, 6);
  }
}

function caterpillar(x, y, z, scale = 1) {
  const count = 6;
  for (let i = 0; i < count; i++) {
    const px = x + (i - (count - 1) / 2) * 0.023 * scale;
    const py = y + (i === 0 || i === count - 1 ? 0 : 0.004 * scale);
    ellipsoid(i % 3 === 0 ? 5 : 1, px, py, z, 0.034 * scale, 0.032 * scale, 0.034 * scale, 7, 10);
    for (const side of [-1, 1]) rod(5, [px, py - 0.008 * scale, z + side * 0.009 * scale],
      [px - 0.004 * scale, y - 0.011 * scale, z + side * 0.023 * scale], 0.0035 * scale, 5);
  }
  ellipsoid(5, x + 0.081 * scale, y + 0.006 * scale, z, 0.031 * scale, 0.030 * scale, 0.032 * scale, 7, 10);
  ellipsoid(2, x + 0.087 * scale, y + 0.012 * scale, z + 0.015 * scale, 0.007 * scale, 0.007 * scale, 0.004 * scale, 5, 8);
  for (const side of [-1, 1]) rod(5, [x + 0.09 * scale, y + 0.024 * scale, z + side * 0.006 * scale],
    [x + 0.105 * scale, y + 0.044 * scale, z + side * 0.012 * scale], 0.0035 * scale, 5);
}

function pupa(x, y, z) {
  ellipsoid(4, x, y, z, 0.053, 0.070, 0.046, 10, 14);
  // Fine, warm seam on the cocoon without changing its orange silhouette.
  rod(6, [x - 0.010, y - 0.012, z + 0.023], [x + 0.012, y + 0.013, z + 0.023], 0.0022, 5);
}

function butterfly(x, y, z) {
  ellipsoid(2, x, y, z, 0.025, 0.065, 0.024, 8, 10);
  ellipsoid(4, x - 0.029, y + 0.004, z + 0.003, 0.050, 0.060, 0.020, 9, 12);
  ellipsoid(4, x + 0.029, y + 0.004, z + 0.003, 0.050, 0.060, 0.020, 9, 12);
  ellipsoid(4, x - 0.025, y - 0.028, z + 0.005, 0.038, 0.034, 0.018, 8, 10);
  ellipsoid(4, x + 0.025, y - 0.028, z + 0.005, 0.038, 0.034, 0.018, 8, 10);
  for (const side of [-1, 1]) {
    ellipsoid(0, x + side * 0.023, y + 0.009, z + 0.015, 0.009, 0.010, 0.004, 5, 7);
    rod(2, [x + side * 0.006, y + 0.029, z], [x + side * 0.016, y + 0.040, z + 0.002], 0.003, 6);
  }
}

function insectExhibit() {
  // The four original stage plinths keep their 2 × 2 order and their own lifecycle display colors.
  const stages = [
    [-0.275, -0.155, 0.430, 0], [-0.275, 0.155, 0.430, 3],
    [0.275, -0.155, 0.430, 1], [0.275, 0.155, 0.430, 2],
  ];
  for (const [x, z, top, tag] of stages) displayBlock(x, z, top, 0.220, 0.190, 1, 8 + tag);
  eggs(-0.292, 0.439, -0.155, 0.68);
  butterfly(-0.275, 0.445, 0.155);
  caterpillar(0.238, 0.445, -0.155, 0.78);
  pupa(0.275, 0.455, 0.155);

  // Three small gold arrows retain the original ordered journey between the four samples.
  flatArrow(-0.005, -0.155, 0.190, 0);
  flatArrow(0.275, 0.005, 0.095, 90);
  flatArrow(-0.005, 0.155, 0.190, 180);
}

function grasshopper(x, baseY, z) {
  // Rounded segmented abdomen, thorax, overlapping folded wings and a compact head.
  for (let i = 0; i < 4; i++) {
    const px = x - 0.064 + i * 0.035;
    ellipsoid(i % 2 ? 1 : 5, px, baseY + 0.046 - i * 0.003, z, 0.055, 0.046, 0.062, 9, 12);
  }
  ellipsoid(1, x + 0.030, baseY + 0.058, z, 0.090, 0.061, 0.072, 9, 12);
  ellipsoid(5, x + 0.081, baseY + 0.072, z, 0.050, 0.048, 0.050, 9, 12);
  ellipsoid(5, x + 0.012, baseY + 0.084, z - 0.014, 0.116, 0.022, 0.130, 8, 12);
  ellipsoid(5, x + 0.012, baseY + 0.084, z + 0.014, 0.116, 0.022, 0.130, 8, 12);
  for (const side of [-1, 1]) {
    ellipsoid(5, x + 0.092, baseY + 0.080, z + side * 0.021, 0.011, 0.012, 0.009, 5, 8);
    // The long jumping legs articulate down onto the original high blue display stand.
    rod(5, [x - 0.060, baseY + 0.045, z + side * 0.024], [x - 0.098, baseY + 0.025, z + side * 0.045], 0.011, 7);
    rod(5, [x - 0.098, baseY + 0.025, z + side * 0.045], [x - 0.040, baseY + 0.001, z + side * 0.055], 0.008, 7);
    rod(5, [x + 0.042, baseY + 0.036, z + side * 0.028], [x + 0.061, baseY + 0.012, z + side * 0.045], 0.007, 7);
    rod(5, [x + 0.075, baseY + 0.042, z + side * 0.025], [x + 0.103, baseY + 0.012, z + side * 0.044], 0.007, 7);
    rod(5, [x + 0.081, baseY + 0.094, z + side * 0.012], [x + 0.1666, baseY + 0.12260311, z + side * 0.017], 0.0045, 6);
  }
}

function tallExhibit() {
  displayBlock(-0.320, 0, 0.462, 0.220, 0.190, 7, 8);
  displayBlock(-0.020, 0, 0.528, 0.230, 0.190, 7, 9);
  displayBlock(0.290, 0, 0.595, 0.260, 0.205, 7, 10);
  eggs(-0.330, 0.468, 0, 0.55);
  caterpillar(-0.035, 0.545, 0, 0.70);
  grasshopper(0.278, 0.595, 0);
  // Short gold direction marks live in front of the three stages, as in the source display.
  flatArrow(-0.170, 0.156, 0.070, 0);
  flatArrow(0.135, 0.156, 0.070, 0);
}

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allParts, decal, ellipsoid, roundedBox, svgTexture } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const FACE_COLOR = [1, 0.93869, 0.73791];
const FASTENER_COLOR = [0.03955, 0.05448, 0.06848];

function parseGlb(file) {
  const bytes = readFileSync(file);
  let offset = 12, json, binary;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    offset += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', offset, offset + length));
    if (type === 0x004e4942) binary = bytes.subarray(offset, offset + length);
    offset += length;
  }
  return { json, binary };
}

function accessorValues(json, binary, accessorIndex) {
  const accessor = json.accessors[accessorIndex], view = json.bufferViews[accessor.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
  const bytesPerValue = accessor.componentType === 5121 ? 1 : accessor.componentType === 5123 ? 2 : 4;
  const stride = view.byteStride || components * bytesPerValue;
  const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const read = accessor.componentType === 5126 ? (at) => binary.readFloatLE(at)
    : accessor.componentType === 5123 ? (at) => binary.readUInt16LE(at)
      : accessor.componentType === 5121 ? (at) => binary.readUInt8(at)
        : (at) => binary.readUInt32LE(at);
  return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: components }, (_, k) => read(start + i * stride + k * bytesPerValue)));
}

function addSourceGeometry({ json, binary }, materials, materialIndices) {
  const parts = allParts();
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessorValues(json, binary, primitive.attributes.POSITION);
    const normals = accessorValues(json, binary, primitive.attributes.NORMAL);
    const uvs = accessorValues(json, binary, primitive.attributes.TEXCOORD_0);
    const colors = primitive.attributes.COLOR_0 === undefined
      ? positions.map(() => json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor?.slice(0, 3) || [1, 1, 1])
      : accessorValues(json, binary, primitive.attributes.COLOR_0).map((color) => color.slice(0, 3));
    const indexAccessor = primitive.indices;
    const indices = indexAccessor === undefined
      ? positions.map((_, i) => i)
      : accessorValues(json, binary, indexAccessor).map(([value]) => value);
    const groups = new Map();
    for (let t = 0; t < indices.length; t += 3) {
      const triangle = indices.slice(t, t + 3), color = [0, 1, 2].map((axis) => triangle.reduce((sum, i) => sum + colors[i][axis], 0) / 3);
      const key = color.map((value) => value.toFixed(5)).join(',');
      if (!groups.has(key)) groups.set(key, { color, positions: [], normals: [], uvs: [], indices: [], remap: new Map() });
      const group = groups.get(key);
      for (const sourceIndex of triangle) {
        let targetIndex = group.remap.get(sourceIndex);
        if (targetIndex === undefined) {
          targetIndex = group.positions.length / 3;
          group.remap.set(sourceIndex, targetIndex);
          group.positions.push(...positions[sourceIndex]);
          group.normals.push(...normals[sourceIndex]);
          group.uvs.push(...uvs[sourceIndex]);
        }
        group.indices.push(targetIndex);
      }
    }
    for (const group of groups.values()) {
      const key = group.color.map((value) => value.toFixed(5)).join(',');
      let material = materialIndices.get(key);
      if (material === undefined) {
        material = materials.length;
        materialIndices.set(key, material);
        materials.push({ name: `Source colour ${key}`, color: [...group.color, 1] });
      }
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < group.positions.length; i += 3) for (let axis = 0; axis < 3; axis++) {
        const value = group.positions[i + axis]; min[axis] = Math.min(min[axis], value); max[axis] = Math.max(max[axis], value);
      }
      parts.push({ material, positions: group.positions, normals: group.normals, uvs: group.uvs, indices: group.indices, box: { min, max } });
    }
  }
}

function labelSvg(text, accent = '#b37a27', width = 256, height = 80) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect x="2" y="2" width="252" height="76" rx="13" fill="#fff0cc"/><rect x="4" y="4" width="248" height="72" rx="11" fill="none" stroke="#2b6040" stroke-width="4"/><circle cx="25" cy="40" r="8" fill="${accent}"/><text x="145" y="54" text-anchor="middle" font-family="sans-serif" font-size="32" font-weight="bold" fill="#28583d">${text}</text></svg>`;
}

async function labels() {
  return [
    await svgTexture(labelSvg('곤충 한살이'), 256, 80),
    await svgTexture(labelSvg('알', '#c39445'), 128, 40),
    await svgTexture(labelSvg('애벌레', '#43865b'), 128, 40),
    await svgTexture(labelSvg('번데기', '#d4773c'), 128, 40),
    await svgTexture(labelSvg('나비', '#d4773c'), 128, 40),
    await svgTexture(labelSvg('약충', '#43865b'), 128, 40),
  ];
}

function detailMaterial(materials, materialIndices, color, name) {
  const key = color.map((value) => value.toFixed(5)).join(',');
  let index = materialIndices.get(key);
  if (index === undefined) { index = materials.length; materialIndices.set(key, index); materials.push({ name, color: [...color, 1] }); }
  return index;
}

function stagePlaque(x, y, faceZ, labelMat, plaqueMat, fastenerMat) {
  const width = 0.126, height = 0.031, plateZ = faceZ + 0.0018;
  roundedBox(plaqueMat, x, y, plateZ, width, height, 0.004, 0.004, { seg: 1, res: 1 });
  decal(labelMat, x, y, faceZ + 0.0042, width - 0.008, height - 0.006, '+z');
  for (const side of [-1, 1]) ellipsoid(fastenerMat, x + side * 0.054, y, faceZ + 0.0042, 0.006, 0.006, 0.003, 4, 8);
}

function enrichDisplay(isTall, materials, materialIndices, textures) {
  const plaque = detailMaterial(materials, materialIndices, FACE_COLOR, 'Warm ivory enamel plaques');
  const fastener = detailMaterial(materials, materialIndices, FASTENER_COLOR, 'Dark original-colour fasteners');
  const labelMats = textures.map((_, i) => {
    const index = materials.length;
    materials.push({ name: `Korean exhibit label ${i + 1}`, texture: i });
    return index;
  });
  const screwY = 0.366;
  for (const x of [-0.505, 0.505]) for (const z of [-0.305, 0.305]) {
    ellipsoid(fastener, x, screwY, z, 0.009, 0.003, 0.009, 4, 8);
  }
  roundedBox(plaque, 0, 0.301, 0.3525, 0.318, 0.046, 0.006, 0.006, { seg: 1, res: 1 });
  decal(labelMats[0], 0, 0.301, 0.356, 0.292, 0.035, '+z');
  for (const x of [-0.145, 0.145]) ellipsoid(fastener, x, 0.301, 0.356, 0.006, 0.006, 0.003, 4, 8);

  if (isTall) {
    stagePlaque(-0.32, 0.4185, 0.0965, labelMats[1], plaque, fastener);
    stagePlaque(-0.02, 0.4545, 0.0965, labelMats[5], plaque, fastener);
    stagePlaque(0.29, 0.4915, 0.104, labelMats[1], plaque, fastener);
  } else {
    stagePlaque(-0.275, 0.4005, -0.0585, labelMats[1], plaque, fastener);
    stagePlaque(0.275, 0.4005, -0.0585, labelMats[2], plaque, fastener);
    stagePlaque(-0.275, 0.4005, 0.2515, labelMats[4], plaque, fastener);
    stagePlaque(0.275, 0.4005, 0.2515, labelMats[3], plaque, fastener);
  }
}

export default async function make(row) {
  const isTall = row.short.endsWith('-003');
  const materials = [], materialIndices = new Map(), textures = await labels();
  const original = parseGlb(join(ORIGINALS, `${row.short}.glb`));
  addSourceGeometry(original, materials, materialIndices);
  enrichDisplay(isTall, materials, materialIndices, textures);
  return { materials, textures, bake: { strength: 0.12 } };
}
