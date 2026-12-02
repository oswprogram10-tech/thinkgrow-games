import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];
const vec = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => { const len = Math.hypot(...v) || 1; return v.map((x) => x / len); };

function parseGlb(file) {
  const bytes = readFileSync(file);
  let cursor = 12, json, binary;
  while (cursor < bytes.length) {
    const size = bytes.readUInt32LE(cursor), type = bytes.readUInt32LE(cursor + 4);
    cursor += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', cursor, cursor + size));
    if (type === 0x004e4942) binary = bytes.subarray(cursor, cursor + size);
    cursor += size;
  }

  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const componentBytes = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 })[a.componentType];
    const components = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 })[a.type];
    const stride = view.byteStride || componentBytes * components;
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), values = [];
    for (let i = 0; i < a.count; i++) {
      const item = [];
      for (let k = 0; k < components; k++) {
        const at = start + i * stride + k * componentBytes;
        let value = a.componentType === 5126 ? binary.readFloatLE(at)
          : a.componentType === 5123 ? binary.readUInt16LE(at)
            : a.componentType === 5125 ? binary.readUInt32LE(at) : binary[at];
        if (a.normalized && a.componentType !== 5126) value /= a.componentType === 5123 ? 65535 : 255;
        item.push(value);
      }
      values.push(item);
    }
    return values;
  };
  return { json, accessor };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function copyOriginal(source, materials) {
  const groups = new Map(), sourcePoints = [];
  for (const primitive of source.json.meshes.flatMap((mesh) => mesh.primitives)) {
    const positions = source.accessor(primitive.attributes.POSITION);
    const normals = source.accessor(primitive.attributes.NORMAL);
    const colors = source.accessor(primitive.attributes.COLOR_0);
    const indexAccessor = primitive.indices === undefined ? positions.map((_, i) => [i]) : source.accessor(primitive.indices);
    const indices = indexAccessor.flat();
    for (let i = 0; i < positions.length; i++) {
      sourcePoints.push({ material: primitive.material, p: positions[i], rgb: colors[i].slice(0, 3).map((v) => Math.round(v * 255)) });
    }

    for (let i = 0; i < indices.length; i += 3) {
      const tri = indices.slice(i, i + 3), color = colors[tri[0]].slice(0, 3).map((v) => Math.round(v * 255));
      const key = `${primitive.material}:${color.join(',')}`;
      let group = groups.get(key);
      if (!group) {
        const originalMaterial = source.json.materials[primitive.material];
        const pbr = originalMaterial.pbrMetallicRoughness || {}, metallic = pbr.metallicFactor || 0;
        const factor = pbr.baseColorFactor || [1, 1, 1, 1], darken = metallic > 0.3 ? 1 - metallic : 1;
        const outColor = color.map((v, k) => (v / 255) * factor[k] * darken);
        const material = materials.length;
        materials.push({ name: `${originalMaterial.name} original ${color.join('-')}`, color: [...outColor, 1] });
        group = { material, positions: [], normals: [], indices: [], lookup: new Map(), normalSums: [] };
        groups.set(key, group);
      }

      const local = tri.map((sourceIndex) => {
        const p = positions[sourceIndex], n = normals[sourceIndex];
        const pointKey = p.map((v) => Math.round(v * 1e6)).join(':');
        let at = group.lookup.get(pointKey);
        if (at === undefined) {
          at = group.positions.length / 3;
          group.lookup.set(pointKey, at);
          group.positions.push(...p);
          group.normals.push(0, 0, 0);
          group.normalSums.push([0, 0, 0]);
        }
        const sum = group.normalSums[at];
        for (let k = 0; k < 3; k++) sum[k] += n[k];
        return at;
      });
      group.indices.push(...local);
    }
  }

  for (const group of groups.values()) {
    for (let i = 0; i < group.normalSums.length; i++) group.normals.splice(i * 3, 3, ...unit(group.normalSums[i]));
    const uvs = new Array(group.positions.length / 3 * 2).fill(0);
    allParts().push({ material: group.material, positions: group.positions, normals: group.normals, uvs, indices: group.indices, box: bounds(group.positions) });
  }
  return { sourcePoints, materials };
}

