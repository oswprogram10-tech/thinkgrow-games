// GLB source reader for the six prp247 farm animals. Vertex colours are
// multiplied by their material factors exactly as they appear in each source.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const formats = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };

export const bounds = (positions) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]);
    max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
};

export function readOriginal(short) {
  const file = readFileSync(ORIGINALS + short + '.glb');
  if (file.readUInt32LE(0) !== 0x46546c67 || file.readUInt32LE(4) !== 2) throw Error('Expected GLB 2: ' + short);
  const jsonLength = file.readUInt32LE(12), json = JSON.parse(file.subarray(20, 20 + jsonLength));
  const bin = file.subarray(28 + jsonLength);
  const accessor = (id) => {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView];
    const [bytes, method, denominator] = formats[a.componentType], width = widths[a.type];
    const stride = view.byteStride || width * bytes, start = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      bin[method](start + i * stride + k * bytes) / (a.normalized ? denominator : 1)));
  };
  const components = [];
  for (const node of json.nodes.filter((n) => n.mesh !== undefined)) {
    if (node.rotation || node.scale || node.matrix || node.translation?.some((v) => v !== 0)) throw Error('Unexpected transformed source: ' + short);
    for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = accessor(primitive.attributes.POSITION), indices = accessor(primitive.indices).flat();
      const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
      const colors = primitive.attributes.COLOR_0 !== undefined ? accessor(primitive.attributes.COLOR_0) : positions.map(() => [1, 1, 1, 1]);
      const vertices = [], ids = new Map(), remap = positions.map((p, i) => {
        const key = p.map((v) => Math.round(v * 1e6)).join(',');
        if (!ids.has(key)) {
          ids.set(key, vertices.length);
          vertices.push({ p, color: colors[i].slice(0, 3).map((v, k) => v * factor[k]) });
        }
        return ids.get(key);
      });
      const parent = vertices.map((_, i) => i);
      const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
      const triangles = [];
      for (let i = 0; i < indices.length; i += 3) {
        const originalIds = indices.slice(i, i + 3), tri = originalIds.map((v) => remap[v]);
        if (new Set(tri).size !== 3) continue;
        // Coincident seam vertices can have different paint colors. Keep the
        // per-face colors before welding positions to measure connected parts.
        tri.colors = originalIds.map((id) => colors[id].slice(0, 3).map((v, k) => v * factor[k]));
        parent[find(tri[1])] = find(tri[0]);
        parent[find(tri[2])] = find(tri[0]);
        triangles.push(tri);
      }
      const groups = new Map();
      for (const tri of triangles) {
        const root = find(tri[0]);
        if (!groups.has(root)) groups.set(root, []);
        groups.get(root).push(tri);
      }
      for (const faces of groups.values()) {
        const used = [...new Set(faces.flat())], map = new Map(used.map((id, i) => [id, i]));
        const P = used.flatMap((id) => vertices[id].p), C = used.map((id) => vertices[id].color);
        const histogram = new Map();
        for (const color of C) {
          const key = color.map((v) => v.toFixed(6)).join(',');
          histogram.set(key, (histogram.get(key) || 0) + 1);
        }
        const base = [...histogram].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
        components.push({ index: components.length, material: primitive.material, positions: P, colors: C,
          indices: faces.flatMap((tri) => tri.map((id) => map.get(id))), faceColors: faces.map((tri) => tri.colors), base,
          palette: [...histogram.keys()].map((key) => key.split(',').map(Number)),
          box: bounds(P), colorCount: histogram.size });
      }
    }
  }
  if (!components.length) throw Error('No source components: ' + short);
  return { json, components, box: bounds(components.flatMap((c) => c.positions)) };
}
