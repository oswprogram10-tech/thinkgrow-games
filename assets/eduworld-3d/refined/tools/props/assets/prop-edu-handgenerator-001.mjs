import { readFile } from 'node:fs/promises';
import { box, cylinder, decal, roundedBox, allParts } from '../../kit.mjs';
import { drawing, woodTexture } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-handgenerator-001.glb';

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function readAccessor(json, binary, index, width) {
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const start = binary.byteOffset + view.byteOffset + (accessor.byteOffset || 0);
  return new Float32Array(binary.buffer, start, accessor.count * width);
}

function weld(part, textured) {
  const vertices = new Map(), positions = [], normals = [], uvs = [], indices = [];
  for (const oldIndex of part.indices) {
    const p = part.positions.slice(oldIndex * 3, oldIndex * 3 + 3);
    const n = part.normals.slice(oldIndex * 3, oldIndex * 3 + 3);
    // UV seams are unnecessary on untextured parts; sharing those vertices leaves detail budget.
    const uv = textured ? part.uvs.slice(oldIndex * 2, oldIndex * 2 + 2) : [0, 0];
    const key = [...p, ...n, ...uv].map((v) => +v.toFixed(7)).join(',');
    if (!vertices.has(key)) {
      vertices.set(key, positions.length / 3);
      positions.push(...p); normals.push(...n); uvs.push(...uv);
    }
    indices.push(vertices.get(key));
  }
  Object.assign(part, { positions, normals, uvs, indices });
}

function components(group) {
  const triangleCount = group.indices.length / 3;
  const parent = Array.from({ length: triangleCount }, (_, i) => i), shared = new Map();
  const root = (i) => {
    while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; }
    return i;
  };
  for (let t = 0; t < triangleCount; t++) for (let k = 0; k < 3; k++) {
    const index = group.indices[t * 3 + k];
    const key = group.positions.slice(index * 3, index * 3 + 3).map((v) => v.toFixed(7)).join(',');
    if (shared.has(key)) parent[root(t)] = root(shared.get(key));
    else shared.set(key, t);
  }
  const parts = new Map();
  for (let t = 0; t < triangleCount; t++) {
    const key = root(t);
    if (!parts.has(key)) parts.set(key, { positions: [], normals: [], uvs: [], indices: [] });
    const part = parts.get(key);
    for (let k = 0; k < 3; k++) {
      const index = group.indices[t * 3 + k];
      part.indices.push(part.positions.length / 3);
      part.positions.push(...group.positions.slice(index * 3, index * 3 + 3));
      part.normals.push(...group.normals.slice(index * 3, index * 3 + 3));
      part.uvs.push(0, 0);
    }
  }
  return [...parts.values()];
}

