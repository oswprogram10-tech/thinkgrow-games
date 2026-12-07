// Read this bundle's original figures and retain their exact pose, bounds and
// vertex-colour assignments. Each connected source piece stays its own part.
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

export const colorKey = color => color.map(v => Math.round(v * 255)).join('/');

function componentValue(bin, type, offset) {
  if (type === 5120) return bin.readInt8(offset);
  if (type === 5121) return bin.readUInt8(offset);
  if (type === 5122) return bin.readInt16LE(offset);
  if (type === 5123) return bin.readUInt16LE(offset);
  if (type === 5125) return bin.readUInt32LE(offset);
  if (type === 5126) return bin.readFloatLE(offset);
  throw Error(`Unsupported GLB component type ${type}`);
}

export function readOriginal(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw Error(`${short}: source is not a GLB`);
  let offset = 12, json, bin;
  while (offset < bytes.length) {
    const length = bytes.readUInt32LE(offset), kind = bytes.readUInt32LE(offset + 4);
    if (kind === 0x4e4f534a) json = JSON.parse(bytes.toString('utf8', offset + 8, offset + 8 + length));
    if (kind === 0x004e4942) bin = bytes.subarray(offset + 8, offset + 8 + length);
    offset += 8 + length;
  }
  if (!json || !bin) throw Error(`${short}: GLB JSON or binary chunk is missing`);

  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const size = BYTES[a.componentType], width = WIDTH[a.type], stride = view.byteStride || size * width;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * size;
      let value = componentValue(bin, a.componentType, at);
      if (a.normalized) {
        if (a.componentType === 5120) value = Math.max(-1, value / 127);
        else if (a.componentType === 5122) value = Math.max(-1, value / 32767);
        else value /= (2 ** (size * 8)) - 1;
      }
      return value;
    }));
  };

  const components = [];
  for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = primitive.attributes.NORMAL === undefined ? positions.map(() => [0, 0, 1]) : accessor(primitive.attributes.NORMAL);
    const factor = json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const vertexColors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const colors = vertexColors.map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    if (json.materials?.[primitive.material]?.pbrMetallicRoughness?.baseColorTexture) {
      throw Error(`${short}: source has a base-colour texture that needs explicit preservation`);
    }
    const triangles = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => {
      let n = i;
      while (parents[n] !== n) { parents[n] = parents[parents[n]]; n = parents[n]; }
      return n;
    };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = `${p.map(v => v.toFixed(5)).join(',')}:${colorKey(colors[i])}`;
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < triangles.length; i += 3) {
      join(triangles[i], triangles[i + 1]); join(triangles[i], triangles[i + 2]);
    }
    const groups = new Map();
    for (let i = 0; i < triangles.length; i += 3) {
      const key = root(triangles[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...triangles.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)];
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color: colors[ids[0]].slice(), positions, normals, sourceIndices, min, max,
        center: min.map((v, k) => (v + max[k]) / 2),
        size: min.map((v, k) => max[k] - v),
      });
    }
  }
  return { components, json };
}

// Weld coincident source vertices while keeping hard edges and smoothing the
// source's existing smooth fans. No position is moved or rescaled.
export function sourcePart(component, material) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map(), sums = [];
  for (const old of component.sourceIndices) {
    const p = component.positions[old], n = component.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => {
      const length = Math.hypot(...sums[i]) || 1;
      return n.reduce((sum, v, k) => sum + v * sums[i][k] / length, 0) > 0.55;
    });
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0); uvs.push(p[0] / 0.07, p[1] / 0.07);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => {
    const length = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length;
  });
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}
