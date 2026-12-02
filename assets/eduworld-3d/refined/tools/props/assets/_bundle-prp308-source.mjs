// Read each variant's own colours and connected parts. The scientific specimens
// are copied triangle for triangle, including the original sedimentary bands.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const binary = bytes.subarray(28 + length);
  const accessor = (index) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const divisor = a.normalized ? { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * width) + k * size) / divisor));
  };
  return { json, binary, bytes, accessor };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((p) => p.forEach((v, k) => { min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v); }));
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export function original(row) {
  const short = row.short || row.id.replace('model:ew3d-', '');
  const scratch = ORIGINALS + short + '.glb';
  const library = fileURLToPath(new URL('../../../../../library/educational-props/ew3d-' + short + '-v1.glb', import.meta.url));
  const glb = readGlb(existsSync(scratch) ? scratch : library), parts = [];
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION);
    const normals = glb.accessor(primitive.attributes.NORMAL);
    const colors = glb.accessor(primitive.attributes.COLOR_0);
    const indices = glb.accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const union = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = p.map((v) => v.toFixed(6)).join(',');
      if (seen.has(key)) union(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]); }
    const components = new Map();
    positions.forEach((_, i) => {
      const key = root(i);
      if (!components.has(key)) components.set(key, { vertices: [], triangles: [] });
      components.get(key).vertices.push(i);
    });
    for (let i = 0; i < indices.length; i += 3) components.get(root(indices[i])).triangles.push(indices.slice(i, i + 3));
    for (const [index, component] of [...components.values()].entries()) {
      const ids = component.vertices, at = new Map(ids.map((id, i) => [id, i]));
      const P = ids.map((i) => positions[i]), C = ids.map((i) => colors[i]);
      parts.push({
        primitive: primitive.material, index, ...bounds(P), positions: P,
        normals: ids.map((i) => normals[i]), colors: C,
        triangles: component.triangles.map((tri) => tri.map((i) => at.get(i))),
        rgb: C[0].slice(0, 3), definition: glb.json.materials[primitive.material],
      });
    }
  }
  return { parts, ...bounds(parts.flatMap((p) => p.positions)), json: glb.json };
}
