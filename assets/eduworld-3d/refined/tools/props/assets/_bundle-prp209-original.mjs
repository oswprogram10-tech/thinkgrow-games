import { readFile } from 'node:fs/promises';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const dimensions = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const components = {
  5121: { bytes: 1, read: 'readUInt8', divisor: 255 },
  5123: { bytes: 2, read: 'readUInt16LE', divisor: 65535 },
  5125: { bytes: 4, read: 'readUInt32LE', divisor: 4294967295 },
  5126: { bytes: 4, read: 'readFloatLE', divisor: 1 },
};
const bounds = (points) => ({
  min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
  max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))),
});
const normalise = (n) => {
  const length = Math.hypot(...n) || 1;
  return n.map((v) => v / length);
};

function smoothNormals(points, indices) {
  const normals = points.map(() => [0, 0, 0]);
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = indices.slice(i, i + 3);
    const u = points[b].map((v, k) => v - points[a][k]);
    const v = points[c].map((value, k) => value - points[a][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const index of [a, b, c]) for (let k = 0; k < 3; k++) normals[index][k] += n[k];
  }
  return normals.map(normalise);
}

// The source is a flat-shaded, colour-per-vertex mesh. Weld equal positions
// within a colour, then follow triangle connectivity to recover its body parts.
export async function readOriginalFigure(row) {
  const file = await readFile(`${ORIGINALS}${row.short}.glb`);
  if (file.readUInt32LE(0) !== 0x46546c67) throw new Error('Expected a GLB original.');
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = file.subarray(28 + jsonLength);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const c = components[a.componentType], n = dimensions[a.type];
    if (!c || !n || a.sparse) throw new Error('Unsupported original accessor.');
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const value = binary[c.read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || c.bytes * n) + k * c.bytes);
      return a.normalized ? value / c.divisor : value;
    }));
  }
  const parts = [];
  for (const node of json.nodes || []) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some((v) => v !== 0)) {
      throw new Error('This original needs its node transform applied before measuring.');
    }
    for (const primitive of json.meshes[node.mesh].primitives) {
      const points = accessor(primitive.attributes.POSITION);
      const colors = primitive.attributes.COLOR_0 === undefined ? null : accessor(primitive.attributes.COLOR_0);
      const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      const indices = primitive.indices === undefined ? points.map((_, i) => i) : accessor(primitive.indices).flat();
      const weldedPoints = [], weldedColors = [], weld = new Map();
      const vertex = points.map((point, i) => {
        const color = factor.slice(0, 3).map((v, k) => v * (colors?.[i]?.[k] ?? 1));
        const key = `${point.map((v) => v.toFixed(7)).join(',')}/${color.map((v) => v.toFixed(7)).join(',')}`;
        if (!weld.has(key)) {
          weld.set(key, weldedPoints.length);
          weldedPoints.push(point);
          weldedColors.push(color);
        }
        return weld.get(key);
      });
      const remapped = indices.map((i) => vertex[i]);
      const parents = weldedPoints.map((_, i) => i);
      function root(i) {
        while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; }
        return i;
      }
      for (let i = 0; i < remapped.length; i += 3) {
        parents[root(remapped[i])] = root(remapped[i + 1]);
        parents[root(remapped[i + 1])] = root(remapped[i + 2]);
      }
      const groups = new Map();
      for (let i = 0; i < remapped.length; i += 3) {
        const id = root(remapped[i]);
        if (!groups.has(id)) groups.set(id, []);
        groups.get(id).push(...remapped.slice(i, i + 3));
      }
      for (const group of groups.values()) {
        const unique = [...new Set(group)], local = new Map(unique.map((id, i) => [id, i]));
        const vertices = unique.map((id) => weldedPoints[id]);
        parts.push({ vertices, indices: group.map((id) => local.get(id)), color: weldedColors[unique[0]], ...bounds(vertices) });
      }
    }
  }
  const total = bounds(parts.flatMap((part) => part.vertices));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (total.max[k] - total.min[k]));
  for (const part of parts) {
    part.vertices = part.vertices.map((p) => p.map((v, k) => (v - total.min[k]) * scale[k] - (k === 1 ? 0 : [row.w, row.h, row.d][k] / 2)));
    Object.assign(part, bounds(part.vertices));
    part.center = part.min.map((v, k) => (v + part.max[k]) / 2);
    part.size = part.min.map((v, k) => part.max[k] - v);
  }
  const hair = parts.filter((part) => part.max[1] > row.h * 0.8 && part.size[1] > 0.06 && Math.max(...part.color) < 0.25);
  if (hair.length !== 3) throw new Error(`Expected three original hair parts, found ${hair.length}.`);
  hair.sort((a, b) => b.max[1] - a.max[1]);
  const heads = parts.filter((part) => part.min[1] > row.h * 0.75 && part.size[1] > row.h * 0.15 && part.color[0] > part.color[1] * 1.4);
  if (heads.length !== 1) throw new Error(`Expected one original head, found ${heads.length}.`);
  const necks = parts.filter((part) => part.min[1] > row.h * 0.75 && part.max[1] < row.h * 0.88 && part.size[1] > row.h * 0.07 && part.color.every((v, k) => Math.abs(v - heads[0].color[k]) < 1e-6));
  if (necks.length !== 1) throw new Error(`Expected one original neck, found ${necks.length}.`);
  const face = parts.filter((part) => part.min[1] > row.h * 0.85 && part.min[2] > 0);
  if (face.length !== 8) throw new Error(`Expected eight original face details, found ${face.length}.`);
  return { parts, hair, head: heads[0], neck: necks[0], face };
}

