import { readFile } from 'node:fs/promises';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

function readChunk(buffer) {
  let json, binary;
  for (let offset = 12; offset < buffer.length;) {
    const length = buffer.readUInt32LE(offset), type = buffer.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(buffer.toString('utf8', offset + 8, offset + 8 + length));
    if (type === 0x004e4942) binary = buffer.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  return { json, binary };
}

function accessorValues(json, binary, index) {
  const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
  const count = accessor.count, components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[accessor.componentType];
  const stride = view.byteStride || components * bytes, offset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
  const read = accessor.componentType === 5126 ? (p) => binary.readFloatLE(p)
    : accessor.componentType === 5121 ? (p) => binary.readUInt8(p)
      : accessor.componentType === 5123 ? (p) => binary.readUInt16LE(p) : (p) => binary.readUInt32LE(p);
  const scale = accessor.normalized ? (accessor.componentType === 5121 ? 255 : accessor.componentType === 5123 ? 65535 : 4294967295) : 1;
  const values = [];
  for (let i = 0; i < count; i++) {
    const item = [];
    for (let c = 0; c < components; c++) item.push(read(offset + i * stride + c * bytes) / scale);
    values.push(item);
  }
  return values;
}

function boundsOf(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let a = 0; a < 3; a++) {
    min[a] = Math.min(min[a], positions[i + a]);
    max[a] = Math.max(max[a], positions[i + a]);
  }
  return { min, max };
}

function colorKey(color) { return color.slice(0, 3).map((value) => value.toFixed(6)).join(','); }

function sourceGroups(json, binary, primitive) {
  const attr = primitive.attributes, positions = accessorValues(json, binary, attr.POSITION);
  const normals = attr.NORMAL === undefined ? positions.map(() => [0, 1, 0]) : accessorValues(json, binary, attr.NORMAL);
  const colors = attr.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : accessorValues(json, binary, attr.COLOR_0);
  const uvs = attr.TEXCOORD_0 === undefined ? positions.map(() => [0, 0]) : accessorValues(json, binary, attr.TEXCOORD_0);
  const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessorValues(json, binary, primitive.indices).flat();
  const groups = new Map();
  for (let i = 0; i + 2 < indices.length; i += 3) {
    const tri = indices.slice(i, i + 3), color = colors[tri[0]], key = colorKey(color);
    let group = groups.get(key);
    if (!group) { group = { color: color.slice(0, 3), positions: [], normals: [], uvs: [], indices: [], vertexMap: new Map() }; groups.set(key, group); }
    for (const sourceIndex of tri) {
      let targetIndex = group.vertexMap.get(sourceIndex);
      if (targetIndex === undefined) {
        targetIndex = group.positions.length / 3;
        group.vertexMap.set(sourceIndex, targetIndex);
        group.positions.push(...positions[sourceIndex]);
        group.normals.push(...normals[sourceIndex]);
        group.uvs.push(...uvs[sourceIndex]);
      }
      group.indices.push(targetIndex);
    }
  }
  return [...groups.values()].map((group) => ({ ...group, box: boundsOf(group.positions) }));
}

function colorMaterial(color, name) { return { name, color: [...color, 1] }; }

