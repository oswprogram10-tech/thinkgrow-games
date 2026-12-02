import { readFileSync } from 'node:fs';
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture, PALETTE } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const EARTH = {
  deep: [63, 44, 31],
  ochre: [202, 159, 76],
  brown: [104, 55, 27],
  humus: [35, 19, 11],
  green: [55, 121, 80],
  darkGreen: [33, 91, 51],
  leaf: [55, 121, 80],
  diagram: [255, 239, 188],
  glass: [188, 208, 208],
  steel: [85, 104, 121],
};
const STRATA_Y = [0.13, 0.281667, 0.433333, 0.585, 0.736667];

const rgb = (values) => [...values.map((v) => v / 255), 1];
const keyOf = (values) => values.map((v) => Math.round(v)).join(',');

function accessorData(glb, index) {
  const accessor = glb.json.accessors[index];
  const view = glb.json.bufferViews[accessor.bufferView];
  const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
  const components = {
    5121: { bytes: 1, read: 'readUInt8', max: 255 },
    5123: { bytes: 2, read: 'readUInt16LE', max: 65535 },
    5125: { bytes: 4, read: 'readUInt32LE', max: 4294967295 },
    5126: { bytes: 4, read: 'readFloatLE', max: 1 },
  }[accessor.componentType];
  const start = glb.binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const stride = view.byteStride || components.bytes * dimensions;
  const values = [];
  for (let i = 0; i < accessor.count; i++) {
    const row = [];
    for (let k = 0; k < dimensions; k++) {
      let value = glb.buffer[components.read](start + i * stride + k * components.bytes);
      if (accessor.normalized && accessor.componentType !== 5126) value /= components.max;
      row.push(value);
    }
    values.push(row);
  }
  return values;
}

function loadOriginal(short) {
  const buffer = readFileSync(`${ORIGINALS}/${short}.glb`);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
  return { buffer, json, binStart: 28 + jsonLength };
}

function addSourceColor(glb, primitiveIndex, wantedColor, materialIndex, yScale, filterTriangle = null) {
  const primitive = glb.json.meshes[0].primitives[primitiveIndex];
  const positions = accessorData(glb, primitive.attributes.POSITION);
  const normals = accessorData(glb, primitive.attributes.NORMAL);
  const colors = accessorData(glb, primitive.attributes.COLOR_0);
  const indices = primitive.indices === undefined
    ? positions.map((_, i) => i)
    : accessorData(glb, primitive.indices).map((row) => row[0]);
  const target = keyOf(wantedColor);
  const outPositions = [], outNormals = [], outUvs = [], outIndices = [];
  for (let i = 0; i < indices.length; i += 3) {
    const face = indices.slice(i, i + 3);
    const faceColors = face.map((vertex) => keyOf(colors[vertex].slice(0, 3).map((v) => v * 255)));
    if (!faceColors.every((color) => color === target)) continue;
    const points = face.map((vertex) => [positions[vertex][0], positions[vertex][1] * yScale, positions[vertex][2]]);
    if (filterTriangle && !filterTriangle(points)) continue;
    for (let corner = 0; corner < 3; corner++) {
      const vertex = face[corner], point = points[corner];
      outPositions.push(...point);
      outNormals.push(...normals[vertex]);
      outUvs.push(point[0] * 3, point[1] * 3);
      outIndices.push(outIndices.length);
    }
  }
  if (!outPositions.length) return false;
  const min = [0, 1, 2].map((axis) => Math.min(...outPositions.filter((_, i) => i % 3 === axis)));
  const max = [0, 1, 2].map((axis) => Math.max(...outPositions.filter((_, i) => i % 3 === axis)));
  allParts().push({
    material: materialIndex,
    positions: outPositions,
    normals: outNormals,
    uvs: outUvs,
    indices: outIndices,
    box: { min, max },
  });
  return true;
}

function sourceTop(glb) {
  let top = -Infinity;
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = accessorData(glb, primitive.attributes.POSITION);
    for (const point of positions) top = Math.max(top, point[1]);
  }
  return top;
}

function addPart(material, cx, cy, cz, w, h, d, radius, res = 0.12) {
  return roundedBox(material, cx, cy, cz, w, h, d, radius, { seg: 1, res });
}

function addScrew(metalMaterial, x, y, z, radius, axis = 'y') {
  return cylinder(metalMaterial, x, y, z, radius, 0.0035, { axis, seg: 12, caps: true });
}

