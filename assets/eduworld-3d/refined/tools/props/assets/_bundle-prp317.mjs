import { readFileSync } from 'node:fs';
import { allParts, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const SRC = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const METALLIC_REDUCTION = 1 - 0.48;
const C = {
  foot: [0.0395462, 0.0544803, 0.0684782, 1],
  navy: [0.0343398, 0.0703601, 0.1247718, 1],
  ivory: [1, 0.9386857, 0.7379104, 1],
  mint: [0.1651322, 0.6038274, 0.6239604, 1],
  green: [0.2158605, 0.4735315, 0.3139887, 1],
  blue: [0.0886556, 0.3467041, 0.6307572, 1],
  red: [0.7991027, 0.1529261, 0.1169707, 1],
  pale: [0.9046612, 0.8631572, 0.7605245, 1],
  steel: [0.3324515 * METALLIC_REDUCTION, 0.4072402 * METALLIC_REDUCTION, 0.4735315 * METALLIC_REDUCTION, 1],
  brass: [0.7011019 * METALLIC_REDUCTION, 0.4677838 * METALLIC_REDUCTION, 0.1499598 * METALLIC_REDUCTION, 1],
  copper: [0.8307699 * METALLIC_REDUCTION, 0.3762621 * METALLIC_REDUCTION, 0.1384316 * METALLIC_REDUCTION, 1],
  lessonGold: [0.7011019, 0.4677838, 0.1499598, 1],
  lessonYellow: [0.8962694, 0.5840784, 0.1094617, 1],
  ink: [0.13, 0.16, 0.17, 1],
};

const K = {
  foot: '0.040,0.054,0.068', navy: '0.034,0.070,0.125', ivory: '1.000,0.939,0.738',
  mint: '0.165,0.604,0.624', green: '0.216,0.474,0.314', blue: '0.089,0.347,0.631',
  red: '0.799,0.153,0.117', pale: '0.905,0.863,0.761', steel: '0.332,0.407,0.474',
  brass: '0.701,0.468,0.150', yellow: '0.896,0.584,0.109', copper: '0.831,0.376,0.138',
};

const MATERIAL = { foot: 0, apron: 1, ivory: 2, navy: 3, steel: 4, metalBrass: 5, red: 6, blue: 7, pale: 8, compass: 9, gold: 10, yellow: 11, label: 12, ink: 13, copper: 14, hardware: 15, gaugeLabel: 16 };

function sourceMapping(short) {
  if (short.endsWith('-001')) return [
    { [K.foot]: MATERIAL.foot, [K.mint]: MATERIAL.apron, [K.ivory]: MATERIAL.ivory },
    { [K.navy]: MATERIAL.navy, [K.steel]: MATERIAL.steel, [K.brass]: MATERIAL.metalBrass },
    { [K.red]: MATERIAL.red, [K.blue]: MATERIAL.blue, [K.pale]: MATERIAL.pale },
  ];
  if (short.endsWith('-002')) return [
    { [K.foot]: MATERIAL.foot, [K.green]: MATERIAL.apron, [K.ivory]: MATERIAL.ivory },
    { [K.navy]: MATERIAL.navy, [K.brass]: MATERIAL.compass },
    { [K.red]: MATERIAL.red, [K.blue]: MATERIAL.blue, [K.brass]: MATERIAL.gold, [K.yellow]: MATERIAL.yellow },
  ];
  return [
    { [K.foot]: MATERIAL.foot, [K.blue]: MATERIAL.apron, [K.ivory]: MATERIAL.ivory, [K.pale]: MATERIAL.pale, [K.navy]: MATERIAL.navy },
    { [K.navy]: MATERIAL.navy, [K.steel]: MATERIAL.steel, [K.copper]: null },
    { [K.ivory]: MATERIAL.ivory, [K.red]: MATERIAL.red },
  ];
}

function sourceParts(short) {
  const glb = readFileSync(`${SRC}/${short}.glb`);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const bin = glb.subarray(28 + jsonLength);
  const componentBytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const typeComponents = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const readAccessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const n = typeComponents[a.type], size = componentBytes[a.componentType], values = [];
    for (let i = 0; i < a.count; i++) {
      const row = [];
      for (let k = 0; k < n; k++) {
        const p = offset + (i * n + k) * size;
        row.push(a.componentType === 5126 ? bin.readFloatLE(p)
          : a.componentType === 5121 ? bin[p]
            : a.componentType === 5123 ? bin.readUInt16LE(p) : bin.readUInt32LE(p));
      }
      values.push(row);
    }
    return values;
  };
  const mapping = sourceMapping(short);
  for (const [primitiveIndex, primitive] of json.meshes[0].primitives.entries()) {
    const partMap = mapping[primitiveIndex] || {};
    const positions = readAccessor(primitive.attributes.POSITION);
    const normals = readAccessor(primitive.attributes.NORMAL);
    const colors = readAccessor(primitive.attributes.COLOR_0);
    const sourceIndices = primitive.indices === undefined
      ? positions.map((_, i) => [i]) : readAccessor(primitive.indices);
    const groups = new Map();
    for (let i = 0; i < sourceIndices.length; i += 3) {
      const tri = sourceIndices.slice(i, i + 3).map((v) => v[0]);
      const colorKey = colors[tri[0]].slice(0, 3).map((v) => v.toFixed(3)).join(',');
      const material = partMap[colorKey];
      if (material === undefined || material === null) continue;
      const group = groups.get(material) || { p: [], n: [], u: [], ix: [] };
      const base = group.p.length / 3;
      for (const vertex of tri) {
        group.p.push(...positions[vertex]);
        group.n.push(...normals[vertex]);
        group.u.push(0, 0);
      }
      group.ix.push(base, base + 1, base + 2);
      groups.set(material, group);
    }
    for (const [material, group] of groups) {
      const min = [0, 1, 2].map((k) => Math.min(...group.p.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map((k) => Math.max(...group.p.filter((_, i) => i % 3 === k)));
      allParts().push({ material, positions: group.p, normals: group.n, uvs: group.u, indices: group.ix, box: { min, max } });
    }
  }
}

function screw(material, x, y, z) {
  cylinder(material, x, y + 0.001, z, 0.007, 0.002, { axis: 'y', seg: 8, bevel: 0.0005, res: 1 });
  roundedBox(MATERIAL.ink, x, y + 0.0022, z, 0.007, 0.0005, 0.0012, 0.0002, { seg: 1, res: 1 });
}

function tabletopDetails(row, labelTextureMaterial, surfaceY) {
  const { w: W, d: D } = row;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    screw(MATERIAL.steel, sx * (W / 2 - 0.085), surfaceY, sz * (D / 2 - 0.085));
  }
  const edgeBottom = row.id.endsWith('-001') ? 0.344 : 0.368;
  const edgeHeight = row.id.endsWith('-001') ? 0.061 : 0.065;
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.082), y = edgeBottom + edgeHeight / 2;
    cylinder(MATERIAL.hardware, x, y, D / 2 - 0.002, 0.008, 0.003, { axis: 'z', seg: 8, bevel: 0.0006, res: 1 });
    roundedBox(MATERIAL.ink, x, y, D / 2 - 0.0009, 0.008, 0.001, 0.0005, 0.0002, { seg: 1, res: 1 });
  }
  decal(labelTextureMaterial, 0, edgeBottom + edgeHeight * 0.5, D / 2 + 0.0002, 0.24, 0.042, '+z');
}

