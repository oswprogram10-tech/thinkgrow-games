import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const O = { seg: 1, res: 0.35, uv: 0.4 };

function loadOriginal(short) {
  const file = `${ORIGINALS}/${short}.glb`, glb = readFileSync(file);
  if (glb.readUInt32LE(0) !== 0x46546c67) throw new Error(`Invalid GLB: ${file}`);
  let json, bin;
  for (let at = 12; at < glb.length;) {
    const length = glb.readUInt32LE(at), type = glb.readUInt32LE(at + 4);
    if (type === 0x4e4f534a) json = JSON.parse(glb.subarray(at + 8, at + 8 + length).toString());
    if (type === 0x004e4942) bin = glb.subarray(at + 8, at + 8 + length);
    at += 8 + length;
  }
  if (!json || !bin) throw new Error(`Incomplete GLB: ${file}`);
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const formats = {
    5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'],
  };
  const accessor = (id) => {
    if (id === undefined) return [];
    const a = json.accessors[id], v = json.bufferViews[a.bufferView], n = components[a.type], [bytes, read] = formats[a.componentType];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * bytes, out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      let value = bin[read](start + i * stride + k * bytes);
      if (a.normalized && a.componentType !== 5126) value /= a.componentType === 5121 ? 255 : 65535;
      out.push(value);
    }
    return out;
  };
  return { json, accessor };
}

function putOriginal(source, materials) {
  const { json, accessor } = source, byMatColor = new Map(), materialFor = new Map();
  const createMaterial = (sourceIndex, rgb) => {
    const key = `${sourceIndex}:${rgb.join(',')}`;
    if (materialFor.has(key)) return materialFor.get(key);
    const sourceMaterial = json.materials[sourceIndex], pbr = sourceMaterial.pbrMetallicRoughness || {};
    const metallic = pbr.metallicFactor || 0;
    const darken = metallic > 0.3 ? 1 - metallic : 1;
    const alpha = sourceMaterial.alphaMode === 'BLEND' ? (pbr.baseColorFactor?.[3] ?? 1) : 1;
    const index = materials.length;
    materials.push({
      name: `${sourceMaterial.name}-${rgb.join('-')}`,
      color: [...rgb.map((c) => (c / 255) * darken), alpha],
      ...(sourceMaterial.alphaMode === 'BLEND' ? { alpha: 'blend' } : {}),
    });
    materialFor.set(key, index);
    return index;
  };

  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const uv = accessor(primitive.attributes.TEXCOORD_0), colors = accessor(primitive.attributes.COLOR_0);
    const colorAccessor = json.accessors[primitive.attributes.COLOR_0], colorWidth = colorAccessor.type === 'VEC4' ? 4 : 3;
    const indices = primitive.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(primitive.indices);
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const face = indices.slice(i, i + 3);
      const rgb = [0, 1, 2].map((channel) => Math.round(face.reduce((sum, vertex) => sum + colors[vertex * colorWidth + channel], 0) * 255 / 3));
      const key = `${primitive.material}:${rgb.join(',')}`;
      if (!groups.has(key)) groups.set(key, { sourceMaterial: primitive.material, rgb, faces: [] });
      groups.get(key).faces.push(face);
    }
    for (const [key, group] of groups) {
      const P = [], N = [], U = [], I = [], remap = new Map();
      const material = createMaterial(group.sourceMaterial, group.rgb);
      for (const face of group.faces) for (const vertex of face) {
        const p = positions.slice(vertex * 3, vertex * 3 + 3), n = normals.slice(vertex * 3, vertex * 3 + 3);
        const t = uv.length ? uv.slice(vertex * 2, vertex * 2 + 2) : [0, 0];
        const vertexKey = [...p, ...n, ...t].map((v) => v.toFixed(6)).join(',');
        let at = remap.get(vertexKey);
        if (at === undefined) {
          at = P.length / 3; remap.set(vertexKey, at);
          P.push(...p); N.push(...n); U.push(...t);
        }
        I.push(at);
      }
      allParts().push({ material, positions: P, normals: N, uvs: U, indices: I });
    }
  }
}

function addDetails(short, materials, textures) {
  const plaque = materials.length;
  materials.push({ name: 'Bathymetry survey label', texture: 0 });
  const cream = materials.length;
  materials.push({ name: 'Ivory acrylic retaining clips', color: [...PALETTE.cream.map((v) => v / 255), 1] });
  const brass = materials.length;
  materials.push({ name: 'Survey fasteners and scale marks', color: [0.57, 0.39, 0.15, 1] });
  const rubber = materials.length;
  materials.push({ name: 'Non-slip feet', color: [0.17, 0.22, 0.24, 1] });
  const badge = materials.length;
  materials.push({ name: 'Depth calibration tabs', color: [0.82, 0.70, 0.42, 1] });

  const text = short.endsWith('001') ? '해저 지형 측량 · 01' : short.endsWith('002') ? '해저 지형 측량 · 02' : '해저 지형 측량 · 03';
  textures.push(await drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96"><rect x="3" y="3" width="506" height="90" rx="12" fill="#f2ead6" stroke="#9d8050" stroke-width="6"/><circle cx="26" cy="48" r="7" fill="#68553b"/><circle cx="486" cy="48" r="7" fill="#68553b"/><text x="256" y="66" text-anchor="middle" font-family="sans-serif" font-size="43" font-weight="bold" fill="#314957">${text}</text></svg>`,
    256, 48,
  ));

  // A small front-facing identification plaque on the coloured lower apron.
  roundedBox(cream, 0, 0.052, 0.4315, 0.312, 0.057, 0.003, 0.005, O);
  decal(plaque, 0, 0.052, 0.4333, 0.298, 0.047, '+z');

  // Brass depth/width graduations are confined to the front side wall, away from the terrain lesson.
  for (const side of [-1, 1]) {
    for (let tick = 0; tick < 5; tick++) {
      const y = 0.126 + tick * 0.018;
      const width = tick === 0 || tick === 4 ? 0.025 : 0.014;
      roundedBox(brass, side * 0.48, y, 0.4315, width, 0.0024, 0.0022, 0.0007, O);
    }
    // A contrasting colour-index tab beside the ruler makes the calibrated end easy to find.
    roundedBox(badge, side * 0.548, 0.181, 0.4313, 0.025, 0.012, 0.002, 0.001, O);
  }

  // Four visible countersunk fasteners in the front fascia.
  for (const x of [-0.585, 0.585]) for (const y of [0.13, 0.213]) {
    cylinder(brass, x, y, 0.4315, 0.006, 0.002, { axis: 'z', seg: 8, caps: true, res: 0.02 });
    box(rubber, x, y, 0.4327, 0.005, 0.0011, 0.0008);
  }

  // Small removable acrylic clips capture the clear survey cover at its four corners.
  for (const x of [-0.604, 0.604]) for (const z of [-0.388, 0.388]) {
    roundedBox(cream, x, 0.449, z, 0.027, 0.009, 0.023, 0.003, O);
    cylinder(brass, x, 0.4542, z, 0.0032, 0.0013, { axis: 'y', seg: 8, caps: true, res: 0.02 });
  }

  // Four thin, dark elastomer pads sit flush with the base underside; their bottoms remain on y=0.
  for (const x of [-0.574, 0.574]) for (const z of [-0.358, 0.358]) {
    roundedBox(rubber, x, 0.006, z, 0.068, 0.012, 0.052, 0.006, O);
  }
}

export default async function make(row) {
  const materials = [], textures = [];
  putOriginal(loadOriginal(row.short), materials);
  addDetails(row.short, materials, textures);
  return { materials, textures, bake: { strength: 0.12 } };
}
