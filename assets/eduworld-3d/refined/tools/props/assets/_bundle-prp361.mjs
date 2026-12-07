import { readFile } from 'node:fs/promises';
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { WOODS, woodTexture, metalTexture, paintTexture, drawing } from '../../style.mjs';

// Keep the catalog model's unusual reverse-facing leaves and its actual lesson geometry.
// In particular, the blue oval and five rules are copied, never redrawn or rearranged.
const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/prop-edu-bookstand-001.glb';

async function originalParts() {
  const file = await readFile(ORIGINAL);
  const jsonLength = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + jsonLength));
  const bin = file.subarray(28 + jsonLength);
  const read = (id) => {
    const a = gltf.accessors[id], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytes) + k * bytes;
      const value = a.componentType === 5126 ? bin.readFloatLE(offset)
        : a.componentType === 5125 ? bin.readUInt32LE(offset)
          : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt8(offset);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (bytes * 8) - 1) : value;
    }));
  };
  const primitives = gltf.meshes[0].primitives.map((primitive) => {
    const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
    const colors = read(primitive.attributes.COLOR_0), indices = read(primitive.indices).flat();
    const parents = positions.map((_, i) => i), keys = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { a = root(a); b = root(b); if (a !== b) parents[b] = a; };
    positions.forEach((position, i) => {
      const key = position.map((v) => v.toFixed(5)).join(',');
      if (keys.has(key)) join(i, keys.get(key)); else keys.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    const components = [...groups.values()].sort((a, b) => Math.min(...a) - Math.min(...b)).map((ids) => {
      const min = [0, 1, 2].map((k) => Math.min(...ids.map((i) => positions[i][k])));
      const max = [0, 1, 2].map((k) => Math.max(...ids.map((i) => positions[i][k])));
      return { positions, normals, colors, indices: ids, min, max, sourceMaterial: primitive.material };
    });
    return components;
  });
  if (primitives.map((p) => p.length).join(',') !== '9,14,9') throw new Error('Unexpected original bookstand parts.');
  return { gltf, primitives };
}

function bounds(positions) {
  return {
    min: [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k))),
  };
}

