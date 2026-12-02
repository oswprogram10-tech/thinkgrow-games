import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const SCENES = {
  'prop-edu-erosiontray-001': {
    title: '강둑 침식', note: '물길과 퇴적 관찰', accent: [42, 154, 159],
  },
  'prop-edu-erosiontray-002': {
    title: '빙하 계곡', note: 'U자 계곡과 빙하 혀', accent: [142, 208, 218],
  },
  'prop-edu-erosiontray-003': {
    title: '파식 해안', note: '파랑이 만든 해안 단면', accent: [23, 88, 161],
  },
};

function readGlb(path) {
  const data = readFileSync(path);
  let offset = 12, json, binary;
  while (offset < data.length) {
    const size = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8', offset + 8, offset + 8 + size));
    if (type === 0x004e4942) binary = data.subarray(offset + 8, offset + 8 + size);
    offset += size + 8;
  }
  if (!json || !binary) throw new Error(`Could not read original GLB: ${path}`);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0);
    const size = ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 })[a.componentType];
    const width = ({ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 })[a.type];
    const stride = view.byteStride || size * width;
    const get = (at) => {
      if (a.componentType === 5126) return binary.readFloatLE(at);
      if (a.componentType === 5125) return binary.readUInt32LE(at);
      if (a.componentType === 5123) return binary.readUInt16LE(at);
      return binary.readUInt8(at);
    };
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => get(start + i * stride + k * size)));
  };
  return { json, accessor };
}

const rgbKey = (rgb) => rgb.map((c) => Math.round(Math.max(0, Math.min(1, c)) * 255)).join(',');
const asColor = (key) => [...key.split(',').map((c) => Number(c) / 255), 1];

function addOriginalGeometry(json, accessor, materials) {
  const materialByGroup = new Map(), materialByColor = new Map();
  const batches = new Map();

  json.meshes.forEach((mesh) => mesh.primitives.forEach((primitive, primitiveIndex) => {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => [i]).flat() : accessor(primitive.indices).flat();
    for (let t = 0; t + 2 < indices.length; t += 3) {
      const tri = indices.slice(t, t + 3), colorKey = rgbKey(colors[tri[0]].slice(0, 3));
      const batchKey = `${primitiveIndex}:${colorKey}`;
      let batch = batches.get(batchKey);
      if (!batch) {
        let material = materialByGroup.get(batchKey);
        if (material === undefined) {
          material = materials.length;
          materials.push({ name: `original-${primitive.material}-${colorKey.replaceAll(',', '-')}`, color: asColor(colorKey) });
          materialByGroup.set(batchKey, material);
          if (!materialByColor.has(colorKey)) materialByColor.set(colorKey, material);
        }
        batch = { material, vertices: new Map(), positions: [], normals: [], indices: [] };
        batches.set(batchKey, batch);
      }
      for (const sourceIndex of tri) {
        const p = positions[sourceIndex], n = normals[sourceIndex];
        // Keep the original faceted normals; only collapse numerically-near-identical normals.
        const vertexKey = `${p.map((v) => v.toFixed(6)).join(',')}:${n.map((v) => v.toFixed(4)).join(',')}:${colorKey}`;
        let vertex = batch.vertices.get(vertexKey);
        if (vertex === undefined) {
          vertex = batch.positions.length / 3;
          batch.vertices.set(vertexKey, vertex);
          batch.positions.push(...p);
          batch.normals.push(...n);
        }
        batch.indices.push(vertex);
      }
    }
  }));

  for (const batch of batches.values()) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < batch.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], batch.positions[i + k]); max[k] = Math.max(max[k], batch.positions[i + k]);
    }
    allParts().push({
      material: batch.material,
      positions: batch.positions,
      normals: batch.normals,
      uvs: new Array((batch.positions.length / 3) * 2).fill(0),
      indices: batch.indices,
      box: { min, max },
    });
  }
  return materialByColor;
}

function labelSvg(title, note, accent) {
  const [r, g, b] = accent;
  const line = `rgb(${r},${g},${b})`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="96">
    <rect width="384" height="96" rx="12" fill="#f2ead6"/>
    <rect x="3" y="3" width="378" height="90" rx="10" fill="none" stroke="${line}" stroke-width="6"/>
    <circle cx="24" cy="24" r="5" fill="#68371b"/><circle cx="360" cy="72" r="5" fill="#68371b"/>
    <text x="192" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" font-weight="bold" fill="#68371b">${title}</text>
    <path d="M67 61h250" stroke="${line}" stroke-width="2"/>
    <text x="192" y="81" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#68371b">${note}</text>
  </svg>`;
}

/** Build the source terrain faithfully, then finish the tray with small field-study details. */
export default async function make(row) {
  const scene = SCENES[row.short];
  if (!scene) throw new Error(`No erosion-tray variant for ${row.short}`);
  const original = resolve(ORIGINALS, `${row.short}.glb`);
  const { json, accessor } = readGlb(original);
  const materials = [], textures = [];
  const byColor = addOriginalGeometry(json, accessor, materials);
  const brown = byColor.get('104,55,27');
  const accent = byColor.get(scene.accent.join(','));
  if (brown === undefined || accent === undefined) throw new Error(`Original color was not found for ${row.short}`);

  // Four inset-looking fasteners on the front lip, seated wholly inside the original envelope.
  for (const x of [-0.66, -0.61, 0.61, 0.66]) {
    cylinder(brown, x, 0.054, 0.45669, 0.007, 0.002, { axis: 'z', seg: 10, bevel: 0.001, res: 0.02 });
  }

  // Fine calibration ticks on either side of the centered lesson-name plate.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (0.31 + i * 0.052);
      const height = i % 2 === 0 ? 0.021 : 0.014;
      box(brown, x, 0.055, 0.45669, 0.004, height, 0.002, { res: 0 });
    }
    box(accent, side * 0.425, 0.018, 0.45669, 0.23, 0.003, 0.002, { res: 0 });
  }

  textures.push(await drawing(labelSvg(scene.title, scene.note, scene.accent), 384, 96));
  const labelMaterial = materials.length;
  materials.push({ name: 'Korean terrain-study label', color: [1, 1, 1, 1], texture: 0 });
  decal(labelMaterial, 0, 0.054, 0.45772, 0.42, 0.078, '+z');

  return { materials, textures, bake: { strength: 0.12 } };
}
