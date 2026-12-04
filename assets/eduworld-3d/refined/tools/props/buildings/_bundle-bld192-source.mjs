import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    min[i % 3] = Math.min(min[i % 3], positions[i]);
    max[i % 3] = Math.max(max[i % 3], positions[i]);
  }
  return { min, max };
}

// Keep the catalog geometry, including the shallow hips, offset upper rooms,
// small eave profiles, and the original 10 cm canopy posts. Split touching
// triangles by colour and connectivity so each separate fitting stays separate.
export function sourceParts(short) {
  const data = readFileSync(ORIGINALS + short + '.glb');
  let json, bin;
  for (let at = 12; at < data.length;) {
    const length = data.readUInt32LE(at), type = data.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(data.subarray(at, at + length).toString());
    if (type === 0x004e4942) bin = data.subarray(at, at + length);
    at += length;
  }
  if (!json || !bin) throw new Error(`Invalid original: ${short}`);
  const read = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [method, bytes, divisor] = {
      5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535],
      5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1],
    }[a.componentType];
    return Array.from({ length: a.count * width }, (_, i) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0)
        + Math.floor(i / width) * (view.byteStride || width * bytes) + i % width * bytes;
      return bin[method](offset) / (a.normalized ? divisor : 1);
    });
  };
  const result = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(v => v !== 0)) {
      throw new Error(`Unexpected original transform: ${short}`);
    }
    for (const primitive of json.meshes[node.mesh].primitives) {
      const P = read(primitive.attributes.POSITION), N = read(primitive.attributes.NORMAL);
      const C = read(primitive.attributes.COLOR_0);
      const channels = json.accessors[primitive.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      const I = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : read(primitive.indices);
      const triangles = [], parent = [], owners = new Map();
      const root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
      for (let t = 0; t < I.length; t += 3) {
        const id = triangles.length, triangle = I.slice(t, t + 3);
        parent.push(id); triangles.push(triangle);
        for (const v of triangle) {
          const key = P.slice(v * 3, v * 3 + 3).map(n => n.toFixed(5)).join(',')
            + ':' + C.slice(v * channels, v * channels + channels).join(',');
          if (owners.has(key)) parent[root(id)] = root(owners.get(key));
          else owners.set(key, id);
        }
      }
      const groups = new Map();
      triangles.forEach((tri, i) => {
        const r = root(i);
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(...tri);
      });
      for (const vertices of groups.values()) {
        const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
        for (const v of vertices) {
          const p = P.slice(v * 3, v * 3 + 3), n = N.slice(v * 3, v * 3 + 3);
          const key = [...p, ...n].map(n => n.toFixed(6)).join(',');
          if (!seen.has(key)) {
            seen.set(key, positions.length / 3);
            positions.push(...p); normals.push(...n);
            const axis = Math.abs(n[1]) > 0.6 ? 1 : Math.abs(n[0]) > 0.6 ? 0 : 2;
            uvs.push((axis === 0 ? p[2] : p[0]) / 1.5, (axis === 1 ? p[2] : p[1]) / 1.5);
          }
          indices.push(seen.get(key));
        }
        const source = json.materials[primitive.material];
        result.push({
          positions, normals, uvs, indices, box: bounds(positions),
          originalColor: C.slice(vertices[0] * channels, vertices[0] * channels + channels),
          sourceMaterial: primitive.material, sourcePbr: source.pbrMetallicRoughness || {},
          sourceAlpha: source.alphaMode,
        });
      }
    }
  }
  return result;
}
