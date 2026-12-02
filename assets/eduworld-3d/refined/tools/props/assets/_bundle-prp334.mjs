import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { allParts, box, cylinder, decal, reset, roundedBox } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

function openGlb(file) {
  const glb = readFileSync(file);
  const jsonLength = glb.readUInt32LE(12);
  const document = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const binOffset = 20 + jsonLength + 8;
  const binary = glb.subarray(binOffset);
  const componentReaders = {
    5121: [1, (view, offset) => view.getUint8(offset)],
    5123: [2, (view, offset) => view.getUint16(offset, true)],
    5125: [4, (view, offset) => view.getUint32(offset, true)],
    5126: [4, (view, offset) => view.getFloat32(offset, true)],
  };
  const readAccessor = (index) => {
    const accessor = document.accessors[index], bufferView = document.bufferViews[accessor.bufferView];
    const [bytes, read] = componentReaders[accessor.componentType];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
    const stride = bufferView.byteStride || bytes * width;
    const view = new DataView(binary.buffer, binary.byteOffset + (bufferView.byteOffset || 0) + (accessor.byteOffset || 0));
    const values = new Array(accessor.count * width);
    for (let i = 0; i < accessor.count; i++) for (let j = 0; j < width; j++) {
      values[i * width + j] = read(view, i * stride + j * bytes);
    }
    return { values, width };
  };
  return { document, readAccessor };
}

const rgbKey = (rgb) => rgb.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255)).join(',');
const rgbBytes = (key) => key.split(',').map(Number);

function addTriangleGroups(source, primitive, readAccessor, addMaterial) {
  const { values: positions } = readAccessor(primitive.attributes.POSITION);
  const { values: normals } = readAccessor(primitive.attributes.NORMAL);
  const { values: colors, width: colorWidth } = readAccessor(primitive.attributes.COLOR_0);
  const indices = primitive.indices === undefined
    ? positions.map((_, index) => index / 3)
    : readAccessor(primitive.indices).values;
  const groups = new Map();

  for (let face = 0; face < indices.length; face += 3) {
    const ids = indices.slice(face, face + 3);
    const avg = [0, 1, 2].map((channel) => ids.reduce((sum, id) => sum + colors[id * colorWidth + channel], 0) / 3);
    const key = rgbKey(avg);
    let group = groups.get(key);
    if (!group) {
      group = { material: addMaterial(rgbBytes(key), `volcano-${key.replaceAll(',', '-')}`), positions: [], normals: [], uvs: [], indices: [] };
      groups.set(key, group);
    }
    for (const id of ids) {
      const x = positions[id * 3], y = positions[id * 3 + 1], z = positions[id * 3 + 2];
      group.positions.push(x, y, z);
      group.normals.push(normals[id * 3], normals[id * 3 + 1], normals[id * 3 + 2]);
      group.uvs.push(x, z);
      group.indices.push(group.indices.length);
    }
  }

  for (const group of groups.values()) {
    group.box = bounds(group.positions);
    allParts().push(group);
  }
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], positions[i + axis]);
    max[axis] = Math.max(max[axis], positions[i + axis]);
  }
  return { min, max };
}

