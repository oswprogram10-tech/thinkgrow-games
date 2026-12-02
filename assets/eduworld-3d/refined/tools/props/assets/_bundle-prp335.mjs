import { readFileSync } from 'node:fs';
import { box, roundedBox, cylinder, decal, allParts } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const TABLE_TOP = 0.4778260887;
const RGB = {
  wood: [152 / 255, 80 / 255, 32 / 255, 1],
  sand: [1, 240 / 255, 192 / 255, 1],
  rubber: [8 / 255, 16 / 255, 16 / 255, 1],
  frame: [8 / 255, 16 / 255, 32 / 255, 1],
  brass: [202 / 255, 159 / 255, 76 / 255, 1],
};

const TYPE = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
const SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT2: 4, MAT3: 9, MAT4: 16 };

function glbChunks(file) {
  const data = readFileSync(file);
  let offset = 12, json, binary;
  while (offset < data.length) {
    const length = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    offset += 8;
    const chunk = data.subarray(offset, offset + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    else if (type === 0x004e4942) binary = chunk;
    offset += length;
  }
  return { json, binary };
}

function accessor(json, binary, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView], [bytes, method] = TYPE[a.componentType];
  const width = SIZE[a.type], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * width;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, c) => binary[method](start + i * stride + c * bytes)));
}