async function copyOriginal(materials) {
  const glb = await readFile(SOURCE);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const binStart = 20 + jsonLength + 8;
  const binary = glb.subarray(binStart, binStart + json.buffers[0].byteLength);
  const groups = new Map();

  for (const primitive of json.meshes[0].primitives) {
    const positions = readAccessor(json, binary, primitive.attributes.POSITION, 3);
    const normals = readAccessor(json, binary, primitive.attributes.NORMAL, 3);
    const vertexColors = readAccessor(json, binary, primitive.attributes.COLOR_0, 4);
    const indexAccessor = json.accessors[primitive.indices], indexView = json.bufferViews[indexAccessor.bufferView];
    const indexStart = binary.byteOffset + indexView.byteOffset + (indexAccessor.byteOffset || 0);
    const indices = indexAccessor.componentType === 5123
      ? new Uint16Array(binary.buffer, indexStart, indexAccessor.count)
      : new Uint32Array(binary.buffer, indexStart, indexAccessor.count);

    for (let t = 0; t < indices.length; t += 3) {
      const tri = [indices[t], indices[t + 1], indices[t + 2]];
      const color = [0, 1, 2].map((k) => tri.reduce((sum, v) => sum + vertexColors[v * 4 + k], 0) / 3);
      const key = `${primitive.material}:${color.map((v) => v.toFixed(4)).join(',')}`;
      if (!groups.has(key)) groups.set(key, { material: primitive.material, color, positions: [], normals: [], uvs: [], indices: [] });
      const part = groups.get(key), base = part.positions.length / 3;
      for (const vertex of tri) {
        part.positions.push(positions[vertex * 3], positions[vertex * 3 + 1], positions[vertex * 3 + 2]);
        part.normals.push(normals[vertex * 3], normals[vertex * 3 + 1], normals[vertex * 3 + 2]);
        part.uvs.push(0, 0);
      }
      part.indices.push(base, base + 1, base + 2);
    }
  }

  const swatches = [];
  for (const group of groups.values()) {
    const materialInfo = json.materials[group.material];
    const metallic = materialInfo.pbrMetallicRoughness?.metallicFactor || 0;
    const rgb = group.color.slice();
    // The runner removes metallic shading, so preserve the source metal's apparent darkness.
    if (metallic > 0.3) for (let k = 0; k < 3; k++) rgb[k] *= 1 - metallic;
    const material = materials.length;
    const isGrip = group.material === 0 && rgb[0] > 0.5 && rgb[0] < 0.6;
    materials.push({ name: `${materialInfo.name} ${group.color.map((v) => Math.round(v * 255)).join('-')}`, color: [...rgb, 1], ...(isGrip ? { texture: 2 } : {}) });
    swatches.push({ source: group.material, color: group.color, material });
    for (const part of components(group)) {
      const boxBounds = bounds(part.positions);
      const size = boxBounds.min.map((v, k) => boxBounds.max[k] - v);
      const center = boxBounds.min.map((v, k) => (boxBounds.max[k] + v) / 2);
      const axisAlignedBox = part.indices.length === 36 && part.positions.every((v, i) =>
        Math.min(Math.abs(v - boxBounds.min[i % 3]), Math.abs(v - boxBounds.max[i % 3])) < 1e-6);
      if (axisAlignedBox) {
        // Read each box's own bounds: posts, feet and the two coloured poles retain their full thickness.
        roundedBox(material, ...center, ...size, Math.min(0.005, Math.min(...size) * 0.12), { seg: 1, res: 2 });
      } else {
        // Preserve every winding, wire route and the actual N/S letter geometry, not a redrawn lesson.
        if (isGrip) for (let i = 0; i < part.positions.length / 3; i++) {
          part.uvs[i * 2] = (part.positions[i * 3] - boxBounds.min[0]) / size[0];
          part.uvs[i * 2 + 1] = Math.atan2(part.positions[i * 3 + 2] - center[2], part.positions[i * 3 + 1] - center[1]) / (2 * Math.PI);
        }
        if (group.material === 2 && rgb[0] === 1 && rgb[1] < 0.9) {
          // Smooth the existing bulb without changing any of its vertex positions or bounds.
          for (let i = 0; i < part.positions.length; i += 3) {
            const n = [0, 1, 2].map((k) => (part.positions[i + k] - center[k]) / (size[k] * size[k]));
            const length = Math.hypot(...n);
            part.normals.splice(i, 3, ...n.map((v) => v / length));
          }
        }
        allParts().push({ ...part, material, box: boxBounds });
      }
    }
  }
  return (source, test) => {
    const swatch = swatches.find((s) => s.source === source && test(s.color));
    if (!swatch) throw new Error('Original hand-generator colour not found.');
    return swatch.material;
  };
}

