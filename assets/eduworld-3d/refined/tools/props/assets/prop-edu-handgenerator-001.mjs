import { readFile } from 'node:fs/promises';
import { box, cylinder, decal, roundedBox, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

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

async function copyOriginal(colors, originalMaterials) {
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

  for (const group of groups.values()) {
    const materialInfo = originalMaterials[group.material];
    const metallic = materialInfo.pbrMetallicRoughness?.metallicFactor || 0;
    const rgb = group.color.slice();
    // Preserve the metallic source's warm painted pieces, but account for the renderer's
    // removed metal response on its actual blue-grey steel spindle.
    const isSteel = group.material === 1 && Math.max(...rgb) - Math.min(...rgb) < 0.18;
    if (isSteel && metallic > 0.3) for (let k = 0; k < 3; k++) rgb[k] *= 1 - metallic;
    const material = colors.length;
    colors.push({ name: `${materialInfo.name} ${group.color.map((v) => Math.round(v * 255)).join('-')}`, color: [...rgb, 1] });
    allParts().push({ ...group, material, box: bounds(group.positions) });
  }
}

export default async function make() {
  const glb = await readFile(SOURCE);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const materials = [];
  await copyOriginal(materials, json.materials);

  const BOLT = materials.length;
  materials.push({ name: 'Soft graphite mounting screws', color: [0.24, 0.29, 0.31, 1] });
  const SLOT = materials.length;
  materials.push({ name: 'Screw slots', color: [0.12, 0.16, 0.18, 1] });
  const COLLAR = materials.length;
  materials.push({ name: 'Generator spindle bands', color: [0.23, 0.28, 0.3, 1] });
  const BRASS = materials.length;
  materials.push({ name: 'Crank grip ferrules', color: [0.62, 0.38, 0.14, 1] });
  const TERMINAL = materials.length;
  materials.push({ name: 'Red lead terminal', color: [0.8, 0.15, 0.12, 1] });
  const REVERSE = materials.length;
  materials.push({ name: 'Blue reverse terminal', color: [0.09, 0.35, 0.63, 1] });
  const SWITCH_BASE = materials.length;
  materials.push({ name: 'Ivory switch plinth', color: [1, 0.94, 0.74, 1] });
  const SWITCH = materials.length;
  materials.push({ name: 'Switch lever', color: [0.8, 0.15, 0.12, 1] });
  const SOCKET_RING = materials.length;
  materials.push({ name: 'Bulb socket trim', color: [0.17, 0.6, 0.62, 1] });
  const LABEL = materials.length;
  materials.push({ name: 'Front apron label', texture: 0 });
  const CONTROL_LABEL = materials.length;
  materials.push({ name: 'Control pad legend', texture: 1 });

  // Flush slotted fixings anchor the small experiment board to the existing tabletop.
  for (const x of [-0.68, 0.68]) for (const z of [-0.36, 0.36]) {
    cylinder(BOLT, x, 0.525, z, 0.009, 0.006, { axis: 'y', seg: 8, res: 0.1 });
    box(SLOT, x, 0.5285, z, 0.009, 0.001, 0.0018);
  }

  // Fine collars on the existing grey hand-generator shaft and warm wooden crank grip.
  for (const x of [-0.46, -0.08]) cylinder(COLLAR, x, 1.054, 0, 0.029, 0.012, { axis: 'x', seg: 8, res: 0.1 });
  for (const x of [0.32, 0.405]) cylinder(BRASS, x, 1.261, 0, 0.032, 0.009, { axis: 'x', seg: 8, res: 0.1 });

  // Small insulated clips on the two faces of the original front/back experiment panel.
  roundedBox(TERMINAL, -0.047, 1.022, 0.319, 0.036, 0.024, 0.008, 0.004, { seg: 1, res: 1 });
  roundedBox(REVERSE, -0.047, 1.022, -0.319, 0.036, 0.024, 0.008, 0.004, { seg: 1, res: 1 });

  // A visible, color-coded control pad lives on the free front corner of the ivory bench.
  roundedBox(SWITCH_BASE, 0.52, 0.531, 0.35, 0.16, 0.018, 0.10, 0.008, { seg: 1, res: 1 });
  cylinder(SWITCH, 0.485, 0.551, 0.365, 0.012, 0.022, { axis: 'y', seg: 8, res: 0.1 });
  cylinder(REVERSE, 0.555, 0.551, 0.365, 0.012, 0.022, { axis: 'y', seg: 8, res: 0.1 });
  decal(CONTROL_LABEL, 0.52, 0.541, 0.323, 0.12, 0.024, 'up');

  // A narrow teal retaining ring finishes the existing lamp socket without covering its bulb.
  cylinder(SOCKET_RING, 0.548, 0.731, 0.238, 0.043, 0.008, { axis: 'y', seg: 10, res: 0.1 });

  decal(LABEL, 0.43, 0.477, 0.446, 0.34, 0.042, '+z');
  const label = await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="96"><rect width="640" height="96" rx="18" fill="#fff4d0"/><text x="320" y="66" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="49" font-weight="bold" fill="#3d5852">손발전기 · 전구 실험</text></svg>',
    320,
    48,
  );
  const controlLegend = await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="480" height="96"><rect width="480" height="96" rx="12" fill="#f6eccd"/><text x="240" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="48" font-weight="bold" fill="#45635b">전원</text></svg>',
    240,
    48,
  );
  return { materials, textures: [label, controlLegend], bake: { strength: 0.12 } };
}
