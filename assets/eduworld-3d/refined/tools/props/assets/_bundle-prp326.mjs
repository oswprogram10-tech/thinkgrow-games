import { readFileSync } from 'node:fs';
import { allParts, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing, paintTexture, PALETTE } from '../../style.mjs';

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

// EARTH contains selectors only: the actual material factors always come from this variant's own GLB.
function sourceColor(glb, primitiveIndex, wantedColor) {
  const primitive = glb.json.meshes[0].primitives[primitiveIndex];
  const colors = accessorData(glb, primitive.attributes.COLOR_0);
  const target = keyOf(wantedColor);
  const color = colors.find((entry) => keyOf(entry.slice(0, 3).map((value) => value * 255)) === target);
  if (!color) throw new Error(`Missing original colour ${target} in primitive ${primitiveIndex}`);
  const pbr = glb.json.materials[primitive.material].pbrMetallicRoughness;
  const factor = pbr.baseColorFactor || [1, 1, 1, 1];
  const metal = pbr.metallicFactor || 0;
  return color.slice(0, 3).map((value, i) => value * factor[i] * 255 * (metal > 0.3 ? 1 - metal : 1));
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
  const triangles = [];
  for (let i = 0; i < indices.length; i += 3) {
    const face = indices.slice(i, i + 3);
    const faceColors = face.map((vertex) => keyOf(colors[vertex].slice(0, 3).map((v) => v * 255)));
    if (!faceColors.every((color) => color === target)) continue;
    const points = face.map((vertex) => [positions[vertex][0], positions[vertex][1] * yScale, positions[vertex][2]]);
    if (filterTriangle && !filterTriangle(points)) continue;
    triangles.push({ face, points });
  }
  if (!triangles.length) return false;

  // Retain separate stems, leaves, roots and stones. Shared vertices are welded without changing a surface.
  const parent = triangles.map((_, i) => i), positionOwner = new Map();
  const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
  const union = (a, b) => { a = find(a); b = find(b); if (a !== b) parent[b] = a; };
  triangles.forEach((triangle, i) => {
    for (const point of triangle.points) {
      const positionKey = point.map((value) => value.toFixed(6)).join(',');
      if (positionOwner.has(positionKey)) union(i, positionOwner.get(positionKey));
      else positionOwner.set(positionKey, i);
    }
  });
  const components = new Map();
  triangles.forEach((triangle, i) => {
    const componentKey = find(i);
    if (!components.has(componentKey)) components.set(componentKey, []);
    components.get(componentKey).push(triangle);
  });
  for (const component of components.values()) {
    const outPositions = [], outNormals = [], outUvs = [], outIndices = [], vertices = new Map();
    for (const triangle of component) for (let corner = 0; corner < 3; corner++) {
      const point = triangle.points[corner], normal = [...normals[triangle.face[corner]]];
      normal[1] /= yScale;
      const length = Math.hypot(...normal);
      for (let k = 0; k < 3; k++) normal[k] /= length;
      const vertexKey = [...point, ...normal].map((value) => value.toFixed(7)).join(',');
      if (!vertices.has(vertexKey)) {
        vertices.set(vertexKey, outPositions.length / 3);
        outPositions.push(...point);
        outNormals.push(...normal);
        outUvs.push(point[0] * 3, point[1] * 3);
      }
      outIndices.push(vertices.get(vertexKey));
    }
    const min = [0, 1, 2].map((axis) => Math.min(...outPositions.filter((_, i) => i % 3 === axis)));
    const max = [0, 1, 2].map((axis) => Math.max(...outPositions.filter((_, i) => i % 3 === axis)));
    allParts().push({
      material: materialIndex, positions: outPositions, normals: outNormals, uvs: outUvs,
      indices: outIndices, box: { min, max },
    });
  }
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

function addPart(material, cx, cy, cz, w, h, d, radius, res = 2) {
  return roundedBox(material, cx, cy, cz, w, h, d, radius, { seg: 1, res });
}

function addScrew(metalMaterial, x, y, z, radius, axis = 'y') {
  return cylinder(metalMaterial, x, y, z, radius, 0.0035, { axis, seg: 12, caps: true });
}

function atlasDecal(material, x, y, z, w, h, facing, rect) {
  const part = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rect[0] + part.uvs[i] * rect[2]) / 512;
    part.uvs[i + 1] = (rect[1] + part.uvs[i + 1] * rect[3]) / 512;
  }
  return part;
}