export default async function make(row) {
  const source = await readFile(`${ORIGINALS}/${row.short}.glb`), { json, binary } = readChunk(source);
  const primitives = json.meshes[0].primitives;
  const shellGroups = sourceGroups(json, binary, primitives[0]);
  if (shellGroups.length !== 2) throw new Error(`${row.short}: expected the original two shell colours`);
  shellGroups.sort((a, b) => a.box.min[1] - b.box.min[1]);

  const materials = [], materialByColor = new Map();
  const ensureMaterial = (color, name) => {
    const key = colorKey(color);
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push(colorMaterial(color, name));
    }
    return materialByColor.get(key);
  };
  const baseMat = ensureMaterial(shellGroups[0].color, 'Original colour · board edge');
  const topMat = ensureMaterial(shellGroups[1].color, 'Original colour · ivory plotting face');
  const geometry = [];
  for (let pi = 1; pi < primitives.length; pi++) {
    for (const group of sourceGroups(json, binary, primitives[pi])) {
      const material = ensureMaterial(group.color, pi === 1 ? 'Original colour · grid and axes' : 'Original colour · plotted lesson details');
      geometry.push({ ...group, material });
    }
  }
  const gridMat = geometry.find((part) => part.material !== baseMat && part.material !== topMat)?.material ?? baseMat;
  for (const part of geometry) allParts().push(part);

  const base = shellGroups[0].box, face = shellGroups[1].box;
  const baseW = base.max[0] - base.min[0], baseH = base.max[1] - base.min[1], baseD = base.max[2] - base.min[2];
  const faceW = face.max[0] - face.min[0], faceH = face.max[1] - face.min[1], faceD = face.max[2] - face.min[2];
  const detailOpts = { seg: 2, res: 0.18, uv: 0.3 };
  roundedBox(baseMat, 0, (base.min[1] + base.max[1]) / 2, 0, baseW, baseH, baseD, 0.009, detailOpts);
  roundedBox(topMat, 0, (face.min[1] + face.max[1]) / 2, 0, faceW, faceH, faceD, 0.006, detailOpts);

  // A fine inset-looking gasket line follows the four exposed side edges beneath the top.
  const seam = Math.max(0.001, Math.min(0.0018, baseH * 0.028));
  const seamY = base.max[1] - seam * 2;
  roundedBox(gridMat, 0, seamY, baseD / 2 - seam / 2, baseW - 0.05, seam, seam, seam * 0.35, { seg: 1, res: 1 });
  roundedBox(gridMat, 0, seamY, -baseD / 2 + seam / 2, baseW - 0.05, seam, seam, seam * 0.35, { seg: 1, res: 1 });
  roundedBox(gridMat, baseW / 2 - seam / 2, seamY, 0, seam, seam, baseD - 0.05, seam * 0.35, { seg: 1, res: 1 });
  roundedBox(gridMat, -baseW / 2 + seam / 2, seamY, 0, seam, seam, baseD - 0.05, seam * 0.35, { seg: 1, res: 1 });

  // Low-profile rubber corner bumpers and inset-style carrying grips sit within the catalog footprint.
  const bumperH = Math.min(0.022, baseH * 0.32), bumperW = 0.018, bumperD = 0.003;
  for (const sx of [-1, 1]) {
    roundedBox(gridMat, sx * (baseW / 2 - bumperW / 2), baseH * 0.49, baseD / 2 - bumperD / 2, bumperW, bumperH, bumperD, 0.0012, { seg: 1, res: 1 });
    const gripX = sx * (baseW / 2 - 0.0015);
    roundedBox(gridMat, gripX, baseH * 0.46, 0, 0.003, Math.min(0.023, baseH * 0.30), Math.min(0.145, baseD * 0.29), 0.0013, { seg: 1, res: 1 });
    roundedBox(topMat, sx * (baseW / 2 - 0.0024), baseH * 0.46, 0, 0.0012, Math.min(0.005, baseH * 0.07), Math.min(0.092, baseD * 0.18), 0.0005, { seg: 1, res: 1 });
  }

  // Small flush fasteners on the front/back edge give the portable board a finished frame.
  const screwY = baseH * 0.53, screwX = baseW * 0.39, screwZ = baseD / 2 - 0.0014;
  for (const side of [-1, 1]) for (const sx of [-1, 1]) {
    cylinder(gridMat, sx * screwX, screwY, side * screwZ, 0.006, 0.0028, { axis: 'z', seg: 8, bevel: 0.0007, res: 1 });
  }

  // Four slotted, flush fasteners sit on the clear ivory margin, away from the plotted grid and markers.
  const topScrewX = faceW / 2 - 0.018, topScrewZ = faceD / 2 - 0.018;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(gridMat, sx * topScrewX, face.max[1] + 0.00125, sz * topScrewZ, 0.0065, 0.0025, { axis: 'y', seg: 8, bevel: 0.0006, res: 1 });
    roundedBox(topMat, sx * topScrewX, face.max[1] + 0.00225, sz * topScrewZ, 0.0065, 0.0005, 0.0012, 0.0002, { seg: 1, res: 1 });
  }

  const texture = await labelTexture([{ text: '좌표 평면', size: 58 }], {
    paper: '#ffefbc', border: '#556879', radius: 12, out: [320, 96],
  });
  const labelMaterial = materials.length;
  materials.push({ name: 'Small Korean edge label', texture: 0 });
  const labelW = Math.min(0.30, baseW * 0.30), labelH = Math.min(0.032, baseH * 0.44);
  decal(labelMaterial, 0, baseH * 0.52, baseD / 2 + 0.0002, labelW, labelH, '+z');

  return {
    materials,
    textures: [texture],
    bake: { strength: 0.12 },
  };
}
