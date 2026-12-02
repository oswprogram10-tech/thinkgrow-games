// Shared refinements for the three original lung-breathing classroom models.
// The original mesh is retained triangle-for-triangle so the lesson shapes,
// colors, orientation, and clear acrylic remain faithful to each catalog model.
import { readFileSync } from 'node:fs';
import { allParts, box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

function decodeAccessor(json, bin, accessorIndex) {
  const a = json.accessors[accessorIndex], v = json.bufferViews[a.bufferView];
  const channels = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const stride = v.byteStride || channels * bytes, offset = (v.byteOffset || 0) + (a.byteOffset || 0);
  const result = new Array(a.count);
  for (let i = 0; i < a.count; i++) {
    const row = new Array(channels);
    for (let k = 0; k < channels; k++) {
      const at = offset + i * stride + k * bytes;
      let value = a.componentType === 5126 ? bin.readFloatLE(at)
        : a.componentType === 5121 ? bin.readUInt8(at)
          : a.componentType === 5123 ? bin.readUInt16LE(at) : bin.readUInt32LE(at);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295;
      row[k] = value;
    }
    result[i] = row;
  }
  return result;
}

function partBounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function appendOriginal(json, bin, materials) {
  const result = [], materialMap = new Map();
  const materialFor = (sourceIndex, rgb) => {
    const source = json.materials[sourceIndex], pbr = source.pbrMetallicRoughness || {}, key = `${sourceIndex}:${rgb.join(',')}`;
    if (materialMap.has(key)) return materialMap.get(key);
    let c = rgb.map((n) => n / 255);
    // The original brass-colored button uses a reflective source material.
    // Keep its warm-brown appearance when the refined materials are matte.
    if ((pbr.metallicFactor || 0) > 0.3 && c.reduce((a, n) => a + n, 0) / 3 > 0.3) {
      c = c.map((n) => n * (1 - pbr.metallicFactor));
    }
    const alpha = pbr.baseColorFactor?.[3] ?? 1;
    const index = materials.push({
      name: `${source.name || 'Original'} ${rgb.join('-')}`,
      color: [...c, alpha],
      ...(source.alphaMode === 'BLEND' ? { alpha: 'blend' } : {}),
    }) - 1;
    materialMap.set(key, index);
    return index;
  };

  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = decodeAccessor(json, bin, primitive.attributes.POSITION);
    const normals = decodeAccessor(json, bin, primitive.attributes.NORMAL);
    const uvs = primitive.attributes.TEXCOORD_0 === undefined
      ? positions.map(() => [0, 0])
      : decodeAccessor(json, bin, primitive.attributes.TEXCOORD_0);
    const colors = decodeAccessor(json, bin, primitive.attributes.COLOR_0);
    const sourceIndices = primitive.indices === undefined
      ? positions.map((_, i) => i)
      : decodeAccessor(json, bin, primitive.indices).flat();
    const groups = new Map();
    for (let i = 0; i < sourceIndices.length; i += 3) {
      const tri = sourceIndices.slice(i, i + 3);
      const rgb = [0, 1, 2].map((k) => Math.round(tri.reduce((sum, vi) => sum + colors[vi][k], 0) / 3 * 255));
      const key = rgb.join(',');
      if (!groups.has(key)) groups.set(key, { rgb, sourceToLocal: new Map(), positions: [], normals: [], uvs: [], indices: [] });
      const group = groups.get(key);
      for (const sourceVertex of tri) {
        let local = group.sourceToLocal.get(sourceVertex);
        if (local === undefined) {
          local = group.positions.length / 3;
          group.sourceToLocal.set(sourceVertex, local);
          group.positions.push(...positions[sourceVertex]);
          group.normals.push(...normals[sourceVertex]);
          group.uvs.push(...uvs[sourceVertex]);
        }
        group.indices.push(local);
      }
    }
    for (const group of groups.values()) {
      const material = materialFor(primitive.material, group.rgb);
      const part = {
        material,
        positions: group.positions,
        normals: group.normals,
        uvs: group.uvs,
        indices: group.indices,
      };
      part.box = partBounds(part.positions);
      allParts().push(part);
      result.push(part);
    }
  }
  return result;
}

