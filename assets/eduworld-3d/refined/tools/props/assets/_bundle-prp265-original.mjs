// Read source geometry and effective colours; these GLBs store their paint in
// COLOR_0 with white material factors, and their boxes are 36 triangle vertices.
import { readFile } from 'node:fs/promises';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of positions) for (let axis = 0; axis < 3; axis++) {
    min[axis] = Math.min(min[axis], p[axis]);
    max[axis] = Math.max(max[axis], p[axis]);
  }
  return { min, max, center: min.map((v, axis) => (v + max[axis]) / 2), size: min.map((v, axis) => max[axis] - v) };
}

export async function originalDesk(short) {
  const glb = await readFile(ORIGINALS + short + '.glb');
  const jsonLength = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const bin = glb.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const stride = view.byteStride || components * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytes;
      if (a.componentType === 5126) return bin.readFloatLE(offset);
      const v = bytes === 1 ? bin.readUInt8(offset) : bytes === 2 ? bin.readUInt16LE(offset) : bin.readUInt32LE(offset);
      return a.normalized ? v / (bytes === 1 ? 255 : bytes === 2 ? 65535 : 4294967295) : v;
    }));
  }
  const primitives = json.meshes[0].primitives.map(primitive => {
    const positions = accessor(primitive.attributes.POSITION), normals = accessor(primitive.attributes.NORMAL);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => factor) : accessor(primitive.attributes.COLOR_0).map(c => factor.map((v, k) => v * (c[k] ?? 1)));
    const boxes = [];
    for (let i = 0; i + 36 <= positions.length; i += 36) {
      const points = positions.slice(i, i + 36);
      boxes.push({ ...bounds(points), positions: points, normals: normals.slice(i, i + 36), color: colors[i] });
    }
    return { positions, normals, colors, boxes };
  });
  return { primitives };
}

export function tiltedBox(source) {
  const normal = source.normals.find(n => n[1] > 0.9);
  const angle = Math.atan2(normal[2], normal[1]);
  const depthAxis = [0, -Math.sin(angle), Math.cos(angle)];
  const extent = axis => {
    const values = source.positions.map(p => p.reduce((sum, v, k) => sum + v * axis[k], 0));
    return Math.max(...values) - Math.min(...values);
  };
  return { angle: angle * 180 / Math.PI, width: source.size[0], height: extent(normal), depth: extent(depthAxis), center: source.center };
}
