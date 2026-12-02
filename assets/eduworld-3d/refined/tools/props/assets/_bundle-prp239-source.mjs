import { readFile } from 'node:fs/promises';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => a.map((v, k) => v - b[k]);
const mix = (a, b, t) => a.map((v, k) => v * (1 - t) + b[k] * t);
const bounds = vertices => ({
  min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))),
});

// The sources combine separate anatomical surfaces into flat-shaded primitives.
// Weld coincident vertices, then recover each connected part without changing its pose.
export async function sourceAnatomy(row) {
  const file = await readFile(`${ORIGINALS}/${row.short}.glb`);
  let json, bin;
  for (let offset = 12; offset < file.length;) {
    const length = file.readUInt32LE(offset), type = file.readUInt32LE(offset + 4);
    const data = file.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString('utf8'));
    if (type === 0x004e4942) bin = data;
    offset += length + 8;
  }
  if (!json || !bin) throw new Error(`${row.short}: incomplete original GLB`);
  const read = id => {
    const a = json.accessors[id], view = json.bufferViews[a.bufferView];
    const components = { SCALAR: 1, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
      const at = offset + i * (view.byteStride || bytes * components) + k * bytes;
      if (a.componentType === 5126) return bin.readFloatLE(at);
      const value = a.componentType === 5121 ? bin.readUInt8(at)
        : a.componentType === 5123 ? bin.readUInt16LE(at) : bin.readUInt32LE(at);
      return a.normalized ? value / (2 ** (bytes * 8) - 1) : value;
    }));
  };
  const primitives = json.meshes[0].primitives.map((primitive, primitiveIndex) => {
    const positions = read(primitive.attributes.POSITION);
    const colors = read(primitive.attributes.COLOR_0);
    const originalIndices = read(primitive.indices).flat();
    const vertices = [], color = [], weld = new Map();
    const mapping = positions.map((p, i) => {
      const key = p.map(v => Math.round(v * 1e5)).join(',');
      if (!weld.has(key)) {
        weld.set(key, vertices.length);
        vertices.push(p);
        const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
        color.push(colors[i].slice(0, 3).map((v, k) => v * factor[k]));
      }
      return weld.get(key);
    });
    const parents = vertices.map((_, i) => i);
    const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    const triangles = [];
    for (let i = 0; i < originalIndices.length; i += 3) {
      const tri = originalIndices.slice(i, i + 3).map(j => mapping[j]);
      if (new Set(tri).size < 3) continue;
      triangles.push(tri);
      join(tri[0], tri[1]); join(tri[1], tri[2]);
    }
    const groups = new Map();
    vertices.forEach((_, i) => {
      const key = root(i);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });
    return [...groups.values()].map((ids, partIndex) => {
      const local = new Map(ids.map((id, i) => [id, i]));
      const partVertices = ids.map(i => vertices[i]);
      return {
        name: `${row.short}:${primitiveIndex}:${partIndex}`,
        vertices: partVertices,
        triangles: triangles.filter(t => local.has(t[0])).map(t => t.map(i => local.get(i))),
        color: color[ids[0]],
        box: bounds(partVertices),
      };
    });
  });
  return { body: primitives[0], eyes: primitives[1] };
}

function subdivide(vertices, triangles) {
  const neighbors = vertices.map(() => new Set()), edges = new Map();
  const key = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
  for (const tri of triangles) for (let i = 0; i < 3; i++) {
    const a = tri[i], b = tri[(i + 1) % 3], opposite = tri[(i + 2) % 3];
    neighbors[a].add(b); neighbors[b].add(a);
    const id = key(a, b);
    if (!edges.has(id)) edges.set(id, { a, b, opposite: [] });
    edges.get(id).opposite.push(opposite);
  }
  const next = vertices.map((v, i) => {
    const around = [...neighbors[i]], n = around.length;
    const beta = n === 3 ? 3 / 16 : 3 / (8 * n);
    return v.map((value, k) => value * (1 - n * beta) + around.reduce((sum, j) => sum + vertices[j][k] * beta, 0));
  });
  for (const edge of edges.values()) {
    edge.index = next.length;
    const p = edge.opposite.length === 2
      ? [0, 1, 2].map(k => (vertices[edge.a][k] + vertices[edge.b][k]) * 3 / 8
        + (vertices[edge.opposite[0]][k] + vertices[edge.opposite[1]][k]) / 8)
      : mix(vertices[edge.a], vertices[edge.b], .5);
    next.push(p);
  }
  const nextTriangles = [];
  for (const [a, b, c] of triangles) {
    const ab = edges.get(key(a, b)).index, bc = edges.get(key(b, c)).index, ca = edges.get(key(c, a)).index;
    nextTriangles.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
  }
  return { vertices: next, triangles: nextTriangles };
}

export function roundedSource(material, source, { iterations = 1, name = source.name } = {}) {
  let vertices = source.vertices.map(p => [...p]), triangles = source.triangles;
  for (let i = 0; i < iterations; i++) ({ vertices, triangles } = subdivide(vertices, triangles));
  const current = bounds(vertices);
  // Fit each anatomical part independently, preserving every original centre and extent.
  vertices = vertices.map(p => p.map((v, k) => source.box.min[k]
    + (v - current.min[k]) / (current.max[k] - current.min[k]) * (source.box.max[k] - source.box.min[k])));
  const normals = vertices.map(() => [0, 0, 0]);
  for (const [a, b, c] of triangles) {
    const n = cross(minus(vertices[b], vertices[a]), minus(vertices[c], vertices[a]));
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) normals[i][k] += n[k];
  }
  const part = {
    name, material,
    positions: vertices.flat(),
    normals: normals.flatMap(n => { const length = Math.hypot(...n) || 1; return n.map(v => v / length); }),
    uvs: vertices.flatMap(p => [p[0] * 2 + p[2], p[1] * 2]),
    indices: triangles.flat(),
    box: bounds(vertices),
    sourceBox: source.box,
  };
  for (let k = 0; k < 3; k++) for (const edge of ['min', 'max']) {
    if (Math.abs(part.box[edge][k] - source.box[edge][k]) > 1e-6) throw new Error(`${name}: changed original part bounds`);
  }
  allParts().push(part);
  return part;
}