const rgb = (v) => v.map((n) => n / 255);

export default async function make(row) {
  const suffix = row.short.match(/(\d{3})$/)?.[1];
  if (!['001', '002', '003'].includes(suffix)) throw new Error(`Unexpected lung model: ${row.short}`);
  const filename = `${ORIGINALS}/prop-edu-lungs-${suffix}.glb`;
  const glb = readFileSync(filename);
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.toString('utf8', 20, 20 + jsonLength).trim());
  const bin = glb.subarray(28 + jsonLength);
  const materials = [];
  appendOriginal(json, bin, materials);

  // Detail colors are taken from each model's own original fascia/materials.
  const looks = {
    '001': { accent: [42, 154, 159], label: '호흡 실험' },
    '002': { accent: [55, 121, 80], label: '폐의 호흡' },
    '003': { accent: [23, 88, 161], label: '폐 관찰' },
  };
  const look = looks[suffix], hardware = materials.push({ name: 'Brushed classroom hardware', color: rgb([190, 194, 198]) }) - 1;
  const slate = materials.push({ name: 'Deep navy supports', color: rgb([9, 18, 32]) }) - 1;
  const pink = materials.push({ name: 'Rose indicator', color: rgb([208, 90, 104]) }) - 1;
  const cream = materials.push({ name: 'Warm ivory indicator', color: rgb([231, 220, 194]) }) - 1;
  const accent = materials.push({ name: 'Catalog-matched trim', color: rgb(look.accent) }) - 1;

  // Four fine, flush stainless fasteners sit on the existing ivory work surface.
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const cx = x * (row.w / 2 - 0.05), cz = z * (row.d / 2 - 0.047);
    cylinder(hardware, cx, 0.344, cz, 0.0085, 0.002, { axis: 'y', seg: 10, res: 1 });
    box(slate, cx, 0.3448, cz, 0.007, 0.0004, 0.0014, { res: 1 });
  }

  // A short flush maker's plate and three tiny status lamps personalize the stand.
  const textures = [await labelTexture([{ text: look.label, size: 38, color: '#fff4d6' }], {
    width: 384, height: 120, paper: `rgb(${look.accent.join(',')})`,
    border: '#fff0c4', radius: 14, out: [384, 112],
  })];
  const label = materials.push({ name: 'Korean maker label', texture: 0 }) - 1;
  if (suffix === '002') {
    // The tall original has a header band above the preserved airway diagram.
    decal(label, 0, 0.916, 0.0801, 0.37, 0.034, '+z');
    // A matching information tag and flush fasteners finish the otherwise plain back.
    decal(label, 0, 0.88, -0.0504, 0.37, 0.034, '-z');
    for (const x of [-0.195, 0.195]) {
      cylinder(hardware, x, 0.916, -0.048, 0.006, 0.004, { axis: 'z', seg: 10, res: 1 });
      box(slate, x, 0.916, -0.05025, 0.007, 0.001, 0.0005, { res: 1 });
    }
  } else {
    decal(label, -0.045, 0.301, row.d / 2 + 0.001, 0.25, 0.044, '+z');
  }
  for (const [i, material] of [pink, cream, accent].entries()) {
    const x = 0.30 + i * 0.024, z = 0.205;
    cylinder(slate, x, 0.343, z, 0.009, 0.002, { axis: 'y', seg: 10, res: 1 });
    cylinder(material, x, 0.3445, z, 0.006, 0.001, { axis: 'y', seg: 10, res: 1 });
  }

  // Fine ivory edging and end caps visually finish the original colored apron.
  box(cream, 0, 0.270, row.d / 2 - 0.003, 0.74, 0.002, 0.002, { res: 1 });
  for (const side of [-1, 1]) {
    roundedBox(cream, side * (row.w / 2 - 0.018), 0.301, row.d / 2 - 0.003, 0.012, 0.047, 0.004,
      0.0014, { seg: 1, res: 1 });
  }

  return { materials, textures, bake: { strength: 0.12 } };
}
