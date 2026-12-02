import { readFileSync } from 'node:fs';
import { roundedBox, box, decal, allParts } from '../../kit.mjs';
import { PALETTE, labelTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const FRAME_RGB = { '001': [42, 154, 159], '002': [55, 121, 80], '003': [23, 88, 161] };
const IVORY = [255, 239, 188], SAND = [202, 159, 76];

function readGlb(file) {
  const b = readFileSync(file);
  if (b.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${file}`);
  let offset = 12, json, binary;
  while (offset < b.length) {
    const length = b.readUInt32LE(offset), type = b.readUInt32LE(offset + 4); offset += 8;
    if (type === 0x4e4f534a) json = JSON.parse(b.subarray(offset, offset + length).toString());
    if (type === 0x004e4942) binary = b.subarray(offset, offset + length);
    offset += length;
  }
  if (!json || !binary) throw new Error(`Incomplete GLB: ${file}`);
  return { json, binary };
}

function accessor({ json, binary }, id) {
  const a = json.accessors[id], v = json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const component = { 5121: [1, 'getUint8'], 5123: [2, 'getUint16'], 5125: [4, 'getUint32'], 5126: [4, 'getFloat32'] }[a.componentType];
  if (!n || !component) throw new Error(`Unsupported accessor ${id}`);
  const [bytes, read] = component, stride = v.byteStride || n * bytes, start = v.byteOffset + (a.byteOffset || 0), dv = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  const out = new Array(a.count * n);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    let x = dv[read](start + i * stride + k * bytes, true);
    if (a.normalized && a.componentType !== 5126) x = a.componentType === 5121 ? x / 255 : x / 65535;
    out[i * n + k] = x;
  }
  return { data: out, n };
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}

function shouldReplaceDeck(sourceMaterial, rgb, box3, frame) {
  if (sourceMaterial !== 0) return false;
  const c = rgb.join(',');
  const y0 = box3.min[1], y1 = box3.max[1];
  return (c === frame.join(',') && y0 > 0.20 && y1 < 0.31) ||
    (c === IVORY.join(',') && y0 > 0.28 && y1 < 0.32) ||
    (c === SAND.join(',') && y0 > 0.30 && y1 < 0.40);
}

function addOriginal({ json, binary }, short, row, materials) {
  const materialByKey = new Map();
  const matFor = (sourceMaterial, rgb) => {
    const key = `${sourceMaterial}:${rgb.join(',')}`;
    if (materialByKey.has(key)) return materialByKey.get(key);
    const source = json.materials[sourceMaterial], metallic = source.pbrMetallicRoughness?.metallicFactor || 0;
    const factor = sourceMaterial === 1 ? Math.max(0.35, 1 - metallic) : 1;
    const alpha = sourceMaterial === 3 ? (source.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 0.13) : 1;
    const ix = materials.length;
    materials.push({
      name: `${source.name}-${rgb.join('-')}`,
      color: [rgb[0] / 255 * factor, rgb[1] / 255 * factor, rgb[2] / 255 * factor, alpha],
      ...(sourceMaterial === 3 ? { alpha: 'blend' } : {}),
    });
    materialByKey.set(key, ix);
    return ix;
  };

  for (const primitive of json.meshes[0].primitives) {
    const pos = accessor({ json, binary }, primitive.attributes.POSITION).data;
    const nor = accessor({ json, binary }, primitive.attributes.NORMAL).data;
    const uv = primitive.attributes.TEXCOORD_0 === undefined
      ? new Array(pos.length / 3 * 2).fill(0)
      : accessor({ json, binary }, primitive.attributes.TEXCOORD_0).data;
    const col = accessor({ json, binary }, primitive.attributes.COLOR_0).data;
    const idx = accessor({ json, binary }, primitive.indices).data;
    const sourceMaterial = primitive.material, groups = new Map();
    for (let i = 0; i < idx.length; i += 3) {
      const face = idx.slice(i, i + 3);
      const rgb = [0, 1, 2].map((k) => Math.round(face.reduce((sum, vi) => sum + col[vi * 4 + k], 0) * 255 / 3));
      const key = rgb.join(',');
      let g = groups.get(key);
      if (!g) groups.set(key, g = { rgb, faces: [] });
      g.faces.push(face);
    }
    for (const { rgb, faces } of groups.values()) {
      const P = [], N = [], U = [], I = [], remap = new Map();
      for (const face of faces) for (const vi of face) {
        let at = remap.get(vi);
        if (at === undefined) {
          at = P.length / 3; remap.set(vi, at);
          P.push(...pos.slice(vi * 3, vi * 3 + 3)); N.push(...nor.slice(vi * 3, vi * 3 + 3)); U.push(...uv.slice(vi * 2, vi * 2 + 2));
        }
        I.push(at);
      }
      const b = bounds(P);
      if (shouldReplaceDeck(sourceMaterial, rgb, b, FRAME_RGB[short])) continue;
      allParts().push({ material: matFor(sourceMaterial, rgb), positions: P, normals: N, uvs: U, indices: I, box: b });
    }
  }
  return matFor;
}

function addRoundedStand(matFor, short, row) {
  const opt = { seg: 1, res: 1, uv: 0.8 };
  const frame = matFor(0, FRAME_RGB[short]), ivory = matFor(0, IVORY), sand = matFor(0, SAND);
  roundedBox(frame, 0, 0.256, 0, row.w, 0.07, row.d, 0.012, opt);
  box(ivory, 0, 0.2975, 0, 1.2, 0.013, 0.774);
  box(sand, 0, 0.3465, 0, 1.088, 0.085, 0.65);
}

async function make(row) {
  const short = row.short.slice(-3), id = row.short;
  const model = readGlb(`${ORIGINALS}/${id}.glb`), materials = [];
  const matFor = addOriginal(model, short, row, materials);
  addRoundedStand(matFor, short, row);

  const plaqueMat = materials.length;
  materials.push({ name: 'Front experiment plaque', texture: 0 });
  const rulerMat = materials.length;
  materials.push({ name: 'Water-level ruler', texture: 1 });
  const screwMat = materials.length;
  materials.push({ name: 'Warm metal screw heads', color: PALETTE.brass.map((v) => v / 255).concat(1) });
  const clipMat = materials.length;
  materials.push({ name: 'Ivory aquarium corner clips', color: [IVORY[0] / 255, IVORY[1] / 255, IVORY[2] / 255, 1] });

  // Four small, flush fasteners and four tank-foot retainers, all kept within the original footprint.
  for (const x of [-0.50, 0.50]) for (const z of [-0.29, 0.29]) {
    box(screwMat, x, 0.3905, z, 0.011, 0.003, 0.011);
  }
  for (const x of [-0.52, 0.52]) for (const z of [-0.31, 0.31]) {
    box(clipMat, x, 0.394, z, 0.024, 0.01, 0.018);
  }
  decal(plaqueMat, 0.265, 0.256, 0.4, 0.27, 0.043, '+z');
  decal(rulerMat, 0.54827, 0.515, 0.035, 0.105, 0.235, '+x');

  const textures = [
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96"><rect width="256" height="96" rx="14" fill="#fff5dc"/><rect x="4" y="4" width="248" height="88" rx="12" fill="none" stroke="#b99052" stroke-width="5"/><g fill="#cead68" stroke="#8b7040" stroke-width="3"><circle cx="20" cy="48" r="7"/><circle cx="236" cy="48" r="7"/></g><path d="M17 45l6 6m210-6l6 6" stroke="#6c5737" stroke-width="2"/><text x="128" y="61" text-anchor="middle" font-family="sans-serif" font-size="37" font-weight="bold" fill="#315b65">해류 순환 실험</text></svg>', 256, 96),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" rx="12" fill="#fff5dc"/><rect x="5" y="5" width="118" height="246" rx="10" fill="none" stroke="#8fbfc4" stroke-width="4"/><text x="64" y="35" text-anchor="middle" font-family="sans-serif" font-size="22" fill="#315b65">수온</text><text x="64" y="61" text-anchor="middle" font-family="sans-serif" font-size="15" fill="#315b65">°C</text><path d="M38 76v145m0-10h22m-22-24h13m-13-24h22m-22-24h13m-13-24h22m-22-24h13" stroke="#315b65" stroke-width="3" fill="none"/></svg>', 128, 256),
  ];

  if (short === '003') {
    const controlsMat = materials.length;
    materials.push({ name: 'Temperature controls panel', texture: 2 });
    const coldMat = materials.length;
    materials.push({ name: 'Cool flow indicator', color: [PALETTE.sky[0] / 255, PALETTE.sky[1] / 255, PALETTE.sky[2] / 255, 1] });
    const warmMat = materials.length;
    materials.push({ name: 'Warm flow indicator', color: [PALETTE.peach[0] / 255, PALETTE.peach[1] / 255, PALETTE.peach[2] / 255, 1] });
    decal(controlsMat, -0.33, 0.473, 0.294, 0.16, 0.035, '+z');
    box(coldMat, -0.45, 0.421, 0.294, 0.022, 0.016, 0.002);
    box(warmMat, -0.21, 0.421, 0.294, 0.022, 0.016, 0.002);
    textures.push(await labelTexture([{ text: '수온 조절', size: 42 }], { paper: '#fff5dc', border: '#7a9a7a', radius: 8, out: [192, 72] }));
  }

  return { materials, textures, bake: { strength: 0.12 } };
}

export default make;