export default async function make(row) {
  const materials = [];
  const swatch = await copyOriginal(materials);
  const STEEL = swatch(1, (c) => c[0] > 0.3 && c[0] < 0.4);
  const BRASS = swatch(1, (c) => c[0] > 0.68);
  const IVORY = swatch(0, (c) => c[0] === 1);
  const DARK = swatch(0, (c) => c[0] < 0.05);
  const RED = swatch(0, (c) => c[0] > 0.7 && c[1] < 0.2);
  const BLUE = swatch(0, (c) => c[0] < 0.1 && c[2] > 0.6);
  const LABEL = materials.length;
  materials.push({ name: 'Korean experiment identification', texture: 0 });
  const INSTRUCTIONS = materials.length;
  materials.push({ name: 'Korean hand crank instructions', texture: 1 });
  const BULB_LABEL = materials.length;
  materials.push({ name: 'Bulb identification', texture: 3 });

  const screw = (x, y, z, radius = 0.009) => {
    cylinder(STEEL, x, y, z, radius, 0.004, { axis: 'y', seg: 8, res: 1 });
    box(DARK, x, y + 0.0024, z, radius * 1.3, 0.001, 0.002);
  };
  // Fixings sit on the actual raised demonstration plinth and bearing feet.
  for (const x of [-0.622, 0.208]) for (const z of [-0.338, 0.307]) screw(x, 0.575, z);
  for (const x of [-0.568333, 0.155]) for (const z of [-0.076, 0.076]) screw(x, 0.5957, z, 0.008);

  // Lock rings follow the original spindle and wood grip, with no change to the crank silhouette.
  for (const x of [-0.485, -0.079]) cylinder(STEEL, x, 1.054, 0, 0.029, 0.01, { axis: 'x', seg: 12, res: 1 });
  for (const x of [0.307, 0.432]) cylinder(BRASS, x, 1.260667, 0, 0.0315, 0.007, { axis: 'x', seg: 12, res: 1 });

  // Paired bearing-cap screws and the crank's attachment screw sit against the source parts.
  for (const x of [-0.611, 0.1977]) for (const sign of [-1, 1]) {
    const y = 1.054 + sign * 0.033, z = sign * 0.033;
    cylinder(STEEL, x, y, z, 0.007, 0.004, { axis: 'x', seg: 8, res: 1 });
    box(DARK, x + (x < 0 ? -0.0024 : 0.0024), y, z, 0.001, 0.009, 0.0015);
  }
  cylinder(STEEL, 0.309, 1.071, 0, 0.01, 0.004, { axis: 'x', seg: 8, res: 1 });
  box(DARK, 0.3114, 1.071, 0, 0.001, 0.012, 0.002);

  // Insulating sleeves touch the existing carbon brush blocks and their matching original leads.
  for (const [x, insulation] of [[0.025833, RED], [0.093, BLUE]]) {
    cylinder(insulation, x, 1.124, 0, 0.0085, 0.014, { axis: 'y', seg: 8, res: 1 });
  }

  // The source red and blue leads still end at their original brass terminals.
  for (const [x, insulation] of [[0.470167, RED], [0.625167, BLUE]]) {
    cylinder(insulation, x, 0.576, 0.237667, 0.017, 0.009, { axis: 'y', seg: 10, res: 1 });
    screw(x, 0.6005, 0.237667, 0.01);
  }

  // Fine screw threads and ceramic ribs refine the original bulb holder, in its own colours.
  for (const y of [0.592, 0.616, 0.640]) cylinder(BRASS, 0.547667, y, 0.237667, 0.0553, 0.004, { axis: 'y', seg: 12, res: 1 });
  for (const y of [0.678, 0.703]) cylinder(IVORY, 0.547667, y, 0.237667, 0.0458, 0.004, { axis: 'y', seg: 12, res: 1 });

  // Printed plates stay inside the catalog footprint, clear of the existing circuit paths.
  decal(LABEL, -0.206667, 0.548, 0.348, 0.45, 0.040, '+z');
  decal(INSTRUCTIONS, 0.527, 0.524, -0.20, 0.29, 0.12, 'up');
  decal(BULB_LABEL, 0.547667, 0.524, 0.393, 0.090, 0.032, 'up');
  const label = await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="80"><rect width="640" height="80" rx="10" fill="#fff4d0"/><rect x="4" y="4" width="632" height="72" rx="8" fill="none" stroke="#bca86b" stroke-width="3"/><text x="320" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="58" font-weight="bold" fill="#3d5852">수동 발전기</text></svg>',
    320,
    40,
  );
  const instructions = await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="200"><rect width="480" height="200" rx="12" fill="#fff4d0"/><rect x="6" y="6" width="468" height="188" rx="9" fill="none" stroke="#6eaaa4" stroke-width="4"/><text x="240" y="86" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="43" font-weight="bold" fill="#3d5852">손잡이를 돌려요</text><text x="240" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="#3d5852">전구가 켜져요</text></svg>',
    288,
    120,
  );
  const grain = await woodTexture({ base: [255, 255, 255], grain: 0.025 }, { size: 128, marks: false, seed: 364 });
  const bulbLabel = await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="64"><rect width="180" height="64" rx="8" fill="#fff4d0"/><rect x="3" y="3" width="174" height="58" rx="6" fill="none" stroke="#6eaaa4" stroke-width="3"/><text x="90" y="47" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="44" font-weight="bold" fill="#3d5852">전구</text></svg>',
    180,
    64,
  );

  // The catalog is rounded to 0.1 mm. Apply that tiny correction uniformly to all source parts and details.
  const scale = [row.w / 1.5499999523162842, row.h / 1.2940804958343506, row.d / 0.8886666893959045];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i++) part.positions[i] *= scale[i % 3];
    part.box = bounds(part.positions);
    weld(part, materials[part.material].texture !== undefined);
  }
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`Hand-generator point budget exceeded: ${points}`);
  return { materials, textures: [label, instructions, grain, bulbLabel], bake: { strength: 0.08 } };
}