function materialIndex(materials, name, rgb, texture) {
  const index = materials.length;
  materials.push({ name, color: rgba(rgb), ...(texture === undefined ? {} : { texture }) });
  return index;
}

function addDetails(row, sourcePoints, materials, original, variant) {
  const grouped = new Map();
  for (const item of sourcePoints) {
    const key = item.material;
    const list = grouped.get(key) || [];
    list.push(item.p);
    grouped.set(key, list);
  }

  const allOf = (material) => grouped.get(material) || [];
  const base = allOf(0).filter((p) => p[1] <= 0.1);
  const baseBox = bounds(base.flat());
  const baseCenter = (baseBox.min[0] + baseBox.max[0]) / 2;
  const baseY = baseBox.max[1], baseZ = (baseBox.min[2] + baseBox.max[2]) / 2;

  // Source colors are recovered independently from this model's vertex colors.
  const colorsByMaterial = new Map();
  for (const primitive of original.json.meshes.flatMap((mesh) => mesh.primitives)) {
    const colors = original.accessor(primitive.attributes.COLOR_0);
    for (const c of colors) colorsByMaterial.set(`${primitive.material}:${c.slice(0, 3).map((v) => Math.round(v * 255)).join(',')}`, c.slice(0, 3).map((v) => Math.round(v * 255)));
  }
  const bone = [...colorsByMaterial.entries()].find(([key, rgb]) => key.startsWith('2:') && rgb[0] > 180 && rgb[1] > 160);
  const dark = [...colorsByMaterial.entries()].find(([key, rgb]) => key.startsWith('2:') && rgb[0] < 40);
  const steel = [...colorsByMaterial.entries()].find(([key, rgb]) => key.startsWith('1:') && rgb[0] < 120);
  const warmMetal = [...colorsByMaterial.entries()].find(([key, rgb]) => key.startsWith('1:') && rgb[0] > 150);
  const findMaterial = (key) => {
    const [sourceMat, color] = key.split(':');
    const name = `${sourceMat}:${color}`;
    return [...materials.keys()].find((i) => materials[i].name.endsWith(color.replaceAll(',', '-')) && materials[i].name.startsWith(original.json.materials[sourceMat].name))
      ?? materials.findIndex((m) => m.name.includes(name));
  };
  const boneMat = findMaterial(bone[0]), darkMat = findMaterial(dark[0]);
  const steelMat = findMaterial(steel[0]), warmMetalMat = findMaterial(warmMetal[0]);

  // A short Korean identification badge sits on the original front plinth face.
  const labelTextureIndex = 0;
  const labelMat = materialIndex(materials, 'Korean classroom skeleton badge', [255, 255, 255], labelTextureIndex);
  const badge = decal(labelMat, baseCenter, (baseBox.min[1] + baseY) / 2, baseBox.max[2],
    Math.min(0.225, (baseBox.max[0] - baseBox.min[0]) * 0.58), 0.041, '+z');
  void badge;

  // Four low-profile, steel-coloured fasteners attach the stand to the original base.
  const baseW = baseBox.max[0] - baseBox.min[0], baseD = baseBox.max[2] - baseBox.min[2];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(steelMat, baseCenter + sx * baseW * 0.36, baseY + 0.0015, baseZ + sz * baseD * 0.34,
      0.006, 0.003, { axis: 'y', seg: 8, res: 0.1 });
  }

  // The source pole's center and thickness are taken from its own dark steel vertices.
  const steelRgb = steel[0].split(':')[1].split(',').map(Number);
  const steelSourcePoints = sourcePoints.filter((item) => item.material === 1 && item.rgb.every((v, i) => v === steelRgb[i]));
  const pole = steelSourcePoints.filter((item) => item.p[1] > row.h * 0.42).map((item) => item.p);
  const poleBox = bounds(pole.flat());
  const poleX = (poleBox.min[0] + poleBox.max[0]) / 2;
  const poleZ = (poleBox.min[2] + poleBox.max[2]) / 2;
  const poleDepth = poleBox.max[2] - poleBox.min[2];

  // A height-lock collar and small graduation marks make the display stand read as adjustable.
  cylinder(warmMetalMat, poleX, poleBox.min[1] + 0.12, poleZ, Math.max(0.014, poleDepth * 0.65), 0.008,
    { axis: 'y', seg: 10, res: 0.1 });
  const tickFront = poleBox.max[2] + 0.00035;
  for (let i = 0; i < 7; i++) {
    const y = poleBox.min[1] + 0.22 + (poleBox.max[1] - poleBox.min[1] - 0.46) * i / 6;
    const width = i % 3 === 0 ? 0.014 : 0.009;
    roundedBox(boneMat, poleX, y, tickFront, width, 0.0025, 0.001, 0.0004, { seg: 1, res: 0.1 });
  }

  // Find the original support ring and add its small side locking knob without moving it.
  const goldRgb = warmMetal[0].split(':')[1].split(',').map(Number);
  const warmPoints = sourcePoints.filter((item) => item.material === 1 && item.rgb.every((v, i) => v === goldRgb[i])).map((item) => item.p);
  const ringPoints = warmPoints.filter((p) => p[1] > row.h * 0.42 && p[1] < row.h * 0.52 && Math.abs(p[0] - poleX) < 0.18);
  if (ringPoints.length) {
    const ringBox = bounds(ringPoints.flat());
    cylinder(warmMetalMat, ringBox.max[0] + 0.005, (ringBox.min[1] + ringBox.max[1]) / 2,
      (ringBox.min[2] + ringBox.max[2]) / 2, 0.008, 0.012, { axis: 'x', seg: 8, res: 0.1 });
  }

  // A tiny nasal opening complements the original paired dark eye sockets.
  const boneRgb = bone[0].split(':')[1].split(',').map(Number);
  const darkRgb = dark[0].split(':')[1].split(',').map(Number);
  const bonePoints = sourcePoints.filter((item) => item.material === 2 && item.rgb.every((v, i) => v === boneRgb[i]) && item.p[1] > row.h - 0.25).map((item) => item.p);
  const skull = bounds(bonePoints.flat());
  const darkPoints = sourcePoints.filter((item) => item.material === 2 && item.rgb.every((v, i) => v === darkRgb[i]) && item.p[1] > row.h - 0.25).map((item) => item.p);
  const eyes = bounds(darkPoints.flat());
  cylinder(darkMat, (skull.min[0] + skull.max[0]) / 2,
    (eyes.min[1] + eyes.max[1]) / 2 - 0.036, skull.max[2] + 0.0007,
    0.007, 0.002, { axis: 'z', seg: 8, res: 0.1 });

  return { labelMat, baseCenter, baseY, baseZ, variant };
}

export default async function make(row) {
  const source = parseGlb(`${ORIGINALS}/${row.short}.glb`);
  const materials = [];
  const { sourcePoints } = copyOriginal(source, materials);
  const variant = row.short.endsWith('-002') ? 1 : row.short.endsWith('-003') ? 2 : 0;
  const label = await labelTexture([
    { text: '인체 골격', size: 44, color: '#3e4650' },
    { text: `교육용 모형 0${variant + 1}`, size: 26, color: '#635844' },
  ], { width: 420, height: 140, paper: '#f4e8c8', border: '#a18855', radius: 12, out: [256, 96] });
  addDetails(row, sourcePoints, materials, source, variant);
  return { materials, textures: [label], bake: { strength: 0.12 } };
}
