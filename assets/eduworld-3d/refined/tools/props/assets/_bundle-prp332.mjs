import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const O = { seg: 1, res: 0.35, uv: 0.4 };

function partBounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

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
  const { json, accessor } = source, materialFor = new Map();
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
        const vertexKey = p.map((v) => v.toFixed(6)).join(',');
        let at = remap.get(vertexKey);
        if (at === undefined) {
          at = P.length / 3; remap.set(vertexKey, at);
          P.push(...p); N.push(...n); U.push(...t);
        } else {
          N[at * 3] += n[0]; N[at * 3 + 1] += n[1]; N[at * 3 + 2] += n[2];
        }
        I.push(at);
      }
      for (let i = 0; i < N.length; i += 3) {
        const length = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1;
        N[i] /= length; N[i + 1] /= length; N[i + 2] /= length;
      }
      allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: partBounds(P) });
    }
  }
}

async function addDetails(short, materials, textures) {
  const plaque = materials.length;
  materials.push({ name: 'Survey fascia graphics', texture: 0, alpha: 'blend' });
  const cream = materials.length;
  materials.push({ name: 'Ivory acrylic retaining clips', color: [...PALETTE.cream.map((v) => v / 255), 1] });
  const sideScale = materials.length;
  materials.push({ name: 'Side depth gauge overlay', texture: 1, alpha: 'blend' });
  const rubber = materials.length;
  materials.push({ name: 'Non-slip feet', color: [0.17, 0.22, 0.24, 1] });

  const text = short.endsWith('001') ? '해저 지형 측량 · 01' : short.endsWith('002') ? '해저 지형 측량 · 02' : '해저 지형 측량 · 03';
  textures.push(await drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="128"><g fill="#cead68" stroke="#7d633a" stroke-width="3"><circle cx="31" cy="64" r="8"/><circle cx="993" cy="64" r="8"/></g><g stroke="#f0d88f" stroke-width="5" stroke-linecap="round"><path d="M90 28v34m42-21v21m42-34v34m42-21v21m42-34v34m42-21v21"/><path d="M934 28v34m-42-21v21m-42-34v34m-42-21v21m-42-34v34m-42-21v21"/></g><rect x="340" y="20" width="344" height="88" rx="14" fill="#f2ead6" stroke="#9d8050" stroke-width="6"/><circle cx="364" cy="64" r="7" fill="#68553b"/><circle cx="660" cy="64" r="7" fill="#68553b"/><text x="512" y="78" text-anchor="middle" font-family="sans-serif" font-size="37" font-weight="bold" fill="#314957">${text}</text><g fill="#f2ead6" stroke="#806a46" stroke-width="4"><circle cx="31" cy="94" r="10"/><circle cx="993" cy="94" r="10"/></g></svg>`,
    512, 64,
  ));
  textures.push(await drawing(
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect x="4" y="4" width="248" height="120" rx="12" fill="#f2ead6" fill-opacity="0.84" stroke="#9d8050" stroke-width="5"/><text x="128" y="38" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="bold" fill="#314957">수심</text><path d="M74 55v53m0-5h32m-32-12h20m-20-12h32m-32-12h20m-20-12h32" fill="none" stroke="#806a46" stroke-width="4" stroke-linecap="round"/><text x="156" y="77" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#314957">0 · 5 · 10</text><text x="156" y="103" text-anchor="middle" font-family="sans-serif" font-size="18" fill="#68553b">cm</text></svg>',
    192, 96,
  ));

  // Transparent ink keeps the original coloured fascia visible beneath the title, graduations and screws.
  decal(plaque, 0, 0.054, 0.435, 1.08, 0.101, '+z');
  // A compact side depth gauge provides a second reading without covering the contoured basin.
  decal(sideScale, 0.652, 0.278, 0, 0.22, 0.11, '+x');

  // Small removable acrylic clips capture the clear survey cover at its four corners.
  for (const x of [-0.604, 0.604]) for (const z of [-0.388, 0.388]) {
    roundedBox(cream, x, 0.447, z, 0.036, 0.012, 0.031, 0.004, O);
    cylinder(cream, x, 0.4526, z, 0.0032, 0.001, { axis: 'y', seg: 8, caps: true, res: 0.02 });
  }

  // Four thin, dark elastomer pads sit flush with the base underside; their bottoms remain on y=0.
  for (const x of [-0.574, 0.574]) for (const z of [-0.358, 0.358]) {
    roundedBox(rubber, x, 0.006, z, 0.068, 0.012, 0.052, 0.006, O);
  }
}

export default async function make(row) {
  const materials = [], textures = [];
  putOriginal(loadOriginal(row.short), materials);
  await addDetails(row.short, materials, textures);
  return { materials, textures, bake: { strength: 0.12 } };
}
