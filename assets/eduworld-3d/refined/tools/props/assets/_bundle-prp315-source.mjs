import { readFileSync } from 'node:fs';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function readSource(row) {
  const bytes = readFileSync(`${ROOT}/${row.short}.glb`);
  let cursor = 12, json, binary;
  while (cursor < bytes.length) {
    const length = bytes.readUInt32LE(cursor), type = bytes.readUInt32LE(cursor + 4);
    cursor += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', cursor, cursor + length));
    if (type === 0x004e4942) binary = bytes.subarray(cursor, cursor + length);
    cursor += length;
  }
  // These three source assets have identity node transforms. Fail closed if that changes.
  for (const node of json.nodes) {
    if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) throw new Error('Unexpected source transform');
  }
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const bytesPerComponent = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytesPerComponent * components;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
      const at = start + i * stride + k * bytesPerComponent;
      let value = a.componentType === 5126 ? binary.readFloatLE(at) : a.componentType === 5125 ? binary.readUInt32LE(at)
        : a.componentType === 5123 ? binary.readUInt16LE(at) : binary[at];
      if (a.normalized && a.componentType !== 5126) value /= a.componentType === 5123 ? 65535 : 255;
      return value;
    }));
  };

  const primitives = json.meshes.flatMap(mesh => mesh.primitives).map(p => ({
    material: p.material,
    positions: accessor(p.attributes.POSITION),
    normals: accessor(p.attributes.NORMAL),
    colors: accessor(p.attributes.COLOR_0),
    indices: p.indices === undefined ? Array.from({ length: json.accessors[p.attributes.POSITION].count }, (_, i) => i) : accessor(p.indices).flat(),
  }));
  const originalBounds = bounds(primitives.flatMap(p => p.positions.flat()));
  const target = [row.w, row.h, row.d];
  for (const p of primitives) p.positions = p.positions.map(v => v.map((x, k) =>
    (x - (k === 1 ? originalBounds.min[k] : originalBounds.center[k])) * target[k] / originalBounds.size[k]));

  const components = [];
  for (const primitive of primitives) {
    const lookup = new Map(), vertices = [], normals = [], parent = [], faces = [];
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    for (let i = 0; i < primitive.indices.length; i += 3) {
      const sourceIds = primitive.indices.slice(i, i + 3);
      const rgb = primitive.colors[sourceIds[0]].slice(0, 3).map(v => Math.round(v * 255));
      const triangle = sourceIds.map(sourceIndex => {
        const p = primitive.positions[sourceIndex], key = `${rgb.join(',')}:${p.map(v => Math.round(v * 1e7)).join(',')}`;
        let index = lookup.get(key);
        if (index === undefined) {
          index = vertices.length;
          lookup.set(key, index);
          vertices.push(p);
          normals.push([0, 0, 0]);
          parent.push(index);
        }
        for (let k = 0; k < 3; k++) normals[index][k] += primitive.normals[sourceIndex][k];
        return index;
      });
      parent[root(triangle[1])] = root(triangle[0]);
      parent[root(triangle[2])] = root(triangle[0]);
      faces.push({ triangle, rgb });
    }
    const groups = new Map();
    for (const face of faces) {
      const key = root(face.triangle[0]);
      let group = groups.get(key);
      if (!group) {
        group = { sourceMaterial: primitive.material, rgb: face.rgb, positions: [], normals: [], indices: [], lookup: new Map() };
        groups.set(key, group);
      }
      for (const sourceIndex of face.triangle) {
        let index = group.lookup.get(sourceIndex);
        if (index === undefined) {
          index = group.positions.length / 3;
          group.lookup.set(sourceIndex, index);
          group.positions.push(...vertices[sourceIndex]);
          const n = normals[sourceIndex], length = Math.hypot(...n) || 1;
          group.normals.push(...n.map(v => v / length));
        }
        group.indices.push(index);
      }
    }
    for (const group of groups.values()) {
      delete group.lookup;
      group.box = bounds(group.positions);
      components.push(group);
    }
  }
  return { json, components, originalBounds };
}