function originalSurface(source, material, label) {
  const points = source.vertices.map((p) => [...p]);
  const baseNormals = smoothNormals(points, source.indices), edges = new Map(), indices = [];
  // Split each source triangle once, gently following its endpoint tangents.
  // Original vertices remain fixed, and every midpoint stays inside that part's
  // measured box: the cap, head and tapered tail retain their exact extents.
  function midpoint(a, b) {
    const key = a < b ? `${a}/${b}` : `${b}/${a}`;
    if (edges.has(key)) return edges.get(key);
    const p = points[a], q = points[b], np = baseNormals[a], nq = baseNormals[b];
    const edge = q.map((v, k) => v - p[k]);
    const dotP = edge.reduce((sum, v, k) => sum + v * np[k], 0);
    const dotQ = edge.reduce((sum, v, k) => sum - v * nq[k], 0);
    const flatBottom = Math.abs(p[1] - source.min[1]) < 1e-7 && Math.abs(q[1] - source.min[1]) < 1e-7;
    const point = p.map((v, k) => Math.max(source.min[k], Math.min(source.max[k],
      (v + q[k]) / 2 - (flatBottom ? 0 : (dotP * np[k] + dotQ * nq[k]) / 8))));
    const index = points.length;
    points.push(point); edges.set(key, index);
    return index;
  }
  for (let i = 0; i < source.indices.length; i += 3) {
    const [a, b, c] = source.indices.slice(i, i + 3);
    const ab = midpoint(a, b), bc = midpoint(b, c), ca = midpoint(c, a);
    indices.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return {
    material,
    positions: points.flat(),
    normals: smoothNormals(points, indices).flat(),
    uvs: points.flatMap((p) => [(p[0] - source.min[0]) / source.size[0], (p[1] - source.min[1]) / source.size[1]]),
    indices,
    box: { min: [...source.min], max: [...source.max] },
    originalPart: label,
  };
}

export const originalHairParts = (original, material) => original.hair.map((part, i) => originalSurface(part, material, ['cap', 'gathered back', 'ponytail'][i]));
export const originalHeadPart = (original, material) => originalSurface(original.head, material, 'rounded head');
export const originalNeckPart = (original, material) => originalSurface(original.neck, material, 'neck');
export const originalFaceParts = (original, materials) => original.face.map((part, i) => {
  const material = materials.findIndex((m) => part.color.every((v, k) => Math.round(v * 255) === Math.round(m.color[k] * 255)));
  if (material < 0) throw new Error('Original face colour is missing from the refined materials.');
  return originalSurface(part, material, `face detail ${i + 1}`);
});
