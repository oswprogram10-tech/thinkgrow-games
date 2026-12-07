// Read the four supplied originals without changing their shapes or part thicknesses.
// Coincident vertices are welded only within one connected, uniformly coloured part.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]);
    max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max };
}

export function originalParts(short) {
  const bytes = readFileSync(ORIGINALS + short + '.glb');
  let json, bin;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(at, at + length));
    if (type === 0x004e4942) bin = bytes.subarray(at, at + length);
    at += length;
  }
  const read = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [method, size, maximum] = {
      5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535],
      5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1],
    }[a.componentType];
    return Array.from({ length: a.count * width }, (_, i) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0)
        + Math.floor(i / width) * (view.byteStride || size * width) + i % width * size;
      return bin[method](offset) / (a.normalized ? maximum : 1);
    });
  };
  const parts = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) {
      throw new Error('Unexpected original transform: ' + short);
    }
    for (const primitive of json.meshes[node.mesh].primitives) {
      const P = read(primitive.attributes.POSITION), N = read(primitive.attributes.NORMAL);
      const colorIndex = primitive.attributes.COLOR_0, C = read(colorIndex);
      const channels = json.accessors[colorIndex].type === 'VEC4' ? 4 : 3;
      const I = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : read(primitive.indices);
      const triangles = [], parents = [], owners = new Map();
      const root = i => parents[i] === i ? i : parents[i] = root(parents[i]);
      for (let i = 0; i < I.length; i += 3) {
        const id = triangles.length, tri = I.slice(i, i + 3);
        triangles.push(tri); parents.push(id);
        for (const v of tri) {
          const key = P.slice(v * 3, v * 3 + 3).map(n => n.toFixed(5)).join(',')
            + ':' + C.slice(v * channels, v * channels + channels).join(',');
          if (owners.has(key)) parents[root(id)] = root(owners.get(key));
          else owners.set(key, id);
        }
      }
      const groups = new Map();
      triangles.forEach((tri, i) => {
        const r = root(i);
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(...tri);
      });
      for (const group of groups.values()) {
        const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
        for (const v of group) {
          const p = P.slice(v * 3, v * 3 + 3), n = N.slice(v * 3, v * 3 + 3);
          const key = [...p, ...n].map(n => n.toFixed(6)).join(',');
          if (!seen.has(key)) {
            seen.set(key, positions.length / 3);
            positions.push(...p); normals.push(...n);
            const axis = Math.abs(n[1]) > .5 ? 1 : Math.abs(n[0]) > .5 ? 0 : 2;
            uvs.push((axis === 0 ? p[2] : p[0]) / 2, (axis === 1 ? p[2] : p[1]) / 2);
          }
          indices.push(seen.get(key));
        }
        const source = json.materials[primitive.material];
        parts.push({
          positions, normals, uvs, indices, box: bounds(positions),
          originalColor: C.slice(group[0] * channels, group[0] * channels + channels),
          sourceMaterial: primitive.material, sourcePbr: source.pbrMetallicRoughness || {}, sourceAlpha: source.alphaMode,
        });
      }
    }
  }
  return parts;
}
