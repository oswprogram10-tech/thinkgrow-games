import { readFileSync } from 'node:fs';
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const TYPES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const READERS = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] };
const rgbKey = color => color.slice(0, 3).map(v => Math.round(v * 255)).join(',');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function readSource(short) {
  const bytes = readFileSync(`${SOURCE}/${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`Invalid original GLB: ${short}`);
  let cursor = 12, json, binary;
  while (cursor < bytes.length) {
    const length = bytes.readUInt32LE(cursor), type = bytes.readUInt32LE(cursor + 4);
    cursor += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', cursor, cursor + length));
    if (type === 0x004e4942) binary = bytes.subarray(cursor, cursor + length);
    cursor += length;
  }
  if (!json || !binary) throw new Error(`Missing GLB chunks: ${short}`);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [step, reader] = READERS[a.componentType] || [];
    if (!step) throw new Error(`Unsupported source accessor ${index} in ${short}`);
    const width = TYPES[a.type], stride = view.byteStride || width * step;
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => binary[reader](offset + i * stride + k * step) / divisor));
  };
  const parts = [];
  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = primitive.attributes.NORMAL === undefined ? null : accessor(primitive.attributes.NORMAL);
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0).map(c => c.slice(0, 3));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).map(v => v[0]);
    const parent = positions.map((_, i) => i);
    const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { const ra = root(a), rb = root(b); if (ra !== rb) parent[rb] = ra; };
    const atPosition = new Map();
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map(v => v.toFixed(6)).join(',');
      if (atPosition.has(key)) join(i, atPosition.get(key)); else atPosition.set(key, i);
    }
    for (let i = 0; i + 2 < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < positions.length; i++) {
      const id = root(i); if (!groups.has(id)) groups.set(id, []); groups.get(id).push(i);
    }
    const triangles = new Map();
    for (let i = 0; i + 2 < indices.length; i += 3) {
      const id = root(indices[i]); if (!triangles.has(id)) triangles.set(id, []);
      triangles.get(id).push(indices[i], indices[i + 1], indices[i + 2]);
    }
    for (const [id, vertexIds] of groups) {
      if (!triangles.has(id)) continue;
      const palette = new Map();
      for (const index of vertexIds) {
        const key = rgbKey(colors[index]); palette.set(key, (palette.get(key) || 0) + 1);
      }
      const dominant = [...palette].sort((a, b) => b[1] - a[1])[0][0].split(',').map(v => Number(v) / 255);
      const min = [0, 1, 2].map(axis => Math.min(...vertexIds.map(i => positions[i][axis])));
      const max = [0, 1, 2].map(axis => Math.max(...vertexIds.map(i => positions[i][axis])));
      const local = new Map(vertexIds.map((id, i) => [id, i]));
      const P = [], N = [], U = [];
      for (const index of vertexIds) {
        const p = positions[index]; P.push(...p);
        N.push(...(normals ? normals[index] : [0, 1, 0]));
        U.push(p[0] / 0.5, p[2] / 0.5);
      }
      parts.push({ sourceMaterial: primitive.material ?? 0, color: dominant, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        positions: P, normals: N, uvs: U, indices: triangles.get(id).map(i => local.get(i)) });
    }
  }
  return { json, parts };
}

function pushBox(material, center, size, radius = 0.003) {
  return roundedBox(material, ...center, ...size, radius, { seg: 1, res: 4, uv: 0.4 });
}

function barBetween(material, a, b, z, thickness, depth = thickness) {
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  if (length < 0.001) return;
  const part = roundedBox(material, 0, 0, 0, length, thickness, depth, Math.min(thickness * 0.35, 0.003), { seg: 1, res: 4, uv: 0.4 });
  transform(part, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, move: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z] });
  return part;
}

export default async function make(row) {
  const original = readSource(row.short), materials = [], materialIds = new Map();
  const materialFor = (sourceMaterial, color, name) => {
    const key = `${sourceMaterial}:${rgbKey(color)}`;
    if (!materialIds.has(key)) {
      const metallic = original.json.materials?.[sourceMaterial]?.pbrMetallicRoughness?.metallicFactor || 0;
      const attenuation = metallic > 0.3 ? 1 - metallic : 1;
      materials.push({ name, color: [...color.slice(0, 3).map(v => v * attenuation), 1] });
      materialIds.set(key, materials.length - 1);
    }
    return materialIds.get(key);
  };
  const colorMaterial = (wanted, sourceMaterial = 0, name = 'Original prop color') => {
    const target = wanted.map(v => Math.round(v)).join(',');
    const p = original.parts.find(part => part.sourceMaterial === sourceMaterial && rgbKey(part.color) === target)
      || original.parts.find(part => rgbKey(part.color) === target);
    if (!p) throw new Error(`${row.short}: original color ${target} is missing`);
    return materialFor(p.sourceMaterial, p.color, name);
  };
  const componentMaterial = new Map();
  const simplified = [];
  for (const part of original.parts) {
    const mat = materialFor(part.sourceMaterial, part.color, original.json.materials?.[part.sourceMaterial]?.name || 'Original material');
    const foot = part.sourceMaterial === 0 && part.size[0] > 0.08 && part.size[0] < 0.09 && part.size[1] > 0.05 && part.size[1] < 0.06 && part.size[2] > 0.08 && part.size[2] < 0.09 && part.min[1] < 0.001;
    const tabletopApron = part.sourceMaterial === 0 && part.size[0] > 1.1 && part.size[1] > 0.06 && part.size[1] < 0.07 && part.size[2] > 0.79;
    const tabletop = part.sourceMaterial === 0 && part.size[0] > 1.08 && part.size[1] < 0.02 && part.size[2] > 0.77;
    const console = part.sourceMaterial === 0 && part.size[0] > 0.26 && part.size[0] < 0.28 && part.size[1] > 0.11 && part.size[1] < 0.13 && part.size[2] > 0.17 && part.size[2] < 0.19 && part.center[0] > 0.2;
    if (foot || tabletopApron || tabletop || console) {
      const radius = foot ? 0.008 : tabletopApron ? 0.009 : tabletop ? 0.003 : 0.012;
      const built = roundedBox(mat, ...part.center, ...part.size, radius, { seg: 2, res: 1, uv: 0.65 });
      simplified.push(built);
      if (console) componentMaterial.set('console', built);
    } else {
      const built = { material: mat, positions: part.positions, normals: part.normals, uvs: part.uvs, indices: part.indices,
        box: { min: part.min, max: part.max } };
      allParts().push(built);
      simplified.push(built);
    }
  }

  const navy = colorMaterial([9, 18, 32], 0, 'Original deep navy hardware');
  const nearBlack = colorMaterial([10, 14, 17], 0, 'Original charcoal foot detail');
  const ivory = colorMaterial([231, 220, 194], 0, 'Original warm ivory details');
  const armRgb = row.short.endsWith('001') ? [42, 154, 159] : row.short.endsWith('002') ? [55, 121, 80] : [23, 88, 161];
  const armColor = colorMaterial(armRgb, 0, 'Original robot arm paint');
  const greenRgb = original.parts.find(p => p.sourceMaterial === 2 && p.size[0] > 0.04 && p.size[0] < 0.05 && p.size[1] < 0.02 && p.center[2] > 0.2 && p.color[1] > p.color[0])?.color.map(v => Math.round(v * 255) ) || [55, 121, 80];
  const redRgb = original.parts.find(p => p.sourceMaterial === 2 && p.size[0] > 0.04 && p.size[0] < 0.05 && p.size[1] < 0.02 && p.center[2] > 0.2 && p.color[0] > p.color[1])?.color.map(v => Math.round(v * 255)) || [204, 39, 30];
  const signalGreen = colorMaterial(greenRgb, 2, 'Original green status button');
  const signalRed = colorMaterial(redRgb, 2, 'Original red status button');
  const metallic = colorMaterial([85, 104, 121], 1, 'Original darkened blue-grey metal');

  // Add a stitched-looking Korean equipment tag to the front fascia, over the original turquoise apron.
  const tagMaterial = materials.length;
  materials.push({ name: 'Korean classroom robotics label', texture: 0 });
  const label = await labelTexture([
    { text: '로봇 팔 실험', size: 34, color: '#263442' },
    { text: '천천히 안전하게 조작해요', size: 20, color: '#405c65' },
  ], { paper: '#f4ead0', border: '#ce5d42', radius: 10, out: [256, 112] });
  decal(tagMaterial, 0, 0.244, 0.4006, 0.235, 0.046, '+z');

  // Four flush table fasteners, soft feet, and a small control-screen upgrade.
  for (const x of [-0.5, 0.5]) for (const z of [-0.335, 0.335]) {
    cylinder(navy, x, 0.2832, z, 0.0055, 0.0028, { axis: 'y', seg: 8, res: 0.2, caps: true });
    box(nearBlack, x, 0.2848, z, 0.0055, 0.0005, 0.001, { res: 0.2 });
  }
  for (const x of [-0.505, 0.505]) for (const z of [-0.345, 0.345]) {
    box(nearBlack, x, 0.003, z, 0.052, 0.006, 0.052, { res: 0.5 });
  }

  // The front-facing console retains its original footprint and three colored pushbuttons.
  pushBox(navy, [0.3, 0.355, 0.3425], [0.135, 0.065, 0.005], 0.007);
  pushBox(armColor, [0.3, 0.355, 0.3462], [0.119, 0.049, 0.003], 0.004);
  box(ivory, 0.298, 0.363, 0.3481, 0.076, 0.0023, 0.001, { res: 0.2 });
  box(ivory, 0.298, 0.350, 0.3481, 0.052, 0.0023, 0.001, { res: 0.2 });
  cylinder(signalGreen, 0.252, 0.341, 0.3484, 0.004, 0.0015, { axis: 'z', seg: 8, res: 0.2, caps: true });
  cylinder(signalRed, 0.348, 0.341, 0.3484, 0.004, 0.0015, { axis: 'z', seg: 8, res: 0.2, caps: true });

  // Axis marks follow the original links without thinning or moving the robot arms.
  if (row.short.endsWith('001')) {
    for (const y of [0.53, 0.59, 0.65, 0.71, 0.77]) box(navy, -0.186, y, -0.0287, 0.023, 0.002, 0.0018, { res: 0.2 });
    barBetween(metallic, [-0.183, 0.49], [-0.183, 0.80], -0.0305, 0.007, 0.004);
  } else if (row.short.endsWith('002')) {
    const a = [-0.389, 0.46], b = [-0.241, 0.746];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2;
    for (const t of [0.27, 0.45, 0.63, 0.81]) {
      const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, dx = Math.cos(angle) * 0.012, dy = Math.sin(angle) * 0.012;
      barBetween(navy, [x - dx, y - dy], [x + dx, y + dy], -0.0435, 0.002, 0.0015);
    }
    barBetween(metallic, [-0.39, 0.45], [-0.24, 0.75], -0.046, 0.007, 0.004);
  } else {
    for (const y of [0.55, 0.62, 0.69, 0.76, 0.83]) box(navy, -0.179, y, -0.0287, 0.022, 0.002, 0.0018, { res: 0.2 });
    barBetween(metallic, [-0.176, 0.50], [-0.148, 0.91], -0.0305, 0.007, 0.004);
  }

  // Slotted fastener marks on the original pivot caps add a machined finish while preserving their colors.
  for (const p of original.parts) {
    const cap = p.sourceMaterial === 2 && p.size[0] > 0.065 && p.size[0] < 0.075 && p.size[1] > 0.065 && p.size[1] < 0.075 && p.size[2] < 0.02 && p.center[1] > 0.43;
    if (cap) box(navy, p.center[0], p.center[1], p.max[2] + 0.0005, 0.017, 0.002, 0.001, { res: 0.2 });
  }

  return { materials, textures: [label], bake: { rays: 36, far: Math.max(0.08, row.h * 0.12), strength: 0.12 } };
}