function addRing(material, x, low, high, outer, inner, segments = 24) {
  const positions = [], normals = [], uvs = [], indices = [];
  const surfaces = [
    [[outer, low], [outer, high], 1, 0],
    [[inner, high], [inner, low], -1, 0],
    [[inner, low], [outer, low], 0, -1],
    [[outer, high], [inner, high], 0, 1],
  ];
  for (const [a, b, nr, ny] of surfaces) {
    const start = positions.length / 3;
    for (const [radius, y] of [a, b]) for (let i = 0; i <= segments; i++) {
      const angle = i / segments * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + radius * c, y, radius * s);
      normals.push(nr * c, ny, nr * s);
      uvs.push(i / segments, y);
    }
    for (let i = 0; i < segments; i++) {
      const k = start + i;
      indices.push(k, k + segments + 2, k + 1, k, k + segments + 1, k + segments + 2);
    }
  }
  allParts().push({
    material, positions, normals, uvs, indices,
    box: { min: [x - outer, low, -outer], max: [x + outer, high, outer] },
  });
}

function addSleeveScale(material, x, radius, low, high) {
  const positions = [], normals = [], uvs = [], indices = [], steps = 3;
  for (const [y, v] of [[low, 1], [high, 0]]) for (let i = 0; i <= steps; i++) {
    const angle = 2.22 + (i / steps - 0.5) * 0.17;
    positions.push(x + radius * Math.cos(angle), y, radius * Math.sin(angle));
    normals.push(Math.cos(angle), 0, Math.sin(angle));
    uvs.push((448 + i / steps * 64) / 512, (112 + v * 400) / 512);
  }
  for (let i = 0; i < steps; i++) indices.push(i, i + steps + 2, i + 1, i, i + steps + 1, i + steps + 2);
  allParts().push({
    material, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius, low, 0], max: [x, high, radius] },
  });
}

async function surfaceTextures() {
  const soilDots = Array.from({ length: 420 }, (_, i) => {
    const x = (i * 83.217 + 13) % 256, y = (i * i * 11.731 + 29) % 256;
    const radius = 0.4 + (i % 6) * 0.20;
    return `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${radius.toFixed(2)}" ry="${(radius * 0.65).toFixed(2)}" fill="#3b352d" opacity="${i % 3 === 0 ? 0.14 : 0.07}"/>`;
  }).join('');
  const ticks = Array.from({ length: 25 }, (_, i) => {
    const y = 142 + i * 14.3;
    return `<path d="M 463 ${y} h ${i % 4 === 0 ? 32 : 17}" stroke="#60594b" stroke-width="${i % 4 === 0 ? 3 : 2}"/>`;
  }).join('');
  const tags = [0, 1, 2].map((i) => `<rect x="${i * 96 + 3}" y="103" width="90" height="64" rx="9" fill="#f8f4e8" stroke="#b8aa94" stroke-width="3"/><text x="${i * 96 + 48}" y="151" text-anchor="middle" font-size="45" fill="#514d44">${i + 1}</text>`).join('');
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="white"/><g font-family="WenQuanYi Zen Hei"><rect x="2" y="2" width="508" height="76" rx="8" fill="#f8f4e8" stroke="#b8aa94" stroke-width="3"/><text x="256" y="59" text-anchor="middle" font-size="48" fill="#514d44">토양층 관찰</text>${tags}<rect x="0" y="184" width="400" height="66" rx="7" fill="#f8f4e8"/><text x="200" y="226" text-anchor="middle" font-size="30" fill="#61594c">관찰 후 제자리에</text><rect x="448" y="112" width="64" height="400" fill="#f8f4e8"/><text x="480" y="136" text-anchor="middle" font-size="18" fill="#61594c">깊이</text>${ticks}<rect x="5" y="278" width="290" height="22" rx="11" fill="#747474"/><path d="M 17 296 h 266" fill="none" stroke="#bcbcbc" stroke-width="3"/><path d="M 14 283 h 272" fill="none" stroke="#4b4b4b" stroke-width="3"/></g></svg>`;
  return [
    // Neutral modulation preserves the source hue, including the saturated turquoise and blue variants.
    await paintTexture([255, 255, 255], { size: 128, seed: 326, chips: 1 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="white"/>${soilDots}</svg>`, 256, 256),
    await drawing(atlas, 512, 512),
  ];
}

