import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const RUN = `${SCRATCH}/oc/runs/prp208`;
export const ORIGINALS = `${SCRATCH}/refine/orig-bld`;
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export function readGlb(file) {
  const buffer = readFileSync(file);
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const binary = buffer.subarray(28 + jsonLength);
  const view = new DataView(binary.buffer, binary.byteOffset, binary.byteLength);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [get, bytes, divisor] = {
      5121: ['getUint8', 1, 255], 5123: ['getUint16', 2, 65535],
      5125: ['getUint32', 4, 4294967295], 5126: ['getFloat32', 4, 1],
    }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
      view[get]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes, true) / (a.normalized ? divisor : 1)));
  }
  return { buffer, json, accessor };
}

const keyOf = (v) => v.map((n) => n.toFixed(6)).join(',');
export function loadSource(row) {
  const scratchFile = `${ORIGINALS}/${row.short}.glb`;
  const libraryFile = resolve(REFINED, '../../../server-games/tg-eduworld-3d/public', row.path || '');
  const glb = readGlb(existsSync(scratchFile) ? scratchFile : libraryFile);
  const components = [];
  for (const primitive of glb.json.meshes[0].primitives) {
    const positions = glb.accessor(primitive.attributes.POSITION);
    const normals = glb.accessor(primitive.attributes.NORMAL);
    const colors = glb.accessor(primitive.attributes.COLOR_0);
    const indices = glb.accessor(primitive.indices).flat();
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const face = indices.slice(i, i + 3), color = colors[face[0]], key = keyOf(color);
      if (!groups.has(key)) groups.set(key, { color, triangles: [] });
      groups.get(key).triangles.push(face);
    }
    for (const { color, triangles } of groups.values()) {
      const owner = new Map(), parent = triangles.map((_, i) => i);
      const find = (n) => parent[n] === n ? n : (parent[n] = find(parent[n]));
      triangles.forEach((triangle, ti) => {
        for (const vi of triangle) {
          const key = keyOf(positions[vi]);
          if (owner.has(key)) parent[find(ti)] = find(owner.get(key));
          else owner.set(key, ti);
        }
      });
      const islands = new Map();
      triangles.forEach((face, ti) => {
        const root = find(ti);
        if (!islands.has(root)) islands.set(root, []);
        islands.get(root).push(face);
      });
      for (const faces of islands.values()) {
        const vertices = [...new Set(faces.flat())];
        const min = [0, 1, 2].map((k) => Math.min(...vertices.map((i) => positions[i][k])));
        const max = [0, 1, 2].map((k) => Math.max(...vertices.map((i) => positions[i][k])));
        const unique = new Map();
        const P = [], N = [], I = [];
        for (const face of faces) for (const i of face) {
          const key = `${keyOf(positions[i])}/${keyOf(normals[i])}`;
          if (!unique.has(key)) {
            unique.set(key, P.length / 3);
            P.push(...positions[i]); N.push(...normals[i]);
          }
          I.push(unique.get(key));
        }
        components.push({
          sourceMaterial: primitive.material, color, positions: P, normals: N, indices: I,
          min, max, center: min.map((v, k) => (v + max[k]) / 2),
          size: min.map((v, k) => max[k] - v),
          corners: [...new Set(vertices.map((i) => keyOf(positions[i])))].length,
        });
      }
    }
  }
  components.forEach((c, i) => { c.id = i; });
  return { ...glb, components };
}

export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const source = loadSource(row);
    console.log(`\n${row.short}: ${source.components.length} components, ${source.components.reduce((n, c) => n + c.positions.length / 3, 0)} welded points`);
    for (const c of source.components) console.log(JSON.stringify({
      id: c.id, mat: c.sourceMaterial, color: c.color.slice(0, 3).map((n) => +n.toFixed(4)),
      points: c.positions.length / 3, corners: c.corners,
      center: c.center.map((n) => +n.toFixed(4)), size: c.size.map((n) => +n.toFixed(4)),
    }));
  }
}
