// Immutable geometry for this bundle. The original open walls, roof silhouettes,
// separate equipment, and structural thicknesses are retained before detailing.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function original(short, libraryPath) {
  let bytes;
  try { bytes = readFileSync(`${ORIGINALS}/${short}.glb`); }
  catch (error) {
    if (error.code !== 'ENOENT' || !libraryPath) throw error;
    bytes = readFileSync(new URL('../../../../../../' + libraryPath, import.meta.url));
  }
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = bytes.subarray(28 + length);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const n = widths[a.type], size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const out = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || n * size) + k * size;
      let value = a.componentType === 5126 ? binary.readFloatLE(offset)
        : a.componentType === 5125 ? binary.readUInt32LE(offset)
          : a.componentType === 5123 ? binary.readUInt16LE(offset) : binary[offset];
      if (a.normalized && a.componentType !== 5126) value /= 2 ** (size * 8) - 1;
      out.push(value);
    }
    return out;
  }
  const result = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), nc = widths[json.accessors[primitive.attributes.COLOR_0].type];
    const indices = primitive.indices === undefined ? Array.from({ length: P.length / 3 }, (_, i) => i) : accessor(primitive.indices);
    // Edge-connected triangles of one colour identify the original separate parts.
    const parents = Array.from({ length: indices.length / 3 }, (_, i) => i);
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const edges = new Map();
    const pointKey = (i) => P.slice(i * 3, i * 3 + 3).map((x) => x.toFixed(5)).join(',');
    for (let t = 0; t < indices.length / 3; t++) {
      const tri = indices.slice(t * 3, t * 3 + 3), color = C.slice(tri[0] * nc, tri[0] * nc + 3);
      const ck = color.map((x) => x.toFixed(5)).join(',');
      for (let e = 0; e < 3; e++) {
        const key = ck + ':' + [pointKey(tri[e]), pointKey(tri[(e + 1) % 3])].sort().join('|');
        if (edges.has(key)) parents[root(t)] = root(edges.get(key));
        else edges.set(key, t);
      }
    }
    const groups = new Map();
    for (let t = 0; t < indices.length / 3; t++) {
      const key = root(t);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(t * 3, t * 3 + 3));
    }
    for (const group of groups.values()) {
      const positions = [], normals = [], remap = new Map(), I = [];
      for (const source of group) {
        if (!remap.has(source)) {
          remap.set(source, positions.length / 3);
          positions.push(...P.slice(source * 3, source * 3 + 3));
          normals.push(...N.slice(source * 3, source * 3 + 3));
        }
        I.push(remap.get(source));
      }
      const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
      result.push({ positions, normals, indices: I, color: C.slice(group[0] * nc, group[0] * nc + 4),
        source: primitive.material, first: Math.min(...group), box: { min, max } });
    }
  }
  return result;
}