function fitCatalog(row) {
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], part.positions[i + k]);
    max[k] = Math.max(max[k], part.positions[i + k]);
  }
  // Include even the ten-micron label offsets when fitting the exact catalog envelope.
  const low = [-row.w / 2, 0, -row.d / 2], spans = [row.w, row.h, row.d];
  const scales = spans.map((span, axis) => span / (max[axis] - min[axis]));
  for (const part of parts) {
    const partMin = [Infinity, Infinity, Infinity], partMax = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = low[k] + (part.positions[i + k] - min[k]) * scales[k];
        part.normals[i + k] /= scales[k];
        partMin[k] = Math.min(partMin[k], part.positions[i + k]);
        partMax[k] = Math.max(partMax[k], part.positions[i + k]);
      }
      const length = Math.hypot(...part.normals.slice(i, i + 3));
      for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
    }
    part.box = { min: partMin, max: partMax };
  }
}

async function make(row) {
  const variant = Number(row.short.slice(-3));
  const original = loadOriginal(row.short);
  const yScale = row.h / sourceTop(original);
  const materials = [], textures = await surfaceTextures();
  const material = (name, color, textureIndex = undefined) => {
    const index = materials.length;
    materials.push({ name, color: rgb(color), ...(textureIndex === undefined ? {} : { texture: textureIndex }) });
    return index;
  };
  const originalMaterial = (name, primitive, selector, textureIndex) => material(name, sourceColor(original, primitive, selector), textureIndex);
  const originalGlaze = sourceColor(original, 3, EARTH.glass);
  const glazePrimitive = original.json.meshes[0].primitives[3];
  const glazeAlpha = original.json.materials[glazePrimitive.material].pbrMetallicRoughness.baseColorFactor[3];
  const sleevedMaterial = (name, selector, textureIndex = 1) => {
    const soilColor = sourceColor(original, 2, selector);
    // A full linear blend overstates the milky reflection on the original narrow curved sleeves.
    const curvedReflection = variant === 2
      ? keyOf(selector) === keyOf(EARTH.humus) ? 0.5 : keyOf(selector) === keyOf(EARTH.brown) ? 0.8 : 1
      : 1;
    const alpha = glazeAlpha * curvedReflection;
    return material(name, soilColor.map((channel, i) => channel * (1 - alpha) + originalGlaze[i] * alpha), textureIndex);
  };
  const baseSelector = variant === 1 ? [42, 154, 159] : variant === 2 ? [55, 121, 80] : [23, 88, 161];
  const baseColor = sourceColor(original, 0, baseSelector);
  const baseMaterial = material('Original painted display plinth', baseColor, 0);
  const metalColor = sourceColor(original, 1, EARTH.steel);
  const metalMaterial = material('Darkened original steel', metalColor);
  const glassMaterial = originalMaterial('Original acrylic glazing edges', 3, EARTH.glass);
  const ivoryMaterial = material('Ivory fittings', PALETTE.ivory);
  const screwSlotMaterial = material('Fastener recesses', PALETTE.charcoal.map((v) => v * 0.42));
  const layerMaterials = [];

  if (variant === 2) {
    for (const [name, color] of [['Deep soil', EARTH.brown], ['Mineral sand', EARTH.ochre], ['Humus', EARTH.humus]]) {
      layerMaterials.push(sleevedMaterial(`${name} through original clear sleeve`, color));
    }
  } else {
    for (const [name, color] of [['Lower loam', EARTH.deep], ['Ochre horizon', EARTH.ochre], ['Brown horizon', EARTH.brown], ['Dark humus', EARTH.humus]]) {
      layerMaterials.push(originalMaterial(name, 2, color, 1));
    }
  }

  const greenMaterial = originalMaterial('Original living soil green', 2, EARTH.green, 0);
  const sleevedGreenMaterial = variant === 2 ? sleevedMaterial('Green upper horizon through original clear sleeve', EARTH.green, 0) : null;
  const darkGreenMaterial = originalMaterial('Original shoot green', 2, EARTH.darkGreen, 0);
  const leafMaterial = originalMaterial('Original leaf green', 2, EARTH.leaf);
  const diagramMaterial = variant === 2 ? null : originalMaterial('Original ivory soil diagram', 2, EARTH.diagram);
  const pebbleMaterial = variant === 2 ? null : originalMaterial('Original learning-detail pebble grey', 2, EARTH.steel);
  const specialMaterial = variant === 3 ? originalMaterial('Original blue probe', 2, [23, 88, 161], 0) : null;
  const frameMaterial = variant === 3 ? originalMaterial('Original turquoise side frame', 0, [42, 154, 159], 0) : null;
  const labelStickerMaterial = material('Shared Korean labels and observation scales', [255, 255, 255], 2);
  const gripMaterial = material('Recessed handhold finish', baseColor, 2);

  roundedBox(baseMaterial, 0, 0.075833 / 2, 0, row.w, 0.075833, row.d, 0.010, { seg: 2, res: 2, uv: 0.21 });
  cylinder(metalMaterial, 0, (0.075833 + 0.13) / 2, 0, 0.0379167, 0.13 - 0.075833, { seg: 12, bevel: 0.002, res: 1 });

  // The green upper horizon and all lesson details are taken from this model's own source mesh.
  if (variant === 2) {
    const tubeCenters = [-0.2925, 0, 0.2925];
    const tubeRadius = 0.11375;
    for (let tube = 0; tube < tubeCenters.length; tube++) {
      // Each sleeve has a real mounting socket touching both its base and the plinth.
      cylinder(baseMaterial, tubeCenters[tube], (0.075833 + 0.13) / 2, 0, 0.071, 0.13 - 0.075833, { seg: 16, bevel: 0.003, res: 1, uv: 0.21 });
      const bands = [
        [STRATA_Y[0], STRATA_Y[1], layerMaterials[0]],
        [STRATA_Y[1], STRATA_Y[2], layerMaterials[1]],
        [STRATA_Y[2], STRATA_Y[3], layerMaterials[2]],
      ];
      for (const [low, high, mat] of bands) {
        cylinder(mat, tubeCenters[tube], (low + high) / 2, 0, tubeRadius, high - low, {
          axis: 'y', seg: 24, bevel: 0, caps: true, res: 1, uv: 0.19,
        });
      }
      addRing(glassMaterial, tubeCenters[tube], 0.13, 0.1405, 0.121333, 0.1125);
      addRing(glassMaterial, tubeCenters[tube], 0.7335, 0.7475, 0.121333, 0.1125);
      addSleeveScale(labelStickerMaterial, tubeCenters[tube], 0.11378, 0.159, 0.717);
    }
    if (!addSourceColor(original, 2, EARTH.green, sleevedGreenMaterial, yScale, (points) => points.every((point) => point[1] < 0.75))) throw new Error('Missing source green cylinder horizons');
    if (!addSourceColor(original, 2, EARTH.green, leafMaterial, yScale, (points) => points.every((point) => point[1] > 0.75))) throw new Error('Missing source green cylinder leaves');
    if (!addSourceColor(original, 2, EARTH.darkGreen, darkGreenMaterial, yScale)) throw new Error('Missing source dark green shoots');
  } else {
    for (let i = 0; i < 4; i++) {
      const low = STRATA_Y[i], high = STRATA_Y[i + 1];
      const part = addPart(layerMaterials[i], 0, (low + high) / 2, 0, 0.758334, high - low, 0.216666, 0.002);
      part.uvs = part.uvs.map((value) => value / 0.19);
      const coverMaterial = sleevedMaterial(`Original acrylic facing over soil horizon ${i + 1}`, [EARTH.deep, EARTH.ochre, EARTH.brown, EARTH.humus][i]);
      const facing = addPart(coverMaterial, 0, (low + high) / 2, 0.11475, 0.758334, high - low, 0.013166, 0.001);
      facing.uvs = facing.uvs.map((value) => value / 0.19);
    }
    if (!addSourceColor(original, 2, EARTH.darkGreen, darkGreenMaterial, yScale)) throw new Error('Missing source turf and shoots');
    if (!addSourceColor(original, 2, EARTH.leaf, leafMaterial, yScale)) throw new Error('Missing source leaves');
    if (!addSourceColor(original, 2, EARTH.diagram, diagramMaterial, yScale)) throw new Error('Missing source soil diagram');
    if (!addSourceColor(original, 2, EARTH.steel, pebbleMaterial, yScale)) throw new Error('Missing source stone details');

    // Slim acrylic rails frame the original transparent front pane while leaving its lesson visible.
    const soilWidth = 0.758334, frontZ = 0.1335;
    addPart(glassMaterial, -0.3755, 0.444, frontZ, 0.0058, 0.624, 0.004, 0.0014);
    addPart(glassMaterial, 0.3755, 0.444, frontZ, 0.0058, 0.624, 0.004, 0.0014);
    addPart(glassMaterial, 0, 0.1334, frontZ, soilWidth, 0.006, 0.004, 0.0014);
    addPart(glassMaterial, 0, 0.7546, frontZ, soilWidth, 0.006, 0.004, 0.0014);
    atlasDecal(labelStickerMaterial, -0.3645, 0.441, 0.1356, 0.016, 0.572, '+z', [448, 112, 64, 400]);
    for (const x of [-0.365, 0.365]) for (const y of [0.145, 0.747]) {
      cylinder(glassMaterial, x, y, 0.1221, 0.0105, 0.030, { axis: 'z', seg: 12, res: 1 });
      addScrew(metalMaterial, x, y, 0.138, 0.006, 'z');
      decal(screwSlotMaterial, x, y, 0.1398, 0.0068, 0.0013, '+z');
    }
  }

  if (variant === 3) {
    if (!addSourceColor(original, 0, [42, 154, 159], frameMaterial, yScale)) throw new Error('Missing original turquoise side frame');
    if (!addSourceColor(original, 2, [23, 88, 161], specialMaterial, yScale)) throw new Error('Missing original blue probe');
  }

  // Four visible fasteners sit on the plinth top, outside the soil display footprint.
  for (const x of [-0.418, 0.418]) for (const z of [-0.286, 0.286]) {
    addScrew(metalMaterial, x, 0.077583, z, 0.0075);
    decal(screwSlotMaterial, x, 0.07935, z, 0.008, 0.0015, 'up');
  }

  if (variant === 2) {
    for (let i = 0; i < 3; i++) {
      const x = [-0.2925, 0, 0.2925][i];
      addPart(ivoryMaterial, x, 0.163, 0.1147, 0.062, 0.038, 0.004, 0.003);
      atlasDecal(labelStickerMaterial, x, 0.163, 0.11685, 0.058, 0.035, '+z', [i * 96, 100, 96, 70]);
    }
  }
  atlasDecal(labelStickerMaterial, 0, 0.075843, 0.228, 0.35, 0.055, 'up', [0, 0, 512, 80]);
  atlasDecal(labelStickerMaterial, 0, 0.038, row.d / 2 + 0.00001, 0.29, 0.045, '+z', [0, 0, 512, 80]);
  atlasDecal(labelStickerMaterial, 0, 0.038, -row.d / 2 - 0.00001, 0.25, 0.042, '-z', [0, 184, 400, 66]);
  for (const sign of [-1, 1]) atlasDecal(gripMaterial, sign * (row.w / 2 + 0.00001), 0.0375, 0, 0.19, 0.019, sign > 0 ? '+x' : '-x', [0, 274, 300, 32]);

  fitCatalog(row);
  return { materials, textures, bake: { strength: 0.025 } };
}

export default make;
