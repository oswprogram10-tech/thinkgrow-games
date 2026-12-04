// Preserve this bundle's measured source geometry, including every roof, slim post,
// stepped practice pad, and the open spaces between them. Weld only identical
// position/normal pairs; separate pieces remain separate for the shade bake.
import { readFileSync } from 'node:fs';
import { allParts, transform } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function originalParts(row, ids, { range, expanded, doorZ }) {
  const bytes = readFileSync(ORIGINALS + row.short + '.glb');
  const length = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const binary = 28 + length;
  function accessor(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const offset = binary + (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = offset + i * (view.byteStride || width * size) + k * size;
      const value = a.componentType === 5126 ? bytes.readFloatLE(at) :
        a.componentType === 5125 ? bytes.readUInt32LE(at) :
          a.componentType === 5123 ? bytes.readUInt16LE(at) : bytes[at];
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  }
  const originalDoorFront = range ? row.entrance.z - 0.045 : expanded ? 1.8008 : 2.125;
  const moveDoor = doorZ - originalDoorFront;
  for (const primitive of gltf.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = Array.from({ length: indices.length / 3 }, (_, i) => i), seen = new Map();
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    for (let tri = 0; tri < parent.length; tri++) for (const i of indices.slice(3 * tri, 3 * tri + 3)) {
      const key = positions[i].map((v) => v.toFixed(5)).join(',') + ':' + colors[i].map((v) => v.toFixed(4)).join(',');
      if (seen.has(key)) parent[root(tri)] = root(seen.get(key));
      else seen.set(key, tri);
    }
    const groups = new Map();
    for (let tri = 0; tri < parent.length; tri++) {
      const key = root(tri);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(3 * tri, 3 * tri + 3));
    }
    for (const group of groups.values()) {
      const color = colors[group[0]], c = color[0], material = primitive.material;
      const min = [0, 1, 2].map((k) => Math.min(...group.map((i) => positions[i][k])));
      const max = [0, 1, 2].map((k) => Math.max(...group.map((i) => positions[i][k])));
      const center = min.map((v, k) => (v + max[k]) / 2), size = min.map((v, k) => max[k] - v);
      // Both original slate shades form the pitched skin: the alternating
      // strips are individual roof panels, so retain all of them.
      let id;
      if (material === 0) id = c > 0.9 ? ids.trim : c > 0.8 ? ids.wall : c > 0.6 ? ids.wall :
        size[1] < 0.19 && center[2] < 0 ? ids.brick : ids.stone;
      else if (material === 1) id = c < 0.13 ? ids.roof : c < 0.16 ? ids.accent :
        c < 0.3 ? (center[1] > 3.4 ? ids.rangeRoof : ids.turf) :
          c < 0.4 ? ids.woodDark : c > 0.64 ? ids.brass : ids.wood;
      else id = c > 0.9 ? ids.trim : c > 0.64 ? ids.brass : c > 0.3 ? ids.glass : c < 0.2 ? ids.accent : ids.leaf;
      const part = { material: id, positions: [], normals: [], uvs: [], indices: [], box: { min, max } };
      const vertices = new Map();
      for (const i of group) {
        const key = positions[i].join(',') + ':' + normals[i].join(',');
        if (!vertices.has(key)) {
          vertices.set(key, vertices.size);
          const p = positions[i], n = normals[i];
          part.positions.push(...p); part.normals.push(...n);
          const axes = Math.abs(n[1]) > 0.6 ? [0, 2] : Math.abs(n[0]) > 0.6 ? [2, 1] : [0, 1];
          const uv = id === ids.roof || id === ids.rangeRoof ? 3.4 : id === ids.brick ? 1.8 : 1.2;
          part.uvs.push(p[axes[0]] / uv, p[axes[1]] / uv);
        }
        part.indices.push(vertices.get(key));
      }
      // Retain the wall door and add a matching outer porch door on clubhouses.
      // The range booth's own door moves just 45 mm to the catalog entrance.
      const doorWidth = range ? 0.56 : 0.9, doorX = row.entrance.x;
      const isDoor = Math.abs(center[0] - doorX) < doorWidth / 2 && min[1] > 0.17 && max[1] < 1.71 &&
        min[2] > originalDoorFront - 0.14 && max[2] < originalDoorFront + 0.13 && size[0] < doorWidth;
      allParts().push(part);
      if (range && isDoor) transform(part, { move: [0, 0, moveDoor] });
      // Preserve the original round target emblem on the enlarged sign, clear
      // of the Korean lettering. Its back touches the new board's front.
      if (range && material === 2 && Math.abs(center[0]) < 0.001 && center[1] > 2.4 &&
        center[1] < 2.91 && size[0] < 0.5)
        transform(part, { move: [-1.28, 0, 0.015] });
    }
  }
}

export function exactBounds(row) {
  const parts = allParts(), solid = parts.filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...solid.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...solid.map((p) => p.box.max[k])));
  const wanted = [row.w, row.h, row.d], scale = min.map((v, k) => wanted[k] / (max[k] - v));
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - wanted[k]) > 0.001)
    throw new Error(`bld134 detail outside catalog axis ${k}: ${min[k]} .. ${max[k]}`);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++)
      part.positions[i + k] = (part.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : wanted[k] / 2);
    part.box = {
      min: part.box.min.map((v, k) => (v - min[k]) * scale[k] - (k === 1 ? 0 : wanted[k] / 2)),
      max: part.box.max.map((v, k) => (v - min[k]) * scale[k] - (k === 1 ? 0 : wanted[k] / 2)),
    };
  }
}