export default async function make(row) {
  if (row.w !== 0.9 || row.d !== 0.65 || row.h !== 1.25) throw new Error('Unexpected bookstand catalog dimensions.');
  const { gltf, primitives: [woodParts, bindingParts, pageParts] } = await originalParts();
  const materials = [], materialKeys = new Map();
  const sourceColor = (part) => part.colors[part.indices[0]];
  const getMaterial = (sourceMaterial, color, textureOverride) => {
    const metallic = gltf.materials[sourceMaterial].pbrMetallicRoughness.metallicFactor || 0;
    // Matte exports otherwise turn the source's metallic brass into a pale yellow-white.
    const factor = metallic > 0.3 ? 1 - metallic : 1;
    const leather = sourceMaterial === 1 && color[0] > color[1] * 4;
    const texture = textureOverride ?? (sourceMaterial === 0 ? 0 : sourceMaterial === 1 ? (leather ? 2 : 1) : undefined);
    const key = [sourceMaterial, ...color, texture].join('/');
    if (!materialKeys.has(key)) {
      materialKeys.set(key, materials.length);
      materials.push({ name: `${gltf.materials[sourceMaterial].name}-${materials.length}`,
        color: [...color.slice(0, 3).map((v) => v * factor), color[3] ?? 1],
        ...(texture !== undefined ? { texture } : {}) });
    }
    return materialKeys.get(key);
  };
  const WOOD = getMaterial(0, sourceColor(woodParts[4]));
  const BRASS = getMaterial(1, sourceColor(bindingParts[0]));
  const LEATHER = getMaterial(1, sourceColor(bindingParts[8]));
  const INK = getMaterial(2, sourceColor(pageParts[4]));
  const rbox = (mat, x, y, z, w, h, d, r = 0.003) =>
    roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 1, uv: 0.45 });
  const woodCylinder = (...args) => {
    const part = cylinder(WOOD, ...args);
    // The grain follows the post's length; the default cylindrical UV would make horizontal stripes.
    for (let i = 0; i < part.uvs.length; i += 2)
      [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
    return part;
  };

  function copyPart(part, legIndex = -1) {
    const groups = new Map();
    for (let i = 0; i < part.indices.length; i += 3) {
      const ids = part.indices.slice(i, i + 3), color = part.colors[ids[0]];
      const paperEdge = part.sourceMaterial === 2 && color[0] > 0.9
        && ids.every((id) => Math.abs(Math.abs(part.positions[id][0]) - 0.36) < 0.00001);
      const material = getMaterial(part.sourceMaterial, color, paperEdge ? 4 : undefined);
      if (!groups.has(material)) groups.set(material, { material, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
      const mesh = groups.get(material);
      for (const id of ids) {
        const p = part.positions[id], normal = part.normals[id];
        let uv;
        if (paperEdge) {
          const top = 1.05 - p[2] * (0.2 / 0.36);
          uv = [(p[2] + 0.18) / 0.36, (top - p[1]) / Math.max(0.001, top - 0.92)];
        } else if (legIndex >= 0) {
          const sx = legIndex % 2 ? 1 : -1, sz = legIndex < 2 ? 1 : -1;
          uv = [(p[0] * sx * 0.82 + p[2] * sz * 0.57) / 0.5, (p[0] * sx * 0.57 - p[2] * sz * 0.82) / 0.3];
        } else if (part === woodParts[8]) {
          uv = [p[1] / 0.5, Math.atan2(p[2] + 0.21, p[0]) / (Math.PI * 2)];
        } else {
          const axis = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
          uv = axis === 1 ? [p[0] / 0.5, p[2] / 0.5] : axis === 0 ? [p[2] / 0.5, p[1] / 0.5] : [p[0] / 0.5, p[1] / 0.5];
        }
        const key = [...p, ...normal, ...uv].join(',');
        if (!mesh.vertices.has(key)) {
          mesh.vertices.set(key, mesh.positions.length / 3);
          mesh.positions.push(...p); mesh.normals.push(...normal); mesh.uvs.push(...uv);
        }
        mesh.indices.push(mesh.vertices.get(key));
      }
    }
    for (const mesh of groups.values()) {
      delete mesh.vertices; mesh.box = bounds(mesh.positions); allParts().push(mesh);
    }
  }

  // Source feet are inclined octagonal wooden struts, not horizontal rectangular beams.
  woodParts.slice(0, 4).forEach((part, i) => copyPart(part, i));
  // Keep the source's octagonal shoes, post thickness, collar heights and hub diameters.
  for (const part of bindingParts.slice(0, 4)) {
    cylinder(BRASS, (part.min[0] + part.max[0]) / 2, 0.02, (part.min[2] + part.max[2]) / 2,
      0.04, 0.04, { seg: 8, bevel: 0.002, res: 1, uv: 0.16 });
  }
  // Stamped octagonal insets on the original brass shoes follow their eight-sided outline.
  const STAMP = getMaterial(1, sourceColor(bindingParts[0]).map((v, i) => i < 3 ? v * 0.80 : v));
  for (const part of bindingParts.slice(0, 4)) {
    const cx = (part.min[0] + part.max[0]) / 2, cz = (part.min[2] + part.max[2]) / 2;
    const positions = [], normals = [], uvs = [], indices = [];
    for (let i = 0; i < 8; i++) for (const radius of [0.030, 0.0285]) {
      const angle = i * Math.PI / 4, x = Math.cos(angle), z = Math.sin(angle);
      positions.push(cx + radius * x, 0.0412, cz + radius * z);
      normals.push(0, 1, 0); uvs.push(x * 0.5 + 0.5, z * 0.5 + 0.5);
    }
    for (let i = 0; i < 8; i++) {
      const a = i * 2, b = ((i + 1) % 8) * 2;
      indices.push(a, a + 1, b, a + 1, b + 1, b);
    }
    allParts().push({ material: STAMP, positions, normals, uvs, indices, box: bounds(positions), decal: true });
  }
  woodCylinder(0, 0.13, 0, 0.16, 0.06, { seg: 16, bevel: 0.004, res: 1, uv: 0.5 });
  woodCylinder(0, 0.51, 0, 0.075, 0.70, { seg: 16, bevel: 0.0025, res: 1, uv: 0.5 });
  woodCylinder(0, 0.88, 0, 0.14, 0.04, { seg: 16, bevel: 0.003, res: 1, uv: 0.5 });
  for (const y of [0.295, 0.575, 0.835])
    cylinder(BRASS, 0, y, 0, 0.088, 0.03, { seg: 14, bevel: 0.002, res: 1, uv: 0.25 });

  // Narrow turned joinery grooves, without changing the source post or hub thickness.
  const GROOVE = getMaterial(0, sourceColor(woodParts[4]).map((v, i) => i < 3 ? v * 0.78 : v));
  for (const [y, radius] of [[0.116, 0.1605], [0.145, 0.1605], [0.177, 0.0755], [0.865, 0.1405]])
    cylinder(GROOVE, 0, y, 0, radius, 0.0015, { seg: 16, caps: false, res: 1, uv: 0.5 });

  // A small collar thumbscrew touches the existing middle adjustment band.
  cylinder(BRASS, 0, 0.575, 0.087, 0.008, 0.014, { axis: 'z', seg: 10, res: 1 });
  cylinder(BRASS, 0, 0.575, 0.098, 0.013, 0.010, { axis: 'z', seg: 12, res: 1 });
  rbox(INK, 0, 0.575, 0.1035, 0.012, 0.0015, 0.001, 0.0002);

  // Exact sloping board and 12-sided, full-width wooden finial.
  copyPart(woodParts[7]); copyPart(woodParts[8]);
  rbox(BRASS, 0, 0.95, 0.205, 0.78, 0.06, 0.03, 0.004);
  rbox(LEATHER, 0, 0.94, 0.18, 0.76, 0.02, 0.02, 0.003);
  // Original rounded central binding, brass finial tip, red bookmark, and two page clips.
  bindingParts.slice(9).forEach((part) => copyPart(part));
  // All original page vertices, the exact blue/gold emblem, and all five blue lesson rules.
  pageParts.forEach((part) => copyPart(part));

  // An oak tilt cradle closes the original small gap above the swivel disk.
  const slope = Math.atan(0.425) * 180 / Math.PI;
  rbox(WOOD, 0, 0.930, 0, 0.105, 0.070, 0.080, 0.007);
  for (const x of [-0.056, 0.056])
    cylinder(BRASS, x, 0.943, 0, 0.014, 0.007, { axis: 'x', seg: 10, res: 1 });
  for (const x of [-0.0603, 0.0603])
    rbox(INK, x, 0.943, 0, 0.0008, 0.0015, 0.013, 0.0001);

  // Recessed screw heads and an engraved Korean reading invitation on the original brass rail.
  for (const x of [-0.35, 0.35]) {
    cylinder(BRASS, x, 0.95, 0.222, 0.009, 0.004, { axis: 'z', seg: 10, res: 1 });
    rbox(INK, x, 0.95, 0.2243, 0.009, 0.0013, 0.0006, 0.0001);
  }
  const LABEL = materials.length;
  materials.push({ name: 'Rail engraving - 함께 읽어요', color: materials[INK].color, texture: 3, alpha: 'mask' });
  decal(LABEL, 0, 0.95, 0.222, 0.24, 0.032, '+z');

  // Tiny original-colour rivets secure the existing brass page clips.
  for (const x of [-0.27, 0.27])
    cylinder(BRASS, x, 0.969, 0.174, 0.004, 0.003, { seg: 8, res: 1 });

  // Fine board edge banding follows its existing incline and remains the same oak colour.
  for (const x of [-0.389, 0.389]) {
    const edging = rbox(WOOD, x, 0.99, 0, 0.005, 0.012, Math.hypot(0.4, 0.17), 0.002);
    transform(edging, { rotX: slope, about: [x, 0.99, 0] });
  }

  const textures = [
    await woodTexture({ ...WOODS.walnut, base: [255, 255, 255], grain: 0.025 }, { seed: 361, size: 256, marks: false }),
    await metalTexture([255, 255, 255], { seed: 361, size: 128 }),
    await paintTexture([255, 255, 255], { seed: 73, size: 128, chips: 1 }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="384" height="64"><text x="192" y="47" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="47" font-weight="600" fill="white">함께 읽어요</text></svg>', 384, 64),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="white"/><path d="M0 14H256M0 28H256M0 42H256M0 56H256M0 70H256M0 84H256M0 98H256M0 112H256" stroke="#dfd9ca" stroke-width="1.3"/></svg>', 256, 128),
  ];
  return { materials, textures, bake: { strength: 0.035 } };
}