function coilRing(material, x, y, z, ringRadius, wireRadius, { around = 16, cross = 6 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= around; i++) {
    const u = (i / around) * Math.PI * 2, cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j <= cross; j++) {
      const v = (j / cross) * Math.PI * 2, cv = Math.cos(v), sv = Math.sin(v);
      positions.push(x + wireRadius * sv, y + (ringRadius + wireRadius * cv) * cu, z + (ringRadius + wireRadius * cv) * su);
      normals.push(sv, cv * cu, cv * su);
      uvs.push(i / around, j / cross);
    }
  }
  const stride = cross + 1;
  for (let i = 0; i < around; i++) for (let j = 0; j < cross; j++) {
    const a = i * stride + j, b = a + stride, c = b + 1, d = a + 1;
    indices.push(a, b, c, a, c, d);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions, normals, uvs, indices, box: { min, max } });
}

function coilWinding() {
  const turns = 10, first = -0.252, last = 0.182;
  for (let i = 0; i < turns; i++) {
    const x = first + (last - first) * i / (turns - 1);
    coilRing(MATERIAL.copper, x, 0.655, 0, 0.0969, 0.0068);
  }
}

function meterScale() {
  const cx = 0.310, cy = 0.535, z = 0.269;
  const marks = [
    [cx, cy + 0.035, 0.0035, 0.008], [cx + 0.025, cy + 0.025, 0.008, 0.003],
    [cx + 0.035, cy, 0.0035, 0.008], [cx + 0.025, cy - 0.025, 0.008, 0.003],
    [cx, cy - 0.035, 0.0035, 0.008], [cx - 0.025, cy - 0.025, 0.008, 0.003],
    [cx - 0.035, cy, 0.0035, 0.008], [cx - 0.025, cy + 0.025, 0.008, 0.003],
  ];
  for (const [x, y, w, h] of marks) roundedBox(MATERIAL.ink, x, y, z, w, h, 0.001, 0.0003, { seg: 1, res: 1 });
  decal(MATERIAL.gaugeLabel, cx, cy + 0.022, z + 0.0003, 0.019, 0.009, '+z');
}

