import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length)), bin = bytes.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], values = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < components; k++) {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * components) + k * size;
      let value = a.componentType === 5126 ? bin.readFloatLE(offset) : a.componentType === 5125 ? bin.readUInt32LE(offset) : a.componentType === 5123 ? bin.readUInt16LE(offset) : bin.readUInt8(offset);
      if (a.normalized) value /= a.componentType === 5121 ? 255 : 65535;
      values.push(value);
    }
    return values;
  }
  return { bytes, json, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function original(row) {
  const glb = readGlb(`${SCRATCH}/refine/orig-bld/${row.short}.glb`), panels = [], castors = [];
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION), normals = glb.accessor(primitive.attributes.NORMAL);
    const colors = glb.accessor(primitive.attributes.COLOR_0), colorSize = glb.json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const material = glb.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    if (primitive.material === 0) {
      // Every original furniture panel is an independent 12-triangle box, with its own exact vertex colour.
      for (let i = 0; i < positions.length / 3; i += 36) {
        panels.push({ ...bounds(positions.slice(i * 3, (i + 36) * 3)), color: colors.slice(i * colorSize, i * colorSize + 3).map((v, k) => v * material[k]) });
      }
    } else {
      // Retain the original castor geometry, including the fork, wheel diameter, axle and floor clearance.
      const groups = new Map();
      for (let i = 0; i < positions.length / 3; i++) {
        const color = colors.slice(i * colorSize, i * colorSize + 3).map((v, k) => v * material[k]), key = color.join(',');
        if (!groups.has(key)) groups.set(key, { color, positions: [], normals: [], uvs: [], indices: [] });
        const group = groups.get(key);
        group.positions.push(...positions.slice(i * 3, i * 3 + 3)); group.normals.push(...normals.slice(i * 3, i * 3 + 3));
        group.uvs.push(positions[i * 3 + 2], positions[i * 3 + 1]); group.indices.push(group.indices.length);
      }
      for (const group of groups.values()) castors.push({ ...group, box: bounds(group.positions) });
    }
  }
  return { panels, castors };
}
