// Read each bin's own vertex colours and connected part bounds. In these source
// GLBs the material factors are white and the actual paint lives in COLOR_0.
import { readFile } from 'node:fs/promises';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const components = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };

export async function originalOf(row) {
  const bytes = await readFile(`${ORIGINALS}/${row.short}.glb`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = widths[a.type], [size, read, denominator] = components[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      binary[read](start + i * (view.byteStride || width * size) + k * size) / (a.normalized ? denominator : 1)));
  }
  const byMaterial = [];
  for (const primitive of json.meshes[0].primitives) {
    const P = accessor(primitive.attributes.POSITION), N = accessor(primitive.attributes.NORMAL);
    const C = accessor(primitive.attributes.COLOR_0), indices = accessor(primitive.indices).flat();
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const triangles = Array.from({ length: indices.length / 3 }, (_, i) => indices.slice(i * 3, i * 3 + 3));
    const parent = triangles.map((_, i) => i), seen = new Map();
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    triangles.forEach((tri, i) => tri.forEach((v) => {
      const key = P[v].map((c) => c.toFixed(5)).join(',');
      if (seen.has(key)) parent[root(i)] = root(seen.get(key));
      else seen.set(key, i);
    }));
    const groups = new Map();
    triangles.forEach((tri, i) => {
      const id = root(i);
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(tri);
    });
    byMaterial[primitive.material] = [...groups.values()].map((tris) => {
      const vertices = tris.flat();
      const min = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => P[v][k])));
      const max = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => P[v][k])));
      const colors = C.map((c) => [0, 1, 2, 3].map((k) => (c[k] ?? 1) * factor[k]));
      return { min, max, size: max.map((v, k) => v - min[k]), center: max.map((v, k) => (v + min[k]) / 2),
        color: colors[vertices[0]], P, N, colors, triangles: tris };
    });
  }
  return byMaterial;
}

// Preserve the original open collars, shaped intake mouths, pictograms and roof
// facets verbatim. A material callback keeps distinct original colours distinct.
export function copyOriginal(source, materialFor, uvScale = 3) {
  const groups = new Map();
  for (const triangle of source.triangles) {
    const color = source.colors[triangle[0]], material = materialFor(color);
    if (!groups.has(material)) groups.set(material, { material, positions: [], normals: [], uvs: [], indices: [] });
    const part = groups.get(material), base = part.positions.length / 3;
    for (const v of triangle) {
      const p = source.P[v];
      part.positions.push(...p); part.normals.push(...source.N[v]);
      part.uvs.push((p[0] + p[2] * 2 / 3) * uvScale, p[1] * uvScale);
    }
    part.indices.push(base, base + 1, base + 2);
  }
  for (const part of groups.values()) {
    part.box = bounds(part.positions);
    allParts().push(part);
  }
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function centerAtCatalog(row) {
  const parts = allParts(), physical = parts.filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...physical.map((p) => bounds(p.positions).min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...physical.map((p) => bounds(p.positions).max[k])));
  const size = [row.w, row.h, row.d], scale = size.map((v, k) => v / (max[k] - min[k]));
  if (scale.some((v) => Math.abs(v - 1) > 0.025)) throw Error(`Unexpected prp269 part envelope: ${scale}`);
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = [0, 1, 2].map((k) => part.normals[i + k] / scale[k]), length = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    part.box = bounds(part.positions);
  }
}