export default async function make(row) {
  const is001 = row.short.endsWith('-001');
  const is002 = row.short.endsWith('-002');
  const is003 = row.short.endsWith('-003');
  const apronColor = is001 ? C.mint : is002 ? C.green : C.blue;
  const labelLines = is001 ? [{ text: '자기장 관찰', size: 34 }, { text: '말굽자석 실험', size: 24, color: '#58646b' }]
    : is002 ? [{ text: '자기장 관찰', size: 34 }, { text: '자석 · 나침반', size: 24, color: '#58646b' }]
      : [{ text: '자기장 관찰', size: 34 }, { text: '구리 코일 전자석', size: 24, color: '#58646b' }];
  const materials = [
    { name: 'Original charcoal feet', color: C.foot },
    { name: 'Original coloured table apron', color: apronColor },
    { name: 'Original warm ivory', color: C.ivory },
    { name: 'Original navy frame', color: C.navy },
    { name: 'Original metallic grey, reduced for non-metallic rendering', color: C.steel },
    { name: 'Original metallic brass, reduced for non-metallic rendering', color: C.brass },
    { name: 'Original red enamel', color: C.red },
    { name: 'Original blue enamel', color: C.blue },
    { name: 'Original pale ivory caps', color: C.pale },
    { name: 'Original metallic compass brass, reduced for non-metallic rendering', color: C.brass },
    { name: 'Original bright lesson brass', color: C.lessonGold },
    { name: 'Original bright lesson yellow brass', color: C.lessonYellow },
    { name: 'Printed Korean exhibit plate', texture: 0 },
    { name: 'Instrument scale ink', color: C.ink },
    { name: 'Original metallic copper, reduced for non-metallic rendering', color: C.copper },
    { name: 'Fine exhibit hardware', color: [0.50, 0.53, 0.55, 1] },
    { name: 'Meter units', texture: 1 },
  ];

  sourceParts(row.short);
  const labelTextureMaterial = MATERIAL.label;
  const tableTopY = is001 ? 0.417 : 0.445;
  tabletopDetails(row, labelTextureMaterial, tableTopY);
  if (is003) {
    coilWinding();
    meterScale();
  }

  return {
    materials,
    textures: [
      await labelTexture(labelLines, { width: 360, height: 110, out: [256, 80], border: '#c6a77b' }),
      await labelTexture([{ text: 'mA', size: 42, color: '#4c5961' }], { width: 128, height: 64, out: [96, 48], border: null }),
    ],
    bake: { strength: 0.12 },
  };
}