function copyLessonGeometry(short) {
  const { json, binary } = glbChunks(`${ORIGINALS}/${short}.glb`);
  const source = json.meshes[0].primitives.find((p) => p.material === 2);
  if (!source) throw new Error(`Original lesson geometry not found for ${short}`);
  const positions = accessor(json, binary, source.attributes.POSITION);
  const normals = accessor(json, binary, source.attributes.NORMAL);
  const colors = accessor(json, binary, source.attributes.COLOR_0);
  const sourceUv = source.attributes.TEXCOORD_0 === undefined ? null : accessor(json, binary, source.attributes.TEXCOORD_0);
  const sourceIndices = source.indices === undefined ? positions.map((_, i) => i) : accessor(json, binary, source.indices).flat();
  const buckets = new Map();

  for (let t = 0; t < sourceIndices.length; t += 3) {
    const triangle = sourceIndices.slice(t, t + 3);
    const rgba = [0, 1, 2].map((c) => Math.round(triangle.reduce((sum, i) => sum + colors[i][c], 0) / 3 * 255));
    const key = rgba.join(',');
    let group = buckets.get(key);
    if (!group) {
      group = { color: [...rgba.map((c) => c / 255), 1], positions: [], normals: [], uvs: [], indices: [], remap: new Map(), min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      buckets.set(key, group);
    }
    for (const originalIndex of triangle) {
      let localIndex = group.remap.get(originalIndex);
      if (localIndex === undefined) {
        localIndex = group.positions.length / 3;
        group.remap.set(originalIndex, localIndex);
        const p = positions[originalIndex], n = normals[originalIndex], uv = sourceUv?.[originalIndex] || [0, 0];
        group.positions.push(...p);
        group.normals.push(...n);
        group.uvs.push(...uv);
        for (let k = 0; k < 3; k++) {
          group.min[k] = Math.min(group.min[k], p[k]);
          group.max[k] = Math.max(group.max[k], p[k]);
        }
      }
      group.indices.push(localIndex);
    }
  }

  const output = [];
  for (const group of buckets.values()) {
    group.material = output.length;
    group.box = { min: group.min, max: group.max };
    delete group.remap;
    delete group.min;
    delete group.max;
    output.push(group);
  }
  return output;
}

function addLessonParts(row, materials) {
  const lesson = copyLessonGeometry(row.short);
  const materialOffset = materials.length;
  for (const item of lesson) {
    item.material += materialOffset;
    materials.push({ name: `Original lesson ${item.color.slice(0, 3).map((v) => Math.round(v * 255)).join('-')}`, color: item.color });
    allParts().push(item);
  }
}

export default async function make(row) {
  const materials = [
    { name: 'Warm original timber', color: RGB.wood },
    { name: 'Original pale sand enamel', color: RGB.sand },
    { name: 'Original rubber feet', color: RGB.rubber },
    { name: 'Original dark metal supports', color: RGB.frame },
    { name: 'Original ochre detail', color: RGB.brass },
    { name: 'Korean information label', texture: 0 },
  ];
  const textures = [await labelTexture([{ text: '화석 발굴', size: 44, color: '#735233' }], { paper: '#fff0cc', border: '#bc9257', radius: 12, out: [256, 112] })];
  const WOOD = 0, SAND = 1, RUBBER = 2, FRAME = 3, BRASS = 4, LABEL = 5;
  const W = row.w, D = row.d, legX = 0.633, legZ = 0.4075;
  const top = TABLE_TOP, wallTop = 0.438, deckBottom = 0.228, deckTop = 0.307, wallHeight = wallTop - deckTop;
  const shape = { seg: 2, res: 0.38, uv: 1 };

  // The broad cream work ledge and the open, warm timber sand tray keep the original proportions.
  roundedBox(SAND, 0, (deckBottom + deckTop) / 2, 0, W, deckTop - deckBottom, D, 0.018, shape);
  const wallY = (deckTop + wallTop) / 2;
  const wallOptions = { seg: 2, res: 0.4, uv: 0.8 };
  roundedBox(WOOD, -0.635, wallY, 0, 0.05, wallHeight, 0.87, 0.009, wallOptions);
  roundedBox(WOOD, 0.635, wallY, 0, 0.05, wallHeight, 0.87, 0.009, wallOptions);
  roundedBox(WOOD, 0, wallY, -0.41, 1.32, wallHeight, 0.05, 0.009, wallOptions);
  roundedBox(WOOD, 0, wallY, 0.41, 1.32, wallHeight, 0.05, 0.009, wallOptions);

  // A recessed sand bed sits directly beneath the untouched, source-exact lesson sculptures.
  roundedBox(SAND, 0, 0.3952, 0, 1.22, 0.022, 0.77, 0.004, { seg: 1, res: 0.5, uv: 1 });

  // Four original-thickness square posts and broad rubber shoes; all meet the table ledge.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(RUBBER, sx * legX, 0.0335, sz * legZ, 0.104, 0.067, 0.104, 0.012, { seg: 2, res: 0.3, uv: 0.4 });
    roundedBox(FRAME, sx * legX, 0.14, sz * legZ, 0.054, 0.1826, 0.055, 0.005, { seg: 1, res: 1, uv: 0.3 });
  }

  // Small edge fasteners and a short measuring scale on the front lip.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(BRASS, sx * 0.635, wallTop - 0.0015, sz * 0.41, 0.008, 0.003, { axis: 'y', seg: 8, res: 1, uv: 1 });
  }
  for (let i = 0; i <= 8; i++) {
    const x = -0.42 + i * 0.105, length = i % 2 === 0 ? 0.028 : 0.018;
    box(BRASS, x, wallTop - 0.0009, 0.41, 0.0035, 0.0018, length, { res: 0 });
  }

  // The short timber guides and raised ivory marker follow the original's front/back placements.
  roundedBox(WOOD, -0.3045, 0.4565, 0.341, 0.317, 0.025, 0.024, 0.004, { seg: 2, res: 1, uv: 0.3 });
  roundedBox(SAND, -0.0975, 0.4565, 0.3405, 0.085, 0.043, 0.055, 0.006, { seg: 2, res: 1, uv: 0.4 });
  roundedBox(WOOD, 0.36, 0.4565, -0.341, 0.30, 0.025, 0.024, 0.004, { seg: 2, res: 1, uv: 0.3 });
  roundedBox(SAND, 0, 0.36, 0.4405, 0.23, 0.058, 0.009, 0.006, { seg: 2, res: 1, uv: 0.4 });
  decal(LABEL, 0, 0.36, 0.4453, 0.205, 0.038, '+z');

  // A compact under-edge tool rack holds a hand brush and a small trowel, tucked clear of the legs.
  roundedBox(WOOD, 0, 0.175, 0.25, 0.36, 0.012, 0.09, 0.003, { seg: 1, res: 1, uv: 0.4 });
  roundedBox(WOOD, 0, 0.204, 0.207, 0.36, 0.046, 0.008, 0.003, { seg: 1, res: 1, uv: 0.3 });
  roundedBox(WOOD, 0, 0.204, 0.293, 0.36, 0.046, 0.008, 0.003, { seg: 1, res: 1, uv: 0.3 });
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * 0.176, 0.204, 0.25, 0.008, 0.046, 0.09, 0.003, { seg: 1, res: 1, uv: 0.3 });
  roundedBox(WOOD, -0.105, 0.187, 0.25, 0.15, 0.012, 0.012, 0.004, { seg: 1, res: 1, uv: 0.3 });
  roundedBox(SAND, -0.02, 0.187, 0.25, 0.035, 0.014, 0.03, 0.005, { seg: 1, res: 1, uv: 0.3 });
  roundedBox(WOOD, 0.075, 0.187, 0.265, 0.10, 0.01, 0.009, 0.004, { seg: 1, res: 1, uv: 0.3 });
  roundedBox(FRAME, 0.132, 0.187, 0.265, 0.036, 0.014, 0.028, 0.006, { seg: 1, res: 1, uv: 0.3 });
  cylinder(BRASS, -0.15, 0.187, 0.25, 0.008, 0.012, { axis: 'x', seg: 8, res: 1, uv: 0.4 });

  addLessonParts(row, materials);
  return { materials, textures, bake: { strength: 0.12 } };
}