function addLabelPlate({ plateMaterial, labelMaterial, x, y, z, w, h, d, text }) {
  addPart(plateMaterial, x, y, z, w, h, d, Math.min(0.004, h / 5), 0.08);
  decal(labelMaterial, x, y, z + d / 2 + 0.00015, w * 0.9, h * 0.78, '+z');
}

async function make(row) {
  const variant = Number(row.short.slice(-3));
  const original = loadOriginal(row.short);
  const yScale = row.h / sourceTop(original);
  const materials = [], textures = [];
  const material = (name, color, textureIndex = undefined) => {
    const index = materials.length;
    materials.push({ name, color: rgb(color), ...(textureIndex === undefined ? {} : { texture: textureIndex }) });
    return index;
  };
  const labelMaterial = async (lines, size = [256, 96]) => {
    const textureIndex = textures.length;
    textures.push(await labelTexture(lines, {
      width: 320,
      height: 120,
      paper: '#f8f4e8',
      border: '#b8aa94',
      radius: 12,
      out: size,
    }));
    const index = materials.length;
    materials.push({ name: 'Ivory paper label', color: [1, 1, 1, 1], texture: textureIndex });
    return index;
  };

  const baseColor = variant === 1 ? [42, 154, 159] : variant === 2 ? [55, 121, 80] : [23, 88, 161];
  const baseMaterial = material('Original painted display plinth', baseColor);
  const metalColor = EARTH.steel.map((value) => Math.round(value * (1 - 0.48)));
  const metalMaterial = material('Darkened original steel', metalColor);
  const glassMaterial = material('Pale acrylic glazing edge', EARTH.glass);
  const ivoryMaterial = material('Ivory fittings', PALETTE.ivory);
  const layerMaterials = [];

  if (variant === 2) {
    for (const [name, color] of [['Deep soil', EARTH.brown], ['Mineral sand', EARTH.ochre], ['Humus', EARTH.humus]]) {
      layerMaterials.push(material(name, color));
    }
  } else {
    for (const [name, color] of [['Lower loam', EARTH.deep], ['Ochre horizon', EARTH.ochre], ['Brown horizon', EARTH.brown], ['Dark humus', EARTH.humus]]) {
      layerMaterials.push(material(name, color));
    }
  }

  const greenMaterial = material('Original living soil green', EARTH.green);
  const darkGreenMaterial = material('Original shoot green', EARTH.darkGreen);
  const leafMaterial = material('Original leaf green', EARTH.leaf);
  const diagramMaterial = material('Original ivory soil diagram', EARTH.diagram);
  const specialMaterial = variant === 3 ? material('Original blue probe', [23, 88, 161]) : null;
  const frameMaterial = variant === 3 ? material('Original turquoise side frame', [42, 154, 159]) : null;
  const labelStickerMaterial = await labelMaterial([
    { text: '토양층 관찰', size: 37, color: '#4d493f' },
    { text: '흙의 단면을 살펴봐요', size: 22, color: '#6e6658' },
  ], [256, 96]);

  addPart(baseMaterial, 0, 0.075833 / 2, 0, row.w, 0.075833, row.d, 0.014, 0.18);
  addPart(metalMaterial, 0, (0.075833 + 0.13) / 2, 0, 0.07584, 0.13 - 0.075833, 0.07584, 0.006, 0.06);

  // The green upper horizon and all lesson details are taken from this model's own source mesh.
  if (variant === 2) {
    const tubeCenters = [-0.29271, 0, 0.29271];
    const tubeRadius = 0.11375;
    for (let tube = 0; tube < tubeCenters.length; tube++) {
      const bands = [
        [STRATA_Y[0], STRATA_Y[1], layerMaterials[0]],
        [STRATA_Y[1], STRATA_Y[2], layerMaterials[1]],
        [STRATA_Y[2], STRATA_Y[3], layerMaterials[2]],
      ];
      for (const [low, high, mat] of bands) {
        cylinder(mat, tubeCenters[tube], (low + high) / 2, 0, tubeRadius, high - low, {
          axis: 'y', seg: 24, bevel: 0.0015, caps: true, res: 0.18,
        });
      }
    }
    if (!addSourceColor(original, 2, EARTH.green, greenMaterial, yScale)) throw new Error('Missing source green cylinder horizons');
    if (!addSourceColor(original, 2, EARTH.darkGreen, darkGreenMaterial, yScale)) throw new Error('Missing source dark green shoots');
  } else {
    for (let i = 0; i < 4; i++) {
      const low = STRATA_Y[i], high = STRATA_Y[i + 1];
      addPart(layerMaterials[i], 0, (low + high) / 2, 0, 0.758334, high - low, 0.216666, 0.0018, 0.15);
    }
    if (!addSourceColor(original, 2, EARTH.darkGreen, darkGreenMaterial, yScale)) throw new Error('Missing source turf and shoots');
    if (!addSourceColor(original, 2, EARTH.leaf, leafMaterial, yScale)) throw new Error('Missing source leaves');
    if (!addSourceColor(original, 2, EARTH.diagram, diagramMaterial, yScale)) throw new Error('Missing source soil diagram');
    if (!addSourceColor(original, 2, EARTH.steel, metalMaterial, yScale)) throw new Error('Missing source stone details');

    // Slim acrylic rails frame the original transparent front pane while leaving its lesson visible.
    const soilWidth = 0.758334, frontZ = 0.1335;
    addPart(glassMaterial, -0.3755, 0.444, frontZ, 0.0058, 0.624, 0.004, 0.0014, 0.10);
    addPart(glassMaterial, 0.3755, 0.444, frontZ, 0.0058, 0.624, 0.004, 0.0014, 0.10);
    addPart(glassMaterial, 0, 0.1334, frontZ, soilWidth, 0.006, 0.004, 0.0014, 0.10);
    addPart(glassMaterial, 0, 0.7546, frontZ, soilWidth, 0.006, 0.004, 0.0014, 0.10);
    for (const x of [-0.365, 0.365]) for (const y of [0.145, 0.747]) addScrew(metalMaterial, x, y, 0.1375, 0.006, 'z');
  }

  if (variant === 3) {
    if (!addSourceColor(original, 0, [42, 154, 159], frameMaterial, yScale)) throw new Error('Missing original turquoise side frame');
    if (!addSourceColor(original, 2, [23, 88, 161], specialMaterial, yScale)) throw new Error('Missing original blue probe');
    // Keep the right side frame's original identity; the rails added here complete only the visible left and edges.
    addPart(glassMaterial, -0.3755, 0.444, 0.1335, 0.0058, 0.624, 0.004, 0.0014, 0.10);
    addPart(glassMaterial, 0, 0.1334, 0.1335, 0.758334, 0.006, 0.004, 0.0014, 0.10);
    addPart(glassMaterial, 0, 0.7546, 0.1335, 0.758334, 0.006, 0.004, 0.0014, 0.10);
    for (const x of [-0.365, 0.365]) for (const y of [0.145, 0.747]) addScrew(metalMaterial, x, y, 0.1375, 0.006, 'z');
  }

  // Four visible fasteners sit on the plinth top, outside the soil display footprint.
  for (const x of [-0.418, 0.418]) for (const z of [-0.286, 0.286]) addScrew(metalMaterial, x, 0.077583, z, 0.0075);

  if (variant === 2) {
    const tagTexts = ['1', '2', '3'];
    for (let i = 0; i < 3; i++) {
      const textureIndex = textures.length;
      textures.push(await labelTexture([{ text: tagTexts[i], size: 45, color: '#4d493f' }], {
        width: 96, height: 96, paper: '#f8f4e8', border: '#b8aa94', radius: 12, out: [64, 64],
      }));
      const tagMaterial = materials.length;
      materials.push({ name: `Soil sample ${tagTexts[i]} tag`, color: [1, 1, 1, 1], texture: textureIndex });
      addLabelPlate({
        plateMaterial: ivoryMaterial,
        labelMaterial: tagMaterial,
        x: [-0.29271, 0, 0.29271][i], y: 0.165, z: 0.11575,
        w: 0.052, h: 0.031, d: 0.004, text: tagTexts[i],
      });
    }
    addLabelPlate({
      plateMaterial: ivoryMaterial, labelMaterial: labelStickerMaterial,
      x: 0, y: 0.038, z: 0.321, w: 0.245, h: 0.047, d: 0.008, text: '토양층 관찰',
    });
  } else {
    addLabelPlate({
      plateMaterial: ivoryMaterial, labelMaterial: labelStickerMaterial,
      x: 0, y: 0.038, z: 0.321, w: 0.245, h: 0.047, d: 0.008, text: '토양층 관찰',
    });
  }

  return { materials, textures, bake: { strength: 0.12 } };
}

export default make;