function makeLegendSvg() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220">
    <rect width="320" height="220" rx="16" fill="#f7efdc"/>
    <text x="160" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" font-weight="bold" fill="#493a2b">화산 단면</text>
    <path d="M24 56H296" stroke="#b9a98c" stroke-width="3"/>
    <rect x="34" y="73" width="34" height="24" rx="4" fill="#95775b"/><text x="86" y="93" font-family="WenQuanYi Zen Hei" font-size="21" fill="#493a2b">지각</text>
    <rect x="34" y="111" width="34" height="24" rx="4" fill="#ca9f4c"/><text x="86" y="131" font-family="WenQuanYi Zen Hei" font-size="21" fill="#493a2b">맨틀</text>
    <rect x="34" y="149" width="34" height="24" rx="4" fill="#cc271e"/><text x="86" y="169" font-family="WenQuanYi Zen Hei" font-size="21" fill="#493a2b">마그마</text>
    <path d="M25 190H295" stroke="#d5c6a8" stroke-width="2"/>
    <text x="160" y="210" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#766752">뜨거운 지구 속을 살펴봐요</text>
  </svg>`;
}

export default async function make(row) {
  reset();
  const source = openGlb(join(ORIGINALS, `${row.short}.glb`));
  const basePrimitive = source.document.meshes[0].primitives[0];
  const basePosition = source.readAccessor(basePrimitive.attributes.POSITION).values;
  const baseColorData = source.readAccessor(basePrimitive.attributes.COLOR_0);
  const baseRgb = [0, 1, 2].map((channel) => baseColorData.values[channel]);
  const baseBytes = baseRgb.map((value) => Math.round(value * 255));
  const materials = [];
  const materialByColor = new Map();
  const addMaterial = (rgb, name) => {
    const key = rgb.map((v) => Math.round(v)).join(',');
    if (materialByColor.has(key)) return materialByColor.get(key);
    const index = materials.length;
    materials.push({ name, color: [...rgb.map((v) => v / 255), 1] });
    materialByColor.set(key, index);
    return index;
  };

  const baseMat = addMaterial(baseBytes, `display-base-${row.short}`);
  const baseBox = bounds(basePosition);
  const baseW = baseBox.max[0] - baseBox.min[0], baseH = baseBox.max[1] - baseBox.min[1], baseD = baseBox.max[2] - baseBox.min[2];
  const baseTop = baseBox.max[1];
  roundedBox(baseMat, 0, baseH / 2, 0, baseW, baseH, baseD, 0.009, { seg: 1, res: 2 });

  // Reuse the original triangulation and vertex normals for every colored teaching surface.
  const volcanoPrimitive = source.document.meshes[0].primitives[1];
  addTriangleGroups(source, volcanoPrimitive, source.readAccessor, addMaterial);

  const charcoal = addMaterial([16, 23, 33], 'charcoal-display-hardware');
  const paper = addMaterial([247, 239, 220], 'warm-ivory-legend');
  const plateW = Math.min(0.17, baseW * 0.19), plateH = 0.12, plateD = 0.014;
  const plateX = baseW / 2 - plateW / 2 - 0.014;
  const plateZ = Math.min(baseD / 2 - plateD / 2 - 0.017, 0.343);
  const plateY = baseTop + 0.004 + plateH / 2;
  roundedBox(charcoal, plateX, plateY, plateZ, plateW, plateH, plateD, 0.006, { seg: 1, res: 1 });
  roundedBox(paper, plateX, plateY, plateZ + plateD / 2 + 0.001, plateW - 0.016, plateH - 0.016, 0.003, 0.003, { seg: 1, res: 1 });
  const textures = [await drawing(makeLegendSvg(), 256, 176)];
  const legendMaterial = materials.length;
  materials.push({ name: 'printed-korean-volcano-legend', color: [1, 1, 1, 1], texture: 0 });
  const labelW = plateW - 0.023, labelH = plateH - 0.026;
  const labelZ = plateZ + plateD / 2 + 0.003;
  decal(legendMaterial, plateX, plateY, labelZ, labelW, labelH, '+z');

  // Flush corner screws and four paper-retaining rivets make the school exhibit feel finished.
  const cornerX = baseW * 0.445, cornerZ = baseD * 0.405;
  for (const x of [-cornerX, cornerX]) for (const z of [-cornerZ, cornerZ]) {
    cylinder(charcoal, x, baseTop + 0.0015, z, 0.006, 0.003, { axis: 'y', seg: 8, caps: true });
  }
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
    cylinder(charcoal, plateX + dx * (plateW / 2 - 0.009), plateY + dy * (plateH / 2 - 0.009), labelZ + 0.0015, 0.0032, 0.003, { axis: 'z', seg: 8, caps: true });
  }

  return { materials, textures, bake: { strength: 0.12 } };
}
